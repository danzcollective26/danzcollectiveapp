-- HOTEL DANZ: whoever is sanctioned knows why, whoever reports knows it was looked at, and the chat can keep hours and
-- closes by itself while a serious report waits. Additive: the published app keeps working before and after.
-- It does not depend on danz_hotel_care: either one can be applied first.
begin;

alter table danz_private.hotel_log add column reason text check (reason in ('insultos','acoso','datos','nombre','otro'));
alter table danz_private.hotel_reports add column told_at timestamptz;
update danz_private.hotel_reports set told_at = now() where closed_at is not null;
create index hotel_reports_told_idx on danz_private.hotel_reports(reporter) where closed_at is not null and told_at is null;
alter table danz_private.hotel_settings
  add column hours text not null default 'siempre' check (hours in ('siempre','tardes','hora')),
  add column desk_seen_at timestamptz not null default now();

-- 'tardes': every day from 17:00 to 22:00. 'hora': La Hora DANZ, as in src/arcade/hotel/hora.ts. Always Madrid time.
create function danz_private.hotel_open_at(p_hours text, p_at timestamptz) returns boolean
language sql stable set search_path = '' as $$
  select case p_hours when 'siempre' then true
    when 'tardes' then t::time >= '17:00' and t::time < '22:00'
    when 'hora' then extract(isodow from t) = 4 and t::time >= '21:00' and t::time < '21:30' and to_char(t, 'MM-DD') not in ('12-24','12-25','12-31','01-01','01-05')
    else false end from (select p_at at time zone 'Europe/Madrid' as t) m
$$;
-- Harassment or personal data, with something written, waiting for more than an hour without anybody opening the desk.
create function danz_private.hotel_unseen() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from danz_private.hotel_reports r, danz_private.hotel_settings s where r.closed_at is null and r.reason in ('acoso','datos')
    and r.lines <> '[]'::jsonb and r.created_at < now() - interval '1 hour' and r.created_at > s.desk_seen_at)
$$;
create or replace function danz_private.hotel_chat_on() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select chat and danz_private.hotel_open_at(hours, now()) from danz_private.hotel_settings), false) and not danz_private.hotel_unseen()
$$;

create function danz_private.hotel_hours(p_hours text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  if p_hours is null or p_hours not in ('siempre','tardes','hora') then raise exception 'Invalid hours' using errcode = '22023'; end if;
  update danz_private.hotel_settings set hours = p_hours, updated_by = auth.uid(), updated_at = now();
end $$;

-- Opening the desk is what counts as having looked: the list and the time it was seen go together.
alter function danz_private.hotel_desk() rename to hotel_desk_list;
revoke all on function danz_private.hotel_desk_list() from public, anon, authenticated;
create function danz_private.hotel_desk() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v jsonb; v_shut boolean := danz_private.hotel_unseen();
begin
  v := danz_private.hotel_desk_list();
  update danz_private.hotel_settings set desk_seen_at = now();
  return v || (select jsonb_build_object('switch', chat, 'hours', hours, 'waited', v_shut, 'chat', danz_private.hotel_chat_on()) from danz_private.hotel_settings);
end $$;
create or replace function public.danz_hotel_desk() returns jsonb language sql volatile security invoker set search_path = '' as $$ select danz_private.hotel_desk() $$;

create or replace function danz_private.hotel_judge(p_report uuid, p_outcome text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_it uuid; v_reason text;
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  if p_outcome is null or p_outcome not in ('nada','silencio','dia','siempre','mote') then raise exception 'Invalid outcome' using errcode = '22023'; end if;
  select target, reason into v_it, v_reason from danz_private.hotel_reports where id = p_report and closed_at is null;
  if v_it is null then raise exception 'Report already closed' using errcode = '22023'; end if;
  update danz_private.hotel_reports set closed_at = now(), outcome = p_outcome where target = v_it and closed_at is null;
  update danz_private.hotel_people set
    muted_until = case p_outcome when 'nada' then null when 'silencio' then now() + interval '1 day' else muted_until end,
    banned_until = case p_outcome when 'dia' then now() + interval '1 day' when 'siempre' then now() + interval '100 years' else banned_until end
    where user_id = v_it;
  insert into danz_private.hotel_log (target, admin, what, reason) values (v_it, auth.uid(), p_outcome, v_reason);
  if p_outcome = 'mote' then
    update danz_private.hotel_people set name_off = danz_private.hotel_plain((select name from danz_private.hotel_reports where id = p_report)), name = 'Huésped' where user_id = v_it;
  end if;
  if p_outcome in ('dia','siempre') then perform danz_private.hotel_throw(v_it); end if;
end $$;

-- What concerns only you: your own sanction and its reason, and how many of your reports have been looked at since you last
-- asked. It never says who reported, nor what was decided about somebody else.
create function danz_private.hotel_mine() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := danz_private.hotel_user(); v_me danz_private.hotel_people%rowtype; v_log danz_private.hotel_log%rowtype; v_told integer; v jsonb := '{}';
begin
  select * into v_me from danz_private.hotel_people where user_id = v_user;
  if v_me.banned_until > now() then
    select * into v_log from danz_private.hotel_log where target = v_user and what in ('hora','dia','siempre') order by created_at desc, id desc limit 1;
    v := v || jsonb_build_object('banned', jsonb_build_object('until', v_me.banned_until, 'why', v_log.reason));
  end if;
  if v_me.muted_until > now() then
    select * into v_log from danz_private.hotel_log where target = v_user and what = 'silencio' and created_at > now() - interval '1 day' order by created_at desc, id desc limit 1;
    v := v || jsonb_build_object('muted', jsonb_build_object('until', v_me.muted_until, 'why', case when v_log.id is null then 'aviso' else v_log.reason end));
  end if;
  update danz_private.hotel_reports set told_at = now() where reporter = v_user and closed_at is not null and told_at is null;
  get diagnostics v_told = row_count;
  return v || jsonb_build_object('reviewed', v_told);
end $$;

create function public.danz_hotel_mine() returns jsonb language sql security invoker set search_path = '' as $$ select danz_private.hotel_mine() $$;
create function public.danz_hotel_hours(p_hours text) returns void language sql security invoker set search_path = '' as $$ select danz_private.hotel_hours(p_hours) $$;
revoke all on function danz_private.hotel_open_at(text, timestamptz), danz_private.hotel_unseen(), danz_private.hotel_hours(text), danz_private.hotel_desk(),
  danz_private.hotel_mine(), public.danz_hotel_mine(), public.danz_hotel_hours(text) from public, anon, authenticated;
grant execute on function danz_private.hotel_hours(text), danz_private.hotel_desk(), danz_private.hotel_mine(), public.danz_hotel_mine(), public.danz_hotel_hours(text) to authenticated;
notify pgrst, 'reload schema';
commit;
