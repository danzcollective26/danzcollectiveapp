-- PENDIENTE de aplicar en «danzcollectiveapp Project». Solo añade una tabla de hoy para LA FUGA de Jack y baja el tope de la general.
-- Sin aplicarla, el juego funciona igual y la tabla «La Fuga de hoy» dice que aún no está activada.
begin;
insert into danz_private.arcade_boards (id, daily, lower_better, min_score, max_score) values
  ('jack-hoy', true, false, 1, 2000000)
on conflict (id) do update set daily = excluded.daily, lower_better = excluded.lower_better, min_score = excluded.min_score, max_score = excluded.max_score;
-- Los mejores jugadores simulados hacen unos 110.000 puntos por noche: 50 millones dejaba pasar cualquier marca inventada.
update danz_private.arcade_boards set max_score = 2000000 where id = 'jack-fuga';
commit;
