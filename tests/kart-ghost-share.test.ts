import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { cleanAlias, normalizeCode, validAlias, validCode, fetchFriendGhost, shareGhost, setFriendGhost, friendGhostFor } from '../src/arcade/kart/ghostShare.ts'

const fake = (rpc: (name: string, args?: object) => unknown, user: object | null = { id: 'u', is_anonymous: false }) =>
  ({ auth: { getUser: async () => ({ data: { user } }) }, rpc: async (name: string, args?: object) => rpc(name, args) }) as never

test('Codes and aliases are normalised and validated before reaching the server', () => {
  assert.equal(normalizeCode(' ab-c2 9k '), 'ABC29K'); assert.ok(validCode('ABC29K'))
  assert.ok(!validCode('ABCI29'), 'no confusable I/O/0/1'); assert.ok(!validCode('ABC'))
  assert.equal(cleanAlias('  <b>Ana</b>  '), 'bAnab'); assert.equal(cleanAlias('una alias muy largo'), 'una alias mu')
  assert.ok(validAlias('Ana')); assert.ok(!validAlias('A')); assert.ok(!validAlias('a@b.com'))
})
test('Sharing needs a signed-in member and only sends path, time, colour and alias', async () => {
  const ghost = { ms: 40000, color: '#ff0000', label: 'TU FANTASMA', samples: [1, 2, 3] }
  assert.equal(await shareGhost(fake(() => ({ data: null, error: null }), null), 'dock', ghost, 'Ana'), 'signin')
  assert.equal(await shareGhost(fake(() => ({ data: null, error: null }), { id: 'u', is_anonymous: true }), 'dock', ghost, 'Ana'), 'signin')
  let sent: Record<string, unknown> = {}
  const ok = await shareGhost(fake((_n, args) => { sent = args as Record<string, unknown>; return { data: { code: 'ABC29K', course: 'dock', ms: 40000, expiresAt: '2027-01-13' }, error: null } }), 'dock', ghost, 'Ana')
  assert.deepEqual(Object.keys(sent).sort(), ['p_alias', 'p_color', 'p_course', 'p_ms', 'p_samples'])
  assert.equal(typeof ok === 'object' && ok.code, 'ABC29K')
  assert.equal(await shareGhost(fake(() => ({ data: null, error: { code: 'PGRST202' } })), 'dock', ghost, 'Ana'), 'unavailable')
  assert.equal(await shareGhost(fake(() => ({ data: null, error: null })), 'luna', ghost, 'Ana'), 'invalid')
})
test('A fetched friend ghost is validated and labelled with its alias, and lives only in memory', async () => {
  const good = await fetchFriendGhost(fake(() => ({ data: { course: 'ocho-r', alias: 'Ana', ms: 51000, color: '#00ff00', samples: [1, 2, 3, 4, 5, 6] }, error: null })), 'abc29k')
  assert.ok(typeof good === 'object'); assert.equal(good.ghost.label, 'ANA'); assert.equal(good.course, 'ocho-r')
  assert.equal(await fetchFriendGhost(fake(() => ({ data: { course: 'ocho', alias: 'x', ms: 1, color: 'red', samples: [1] }, error: null })), 'ABC29K'), 'missing')
  assert.equal(await fetchFriendGhost(fake(() => ({ data: null, error: null })), 'ABC29K'), 'missing')
  assert.equal(await fetchFriendGhost(fake(() => { throw new Error('never called') }), 'nope'), 'missing')
  setFriendGhost(good); assert.equal(friendGhostFor('ocho-r')?.label, 'ANA'); assert.equal(friendGhostFor('ocho'), null)
  setFriendGhost(null); assert.equal(friendGhostFor('ocho-r'), null)
})
test('The ghost-sharing migration is marked unapplied, private and limited to what the code needs', () => {
  const sql = readFileSync('supabase/migrations/20261214120000_kart_ghost_shares.sql', 'utf8')
  assert.match(sql, /^-- NOT APPLIED/)
  assert.match(sql, /create table if not exists danz_private\.kart_ghost_shares/)
  assert.match(sql, /revoke all on danz_private\.kart_ghost_shares from public, anon, authenticated/)
  assert.match(sql, /references auth\.users \(id\) on delete cascade/)
  assert.match(sql, /interval '30 days'/)
  assert.doesNotMatch(sql, /email|instagram|avatar|photo/i)
  assert.match(sql, /grant execute on function public\.kart_ghost_share\(text, text, integer, text, jsonb\) to authenticated;/)
})
