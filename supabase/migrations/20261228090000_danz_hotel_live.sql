-- HOTEL DANZ: private live rooms, signed chat, moderation, saved room and a cap that fits the free plan.
-- Additive: creates new tables and functions, plus two policies on realtime.messages that only match hotel topics.
-- Nothing existing is altered, and no other feature uses private Realtime channels.
begin;

-- One row per account that has ever entered. `pub` is the only identity other people see; it never reveals the account.
create table danz_private.hotel_people (
  user_id uuid primary key references auth.users(id) on delete cascade,
  pub text not null unique default substr(replace(gen_random_uuid()::text,'-',''),1,12) check (pub ~ '^[0-9a-f]{12}$'),
  name text not null default 'Alguien' check (char_length(name) between 2 and 14),
  muted_until timestamptz,
  banned_until timestamptz
);
-- Who is where right now. A seat not renewed for 70 seconds is gone. One seat per account.
create table danz_private.hotel_seats (
  user_id uuid primary key references danz_private.hotel_people(user_id) on delete cascade,
  tab uuid not null,
  place text not null,
  room smallint not null check (room between 1 and 8),
  open boolean not null default false,
  kind text,
  told_at timestamptz,
  seen_at timestamptz not null default now()
);
create index hotel_seats_place_idx on danz_private.hotel_seats(place, room);
-- Kept three days, only so that a report carries what was really said.
create table danz_private.hotel_chat (
  id bigint generated always as identity primary key,
  user_id uuid not null references danz_private.hotel_people(user_id) on delete cascade,
  place text not null,
  room smallint not null,
  body text not null check (char_length(body) between 1 and 90),
  created_at timestamptz not null default clock_timestamp()
);
create index hotel_chat_user_idx on danz_private.hotel_chat(user_id, created_at desc);
create index hotel_chat_age_idx on danz_private.hotel_chat(created_at);
create table danz_private.hotel_reports (
  id uuid primary key default gen_random_uuid(),
  target uuid not null references danz_private.hotel_people(user_id) on delete cascade,
  reporter uuid not null references danz_private.hotel_people(user_id) on delete cascade,
  reason text not null check (reason in ('insultos','acoso','datos','nombre','otro')),
  name text not null,
  place text not null,
  lines jsonb not null default '[]',
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  outcome text check (outcome in ('nada','silencio','dia','siempre')),
  check (target <> reporter)
);
create unique index hotel_reports_open_idx on danz_private.hotel_reports(target, reporter) where closed_at is null;
create index hotel_reports_reporter_idx on danz_private.hotel_reports(reporter, created_at);
-- People thrown out of somebody's own room.
create table danz_private.hotel_outs (
  owner uuid not null references danz_private.hotel_people(user_id) on delete cascade,
  user_id uuid not null references danz_private.hotel_people(user_id) on delete cascade,
  until timestamptz not null,
  primary key (owner, user_id)
);
create index hotel_outs_user_idx on danz_private.hotel_outs(user_id);
create table danz_private.hotel_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rev integer not null default 1 check (rev > 0),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 40000),
  updated_at timestamptz not null default now()
);

alter table danz_private.hotel_people enable row level security;
alter table danz_private.hotel_seats enable row level security;
alter table danz_private.hotel_chat enable row level security;
alter table danz_private.hotel_reports enable row level security;
alter table danz_private.hotel_outs enable row level security;
alter table danz_private.hotel_saves enable row level security;
revoke all on danz_private.hotel_people, danz_private.hotel_seats, danz_private.hotel_chat,
  danz_private.hotel_reports, danz_private.hotel_outs, danz_private.hotel_saves from public, anon, authenticated;

create function danz_private.hotel_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := auth.uid();
begin
  if v is null or coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'Account required' using errcode = '42501';
  end if;
  return v;
end $$;

create function danz_private.hotel_topic(p_place text, p_room integer) returns text
language sql immutable set search_path = '' as $$ select 'hotel-danz:7:' || p_place || ':' || p_room $$;

-- The only door to the live channels: you need a seat in that very room. Nobody can write to the `:voz` channel;
-- only the server speaks there, so a chat line always comes from the account that wrote it.
create function danz_private.hotel_may(p_topic text, p_write boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_topic like 'hotel-danz:7:%' and not (p_write and p_topic like '%:voz') and exists (
    select 1 from danz_private.hotel_seats s join danz_private.hotel_people p using (user_id)
    where s.user_id = auth.uid() and s.seen_at > now() - interval '70 seconds'
      and (p.banned_until is null or p.banned_until <= now())
      and danz_private.hotel_topic(s.place, s.room) = regexp_replace(p_topic, ':voz$', ''))
$$;
create policy danz_hotel_listen on realtime.messages for select to authenticated
  using (extension in ('broadcast','presence') and (select danz_private.hotel_may(realtime.topic(), false)));
create policy danz_hotel_act on realtime.messages for insert to authenticated
  with check (extension in ('broadcast','presence') and (select danz_private.hotel_may(realtime.topic(), true)));

create function danz_private.hotel_census(p_user uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with live as (
    select s.*, p.pub, p.name, split_part(s.place, '-', 1) as sala
    from danz_private.hotel_seats s join danz_private.hotel_people p using (user_id)
    where s.seen_at > now() - interval '70 seconds'
  ), copies as (select place, room, count(*) as n from live group by place, room)
  select jsonb_build_object(
    'total', (select count(*) from live),
    'load', coalesce((select sum(n * n) from copies), 0),
    'rooms', coalesce((select jsonb_object_agg(sala, n) from (select sala, count(*) as n from live group by sala) t), '{}'::jsonb),
    'list', coalesce((select jsonb_agg(jsonb_build_object('i', pub, 'n', name, 'r', sala, 'o', open, 'k', kind))
      from (select * from live where (open or kind is not null) and user_id <> p_user order by seen_at desc limit 40) t), '[]'::jsonb))
$$;

-- Enter a room, keep the seat alive and learn who is around. Called every 20 seconds.
create function danz_private.hotel_pulse(p_tab uuid, p_place text, p_name text, p_open boolean, p_kind text, p_enter boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := danz_private.hotel_user();
  v_me danz_private.hotel_people%rowtype; v_seat danz_private.hotel_seats%rowtype; v_owner uuid; v_room integer; v_to record;
  v_name text := btrim(regexp_replace(regexp_replace(coalesce(p_name,''), '[^[:alnum:] ._&''-]', '', 'g'), '\s+', ' ', 'g'));
begin
  if p_tab is null or p_place is null or p_place !~ '^([a-z]{3,16}|casa-[0-9a-f]{12})$' or p_place = 'casa'
    or char_length(v_name) not between 2 and 14 or (p_kind is not null and p_kind !~ '^[a-z]{3,16}$') then
    raise exception 'Invalid seat' using errcode = '22023';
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
    if v_owner is null or exists (select 1 from danz_private.hotel_outs where owner = v_owner and user_id = v_user and until > now()) then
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
  if p_kind is not null and p_kind is distinct from v_seat.kind and coalesce(v_seat.told_at, '-infinity') < now() - interval '30 seconds' then
    update danz_private.hotel_seats set told_at = now() where user_id = v_user;
    for v_to in select distinct s.place, s.room from danz_private.hotel_seats s where (s.place, s.room) <> (p_place, v_room::smallint) loop
      perform realtime.send(jsonb_build_object('i', v_me.pub, 'n', v_me.name, 'r', split_part(p_place, '-', 1), 'k', p_kind),
        'busca', danz_private.hotel_topic(v_to.place, v_to.room) || ':voz', true);
    end loop;
  end if;
  return jsonb_build_object('me', v_me.pub, 'state', 'in', 'room', v_room,
    'mod', exists (select 1 from public.danz_admins where user_id = v_user)) || danz_private.hotel_census(v_user);
end $$;

create function danz_private.hotel_leave(p_tab uuid) returns void
language sql security definer set search_path = '' as $$
  delete from danz_private.hotel_seats where user_id = danz_private.hotel_user() and tab = p_tab
$$;

create function danz_private.hotel_say(p_text text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := danz_private.hotel_user(); v_me danz_private.hotel_people%rowtype; v_seat danz_private.hotel_seats%rowtype; v text;
begin
  -- The row lock makes the pace limit hold when several lines arrive at once.
  select * into v_me from danz_private.hotel_people where user_id = v_user for update;
  select * into v_seat from danz_private.hotel_seats where user_id = v_user and seen_at > now() - interval '70 seconds';
  if v_seat.user_id is null or v_me.banned_until > now() then return jsonb_build_object('state', 'out'); end if;
  if v_me.muted_until > now() then return jsonb_build_object('state', 'muted', 'until', v_me.muted_until); end if;
  -- No links, mail addresses or phone numbers, whatever the app that sends them.
  v := left(btrim(regexp_replace(regexp_replace(left(coalesce(p_text, ''), 400), '[[:cntrl:]]', ' ', 'g'), '\s+', ' ', 'g')), 90);
  v := regexp_replace(v, '(https?://|www\.)\S+', '···', 'gi');
  v := regexp_replace(v, '\S+@\S+\.\S+', '···', 'g');
  v := regexp_replace(v, '\m[[:alnum:]_-]+\.(com|es|net|org|io|gg|me|app|link|xyz)\M\S*', '···', 'gi');
  v := btrim(left(regexp_replace(v, '(\+?\d[\s.-]?){9,}', '··· ', 'g'), 90));
  if v = '' then return jsonb_build_object('state', 'empty'); end if;
  if (select count(*) from danz_private.hotel_chat where user_id = v_user and created_at > clock_timestamp() - interval '1 minute') >= 20
    or (select count(*) from danz_private.hotel_chat where user_id = v_user and created_at > clock_timestamp() - interval '3 seconds') >= 3 then
    return jsonb_build_object('state', 'slow');
  end if;
  insert into danz_private.hotel_chat (user_id, place, room, body) values (v_user, v_seat.place, v_seat.room, v);
  perform realtime.send(jsonb_build_object('i', v_me.pub, 'm', v), 'say', danz_private.hotel_topic(v_seat.place, v_seat.room) || ':voz', true);
  return jsonb_build_object('state', 'said', 'm', v);
end $$;

create function danz_private.hotel_report(p_who text, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := danz_private.hotel_user(); v_seat danz_private.hotel_seats%rowtype; v_it danz_private.hotel_people%rowtype; v_lines jsonb;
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
  if (select count(*) from danz_private.hotel_reports where reporter = v_user and created_at > now() - interval '1 day') >= 10 then
    return jsonb_build_object('state', 'slow');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('t', created_at, 'm', body) order by created_at), '[]'::jsonb) into v_lines
    from (select created_at, body from danz_private.hotel_chat where user_id = v_it.user_id and place = v_seat.place and room = v_seat.room
      and created_at > now() - interval '1 hour' order by created_at desc limit 12) t;
  insert into danz_private.hotel_reports (target, reporter, reason, name, place, lines)
    values (v_it.user_id, v_user, p_reason, v_it.name, split_part(v_seat.place, '-', 1), v_lines)
    on conflict (target, reporter) where closed_at is null do update set reason = excluded.reason, lines = excluded.lines, place = excluded.place;
  -- Three different people in a day silence the chat for an hour while an admin has a look.
  if (select count(distinct reporter) from danz_private.hotel_reports where target = v_it.user_id and closed_at is null and created_at > now() - interval '1 day') >= 3 then
    update danz_private.hotel_people set muted_until = greatest(coalesce(muted_until, now()), now() + interval '1 hour') where user_id = v_it.user_id;
  end if;
  return jsonb_build_object('state', 'sent');
end $$;

create function danz_private.hotel_throw(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  delete from danz_private.hotel_seats s using danz_private.hotel_people p
    where s.user_id = p_user and p.user_id = s.user_id returning s.place, s.room, p.pub into v;
  if found then
    perform realtime.send(jsonb_build_object('i', v.pub), 'fuera', danz_private.hotel_topic(v.place, v.room) || ':voz', true);
  end if;
end $$;

-- In the room: an admin sends anybody out of the hotel for an hour; whoever owns a room, out of it for an hour.
create function danz_private.hotel_kick(p_who text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := danz_private.hotel_user(); v_it danz_private.hotel_people%rowtype;
begin
  select * into v_it from danz_private.hotel_people where pub = p_who and user_id <> v_user;
  if v_it.user_id is null then return jsonb_build_object('state', 'gone'); end if;
  if exists (select 1 from public.danz_admins where user_id = v_user) then
    update danz_private.hotel_people set banned_until = greatest(coalesce(banned_until, now()), now() + interval '1 hour') where user_id = v_it.user_id;
  elsif exists (select 1 from danz_private.hotel_seats s join danz_private.hotel_people p on p.user_id = v_user
      where s.user_id = v_it.user_id and s.place = 'casa-' || p.pub) then
    insert into danz_private.hotel_outs (owner, user_id, until) values (v_user, v_it.user_id, now() + interval '1 hour')
      on conflict (owner, user_id) do update set until = excluded.until;
  else raise exception 'Not allowed' using errcode = '42501';
  end if;
  perform danz_private.hotel_throw(v_it.user_id);
  return jsonb_build_object('state', 'done');
end $$;

-- The review desk, behind the same permission and second factor as the rest of the admin panel.
create function danz_private.hotel_desk() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  return jsonb_build_object(
    'reports', coalesce((select jsonb_agg(to_jsonb(t) order by t.created_at desc) from (
      select r.id, p.pub, r.name, p.name as name_now, r.reason, r.place, r.lines, r.created_at,
        (select count(*) from danz_private.hotel_reports o where o.target = r.target and o.closed_at is null) as open_reports
      from danz_private.hotel_reports r join danz_private.hotel_people p on p.user_id = r.target
      where r.closed_at is null order by r.created_at desc limit 60) t), '[]'::jsonb),
    'sanctions', coalesce((select jsonb_agg(to_jsonb(t)) from (
      select pub, name, case when muted_until > now() then muted_until end as muted_until, case when banned_until > now() then banned_until end as banned_until
      from danz_private.hotel_people where muted_until > now() or banned_until > now() order by greatest(muted_until, banned_until) desc limit 100) t), '[]'::jsonb));
end $$;
create function danz_private.hotel_judge(p_report uuid, p_outcome text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_it uuid;
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  if p_outcome is null or p_outcome not in ('nada','silencio','dia','siempre') then raise exception 'Invalid outcome' using errcode = '22023'; end if;
  select target into v_it from danz_private.hotel_reports where id = p_report and closed_at is null;
  if v_it is null then raise exception 'Report already closed' using errcode = '22023'; end if;
  update danz_private.hotel_reports set closed_at = now(), outcome = p_outcome where target = v_it and closed_at is null;
  update danz_private.hotel_people set
    muted_until = case p_outcome when 'nada' then null when 'silencio' then now() + interval '1 day' else muted_until end,
    banned_until = case p_outcome when 'dia' then now() + interval '1 day' when 'siempre' then now() + interval '100 years' else banned_until end
    where user_id = v_it;
  if p_outcome in ('dia','siempre') then perform danz_private.hotel_throw(v_it); end if;
end $$;
create function danz_private.hotel_pardon(p_who text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  update danz_private.hotel_people set muted_until = null, banned_until = null where pub = p_who;
end $$;

-- Coins, wardrobe and room follow the account. `rev` stops one device from overwriting another without having read it.
create function danz_private.hotel_load() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := danz_private.hotel_user(); v_pub text;
begin
  insert into danz_private.hotel_people (user_id) values (v_user) on conflict do nothing;
  select pub into v_pub from danz_private.hotel_people where user_id = v_user;
  return jsonb_build_object('me', v_pub, 'rev', 0)
    || coalesce((select jsonb_build_object('rev', rev, 'data', data) from danz_private.hotel_saves where user_id = v_user), '{}'::jsonb);
end $$;
create function danz_private.hotel_save(p_data jsonb, p_rev integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_user uuid := danz_private.hotel_user(); v_rev integer;
begin
  if p_data is null or p_rev is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 40000 then
    raise exception 'Invalid save' using errcode = '22023';
  end if;
  if p_rev = 0 then
    insert into danz_private.hotel_saves (user_id, data) values (v_user, p_data) on conflict do nothing returning rev into v_rev;
  else
    update danz_private.hotel_saves set data = p_data, rev = rev + 1, updated_at = now() where user_id = v_user and rev = p_rev returning rev into v_rev;
  end if;
  if v_rev is null then return danz_private.hotel_load() || jsonb_build_object('state', 'old'); end if;
  return jsonb_build_object('state', 'saved', 'rev', v_rev);
end $$;

create function danz_private.hotel_clean() returns void
language sql security definer set search_path = '' as $$
  delete from danz_private.hotel_chat where created_at < now() - interval '3 days';
  delete from danz_private.hotel_reports where closed_at < now() - interval '90 days';
  delete from danz_private.hotel_outs where until < now();
  delete from danz_private.hotel_seats where seen_at < now() - interval '1 hour';
$$;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('danz-hotel-cleanup', '41 * * * *', 'select danz_private.hotel_clean()');
  end if;
end $$;

create function public.danz_hotel_pulse(p_tab uuid, p_place text, p_name text, p_open boolean default false, p_kind text default null, p_enter boolean default false)
returns jsonb language sql security invoker set search_path = '' as $$ select danz_private.hotel_pulse(p_tab, p_place, p_name, p_open, p_kind, p_enter) $$;
create function public.danz_hotel_leave(p_tab uuid) returns void language sql security invoker set search_path = '' as $$ select danz_private.hotel_leave(p_tab) $$;
create function public.danz_hotel_say(p_text text) returns jsonb language sql security invoker set search_path = '' as $$ select danz_private.hotel_say(p_text) $$;
create function public.danz_hotel_report(p_who text, p_reason text) returns jsonb language sql security invoker set search_path = '' as $$ select danz_private.hotel_report(p_who, p_reason) $$;
create function public.danz_hotel_kick(p_who text) returns jsonb language sql security invoker set search_path = '' as $$ select danz_private.hotel_kick(p_who) $$;
create function public.danz_hotel_desk() returns jsonb language sql stable security invoker set search_path = '' as $$ select danz_private.hotel_desk() $$;
create function public.danz_hotel_judge(p_report uuid, p_outcome text) returns void language sql security invoker set search_path = '' as $$ select danz_private.hotel_judge(p_report, p_outcome) $$;
create function public.danz_hotel_pardon(p_who text) returns void language sql security invoker set search_path = '' as $$ select danz_private.hotel_pardon(p_who) $$;
create function public.danz_hotel_load() returns jsonb language sql security invoker set search_path = '' as $$ select danz_private.hotel_load() $$;
create function public.danz_hotel_save(p_data jsonb, p_rev integer) returns jsonb language sql security invoker set search_path = '' as $$ select danz_private.hotel_save(p_data, p_rev) $$;

do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'danz_private' and p.proname in ('hotel_user','hotel_topic','hotel_may','hotel_census','hotel_pulse','hotel_leave','hotel_say','hotel_report','hotel_throw','hotel_kick','hotel_desk','hotel_judge','hotel_pardon','hotel_load','hotel_save','hotel_clean'))
      or (n.nspname = 'public' and p.proname like 'danz\_hotel\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function danz_private.hotel_may(text, boolean), danz_private.hotel_pulse(uuid, text, text, boolean, text, boolean),
  danz_private.hotel_leave(uuid), danz_private.hotel_say(text), danz_private.hotel_report(text, text), danz_private.hotel_kick(text),
  danz_private.hotel_desk(), danz_private.hotel_judge(uuid, text), danz_private.hotel_pardon(text), danz_private.hotel_load(), danz_private.hotel_save(jsonb, integer),
  public.danz_hotel_pulse(uuid, text, text, boolean, text, boolean), public.danz_hotel_leave(uuid), public.danz_hotel_say(text),
  public.danz_hotel_report(text, text), public.danz_hotel_kick(text), public.danz_hotel_desk(), public.danz_hotel_judge(uuid, text),
  public.danz_hotel_pardon(text), public.danz_hotel_load(), public.danz_hotel_save(jsonb, integer) to authenticated;
notify pgrst, 'reload schema';
commit;
