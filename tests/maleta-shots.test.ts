import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aim, CASE, HAND_Y, left, takeEvents } from '../src/arcade/maleta/engine.ts'
import { createShots, joined, needed, shoot, shotStars, stepShots, store, TONES, WILD, type ShotLevel } from '../src/arcade/maleta/shots.ts'
import { nextShot, parseShots, SHOT_LEVELS, ZONES } from '../src/arcade/maleta/shotLevels.ts'

/** One ball of a colour from x, waiting `wait` seconds first. Says if it went in and how long it took. */
function throwOne(level: ShotLevel, tone: number, x: number, wait = 1) {
  const g = createShots({ ...level, queue: [tone, 0, 0, 0, 0, 0, 0, 0] }), r = TONES[tone].size; g.time = wait; aim(g, x); assert.ok(shoot(g)); let ticks = 0
  while (g.pieces.length) { stepShots(g); ticks++; for (const p of g.pieces) assert.ok(p.x >= r - .01 && p.x <= CASE.w - r + .01 && p.y < HAND_Y + 1) }
  return { inside: takeEvents(g).some(e => e.type === 'in'), seconds: ticks / 120 }
}

test('there are ten levels per zone and the ask grows', () => {
  SHOT_LEVELS.forEach((l, i) => assert.ok(!i || l.goal >= SHOT_LEVELS[i - 1].goal, `level ${i + 1}`)); assert.equal(SHOT_LEVELS[0].goal, 0); assert.equal(SHOT_LEVELS[59].goal, WILD - 1)
  assert.equal(SHOT_LEVELS.length, ZONES.length * 10); assert.equal(new Set(SHOT_LEVELS.map(l => JSON.stringify([l.box, l.bars]))).size, SHOT_LEVELS.length)
  for (const l of SHOT_LEVELS) { assert.ok(l.bars.length && l.queue.length >= needed(l) + 4); assert.ok(l.box.x - l.box.w / 2 - (l.box.move?.x ?? 0) > 0 && l.box.x + l.box.w / 2 + (l.box.move?.x ?? 0) < CASE.w) }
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
  assert.equal(shotStars(open, 0), 3); const six = { ...open, queue: [0, 0, 0, 0, 0, 0] }; assert.equal(shotStars(six, 3), 3); assert.equal(shotStars(six, 1), 2); assert.equal(shotStars(six, 0), 1)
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
