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

test('the meter tells the real average, the worst moments and the stutters', () => {
  const q = createQuality(); assert.equal(q.run, null)
  play(q, 60, (_, t) => t % 2 < 1 / 60 ? .1 : 1 / 60)
  const run = q.run!
  assert.ok(run.fps >= 57 && run.fps < 60, `average ${run.fps}`); assert.ok(run.low < 50, `worst ${run.low}`); assert.ok(run.hitches >= 27 && run.hitches <= 31, `stutters ${run.hitches}`)
})

test('stutter after stutter takes the look down, never below «ligera», and it tries again less and less', () => {
  const q = createQuality(), path = play(q, 240, (_, t) => t % .4 < 1 / 60 ? .08 : 1 / 60)
  assert.equal(q.level, 1); assert.deepEqual(path.slice(0, 2), [2, 1]); assert.ok(path.length <= 6, `it flickers: ${path}`)
})

test('a phone that loses almost half its frames is not fluid, whatever its middle frame says', () => {
  const q = createQuality(); let i = 0; const path = play(q, 20, l => (l === 3 ? [1, 2, 1, 2, 1, 2, 1, 2, 1, 1, 2][i++ % 11] : 1) / 60)
  assert.ok(path.length > 0 && q.level === 2, `it stays at ${q.level}`); assert.ok(q.run!.fps < 60)
})

test('a freeze of half a second counts as a stutter, and does not cost the look by itself', () => {
  const q = createQuality(); play(q, 60, (_, t) => t % 5 < 1 / 60 ? .5 : 1 / 60)
  assert.ok(q.run!.hitches >= 10, `it saw ${q.run!.hitches}`); assert.ok(q.run!.fps < 58); assert.equal(q.level, 3)
})
