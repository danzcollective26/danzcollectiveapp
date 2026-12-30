import { H, ROUTE, W, type Floor, type Item, type Level, type Mover } from './levels.ts'

/**
 * BUTANO · ARCADANZ. A climb-and-jump platformer in the spirit of the 1980s arcades, with its own cast,
 * screens and rules: home at dawn with no keys, up the front of the building while the gas man
 * delivers his cylinders the quick way. Pure and deterministic (seeded, fixed step), so it runs the
 * same in the browser and in Node tests.
 */
export const STEP = 1 / 120

/** Feel. Everything leans towards the player: a hit has to look like a hit. */
export const TUNING = {
  run: 98, accel: 1150, brake: 1700, air: 820,
  climb: 84,
  jump: 300, gravity: 1000, cut: 2300, fall: 1350, maxFall: 520,
  coyote: 0.1, buffer: 0.13, ladderGrab: 14,
  halfW: 5.5, height: 30,
  bounce: 392, stomp: 215,
  bigFall: 130, stun: 0.4,
  hearts: 3, invuln: 2.1, knock: 0.32,
  water: 6.5, waterSpeed: 1.28,
  hornsNeed: 4, hornsRadius: 150,
  /** Seconds a full SUEÑO bar lasts. */
  awake: 95,
  bombona: 9, roll: 80, slipper: 1.25, potWarn: 0.6, potBack: 8,
  comboWindow: 5,
  /** Jumps that pay on each floor, so waiting below never beats climbing; and how long anything may roll about. */
  paidJumps: 3, rollLife: 30, hear: 120,
  wetAccel: 420, wetBrake: 260, beam: 72, beamOn: 0.4, beamWarn: 0.16,
  /** Chutes drag you down; a printed slab lasts this much of its cycle; a loose plank holds this long and takes this long to be put back. */
  chute: 52, /** Share of that drag you keep in the air: hopping up a slide is quicker, not free. */ slide: 0.5, print: 0.66, printWarn: 0.14, plank: 0.75, plankBack: 2.6, video: 500,
  /** After letting go of a ladder with a jump, how long before one catches you again. */
  loose: 0.34,
  /** The pigeon in person: how many times she has to be stepped on, how fast she comes and how much faster each time. */
  duel: 3, charge: 135, chargeMore: 32,
} as const

export type Input = { left: boolean; right: boolean; up: boolean; down: boolean; jump: boolean; jumpPressed: boolean; hornsPressed: boolean }
export const NO_INPUT: Input = { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, hornsPressed: false }

export type HazardKind = 'bombona' | 'loca' | 'zapatilla' | 'paloma' | 'gato'
export type Hazard = {
  id: number; kind: HazardKind; x: number; y: number; vx: number; vy: number; r: number; dir: -1 | 1
  floor: number | null; mode: 'roll' | 'air' | 'ladder' | 'throw' | 'walk' | 'away'; ladder: number | null
  /** Ladder a cylinder has decided to take: while set, it hisses and flashes. */
  pending: number | null; seen: number[]
  spin: number; clock: number; age: number; jumped: number; x0: number; x1: number; sx: number; sy: number; dead: boolean
}
export type PotState = { state: 'quieta' | 'tiembla' | 'cae' | 'rota'; clock: number; y: number; vy: number }
export type Player = {
  x: number; y: number; vx: number; vy: number; facing: -1 | 1
  floor: number | null; mover: number | null; ladder: number | null
  coyote: number; buffer: number; jumpId: number; jumping: boolean; bouncing: boolean; cleared: number; peak: number
  invuln: number; knock: number; stun: number; water: number; horns: number; stride: number; still: number; landed: number
  /** Drag taken along from a slide, and whether UP is still held from the last door. */
  slide: number; upLock: boolean
  /** Seconds left without being caught by a ladder. */
  loose: number
}
/** The last fight. She waits aloft, comes down, struts, crouches, charges and sees stars against the edge. */
export type Duel = { mode: 'espera' | 'vuela' | 'baja' | 'anda' | 'aviso' | 'carga' | 'mareo' | 'fuera'; x: number; y: number; dir: -1 | 1; clock: number; left: number; /** Eggs still to drop; below zero, down on the roof, she has a second charge ready against the edge. */ eggs: number }
export type GameEvent =
  | { type: 'beat'; beat: number } | { type: 'windup' } | { type: 'throw'; kind: HazardKind; x: number; y: number }
  | { type: 'jump' } | { type: 'land'; hard: boolean } | { type: 'step' } | { type: 'climb' }
  | { type: 'bounce'; id: number; x: number; y: number; torn: boolean } | { type: 'score'; points: number; x: number; y: number; label: string }
  | { type: 'hit'; by: string } | { type: 'over' } | { type: 'item'; kind: string; left: number; x: number; y: number } | { type: 'unlock' }
  | { type: 'water'; x: number; y: number } | { type: 'horns'; x: number; y: number } | { type: 'smash'; x: number; y: number; kind: string }
  | { type: 'hiss'; id: number } | { type: 'clank'; x: number; y: number } | { type: 'pot'; x: number; y: number; state: 'tiembla' | 'rota' }
  | { type: 'door'; x: number; y: number; exit: boolean } | { type: 'warn'; kind: 'boca' | 'camara' | 'láser' | 'impresa' | 'paloma' }
  | { type: 'boss'; state: 'reto' | 'llega' | 'baja' | 'carga' | 'choca' | 'pisada'; x: number; y: number; left: number } | { type: 'empty' } | { type: 'crack'; id: number; x: number; y: number; state: 'cruje' | 'cae' } | { type: 'photo'; x: number; y: number }
  | { type: 'stomp'; x: number; y: number } | { type: 'yawn' } | { type: 'clear'; stars: number; bonus: number; /** What Alpi keeps for the footage. */ bill: number } | { type: 'level'; level: Level; loop: number }
export type Phase = 'intro' | 'play' | 'clear' | 'over'
export type Game = {
  route: Level[]; stage: number; level: Level; loop: number; seed: number; duel: Duel | null; bill: number
  time: number; phase: Phase; phaseAt: number; levelTime: number
  score: number; hearts: number; sleep: number; hits: number; hitBy: string; paid: number[]; horns: number; combo: number; comboAt: number
  player: Player; hazards: Hazard[]; pots: PotState[]; bouncers: { uses: number; squash: number }[]; planks: number[]; photoAt: number; doorAt: number; items: boolean[]; fountain: boolean
  nextId: number; beat: number; beatClock: number; wait: number; windup: boolean; pose: number; bossX: number; throws: number
  stars: number[]; cleared: number; events: GameEvent[]
}

/** mulberry32. */
export function random(state: number): [number, number] {
  const next = (state + 0x6d2b79f5) | 0
  let t = next
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next]
}
/**
 * Each decision has its own dice, thrown from what it is about and not from when it is asked: two people
 * playing the same deal at a different pace still get the same cylinders down the same ladders.
 */
const dice = (g: Game, ...about: number[]) => {
  let h = g.seed ^ 0x9e3779b9
  for (const n of [g.loop, g.stage, ...about]) { h = Math.imul(h ^ (n + 0x7f4a7c15), 0x85ebca6b); h ^= h >>> 13 }
  return random(h | 0)[0]
}
export const daySeed = (d: Date) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()

export const surface = (f: Floor, x: number) => f.y0 + (f.y1 - f.y0) * (Math.min(f.x1, Math.max(f.x0, x)) - f.x0) / (f.x1 - f.x0)
export const moverAt = (level: Level, id: number, time: number) => {
  const m = level.movers[id], a = (time / m.period) * Math.PI * 2 + m.phase, s = Math.sin(a)
  return { x: m.x + m.ax * s, y: m.y + m.ay * (m.kind === 'bobina' ? Math.cos(a) : s), w: m.w }
}
/** A printed slab: how much of it is there, and whether it is about to melt. */
export function printAt(m: Mover, time: number): { on: boolean; warn: boolean; grown: number } {
  const u = (((time / m.period + m.phase) % 1) + 1) % 1
  return { on: u < TUNING.print, warn: u >= TUNING.print - TUNING.printWarn && u < TUNING.print, grown: Math.min(1, u / 0.1) }
}
const holds = (g: Game, id: number) => { const m = g.level.movers[id]; return m.kind === 'impresa' ? printAt(m, g.levelTime).on : m.kind === 'tabla' ? g.planks[id] >= 0 : true }
export const swayAt = (level: Level, time: number) => level.sway ? Math.sin((time / level.sway.period) * Math.PI * 2) : 0
/** Pixels a second a floor moves whoever stands on it: belts, chutes and buildings that have had a few. */
const drag = (g: Game, f: Floor | null) => (f?.belt ?? 0) + (f?.chute ? Math.sign(f.y1 - f.y0) * TUNING.chute : 0) + swayAt(g.level, g.levelTime) * (g.level.sway?.push ?? 0)
/** The floor that carries on where another one ends, at the same height. */
const joined = (level: Level, from: number, x: number, y: number) => level.floors.find(f => f.id !== from && x >= f.x0 - 4 && x <= f.x1 + 4 && Math.abs(surface(f, x) - y) < 7)
/** The foot of a chute that stands on another floor: walk into it and up you go. */
function footOf(level: Level, floor: number, x0: number, x1: number) {
  return level.floors.find(f => { if (!f.chute || f.id === floor) return false; const right = f.y1 > f.y0, foot = right ? f.x1 : f.x0, y = right ? f.y1 : f.y0; return Math.abs(surface(level.floors[floor], foot) - y) < 5 && (right ? x0 >= foot && x1 < foot : x0 <= foot && x1 > foot) })
}
export const bouncerY = (level: Level, id: number) => { const b = level.bouncers[id]; return surface(level.floors[b.floor], b.x) - b.lift }
export const multiplier = (combo: number) => Math.min(5, 1 + Math.floor(combo / 3))
/** What a locked door asks for: keys, or the cables that bring the lights back. */
export const isKey = (it: Item) => it.kind === 'llave' || it.kind === 'cable'
export const keysLeft = (g: Game) => g.level.goal.needsKeys ? g.level.items.filter((it, i) => isKey(it) && !g.items[i]).length : 0
/** She is down on the roof, or on her way: nobody else throws and the jaws up there keep still. */
export const dueling = (g: Game) => g.duel !== null && g.duel.mode !== 'espera'
/** The door asks for the keys and, on the last roof, for the pigeon too. */
export const doorShut = (g: Game) => g.level.goal.needsKeys && (keysLeft(g) > 0 || (g.duel !== null && g.duel.left > 0))
/** Whether a laser, a camera or a door that bites is at work right now. */
export const beamNow = (g: Game, id: number, time = g.levelTime): 'on' | 'aviso' | 'off' => dueling(g) && g.level.beams![id].floor === g.level.goal.floor ? 'off' : beamAt(g.level, id, time).state
/** How hard the screen pushes: the vuelta plus whatever the career asks for. */
export const heat = (g: Game) => g.loop + (g.level.heat ?? 0)
export function beamAt(level: Level, id: number, time: number): { state: 'on' | 'aviso' | 'off'; until: number } {
  const b = level.beams![id], u = (((time / b.period + b.phase) % 1) + 1) % 1, warn = 1 - TUNING.beamWarn
  return { state: u < TUNING.beamOn ? 'on' : u > warn ? 'aviso' : 'off', until: u < TUNING.beamOn ? 0 : (1 - u) * b.period }
}

export function difficulty(loop: number) {
  const l = Math.min(loop, 6)
  return { bpm: Math.min(142, 108 + 6 * l), speed: 1 + 0.09 * l, sooner: Math.min(2, Math.ceil(l / 2)), ladder: Math.min(0.5, 0.2 + 0.07 * l), wild: l === 0 ? 0 : Math.min(0.4, 0.12 + 0.07 * l) }
}

function freshPlayer(level: Level): Player {
  const y = surface(level.floors[level.start.floor], level.start.x)
  return { x: level.start.x, y, vx: 0, vy: 0, facing: 1, floor: level.start.floor, mover: null, ladder: null, coyote: 0, buffer: 0, jumpId: 0, jumping: false, bouncing: false, cleared: 0, peak: y, invuln: 0, knock: 0, stun: 0, water: 0, horns: 0, stride: 0, still: 0, landed: 9, slide: 0, upLock: false, loose: 0 }
}
const blank = (g: Game, h: Partial<Hazard> & Pick<Hazard, 'kind' | 'x' | 'y' | 'r'>): Hazard => ({ id: g.nextId++, vx: 0, vy: 0, dir: 1, floor: null, mode: 'roll', ladder: null, pending: null, seen: [], spin: 0, clock: 0, age: 0, jumped: 0, x0: 0, x1: W, sx: 0, sy: 0, dead: false, ...h })

function loadLevel(g: Game, stage: number) {
  g.stage = stage; g.level = g.route[stage]; const level = g.level
  g.player = freshPlayer(level); g.hazards = []; g.pots = level.pots.map(q => ({ state: 'quieta', clock: 0, y: surface(level.floors[q.floor], q.x) - q.lift, vy: 0 }))
  g.bouncers = level.bouncers.map(b => ({ uses: b.uses, squash: 0 })); g.items = level.items.map(() => false); g.planks = level.movers.map(() => 0); g.photoAt = -9; g.doorAt = -9; g.fountain = true
  g.nextId = 1; g.bill = 0; g.duel = level.duel ? { mode: 'espera', x: level.boss.x, y: 80, dir: 1, clock: 0, left: TUNING.duel, eggs: 0 } : null
  g.sleep = 1; g.hits = 0; g.hitBy = ''; g.paid = level.floors.map(() => 0); g.levelTime = 0; g.wait = level.calm ?? 3; g.windup = false; g.pose = 0; g.bossX = level.boss.x; g.throws = 0; g.combo = 0
  for (const w of level.walkers) {
    if ((w.fromLoop ?? 0) > g.loop) continue
    const x = (w.x0 + w.x1) / 2
    g.hazards.push(blank(g, { kind: w.kind, x, y: surface(level.floors[w.floor], x), r: 8, floor: w.floor, mode: 'walk', x0: w.x0, x1: w.x1, dir: dice(g, 1, g.nextId) < 0.5 ? -1 : 1 }))
  }
  g.phase = 'intro'; g.phaseAt = g.time
}

export function createGame(seed = 1, stage = 0, loop = 0, route: Level[] = ROUTE): Game {
  const g: Game = {
    route, stage, level: route[stage], loop, seed: seed >>> 0, duel: null, bill: 0, time: 0, phase: 'intro', phaseAt: 0, levelTime: 0,
    score: 0, hearts: route[stage].lives ?? TUNING.hearts, sleep: 1, hits: 0, hitBy: '', paid: [], horns: 0, combo: 0, comboAt: -99,
    player: freshPlayer(route[stage]), hazards: [], pots: [], bouncers: [], planks: [], photoAt: -9, doorAt: -9, items: [], fountain: true,
    nextId: 1, beat: 0, beatClock: 0, wait: 3, windup: false, pose: 0, bossX: 0, throws: 0, stars: [], cleared: 0, events: [],
  }
  loadLevel(g, stage)
  return g
}

const score = (g: Game, points: number, x: number, y: number, label = `+${points}`) => { g.score += points; g.events.push({ type: 'score', points, x, y, label }) }
function charge(g: Game, n = 1) { g.horns = Math.min(TUNING.hornsNeed, g.horns + n) }

function hurt(g: Game, by: string, fromX: number) {
  const p = g.player
  if (p.invuln > 0 || p.water > 0 || g.phase !== 'play') return
  g.hearts--; g.hits++; g.hitBy = by; g.combo = 0; p.cleared = 0; p.slide = 0
  p.invuln = TUNING.invuln
  g.events.push({ type: 'hit', by })
  if (p.ladder === null) { p.knock = TUNING.knock; p.vx = (p.x >= fromX ? 1 : -1) * 90; p.vy = -170; p.floor = null; p.mover = null; p.jumping = false; p.bouncing = true; p.peak = p.y }
  if (g.hearts <= 0) { g.phase = 'over'; g.phaseAt = g.time; g.events.push({ type: 'over' }) }
}

type Ground = { y: number; floor?: number; mover?: number; bouncer?: number }
/** The first surface a falling point meets between two steps. Floors are one-way: you rise through them. */
function groundBetween(g: Game, x: number, from: number, to: number, reach: number, withPads: boolean): Ground | null {
  let best: Ground | null = null
  const take = (c: Ground) => { if (from <= c.y + 1.6 && to >= c.y && (!best || c.y < best.y)) best = c }
  for (const f of g.level.floors) if (x >= f.x0 - reach && x <= f.x1 + reach) take({ y: surface(f, x), floor: f.id })
  if (withPads) {
    for (const m of g.level.movers) { if (!holds(g, m.id)) continue; const at = moverAt(g.level, m.id, g.levelTime); if (Math.abs(x - at.x) <= at.w / 2 + reach) take({ y: at.y, mover: m.id }) }
    for (const b of g.level.bouncers) if (g.bouncers[b.id].uses > 0 && Math.abs(x - b.x) <= b.w / 2 + 2) take({ y: bouncerY(g.level, b.id), bouncer: b.id })
  }
  return best
}

function takeOff(g: Game) {
  const p = g.player, from = p.floor !== null ? g.level.floors[p.floor] : null
  p.slide = from?.chute ? Math.sign(from.y1 - from.y0) * TUNING.chute * TUNING.slide : 0
  p.buffer = 0; p.coyote = 0; p.floor = null; p.mover = null; p.ladder = null; p.vy = -TUNING.jump; p.jumping = true; p.bouncing = false; p.jumpId++; p.cleared = 0; p.peak = p.y
  g.events.push({ type: 'jump' })
}

function settleJump(g: Game) {
  const p = g.player
  if (!p.cleared) return
  if (g.time - g.comboAt > TUNING.comboWindow) g.combo = 0
  g.combo++; g.comboAt = g.time
  const n = p.cleared, m = multiplier(g.combo), points = (n >= 3 ? 500 : n === 2 ? 300 : 100) * m
  if (p.floor === null || g.paid[p.floor]++ < TUNING.paidJumps) score(g, points, p.x, p.y - 46, `${n > 1 ? `${n} DE GOLPE ` : ''}+${points}`)
  charge(g, n); p.cleared = 0
}

function stepPlayer(g: Game, input: Input, dt: number) {
  const p = g.player, level = g.level, t = TUNING
  if (!input.up) p.upLock = false
  p.loose = Math.max(0, p.loose - dt)
  // A jump asked for while dizzy is kept, not lost.
  p.buffer = input.jumpPressed ? t.buffer : p.stun > 0 ? p.buffer : Math.max(0, p.buffer - dt)
  p.invuln = Math.max(0, p.invuln - dt); p.knock = Math.max(0, p.knock - dt); p.stun = Math.max(0, p.stun - dt)
  p.water = Math.max(0, p.water - dt); p.horns = Math.max(0, p.horns - dt); p.landed += dt
  const locked = p.knock > 0 || p.stun > 0
  const want = locked ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0)
  const top = t.run * (p.water > 0 ? t.waterSpeed : 1)

  if (p.ladder !== null) {
    const l = level.ladders[p.ladder], low = surface(level.floors[l.lower], l.x), high = surface(level.floors[l.upper], l.x)
    const v = (input.down ? 1 : 0) - (input.up ? 1 : 0)
    p.x += (l.x - p.x) * Math.min(1, dt * 18)
    // Let go with a jump, towards wherever the thumb points.
    if (want && !input.up && !input.down && low - p.y < 10) { p.y = low; p.ladder = null; p.floor = l.lower; p.peak = p.y; return }
    if (p.buffer > 0) { if (want) p.facing = want > 0 ? 1 : -1; takeOff(g); p.loose = t.loose; p.vy *= 0.72; p.vx = want * top; return }
    if (v) {
      p.y += v * t.climb * (p.water > 0 ? 1.2 : 1) * dt
      const before = Math.floor(p.stride * 5); p.stride += dt; if (Math.floor(p.stride * 5) !== before) g.events.push({ type: 'climb' })
    }
    const limit = l.broken ? low - (low - high) * 0.45 : high
    if (p.y <= limit) { p.y = limit; if (!l.broken) { p.ladder = null; p.floor = l.upper; p.peak = p.y; p.landed = 9 } }
    if (p.y >= low) { p.y = low; p.ladder = null; p.floor = l.lower; p.peak = p.y }
    p.vx = 0; p.vy = 0
    return
  }

  const grounded = p.floor !== null || p.mover !== null
  if (!locked && input.up && !p.upLock && p.buffer <= 0 && p.floor !== null && g.time - g.doorAt > 0.6) {
    const door = level.doors?.find(q => q.floor === p.floor && Math.abs(q.x - p.x) < 12)
    if (door) { const out = level.doors![door.to]; g.doorAt = g.time; p.upLock = true; g.events.push({ type: 'door', x: p.x, y: p.y, exit: false }); p.x = out.x; p.floor = out.floor; p.y = p.peak = surface(level.floors[out.floor], out.x); p.vx = 0; p.invuln = Math.max(p.invuln, 0.5); g.events.push({ type: 'door', x: p.x, y: p.y, exit: true }); return }
  }
  // Ladders are magnetic: near enough and pushing up or down is enough, also from a jump.
  if (!locked && (input.up || input.down) && p.loose <= 0 && !(grounded && p.buffer > 0) && !(input.jump && p.vy < 0)) {
    const l = level.ladders.find(l => {
      if (Math.abs(l.x - p.x) > t.ladderGrab) return false
      const low = surface(level.floors[l.lower], l.x), high = surface(level.floors[l.upper], l.x)
      if (p.floor !== null) return input.up ? l.lower === p.floor : l.upper === p.floor && !l.broken
      return !grounded && input.up && p.y < low - 6 && p.y > (l.broken ? low - (low - high) * 0.45 : high) + 6
    })
    if (l) { settleJump(g); p.ladder = l.id; p.floor = null; p.mover = null; p.jumping = false; p.bouncing = false; p.slide = 0; p.vx = 0; p.vy = 0; p.y += input.up ? -0.6 : 0.6; return }
  }

  if (want) p.facing = want > 0 ? 1 : -1
  const ground = p.floor !== null ? level.floors[p.floor] : null
  const goal = want * top, rate = grounded ? ground?.wet && p.water <= 0 ? (want ? t.wetAccel : t.wetBrake) : want ? t.accel : t.brake : t.air
  if (p.knock <= 0) p.vx += Math.max(-rate * dt, Math.min(rate * dt, goal - p.vx))
  p.still = want || !grounded ? 0 : p.still + dt

  if (grounded) {
    p.coyote = t.coyote; p.jumping = false; p.bouncing = false
    let y: number, x0: number, x1: number
    if (p.mover !== null && !holds(g, p.mover)) { p.floor = null; p.mover = null; p.vy = 0; p.peak = p.y; return }
    if (p.mover !== null && level.movers[p.mover].kind === 'tabla' && g.planks[p.mover] === 0) { g.planks[p.mover] = 1e-6; g.events.push({ type: 'crack', id: p.mover, x: p.x, y: p.y, state: 'cruje' }) }
    if (p.mover !== null) {
      const before = moverAt(level, p.mover, g.levelTime - dt), at = moverAt(level, p.mover, g.levelTime)
      p.x += at.x - before.x; y = at.y; x0 = at.x - at.w / 2; x1 = at.x + at.w / 2
    } else { const f = level.floors[p.floor!]; y = surface(f, p.x); x0 = f.x0; x1 = f.x1 }
    if (p.buffer > 0 && !locked) { p.y = y; takeOff(g); return }
    const was = p.x
    p.x = Math.max(6, Math.min(W - 6, p.x + (p.vx + drag(g, ground)) * dt))
    if (Math.abs(p.vx) > 8) { const before = Math.floor(p.stride * 5.2); p.stride += dt * Math.abs(p.vx) / t.run; if (Math.floor(p.stride * 5.2) !== before) g.events.push({ type: 'step' }) }
    if (p.floor !== null) {
      const off = p.x < x0 || p.x > x1, next = off ? joined(level, p.floor, p.x, p.y) : want && !input.down ? footOf(level, p.floor, was, p.x) : undefined
      if (next) { p.floor = next.id; p.y = surface(next, p.x); return }
    }
    if (p.x < x0 - 3 || p.x > x1 + 3) { p.floor = null; p.mover = null; p.vy = 0; p.peak = p.y }
    else p.y = p.mover !== null ? y : surface(level.floors[p.floor!], p.x)
    return
  }

  if (p.coyote > 0 && !p.jumping && !p.bouncing && p.buffer > 0 && !locked) { takeOff(g); return }
  p.coyote = Math.max(0, p.coyote - dt)
  const g0 = (p.vy >= 0 ? t.fall : p.jumping && !input.jump ? t.cut : t.gravity) * (level.float ?? 1)
  const from = p.y
  p.vy = Math.min(t.maxFall, p.vy + g0 * dt)
  p.x = Math.max(6, Math.min(W - 6, p.x + (p.vx + p.slide) * dt)); p.y += p.vy * dt
  p.peak = Math.min(p.peak, p.y)
  if (p.vy <= 0) return
  const hit = groundBetween(g, p.x, from, p.y, 3, true)
  if (!hit) { if (p.y > H + 60) { p.y = 0; p.vy = 0 } return }
  p.y = hit.y; p.slide = 0
  if (hit.bouncer !== undefined) {
    const b = g.bouncers[hit.bouncer]; b.uses--; b.squash = 1
    p.vy = -t.bounce; p.jumping = false; p.bouncing = true; p.peak = p.y; p.jumpId++
    g.events.push({ type: 'bounce', id: hit.bouncer, x: p.x, y: p.y, torn: b.uses <= 0 })
    return
  }
  const height = hit.y - p.peak
  p.vy = 0; p.jumping = false; p.bouncing = false; p.landed = 0; p.coyote = t.coyote
  if (hit.floor !== undefined) p.floor = hit.floor; else p.mover = hit.mover!
  const hard = height > t.bigFall && !level.float
  if (hard && p.water <= 0) p.stun = t.stun
  g.events.push({ type: 'land', hard })
  settleJump(g); p.peak = p.y
}

function launch(g: Game) {
  const level = g.level, d = difficulty(heat(g)), p = g.player, b = level.boss
  g.throws++
  if (level.helper && g.throws % 2 === 0) {
    const q = level.helper, f = level.floors[q.floor], dir = g.throws % 4 ? 1 : -1
    g.hazards.push(blank(g, { kind: 'bombona', x: q.x + dir * 20, y: surface(f, q.x) - TUNING.bombona, r: TUNING.bombona, floor: f.id, dir }))
    g.events.push({ type: 'throw', kind: 'bombona', x: q.x, y: surface(f, q.x) - 20 })
    return
  }
  if (b.throws === 'zapatilla') {
    // Aimed at where you are now, a touch ahead if you are running: keep moving and it misses.
    const x = Math.max(14, Math.min(W - 14, p.x + Math.sign(p.vx) * 14)), y = p.y
    g.hazards.push(blank(g, { kind: 'zapatilla', x: g.bossX, y: 62, sx: g.bossX, sy: 62, x0: x, x1: y, r: 8, mode: 'throw' }))
    g.events.push({ type: 'throw', kind: 'zapatilla', x: g.bossX, y: 62 })
    return
  }
  const f = level.floors[b.floor], wild = b.throws === 'loca' || (g.throws > 2 && dice(g, 2, g.throws) < d.wild)
  const kind = wild ? 'loca' : 'bombona'
  // On the roof he drops them to either side; from the second vuelta, to both at once.
  const dirs: (-1 | 1)[] = b.throws !== 'loca' ? [f.roll === -1 ? -1 : 1] : heat(g) >= (level.heat ? 3 : 1) && g.throws % 2 === 0 ? [-1, 1] : [dice(g, 3, g.throws) < 0.5 ? -1 : 1]
  for (const dir of dirs) {
    const x = b.x + dir * 20
    g.hazards.push(blank(g, { kind, x, y: surface(f, x) - TUNING.bombona, r: TUNING.bombona, floor: f.id, dir, clock: 0.4 }))
  }
  g.events.push({ type: 'throw', kind, x: b.x, y: surface(f, b.x) - 20 })
}

function stepBoss(g: Game, dt: number) {
  const d = difficulty(heat(g)), len = 60 / d.bpm
  g.beatClock += dt; g.pose = Math.max(0, g.pose - dt)
  const b = g.level.boss
  if (b.spots.length > 1 && !dueling(g)) { const to = b.spots[Math.floor(g.beat / 8) % b.spots.length]; g.bossX += Math.max(-70 * dt, Math.min(70 * dt, to - g.bossX)) }
  while (g.beatClock >= len) {
    g.beatClock -= len; g.events.push({ type: 'beat', beat: g.beat++ })
    if (g.phase !== 'play' || dueling(g)) continue
    if (g.wait > 0) { g.wait--; continue }
    if (g.windup) { g.windup = false; g.pose = 0.35; launch(g); g.wait = Math.max(1, b.every - 2 - d.sooner) }
    else if (g.hazards.filter(h => h.mode !== 'walk').length < 9) { g.windup = true; g.events.push({ type: 'windup' }) }
  }
}

function rollOn(g: Game, h: Hazard, floor: number) { const f = g.level.floors[floor]; h.floor = floor; h.y = surface(f, h.x) - h.r; h.vy = 0; h.mode = 'roll'; h.seen = []; if (f.roll) h.dir = f.roll }

function stepHazard(g: Game, h: Hazard, dt: number) {
  const level = g.level, d = difficulty(heat(g)), p = g.player
  h.clock -= dt; h.age += dt
  if (h.mode === 'away') { h.x += h.vx * dt; h.y += h.vy * dt; h.vy -= 120 * dt; if (h.y < -30 || h.x < -30 || h.x > W + 30) h.dead = true; return }
  if (h.kind === 'zapatilla') {
    const u = Math.min(1, h.spin += dt / TUNING.slipper), tx = h.x0, ty = h.x1 - 6
    h.x = h.sx + (tx - h.sx) * u; h.y = h.sy + (ty - h.sy) * u - 4 * 46 * u * (1 - u)
    if (u >= 1) { h.dead = true; g.events.push({ type: 'smash', x: tx, y: ty, kind: 'zapatilla' }) }
    return
  }
  if (h.mode === 'walk') {
    // Pigeons strut and pause; the cat patrols faster and never stops for you.
    const speed = (h.kind === 'gato' ? 44 : 24) * d.speed
    if (h.kind === 'paloma' && h.clock <= 0) h.clock = 2.2
    const moving = h.kind === 'gato' || h.clock > 0.7
    if (moving) { h.x += h.dir * speed * dt; h.spin += dt }
    if (h.x < h.x0) { h.x = h.x0; h.dir = 1 } else if (h.x > h.x1) { h.x = h.x1; h.dir = -1 }
    h.y = surface(level.floors[h.floor!], h.x)
    return
  }
  if (h.age > TUNING.rollLife) { h.dead = true; g.events.push({ type: 'smash', x: h.x, y: h.y, kind: h.kind }); return }
  const speed = TUNING.roll * d.speed * (h.kind === 'loca' ? 0.92 : 1) * (h.floor !== null && level.floors[h.floor].chute ? 1.15 : 1)
  if (h.mode === 'ladder') {
    const l = level.ladders[h.ladder!]
    h.y += 96 * d.speed * dt; h.spin += dt * 3
    if (h.y + h.r >= surface(level.floors[l.lower], h.x)) { rollOn(g, h, l.lower); h.seen = [l.id]; h.ladder = null; g.events.push({ type: 'clank', x: h.x, y: h.y }) }
    return
  }
  if (h.mode === 'air') {
    const from = h.y + h.r
    h.vy = Math.min(420, h.vy + 900 * (level.float ?? 1) * dt); h.x += h.vx * dt; h.y += h.vy * dt; h.spin += h.dir * dt * 7
    if (h.vy > 0) { const hit = groundBetween(g, h.x, from, h.y + h.r, 0, false); if (hit?.floor !== undefined) { const hard = h.vy > 200; rollOn(g, h, hit.floor); if (hard) g.events.push({ type: 'clank', x: h.x, y: h.y }) } }
    if (h.x < -20 || h.x > W + 20 || h.y > H + 30) h.dead = true
    return
  }
  const f = level.floors[h.floor!]
  h.vx = h.dir * speed; h.x += h.vx * dt; h.spin += h.vx * dt / h.r
  if (h.kind === 'bombona' && h.pending === null) for (const l of level.ladders) {
    if (l.upper !== f.id || h.seen.includes(l.id)) continue
    const ahead = (l.x - h.x) * h.dir
    if (ahead < 0 || ahead > 44) continue
    h.seen.push(l.id)
    // Never down a ladder the player is already on: that would be a hit with no way out.
    if (p.ladder !== l.id && dice(g, 4, h.id, l.id) < d.ladder) { h.pending = l.id; g.events.push({ type: 'hiss', id: h.id }) }
    break
  }
  if (h.pending !== null && (level.ladders[h.pending].x - h.x) * h.dir <= 0) {
    const l = level.ladders[h.pending]; h.pending = null
    if (p.ladder !== l.id) { h.x = l.x; h.mode = 'ladder'; h.ladder = l.id; h.floor = null; return }
  }
  if (h.x < -14 || h.x > W + 14) { h.dead = true; return }
  if (h.x < f.x0 || h.x > f.x1) { const next = joined(level, f.id, h.x, h.y + h.r); if (next) { rollOn(g, h, next.id); return } }
  if (h.x < f.x0 || h.x > f.x1) { h.mode = 'air'; h.floor = null; h.vy = 0; h.vx = h.dir * speed * 0.55; return }
  h.y = surface(f, h.x) - h.r
  if (h.kind === 'loca' && h.clock <= 0) { h.clock = 0.95; h.mode = 'air'; h.floor = null; h.vy = -205 * Math.sqrt(level.float ?? 1); h.vx = h.dir * speed }
}

/** Loose planks: they creak, they go, and Bau puts them back. */
function stepPlanks(g: Game, dt: number) {
  for (const m of g.level.movers) {
    if (m.kind !== 'tabla' || g.planks[m.id] === 0) continue
    const before = g.planks[m.id]; let now = before + dt
    if (before < 0 && now >= 0) now = 0
    else if (now >= TUNING.plank) { now = -TUNING.plankBack; g.events.push({ type: 'crack', id: m.id, x: m.x, y: m.y, state: 'cae' }) }
    g.planks[m.id] = now
  }
}

function stepPots(g: Game, dt: number) {
  const p = g.player
  g.level.pots.forEach((pot, i) => {
    const s = g.pots[i], ground = surface(g.level.floors[pot.floor], pot.x)
    s.clock -= dt
    if (s.state === 'quieta') { s.y = ground - pot.lift; if (p.floor === pot.floor && Math.abs(p.x - pot.x) < 34 && g.phase === 'play') { s.state = 'tiembla'; s.clock = TUNING.potWarn; g.events.push({ type: 'pot', x: pot.x, y: s.y, state: 'tiembla' }) } }
    else if (s.state === 'tiembla') { if (s.clock <= 0) { s.state = 'cae'; s.vy = 20 } }
    else if (s.state === 'cae') { s.vy += 900 * dt; s.y += s.vy * dt; if (s.y >= ground - 5) { s.state = 'rota'; s.clock = TUNING.potBack; g.events.push({ type: 'pot', x: pot.x, y: ground, state: 'rota' }) } else if (touches(p, pot.x, s.y, 7)) { hurt(g, 'maceta', pot.x); s.state = 'rota'; s.clock = TUNING.potBack; g.events.push({ type: 'pot', x: pot.x, y: s.y, state: 'rota' }) } }
    else if (s.clock <= 0) { s.state = 'quieta' }
  })
}

/** Whatever is about to bite, shoot or melt close by says so out loud, once. */
function warnings(g: Game, dt: number) {
  const p = g.player, near = (x: number, y: number) => Math.hypot(x - p.x, y - p.y) < TUNING.hear, now = g.levelTime
  for (const b of g.level.beams ?? []) if (near(b.x, surface(g.level.floors[b.floor], b.x)) && beamNow(g, b.id, now) === 'aviso' && beamNow(g, b.id, now - dt) !== 'aviso') g.events.push({ type: 'warn', kind: b.kind === 'boca' || b.kind === 'camara' ? b.kind : 'láser' })
  for (const m of g.level.movers) if (m.kind === 'impresa' && near(m.x, m.y) && printAt(m, now).warn && !printAt(m, now - dt).warn) g.events.push({ type: 'warn', kind: 'impresa' })
}

const touches = (p: Player, x: number, y: number, r: number) => {
  const dx = Math.max(Math.abs(x - p.x) - TUNING.halfW, 0), cy = p.y - TUNING.height / 2 - 1, dy = Math.max(Math.abs(y - cy) - TUNING.height / 2, 0)
  return dx * dx + dy * dy < r * r
}

/** A floor between the two: whatever rolls over a chute does not hit whoever walks under it, nor the other way round. */
function apart(g: Game, h: Hazard, foot: number) {
  const p = g.player
  if (h.kind === 'zapatilla' || h.mode === 'ladder' || p.ladder !== null) return false
  return g.level.floors.some(f => {
    if (Math.min(h.x, p.x) < f.x0 || Math.max(h.x, p.x) > f.x1) return false
    const here = surface(f, p.x), there = surface(f, h.x)
    return (foot <= there + 2 && p.y > here + 10) || (h.y - h.r > there && p.y <= here + 2)
  })
}

/** Faster each time she is stepped on, and a little more in the second round. */
export const chargeSpeed = (g: Game) => TUNING.charge + TUNING.chargeMore * (TUNING.duel - g.duel!.left) + 18 * Math.min(2, g.loop)
/** Fourth key in hand: she comes down for them. */
function stepDuel(g: Game, dt: number) {
  const d = g.duel, p = g.player
  if (!d) return
  const roof = g.level.floors[g.level.goal.floor], ground = roof.y0, rage = TUNING.duel - d.left, low = roof.x0 + 18, high = roof.x1 - 18
  const shout = (state: Extract<GameEvent, { type: 'boss' }>['state']) => g.events.push({ type: 'boss', state, x: d.x, y: d.y, left: d.left })
  if (d.mode === 'espera') {
    d.x = g.bossX
    if (keysLeft(g) > 0 || p.floor !== roof.id) return
    d.mode = 'vuela'; d.clock = 1; g.windup = false; g.sleep = Math.max(g.sleep, 0.6); g.hearts = Math.min(g.level.lives ?? TUNING.hearts, g.hearts + 1); shout('llega')
    for (const h of g.hazards) if (h.kind !== 'zapatilla' && Math.abs(h.y - ground) < 60) { h.dead = true; g.events.push({ type: 'smash', x: h.x, y: h.y, kind: h.kind }) }
    return
  }
  d.clock -= dt
  // Knocked off the roof? She struts about up there until you are back.
  const here = p.y < ground + 24, to = p.x >= d.x ? 1 : -1
  if (d.mode === 'fuera') { d.x += d.dir * 110 * dt; d.y -= 90 * dt }
  else if (d.mode === 'vuela') {
    const side = p.x > (low + high) / 2 ? low + 34 : high - 34
    d.x += Math.max(-150 * dt, Math.min(150 * dt, side - d.x)); d.y += (72 - d.y) * Math.min(1, dt * 5); d.dir = to
    if (d.clock > 0 || !here) return
    if (d.eggs > 0) { d.eggs--; d.clock = d.eggs ? 0.55 : 0.9; g.hazards.push(blank(g, { kind: 'zapatilla', x: d.x, y: d.y, sx: d.x, sy: d.y, x0: Math.max(14, Math.min(W - 14, p.x + Math.sign(p.vx) * 14)), x1: ground, r: 8, mode: 'throw' })); g.events.push({ type: 'throw', kind: 'zapatilla', x: d.x, y: d.y }) }
    else { d.mode = 'baja'; d.clock = 0.6; shout('baja') }
  } else if (d.mode === 'baja') {
    d.y = Math.min(ground, d.y + 90 * dt)
    if (d.y >= ground) { d.eggs = rage ? -1 : 0; d.mode = 'anda'; d.clock = 0.8 - rage * 0.2 }
  } else if (d.mode === 'anda') {
    const mid = (low + high) / 2; d.dir = here ? to : mid >= d.x ? 1 : -1; d.x += d.dir * 30 * dt
    if (!here) { d.clock = 0.4; if (Math.abs(mid - d.x) < 2) d.x = mid } else if (d.clock <= 0) { d.mode = 'aviso'; d.clock = 0.62 - rage * 0.09; g.events.push({ type: 'warn', kind: 'paloma' }) }
  } else if (d.mode === 'aviso') { if (d.clock <= 0) { d.mode = 'carga'; shout('carga') } }
  else if (d.mode === 'carga') { d.x += d.dir * chargeSpeed(g) * dt; if (d.x <= low || d.x >= high) { d.x = Math.max(low, Math.min(high, d.x)); if (d.eggs < 0) { d.eggs = 0; d.dir = d.dir > 0 ? -1 : 1; d.mode = 'aviso'; d.clock = 0.34; g.events.push({ type: 'warn', kind: 'paloma' }); return } d.mode = 'mareo'; d.clock = 0.95 - rage * 0.15; shout('choca') } }
  else if (d.clock <= 0) { d.mode = 'anda'; d.clock = 0.35 }
  if (d.mode !== 'fuera') g.bossX = d.x
}
/** Feet first and from above: three times and she drops them for good. */
function duelContact(g: Game) {
  const d = g.duel, p = g.player
  if (!d || d.mode === 'espera' || d.mode === 'vuela' || d.mode === 'baja' || d.mode === 'fuera') return
  if (p.vy > 0 && p.floor === null && p.ladder === null && Math.abs(d.x - p.x) < 21 && p.y > d.y - 42 && p.y < d.y - 11) {
    d.left--; d.dir = p.facing; p.vy = -TUNING.stomp; p.jumping = false; p.bouncing = true; p.peak = p.y; p.cleared = 0; p.invuln = Math.max(p.invuln, 0.8)
    g.events.push({ type: 'stomp', x: d.x, y: d.y - 16 }, { type: 'boss', state: 'pisada', x: d.x, y: d.y - 20, left: d.left }); score(g, d.left ? 500 : 2000, d.x, d.y - 50)
    if (d.left) { d.mode = 'vuela'; d.clock = 0.9; d.eggs = TUNING.duel - d.left } else { d.mode = 'fuera'; g.events.push({ type: 'unlock' }) }
    return
  }
  if (d.mode !== 'mareo' && touches(p, d.x, d.y - 13, 11)) hurt(g, 'jefa', d.x)
}

function contacts(g: Game) {
  const p = g.player
  for (const h of g.hazards) {
    if (h.dead || h.mode === 'away') continue
    const walker = h.mode === 'walk', cy = walker ? h.y - 7 : h.y
    if (apart(g, h, walker ? h.y : h.y + h.r * 0.5)) continue
    // Clean jump: it goes by under your feet while you are in the air.
    if (p.jumping && h.jumped !== p.jumpId && h.kind !== 'zapatilla' && Math.abs(h.x - p.x) < 4 && cy > p.y - 2 && cy - p.y < 52) { h.jumped = p.jumpId; p.cleared++ }
    // Pigeons can be stepped on: they leave, offended, and you get a little hop.
    if (h.kind === 'paloma' && p.vy > 0 && p.floor === null && p.ladder === null && Math.abs(h.x - p.x) < 14 && p.y > h.y - 18 && p.y < h.y - 4) {
      h.mode = 'away'; h.vx = p.facing * 70; h.vy = -60; p.vy = -TUNING.stomp; p.jumping = false; p.bouncing = true; p.peak = p.y; p.cleared = 0
      g.events.push({ type: 'stomp', x: h.x, y: h.y }); score(g, 200, h.x, h.y - 26); charge(g); continue
    }
    if (h.kind === 'zapatilla' && h.spin < 0.74) continue
    if (!touches(p, h.x, cy, h.r * (walker ? 0.7 : 0.74))) continue
    if (p.water > 0) { h.dead = true; score(g, 150, h.x, cy - 14); g.events.push({ type: 'smash', x: h.x, y: cy, kind: h.kind }); continue }
    if (p.invuln <= 0) { hurt(g, h.kind, h.x); if (!walker) { h.dead = true; g.events.push({ type: 'smash', x: h.x, y: cy, kind: h.kind }) } return }
  }
  for (const b of g.level.beams ?? []) {
    const y = surface(g.level.floors[b.floor], b.x)
    if (Math.abs(p.x - b.x) < TUNING.halfW + 2 && p.y > y - TUNING.beam + 8 && p.y < y + 3 && beamNow(g, b.id) === 'on') {
      if (b.kind !== 'camara') { hurt(g, b.kind === 'boca' ? 'mordisco' : 'láser', b.x); break }
      if (g.time - g.photoAt > b.period * TUNING.beamOn + 0.1) { g.photoAt = g.time; g.bill += TUNING.video; g.combo = 0; g.events.push({ type: 'photo', x: p.x, y: p.y - 40 }) }
    }
  }
  g.level.items.forEach((it, i) => {
    if (g.items[i]) return
    const y = surface(g.level.floors[it.floor], it.x) - it.lift
    if (Math.abs(p.x - it.x) > 14 || Math.abs(p.y - 16 - y) > 24) return
    g.items[i] = true
    const left = g.items.filter(v => !v).length
    charge(g); g.events.push({ type: 'item', kind: it.kind, left, x: it.x, y }); score(g, 300, it.x, y - 14)
    if (isKey(it) && g.level.goal.needsKeys && keysLeft(g) === 0) g.events.push(g.duel ? { type: 'boss', state: 'reto', x: g.bossX, y: 80, left: g.duel.left } : { type: 'unlock' })
  })
  duelContact(g)
  const f = g.level.fountain
  if (g.fountain && p.floor === f.floor && Math.abs(p.x - f.x) < 14) {
    g.fountain = false; p.water = TUNING.water; g.sleep = Math.min(1, g.sleep + 0.3)
    g.events.push({ type: 'water', x: f.x, y: p.y })
  }
}

function blowHorns(g: Game) {
  const p = g.player
  if (g.horns < TUNING.hornsNeed) { g.events.push({ type: 'empty' }); return }
  g.horns = 0; p.horns = 0.7; p.invuln = Math.max(p.invuln, 0.7); g.wait = Math.max(g.wait, 3); g.windup = false
  g.events.push({ type: 'horns', x: p.x, y: p.y - 20 })
  const d = g.duel
  if (d && ['anda', 'aviso', 'carga'].includes(d.mode) && Math.hypot(d.x - p.x, d.y - p.y) < TUNING.hornsRadius) { d.mode = 'mareo'; d.clock = 1.5; g.events.push({ type: 'boss', state: 'choca', x: d.x, y: d.y, left: d.left }) }
  for (const h of g.hazards) {
    if (h.dead || h.mode === 'away' || Math.hypot(h.x - p.x, h.y - p.y + 16) > TUNING.hornsRadius) continue
    score(g, 100, h.x, h.y - 14); g.events.push({ type: 'smash', x: h.x, y: h.y, kind: h.kind })
    if (h.kind === 'paloma') { h.mode = 'away'; h.vx = (h.x > p.x ? 1 : -1) * 90; h.vy = -80 } else h.dead = true
  }
}

/** Advances one fixed step, in place. */
export function step(g: Game, input: Input, dt = STEP): Game {
  g.time += dt
  stepBoss(g, dt)
  for (const b of g.bouncers) b.squash = Math.max(0, b.squash - dt * 3)
  if (g.phase === 'over') return g
  if (g.phase === 'intro') { if (g.time - g.phaseAt > 1.4) { g.phase = 'play'; g.phaseAt = g.time } return g }
  if (g.phase === 'clear') {
    if (g.time - g.phaseAt > 3.4) {
      g.cleared++
      const next = g.stage + 1
      if (next >= g.route.length) { g.loop++; loadLevel(g, 0) } else loadLevel(g, next)
      g.hearts = Math.min(g.level.lives ?? TUNING.hearts, g.hearts + 1)
      g.events.push({ type: 'level', level: g.level, loop: g.loop })
    }
    return g
  }
  g.levelTime += dt
  if (input.hornsPressed) blowHorns(g)
  stepPlayer(g, input, dt)
  for (const h of g.hazards) stepHazard(g, h, dt)
  stepPots(g, dt); stepPlanks(g, dt); stepDuel(g, dt); warnings(g, dt)
  contacts(g)
  g.hazards = g.hazards.filter(h => !h.dead)
  if (g.phase !== 'play') return g
  g.sleep -= dt / TUNING.awake
  if (g.sleep <= 0) { g.sleep = 0.4; g.events.push({ type: 'yawn' }); g.player.invuln = 0; g.player.water = 0; hurt(g, 'sueño', g.player.x + g.player.facing) }
  const p = g.player, goal = g.level.goal
  if ((g.phase as Phase) === 'play' && p.floor === goal.floor && Math.abs(p.x - goal.x) < 12 && !doorShut(g)) {
    const stars = 1 + (g.items.every(Boolean) ? 1 : 0) + (g.hits === 0 ? 1 : 0), earned = Math.round(g.sleep * 50) * 100 + (stars - 1) * 1000, bill = Math.min(g.bill, earned), bonus = earned - bill
    g.stars[g.stage] = Math.max(g.stars[g.stage] ?? 0, stars)
    g.phase = 'clear'; g.phaseAt = g.time; p.vx = 0; p.floor = goal.floor
    g.score += bonus; g.events.push({ type: 'clear', stars, bonus, bill })
  }
  return g
}

export function takeEvents(g: Game) { const e = g.events; g.events = []; return e }

/** Local records for this browser. */
export type Records = { best: number; loop: number; stars: number[]; daily: { day: number; best: number } | null }
export const emptyRecords = (): Records => ({ best: 0, loop: 0, stars: [0, 0, 0], daily: null })
/** Whatever was stored, made safe: a damaged record must never keep the game from opening. */
export function cleanRecords(raw: unknown): Records {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Records>, n = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0, day = n(r.daily?.day)
  return { best: n(r.best), loop: n(r.loop), stars: [0, 1, 2].map(i => Math.min(3, n(Array.isArray(r.stars) ? r.stars[i] : 0))), daily: day ? { day, best: n(r.daily?.best) } : null }
}
export function recordRun(r: Records, g: Game, day: number | null): Records {
  // The day's challenge has its own maps: its stars and laps are not those of the three classic screens.
  if (day !== null) return { ...r, daily: { day, best: Math.max(g.score, r.daily?.day === day ? r.daily.best : 0) } }
  return { ...r, best: Math.max(r.best, g.score), loop: Math.max(r.loop, g.loop), stars: r.stars.map((s, i) => Math.max(s, g.stars[i] ?? 0)) }
}
/** Career, also kept in this browser: best stars and score of each level. */
export type Career = { stars: number[]; best: number[]; /** Best time of each level in seconds; 0 is none yet. */ time: number[] }
export const recordCareer = (c: Career, level: number, stars: number, score: number, time: number, levels: number): Career => ({
  stars: Array.from({ length: levels }, (_, i) => Math.max(c.stars[i] ?? 0, i === level ? stars : 0)),
  best: Array.from({ length: levels }, (_, i) => Math.max(c.best[i] ?? 0, i === level ? score : 0)),
  time: Array.from({ length: levels }, (_, i) => i !== level ? c.time[i] ?? 0 : c.time[i] ? Math.min(c.time[i], time) : time),
})
/** Levels open one after another: every one you have finished, plus the next. */
export const careerOpen = (c: Career, levels: number) => { let n = 0; while (n < levels - 1 && (c.stars[n] ?? 0) > 0) n++; return n }
