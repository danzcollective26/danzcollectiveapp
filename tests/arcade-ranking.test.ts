import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { formatMark } from '../src/arcade/ranking/boards.ts'
import { cleanAlias, dropClaim, keepClaim, problemOf, readClaim, save, table, validAlias } from '../src/arcade/ranking/ranking.ts'

const store = new Map<string, string>()
Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) } })
const KEY = 'danz-arcade-ranking-pending-v1'
type Answer = { data?: unknown; error?: { code?: string } | null }
const fake = (answer: (name: string, args: Record<string, unknown>) => Answer, user: string | null = 'A') => {
  const calls: Record<string, unknown>[] = []
  return { calls, client: { auth: { getSession: async () => ({ data: { session: user ? { user: { id: user } } : null } }) }, rpc: async (name: string, args: Record<string, unknown>) => { calls.push({ name, ...args }); return { data: null, error: null, ...answer(name, args) } } } as never }
}
beforeEach(() => store.clear())

test('marks read well', () => {
  assert.equal(formatMark('danzporter-hoy', 65430), '1:05,43'); assert.equal(formatMark('drop-lleno', 14), 'Oleada 14'); assert.equal(formatMark('destruccion', 1234567), '1.234.567')
})
test('aliases are cleaned while typing', () => {
  assert.equal(cleanAlias('  <Ñu>  🎧 dj'), 'Ñu dj'); assert.ok(validAlias('Ñu')); assert.ok(!validAlias('x ')); assert.ok(!validAlias('a'.repeat(13)))
})
test('server answers turn into something the person can act on', () => {
  assert.deepEqual(['PGRST202', '42501', '23505', '54000', '23514', 'XX000'].map(code => problemOf({ code })), ['unavailable', 'signin', 'taken', 'busy', 'invalid', 'failed'])
})
test('without an account nothing is sent or kept', async () => {
  const f = fake(() => ({ data: true }), null)
  assert.equal(await save(f.client, 'destruccion', 50), 'signin'); assert.equal(f.calls.length, 0); assert.equal(store.size, 0)
})
test('a mark without signal waits, only the best of the day, and goes out with the next one', async () => {
  const off = fake(() => { throw new Error('offline') })
  assert.equal(await save(off.client, 'destruccion', 50, 20261228), 'failed')
  assert.equal(await save(off.client, 'destruccion', 90, 20261228), 'failed')
  assert.equal(await save(off.client, 'destruccion', 70, 20261228), 'failed')
  const on = fake(() => ({ data: true }))
  assert.equal(await save(on.client, 'jack-fuga', 10, 20261229), true)
  assert.deepEqual(on.calls.map(c => [c.p_board, c.p_score, c.p_day]), [['destruccion', 90, 20261228], ['jack-fuga', 10, 20261229]]); assert.equal(store.has(KEY), false)
})
test('another account on the same phone does not send your marks', async () => {
  await save(fake(() => { throw new Error('offline') }).client, 'destruccion', 50, 20261228)
  const b = fake(() => ({ data: true }), 'B'); await save(b.client, 'jack-fuga', 5, 20261228)
  assert.deepEqual(b.calls.map(c => c.p_board), ['jack-fuga']); assert.equal(JSON.parse(store.get(KEY)!).length, 1)
})
test('a refused mark is dropped instead of blocking the rest', async () => {
  await save(fake(() => { throw new Error('offline') }).client, 'destruccion', 50, 20261201)
  const f = fake((_n, a) => a.p_board === 'destruccion' ? { error: { code: '22023' } } : { data: true })
  assert.equal(await save(f.client, 'jack-fuga', 5, 20261228), true); assert.equal(store.has(KEY), false)
})
test('a table drops damaged rows and says when it is not there yet', async () => {
  const ok = await table(fake(() => ({ data: { total: 2, rows: [{ place: 1, alias: 'Ana', score: 5, me: false }, { place: 2 }], mine: null } })).client, 'destruccion', 'week')
  assert.ok(typeof ok !== 'string'); assert.equal(ok.rows.length, 1)
  assert.equal(await table(fake(() => ({ error: { code: 'PGRST202' } })).client, 'destruccion', 'week'), 'unavailable')
})

test('a mark made without an account waits an hour for the person to sign in, and no longer', () => {
  const now = Date.UTC(2026, 11, 30, 12); assert.equal(readClaim(now), null)
  keepClaim({ board: 'maleta-libre', score: 2100.4, day: 20261230 }, now)
  assert.deepEqual(readClaim(now + 60_000), { board: 'maleta-libre', score: 2100, day: 20261230 }); assert.equal(readClaim(now + 3_700_000), null)
  dropClaim(); assert.equal(readClaim(now), null)
})
