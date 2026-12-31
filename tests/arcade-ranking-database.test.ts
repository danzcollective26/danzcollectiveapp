import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { BOARDS } from '../src/arcade/ranking/boards.ts'

const db = new PGlite()
const [A, B, C] = [1, 2, 3].map(n => `10000000-0000-4000-8000-00000000000${n}`) as [string, string, string]
const read = (p: string) => readFile(new URL(`../${p}`, import.meta.url), 'utf8')
before(async () => {
  await db.exec(await read('supabase/tests/platform.sql'))
  await db.exec("create schema danz_private; create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$")
  await db.exec(await read('supabase/migrations/20261228120000_arcade_clasificaciones.sql'))
  await db.exec(await read('supabase/migrations/20261230223000_groove_night_boards.sql'))
  await db.exec(await read('supabase/migrations/20261230220000_jack_hoy.sql'))
  await db.exec(await read('supabase/migrations/20261231140000_drop_room_boards.sql'))
  for (const id of [A, B, C]) await db.query('insert into auth.users(id) values($1)', [id])
})
beforeEach(async () => { await db.exec('begin') })
afterEach(async () => { await db.exec('rollback') })
after(async () => { await db.close() })

async function as<T>(id: string | null, fn: () => Promise<T>, anonymous = false, role = 'authenticated') {
  await db.exec(`set local role ${role}`)
  await db.query("select set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claims',$2,true)", [id ?? '', JSON.stringify({ sub: id, is_anonymous: anonymous })])
  try { return await fn() } finally { await db.exec('reset role') }
}
async function denied(sql: string, args: unknown[], code: string) {
  await db.exec('savepoint denied')
  try { await assert.rejects(() => db.query(sql, args), (e: { code?: string }) => { assert.equal(e.code, code); return true }) } finally { await db.exec('rollback to savepoint denied;release savepoint denied') }
}
const one = async <T,>(sql: string, args: unknown[] = []) => (await db.query<{ v: T }>(sql, args)).rows[0]!.v
const day = (back = 0) => one<number>("select to_char((clock_timestamp() at time zone 'Europe/Madrid')::date - $1::integer, 'YYYYMMDD')::integer v", [back])
const join = (id: string, alias: string) => as(id, () => one<string>('select public.arcade_join($1) v', [alias]))
const save = async (id: string, board: string, score: number, back = 0) => { const d = await day(back); return as(id, () => one<boolean>('select public.arcade_save($1,$2,$3) v', [board, score, d])) }
type Board = { total: number; mine: { place: number; score: number } | null; rows: { place: number; alias: string; score: number; me: boolean }[] }
const board = (id: string, name: string, scope = 'week') => as(id, () => one<Board>('select public.arcade_board($1,$2) v', [name, scope]))

test('every board the app shows exists on the server with the same rules', async () => {
  const rows = (await db.query<{ id: string; daily: boolean; lower_better: boolean }>('select id, daily, lower_better from danz_private.arcade_boards order by id')).rows
  assert.deepEqual(rows, Object.values(BOARDS).map(b => ({ id: b.id, daily: b.daily === true, lower_better: b.unit === 'time' })).sort((a, b) => a.id < b.id ? -1 : 1))
})

test('without an account, or with an anonymous one, there is nothing to see or save', async () => {
  await as(null, () => denied("select public.arcade_board('destruccion','week')", [], '42501'), false, 'anon')
  await as(A, () => denied("select public.arcade_board('destruccion','week')", [], '42501'), true)
  await as(A, () => denied("select public.arcade_join('Dani')", [], '42501'), true)
  await as(A, async () => {
    for (const t of ['arcade_players', 'arcade_scores', 'arcade_boards']) await denied(`select * from danz_private.${t}`, [], '42501')
  })
})

test('the two new rooms of Drop Defense keep their own marks, within the limit', async () => {
  await join(A, 'Dani'); await join(B, 'Lu')
  assert.equal(await save(A, 'drop-azotea', 14), true); assert.equal(await save(B, 'drop-azotea', 17), true); assert.equal(await save(A, 'drop-parking', 12), true)
  assert.deepEqual((await board(A, 'drop-azotea')).rows.map(r => [r.alias, r.score]), [['Lu', 17], ['Dani', 14]])
  assert.equal((await board(A, 'drop-parking', 'all')).total, 1); assert.equal((await board(A, 'drop-lleno')).total, 0)
  const today = await day()
  await as(A, () => denied('select public.arcade_save($1,$2,$3)', ['drop-parking', 1000, today], '22023'))
})

test('nothing is kept until the person joins with an alias', async () => {
  assert.equal(await save(A, 'destruccion', 900), false)
  assert.equal(await one<number>('select count(*)::integer v from danz_private.arcade_scores'), 0)
  assert.equal(await as(A, () => one('select public.arcade_me() v')), null)
  assert.equal(await join(A, '  Dani   DJ '), 'Dani DJ')
  assert.equal(await as(A, () => one('select public.arcade_me() v')), 'Dani DJ')
  assert.equal(await save(A, 'destruccion', 900), true)
})

test('aliases are short, plain and belong to one person only', async () => {
  await join(A, 'Dani')
  await as(B, async () => {
    await denied("select public.arcade_join('dANI')", [], '23505')
    for (const bad of ['x', 'a@b.com', '<b>', 'demasiado largo', '']) await denied('select public.arcade_join($1)', [bad], '23514')
  })
  assert.equal(await join(A, 'Dani2'), 'Dani2')
  assert.equal(await join(B, 'Dani'), 'Dani')
})

test('the best mark stays, ties go to whoever got there first, and no identifier leaves the server', async () => {
  await join(A, 'Ana'); await join(B, 'Bea'); await join(C, 'Cris')
  await save(A, 'destruccion', 500); await save(B, 'destruccion', 700); await save(C, 'destruccion', 700); await save(A, 'destruccion', 300)
  const seen = await board(A, 'destruccion')
  assert.deepEqual(seen.rows.map(r => [r.place, r.alias, r.score, r.me]), [[1, 'Bea', 700, false], [2, 'Cris', 700, false], [3, 'Ana', 500, true]])
  assert.deepEqual(seen.mine, { place: 3, score: 500 }); assert.equal(seen.total, 3)
  assert.ok(![A, B, C].some(id => JSON.stringify(seen).includes(id)))
  assert.deepEqual(await board(A, 'jack-fuga'), { total: 0, rows: [], mine: null })
})

test('a lower time wins in DANZPORTER and yesterday does not show up today', async () => {
  await join(A, 'Ana'); await join(B, 'Bea')
  await save(A, 'danzporter-hoy', 95000); await save(A, 'danzporter-hoy', 91000); await save(A, 'danzporter-hoy', 99000); await save(B, 'danzporter-hoy', 60000, 1)
  assert.deepEqual((await board(B, 'danzporter-hoy')).rows, [{ place: 1, alias: 'Ana', score: 91000, me: false }])
})

test('a run kept offline counts for its own week and always for the all-time table', async () => {
  await join(A, 'Ana'); await save(A, 'vinyl-cut', 4000, 8); await save(A, 'vinyl-cut', 100)
  assert.equal((await board(A, 'vinyl-cut')).mine?.score, 100)
  assert.equal((await board(A, 'vinyl-cut', 'all')).mine?.score, 4000)
})

test('impossible marks, unknown boards, odd days and floods are turned away', async () => {
  await join(A, 'Ana'); const today = await day(), old = await day(20), before = await day(2)
  await as(A, async () => {
    for (const [name, score, d] of [['nope', 5, today], ['destruccion', 0, today], ['destruccion', 50000001, today], ['danzporter-hoy', 900, today], ['destruccion', 5, old], ['destruccion', 5, 20269999], ['destruccion', 5, null], ['maleta-hoy', 5, before]]) await denied('select public.arcade_save($1,$2,$3)', [name, score, d], '22023')
    await denied("select public.arcade_board('destruccion','month')", [], '22023')
    for (let i = 1; i <= 60; i++) await db.query("select public.arcade_save('destruccion',$1,$2)", [i, today])
    await denied("select public.arcade_save('destruccion',99,$1)", [today], '54000')
  })
})

test('only the first fifty are listed, and your own place still comes back', async () => {
  await db.exec(`insert into auth.users select ('20000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid from generate_series(1, 60) n;
    insert into danz_private.arcade_players (user_id, alias) select ('20000000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid, 'P' || n || '.' from generate_series(1, 60) n;
    insert into danz_private.arcade_scores (board, period, user_id, score) select 'destruccion', 0, user_id, 1000 + row_number() over () from danz_private.arcade_players`)
  await join(A, 'Ana'); await save(A, 'destruccion', 10)
  const seen = await board(A, 'destruccion', 'all')
  assert.equal(seen.rows.length, 50); assert.equal(seen.total, 61); assert.deepEqual(seen.mine, { place: 61, score: 10 })
})

test('leaving or deleting the account removes the alias and every mark; old periods clean themselves', async () => {
  await join(A, 'Ana'); await join(B, 'Bea'); await save(A, 'destruccion', 500); await save(B, 'destruccion', 400)
  await db.query("insert into danz_private.arcade_scores (board, period, user_id, score) values ('destruccion', 20250106, $1, 5)", [B])
  await save(B, 'destruccion', 401)
  assert.equal(await one<number>("select count(*)::integer v from danz_private.arcade_scores where period = 20250106"), 0)
  assert.equal(await as(A, () => one('select public.arcade_leave() v')), true)
  assert.equal(await one<number>('select count(*)::integer v from danz_private.arcade_scores where user_id = $1', [A]), 0)
  await db.query('delete from auth.users where id = $1', [B])
  assert.equal(await one<number>('select count(*)::integer v from danz_private.arcade_players'), 0)
})
