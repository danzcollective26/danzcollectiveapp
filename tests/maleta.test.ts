import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aim, CASE, createGame, daySeed, drop, landing, mult, NO_RECORDS, parseRecords, PIECES, queueAt, radius, record, shake, SHAKE_NEED, step, STEP, takeEvents, TIGHT_FROM, tightAt, TOP, type Game, type Level } from '../src/arcade/maleta/engine.ts'

const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 120 && g.phase === 'playing'; i++) step(g) }
const put = (g: Game, level: Level, x: number, y = PIECES[level].r) => { g.pieces.push({ id: g.ids++, kind: 'plain', level, x, y, vx: 0, vy: 0, a: 0, w: 0, age: 1, over: 0, squash: 0, from: PIECES[level].r }); return g.pieces.at(-1)! }
/** Plays a whole case dropping at pseudo-random spots. */
function play(seed: number, watch?: (g: Game) => void) {
  const g = createGame(seed); let r = seed, wait = 0
  while (g.phase === 'playing' && g.time < 400) {
    if (g.cooldown <= 0 && (wait -= 1 / 120) <= 0) { r = Math.imul(r ^ 0x5bd1e995, 0x01000193) >>> 0; aim(g, (r % 1000) / 100); drop(g); wait = 0.6 }
    step(g); watch?.(g)
  }
  return g
}

test('each piece is bigger and worth more than the one before', () => {
  assert.equal(PIECES.length, TOP + 1)
  for (let i = 1; i < PIECES.length; i++) assert.ok(PIECES[i].r > PIECES[i - 1].r && PIECES[i].points > PIECES[i - 1].points)
  assert.ok(PIECES[TOP].r * 2 < CASE.w * 0.6, 'two Yeppos must fit to be able to meet')
})

test('two equal pieces fuse into the next one and pay', () => {
  const g = createGame(1); put(g, 1, 4); put(g, 1, 4 + PIECES[1].r * 2)
  run(g, 0.5)
  assert.deepEqual(g.pieces.map(p => p.level), [2])
  assert.equal(g.score, PIECES[2].points)
  const merge = takeEvents(g).find(e => e.type === 'merge'); assert.ok(merge?.type === 'merge' && merge.first)
})

test('different pieces never fuse and quick fusions multiply', () => {
  const g = createGame(1); put(g, 0, 3); put(g, 2, 4.6); run(g, 1); assert.equal(g.pieces.length, 2)
  const h = createGame(1); put(h, 0, 2); put(h, 0, 3); put(h, 1, 7); put(h, 1, 7 + PIECES[1].r * 2); run(h, 0.3)
  assert.equal(h.combo, 2); assert.ok(h.score > PIECES[1].points + PIECES[2].points)
})

test('two Yeppos leave the case and pay the big prize', () => {
  const g = createGame(1); put(g, TOP, 2.8); put(g, TOP, 2.8 + PIECES[TOP].r * 1.9); run(g, 0.2)
  assert.equal(g.pieces.length, 0); assert.ok(g.score >= 500)
})

test('the same case is the same for everybody', () => {
  const day = daySeed(new Date(2026, 11, 27)); assert.equal(day, 20261227)
  const a = play(day), b = play(day)
  assert.equal(a.score, b.score); assert.equal(a.drops, b.drops)
  assert.deepEqual(a.pieces.map(p => [p.level, p.x, p.y]), b.pieces.map(p => [p.level, p.x, p.y]))
  assert.notDeepEqual(Array.from({ length: 30 }, (_, i) => queueAt(day, i)), Array.from({ length: 30 }, (_, i) => queueAt(day + 1, i)))
})

test('the pile stays inside the case, nothing is fired out and every run ends', () => {
  for (const seed of [3, 77, 154, 2024, 9001]) {
    let high = 0
    const g = play(seed, x => { for (const p of x.pieces) { assert.ok(Number.isFinite(p.x + p.y + p.a)); assert.ok(p.x >= radius(p) - 0.01 && p.x <= CASE.w - radius(p) + 0.01 && p.y >= radius(p) - 0.01); if (p.age > 0.5) high = Math.max(high, p.y) } })
    assert.equal(g.phase, 'over', `seed ${seed}`)
    assert.ok(high < CASE.h + 5, `seed ${seed} reached ${high}`)
    assert.ok(g.drops > 20, `seed ${seed} lasted ${g.drops} drops`)
  }
})

test('a piece above the rim warns before it loses, and passing by does not count', () => {
  const g = createGame(5); aim(g, 5); drop(g); run(g, 0.8); assert.equal(g.danger, 0)
  const h = createGame(5); for (let i = 0; i < 6; i++) put(h, 4, i % 2 ? 1.8 : 5.3, 1.8 + i * 2.05)
  const tall = put(h, 3, 3.5, CASE.h + 2); tall.over = 1; step(h); assert.ok(h.danger > 0.4 && h.phase === 'playing')
})

test('MENEO needs its fusions and moves the pile', () => {
  const g = createGame(1); put(g, 3, 5); assert.equal(shake(g), false)
  g.shake = SHAKE_NEED; assert.equal(shake(g), true); assert.equal(g.shake, 0)
  // It crouches first, and then the blows really move things.
  const x = g.pieces[0].x; let high = 0; run(g, 0.2); assert.ok(Math.abs(g.pieces[0].x - x) < 0.01); for (let i = 0; i < 180; i++) { step(g); high = Math.max(high, g.pieces[0].y) }
  assert.ok(high > PIECES[3].r + .8, `${high}`); assert.equal(takeEvents(g).filter(e => e.type === 'blow').length, 3)
})

test('MENEO throws out small pieces, never the big ones, and a full case does not lose while it shakes', () => {
  const g = createGame(3); put(g, 0, 2); put(g, 1, 4); put(g, 0, 8); put(g, 4, 6); g.shake = SHAKE_NEED; shake(g); run(g, 2)
  assert.ok(takeEvents(g).filter(e => e.type === 'toss').length >= 1); assert.ok(g.pieces.some(p => p.level === 4))
  const h = createGame(5), tall = put(h, 3, 3.5, CASE.h + 2); tall.over = 1.7; h.shake = SHAKE_NEED; shake(h); run(h, .3); assert.equal(h.phase, 'playing')
})

test('bigger is worth far more than quicker: the multiplier stops at three', () => {
  assert.deepEqual([1, 2, 3, 4, 9].map(mult), [1, 2, 3, 3, 3]); assert.ok(PIECES[TOP].points > PIECES[3].points * 3)
})

test('the guide lands on what is below', () => {
  const g = createGame(1); g.current = 0; aim(g, 5); assert.equal(landing(g), PIECES[0].r)
  put(g, 3, 5); assert.ok(Math.abs(landing(g) - (PIECES[3].r * 2 + PIECES[0].r)) < 1e-9)
})

test('records keep the day apart and survive broken storage', () => {
  assert.deepEqual(parseRecords('{oops'), NO_RECORDS); assert.deepEqual(parseRecords('{"best":-4,"level":99}'), { best: 0, level: 6, daily: null })
  let r = record(NO_RECORDS, { score: 300, best: 4 }, null); assert.equal(r.best, 300); assert.equal(r.daily, null)
  r = record(r, { score: 900, best: 5 }, 20261227); assert.equal(r.best, 300); assert.deepEqual(r.daily, { day: 20261227, best: 900 })
  r = record(r, { score: 100, best: 1 }, 20261228); assert.deepEqual(r.daily, { day: 20261228, best: 100 }); assert.equal(r.level, 5)
})
test('a chain is what one piece sets off: hurrying with the next one does not make it longer', () => {
  const g = createGame(5); put(g, 0, 2).n = 1; put(g, 0, 3).n = 5; put(g, 1, 7).n = 2; put(g, 1, 7 + PIECES[1].r * 2).n = 6; run(g, .3)
  assert.deepEqual([g.merges, g.combo, g.chain], [2, 1, 1], 'two pieces, two fusions apart')
  // One piece joins its twin and what comes out joins the next: that is a chain, also when another one is dropped meanwhile.
  const h = createGame(5); put(h, 0, 4.4).n = 1; put(h, 0, 5.4).n = 4; const near = put(h, 1, 8); near.n = 2; run(h, .1); drop(h); run(h, .4); near.x = h.pieces.find(p => p !== near && p.level === 1)!.x + 1.3; run(h, .1); assert.equal(h.chain, 2); assert.equal(h.chainOf, 4)
})
test('LIBRE tightens at the end, the gigs and the obstacles do not', () => {
  assert.equal(tightAt(TIGHT_FROM - 1), 0); assert.ok(tightAt(TIGHT_FROM) > 0 && tightAt(TIGHT_FROM + 40) > tightAt(TIGHT_FROM)); assert.ok(tightAt(9999) < 2.5)
  const g = createGame(5); g.drops = TIGHT_FROM - 1; drop(g); assert.ok(takeEvents(g).some(e => e.type === 'tight' && e.first)); for (let t = 0; t < 3; t += STEP) step(g); assert.equal(g.pad, tightAt(TIGHT_FROM))
  const gig = createGame(1, { seed: 1, pieces: 200 }); gig.drops = TIGHT_FROM + 40; for (let t = 0; t < 1; t += STEP) step(gig); assert.equal(gig.pad, 0)
})
