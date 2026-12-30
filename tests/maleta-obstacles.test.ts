import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aim, beltAt, CASE, createGame, drop, fall, HAND_Y, landing, PIECES, placeBar, radius, shake, step, takeEvents, tiltAt, type Bar, type Game, type Level, type Twist } from '../src/arcade/maleta/engine.ts'
import { CHANGE, COURSE, OBSTACLES } from '../src/arcade/maleta/obstacles.ts'

const put = (g: Game, level: Level, x: number, y = PIECES[level].r) => { g.pieces.push({ id: g.ids++, kind: 'plain', level, x, y, vx: 0, vy: 0, a: 0, w: 0, age: 1, over: 0, squash: 0, from: PIECES[level].r }); return g.pieces.at(-1)! }
const within = (twist: Twist) => createGame(1, null, [twist])
const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 120; i++) step(g) }

test('the obstacles change every few pieces, start again after the last one, and the other modes have none', () => {
  const g = createGame(5, null, OBSTACLES, 2), seen: number[] = []; assert.equal(g.twist, OBSTACLES[0])
  for (let i = 0; i < OBSTACLES.length * 2; i++) { run(g, .5); assert.ok(drop(g)); g.pieces.length = 0; step(g); for (const e of takeEvents(g)) if (e.type === 'twist') seen.push(e.index) }
  assert.deepEqual(seen, [1, 2, 3, 4, 5, 0]); assert.equal(createGame(5).twist, null)
})

test('a decent player sees several changes before the case is full, and no piece leaves it', () => {
  for (let seed = 1; seed <= 8; seed++) {
    const g = createGame(seed * 77, null, OBSTACLES, CHANGE); let s = seed * 7919; const random = () => (s = s * 16807 % 2147483647) / 2147483647
    while (g.phase === 'playing' && g.drops < 60) {
      if (g.cooldown <= 0) {
        let x = 5, top = -Infinity
        for (let at = .7; at < 9.4; at += .4) {
          aim(g, at); const y = landing(g); let score = -y * 1.2
          for (const p of g.pieces) if (Math.hypot(p.x - g.handX, p.y - y) - PIECES[p.level].r - PIECES[g.current].r < .15) score += p.level === g.current ? 14 : p.level === g.current + 1 ? 3 : Math.abs(p.level - g.current) * -.8
          if (score > top) { top = score; x = g.handX }
        }
        aim(g, x + (random() - .5) * .9); drop(g)
      }
      if (g.danger > .3) shake(g)
      for (let n = 0; n < 110; n++) step(g)
      for (const p of g.pieces) assert.ok(Number.isFinite(p.y) && p.x >= radius(p) - .01 && p.x <= CASE.w - radius(p) + .01)
    }
    assert.ok(g.drops > CHANGE * 2, `seed ${seed} ended after ${g.drops}`)
  }
})

test('a piece never goes through a shelf and rolls down it', () => {
  const g = within({ bars: [{ x1: 0, y1: 7, x2: 6, y2: 6, r: .22 }] }), p = put(g, 1, 2, HAND_Y); let rolled = 0
  for (let i = 0; i < 360; i++) { step(g); if (p.x < 5.8) { assert.ok(p.y > 7 - p.x / 6, 'above the shelf'); rolled = p.x } }
  assert.ok(rolled > 5, `rolled to ${rolled}`); assert.ok(p.y < 5, 'fell through the gap')
})

test('the belt drags, the case leans and a moving bar pushes; without them nothing moves', () => {
  for (const [twist, moves] of [[{ belt: { speed: 6, every: 20 } }, true], [{ tilt: { power: 14, every: 20 } }, true], [{ bars: [{ x1: 3, y1: .7, x2: 3, y2: .7, r: .4, move: { x: 3, y: 0, every: 12 } }] }, true], [{}, false]] as [Twist, boolean][]) {
    const g = within(twist), p = put(g, 2, 5); run(g, 3); assert.equal(p.x > 6, moves, JSON.stringify(twist)); if (!moves) assert.ok(Math.abs(p.x - 5) < .01)
  }
  assert.equal(tiltAt(undefined, 3), 0); assert.equal(beltAt(undefined, 3), 0); assert.equal(beltAt({ speed: 6, every: 8 }, 2), 6); assert.equal(beltAt({ speed: 6, every: 8 }, 6), -6)
})

test('a bar that appears over a piece pushes it aside, and the guide stops on top of the bars', () => {
  const bar: Bar = { x1: 3, y1: 6, x2: 7, y2: 6, r: .3 }, at = placeBar({ ...bar, spin: 1 }, 1.3); assert.ok(Math.abs(Math.hypot(at.x2 - at.x1, at.y2 - at.y1) - 4) < 1e-9)
  const g = within({ bars: [bar] }), p = put(g, 2, 5, 6.1); let fastest = 0; for (let i = 0; i < 200; i++) { step(g); fastest = Math.max(fastest, Math.hypot(p.vx, p.vy)) } assert.ok(fastest < 25, `${fastest}`)
  g.pieces.length = 0; aim(g, 5); assert.ok(Math.abs(landing(g) - 6 - .3 - PIECES[g.current].r) < 1e-6); aim(g, 1); assert.ok(Math.abs(landing(g) - PIECES[g.current].r) < 1e-6)
})

test('under every obstacle there is room for a Yeppo and around it for the biggest piece you are dealt', () => {
  const big = PIECES[3].r * 2, yeppo = PIECES[6].r * 2, apart = (a: Bar, b: Bar) => { let least = Infinity; for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) least = Math.min(least, Math.hypot(a.x1 + (a.x2 - a.x1) * i / 40 - b.x1 - (b.x2 - b.x1) * j / 40, a.y1 + (a.y2 - a.y1) * i / 40 - b.y1 - (b.y2 - b.y1) * j / 40)); return least - a.r - b.r }
  for (const o of OBSTACLES) for (const [i, b] of (o.bars ?? []).entries()) {
    const half = b.spin ? Math.hypot(b.x2 - b.x1, b.y2 - b.y1) / 2 : 0, low = (b.spin ? (b.y1 + b.y2) / 2 - half : Math.min(b.y1, b.y2)) - b.r; assert.ok(low >= yeppo, `${o.name} leaves ${low} under it`)
    for (const c of o.bars!.slice(i + 1)) assert.ok(apart(b, c) >= big, `${o.name} leaves ${apart(b, c)} between bars`)
    if (!b.move) for (const wall of [Math.min(b.x1, b.x2), CASE.w - Math.max(b.x1, b.x2)]) assert.ok(wall < .01 || wall - b.r >= big, `${o.name} leaves ${wall - b.r} beside the wall`)
  }
})
test('the second lap brings the same obstacles, harder', () => {
  assert.equal(COURSE.length, OBSTACLES.length * 2); assert.equal(new Set(COURSE.map(o => o.name)).size, COURSE.length)
  OBSTACLES.forEach((o, i) => { const h = COURSE[i + OBSTACLES.length]; assert.ok(h.name.startsWith(o.name)); assert.notDeepEqual([h.bars, h.belt, h.tilt], [o.bars, o.belt, o.tilt], o.name) })
})
test('the way down follows the lean of the case and waits for the bar where it will be', () => {
  const g = within({ tilt: { power: 16, every: 7 } }); g.time = 1.2; aim(g, 5); const way = fall(g).at(-1)!, ball = createGame(1, null, [g.twist!]); ball.time = 1.2; aim(ball, 5); drop(ball); const p = ball.pieces[0]
  while (p.y > PIECES[p.level].r + .05) step(ball)
  assert.ok(Math.abs(way.x - p.x) < .15, `${way.x} and it fell at ${p.x}`); assert.ok(Math.abs(p.x - 5) > .5)
})
test('the guide does not rest on the piece that is still falling', () => {
  const g = createGame(1); aim(g, 5); drop(g); for (let i = 0; i < 40; i++) step(g); assert.ok(g.pieces[0].y > 4 && g.pieces[0].age > .25); aim(g, 5); assert.equal(landing(g), PIECES[g.current].r)
})
