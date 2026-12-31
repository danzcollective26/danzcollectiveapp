-- HOTEL DANZ: reports still work after leaving the room, reach the moderators with what was really written, and the
-- chat and nickname filters see through the usual tricks. Same functions and arguments: the published app keeps working.
begin;

-- Where each person has been lately, so that sharing a room can be checked for half an hour. Removed after an hour or so.
create table danz_private.hotel_stays (
  user_id uuid not null references danz_private.hotel_people(user_id) on delete cascade,
  place text not null, room smallint not null,
  since timestamptz not null default now(), seen timestamptz not null default now(),
  primary key (user_id, since)
);
create index hotel_stays_room_idx on danz_private.hotel_stays(place, room, seen);
alter table danz_private.hotel_stays enable row level security;
revoke all on danz_private.hotel_stays from public, anon, authenticated;
create function danz_private.hotel_stay() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.place = new.place and old.room = new.room and old.seen_at > now() - interval '70 seconds' then
    update danz_private.hotel_stays set seen = now() where user_id = new.user_id
      and since = (select max(since) from danz_private.hotel_stays where user_id = new.user_id) and place = new.place and room = new.room;
    if found then return null; end if;
  end if;
  insert into danz_private.hotel_stays (user_id, place, room) values (new.user_id, new.place, new.room)
    on conflict (user_id, since) do update set place = excluded.place, room = excluded.room, seen = excluded.seen;
  return null;
end $$;
create trigger hotel_stay after insert or update on danz_private.hotel_seats for each row execute function danz_private.hotel_stay();
insert into danz_private.hotel_stays (user_id, place, room, since, seen) select user_id, place, room, seen_at, seen_at from danz_private.hotel_seats;

-- What was typed before the filter, only when the filter changed it. Same life as the line: three days, or the report's.
alter table danz_private.hotel_chat add column raw text;

create or replace function danz_private.hotel_words() returns text
language sql immutable set search_path = '' as $$ select '^(put[ao]s?|putit[ao]s?|hdp|hdlgp|joputas?|hij[oa]s?deputa|hij[oa]putas?|cabron(a|es|as|azo)?|maric(on|ona|ones|as?)|zorras?|gilipollas?|subnormal(es)?|retrasad[oa]s?|mongol[oa]s?|negratas?|sudacas?|nazis?|hitler|viola(r|rte|dor|dores)|suicidate|matate|muerete|porno|nudes?|pedofil[oa]s?|pederastas?|pollas?|follar(te|me)?)$|(hijoputa|hijodeputa|maricon|gilipolla|subnormal|negrata|sudaca|hitler|violador|pedofil|pederasta|porno)' $$;

create or replace function danz_private.hotel_bad_name(p text) returns boolean
language sql immutable set search_path = '' as $$
  with trozos as (select w from regexp_split_to_table(coalesce(p, ''), '[ ._&''-]+') w where w <> ''),
    todo as (select danz_private.hotel_plain(w) as w from trozos union all
      select danz_private.hotel_plain(string_agg(w, '')) from trozos having bool_and(char_length(w) = 1))
  select char_length(regexp_replace(coalesce(p, ''), '\D', '', 'g')) > 4 or exists (select 1 from todo where w ~ danz_private.hotel_words()
    or w ~ '^(tetas?|tetitas?|culos?|penes?|cono|semen|sexo)$'
    or w ~ '^(admin[a-zñ]*|moderador[a-zñ]*|mod|soporte[a-zñ]*|staf[a-zñ]*|danz|danzcolective|bot)$')
$$;

-- Counting up or down is not a phone number.
create function danz_private.hotel_counting(p text) returns boolean
language sql immutable set search_path = '' as $$ select strpos('012345678910111213', p) > 0 or strpos('109876543210', p) > 0 $$;

-- Same steps as `sinDatos` and `sinFeas` in src/arcade/hotel/modales.ts.
create function danz_private.hotel_tidy(p text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  v text := p; m text; w text[]; l text[]; hide boolean[]; own boolean[]; res text[] := '{}'; f text; ph text[]; t text; d text; n text; letters boolean;
  i int; j int; k int; joined text; bad constant text := danz_private.hotel_words();
  digits constant jsonb := '{"cero":"0","uno":"1","una":"1","dos":"2","tres":"3","cuatro":"4","cinco":"5","seis":"6","siete":"7","ocho":"8","nueve":"9","diez":"10","once":"11","doce":"12","trece":"13","catorce":"14","quince":"15","veinte":"2","treinta":"3","cuarenta":"4","cincuenta":"5","sesenta":"6","setenta":"7","ochenta":"8","noventa":"9","cien":"1","ciento":"1","doscientos":"2","trescientos":"3","cuatrocientos":"4","quinientos":"5","seiscientos":"6","setecientos":"7","ochocientos":"8","novecientos":"9","y":""}';
begin
  v := regexp_replace(v, '(https?://|www\.)\S+', '···', 'gi');
  v := regexp_replace(v, '\S+@\S+\.\S+', '···', 'g');
  v := regexp_replace(v, '\S+\s+arroba\s+\S+(\s+punto\s+\S+)?', '···', 'gi');
  v := regexp_replace(v, '\S+\s+punto\s+(com|net|org)(?=\s|$)', '···', 'gi');
  v := regexp_replace(v, '(^|\s)\S+\.(com|es|net|org|io|gg|link|xyz)(?=[\s/,!?]|$)\S*', '\1···', 'gi');
  v := regexp_replace(v, '(^|\s)\S+\.(me|app)/\S*', '\1···', 'gi');
  v := regexp_replace(v, '(^|\s)@[[:alnum:]_.]{3,}', '\1···', 'g');
  v := regexp_replace(v, '(^|\s)(insta|instagram|ig|tiktok|snap|snapchat|telegram|discord|whatsapp|wasap|wasa|twitter)(\s+(es|soy)\s+|\s*[:=]\s*|\s+)(\S*[0-9_]\S*)', '\1\2\3···', 'gi');
  for m in select r[1] from regexp_matches(v, '((?:\+?\d[\s.,/_()*|-]{0,3}){9,})', 'g') r loop
    if not danz_private.hotel_counting(regexp_replace(m, '\D', '', 'g')) then v := replace(v, m, '··· '); end if;
  end loop;
  -- numbers said in words
  w := string_to_array(v, ' '); i := 1;
  while i <= cardinality(w) loop
    j := i; d := ''; letters := false;
    while j <= cardinality(w) loop
      t := regexp_replace(translate(lower(w[j]), 'áéíóú', 'aeiou'), '[.,;-]', '', 'g');
      n := case when t ~ '^\d+$' then t else digits->>t end;
      exit when n is null or (d = '' and n = '');
      letters := letters or t !~ '^\d'; d := d || n; j := j + 1;
    end loop;
    if letters and char_length(d) >= 9 and not danz_private.hotel_counting(d) then w := w[:i-1] || array['···'] || w[j:]; i := i + 1;
    else i := greatest(j, i + 1); end if;
  end loop;
  v := btrim(array_to_string(w, ' '));
  if v = '' then return v; end if;
  w := string_to_array(v, ' ');
  select array_agg(danz_private.hotel_plain(x) order by o) into l from unnest(w) with ordinality u(x, o);
  select array_agg(x ~ bad order by o) into own from unnest(l) with ordinality u(x, o);
  hide := own; i := 1;
  -- letter by letter: "p u t a"
  while i <= cardinality(w) loop
    j := i;
    while j <= cardinality(w) and char_length(l[j]) = 1 and char_length(w[j]) <= 2 loop j := j + 1; end loop;
    if j - i >= 3 then
      joined := danz_private.hotel_plain(array_to_string(l[i:j-1], ''));
      if joined ~ bad then for k in i..j-1 loop hide[k] := true; end loop; end if;
    end if;
    i := greatest(j, i + 1);
  end loop;
  foreach f in array array['te voy a matar','te vamos a matar','voy a matarte','ojala te mueras','negro de mierda','negra de mierda','moro de mierda','mora de mierda','gitano de mierda','gitana de mierda','vete a tu pais'] loop
    ph := string_to_array(f, ' ');
    for i in 1..cardinality(l) - cardinality(ph) + 1 loop
      if l[i:i+cardinality(ph)-1] = ph then for k in i..i+cardinality(ph)-1 loop hide[k] := true; end loop; end if;
    end loop;
  end loop;
  for i in 1..cardinality(w) loop
    if not hide[i] then res := res || w[i];
    elsif i = 1 or not hide[i-1] or own[i] then res := res || '···'::text; end if;
  end loop;
  return array_to_string(res, ' ');
end $$;

create or replace function danz_private.hotel_say(p_text text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := danz_private.hotel_user(); v_me danz_private.hotel_people%rowtype; v_seat danz_private.hotel_seats%rowtype; v text; v_raw text;
begin
  -- The row lock makes the pace limit hold when several lines arrive at once.
  select * into v_me from danz_private.hotel_people where user_id = v_user for update;
  select * into v_seat from danz_private.hotel_seats where user_id = v_user and seen_at > now() - interval '70 seconds';
  if v_seat.user_id is null or v_me.banned_until > now() then return jsonb_build_object('state', 'out'); end if;
  if not danz_private.hotel_chat_on() and not exists (select 1 from public.danz_admins where user_id = v_user) then return jsonb_build_object('state', 'closed'); end if;
  if v_me.muted_until > now() then return jsonb_build_object('state', 'muted', 'until', v_me.muted_until); end if;
  -- No links, mail addresses or phone numbers, whatever the app that sends them.
  v_raw := left(btrim(regexp_replace(regexp_replace(left(coalesce(p_text, ''), 400), '[[:cntrl:]]', ' ', 'g'), '\s+', ' ', 'g')), 90);
  v := left(danz_private.hotel_tidy(v_raw), 90);
  if v = '' then return jsonb_build_object('state', 'empty'); end if;
  if (select count(*) from danz_private.hotel_chat where user_id = v_user and created_at > clock_timestamp() - interval '1 minute') >= 20
    or (select count(*) from danz_private.hotel_chat where user_id = v_user and created_at > clock_timestamp() - interval '3 seconds') >= 3 then
    return jsonb_build_object('state', 'slow');
  end if;
  insert into danz_private.hotel_chat (user_id, place, room, body, raw) values (v_user, v_seat.place, v_seat.room, v, nullif(v_raw, v));
  perform realtime.send(jsonb_build_object('i', v_me.pub, 'm', v), 'say', danz_private.hotel_topic(v_seat.place, v_seat.room) || ':voz', true);
  return jsonb_build_object('state', 'said', 'm', v);
end $$;

create or replace function danz_private.hotel_report(p_who text, p_reason text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := danz_private.hotel_user(); v_it danz_private.hotel_people%rowtype; v_place text; v_lines jsonb; v_old danz_private.hotel_reports%rowtype;
begin
  if p_reason is null or p_reason not in ('insultos','acoso','datos','nombre','otro') then raise exception 'Invalid report' using errcode = '22023'; end if;
  select * into v_it from danz_private.hotel_people where pub = p_who and user_id <> v_user;
  -- Only people you have actually been in a room with, at the same time and in the last half hour.
  select t.place into v_place from danz_private.hotel_stays m join danz_private.hotel_stays t
      on t.place = m.place and t.room = m.room and t.since <= m.seen and m.since <= t.seen
    where m.user_id = v_user and t.user_id = v_it.user_id and least(m.seen, t.seen) > now() - interval '30 minutes'
    order by least(m.seen, t.seen) desc limit 1;
  if v_place is null then return jsonb_build_object('state', 'gone'); end if;
  select * into v_old from danz_private.hotel_reports where target = v_it.user_id and reporter = v_user and closed_at is null for update;
  if v_old.id is null and (select count(*) from danz_private.hotel_reports where reporter = v_user and created_at > now() - interval '1 day') >= 10 then
    return jsonb_build_object('state', 'slow');
  end if;
  -- Only what was said while both were there, as it was typed.
  select coalesce(jsonb_agg(jsonb_build_object('t', created_at, 'm', line) order by created_at), '[]'::jsonb) into v_lines
    from (select c.created_at, coalesce(c.raw, c.body) as line from danz_private.hotel_chat c where c.user_id = v_it.user_id and c.created_at > now() - interval '1 hour'
      and exists (select 1 from danz_private.hotel_stays m where m.user_id = v_user and m.place = c.place and m.room = c.room
        and c.created_at between m.since - interval '1 minute' and m.seen + interval '70 seconds')
      order by c.created_at desc limit 12) t;
  -- Reporting again adds what was said since; what was already kept, the first reason and the date never change.
  if v_old.id is not null then
    update danz_private.hotel_reports set lines = v_old.lines || coalesce((select jsonb_agg(l) from jsonb_array_elements(v_lines) l
        where (l->>'t')::timestamptz > coalesce((select max((o->>'t')::timestamptz) from jsonb_array_elements(v_old.lines) o), '-infinity')), '[]'::jsonb)
      where id = v_old.id and jsonb_array_length(v_old.lines) < 60;
    return jsonb_build_object('state', 'sent');
  end if;
  insert into danz_private.hotel_reports (target, reporter, reason, name, place, lines)
    values (v_it.user_id, v_user, p_reason, v_it.name, split_part(v_place, '-', 1), v_lines) on conflict do nothing;
  -- Three different people in a day silence the chat for an hour while an admin has a look. Only a new report counts.
  if (select count(distinct reporter) from danz_private.hotel_reports where target = v_it.user_id and closed_at is null and created_at > now() - interval '1 day') >= 3 then
    update danz_private.hotel_people set muted_until = greatest(coalesce(muted_until, now()), now() + interval '1 hour') where user_id = v_it.user_id;
  end if;
  return jsonb_build_object('state', 'sent');
end $$;

create or replace function danz_private.hotel_clean() returns void
language sql security definer set search_path = '' as $$
  delete from danz_private.hotel_chat where created_at < now() - interval '3 days';
  delete from danz_private.hotel_reports where closed_at < now() - interval '90 days';
  delete from danz_private.hotel_outs where until < now();
  delete from danz_private.hotel_seats where seen_at < now() - interval '1 hour';
  delete from danz_private.hotel_stays where seen < now() - interval '1 hour';
  delete from danz_private.hotel_log where created_at < now() - interval '1 year';
$$;

revoke all on function danz_private.hotel_stay(), danz_private.hotel_counting(text), danz_private.hotel_tidy(text) from public, anon, authenticated;
notify pgrst, 'reload schema';
commit;
