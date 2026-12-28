-- Aforo del directo: aplicada el 28/12/2026 por el propietario desde el editor SQL de «danzcollectiveapp Project» y comprobada. No figura en schema_migrations: no repetirla.
--
-- El plan gratuito de Supabase reparte 100 mensajes por segundo entre toda la app y, si se pasan, corta conexiones.
-- Por eso una partida en directo solo empieza si cabe. Si no, espera su turno por orden y entra sola cuando acaba otra.
-- * Quien ya juega nunca pierde el sitio por la llegada de otros.
-- * No se guarda quién juega: solo una clave al azar por sala, el juego y cuándo se vio por última vez.
begin;

create table danz_private.live_turns (
  key uuid primary key,
  game text not null,
  -- Mensajes por segundo que gasta la partida, contando cada entrega.
  cost smallint not null check (cost between 1 and 100),
  asked_at timestamptz not null default clock_timestamp(),
  granted_at timestamptz,
  seen_at timestamptz not null default clock_timestamp()
);
create index live_turns_order_idx on danz_private.live_turns(granted_at, asked_at);
alter table danz_private.live_turns enable row level security;
revoke all on danz_private.live_turns from public, anon, authenticated;

-- Lo que gastan el hotel (según cuánta gente comparte sala) y las mesas de SEIS, que no pasan por la cola.
create function danz_private.live_others() returns integer
language sql stable security definer set search_path = '' as $$
  select (select coalesce(ceil(sum(n * n) / 3.0), 0)::integer from (
      select count(*) as n from danz_private.hotel_seats where seen_at > now() - interval '70 seconds' group by place, room having count(*) > 1) t)
    + (select 2 * count(*)::integer from danz_private.game_rooms where status = 'playing' and updated_at > now() - interval '2 minutes')
$$;

-- Pide sitio, lo conserva o dice qué puesto se tiene en la cola. Quien espera llama cada 4 segundos; quien juega, cada 15.
create function public.danz_live_turn(p_key uuid, p_game text, p_size integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_cost integer := case p_game when 'tekno-ko' then 60 when 'merendola' then case when p_size > 2 then 80 else 34 end when 'rey-del-cano' then 44 when 'letra-pequena' then 4 end;
  v_light boolean := v_cost < 10;
  v_me danz_private.live_turns%rowtype; v_ahead integer; v_mine integer; v_all integer;
begin
  if p_key is null or v_cost is null or p_size is null or p_size not between 2 and 4 then raise exception 'Invalid turn' using errcode = '22023'; end if;
  -- De uno en uno: contar y dar sitio no se pueden mezclar.
  perform pg_advisory_xact_lock(hashtext('danz_live_turns'));
  delete from danz_private.live_turns where seen_at < clock_timestamp() - case when granted_at is null then interval '20 seconds' else interval '50 seconds' end
    or granted_at < clock_timestamp() - interval '3 hours';
  update danz_private.live_turns set seen_at = clock_timestamp() where key = p_key returning * into v_me;
  if v_me.granted_at is not null then return jsonb_build_object('state', 'in'); end if;
  if v_me.key is null then
    if (select count(*) from danz_private.live_turns where granted_at is null) >= 12 then return jsonb_build_object('state', 'full'); end if;
    insert into danz_private.live_turns(key, game, cost) values (p_key, p_game, v_cost) returning * into v_me;
  end if;
  -- Los juegos que casi no gastan llevan su propia cola: no esperan a que acabe un combate.
  select count(*) into v_ahead from danz_private.live_turns where granted_at is null and (cost < 10) = v_light and asked_at < v_me.asked_at;
  select coalesce(sum(cost) filter (where (cost < 10) = v_light), 0), coalesce(sum(cost), 0) into v_mine, v_all from danz_private.live_turns where granted_at is not null;
  if v_ahead = 0 and v_all + v_me.cost + danz_private.live_others() <= 96
    and (case when v_light then v_mine < 16 or not exists (select 1 from danz_private.live_turns where granted_at is null and cost >= 10) else v_mine + v_me.cost <= 84 end) then
    update danz_private.live_turns set granted_at = clock_timestamp() where key = p_key;
    return jsonb_build_object('state', 'in');
  end if;
  return jsonb_build_object('state', 'wait', 'place', v_ahead + 1);
end $$;

create function public.danz_live_leave(p_key uuid) returns void
language sql security definer set search_path = '' as $$ delete from danz_private.live_turns where key = p_key $$;

-- El hotel también cede: con partidas en marcha, no entra más gente de la que cabe. La app ya sabe qué hacer con «lleno»: se entra a solas.
alter function danz_private.hotel_pulse(uuid, text, text, boolean, text, boolean) rename to hotel_pulse_seat;
create function danz_private.hotel_pulse(p_tab uuid, p_place text, p_name text, p_open boolean, p_kind text, p_enter boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := danz_private.hotel_user(); v_games integer; v_n integer;
begin
  perform pg_advisory_xact_lock(hashtext('danz_live_turns'));
  select coalesce(sum(cost), 0) into v_games from danz_private.live_turns where granted_at is not null and seen_at > clock_timestamp() - interval '50 seconds';
  if v_games > 0 and not exists (select 1 from danz_private.hotel_seats where user_id = v_user and place = p_place and seen_at > now() - interval '70 seconds') then
    select count(*) into v_n from danz_private.hotel_seats where place = p_place and user_id <> v_user and seen_at > now() - interval '70 seconds';
    -- Uno más en una sala de n suma 2n + 1 al cuadrado de la sala.
    if v_n > 0 and v_games + danz_private.live_others() + ceil((2 * least(v_n, 9) + 1) / 3.0) > 96 then
      delete from danz_private.hotel_seats where user_id = v_user;
      return jsonb_build_object('me', (select pub from danz_private.hotel_people where user_id = v_user), 'state', 'full') || danz_private.hotel_census(v_user);
    end if;
  end if;
  return danz_private.hotel_pulse_seat(p_tab, p_place, p_name, p_open, p_kind, p_enter);
end $$;

revoke all on function danz_private.live_others(), danz_private.hotel_pulse(uuid, text, text, boolean, text, boolean), danz_private.hotel_pulse_seat(uuid, text, text, boolean, text, boolean),
  public.danz_live_turn(uuid, text, integer), public.danz_live_leave(uuid) from public, anon, authenticated;
grant execute on function danz_private.hotel_pulse(uuid, text, text, boolean, text, boolean) to authenticated;
-- Sin cuenta también se juega en directo, así que también se hace cola.
grant execute on function public.danz_live_turn(uuid, text, integer), public.danz_live_leave(uuid) to anon, authenticated;

commit;
notify pgrst, 'reload schema';
