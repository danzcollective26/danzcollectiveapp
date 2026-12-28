begin;
-- Salas online por turnos (SEIS primero; pensado para parchís, mus, chinchón…).
-- El servidor guarda el estado completo y valida cada jugada. Cada persona solo
-- recibe su mano. Los clientes escuchan public.danz_room_pulse (sin datos de la
-- partida) y piden su vista con danz_room_view. Online no suma DANZPOINTS.

-- 1. Motor SEIS: cualquier asiento humano canta SEIS (en solitario solo existe el 0).
create or replace function danz_private.seis_finish(s danz_private.seis_state) returns danz_private.seis_state language plpgsql immutable set search_path='' as $$
declare i int; seat danz_private.seis_seat; say boolean;
begin
  if exists (select 1 from generate_series(0, cardinality(s.seats)-1) g where coalesce(cardinality((s.seats[g+1]).hand),0) = 0) then return danz_private.seis_claim(s); end if;
  for i in 0..cardinality(s.seats)-1 loop
    seat := s.seats[i+1];
    if coalesce(cardinality(seat.hand),0) <> 1 then seat.said := false; s := danz_private.seis_put(s, i, seat); end if;
  end loop;
  for i in 0..cardinality(s.seats)-1 loop
    seat := s.seats[i+1];
    if seat.ai and coalesce(cardinality(seat.hand),0) = 1 and not seat.said then
      say := true;
      if s.level = 'facil' then s.rng := danz_private.seis_rng(s.rng); say := s.rng % 3 <> 0; end if;
      if say then seat.said := true; s := danz_private.seis_put(s, i, seat);
      else s := danz_private.seis_draw(s, i, 2); end if;
    end if;
  end loop;
  -- Any human seat (seat 0 alone in the solo game) with one card left must call SEIS. give holds who (null = seat 0, as before).
  for i in 0..cardinality(s.seats)-1 loop
    seat := s.seats[i+1];
    if not seat.ai and coalesce(cardinality(seat.hand),0) = 1 and not seat.said then s.give := nullif(i, 0); s.phase := 'seis'; return s; end if;
  end loop;
  return danz_private.seis_advance(s);
end $$;
create or replace function danz_private.seis_act(s danz_private.seis_state, action text) returns danz_private.seis_state language plpgsql immutable set search_path='' as $$
declare seat danz_private.seis_seat; before int; id int; idx int; target int; symbol text; shown danz_private.seis_show; cover danz_private.seis_cover; i int;
begin
  if s.phase = 'over' then raise exception 'over' using errcode='22023'; end if;
  seat := s.seats[s.current+1];
  if s.phase = 'play' then
    if action = 'd' then
      before := coalesce(cardinality(seat.hand),0); s := danz_private.seis_draw(s, s.current, 1); seat := s.seats[s.current+1];
      if coalesce(cardinality(seat.hand),0) > before and danz_private.seis_can(s, seat.hand[cardinality(seat.hand)]) then return danz_private.seis_play(s, seat.hand[cardinality(seat.hand)]); end if;
      s.lock := null; seat.missed := seat.missed + 1; s := danz_private.seis_put(s, s.current, seat); return danz_private.seis_finish(s);
    end if;
    if action !~ '^p[0-9]+$' then raise exception 'phase' using errcode='22023'; end if;
    return danz_private.seis_play(s, substring(action from 2)::int);
  elsif s.phase = 'color' then
    if action !~ '^c[0-4]$' then raise exception 'phase' using errcode='22023'; end if;
    s.color := substring(action from 2)::int;
    if danz_private.seis_special(s.discard[1]) = 'cambio' then s.phase := 'demand'; return s; end if;
    if danz_private.seis_special(s.discard[1]) = 'flor-negra' then s.phase := 'boon'; return s; end if;
    return danz_private.seis_finish(s);
  elsif s.phase = 'demand' then
    if action !~ '^y[0-9fvlj-]$' then raise exception 'phase' using errcode='22023'; end if;
    symbol := danz_private.seis_symbol_code(substring(action from 2 for 1));
    if substring(action from 2 for 1) <> '-' and symbol is null then raise exception 'phase' using errcode='22023'; end if;
    s.lock := symbol; return danz_private.seis_finish(s);
  elsif s.phase = 'panas-who' then
    if action !~ '^a[0-9]$' then raise exception 'phase' using errcode='22023'; end if;
    target := substring(action from 2)::int;
    if target = s.current or target < 0 or target >= cardinality(s.seats) then raise exception 'target' using errcode='22023'; end if;
    if danz_private.seis_special(s.discard[1]) = 'panas-fuerte' then
      cover.a := s.current; cover.b := target; cover.until_step := s.step + cardinality(s.seats) * 2; s.covers := coalesce(s.covers, '{}') || cover; return danz_private.seis_finish(s);
    end if;
    s.give := target; s.phase := 'panas-how'; return s;
  elsif s.phase = 'panas-how' then
    if action not in ('m0','m1') or s.give is null then raise exception 'phase' using errcode='22023'; end if;
    target := s.give; s.give := null;
    if action = 'm0' then cover.a := s.current; cover.b := target; cover.until_step := s.step + cardinality(s.seats); s.covers := coalesce(s.covers, '{}') || cover;
    else s := danz_private.seis_swap(s, s.current, target); end if;
    return danz_private.seis_finish(s);
  elsif s.phase = 'wishlist' then
    if action !~ '^w[0-2]$' then raise exception 'phase' using errcode='22023'; end if;
    idx := substring(action from 2)::int;
    if idx < 0 or idx >= coalesce(cardinality(s.wish),0) then raise exception 'phase' using errcode='22023'; end if;
    seat.hand := coalesce(seat.hand, '{}') || s.wish[idx+1]; s := danz_private.seis_put(s, s.current, seat);
    s.wish := coalesce(s.wish[1:idx], '{}') || coalesce(s.wish[idx+2:cardinality(s.wish)], '{}');
    if coalesce(cardinality(s.wish),0) = 2 then s.phase := 'order'; return s; end if;
    s.deck := coalesce(s.deck, '{}') || coalesce(s.wish, '{}'); s.wish := '{}'; return danz_private.seis_finish(s);
  elsif s.phase = 'order' then
    if action not in ('o0','o1') then raise exception 'phase' using errcode='22023'; end if;
    if action = 'o0' then for i in reverse coalesce(cardinality(s.wish),0)..1 loop s.deck := coalesce(s.deck, '{}') || s.wish[i]; end loop; else s.deck := coalesce(s.deck, '{}') || s.wish; end if;
    s.wish := '{}'; return danz_private.seis_finish(s);
  elsif s.phase = 'resaca' then
    if action = 'r0' then
      s.rng := danz_private.seis_rng(s.rng); idx := (s.rng % cardinality(seat.hand)) + 1; id := seat.hand[idx]; seat.hand := danz_private.seis_drop(seat.hand, id); s := danz_private.seis_put(s, s.current, seat);
      s.discard := s.discard[1:1] || id || coalesce(s.discard[2:cardinality(s.discard)], '{}'); return danz_private.seis_finish(s);
    elsif action = 'r1' then s := danz_private.seis_draw(s, s.current, 2); s.phase := 'discard'; return s;
    else raise exception 'phase' using errcode='22023'; end if;
  elsif s.phase = 'discard' then
    if action !~ '^q[0-9]+$' then raise exception 'phase' using errcode='22023'; end if;
    id := substring(action from 2)::int;
    if not danz_private.seis_has(seat.hand, id) then raise exception 'card' using errcode='22023'; end if;
    seat.hand := danz_private.seis_drop(seat.hand, id); s := danz_private.seis_put(s, s.current, seat);
    s.discard := s.discard[1:1] || id || coalesce(s.discard[2:cardinality(s.discard)], '{}'); return danz_private.seis_finish(s);
  elsif s.phase = 'strobe' then
    if action !~ '^l[0-9]+$' then raise exception 'phase' using errcode='22023'; end if;
    idx := substring(action from 2)::int;
    if idx < 0 or idx >= coalesce(cardinality(s.strobe),0) then raise exception 'phase' using errcode='22023'; end if;
    s.give := idx; s.phase := 'give'; return s;
  elsif s.phase = 'give' then
    if action !~ '^g(-|[0-9])$' or s.give is null then raise exception 'phase' using errcode='22023'; end if;
    shown := s.strobe[s.give+1]; target := case when substring(action from 2) = '-' then s.current else substring(action from 2)::int end;
    if target < 0 or target >= cardinality(s.seats) then raise exception 'target' using errcode='22023'; end if;
    if shown.player <> target then
      seat := s.seats[shown.player+1]; seat.hand := danz_private.seis_drop(seat.hand, shown.card); s := danz_private.seis_put(s, shown.player, seat);
      seat := s.seats[target+1]; seat.hand := coalesce(seat.hand, '{}') || shown.card; s := danz_private.seis_put(s, target, seat);
    end if;
    s.strobe := '{}'; s.give := null; return danz_private.seis_finish(s);
  elsif s.phase = 'yeppo' then
    if action = 'e0' then seat.shield := true; s := danz_private.seis_put(s, s.current, seat); return danz_private.seis_finish(s); end if;
    if action <> 'e1' then raise exception 'phase' using errcode='22023'; end if;
    before := coalesce(cardinality(seat.hand),0); s := danz_private.seis_draw(s, s.current, 1); seat := s.seats[s.current+1];
    if coalesce(cardinality(seat.hand),0) > before and danz_private.seis_can(s, seat.hand[cardinality(seat.hand)]) then return danz_private.seis_play(s, seat.hand[cardinality(seat.hand)]); end if;
    return danz_private.seis_finish(s);
  elsif s.phase = 'boon' then
    if action = 'b0' then seat.shield := true; s := danz_private.seis_put(s, s.current, seat); return danz_private.seis_finish(s); end if;
    if action <> 'b1' then raise exception 'phase' using errcode='22023'; end if;
    return danz_private.seis_finish(s);
  elsif s.phase = 'seis' and action = 's' then target := coalesce(s.give, 0); s.give := null; seat := s.seats[target+1]; seat.said := true; s := danz_private.seis_put(s, target, seat); return danz_private.seis_advance(s);
  elsif s.phase = 'seis' and action = 'n' then target := coalesce(s.give, 0); s.give := null; s := danz_private.seis_draw(s, target, 2); seat := s.seats[target+1]; seat.said := false; s := danz_private.seis_put(s, target, seat); return danz_private.seis_advance(s);
  else raise exception 'phase' using errcode='22023'; end if;
end $$;

-- 2. Salas genéricas.
create table danz_private.game_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{5}$'),
  game text not null check (game in ('seis')),
  host uuid not null references auth.users(id) on delete cascade,
  status text not null default 'lobby' check (status in ('lobby','playing','over','closed')),
  seats int not null check (seats between 2 and 4),
  bots boolean not null default false,
  level text not null default 'normal' check (level in ('facil','normal','dificil')),
  version int not null default 0,
  round int not null default 0,
  deadline timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default clock_timestamp() + interval '6 hours'
);
create index game_rooms_host_created on danz_private.game_rooms(host, created_at desc);
create table danz_private.game_room_players (
  room_id uuid not null references danz_private.game_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  alias text not null check (length(alias) between 2 and 14 and alias !~ '[@<>[:cntrl:]]'),
  seat int check (seat between 0 and 3),
  joined_at timestamptz not null default clock_timestamp(),
  left_at timestamptz,
  strikes int not null default 0,
  primary key (room_id, user_id)
);
create index game_room_players_user on danz_private.game_room_players(user_id);
create table danz_private.seis_room_states (
  room_id uuid primary key references danz_private.game_rooms(id) on delete cascade,
  state danz_private.seis_state not null,
  log jsonb not null default '[]'::jsonb
);
alter table danz_private.game_rooms enable row level security;
alter table danz_private.game_room_players enable row level security;
alter table danz_private.seis_room_states enable row level security;
revoke all on danz_private.game_rooms, danz_private.game_room_players, danz_private.seis_room_states from public, anon, authenticated;

-- Señal en tiempo real: solo número de versión y estado, visible para quien está en la sala.
create table public.danz_room_pulse (
  room_id uuid primary key references danz_private.game_rooms(id) on delete cascade,
  version int not null,
  status text not null,
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.danz_room_pulse enable row level security;
revoke all on public.danz_room_pulse from public, anon, authenticated;
grant select on public.danz_room_pulse to authenticated;

create function danz_private.room_member(p_room uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists (select 1 from danz_private.game_room_players p where p.room_id = p_room and p.user_id = auth.uid() and p.left_at is null)
$$;
revoke all on function danz_private.room_member(uuid) from public, anon, authenticated;
grant execute on function danz_private.room_member(uuid) to authenticated;
create policy danz_room_pulse_members on public.danz_room_pulse for select to authenticated using ((select danz_private.room_member(room_id)));
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.danz_room_pulse;
  end if;
end $$;

create function danz_private.room_alias(p_alias text) returns text language plpgsql immutable set search_path='' as $$
declare a text := upper(btrim(coalesce(p_alias, '')));
begin
  if length(a) not between 2 and 14 or a ~ '[@<>[:cntrl:]]' then raise exception 'Invalid alias' using errcode='22023'; end if;
  return a;
end $$;
create function danz_private.room_bump(p_room uuid) returns int language plpgsql security definer set search_path='' as $$
declare v int; st text;
begin
  update danz_private.game_rooms set version = version + 1, updated_at = clock_timestamp() where id = p_room returning version, status into v, st;
  insert into public.danz_room_pulse(room_id, version, status, updated_at) values (p_room, v, st, clock_timestamp())
  on conflict (room_id) do update set version = excluded.version, status = excluded.status, updated_at = excluded.updated_at;
  return v;
end $$;
create function danz_private.room_lock(p_room uuid, out r danz_private.game_rooms, out me danz_private.game_room_players) language plpgsql security definer set search_path='' as $$
declare u uuid := danz_private.points_user();
begin
  select * into r from danz_private.game_rooms where id = p_room for update;
  if not found then raise exception 'Room unavailable' using errcode='42501'; end if;
  select * into me from danz_private.game_room_players where room_id = p_room and user_id = u and left_at is null;
  if not found then raise exception 'Room unavailable' using errcode='42501'; end if;
  if r.expires_at <= clock_timestamp() and r.status <> 'closed' then
    update danz_private.game_rooms set status = 'closed' where id = p_room; r.status := 'closed';
  end if;
end $$;

-- 3. SEIS dentro de una sala.
create function danz_private.seis_actor(s danz_private.seis_state) returns int language sql immutable set search_path='' as $$
  select case when s.phase = 'over' then null when s.phase = 'seis' then coalesce(s.give, 0) else s.current end
$$;
create function danz_private.seis_room_log(log jsonb, seat int, action text) returns jsonb language sql immutable set search_path='' as $$
  select coalesce((select jsonb_agg(e order by n) from jsonb_array_elements(log) with ordinality as t(e, n) where n > jsonb_array_length(log) - 23), '[]'::jsonb) || jsonb_build_array(jsonb_build_object('seat', seat, 'a', action))
$$;
-- Juegan los asientos automáticos hasta que le toca a una persona; cada jugada queda en el registro.
create function danz_private.seis_room_run(p_room uuid) returns void language plpgsql security definer set search_path='' as $$
declare st danz_private.seis_room_states; s danz_private.seis_state; chosen record; guard int; who int;
begin
  select * into st from danz_private.seis_room_states where room_id = p_room for update;
  s := st.state;
  for guard in 1..800 loop
    exit when s.phase = 'over' or danz_private.seis_human(s);
    who := danz_private.seis_actor(s);
    select * into chosen from danz_private.seis_choose(s);
    s := danz_private.seis_act(chosen.state, chosen.action);
    st.log := danz_private.seis_room_log(st.log, who, chosen.action);
  end loop;
  update danz_private.seis_room_states set state = s, log = st.log where room_id = p_room;
  update danz_private.game_rooms set status = case when s.phase = 'over' then 'over' else status end,
    deadline = case when s.phase = 'over' then null else clock_timestamp() + interval '45 seconds' end where id = p_room;
end $$;
create function danz_private.seis_room_start(p_room uuid) returns void language plpgsql security definer set search_path='' as $$
declare r danz_private.game_rooms; humans int; total int; s danz_private.seis_state; seat danz_private.seis_seat; i int;
begin
  select * into r from danz_private.game_rooms where id = p_room;
  select count(*) into humans from danz_private.game_room_players where room_id = p_room and left_at is null;
  total := case when r.bots then r.seats else humans end;
  if humans < 2 or humans > total or total > 4 then raise exception 'Need two players' using errcode='22023'; end if;
  -- Asientos: orden de llegada, girando una posición en cada revancha para que empiece otra persona.
  with ordered as (
    select user_id, row_number() over (order by joined_at, user_id) - 1 as k from danz_private.game_room_players where room_id = p_room and left_at is null
  )
  update danz_private.game_room_players p set seat = ((o.k + r.round) % humans)::int, strikes = 0 from ordered o where p.room_id = p_room and p.user_id = o.user_id;
  s := danz_private.seis_deal(1 + floor(random() * 2147483646)::int, total - 1, r.level);
  for i in 0..total-1 loop seat := s.seats[i+1]; seat.ai := i >= humans; s := danz_private.seis_put(s, i, seat); end loop;
  insert into danz_private.seis_room_states(room_id, state, log) values (p_room, s, '[]'::jsonb)
  on conflict (room_id) do update set state = excluded.state, log = excluded.log;
  update danz_private.game_rooms set status = 'playing', round = round + 1 where id = p_room;
  perform danz_private.seis_room_run(p_room);
end $$;
create function danz_private.seis_room_act(p_room uuid, p_seat int, p_action text) returns void language plpgsql security definer set search_path='' as $$
declare st danz_private.seis_room_states; s danz_private.seis_state;
begin
  if p_action is null or p_action !~ '^[a-z][0-9a-z-]{0,3}$' then raise exception 'phase' using errcode='22023'; end if;
  select * into st from danz_private.seis_room_states where room_id = p_room for update;
  s := st.state;
  if s.phase = 'over' or danz_private.seis_actor(s) is distinct from p_seat or not danz_private.seis_human(s) then raise exception 'turn' using errcode='22023'; end if;
  s := danz_private.seis_act(s, p_action);
  update danz_private.seis_room_states set state = s, log = danz_private.seis_room_log(st.log, p_seat, p_action) where room_id = p_room;
  perform danz_private.seis_room_run(p_room);
end $$;
-- Quien no responde a tiempo: el servidor juega por esa persona una vez (como Yeppo).
create function danz_private.seis_room_auto(p_room uuid) returns int language plpgsql security definer set search_path='' as $$
declare st danz_private.seis_room_states; s danz_private.seis_state; chosen record; who int;
begin
  select * into st from danz_private.seis_room_states where room_id = p_room for update;
  s := st.state;
  if s.phase = 'over' then return null; end if;
  who := danz_private.seis_actor(s);
  select * into chosen from danz_private.seis_choose(s);
  s := danz_private.seis_act(chosen.state, chosen.action);
  update danz_private.seis_room_states set state = s, log = danz_private.seis_room_log(st.log, who, chosen.action) where room_id = p_room;
  perform danz_private.seis_room_run(p_room);
  return who;
end $$;
-- Quien se va a mitad de partida deja su asiento a Yeppo.
create function danz_private.seis_room_bot(p_room uuid, p_seat int) returns void language plpgsql security definer set search_path='' as $$
declare s danz_private.seis_state; seat danz_private.seis_seat;
begin
  select (state).* into s from danz_private.seis_room_states where room_id = p_room for update;
  if s.phase = 'over' or p_seat is null or p_seat >= cardinality(s.seats) then return; end if;
  seat := s.seats[p_seat+1]; seat.ai := true; s := danz_private.seis_put(s, p_seat, seat);
  update danz_private.seis_room_states set state = s where room_id = p_room;
  perform danz_private.seis_room_run(p_room);
end $$;
create function danz_private.seis_room_view(p_room uuid, p_seat int) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare st danz_private.seis_room_states; s danz_private.seis_state; actor int; seats jsonb := '[]'::jsonb; i int; seat danz_private.seis_seat; mine boolean;
begin
  select * into st from danz_private.seis_room_states where room_id = p_room;
  if not found then return null; end if;
  s := st.state; actor := danz_private.seis_actor(s);
  for i in 0..cardinality(s.seats)-1 loop
    seat := s.seats[i+1];
    seats := seats || jsonb_build_object('seat', i, 'bot', seat.ai, 'cards', coalesce(cardinality(seat.hand),0), 'shield', seat.shield, 'skip', seat.skip, 'blind', seat.blind, 'said', seat.said);
  end loop;
  mine := p_seat is not null and actor = p_seat;
  return jsonb_build_object(
    'phase', s.phase, 'current', s.current, 'actor', actor, 'direction', s.direction, 'color', s.color, 'lock', s.lock,
    'discard', to_jsonb(coalesce(s.discard[1:3], '{}')), 'deck', coalesce(cardinality(s.deck),0), 'step', s.step,
    'winner', s.winner, 'capped', s.capped, 'seats', seats,
    'hand', to_jsonb(case when p_seat is null then '{}'::int[] else coalesce((s.seats[p_seat+1]).hand, '{}') end),
    'legal', to_jsonb(case when mine and s.phase = 'play' then danz_private.seis_legal(s) else '{}'::int[] end),
    'wish', to_jsonb(case when mine then coalesce(s.wish, '{}') else '{}'::int[] end),
    'strobe', coalesce((select jsonb_agg(jsonb_build_object('player', x.player, 'card', x.card)) from unnest(s.strobe) x), '[]'::jsonb),
    'give', case when s.phase in ('give','panas-how') then s.give else null end,
    'log', st.log
  );
end $$;

-- 4. Funciones públicas de sala (genéricas; cada juego añade su rama).
create function danz_private.room_create(p_game text, p_seats int, p_bots boolean, p_alias text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := danz_private.points_user(); a text := danz_private.room_alias(p_alias); c text; room uuid; tries int;
begin
  if p_game is distinct from 'seis' or p_seats not between 2 and 4 then raise exception 'Invalid room' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text, 207));
  if (select count(*) from danz_private.game_rooms where host = u and created_at > clock_timestamp() - interval '1 hour') >= 12 then raise exception 'Hourly room limit' using errcode='54000'; end if;
  for tries in 1..20 loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1,5));
    exit when not exists (select 1 from danz_private.game_rooms where code = c);
  end loop;
  insert into danz_private.game_rooms(code, game, host, seats, bots) values (c, p_game, u, p_seats, coalesce(p_bots, false)) returning id into room;
  insert into danz_private.game_room_players(room_id, user_id, alias) values (room, u, a);
  perform danz_private.room_bump(room);
  return jsonb_build_object('id', room, 'code', c);
end $$;
create function danz_private.room_join(p_code text, p_alias text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := danz_private.points_user(); a text := danz_private.room_alias(p_alias); r danz_private.game_rooms; p danz_private.game_room_players;
begin
  select * into r from danz_private.game_rooms where code = upper(btrim(coalesce(p_code, ''))) for update;
  if not found or r.status = 'closed' or r.expires_at <= clock_timestamp() then raise exception 'Room not found' using errcode='P0002'; end if;
  select * into p from danz_private.game_room_players where room_id = r.id and user_id = u;
  if found and p.left_at is null then return jsonb_build_object('id', r.id, 'code', r.code); end if;
  if r.status <> 'lobby' then raise exception 'Room already playing' using errcode='55000'; end if;
  if (select count(*) from danz_private.game_room_players where room_id = r.id and left_at is null) >= r.seats then raise exception 'Room full' using errcode='53400'; end if;
  insert into danz_private.game_room_players(room_id, user_id, alias) values (r.id, u, a)
  on conflict (room_id, user_id) do update set alias = excluded.alias, left_at = null, seat = null, joined_at = clock_timestamp();
  perform danz_private.room_bump(r.id);
  return jsonb_build_object('id', r.id, 'code', r.code);
end $$;
create function danz_private.room_start(p_room uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare l record;
begin
  select * into l from danz_private.room_lock(p_room);
  if (l.r).host <> (l.me).user_id then raise exception 'Only the host starts' using errcode='42501'; end if;
  if (l.r).status not in ('lobby','over') then raise exception 'Room busy' using errcode='55000'; end if;
  if (l.r).game = 'seis' then perform danz_private.seis_room_start(p_room); end if;
  perform danz_private.room_bump(p_room);
  return danz_private.room_view(p_room);
end $$;
create function danz_private.room_act(p_room uuid, p_version int, p_action text) returns jsonb language plpgsql security definer set search_path='' as $$
declare l record;
begin
  select * into l from danz_private.room_lock(p_room);
  if (l.r).status <> 'playing' then raise exception 'Not playing' using errcode='55000'; end if;
  if p_version is distinct from (l.r).version then raise exception 'Stale view' using errcode='40001'; end if;
  if (l.r).game = 'seis' then perform danz_private.seis_room_act(p_room, (l.me).seat, p_action); end if;
  update danz_private.game_room_players set strikes = 0 where room_id = p_room and user_id = (l.me).user_id;
  perform danz_private.room_bump(p_room);
  return danz_private.room_view(p_room);
end $$;
create function danz_private.room_nudge(p_room uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare l record; who int; late uuid;
begin
  select * into l from danz_private.room_lock(p_room);
  if (l.r).status = 'playing' and (l.r).deadline is not null and (l.r).deadline <= clock_timestamp() then
    if (l.r).game = 'seis' then who := danz_private.seis_room_auto(p_room); end if;
    -- Tres turnos seguidos sin responder: el asiento pasa a Yeppo.
    update danz_private.game_room_players set strikes = strikes + 1 where room_id = p_room and seat = who and left_at is null returning user_id into late;
    if late is not null and (select strikes from danz_private.game_room_players where room_id = p_room and user_id = late) >= 3 then
      update danz_private.game_room_players set left_at = clock_timestamp() where room_id = p_room and user_id = late;
      if (l.r).game = 'seis' then perform danz_private.seis_room_bot(p_room, who); end if;
    end if;
    perform danz_private.room_bump(p_room);
  end if;
  return danz_private.room_view(p_room);
end $$;
create function danz_private.room_leave(p_room uuid) returns void language plpgsql security definer set search_path='' as $$
declare l record; heir uuid;
begin
  select * into l from danz_private.room_lock(p_room);
  update danz_private.game_room_players set left_at = clock_timestamp() where room_id = p_room and user_id = (l.me).user_id;
  if (l.r).status = 'playing' and (l.r).game = 'seis' then perform danz_private.seis_room_bot(p_room, (l.me).seat); end if;
  select user_id into heir from danz_private.game_room_players where room_id = p_room and left_at is null order by joined_at, user_id limit 1;
  if heir is null then update danz_private.game_rooms set status = 'closed' where id = p_room;
  elsif (l.r).host = (l.me).user_id then update danz_private.game_rooms set host = heir where id = p_room; end if;
  if (l.r).status = 'playing' and (select count(*) from danz_private.game_room_players where room_id = p_room and left_at is null) < 2 and heir is not null then
    update danz_private.game_rooms set status = 'over', deadline = null where id = p_room;
  end if;
  perform danz_private.room_bump(p_room);
end $$;
create function danz_private.room_view(p_room uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare l record; players jsonb;
begin
  select * into l from danz_private.room_lock(p_room);
  select coalesce(jsonb_agg(jsonb_build_object('alias', alias, 'seat', seat, 'me', user_id = (l.me).user_id, 'host', user_id = (l.r).host) order by joined_at, user_id), '[]'::jsonb)
    into players from danz_private.game_room_players where room_id = p_room and left_at is null;
  return jsonb_build_object(
    'id', (l.r).id, 'code', (l.r).code, 'game', (l.r).game, 'status', (l.r).status, 'seats', (l.r).seats, 'bots', (l.r).bots,
    'version', (l.r).version, 'round', (l.r).round, 'deadline', (l.r).deadline, 'now', clock_timestamp(),
    'host', (l.r).host = (l.me).user_id, 'me', (l.me).seat, 'players', players,
    'game_state', case when (l.r).game = 'seis' and (l.r).round > 0 then danz_private.seis_room_view(p_room, (l.me).seat) else null end
  );
end $$;
create function danz_private.room_mine() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := danz_private.points_user();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'code', r.code, 'game', r.game, 'status', r.status) order by r.updated_at desc)
    from danz_private.game_rooms r join danz_private.game_room_players p on p.room_id = r.id
    where p.user_id = u and p.left_at is null and r.status in ('lobby','playing','over') and r.expires_at > clock_timestamp()), '[]'::jsonb);
end $$;

create function public.danz_room_create(p_game text, p_seats int, p_bots boolean, p_alias text) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_create(p_game, p_seats, p_bots, p_alias) $$;
create function public.danz_room_join(p_code text, p_alias text) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_join(p_code, p_alias) $$;
create function public.danz_room_start(p_room uuid) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_start(p_room) $$;
create function public.danz_room_act(p_room uuid, p_version int, p_action text) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_act(p_room, p_version, p_action) $$;
create function public.danz_room_nudge(p_room uuid) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_nudge(p_room) $$;
create function public.danz_room_leave(p_room uuid) returns void language sql security invoker set search_path='' as $$ select danz_private.room_leave(p_room) $$;
create function public.danz_room_view(p_room uuid) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_view(p_room) $$;
create function public.danz_room_mine() returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_mine() $$;

do $$
declare f text;
begin
  foreach f in array array[
    'danz_private.room_alias(text)', 'danz_private.room_bump(uuid)', 'danz_private.room_lock(uuid)',
    'danz_private.seis_actor(danz_private.seis_state)', 'danz_private.seis_room_log(jsonb,int,text)', 'danz_private.seis_room_run(uuid)',
    'danz_private.seis_room_start(uuid)', 'danz_private.seis_room_act(uuid,int,text)', 'danz_private.seis_room_auto(uuid)',
    'danz_private.seis_room_bot(uuid,int)', 'danz_private.seis_room_view(uuid,int)'
  ] loop execute format('revoke all on function %s from public, anon, authenticated', f); end loop;
  foreach f in array array[
    'danz_private.room_create(text,int,boolean,text)', 'danz_private.room_join(text,text)', 'danz_private.room_start(uuid)',
    'danz_private.room_act(uuid,int,text)', 'danz_private.room_nudge(uuid)', 'danz_private.room_leave(uuid)', 'danz_private.room_view(uuid)', 'danz_private.room_mine()',
    'public.danz_room_create(text,int,boolean,text)', 'public.danz_room_join(text,text)', 'public.danz_room_start(uuid)',
    'public.danz_room_act(uuid,int,text)', 'public.danz_room_nudge(uuid)', 'public.danz_room_leave(uuid)', 'public.danz_room_view(uuid)', 'public.danz_room_mine()'
  ] loop execute format('revoke all on function %s from public, anon; grant execute on function %s to authenticated', f, f); end loop;
end $$;
notify pgrst, 'reload schema';
commit;
