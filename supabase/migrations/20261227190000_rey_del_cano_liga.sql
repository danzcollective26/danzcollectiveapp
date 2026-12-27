-- Liga de «Rey del Caño» (fútbol callejero). Pedida por el propietario el 27/12/2026.
-- Todo vive en su propio esquema, «cano»: no lee ni cambia ninguna tabla de la app. Para quitarlo: ver el final.
--
-- Privacidad:
-- * Se juega con un apodo y un PIN. No se pide ni se guarda nombre, correo, foto ni cuenta de la app.
-- * El PIN se guarda cifrado con bcrypt y la llave de cada móvil, solo como huella SHA-256.
-- * Apodos, equipos y resultados solo los ven los equipos aceptados y quien administra.
-- * Administrar usa los permisos que ya existen en la app (events.manage, con segundo factor).
begin;

create extension if not exists pgcrypto with schema extensions;
create schema if not exists cano;
revoke all on schema cano from public, anon, authenticated;

create table cano.equipos (
  id integer generated always as identity primary key,
  apodo text not null check (char_length(apodo) between 2 and 14 and apodo ~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]+$'),
  pin text not null,
  banda jsonb not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aceptado', 'fuera')),
  fallos smallint not null default 0,
  cerrado_hasta timestamptz,
  creado timestamptz not null default clock_timestamp()
);
create unique index equipos_apodo on cano.equipos (lower(apodo));
create table cano.llaves (
  huella bytea primary key,
  equipo integer not null references cano.equipos (id) on delete cascade,
  caduca timestamptz not null
);
create index llaves_equipo on cano.llaves (equipo);
create table cano.ligas (
  id integer generated always as identity primary key,
  nombre text not null check (char_length(nombre) between 2 and 40),
  estado text not null default 'jugando' check (estado in ('jugando', 'acabada')),
  inicio timestamptz not null
);
create unique index ligas_una on cano.ligas ((true)) where estado = 'jugando';
create table cano.cruces (
  id integer generated always as identity primary key,
  liga integer not null references cano.ligas (id) on delete cascade,
  jornada smallint not null,
  a integer not null references cano.equipos (id),
  b integer not null references cano.equipos (id),
  inicio timestamptz not null,
  limite timestamptz not null,           -- para la ida y la vuelta
  limite_directo timestamptz not null,   -- una semana más si se aplaza
  sala text not null,                    -- solo la reciben los dos que juegan
  fecha timestamptz,                     -- la acordada
  propuesta timestamptz, propuesta_de integer,
  propuso_a boolean not null default false, propuso_b boolean not null default false,
  aplazo_a boolean not null default false, aplazo_b boolean not null default false,
  vino_a boolean not null default false, vino_b boolean not null default false,
  visto_a timestamptz, visto_b timestamptz,
  revisar boolean not null default false,
  check (a <> b)
);
create index cruces_liga on cano.cruces (liga, jornada);
create index cruces_a on cano.cruces (a);
create index cruces_b on cano.cruces (b);
create table cano.intentos (
  cruce integer not null references cano.cruces (id) on delete cascade,
  tipo text not null check (tipo in ('ida', 'vuelta')),
  veces smallint not null default 1,
  desde timestamptz not null default clock_timestamp(),
  primary key (cruce, tipo)
);
-- En el directo cada móvil manda el resultado; solo cuenta si coinciden.
create table cano.partes (
  cruce integer not null references cano.cruces (id) on delete cascade,
  equipo integer not null references cano.equipos (id),
  ga smallint not null, gb smallint not null, goles jsonb not null,
  enviado timestamptz not null default clock_timestamp(),
  primary key (cruce, equipo)
);
create index partes_equipo on cano.partes (equipo);
create table cano.resultados (
  cruce integer not null references cano.cruces (id) on delete cascade,
  tipo text not null check (tipo in ('ida', 'vuelta', 'directo')),
  ga smallint not null check (ga between 0 and 30), gb smallint not null check (gb between 0 and 30),
  motivo text not null default 'jugado' check (motivo in ('jugado', 'sin jugar', 'no vino', 'nadie', 'decidido')),
  goles jsonb not null default '[[0,0,0,0],[0,0,0,0]]',
  puesto timestamptz not null default clock_timestamp(),
  primary key (cruce, tipo)
);
alter table cano.equipos enable row level security; alter table cano.llaves enable row level security;
alter table cano.ligas enable row level security; alter table cano.cruces enable row level security;
alter table cano.intentos enable row level security; alter table cano.partes enable row level security;
alter table cano.resultados enable row level security;
revoke all on all tables in schema cano from public, anon, authenticated;

create function cano.falla(p text) returns void language plpgsql set search_path = '' as $$ begin raise exception '%', p using errcode = 'P0001'; end $$;

create function cano.quien(p_llave text) returns integer language sql stable security definer set search_path = '' as $$
  select l.equipo from cano.llaves l join cano.equipos e on e.id = l.equipo
  where l.huella = extensions.digest(coalesce(p_llave, ''), 'sha256') and l.caduca > now() and e.estado <> 'fuera'
$$;

create function cano.banda_vale(p jsonb) returns boolean language sql immutable set search_path = '' as $$
  select coalesce(jsonb_typeof(p) = 'object' and jsonb_typeof(p -> 'j') = 'array' and octet_length(p::text) < 16000, false)
     and case when jsonb_typeof(p -> 'j') = 'array' then jsonb_array_length(p -> 'j') = 4 else false end
$$;

-- Goles de cada jugador: dos listas de cuatro números que no pueden sumar más que el marcador.
create function cano.goles_vale(p jsonb, p_ga integer, p_gb integer) returns boolean language plpgsql immutable set search_path = '' as $$
declare s integer[] := array[0, 0]; i integer; k integer; v jsonb;
begin
  if p is null or jsonb_typeof(p) <> 'array' or jsonb_array_length(p) <> 2 then return false; end if;
  for i in 0..1 loop
    if jsonb_typeof(p -> i) <> 'array' or jsonb_array_length(p -> i) <> 4 then return false; end if;
    for k in 0..3 loop
      v := p -> i -> k;
      if jsonb_typeof(v) <> 'number' or v::text !~ '^[0-9]{1,2}$' then return false; end if;
      s[i + 1] := s[i + 1] + v::text::integer;
    end loop;
  end loop;
  return s[1] <= p_ga and s[2] <= p_gb;
end $$;

create function cano.llave_nueva(p_equipo integer) returns text language plpgsql security definer set search_path = '' as $$
declare t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  delete from cano.llaves where caduca < now()
    or (equipo = p_equipo and huella in (select huella from cano.llaves where equipo = p_equipo order by caduca desc offset 4));
  insert into cano.llaves values (extensions.digest(t, 'sha256'), p_equipo, now() + interval '180 days');
  return t;
end $$;

-- Pone al día lo que ya ha vencido. Se llama al leer: no hace falta ninguna tarea programada.
create function cano.al_dia() returns void language plpgsql security definer set search_path = '' as $$
declare l integer; c record; p1 record; p2 record;
begin
  select id into l from cano.ligas where estado = 'jugando';
  if l is null then return; end if;
  perform pg_advisory_xact_lock(727001);
  insert into cano.resultados (cruce, tipo, ga, gb, motivo)
    select c1.id, 'ida', 0, 3, 'sin jugar' from cano.cruces c1 where c1.liga = l and c1.limite < now()
    union all select c2.id, 'vuelta', 3, 0, 'sin jugar' from cano.cruces c2 where c2.liga = l and c2.limite < now()
    on conflict do nothing;
  for c in select * from cano.cruces x where x.liga = l and x.inicio <= now() and not x.revisar
      and not exists (select 1 from cano.resultados r where r.cruce = x.id and r.tipo = 'directo') loop
    select * into p1 from cano.partes where cruce = c.id and equipo = c.a;
    select * into p2 from cano.partes where cruce = c.id and equipo = c.b;
    if p1.cruce is not null and p2.cruce is not null then
      if p1.ga = p2.ga and p1.gb = p2.gb then
        insert into cano.resultados (cruce, tipo, ga, gb, goles) values (c.id, 'directo', p1.ga, p1.gb, p1.goles) on conflict do nothing;
      else update cano.cruces set revisar = true where id = c.id; end if;
    elsif coalesce(p1.enviado, p2.enviado) < now() - interval '10 minutes' then
      -- Un solo parte y el otro móvil sí estuvo: vale. Si el otro nunca apareció, lo mira quien administra.
      if c.visto_a is not null and c.visto_b is not null then
        insert into cano.resultados (cruce, tipo, ga, gb, goles)
          values (c.id, 'directo', coalesce(p1.ga, p2.ga), coalesce(p1.gb, p2.gb), coalesce(p1.goles, p2.goles)) on conflict do nothing;
      else update cano.cruces set revisar = true where id = c.id; end if;
    elsif c.limite_directo < now() and p1.cruce is null and p2.cruce is null then
      if c.vino_a and c.vino_b then update cano.cruces set revisar = true where id = c.id;
      elsif (c.fecha is not null and c.vino_a) or (c.fecha is null and c.propuso_a and not c.propuso_b) then
        insert into cano.resultados (cruce, tipo, ga, gb, motivo) values (c.id, 'directo', 3, 0, 'no vino') on conflict do nothing;
      elsif (c.fecha is not null and c.vino_b) or (c.fecha is null and c.propuso_b and not c.propuso_a) then
        insert into cano.resultados (cruce, tipo, ga, gb, motivo) values (c.id, 'directo', 0, 3, 'no vino') on conflict do nothing;
      else insert into cano.resultados (cruce, tipo, ga, gb, motivo) values (c.id, 'directo', 0, 0, 'nadie') on conflict do nothing; end if;
    elsif c.fecha is null and c.propuso_a and c.propuso_b and c.limite_directo - interval '24 hours' < now() then
      -- Los dos han propuesto y no hay acuerdo: a falta de un día, la fecha la pone el juego.
      update cano.cruces set fecha = case when propuesta > now() + interval '1 hour' then propuesta else greatest(limite_directo - interval '2 hours', now()) end,
        propuesta = null, propuesta_de = null, vino_a = false, vino_b = false where id = c.id;
    end if;
  end loop;
  update cano.ligas g set estado = 'acabada' where g.id = l and not exists (
    select 1 from cano.cruces x where x.liga = l and (select count(*) from cano.resultados r where r.cruce = x.id) < 3);
end $$;

create function public.cano_apunta(p_apodo text, p_pin text, p_banda jsonb) returns text language plpgsql security definer set search_path = '' as $$
declare n integer; a text := regexp_replace(btrim(coalesce(p_apodo, '')), '\s+', ' ', 'g');
begin
  if char_length(a) not between 2 and 14 or a !~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]+$' then perform cano.falla('El apodo lleva entre 2 y 14 letras o números.'); end if;
  if coalesce(p_pin, '') !~ '^[0-9]{4}$' then perform cano.falla('El PIN son 4 números.'); end if;
  if not cano.banda_vale(p_banda) then perform cano.falla('Ese equipo no se puede enviar.'); end if;
  perform pg_advisory_xact_lock(727002);
  delete from cano.equipos where estado = 'pendiente' and creado < now() - interval '30 days';
  if (select count(*) from cano.equipos where estado = 'pendiente') >= 40 then perform cano.falla('Hay demasiadas peticiones por revisar. Prueba más tarde.'); end if;
  if exists (select 1 from cano.equipos where lower(apodo) = lower(a)) then perform cano.falla('Ese apodo ya está cogido.'); end if;
  insert into cano.equipos (apodo, pin, banda) values (a, extensions.crypt(p_pin, extensions.gen_salt('bf', 8)), p_banda) returning id into n;
  return cano.llave_nueva(n);
end $$;

-- Cinco fallos cierran la entrada quince minutos. Devuelve null si no coincide, para que el fallo quede apuntado.
create function public.cano_entra(p_apodo text, p_pin text) returns text language plpgsql security definer set search_path = '' as $$
declare e cano.equipos%rowtype;
begin
  select * into e from cano.equipos where lower(apodo) = lower(regexp_replace(btrim(coalesce(p_apodo, '')), '\s+', ' ', 'g')) and estado <> 'fuera' for update;
  if not found then return null; end if;
  if e.cerrado_hasta > now() then perform cano.falla('Demasiados intentos. Espera un cuarto de hora.'); end if;
  if extensions.crypt(coalesce(p_pin, ''), e.pin) <> e.pin then
    update cano.equipos set fallos = case when fallos >= 4 then 0 else fallos + 1 end,
      cerrado_hasta = case when fallos >= 4 then now() + interval '15 minutes' end where id = e.id;
    return null;
  end if;
  update cano.equipos set fallos = 0, cerrado_hasta = null where id = e.id;
  return cano.llave_nueva(e.id);
end $$;

create function public.cano_sale(p_llave text) returns void language sql security definer set search_path = '' as $$
  delete from cano.llaves where huella = extensions.digest(coalesce(p_llave, ''), 'sha256')
$$;

create function public.cano_cambia(p_llave text, p_banda jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u integer := cano.quien(p_llave);
begin
  if u is null then perform cano.falla('Vuelve a entrar con tu apodo y tu PIN.'); end if;
  if not cano.banda_vale(p_banda) then perform cano.falla('Ese equipo no se puede enviar.'); end if;
  -- «dos» es el dossier escrito al apuntarse: solo lo ve quien administra y no se pierde al cambiar el equipo.
  update cano.equipos set banda = jsonb_strip_nulls(jsonb_build_object('dos', banda -> 'dos')) || p_banda where id = u;
end $$;

create function cano.vista(u integer) returns jsonb language sql stable security definer set search_path = '' as $$
  with g as (select * from cano.ligas order by id desc limit 1)
  select jsonb_build_object('ahora', now(), 'yo', u,
    'liga', (select jsonb_build_object('id', id, 'nombre', nombre, 'estado', estado) from g),
    'equipos', coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'apodo', e.apodo, 'banda', e.banda - 'dos') order by e.id) from cano.equipos e
      where e.estado = 'aceptado' or e.id in (select x.a from cano.cruces x, g where x.liga = g.id union select x.b from cano.cruces x, g where x.liga = g.id)), '[]'),
    'cruces', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'j', x.jornada, 'a', x.a, 'b', x.b, 'inicio', x.inicio, 'limite', x.limite,
        'limiteD', x.limite_directo, 'fecha', x.fecha, 'revisar', x.revisar,
        'res', coalesce((select jsonb_object_agg(r.tipo, jsonb_build_object('ga', r.ga, 'gb', r.gb, 'm', r.motivo, 'g', r.goles)) from cano.resultados r where r.cruce = x.id), '{}'))
      || case when u in (x.a, x.b) then jsonb_build_object('propuesta', x.propuesta, 'de', x.propuesta_de,
        'aplazado', case when u = x.a then x.aplazo_a else x.aplazo_b end,
        'veces', coalesce((select i.veces from cano.intentos i where i.cruce = x.id and i.tipo = case when u = x.a then 'ida' else 'vuelta' end), 0),
        'parte', exists (select 1 from cano.partes p where p.cruce = x.id and p.equipo = u)) else '{}' end order by x.jornada, x.id)
      from cano.cruces x, g where x.liga = g.id), '[]'))
$$;

create function public.cano_liga(p_llave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u integer := cano.quien(p_llave); e cano.equipos%rowtype;
begin
  if u is null then return null; end if;
  select * into e from cano.equipos where id = u;
  if e.estado = 'pendiente' then return jsonb_build_object('yo', u, 'apodo', e.apodo, 'pendiente', true); end if;
  perform cano.al_dia();
  return cano.vista(u);
end $$;

-- El cruce de quien pregunta, bloqueado y ya empezado.
create function cano.mi_cruce(p_llave text, p_cruce integer) returns cano.cruces language plpgsql security definer set search_path = '' as $$
declare u integer := cano.quien(p_llave); c cano.cruces%rowtype;
begin
  if u is null then perform cano.falla('Vuelve a entrar con tu apodo y tu PIN.'); end if;
  perform cano.al_dia();
  select x.* into c from cano.cruces x join cano.ligas g on g.id = x.liga and g.estado = 'jugando' where x.id = p_cruce and u in (x.a, x.b) for update of x;
  if not found then perform cano.falla('Ese partido no es tuyo.'); end if;
  if c.inicio > now() then perform cano.falla('Esa jornada todavía no ha empezado.'); end if;
  return c;
end $$;

-- Dos oportunidades por partido, por si se corta. A la tercera se da por perdido.
create function public.cano_empieza(p_llave text, p_cruce integer) returns integer language plpgsql security definer set search_path = '' as $$
declare c cano.cruces%rowtype := cano.mi_cruce(p_llave, p_cruce); t text := case when cano.quien(p_llave) = c.a then 'ida' else 'vuelta' end; n integer;
begin
  if exists (select 1 from cano.resultados where cruce = c.id and tipo = t) then perform cano.falla('Ese partido ya está jugado.'); end if;
  select veces into n from cano.intentos where cruce = c.id and tipo = t;
  if n >= 2 then
    insert into cano.resultados (cruce, tipo, ga, gb, motivo) values (c.id, t, case t when 'ida' then 0 else 3 end, case t when 'ida' then 3 else 0 end, 'sin jugar');
    return 0;
  end if;
  insert into cano.intentos (cruce, tipo) values (c.id, t) on conflict (cruce, tipo) do update set veces = cano.intentos.veces + 1, desde = clock_timestamp();
  return 2 - coalesce(n, 0);
end $$;

create function public.cano_resultado(p_llave text, p_cruce integer, p_ga integer, p_gb integer, p_goles jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare u integer := cano.quien(p_llave); c cano.cruces%rowtype; t text; d timestamptz;
begin
  -- Un partido empezado a tiempo vale aunque el plazo venza mientras se juega: se guarda antes de cerrar lo vencido.
  select x.* into c from cano.cruces x where x.id = p_cruce and u in (x.a, x.b) for update;
  if not found then perform cano.falla('Ese partido no es tuyo.'); end if;
  t := case when u = c.a then 'ida' else 'vuelta' end;
  if p_ga is null or p_gb is null or p_ga not between 0 and 12 or p_gb not between 0 and 12 or p_ga = p_gb or not cano.goles_vale(p_goles, p_ga, p_gb) then perform cano.falla('Ese resultado no puede ser.'); end if;
  select desde into d from cano.intentos where cruce = c.id and tipo = t;
  if d is null or d > clock_timestamp() - interval '15 seconds' or d < clock_timestamp() - interval '2 hours' then perform cano.falla('Ese partido no estaba empezado.'); end if;
  insert into cano.resultados (cruce, tipo, ga, gb, goles) values (c.id, t, p_ga, p_gb, p_goles)
    on conflict (cruce, tipo) do update set ga = excluded.ga, gb = excluded.gb, goles = excluded.goles, motivo = 'jugado'
      where cano.resultados.motivo = 'sin jugar' and d < c.limite and clock_timestamp() < c.limite + interval '20 minutes';
end $$;

create function public.cano_fecha(p_llave text, p_cruce integer, p_que text, p_fecha timestamptz default null) returns void language plpgsql security definer set search_path = '' as $$
declare c cano.cruces%rowtype := cano.mi_cruce(p_llave, p_cruce); u integer := cano.quien(p_llave); soy_a boolean := u = c.a; tope timestamptz := c.limite + interval '7 days';
begin
  if c.revisar or exists (select 1 from cano.resultados where cruce = c.id and tipo = 'directo') then perform cano.falla('Ese directo ya está cerrado.'); end if;
  if p_que = 'acepta' then
    if c.propuesta is null or c.propuesta_de = u then perform cano.falla('No hay ninguna fecha que aceptar.'); end if;
    if c.propuesta < now() then perform cano.falla('Esa fecha ya ha pasado. Propón otra.'); end if;
    update cano.cruces set fecha = propuesta, propuesta = null, propuesta_de = null, vino_a = false, vino_b = false,
      limite_directo = case when c.propuesta > c.limite_directo then tope else limite_directo end where id = c.id;
    return;
  end if;
  if p_que not in ('propon', 'aplaza') or p_que is null then perform cano.falla('Eso no se puede hacer.'); end if;
  if p_fecha is null or p_fecha < now() + interval '10 minutes' or p_fecha > tope - interval '30 minutes' then perform cano.falla('Esa fecha se sale del plazo.'); end if;
  if p_que = 'aplaza' then
    if (soy_a and c.aplazo_a) or (not soy_a and c.aplazo_b) then perform cano.falla('Ya has gastado tu aplazamiento en este cruce.'); end if;
    if c.fecha < now() then perform cano.falla('La hora acordada ya ha pasado.'); end if;
    update cano.cruces set fecha = null, vino_a = false, vino_b = false, limite_directo = tope,
      aplazo_a = aplazo_a or soy_a, aplazo_b = aplazo_b or not soy_a where id = c.id;
  end if;
  -- Con fecha ya acordada, proponer otra no la quita: solo cambia si el rival la acepta.
  update cano.cruces set propuesta = p_fecha, propuesta_de = u, propuso_a = propuso_a or soy_a, propuso_b = propuso_b or not soy_a where id = c.id;
end $$;

-- Avisa de que este móvil está en el vestuario del directo. Devuelve la sala y si el rival también está.
create function public.cano_presente(p_llave text, p_cruce integer) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c cano.cruces%rowtype := cano.mi_cruce(p_llave, p_cruce); soy_a boolean := cano.quien(p_llave) = c.a; a_su_hora boolean;
begin
  if c.revisar or exists (select 1 from cano.resultados where cruce = c.id and tipo = 'directo') then perform cano.falla('Ese directo ya está cerrado.'); end if;
  a_su_hora := coalesce(now() between c.fecha - interval '10 minutes' and c.fecha + interval '30 minutes', false);
  if soy_a then update cano.cruces set visto_a = now(), vino_a = vino_a or a_su_hora where id = c.id;
  else update cano.cruces set visto_b = now(), vino_b = vino_b or a_su_hora where id = c.id; end if;
  return jsonb_build_object('sala', c.sala, 'rival', coalesce(case when soy_a then c.visto_b else c.visto_a end > now() - interval '25 seconds', false));
end $$;

create function public.cano_directo(p_llave text, p_cruce integer, p_ga integer, p_gb integer, p_goles jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare c cano.cruces%rowtype := cano.mi_cruce(p_llave, p_cruce);
begin
  if exists (select 1 from cano.resultados where cruce = c.id and tipo = 'directo') then return; end if;
  if p_ga is null or p_gb is null or p_ga not between 0 and 12 or p_gb not between 0 and 12 or p_ga = p_gb or not cano.goles_vale(p_goles, p_ga, p_gb) then perform cano.falla('Ese resultado no puede ser.'); end if;
  if c.visto_a is null or c.visto_b is null then perform cano.falla('Falta tu rival.'); end if;
  insert into cano.partes (cruce, equipo, ga, gb, goles) values (c.id, cano.quien(p_llave), p_ga, p_gb, p_goles) on conflict do nothing;
  perform cano.al_dia();
end $$;

-- Administración: un solo punto de entrada, con el permiso y el segundo factor que ya usa la app.
create function public.cano_admin(p_que text default 'ver', p_id integer default null, p_datos jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare ids integer[]; n integer; l integer; i integer; k integer; r integer; x integer; y integer; ini timestamptz; fin timestamptz;
begin
  perform danz_private.require_admin_scopes(array['events.manage']);
  if p_que in ('acepta', 'rechaza') then
    if p_que = 'acepta' then update cano.equipos set estado = 'aceptado' where id = p_id and estado = 'pendiente';
    else delete from cano.equipos where id = p_id and estado = 'pendiente'; end if;
  elsif p_que = 'pin' then
    if coalesce(p_datos ->> 'pin', '') !~ '^[0-9]{4}$' then perform cano.falla('El PIN son 4 números.'); end if;
    update cano.equipos set pin = extensions.crypt(p_datos ->> 'pin', extensions.gen_salt('bf', 8)), fallos = 0, cerrado_hasta = null where id = p_id;
    delete from cano.llaves where equipo = p_id;
  elsif p_que = 'fuera' then
    if exists (select 1 from cano.cruces c join cano.ligas g on g.id = c.liga where g.estado = 'jugando' and p_id in (c.a, c.b)) then perform cano.falla('Está jugando la liga. Podrás quitarlo cuando acabe.'); end if;
    update cano.equipos set estado = 'fuera' where id = p_id; delete from cano.llaves where equipo = p_id;
  elsif p_que = 'decide' then
    i := (p_datos ->> 'ga')::integer; k := (p_datos ->> 'gb')::integer;
    if i is null or k is null or i not between 0 and 12 or k not between 0 and 12 or (i = k and i > 0) then perform cano.falla('Ese resultado no puede ser.'); end if;
    insert into cano.resultados (cruce, tipo, ga, gb, motivo) values (p_id, 'directo', i, k, case when i = k then 'nadie' else 'decidido' end)
      on conflict (cruce, tipo) do update set ga = excluded.ga, gb = excluded.gb, motivo = excluded.motivo, goles = excluded.goles;
    update cano.cruces set revisar = false where id = p_id;
  elsif p_que = 'empezar' then
    if exists (select 1 from cano.ligas where estado = 'jugando') then perform cano.falla('Ya hay una liga en marcha.'); end if;
    select array_agg(id order by random()) into ids from cano.equipos where estado = 'aceptado';
    n := coalesce(array_length(ids, 1), 0);
    if n not between 2 and 20 then perform cano.falla('Hacen falta entre 2 y 20 equipos aceptados.'); end if;
    if n % 2 = 1 then ids := ids || 0; n := n + 1; end if;
    -- Cada jornada acaba un domingo a las 22:00 de Madrid; la primera dura al menos cinco días.
    ini := now(); fin := (date_trunc('week', (ini + interval '5 days') at time zone 'Europe/Madrid') + interval '6 days 22 hours') at time zone 'Europe/Madrid';
    insert into cano.ligas (nombre, inicio) values (coalesce(nullif(left(btrim(p_datos ->> 'nombre'), 40), ''), 'Liga del barrio'), ini) returning id into l;
    for r in 1..n - 1 loop
      for i in 1..n / 2 loop
        x := ids[i]; y := ids[n + 1 - i];
        if x <> 0 and y <> 0 then
          if (r + i) % 2 = 0 then k := x; x := y; y := k; end if;
          insert into cano.cruces (liga, jornada, a, b, inicio, limite, limite_directo, sala) values (l, r, x, y, ini, fin, fin, encode(extensions.gen_random_bytes(9), 'hex'));
        end if;
      end loop;
      ids := ids[1:1] || ids[n:n] || ids[2:n - 1];
      ini := fin; fin := ((fin at time zone 'Europe/Madrid') + interval '7 days') at time zone 'Europe/Madrid';
    end loop;
  elsif p_que <> 'ver' or p_que is null then perform cano.falla('Eso no se puede hacer.'); end if;
  perform cano.al_dia();
  return cano.vista(0) || jsonb_build_object('admin', true, 'pendientes',
    coalesce((select jsonb_agg(jsonb_build_object('id', id, 'apodo', apodo, 'banda', banda, 'creado', creado) order by creado) from cano.equipos where estado = 'pendiente'), '[]'),
    'dudas', coalesce((select jsonb_agg(jsonb_build_object('cruce', c.id, 'partes', (select jsonb_agg(jsonb_build_object('de', p.equipo, 'ga', p.ga, 'gb', p.gb)) from cano.partes p where p.cruce = c.id)))
      from cano.cruces c where c.revisar), '[]'));
end $$;

revoke all on all functions in schema cano from public, anon, authenticated;
revoke all on function public.cano_apunta(text, text, jsonb), public.cano_entra(text, text), public.cano_sale(text), public.cano_cambia(text, jsonb), public.cano_liga(text),
  public.cano_empieza(text, integer), public.cano_resultado(text, integer, integer, integer, jsonb), public.cano_fecha(text, integer, text, timestamptz),
  public.cano_presente(text, integer), public.cano_directo(text, integer, integer, integer, jsonb), public.cano_admin(text, integer, jsonb) from public, anon, authenticated;
grant execute on function public.cano_apunta(text, text, jsonb), public.cano_entra(text, text), public.cano_sale(text), public.cano_cambia(text, jsonb), public.cano_liga(text),
  public.cano_empieza(text, integer), public.cano_resultado(text, integer, integer, integer, jsonb), public.cano_fecha(text, integer, text, timestamptz),
  public.cano_presente(text, integer), public.cano_directo(text, integer, integer, integer, jsonb) to anon, authenticated;
grant execute on function public.cano_admin(text, integer, jsonb) to authenticated;

commit;
notify pgrst, 'reload schema';

-- Reversión (borra la liga entera y nada más):
-- drop function public.cano_apunta(text,text,jsonb), public.cano_entra(text,text), public.cano_sale(text), public.cano_cambia(text,jsonb), public.cano_liga(text), public.cano_empieza(text,integer), public.cano_resultado(text,integer,integer,integer,jsonb), public.cano_fecha(text,integer,text,timestamptz), public.cano_presente(text,integer), public.cano_directo(text,integer,integer,integer,jsonb), public.cano_admin(text,integer,jsonb);
-- drop schema cano cascade;
