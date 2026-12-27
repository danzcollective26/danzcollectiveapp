import test from 'node:test'
import assert from 'node:assert/strict'
import { NO_INPUT, STEP, TUNING, carryOn, conga, createGame, jet, spawnFoe, step, takeFx, type Game, type Input } from '../src/arcade/bafle/engine.ts'

const run = (g: Game, seconds: number, input: Partial<Input> = {}) => { for (let i = 0; i < seconds / STEP; i++) step(g, { ...NO_INPUT, ...input }) }
/** An empty street, to test one thing at a time. */
const empty = () => { const g = createGame(7); g.spawned.fill(true); g.crates = []; g.captives = []; g.hero.safe = 0; return g }

/** A clumsy but honest player: walks right, shoots, jumps holes, walls and low attacks. */
function bot(g: Game): Input {
  const h = g.hero, i: Input = { ...NO_INPUT, x: 1, fire: true }, me = h.inVan ? g.van : h
  const close = g.foes.filter(f => f.state !== 'dance' && Math.abs(f.x - h.x) < 7).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]
  const jump = () => { i.jump = true; i.jumpPressed = me.ground }
  if (close && close.y > h.y - 1) { const d = close.x - h.x; i.x = Math.abs(d) > 4 ? Math.sign(d) : h.face !== Math.sign(d) ? Math.sign(d) * .5 : 0; if (close.y > h.y + 1.4) { i.up = true; i.x = Math.abs(d) < .35 ? 0 : Math.sign(d) * (Math.abs(d) < 1 ? .3 : 1) } if (close.kind === 'presidente') i.ball = true }
  if (g.level.holes.some(([a, b]) => h.x > a - .9 && h.x < b)) { i.x = 1; jump() }
  if (g.crates.some(c => c.x > h.x && c.x - h.x < 1.1)) jump()
  if (g.shots.some(s => !s.mine && Math.hypot(s.x - h.x, s.y - h.y - .8) < 1.8)) jump()
  const b = g.boss
  if (b) { i.x = b.x - h.x > 9 ? 1 : b.x - h.x < 7.5 ? -1 : 0; i.fire = h.face === 1; if (h.face === -1 && !i.x) i.x = .3; const j = jet(b); if (b.move === 'agua') { if (b.roof) { if (h.y > 1) { i.down = true; i.jumpPressed = me.ground } } else if (b.low) { if (b.t > .85 && b.t < 1) jump() } else if (j || b.t > .8) { i.down = true; i.x = 0 } } if (b.move === 'carga') i.x = b.t < 2 ? -1 : 0; i.ball = Math.abs(b.x - h.x) < 9 && b.move !== 'agua' }
  return i
}

test('the mission can be finished from door to boss', () => {
  for (const [seed, view] of [[3, 17], [44, 11]] as const) {
    const g = createGame(seed); g.view = view
    let t = 0; while (g.phase !== 'win' && t < 900) { if (g.phase === 'dead' && g.since > 1) carryOn(g); step(g, bot(g)); takeFx(g); t += STEP }
    assert.equal(g.phase, 'win', `seed ${seed} stuck at ${g.hero.x.toFixed(1)} after ${g.continues} continues`)
    console.log(`seed ${seed}: ${Math.round(t)} s, ${g.continues} continues, ${g.danced} dancing, ${g.rescued} rescued`)
  }
})
test('same seed and input, same game', () => {
  const a = createGame(9), b = createGame(9); for (let i = 0; i < 1800; i++) { step(a, bot(a)); step(b, bot(b)); takeFx(a); takeFx(b) }
  assert.deepEqual(a, b)
})
test('a jump reaches the first platforms and a hole costs a heart', () => {
  const g = empty(); g.hero.x = 24; step(g, { ...NO_INPUT, jump: true, jumpPressed: true }); run(g, 1, { jump: true }); assert.equal(g.hero.y, 2.3)
  g.hero.x = 62; g.hero.y = 0; g.hero.safe = 0; run(g, 1); assert.equal(g.hero.hearts, TUNING.hearts - 1); assert.ok(g.hero.x < 61)
})
test('hit neighbours dance off the map and stop being a danger', () => {
  const g = empty(), f = spawnFoe(g, 'vecino', 6); run(g, .6, { fire: true })
  assert.equal(f.state, 'dance'); run(g, 4); assert.equal(g.hero.hearts, TUNING.hearts); assert.ok(!g.foes.includes(f))
})
test("the president's folder stops records from the front, not a mirror ball", () => {
  const g = empty(), f = spawnFoe(g, 'presidente', 8); run(g, .5, { fire: true }); assert.notEqual(f.state, 'dance')
  const k = empty(), p = spawnFoe(k, 'presidente', 7.5); step(k, { ...NO_INPUT, ball: true }); run(k, 1.6); assert.equal(p.state, 'dance')
})
test('the water jet is dodged by crouching or jumping', () => {
  const g = empty(); g.hero.x = 125; g.cam = 126; g.back = 110
  g.boss = { x: 133, y: 0, hp: 100, max: 100, move: 'agua', t: 1, low: false, hurt: 0, turn: 0, warned: false }
  run(g, .5, { down: true }); assert.equal(g.hero.hearts, TUNING.hearts); run(g, .1); assert.equal(g.hero.hearts, TUNING.hearts - 1)
})
test('the van takes the blows, runs people over and can be left', () => {
  const g = empty(); Object.assign(g.hero, { x: g.van.x, y: 3, vy: -1 }); g.cam = 76; run(g, .5); assert.ok(g.hero.inVan)
  const f = spawnFoe(g, 'vecino', 82); run(g, 1, { x: 1 }); assert.equal(f.state, 'dance')
  step(g, { ...NO_INPUT, down: true, jumpPressed: true }); assert.ok(!g.hero.inVan); assert.equal(g.hero.hearts, TUNING.hearts)
})
test('carrying on halves the score and goes back to the checkpoint', () => {
  const g = empty(); g.score = 1000; g.checkpoint = 1; g.hero.hearts = 1; g.hero.x = 60; spawnFoe(g, 'escoba', 60.8); run(g, 2)
  assert.equal(g.phase, 'dead'); carryOn(g); assert.equal(g.score, 500); assert.equal(g.hero.x, g.level.checkpoints[1]); assert.equal(g.hero.hearts, TUNING.hearts)
})
test('with your back turned the loudspeaker swallows the blow, and four of them make a DROP', () => {
  const slipper = (g: Game) => g.shots.push({ id: 900 + g.shots.length, kind: 'zapatilla', mine: false, x: g.hero.x + 1, y: 1, vx: -8, vy: 0, g: 0, size: .28, damage: 1, life: 2, age: 0, pierce: false, hit: [] })
  const front = empty(); front.hero.face = 1; slipper(front); run(front, .3); assert.equal(front.hero.hearts, TUNING.hearts - 1); assert.equal(front.hero.load, 0)
  const g = empty(); for (let i = 0; i < 4; i++) { g.hero.face = -1; slipper(g); run(g, .3) }
  assert.equal(g.hero.hearts, TUNING.hearts); assert.equal(g.hero.load, TUNING.load)
  const f = spawnFoe(g, 'presidente', g.hero.x + 4), balls = g.hero.balls; step(g, { ...NO_INPUT, ball: true })
  assert.equal(f.state, 'dance'); assert.equal(g.hero.load, 0); assert.equal(g.hero.balls, balls)
})
test('every first-floor platform can be reached from the ground', () => {
  for (const p of createGame(1).level.platforms.filter(p => p.y < 3)) { const g = empty(); g.level.ambushes.forEach((_, i) => { g.ambushed[i] = true }); Object.assign(g.hero, { x: p.x, y: 0, safe: 99 }); g.cam = p.x; g.back = p.x - 12; g.van.gone = true; g.level.boss.x < p.x && (g.boss = { x: 140, y: 0, hp: 1, max: 1, move: 'enter', t: -99, low: false, hurt: 0, turn: 0, warned: false }); step(g, { ...NO_INPUT, jump: true, jumpPressed: true }); run(g, .8, { jump: true }); assert.equal(g.hero.y, p.y, `platform at ${p.x}`) }
})
test('the van stops at the bollards and the hero walks on', () => {
  const g = empty(); g.ambushed.fill(true); Object.assign(g.hero, { x: g.van.x, y: 3, vy: -1 }); g.cam = 76; run(g, .5); assert.ok(g.hero.inVan); run(g, 5, { x: 1 })
  assert.ok(g.van.gone); assert.ok(!g.hero.inVan); assert.equal(g.hero.hearts, TUNING.hearts); assert.ok(g.hero.x > g.level.vanEnd)
})
test('a long row of dancers multiplies the points until you are hit', () => {
  const g = empty(); for (let i = 0; i < 3; i++) { const f = spawnFoe(g, 'vecino', g.hero.x + 5); f.hp = 1; g.shots.push({ id: 800 + i, kind: 'plato', mine: true, x: f.x, y: 1, vx: 1, vy: 0, g: 0, size: .2, damage: 9, life: 1, age: 0, pierce: false, hit: [] }); step(g, NO_INPUT) }
  assert.equal(conga(g), 3); run(g, TUNING.conga + .1); assert.equal(conga(g), 1)
})
test('the machine is stalled after ramming and takes double', () => {
  const at = (t: number) => { const g = empty(); g.hero.x = 118; g.cam = 126; g.back = 110; g.boss = { x: 121, y: 0, hp: 100, max: 190, move: 'carga', t, low: false, hurt: 0, turn: 0, warned: false }; g.shots.push({ id: 1, kind: 'plato', mine: true, x: 120, y: 1, vx: 1, vy: 0, g: 0, size: .2, damage: 5, life: 1, age: 0, pierce: false, hit: [] }); step(g, NO_INPUT); return 100 - g.boss.hp }
  assert.equal(at(.5), 5); assert.equal(at(2.5), 10)
})
