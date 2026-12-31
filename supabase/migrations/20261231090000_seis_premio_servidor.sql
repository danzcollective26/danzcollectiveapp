begin;
-- SEIS, fase 3 del examen del 30/12: la partida con premio se juega entera en el servidor, como el online.
-- El móvil ya no conoce la semilla ni las manos de los rivales: no se puede trucar.
-- Puntos según el número de rivales, con los mismos topes de siempre (3 a la semana, 20 al año), y un contador.
-- Y la parte de comunidad de la fase 4 que necesita servidor: nombres limpios, echar, reacciones y quién invita.

-- 1. Especiales rehechas (examen del 30/12), iguales que en el móvil: Wishlist, Resaca, Vinilo, Jack Gordo entre dos y la IA de Luz estrobo.
create or replace function danz_private.seis_harm(s danz_private.seis_state, player int, effect text) returns danz_private.seis_state language plpgsql immutable set search_path='' as $$
declare seat danz_private.seis_seat;
begin
  if danz_private.seis_covered(s, player) then return s; end if;
  seat := s.seats[player+1];
  if seat.shield then seat.shield := false; return danz_private.seis_put(s, player, seat); end if;
  if effect = 'lock' then s.lock := 'jack'; return s; end if;
  if effect = 'draw1' then return danz_private.seis_draw(s, player, 1); end if;
  if effect = 'skip' then seat.skip := true; return danz_private.seis_put(s, player, seat); end if;
  if effect = 'resaca' then seat.resaca := true; return danz_private.seis_put(s, player, seat); end if;
  -- Vinilo rehecho: a ciegas y además roba una.
  if effect = 'blind' then seat.blind := true; seat.pending_draw := seat.pending_draw + 1; return danz_private.seis_put(s, player, seat); end if;
  if effect = 'plus2' then seat.pending_draw := seat.pending_draw + 2; return danz_private.seis_put(s, player, seat); end if;
  -- Jack Gordo: entre dos, tres cartas.
  seat.pending_draw := seat.pending_draw + case when cardinality(s.seats) = 2 then 3 else 4 end; seat.skip := true; return danz_private.seis_put(s, player, seat);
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
    if coalesce(cardinality(s.wish),0) = 2 then
      -- Wishlist rehecha: el siguiente se come la primera que queda (si no le cubre un pana o un escudo); el resto va al fondo del mazo.
      target := danz_private.seis_next(s); id := s.wish[1]; s.wish := s.wish[2:2];
      if danz_private.seis_covered(s, target) then s.wish := array_prepend(id, s.wish);
      elsif (s.seats[target+1]).shield then seat := s.seats[target+1]; seat.shield := false; s := danz_private.seis_put(s, target, seat); s.wish := array_prepend(id, s.wish);
      else seat := s.seats[target+1]; seat.hand := coalesce(seat.hand, '{}') || id; s := danz_private.seis_put(s, target, seat); end if;
      s.deck := s.wish || coalesce(s.deck, '{}'); s.wish := '{}'; return danz_private.seis_finish(s);
    end if;
    s.deck := coalesce(s.deck, '{}') || coalesce(s.wish, '{}'); s.wish := '{}'; return danz_private.seis_finish(s);
  elsif s.phase = 'order' then
    if action not in ('o0','o1') then raise exception 'phase' using errcode='22023'; end if;
    if action = 'o0' then for i in reverse coalesce(cardinality(s.wish),0)..1 loop s.deck := coalesce(s.deck, '{}') || s.wish[i]; end loop; else s.deck := coalesce(s.deck, '{}') || s.wish; end if;
    s.wish := '{}'; return danz_private.seis_finish(s);
  elsif s.phase = 'resaca' then
    if action = 'r0' then return danz_private.seis_finish(danz_private.seis_draw(s, s.current, 1));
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

create or replace function danz_private.seis_choose(s danz_private.seis_state, out state danz_private.seis_state, out action text) language plpgsql immutable set search_path='' as $$
declare easy boolean; legal int[]; lvl text; seat danz_private.seis_seat; options int[] := '{}'; i int; leader int;
begin
  state := s; seat := state.seats[state.current+1]; easy := seat.blind or state.level = 'facil'; lvl := case when seat.blind then 'facil' else state.level end;
  if state.phase = 'play' then
    legal := danz_private.seis_legal(state);
    if coalesce(cardinality(legal),0) = 0 then action := 'd'; return; end if;
    if easy then state.rng := danz_private.seis_rng(state.rng); action := 'p' || legal[(state.rng % cardinality(legal)) + 1]; return; end if;
    action := 'p' || legal[1];
    for i in 2..cardinality(legal) loop
      if danz_private.seis_score(state, legal[i], lvl) > danz_private.seis_score(state, substring(action from 2)::int, lvl) or (danz_private.seis_score(state, legal[i], lvl) = danz_private.seis_score(state, substring(action from 2)::int, lvl) and legal[i] < substring(action from 2)::int) then action := 'p' || legal[i]; end if;
    end loop;
    return;
  elsif state.phase = 'color' then
    if easy then state.rng := danz_private.seis_rng(state.rng); action := 'c' || (state.rng % 5); else action := 'c' || danz_private.seis_best_color(state); end if;
  elsif state.phase = 'demand' then action := 'y' || case when easy then '-' else danz_private.seis_demand(state) end;
  elsif state.phase = 'panas-who' then
    for i in 0..cardinality(state.seats)-1 loop if i <> state.current then options := options || i; end if; end loop;
    if easy then state.rng := danz_private.seis_rng(state.rng); action := 'a' || options[(state.rng % cardinality(options)) + 1]; else action := 'a' || danz_private.seis_target(state); end if;
  elsif state.phase = 'panas-how' then
    if easy then state.rng := danz_private.seis_rng(state.rng); action := 'm' || (state.rng % 2);
    else action := 'm' || case when coalesce(cardinality(seat.hand),0) <= coalesce(cardinality((state.seats[danz_private.seis_target(state)+1]).hand),0) then 0 else 1 end; end if;
  elsif state.phase = 'wishlist' then
    if easy then state.rng := danz_private.seis_rng(state.rng); action := 'w' || (state.rng % cardinality(state.wish)); else action := 'w' || danz_private.seis_best_index(state.wish); end if;
  elsif state.phase = 'order' then
    if easy or state.level <> 'dificil' then action := 'o0';
    else action := 'o' || case when danz_private.seis_base(state.wish[1]) <= danz_private.seis_base(state.wish[2]) then 0 else 1 end; end if;
  elsif state.phase = 'resaca' then action := case when easy then 'r0' else 'r1' end;
  elsif state.phase = 'discard' then
    if easy then state.rng := danz_private.seis_rng(state.rng); action := 'q' || seat.hand[(state.rng % cardinality(seat.hand)) + 1]; else action := 'q' || danz_private.seis_worst(seat.hand); end if;
  elsif state.phase = 'strobe' then
    if easy then state.rng := danz_private.seis_rng(state.rng); action := 'l' || (state.rng % cardinality(state.strobe));
    else
      for i in 1..cardinality(state.strobe) loop if (state.strobe[i]).player = state.current then action := 'l' || (i - 1); exit; end if; end loop;
      if action is null then action := 'l' || danz_private.seis_best_index(danz_private.seis_show_ids(state.strobe)); end if;
    end if;
  elsif state.phase = 'give' then
    -- Luz estrobo: la IA regala su propia carta al que va ganando, en vez de quedarse una ajena.
    if easy or state.give is null or (state.strobe[state.give+1]).player <> state.current then action := 'g-';
    else
      leader := -1;
      for i in 0..cardinality(state.seats)-1 loop
        if i <> state.current and (leader < 0 or coalesce(cardinality((state.seats[i+1]).hand),0) < coalesce(cardinality((state.seats[leader+1]).hand),0)) then leader := i; end if;
      end loop;
      action := 'g' || leader;
    end if;
  elsif state.phase = 'yeppo' then
    if easy then state.rng := danz_private.seis_rng(state.rng); action := case when state.rng % 2 = 0 then 'e0' else 'e1' end;
    else action := case when danz_private.seis_pressure(state) <= 2 then 'e0' else 'e1' end; end if;
  elsif state.phase = 'boon' then
    if easy then state.rng := danz_private.seis_rng(state.rng); action := case when state.rng % 2 = 0 then 'b0' else 'b1' end;
    else action := case when danz_private.seis_pressure(state) <= 2 then 'b0' else 'b1' end; end if;
  else action := 'n'; end if;
end $$;





-- 2. Mesas con premio: una sala con una persona y rivales de la casa, que se juega una sola vez.
alter table danz_private.game_rooms add column if not exists prize boolean not null default false;
alter table danz_private.seis_awards drop constraint if exists seis_awards_points_check;
alter table danz_private.seis_awards add constraint seis_awards_points_check check (points between 0 and 10);

create or replace function danz_private.seis_prize_points(p_opponents int) returns int language sql immutable set search_path='' as $$
  select case p_opponents when 1 then 4 when 2 then 7 else 10 end
$$;

create or replace function danz_private.seis_room_start(p_room uuid) returns void language plpgsql security definer set search_path='' as $$
declare r danz_private.game_rooms; humans int; total int; s danz_private.seis_state; seat danz_private.seis_seat; i int;
begin
  select * into r from danz_private.game_rooms where id = p_room;
  select count(*) into humans from danz_private.game_room_players where room_id = p_room and left_at is null;
  total := case when r.bots then r.seats else humans end;
  if (humans < 2 and not r.prize) or humans < 1 or humans > total or total > 4 then raise exception 'Need two players' using errcode='22023'; end if;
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

create or replace function danz_private.room_start(p_room uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare l record;
begin
  select * into l from danz_private.room_lock(p_room);
  if (l.r).host <> (l.me).user_id then raise exception 'Only the host starts' using errcode='42501'; end if;
  if (l.r).prize then raise exception 'Prize table plays once' using errcode='55000'; end if;
  if (l.r).status not in ('lobby','over') then raise exception 'Room busy' using errcode='55000'; end if;
  update danz_private.game_rooms set expires_at = greatest(expires_at, clock_timestamp() + interval '3 hours') where id = p_room;
  update danz_private.game_room_players set seat = null where room_id = p_room and left_at is not null;
  if (l.r).game = 'seis' then perform danz_private.seis_room_start(p_room); end if;
  perform danz_private.room_bump(p_room);
  return danz_private.room_view(p_room);
end $$;

create or replace function danz_private.room_view(p_room uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := danz_private.points_user(); r danz_private.game_rooms; me danz_private.game_room_players; players jsonb;
begin
  select * into r from danz_private.game_rooms where id = p_room;
  if not found then raise exception 'Room unavailable' using errcode='42501'; end if;
  select * into me from danz_private.game_room_players where room_id = p_room and user_id = u and left_at is null;
  if not found then raise exception 'Room unavailable' using errcode='42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('alias', alias, 'seat', seat, 'me', user_id = me.user_id, 'host', user_id = r.host, 'wins', wins, 'left', left_at is not null, 'react', react, 'react_n', react_n) order by joined_at, user_id), '[]'::jsonb)
    into players from danz_private.game_room_players where room_id = p_room and (left_at is null or (seat is not null and r.status in ('playing','over')));
  return jsonb_build_object(
    'id', r.id, 'code', r.code, 'game', r.game, 'status', case when r.status <> 'closed' and r.expires_at <= clock_timestamp() then 'closed' else r.status end,
    'seats', r.seats, 'bots', r.bots, 'version', r.version, 'round', r.round, 'deadline', r.deadline, 'now', clock_timestamp(),
    'host', r.host = me.user_id, 'me', me.seat, 'players', players,
    'prize', r.prize, 'award', case when r.prize then (select jsonb_build_object('won', x.won, 'points', coalesce(x.points, 0), 'reason', coalesce(x.reason, 'lost')) from danz_private.seis_runs x where x.id = r.id and x.submitted_at is not null) else null end,
    'game_state', case when r.game = 'seis' and r.round > 0 then danz_private.seis_room_view(p_room, me.seat) else null end
  );
end $$;

create or replace function danz_private.seis_prize_start(p_opponents int, p_alias text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := danz_private.points_user(); a text := danz_private.room_alias(p_alias); c text; room uuid; tries int;
  wk date := date_trunc('week', clock_timestamp() at time zone 'Europe/Madrid')::date;
begin
  if p_opponents not between 1 and 3 then raise exception 'Invalid SEIS match' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(u::text, 126));
  if (select count(*) from danz_private.seis_runs where user_id = u and started_at > clock_timestamp() - interval '1 hour') >= 30 then raise exception 'Hourly game limit' using errcode='54000'; end if;
  -- Solo una mesa con premio abierta: la anterior se da por abandonada.
  update danz_private.seis_runs set abandoned = true where user_id = u and submitted_at is null and not abandoned;
  update danz_private.game_rooms set status = 'closed', deadline = null where host = u and prize and status in ('lobby','playing');
  for tries in 1..20 loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1,5));
    exit when not exists (select 1 from danz_private.game_rooms where code = c);
  end loop;
  insert into danz_private.game_rooms(code, game, host, seats, bots, prize, expires_at) values (c, 'seis', u, p_opponents + 1, true, true, clock_timestamp() + interval '45 minutes') returning id into room;
  insert into danz_private.game_room_players(room_id, user_id, alias) values (room, u, a);
  insert into danz_private.seis_runs(id, user_id, alias, opponents, level, seed, week_start, expires_at)
  values (room, u, a, p_opponents, 'normal', 1, wk, clock_timestamp() + interval '45 minutes');
  perform danz_private.seis_room_start(room);
  perform danz_private.room_bump(room);
  return danz_private.room_view(room);
end $$;

-- Al terminar una mesa con premio se apunta el resultado y, si ganas, los puntos (con los topes).
create or replace function danz_private.seis_prize_settle() returns trigger language plpgsql security definer set search_path='' as $$
declare s danz_private.seis_state; r danz_private.seis_runs; v_won boolean; amount int := 0; why text := 'lost'; yr int;
begin
  select * into r from danz_private.seis_runs where id = new.id for update;
  if not found or r.submitted_at is not null or r.abandoned then return new; end if;
  s := (select x.state from danz_private.seis_room_states x where x.room_id = new.id);
  v_won := s.phase = 'over' and s.winner = 0 and coalesce(cardinality((s.seats[1]).hand),0) = 0 and not s.capped;
  -- Si te fuiste o te echó el reloj, la casa jugó por ti: no cuenta.
  if exists (select 1 from danz_private.game_room_players p where p.room_id = new.id and p.user_id = r.user_id and p.left_at is not null) then v_won := false; end if;
  if v_won then
    yr := extract(year from r.week_start)::int; amount := danz_private.seis_prize_points(r.opponents); why := 'awarded';
    if (select count(*) from danz_private.seis_awards a where a.user_id = r.user_id and a.reward_year = yr and a.points > 0) >= 20 then amount := 0; why := 'year-limit';
    elsif (select count(*) from danz_private.seis_awards a where a.user_id = r.user_id and a.week_start = r.week_start and a.points > 0) >= 3 then amount := 0; why := 'week-limit'; end if;
    insert into danz_private.seis_awards(run_id, user_id, week_start, points, reason, reward_year) values (r.id, r.user_id, r.week_start, amount, why, yr);
  end if;
  update danz_private.seis_runs set submitted_at = clock_timestamp(), won = v_won, turns = s.step, points = amount, reason = why where id = r.id;
  return new;
end $$;
drop trigger if exists seis_prize_settle on danz_private.game_rooms;
create trigger seis_prize_settle after update of status on danz_private.game_rooms
  for each row when (new.prize and old.status = 'playing' and new.status = 'over') execute function danz_private.seis_prize_settle();

-- Contador: cuántas victorias con premio quedan esta semana y este año.
create or replace function danz_private.seis_prize_status() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid := danz_private.points_user(); wk date := date_trunc('week', clock_timestamp() at time zone 'Europe/Madrid')::date;
begin
  return jsonb_build_object(
    'week', (select count(*) from danz_private.seis_awards a where a.user_id = u and a.week_start = wk and a.points > 0), 'week_max', 3,
    'year', (select count(*) from danz_private.seis_awards a where a.user_id = u and a.reward_year = extract(year from wk)::int and a.points > 0), 'year_max', 20,
    'points', jsonb_build_array(danz_private.seis_prize_points(1), danz_private.seis_prize_points(2), danz_private.seis_prize_points(3)));
end $$;

create or replace function public.danz_seis_prize_start(p_opponents int, p_alias text) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.seis_prize_start(p_opponents, p_alias) $$;
create or replace function public.danz_seis_prize_status() returns jsonb language sql security invoker set search_path='' as $$ select danz_private.seis_prize_status() $$;
revoke all on function danz_private.seis_prize_settle() from public, anon, authenticated;
revoke all on function danz_private.seis_prize_points(int) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['danz_private.seis_prize_start(int,text)', 'danz_private.seis_prize_status()', 'public.danz_seis_prize_start(int,text)', 'public.danz_seis_prize_status()']
  loop execute format('revoke all on function %s from public, anon; grant execute on function %s to authenticated', f, f); end loop;
end $$;

-- 3. Comunidad (fase 4): nombres limpios, echar de la mesa, reacciones fijas y saber quién invita.
alter table danz_private.game_room_players add column if not exists kicked boolean not null default false;
alter table danz_private.game_room_players add column if not exists react text;
alter table danz_private.game_room_players add column if not exists react_n int not null default 0;
alter table danz_private.game_room_players add column if not exists react_at timestamptz;

-- Nombres en la mesa: sin insultos ni palabras feas, aunque se escriban con números (3 por e, 4 por a...).
create or replace function danz_private.room_alias(p_alias text) returns text language plpgsql immutable set search_path='' as $$
declare a text := upper(btrim(coalesce(p_alias, ''))); plain text;
begin
  if length(a) not between 2 and 14 or a ~ '[@<>[:cntrl:]]' then raise exception 'Invalid alias' using errcode='22023'; end if;
  plain := translate(lower(a), 'áéíóúüàèìòùñ0134578$@', 'aeiouuaeiounoieastbsa');
  plain := regexp_replace(plain, '[^a-z]', '', 'g');
  if plain ~ '(puta|puto|polla|coño|cono|joder|mierda|cabron|maricon|zorra|gilipolla|subnormal|retrasad|follar|nazi|hitler|negrata|sudaca|mongol|porno|chocho|fuck|shit|bitch|nigg|cunt|dick|whore)' then
    raise exception 'Invalid alias' using errcode='22023';
  end if;
  return a;
end $$;

create or replace function danz_private.room_join(p_code text, p_alias text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid := danz_private.points_user(); a text := danz_private.room_alias(p_alias); r danz_private.game_rooms; p danz_private.game_room_players;
begin
  select * into r from danz_private.game_rooms where code = upper(btrim(coalesce(p_code, ''))) for update;
  if not found or r.status = 'closed' or r.expires_at <= clock_timestamp() then raise exception 'Room not found' using errcode='P0002'; end if;
  select * into p from danz_private.game_room_players where room_id = r.id and user_id = u;
  if found and p.kicked then raise exception 'Room not found' using errcode='P0002'; end if;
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

-- Echar a alguien: solo quien abrió la mesa. Si la partida va en marcha, su asiento pasa a Yeppo. No puede volver a entrar.
create or replace function danz_private.room_kick(p_room uuid, p_alias text) returns jsonb language plpgsql security definer set search_path='' as $$
declare l record; target uuid; target_seat int;
begin
  select * into l from danz_private.room_lock(p_room);
  if (l.r).host <> (l.me).user_id then raise exception 'Only the host kicks' using errcode='42501'; end if;
  if (l.r).prize then raise exception 'Prize table' using errcode='55000'; end if;
  select user_id, seat into target, target_seat from danz_private.game_room_players where room_id = p_room and alias = upper(btrim(coalesce(p_alias, ''))) and left_at is null and user_id <> (l.me).user_id order by joined_at limit 1;
  if target is null then raise exception 'Seat not found' using errcode='22023'; end if;
  update danz_private.game_room_players set left_at = clock_timestamp(), kicked = true where room_id = p_room and user_id = target;
  if (l.r).status = 'playing' and (l.r).game = 'seis' and target_seat is not null then perform danz_private.seis_room_bot(p_room, target_seat); end if;
  perform danz_private.room_settle(p_room, target, (l.r).status);
  perform danz_private.room_bump(p_room);
  return danz_private.room_view(p_room);
end $$;
-- Sin texto libre: seis reacciones fijas, y como mucho una cada dos segundos.
create or replace function danz_private.room_react(p_room uuid, p_react text) returns jsonb language plpgsql security definer set search_path='' as $$
declare l record;
begin
  if p_react not in ('👏','😂','😱','🔥','😴','🌸') then raise exception 'Invalid reaction' using errcode='22023'; end if;
  select * into l from danz_private.room_lock(p_room);
  if (l.me).react_at is not null and (l.me).react_at > clock_timestamp() - interval '2 seconds' then return danz_private.room_view(p_room); end if;
  update danz_private.game_room_players set react = p_react, react_n = react_n + 1, react_at = clock_timestamp() where room_id = p_room and user_id = (l.me).user_id;
  perform danz_private.room_bump(p_room);
  return danz_private.room_view(p_room);
end $$;
-- Quien llega por un enlace ve quién le invita y si hay sitio, aunque aún no tenga cuenta.
create or replace function danz_private.room_peek(p_code text) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare r danz_private.game_rooms; host_alias text; taken int;
begin
  select * into r from danz_private.game_rooms where code = upper(btrim(coalesce(p_code, ''))) and not prize;
  if not found or r.status = 'closed' or r.expires_at <= clock_timestamp() then return null; end if;
  select alias into host_alias from danz_private.game_room_players where room_id = r.id and user_id = r.host;
  select count(*) into taken from danz_private.game_room_players where room_id = r.id and left_at is null;
  return jsonb_build_object('host', host_alias, 'seats', r.seats, 'taken', taken, 'status', r.status);
end $$;
create or replace function public.danz_room_kick(p_room uuid, p_alias text) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_kick(p_room, p_alias) $$;
create or replace function public.danz_room_react(p_room uuid, p_react text) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_react(p_room, p_react) $$;
create or replace function public.danz_room_peek(p_code text) returns jsonb language sql security invoker set search_path='' as $$ select danz_private.room_peek(p_code) $$;
do $$
declare f text;
begin
  foreach f in array array['danz_private.room_kick(uuid,text)', 'danz_private.room_react(uuid,text)', 'public.danz_room_kick(uuid,text)', 'public.danz_room_react(uuid,text)']
  loop execute format('revoke all on function %s from public, anon; grant execute on function %s to authenticated', f, f); end loop;
  foreach f in array array['danz_private.room_peek(text)', 'public.danz_room_peek(text)']
  loop execute format('revoke all on function %s from public; grant execute on function %s to anon, authenticated', f, f); end loop;
end $$;
notify pgrst, 'reload schema';
commit;
