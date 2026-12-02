-- Public agenda ("Noches"): the nights DANZ announces to everyone.
-- Kept apart from public.danz_events, which stays private to attendees (galleries, passes, points),
-- so announcing a night never exposes private event rows. Rows are written by the owner from the
-- Supabase dashboard (service role) until an admin editor exists; clients can only read.

create table if not exists public.danz_nights (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  title text not null check (length(trim(title)) between 1 and 120),
  starts_at timestamptz not null,
  ends_at timestamptz,
  venue text check (venue is null or length(venue) <= 120),
  city text check (city is null or length(city) <= 80),
  address text check (address is null or length(address) <= 200),
  poster_url text check (poster_url is null or poster_url ~ '^https://'),
  ticket_url text check (ticket_url is null or ticket_url ~ '^https://'),
  -- [{"name":"Chicharro (ES)","time":"01:30"}, ...]
  lineup jsonb not null default '[]'::jsonb check (jsonb_typeof(lineup) = 'array' and jsonb_array_length(lineup) <= 24),
  status text not null default 'draft' check (status in ('draft', 'published', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint danz_nights_dates_valid check (ends_at is null or ends_at >= starts_at)
);

create index if not exists danz_nights_published_starts on public.danz_nights (starts_at) where status in ('published', 'cancelled');

alter table public.danz_nights enable row level security;

-- Anyone (signed in or not) can read announced nights; drafts stay hidden. No client writes.
drop policy if exists "anyone reads announced nights" on public.danz_nights;
create policy "anyone reads announced nights" on public.danz_nights
  for select to anon, authenticated
  using (status in ('published', 'cancelled'));

revoke all on table public.danz_nights from anon, authenticated;
grant select on table public.danz_nights to anon, authenticated;
