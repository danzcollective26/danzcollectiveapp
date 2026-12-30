import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advance, BOSS_D, choose, createNight, DROP_FULL, fire, MAX_LIVES, ownedAt, parseProgress, place, PORTRAIT, recordNight, recordRoom, TICK, useDrop, type Fx, type Night, type Target, type View } from '../src/arcade/destruction/engine.ts'
import { BOSSES, ENEMIES, ROOMS, WEAPON_IDS, WEAPONS, type EnemyKind, type WeaponId } from '../src/arcade/destruction/rooms.ts'

const LANDSCAPE: View = { x: 1, low: -.4, high: .42, half: 18 }
const run = (g: Night, ms: number, view = PORTRAIT) => { const fx: Fx[] = []; for (let t = 0; t < ms; t += TICK) { advance(g, view); fx.push(...g.fx.splice(0)) } return fx }
/** A room with nobody in it, ready to place what each test needs. */
const quiet = (room = 0) => { const g = createNight(7, room); while (g.phase === 'intro') advance(g, PORTRAIT); g.queue = [{ at: 1e9, kind: 'vinilo' }]; g.targets = []; g.fx = []; return g }
const add = (g: Night, kind: EnemyKind, over: Partial<Target> = {}) => {
  const e = ENEMIES[kind], t: Target = { id: g.ids++, kind, hp: e.hp, maxHp: e.hp, radius: e.radius, d: 12, x: 0, y: 0, u0: 0, v0: .5, u1: 0, v1: .5, age: 0, phase: 0, painted: 0, stunned: 0, flash: 0, twin: 0, down: 0, shoot: 9e9, hover: 0, from: 26, side: 1, ox: 0, oy: 0, charge: 0, hurt: 0, ...over }
  g.targets.push(t); place(g, t, PORTRAIT); return t
}
const shoot = (g: Night, weapon: WeaponId, t: Target) => { choose(g, weapon); g.swap = 0; g.ready[weapon] = 0; place(g, t, PORTRAIT); assert.ok(fire(g, t.x, t.y, PORTRAIT)); return g.fx.splice(0) }

function bot(seed: number, view: View, think: number, noise: number, smart: number, start = 0) {
  const g = createNight(seed, start); let s = seed + 99, target = 0, at = 0, weapon: WeaponId = 'blaster', nx = 0, ny = 0
  const r = () => (s = s * 16807 % 2147483647) / 2147483647
  for (let t = 0; t < 12e5 && g.phase !== 'over' && g.phase !== 'win'; t += TICK) {
    advance(g, view); g.fx = []; assert.ok(Number.isFinite(g.score) && g.lives <= MAX_LIVES)
    if (g.phase !== 'play') continue
    if (g.drop >= DROP_FULL && g.targets.length > 3) useDrop(g)
    let q = g.targets.find(e => e.id === target && e.hp > 0 && e.down <= 0)
    // Nobody keeps hitting a boss while a record is about to land or a blow is coming.
    if (q && t > at && (q.d === BOSS_D && !q.charge) && g.targets.some(e => e.charge > 0 || (e.d < 11 && e.kind !== 'acople' && e.down <= 0))) q = undefined
    if (!q) {
      q = g.targets.filter(e => e.kind !== 'acople' && e.down <= 0 && Math.abs(e.x) < view.x).sort((a, b) => (b.charge > 0 ? 1 : 0) - (a.charge > 0 ? 1 : 0) || a.d - b.d)[0]; if (!q) continue
      target = q.id; at = t + think * (.7 + r() * .6); const weak = ENEMIES[q.kind].weak; weapon = weak && g.owned.includes(weak) && r() < smart ? weak : 'blaster'; nx = (r() - .5) * 2 * noise; ny = (r() - .5) * 2 * noise
    }
    if (t < at) continue
    choose(g, g.time >= g.ready[weapon] ? weapon : 'blaster')
    if (fire(g, q.x + nx, q.y + ny, view)) { nx = (r() - .5) * 2 * noise; ny = (r() - .5) * 2 * noise }
  }
  return g
}

test('the same seed and shots give the same night', () => {
  const a = bot(5, PORTRAIT, 400, .03, .5), b = bot(5, PORTRAIT, 400, .03, .5)
  assert.equal(a.score, b.score); assert.equal(a.room, b.room); assert.equal(a.time, b.time)
})
test('one weapon per room: the night starts with the blaster and ends with all eight', () => {
  assert.deepEqual(ownedAt(0), ['blaster']); assert.deepEqual([...ownedAt(7)].sort(), [...WEAPON_IDS].sort())
  const g = quiet(); choose(g, 'yeppo'); assert.equal(g.weapon, 'blaster')
})
test('every weapon but one enemy: each has its own rival and beats it faster than the blaster', () => {
  const rivals = Object.values(ENEMIES).flatMap(e => e.weak ? [e.weak] : []); assert.deepEqual([...rivals].sort(), [...WEAPON_IDS].sort())
  for (const kind of Object.keys(ENEMIES) as EnemyKind[]) {
    const weak = ENEMIES[kind].weak; if (!weak || weak === 'blaster' || weak === 'flower' || kind === 'gemelo' || kind === 'single') continue
    const seconds = (w: WeaponId) => { const g = quiet(7), t = add(g, kind, { hp: 100, maxHp: 100 }); shoot(g, w, t); return WEAPONS[w].cooldown / (100 - t.hp) }
    assert.ok(seconds(weak) < seconds('blaster'), `${weak} against ${kind}`)
  }
})
test('waves and bosses only bring enemies whose weapon you already carry or that the blaster can break', () => {
  for (const [i, room] of ROOMS.entries()) for (const [, kind] of room.waves.flat()) { const weak = ENEMIES[kind].weak; assert.ok(!weak || ownedAt(i).includes(weak), `${kind} in ${room.name}`) }
})
test('a record that reaches you costs one life and the combo; one life left ends the night', () => {
  const g = quiet(); g.combo = 20; add(g, 'vinilo', { d: 2.7 }); const fx = run(g, 400)
  assert.equal(g.lives, MAX_LIVES - 1); assert.equal(g.combo, 0); assert.ok(fx.some(f => f.type === 'hurt'))
  g.lives = 1; g.safe = 0; add(g, 'vinilo', { d: 2.7 }); run(g, 400); assert.equal(g.phase, 'over')
})
test('red speakers jam the weapon only when aimed at, and never hurt', () => {
  const g = quiet(1), bad = add(g, 'acople'); g.combo = 10; const fx = shoot(g, 'blaster', bad)
  assert.ok(fx.some(f => f.type === 'jam')); assert.ok(g.jam > 0); assert.equal(g.combo, 0); assert.equal(fire(g, 0, 0, PORTRAIT), false)
  const h = quiet(1); add(h, 'acople', { d: 2.7 }); run(h, 600); assert.equal(h.lives, MAX_LIVES)
})
test('twins come back unless both fall; the boomerang jumps from one to the other', () => {
  const g = quiet(6), a = add(g, 'gemelo'), b = add(g, 'gemelo', { u0: .6, u1: .6, twin: a.id }); a.twin = b.id
  for (let i = 0; i < 3; i++) shoot(g, 'blaster', a)
  assert.ok(a.down > 0); assert.ok(run(g, 2000).some(f => f.type === 'revive')); assert.equal(a.hp, 2)
  shoot(g, 'boomerang', a); run(g, 20); assert.equal(g.targets.length, 0)
})
test('a maxi splits in two and the cannon pushes back', () => {
  const g = quiet(5), m = add(g, 'maxi'); shoot(g, 'cannon', m); assert.ok(m.d > 12); m.hp = 1; shoot(g, 'cannon', m); run(g, 20)
  assert.deepEqual(g.targets.map(t => t.kind), ['vinilo', 'vinilo'])
})
test('shots that hit nobody break the set; missing the set as well costs combo', () => {
  const g = quiet(4); choose(g, 'blaster'); g.swap = 0; g.combo = 10; const spot = g.props.find(p => p.kind === 'foco')!; const x = spot.fx * PORTRAIT.half / spot.d, y = (spot.y - 4.5) / spot.d
  assert.ok(fire(g, x, y, PORTRAIT)); assert.equal(spot.hp, 0); assert.equal(g.combo, 10); assert.equal(g.stats.props, 1)
  run(g, 400); fire(g, 0, -.45, PORTRAIT); assert.equal(g.combo, 7)
})
test('a boss blow can be cut short, and lands if nobody answers', () => {
  const raise = () => { const g = quiet(7); g.wave = 1; g.queue = []; run(g, 3600); assert.equal(g.boss?.phase, 'fight'); g.boss!.next = 9e9; return g }
  const g = raise(), fist = g.targets.find(t => t.kind === 'puno')!; assert.equal(fist.d, BOSS_D); fist.charge = 2600; for (let i = 0; i < 5; i++) shoot(g, 'blaster', fist); assert.equal(fist.charge, 0)
  const h = raise(); h.targets[0].charge = 2600; run(h, 2700); assert.equal(h.lives, MAX_LIVES - 1)
})
test('the drop needs a full meter, hits everyone and then protects you', () => {
  const g = quiet(1); assert.equal(useDrop(g), false); g.drop = DROP_FULL; for (const u of [-.5, 0, .5]) add(g, 'vinilo', { u0: u, u1: u }); assert.ok(useDrop(g)); run(g, 20); assert.equal(g.targets.length, 0)
  add(g, 'vinilo', { d: 2.7 }); run(g, 400); assert.equal(g.lives, MAX_LIVES)
})
test('nobody can stay in a fight to farm the record: a cassette ends up attacking and a long boss stops paying', () => {
  const g = quiet(); const tape = add(g, 'casete', { d: 13 }); run(g, 10_000); assert.equal(tape.d, 13); run(g, 25_000); assert.ok(!g.targets.includes(tape)); assert.ok(g.lives < MAX_LIVES)
  const h = quiet(7); h.wave = 1; h.queue = []; run(h, 3600); h.boss!.next = 9e9; const pay = () => { const before = h.score; shoot(h, 'blaster', add(h, 'single', { d: 8 })); return h.score - before }
  assert.ok(pay() > 0); h.boss!.t = 120_100; assert.equal(pay(), 0); for (let i = 0; i < 3; i++) { for (const t of h.targets) t.hp = 0; run(h, 40) } assert.equal(h.boss!.phase, 'dead'); assert.ok(h.score >= 3000)
})
test('targets stay inside the play area in portrait and landscape', () => {
  for (const view of [PORTRAIT, LANDSCAPE]) { const g = createNight(3, 6); for (let i = 0; i < 1500; i++) { g.lives = MAX_LIVES; advance(g, view); for (const t of g.targets) if (t.kind !== 'dorado' && t.kind !== 'vida') { assert.ok(Math.abs(t.x) <= view.x + 1e-9); assert.ok(t.y >= view.low - 1e-9 && t.y <= view.high + 1e-9) } } }
})
test('difficulty: a clumsy player does not finish the night, a quick one can, and every room can be passed on its own', () => {
  for (const view of [PORTRAIT, LANDSCAPE]) {
    const nights = (think: number, noise: number, smart: number, start = 0) => Array.from({ length: 12 }, (_, i) => bot(i * 77 + 5, view, think, noise, smart, start))
    assert.ok(nights(700, .05, .1).filter(g => g.phase === 'win').length <= 1, 'clumsy')
    assert.ok(nights(180, .018, .9).filter(g => g.phase === 'win').length >= 6, 'quick')
    for (let room = 0; room < ROOMS.length; room++) assert.ok(nights(420, .03, .6, room).filter(g => g.room > room || g.phase === 'win').length >= 4, `room ${room + 1}`)
  }
})
test('medals grow, and only a night from the first room counts as the record', () => {
  for (const r of ROOMS) assert.ok(r.medals[0] < r.medals[1] && r.medals[1] < r.medals[2])
  const clean = parseProgress('{"best":-4,"room":99,"medals":[9,"x"],"rooms":null}'); assert.deepEqual([clean.best, clean.room, clean.medals[0], clean.rooms.length], [0, 0, 0, ROOMS.length]); assert.deepEqual(parseProgress('nope'), parseProgress(null))
  const g = quiet(2); g.score = 5000; g.roomScore = 5000; g.medals[2] = 2; assert.equal(recordNight(clean, g).best, 0); g.startRoom = 0; assert.equal(recordNight(clean, g).best, 5000)
  const next = recordRoom(clean, g); assert.deepEqual([next.room, next.medals[2], next.rooms[2]], [3, 2, 5000])
  assert.ok(Object.values(BOSSES).every(b => b.stages.at(-1)!.some(p => p.kind === 'nucleo')))
})

test('every room hangs one trap that breaks what is on screen, once', () => {
  for (let room = 0; room < ROOMS.length; room++) {
    const g = quiet(room), traps = g.props.filter(p => p.kind === 'trampa'); assert.equal(traps.length, 1, ROOMS[room].name); assert.ok(ROOMS[room].trap)
    const [trap] = traps, weak = add(g, 'vinilo', { u0: -.6, u1: -.6 }), tough = add(g, 'maxi', { u0: .6, u1: .6, hp: 30, maxHp: 30 }); trap.hp = 1; run(g, 20)
    const aim = { x: trap.fx * PORTRAIT.half / trap.d, y: (trap.y - 4.5) / trap.d }; choose(g, 'blaster'); g.ready.blaster = 0; g.swap = 0; g.fx = []; assert.ok(fire(g, aim.x, aim.y, PORTRAIT)); run(g, 20)
    assert.equal(trap.hp, 0, ROOMS[room].name); assert.ok(!g.targets.includes(weak)); assert.ok(tough.hp <= 24)
    const left = tough.hp; run(g, 1000); g.fx = []; g.ready.blaster = 0; fire(g, aim.x, aim.y, PORTRAIT); assert.ok(!g.fx.some(f => f.type === 'trap')); assert.equal(tough.hp, left)
  }
})
test('each room has its own moment, it comes once and it ends', () => {
  assert.equal(new Set(ROOMS.map(r => r.event.id)).size, ROOMS.length)
  for (let room = 0; room < ROOMS.length; room++) { const g = quiet(room), e = ROOMS[room].event; g.wave = e.wave; g.waveT = 0; let times = 0; for (let i = 0; i < 1600; i++) { g.lives = 4; g.targets = []; advance(g, PORTRAIT); times += g.fx.splice(0).filter(f => f.type === 'event').length } assert.equal(times, 1, ROOMS[room].name); assert.equal(g.event, null) }
})
test('three surprises a night, never in the first room, and they change with the night', () => {
  const nights = Array.from({ length: 12 }, (_, i) => createNight(1000 + i * 977).twists)
  for (const t of nights) { assert.equal(t.filter(Boolean).length, 3); assert.equal(t[0], null) }
  assert.ok(new Set(nights.map(t => t.join())).size > 6)
})
test('four bosses, and enemies come from more places than the front', () => {
  assert.deepEqual(ROOMS.filter(r => r.boss).map(r => r.boss), ['percha', 'gramola', 'sol', 'bucle'])
  assert.deepEqual([...new Set(ROOMS.flatMap(r => r.waves.flat().map(g => g[4]).filter(Boolean)))].sort(), ['lado', 'publico', 'suelo', 'techo'])
})
