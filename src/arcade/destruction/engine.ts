import { BOSSES, ENEMIES, ROOMS, TWISTS, WEAPONS, WEAPON_IDS, type BossId, type EnemyKind, type EventId, type PropKind, type Route, type TwistId, type WeaponId } from './rooms.ts'

/**
 * DESTRUCCIÓN · LA NOCHE: rules in first person, independent of React and of the 3D stage.
 * `advance` moves the game in fixed 20 ms ticks and every random draw comes from its own seed.
 *
 * Everything lives in front of the eye: `d` is the distance in metres, and `x`/`y` are tangents
 * (sideways and up from the horizon). A finger on the screen is also a tangent, so what you see
 * is what you hit, whatever the shape of the screen.
 */
export const TICK = 20, FAR = 26, NEAR = 2.6, EYE = 4.5, ROOF = 12, MAX_LIVES = 4, DROP_FULL = 100, BOSS_D = 17
export type View = {
  /** Half width of the play area and its lower and upper limits, as tangents. */
  x: number; low: number; high: number
  /** Half width of the room in metres. */
  half: number
}
export const PORTRAIT: View = { x: .44, low: -.6, high: .6, half: 10.5 }
export type Target = {
  id: number; kind: EnemyKind; hp: number; maxHp: number; radius: number; d: number; x: number; y: number
  /** From where to where it flies, as shares of the play area. */
  u0: number; v0: number; u1: number; v1: number; age: number; phase: number
  /** Milliseconds left of paint, stun and hit flash. */
  painted: number; stunned: number; flash: number
  /** Twins: the partner, and the time left to come back if it is still alive. */
  twin: number; down: number
  /** Another way in: which one, from what distance and from which side. */
  route?: Route; from: number; side: number
  shoot: number; hover: number; ox: number; oy: number; charge: number; hurt: number
}
export type { PropKind }
export type Prop = { id: number; kind: PropKind; fx: number; y: number; d: number; radius: number; hp: number; look?: string }
export type Zone = { id: number; x: number; y: number; left: number; tick: number }
export type Boss = { id: BossId; stage: number; phase: 'enter' | 'fight' | 'dead'; t: number; sway: number; next: number; parts: number; hp: number; maxHp: number }
export type Fx =
  | { type: 'room' } | { type: 'wave'; wave: number; last: boolean }
  | { type: 'shot'; weapon: WeaponId; x: number; y: number; d: number; hit: boolean; chain: { x: number; y: number; d: number }[] }
  | { type: 'hit'; target: Target; amount: number; weak: boolean } | { type: 'clank'; target: Target }
  | { type: 'break'; target: Target; points: number; weak: boolean; weapon: WeaponId | null } | { type: 'multi'; count: number; points: number; x: number; y: number; d: number }
  | { type: 'prop'; prop: Prop; points: number } | { type: 'miss' } | { type: 'jam'; target: Target }
  | { type: 'hurt'; target: Target } | { type: 'life'; target: Target } | { type: 'revive'; target: Target } | { type: 'needle'; target: Target }
  | { type: 'warn'; target: Target } | { type: 'counter'; target: Target; points: number }
  | { type: 'boss' } | { type: 'stage' } | { type: 'bossdead'; points: number }
  | { type: 'trap'; prop: Prop } | { type: 'event'; id: EventId }
  | { type: 'full' } | { type: 'drop' } | { type: 'clear'; medal: number; bonus: number; prize: WeaponId | null } | { type: 'over' } | { type: 'win' }
export type Night = {
  seed: number; phase: 'intro' | 'play' | 'clear' | 'over' | 'win'; phaseT: number
  room: number; startRoom: number; wave: number; waveT: number; queue: { at: number; kind: EnemyKind; twin?: boolean; route?: Route }[]
  targets: Target[]; props: Prop[]; zones: Zone[]; boss: Boss | null
  lives: number; safe: number; score: number; roomScore: number; combo: number; drop: number; dropT: number; jam: number
  weapon: WeaponId; owned: WeaponId[]; ready: Record<WeaponId, number>; swap: number; time: number; ids: number; fx: Fx[]
  medals: number[]; roomHurt: number
  /** What is going on in the room now, and what tonight has different in each one. */
  event: { id: EventId; left: number } | null; eventDone: boolean; twists: (TwistId | null)[]
  stats: { broken: number; bestCombo: number; shots: number; hits: number; props: number; weak: number; byWeapon: Partial<Record<WeaponId, number>> }
}

const random = (g: Night) => { g.seed = (g.seed * 48271) % 2147483647; return g.seed / 2147483647 }
const between = (g: Night, a: number, b: number) => a + random(g) * (b - a)
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const multiplier = (g: Pick<Night, 'combo' | 'dropT'>) => Math.min(5, 1 + Math.floor(g.combo / 8)) * (g.dropT > 0 ? 2 : 1)
export const ownedAt = (room: number): WeaponId[] => ['blaster', ...ROOMS.slice(0, room).flatMap(r => r.prize ? [r.prize] : [])]
export const isPart = (k: EnemyKind) => k === 'puno' || k === 'plato' || k === 'nucleo' || k === 'gancho' || k === 'lente'
/** These never cost a life and never hold back the wave. */
const harmless = (k: EnemyKind) => k === 'dorado' || k === 'acople' || k === 'vida'

export function createNight(seed: number, startRoom = 0): Night {
  const room = clamp(Math.floor(startRoom), 0, ROOMS.length - 1), owned = ownedAt(room)
  const g: Night = {
    seed: Math.max(1, seed % 2147483646), phase: 'intro', phaseT: 0, room, startRoom: room, wave: 0, waveT: 0, queue: [], targets: [], props: [], zones: [], boss: null,
    lives: MAX_LIVES, safe: 0, score: 0, roomScore: 0, combo: 0, drop: 0, dropT: 0, jam: 0,
    weapon: owned.at(-1)!, owned, ready: Object.fromEntries(WEAPON_IDS.map(w => [w, 0])) as Record<WeaponId, number>, swap: 0, time: 0, ids: 1, fx: [],
    medals: ROOMS.map(() => 0), roomHurt: 0, event: null, eventDone: false, twists: ROOMS.map(() => null), stats: { broken: 0, bestCombo: 0, shots: 0, hits: 0, props: 0, weak: 0, byWeapon: {} },
  }
  // Three rooms of the night, never the first, get something different.
  const kinds = Object.keys(TWISTS) as TwistId[], free = ROOMS.map((_, i) => i).slice(1)
  for (let i = 0; i < 3; i++) g.twists[free.splice(Math.floor(random(g) * free.length), 1)[0]] = kinds.splice(Math.floor(random(g) * kinds.length), 1)[0]
  enterRoom(g); return g
}

function enterRoom(g: Night) {
  g.phase = 'intro'; g.phaseT = 0; g.wave = 0; g.targets = []; g.zones = []; g.boss = null; g.roomScore = 0; g.roomHurt = 0; g.jam = 0
  g.event = null; g.eventDone = false
  g.props = ROOMS[g.room].set.map(([kind, fx, y, d, radius, hp, look]) => ({ id: g.ids++, kind, fx, y, d, radius, hp, look }))
  g.fx.push({ type: 'room' }); loadWave(g)
}
function loadWave(g: Night) {
  g.waveT = 0; g.queue = []
  const wave = ROOMS[g.room].waves[g.wave], hurry = 1 - g.room * .055; if (!wave) return
  for (const [at, kind, count, gap = 0, route] of wave) for (let i = 0; i < count; i++) g.queue.push({ at: at * hurry + (kind === 'gemelo' ? Math.floor(i / 2) * 2 : i) * gap, kind, twin: kind === 'gemelo' && i % 2 === 1, route })
  if (g.twists[g.room] === 'oro') g.queue.push({ at: 1500, kind: 'dorado' }, { at: 4200, kind: 'dorado' })
  // Once per room, a spare life floats by if you are hurting.
  if (g.wave === ROOMS[g.room].waves.length - 1 && g.lives <= 2) g.queue.push({ at: 2500, kind: 'vida' })
  g.queue.sort((a, b) => a.at - b.at)
}

function spawn(g: Night, kind: EnemyKind, from?: { u: number; v: number; d: number }) {
  const spec = ENEMIES[kind], giant = kind === 'vinilo' && g.twists[g.room] === 'gigantes', sideways = kind === 'dorado' || kind === 'vida', side = random(g) < .5 ? -1 : 1
  const t: Target = {
    id: g.ids++, kind, hp: spec.hp + (giant ? 1 : 0), maxHp: spec.hp + (giant ? 1 : 0), radius: spec.radius * (giant ? 1.4 : 1), from: FAR, side, d: from?.d ?? (sideways ? 13 : FAR), x: 0, y: 0,
    u0: from?.u ?? (sideways ? side * 1.25 : between(g, -.75, .75)), v0: from?.v ?? between(g, .42, .85),
    u1: sideways ? -side * 1.25 : between(g, -.72, .72), v1: between(g, .28, .8), age: 0, phase: between(g, 0, 6.28),
    painted: 0, stunned: 0, flash: 0, twin: 0, down: 0, shoot: between(g, 1500, 2400), hover: 0, ox: 0, oy: 0, charge: 0, hurt: 0,
  }
  g.targets.push(t); return t
}
const STARTS: Record<Route, number> = { lado: 20, techo: 18, suelo: 23, publico: 16.5 }
function spawnQueued(g: Night, q: { kind: EnemyKind; twin?: boolean; route?: Route }) {
  const before = g.targets.at(-1), t = spawn(g, q.kind)
  if (q.route) { t.route = q.route; t.d = t.from = STARTS[q.route] }
  // A swarm arrives as one cloud: everyone after the first copies its route, a little apart.
  if (q.kind === 'single' && before?.kind === 'single' && before.age < 260) { t.u0 = before.u0 + between(g, -.1, .1); t.v0 = clamp(before.v0 + between(g, -.07, .07), .3, .95); t.u1 = clamp(before.u1 + between(g, -.2, .2), -.85, .85); t.v1 = clamp(before.v1 + between(g, -.14, .14), .2, .9); t.side = before.side }
  if (q.twin && before?.kind === 'gemelo') { t.twin = before.id; before.twin = t.id; const m = before.u0 > 0 ? -.34 : .34; t.u0 = before.u0 + m; t.v0 = before.v0; t.u1 = clamp(before.u1 + (before.u1 > 0 ? -.5 : .5), -.8, .8); t.v1 = before.v1 }
}

/** Where a target is seen. Routes open up towards the player and never go through the floor or the roof. */
export function place(g: Pick<Night, 'boss' | 'room'>, t: Target, view: View) {
  if (isPart(t.kind)) {
    const sway = g.boss?.sway ?? 0
    t.x = sway * Math.max(0, view.x - 6 / BOSS_D) + t.ox / t.d; t.y = (t.oy + 1.6) / t.d; return
  }
  const share = clamp(1 - t.d / FAR, 0, 1), s = t.kind === 'dorado' || t.kind === 'vida' ? clamp(t.age / 4600, 0, 1) : share
  let u = t.u0 + (t.u1 - t.u0) * s, v = t.v0 + (t.v1 - t.v0) * s
  if (t.kind === 'fantasma') u += Math.sin(t.age / 330 + t.phase) * .34 * (1 - share * .5)
  else if (t.kind === 'dorado' || t.kind === 'vida') v += Math.sin(t.age / 420 + t.phase) * .1
  else if (t.kind !== 'aguja') { u += Math.sin(t.age / 900 + t.phase) * .08; v += Math.cos(t.age / 700 + t.phase) * .035 }
  if (t.route) {
    const s = clamp(1 - t.d / t.from, 0, 1), soft = (q: number) => { const c = clamp(q, 0, 1); return c * c * (3 - 2 * c) }
    if (t.route === 'lado') { u = t.side + (t.u1 - t.side) * soft(s * 1.5); v = .5 + (t.v1 - .5) * s + (t.v0 - .6) * .5 }
    else if (t.route === 'techo') { u = t.u1 + Math.sin(t.age / 420 + t.phase) * .06; v = 1.05 + (t.v1 - 1.05) * soft(t.age / 900) }
    else if (t.route === 'suelo') { u = t.side * Math.cos(s * 6) * .42 * (1 - s * .4); v = .02 }
    else { u = t.u1; v = .14 + (t.v1 - .14) * soft(t.age / 600) }
    if (t.kind === 'fantasma') u += Math.sin(t.age / 330 + t.phase) * .16
  }
  // On a wide screen nobody strays to the very edges, and walls are walls.
  const span = Math.min(view.x, .44 + (view.x - .44) * .45), inside = Math.max(.05, (ROOMS[g.room].wide * view.half - .6 - t.radius) / Math.max(t.d, 1))
  const wide = Math.min(inside, Math.max(.05, view.x - t.radius / Math.max(t.d, 5) * .8)), edge = t.kind === 'dorado' || t.kind === 'vida' ? view.x * 1.5 : wide
  t.x = clamp(u * (edge === wide ? span : view.x), -edge, edge)
  t.y = clamp(view.low + (view.high - view.low) * v, Math.max(view.low, (-EYE + t.radius) / t.d), Math.min(view.high, (ROOF - EYE - t.radius) / t.d))
}
export const propAt = (p: Prop, view: View) => ({ x: p.fx * view.half / p.d, y: (p.y - EYE) / p.d })

/** A cassette stops to fire for this long and then comes for you; a boss stops paying after this long. Neither can be milked for a record. */
export const HOVER_MS = 15_000, BOSS_PAY_MS = 120_000
function gain(g: Night, base: number) { const points = g.boss && g.boss.phase === 'fight' && g.boss.t > BOSS_PAY_MS ? 0 : Math.round(base * multiplier(g) * (g.twists[g.room] === 'prisa' ? 1.25 : 1)); g.score += points; g.roomScore += points; return points }
function fill(g: Night, amount: number) { if (g.dropT > 0) return; const before = g.drop; g.drop = Math.min(DROP_FULL, g.drop + amount); if (before < DROP_FULL && g.drop >= DROP_FULL) g.fx.push({ type: 'full' }) }

function destroy(g: Night, t: Target, weapon: WeaponId | null, weak: boolean) {
  if (t.kind === 'vida') { g.lives = Math.min(MAX_LIVES, g.lives + 1); g.fx.push({ type: 'life', target: t }); return 0 }
  g.combo += g.twists[g.room] === 'racha' ? 2 : 1; g.stats.broken++; g.stats.bestCombo = Math.max(g.stats.bestCombo, g.combo)
  if (weapon) g.stats.byWeapon[weapon] = (g.stats.byWeapon[weapon] ?? 0) + 1
  if (weak) g.stats.weak++
  // The further away you stop it, the better it pays.
  const far = isPart(t.kind) ? 1 : 1 + clamp((t.d - 9) / 16, 0, 1), points = gain(g, ENEMIES[t.kind].points * far * (weak && t.kind !== 'vinilo' ? 1.5 : 1)); fill(g, t.kind === 'dorado' ? 25 : t.kind === 'single' || t.kind === 'aguja' ? 1.5 : 3)
  g.fx.push({ type: 'break', target: { ...t }, points, weak, weapon })
  if (t.kind === 'maxi') for (const side of [-1, 1]) {
    const s = 1 - t.d / FAR, u = t.u0 + (t.u1 - t.u0) * s, v = t.v0 + (t.v1 - t.v0) * s, child = spawn(g, 'vinilo')
    child.d = Math.min(FAR, t.d + 1.5); child.u1 = clamp(u + side * .4, -.8, .8); child.v1 = clamp(v, .3, .8)
    const k = clamp(1 - child.d / FAR, 0, .9); child.u0 = (u + side * .12 - child.u1 * k) / (1 - k); child.v0 = (v - child.v1 * k) / (1 - k)
  }
  return points
}
/** One hit on one target. Returns the points if it breaks. */
function strike(g: Night, t: Target, damage: number, weapon: WeaponId | null) {
  if (t.down > 0 || t.hp <= 0) return 0
  const weak = weapon !== null && ENEMIES[t.kind].weak === weapon
  let amount = damage * (weak ? 2 : 1) * (t.painted > 0 && weapon !== 'paint' ? 1.5 : 1)
  // Paint covers a lot: it only bites hard on ghosts.
  if (weapon === 'paint' && !weak) amount *= .5
  if (t.kind === 'blindado' && weapon !== 'laser' && weapon !== 'yeppo' && weapon !== null) amount *= .5
  t.hp -= amount; t.flash = 110
  if (isPart(t.kind)) {
    if (t.charge > 0) {
      t.hurt += amount
      if (t.hurt >= 5) { t.charge = 0; t.hurt = 0; const points = gain(g, 300); fill(g, 10); g.fx.push({ type: 'counter', target: { ...t }, points }) }
    }
  }
  if (t.hp > 1e-6) { g.fx.push(t.kind === 'blindado' && !weak && amount < 1 ? { type: 'clank', target: { ...t } } : { type: 'hit', target: { ...t }, amount, weak }); return 0 }
  if (t.kind === 'gemelo') {
    const other = g.targets.find(o => o.id === t.twin && o.hp > 0 && o.down <= 0)
    if (other) { t.hp = .001; t.down = 1900; g.fx.push({ type: 'hit', target: { ...t }, amount, weak }); return 0 }
    // The second one takes the sleeping partner along.
    const asleep = g.targets.find(o => o.id === t.twin && o.down > 0); if (asleep) { asleep.hp = 0; asleep.down = 0; destroy(g, asleep, weapon, weak) }
  }
  t.hp = 0; return destroy(g, t, weapon, weak)
}

export function choose(g: Night, weapon: WeaponId) { if (g.owned.includes(weapon) && g.weapon !== weapon) { g.weapon = weapon; g.swap = 110 } }
export const canFire = (g: Night) => g.phase === 'play' && g.jam <= 0 && g.swap <= 0 && g.time >= g.ready[g.weapon]

/** Fires the current weapon at a point of the view. Holding the finger simply calls this every tick. */
export function fire(g: Night, x: number, y: number, view: View) {
  if (!canFire(g)) return false
  const id = g.weapon, w = WEAPONS[id]; g.ready[id] = g.time + w.cooldown * (g.dropT > 0 ? .4 : 1); g.stats.shots++
  for (const t of g.targets) place(g, t, view)
  const alive = g.targets.filter(t => t.hp > 0 && t.down <= 0 && t.d > 1), size = (t: Target) => t.radius / Math.max(t.d, 2)
  const off = (t: Target) => Math.hypot(t.x - x, t.y - y), touched = (t: Target, reach: number) => off(t) <= size(t) + reach
  const byAim = (a: Target, b: Target) => off(a) / (size(a) + .02) - off(b) / (size(b) + .02)
  let hits: Target[] = []
  if (id === 'laser') hits = alive.filter(t => Math.abs(t.x - x) <= size(t) + w.reach)
  else if (id === 'scatter' || id === 'paint' || id === 'cannon') hits = alive.filter(t => touched(t, w.reach))
  else if (id !== 'flower') hits = alive.filter(t => touched(t, w.reach)).sort(byAim).slice(0, 1)
  // Red speakers only complain when you aim at them: a wide blast next to one is not a mistake.
  const jam = hits.find(t => t.kind === 'acople' && touched(t, .02)); hits = hits.filter(t => t.kind !== 'acople')
  const chain: { x: number; y: number; d: number }[] = []
  if (id === 'boomerang' && hits.length) {
    let last = hits[0]
    for (let i = 0; i < 3; i++) { const next = alive.filter(t => !hits.includes(t) && t.kind !== 'acople' && Math.hypot(t.x - last.x, t.y - last.y) < .5).sort((a, b) => (Number(b.id === last.twin) - Number(a.id === last.twin)) || Math.hypot(a.x - last.x, a.y - last.y) - Math.hypot(b.x - last.x, b.y - last.y))[0]; if (!next) break; hits.push(next); last = next }
    chain.push(...hits.slice(1).map(t => ({ x: t.x, y: t.y, d: t.d })))
  }
  if (id === 'flower') { g.zones.push({ id: g.ids++, x, y, left: 2600, tick: 0 }); if (g.zones.length > 3) g.zones.shift() }
  // Nothing in the way: the shot reaches the set behind, and the set breaks too.
  const prop = hits.length || jam ? undefined : g.props.filter(p => p.hp > 0).map(p => ({ p, at: propAt(p, view) })).filter(({ p, at }) => (id === 'laser' ? Math.abs(at.x - x) : Math.hypot(at.x - x, at.y - y)) <= p.radius / p.d + w.reach * .3).sort((a, b) => Math.hypot(a.at.x - x, a.at.y - y) - Math.hypot(b.at.x - x, b.at.y - y))[0]?.p
  const first = [...hits].sort((a, b) => a.d - b.d)[0]
  g.fx.push({ type: 'shot', weapon: id, x, y, d: jam?.d ?? first?.d ?? prop?.d ?? 25, hit: hits.length > 0, chain })
  if (jam) { jam.hp = 0; g.jam = 1100; g.combo = 0; g.fx.push({ type: 'jam', target: { ...jam } }) }
  let points = 0, broken = 0
  for (const t of hits) {
    if (id === 'paint') t.painted = 3200
    if (id === 'cannon' && !isPart(t.kind)) t.d = Math.min(FAR, t.d + 5)
    if (id === 'yeppo') t.stunned = 700
    const got = strike(g, t, w.damage + (id === 'scatter' && t.d < 13 ? 1 : 0), id); if (got) { points += got; broken++ }
  }
  if (hits.length) g.stats.hits++
  if (broken > 1) { const extra = gain(g, 50 * broken * (broken - 1)); g.fx.push({ type: 'multi', count: broken, points: points + extra, x, y, d: first.d }) }
  if (prop) {
    prop.hp = Math.max(0, prop.hp - w.damage); if (!prop.hp && prop.kind === 'trampa') spring(g, prop)
    const got = prop.hp ? 0 : gain(g, 150); if (got) { g.stats.props++; fill(g, 4) } g.fx.push({ type: 'prop', prop: { ...prop }, points: got }) }
  else if (!hits.length && !jam && id !== 'flower') { g.combo = Math.max(0, g.combo - 3); g.fx.push({ type: 'miss' }) }
  return true
}

/** What hangs over the room comes down on everyone. Once per room, so it is worth waiting for a crowd. */
function spring(g: Night, prop: Prop) {
  g.fx.push({ type: 'trap', prop: { ...prop } }); let broken = 0, points = 0
  for (const t of [...g.targets]) if (t.kind === 'acople') t.hp = 0; else if (!harmless(t.kind)) { const got = strike(g, t, 6, null); if (got) { broken++; points += got } }
  if (broken > 1) { const extra = gain(g, 50 * broken * (broken - 1)); g.fx.push({ type: 'multi', count: broken, points: points + extra, x: 0, y: .1, d: 12 }) }
}
const EVENT_MS = 8000
function happen(g: Night) {
  const e = ROOMS[g.room].event
  if (g.event && (g.event.left -= TICK) <= 0) g.event = null
  if (g.eventDone || g.boss || g.wave !== e.wave || g.waveT < e.at) return
  g.eventDone = true; g.event = { id: e.id, left: EVENT_MS }; g.fx.push({ type: 'event', id: e.id })
  if (e.id === 'bucle') for (const t of g.targets) if (!harmless(t.kind) && t.down <= 0) t.d = Math.min(t.from, t.d + 9)
}

/** THE DROP: everything on screen takes a hit, and for five seconds you reload faster and score double. */
export function useDrop(g: Night) {
  if (g.phase !== 'play' || g.drop < DROP_FULL) return false
  g.drop = 0; g.dropT = 5000; g.jam = 0; g.fx.push({ type: 'drop' })
  for (const t of [...g.targets]) if (t.kind === 'acople') t.hp = 0; else if (!harmless(t.kind)) strike(g, t, isPart(t.kind) ? 8 : 5, null)
  return true
}

function hurt(g: Night, t: Target) {
  if (g.safe > 0 || g.dropT > 0) return
  g.lives--; g.roomHurt++; g.safe = 1100; g.combo = 0; g.fx.push({ type: 'hurt', target: { ...t } })
  if (g.lives <= 0) { g.phase = 'over'; g.phaseT = 0; g.fx.push({ type: 'over' }) }
}

function raiseBoss(g: Night, id: BossId) {
  const total = BOSSES[id].stages.flat().reduce((n, p) => n + p.hp, 0)
  // The trap goes up a little so as not to cover the boss's face.
  for (const p of g.props) if (p.kind === 'trampa') p.y += id === 'sol' ? 2.2 : .5
  g.boss = { id, stage: 0, phase: 'enter', t: 0, sway: 0, next: 3200, parts: 0, hp: total, maxHp: total }; g.fx.push({ type: 'boss' })
}
function raiseStage(g: Night) {
  const b = g.boss!
  for (const p of BOSSES[b.id].stages[b.stage]) { const t = spawn(g, p.kind, { u: 0, v: 0, d: BOSS_D }); t.hp = t.maxHp = p.hp; t.ox = p.x; t.oy = p.y; if (b.id === 'gramola' && p.kind === 'plato') t.radius = 1.4 }
}
function moveBoss(g: Night) {
  const b = g.boss!, spec = BOSSES[b.id]; b.t += TICK
  if (b.phase === 'enter') { if (b.t >= 2200) { b.phase = 'fight'; b.t = 0; raiseStage(g) } return }
  if (b.phase === 'dead') return
  b.sway = Math.sin(b.t / 1700) * .9
  const parts = g.targets.filter(t => isPart(t.kind) && t.hp > 0)
  b.hp = parts.reduce((n, t) => n + t.hp, 0) + spec.stages.slice(b.stage + 1).flat().reduce((n, p) => n + p.hp, 0)
  if (!parts.length) {
    b.stage++
    if (b.stage < spec.stages.length) { g.fx.push({ type: 'stage' }); raiseStage(g); b.next = 2400; return }
    b.phase = 'dead'; b.t = 0; b.hp = 0; for (const t of g.targets) if (!isPart(t.kind)) { t.hp = 0; g.fx.push({ type: 'break', target: { ...t }, points: 0, weak: false, weapon: null }) }
    g.queue = []; g.fx.push({ type: 'bossdead', points: gain(g, b.id === 'bucle' ? 3000 : 1500) }); return
  }
  for (const t of parts) if (t.charge > 0) { t.charge -= TICK; if (t.charge <= 0) { t.charge = 0; t.hurt = 0; hurt(g, t); if (g.phase !== 'play') return } }
  b.next -= TICK; if (b.next > 0) return
  b.next = spec.every * (1 - b.stage * .1)
  // Either it winds up a blow you can interrupt, or it throws records.
  if (random(g) < .5 && !parts.some(t => t.charge > 0)) { const t = parts[Math.floor(random(g) * parts.length)]; t.charge = 2600; t.hurt = 0; g.fx.push({ type: 'warn', target: { ...t } }) }
  else {
    const kind = spec.crew[Math.floor(random(g) * Math.min(spec.crew.length, 2 + b.stage))], n = kind === 'single' ? 6 : kind === 'gemelo' ? 2 : 3
    for (let i = 0; i < n; i++) g.queue.push({ at: g.waveT + 100 + i * (kind === 'single' ? 100 : kind === 'gemelo' ? 0 : 420), kind, twin: kind === 'gemelo' && i % 2 === 1 })
  }
}

function clearRoom(g: Night) {
  const bonus = g.lives * 150 + (g.roomHurt ? 0 : 500); g.score += bonus; g.roomScore += bonus
  const medal = ROOMS[g.room].medals.filter(m => g.roomScore >= m).length; g.medals[g.room] = medal
  const prize = ROOMS[g.room].prize ?? null, fresh = prize && !g.owned.includes(prize) ? prize : null
  if (fresh) g.owned.push(fresh)
  g.phase = g.room === ROOMS.length - 1 ? 'win' : 'clear'; g.phaseT = 0; g.targets = []; g.zones = []; g.boss = null; g.dropT = 0; g.jam = 0; g.event = null
  g.fx.push({ type: 'clear', medal, bonus, prize: fresh }); if (g.phase === 'win') g.fx.push({ type: 'win' })
}

export const INTRO_MS = 2000, CLEAR_MS = 4200
export function advance(g: Night, view: View) {
  g.phaseT += TICK
  if (g.phase === 'over' || g.phase === 'win') return
  g.time += TICK; g.safe = Math.max(0, g.safe - TICK); g.swap = Math.max(0, g.swap - TICK); g.jam = Math.max(0, g.jam - TICK); g.dropT = Math.max(0, g.dropT - TICK)
  if (g.phase === 'intro') { if (g.phaseT >= INTRO_MS) { g.phase = 'play'; g.phaseT = 0; g.fx.push({ type: 'wave', wave: 0, last: false }) } return }
  if (g.phase === 'clear') { if (g.phaseT >= CLEAR_MS) { const hurtBefore = g.roomHurt; g.room++; if (!hurtBefore) g.lives = Math.min(MAX_LIVES, g.lives + 1); enterRoom(g); const prize = ROOMS[g.room - 1].prize; if (prize) choose(g, prize) } return }

  g.waveT += TICK
  while (g.queue.length && g.queue[0].at <= g.waveT) spawnQueued(g, g.queue.shift()!)
  happen(g)
  if (g.boss) moveBoss(g)
  if (g.phase !== 'play') return
  const pace = (1.04 + g.room * .042) * (g.twists[g.room] === 'prisa' ? 1.15 : 1) * (g.event?.id === 'inundacion' ? .75 : g.event?.id === 'lluvia' || g.event?.id === 'apagon' ? .88 : 1)
  for (const t of [...g.targets]) {
    t.age += TICK; t.flash = Math.max(0, t.flash - TICK); t.painted = Math.max(0, t.painted - TICK); t.stunned = Math.max(0, t.stunned - TICK)
    if (t.down > 0) { t.down -= TICK; if (t.down <= 0) { t.down = 0; t.hp = 2; g.fx.push({ type: 'revive', target: { ...t } }) } place(g, t, view); continue }
    if (!isPart(t.kind) && t.kind !== 'dorado' && t.kind !== 'vida' && t.stunned <= 0) {
      const hover = t.kind === 'casete' && t.d <= 14 && t.hover < HOVER_MS
      if (hover) t.hover += TICK
      if (!hover) t.d -= ENEMIES[t.kind].speed * pace * (t.painted > 0 ? .4 : 1) * TICK / 1000
      else if ((t.shoot -= TICK) <= 0) { t.shoot = 3000; const k = 1 - t.d / FAR, u = t.u0 + (t.u1 - t.u0) * k, v = t.v0 + (t.v1 - t.v0) * k, n = spawn(g, 'aguja', { u, v, d: t.d }); n.u0 = (u - n.u1 * k) / (1 - k); n.v0 = (v - n.v1 * k) / (1 - k); g.fx.push({ type: 'needle', target: { ...t } }) }
    }
    place(g, t, view)
    if (t.hp > 0 && !isPart(t.kind) && t.d <= NEAR) { t.hp = 0; if (t.kind !== 'acople') { hurt(g, t); if (g.phase !== 'play') return } }
    if ((t.kind === 'dorado' || t.kind === 'vida') && t.age > 4600) t.hp = 0
  }
  for (const z of g.zones) {
    z.left -= TICK; z.tick -= TICK
    if (z.tick <= 0) { z.tick = 400; for (const t of [...g.targets]) if (t.kind !== 'acople' && t.hp > 0 && t.down <= 0 && Math.hypot(t.x - z.x, t.y - z.y) <= t.radius / Math.max(t.d, 2) + WEAPONS.flower.reach) strike(g, t, WEAPONS.flower.damage, 'flower') }
  }
  g.zones = g.zones.filter(z => z.left > 0); g.targets = g.targets.filter(t => t.hp > 0)
  if (g.queue.length || g.targets.some(t => !harmless(t.kind))) { g.phaseT = 0; return }
  if (g.boss) { if (g.boss.phase === 'dead' && g.boss.t >= 2600) clearRoom(g); return }
  if (g.phaseT < 700) return
  const waves = ROOMS[g.room].waves.length
  if (g.wave < waves - 1) { g.wave++; loadWave(g); g.phaseT = 0; g.fx.push({ type: 'wave', wave: g.wave, last: g.wave === waves - 1 }) }
  else if (ROOMS[g.room].boss) raiseBoss(g, ROOMS[g.room].boss!)
  else clearRoom(g)
}

// --- What this browser remembers ------------------------------------------
export type Progress = { best: number; room: number; won: boolean; rooms: number[]; medals: number[]; learned: boolean }
export const PROGRESS_KEY = 'danz-destruccion-noche-v1'
const whole = (v: unknown, max: number) => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= max ? v as number : 0
export function parseProgress(raw: string | null): Progress {
  let v: Partial<Progress> = {}; try { const p = JSON.parse(raw ?? '{}'); if (p && typeof p === 'object' && !Array.isArray(p)) v = p } catch { /* Start clean. */ }
  const list = (a: unknown, max: number) => ROOMS.map((_, i) => whole(Array.isArray(a) ? a[i] : 0, max))
  return { best: whole(v.best, 1e8), room: whole(v.room, ROOMS.length - 1), won: v.won === true, learned: v.learned === true, rooms: list(v.rooms, 1e8), medals: list(v.medals, 3) }
}
export function readProgress() { try { return parseProgress(localStorage.getItem(PROGRESS_KEY)) } catch { return parseProgress(null) } }
export function saveProgress(p: Progress) { try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)) } catch { /* Playing still works. */ } }
/** Called when a room is cleared: its own record and medal count from any start. */
export function recordRoom(p: Progress, g: Night): Progress {
  return { ...p, learned: true, room: Math.max(p.room, Math.min(ROOMS.length - 1, g.room + 1)), rooms: p.rooms.map((v, i) => i === g.room ? Math.max(v, g.roomScore) : v), medals: p.medals.map((v, i) => i === g.room ? Math.max(v, g.medals[i]) : v) }
}
/** Called at the end: the record of the night only counts from the first room. */
export function recordNight(p: Progress, g: Night): Progress { return { ...p, best: g.startRoom === 0 ? Math.max(p.best, g.score) : p.best, won: p.won || g.phase === 'win' } }
