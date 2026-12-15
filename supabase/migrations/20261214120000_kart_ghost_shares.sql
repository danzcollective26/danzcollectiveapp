-- NOT APPLIED. No ejecutar en el proyecto alojado hasta que el propietario lo apruebe.
-- Fantasmas de amigos en DANZPORTER (contrarreloj): compartir tu mejor vuelta con un código.
--
-- Privacidad:
-- * Compartir es opcional y explícito: la persona pulsa COMPARTIR y acepta un aviso.
-- * Solo se guarda la trayectoria del kart (x, y, ángulo), el tiempo, el color del kart y un alias
--   que escribe la propia persona. Nunca nombre, correo, foto, perfil ni identificador visible.
-- * No hay listado ni búsqueda: solo quien tenga el código exacto ve el fantasma.
-- * Caduca a los 30 días y la persona puede borrarlo cuando quiera. Borrar la cuenta lo borra.
-- * La tabla vive en danz_private sin acceso directo; todo pasa por funciones con validación.

begin;

create extension if not exists pgcrypto with schema extensions;

create table if not exists danz_private.kart_ghost_shares (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  course text not null check (course ~ '^(dock|backstage|speedway|vinilo|terraza|ocho|cuesta)(-r)?$'),
  alias text not null check (char_length(alias) between 2 and 12 and alias ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]+$'),
  ms integer not null check (ms between 10000 and 600000),
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  samples jsonb not null check (jsonb_typeof(samples) = 'array' and jsonb_array_length(samples) between 30 and 5700 and jsonb_array_length(samples) % 3 = 0),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default clock_timestamp() + interval '30 days',
  unique (user_id, course)
);
create index if not exists kart_ghost_shares_expiry on danz_private.kart_ghost_shares (expires_at);

alter table danz_private.kart_ghost_shares enable row level security;
revoke all on danz_private.kart_ghost_shares from public, anon, authenticated;

-- Signed-in members only (not anonymous sessions).
create or replace function danz_private.kart_member() returns uuid language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is not null and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then auth.uid() end
$$;

-- Share (or refresh) your ghost for one course. The code stays the same when you improve your time.
create or replace function public.kart_ghost_share(p_course text, p_alias text, p_ms integer, p_color text, p_samples jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := danz_private.kart_member(); c text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; tries integer := 0; row danz_private.kart_ghost_shares;
begin
  if u is null then raise exception 'Sign in to share' using errcode = '42501'; end if;
  if p_course is null or p_course !~ '^(dock|backstage|speedway|vinilo|terraza|ocho|cuesta)(-r)?$'
     or p_ms is null or p_ms not between 10000 and 600000
  then raise exception 'Invalid course or time' using errcode = '22023'; end if;
  -- One [x, y, angle] sample every 100 ms of race time (capped at 1900): the run must match its time.
  if p_samples is null or jsonb_typeof(p_samples) <> 'array' or pg_column_size(p_samples) > 200000
     or jsonb_array_length(p_samples) % 3 <> 0
     or abs(jsonb_array_length(p_samples) / 3 - least(1900, p_ms / 100)) > 20
     or exists (select 1 from jsonb_array_elements(p_samples) e where jsonb_typeof(e) <> 'number' or abs((e #>> '{}')::numeric) > 5000)
  then raise exception 'Invalid ghost' using errcode = '22023'; end if;
  delete from danz_private.kart_ghost_shares where expires_at < clock_timestamp();
  select code into c from danz_private.kart_ghost_shares where user_id = u and course = p_course;
  if c is null then
    loop
      -- Cryptographic randomness (pgcrypto lives in the extensions schema on Supabase); 256 % 32 = 0, so no bias.
      c := (select string_agg(substr(alphabet, 1 + get_byte(b, i) % 32, 1), '' order by i) from (select extensions.gen_random_bytes(6) as b) r, generate_series(0, 5) i);
      exit when not exists (select 1 from danz_private.kart_ghost_shares where code = c);
      tries := tries + 1; if tries > 8 then raise exception 'Try again' using errcode = '40001'; end if;
    end loop;
  end if;
  insert into danz_private.kart_ghost_shares (code, user_id, course, alias, ms, color, samples)
  values (c, u, p_course, btrim(p_alias), p_ms, lower(p_color), p_samples)
  on conflict (user_id, course) do update set alias = excluded.alias, ms = excluded.ms, color = excluded.color,
    samples = excluded.samples, created_at = clock_timestamp(), expires_at = clock_timestamp() + interval '30 days'
  returning * into row;
  return jsonb_build_object('code', row.code, 'course', row.course, 'ms', row.ms, 'expiresAt', row.expires_at);
end;$$;

-- Anyone with the exact code may race the ghost. Returns no owner information beyond the chosen alias.
create or replace function public.kart_ghost_fetch(p_code text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g danz_private.kart_ghost_shares;
begin
  if p_code is null or upper(btrim(p_code)) !~ '^[A-HJ-NP-Z2-9]{6}$' then return null; end if;
  select * into g from danz_private.kart_ghost_shares where code = upper(btrim(p_code)) and expires_at > clock_timestamp();
  if not found then return null; end if;
  return jsonb_build_object('course', g.course, 'alias', g.alias, 'ms', g.ms, 'color', g.color, 'samples', g.samples);
end;$$;

create or replace function public.kart_ghost_mine()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'course', course, 'alias', alias, 'ms', ms, 'expiresAt', expires_at) order by course), '[]'::jsonb)
  from danz_private.kart_ghost_shares where user_id = danz_private.kart_member() and expires_at > clock_timestamp()
$$;

create or replace function public.kart_ghost_unshare(p_code text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare u uuid := danz_private.kart_member();
begin
  if u is null then return false; end if;
  delete from danz_private.kart_ghost_shares where user_id = u and code = upper(btrim(p_code));
  return found;
end;$$;

revoke all on function danz_private.kart_member() from public, anon, authenticated;
revoke all on function public.kart_ghost_share(text, text, integer, text, jsonb) from public, anon;
revoke all on function public.kart_ghost_fetch(text) from public;
revoke all on function public.kart_ghost_mine() from public, anon;
revoke all on function public.kart_ghost_unshare(text) from public, anon;
grant execute on function public.kart_ghost_share(text, text, integer, text, jsonb) to authenticated;
grant execute on function public.kart_ghost_fetch(text) to anon, authenticated;
grant execute on function public.kart_ghost_mine() to authenticated;
grant execute on function public.kart_ghost_unshare(text) to authenticated;

commit;
notify pgrst, 'reload schema';
