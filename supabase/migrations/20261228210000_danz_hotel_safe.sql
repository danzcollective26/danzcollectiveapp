-- HOTEL DANZ: a safer chat. A switch to leave only phrases and gestures, names that cannot pass for staff, reports that
-- never lose their first evidence, blocks that follow the account and a record of what was decided.
-- Additive: new columns, tables and functions, and new bodies for functions of danz_hotel_live with the same arguments.
-- The chat stays as it is now (on) until an admin turns it off, and the published app keeps working before and after.
begin;

alter table danz_private.hotel_people add column told_at timestamptz, add column name_off text;
alter table danz_private.hotel_reports drop constraint hotel_reports_outcome_check;
alter table danz_private.hotel_reports add constraint hotel_reports_outcome_check check (outcome in ('nada','silencio','dia','siempre','mote'));
create table danz_private.hotel_settings (
  one boolean primary key default true check (one),
  chat boolean not null default true,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into danz_private.hotel_settings default values;
create table danz_private.hotel_blocks (
  owner uuid not null references danz_private.hotel_people(user_id) on delete cascade,
  user_id uuid not null references danz_private.hotel_people(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner, user_id),
  check (owner <> user_id)
);
create index hotel_blocks_user_idx on danz_private.hotel_blocks(user_id);
-- What was decided about each person and by whom. Kept one year.
create table danz_private.hotel_log (
  id bigint generated always as identity primary key,
  target uuid not null references danz_private.hotel_people(user_id) on delete cascade,
  admin uuid references auth.users(id) on delete set null,
  what text not null check (what in ('nada','silencio','dia','siempre','mote','hora','perdon')),
  created_at timestamptz not null default now()
);
create index hotel_log_target_idx on danz_private.hotel_log(target, created_at desc);
create index hotel_log_admin_idx on danz_private.hotel_log(admin);
create index hotel_settings_by_idx on danz_private.hotel_settings(updated_by);
alter table danz_private.hotel_settings enable row level security;
alter table danz_private.hotel_blocks enable row level security;
alter table danz_private.hotel_log enable row level security;
revoke all on danz_private.hotel_settings, danz_private.hotel_blocks, danz_private.hotel_log from public, anon, authenticated;

create function danz_private.hotel_chat_on() returns boolean
language sql stable security definer set search_path = '' as $$ select coalesce((select chat from danz_private.hotel_settings), false) $$;
-- Same steps as `llano` in src/arcade/hotel/modales.ts: no accents, usual digit swaps undone, only letters, no stretching.
create function danz_private.hotel_plain(p text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(translate(lower(normalize(coalesce(p, ''), nfc)), 'áàäâéèëêíìïîóòöôúùüû013457@$', 'aaaaeeeeiiiioooouuuuoieastas'),
    '[^a-zñ]', '', 'g'), '([^lr])\1+', '\1', 'g'), 'l{3,}', 'll', 'g'), 'r{3,}', 'rr', 'g')
$$;
create function danz_private.hotel_words() returns text
language sql immutable set search_path = '' as $$ select '^(put[ao]s?|hij[oa]s?deputa|hij[oa]putas?|maric(on|ona|ones|as?)|zorras?|gilipollas?|subnormal(es)?|retrasad[oa]s?|mongol[oa]s?|negratas?|sudacas?|nazis?|hitler|viola(r|rte|dor|dores)|suicidate|matate|porno|nudes?|pedofil[oa]s?|pollas?|follar(te|me)?)$' $$;
create function danz_private.hotel_bad_name(p text) returns boolean
language sql immutable set search_path = '' as $$
  select char_length(regexp_replace(p, '\D', '', 'g')) > 4
    or danz_private.hotel_plain(p) ~ '(hijoputa|hijodeputa|maricon|gilipolla|subnormal|negrata|sudaca|hitler|violador|pedofil|porno)'
    or exists (select 1 from regexp_split_to_table(p, '[ ._&''-]+') w where danz_private.hotel_plain(w) ~ danz_private.hotel_words()
      or danz_private.hotel_plain(w) ~ '^(admin|administrador|administradora|moderador|moderadora|mod|soporte|staff|danz|danzcollective|bot)$')
$$;

create or replace function danz_private.hotel_pulse(p_tab uuid, p_place text, p_name text, p_open boolean, p_kind text, p_enter boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := danz_private.hotel_user();
  v_me danz_private.hotel_people%rowtype; v_seat danz_private.hotel_seats%rowtype; v_owner uuid; v_room integer; v_to record; v_mod boolean; v_renamed boolean := false;
  v_name text := btrim(regexp_replace(regexp_replace(coalesce(p_name,''), '[^[:alnum:] ._&''-]', '', 'g'), '\s+', ' ', 'g'));
begin
  if p_tab is null or p_place is null or p_place !~ '^([a-z]{3,16}|casa-[0-9a-f]{12})$' or p_place = 'casa'
    or char_length(v_name) not between 2 and 14 or (p_kind is not null and p_kind !~ '^[a-z]{3,16}$') then
    raise exception 'Invalid seat' using errcode = '22023';
  end if;
  v_mod := exists (select 1 from public.danz_admins where user_id = v_user);
  -- A name that is not allowed, or one an admin has taken away, becomes a neutral one and the app is told.
  if (danz_private.hotel_bad_name(v_name) and not v_mod) or exists (
      select 1 from danz_private.hotel_people where user_id = v_user and name_off = danz_private.hotel_plain(v_name)) then
    v_name := 'Huésped'; v_renamed := true;
  end if;
  insert into danz_private.hotel_people as h (user_id, name) values (v_user, v_name)
    on conflict (user_id) do update set name = excluded.name returning * into v_me;
  if v_me.banned_until > now() then
    delete from danz_private.hotel_seats where user_id = v_user;
    return jsonb_build_object('me', v_me.pub, 'state', 'banned', 'until', v_me.banned_until);
  end if;
  -- One queue for the whole hotel: counting and seating must not interleave.
  perform pg_advisory_xact_lock(hashtext('danz_hotel_seats'));
  delete from danz_private.hotel_seats where seen_at <= now() - interval '70 seconds';
  select * into v_seat from danz_private.hotel_seats where user_id = v_user;
  if found and v_seat.tab <> p_tab and not coalesce(p_enter, false) then
    return jsonb_build_object('me', v_me.pub, 'state', 'moved');
  end if;
  if p_place like 'casa-%' and p_place <> 'casa-' || v_me.pub then
    select s.user_id into v_owner from danz_private.hotel_seats s join danz_private.hotel_people p using (user_id)
      where p.pub = substr(p_place, 6) and s.place = p_place and s.open;
    if v_owner is null or exists (select 1 from danz_private.hotel_outs where owner = v_owner and user_id = v_user and until > now())
      or exists (select 1 from danz_private.hotel_blocks where owner = v_owner and user_id = v_user) then
      delete from danz_private.hotel_seats where user_id = v_user;
      return jsonb_build_object('me', v_me.pub, 'state', 'shut') || danz_private.hotel_census(v_user);
    end if;
  end if;
  if v_seat.place = p_place then v_room := v_seat.room;
  else
    if v_seat.user_id is null and (select count(*) from danz_private.hotel_seats) >= 120 then
      return jsonb_build_object('me', v_me.pub, 'state', 'full') || danz_private.hotel_census(v_user);
    end if;
    select g into v_room from generate_series(1, case when p_place like 'casa-%' then 1 else 8 end) g
      where (select count(*) from danz_private.hotel_seats s where s.place = p_place and s.room = g) < 10 order by g limit 1;
    if v_room is null then
      delete from danz_private.hotel_seats where user_id = v_user;
      return jsonb_build_object('me', v_me.pub, 'state', 'full') || danz_private.hotel_census(v_user);
    end if;
  end if;
  insert into danz_private.hotel_seats (user_id, tab, place, room, open, kind)
    values (v_user, p_tab, p_place, v_room, coalesce(p_open, false) and p_place = 'casa-' || v_me.pub, p_kind)
    on conflict (user_id) do update set tab = excluded.tab, place = excluded.place, room = excluded.room,
      open = excluded.open, kind = excluded.kind, seen_at = now();
  -- Looking for people to play with: tell every other room once, at most every 30 seconds per person.
  if p_kind is not null and p_kind is distinct from v_seat.kind and coalesce(v_me.told_at, '-infinity') < now() - interval '30 seconds' then
    update danz_private.hotel_people set told_at = now() where user_id = v_user;
    for v_to in select distinct s.place, s.room from danz_private.hotel_seats s where (s.place, s.room) <> (p_place, v_room::smallint) loop
      perform realtime.send(jsonb_build_object('i', v_me.pub, 'n', v_me.name, 'r', split_part(p_place, '-', 1), 'k', p_kind),
        'busca', danz_private.hotel_topic(v_to.place, v_to.room) || ':voz', true);
    end loop;
  end if;
  return jsonb_build_object('me', v_me.pub, 'state', 'in', 'room', v_room,
    'mod', v_mod, 'chat', danz_private.hotel_chat_on(), 'renamed', v_renamed,
    'pending', case when v_mod then (select count(distinct target) from danz_private.hotel_reports where closed_at is null) else 0 end) || danz_private.hotel_census(v_user);
end $$;

create or replace function danz_private.hotel_say(p_text text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := danz_private.hotel_user(); v_me danz_private.hotel_people%rowtype; v_seat danz_private.hotel_seats%rowtype; v text;
begin
  -- The row lock makes the pace limit hold when several lines arrive at once.
  select * into v_me from danz_private.hotel_people where user_id = v_user for update;
  select * into v_seat from danz_private.hotel_seats where user_id = v_user and seen_at > now() - interval '70 seconds';
  if v_seat.user_id is null or v_me.banned_until > now() then return jsonb_build_object('state', 'out'); end if;
  if not danz_private.hotel_chat_on() and not exists (select 1 from public.danz_admins where user_id = v_user) then return jsonb_build_object('state', 'closed'); end if;
  if v_me.muted_until > now() then return jsonb_build_object('state', 'muted', 'until', v_me.muted_until); end if;
  -- No links, mail addresses or phone numbers, whatever the app that sends them.
  v := left(btrim(regexp_replace(regexp_replace(left(coalesce(p_text, ''), 400), '[[:cntrl:]]', ' ', 'g'), '\s+', ' ', 'g')), 90);
  v := regexp_replace(v, '(https?://|www\.)\S+', '···', 'gi');
  v := regexp_replace(v, '\S+@\S+\.\S+', '···', 'g');
  v := regexp_replace(v, '\m[[:alnum:]_-]+\.(com|es|net|org|io|gg|me|app|link|xyz)\M\S*', '···', 'gi');
  v := regexp_replace(v, '(^|\s)@[[:alnum:]_.]{3,}', '\1···', 'g');
  v := btrim(left(regexp_replace(v, '(\+?\d[\s.-]?){9,}', '··· ', 'g'), 90));
  v := left((select string_agg(case when danz_private.hotel_plain(w) ~ danz_private.hotel_words() then '···' else w end, ' ' order by n)
    from regexp_split_to_table(v, ' ') with ordinality t(w, n)), 90);
  if v = '' then return jsonb_build_object('state', 'empty'); end if;
  if (select count(*) from danz_private.hotel_chat where user_id = v_user and created_at > clock_timestamp() - interval '1 minute') >= 20
    or (select count(*) from danz_private.hotel_chat where user_id = v_user and created_at > clock_timestamp() - interval '3 seconds') >= 3 then
    return jsonb_build_object('state', 'slow');
  end if;
  insert into danz_private.hotel_chat (user_id, place, room, body) values (v_user, v_seat.place, v_seat.room, v);
  perform realtime.send(jsonb_build_object('i', v_me.pub, 'm', v), 'say', danz_private.hotel_topic(v_seat.place, v_seat.room) || ':voz', true);
  return jsonb_build_object('state', 'said', 'm', v);
end $$;

create or replace function danz_private.hotel_report(p_who text, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := danz_private.hotel_user(); v_seat danz_private.hotel_seats%rowtype; v_it danz_private.hotel_people%rowtype; v_lines jsonb; v_old danz_private.hotel_reports%rowtype;
begin
  if p_reason is null or p_reason not in ('insultos','acoso','datos','nombre','otro') then raise exception 'Invalid report' using errcode = '22023'; end if;
  select * into v_seat from danz_private.hotel_seats where user_id = v_user;
  select * into v_it from danz_private.hotel_people where pub = p_who and user_id <> v_user;
  -- Only people you have actually shared a room with.
  if v_seat.user_id is null or v_it.user_id is null or not (
    exists (select 1 from danz_private.hotel_seats s where s.user_id = v_it.user_id and s.place = v_seat.place and s.room = v_seat.room)
    or exists (select 1 from danz_private.hotel_chat c where c.user_id = v_it.user_id and c.place = v_seat.place and c.room = v_seat.room and c.created_at > now() - interval '15 minutes')) then
    return jsonb_build_object('state', 'gone');
  end if;
  select * into v_old from danz_private.hotel_reports where target = v_it.user_id and reporter = v_user and closed_at is null for update;
  if v_old.id is null and (select count(*) from danz_private.hotel_reports where reporter = v_user and created_at > now() - interval '1 day') >= 10 then
    return jsonb_build_object('state', 'slow');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('t', created_at, 'm', body) order by created_at), '[]'::jsonb) into v_lines
    from (select created_at, body from danz_private.hotel_chat where user_id = v_it.user_id and place = v_seat.place and room = v_seat.room
      and created_at > now() - interval '1 hour' order by created_at desc limit 12) t;
  -- Reporting again adds what was said since; what was already kept, the first reason and the date never change.
  if v_old.id is not null then
    update danz_private.hotel_reports set lines = v_old.lines || coalesce((select jsonb_agg(l) from jsonb_array_elements(v_lines) l
        where (l->>'t')::timestamptz > coalesce((select max((o->>'t')::timestamptz) from jsonb_array_elements(v_old.lines) o), '-infinity')), '[]'::jsonb)
      where id = v_old.id and jsonb_array_length(v_old.lines) < 60;
    return jsonb_build_object('state', 'sent');
  end if;
  insert into danz_private.hotel_reports (target, reporter, reason, name, place, lines)
    values (v_it.user_id, v_user, p_reason, v_it.name, split_part(v_seat.place, '-', 1), v_lines) on conflict do nothing;
  -- Three different people in a day silence the chat for an hour while an admin has a look. Only a new report counts.
  if (select count(distinct reporter) from danz_private.hotel_reports where target = v_it.user_id and closed_at is null and created_at > now() - interval '1 day') >= 3 then
    update danz_private.hotel_people set muted_until = greatest(coalesce(muted_until, now()), now() + interval '1 hour') where user_id = v_it.user_id;
  end if;
  return jsonb_build_object('state', 'sent');
end $$;

create or replace function danz_private.hotel_kick(p_who text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := danz_private.hotel_user(); v_it danz_private.hotel_people%rowtype;
begin
  select * into v_it from danz_private.hotel_people where pub = p_who and user_id <> v_user;
  if v_it.user_id is null then return jsonb_build_object('state', 'gone'); end if;
  if exists (select 1 from public.danz_admins where user_id = v_user) then
    update danz_private.hotel_people set banned_until = greatest(coalesce(banned_until, now()), now() + interval '1 hour') where user_id = v_it.user_id;
    insert into danz_private.hotel_log (target, admin, what) values (v_it.user_id, v_user, 'hora');
  elsif exists (select 1 from danz_private.hotel_seats s join danz_private.hotel_people p on p.user_id = v_user
      where s.user_id = v_it.user_id and s.place = 'casa-' || p.pub) then
    insert into danz_private.hotel_outs (owner, user_id, until) values (v_user, v_it.user_id, now() + interval '1 hour')
      on conflict (owner, user_id) do update set until = excluded.until;
  else raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform danz_private.hotel_throw(v_it.user_id);
  return jsonb_build_object('state', 'done');
end $$;

create or replace function danz_private.hotel_desk() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  return jsonb_build_object('chat', danz_private.hotel_chat_on(),
    'reports', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc) from (
      select r.id, p.pub, r.name, p.name as name_now, r.reason, r.place, r.lines, r.created_at,
        (select count(*) from danz_private.hotel_reports o where o.target = r.target and o.closed_at is null) as open_reports,
        (select coalesce(jsonb_agg(jsonb_build_object('what', h.what, 'at', h.created_at) order by h.created_at desc), '[]'::jsonb)
          from (select what, created_at from danz_private.hotel_log where target = r.target order by created_at desc limit 5) h) as history
      from danz_private.hotel_reports r join danz_private.hotel_people p on p.user_id = r.target
      where r.closed_at is null order by r.created_at desc limit 60) t), '[]'::jsonb),
    'sanctions', coalesce((select jsonb_agg(to_jsonb(t)) from (
      select pub, name, case when muted_until > now() then muted_until end as muted_until, case when banned_until > now() then banned_until end as banned_until
      from danz_private.hotel_people where muted_until > now() or banned_until > now() order by greatest(muted_until, banned_until) desc limit 100) t), '[]'::jsonb));
end $$;
create or replace function danz_private.hotel_judge(p_report uuid, p_outcome text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_it uuid;
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  if p_outcome is null or p_outcome not in ('nada','silencio','dia','siempre','mote') then raise exception 'Invalid outcome' using errcode = '22023'; end if;
  select target into v_it from danz_private.hotel_reports where id = p_report and closed_at is null;
  if v_it is null then raise exception 'Report already closed' using errcode = '22023'; end if;
  update danz_private.hotel_reports set closed_at = now(), outcome = p_outcome where target = v_it and closed_at is null;
  update danz_private.hotel_people set
    muted_until = case p_outcome when 'nada' then null when 'silencio' then now() + interval '1 day' else muted_until end,
    banned_until = case p_outcome when 'dia' then now() + interval '1 day' when 'siempre' then now() + interval '100 years' else banned_until end
    where user_id = v_it;
  insert into danz_private.hotel_log (target, admin, what) values (v_it, auth.uid(), p_outcome);
  if p_outcome = 'mote' then
    update danz_private.hotel_people set name_off = danz_private.hotel_plain((select name from danz_private.hotel_reports where id = p_report)), name = 'Huésped' where user_id = v_it;
  end if;
  if p_outcome in ('dia','siempre') then perform danz_private.hotel_throw(v_it); end if;
end $$;
create or replace function danz_private.hotel_pardon(p_who text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  insert into danz_private.hotel_log (target, admin, what) select user_id, auth.uid(), 'perdon' from danz_private.hotel_people where pub = p_who;
  update danz_private.hotel_people set muted_until = null, banned_until = null, name_off = null where pub = p_who;
end $$;

create function danz_private.hotel_chat_switch(p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  if p_on is null then raise exception 'Invalid switch' using errcode = '22023'; end if;
  update danz_private.hotel_settings set chat = p_on, updated_by = auth.uid(), updated_at = now();
end $$;

-- Blocks belong to the account: the same list on every device, and whoever is on it cannot enter your room.
-- With no arguments it only returns the list. The other person is never told.
create function danz_private.hotel_block(p_who text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := danz_private.hotel_user(); v_it uuid;
begin
  insert into danz_private.hotel_people (user_id) values (v_user) on conflict do nothing;
  if p_who is not null then
    select user_id into v_it from danz_private.hotel_people where pub = p_who and user_id <> v_user;
    if v_it is not null and coalesce(p_on, false) then
      if (select count(*) from danz_private.hotel_blocks where owner = v_user) < 300 then
        insert into danz_private.hotel_blocks (owner, user_id) values (v_user, v_it) on conflict do nothing;
      end if;
      if exists (select 1 from danz_private.hotel_seats s join danz_private.hotel_people p on p.user_id = v_user
          where s.user_id = v_it and s.place = 'casa-' || p.pub) then perform danz_private.hotel_throw(v_it); end if;
    elsif v_it is not null then delete from danz_private.hotel_blocks where owner = v_user and user_id = v_it;
    end if;
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('i', p.pub, 'n', p.name) order by b.created_at)
    from danz_private.hotel_blocks b join danz_private.hotel_people p using (user_id) where b.owner = v_user), '[]'::jsonb);
end $$;

create or replace function danz_private.hotel_clean() returns void
language sql security definer set search_path = '' as $$
  delete from danz_private.hotel_chat where created_at < now() - interval '3 days';
  delete from danz_private.hotel_reports where closed_at < now() - interval '90 days';
  delete from danz_private.hotel_outs where until < now();
  delete from danz_private.hotel_seats where seen_at < now() - interval '1 hour';
  delete from danz_private.hotel_log where created_at < now() - interval '1 year';
$$;

create function public.danz_hotel_chat(p_on boolean) returns void language sql security invoker set search_path = '' as $$ select danz_private.hotel_chat_switch(p_on) $$;
create function public.danz_hotel_block(p_who text default null, p_on boolean default null) returns jsonb language sql security invoker set search_path = '' as $$ select danz_private.hotel_block(p_who, p_on) $$;
revoke all on function danz_private.hotel_chat_on(), danz_private.hotel_plain(text), danz_private.hotel_words(), danz_private.hotel_bad_name(text),
  danz_private.hotel_chat_switch(boolean), danz_private.hotel_block(text, boolean), public.danz_hotel_chat(boolean), public.danz_hotel_block(text, boolean) from public, anon, authenticated;
grant execute on function danz_private.hotel_chat_switch(boolean), danz_private.hotel_block(text, boolean), public.danz_hotel_chat(boolean), public.danz_hotel_block(text, boolean) to authenticated;
notify pgrst, 'reload schema';
commit;
