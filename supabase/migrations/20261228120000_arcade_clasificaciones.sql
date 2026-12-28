-- Aplicada el 28/12/2026 en «danzcollectiveapp Project» desde el editor SQL (no figura en schema_migrations: no repetirla).
-- Clasificaciones de ARCADANZ: una tabla por juego, de la semana y de siempre (o solo de hoy en los retos).
--
-- Privacidad:
-- * Participar es opcional. La persona escribe un alias y acepta; hasta entonces no se guarda nada suyo.
-- * Solo se guarda el alias, la mejor marca de cada tabla y cuándo se hizo. Nunca nombre, correo, foto ni Instagram.
-- * Ven las tablas las cuentas con sesión iniciada: alias y marca, sin ningún identificador.
-- * «Dejar de salir» borra el alias y todas sus marcas. Borrar la cuenta, también.
-- * Las marcas de un día se borran a los 8 días y las de una semana a las 8 semanas.
-- * Las tablas viven en danz_private sin acceso directo; todo pasa por funciones con validación.
--
-- La marca la envía el juego, así que alguien con conocimientos podría inventarse una: por eso estas tablas
-- no dan DANZPOINTS ni premios. Hay un tope por tabla y un límite de envíos.
-- Para quitar a alguien desde el editor SQL: delete from danz_private.arcade_players where lower(alias) = lower('ALIAS');

begin;

create table if not exists danz_private.arcade_boards (
  id text primary key check (id ~ '^[a-z0-9-]{3,32}$'),
  daily boolean not null default false,
  lower_better boolean not null default false,
  min_score integer not null default 1,
  max_score integer not null,
  check (min_score > 0 and max_score > min_score)
);
create table if not exists danz_private.arcade_players (
  user_id uuid primary key references auth.users (id) on delete cascade,
  alias text not null check (char_length(alias) between 2 and 12 and alias ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ_.-]+( [A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ_.-]+)*$'),
  joined_at timestamptz not null default clock_timestamp(),
  window_start timestamptz not null default clock_timestamp(),
  sent integer not null default 0
);
-- Two people cannot carry the same alias, whatever the capitals.
create unique index if not exists arcade_players_alias on danz_private.arcade_players (lower(alias));
-- period: 0 = always; otherwise the day (AAAAMMDD), or the Monday of the week, in Madrid.
create table if not exists danz_private.arcade_scores (
  board text not null references danz_private.arcade_boards (id) on delete cascade,
  period integer not null,
  user_id uuid not null references danz_private.arcade_players (user_id) on delete cascade,
  score integer not null,
  saved_at timestamptz not null default clock_timestamp(),
  primary key (board, period, user_id)
);
create index if not exists arcade_scores_rank on danz_private.arcade_scores (board, period, score);
create index if not exists arcade_scores_user on danz_private.arcade_scores (user_id);
alter table danz_private.arcade_boards enable row level security;
alter table danz_private.arcade_players enable row level security;
alter table danz_private.arcade_scores enable row level security;
revoke all on danz_private.arcade_boards, danz_private.arcade_players, danz_private.arcade_scores from public, anon, authenticated;

insert into danz_private.arcade_boards (id, daily, lower_better, min_score, max_score) values
  ('vinyl-cut', false, false, 1, 50000000),
  ('destruccion', false, false, 1, 50000000),
  ('jack-fuga', false, false, 1, 50000000),
  ('maleta-libre', false, false, 1, 5000000),
  ('maleta-hoy', true, false, 1, 5000000),
  ('llaves-casa', false, false, 1, 50000000),
  ('llaves-hoy', true, false, 1, 50000000),
  ('pinball-antro', false, false, 1, 500000000),
  ('pinball-amazonia', false, false, 1, 500000000),
  ('pinball-shango', false, false, 1, 500000000),
  ('bafle-calle', false, false, 1, 5000000),
  ('bafle-metro', false, false, 1, 5000000),
  ('bafle-garaje', false, false, 1, 5000000),
  ('bafle-azotea', false, false, 1, 5000000),
  ('drop-tranquila', false, false, 1, 999),
  ('drop-normal', false, false, 1, 999),
  ('drop-lleno', false, false, 1, 999),
  ('danzporter-hoy', true, true, 20000, 180000)
on conflict (id) do update set daily = excluded.daily, lower_better = excluded.lower_better, min_score = excluded.min_score, max_score = excluded.max_score;

create or replace function danz_private.arcade_account() returns uuid language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is not null and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then auth.uid() end
$$;
create or replace function danz_private.arcade_day(p_back integer default 0) returns integer language sql stable set search_path = '' as $$
  select to_char((clock_timestamp() at time zone 'Europe/Madrid')::date - p_back, 'YYYYMMDD')::integer
$$;
create or replace function danz_private.arcade_week(p_day integer) returns integer language sql immutable set search_path = '' as $$
  select to_char(date_trunc('week', to_date(p_day::text, 'YYYYMMDD')::timestamp), 'YYYYMMDD')::integer
$$;

-- Your alias on the boards, or null while you have not joined.
create or replace function public.arcade_me() returns text language sql stable security definer set search_path = '' as $$
  select alias from danz_private.arcade_players where user_id = danz_private.arcade_account()
$$;

-- Join, or change your alias. Returns the alias kept.
create or replace function public.arcade_join(p_alias text) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := danz_private.arcade_account(); a text := regexp_replace(btrim(coalesce(p_alias, '')), '\s+', ' ', 'g');
begin
  if u is null then raise exception 'Sign in to join' using errcode = '42501'; end if;
  insert into danz_private.arcade_players (user_id, alias) values (u, a)
  on conflict (user_id) do update set alias = excluded.alias;
  return a;
end;$$;

create or replace function public.arcade_leave() returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from danz_private.arcade_players where user_id = danz_private.arcade_account();
  return found;
end;$$;

-- Keeps your best mark. p_day is the day it was played (AAAAMMDD), so a run kept while offline lands in its own week.
create or replace function public.arcade_save(p_board text, p_score integer, p_day integer) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  u uuid := danz_private.arcade_account(); b danz_private.arcade_boards; d integer := p_day; p integer; used integer;
begin
  if u is null then raise exception 'Sign in to save' using errcode = '42501'; end if;
  select * into b from danz_private.arcade_boards where id = p_board;
  if b.id is null or p_score is null or p_score not between b.min_score and b.max_score or p_day is null then raise exception 'Invalid score' using errcode = '22023'; end if;
  -- A phone in another time zone may already be on the next day.
  if d = danz_private.arcade_day(-1) then d := danz_private.arcade_day(); end if;
  if d > danz_private.arcade_day() or d < danz_private.arcade_day(case when b.daily then 1 else 14 end)
    or not exists (select 1 from generate_series(0, 14) n where danz_private.arcade_day(n) = d) then raise exception 'Invalid day' using errcode = '22023'; end if;
  update danz_private.arcade_players set
    window_start = case when window_start < clock_timestamp() - interval '10 minutes' then clock_timestamp() else window_start end,
    sent = case when window_start < clock_timestamp() - interval '10 minutes' then 1 else sent + 1 end
  where user_id = u returning sent into used;
  if used is null then return false; end if;
  if used > 60 then raise exception 'Too many scores' using errcode = '54000'; end if;
  foreach p in array case when b.daily then array[d] else array[danz_private.arcade_week(d), 0] end loop
    insert into danz_private.arcade_scores as s (board, period, user_id, score) values (b.id, p, u, p_score)
    on conflict (board, period, user_id) do update set score = excluded.score, saved_at = excluded.saved_at
    where case when b.lower_better then excluded.score < s.score else excluded.score > s.score end;
  end loop;
  delete from danz_private.arcade_scores where board = b.id and period > 0 and period < danz_private.arcade_day(case when b.daily then 8 else 56 end);
  return true;
end;$$;

-- One table: the first 50 and your own place. p_scope: 'week' or 'all'; a daily board always answers for today.
create or replace function public.arcade_board(p_board text, p_scope text default 'week') returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := danz_private.arcade_account(); b danz_private.arcade_boards; p integer;
begin
  if u is null then raise exception 'Sign in to see the boards' using errcode = '42501'; end if;
  select * into b from danz_private.arcade_boards where id = p_board;
  if b.id is null or p_scope not in ('week', 'all') then raise exception 'Invalid board' using errcode = '22023'; end if;
  p := case when b.daily then danz_private.arcade_day() when p_scope = 'all' then 0 else danz_private.arcade_week(danz_private.arcade_day()) end;
  return (
    with placed as (
      select pl.alias, s.score, s.user_id = u as me,
        row_number() over (order by case when b.lower_better then s.score else -s.score end, s.saved_at, pl.alias) as place, count(*) over () as total
      from danz_private.arcade_scores s join danz_private.arcade_players pl using (user_id) where s.board = b.id and s.period = p
    )
    select jsonb_build_object(
      'total', coalesce(max(total), 0),
      'rows', coalesce(jsonb_agg(jsonb_build_object('place', place, 'alias', alias, 'score', score, 'me', me) order by place) filter (where place <= 50), '[]'::jsonb),
      'mine', (select jsonb_build_object('place', m.place, 'score', m.score) from placed m where m.me)
    ) from placed
  );
end;$$;

revoke all on function danz_private.arcade_account(), danz_private.arcade_day(integer), danz_private.arcade_week(integer) from public, anon, authenticated;
revoke all on function public.arcade_me(), public.arcade_join(text), public.arcade_leave(), public.arcade_save(text, integer, integer), public.arcade_board(text, text) from public, anon;
grant execute on function public.arcade_me(), public.arcade_join(text), public.arcade_leave(), public.arcade_save(text, integer, integer), public.arcade_board(text, text) to authenticated;

commit;
notify pgrst, 'reload schema';
