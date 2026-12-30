import test from 'node:test'
import { DANCES, danceAt } from '../src/arcade/bafle/dances.ts'
import assert from 'node:assert/strict'
import { GARAGE, LEVELS, METRO, ROOF, STREET, type Level } from '../src/arcade/bafle/level.ts'
import { scan } from '../src/arcade/bafle/bosses.ts'
import { createSmooth } from '../src/arcade/bafle/smooth.ts'
import { readPad } from '../src/arcade/bafle/pad.ts'
import { sample, blowAt } from '../src/arcade/bafle/moves.ts'
import { DARK, GATE, SEALS, RULE_EVERY, barrier, ruleOf, stuck, carryOver, dark, sealsOf, sealsWon, NO_INPUT, STEP, TUNING, carryOn, conga, createGame, WEAPONS, addShot, gust, jet, landing, spawnFoe, step, takeFx, SWEEP, VENT, type BossMove, type EnemyKind, type Game, type Input } from '../src/arcade/bafle/engine.ts'
import { packActa, unpackActa } from '../src/arcade/bafle/acta.ts'
import { RULES, dayOf, ordenDelDia } from '../src/arcade/bafle/orden.ts'
import { createTally, refuses } from '../src/arcade/bafle/stats.ts'

const run = (g: Game, seconds: number, input: Partial<Input> = {}) => { for (let i = 0; i < seconds / STEP; i++) step(g, { ...NO_INPUT, ...input }) }
/** An empty street, to test one thing at a time. */
const empty = () => { const g = createGame(7); g.spawned.fill(true); g.crates = []; g.captives = []; g.hero.safe = 0; return g }

/** A clumsy but honest player: walks right, shoots, jumps holes, walls and low attacks. */
function bot(g: Game): Input {
  const h = g.hero, i: Input = { ...NO_INPUT, x: 1, fire: true }, me = h.inVan ? g.van : h
  const close = g.foes.filter(f => f.state !== 'dance' && Math.abs(f.x - h.x) < 9 && !(f.kind === 'revisor' && f.y > h.y + 3 && !f.ambush)).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]
  const jump = () => { i.jump = true; i.jumpPressed = me.ground }
  if (close && close.y > h.y - 1) { const d = close.x - h.x; i.x = Math.abs(d) > 4 ? Math.sign(d) : h.face !== Math.sign(d) ? Math.sign(d) * .5 : 0; if (close.y > h.y + 1.4) { i.up = true; i.x = Math.abs(d) < .35 ? 0 : Math.sign(d) * (Math.abs(d) < 1 ? .3 : 1) } if (close.kind === 'presidente') i.ball = true }
  if (g.level.holes.some(([a, b]) => h.x > a - .9 && h.x < b)) { i.x = 1; jump() }
  if (g.crates.some(c => c.x > h.x && c.x - h.x < 1.1)) jump()
  if (g.shots.some(s => !s.mine && Math.hypot(s.x - h.x, s.y - h.y - .8) < 1.8)) jump()
  // Low: the robot hoover passes under level shots.
  if (close?.kind === 'robot' && Math.abs(close.y - h.y) < .5 && h.ground) { i.down = true; if (close.state === 'lunge') { i.down = false; jump() } }
  if (g.sweeps.some(s => SWEEP[s.kind].y0 > 1 && s.wait <= 0 && s.x > h.x - 1.2 && s.x - h.x < 3.6)) { i.down = true; i.x = 0 }
  if (g.sweeps.some(s => SWEEP[s.kind].y0 < 1 && s.wait <= 0 && s.x > h.x && s.x - h.x < (SWEEP[s.kind].half > 1 ? 4.2 : 2.2))) jump()
  if (gust(g) && h.ground && !g.level.holes.some(([a, b]) => h.x > a - 1.4 && h.x < b)) { i.down = true; i.x = h.face }
  if (g.level.vents.some(v => v.x > h.x && v.x - h.x < 1.6 && (g.time + v.phase) % VENT.every < VENT.warn + VENT.blow)) i.x = Math.min(i.x, 0)
  { const wet = g.shots.find(s => s.kind === 'cubo' && s.y > h.y + 1 && Math.abs(s.x - h.x) < 1.2); if (wet && !g.boss && ruleOf(g)) i.x = h.x > wet.x ? 1 : -1 }
  // Nobody left up here: come down for the rest of the wave.
  if (g.ambush && !(close && close.y > h.y - 1) && h.y > 1 && h.ground && g.foes.some(f => f.state !== 'dance' && f.y < h.y - 1)) { i.down = true; i.jumpPressed = true }
  const b = g.boss
  if (b && g.level.boss.kind === 'tuneladora') {
    const deck = g.level.platforms.filter(p => p.x > g.level.boss.from)[0], up = h.y > 1.8
    i.jump = h.vy > 0; i.jumpPressed = false; i.x = h.x < deck.x + 1 ? 1 : h.x > deck.x + 3 ? -1 : 0; i.down = false; i.fire = h.face === 1; if (h.face === -1 && !i.x) i.x = .3
    if ((b.move === 'taladro' || b.move === 'anuncio') && b.t < .5 && !up) jump()
    if (b.move === 'corriente' && (b.roof ? up : true) && b.t > .92 && b.t < 1.05) jump()
    const rock = g.shots.find(s => s.kind === 'roca' && Math.abs(s.x - h.x) < 1); if (rock) i.x = h.x > rock.x ? 1 : -1
    const voice = g.shots.find(s => s.kind === 'chist' && s.x > h.x && s.x - h.x < 2.6 && s.y > h.y - .3 && s.y < h.y + 2); if (voice) { if (voice.y > h.y + 1) { i.down = true; i.x = 0 } else jump() }
    i.ball = h.balls > 0 && b.x - h.x < 9
  } else if (b && g.level.boss.kind === 'fotocopiadora') {
    i.x = b.x - h.x > 9 ? 1 : b.x - h.x < 7 ? -1 : 0; i.down = false; i.fire = h.face === 1; if (h.face === -1 && !i.x) i.x = .3
    const light = scan(g, b); if (light !== null && Math.abs(light - h.x) < 1.7) jump(); if (h.vy > 0) i.jump = true
    const stamp = g.shots.find(s => s.kind === 'sello' && Math.abs(s.x - h.x) < 1.1); if (stamp) i.x = h.x > stamp.x ? 1 : -1
    const paper = g.shots.find(s => s.kind === 'papel' && s.x > h.x && s.x - h.x < 2.4 && s.y > h.y - .2 && s.y < h.y + 1.9); if (paper) { if (paper.y > h.y + 1.1) { i.down = true; i.x = 0 } else jump() }
    i.ball = b.move === 'atasco' && b.x - h.x < 9
  } else if (b && g.level.boss.kind === 'helicoptero') {
    const d = b.x - h.x, low = b.y < 2.2; i.down = false; i.fire = true; i.x = low ? (Math.abs(d) > 8 ? Math.sign(d) : h.face !== Math.sign(d) ? Math.sign(d) * .4 : 0) : Math.abs(d) < .8 ? 0 : Math.sign(d) * (Math.abs(d) < 3 ? .3 : 1); i.up = !low
    if (b.move === 'pasada' && b.t > 1) { i.up = false; i.x = 0; i.down = h.y < .1 }
    const near = g.shots.find(s => !s.mine && Math.abs(s.x - h.x) < 1.2 && s.y - h.y < 3.4); if (near) i.x = h.x > near.x ? 1 : -1
    const ring = g.shots.find(s => s.kind === 'flotador' && Math.abs(s.x - h.x) < 2.2); if (ring) jump()
  } else if (b) { i.x = b.x - h.x > 9 ? 1 : b.x - h.x < 7.5 ? -1 : 0; i.fire = h.face === 1; if (h.face === -1 && !i.x) i.x = .3; const j = jet(b); if (b.move === 'agua') { if (b.roof) { if (h.y > 1) { i.down = true; i.jumpPressed = me.ground } } else if (b.low) { if (b.t > .85 && b.t < 1) jump() } else if (j || b.t > .8) { i.down = true; i.x = 0 } } if (b.move === 'carga') i.x = b.t < 2 ? -1 : 0; i.ball = Math.abs(b.x - h.x) < 9 && b.move !== 'agua' }
  return i
}

for (const level of LEVELS) test(`${level.title} can be finished from door to boss`, () => {
  for (const [seed, view] of [[3, 17], [44, 9.6]] as const) {
    const g = createGame(seed, level); g.view = view
    let t = 0; while (g.phase !== 'win' && t < 900) { if (g.phase === 'dead' && g.since > 1) carryOn(g); g.view = view > 12 ? view : g.boss ? 15 : view; step(g, bot(g)); takeFx(g); t += STEP }
    assert.equal(g.phase, 'win', `seed ${seed} stuck at ${g.hero.x.toFixed(1)} after ${g.continues} continues`)
    console.log(`${level.id} ${seed}: ${Math.round(t)} s, ${g.continues} continues, ${g.danced} dancing, ${g.rescued} rescued`)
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
test('with your back turned the loudspeaker swallows the blow, and two of them make a DROP', () => {
  const slipper = (g: Game) => g.shots.push({ id: 900 + g.shots.length, kind: 'zapatilla', mine: false, x: g.hero.x + 1, y: 1, vx: -8, vy: 0, g: 0, size: .28, damage: 1, life: 2, age: 0, pierce: false, hit: [] })
  const front = empty(); front.hero.face = 1; slipper(front); run(front, .3); assert.equal(front.hero.hearts, TUNING.hearts - 1); assert.equal(front.hero.load, 0)
  const g = empty(); for (let i = 0; i < 2; i++) { g.hero.face = -1; slipper(g); run(g, .3) }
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

// --- Weapons, the bat and missions 3 and 4 ----------------------------------
const at = (level: Level, x: number) => { const g = createGame(7, level); g.spawned.fill(true); g.ambushed.fill(true); g.crates = []; g.captives = []; g.hero.safe = 0; g.hero.x = x; g.cam = x + 3; g.back = Math.max(0, x - 8); g.sweepWait = 99; return g }
test('every platform of every mission can be reached from the ground or from another one', () => {
  for (const level of LEVELS) for (const p of level.platforms) {
    const jump = 2.75, spring = 5.6
    const ok = p.y <= jump || level.platforms.some(q => q !== p && q.y < p.y && p.y - q.y <= (q.spring ? spring - q.y : jump) && q.x < p.x + p.w + 2.6 && q.x + q.w > p.x - 2.6)
    assert.ok(ok, `${level.id}: platform at ${p.x} (${p.y})`)
  }
})
test('nobody of an ambush appears on the far side of a hole', () => {
  for (const level of LEVELS) { const g = createGame(1, level); for (const a of level.ambushes) for (const wave of a.waves) wave.forEach((e, i) => { const edge = e.side > 0 ? a.to : a.from, x = landing(g, edge + e.side * (.5 + i * 1.8), edge); assert.ok(!level.holes.some(([p, q]) => p < Math.max(x, edge) && q > Math.min(x, edge)), `${level.id}: ${e.kind} at ${x}`) }) }
})
test('every mission gives at least five different weapons and brings foes of its own', () => {
  for (const level of LEVELS) { const gifts = new Set([...level.crates, ...level.captives].map(c => c.gift).filter(x => x && x in WEAPONS)); assert.ok(gifts.size >= 5, `${level.id}: ${[...gifts].join()}`) }
  const kinds = (l: Level) => new Set<EnemyKind>([...l.spawns.map(s => s.kind), ...l.ambushes.flatMap(a => a.waves.flat().map(e => e.kind))])
  LEVELS.forEach((l, i) => { if (!i) return; const seen = new Set(LEVELS.slice(0, i).flatMap(o => [...kinds(o)])); assert.ok([...kinds(l)].filter(k => !seen.has(k)).length >= 3, l.id) })
})
test('the boomerang hits going and coming; confetti only from close; smoke goes round the folder; rockets find their way', () => {
  const armed = (weapon: Game['hero']['weapon']) => { const g = at(STREET, 5); g.hero.weapon = weapon; g.hero.ammo = 30; return g }
  const v = armed('vinilo'), m = spawnFoe(v, 'megafono', 9); step(v, { ...NO_INPUT, fire: true }); run(v, 1.4); assert.ok(m.hp <= 11 - WEAPONS.vinilo.damage * 2 + .01, `megaphone left with ${m.hp}`)
  const c = armed('confeti'), f = spawnFoe(c, 'megafono', 7.4); step(c, { ...NO_INPUT, fire: true }); run(c, .4); assert.ok(f.hp < 8); const k = armed('confeti'), far = spawnFoe(k, 'megafono', 13); step(k, { ...NO_INPUT, fire: true }); run(k, .5); assert.equal(far.hp, 11)
  const h = armed('humo'), p = spawnFoe(h, 'presidente', 8); p.wait = 9; run(h, 1.6, { fire: true }); assert.equal(p.state, 'dance')
  const r = armed('cohete'), d = spawnFoe(r, 'dron', 10, 4.6); d.wait = 9; step(r, { ...NO_INPUT, fire: true }); run(r, 1.4); assert.ok(!r.foes.includes(d))
})
test('the bat sends back what they throw, but only with a fresh press', () => {
  const throwAt = () => { const g = at(STREET, 5), f = spawnFoe(g, 'vecino', 11); f.wait = 99; addShot(g, { kind: 'zapatilla', mine: false, x: 6.6, y: 1.2, vx: -6, vy: 0 }); return { g, f } }
  const a = throwAt(); step(a.g, { ...NO_INPUT, fire: true }); run(a.g, .6); assert.equal(a.g.hero.hearts, 3); assert.equal(a.f.state, 'dance'); assert.ok(a.g.score > 150)
  const b = throwAt(); b.g.hero.held = true; b.g.hero.wait = 9; step(b.g, { ...NO_INPUT, fire: true }); assert.ok(!b.g.shots.some(s => s.kind === 'bateada'))
})
test('a crouched shot reaches the robot, the keys come back and the wet roof makes you slide', () => {
  const g = at(GARAGE, 6), f = spawnFoe(g, 'robot', 10.5); f.wait = 99; run(g, .5, { fire: true }); assert.equal(f.hp, 3); run(g, .8, { fire: true, down: true }); assert.ok(!g.foes.includes(f))
  const k = at(GARAGE, 6), p = spawnFoe(k, 'portero', 10); p.wait = 0; k.hero.face = -1; run(k, .9); const out = k.shots.find(s => s.kind === 'llaves'); assert.ok(out && out.vx < 0 || k.hero.load > 0)
  const stop = (x: number, level: Level = GARAGE) => { const s = at(level, x); run(s, .4, { x: 1 }); const from = s.hero.x; run(s, .6); return s.hero.x - from }; assert.ok(stop(79.5, ROOF) > stop(6) * 2)
})
const against = (level: Level, x: number, move: BossMove, t: number, input: Partial<Input> = {}, seconds = 1, y = 0) => {
  const g = at(level, x); g.hero.y = y; g.back = level.boss.from; g.cam = (level.boss.from + level.boss.to) / 2; g.boss = { x: level.boss.to - 3, y: level.boss.kind === 'helicoptero' ? 3.5 : 0, hp: 200, max: 200, move, t, low: false, hurt: 0, turn: 0, warned: false }
  step(g, { ...NO_INPUT, ...input }); run(g, seconds, { ...input, jumpPressed: false }); return g
}
test('garage: the light of the copier is jumped or watched from a table, and a paper jam doubles the damage', () => {
  assert.equal(against(GARAGE, 162, 'escaner', .85).hero.hearts, 2); assert.equal(against(GARAGE, 160, 'escaner', .85, {}, 1.4, 2.3).hero.hearts, 3)
  assert.equal(against(GARAGE, 162, 'escaner', .86, { jump: true, jumpPressed: true }, .6).hero.hearts, 3)
  const hit = (move: BossMove) => { const g = against(GARAGE, 160, move, .5, {}, 0); addShot(g, { kind: 'plato', mine: true, x: 163.6, y: 1.5, vx: 17, vy: 0, damage: 2 }); run(g, .1); return 200 - g.boss!.hp }; assert.equal(hit('atasco'), hit('sellos') * 2)
})
test('roof: the dive passes over whoever crouches, and it can only be hit where it is', () => {
  assert.equal(against(ROOF, 160, 'pasada', 1.2, { down: true }, 1.2).hero.hearts, 3); assert.equal(against(ROOF, 160, 'pasada', 1.2, {}, 1.2).hero.hearts, 2)
  const g = against(ROOF, 156, 'idle', 0, {}, 0), y = g.boss!.y; addShot(g, { kind: 'laser', mine: true, x: g.boss!.x, y: .5, vx: 1, vy: 0, pierce: true }); run(g, .05); assert.equal(g.boss!.hp, 200); addShot(g, { kind: 'laser', mine: true, x: g.boss!.x, y: y + 1, vx: 1, vy: 0 }); run(g, .05); assert.ok(g.boss!.hp < 200)
})
test('roof: mattresses throw you to the tanks, wind pushes whoever stands, umbrellas come down slowly', () => {
  const s = at(ROOF, 44); s.hero.y = 3; run(s, .9, { jump: true }); assert.ok(s.hero.y > 4 || s.hero.vy > 0)
  const blown = (input: Partial<Input>) => { const g = at(ROOF, 63); g.time = 1.2; run(g, 1, input); return 63 - g.hero.x }; assert.ok(blown({}) > 1); assert.ok(blown({ down: true }) < .2)
  const u = at(ROOF, 10); u.hero.safe = 99; const f = spawnFoe(u, 'paraguas', 13, 7); f.ground = false; run(u, 1); assert.ok(f.y > 3.5)
})

// --- What the experts found (28/12) -----------------------------------------
test('standing still with your back turned stops giving points once the loudspeaker is full', () => {
  const g = at(METRO, 9), f = spawnFoe(g, 'revisor', 14); g.hero.face = -1
  for (let i = 0; i < 120 / STEP; i++) { f.x = 14; step(g, NO_INPUT) }
  assert.equal(g.hero.load, TUNING.load); assert.ok(g.score <= TUNING.load * 50, `${g.score} points`)
})
test('dying inside an ambush does not skip it', () => {
  for (const level of LEVELS) level.ambushes.forEach((a, i) => {
    const g = createGame(3, level); g.spawned.fill(true); g.crates = []; g.ambushed = level.ambushes.map((_, k) => k < i); Object.assign(g.hero, { x: a.x + .2, y: 0, safe: 0 }); g.cam = a.x; g.back = a.from; g.checkpoint = level.checkpoints.filter(c => c < a.x).length - 1
    step(g, NO_INPUT); assert.equal(g.ambush?.index, i); Object.assign(g.hero, { x: a.to - 1, y: 0 }); step(g, NO_INPUT)
    g.phase = 'dead'; carryOn(g); assert.equal(g.ambushed[i], false, `${level.id} ${a.x}`)
  })
})
test('nobody can sit out an ambush on a high platform', () => {
  for (const [level, x, y] of [[GARAGE, 60.2, 4.3], [STREET, 106, 2.3], [ROOF, 89.8, 4.9]] as const) {
    const g = createGame(5, level), i = level.ambushes.findIndex(a => x > a.from && x < a.to); g.spawned.fill(true); g.ambushed = level.ambushes.map((_, k) => k !== i); Object.assign(g.hero, { x: level.ambushes[i].x + .1, y: 0, safe: 0 }); g.cam = x; g.back = level.ambushes[i].from
    step(g, NO_INPUT); Object.assign(g.hero, { x, y, vy: 0 }); let hit = false; for (let t = 0; t < 45 && !hit; t += STEP) { step(g, NO_INPUT); hit = g.hero.hearts < TUNING.hearts }
    assert.ok(hit, `${level.id}: safe at ${x}, ${y}`)
  }
})
test('on a wide screen nobody of an ambush appears in plain sight', () => {
  for (const view of [9.6, 13, 16, 18.5]) for (const level of LEVELS) for (const [i, a] of level.ambushes.entries()) {
    const g = createGame(3, level); g.view = view; g.spawned.fill(true); g.ambushed = level.ambushes.map((_, k) => k !== i); Object.assign(g.hero, { x: a.x + .1, safe: 999 }); g.cam = a.x; step(g, NO_INPUT)
    for (const f of g.foes) if (f.kind !== 'paraguas' && !level.holes.some(([p]) => Math.abs(p - f.x) < 5 || Math.abs(p - a.to) < 3 || Math.abs(p - a.from) < 3)) assert.ok(Math.abs(f.x - g.cam) > view / 2, `${level.id} ${view}: ${f.kind} at ${f.x}, camera ${g.cam}`)
  }
})
test('the copier looks for whoever hides on a table, and the floor is safe then', () => {
  const light = (y: number, roof: boolean) => { const g = against(GARAGE, 161, 'escaner', .85, {}, 0, y); g.boss!.roof = roof; run(g, 1.4); return g.hero.hearts }
  assert.equal(light(2.3, true), 2); assert.equal(light(0, true), 3); assert.equal(light(2.3, false), 3); assert.equal(light(0, false), 2)
})
test('the sweeper: the low jet leaves time for a jump and ramming leaves a refuge at the end', () => {
  let good = 0; for (let wait = 0; wait < 60; wait++) { const g = against(STREET, 122, 'agua', .5, {}, 0); g.boss!.low = true; run(g, wait * STEP); step(g, { ...NO_INPUT, jump: true, jumpPressed: true }); run(g, 1.1 - wait * STEP, { jump: true }); if (g.hero.hearts === 3) good++ } assert.ok(good >= 12, `${good} good moments`)
  const g = against(STREET, 118.2, 'carga', .5, {}, 3); assert.equal(g.hero.hearts, 3)
})
test('a mattress throws you all the way up without holding the button', () => {
  const g = at(ROOF, 44.2); g.hero.y = 3; let top = 0; for (let i = 0; i < 90; i++) { step(g, NO_INPUT); top = Math.max(top, g.hero.y) } assert.ok(top > 4.95, `only ${top}`)
})
test('swinging a bit early still sends it back, and a tap between two steps counts', () => {
  const g = at(STREET, 5); g.hero.wait = 9; addShot(g, { kind: 'zapatilla', mine: false, x: 7.5, y: 1.2, vx: -8, vy: 0 }); step(g, { ...NO_INPUT, firePressed: true }); run(g, .25); assert.equal(g.hero.hearts, 3); assert.ok(g.score >= 150)
})
test('a new weapon keeps the old one, whole, for later', () => {
  const g = at(STREET, 5); Object.assign(g.hero, { weapon: 'laser', ammo: 60 }); g.pickups.push({ id: 1, gift: 'confeti', x: 5, y: .6, vy: 0, age: 1 }); step(g, NO_INPUT)
  assert.equal(g.hero.weapon, 'confeti'); g.hero.ammo = 1; run(g, .1, { fire: true }); assert.equal(g.hero.weapon, 'laser'); assert.equal(g.hero.ammo, 60)
})
test('whoever is hit dances on the spot for a moment, three at most, and then leaves', () => {
  const g = at(STREET, 5); for (let i = 0; i < 5; i++) { const f = spawnFoe(g, 'vecino', 9 + i * .2); addShot(g, { kind: 'plato', mine: true, x: f.x, y: 1, vx: .1, vy: 0, damage: 9 }) } run(g, .1)
  assert.equal(g.foes.filter(f => (f.groove ?? 0) > 0).length, 3); run(g, 2.5); assert.equal(g.foes.length, 0)
})
test('beating the boss with a blow in the air is still a win', () => {
  const g = against(STREET, 125, 'idle', 0, {}, 0); g.hero.hearts = 1; g.hero.safe = 0; g.boss!.hp = 1; addShot(g, { kind: 'plato', mine: true, x: 133, y: 1, vx: 1, vy: 0 }); addShot(g, { kind: 'basura', mine: false, x: 125, y: 1, vx: 0, vy: 0 }); run(g, 4); assert.equal(g.phase, 'win')
})
test('the picture is lent a place between two steps and the game gets its own back', () => {
  const g = at(STREET, 5), smooth = createSmooth(), f = spawnFoe(g, 'escoba', 12); run(g, .5, { x: 1 }); smooth.remember(g); const a = g.hero.x, cam = g.cam; step(g, { ...NO_INPUT, x: 1 }); const b = g.hero.x, foe = f.x, copy = structuredClone(g)
  smooth.lend(g, .5); assert.ok(Math.abs(g.hero.x - (a + b) / 2) < 1e-9); assert.ok(g.cam >= Math.min(cam, copy.cam) && g.cam <= Math.max(cam, copy.cam)); smooth.giveBack(g); assert.equal(f.x, foe); assert.deepEqual(g, copy)
  smooth.remember(g); g.hero.x += 9; smooth.lend(g, .5); assert.equal(g.hero.x, b + 9)
})

// --- The whole list (28/12, night) ---
test('every gold record can be reached, and the shut ones only once they are shot open', () => {
  for (const level of LEVELS) {
    assert.equal(level.secrets.length, 3); assert.equal(level.secrets.filter(s => s.shut).length, 1)
    level.secrets.forEach((s, i) => {
      // Somebody who runs and jumps from any place around, on the street or on a platform.
      const tries = [0, ...level.platforms.filter(p => Math.abs(p.x + p.w / 2 - s.x) < 7).map(p => p.y)].flatMap(y => [-3, -2, -1, 0, 1].map(d => [s.x + d, y] as const)).filter(([x, y]) => y ? level.platforms.some(p => p.y === y && x > p.x && x < p.x + p.w) : !level.holes.some(([a, b]) => x > a - .1 && x < b + .1))
      const found = tries.some(([x, y]) => { const g = createGame(3, level); g.spawned.fill(true); g.ambushed.fill(true); g.crates = []; g.captives = []; g.hero.x = x; g.hero.y = y; g.cam = x; g.hero.safe = 99; g.sweepWait = 99
        if (s.shut) { run(g, .7, { jump: true, jumpPressed: true }); assert.equal(g.secrets[i].found, false); run(g, 1.5, { up: true, fire: true, x: Math.sign(s.x - x) * .29 }); if (g.secrets[i].shut) return false; run(g, 1.2, {}); return g.secrets[i].found || Math.abs(g.secrets[i].y - .7) < 3 }
        for (let k = 0; k < 70; k++) step(g, { ...NO_INPUT, x: Math.abs(s.x - g.hero.x) > .15 ? Math.sign(s.x - g.hero.x) : 0, jump: true, jumpPressed: k === 0 }); return g.secrets[i].found })
      assert.ok(found, `${level.id} ${i}`)
    })
  }
})
test('the whole night: what you carry goes on, the score adds up and a round does not halve it', () => {
  const a = at(STREET, 5); Object.assign(a.hero, { hearts: 1, weapon: 'laser', ammo: 40, balls: 9 }); a.score = 5000
  const b = createGame(1, METRO, { carry: carryOver(a) }); assert.equal(b.score, 5000); assert.equal(b.hero.hearts, 2); assert.equal(b.hero.weapon, 'laser'); assert.equal(b.hero.ammo, 40); assert.equal(b.hero.x, METRO.checkpoints[0])
  b.phase = 'dead'; carryOn(b, true); assert.equal(b.score, 5000); b.phase = 'dead'; carryOn(b); assert.equal(b.score, 2500)
})
test('taking it easy starts, continues and heals with five lives', () => {
  const g = createGame(1, STREET, { most: 5 }); assert.equal(g.hero.hearts, 5); g.phase = 'dead'; carryOn(g); assert.equal(g.hero.hearts, 5)
})
test('each mission has three seals and none is won by standing still', () => {
  for (const level of LEVELS) { assert.equal(new Set(sealsOf(level)).size, 3); const g = createGame(1, level); assert.ok(!sealsWon(g).includes('discos')); assert.ok(!sealsWon(g).includes('conga')) }
  const g = at(STREET, 5); g.secrets.forEach(s => { s.found = true }); assert.ok(sealsWon(g).includes('discos')); assert.equal(SEALS.furgo.won(g), false); g.tally.rode = true; assert.ok(SEALS.furgo.won(g)); g.tally.vanLost = true; assert.equal(SEALS.furgo.won(g), false)
})
test('the height bar hits whoever stands under it and lets whoever crouches go', () => {
  const under = (down: boolean) => { const g = at(GARAGE, 13); g.time = GATE.every - .05; run(g, 1.6, { down }); return g.hero.hearts }
  assert.equal(under(false), 2); assert.equal(under(true), 3); const g = at(GARAGE, 13); g.time = 0; assert.equal(barrier(g, { phase: 0 }), 0)
})
test('the lights go out only on the second floor, and the water only slows whoever is in it', () => {
  const g = at(GARAGE, 50); g.time = DARK.from + 1; assert.equal(dark(g), 1); g.hero.x = 20; assert.equal(dark(g), 0)
  const far = (x: number) => { const g = at(GARAGE, x); g.hero.safe = 99; g.sweepWait = 99; const from = g.hero.x; run(g, .8, { x: 1 }); return g.hero.x - from }; assert.ok(far(110.2) < far(8) * .88)
})
test('a neighbour behind a door gives you time before attacking', () => {
  const g = createGame(1, GARAGE); g.spawned.fill(true); g.crates = []; const i = GARAGE.spawns.findIndex(s => s.door), s = GARAGE.spawns[i]; g.spawned[i] = false; g.hero.x = s.x - 3; g.cam = g.hero.x; step(g, NO_INPUT); assert.equal(g.foes.length, 1); const hearts = g.hero.hearts; run(g, .75); assert.equal(g.foes[0].state, 'recover'); assert.equal(g.hero.hearts, hearts)
})
test('a console controller: stick, cross and triggers', () => {
  const raw = (axes: number[], ...on: number[]) => readPad({ axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i) })) })
  assert.equal(raw([.1, 0]).x, 0); assert.equal(raw([-.8, 0]).x, -1); assert.ok(raw([0, -.9]).up); assert.ok(raw([0, 0], 15).x === 1); assert.ok(raw([0, 0], 7).fire && raw([0, 0], 0).jump && raw([0, 0], 9).pause)
})
test('the recorded movements loop without a jerk and blows land when the rules say', () => {
  for (const move of ['rifle', 'run', 'walk', 'sleepy'] as const) { const a = [...sample(move, .999)], b = [...sample(move, .001)]; assert.equal(a.length, 19); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < .06, `${move} ${i}`)) }
  assert.equal(blowAt('throw', 0, .75), 0); assert.equal(blowAt('throw', 1, .75), 1)
})

test('contar partidas: sin nombre ni nada que siga a la persona, y callado donde no toca', () => {
  const g = createGame(1, LEVELS[0]), sent: string[] = [], send = (b: string) => { sent.push(b) }, live = 'danzcollectiveapp.vercel.app'
  createTally({}, true, 'localhost', send).mark('empieza', g); createTally({}, false, live, send).mark('empieza', g); assert.equal(sent.length, 0)
  assert.ok(refuses({ doNotTrack: '1' }) && refuses({ globalPrivacyControl: true }) && !refuses({ doNotTrack: null }))
  const one = createTally({ modo: 'mision' }, true, live, send), two = createTally({ modo: 'mision' }, true, live, send)
  g.hero.x = LEVELS[0].boss.from * .47; for (let i = 0; i < 200; i++) one.frame(1 / 50)
  one.frame(30); one.mark('cae', g); two.mark('sale', g, { como: 'menu' })
  const [a, b] = sent.map(s => JSON.parse(s) as { event: string; distinct_id: string; properties: Record<string, unknown> })
  assert.equal(a.event, 'bafle_cae'); assert.notEqual(a.distinct_id, b.distinct_id)
  assert.deepEqual([a.properties.mision, a.properties.punto, a.properties.fps, a.properties.entorno, a.properties.$process_person_profile, a.properties.$geoip_disable], ['calle', '40 %', 50, 'production', false, true])
  assert.deepEqual(Object.keys(b.properties).sort(), ['$geoip_disable', '$ip', '$process_person_profile', 'como', 'entorno', 'mision', 'modo', 'punto', 'puntos', 'segundos', 'vidas'])
})

test('the inspector covers himself while he comes at you: from behind, heavy or after the throw it does get in', () => {
  const met = (state: 'windup' | 'recover', face: 1 | -1, weapon: 'plato' | 'graves' = 'plato', most?: number) => { const g = at(METRO, 6); g.most = most ?? g.most; g.hero.weapon = weapon; g.hero.ammo = 50; const f = spawnFoe(g, 'revisor', 11); let least = f.hp
    for (let i = 0; i < 40; i++) { if (f.state !== 'dance') { f.state = state; f.act = 9; f.wait = 9; f.face = face; f.vx = face * 2; f.x = weapon === 'graves' ? 9 : 11 } const before = f.hp; step(g, { ...NO_INPUT, fire: true }); least = Math.min(least, f.hp, before) } return least }
  assert.equal(met('windup', -1), 2); assert.ok(met('recover', -1) < 2); assert.ok(met('windup', -1, 'graves') < 2); assert.ok(met('windup', -1, 'plato', 5) < 2)
})
test('records and tapes do not clear what they throw, and hammering fire is not a swing', () => {
  const left = (weapon: 'plato' | 'laser') => { const g = empty(); g.hero.weapon = weapon; g.hero.ammo = 50; g.hero.safe = 99; addShot(g, { kind: 'zapatilla', mine: false, x: g.hero.x + 6, y: 1.2, vx: -3, vy: 0, size: .24, life: 4 }); run(g, .5, { fire: true }); return g.shots.some(s => !s.mine) }
  assert.equal(left('plato'), true); assert.equal(left('laser'), false)
  const swings = (every: number) => { const g = empty(); g.hero.safe = 99; for (let i = 0; i < 60; i++) { if (i === 40) addShot(g, { kind: 'zapatilla', mine: false, x: g.hero.x + 1.5, y: 1.2, vx: -1, vy: 0, size: .24, life: 4 }); step(g, { ...NO_INPUT, firePressed: i % every === 0 }) } return g.tally.homers }
  assert.equal(swings(6), 0); assert.equal(swings(42), 1)
})
test('the weapon in reserve comes to hand and goes back, and broken crates return after a continue', () => {
  const g = empty(); g.hero.weapon = 'laser'; g.hero.ammo = 9; g.hero.spare = { weapon: 'humo', ammo: 5 }; step(g, { ...NO_INPUT, swap: true }); assert.deepEqual([g.hero.weapon, g.hero.ammo, g.hero.spare?.weapon, g.hero.spare?.ammo], ['humo', 5, 'laser', 9])
  const c = createGame(1, STREET); c.checkpoint = 0; c.crates = []; c.phase = 'dead'; carryOn(c); assert.equal(c.crates.length, STREET.crates.filter(k => k.gift).length)
})

test('the challenge link carries mission, deal and score, and rejects whatever is not one', () => {
  for (const level of LEVELS) { const a = { level, seed: 987654321, score: 48250 }, code = packActa(a); assert.match(code, /^[0-9a-z-]+$/); assert.deepEqual(unpackActa(code), a) }
  const o = ordenDelDia(new Date('2027-01-10T12:00:00Z')), daily = { level: o.level, seed: o.seed, score: 7100, day: o.day }; assert.deepEqual(unpackActa(packActa(daily)), daily); assert.equal(unpackActa('d-zz-1'), null)
  const good = packActa({ level: STREET, seed: 5, score: 900 })
  for (const bad of [null, '', 'hola', good.slice(0, -1) + '!', good.replace(/^1-1/, '1-2'), good.replace(/^1-1/, '1-9'), good.replace(/^1/, '2'), packActa({ level: STREET, seed: 5, score: 9_000_000 }), `${good}-x`]) assert.equal(unpackActa(bad), null, String(bad))
})
test('the order of the day changes at midnight in Madrid and goes through every mission with every rule', () => {
  assert.equal(dayOf(new Date('2027-01-10T22:59:00Z')), '2027-01-10'); assert.equal(dayOf(new Date('2027-01-10T23:01:00Z')), '2027-01-11')
  const at = (i: number) => ordenDelDia(new Date(Date.UTC(2027, 0, 1 + i, 12))), pairs = new Set(Array.from({ length: 24 }, (_, i) => `${at(i).level.id} ${at(i).rule.id}`))
  assert.equal(pairs.size, LEVELS.length * RULES.length); assert.deepEqual(at(3), at(3)); assert.notEqual(at(3).rule.id, at(4).rule.id)
})
test('a burst keeps the time: no shot drifts from the beat', () => {
  const g = empty(); let n = 0; for (let i = 0; i < 20 / STEP; i++) { step(g, { ...NO_INPUT, fire: true }); n += takeFx(g).filter(f => f.type === 'shot').length }
  assert.ok(Math.abs(n - 20 / WEAPONS.plato.every) <= 1.5, `${n} shots`)
})
// One life is the mission as it is, already finished above; the simulated player is too clumsy for it.
for (const rule of RULES.filter(r => r.id !== 'unavida')) test(`order of the day, ${rule.name}: every mission can be finished`, () => {
  for (const base of LEVELS) {
    const g = createGame(12, rule.change ? { ...base, ...rule.change(base) } : base, { most: rule.most, only: rule.only }); g.view = 17
    const near = rule.only === 'humo' || rule.only === 'confeti'
    let t = 0; while (g.phase !== 'win' && t < 900) {
      if (g.phase === 'dead' && g.since > 1) carryOn(g)
      const i = bot(g), b = g.boss; if (near && b && b.y < 2 && !i.jumpPressed) { const d = b.x - g.hero.x; i.x = d > 5 ? 1 : d < 3.4 ? -1 : g.hero.face === 1 ? 0 : .3 } // Short weapons: go and get it.
      step(g, i); takeFx(g); t += STEP; if (rule.only) assert.equal(g.hero.weapon, rule.only)
    }
    assert.equal(g.phase, 'win', `${base.id} stuck at ${g.hero.x.toFixed(1)}, boss ${g.boss?.hp}`); console.log(`${rule.id} ${base.id}: ${Math.round(t)} s, ${g.continues} continues`)
  }
})

test('dances: every pose is within reach, each beat lands on its own and nobody sinks into the ground', () => {
  for (const [n, steps] of DANCES.entries()) {
    for (const f of steps) for (const [hand, side] of [[f.l, 1], [f.r, -1]] as const) assert.ok(Math.hypot(hand[0] - side * 30, hand[1] - 60) < 112, `dance ${n}`)
    const seen = new Set<string>()
    for (let i = 0; i < steps.length * 20; i++) { const { row, whirl } = danceAt(n, i / 20); assert.ok(row.length === 17 && row.every(Number.isFinite)); assert.ok(row[12] >= 0 && row[15] >= 0 && whirl >= 0 && whirl <= 1); if (i % 20 === 10) seen.add(row.map(Math.round).join()) }
    assert.ok(seen.size >= 2, `dance ${n} moves`)
  }
})

test('whoever leaves goes up and out of the picture, and never comes back down', () => {
  const g = empty(), f = spawnFoe(g, 'vecino', g.hero.x + 4); f.hp = .1; f.wait = 9; run(g, 1, { fire: true }); let top = f.y
  for (let i = 0; i < 180 && g.foes.includes(f); i++) { step(g, NO_INPUT); assert.ok(f.y >= top - 1e-6); top = f.y }
  assert.ok(!g.foes.includes(f)); assert.ok(top > 7)
})

// --- Neighbours who push back (30/12) ----------------------------------------
/** The ambush of a mission that has a rule of its own, with nobody in it: only the rule. */
const ruled = (level: Level, calm = false) => { const i = level.ambushes.findIndex(a => a.rule), a = level.ambushes[i], g = createGame(3, { ...level, ambushes: level.ambushes.map(o => ({ ...o, waves: [[{ kind: 'megafono' as const, side: 1 as const }]] })) }, calm ? { most: 5 } : {}); g.view = 17; g.spawned.fill(true); g.crates = []; g.captives = []; g.ambushed = level.ambushes.map((_, k) => k !== i); Object.assign(g.hero, { x: a.x + .2, y: 0, safe: 0 }); g.cam = a.x; g.back = a.from; g.sweepWait = 99; step(g, NO_INPUT); g.foes.forEach(f => { f.x = a.to + 40; f.wait = 999 }); return g }
test('each mission has one ambush with a rule of its own, and never the same one twice', () => {
  const rules = LEVELS.map(l => { const own = l.ambushes.filter(a => a.rule); assert.equal(own.length, 1, l.id); return own[0].rule! }); assert.equal(new Set(rules).size, LEVELS.length); assert.deepEqual([...rules].sort(), Object.keys(RULE_EVERY).sort())
})
test('the rule of an ambush gives time to read it, hits whoever ignores it and lets whoever answers go', () => {
  const spared = (level: Level, answer: (g: Game) => Partial<Input>) => { const g = ruled(level); let first = 0; for (let t = 0; t < 12; t += STEP) { g.foes = g.foes.slice(0, 1); step(g, { ...NO_INPUT, ...answer(g) }); if (g.hero.hearts < TUNING.hearts && !first) first = t; assert.ok(ruleOf(g)) } return { hearts: g.hero.hearts, first, x: g.hero.x } }
  for (const level of [STREET, GARAGE, ROOF]) { const still = spared(level, () => ({})); assert.ok(still.hearts < TUNING.hearts, `${level.id}: safe standing still`); assert.ok(still.first > 2, `${level.id}: hit at ${still.first}`) }
  // Out of the mark; over the car, late; over the wave.
  const away = (g: Game) => { const s = g.shots.find(o => o.kind === 'cubo' && Math.abs(o.x - g.hero.x) < 1.1), a = g.level.ambushes.find(o => o.rule)!; return s ? { x: s.x < a.from + 2.6 ? 1 : s.x > a.to - 2.6 ? -1 : g.hero.x >= s.x ? 1 : -1 } : {} }
  const over = (g: Game) => { const s = g.sweeps.find(o => o.wait <= 0 && (g.hero.x - o.x) * (o.dir ?? -1) > 0), d = s ? Math.abs(g.hero.x - s.x) : 99, now = d < (s?.kind === 'coche' ? 5 : 2.6); return { jump: now || g.hero.vy > 0, jumpPressed: now && g.hero.ground } }
  for (const [level, answer] of [[STREET, away], [GARAGE, over], [ROOF, over]] as const) { const r = spared(level, answer); assert.equal(r.hearts, TUNING.hearts, `${level.id}: hit at ${r.first.toFixed(1)}, x ${r.x.toFixed(1)}`) }
  const pushed = (down: boolean) => { const g = ruled(METRO), x = g.hero.x; let most = 0; for (let t = 0; t < 8; t += STEP) { step(g, { ...NO_INPUT, down }); most = Math.max(most, Math.abs(g.hero.x - x)) } return most }; assert.ok(pushed(false) > 3); assert.ok(pushed(true) < .1)
})
test('an ambush never crowds the street, and neighbours come from both sides of it', () => {
  for (const level of LEVELS) { const g = createGame(5, level); g.view = 17; let most = 0; const sides = new Set<number>(); for (let t = 0; t < 400 && g.phase !== 'win'; t += STEP) { if (g.phase === 'play') g.hero.hearts = 3; step(g, bot(g)); takeFx(g); most = Math.max(most, g.foes.filter(f => f.state !== 'dance' && Math.abs(f.x - g.cam) < 8.5).length); for (const f of g.foes) if (f.back) sides.add(f.id) } assert.ok(most <= 7, `${level.id}: ${most} at once`); assert.ok(sides.size >= 2, `${level.id}: ${sides.size} from behind`) }
})
test('nobody who comes from behind appears in plain sight', () => {
  for (const view of [9.6, 13, 18.5]) for (const level of LEVELS) level.spawns.forEach((s, i) => { if (!s.back) return; const g = createGame(3, level); g.view = view; g.crates = []; g.spawned = level.spawns.map((_, k) => k !== i); g.ambushed.fill(true); Object.assign(g.hero, { x: s.x + .1, safe: 999 }); g.cam = s.x + view * .18; g.back = Math.max(0, s.x - 14); step(g, NO_INPUT); assert.equal(g.foes.length, 1, `${level.id} ${s.x}`); assert.ok(g.cam - g.foes[0].x > view / 2, `${level.id} ${s.x}, ${view}: ${g.foes[0].x}`) })
})
test('a stalled machine can be beaten with the bat, and only the DROP hits harder', () => {
  const swing = (move: BossMove, t: number) => { const g = against(GARAGE, GARAGE.boss.to - 6, move, t, {}, 0); g.hero.x = g.boss!.x - 2.9; g.hero.face = 1; step(g, { ...NO_INPUT, fire: true }); assert.equal(stuck(g.boss!), move === 'atasco'); return 200 - g.boss!.hp }
  assert.equal(swing('atasco', .5), 10); assert.ok(swing('sellos', .5) <= 1)
  const g = against(STREET, 128, 'idle', 0, {}, 0); g.hero.load = TUNING.load; step(g, { ...NO_INPUT, ball: true }); assert.equal(g.boss!.hp, 170)
})
test('with one weapon for the whole day, the others turn into a life or balls', () => {
  for (const [hearts, gift] of [[1, 'corazon'], [3, 'bolas']] as const) { const g = createGame(3, STREET, { only: 'humo' }); g.spawned.fill(true); g.crates = g.crates.slice(0, 1); g.hero.hearts = hearts; g.hero.safe = 99; const c = g.crates[0]; addShot(g, { kind: 'bajo', mine: true, x: c.x, y: .8, vx: .1, vy: 0, damage: 99 }); g.cam = c.x; run(g, .2); assert.equal(g.pickups[0]?.gift, gift) }
})
test('taking it easy keeps the first neighbours and slower rules', () => {
  const hp = (most: number) => { const g = createGame(3, STREET, { most }); return spawnFoe(g, 'escoba', 9).hp }; assert.equal(hp(3), 2); assert.equal(hp(5), 1)
  const count = (calm: boolean) => { const g = ruled(STREET, calm); let n = 0; for (let t = 0; t < 12; t += STEP) { g.hero.safe = 9; step(g, NO_INPUT); n += takeFx(g).filter(f => f.type === 'mark').length } return n }; assert.ok(count(true) < count(false))
})
