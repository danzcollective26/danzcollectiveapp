import test from 'node:test'
import assert from 'node:assert/strict'
import { METRO, STREET } from '../src/arcade/bafle/level.ts'
import { NO_INPUT, STEP, TUNING, carryOn, conga, createGame, jet, spawnFoe, step, takeFx, VENT, type Game, type Input } from '../src/arcade/bafle/engine.ts'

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
  if (g.sweeps.some(s => s.wait <= 0 && s.x > h.x - 1 && s.x - h.x < (s.kind === 'senal' ? 3.5 : 3.6) && (s.kind === 'senal' ? (i.down = true) : false))) i.x = 0
  if (g.sweeps.some(s => s.kind !== 'senal' && s.wait <= 0 && s.x > h.x && s.x - h.x < (s.kind === 'vagoneta' ? 3.2 : 2.2))) jump()
  if (g.level.vents.some(v => v.x > h.x && v.x - h.x < 1.6 && (g.time + v.phase) % VENT.every < VENT.warn + VENT.blow)) i.x = Math.min(i.x, 0)
  const b = g.boss
  if (b && g.level.boss.kind === 'tuneladora') {
    const deck = g.level.platforms.filter(p => p.x > g.level.boss.from)[0], up = h.y > 1.8
    i.jump = h.vy > 0; i.jumpPressed = false; i.x = h.x < deck.x + 1 ? 1 : h.x > deck.x + 3 ? -1 : 0; i.down = false; i.fire = h.face === 1; if (h.face === -1 && !i.x) i.x = .3
    if ((b.move === 'taladro' || b.move === 'anuncio') && b.t < .5 && !up) jump()
    if (b.move === 'corriente' && (b.roof ? up : true) && b.t > .92 && b.t < 1.05) jump()
    const rock = g.shots.find(s => s.kind === 'roca' && Math.abs(s.x - h.x) < 1); if (rock) i.x = h.x > rock.x ? 1 : -1
    const voice = g.shots.find(s => s.kind === 'chist' && s.x > h.x && s.x - h.x < 2.6 && s.y > h.y - .3 && s.y < h.y + 2); if (voice) { if (voice.y > h.y + 1) { i.down = true; i.x = 0 } else jump() }
    i.ball = h.balls > 0 && b.x - h.x < 9
  } else if (b) { i.x = b.x - h.x > 9 ? 1 : b.x - h.x < 7.5 ? -1 : 0; i.fire = h.face === 1; if (h.face === -1 && !i.x) i.x = .3; const j = jet(b); if (b.move === 'agua') { if (b.roof) { if (h.y > 1) { i.down = true; i.jumpPressed = me.ground } } else if (b.low) { if (b.t > .85 && b.t < 1) jump() } else if (j || b.t > .8) { i.down = true; i.x = 0 } } if (b.move === 'carga') i.x = b.t < 2 ? -1 : 0; i.ball = Math.abs(b.x - h.x) < 9 && b.move !== 'agua' }
  return i
}

test('both missions can be finished from door to boss', () => {
  for (const [seed, view, level] of [[3, 17, STREET], [44, 11, STREET], [3, 17, METRO], [44, 11, METRO]] as const) {
    const g = createGame(seed, level); g.view = view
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

/** An empty metro with the hero at `x`. */
const metro = (x: number) => { const g = createGame(7, METRO); g.spawned.fill(true); g.ambushed.fill(true); g.crates = []; g.captives = []; Object.assign(g.hero, { x, safe: 0 }); g.cam = x + 2; g.back = Math.max(0, x - 8); return g }
test('metro: each thing that crosses is dodged its own way', () => {
  const cross = (x: number, kind: 'senal' | 'tubo' | 'vagoneta', input: Partial<Input>, y = 0) => { const g = metro(x); g.sweepWait = 99; g.hero.y = y; g.sweeps.push({ kind, x: x + 2.4, wait: 0, hit: false }); step(g, { ...NO_INPUT, ...input }); run(g, .6, { ...input, jumpPressed: false }); return g.hero.hearts }
  assert.equal(cross(90, 'senal', {}), 2); assert.equal(cross(90, 'senal', { down: true }), 3)
  assert.equal(cross(90, 'tubo', {}), 2); assert.equal(cross(90, 'tubo', { jump: true, jumpPressed: true }), 3)
  assert.equal(cross(68, 'vagoneta', {}), 2); assert.equal(cross(68, 'vagoneta', {}, 2.3), 3)
})
test('metro: the trolley also takes the neighbours', () => {
  const g = metro(66); g.hero.y = 2.3; const f = spawnFoe(g, 'obrero', 64); g.sweeps.push({ kind: 'vagoneta', x: 67, wait: 0, hit: false }); run(g, .4); assert.equal(f.state, 'dance')
})
test('metro: the inspector fans three tickets and the loudspeaker eats them; the drill shakes only the floor', () => {
  const g = metro(20); const f = spawnFoe(g, 'revisor', 25); f.wait = 0; g.hero.face = -1; run(g, 1.6); assert.equal(g.hero.hearts, 3); assert.ok(g.hero.load >= 1)
  const q = metro(17), o = spawnFoe(q, 'obrero', 20); o.wait = 0; run(q, 1.4); assert.equal(q.hero.hearts, 2)
})
test('metro: the drill is dodged from the walkway and the current by jumping', () => {
  const boss = (move: 'taladro' | 'corriente', y: number, input: Partial<Input> = {}) => { const g = metro(148); g.hero.y = y; g.boss = { x: 157, y: 0, hp: 280, max: 280, move, t: .9, low: false, roof: false, hurt: 0, turn: 0, warned: false }; step(g, { ...NO_INPUT, ...input }); run(g, .65, { ...input, jumpPressed: false }); return g.hero.hearts }
  assert.equal(boss('taladro', 0), 2); assert.equal(boss('taladro', 2.4), 3)
  assert.equal(boss('corriente', 0), 2); assert.equal(boss('corriente', 0, { jump: true, jumpPressed: true }), 3)
})
test('metro: a commuter who missed you turns round and comes back', () => {
  const g = metro(20); g.hero.y = 0; g.hero.safe = 99; const f = spawnFoe(g, 'tardon', 24); run(g, 1.2); assert.ok(f.x < 20); run(g, 3); assert.equal(f.face, f.x < 20 ? 1 : f.face); assert.ok(g.foes.includes(f))
})
