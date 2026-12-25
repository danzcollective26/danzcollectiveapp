-- Gigs published from DANZ Studio (the team's private app) land on the public agenda.
-- DANZ Studio sends the complete list of gigs an admin has published; this function mirrors it:
-- new ones appear, changed ones update, and the ones no longer in the list go back to draft (hidden).
-- Nights written by hand are never touched: only rows linked in danz_private.studio_nights are.
-- Poster, tickets, line-up, address and city stay editable here and survive every sync.

alter table public.danz_nights add column if not exists time_tbc boolean not null default false;

create table if not exists danz_private.studio_nights (
  studio_id uuid primary key,
  night_id uuid not null unique references public.danz_nights(id) on delete cascade,
  synced_at timestamptz not null default now()
);
alter table danz_private.studio_nights enable row level security;
revoke all on table danz_private.studio_nights from public, anon, authenticated;

-- Only the SHA-256 of DANZ Studio's key is stored here; the key itself never leaves that project's Vault.
create table if not exists danz_private.studio_nights_key (
  singleton boolean primary key default true check (singleton),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$')
);
alter table danz_private.studio_nights_key enable row level security;
revoke all on table danz_private.studio_nights_key from public, anon, authenticated;

create or replace function public.danz_studio_nights_key()
returns text language sql stable security definer set search_path = '' as $$ select sha256 from danz_private.studio_nights_key $$;
revoke all on function public.danz_studio_nights_key() from public, anon, authenticated;
grant execute on function public.danz_studio_nights_key() to service_role;

create or replace function public.danz_sync_studio_nights(p_nights jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v jsonb; v_id uuid; v_night uuid; v_seen uuid[] := '{}'; v_shown integer := 0; v_hidden integer := 0;
begin
  if p_nights is null or jsonb_typeof(p_nights) <> 'array' or jsonb_array_length(p_nights) > 500 then
    raise exception 'Invalid nights' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('danz_sync_studio_nights'));
  for v in select value from jsonb_array_elements(p_nights) loop
    v_id := (v->>'id')::uuid;
    v_seen := v_seen || v_id;
    select night_id into v_night from danz_private.studio_nights where studio_id = v_id;
    if v_night is null then
      insert into public.danz_nights (slug, title, starts_at, ends_at, venue, time_tbc, status)
      values (v->>'slug', v->>'title', (v->>'starts_at')::timestamptz, (v->>'ends_at')::timestamptz, v->>'venue', (v->>'time_tbc')::boolean, 'published')
      returning id into v_night;
      insert into danz_private.studio_nights (studio_id, night_id) values (v_id, v_night);
      v_shown := v_shown + 1;
    else
      -- The slug never changes, so shared links keep working. A night cancelled here stays cancelled.
      update public.danz_nights n set
        title = v->>'title', starts_at = (v->>'starts_at')::timestamptz, ends_at = (v->>'ends_at')::timestamptz,
        venue = v->>'venue', time_tbc = (v->>'time_tbc')::boolean,
        status = case when n.status = 'draft' then 'published' else n.status end, updated_at = now()
      where n.id = v_night and row(n.title, n.starts_at, n.ends_at, n.venue, n.time_tbc, n.status = 'draft')
        is distinct from row(v->>'title', (v->>'starts_at')::timestamptz, (v->>'ends_at')::timestamptz, v->>'venue', (v->>'time_tbc')::boolean, false);
      if found then v_shown := v_shown + 1; end if;
      update danz_private.studio_nights set synced_at = now() where studio_id = v_id;
    end if;
  end loop;
  update public.danz_nights n set status = 'draft', updated_at = now()
    from danz_private.studio_nights s
    where s.night_id = n.id and n.status <> 'draft' and not (s.studio_id = any(v_seen));
  get diagnostics v_hidden = row_count;
  return jsonb_build_object('updated', v_shown, 'hidden', v_hidden);
end $$;
revoke all on function public.danz_sync_studio_nights(jsonb) from public, anon, authenticated;
grant execute on function public.danz_sync_studio_nights(jsonb) to service_role;
