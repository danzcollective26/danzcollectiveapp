-- Liga de «Rey del Caño»: se entra con la cuenta de la app. Pedido por el propietario el 27/12/2026.
-- Un equipo por cuenta. Desaparecen el apodo con PIN y la entrada sin cuenta.
-- De la cuenta solo se guarda su identificador, que no se enseña a nadie: los demás ven el apodo.
begin;

alter table cano.equipos add column cuenta uuid unique references auth.users (id) on delete set null;
alter table cano.equipos alter column pin drop not null;

-- Devuelve la llave del equipo de quien ha entrado. Sin equipo: lo crea si llega un apodo y, si no, devuelve null.
create function public.cano_mia(p_apodo text default null, p_banda jsonb default null) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); e cano.equipos%rowtype; n integer; a text := regexp_replace(btrim(coalesce(p_apodo, '')), '\s+', ' ', 'g');
begin
  if u is null then perform cano.falla('Entra con tu cuenta para jugar la liga.'); end if;
  perform pg_advisory_xact_lock(727002);
  select * into e from cano.equipos where cuenta = u;
  if found then
    if e.estado = 'fuera' then perform cano.falla('Tu equipo está fuera de la liga. Habla con quien la lleva.'); end if;
    return cano.llave_nueva(e.id);
  end if;
  if p_apodo is null then return null; end if;
  if char_length(a) not between 2 and 14 or a !~ '^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]+$' then perform cano.falla('El apodo lleva entre 2 y 14 letras o números.'); end if;
  if not cano.banda_vale(p_banda) then perform cano.falla('Ese equipo no se puede enviar.'); end if;
  if (select count(*) from cano.equipos where estado = 'pendiente') >= 40 then perform cano.falla('Hay demasiadas peticiones por revisar. Prueba más tarde.'); end if;
  if exists (select 1 from cano.equipos where lower(apodo) = lower(a)) then perform cano.falla('Ese apodo ya está cogido.'); end if;
  insert into cano.equipos (apodo, banda, cuenta) values (a, p_banda, u) returning id into n;
  return cano.llave_nueva(n);
end $$;

revoke all on function public.cano_mia(text, jsonb) from public, anon, authenticated;
grant execute on function public.cano_mia(text, jsonb) to authenticated;
revoke all on function public.cano_apunta(text, text, jsonb), public.cano_entra(text, text), public.cano_sale(text) from public, anon, authenticated;
-- El resto de la liga también pide tener la sesión abierta.
revoke execute on function public.cano_cambia(text, jsonb), public.cano_liga(text), public.cano_empieza(text, integer), public.cano_resultado(text, integer, integer, integer, jsonb),
  public.cano_fecha(text, integer, text, timestamptz), public.cano_presente(text, integer), public.cano_directo(text, integer, integer, integer, jsonb) from anon;

commit;
notify pgrst, 'reload schema';

-- Reversión: drop function public.cano_mia(text, jsonb); alter table cano.equipos drop column cuenta;
-- y repetir los «grant execute» del final de 20261227190000_rey_del_cano_liga.sql.
