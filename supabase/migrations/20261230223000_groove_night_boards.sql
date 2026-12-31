-- Groove Ninja: tablas de la noche de hoy y de la noche difícil. Solo añade dos filas; mismas normas y privacidad
-- que 20261228120000_arcade_clasificaciones.sql. Se puede repetir sin efecto.
insert into danz_private.arcade_boards (id, daily, lower_better, min_score, max_score) values
  ('vinyl-cut-hoy', true, false, 1, 50000000),
  ('vinyl-cut-dificil', false, false, 1, 50000000)
on conflict (id) do update set daily = excluded.daily, lower_better = excluded.lower_better, min_score = excluded.min_score, max_score = excluded.max_score;
