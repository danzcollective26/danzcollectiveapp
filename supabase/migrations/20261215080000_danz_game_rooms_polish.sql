begin;
-- Salas online: mejoras tras la revisión experta.
-- · Quien no responde: el servidor juega su turno entero (todas las fases) y cuenta un solo aviso.
-- · Un asiento que pasa a Yeppo canta SEIS solo; quien vuelve con el código recupera su asiento.
-- · Se puede entrar en una mesa terminada para la revancha; las revanchas alargan la caducidad.
-- · Registro numerado con una foto pública de la mesa (carta de arriba, color, cartas por asiento)
--   para que los móviles reproduzcan las jugadas una a una. «Robar y jugar» queda como dos entradas.
-- · La luz estrobo solo la ve quien elige. Marcador de victorias por persona en la sala.
-- · Herencia del anfitrión también al pasar a Yeppo por avisos. Lectura de la vista sin bloqueo.
-- · Limpieza diaria de salas caducadas.

alter table danz_private.game_room_players add column wins int not null default 0;

create function danz_private.seis_room_note(log jsonb, seat int, action text, s danz_private.seis_state) returns jsonb language plpgsql immutable set search_path='' as $$
declare n int := coalesce((log->-1->>'n')::int, 0) + 1; cards jsonb := '[]'::jsonb; i int; kept jsonb;
begin
  for i in 1..cardinality(s.seats) loop cards := cards || to_jsonb(coalesce(cardinality((s.seats[i]).hand), 0)); end loop;
  select coalesce(jsonb_agg(e order by k), '[]'::jsonb) into kept from jsonb_array_elements(log) with ordinality as t(e, k) where k > jsonb_array_length(log) - 23;
  return kept || jsonb_build_array(jsonb_build_object('n', n, 'seat', seat, 'a', action, 'top', s.discard[1], 'color', s.color, 'cards', cards));
end $$;
-- Una jugada con su registro: robar que acaba jugando la robada deja dos entradas.
create function danz_private.seis_room_step(log jsonb, seat int, action text, before danz_private.seis_state, after danz_private.seis_state) returns jsonb language plpgsql immutable set search_path='' as $$
declare mid danz_private.seis_state; hand danz_private.seis_seat;
begin
  if action in ('d','e1') and after.discard[1] is distinct from before.discard[1] and coalesce(cardinality(after.discard),0) > coalesce(cardinality(before.discard),0) then
    hand := before.seats[seat+1]; hand.hand := coalesce(hand.hand, '{}') || after.discard[1];
    mid := danz_private.seis_put(before, seat, hand);
    log := danz_private.seis_room_note(log, seat, action, mid);
    return danz_private.seis_room_note(log, seat, 'p' || after.discard[1], after);
  end if;
  return danz_private.seis_room_note(log, seat, action, after);
end $$;

-- Asientos automáticos hasta que le toca a una persona. Un bot que tiene que cantar SEIS lo canta.
create or replace function danz_private.seis_room_run(p_room uuid) returns void language plpgsql security definer set search_path='' as $$
declare st danz_private.seis_room_states; s danz_private.seis_state; next danz_private.seis_state; chosen record; guard int; who int; action text; was text;
begin
  select * into st from danz_private.seis_room_states where room_id = p_room for update;
  s := st.state;
  for guard in 1..800 loop
    exit when s.phase = 'over';
    who := danz_private.seis_actor(s);
    if s.phase = 'seis' then
      exit when not (s.seats[who+1]).ai;
      action := 's'; next := danz_private.seis_act(s, action);
    else
      exit when danz_private.seis_human(s);
      select * into chosen from danz_private.seis_choose(s);
      action := chosen.action; next := danz_private.seis_act(chosen.state, action);
    end if;
    st.log := danz_private.seis_room_step(st.log, who, action, s, next);
    s := next;
  end loop;
  update danz_private.seis_room_states set state = s, log = st.log where room_id = p_room;
  select status into was from danz_private.game_rooms where id = p_room;
  if s.phase = 'over' and was = 'playing' and s.winner is not null and not (s.seats[s.winner+1]).ai then
    update danz_private.game_room_players set wins = wins + 1 where room_id = p_room and seat = s.winner and left_at is null;
  end if;
  update danz_private.game_rooms set status = case when s.phase = 'over' then 'over' else status end,
    deadline = case when s.phase = 'over' then null else clock_timestamp() + interval '45 seconds' end where id = p_room;
end $$;
create or replace function danz_private.seis_room_act(p_room uuid, p_seat int, p_action text) returns void language plpgsql security definer set search_path='' as $$
declare st danz_private.seis_room_states; s danz_private.seis_state; next danz_private.seis_state;
begin
  if p_action is null or p_action !~ '^[a-z][0-9a-z-]{0,3}$' then raise exception 'phase' using errcode='22023'; end if;
  select * into st from danz_private.seis_room_states where room_id = p_room for update;
  s := st.state;
  if s.phase = 'over' or danz_private.seis_actor(s) is distinct from p_seat or not danz_private.seis_human(s) then raise exception 'turn' using errcode='22023'; end if;
  next := danz_private.seis_act(s, p_action);
  update danz_private.seis_room_states set state = next, log = danz_private.seis_room_step(st.log, p_seat, p_action, s, next) where room_id = p_room;
  perform danz_private.seis_room_run(p_room);
end $$;
-- Quien no responde a tiempo: el servidor completa su turno entero (color, exigir, SEIS…).
create or replace function danz_private.seis_room_auto(p_room uuid) returns int language plpgsql security definer set search_path='' as $$
declare st danz_private.seis_room_states; s danz_private.seis_state; next danz_private.seis_state; chosen record; who int; guard int;
begin
  select * into st from danz_private.seis_room_states where room_id = p_room for update;
  s := st.state;
  if s.phase = 'over' then return null; end if;
  who := danz_private.seis_actor(s);
  for guard in 1..12 loop
    exit when s.phase = 'over' or danz_private.seis_actor(s) is distinct from who;
    select * into chosen from danz_private.seis_choose(s);
    next := danz_private.seis_act(chosen.state, chosen.action);
    st.log := danz_private.seis_room_step(st.log, who, chosen.action, s, next);
    s := next;
  end loop;
  update danz_private.seis_room_states set state = s, log = st.log where room_id = p_room;
  perform danz_private.seis_room_run(p_room);
  return who;
end $$;
create or replace function danz_private.seis_room_bot(p_room uuid, p_seat int) returns void language plpgsql security definer set search_path='' as $$
declare s danz_private.seis_state; seat danz_private.seis_seat;
begin
  select (state).* into s from danz_private.seis_room_states where room_id = p_room for update;
  if s.phase = 'over' or p_seat is null or p_seat >= cardinality(s.seats) then return; end if;
  seat := s.seats[p_seat+1]; seat.ai := true; s := danz_private.seis_put(s, p_seat, seat);
  update danz_private.seis_room_states set state = s where room_id = p_room;
  perform danz_private.seis_room_run(p_room);
end $$;
-- Quien vuelve a una partida en marcha recupera su asiento.
create function danz_private.seis_room_human(p_room uuid, p_seat int) returns void language plpgsql security definer set search_path='' as $$
declare s danz_private.seis_state; seat danz_private.seis_seat;
begin
  select (state).* into s from danz_private.seis_room_states where room_id = p_room for update;
  if s.phase = 'over' or p_seat is null or p_seat >= cardinality(s.seats) then return; end if;
  seat := s.seats[p_seat+1]; seat.ai := false; s := danz_private.seis_put(s, p_seat, seat);
  update danz_private.seis_room_states set state = s where room_id = p_room;
end $$;
create or replace function danz_private.seis_room_view(p_room uuid, p_seat int) returns jsonb language plpgsql stable security definer set search_path='' as $$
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
    'strobe', case when mine then coalesce((select jsonb_agg(jsonb_build_object('player', x.player, 'card', x.card)) from unnest(s.strobe) x), '[]'::jsonb) else '[]'::jsonb end,
    'give', case when s.phase in ('give','panas-how') and mine then s.give else null end,
    'log', st.log
  );
end $$;

-- Anfitrión y cierre cuando alguien se va (por su cuenta o por avisos).
create function danz_private.room_settle(p_room uuid, p_gone uuid, p_was text) returns void language plpgsql security definer set search_path='' as $$
declare heir uuid; host uuid;
begin
  select g.host into host from danz_private.game_rooms g where g.id = p_room;
  select user_id into heir from danz_private.game_room_players where room_id = p_room and left_at is null order by joined_at, user_id limit 1;
  if heir is null then update danz_private.game_rooms set status = 'closed', deadline = null where id = p_room; return; end if;
  if host = p_gone then update danz_private.game_rooms set host = heir where id = p_room; end if;
  if p_was = 'playing' and (select count(*) from danz_private.game_room_players where room_id = p_room and left_at is null) < 2 then
    update danz_private.game_rooms set status = 'over', deadline = null where id = p_room;
  end if;
end $$;
create or replace function danz_private.room_leave(p_room uuid) returns void language plpgsql security definer set search_path='' as $$
declare l record;
begin
  select * into l from danz_private.room_lock(p_room);
  update danz_private.game_room_players set left_at = clock_timestamp() where room_id = p_room and user_id = (l.me).user_id;
  if (l.r).status = 'playing' and (l.r).game = 'seis' then perform danz_private.seis_room_bot(p_room, (l.me).seat); end if;
  perform danz_private.room_settle(p_room, (l.me).user_id, (l.r).status);
  perform danz_private.room_bump(p_room);
end $$;
create or replace function danz_private.room_nudge(p_room uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare l record; who int; late uuid; misses int;
begin
  select * into l from danz_private.room_lock(p_room);
  if (l.r).status = 'playing' and (l.r).deadline is not null and (l.r).deadline <= clock_timestamp() then
    if (l.r).game = 'seis' then who := danz_private.seis_room_auto(p_room); end if;
    -- Tres turnos seguidos sin responder: el asiento pasa a Yeppo (se puede volver con el código).
    update danz_private.game_room_players p set strikes = p.strikes + 1 where p.room_id = p_room and p.seat = who and p.left_at is null returning p.user_id, p.strikes into late, misses;
    if late is not null and misses >= 3 then
      update danz_private.game_room_players set left_at = clock_timestamp() where room_id = p_room and user_id = late;
      if (l.r).game = 'seis' then perform danz_private.seis_room_bot(p_room, who); end if;
      perform danz_private.room_settle(p_room, late, 'playing');
    end if;
    perform danz_private.room_bump(p_room);
  end if;
  return danz_private.room_view(p_room);
end $$;
create or replace function danz_private.room_join(p_code text, p_alias text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := danz_private.points_user(); a text := danz_private.room_alias(p_alias); r danz_private.game_rooms; p danz_private.game_room_players;
begin
  select * into r from danz_private.game_rooms where code = upper(btrim(coalesce(p_code, ''))) for update;
  if not found or r.status = 'closed' or r.expires_at <= clock_timestamp() then raise exception 'Room not found' using errcode='P0002'; end if;
  select * into p from danz_private.game_room_players where room_id = r.id and user_id = u;
  if found and p.left_at is null then return jsonb_build_object('id', r.id, 'code', r.code); end if;
  -- Vuelve a su asiento en una partida en marcha (Yeppo se lo guardaba).
  if found and r.status = 'playing' and p.seat is not null then
    update danz_private.game_room_players set left_at = null, strikes = 0, alias = a where room_id = r.id and user_id = u;
    if r.game = 'seis' then perform danz_private.seis_room_human(r.id, p.seat); end if;
    perform danz_private.room_bump(r.id);
    return jsonb_build_object('id', r.id, 'code', r.code);
  end if;
  if r.status not in ('lobby','over') then raise exception 'Room already playing' using errcode='55000'; end if;
  if (select count(*) from danz_private.game_room_players where room_id = r.id and left_at is null) >= r.seats then raise exception 'Room full' using errcode='53400'; end if;
  insert into danz_private.game_room_players(room_id, user_id, alias) values (r.id, u, a)
  on conflict (room_id, user_id) do update set alias = excluded.alias, left_at = null, seat = null, strikes = 0, joined_at = clock_timestamp();
  perform danz_private.room_bump(r.id);
  return jsonb_build_object('id', r.id, 'code', r.code);
end $$;
create or replace function danz_private.room_start(p_room uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare l record;
begin
  select * into l from danz_private.room_lock(p_room);
  if (l.r).host <> (l.me).user_id then raise exception 'Only the host starts' using errcode='42501'; end if;
  if (l.r).status not in ('lobby','over') then raise exception 'Room busy' using errcode='55000'; end if;
  update danz_private.game_rooms set expires_at = greatest(expires_at, clock_timestamp() + interval '3 hours') where id = p_room;
  update danz_private.game_room_players set seat = null where room_id = p_room and left_at is not null;
  if (l.r).game = 'seis' then perform danz_private.seis_room_start(p_room); end if;
  perform danz_private.room_bump(p_room);
  return danz_private.room_view(p_room);
end $$;
-- Vista sin bloquear la fila: solo lee.
create or replace function danz_private.room_view(p_room uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := danz_private.points_user(); r danz_private.game_rooms; me danz_private.game_room_players; players jsonb;
begin
  select * into r from danz_private.game_rooms where id = p_room;
  if not found then raise exception 'Room unavailable' using errcode='42501'; end if;
  select * into me from danz_private.game_room_players where room_id = p_room and user_id = u and left_at is null;
  if not found then raise exception 'Room unavailable' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('alias', alias, 'seat', seat, 'me', user_id = me.user_id, 'host', user_id = r.host, 'wins', wins, 'left', left_at is not null) order by joined_at, user_id), '[]'::jsonb)
    into players from danz_private.game_room_players where room_id = p_room and (left_at is null or (seat is not null and r.status in ('playing','over')));
  return jsonb_build_object(
    'id', r.id, 'code', r.code, 'game', r.game, 'status', case when r.status <> 'closed' and r.expires_at <= clock_timestamp() then 'closed' else r.status end,
    'seats', r.seats, 'bots', r.bots, 'version', r.version, 'round', r.round, 'deadline', r.deadline, 'now', clock_timestamp(),
    'host', r.host = me.user_id, 'me', me.seat, 'players', players,
    'game_state', case when r.game = 'seis' and r.round > 0 then danz_private.seis_room_view(p_room, me.seat) else null end
  );
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'danz_private.seis_room_note(jsonb,int,text,danz_private.seis_state)', 'danz_private.seis_room_step(jsonb,int,text,danz_private.seis_state,danz_private.seis_state)',
    'danz_private.seis_room_human(uuid,int)', 'danz_private.room_settle(uuid,uuid,text)'
  ] loop execute format('revoke all on function %s from public, anon, authenticated', f); end loop;
end $$;
drop function danz_private.seis_room_log(jsonb,int,text);

-- Limpieza diaria: las salas caducadas hace más de un día se borran (con sus jugadores, mesa y señal).
select cron.schedule('danz-game-rooms-cleanup', '23 4 * * *', $$delete from danz_private.game_rooms where expires_at < now() - interval '1 day'$$);
notify pgrst, 'reload schema';
commit;
