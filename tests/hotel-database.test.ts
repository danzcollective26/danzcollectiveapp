import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { readFile, readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

const db = new PGlite()
const ids = Array.from({ length: 14 }, (_, i) => `10000000-0000-4000-8000-0000000000${String(i + 1).padStart(2, '0')}`)
const [A, ADMIN, C, D] = ids as [string, string, string, string]
const read = (p: string) => readFile(new URL(`../${p}`, import.meta.url), 'utf8')
before(async () => {
  await db.exec(await read('supabase/tests/platform.sql'))
  await db.exec("create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$")
  await db.exec(await read('supabase/tests/baseline.sql'))
  const files = await readdir(new URL('../supabase/migrations', import.meta.url))
  const apply = async (suffix: string) => { const f = files.filter(f => f.endsWith(suffix)); assert.equal(f.length, 1); await db.exec(await read(`supabase/migrations/${f[0]}`)) }
  for (const f of ['_danz_private_gallery_client_access.sql', '_danz_event_passport.sql', '_danz_admin_events_codes.sql']) await apply(f)
  await db.exec(await read('supabase/tests/data.sql'))
  for (const id of ids) await db.query('insert into auth.users(id) values($1) on conflict do nothing', [id])
  await db.query("insert into public.danz_admin_permissions values($1,'events.manage') on conflict do nothing", [ADMIN])
  // Stand-in for Supabase Realtime: same table shape, grants and helper definitions as the live project.
  await db.exec(`create schema realtime; grant usage on schema realtime to anon, authenticated;
    create table realtime.messages(id uuid, topic text, extension text, payload jsonb, event text, private boolean);
    alter table realtime.messages enable row level security; grant select, insert, update on realtime.messages to anon, authenticated;
    create function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '')::text $$;
    create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language plpgsql as $$
    begin insert into realtime.messages values (gen_random_uuid(), topic, 'broadcast', payload, event, private); end $$;`)
  await apply('_danz_hotel_live.sql')
})
beforeEach(async () => { await db.exec('begin') })
afterEach(async () => { await db.exec('rollback') })
after(async () => { await db.close() })

async function as<T>(id: string | null, fn: () => Promise<T>, { aal = 'aal1', role = 'authenticated', anonymous = false } = {}) {
  await db.exec(`set local role ${role}`)
  await db.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)", [id ?? '', JSON.stringify({ sub: id, aal, is_anonymous: anonymous })])
  try { return await fn() } finally { try { await db.exec('reset role') } catch { /* keep the original error */ } }
}
async function denied(sql: string, args: unknown[] = [], code = '42501') {
  await db.exec('savepoint s')
  try { await assert.rejects(() => db.query(sql, args), (e: { code?: string }) => e.code === code) } finally { await db.exec('rollback to savepoint s; release savepoint s') }
}
const one = async (sql: string, args: unknown[] = []) => (await db.query<{ v: any }>(`select ${sql} as v`, args)).rows[0]!.v
const TAB = '70000000-0000-4000-8000-000000000001', TAB2 = '70000000-0000-4000-8000-000000000002'
const pulse = (id: string, place: string, { name = 'Alguien', open = false, kind = null as string | null, tab = TAB, enter = true } = {}) => as(id, () => one('public.danz_hotel_pulse($1,$2,$3,$4,$5,$6)', [tab, place, name, open, kind, enter]))
const say = (id: string, text: string) => as(id, () => one('public.danz_hotel_say($1)', [text]))
const report = (id: string, who: string, reason = 'insultos') => as(id, () => one('public.danz_hotel_report($1,$2)', [who, reason]))
/** What Realtime does when somebody joins a channel or writes to it. */
async function may(id: string | null, topic: string, write: boolean, opts = {}) {
  return as(id, async () => {
    await db.query("select set_config('realtime.topic',$1,true)", [topic]); await db.exec('savepoint j')
    try {
      if (!write) return (await db.query("select 1 from realtime.messages where topic = 'probe'")).rows.length === 1
      await db.query("insert into realtime.messages(topic, extension, event) values($1,'broadcast','m')", [topic]); return true
    } catch (e) { if ((e as { code?: string }).code !== '42501') throw e; return false } finally { await db.exec('rollback to savepoint j; release savepoint j') }
  }, opts)
}
const sent = async (event: string) => (await db.query<any>('select topic, payload, private from realtime.messages where event=$1', [event])).rows

test('the live channels only open to whoever holds a seat in that very room, and nobody writes to the voice channel', async () => {
  await db.query("insert into realtime.messages(topic, extension) values('probe','broadcast')")
  assert.equal(await may(A, 'hotel-danz:7:club:1', false), false)
  const s = await pulse(A, 'club')
  assert.equal(s.state, 'in'); assert.equal(s.room, 1); assert.match(s.me, /^[0-9a-f]{12}$/); assert.equal(s.mod, false)
  for (const [topic, listen, write] of [['hotel-danz:7:club:1', true, true], ['hotel-danz:7:club:1:voz', true, false], ['hotel-danz:7:club:2', false, false], ['hotel-danz:7:cine:1', false, false], ['otra-cosa', false, false], ['hotel-danz:7:club:1:voz:voz', false, false]] as const) {
    assert.equal(await may(A, topic, false), listen, `listen ${topic}`); assert.equal(await may(A, topic, true), write, `write ${topic}`)
  }
  await pulse(A, 'cine'); assert.equal(await may(A, 'hotel-danz:7:club:1', false), false)
  assert.equal(await may(null, 'hotel-danz:7:cine:1', false, { role: 'anon' }), false); assert.equal(await may(null, 'hotel-danz:7:cine:1', true, { role: 'anon' }), false)
  await db.query("update danz_private.hotel_seats set seen_at = now() - interval '2 minutes'"); assert.equal(await may(A, 'hotel-danz:7:cine:1', false), false)
})

test('no account, no entry; tables and helpers are out of reach', async () => {
  const sql = "select public.danz_hotel_pulse(gen_random_uuid(),'club','Ana')"
  await as(null, () => denied(sql), { role: 'anon' }); await as(A, () => denied(sql), { anonymous: true })
  await as(A, async () => {
    for (const t of ['people', 'seats', 'chat', 'reports', 'outs', 'saves']) await denied(`select * from danz_private.hotel_${t}`)
    await denied(`select danz_private.hotel_throw('${C}')`); await denied(`select danz_private.hotel_census('${C}')`); await denied('select danz_private.hotel_clean()')
    for (const place of ['', 'casa', 'club:2', 'Club', 'casa-xyz']) await denied('select public.danz_hotel_pulse(gen_random_uuid(),$1,$2)', [place, 'Ana'], '22023')
    await denied("select public.danz_hotel_pulse(gen_random_uuid(),'club','😀')", [], '22023')
  })
})

test('chat is signed by the server, cleaned, paced and kept for three days', async () => {
  assert.equal((await say(A, 'hola')).state, 'out')
  const me = (await pulse(A, 'club', { name: 'Ana' })).me
  assert.deepEqual(await say(A, '  mira www.sitio.com y\n ana@correo.es o 612 345 678 '), { state: 'said', m: 'mira ··· y ··· o ···' })
  const [line] = await sent('say')
  assert.equal(line.topic, 'hotel-danz:7:club:1:voz'); assert.equal(line.private, true); assert.deepEqual(line.payload, { i: me, m: 'mira ··· y ··· o ···' })
  assert.equal((await say(A, '   ')).state, 'empty'); await say(A, 'dos'); await say(A, 'x'.repeat(300)); assert.equal((await say(A, 'cuatro')).state, 'slow')
  assert.equal((await sent('say')).length, 3)
  await db.exec("update danz_private.hotel_chat set created_at = now() - interval '4 days'; select danz_private.hotel_clean()")
  assert.equal(await one('(select count(*)::int from danz_private.hotel_chat)'), 0)
})

test('rooms fill to ten, then a second copy opens; the hotel stops at its cap; one seat per account', async () => {
  for (const [i, id] of ids.entries()) assert.equal((await pulse(id, 'club')).room, i < 10 ? 1 : 2)
  const c = await pulse(A, 'club'); assert.equal(c.total, 14); assert.deepEqual(c.rooms, { club: 14 }); assert.equal(c.load, 116)
  assert.equal((await pulse(A, 'club', { tab: TAB2, enter: false })).state, 'moved'); assert.equal((await pulse(A, 'club', { tab: TAB2 })).state, 'in'); assert.equal((await pulse(A, 'club', { enter: false })).state, 'moved')
  await as(A, () => db.query('select public.danz_hotel_leave($1)', [TAB2])); assert.equal((await pulse(C, 'club')).total, 13)
  await db.exec(`insert into auth.users(id) select gen_random_uuid() from generate_series(1,107);
    insert into danz_private.hotel_people(user_id) select id from auth.users on conflict do nothing;
    insert into danz_private.hotel_seats(user_id,tab,place,room) select user_id, gen_random_uuid(), 'relleno', 1 from danz_private.hotel_people where user_id not in (select user_id from danz_private.hotel_seats) and user_id <> '${A}' limit 107`)
  assert.equal((await pulse(A, 'cine')).state, 'full'); assert.equal((await pulse(C, 'cine')).state, 'in')
})

test('a private room opens only while its owner is in with the door open, and the owner can show people out', async () => {
  const me = (await pulse(A, 'club', { name: 'Ana' })).me, casa = `casa-${me}`
  assert.equal((await pulse(C, casa)).state, 'shut'); await pulse(A, casa, { name: 'Ana' }); assert.equal((await pulse(C, casa)).state, 'shut')
  await pulse(A, casa, { name: 'Ana', open: true })
  const visit = await pulse(C, casa, { name: 'Beto' }); assert.equal(visit.state, 'in'); assert.deepEqual(visit.list, [{ i: me, n: 'Ana', r: 'casa', o: true, k: null }])
  await as(C, () => denied('select public.danz_hotel_kick($1)', [me]))
  assert.deepEqual(await as(A, () => one('public.danz_hotel_kick($1)', [visit.me])), { state: 'done' })
  assert.deepEqual((await sent('fuera')).map(m => [m.topic, m.payload.i]), [[`hotel-danz:7:${casa}:1:voz`, visit.me]])
  assert.equal((await pulse(C, casa)).state, 'shut'); assert.equal((await pulse(C, 'club')).state, 'in'); assert.equal((await pulse(D, casa)).state, 'in')
})

test('looking for players reaches every other room once, not on every heartbeat', async () => {
  await pulse(C, 'cine'); await pulse(D, 'club'); await pulse(A, 'club', { name: 'Ana', kind: 'silla' })
  await pulse(A, 'club', { name: 'Ana', kind: 'silla', enter: false }); await pulse(A, 'club', { name: 'Ana' }); await pulse(A, 'club', { name: 'Ana', kind: 'silla' })
  const told = await sent('busca'); assert.equal(told.length, 1); assert.equal(told[0].topic, 'hotel-danz:7:cine:1:voz'); assert.equal(told[0].payload.k, 'silla')
})

test('reports carry what was really said, need a shared room, and three people silence the chat until someone looks', async () => {
  const bad = (await pulse(A, 'club', { name: 'Malo' })).me
  await say(A, 'una grosería'); await pulse(C, 'cine'); assert.equal((await report(C, bad)).state, 'gone')
  for (const id of ids.slice(2, 5)) { await pulse(id, 'club'); assert.equal((await report(id, bad)).state, 'sent'); assert.equal((await report(id, bad, 'acoso')).state, 'sent') }
  assert.equal((await say(A, 'otra')).state, 'muted'); await as(C, () => denied("select public.danz_hotel_report($1,'x')", [bad], '22023'))
  for (const id of [A, C]) await as(id, () => denied('select public.danz_hotel_desk()'), { aal: 'aal2' })
  await as(ADMIN, () => denied('select public.danz_hotel_desk()'))
  const desk = () => as(ADMIN, () => one('public.danz_hotel_desk()'), { aal: 'aal2' }), d = await desk()
  assert.equal(d.reports.length, 3); assert.equal(d.reports[0].name, 'Malo'); assert.equal(d.reports[0].reason, 'acoso'); assert.deepEqual(d.reports[0].lines.map((l: any) => l.m), ['una grosería']); assert.equal(JSON.stringify(d).includes(A), false); assert.equal(d.sanctions.length, 1)
  await as(ADMIN, () => db.query("select public.danz_hotel_judge($1,'siempre')", [d.reports[0].id]), { aal: 'aal2' })
  assert.equal((await pulse(A, 'club')).state, 'banned'); assert.equal(await may(A, 'hotel-danz:7:club:1', false), false); assert.equal((await desk()).reports.length, 0)
  await as(ADMIN, () => db.query('select public.danz_hotel_pardon($1)', [bad]), { aal: 'aal2' }); assert.equal((await pulse(A, 'club')).state, 'in'); assert.equal((await say(A, 'ya')).state, 'said')
})

test('an admin sends somebody out of the hotel from the room itself', async () => {
  const me = (await pulse(A, 'club')).me; assert.equal((await pulse(ADMIN, 'club')).mod, true)
  assert.equal((await as(ADMIN, () => one('public.danz_hotel_kick($1)', [me]))).state, 'done'); assert.equal((await pulse(A, 'cine')).state, 'banned')
})

test('the saved room is private to its account and an old device cannot overwrite a newer one', async () => {
  const load = (id: string) => as(id, () => one('public.danz_hotel_load()')), save = (id: string, data: unknown, rev: number) => as(id, () => one('public.danz_hotel_save($1,$2)', [JSON.stringify(data), rev]))
  const first = await load(A); assert.equal(first.rev, 0); assert.match(first.me, /^[0-9a-f]{12}$/)
  assert.deepEqual(await save(A, { coins: 10 }, 0), { state: 'saved', rev: 1 }); assert.deepEqual(await save(A, { coins: 20 }, 1), { state: 'saved', rev: 2 })
  const old = await save(A, { coins: 5 }, 1); assert.equal(old.state, 'old'); assert.deepEqual(old.data, { coins: 20 }); assert.equal((await save(A, { coins: 5 }, 0)).state, 'old')
  assert.equal((await load(C)).data, undefined); assert.equal((await load(A)).me, first.me)
  await as(A, async () => { await denied('select public.danz_hotel_save($1,2)', [JSON.stringify({ x: 'x'.repeat(41000) })], '22023'); await denied("select public.danz_hotel_save('[]',2)", [], '22023') })
})
