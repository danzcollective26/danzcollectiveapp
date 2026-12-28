import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { readFile, readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const db = new PGlite()
const ids = Array.from({ length: 13 }, (_, i) => `10000000-0000-4000-8000-0000000000${String(i + 1).padStart(2, '0')}`)
const read = (p: string) => readFile(new URL(`../${p}`, import.meta.url), 'utf8')
before(async () => {
  await db.exec(await read('supabase/tests/platform.sql'))
  await db.exec('alter table auth.users add column email text, add column email_confirmed_at timestamptz')
  await db.exec("create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$")
  await db.exec(await read('supabase/tests/baseline.sql'))
  const files = await readdir(new URL('../supabase/migrations', import.meta.url))
  const apply = async (suffix: string) => { const f = files.filter(f => f.endsWith(suffix)); assert.equal(f.length, 1); await db.exec(await read(`supabase/migrations/${f[0]}`)) }
  for (const f of ['_danz_private_gallery_client_access.sql', '_danz_event_passport.sql', '_danz_admin_events_codes.sql', '_danzpoints_event_pilot.sql']) await apply(f)
  await db.exec(await read('supabase/tests/data.sql'))
  await db.exec('create schema cron; create function cron.schedule(text,text,text) returns bigint language sql as $$select 1::bigint$$')
  const snake = files.find(f => f.endsWith('_danz_snake_competition.sql'))
  await db.exec((await read(`supabase/migrations/${snake}`)).replace('create extension if not exists pg_cron;', '-- cron fixture'))
  for (const f of ['_danz_snake_podium_identity.sql', '_danz_seis.sql']) await apply(f)
  for (const id of ids) await db.query('insert into auth.users(id) values($1) on conflict do nothing', [id])
  await db.exec(`create schema realtime; grant usage on schema realtime to anon, authenticated;
    create table realtime.messages(id uuid, topic text, extension text, payload jsonb, event text, private boolean);
    alter table realtime.messages enable row level security; grant select, insert, update on realtime.messages to anon, authenticated;
    create function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '')::text $$;
    create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language plpgsql as $$
    begin insert into realtime.messages values (gen_random_uuid(), topic, 'broadcast', payload, event, private); end $$;
    create publication supabase_realtime;`)
  for (const f of ['_danz_game_rooms.sql', '_danz_hotel_live.sql', '_danz_live_turns.sql']) await apply(f)
})
beforeEach(async () => { await db.exec('begin') })
afterEach(async () => { await db.exec('rollback') })
after(async () => { await db.close() })

const key = (n: number) => `20000000-0000-4000-8000-0000000000${String(n).padStart(2, '0')}`
/** Like the phones do it: without an account. */
const as = async <T>(role: string, claims: string, sql: string, args: unknown[]) => {
  await db.query("select set_config('request.jwt.claims', $1, true)", [claims]); await db.exec(`set local role ${role}`)
  const { rows } = await db.query<{ v: T }>(sql, args); await db.exec('reset role'); return rows[0]!.v
}
const turn = (n: number, game = 'tekno-ko', size = 2) => as<{ state: string; place?: number }>('anon', '{}', 'select public.danz_live_turn($1,$2,$3) as v', [key(n), game, size])
const leave = (n: number) => as('anon', '{}', 'select public.danz_live_leave($1) as v', [key(n)])
const pulse = (id: string, place = 'club') => as<{ state: string }>('authenticated', JSON.stringify({ sub: id, role: 'authenticated', is_anonymous: false }), 'select public.danz_hotel_pulse($1,$2,$3) as v', [id, place, 'Persona'])
const later = (n: number, time: string) => db.query(`update danz_private.live_turns set seen_at = seen_at - $2::interval, asked_at = asked_at - $2::interval where key = $1`, [key(n), time])

test('one fight plays, the rest wait in order and nobody playing loses the place', async () => {
  assert.deepEqual(await turn(1), { state: 'in' })
  assert.deepEqual(await turn(2), { state: 'wait', place: 1 }); assert.deepEqual(await turn(3), { state: 'wait', place: 2 })
  assert.deepEqual(await turn(1), { state: 'in' }); assert.deepEqual(await turn(3), { state: 'wait', place: 2 })
  await leave(1)
  // The place is free, and it goes to the first in the queue even if the last one asks before.
  assert.deepEqual(await turn(3), { state: 'wait', place: 2 }); assert.deepEqual(await turn(2), { state: 'in' }); assert.deepEqual(await turn(3), { state: 'wait', place: 1 })
})

test('two tank duels fit together, a third waits, and four tanks play alone', async () => {
  assert.equal((await turn(1, 'merendola')).state, 'in'); assert.equal((await turn(2, 'merendola')).state, 'in'); assert.equal((await turn(3, 'merendola')).state, 'wait')
  await leave(3); assert.equal((await turn(4, 'merendola', 4)).state, 'wait')
  // It is first: a small one that would fit does not slip in ahead of it.
  await leave(1); assert.equal((await turn(5, 'merendola')).state, 'wait'); await leave(2); assert.equal((await turn(4, 'merendola', 4)).state, 'in'); assert.equal((await turn(5, 'merendola')).state, 'wait')
})

test('light games have their own queue and cannot starve the big ones', async () => {
  assert.equal((await turn(1)).state, 'in'); assert.equal((await turn(2)).state, 'wait')
  for (let n = 10; n < 14; n++) assert.equal((await turn(n, 'letra-pequena', 4)).state, 'in')
  assert.deepEqual(await turn(14, 'letra-pequena', 4), { state: 'wait', place: 1 })
  await leave(1); assert.equal((await turn(2)).state, 'in'); assert.equal((await turn(14, 'letra-pequena', 4)).state, 'in')
})

test('a phone that vanishes gives its place back, playing or waiting', async () => {
  await turn(1); await turn(2); await turn(3)
  await later(2, '21 seconds'); await later(1, '45 seconds')
  assert.deepEqual(await turn(3), { state: 'wait', place: 1 }); await later(1, '10 seconds'); assert.deepEqual(await turn(3), { state: 'in' })
})

test('the queue has an end, odd requests are refused and the table is closed', async () => {
  await turn(1); for (let n = 2; n < 14; n++) assert.equal((await turn(n)).state, 'wait')
  assert.deepEqual(await turn(20), { state: 'full' })
  for (const [game, size] of [['hotel', 2], ['tekno-ko', 9]] as const) { await db.exec('savepoint s'); await assert.rejects(turn(30, game, size), /Invalid turn/); await db.exec('rollback to s; reset role') }
  await db.exec('savepoint s; set local role anon'); await assert.rejects(db.query('select * from danz_private.live_turns'), /permission denied/); await db.exec('rollback to s')
})

test('a busy hotel leaves less room for matches, and a match leaves less room in the hotel', async () => {
  for (const id of ids.slice(0, 13)) assert.equal((await pulse(id)).state, 'in')
  assert.equal((await turn(1)).state, 'wait', 'a full room and three more people take 37 of 96')
  await db.exec('delete from danz_private.hotel_seats where room > 1')
  assert.equal((await turn(1)).state, 'in')
  // With the fight going on, no more people fit in the busy room; whoever is inside stays, and an empty one is open.
  assert.equal((await pulse(ids[10]!)).state, 'full'); assert.equal((await turn(1)).state, 'in')
  assert.equal((await pulse(ids[0]!)).state, 'in'); assert.equal((await pulse(ids[11]!, 'playa')).state, 'in')
  await leave(1); assert.equal((await pulse(ids[10]!)).state, 'in')
})
