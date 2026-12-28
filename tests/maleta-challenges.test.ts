import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aim, beltAt, CASE, createGame, drop, HAND_Y, landing, left, PIECES, placeBar, radius, shake, step, tiltAt, win, type Bar, type Game, type Level, type Twist } from '../src/arcade/maleta/engine.ts'
import { CHALLENGES, parseChallenges } from '../src/arcade/maleta/challenges.ts'
import { complete, starsFor } from '../src/arcade/maleta/tour.ts'

const put = (g: Game, level: Level, x: number, y = PIECES[level].r) => { g.pieces.push({ id: g.ids++, kind: 'plain', level, x, y, vx: 0, vy: 0, a: 0, w: 0, age: 1, over: 0, squash: 0, from: PIECES[level].r }); return g.pieces.at(-1)! }
const within = (twist: Twist) => createGame(1, { seed: 1, pieces: 10, twist })
const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 120; i++) step(g) }
/** A player who looks where the guide lands and prefers to touch an equal. */
function play(index: number, seed: number) {
  const gig = CHALLENGES[index], g = createGame(gig.seed, gig); let s = seed * 7919
  const random = () => (s = s * 16807 % 2147483647) / 2147483647
  while (g.phase === 'playing') {
    if (complete(gig, g)) { win(g); break }
    if (g.cooldown <= 0 && left(g) > 0) {
      let x = 5, top = -Infinity
      for (let at = .7; at < 9.4; at += .4) {
        aim(g, at); const y = landing(g); let score = -y * 1.2
        for (const p of g.pieces) if (Math.hypot(p.x - g.handX, p.y - y) - PIECES[p.level].r - PIECES[g.current].r < .15) score += p.level === g.current ? 14 : p.level === g.current + 1 ? 3 : Math.abs(p.level - g.current) * -.8
        if (score > top) { top = score; x = g.handX }
      }
      aim(g, x + (random() - .5) * .9); drop(g)
    }
    if (left(g) === 0 || g.danger > .3) shake(g)
    for (let n = 0; n < 110; n++) step(g)
    for (const p of g.pieces) assert.ok(Number.isFinite(p.y) && p.x >= radius(p) - .01 && p.x <= CASE.w - radius(p) + .01, gig.name)
  }
  return g
}

test('six challenges, each with something different inside', () => {
  assert.equal(CHALLENGES.length, 6); assert.equal(new Set(CHALLENGES.map(c => JSON.stringify(c.twist))).size, 6)
  for (const c of CHALLENGES) { assert.ok(c.twist && c.news, c.name); assert.ok(c.stars[0] > c.stars[1] && c.stars[1] > 0 && c.stars[0] < c.pieces, c.name) }
  assert.deepEqual(parseChallenges('{no'), [0, 0, 0, 0, 0, 0]); assert.deepEqual(parseChallenges('[3,9,-2,"a",1.5,2]'), [3, 3, 0, 0, 0, 2])
})

test('every challenge can be passed, and its three stars can be reached', () => {
  CHALLENGES.forEach((gig, i) => {
    let passed = 0, best = 0
    for (let seed = 1; seed <= 40 && !(passed >= 5 && best === 3); seed++) { const g = play(i, seed); if (g.phase === 'won') { passed++; best = Math.max(best, starsFor(gig, left(g))) } }
    assert.ok(passed >= 5, `${gig.name} was passed ${passed} times`); assert.equal(best, 3, `${gig.name} three stars`)
  })
})

test('a piece never goes through a shelf and rolls down it', () => {
  const shelf: Bar = { x1: 0, y1: 7, x2: 6, y2: 6, r: .22 }, g = within({ bars: [shelf] }), p = put(g, 1, 2, HAND_Y)
  let rolled = 0
  for (let i = 0; i < 360; i++) { step(g); if (p.x < 5.8) { assert.ok(p.y > 7 - p.x / 6, 'above the shelf'); rolled = p.x } }
  assert.ok(rolled > 5, `rolled to ${rolled}`); assert.ok(p.y < 5, 'fell through the gap')
})

test('the belt drags, the case leans and a moving bar pushes; without them nothing moves', () => {
  for (const [twist, moves] of [[{ belt: { speed: 6, every: 20 } }, true], [{ tilt: { power: 14, every: 20 } }, true], [{ bars: [{ x1: 3, y1: .7, x2: 3, y2: .7, r: .4, move: { x: 3, y: 0, every: 12 } }] }, true], [{}, false]] as [Twist, boolean][]) {
    const g = within(twist), p = put(g, 2, 5); run(g, 3); assert.equal(p.x > 6, moves, JSON.stringify(twist)); if (!moves) assert.ok(Math.abs(p.x - 5) < .01)
  }
  assert.equal(tiltAt(undefined, 3), 0); assert.equal(beltAt(undefined, 3), 0); assert.equal(beltAt({ speed: 6, every: 8 }, 2), 6); assert.equal(beltAt({ speed: 6, every: 8 }, 6), -6)
})

test('a turning bar keeps its length and the guide stops on top of the bars', () => {
  const bar: Bar = { x1: 3, y1: 6, x2: 7, y2: 6, r: .3, spin: 1 }, at = placeBar(bar, 1.3); assert.ok(Math.abs(Math.hypot(at.x2 - at.x1, at.y2 - at.y1) - 4) < 1e-9)
  const g = within({ bars: [{ ...bar, spin: undefined }] }); aim(g, 5); assert.ok(Math.abs(landing(g) - 6 - .3 - PIECES[g.current].r) < 1e-6); aim(g, 1); assert.ok(Math.abs(landing(g) - PIECES[g.current].r) < 1e-6)
})
