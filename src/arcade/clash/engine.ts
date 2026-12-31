/**
 * TEKNO K.O. (antes DANZ CLASH) — deterministic fixed-step fight engine (F0).
 *
 * Pure TypeScript: no DOM, no clocks and no Math.random. The same initial state
 * and the same per-frame inputs always produce the same states, which keeps the
 * door open to rollback netcode later and makes every rule testable.
 */
import { FIGHTERS, moveLength, type FighterDef, type MoveData, type MoveSlot } from './fighters.ts'

export const FPS = 60
export const STAGE = { width: 1400, left: 70, right: 1330, maxGap: 820 } as const
export const ROUND_FRAMES = 60 * FPS
export const INTRO_FRAMES = 90
/** The first round waits for the presentation of both fighters, then shows its own sign. */
export const FIRST_INTRO_FRAMES = 222
/** Frame of the first sign: the card of the presentation is gone by then. */
export const FIRST_SIGN = 156
export const KO_FRAMES = 130
/** Everything stops for a moment: when a DROP starts, on a K.O. and on the one that ends the match. */
export const FREEZE = { super: 24, ko: 22, last: 30 } as const
/** Freeze frames of a clean hit: the heavier the move, the longer both hold the pose. */
const IMPACT: Record<MoveSlot, number> = { jab: 6, low: 8, air: 8, heavy: 12, special: 13, special2: 13, antiair: 13, throw: 14, super: 3 }
/** A DROP keeps most of its damage for the last hit. */
const DROP_SHARE = [0.12, 0.12, 0.12, 0.14, 0.5]
/** Frames after pressing a button in which the direction still counts: thumbs rarely land together. */
const LATE_AIM = 3
export const ROUNDS_TO_WIN = 2
export const MAX_ROUNDS = 5
/** AL BEAT: 120 BPM at 60 Hz is one beat every 30 frames, with a ±3 frame window. One lucky hit is not
 *  rhythm: the reward starts with the second attack in a row on the beat. */
export const BEAT_FRAMES = 30
export const BEAT_WINDOW = 3
export const HYPE_MAX = 100
/** REMATE A COMPÁS: after a strong blow or a sweep that lands, one clean GOLPE on the beat. `rest` is how long the
 *  button has been quiet before, so mashing never finds it; `start` are the frames left until it lands. */
const ENCORE = { rest: 12, start: 5, hold: 14, power: 1.35, launch: 13 } as const
export const HYPE = { hit: 6, beatHit: 12, taken: 4, block: 3 } as const
export const BODY = { half: 45, stand: 260, crouch: 170 } as const
const GRAVITY = 1.1
const PUSH_MIN = 112
/** How close a grab starts, and how far it still reaches if the rival steps back meanwhile. */
export const THROW_RANGE = 128
const THROW_REACH = 145
const BUFFER_FRAMES = 8
const KNOCKDOWN_FRAMES = 48
/** On the floor: a tap back rolls away, a tap down stays a little longer. */
const WAKE = { from: 6, until: 30, roll: 120, wait: 12 } as const
/** Coming down from a jump leaves you open, twice as long if the kick touched nobody. */
const LANDING = 4
/** A blocked heavy or sweep: slower to recover and hardly pushed away, so the blocker can answer. */
const BLOCKED = { recovery: 3, push: 0.35 } as const
/** Stamina of the guard: blocking spends it and an empty guard breaks into a long stun. */
export const GUARD_MAX = 100
const GUARD_REST = 45
const DIZZY_FRAMES = 52
/** CORTE: pressing back this few frames before contact leaves the attacker open. */
export const CUT_WINDOW = 7
const CUT_REST = 18
const CUT_PENALTY = 16
/** Repeating one move back to back makes it slower, weaker and easier to punish. */
export const STALE_FRAMES = 110
const STALE_MAX = 5
/** A special tires even with other moves in between: the third one within the last few attacks. GOLPE and the blows with a
 *  direction do not, so whoever only knows those can still fight with them. */
const PAST = 6
/** An attack on the beat hits harder, from the second in a row. */
export const BEAT_POWER = 1.12
const DASH = { tap: 12, forward: 16, back: 18, speed: 2.4, free: 7, safe: 6 } as const
const CANCEL_FRAMES = 14
const JUGGLE_MAX = 5

export type PlayerId = 0 | 1
export type Axis = -1 | 0 | 1
export interface ClashInput { x: Axis; y: Axis; a: boolean; b: boolean; c: boolean }
export const NO_INPUT: Readonly<ClashInput> = Object.freeze({ x: 0, y: 0, a: false, b: false, c: false })

export type FighterState = 'idle' | 'walk' | 'crouch' | 'jump' | 'attack' | 'hitstun' | 'blockstun' | 'knockdown' | 'ko' | 'win' | 'dash' | 'backdash' | 'dizzy' | 'land'
export interface Fighter {
  def: FighterDef['id']
  x: number; y: number; vx: number; vy: number
  facing: 1 | -1
  hp: number
  hype: number
  state: FighterState
  frame: number
  stun: number
  move: MoveSlot | null
  moveHits: number
  moveOnBeat: boolean
  /** Attacks in a row started on the beat. */
  beats: number
  /** Frames left in which a clean GOLPE on the beat counts, and frames since the button last went down. */
  onTime: number
  quiet: number
  /** The current attack is the REMATE A COMPÁS. */
  encore: boolean
  /** How to leave the floor: straight up, rolling back or a little later. */
  wake: 0 | 'roll' | 'wait'
  armorUsed: boolean
  airUsed: boolean
  /** Jumps already done in the air. */
  airJumps: number
  crouchBlock: boolean
  pushVx: number
  pushFrames: number
  combo: number
  comboDamage: number
  rounds: number
  calm: number
  guard: number
  guardRest: number
  /** What the current attack touched; opens the cancel window. */
  contact: 'hit' | 'block' | null
  contactAge: number
  /** Extra recovery frames of the current attack (repetition or a CORTE). */
  extra: number
  /** Repetition level of the current attack, 0 = fresh. */
  rep: number
  lastSlot: MoveSlot | null
  streak: number
  sinceMove: number
  /** Last few attacks, while they follow one another. */
  past: MoveSlot[]
  /** Repetition count before the current attack, in case a late direction turns it into another. */
  before: [MoveSlot | null, number, number, number, MoveSlot[]]
  /** Attacks started this round; tells two uses of the same move apart. */
  attacks: number
  /** Frames holding back, and frames since it was last released. */
  backAge: number
  backRest: number
  /** Direction held when the last button went down, so a combo pressed during the freeze keeps it. */
  aimX: Axis
  aimY: Axis
  aimAge: number
  tapDir: Axis
  tapAge: number
  dash: Axis
  dashBuffer: number
  /** Frames left in which throws cannot connect (after getting up or leaving stun). */
  throwSafe: number
  buffer: { a: number; b: number; c: number }
  prev: ClashInput
}
export interface Projectile { owner: PlayerId; x: number; y: number; vx: number; w: number; h: number; life: number; onBeat: boolean; rep: number; /** Strength of the hit: less on the way back. */ power: number }
export type ClashEventType = 'round' | 'fight' | 'beat' | 'hit' | 'block' | 'armor' | 'throw' | 'super' | 'projectile' | 'clash' | 'swing' | 'ko' | 'timeup' | 'over' | 'jump' | 'land' | 'cut' | 'break' | 'tech' | 'dash' | 'buy' | 'back' | 'fall' | 'encore'
export interface ClashEvent { type: ClashEventType; counter?: boolean; stale?: boolean; /** Last hit of a DROP. */ final?: boolean; /** It was the REMATE A COMPÁS. */ encore?: boolean; /** Attack behind a swing, a hit or a block, and whose it is. */ slot?: MoveSlot; by?: FighterDef['id']; player: PlayerId; x: number; y: number; value?: number; onBeat?: boolean; move?: string }
export interface ClashOptions { p1: FighterDef['id']; p2: FighterDef['id']; training?: boolean }
export interface ClashState {
  frame: number
  round: number
  phase: 'intro' | 'fight' | 'ko' | 'over'
  phaseFrame: number
  timer: number
  hitstop: number
  training: boolean
  fighters: [Fighter, Fighter]
  projectiles: Projectile[]
  events: ClashEvent[]
  roundWinner: PlayerId | 'draw' | null
  winner: PlayerId | 'draw' | null
}

export const isOnBeat = (frame: number) => { const m = frame % BEAT_FRAMES; return m <= BEAT_WINDOW || m >= BEAT_FRAMES - BEAT_WINDOW }
export const defOf = (f: Fighter) => FIGHTERS[f.def]
/** Frames on the floor as if getting up straight away, so everybody draws the same rise. */
export const risen = (f: Fighter) => f.wake === 'wait' && f.frame > WAKE.until ? Math.max(WAKE.until, f.frame - WAKE.wait) : f.frame
export const moveOf = (f: Fighter): MoveData | null => f.move ? defOf(f).moves[f.move] : null

function makeFighter(def: FighterDef['id'], player: PlayerId): Fighter {
  return {
    def, x: player === 0 ? 480 : 920, y: 0, vx: 0, vy: 0, facing: player === 0 ? 1 : -1, hp: FIGHTERS[def].health, hype: 0,
    state: 'idle', frame: 0, stun: 0, move: null, moveHits: 0, moveOnBeat: false, beats: 0, onTime: 0, quiet: ENCORE.rest, encore: false, wake: 0, armorUsed: false, airUsed: false, airJumps: 0, crouchBlock: false,
    pushVx: 0, pushFrames: 0, combo: 0, comboDamage: 0, rounds: 0, calm: 0,
    guard: GUARD_MAX, guardRest: 0, contact: null, contactAge: 0, extra: 0, rep: 0, lastSlot: null, streak: 0, sinceMove: STALE_FRAMES, past: [], before: [null, 0, STALE_FRAMES, 0, []], attacks: 0,
    backAge: 0, backRest: CUT_REST, aimX: 0, aimY: 0, aimAge: 99, tapDir: 0, tapAge: 99, dash: 0, dashBuffer: 0, throwSafe: 0, buffer: { a: 0, b: 0, c: 0 }, prev: { ...NO_INPUT },
  }
}

export function createClash(options: ClashOptions): ClashState {
  const state: ClashState = {
    frame: 0, round: 1, phase: 'intro', phaseFrame: 0, timer: ROUND_FRAMES, hitstop: 0, training: Boolean(options.training),
    fighters: [makeFighter(options.p1, 0), makeFighter(options.p2, 1)], projectiles: [], events: [], roundWinner: null, winner: null,
  }
  if (state.training) { state.phase = 'fight'; state.fighters.forEach(f => { f.hype = HYPE_MAX }) }
  return state
}

export const cloneClash = (state: ClashState): ClashState => structuredClone(state)

function resetRound(state: ClashState) {
  state.fighters.forEach((f, index) => {
    const fresh = makeFighter(f.def, index as PlayerId)
    Object.assign(f, { ...fresh, hype: f.hype, rounds: f.rounds })
  })
  state.projectiles = []
  state.timer = ROUND_FRAMES
  state.phase = 'intro'
  state.phaseFrame = 0
  state.roundWinner = null
  state.round += 1
  state.events.push({ type: 'round', player: 0, x: 700, y: 200, value: state.round })
}

const grounded = (f: Fighter) => f.y <= 0 && f.vy <= 0
const crouching = (f: Fighter) => f.state === 'crouch' || (f.state === 'blockstun' && f.crouchBlock) || (f.state === 'attack' && (f.move === 'low' || (f.move === 'special2' && defOf(f).moves.special2.level === 'low')))

function invulnerable(f: Fighter) {
  if (f.state === 'knockdown' || f.state === 'ko') return true
  if (f.state === 'backdash' && f.frame <= DASH.safe) return true
  const move = moveOf(f)
  return Boolean(f.state === 'attack' && move?.invuln && f.frame >= move.invuln[0] && f.frame <= move.invuln[1])
}

export function hurtbox(f: Fighter) {
  const h = crouching(f) ? BODY.crouch : BODY.stand
  return { x0: f.x - BODY.half, x1: f.x + BODY.half, y0: f.y, y1: f.y + h }
}

export function hitbox(f: Fighter, move: MoveData) {
  const [forward, bottom, w, h] = move.box
  const x0 = f.facing > 0 ? f.x + forward : f.x - forward - w
  return { x0, x1: x0 + w, y0: f.y + bottom, y1: f.y + bottom + h }
}

const overlap = (a: { x0: number; x1: number; y0: number; y1: number }, b: { x0: number; x1: number; y0: number; y1: number }) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0

function startMove(state: ClashState, f: Fighter, slot: MoveSlot, player: PlayerId) {
  f.before = [f.lastSlot, f.streak, f.sinceMove, f.beats, f.past]
  f.state = 'attack'; f.move = slot; f.frame = 0; f.moveHits = 0; f.armorUsed = false; f.encore = false
  f.beats = !isOnBeat(state.frame) ? 0 : f.sinceMove < STALE_FRAMES ? f.beats + 1 : 1
  const { beat } = defOf(f).perk
  f.moveOnBeat = f.beats > (beat ? 0 : 1)
  if (beat && slot === 'special2' && f.beats) f.frame = beat
  f.streak = f.lastSlot === slot && f.sinceMove < STALE_FRAMES ? f.streak + 1 : 0
  const past = f.sinceMove < STALE_FRAMES ? f.past : []
  f.lastSlot = slot; f.sinceMove = 0; f.attacks += 1; f.contact = null; f.contactAge = 0
  // Three jabs in a row are fair game; any other move is stale from its second use.
  f.rep = slot === 'super' ? 0 : Math.min(STALE_MAX, Math.max(0, f.streak - (slot === 'jab' ? 2 : 0), RANK[slot] === 3 ? past.filter(m => m === slot).length - 1 : 0))
  f.past = [...past, slot].slice(-PAST)
  f.extra = f.rep * 3
  if (grounded(f)) f.vx = 0
  if (slot === 'air') f.airUsed = true
  if (slot === 'super') {
    f.hype -= HYPE_MAX
    state.hitstop = FREEZE.super
    state.events.push({ type: 'super', player, x: f.x, y: 200, move: defOf(f).moves.super.name })
  }
}

function setIdle(f: Fighter, input: ClashInput) {
  f.state = input.y === 1 ? 'crouch' : 'idle'; f.frame = 0; f.move = null; f.vx = 0
}

function readActions(f: Fighter, input: ClashInput, frame: number) {
  if (input.x === -f.facing) {
    // Tapping back over and over never earns a CORTE: it needs a rest first.
    f.backAge = f.backAge === 0 && f.backRest < CUT_REST ? 99 : f.backAge + 1
    f.backRest = 0
  } else { f.backAge = 0; f.backRest += 1 }
  f.tapAge += 1
  if (input.x !== 0 && input.x !== f.prev.x) {
    if (input.y === 0 && f.tapDir === input.x && f.tapAge <= DASH.tap) { f.dash = input.x; f.dashBuffer = 6 }
    f.tapDir = input.x; f.tapAge = 0
  }
  if ((input.a && !f.prev.a) || (input.b && !f.prev.b)) { f.aimX = input.x; f.aimY = input.y; f.aimAge = 0 }
  // A direction pressed a moment later counts too, also while the move waits to come out.
  else if (++f.aimAge <= LATE_AIM && (f.buffer.a > 0 || f.buffer.b > 0) && f.aimX === 0 && f.aimY === 0) { f.aimX = input.x; f.aimY = input.y }
  f.quiet += 1
  if (input.a && !f.prev.a) { f.buffer.a = BUFFER_FRAMES; f.onTime = f.quiet >= ENCORE.rest && isOnBeat(frame) ? BUFFER_FRAMES : 0; f.quiet = 0 }
  if (input.b && !f.prev.b) f.buffer.b = BUFFER_FRAMES
  if (input.c && !f.prev.c) f.buffer.c = BUFFER_FRAMES
}

function startAction(state: ClashState, f: Fighter, slot: MoveSlot, player: PlayerId) {
  f.buffer[slot === 'super' ? 'c' : slot === 'special' || slot === 'special2' || slot === 'antiair' ? 'b' : 'a'] = 0
  startMove(state, f, slot, player)
  return true
}

function act(state: ClashState, f: Fighter, input: ClashInput, player: PlayerId, grab: boolean) {
  const forward = input.x === f.facing
  const airborne = !grounded(f)
  if (airborne && f.state === 'jump' && input.y === -1 && f.prev.y !== -1 && f.airJumps < (defOf(f).perk.jumps ?? 0)) {
    f.airJumps += 1; f.frame = 0; f.vy = defOf(f).jumpVelocity * 0.72; f.vx = input.x * defOf(f).jumpSpeed
    state.events.push({ type: 'jump', player, x: f.x, y: f.y })
    return true
  }
  if (f.buffer.c && f.hype >= HYPE_MAX && !airborne) return startAction(state, f, 'super', player)
  if (f.buffer.b && !airborne) {
    const slot: MoveSlot = input.y === 1 ? 'antiair' : forward ? 'special2' : 'special'
    if (slot === 'special' && defOf(f).moves.special.projectile && state.projectiles.some(p => p.owner === player)) { f.buffer.b = 0; return false }
    return startAction(state, f, slot, player)
  }
  if (f.buffer.a) {
    if (airborne) { if (f.airUsed) { f.buffer.a = 0; return false } return startAction(state, f, 'air', player) }
    return startAction(state, f, input.y === 1 ? 'low' : forward && grab ? 'throw' : forward ? 'heavy' : 'jab', player)
  }
  return false
}

/** The button came first and the direction a couple of frames later: it was meant to be one press. */
function lateAim(state: ClashState, f: Fighter, input: ClashInput, player: PlayerId, grab: boolean) {
  if (f.frame > LATE_AIM || f.contact || !grounded(f) || f.aimX !== 0 || f.aimY !== 0 || (f.move !== 'jab' && f.move !== 'special')) return
  const down = input.y === 1, forward = input.x === f.facing
  if (!down && !forward) return
  const slot: MoveSlot = f.move === 'special' ? (down ? 'antiair' : 'special2') : down ? 'low' : grab ? 'throw' : 'heavy'
  const { moveOnBeat, beats } = f
  ;[f.lastSlot, f.streak, f.sinceMove, , f.past] = f.before
  startMove(state, f, slot, player)
  f.moveOnBeat = moveOnBeat; f.beats = beats; f.aimX = input.x; f.aimY = input.y
}
const canGrab = (f: Fighter, opp: Fighter) => Math.abs(opp.x - f.x) < THROW_RANGE + (defOf(f).perk.grip ?? 0) && grounded(opp) && opp.throwSafe <= 0 && !['hitstun', 'blockstun', 'knockdown', 'ko', 'dizzy'].includes(opp.state)

/** Cancel ladder: jab, then heavy or sweep (only if the jab landed), then a special, then the DROP. */
const RANK: Record<MoveSlot, number> = { jab: 1, low: 2, heavy: 2, special: 3, special2: 3, antiair: 3, super: 4, air: 9, throw: 9 }
function cancel(state: ClashState, f: Fighter, player: PlayerId) {
  if (!f.move || !f.contact || f.contactAge > CANCEL_FRAMES || !grounded(f)) return false
  const rank = f.encore ? 3.5 : RANK[f.move], foe = state.fighters[player === 0 ? 1 : 0], forward = f.aimX === f.facing, down = f.aimY === 1
  if (f.buffer.c && f.hype >= HYPE_MAX && rank < 4) return startAction(state, f, 'super', player)
  const { buy } = defOf(f).perk, paid = rank === 3 && buy !== undefined && f.contact === 'hit' && f.hype >= buy
  if (f.buffer.b && (rank < 3 || paid)) {
    const slot: MoveSlot = down ? 'antiair' : forward ? 'special2' : 'special'
    if (paid && slot === f.move) return false
    if (defOf(f).moves[slot].level === 'throw' || (slot === 'special' && defOf(f).moves.special.projectile && state.projectiles.some(p => p.owner === player))) return false
    if (paid) { f.hype -= buy!; state.events.push({ type: 'buy', player, x: f.x, y: 200, value: buy }) }
    return startAction(state, f, slot, player)
  }
  if (f.buffer.a && f.onTime > 0 && rank === 2 && f.contact === 'hit' && foe.state === 'hitstun') {
    startAction(state, f, 'heavy', player)
    // It always comes in time: the rival waits for the beat too.
    Object.assign(f, { encore: true, moveOnBeat: true, rep: 0, extra: 0, frame: Math.max(0, moveOf(f)!.startup - ENCORE.start), pushVx: f.facing * 7, pushFrames: 5 })
    foe.stun = Math.max(foe.stun, ENCORE.hold)
    state.events.push({ type: 'encore', player, x: f.x, y: 200 })
    return true
  }
  if (f.buffer.a && rank < 2 && f.contact === 'hit' && (forward || down)) return startAction(state, f, down ? 'low' : 'heavy', player)
  return false
}

function updateFighter(state: ClashState, player: PlayerId, input: ClashInput, live: boolean, grab: boolean) {
  const f = state.fighters[player]
  const def = defOf(f)
  if (live) readActions(f, input, state.frame); else input = NO_INPUT
  f.frame += 1
  if (f.state !== 'attack') f.sinceMove += 1
  if (f.contact) f.contactAge += 1
  if (f.throwSafe > 0) f.throwSafe -= 1
  if (f.guardRest > 0) f.guardRest -= 1
  else if (f.state !== 'blockstun' && f.guard < GUARD_MAX) f.guard = Math.min(GUARD_MAX, f.guard + 0.4 * (def.perk.rock?.[1] ?? 1))
  switch (f.state) {
    case 'hitstun':
      if (f.stun > 0) f.stun -= 1
      if (f.stun <= 0 && grounded(f)) { f.combo = 0; f.comboDamage = 0; f.throwSafe = 10; setIdle(f, input) }
      break
    case 'dizzy':
      if (--f.stun <= 0) { f.throwSafe = 10; setIdle(f, input) }
      break
    case 'dash': case 'backdash': {
      const back = f.state === 'backdash', length = back ? DASH.back : DASH.forward
      if (def.perk.ghost && !back) { const o = state.fighters[player === 0 ? 1 : 0]; f.facing = Math.sign(o.x - f.x) as 1 | -1 || f.facing }
      f.vx = (back ? -f.facing * def.backWalk : f.dash * def.walk) * DASH.speed * (f.frame > length - 5 ? 0.4 : 1)
      if (!back && f.frame > DASH.free && live && act(state, f, input, player, grab)) break
      if (f.frame >= length) setIdle(f, input)
      break
    }
    case 'blockstun':
      if (--f.stun <= 0) { f.throwSafe = 6; setIdle(f, input) }
      break
    case 'land':
      if (--f.stun <= 0) setIdle(f, input)
      break
    case 'knockdown':
      if (live && f.frame >= WAKE.from && f.frame <= WAKE.until) {
        if (input.y === 0 && input.x === -f.facing && f.prev.x !== input.x) f.wake = 'roll'
        else if (input.y === 1 && f.prev.y !== 1) f.wake = 'wait'
      }
      f.vx = f.wake === 'roll' && f.frame > WAKE.until ? -f.facing * WAKE.roll / (KNOCKDOWN_FRAMES - WAKE.until) : f.vx
      if (risen(f) >= KNOCKDOWN_FRAMES && f.hp > 0) { f.combo = 0; f.comboDamage = 0; f.throwSafe = 14; setIdle(f, input) }
      break
    case 'attack': {
      if (live && cancel(state, f, player)) break
      if (live) lateAim(state, f, input, player, grab)
      const move = moveOf(f)!
      const end = moveLength(move) + f.extra
      if (grounded(f) && move.advance && f.frame <= move.startup + move.active) f.vx = f.facing * move.advance
      else if (grounded(f)) f.vx = 0
      if (f.frame === move.startup && f.move !== 'super') state.events.push({ type: 'swing', player, x: f.x, y: 150, slot: f.move!, by: f.def })
      if (move.rise && f.frame === move.startup) { f.vy = move.rise; f.y = Math.max(f.y, 1) }
      if (live && move.projectile && f.frame === move.startup && !state.projectiles.some(p => p.owner === player)) {
        const p = move.projectile
        state.projectiles.push({ owner: player, x: f.x + f.facing * 60, y: p.y, vx: f.facing * p.speed, w: p.w, h: p.h, life: p.life, onBeat: f.moveOnBeat, rep: f.rep, power: 1 })
        state.events.push({ type: 'projectile', player, x: f.x, y: p.y })
      }
      if (f.frame > end && grounded(f) && f.move !== 'air') setIdle(f, input)
      break
    }
    case 'ko': case 'win': f.vx = grounded(f) ? 0 : f.vx; break
    default: {
      if (live && act(state, f, input, player, grab)) break
      if (!grounded(f)) break
      if (live && f.dashBuffer > 0) {
        f.dashBuffer = 0; f.state = f.dash === f.facing ? 'dash' : 'backdash'; f.frame = 0
        state.events.push({ type: 'dash', player, x: f.x, y: 0, value: f.dash })
        break
      }
      if (live && input.y === -1) {
        f.state = 'jump'; f.frame = 0; f.vy = def.jumpVelocity; f.y = 1; f.vx = input.x * def.jumpSpeed; f.airUsed = false; f.airJumps = 0
        state.events.push({ type: 'jump', player, x: f.x, y: 0 })
        break
      }
      if (input.y === 1) { if (f.state !== 'crouch') f.frame = 0; f.state = 'crouch'; f.vx = 0; break }
      if (input.x !== 0) { f.state = 'walk'; f.vx = input.x * (input.x === f.facing ? def.walk : def.backWalk); break }
      if (f.state !== 'idle') f.frame = 0
      f.state = 'idle'; f.vx = 0
    }
  }
  for (const key of ['a', 'b', 'c'] as const) if (f.buffer[key] > 0) f.buffer[key] -= 1
  if (f.onTime > 0) f.onTime -= 1
  if (f.dashBuffer > 0) f.dashBuffer -= 1
  f.prev = { ...input }
}

function physics(state: ClashState, player: PlayerId) {
  const f = state.fighters[player]
  const wasAir = !grounded(f)
  f.x += f.vx
  if (f.pushFrames > 0) { f.x += f.pushVx; f.pushFrames -= 1 }
  if (f.y > 0 || f.vy > 0) { f.y += f.vy; f.vy -= GRAVITY }
  if (f.y <= 0 && wasAir) {
    f.y = 0; f.vy = 0
    if (f.state === 'hitstun' || (f.state === 'ko')) { state.events.push({ type: 'fall', player, x: f.x, y: 0, value: f.state === 'ko' ? 1 : 0 }); if (f.state === 'hitstun') { f.state = 'knockdown'; f.frame = 0; f.wake = 0 } f.vx = 0 }
    else if (f.state === 'jump' || (f.state === 'attack' && (f.move === 'air' || f.move === 'antiair'))) {
      if (f.state === 'attack' && f.move === 'antiair' && f.frame <= moveLength(moveOf(f)!) + f.extra) { f.vx = 0 }
      else { f.stun = f.state === 'attack' && !f.contact ? LANDING * 2 : LANDING; f.state = 'land'; f.frame = 0; f.move = null; f.vx = 0 }
      state.events.push({ type: 'land', player, x: f.x, y: 0 })
    }
  }
  if (f.y < 0) f.y = 0
  f.x = Math.max(STAGE.left, Math.min(STAGE.right, f.x))
}

/** Whole 64ths of a pixel, measured from the middle: rounding dust never decides a hit. */
function snap(state: ClashState) {
  const middle = STAGE.width / 2
  for (const f of state.fighters) f.x = middle + Math.sign(f.x - middle) * Math.round(Math.abs(f.x - middle) * 64) / 64
}

/** Nobody leaves the picture: past the widest gap, each gives back what they walked away. */
function leash(state: ClashState, from: number[]) {
  const [a, b] = state.fighters, over = Math.abs(b.x - a.x) - STAGE.maxGap
  if (over <= 0) return
  const side = Math.sign(b.x - a.x), awayA = Math.max(0, (from[0] - a.x) * side), awayB = Math.max(0, (b.x - from[1]) * side), away = awayA + awayB
  const share = (part: number) => Math.round(over * (away ? part / away : 0.5) * 64) / 64
  a.x += side * share(awayA); b.x -= side * share(awayB)
}

function separate(state: ClashState) {
  const [a, b] = state.fighters
  if (a.y > 110 || b.y > 110) return
  if (state.fighters.some(f => f.state === 'dash' && defOf(f).perk.ghost)) return
  const dx = b.x - a.x
  const gap = Math.abs(dx)
  if (gap >= PUSH_MIN) return
  // One exactly on top of the other: whoever is higher comes out towards the middle.
  const dir = Math.sign(dx) || (a.x < STAGE.width / 2 ? 1 : -1) * (a.y > b.y ? -1 : 1)
  const push = (PUSH_MIN - gap) / 2
  a.x -= dir * push; b.x += dir * push
  for (const f of state.fighters) f.x = Math.max(STAGE.left, Math.min(STAGE.right, f.x))
  // A fighter pinned against a wall pushes the other one out instead.
  if (Math.abs(b.x - a.x) < PUSH_MIN) {
    if (a.x <= STAGE.left || a.x >= STAGE.right) b.x = a.x + dir * PUSH_MIN
    else a.x = b.x - dir * PUSH_MIN
  }
}

function faceEachOther(state: ClashState) {
  const [a, b] = state.fighters
  for (const [f, o] of [[a, b], [b, a]] as const) {
    if (grounded(f) && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'land') && Math.abs(o.x - f.x) > 1) f.facing = o.x > f.x ? 1 : -1
  }
}

function canBlock(f: Fighter, input: ClashInput, level: MoveData['level']) {
  if (!grounded(f) || !(['idle', 'walk', 'crouch', 'blockstun'].includes(f.state) || (f.state === 'land' && f.stun <= LANDING))) return false
  if (input.x !== -f.facing) return false
  if (level === 'throw') return false
  if (level === 'low') return input.y === 1
  if (level === 'high') return input.y !== 1
  return true
}

function addHype(f: Fighter, amount: number) { f.hype = Math.min(HYPE_MAX, f.hype + amount) }

/** Caught in the middle of an attack that has not touched anything yet. */
const openTo = (d: Fighter) => d.state === 'attack' && !d.contact
/** Damage of one hit of a DROP: the whole adds up to what five equal hits did, combo scaling included. */
function dropDamage(move: MoveData, combo: number, hit: number, fade?: number) {
  const n = move.hits ?? 1; let whole = 0
  for (let i = 0; i < n; i++) whole += move.damage * comboScale(combo - hit + i, fade)
  return whole * (n === DROP_SHARE.length ? DROP_SHARE[hit] : 1 / n)
}
const comboScale = (combo: number, fade = 0.1) => Math.max(0.4, 1 - fade * Math.max(0, combo))

function applyContact(state: ClashState, attackerId: PlayerId, move: MoveData, onBeat: boolean, defenderInput: ClashInput, isSuper: boolean, fromX: number, rep: number, slot: MoveSlot, hit = 0, ranged = false, counter = openTo(state.fighters[attackerId === 0 ? 1 : 0]), power = 1) {
  const attacker = state.fighters[attackerId], defenderId: PlayerId = attackerId === 0 ? 1 : 0, d = state.fighters[defenderId]
  const away = Math.sign(d.x - fromX) || attacker.facing
  const { perk } = defOf(attacker), hold = defOf(d).perk.rock?.[0] ?? 1
  const fresh = (1 - 0.17 * rep) * power * (perk.far && !ranged && Math.abs(d.x - attacker.x) >= perk.far[0] ? 1 + perk.far[1] : 1)
  const final = isSuper && hit === (move.hits ?? 1) - 1, by = attacker.def
  if (move.level === 'throw') {
    // Pressing GOLPE at the same moment breaks the grab: both step away unhurt.
    if (d.buffer.a > 0 || (d.state === 'attack' && d.frame <= 6 && (d.move === 'jab' || d.move === 'throw' || d.move === 'heavy'))) {
      for (const f of [attacker, d]) { setIdle(f, NO_INPUT); f.buffer.a = 0; f.throwSafe = 20; f.pushFrames = 10 }
      d.pushVx = away * 9; attacker.pushVx = -away * 9
      state.hitstop = 6
      state.events.push({ type: 'tech', player: defenderId, x: (attacker.x + d.x) / 2, y: 170 })
      return
    }
    const damage = Math.round(move.damage * fresh)
    attacker.contact = 'hit'
    d.hp = Math.max(0, d.hp - damage)
    d.state = 'hitstun'; d.frame = 0; d.stun = move.hitstun; d.vy = 11; d.y = Math.max(1, d.y); d.move = null
    d.pushVx = away * move.push; d.pushFrames = 10
    d.combo += 1; d.comboDamage += damage
    addHype(attacker, onBeat ? HYPE.beatHit : HYPE.hit); addHype(d, HYPE.taken)
    state.hitstop = IMPACT.throw
    state.events.push({ type: 'throw', player: attackerId, x: d.x, y: 150, value: damage, onBeat, slot, by })
    return
  }
  if (canBlock(d, defenderInput, move.level)) {
    const chip = isSuper ? Math.round(dropDamage(move, hit, hit, perk.fade) * 0.15) : 0
    const cut = !isSuper && d.backAge > 0 && d.backAge <= CUT_WINDOW + (defOf(d).perk.cut ?? 0)
    d.hp = Math.max(0, d.hp - chip)
    d.state = 'blockstun'; d.frame = 0; d.stun = cut ? 4 : Math.max(4, move.blockstun - rep); d.crouchBlock = defenderInput.y === 1; d.vx = 0
    state.hitstop = Math.max(state.hitstop, cut ? 9 : isSuper && !final ? 3 : 5)
    if (cut) {
      d.backAge = 99
      if (!ranged) { attacker.extra += CUT_PENALTY; attacker.contact = null }
      addHype(d, HYPE.beatHit)
      state.events.push({ type: 'cut', player: defenderId, x: d.x - away * 40, y: d.y + 170 })
    } else {
      if (!ranged) {
        attacker.contact = 'block'; attacker.contactAge = 0
        // The blocker holds the ground; whoever attacks a guard is the one pushed away.
        const open = slot === 'heavy' || slot === 'low'
        if (open) attacker.extra += BLOCKED.recovery
        if ((move.hits ?? 1) === 1) { attacker.pushVx = -away * (Math.abs(move.push) * (open ? BLOCKED.push : 0.7) + 1 + rep); attacker.pushFrames = 8 }
      }
      d.pushVx = away * Math.abs(move.push) * 0.6 * hold; d.pushFrames = 8
      d.guard -= (4 + move.damage * 0.15) * fresh * (1 + (perk.grind ?? 0)); d.guardRest = GUARD_REST
      addHype(d, HYPE.block)
    }
    state.events.push({ type: 'block', player: attackerId, x: d.x - away * 30, y: d.y + 150, value: chip, slot, by })
    if (d.guard <= 0) {
      d.guard = GUARD_MAX; d.state = 'dizzy'; d.frame = 0; d.stun = DIZZY_FRAMES
      state.hitstop = Math.max(state.hitstop, 14)
      state.events.push({ type: 'break', player: attackerId, x: d.x, y: d.y + 200 })
    }
    return
  }
  const dMove = moveOf(d)
  if (d.state === 'attack' && dMove?.armor && !d.armorUsed && d.frame >= dMove.armor[0] && d.frame <= dMove.armor[1]) {
    const damage = Math.round(move.damage * 0.5)
    d.armorUsed = true; d.hp = Math.max(0, d.hp - damage)
    state.hitstop = Math.max(state.hitstop, 8)
    state.events.push({ type: 'armor', player: defenderId, x: d.x, y: d.y + 150, value: damage })
    return
  }
  const encore = attacker.encore && slot === 'heavy'
  // Catching the rival in the middle of an attack hurts more and holds longer.
  const damage = Math.round((isSuper ? dropDamage(move, d.combo, hit, perk.fade) : move.damage * comboScale(d.combo, perk.fade) * (onBeat && !encore ? BEAT_POWER : 1)) * fresh * (counter ? 1.2 : 1) * (encore ? ENCORE.power : 1))
  if (!ranged) { attacker.contact = 'hit'; attacker.contactAge = 0 }
  d.hp = Math.max(0, d.hp - damage)
  d.combo += 1; d.comboDamage += damage
  d.state = 'hitstun'; d.frame = 0; d.stun = Math.max(6, move.hitstun - rep * 2 + (counter ? 6 : 0)); d.move = null; d.vx = 0
  if (final) { d.vy = 13; d.y = Math.max(d.y, 1) }
  // The first hits of a DROP hold the rival on the floor: the one that sends them flying is the last.
  else if (isSuper && grounded(d)) { d.vy = 0 }
  else if (encore) { d.vy = ENCORE.launch; d.y = Math.max(d.y, 1) }
  else if (move.launch || !grounded(d)) { d.vy = move.launch ?? 7; d.y = Math.max(d.y, 1) }
  else if (move.knockdown) { d.vy = 8; d.y = 1 }
  d.pushVx = away * move.push * (d.y > 0 ? 1 : hold); d.pushFrames = 8
  if (!isSuper) addHype(attacker, onBeat ? HYPE.beatHit : HYPE.hit)
  addHype(d, HYPE.taken)
  state.hitstop = Math.max(state.hitstop, final ? 18 : encore ? 16 : (move.hits ?? 1) > 1 && !isSuper ? IMPACT.jab : IMPACT[slot] + (counter ? 3 : 0))
  state.events.push({ type: 'hit', player: attackerId, x: d.x - away * 20, y: d.y + 150, value: damage, onBeat: onBeat && !isSuper, counter, stale: rep > 0, final, encore, slot, by })
}

function resolveAttacks(state: ClashState, inputs: [ClashInput, ClashInput]) {
  const hits: Array<{ grab: boolean; land: () => void }> = []
  for (const player of [0, 1] as const) {
    const f = state.fighters[player], d = state.fighters[player === 0 ? 1 : 0]
    if (f.state !== 'attack') continue
    const move = moveOf(f)!
    if (move.projectile) continue
    const activeFrame = f.frame - move.startup
    if (activeFrame < 1 || activeFrame > move.active) continue
    const total = move.hits ?? 1
    const index = Math.min(total - 1, Math.floor((activeFrame - 1) / (move.active / total)))
    if (index < f.moveHits) continue
    if (invulnerable(d) || (f.move !== 'super' && d.combo >= JUGGLE_MAX && !grounded(d))) continue
    if (move.level === 'throw') {
      const ok = Math.abs(d.x - f.x) < THROW_REACH + (defOf(f).perk.grip ?? 0) && grounded(d) && d.throwSafe <= 0 && ['idle', 'walk', 'crouch', 'attack', 'dash', 'backdash', 'dizzy', 'land'].includes(d.state)
      if (!ok) continue
    } else if (!overlap(hitbox(f, move), hurtbox(d))) continue
    f.moveHits = index + 1
    const isSuper = f.move === 'super'
    // Both contacts of a trade are measured before either lands, so no seat has priority.
    const slot = f.move!, counter = openTo(d)
    hits.push({ grab: move.level === 'throw', land: () => applyContact(state, player, move, f.moveOnBeat, inputs[player === 0 ? 1 : 0], isSuper, f.x, f.rep, slot, index, false, counter) })
  }
  if (hits.length === 2 && hits.some(h => h.grab)) {
    // Two grabs at once let go; a strike beats a grab.
    if (hits.every(h => h.grab)) { state.fighters[1].buffer.a = 1; hits.length = 1 }
    else hits.splice(hits.findIndex(h => h.grab), 1)
  }
  hits.forEach(h => h.land())
}

/** Frames left when a shot that comes back turns round by itself. */
const AXE_TURN = 55
/** `spent`: it already hit on the way out, so it only flies home. */
function turnBack(p: Projectile, power: number, spent = false) { p.vx = -p.vx * 1.1; p.power = spent ? 0 : power }

function updateProjectiles(state: ClashState, inputs: [ClashInput, ClashInput]) {
  for (const p of state.projectiles) {
    const owner = state.fighters[p.owner], target = state.fighters[p.owner === 0 ? 1 : 0], { back } = defOf(owner).perk, seek = defOf(owner).moves.special.projectile?.seek
    p.x += p.vx; p.life -= 1
    if (seek && Math.sign(target.x - p.x) === Math.sign(p.vx)) p.y += Math.max(-seek, Math.min(seek, Math.max(60, target.y + 130) - p.y))
    if (!back) continue
    // The axe turns round near the edge or when it runs out of strength, and ends in the hand.
    if (p.power === 1) { if (p.life <= AXE_TURN || p.x < 40 || p.x > STAGE.width - 40) turnBack(p, back) }
    else if (Math.sign(owner.x - p.x) !== Math.sign(p.vx)) { p.life = 0; state.events.push({ type: 'back', player: p.owner, x: owner.x, y: p.y }) }
    else p.life = Math.max(p.life, 2)
  }
  const [a, b] = [state.projectiles.find(p => p.owner === 0), state.projectiles.find(p => p.owner === 1)]
  if (a && b && Math.abs(a.x - b.x) < (a.w + b.w) / 2) {
    a.life = 0; b.life = 0
    state.events.push({ type: 'clash', player: 0, x: (a.x + b.x) / 2, y: a.y })
  }
  for (const p of state.projectiles) {
    if (p.life <= 0 || p.power === 0) continue
    const targetId: PlayerId = p.owner === 0 ? 1 : 0, target = state.fighters[targetId]
    if (invulnerable(target)) continue
    const box = { x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y - p.h / 2, y1: p.y + p.h / 2 }
    if (!overlap(box, hurtbox(target))) continue
    const { moves: { special }, perk: { back } } = defOf(state.fighters[p.owner]), { power, vx } = p
    if (back) { if (power === 1) turnBack(p, back, true); else p.power = 0 } else p.life = 0
    applyContact(state, p.owner, special, p.onBeat, inputs[targetId], false, p.x - vx * 40, p.rep, 'special', 0, true, undefined, power)
  }
  state.projectiles = state.projectiles.filter(p => p.life > 0 && p.x > 0 && p.x < STAGE.width)
}

function checkRoundEnd(state: ClashState) {
  const [a, b] = state.fighters
  if (state.training) {
    for (const f of state.fighters) {
      if (f.hp <= 0) f.hp = 1
      f.calm = f.state === 'idle' || f.state === 'crouch' || f.state === 'walk' ? f.calm + 1 : 0
      if (f.calm > 60) f.hp = defOf(f).health
      if (state.frame % 2 === 0) addHype(f, 1)
    }
    return
  }
  const koA = a.hp <= 0, koB = b.hp <= 0
  const timeUp = state.timer <= 0
  if (!koA && !koB && !timeUp) return
  let winner: PlayerId | 'draw'
  if (koA || koB) winner = koA && koB ? 'draw' : koA ? 1 : 0
  else {
    const ra = a.hp / defOf(a).health, rb = b.hp / defOf(b).health
    winner = ra === rb ? 'draw' : ra > rb ? 0 : 1
    state.events.push({ type: 'timeup', player: 0, x: 700, y: 200 })
  }
  state.phase = 'ko'; state.phaseFrame = 0; state.roundWinner = winner; state.projectiles = []
  for (const [index, f] of state.fighters.entries()) {
    if (f.hp <= 0) { f.state = 'ko'; f.frame = 0; f.vy = Math.max(f.vy, 9); f.y = Math.max(1, f.y); f.vx = 0 }
    else if (winner === index) f.buffer = { a: 0, b: 0, c: 0 }
  }
  if (winner !== 'draw') state.fighters[winner].rounds += 1
  if (koA || koB) state.hitstop = state.fighters.some(f => f.rounds >= ROUNDS_TO_WIN) ? FREEZE.last : FREEZE.ko
  state.events.push({ type: 'ko', player: winner === 'draw' ? 0 : winner, x: 700, y: 200, value: winner === 'draw' ? -1 : winner })
}

/** Advance one 60 Hz frame. Mutates and returns the same state object. */
export function stepClash(state: ClashState, inputs: [ClashInput, ClashInput]): ClashState {
  state.events = []
  if (state.phase === 'over') return state
  state.frame += 1
  if (state.phase === 'fight' && state.frame % BEAT_FRAMES === 0) state.events.push({ type: 'beat', player: 0, x: 700, y: 0, value: state.frame / BEAT_FRAMES })
  if (state.hitstop > 0) {
    state.hitstop -= 1
    // Presses during hit-stop are kept in the buffer so fast taps are not lost.
    state.fighters.forEach((f, i) => { if (state.phase === 'fight') readActions(f, inputs[i], state.frame); f.prev = { ...inputs[i] } })
    return state
  }
  state.phaseFrame += 1
  if (state.phase === 'intro' && state.round === 1 && state.phaseFrame === FIRST_SIGN) state.events.push({ type: 'round', player: 0, x: 700, y: 200, value: 1 })
  if (state.phase === 'intro' && state.phaseFrame >= (state.round === 1 ? FIRST_INTRO_FRAMES : INTRO_FRAMES)) {
    state.phase = 'fight'; state.phaseFrame = 0
    state.events.push({ type: 'fight', player: 0, x: 700, y: 200 })
  }
  const live = state.phase === 'fight'
  // Whether each one can grab is decided before either moves, so both see the same picture.
  const [a, b] = state.fighters, grabs = [canGrab(a, b), canGrab(b, a)], from = [a.x, b.x]
  updateFighter(state, 0, inputs[0], live, grabs[0])
  updateFighter(state, 1, inputs[1], live, grabs[1])
  physics(state, 0)
  physics(state, 1)
  snap(state)
  leash(state, from)
  separate(state)
  snap(state)
  faceEachOther(state)
  if (live) {
    resolveAttacks(state, inputs)
    updateProjectiles(state, inputs)
    if (!state.training) state.timer -= 1
    checkRoundEnd(state)
  } else if (state.phase === 'ko') {
    const w = state.roundWinner
    if (w !== null && w !== 'draw') { const f = state.fighters[w]; if (grounded(f) && f.state !== 'attack') f.state = 'win' }
    if (state.phaseFrame >= KO_FRAMES) {
      const done = a.rounds >= ROUNDS_TO_WIN || b.rounds >= ROUNDS_TO_WIN || state.round >= MAX_ROUNDS
      if (done) {
        state.phase = 'over'
        state.winner = a.rounds === b.rounds ? 'draw' : a.rounds > b.rounds ? 0 : 1
        state.events.push({ type: 'over', player: state.winner === 'draw' ? 0 : state.winner, x: 700, y: 200 })
      } else resetRound(state)
    }
  }
  return state
}

export const clashSignature = (state: ClashState) => JSON.stringify({ ...state, events: undefined })
