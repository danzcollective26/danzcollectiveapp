import { test } from 'node:test'
import assert from 'node:assert/strict'
const store = new Map<string, string>()
;(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) }, removeItem: (k: string) => { store.delete(k) } }
const { achievements } = await import('../src/arcade/kart/achievements.ts')
const { NEW_CAREER, CAREER_KEY, CUPS } = await import('../src/arcade/kart/career.ts')
const { lockedReason, shopItems } = await import('../src/arcade/kart/unlocks.ts')
const none = { wins: [], finishes: [], crewBeaten: [] }

test('LOGROS: a new player has none; they come from what is already saved', () => {
  assert.equal(achievements(NEW_CAREER, none).filter(a => a.done).length, 0)
  const career = { ...NEW_CAREER, won: ['bronce'], stars: Object.fromEntries(CUPS.map(c => [c.id, 3])), tune: { engine: 4, turbo: 4, grip: 4, armor: 4 } }
  const done = achievements(career, { wins: ['dock-r'], finishes: ['dock'], crewBeaten: [] }).filter(a => a.done).map(a => a.id)
  assert.deepEqual(done.sort(), ['bronce', 'meta', 'pleno', 'reves', 'taller', 'victoria'])
})
test('TIENDA: a bought cosmetic is unlocked; cup trophies are never on sale', () => {
  store.clear()
  const items = shopItems(none, [])
  assert.ok(items.some(i => i.key === 'livery:llamas'));assert.ok(!items.some(i => i.key === 'spoiler:gt'), 'cup trophy')
  assert.ok(lockedReason('livery', 'llamas', none))
  store.set(CAREER_KEY, JSON.stringify({ ...NEW_CAREER, bought: ['livery:llamas'] }))
  assert.equal(lockedReason('livery', 'llamas', none), null)
  assert.ok(!shopItems(none).some(i => i.key === 'livery:llamas'))
})
