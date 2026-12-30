import { test } from 'node:test'
import assert from 'node:assert/strict'
const store = new Map<string, string>()
;(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) }, removeItem: (k: string) => { store.delete(k) } }
const { nextMedal } = await import('../src/arcade/kart/ghost.ts')
const { markStreak, readStreak } = await import('../src/arcade/kart/daily.ts')

test('SIGUIENTE OBJETIVO: names the next medal and the gap to it, nothing at gold', () => {
  assert.deepEqual(nextMedal(105000, 100000), { medal: 'bronce', gap: 5000 })
  assert.deepEqual(nextMedal(95000, 100000), { medal: 'plata', gap: 2000 })
  assert.deepEqual(nextMedal(90000, 100000), { medal: 'oro', gap: 4000 })
  assert.equal(nextMedal(80000, 100000), null)
  assert.equal(nextMedal(null, 100000), null)
})
test('RACHA: consecutive days count up, the same day counts once, a missed day starts over', () => {
  store.clear()
  assert.equal(markStreak('2026-12-30'), 1); assert.equal(markStreak('2026-12-30'), 1)
  assert.equal(markStreak('2026-12-31'), 2); assert.equal(markStreak('2027-01-01'), 3)
  assert.equal(readStreak('2027-01-02'), 3, 'still alive the next day before playing')
  assert.equal(readStreak('2027-01-03'), 0)
  assert.equal(markStreak('2027-01-03'), 1)
})
