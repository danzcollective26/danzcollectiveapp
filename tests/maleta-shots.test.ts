import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aim, CASE, HAND_Y, left, takeEvents } from '../src/arcade/maleta/engine.ts'
import { BALL, createShots, shoot, shotStars, stepShots, type ShotLevel } from '../src/arcade/maleta/shots.ts'
import { nextShot, parseShots, SHOT_LEVELS, ZONES } from '../src/arcade/maleta/shotLevels.ts'

/** One ball from x, waiting `wait` seconds first. Says if it went in and how long it took. */
function throwOne(level: ShotLevel, x: number, wait = 1) {
  const g = createShots(level); g.time = wait; aim(g, x); assert.ok(shoot(g)); let ticks = 0
  while (g.pieces.length) { stepShots(g); ticks++; for (const p of g.pieces) assert.ok(p.x >= BALL - .01 && p.x <= CASE.w - BALL + .01 && p.y < HAND_Y + 1) }
  return { inside: g.shots!.in > 0, seconds: ticks / 120 }
}

test('there are ten levels per zone and the ask grows', () => {
  assert.equal(SHOT_LEVELS.length, ZONES.length * 10); assert.equal(new Set(SHOT_LEVELS.map(l => JSON.stringify([l.box, l.bars]))).size, SHOT_LEVELS.length)
  for (const l of SHOT_LEVELS) { assert.ok(l.bars.length && l.balls >= l.need + 4); assert.ok(l.box.x - l.box.w / 2 - (l.box.move?.x ?? 0) > 0 && l.box.x + l.box.w / 2 + (l.box.move?.x ?? 0) < CASE.w) }
})

test('every level can be passed, missing is possible and no ball gets stuck', () => {
  SHOT_LEVELS.forEach((level, i) => {
    let hits = 0, total = 0, row = 0, best = 0
    for (let wait = 1; wait < 6; wait += 1.37) { row = 0; for (let x = .5; x <= 9.5; x += .2) { const { inside, seconds } = throwOne(level, x, wait); assert.ok(seconds < 9, `level ${i + 1} from ${x}: ${seconds} s`); total++; if (inside) { hits++; row++; best = Math.max(best, row) } else row = 0 } }
    assert.ok(best >= 2, `level ${i + 1} forgives too little`); assert.ok(hits / total > .06 && hits / total < .7, `level ${i + 1}: ${hits}/${total}`)
  })
})

test('a level is won when the box has enough, and lost as soon as the balls left are not enough', () => {
  const open: ShotLevel = { box: { x: 5, w: 3 }, bars: [], need: 2, balls: 3 }, play = (xs: number[]) => { const g = createShots(open); for (const x of xs) { g.cooldown = 0; aim(g, x); shoot(g); while (g.pieces.length) stepShots(g) } return g }
  const won = play([5, 1, 5]); assert.equal(won.phase, 'won'); assert.equal(left(won), 0); assert.equal(shotStars(open, 0), 3); assert.equal(shotStars({ ...open, balls: 6 }, 1), 2); assert.equal(shotStars({ ...open, balls: 6 }, 0), 1)
  const lost = play([1, 1]); assert.equal(lost.phase, 'short'); assert.deepEqual(takeEvents(lost).filter(e => ['lost', 'short'].includes(e.type)).map(e => e.type), ['lost', 'lost', 'short']); assert.equal(shoot(lost), false)
})

test('a level opens when the one before has a star, also with broken storage', () => {
  assert.equal(nextShot(parseShots('{no')), 0); assert.equal(nextShot(parseShots('[3,1,0,3]')), 2); assert.equal(parseShots('[3,1,0,3]')[3], 0); assert.equal(nextShot(SHOT_LEVELS.map(() => 1)), SHOT_LEVELS.length - 1)
})
