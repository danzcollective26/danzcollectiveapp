import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aim, CASE, HAND_Y, left, takeEvents } from '../src/arcade/maleta/engine.ts'
import { createShots, HEAVY, joined, needed, plan, shoot, shotStars, stepShots, store, toneOf, TONES, TWIN, WILD, type ShotLevel } from '../src/arcade/maleta/shots.ts'
import { nextShot, parseShots, SHOT_LEVELS, ZONES } from '../src/arcade/maleta/shotLevels.ts'

/** One ball of a colour from x, waiting `wait` seconds first. Says if it went in and how long it took. */
function throwOne(level: ShotLevel, tone: number, x: number, wait = 1) {
  const g = createShots({ ...level, queue: [tone, 0, 0, 0, 0, 0, 0, 0] }), r = TONES[toneOf(tone)].size; g.time = wait; aim(g, x); assert.ok(shoot(g)); let ticks = 0
  while (g.pieces.length) { stepShots(g); ticks++; for (const p of g.pieces) assert.ok(p.x >= r - .01 && p.x <= CASE.w - r + .01 && p.y < HAND_Y + 1) }
  return { inside: takeEvents(g).some(e => e.type === 'in'), seconds: ticks / 120 }
}

test('there are ten levels per zone and the ask grows', () => {
  const plain = SHOT_LEVELS.filter(l => !l.ask); plain.forEach((l, i) => assert.ok(!i || l.goal >= plain[i - 1].goal, `plain level ${i + 1}`)); assert.equal(plain.length, 40); assert.equal(SHOT_LEVELS[0].goal, 0); assert.equal(SHOT_LEVELS[59].goal, WILD - 1)
  assert.equal(SHOT_LEVELS.length, ZONES.length * 10); assert.equal(new Set(SHOT_LEVELS.map(l => JSON.stringify([l.box, l.bars]))).size, SHOT_LEVELS.length)
  for (const l of SHOT_LEVELS) { assert.ok(l.bars.length && l.queue.length >= needed(l) + 2); assert.ok(l.box.x - l.box.w / 2 - (l.box.move?.x ?? 0) > 0 && l.box.x + l.box.w / 2 + (l.box.move?.x ?? 0) < CASE.w) }
})

test('every colour of every level can be got in, missing is possible and no ball gets stuck', () => {
  SHOT_LEVELS.forEach((level, i) => { for (const tone of new Set(level.queue)) {
    let hits = 0, total = 0, row = 0, best = 0
    for (let wait = 1; wait < 6; wait += 1.37) { row = 0; for (let x = .5; x <= 9.5; x += .2) { const { inside, seconds } = throwOne(level, tone, x, wait); assert.ok(seconds < 9, `level ${i + 1} from ${x}: ${seconds} s`); total++; if (inside) { hits++; row++; best = Math.max(best, row) } else row = 0 } }
    assert.ok(best >= 2, `level ${i + 1} forgives too little`); assert.ok(hits / total > .06 && hits / total < .7, `level ${i + 1}: ${hits}/${total}`)
  } })
})

test('two alike make the next colour, the mirror ball goes with any, and the last one joins with nothing', () => {
  assert.equal(joined(0, 0), 1); assert.equal(joined(0, 1), -1); assert.equal(joined(WILD, 2), 3); assert.equal(joined(1, WILD), 2); assert.equal(joined(3, 3), -1); assert.equal(joined(WILD, 3), -1)
  const box: number[] = []; assert.deepEqual(store(box, 1), []); assert.deepEqual(store(box, 0), []); assert.deepEqual(store(box, 0), [1, 2]); assert.deepEqual(box, [2]); assert.deepEqual(store(box, 0), []); assert.deepEqual(store(box, WILD), [3]); assert.deepEqual(box, [3, 0])
  const alone: number[] = []; assert.deepEqual(store(alone, WILD), []); assert.deepEqual(store(alone, 1), [2])
})

const open: ShotLevel = { box: { x: 5, w: 3 }, bars: [], goal: 1, queue: [0, 0, 0] }
test('a level is won with its ball in the box, and lost as soon as the balls left cannot make it', () => {
  const play = (xs: number[], level = open) => { const g = createShots(level); for (const x of xs) { g.cooldown = 0; aim(g, x); shoot(g); while (g.pieces.length) stepShots(g) } return g }
  const won = play([5, 1, 5]); assert.equal(won.phase, 'won'); assert.equal(left(won), 0); assert.deepEqual(won.shots!.inside, [1])
  assert.equal(shotStars(open, 1), 3); assert.equal(shotStars(open, 0), 1); const six = { ...open, queue: [0, 0, 0, 0, 0, 0] }; assert.equal(shotStars(six, 3), 3); assert.equal(shotStars(six, 1), 2); assert.equal(shotStars(six, 0), 1)
  const lost = play([1, 1]); assert.equal(lost.phase, 'short'); assert.deepEqual(takeEvents(lost).filter(e => ['lost', 'short'].includes(e.type)).map(e => e.type), ['lost', 'lost', 'short']); assert.equal(shoot(lost), false)
  assert.equal(play([1, 5], { ...open, goal: 2, queue: [1, WILD, 1] }).phase, 'playing')
})

test('two balls alike that touch on the way down join; different ones go through each other', () => {
  const meet = (tone: number) => { const g = createShots({ ...open, goal: 3, queue: [0, tone, 2, 2, 2] }); aim(g, 5); shoot(g); g.cooldown = 0; g.pieces[0].vy = 0; shoot(g); stepShots(g); return g.pieces.map(p => p.tone) }
  assert.deepEqual(meet(0), [1]); assert.deepEqual(meet(1), [0, 1])
})

test('a level opens when the one before has a star, also with broken storage', () => {
  assert.equal(nextShot(parseShots('{no')), 0); assert.equal(nextShot(parseShots('[3,1,0,3]')), 2); assert.equal(parseShots('[3,1,0,3]')[3], 0); assert.equal(nextShot(SHOT_LEVELS.map(() => 1)), SHOT_LEVELS.length - 1)
})

test('one, two and three stars can all be had in every level', () => {
  SHOT_LEVELS.forEach((l, i) => { const spare = l.queue.length - needed(l), got = new Set(Array.from({ length: spare + 1 }, (_, rest) => shotStars(l, rest))); assert.deepEqual([...got].sort(), [1, 2, 3], `level ${i + 1}`) })
})

test('the small box is apart from the big one, can be got into, and raises the ball one colour', () => {
  const two = SHOT_LEVELS.map((level, i) => ({ level, i })).filter(({ level }) => level.plus); assert.equal(two.length, 19)
  for (const { level, i } of two) { const p = level.plus!, b = level.box, room = Math.abs(p.x - b.x) - p.w / 2 - b.w / 2 - (b.move?.x ?? 0); assert.ok(room > .28 && p.x - p.w / 2 > .14 && p.x + p.w / 2 < CASE.w - .14, `level ${i + 1}: ${room}`) }
  const g = createShots({ ...open, plus: { x: 8.5, w: 1.7 }, goal: 1, queue: [0, 0, 0] }); aim(g, 8.5); shoot(g); while (g.pieces.length) stepShots(g)
  assert.equal(g.phase, 'won'); assert.deepEqual(g.shots!.inside, [1]); assert.ok(takeEvents(g).some(e => e.type === 'in' && e.plus && e.tone === 1))
})

const pin: ShotLevel = { box: { x: 5, w: 3 }, bars: [{ x1: 5, y1: 7, x2: 5, y2: 7, r: .3 }], goal: 3, queue: [0, 0, 0, 0, 0, 0, 0, 0] }
test('PESADA hardly bounces and DOBLE splits into two balls that only join in the box', () => {
  const highest = (code: number) => { const g = createShots({ ...pin, queue: [code, ...pin.queue] }); aim(g, 5.02); shoot(g); let low = 99, top = 0; for (let i = 0; i < 600 && g.pieces.length; i++) { stepShots(g); const y = g.pieces[0]?.y ?? 0; low = Math.min(low, y); if (low < 7.9) top = Math.max(top, y - low) } return top }
  assert.ok(highest(0) > highest(HEAVY) * 2, `${highest(0)} / ${highest(HEAVY)}`)
  const g = createShots({ ...pin, queue: [TWIN + 1, ...pin.queue] }); aim(g, 5.1); shoot(g); let most = 0; while (g.pieces.length) { stepShots(g); most = Math.max(most, g.pieces.length) }
  const events = takeEvents(g); assert.equal(most, 2); assert.equal(events.filter(e => e.type === 'split').length, 1); assert.equal(events.filter(e => e.type === 'in' || e.type === 'lost').length, 2)
})

test('some levels ask for several colours, balls in a row or the golden box, and all can be met', () => {
  const run = (level: ShotLevel, xs: number[]) => { const g = createShots(level); for (const x of xs) { if (g.phase !== 'playing') break; g.cooldown = 0; aim(g, x); shoot(g); while (g.pieces.length) stepShots(g) } return g }
  const two = { ...open, ask: { type: 'set', tones: [0, 1] }, goal: 1, queue: [0, 0, 0, 0] } as ShotLevel
  assert.equal(needed(two), 3); assert.equal(run(two, [5, 5, 5]).phase, 'won'); assert.equal(run(two, [5, 5, 1, 5]).phase, 'won'); assert.equal(run(two, [1, 1]).phase, 'short', 'two pink ones cannot be a blue and a pink')
  // With both colours at hand, a pink one that would undo it is better let go.
  assert.equal(plan({ goal: 1, ask: { type: 'set', tones: [0, 2] } }, false, [0, 1], [0, 1, 0])?.move, 'skip'); assert.equal(plan({ goal: 2, ask: { type: 'set', tones: [1, 2] } }, false, [1, 0], [0, 0])?.balls ?? null, null)
  const row = { ...open, ask: { type: 'row', n: 2 }, queue: [0, 0, 0, 0] } as ShotLevel; assert.equal(run(row, [5, 1, 5]).phase, 'playing'); assert.equal(run(row, [5, 1, 5, 5]).phase, 'won'); assert.equal(run(row, [5, 1, 5, 1]).phase, 'short')
  const gold = { ...open, box: { x: 3, w: 2 }, plus: { x: 7, w: 1.7 }, ask: { type: 'gold', n: 1 }, queue: [0, 0, 0] } as ShotLevel; assert.equal(run(gold, [3, 3]).phase, 'playing'); assert.equal(run(gold, [3, 7]).phase, 'won')
  for (const l of SHOT_LEVELS) if (l.ask) { assert.ok(Number.isFinite(needed(l))); if (l.ask.type === 'gold') assert.ok(l.plus) }
})
