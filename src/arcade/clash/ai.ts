/**
 * TEKNO K.O. (antes DANZ CLASH) — local CPU rival. It only reads what a player could see on
 * screen, delayed by a human-like reaction time, and produces the same inputs a
 * person would. It never touches the engine state directly.
 *
 * It blocks what it sees coming, answers right after a block, punishes attacks that miss and
 * learns the rival's habits: the more a move is repeated, the more it expects it.
 */
import { HYPE_MAX, defOf, moveOf, NO_INPUT, type Axis, type ClashInput, type ClashState, type PlayerId } from './engine.ts'
import { moveLength, type HitLevel, type MoveSlot } from './fighters.ts'

export type Difficulty = 'facil' | 'normal' | 'dificil'
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { facil: 'FÁCIL', normal: 'NORMAL', dificil: 'DIFÍCIL' }
/** delay: frames of reaction. The rest are chances: block on sight, read a habit, punish, chain a combo, stop a jump. */
interface Profile { delay: number; block: number; read: number; punish: number; combo: number; antiAir: number; aggression: number; idle: number }
const PROFILE: Record<Difficulty, Profile> = {
  facil: { delay: 24, block: 0.25, read: 0.12, punish: 0.12, combo: 0.1, antiAir: 0.12, aggression: 0.3, idle: 0.34 },
  normal: { delay: 15, block: 0.55, read: 0.5, punish: 0.5, combo: 0.4, antiAir: 0.8, aggression: 0.5, idle: 0.12 },
  dificil: { delay: 9, block: 0.85, read: 0.88, punish: 0.9, combo: 0.8, antiAir: 0.85, aggression: 0.68, idle: 0.03 },
}

interface View {
  oppX: number; oppY: number; oppVy: number; oppAir: boolean; oppMove: MoveSlot | null; oppLevel: HitLevel | null
  /** Frames until the attack can be answered; 0 when the rival is free. */
  oppBusy: number; oppActive: boolean; oppAttack: number; incoming: number
}
interface Plan { x: Axis; y: Axis; button: 'a' | 'b' | 'c' | null; frames: number; first: boolean; guard?: boolean }
export interface Cpu {
  player: PlayerId; difficulty: Difficulty; seed: number; views: View[]; plan: Plan | null; queue: Plan[]
  /** Last attack already seen, the move the rival keeps repeating and how many times in a row. */
  seen: number; habit: MoveSlot | null; streak: number
  /** How much the rival leans on jump attacks, 0 to 4, even with other moves in between. */
  hops: number
  /** Own attack already considered for a combo, and own block already considered for an answer. */
  rolled: string
}

export function createCpu(player: PlayerId, difficulty: Difficulty, seed = 0x5eed): Cpu {
  return { player, difficulty, seed: seed >>> 0 || 1, views: [], plan: null, queue: [], seen: -1, habit: null, streak: 0, hops: 0, rolled: '' }
}

/** mulberry32: small, fast and deterministic for a given seed. */
function random(cpu: Cpu) {
  cpu.seed = (cpu.seed + 0x6d2b79f5) >>> 0
  let t = cpu.seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function observe(state: ClashState, player: PlayerId): View {
  const self = state.fighters[player], opp = state.fighters[player === 0 ? 1 : 0]
  const move = opp.state === 'attack' ? moveOf(opp) : null
  const shot = state.projectiles.find(p => p.owner !== player && Math.sign(self.x - p.x) === Math.sign(p.vx))
  return {
    oppX: opp.x, oppY: opp.y, oppVy: opp.vy, oppAir: opp.y > 30, oppMove: move ? opp.move : null, oppLevel: move ? move.level : null,
    oppBusy: move ? Math.max(0, moveLength(move) + opp.extra - opp.frame) : opp.state === 'dizzy' ? opp.stun : 0,
    oppActive: Boolean(move && opp.frame <= move.startup + move.active), oppAttack: move ? opp.attacks : -1,
    incoming: shot ? Math.abs(shot.x - self.x) : Infinity,
  }
}

const step = (x: Axis, y: Axis, button: Plan['button'], frames: number, guard = false): Plan => ({ x, y, button, frames, first: true, guard })
function go(cpu: Cpu, ...steps: Plan[]) { cpu.plan = steps[0]; cpu.queue = steps.slice(1) }

/** Strongest answer that reaches the rival before they are free again. */
function punish(cpu: Cpu, state: ClashState, dist: number, window: number, toward: Axis): Plan | null {
  const self = state.fighters[cpu.player], moves = defOf(self).moves
  const reach = (slot: MoveSlot) => { const m = moves[slot]; return m.box[0] + m.box[2] + 40 + (m.advance ?? 0) * m.startup }
  const fits = (slot: MoveSlot) => !moves[slot].projectile && moves[slot].level !== 'throw' && moves[slot].startup + 1 <= window && dist <= reach(slot)
  if (self.hype >= HYPE_MAX && fits('super') && random(cpu) < 0.7) return step(0, 0, 'c', 3)
  if (fits('special2') && random(cpu) < 0.45) return step(toward, 0, 'b', 3)
  if (dist > 140 && fits('heavy')) return step(toward, 0, 'a', 3)
  if (fits('special') && random(cpu) < 0.5) return step(0, 0, 'b', 3)
  if (fits('low')) return step(0, 1, 'a', 3)
  if (fits('jab')) return step(0, 0, 'a', 3)
  return null
}

function decide(cpu: Cpu, state: ClashState, view: View) {
  const p = PROFILE[cpu.difficulty]
  const self = state.fighters[cpu.player], moves = defOf(self).moves
  const dist = Math.abs(view.oppX - self.x)
  const toward = (view.oppX >= self.x ? 1 : -1) as Axis
  const back = -toward as Axis
  const hasShot = Boolean(moves.special.projectile), grabs = moves.special.level === 'throw'
  if (random(cpu) < p.idle) return go(cpu, step(0, 0, null, 12))
  // A missed or finished attack is an opening.
  if (view.oppBusy > 0 && !view.oppActive && random(cpu) < p.punish) {
    const answer = punish(cpu, state, dist, view.oppBusy - p.delay + 4, toward)
    if (answer) return go(cpu, answer)
  }
  if (view.incoming < 380) {
    if (random(cpu) < p.block) return go(cpu, step(back, 0, null, 14, true))
    if (random(cpu) < p.antiAir) return go(cpu, step(toward, -1, null, 4))
  }
  if (view.oppAir && dist < 250) {
    if (view.oppVy < 9 && dist < 170 && random(cpu) < p.antiAir) return go(cpu, step(0, 1, 'b', 3))
    // Someone who only jumps gets read: the guard stays up more with every jump.
    const read = p.read * cpu.hops * 0.45
    if (random(cpu) < Math.max(p.block, read)) return go(cpu, step(back, 0, null, 10, true))
  }
  if (cpu.hops >= 2.4 && !view.oppAir && dist < 300 && random(cpu) < p.read * cpu.hops * 0.35) return go(cpu, step(back, 0, null, 18, true))
  // Waiting for the move the rival always does: guard it at the right height, then answer.
  if (cpu.streak >= 2 && cpu.habit && cpu.habit !== 'air' && dist < 260 && random(cpu) < p.read * Math.min(1, 0.45 + cpu.streak * 0.15)) {
    const level = defOf(state.fighters[cpu.player === 0 ? 1 : 0]).moves[cpu.habit].level
    if (level === 'throw') return dist < 170 && random(cpu) < 0.6 ? go(cpu, step(0, 0, 'a', 4)) : go(cpu, step(back, 0, null, 3), step(0, 0, null, 2), step(back, 0, null, 3))
    return go(cpu, step(back, level === 'low' ? 1 : 0, null, 20, true))
  }
  if (self.hype >= HYPE_MAX && dist < 210 && random(cpu) < p.aggression * 0.5) return go(cpu, step(0, 0, 'c', 3))
  const roll = random(cpu)
  if (dist > 420) {
    if (hasShot && roll < 0.3) return go(cpu, step(0, 0, 'b', 3))
    if (roll < 0.3 + p.aggression * 0.35) return go(cpu, step(toward, 0, null, 2), step(0, 0, null, 2), step(toward, 0, null, 12))
    return go(cpu, step(toward, 0, null, 16))
  }
  if (dist > 175) {
    if (roll < 0.28) return go(cpu, step(toward, 0, null, 9))
    if (roll < 0.28 + p.aggression * 0.18) return go(cpu, step(toward, 0, 'a', 3))
    if (roll < 0.28 + p.aggression * 0.3) return go(cpu, step(toward, 0, 'b', 3))
    if (roll < 0.28 + p.aggression * 0.42) return go(cpu, step(toward, -1, null, 20), step(0, 0, 'a', 4))
    if (roll < 0.28 + p.aggression * 0.55 && hasShot) return go(cpu, step(0, 0, 'b', 3))
    if (roll < 0.86) return go(cpu, step(back, 0, null, 10, true))
    return go(cpu, step(toward, 0, null, 2), step(0, 0, null, 2), step(toward, 0, null, 9))
  }
  if (roll < 0.28) return go(cpu, step(0, 0, 'a', 3))
  if (roll < 0.42) return go(cpu, step(0, 1, 'a', 3))
  if (roll < 0.58) return go(cpu, step(toward, 0, 'a', 3))
  if (roll < 0.58 + p.aggression * 0.14) return go(cpu, grabs || random(cpu) < 0.4 ? step(0, 0, 'b', 3) : step(toward, 0, 'b', 3))
  if (roll < 0.76) return go(cpu, step(back, 0, null, 2), step(0, 0, null, 2), step(back, 0, null, 3))
  return go(cpu, step(back, random(cpu) < 0.4 ? 1 : 0, null, 14, true))
}

/** One look per attack seen: remember it and, if it can arrive, raise the guard. */
function react(cpu: Cpu, view: View, x: number) {
  if (!view.oppMove || view.oppAttack === cpu.seen) return
  cpu.seen = view.oppAttack
  cpu.streak = view.oppMove === cpu.habit ? cpu.streak + 1 : 1
  cpu.habit = view.oppMove
  cpu.hops = Math.max(0, Math.min(4, cpu.hops + (view.oppMove === 'air' ? 1 : -0.4)))
  const p = PROFILE[cpu.difficulty]
  if (!view.oppActive || view.oppLevel === 'throw' || Math.abs(view.oppX - x) > 330) return
  if (random(cpu) < p.block) go(cpu, step((view.oppX >= x ? -1 : 1) as Axis, view.oppLevel === 'low' ? 1 : 0, null, 16, true))
}

export function cpuInput(cpu: Cpu, state: ClashState): ClashInput {
  if (state.phase !== 'fight') { cpu.plan = null; cpu.queue = []; cpu.views = []; cpu.seen = -1; return { ...NO_INPUT } }
  cpu.views.push(observe(state, cpu.player))
  const p = PROFILE[cpu.difficulty]
  if (cpu.views.length > p.delay + 1) cpu.views.shift()
  const view = cpu.views[0]
  const self = state.fighters[cpu.player]
  const toward = (view.oppX >= self.x ? 1 : -1) as Axis
  react(cpu, view, self.x)

  // Own hit landed: one roll per attack decides whether the combo goes on.
  if (self.state === 'attack' && self.contact && self.move) {
    const id = `${self.move}${self.attacks}`
    if (cpu.rolled !== id && self.contactAge >= 3) {
      cpu.rolled = id
      if (random(cpu) < p.combo * (self.contact === 'hit' ? 1 : 0.35)) {
        const drop = self.hype >= HYPE_MAX && self.contact === 'hit' && self.move !== 'jab'
        const next = drop ? step(0, 0, 'c', 3) : self.move === 'jab' ? step(toward, 0, 'a', 3) : self.move === 'heavy' || self.move === 'low' ? step(toward, 0, 'b', 3) : null
        if (next) go(cpu, next)
      }
    }
  }
  // Leaving a block: answer straight away instead of waiting for the next idea.
  if (self.state === 'blockstun' && self.stun <= 3) {
    const id = `b${state.fighters[cpu.player === 0 ? 1 : 0].attacks}`
    if (cpu.rolled !== id) {
      cpu.rolled = id
      if (random(cpu) < p.punish * (cpu.hops >= 2 ? 1.6 : cpu.streak >= 2 ? 1 : 0.55)) {
        const answer = punish(cpu, state, Math.abs(view.oppX - self.x), 6 + Math.max(cpu.streak, cpu.hops) * 3, toward)
        if (answer) go(cpu, answer)
      }
    }
  }

  const actionable = ['idle', 'walk', 'crouch', 'jump', 'blockstun', 'dash'].includes(self.state) || (self.state === 'attack' && Boolean(self.contact) && Boolean(cpu.plan))
  if (cpu.plan && cpu.plan.frames <= 0) cpu.plan = cpu.queue.shift() ?? null
  if (!cpu.plan) { if (actionable && self.state !== 'attack') decide(cpu, state, view); else return { ...NO_INPUT } }
  const current = cpu.plan!
  current.frames -= 1
  const press = current.first; current.first = false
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
