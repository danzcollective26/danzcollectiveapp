import assert from 'node:assert/strict'
import test from 'node:test'
import { createQuality, type Level } from '../src/arcade/mike/quality.ts'

/** Plays `seconds` at the pace that `paceOf` gives each level, and returns every level it went through. */
function play(q: ReturnType<typeof createQuality>, seconds: number, paceOf: (level: Level, t: number) => number) {
  const path: Level[] = []
  for (let t = 0; t < seconds;) { const gap = paceOf(q.level, t); t += gap; const to = q.sample(gap); if (to !== null) path.push(to) }
  return path
}

test('a fluid phone keeps the full look for the whole run, at 60 and at 120 Hz', () => {
  for (const hz of [60, 90, 120]) { const q = createQuality(); assert.deepEqual(play(q, 300, () => 1 / hz), []); assert.equal(q.level, 3) }
})

test('one long stutter, or two slow seconds, do not cost the look', () => {
  const q = createQuality(); play(q, 40, (_, t) => t > 20 && t < 22 ? 1 / 30 : 1 / 60); assert.equal(q.level, 3)
  play(q, 10, (_, t) => t > 5 && t < 5.2 ? .3 : 1 / 60); assert.equal(q.level, 3)
})

test('it stops at the first level the phone can hold', () => {
  const q = createQuality(); assert.deepEqual(play(q, 11, l => [1 / 60, 1 / 60, 1 / 58, 1 / 38][l]), [2])
  const weak = createQuality(); assert.deepEqual(play(weak, 12, l => [1 / 60, 1 / 55, 1 / 35, 1 / 22][l]), [2, 1])
})

test('a phone that caps the web at 30 ends with the full look, because less look would not be faster', () => {
  const q = createQuality(); play(q, 60, () => 1 / 30); assert.equal(q.level, 3)
  assert.deepEqual(play(q, 120, () => 1 / 30), [], 'and it stays there')
})

test('it climbs back when the bad spell is over, and tries less and less if it cannot', () => {
  const q = createQuality(); play(q, 12, l => [60, 50, 38, 28][l] ** -1); assert.ok(q.level < 3)
  play(q, 120, () => 1 / 60); assert.equal(q.level, 3)
  const stuck = createQuality(), path = play(stuck, 300, l => l === 3 ? 1 / 35 : 1 / 60)
  assert.equal(stuck.level, 2); assert.ok(path.length <= 9, `it flickers: ${path}`)
})

test('the slowest phone stays in 3D at the lowest level', () => {
  const q = createQuality(); play(q, 60, l => [1 / 18, 1 / 13, 1 / 10, 1 / 7][l]); assert.equal(q.level, 0)
})

test('pauses, calls and hidden tabs are not slow frames', () => {
  const q = createQuality(); for (let i = 0; i < 200; i++) { q.sample(5); q.sample(0) } assert.equal(q.level, 3)
})
