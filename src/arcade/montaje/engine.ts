/**
 * MONTAJE · ARCADANZ. Single-screen climbing platformer in the spirit of the 1981 arcade genre
 * (climb, jump what rolls, reach the top), with DANZ names, screens and art. Pure and deterministic
 * (seeded RNG, fixed step): it runs the same in the browser and in Node tests.
 * Units: logical px (W × H) and seconds; y grows downwards; a girder's y is its walking surface.
 */

export const W = 240
export const H = 376
export const STEP = 1 / 120

/** Feel numbers. Margins favour the player: a death has to be the player's fault. */
export const TUNING = {
  walk: 50,
  climb: 36,
  gravity: 560,
  jumpSpeed: 150,
  /** Gravity multiplier while the jump button is held and the player is still rising. */
  holdGravity: 0.72,
  coyote: 0.09,
  buffer: 0.12,
  /** Max drop the player survives (the classic rule: a fall from a girder edge is a lost life). */
  safeFall: 34,
  ladderGrab: 7,
  playerHalfW: 2.5,
  playerHeight: 11,
  caseRadius: 5,
  caseSpeed: 54,
  spoolRadius: 6,
  spoolSpeed: 66,
  sparkSpeed: 24,
  wrenchTime: 8,
  dropNeed: 6,
  doorsStart: 5000,
  doorsStep: 100,
  doorsEvery: 2.4,
  extraLifeAt: 10000,
  lives: 3,
} as const

export type Girder = { id: number; x0: number; x1: number; yL: number; yR: number; roll: -1 | 0 | 1 }
export type Ladder = { id: number; x: number; lower: number; upper: number; broken: boolean }
export type Pickup = { id: number; x: number; girder: number; lift: number; taken: boolean }
export type Level = {
  id: string; name: string; number: number; girders: Girder[]; ladders: Ladder[]; wrenches: { x: number; girder: number; lift: number }[]
  start: { x: number; girder: number }; boss: { x: number; girder: number; mode: 'throw' | 'stomp' }
  /** Girder that ends the screen when reached; -1 when the screen ends by plugging every socket. */
  goal: number; booth: number; box: { x0: number; x1: number }
  sockets: { x: number; girder: number }[]; sparkEvery: number
}

export const surfaceY = (g: Girder, x: number) => g.yL + (g.yR - g.yL) * (Math.min(g.x1, Math.max(g.x0, x)) - g.x0) / (g.x1 - g.x0)
const onGirderX = (g: Girder, x: number) => x >= g.x0 && x <= g.x1

/**
 * Pantalla 1 · EL ANDAMIO. Six truss girders that alternate their slope so what rolls zig-zags down;
 * each girder is entered on one side and left on the other, so every floor has to be crossed.
 * Index 0 is the stage floor, 5 is BAULDOZER's and 6 is the booth.
 */
export const ANDAMIO: Level = {
  id: 'andamio', name: 'EL ANDAMIO', number: 1,
  girders: [
    { id: 0, x0: 0, x1: 240, yL: 352, yR: 346, roll: -1 },
    { id: 1, x0: 0, x1: 216, yL: 292, yR: 300, roll: 1 },
    { id: 2, x0: 24, x1: 240, yL: 246, yR: 238, roll: -1 },
    { id: 3, x0: 0, x1: 216, yL: 184, yR: 192, roll: 1 },
    { id: 4, x0: 24, x1: 240, yL: 138, yR: 130, roll: -1 },
    { id: 5, x0: 0, x1: 200, yL: 80, yR: 84, roll: 1 },
    { id: 6, x0: 96, x1: 144, yL: 40, yR: 40, roll: 0 },
  ],
  ladders: [
    { id: 0, x: 190, lower: 0, upper: 1, broken: false },
    { id: 1, x: 70, lower: 0, upper: 1, broken: true },
    { id: 2, x: 40, lower: 1, upper: 2, broken: false },
    { id: 3, x: 128, lower: 1, upper: 2, broken: true },
    { id: 4, x: 196, lower: 2, upper: 3, broken: false },
    { id: 5, x: 96, lower: 2, upper: 3, broken: true },
    { id: 6, x: 44, lower: 3, upper: 4, broken: false },
    { id: 7, x: 150, lower: 3, upper: 4, broken: true },
    { id: 8, x: 186, lower: 4, upper: 5, broken: false },
    { id: 9, x: 84, lower: 4, upper: 5, broken: true },
    { id: 10, x: 120, lower: 5, upper: 6, broken: false },
  ],
  wrenches: [{ x: 26, girder: 1, lift: 15 }, { x: 214, girder: 4, lift: 15 }],
  start: { x: 44, girder: 0 },
  boss: { x: 24, girder: 5, mode: 'throw' },
  goal: 6, booth: 6,
  box: { x0: 0, x1: 18 },
  sockets: [], sparkEvery: 0,
}

/**
 * Pantalla 4 · LA CABINA. Flat floors with ladders on both sides. BAULDOZER no longer throws: he
 * stamps on the booth floor and the work light over your head comes loose (its shadow warns first).
 * Sparks keep coming out of the electrical box. Plug the five sockets to switch the stage on.
 */
export const CABINA: Level = {
  id: 'cabina', name: 'LA CABINA', number: 4,
  girders: [
    { id: 0, x0: 0, x1: 240, yL: 352, yR: 352, roll: -1 },
    { id: 1, x0: 14, x1: 226, yL: 298, yR: 298, roll: 0 },
    { id: 2, x0: 22, x1: 218, yL: 244, yR: 244, roll: 0 },
    { id: 3, x0: 30, x1: 210, yL: 190, yR: 190, roll: 0 },
    { id: 4, x0: 38, x1: 202, yL: 136, yR: 136, roll: 0 },
    { id: 5, x0: 62, x1: 178, yL: 82, yR: 82, roll: 0 },
  ],
  ladders: [
    { id: 0, x: 30, lower: 0, upper: 1, broken: false },
    { id: 1, x: 210, lower: 0, upper: 1, broken: false },
    { id: 2, x: 120, lower: 0, upper: 1, broken: true },
    { id: 3, x: 38, lower: 1, upper: 2, broken: false },
    { id: 4, x: 202, lower: 1, upper: 2, broken: false },
    { id: 5, x: 46, lower: 2, upper: 3, broken: false },
    { id: 6, x: 120, lower: 2, upper: 3, broken: false },
    { id: 7, x: 194, lower: 2, upper: 3, broken: false },
    { id: 8, x: 54, lower: 3, upper: 4, broken: false },
    { id: 9, x: 186, lower: 3, upper: 4, broken: false },
    { id: 10, x: 80, lower: 4, upper: 5, broken: false },
    { id: 11, x: 160, lower: 4, upper: 5, broken: false },
  ],
  wrenches: [{ x: 200, girder: 1, lift: 15 }, { x: 60, girder: 3, lift: 15 }],
  start: { x: 120, girder: 0 },
  boss: { x: 100, girder: 5, mode: 'stomp' },
  goal: -1, booth: 5,
  box: { x0: 0, x1: 18 },
  sockets: [{ x: 80, girder: 1 }, { x: 160, girder: 1 }, { x: 120, girder: 2 }, { x: 90, girder: 3 }, { x: 150, girder: 4 }],
  sparkEvery: 7,
}

/** A night: the screens in order. After the last one the next vuelta starts, faster. */
export const NIGHT: Level[] = [ANDAMIO, CABINA]

export type Input = { left: boolean; right: boolean; up: boolean; down: boolean; jump: boolean; jumpPressed: boolean; dropPressed: boolean }
export const NO_INPUT: Input = { left: false, right: false, up: false, down: false, jump: false, jumpPressed: false, dropPressed: false }

export type HazardKind = 'case' | 'spool' | 'spark' | 'light'
export type Hazard = {
  id: number; kind: HazardKind; x: number; y: number; vx: number; vy: number; r: number
  girder: number | null; mode: 'roll' | 'air' | 'ladder'; ladder: number | null
  /** Ladder this case has decided to take; while set it glows (the telegraph). */
  pending: number | null; warnedAt: number; considered: number[]
  dir: -1 | 1; spin: number; hop: number; jumpedBy: number; born: number
  /** Lights: the girder they will crash on (its shadow shows while hop counts down). */
  land?: number
}
export type Player = {
  x: number; y: number; vx: number; vy: number; facing: -1 | 1
  girder: number | null; ladder: number | null; climbStop: number | null
  coyote: number; buffer: number; fallFrom: number; jumpId: number; jumping: boolean
  jumpCleared: number; nearMisses: number; wrench: number; walk: number
}
export type GameEvent =
  | { type: 'beat'; beat: number } | { type: 'windup' } | { type: 'throw'; kind: HazardKind }
  | { type: 'jump' } | { type: 'land' } | { type: 'score'; points: number; x: number; y: number; label: string }
  | { type: 'near'; x: number; y: number } | { type: 'die'; cause: 'hit' | 'fall' | 'doors' } | { type: 'clear'; bonus: number }
  | { type: 'zap'; x: number; y: number } | { type: 'pickup' } | { type: 'smash'; x: number; y: number }
  | { type: 'drop' } | { type: 'life' } | { type: 'over' } | { type: 'climb' } | { type: 'telegraph'; id: number }
  | { type: 'stomp' } | { type: 'crash'; x: number; y: number } | { type: 'plug'; done: number; total: number } | { type: 'stage'; level: Level }
export type Phase = 'play' | 'dying' | 'clear' | 'over'
export type Game = {
  level: Level; night: Level[]; stage: number; sockets: boolean[]; sparkClock: number; seed: number; rand: number; time: number; phase: Phase; phaseAt: number
  loop: number; score: number; lives: number; extraGiven: boolean; doors: number; doorsClock: number
  player: Player; hazards: Hazard[]; nextId: number
  beat: number; beatClock: number; throws: number; restBeats: number; windup: boolean; bossPose: number
  streak: number; lastScoreAt: number; drop: number; wrenches: Pickup[]
  best: { girder: number }; events: GameEvent[]; deaths: number; clears: number
}

/** mulberry32: small, fast and the same in every engine. */
export function nextRandom(state: number): [number, number] {
  let t = (state + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, (state + 0x6d2b79f5) | 0]
}
const rnd = (g: Game) => { const [v, s] = nextRandom(g.rand); g.rand = s; return v }

/** Daily challenge: the same throws for everyone on the same day. */
export const daySeed = (date: Date) => date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()

/** Difficulty per vuelta: faster beat, more throws, more spools, cases that look for you. */
export function difficulty(loop: number) {
  const l = Math.min(loop, 6)
  return {
    bpm: Math.min(140, 112 + 6 * l),
    speed: 1 + 0.1 * l,
    throwEvery: l === 0 ? 4 : l < 3 ? 3 : 2,
    skip: Math.max(0.05, 0.2 - 0.04 * l),
    spool: l === 0 ? 0.08 : Math.min(0.35, 0.16 + 0.06 * l),
    ladder: l === 0 ? 0.18 : Math.min(0.55, 0.24 + 0.07 * l),
    sparks: l === 0 ? 0 : Math.min(3, l),
  }
}

function freshPlayer(level: Level): Player {
  const g = level.girders[level.start.girder]
  return { x: level.start.x, y: surfaceY(g, level.start.x), vx: 0, vy: 0, facing: 1, girder: g.id, ladder: null, climbStop: null, coyote: 0, buffer: 0, fallFrom: surfaceY(g, level.start.x), jumpId: 0, jumping: false, jumpCleared: 0, nearMisses: 0, wrench: 0, walk: 0 }
}

export function createGame(seed = 1, level: Level = ANDAMIO, loop = 0, night: Level[] = NIGHT): Game {
  const stage = Math.max(0, night.indexOf(level))
  return {
    level, night, stage, sockets: level.sockets.map(() => false), sparkClock: level.sparkEvery > 0 ? level.sparkEvery - 3 : 0, seed, rand: seed >>> 0, time: 0, phase: 'play', phaseAt: 0, loop, score: 0, lives: TUNING.lives, extraGiven: false,
    doors: TUNING.doorsStart, doorsClock: 0, player: freshPlayer(level), hazards: [], nextId: 1,
    beat: 0, beatClock: 0, throws: 0, restBeats: 2, windup: false, bossPose: 0,
    streak: 0, lastScoreAt: -99, drop: 0, wrenches: level.wrenches.map((w, i) => ({ id: i, ...w, taken: false })),
    best: { girder: level.start.girder }, events: [], deaths: 0, clears: 0,
  }
}

/** Resets the screen after a lost life or before the next vuelta; score and lives stay. */
function resetScreen(g: Game) {
  g.player = freshPlayer(g.level); g.hazards = []; g.doors = TUNING.doorsStart; g.doorsClock = 0
  g.beatClock = 0; g.restBeats = 2; g.windup = false; g.streak = 0; g.drop = Math.min(g.drop, TUNING.dropNeed - 1)
  g.wrenches = g.level.wrenches.map((w, i) => ({ id: i, ...w, taken: false })); g.best = { girder: g.level.start.girder }
  g.sockets = g.level.sockets.map(() => false); g.sparkClock = g.level.sparkEvery > 0 ? g.level.sparkEvery - 3 : 0
}

export const multiplier = (streak: number) => Math.min(4, 1 + Math.floor(streak / 3))

function addScore(g: Game, points: number, x: number, y: number, label: string) {
  g.score += points
  g.events.push({ type: 'score', points, x, y, label })
  if (!g.extraGiven && g.score >= TUNING.extraLifeAt) { g.extraGiven = true; g.lives++; g.events.push({ type: 'life' }) }
}

function die(g: Game, cause: 'hit' | 'fall' | 'doors') {
  if (g.phase !== 'play') return
  g.phase = 'dying'; g.phaseAt = g.time; g.deaths++
  g.events.push({ type: 'die', cause })
}

const girderAt = (level: Level, x: number, fromY: number, toY: number) => {
  // The highest girder whose surface the point crossed between two steps (landing from above only).
  let hit: Girder | null = null
  for (const gd of level.girders) {
    if (!onGirderX(gd, x)) continue
    const s = surfaceY(gd, x)
    if (fromY <= s + 0.01 && toY >= s && (!hit || s < surfaceY(hit, x))) hit = gd
  }
  return hit
}

function stepPlayer(g: Game, input: Input, dt: number) {
  const p = g.player, level = g.level, t = TUNING
  if (input.jumpPressed) p.buffer = t.buffer
  else p.buffer = Math.max(0, p.buffer - dt)
  const h = (input.right ? 1 : 0) - (input.left ? 1 : 0)
  if (p.wrench > 0) p.wrench = Math.max(0, p.wrench - dt)

  // On a ladder: only up and down. Reaching the top puts you on the upper girder.
  if (p.ladder !== null) {
    const ld = level.ladders[p.ladder], low = level.girders[ld.lower], up = level.girders[ld.upper]
    const bottom = surfaceY(low, ld.x), top = surfaceY(up, ld.x)
    const v = (input.up ? -1 : 0) + (input.down ? 1 : 0)
    if (v) { p.y += v * t.climb * dt; p.walk += dt; if (Math.floor((p.walk - dt) * 6) !== Math.floor(p.walk * 6)) g.events.push({ type: 'climb' }) }
    const limit = ld.broken ? bottom - (bottom - top) * 0.42 : top
    if (p.y <= limit) {
      if (ld.broken) p.y = limit
      else { p.y = top; p.ladder = null; p.girder = up.id; p.fallFrom = p.y; g.best.girder = Math.max(g.best.girder, up.id) }
    }
    if (p.y >= bottom) { p.y = bottom; p.ladder = null; p.girder = low.id; p.fallFrom = p.y }
    p.vx = 0; p.vy = 0
    return
  }

  if (p.girder !== null) {
    const gd = level.girders[p.girder]
    // Grab a ladder: the player snaps to its rail when within reach (no pixel hunting on a phone).
    if (p.wrench <= 0 && (input.up || input.down)) {
      const ld = level.ladders.find(l => Math.abs(l.x - p.x) <= t.ladderGrab && (input.up ? l.lower === gd.id : l.upper === gd.id && !l.broken))
      if (ld) { p.x = ld.x; p.ladder = ld.id; p.vx = 0; p.y += input.up ? -0.5 : 0.5; return }
    }
    p.coyote = t.coyote
    if (h) p.facing = h > 0 ? 1 : -1
    p.vx = h * t.walk
    if (h) p.walk += dt
    // Jump: buffered presses count, and so do presses just after walking off an edge (coyote).
    if (p.buffer > 0 && p.wrench <= 0) {
      p.buffer = 0; p.girder = null; p.vy = -t.jumpSpeed; p.jumping = true; p.jumpId++; p.jumpCleared = 0; p.nearMisses = 0; p.fallFrom = p.y
      g.events.push({ type: 'jump' })
    } else {
      const nx = Math.max(2, Math.min(W - 2, p.x + p.vx * dt))
      if (!onGirderX(gd, nx)) { p.girder = null; p.vy = 0; p.fallFrom = p.y; p.x = nx }
      else { p.x = nx; p.y = surfaceY(gd, nx) }
      return
    }
  }

  // In the air. A coyote press still turns a fall into a jump.
  if (!p.jumping && p.coyote > 0 && p.buffer > 0 && p.wrench <= 0) {
    p.buffer = 0; p.vy = -t.jumpSpeed; p.jumping = true; p.jumpId++; p.jumpCleared = 0; p.nearMisses = 0; p.fallFrom = p.y
    g.events.push({ type: 'jump' })
  }
  p.coyote = Math.max(0, p.coyote - dt)
  const grav = t.gravity * (p.jumping && input.jump && p.vy < 0 ? t.holdGravity : 1)
  const prevY = p.y
  p.vy += grav * dt
  p.x = Math.max(2, Math.min(W - 2, p.x + p.vx * dt))
  p.y += p.vy * dt
  if (p.vy < 0) p.fallFrom = Math.min(p.fallFrom, p.y)
  if (p.vy > 0) {
    const land = girderAt(level, p.x, prevY, p.y)
    if (land) {
      const s = surfaceY(land, p.x), drop = s - p.fallFrom
      p.y = s; p.vy = 0; p.girder = land.id; p.jumping = false; p.coyote = t.coyote
      g.best.girder = Math.max(g.best.girder, land.id)
      if (drop > t.safeFall) { die(g, 'fall'); return }
      g.events.push({ type: 'land' })
      if (p.jumpCleared > 0) awardJump(g)
      p.jumpCleared = 0; p.nearMisses = 0
      // A buffered press made just before touching down jumps again right away.
      if (p.buffer > 0 && p.wrench <= 0) { p.buffer = 0; p.girder = null; p.vy = -t.jumpSpeed; p.jumping = true; p.jumpId++; p.fallFrom = p.y; g.events.push({ type: 'jump' }) }
    }
  }
  if (p.y > H + 20) die(g, 'fall')
}

function awardJump(g: Game) {
  const p = g.player, n = p.jumpCleared
  if (g.time - g.lastScoreAt > 6) g.streak = 0
  g.streak++; g.lastScoreAt = g.time
  const base = n >= 3 ? 500 : n === 2 ? 300 : 100, m = multiplier(g.streak)
  addScore(g, base * m + p.nearMisses * 50, p.x, p.y - 18, `${n > 1 ? `×${n} ` : ''}+${base * m}${m > 1 ? ` (×${m})` : ''}${p.nearMisses ? ' ROZANDO' : ''}`)
  g.drop = Math.min(TUNING.dropNeed, g.drop + n)
}

function spawn(g: Game, kind: HazardKind) {
  const level = g.level, d = difficulty(g.loop)
  if (kind === 'light') {
    // The work light under the girder above the player comes loose and falls on the player's girder.
    const p = g.player, below = p.girder ?? (p.ladder !== null ? level.ladders[p.ladder].lower : 0)
    const x = Math.max(12, Math.min(W - 12, p.x + (rnd(g) - 0.5) * 30))
    const floor = level.girders[below], ceiling = level.girders.filter(o => o.id > below && x >= o.x0 && x <= o.x1).sort((a, b) => a.id - b.id)[0]
    const top = ceiling ? surfaceY(ceiling, x) + 10 : 20
    if (x < floor.x0 || x > floor.x1) return
    g.hazards.push({ id: g.nextId++, kind, x, y: top, vx: 0, vy: 0, r: 4.5, girder: null, mode: 'air', ladder: null, pending: null, warnedAt: g.time, considered: [], dir: 1, spin: 0, hop: Math.max(0.55, 0.9 - 0.06 * g.loop), jumpedBy: 0, born: g.time, land: floor.id })
    g.events.push({ type: 'stomp' })
    return
  }
  if (kind === 'spark') {
    const gd = level.girders[0], x = level.box.x1 + 4
    g.hazards.push({ id: g.nextId++, kind, x, y: surfaceY(gd, x) - 5, vx: 0, vy: 0, r: 5, girder: 0, mode: 'roll', ladder: null, pending: null, warnedAt: 0, considered: [], dir: 1, spin: 0, hop: 0, jumpedBy: 0, born: g.time })
    return
  }
  const gd = level.girders[level.boss.girder], x = level.boss.x + 14, r = kind === 'case' ? TUNING.caseRadius : TUNING.spoolRadius
  g.hazards.push({ id: g.nextId++, kind, x, y: surfaceY(gd, x) - r, vx: (kind === 'case' ? TUNING.caseSpeed : TUNING.spoolSpeed) * d.speed, vy: 0, r, girder: gd.id, mode: 'roll', ladder: null, pending: null, warnedAt: 0, considered: [], dir: gd.roll === -1 ? -1 : 1, spin: 0, hop: 0.45, jumpedBy: 0, born: g.time })
  g.events.push({ type: 'throw', kind })
}

function stepBoss(g: Game, dt: number) {
  const d = difficulty(g.loop), beatLen = 60 / d.bpm
  g.beatClock += dt
  g.bossPose = Math.max(0, g.bossPose - dt)
  while (g.beatClock >= beatLen) {
    g.beatClock -= beatLen; g.beat++
    g.events.push({ type: 'beat', beat: g.beat })
    if (g.phase !== 'play') continue
    if (g.restBeats > 0) { g.restBeats--; continue }
    // Throws land on the beat; the beat before it BAULDOZER winds up, so the music announces them.
    if (g.windup && g.level.boss.mode === 'stomp') {
      g.windup = false; g.bossPose = 0.3
      if (g.hazards.filter(h => h.kind === 'light').length < 2) spawn(g, 'light')
      g.throws++; g.restBeats = d.throwEvery
    } else if (g.windup) {
      g.windup = false; g.bossPose = 0.3
      const spool = g.throws >= 3 && rnd(g) < d.spool
      spawn(g, spool ? 'spool' : 'case'); g.throws++
      g.restBeats = d.throwEvery - 2
    } else if (g.hazards.filter(h => h.kind !== 'spark').length < 10 && rnd(g) >= d.skip) {
      g.windup = true; g.events.push({ type: 'windup' })
    }
  }
}

function landOn(level: Level, h: Hazard, prevY: number) {
  const feetPrev = prevY + h.r, feet = h.y + h.r
  const gd = girderAt(level, h.x, feetPrev, feet)
  if (!gd) return false
  h.y = surfaceY(gd, h.x) - h.r; h.girder = gd.id; h.vy = 0; h.mode = 'roll'; h.considered = []
  if (gd.roll) h.dir = gd.roll
  return true
}

function stepHazard(g: Game, h: Hazard, dt: number) {
  const level = g.level, d = difficulty(g.loop), p = g.player
  if (h.kind === 'spark') { stepSpark(g, h, dt); return }
  if (h.kind === 'light') {
    if (h.hop > 0) { h.hop -= dt; h.spin = Math.sin(g.time * 30) * 0.3; return }
    const floor = level.girders[h.land ?? 0], s = surfaceY(floor, h.x)
    h.vy += TUNING.gravity * 1.2 * dt; h.y += h.vy * dt
    if (h.y + h.r >= s) { g.events.push({ type: 'crash', x: h.x, y: s }); h.x = -999 }
    return
  }
  const speed = (h.kind === 'case' ? TUNING.caseSpeed : TUNING.spoolSpeed) * d.speed
  if (h.mode === 'ladder' && h.ladder !== null) {
    const ld = level.ladders[h.ladder], low = level.girders[ld.lower]
    h.y += 62 * d.speed * dt; h.spin += dt * 2
    if (h.y + h.r >= surfaceY(low, h.x)) { h.y = surfaceY(low, h.x) - h.r; h.girder = low.id; h.mode = 'roll'; h.ladder = null; h.considered = [ld.id]; if (low.roll) h.dir = low.roll }
    return
  }
  if (h.mode === 'air') {
    const prev = h.y
    h.vy += TUNING.gravity * 0.8 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.spin += h.dir * dt * 6
    if (h.vy > 0) landOn(level, h, prev)
    return
  }
  const gd = level.girders[h.girder ?? 0]
  h.vx = h.dir * speed
  const nx = h.x + h.vx * dt
  h.spin += (h.vx * dt) / h.r
  // Cases may take a ladder down. The choice is made ahead and shown (glow) before they reach it.
  if (h.kind === 'case' && h.pending === null) {
    for (const ld of level.ladders) {
      if (ld.upper !== gd.id || h.considered.includes(ld.id)) continue
      const ahead = (ld.x - h.x) * h.dir
      if (ahead < 0 || ahead > 26) continue
      h.considered.push(ld.id)
      const towardsPlayer = p.girder !== null && p.girder < gd.id && Math.abs(p.x - ld.x) < 50 ? 0.18 : 0
      if (rnd(g) < d.ladder + towardsPlayer) { h.pending = ld.id; h.warnedAt = g.time; g.events.push({ type: 'telegraph', id: h.id }) }
      break
    }
  }
  if (h.pending !== null) {
    const ld = level.ladders[h.pending]
    if ((ld.x - nx) * h.dir <= 0) { h.x = ld.x; h.mode = 'ladder'; h.ladder = ld.id; h.pending = null; h.girder = null; return }
  }
  // Bottom girder: rolling into the electrical box ends the case (and, from vuelta 2, lights a spark).
  if (gd.id === 0 && nx <= level.box.x1) {
    h.x = -999
    g.events.push({ type: 'zap', x: level.box.x1, y: surfaceY(gd, level.box.x1) - 10 })
    if (g.hazards.filter(o => o.kind === 'spark').length < d.sparks) spawn(g, 'spark')
    return
  }
  if (!onGirderX(gd, nx)) { h.mode = 'air'; h.vy = 0; h.vx = h.dir * speed * 0.6; h.girder = null; h.x = nx; return }
  h.x = nx; h.y = surfaceY(gd, nx) - h.r
  if (h.kind === 'spool') {
    h.hop -= dt
    if (h.hop <= 0) { h.hop = 0.62; h.mode = 'air'; h.vy = -112; h.vx = h.dir * speed; h.girder = null }
  }
}

/** A spark wanders towards the player: along girders, and up or down the nearest whole ladder. */
function stepSpark(g: Game, h: Hazard, dt: number) {
  const level = g.level, p = g.player, speed = TUNING.sparkSpeed * difficulty(g.loop).speed
  h.spin += dt * 9
  if (h.mode === 'ladder' && h.ladder !== null) {
    const ld = level.ladders[h.ladder], up = level.girders[ld.upper], low = level.girders[ld.lower]
    const goingUp = h.vy < 0
    h.y += h.vy * dt
    if (goingUp && h.y + 5 <= surfaceY(up, ld.x)) { h.y = surfaceY(up, ld.x) - 5; h.girder = up.id; h.mode = 'roll'; h.ladder = null; h.considered = [ld.id] }
    if (!goingUp && h.y + 5 >= surfaceY(low, ld.x)) { h.y = surfaceY(low, ld.x) - 5; h.girder = low.id; h.mode = 'roll'; h.ladder = null; h.considered = [ld.id] }
    return
  }
  const gd = level.girders[h.girder ?? 0], target = p.girder !== null ? p.girder : p.ladder !== null ? level.ladders[p.ladder].lower : gd.id
  let goalX = p.x
  if (target !== gd.id) {
    const wantUp = target > gd.id
    const options = level.ladders.filter(l => !l.broken && (wantUp ? l.lower === gd.id : l.upper === gd.id))
    const ld = options.sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]
    if (ld) {
      goalX = ld.x
      if (Math.abs(ld.x - h.x) < 1 && !h.considered.includes(ld.id)) { h.x = ld.x; h.mode = 'ladder'; h.ladder = ld.id; h.vy = wantUp ? -speed * 0.8 : speed * 0.8; h.girder = null; return }
    }
  }
  if (Math.abs(goalX - h.x) > 1) h.dir = goalX > h.x ? 1 : -1
  // A little hesitation so it reads as alive and can be outrun.
  const wobble = 0.65 + 0.35 * Math.sin(h.spin * 0.7)
  const nx = Math.max(gd.x0 + 4, Math.min(gd.x1 - 4, h.x + h.dir * speed * wobble * dt))
  if (Math.abs(goalX - h.x) <= 1) h.considered = []
  h.x = nx; h.y = surfaceY(gd, nx) - 5
}

const hitsPlayer = (p: Player, h: Hazard) => {
  const cx = p.x, cy = p.y - TUNING.playerHeight / 2
  const dx = Math.max(Math.abs(h.x - cx) - TUNING.playerHalfW, 0), dy = Math.max(Math.abs(h.y - cy) - TUNING.playerHeight / 2, 0)
  return dx * dx + dy * dy < (h.r * 0.7) ** 2
}

function checkContacts(g: Game) {
  const p = g.player
  // Wrench: smashes what is in front of the player.
  if (p.wrench > 0) {
    const hx = p.x + p.facing * 9, hy = p.y - 9
    for (const h of g.hazards) {
      if (h.x < -100 || h.kind === 'light' || Math.hypot(h.x - hx, h.y - hy) > h.r + 8) continue
      const pts = h.kind === 'spark' ? 800 : h.kind === 'spool' ? 500 : 300
      addScore(g, pts, h.x, h.y - 10, `+${pts}`); g.events.push({ type: 'smash', x: h.x, y: h.y }); h.x = -999
    }
  }
  for (const h of g.hazards) {
    if (h.x < -100 || (h.kind === 'light' && h.hop > 0)) continue
    if (hitsPlayer(p, h)) { die(g, 'hit'); return }
    // Jumped over: the hazard passes under the airborne player's feet.
    if (p.jumping && h.jumpedBy !== p.jumpId && h.kind !== 'light' && Math.abs(h.x - p.x) < 3) {
      const gap = h.y - h.r - p.y
      if (gap > -1 && gap < 34) { h.jumpedBy = p.jumpId; p.jumpCleared++; if (gap < 5) { p.nearMisses++; g.events.push({ type: 'near', x: p.x, y: p.y }) } }
    }
  }
  g.level.sockets.forEach((sock, i) => {
    if (g.sockets[i] || p.girder !== sock.girder || Math.abs(p.x - sock.x) > 6) return
    g.sockets[i] = true
    const done = g.sockets.filter(Boolean).length
    addScore(g, 100, sock.x, p.y - 18, `TOMA ${done}/${g.sockets.length}`)
    g.events.push({ type: 'plug', done, total: g.sockets.length })
  })
  for (const w of g.wrenches) {
    if (w.taken) continue
    const gd = g.level.girders[w.girder], wy = surfaceY(gd, w.x) - w.lift
    if (Math.abs(p.x - w.x) < 7 && Math.abs(p.y - 6 - wy) < 12) { w.taken = true; p.wrench = TUNING.wrenchTime; g.events.push({ type: 'pickup' }) }
  }
}

/** PICADO: LUISMÍSIL dives and clears his girder and the ones next to it. */
function useDrop(g: Game) {
  const p = g.player
  if (g.drop < TUNING.dropNeed) return
  const level = p.girder ?? (p.ladder !== null ? g.level.ladders[p.ladder].lower : 0)
  g.drop = 0; g.restBeats = Math.max(g.restBeats, 3); g.windup = false
  g.events.push({ type: 'drop' })
  for (const h of g.hazards) {
    const hl = h.girder ?? (h.ladder !== null ? g.level.ladders[h.ladder].lower : null)
    if (hl === null || Math.abs(hl - level) > 1 || h.x < -100) continue
    addScore(g, 50, h.x, h.y - 10, '+50'); g.events.push({ type: 'smash', x: h.x, y: h.y }); h.x = -999
  }
}

/** Advances the game one fixed step. Mutates and returns the same object (hot loop, no copies). */
export function step(g: Game, input: Input, dt = STEP): Game {
  g.time += dt
  stepBoss(g, dt)
  if (g.phase === 'over') return g
  if (g.phase === 'dying') {
    if (g.time - g.phaseAt > 1.5) {
      g.lives--
      if (g.lives <= 0) { g.phase = 'over'; g.phaseAt = g.time; g.events.push({ type: 'over' }) }
      else { resetScreen(g); g.phase = 'play' }
    }
    return g
  }
  if (g.phase === 'clear') {
    if (g.time - g.phaseAt > 2.6) {
      g.clears++; g.stage++
      if (g.stage >= g.night.length) { g.stage = 0; g.loop++ }
      g.level = g.night[g.stage]; resetScreen(g); g.phase = 'play'
      g.events.push({ type: 'stage', level: g.level })
    }
    return g
  }
  if (input.dropPressed) useDrop(g)
  stepPlayer(g, input, dt)
  if (g.phase !== 'play') return g
  // Sparks also come out of the electrical box on their own on screens that ask for it.
  if (g.level.sparkEvery > 0) {
    g.sparkClock += dt
    const every = g.level.sparkEvery * Math.max(0.5, 1 - 0.1 * g.loop)
    if (g.sparkClock >= every) { g.sparkClock = 0; if (g.hazards.filter(h => h.kind === 'spark').length < Math.min(4, 2 + g.loop)) { spawn(g, 'spark'); g.events.push({ type: 'zap', x: g.level.box.x1, y: surfaceY(g.level.girders[0], g.level.box.x1) - 10 }) } }
  }
  for (const h of g.hazards) stepHazard(g, h, dt)
  g.hazards = g.hazards.filter(h => h.x > -100 && h.y < H + 30)
  checkContacts(g)
  if (g.phase !== 'play') return g
  // The doors clock: the bonus drains; at zero the doors open with the stage unfinished.
  g.doorsClock += dt
  while (g.doorsClock >= TUNING.doorsEvery) { g.doorsClock -= TUNING.doorsEvery; g.doors = Math.max(0, g.doors - TUNING.doorsStep) }
  if (g.doors <= 0) { die(g, 'doors'); return g }
  if (g.level.goal >= 0 ? g.player.girder === g.level.goal : g.sockets.length > 0 && g.sockets.every(Boolean)) {
    const bonus = g.doors
    g.phase = 'clear'; g.phaseAt = g.time
    addScore(g, bonus, g.player.x, g.player.y - 20, `PUERTAS +${bonus}`)
    g.events.push({ type: 'clear', bonus })
  }
  return g
}

/** Drains the events produced since the last call (sounds, popups, haptics). */
export function takeEvents(g: Game) { const e = g.events; g.events = []; return e }

/** Local record for this browser: best score and the furthest vuelta. */
export type Records = { best: number; loop: number; daily: { day: number; best: number } | null; ghost: { day: number; samples: number[] } | null }
export const emptyRecords = (): Records => ({ best: 0, loop: 0, daily: null, ghost: null })
export function recordRun(r: Records, g: Game, day: number | null): Records {
  const next: Records = { ...r, best: Math.max(r.best, g.score), loop: Math.max(r.loop, g.loop) }
  if (day !== null) next.daily = { day, best: Math.max(g.score, r.daily?.day === day ? r.daily.best : 0) }
  return next
}
