-- Aplicada en «danzcollectiveapp Project» el 20/12/2026 con aprobación del propietario.
-- Clasificación del reto diario de DANZ Collecta entre amigos («crews» con código).
--
-- Privacidad:
-- * Participar es opcional: la persona crea una crew o entra con un código que le pasan.
-- * Solo se guarda el día (AAAAMMDD), los segundos, las estrellas, los intentos y un alias que escribe
--   la propia persona. Nunca nombre, correo, foto, perfil ni identificador visible.
-- * No hay listado público ni búsqueda: solo los miembros de una crew ven su tabla, y solo de los últimos 7 días.
-- * Una crew tiene como mucho 20 miembros y cada persona está en 5 como mucho. Al salir dejas de aparecer en su tabla.
-- * Los resultados se borran a los 8 días.
--   Las crews sin actividad en 60 días se borran. Borrar la cuenta lo borra todo.
-- * Las tablas viven en danz_private sin acceso directo; todo pasa por funciones con validación.

begin;

create extension if not exists pgcrypto with schema extensions;

create table if not exists danz_private.collecta_crews (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  owner uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  active_at timestamptz not null default clock_timestamp()
);
create table if not exists danz_private.collecta_crew_members (
  code text not null references danz_private.collecta_crews (code) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  alias text not null check (char_length(alias) between 2 and 12 and alias ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]+$'),
  joined_at timestamptz not null default clock_timestamp(),
  primary key (code, user_id)
);
create index if not exists collecta_crew_members_user on danz_private.collecta_crew_members (user_id);
create table if not exists danz_private.collecta_daily_results (
  user_id uuid not null references auth.users (id) on delete cascade,
  day integer not null check (day between 20260101 and 20991231),
  seconds integer not null check (seconds between 5 and 3600),
  stars smallint not null check (stars between 0 and 3),
  tries smallint not null check (tries between 1 and 999),
  saved_at timestamptz not null default clock_timestamp(),
  primary key (user_id, day)
);
alter table danz_private.collecta_crews enable row level security;
alter table danz_private.collecta_crew_members enable row level security;
alter table danz_private.collecta_daily_results enable row level security;
revoke all on danz_private.collecta_crews, danz_private.collecta_crew_members, danz_private.collecta_daily_results from public, anon, authenticated;

create or replace function danz_private.collecta_member() returns uuid language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is not null and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then auth.uid() end
$$;

-- Create a crew and join it with an alias. Returns the code to share.
create or replace function public.collecta_crew_create(p_alias text)
returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := danz_private.collecta_member(); c text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; tries integer := 0;
begin
  if u is null then raise exception 'Sign in to create a crew' using errcode = '42501'; end if;
  if (select count(*) from danz_private.collecta_crews where owner = u) >= 3 then raise exception 'Too many crews' using errcode = '54000'; end if;
  delete from danz_private.collecta_crews where active_at < clock_timestamp() - interval '60 days';
  loop
    c := (select string_agg(substr(alphabet, 1 + get_byte(b, i) % 32, 1), '' order by i) from (select extensions.gen_random_bytes(6) as b) r, generate_series(0, 5) i);
    exit when not exists (select 1 from danz_private.collecta_crews where code = c);
    tries := tries + 1; if tries > 8 then raise exception 'Try again' using errcode = '40001'; end if;
  end loop;
  insert into danz_private.collecta_crews (code, owner) values (c, u);
  insert into danz_private.collecta_crew_members (code, user_id, alias) values (c, u, btrim(p_alias));
  return c;
end;$$;

create or replace function public.collecta_crew_join(p_code text, p_alias text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := danz_private.collecta_member(); c text := upper(btrim(coalesce(p_code, '')));
begin
  if u is null then raise exception 'Sign in to join' using errcode = '42501'; end if;
  if c !~ '^[A-HJ-NP-Z2-9]{6}$' or not exists (select 1 from danz_private.collecta_crews where code = c) then return false; end if;
  if (select count(*) from danz_private.collecta_crew_members where code = c) >= 20 then raise exception 'Crew is full' using errcode = '54000'; end if;
  if not exists (select 1 from danz_private.collecta_crew_members where code = c and user_id = u)
     and (select count(*) from danz_private.collecta_crew_members where user_id = u) >= 5 then raise exception 'Too many crews' using errcode = '54000'; end if;
  insert into danz_private.collecta_crew_members (code, user_id, alias) values (c, u, btrim(p_alias))
  on conflict (code, user_id) do update set alias = excluded.alias;
  return true;
end;$$;

create or replace function public.collecta_crew_leave(p_code text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := danz_private.collecta_member();
begin
  if u is null then return false; end if;
  delete from danz_private.collecta_crew_members where user_id = u and code = upper(btrim(p_code));
  if not found then return false; end if;
  -- An empty crew disappears with its code.
  delete from danz_private.collecta_crews c where c.code = upper(btrim(p_code)) and not exists (select 1 from danz_private.collecta_crew_members m where m.code = c.code);
  return true;
end;$$;

-- Save today's best (keeps the best time; counts tries). Only today or yesterday (time zones).
create or replace function public.collecta_daily_save(p_day integer, p_seconds integer, p_stars integer, p_tries integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := danz_private.collecta_member(); today integer := to_char(clock_timestamp() at time zone 'Europe/Madrid', 'YYYYMMDD')::integer;
begin
  if u is null then return false; end if;
  if p_day not in (today, to_char((clock_timestamp() at time zone 'Europe/Madrid') - interval '1 day', 'YYYYMMDD')::integer)
     or p_seconds not between 5 and 3600 or p_stars not between 0 and 3 or p_tries not between 1 and 999
  then raise exception 'Invalid result' using errcode = '22023'; end if;
  delete from danz_private.collecta_daily_results where day < to_char((clock_timestamp() at time zone 'Europe/Madrid') - interval '8 days', 'YYYYMMDD')::integer;
  insert into danz_private.collecta_daily_results (user_id, day, seconds, stars, tries) values (u, p_day, p_seconds, p_stars, p_tries)
  on conflict (user_id, day) do update set
    -- Keep the best run as a whole (more stars, then less time) so a quick loss never mixes with a win's stars.
    seconds = case when (excluded.stars, -excluded.seconds) > (danz_private.collecta_daily_results.stars, -danz_private.collecta_daily_results.seconds) then excluded.seconds else danz_private.collecta_daily_results.seconds end,
    stars = greatest(danz_private.collecta_daily_results.stars, excluded.stars),
    tries = greatest(danz_private.collecta_daily_results.tries, excluded.tries), saved_at = clock_timestamp();
  update danz_private.collecta_crews set active_at = clock_timestamp() where code in (select code from danz_private.collecta_crew_members where user_id = u);
  return true;
end;$$;

-- Your crews: code, your alias there and how many are in it. Nothing about other members.
create or replace function public.collecta_crew_mine()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', m.code, 'alias', m.alias, 'members', (select count(*) from danz_private.collecta_crew_members x where x.code = m.code)) order by m.joined_at), '[]'::jsonb)
  from danz_private.collecta_crew_members m where m.user_id = danz_private.collecta_member()
$$;

-- A crew's board for one day: alias, seconds, stars and tries of members only. Callers must be members.
create or replace function public.collecta_crew_board(p_code text, p_day integer)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := danz_private.collecta_member(); c text := upper(btrim(coalesce(p_code, '')));
begin
  if u is null or not exists (select 1 from danz_private.collecta_crew_members where code = c and user_id = u) then return null; end if;
  if p_day < to_char((clock_timestamp() at time zone 'Europe/Madrid') - interval '7 days', 'YYYYMMDD')::integer then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('alias', m.alias, 'seconds', r.seconds, 'stars', r.stars, 'tries', r.tries, 'me', m.user_id = u) order by r.stars desc, r.seconds)
    from danz_private.collecta_crew_members m join danz_private.collecta_daily_results r on r.user_id = m.user_id and r.day = p_day
    where m.code = c), '[]'::jsonb);
end;$$;

revoke all on function danz_private.collecta_member() from public, anon, authenticated;
revoke all on function public.collecta_crew_create(text), public.collecta_crew_join(text, text), public.collecta_crew_leave(text), public.collecta_crew_mine(),
  public.collecta_daily_save(integer, integer, integer, integer), public.collecta_crew_board(text, integer) from public, anon;
grant execute on function public.collecta_crew_create(text), public.collecta_crew_join(text, text), public.collecta_crew_leave(text), public.collecta_crew_mine(),
  public.collecta_daily_save(integer, integer, integer, integer), public.collecta_crew_board(text, integer) to authenticated;

commit;
notify pgrst, 'reload schema';
