-- Drop Defense: tablas de AFTER HOURS en LA AZOTEA y EL PARKING. Solo añade dos filas; mismas normas y privacidad
-- que 20261228120000_arcade_clasificaciones.sql. Se puede repetir sin efecto.
-- Aplicar ANTES de publicar la app que las usa.
insert into danz_private.arcade_boards (id, daily, lower_better, min_score, max_score) values
  ('drop-azotea', false, false, 1, 999),
  ('drop-parking', false, false, 1, 999)
on conflict (id) do update set daily = excluded.daily, lower_better = excluded.lower_better, min_score = excluded.min_score, max_score = excluded.max_score;
