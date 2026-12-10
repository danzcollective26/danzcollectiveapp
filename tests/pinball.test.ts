import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addBall, createWorld, flipperTip, step, type World } from '../src/arcade/pinball/engine.ts'
import { ballInLane, buildAntro, LANE_REST_Y, LANE_X, TABLES } from '../src/arcade/pinball/tables.ts'
import { BALL_SAVE_MS, ballBonus, createGame, current, drain, goalsMet, hit, laneChange, launch, MISSIONS, nudge, readyBall, recordGame, takeActions, type PinballGame } from '../src/arcade/pinball/rules.ts'

const DT = 1 / 120
let seed = 12345
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const run = (world: World, seconds: number, each?: (t: number) => void) => { for (let t = 0; t < seconds; t += DT) { each?.(t); step(world, DT) } }

test('a ball at full speed never passes through a flipper, held or swinging', () => {
  for (let trial = 0; trial < 300; trial++) {
    const { world } = buildAntro()
    const f = world.flippers[trial % 2]
    const startUp = rnd() < 0.5
    f.pressed = startUp; f.angle = startUp ? f.up : f.rest
    const tip = flipperTip(f), t = 0.2 + rnd() * 0.7
    const tx = f.px + (tip.x - f.px) * t, ty = f.py + (tip.y - f.py) * t
    const ang = -Math.PI / 2 + (rnd() - 0.5) * 1.6, speed = 900 + rnd() * 1700
    const ball = addBall(world, tx + Math.cos(ang) * 60, ty + Math.sin(ang) * 60, -Math.cos(ang) * speed, -Math.sin(ang) * speed)
    const flipAt = rnd() * 0.06
    let side = 0
    run(world, 0.25, time => {
      f.pressed = startUp ? time < flipAt : time > flipAt
      const tp = flipperTip(f), ex = tp.x - f.px, ey = tp.y - f.py
      const u = ((ball.x - f.px) * ex + (ball.y - f.py) * ey) / (ex * ex + ey * ey)
      const len = Math.hypot(ex, ey), dist = Math.abs(ex * (ball.y - f.py) - ey * (ball.x - f.px)) / len
      // Only judge while the ball is over the flipper body; going round the tip is legal.
      if (u < 0.05 || u > 0.95 || dist > ball.r + f.r0 + 12 || !world.balls.includes(ball)) { side = 0; return }
      const s = Math.sign(ex * (ball.y - f.py) - ey * (ball.x - f.px))
      if (!side) side = s
      assert.equal(s, side, `trial ${trial}: the ball crossed the flipper (speed ${speed.toFixed(0)})`)
    })
  }
})

test('thin walls stop a ball at the speed cap', () => {
  const world = createWorld(400, 400, { segments: [{ id: 'wall', ax: 200, ay: 0, bx: 200, by: 400, r: 2, e: 0.5, on: true }] }, 0)
  const ball = addBall(world, 150, 200, 2600, 0)
  run(world, 0.3)
  assert.ok(ball.x < 200, 'the ball bounced back')
})

test('a flipper hit sends a resting ball up the table fast', () => {
  const { world } = buildAntro()
  const ball = addBall(world, 140, 560)
  let fastest = 0
  run(world, 0.8, t => { world.flippers[0].pressed = t > 0.3; fastest = Math.min(fastest, ball.vy) })
  assert.ok(fastest < -900, `upward speed ${fastest.toFixed(0)}`)
})

test('the plunger lane: the ball rests, every launch reaches the top, some drop into D-A-N-Z, and the gate keeps balls out', () => {
  let skill = 0
  for (let v = 1250; v <= 2000; v += 50) {
    const { world } = buildAntro()
    const ball = addBall(world, LANE_X, LANE_REST_Y - 2)
    run(world, 0.35)
    assert.ok(ballInLane(ball), 'resting in the lane')
    ball.vy = -v
    let top = 999, lane = false
    run(world, 3, () => { top = Math.min(top, ball.y); for (const e of world.events) if (e.type === 'cross' && e.id.startsWith('lane-')) lane = true; world.events.length = 0 })
    assert.ok(top < 70, `launch ${v} reached y ${top.toFixed(0)}`)
    if (lane) skill++
  }
  assert.ok(skill >= 2, `launches through the top lanes: ${skill}`)
  const { world } = buildAntro()
  const dropped = addBall(world, 336, 150, 0, 300)
  run(world, 1)
  assert.ok(!world.balls.includes(dropped) || dropped.x < 322 || dropped.y < 214, 'a ball coming down the right side does not fall back into the lane')
})

test('aimed shots work: left flipper to the cabina ramp, right flipper to the toilet loop', () => {
  const made = { ramp: 0, loop: 0 }
  for (const side of [0, 1]) for (let x = 0; x <= 40; x += 4) for (let delay = 0.25; delay <= 0.5; delay += 0.05) {
    const { world } = buildAntro()
    addBall(world, side === 0 ? 112 + x : 222 - x, 470)
    run(world, 2.5, t => {
      world.flippers[side].pressed = t > delay && t < delay + 0.4
      for (const e of world.events) if (e.type === 'cross' && (e.id === 'ramp' || e.id === 'loop')) made[e.id]++
      world.events.length = 0
    })
  }
  assert.ok(made.ramp >= 3, `ramp shots ${made.ramp}`); assert.ok(made.loop >= 3, `loop shots ${made.loop}`)
})

test('the cloakroom scoop holds the ball and spits it out', () => {
  const { world } = buildAntro()
  addBall(world, 88, 200, 0, 50)
  const types: string[] = []
  run(world, 2, () => { for (const e of world.events) if (e.type === 'capture' || e.type === 'eject') types.push(e.type); world.events.length = 0 })
  assert.deepEqual(types.slice(0, 2), ['capture', 'eject'])
})

test('a flipping bot plays 24 balls: never out of bounds, never NaN, never stuck', () => {
  for (let game = 0; game < 24; game++) {
    const { world } = buildAntro()
    const ball = addBall(world, LANE_X, LANE_REST_Y - 2)
    run(world, 0.3); ball.vy = -(1250 + rnd() * 750)
    run(world, 25, () => {
      const b = world.balls[0]
      if (!b) return
      for (const f of world.flippers) { const tip = flipperTip(f); f.pressed = Math.hypot(b.x - (f.px + tip.x) / 2, b.y - (f.py + tip.y) / 2) < 45 ? rnd() < 0.9 : f.pressed && rnd() < 0.7 }
      assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y))
      assert.ok(b.x > 0 && b.x < 360 && b.y > 0, `out of bounds at ${b.x},${b.y}`)
      const cradled = world.flippers.some(f => f.pressed)
      assert.ok(b.still < 3 || ballInLane(b) || b.held > 0 || cradled, `stuck at ${b.x.toFixed(0)},${b.y.toFixed(0)}`)
      if (ballInLane(b)) b.vy = -1500
      world.events.length = 0
    })
  }
})

const playing = (players = 1, now = 0) => launch(readyBall(createGame('antro', players), now), now)

test('missions climb the ranks and all five light the closing multiball', () => {
  let g = playing()
  for (let i = 0; i < 4; i++) g = hit(g, 'lane', 100 + i, i)
  assert.equal(current(g).rank, 1); assert.deepEqual(current(g).done, ['puerta'])
  for (let i = 0; i < 4; i++) g = hit(g, 'drop', 200 + i, i)
  assert.equal(current(g).kickback, true, 'the bar lights MONOLITO')
  for (let i = 0; i < 3; i++) g = hit(g, 'loop', 10_000 * (i + 1))
  for (let i = 0; i < 2; i++) g = hit(g, 'ramp', 50_000 + 10_000 * i)
  for (let i = 0; i < 25; i++) g = hit(g, 'pop', 90_000 + i)
  assert.equal(current(g).rank, 5); assert.equal(current(g).multiballLit, true)
  g = hit(g, 'scoop', 100_000)
  assert.ok(g.multiball); assert.deepEqual(takeActions(g), [{ type: 'addBall' }])
  const before = current(g).score; g = hit(g, 'ramp', 101_000)
  assert.ok(current(g).score - before >= 100_000, 'jackpot paid')
  g = drain(g, 200_000, 1)
  assert.equal(g.multiball, null); assert.equal(current(g).round, 2); assert.deepEqual(current(g).done, [], 'missions come back, harder')
  assert.equal(MISSIONS.length, 5)
})

test('kickback, lane change, ball save, tilt and bonus', () => {
  let g = playing()
  for (let i = 0; i < 4; i++) g = hit(g, 'drop', i, i)
  g = hit(g, 'outlane', 10, 0, 7)
  assert.deepEqual(takeActions(g), [{ type: 'kickback', ball: 7 }]); assert.equal(current(g).kickback, false)
  g = hit(g, 'lane', 20, 0)
  assert.deepEqual(laneChange(g, 'right').players[0].lanes, [false, true, false, false])
  g = drain(g, BALL_SAVE_MS - 1)
  assert.equal(g.phase, 'launch'); assert.deepEqual(takeActions(g), [{ type: 'serve' }]); assert.equal(current(g).ball, 1)
  g = launch(g, 20_000); g = hit(g, 'loop', 21_000)
  const bonus = ballBonus(current(g)); assert.ok(bonus > 0)
  const scored = current(g).score; g = drain(g, 40_000)
  assert.equal(current(g).ball, 2); assert.equal(current(g).score, scored + bonus)
  g = launch(g, 41_000); for (let i = 0; i < 4; i++) g = nudge(g)
  assert.equal(g.phase, 'tilt'); assert.equal(hit(g, 'ramp', 42_000), g, 'no points while tilted')
  const tilted = current(g).score; g = drain(g, 60_000)
  assert.equal(current(g).score, tilted, 'tilt loses the bonus')
})

test('two players take turns ball by ball and the game ends after three balls each', () => {
  let g = playing(2)
  const order: number[] = []
  for (let i = 0; i < 6; i++) { order.push(g.turn); g = hit(g, 'ramp', i * 100_000 + 1); g = drain(launch(g, i * 100_000), i * 100_000 + 50_000) }
  assert.deepEqual(order, [0, 1, 0, 1, 0, 1]); assert.equal(g.phase, 'over')
  assert.match(g.message, /GANA|EMPATE/)
})

test('unlock goal: Amazonia opens when one game reaches BACKSTAGE and 250.000 on El Antro', () => {
  const amazonia = TABLES.find(t => t.id === 'amazonia')!
  assert.equal(amazonia.built, false); assert.ok(amazonia.unlock)
  const progress = { best: {}, unlocked: ['antro' as const] }
  const make = (rank: number, score: number): PinballGame => { const g = createGame('antro'); g.players[0].rank = rank; g.players[0].score = score; g.phase = 'over'; return g }
  assert.deepEqual(goalsMet(make(2, 900_000), progress), [])
  assert.deepEqual(goalsMet(make(3, 249_999), progress), [])
  assert.deepEqual(goalsMet(make(3, 250_000), progress), ['amazonia'])
  const next = recordGame(make(3, 300_000), progress)
  assert.deepEqual(next.unlocked, ['antro', 'amazonia']); assert.equal(next.best.antro, 300_000)
})
