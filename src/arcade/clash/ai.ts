/**
 * TEKNO K.O. (antes DANZ CLASH) — local CPU rival. It only reads what a player could see on
 * screen, delayed by a human-like reaction time, and produces the same inputs a
 * person would. It never touches the engine state directly.
 *
 * It blocks what it sees coming, answers right after a block, punishes attacks that miss and
 * learns the rival's habits: the more a move is repeated, the more it expects it.
 *
 * How good it is goes on a continuous scale, from 0 to 2, so a ladder can climb without steps. FÁCIL
 * is 0 and DIFÍCIL is 2, with DURO half way from NORMAL. NORMAL is 0.6: enough for someone who knows the buttons and is still
 * learning when to press them.
 */
import { HYPE_MAX, defOf, isOnBeat, moveOf, NO_INPUT, type Axis, type ClashInput, type ClashState, type PlayerId } from './engine.ts'
import { moveLength, type FighterDef, type HitLevel, type MoveSlot } from './fighters.ts'

export type Difficulty = 'facil' | 'normal' | 'duro' | 'dificil'
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { facil: 'FÁCIL', normal: 'NORMAL', duro: 'DURO', dificil: 'DIFÍCIL' }
export const LEVEL: Record<Difficulty, number> = { facil: 0, normal: 0.6, duro: 1.3, dificil: 2 }
/** Name of the nearest step of the scale. */
export const levelName = (level: number): Difficulty => level <= 0.3 ? 'facil' : level <= 0.75 ? 'normal' : level <= 1.6 ? 'duro' : 'dificil'
/** delay: frames of reaction, plus up to `drift` more each time. The rest are chances: block on sight, read a habit, punish, chain a combo, stop a jump. */
interface Profile { delay: number; drift: number; block: number; read: number; punish: number; combo: number; antiAir: number; aggression: number; idle: number; /** REMATE A COMPÁS. */ encore: number; /** Learn a loop of two or three moves. */ loop: number }
const PROFILES: Profile[] = [
  { delay: 23, drift: 5, block: 0.25, read: 0.12, punish: 0.12, combo: 0.1, antiAir: 0.12, aggression: 0.3, idle: 0.34, encore: 0, loop: 0 },
  { delay: 15, drift: 4, block: 0.55, read: 0.5, punish: 0.5, combo: 0.4, antiAir: 0.8, aggression: 0.5, idle: 0.12, encore: 0.17, loop: 0.3 },
  { delay: 12, drift: 4, block: 0.85, read: 0.88, punish: 0.9, combo: 0.8, antiAir: 0.85, aggression: 0.68, idle: 0.03, encore: 0.45, loop: 1 },
]
/** The easiest rivals take a breath after every attack, in frames; it is gone before NORMAL. */
export const REST = 150
const restAt = (level: number) => Math.round(REST * Math.max(0, 1 - Math.max(0, level) / 0.5))
/** Longest reaction of all: how many pictures of the past are kept. */
const MEMORY = 30
export function profileAt(level: number): Profile {
  const at = Math.max(0, Math.min(2, level)), low = PROFILES[Math.min(1, Math.floor(at))], high = PROFILES[Math.min(1, Math.floor(at)) + 1], t = at - Math.min(1, Math.floor(at))
  return Object.fromEntries((Object.keys(low) as (keyof Profile)[]).map(k => [k, low[k] + (high[k] - low[k]) * t])) as unknown as Profile
}

/** How much each one likes every idea; 1 is the common amount. The level says how well they do it, this says what they do. */
type Taste = 'walk' | 'run' | 'poke' | 'rush' | 'hop' | 'shoot' | 'wait' | 'jab' | 'low' | 'close' | 'special' | 'slip'
const TEMPER: Record<FighterDef['id'], Partial<Record<Taste, number>>> = {
  juanfranela: { poke: 1.8, rush: 1.7, slip: 1.6, wait: 0.9, hop: 0.4, run: 0.6, close: 0.7 },
  chicharro: { jab: 1.6, rush: 1.3, run: 1.3, special: 1.2, shoot: 1, wait: 0.7 },
  jokannon: { run: 1.8, rush: 1.6, jab: 1.3, special: 1.5, wait: 0.4, slip: 0.4 },
  luismisil: { hop: 1.9, shoot: 1.2, walk: 0.8, low: 0.6, close: 0.7 },
  mesm: { shoot: 1.7, wait: 1.5, slip: 1.6, run: 1.3 },
  roncero: { wait: 1.5, slip: 1.6, poke: 1.5, shoot: 1.3, run: 0.5, hop: 0.4, special: 0.7 },
  cosanostra: { walk: 1.5, wait: 0.9, poke: 1.5, special: 1.6, run: 0.7, hop: 0.2, slip: 0.4 },
  leonidas: { walk: 1.6, run: 1.4, close: 2.6, hop: 0.9, poke: 0.7, slip: 0.4 },
  bauldozer: { run: 1.4, rush: 0.9, poke: 1.3, low: 1.3, wait: 0.5, slip: 0.3 },
  tomyhawk: { shoot: 2.2, poke: 1.5, slip: 1.5, run: 0.6, close: 0.7 },
  monolito: { walk: 2, wait: 1.2, close: 2, special: 1.4, run: 0.3, hop: 0.15, slip: 0.2 },
  alpixel: { run: 1.4, hop: 1.1, shoot: 1.4, jab: 1.4, special: 1.3, slip: 1.3, low: 1.3, wait: 0.8 },
}

interface View {
  oppX: number; oppY: number; oppVy: number; oppAir: boolean; /** Flying from a hit: nothing to stop. */ oppHurt: boolean; oppMove: MoveSlot | null; oppLevel: HitLevel | null
  /** Frames until the attack can be answered; 0 when the rival is free. */
  oppBusy: number; oppActive: boolean; oppAttack: number; /** The attack throws something. */ oppShot: boolean; incoming: number
}
interface Plan { x: Axis; y: Axis; button: 'a' | 'b' | 'c' | null; frames: number; first: boolean; guard?: boolean }
export interface Cpu {
  player: PlayerId; profile: Profile; /** Frames of reaction right now. */ lag: number; seed: number; views: View[]; plan: Plan | null; queue: Plan[]
  /** Last attack already seen, the move the rival keeps repeating and how many times in a row. */
  seen: number; habit: MoveSlot | null; streak: number
  /** How much the rival leans on jump attacks, 0 to 4, even with other moves in between. */
  hops: number
  /** Own attack already considered for a combo, and own block already considered for an answer. */
  rolled: string
  /** The last attacks of the rival, to learn its loops. */ past: MoveSlot[]
  /** Times in a row it has waited behind the guard for nothing: a loop that does not arrive gets attacked. */ waits: number
  /** Shots seen in a row without the rival trying anything else, and the way chosen to leave the floor. */
  /** How much the rival leans on grabs, 0 to 4. */ grabs: number
  shots: number; wake: 'roll' | 'wait' | 'up' | null
  /** Breath after each attack, and what is left of it. */ rest: number; calm: number
}

export function createCpu(player: PlayerId, difficulty: Difficulty | number, seed = 0x5eed): Cpu {
  const level = typeof difficulty === 'number' ? difficulty : LEVEL[difficulty], profile = profileAt(level)
  return { player, profile, lag: Math.round(profile.delay + profile.drift / 2), seed: seed >>> 0 || 1, views: [], plan: null, queue: [], seen: -1, habit: null, streak: 0, hops: 0, rolled: '', grabs: 0, past: [], waits: 0, shots: 0, wake: null, rest: restAt(level), calm: 0 }
}

/** mulberry32: small, fast and deterministic for a given seed. */
function random(cpu: Cpu) {
  cpu.seed = (cpu.seed + 0x6d2b79f5) >>> 0
  let t = cpu.seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Frames until a press counts as on the beat. */
function toBeat(frame: number) { let n = 0; while (!isOnBeat(frame + 1 + n)) n++; return n }

function observe(state: ClashState, player: PlayerId): View {
  const self = state.fighters[player], opp = state.fighters[player === 0 ? 1 : 0]
  const move = opp.state === 'attack' ? moveOf(opp) : null
  const shot = state.projectiles.find(p => p.owner !== player && p.power > 0 && Math.sign(self.x - p.x) === Math.sign(p.vx))
  return {
    oppX: opp.x, oppY: opp.y, oppVy: opp.vy, oppAir: opp.y > 30, oppHurt: opp.state === 'hitstun' || opp.state === 'knockdown', oppMove: move ? opp.move : null, oppLevel: move ? move.level : null,
    oppBusy: move ? Math.max(0, moveLength(move) + opp.extra - opp.frame) : opp.state === 'dizzy' ? opp.stun : 0,
    oppActive: Boolean(move && opp.frame <= move.startup + move.active), oppAttack: move ? opp.attacks : -1, oppShot: Boolean(move?.projectile),
    incoming: shot ? Math.abs(shot.x - self.x) : Infinity,
  }
}

const step = (x: Axis, y: Axis, button: Plan['button'], frames: number, guard = false): Plan => ({ x, y, button, frames, first: true, guard })
function go(cpu: Cpu, ...steps: Plan[]) { cpu.plan = steps[0]; cpu.queue = steps.slice(1) }

const reachOf = (state: ClashState, player: PlayerId, slot: MoveSlot) => { const m = defOf(state.fighters[player]).moves[slot]; return m.box[0] + m.box[2] + 40 + (m.advance ?? 0) * m.startup }

/** How far away a move can still hit, from where it starts: a charge arrives from much further than a punch. */
const threatOf = (state: ClashState, player: PlayerId, slot: MoveSlot) => { const m = defOf(state.fighters[player]).moves[slot]; return m.box[0] + m.box[2] + 60 + (m.advance ?? 0) * (m.startup + m.active) }

/** Strongest answer that reaches the rival before they are free again. */
function punish(cpu: Cpu, state: ClashState, dist: number, window: number, toward: Axis): Plan | null {
  const self = state.fighters[cpu.player], moves = defOf(self).moves
  const fits = (slot: MoveSlot) => !moves[slot].projectile && moves[slot].level !== 'throw' && moves[slot].startup + 1 <= window && dist <= reachOf(state, cpu.player, slot)
  if (self.hype >= HYPE_MAX && fits('super') && random(cpu) < 0.7) return step(0, 0, 'c', 3)
  if (fits('special2') && random(cpu) < 0.45) return step(toward, 0, 'b', 3)
  if (dist > 140 && fits('heavy')) return step(toward, 0, 'a', 3)
  if (fits('special') && random(cpu) < 0.5) return step(0, 0, 'b', 3)
  if (fits('low')) return step(0, 1, 'a', 3)
  if (fits('jab')) return step(0, 0, 'a', 3)
  return null
}

/** How much the last attacks look like a loop, from 0, varied, to 1, the same two or three. It counts how many
 *  different moves there really are: a stray one among many of the same hardly adds anything. */
const LOOP = 8
export function loopOf(past: MoveSlot[]) {
  // Forward and GOLPE is one habit, whether it comes out as a blow or as a grab.
  const moves = past.filter(m => m !== 'super').map(m => m === 'throw' ? 'heavy' : m)
  if (moves.length < LOOP - 3) return 0
  const kinds = 1 / [...new Set(moves)].reduce((sum, m) => sum + (moves.filter(o => o === m).length / moves.length) ** 2, 0)
  return Math.max(0, Math.min(1, (4.4 - kinds) / 1.4))
}
/** What followed the last attack the other times. */
function nextOf(past: MoveSlot[]): MoveSlot {
  const last = past[past.length - 1], after = past.filter((_, i) => i > 0 && past[i - 1] === last)
  return after.sort((a, b) => after.filter(m => m === b).length - after.filter(m => m === a).length)[0] ?? last
}

/** Crouching stops everything but a jump: with a sweep in the loop, better to stay low. */
function lowGuard(cpu: Cpu, state: ClashState, level: HitLevel | null) {
  if (level === 'low' || level === 'high') return level === 'low'
  const { moves } = defOf(state.fighters[cpu.player === 0 ? 1 : 0]), levels = cpu.past.map(m => moves[m].level)
  return cpu.profile.loop * loopOf(cpu.past) > 0.5 && levels.includes('low') && !levels.includes('high')
}

function decide(cpu: Cpu, state: ClashState, view: View) {
  const p = cpu.profile
  const self = state.fighters[cpu.player], moves = defOf(self).moves
  const dist = Math.abs(view.oppX - self.x)
  const toward = (view.oppX >= self.x ? 1 : -1) as Axis
  const back = -toward as Axis
  const hasShot = Boolean(moves.special.projectile), grabs = moves.special.level === 'throw'
  if (self.y > 0) {
    // Second jump to change where it comes down; otherwise, kick on the way down.
    if ((defOf(self).perk.jumps ?? 0) > self.airJumps && self.vy < 4 && dist > 90 && random(cpu) < 0.4) return go(cpu, step(toward, -1, null, 2))
    return go(cpu, dist < 190 && self.vy < 6 ? step(0, 0, 'a', 4) : step(0, 0, null, 3))
  }
  // Nobody reacts equally fast every time.
  cpu.lag = Math.round(p.delay + random(cpu) * p.drift)
  if (random(cpu) < p.idle) return go(cpu, step(0, 0, null, 12))
  // A missed or finished attack is an opening.
  if (view.oppBusy > 0 && !view.oppActive && random(cpu) < p.punish) {
    const answer = punish(cpu, state, dist, view.oppBusy - p.delay + 4, toward)
    if (answer) return go(cpu, answer)
  }
  const clock = state.timer / 60, other = state.fighters[cpu.player === 0 ? 1 : 0]
  const losing = self.hp / defOf(self).health < other.hp / defOf(other).health
  // Someone who only shoots from afar: jump over the shot or cover for a moment, but always forward.
  const pinned = cpu.shots >= 2 && dist > 175 && random(cpu) < 0.35 + p.read * 0.7
  if (pinned && view.incoming < 260) return go(cpu, random(cpu) < 0.65 ? step(toward, -1, null, 4) : step(back, 0, null, 8, true))
  if (pinned || (losing && !state.training && clock < 14 && dist > 175 && random(cpu) < p.aggression + 0.2)) return go(cpu, step(toward, 0, null, 2), step(0, 0, null, 2), step(toward, 0, null, 14))
  if (view.incoming < 380) {
    if (random(cpu) < p.block) return go(cpu, step(back, 0, null, 14, true))
    if (random(cpu) < p.antiAir) return go(cpu, step(toward, -1, null, 4))
  }
  if (view.oppAir && dist < 250 && !(view.oppHurt && random(cpu) < p.loop)) {
    if (view.oppVy < 9 && dist < 170 && random(cpu) < p.antiAir) return go(cpu, step(0, 1, 'b', 3))
    // Someone who only jumps gets read: the guard stays up more with every jump.
    const read = p.read * cpu.hops * 0.45
    if (random(cpu) < Math.max(p.block, read)) return go(cpu, step(back, 0, null, 10, true))
  }
  if (cpu.hops >= 2.4 && !view.oppAir && dist < 300 && random(cpu) < p.read * cpu.hops * 0.35) return go(cpu, step(back, 0, null, 18, true))
  // Someone who walks in to grab: hit first (or break it), or hop away.
  if (cpu.grabs >= 0.7 && !view.oppAir && dist < 215 && random(cpu) < p.read * Math.min(1, 0.55 + cpu.grabs * 0.2)) return go(cpu, random(cpu) < 0.85 ? step(0, dist > 150 ? 1 : 0, 'a', 4) : step(back, -1, null, 4))
  // Waiting for the move the rival always does: guard it at the right height, then answer.
  if (cpu.streak >= 2 && cpu.habit && cpu.habit !== 'air' && dist < Math.max(260, threatOf(state, cpu.player === 0 ? 1 : 0, cpu.habit)) && random(cpu) < p.read * Math.min(1, 0.45 + cpu.streak * 0.15)) {
    const level = defOf(state.fighters[cpu.player === 0 ? 1 : 0]).moves[cpu.habit].level
    if (level === 'throw') return dist < 170 && random(cpu) < 0.6 ? go(cpu, step(0, 0, 'a', 4)) : go(cpu, step(back, 0, null, 3), step(0, 0, null, 2), step(back, 0, null, 3))
    return go(cpu, step(back, level === 'low' ? 1 : 0, null, 20, true))
  }
  // Two or three moves over and over: wait for the next one behind the guard, and answer.
  const loop = loopOf(cpu.past)
  if (loop && !view.oppAir && dist < 260 && random(cpu) < p.loop * loop) {
    // Nothing arrives: they are only covering. Hit from where it reaches, or come a little closer; never run into it.
    if (++cpu.waits > 3) {
      cpu.waits = 2
      if (dist <= 125 || dist <= reachOf(state, cpu.player, 'heavy')) return go(cpu, dist > 125 && random(cpu) < 0.4 ? step(0, 1, 'a', 3) : step(toward, 0, 'a', 3))
      return go(cpu, ...(hasShot && random(cpu) < 0.5 ? [step(0, 0, 'b', 3)] : [step(toward, 0, null, 5), step(back, 0, null, 8, true)]))
    }
    const { level } = defOf(other).moves[nextOf(cpu.past)]
    if (level === 'throw' && dist < 170 && !cpu.past.includes('special') && !cpu.past.includes('special2') && random(cpu) < 0.5) return go(cpu, step(0, 0, 'a', 4))
    return go(cpu, step(back, lowGuard(cpu, state, level) ? 1 : 0, null, 20, true))
  }
  if (self.hype >= HYPE_MAX && dist < 210 && random(cpu) < p.aggression * 0.5) return go(cpu, step(0, 0, 'c', 3))
  const taste = TEMPER[self.def], { aggression } = p, heavy = dist <= reachOf(state, cpu.player, 'heavy')
  const run = (frames: number) => [step(toward, 0, null, 2), step(0, 0, null, 2), step(toward, 0, null, frames)]
  if (dist > 420) return pick(cpu, taste, [
    ['shoot', hasShot ? 0.3 : 0, [step(0, 0, 'b', 3)]], ['run', aggression * 0.35, run(12)], ['walk', 0.55, [step(toward, 0, null, 16)]],
  ])
  if (dist > 175) return pick(cpu, taste, [
    ['walk', 0.28, [step(toward, 0, null, 9)]],
    // A heavy that cannot arrive is a gift: walk in instead.
    ['poke', aggression * 0.18, [step(toward, 0, heavy ? 'a' : null, heavy ? 3 : 7)]],
    ['rush', aggression * 0.12, [step(toward, 0, moves.special2.projectile || dist <= reachOf(state, cpu.player, 'special2') + 20 ? 'b' : null, 5)]],
    ['hop', aggression * 0.12, [step(toward, -1, null, 20), step(0, 0, 'a', 4)]],
    ['shoot', hasShot ? aggression * 0.13 : 0, [step(0, 0, 'b', 3)]],
    ['wait', 0.58 - aggression * 0.55, [step(back, 0, null, 10, true)]],
    ['run', 0.14, run(9)],
  ])
  return pick(cpu, taste, [
    ['jab', 0.28, [step(0, 0, 'a', 3)]], ['low', 0.14, [step(0, 1, 'a', 3)]], ['close', 0.16, [step(toward, 0, 'a', 3)]],
    ['special', aggression * 0.14, [grabs || random(cpu) < 0.4 ? step(0, 0, 'b', 3) : step(toward, 0, 'b', 3)]],
    ['slip', 0.18 - aggression * 0.14, [step(back, 0, null, 2), step(0, 0, null, 2), step(back, 0, null, 3)]],
    // Through the rival and out behind them.
    ['run', defOf(self).perk.ghost ? 0.07 : 0, [...run(14), step(0, 0, 'a', 3)]],
    ['wait', 0.24, [step(back, random(cpu) < 0.4 ? 1 : 0, null, 14, true)]],
  ])
}

/** One idea by weight, bent by the taste of the fighter. */
function pick(cpu: Cpu, taste: Partial<Record<Taste, number>>, ideas: [Taste, number, Plan[]][]) {
  const weights = ideas.map(([name, weight]) => Math.max(0, weight) * (taste[name] ?? 1))
  let left = random(cpu) * weights.reduce((a, b) => a + b, 0)
  go(cpu, ...ideas[Math.max(0, weights.findIndex(w => (left -= w) < 0))][2])
}

/** One look per attack seen: remember it and, if it can arrive, raise the guard. */
function react(cpu: Cpu, state: ClashState, view: View, x: number) {
  if (!view.oppMove || view.oppAttack <= cpu.seen) return
  cpu.seen = view.oppAttack
  cpu.streak = view.oppMove === cpu.habit ? cpu.streak + 1 : 1
  cpu.habit = view.oppMove
  cpu.past = [...cpu.past, view.oppMove].slice(-LOOP)
  cpu.shots = view.oppShot ? cpu.shots + 1 : 0
  cpu.hops = Math.max(0, Math.min(4, cpu.hops + (view.oppMove === 'air' ? 1 : -0.4)))
  cpu.grabs = Math.max(0, Math.min(4, cpu.grabs + (view.oppLevel === 'throw' ? 1 : -0.25)))
  const p = cpu.profile
  if (!view.oppActive || view.oppLevel === 'throw' || Math.abs(view.oppX - x) > Math.max(330, threatOf(state, cpu.player === 0 ? 1 : 0, view.oppMove))) return
  if (random(cpu) < p.block) go(cpu, step((view.oppX >= x ? -1 : 1) as Axis, lowGuard(cpu, state, view.oppLevel) ? 1 : 0, null, 16, true))
}

/** On the floor: better rivals mix the three ways of getting up. */
function getUp(cpu: Cpu, frame: number, toward: Axis): ClashInput {
  if (!cpu.wake) { const roll = random(cpu); cpu.wake = roll < cpu.profile.read * 0.35 ? 'roll' : roll < cpu.profile.read * 0.55 ? 'wait' : 'up' }
  const tap = frame === 14
  return { ...NO_INPUT, x: tap && cpu.wake === 'roll' ? -toward as Axis : 0, y: tap && cpu.wake === 'wait' ? 1 : 0 }
}

export function cpuInput(cpu: Cpu, state: ClashState): ClashInput {
  if (state.phase !== 'fight') { cpu.plan = null; cpu.queue = []; cpu.views = []; cpu.seen = -1; cpu.shots = 0; return { ...NO_INPUT } }
  cpu.views.push(observe(state, cpu.player))
  if (cpu.calm > 0) cpu.calm -= 1
  const p = cpu.profile
  if (cpu.views.length > MEMORY) cpu.views.shift()
  const view = cpu.views[Math.max(0, cpu.views.length - 1 - cpu.lag)]
  const self = state.fighters[cpu.player]
  const toward = (view.oppX >= self.x ? 1 : -1) as Axis
  react(cpu, state, view, self.x)
  if (self.state === 'knockdown') return getUp(cpu, self.frame, toward)
  cpu.wake = null

  // Own hit landed: one roll per attack decides whether the combo goes on.
  if (self.state === 'attack' && self.contact && self.move) {
    const id = `${self.move}${self.attacks}`
    if (cpu.rolled !== id && self.contactAge >= 3) {
      cpu.rolled = id
      // REMATE A COMPÁS: hold on for the kick, if it comes before the rival recovers.
      const wait = self.contact === 'hit' && (self.move === 'heavy' || self.move === 'low') && state.fighters[cpu.player === 0 ? 1 : 0].state === 'hitstun' ? toBeat(state.frame) : Infinity
      if (wait <= 8 && random(cpu) < p.encore) go(cpu, ...(wait ? [step(0, 0, null, wait)] : []), step(0, 0, 'a', 3))
      else if (random(cpu) < p.combo * (self.contact === 'hit' ? 1 : 0.35)) {
        const drop = self.hype >= HYPE_MAX && self.contact === 'hit' && self.move !== 'jab'
        const next = drop ? step(0, 0, 'c', 3) : self.move === 'jab' ? step(toward, 0, 'a', 3) : self.move === 'heavy' || self.move === 'low' ? step(toward, 0, 'b', 3) : self.move === 'special2' && self.hype >= (defOf(self).perk.buy ?? Infinity) && !drop ? step(0, 0, 'b', 3) : null
        if (next) go(cpu, next)
      }
    }
  }
  // Leaving a block: answer straight away instead of waiting for the next idea.
  if (self.state === 'blockstun') cpu.waits = 0
  if (self.state === 'blockstun' && self.stun <= 3) {
    const id = `b${state.fighters[cpu.player === 0 ? 1 : 0].attacks}`
    if (cpu.rolled !== id) {
      cpu.rolled = id
      if (random(cpu) < p.punish * (cpu.hops >= 2 ? 1.6 : cpu.streak >= 2 ? 1 : Math.max(0.55, p.loop * loopOf(cpu.past)))) {
        // Somebody who loops gets the answer that fits what is left of the move just blocked, and none while another one is on
        // its way: a blocked blow can still turn into a special.
        const other = state.fighters[cpu.player === 0 ? 1 : 0], move = moveOf(other), next = nextOf(cpu.past)
        const known = move && random(cpu) < p.loop * loopOf(cpu.past), coming = known && (!other.contact || (move.level !== 'throw' && (other.move === 'heavy' || other.move === 'low') && next.startsWith('special') || next === 'antiair'))
        const answer = coming ? step((other.x >= self.x ? -1 : 1) as Axis, lowGuard(cpu, state, move.level === 'mid' ? defOf(other).moves[next].level : move.level) ? 1 : 0, null, 18, true)
          : known ? punish(cpu, state, Math.abs(other.x + other.pushVx * other.pushFrames - self.x), moveLength(move) + other.extra - other.frame - self.stun, toward)
          : punish(cpu, state, Math.abs(view.oppX - self.x), 6 + Math.max(cpu.streak, cpu.hops) * 3, toward)
        if (answer) go(cpu, answer)
      }
    }
  }

  const actionable = ['idle', 'walk', 'crouch', 'jump', 'blockstun', 'dash'].includes(self.state) || (self.state === 'attack' && Boolean(self.contact) && Boolean(cpu.plan))
  if (cpu.plan && cpu.plan.frames <= 0) cpu.plan = cpu.queue.shift() ?? null
  if (!cpu.plan) { if (actionable && self.state !== 'attack') decide(cpu, state, view); else return { ...NO_INPUT } }
  const current = cpu.plan!
  current.frames -= 1
  // Out of breath: it walks and covers, but the blow does not come out.
  const press = current.first && !(current.button && cpu.calm > 0); current.first = false
  if (press && current.button && cpu.rest) cpu.calm = Math.round(cpu.rest * (0.7 + random(cpu) * 0.6))
  return { x: current.x, y: current.y, a: press && current.button === 'a', b: press && current.button === 'b', c: press && current.button === 'c' }
}

export type DummyMode = 'quieto' | 'bloquea' | 'ataca'
/** Training dummy: stands still, blocks everything it can see coming or walks in and throws one slow, regular punch. */
export function dummyInput(state: ClashState, player: PlayerId, mode: DummyMode): ClashInput {
  if (mode === 'quieto') return { ...NO_INPUT }
  const self = state.fighters[player], opp = state.fighters[player === 0 ? 1 : 0]
  if (mode === 'ataca') {
    const toward = (opp.x >= self.x ? 1 : -1) as Axis, far = Math.abs(opp.x - self.x) > 175
    return { x: far || state.frame % 90 < 3 ? toward : 0, y: 0, a: !far && state.frame % 90 < 3, b: false, c: false }
  }
  const move = moveOf(opp)
  const back = (opp.x >= self.x ? -1 : 1) as Axis
  return { x: back, y: move?.level === 'low' ? 1 : 0, a: false, b: false, c: false }
}
