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
export const KO_FRAMES = 150
export const ROUNDS_TO_WIN = 2
export const MAX_ROUNDS = 5
/** AL BEAT: 120 BPM at 60 Hz is one beat every 30 frames, with a ±4 frame window. */
export const BEAT_FRAMES = 30
export const BEAT_WINDOW = 4
export const HYPE_MAX = 100
export const HYPE = { hit: 6, beatHit: 12, taken: 4, block: 3 } as const
export const BODY = { half: 45, stand: 260, crouch: 170 } as const
const GRAVITY = 1.1
const PUSH_MIN = 90
const THROW_RANGE = 150
const BUFFER_FRAMES = 8
const KNOCKDOWN_FRAMES = 48

export type PlayerId = 0 | 1
export type Axis = -1 | 0 | 1
export interface ClashInput { low?: boolean; x: Axis; y: Axis; a: boolean; b: boolean; c: boolean }
export const NO_INPUT: Readonly<ClashInput> = Object.freeze({ x: 0, y: 0, a: false, b: false, c: false })

export type FighterState = 'idle' | 'walk' | 'crouch' | 'jump' | 'attack' | 'hitstun' | 'blockstun' | 'knockdown' | 'ko' | 'win'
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
  armorUsed: boolean
  airUsed: boolean
  crouchBlock: boolean
  pushVx: number
  pushFrames: number
  combo: number
  comboDamage: number
  rounds: number
  calm: number
  buffer: { a: number; b: number; c: number; low: number }
  prev: ClashInput
}
export interface Projectile { owner: PlayerId; x: number; y: number; vx: number; w: number; h: number; life: number; onBeat: boolean }
export type ClashEventType = 'round' | 'fight' | 'beat' | 'hit' | 'block' | 'armor' | 'throw' | 'super' | 'projectile' | 'clash' | 'whiff' | 'ko' | 'timeup' | 'over' | 'jump' | 'land'
export interface ClashEvent { type: ClashEventType; player: PlayerId; x: number; y: number; value?: number; onBeat?: boolean; move?: string }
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
export const moveOf = (f: Fighter): MoveData | null => f.move ? defOf(f).moves[f.move] : null

function makeFighter(def: FighterDef['id'], player: PlayerId): Fighter {
  return {
    def, x: player === 0 ? 480 : 920, y: 0, vx: 0, vy: 0, facing: player === 0 ? 1 : -1, hp: FIGHTERS[def].health, hype: 0,
    state: 'idle', frame: 0, stun: 0, move: null, moveHits: 0, moveOnBeat: false, armorUsed: false, airUsed: false, crouchBlock: false,
    pushVx: 0, pushFrames: 0, combo: 0, comboDamage: 0, rounds: 0, calm: 0, buffer: { a: 0, b: 0, c: 0, low: 0 }, prev: { ...NO_INPUT },
  }
}

export function createClash(options: ClashOptions): ClashState {
  const state: ClashState = {
    frame: 0, round: 1, phase: 'intro', phaseFrame: 0, timer: ROUND_FRAMES, hitstop: 0, training: Boolean(options.training),
    fighters: [makeFighter(options.p1, 0), makeFighter(options.p2, 1)], projectiles: [], events: [], roundWinner: null, winner: null,
  }
  state.events.push({ type: 'round', player: 0, x: 700, y: 200, value: 1 })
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
  f.state = 'attack'; f.move = slot; f.frame = 0; f.moveHits = 0; f.armorUsed = false
  f.moveOnBeat = isOnBeat(state.frame)
  if (grounded(f)) f.vx = 0
  if (slot === 'air') f.airUsed = true
  if (slot === 'super') {
    f.hype -= HYPE_MAX
    state.events.push({ type: 'super', player, x: f.x, y: 200, move: defOf(f).moves.super.name })
  }
}

function setIdle(f: Fighter, input: ClashInput) {
  f.state = input.y === 1 ? 'crouch' : 'idle'; f.frame = 0; f.move = null; f.vx = 0
}

function readActions(f: Fighter, input: ClashInput) {
  if (input.low && !f.prev.low) f.buffer.low = BUFFER_FRAMES
  if (input.a && !f.prev.a) f.buffer.a = BUFFER_FRAMES
  if (input.b && !f.prev.b) f.buffer.b = BUFFER_FRAMES
  if (input.c && !f.prev.c) f.buffer.c = BUFFER_FRAMES
}

function act(state: ClashState, f: Fighter, opp: Fighter, input: ClashInput, player: PlayerId) {
  const forward = input.x === f.facing
  const airborne = !grounded(f)
  if (f.buffer.c && f.hype >= HYPE_MAX && !airborne) { f.buffer.c = 0; startMove(state, f, 'super', player); return true }
  if (f.buffer.b && !airborne) {
    f.buffer.b = 0
    const mine = state.projectiles.some(p => p.owner === player)
    const slot: MoveSlot = input.y === 1 ? 'antiair' : forward ? 'special2' : 'special'
    if (slot === 'special' && defOf(f).moves.special.projectile && mine) return false
    startMove(state, f, slot, player); return true
  }
  if (f.buffer.a || f.buffer.low) {
    const sweep = f.buffer.low > 0
    f.buffer.low = 0
    f.buffer.a = 0
    if (airborne) { if (f.airUsed) return false; startMove(state, f, 'air', player); return true }
    const near = Math.abs(opp.x - f.x) < THROW_RANGE && grounded(opp) && !['hitstun', 'blockstun', 'knockdown', 'ko'].includes(opp.state)
    startMove(state, f, sweep || input.y === 1 ? 'low' : forward && near ? 'throw' : forward ? 'heavy' : 'jab', player)
    return true
  }
  return false
}

function updateFighter(state: ClashState, player: PlayerId, input: ClashInput, live: boolean) {
  const f = state.fighters[player], opp = state.fighters[player === 0 ? 1 : 0]
  const def = defOf(f)
  if (live) readActions(f, input); else input = NO_INPUT
  f.frame += 1
  switch (f.state) {
    case 'hitstun':
      if (f.stun > 0) f.stun -= 1
      if (f.stun <= 0 && grounded(f)) { f.combo = 0; f.comboDamage = 0; setIdle(f, input) }
      break
    case 'blockstun':
      if (--f.stun <= 0) setIdle(f, input)
      break
    case 'knockdown':
      if (f.frame >= KNOCKDOWN_FRAMES && f.hp > 0) { f.combo = 0; f.comboDamage = 0; setIdle(f, input) }
      break
    case 'attack': {
      const move = moveOf(f)!
      const end = moveLength(move)
      if (grounded(f) && move.advance && f.frame <= move.startup + move.active) f.vx = f.facing * move.advance
      else if (grounded(f)) f.vx = 0
      if (move.rise && f.frame === move.startup) { f.vy = move.rise; f.y = Math.max(f.y, 1) }
      if (move.projectile && f.frame === move.startup && !state.projectiles.some(p => p.owner === player)) {
        const p = move.projectile
        state.projectiles.push({ owner: player, x: f.x + f.facing * 60, y: p.y, vx: f.facing * p.speed, w: p.w, h: p.h, life: p.life, onBeat: f.moveOnBeat })
        state.events.push({ type: 'projectile', player, x: f.x, y: p.y })
      }
      if (f.frame > end && grounded(f) && f.move !== 'air') setIdle(f, input)
      break
    }
    case 'ko': case 'win': f.vx = grounded(f) ? 0 : f.vx; break
    default: {
      if (live && act(state, f, opp, input, player)) break
      if (!grounded(f)) break
      if (live && input.y === -1) {
        f.state = 'jump'; f.frame = 0; f.vy = def.jumpVelocity; f.y = 1; f.vx = input.x * def.jumpSpeed; f.airUsed = false
        state.events.push({ type: 'jump', player, x: f.x, y: 0 })
        break
      }
      if (input.y === 1) { if (f.state !== 'crouch') f.frame = 0; f.state = 'crouch'; f.vx = 0; break }
      if (input.x !== 0) { f.state = 'walk'; f.vx = input.x * (input.x === f.facing ? def.walk : def.backWalk); break }
      if (f.state !== 'idle') f.frame = 0
      f.state = 'idle'; f.vx = 0
    }
  }
  for (const key of ['a', 'b', 'c', 'low'] as const) if (f.buffer[key] > 0) f.buffer[key] -= 1
  f.prev = { ...input }
}

function physics(state: ClashState, player: PlayerId) {
  const f = state.fighters[player], opp = state.fighters[player === 0 ? 1 : 0]
  const wasAir = !grounded(f)
  f.x += f.vx
  if (f.pushFrames > 0) { f.x += f.pushVx; f.pushFrames -= 1 }
  if (f.y > 0 || f.vy > 0) { f.y += f.vy; f.vy -= GRAVITY }
  if (f.y <= 0 && wasAir) {
    f.y = 0; f.vy = 0
    if (f.state === 'hitstun' || (f.state === 'ko')) { if (f.state === 'hitstun') { f.state = 'knockdown'; f.frame = 0 } f.vx = 0 }
    else if (f.state === 'jump' || (f.state === 'attack' && (f.move === 'air' || f.move === 'antiair'))) {
      if (f.state === 'attack' && f.move === 'antiair' && f.frame <= moveLength(moveOf(f)!)) { f.vx = 0 }
      else { f.state = 'idle'; f.frame = 0; f.move = null; f.vx = 0 }
      state.events.push({ type: 'land', player, x: f.x, y: 0 })
    }
  }
  if (f.y < 0) f.y = 0
  f.x = Math.max(STAGE.left, Math.min(STAGE.right, f.x))
  f.x = Math.max(opp.x - STAGE.maxGap, Math.min(opp.x + STAGE.maxGap, f.x))
}

function separate(state: ClashState) {
  const [a, b] = state.fighters
  if (a.y > 110 || b.y > 110) return
  const dx = b.x - a.x
  const gap = Math.abs(dx)
  if (gap >= PUSH_MIN) return
  const dir = dx === 0 ? (a.facing > 0 ? 1 : -1) : Math.sign(dx)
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
    if (grounded(f) && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch') && Math.abs(o.x - f.x) > 1) f.facing = o.x > f.x ? 1 : -1
  }
}

function canBlock(f: Fighter, input: ClashInput, level: MoveData['level']) {
  if (!grounded(f) || !['idle', 'walk', 'crouch', 'blockstun'].includes(f.state)) return false
  if (input.x !== -f.facing) return false
  if (level === 'throw') return false
  if (level === 'low') return input.y === 1
  if (level === 'high') return input.y !== 1
  return true
}

function addHype(f: Fighter, amount: number) { f.hype = Math.min(HYPE_MAX, f.hype + amount) }

function applyContact(state: ClashState, attackerId: PlayerId, move: MoveData, onBeat: boolean, defenderInput: ClashInput, isSuper: boolean, fromX: number) {
  const attacker = state.fighters[attackerId], defenderId: PlayerId = attackerId === 0 ? 1 : 0, d = state.fighters[defenderId]
  const away = d.x >= fromX ? 1 : -1
  if (move.level === 'throw') {
    const damage = move.damage
    d.hp = Math.max(0, d.hp - damage)
    d.state = 'hitstun'; d.frame = 0; d.stun = move.hitstun; d.vy = 11; d.y = Math.max(1, d.y); d.move = null
    d.pushVx = away * move.push; d.pushFrames = 10
    d.combo += 1; d.comboDamage += damage
    addHype(attacker, onBeat ? HYPE.beatHit : HYPE.hit); addHype(d, HYPE.taken)
    state.hitstop = 8
    state.events.push({ type: 'throw', player: attackerId, x: d.x, y: 150, value: damage, onBeat })
    return
  }
  if (canBlock(d, defenderInput, move.level)) {
    const chip = isSuper ? Math.round(move.damage * 0.15) : 0
    d.hp = Math.max(0, d.hp - chip)
    d.state = 'blockstun'; d.frame = 0; d.stun = move.blockstun; d.crouchBlock = defenderInput.y === 1; d.vx = 0
    d.pushVx = away * move.push; d.pushFrames = 8
    addHype(d, HYPE.block)
    state.hitstop = Math.max(state.hitstop, isSuper ? 3 : 5)
    state.events.push({ type: 'block', player: attackerId, x: d.x - away * 30, y: d.y + 150, value: chip })
    return
  }
  const dMove = moveOf(d)
  if (d.state === 'attack' && dMove?.armor && !d.armorUsed && d.frame >= dMove.armor[0] && d.frame <= dMove.armor[1]) {
    const damage = Math.round(move.damage * 0.5)
    d.armorUsed = true; d.hp = Math.max(0, d.hp - damage)
    state.hitstop = 8
    state.events.push({ type: 'armor', player: defenderId, x: d.x, y: d.y + 150, value: damage })
    return
  }
  const scale = Math.max(0.4, 1 - 0.1 * d.combo)
  const damage = Math.round(move.damage * scale)
  d.hp = Math.max(0, d.hp - damage)
  d.combo += 1; d.comboDamage += damage
  d.state = 'hitstun'; d.frame = 0; d.stun = move.hitstun; d.move = null; d.vx = 0
  if (move.launch || !grounded(d)) { d.vy = move.launch ?? 7; d.y = Math.max(d.y, 1) }
  else if (move.knockdown) { d.vy = 8; d.y = 1 }
  d.pushVx = away * move.push; d.pushFrames = 8
  if (!isSuper) addHype(attacker, onBeat ? HYPE.beatHit : HYPE.hit)
  addHype(d, HYPE.taken)
  state.hitstop = Math.max(state.hitstop, isSuper ? 4 : 7)
  state.events.push({ type: 'hit', player: attackerId, x: d.x - away * 20, y: d.y + 150, value: damage, onBeat: onBeat && !isSuper })
}

function resolveAttacks(state: ClashState, inputs: [ClashInput, ClashInput]) {
  const hits: Array<() => void> = []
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
    if (invulnerable(d)) continue
    if (move.level === 'throw') {
      const ok = Math.abs(d.x - f.x) < THROW_RANGE && grounded(d) && ['idle', 'walk', 'crouch', 'attack'].includes(d.state)
      if (!ok) continue
    } else if (!overlap(hitbox(f, move), hurtbox(d))) continue
    f.moveHits = index + 1
    const isSuper = f.move === 'super'
    // Both contacts of a trade are queued so neither fighter gets priority by array order.
    hits.push(() => applyContact(state, player, move, f.moveOnBeat, inputs[player === 0 ? 1 : 0], isSuper, f.x))
  }
  hits.forEach(hit => hit())
}

function updateProjectiles(state: ClashState, inputs: [ClashInput, ClashInput]) {
  for (const p of state.projectiles) { p.x += p.vx; p.life -= 1 }
  const [a, b] = [state.projectiles.find(p => p.owner === 0), state.projectiles.find(p => p.owner === 1)]
  if (a && b && Math.abs(a.x - b.x) < (a.w + b.w) / 2) {
    a.life = 0; b.life = 0
    state.events.push({ type: 'clash', player: 0, x: (a.x + b.x) / 2, y: a.y })
  }
  for (const p of state.projectiles) {
    if (p.life <= 0) continue
    const targetId: PlayerId = p.owner === 0 ? 1 : 0, target = state.fighters[targetId]
    if (invulnerable(target)) continue
    const box = { x0: p.x - p.w / 2, x1: p.x + p.w / 2, y0: p.y - p.h / 2, y1: p.y + p.h / 2 }
    if (!overlap(box, hurtbox(target))) continue
    p.life = 0
    const move = defOf(state.fighters[p.owner]).moves.special
    applyContact(state, p.owner, move, p.onBeat, inputs[targetId], false, p.x - p.vx * 10)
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
    else if (winner === index) f.buffer = { a: 0, b: 0, c: 0, low: 0 }
  }
  if (winner !== 'draw') state.fighters[winner].rounds += 1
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
    state.fighters.forEach((f, i) => { if (state.phase === 'fight') readActions(f, inputs[i]); f.prev = { ...inputs[i] } })
    return state
  }
  state.phaseFrame += 1
  if (state.phase === 'intro' && state.phaseFrame >= INTRO_FRAMES) {
    state.phase = 'fight'; state.phaseFrame = 0
    state.events.push({ type: 'fight', player: 0, x: 700, y: 200 })
  }
  const live = state.phase === 'fight'
  updateFighter(state, 0, inputs[0], live)
  updateFighter(state, 1, inputs[1], live)
  physics(state, 0)
  physics(state, 1)
  separate(state)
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
      const [a, b] = state.fighters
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
