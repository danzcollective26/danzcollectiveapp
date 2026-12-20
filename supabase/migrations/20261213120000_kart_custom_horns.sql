-- NOT APPLIED. No ejecutar en el proyecto alojado hasta que el propietario lo apruebe.
-- Claxon grabado con el micro en DANZPORTER: un clip de 2 s como máximo, en la fila del propio usuario.
-- Bucket privado; cada persona solo lee, sube y borra sus propios clips. Nada es público.

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kart-horns', 'kart-horns', false, 48000, array['audio/webm', 'audio/ogg', 'audio/mp4'])
on conflict (id) do update set public = false, file_size_limit = 48000, allowed_mime_types = array['audio/webm', 'audio/ogg', 'audio/mp4'];

create table if not exists public.kart_horns (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 16),
  storage_path text not null check (storage_path ~ ('^' || user_id::text || '/' || id::text || '\.(webm|ogg|m4a)$')),
  created_at timestamptz not null default now(),
  unique (storage_path)
);

alter table public.kart_horns enable row level security;
revoke all on public.kart_horns from public, anon;
grant select, insert, update, delete on public.kart_horns to authenticated;

create policy "own kart horn read" on public.kart_horns
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own kart horn insert" on public.kart_horns
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own kart horn update" on public.kart_horns
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own kart horn delete" on public.kart_horns
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "own kart horn objects read" on storage.objects
  for select to authenticated using (
    bucket_id = 'kart-horns'
    and name = ((select auth.uid())::text || '/' || split_part(name, '/', 2))
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webm|ogg|m4a)$'
  );
create policy "own kart horn objects insert" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'kart-horns'
    and name = ((select auth.uid())::text || '/' || split_part(name, '/', 2))
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webm|ogg|m4a)$'
  );
create policy "own kart horn objects update" on storage.objects
  for update to authenticated using (bucket_id = 'kart-horns' and name like ((select auth.uid())::text || '/%'))
  with check (bucket_id = 'kart-horns' and name = ((select auth.uid())::text || '/' || split_part(name, '/', 2)));
create policy "own kart horn objects delete" on storage.objects
  for delete to authenticated using (
    bucket_id = 'kart-horns' and name like ((select auth.uid())::text || '/%')
  );

commit;
