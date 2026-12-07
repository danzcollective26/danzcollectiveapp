/**
 * TEKNO K.O. (antes DANZ CLASH) — local CPU rival. It only reads what a player could see on
 * screen, delayed by a human-like reaction time, and produces the same inputs a
 * person would. It never touches the engine state directly.
 */
import { defOf, moveOf, NO_INPUT, type Axis, type ClashInput, type ClashState, type PlayerId } from './engine.ts'

export type Difficulty = 'facil' | 'normal' | 'dificil'
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { facil: 'FÁCIL', normal: 'NORMAL', dificil: 'DIFÍCIL' }
const PROFILE: Record<Difficulty, { delay: number; block: number; antiAir: number; aggression: number; idle: number }> = {
  facil: { delay: 26, block: 0.2, antiAir: 0.12, aggression: 0.3, idle: 0.35 },
  normal: { delay: 15, block: 0.5, antiAir: 0.4, aggression: 0.5, idle: 0.14 },
  dificil: { delay: 9, block: 0.8, antiAir: 0.75, aggression: 0.65, idle: 0.04 },
}

interface View { oppX: number; oppY: number; oppAttacking: boolean; oppLevel: string | null; oppAir: boolean; incoming: number }
interface Plan { x: Axis; y: Axis; button: 'a' | 'b' | 'c' | null; frames: number; first: boolean }
export interface Cpu { player: PlayerId; difficulty: Difficulty; seed: number; views: View[]; plan: Plan | null }

export function createCpu(player: PlayerId, difficulty: Difficulty, seed = 0x5eed): Cpu {
  return { player, difficulty, seed: seed >>> 0 || 1, views: [], plan: null }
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
  const move = moveOf(opp)
  const shot = state.projectiles.find(p => p.owner !== player && Math.sign(self.x - p.x) === Math.sign(p.vx))
  return {
    oppX: opp.x, oppY: opp.y, oppAttacking: opp.state === 'attack' && !!move && opp.frame <= move.startup + move.active,
    oppLevel: opp.state === 'attack' && move ? move.level : null, oppAir: opp.y > 30, incoming: shot ? Math.abs(shot.x - self.x) : Infinity,
  }
}

function plan(cpu: Cpu, x: Axis, y: Axis, button: Plan['button'], frames: number) { cpu.plan = { x, y, button, frames, first: true } }

function decide(cpu: Cpu, state: ClashState, view: View) {
  const p = PROFILE[cpu.difficulty]
  const self = state.fighters[cpu.player]
  const dist = Math.abs(view.oppX - self.x)
  const toward = (view.oppX >= self.x ? 1 : -1) as Axis
  const back = -toward as Axis
  const r = random(cpu)
  const hasShot = Boolean(defOf(self).moves.special.projectile)
  if (r < p.idle) return plan(cpu, 0, 0, null, 10)
  if (view.oppAttacking && dist < 320 && random(cpu) < p.block) return plan(cpu, back, view.oppLevel === 'low' ? 1 : 0, null, 14)
  if (view.incoming < 380) {
    if (random(cpu) < p.block) return plan(cpu, back, 0, null, 16)
    if (random(cpu) < p.antiAir) return plan(cpu, toward, -1, null, 4)
  }
  if (view.oppAir && dist < 280 && random(cpu) < p.antiAir) return plan(cpu, 0, 1, 'b', 3)
  if (self.hype >= 100 && dist < 260 && random(cpu) < p.aggression) return plan(cpu, 0, 0, 'c', 3)
  const roll = random(cpu)
  if (dist > 420) {
    if (hasShot && roll < 0.3) return plan(cpu, 0, 0, 'b', 3)
    if (roll < 0.08 + p.aggression * 0.08) return plan(cpu, toward, -1, null, 4)
    return plan(cpu, toward, 0, null, 18)
  }
  if (dist > 160) {
    if (roll < 0.3) return plan(cpu, toward, 0, null, 12)
    if (roll < 0.3 + p.aggression * 0.4) return plan(cpu, toward, 0, random(cpu) < 0.5 ? 'a' : 'b', 3)
    if (roll < 0.8) return plan(cpu, 0, 1, 'a', 3)
    return plan(cpu, back, 0, null, 10)
  }
  if (roll < 0.25) return plan(cpu, toward, 0, 'a', 3)
  if (roll < 0.5) return plan(cpu, 0, 0, 'a', 3)
  if (roll < 0.65) return plan(cpu, 0, 1, 'a', 3)
  if (roll < 0.65 + p.aggression * 0.2) return plan(cpu, 0, 0, 'b', 3)
  return plan(cpu, back, 0, null, 12)
}

export function cpuInput(cpu: Cpu, state: ClashState): ClashInput {
  if (state.phase !== 'fight') { cpu.plan = null; return { ...NO_INPUT } }
  cpu.views.push(observe(state, cpu.player))
  const delay = PROFILE[cpu.difficulty].delay
  if (cpu.views.length > delay + 1) cpu.views.shift()
  const view = cpu.views[0]
  const self = state.fighters[cpu.player]
  const actionable = ['idle', 'walk', 'crouch', 'jump', 'blockstun'].includes(self.state)
  if (!cpu.plan || cpu.plan.frames <= 0) { if (actionable) decide(cpu, state, view); else return { ...NO_INPUT } }
  const current = cpu.plan!
  current.frames -= 1
  const press = current.first; current.first = false
  return { x: current.x, y: current.y, a: press && current.button === 'a', b: press && current.button === 'b', c: press && current.button === 'c' }
}

export type DummyMode = 'quieto' | 'bloquea'
/** Training dummy: stands still or blocks everything it can see coming. */
export function dummyInput(state: ClashState, player: PlayerId, mode: DummyMode): ClashInput {
  if (mode === 'quieto') return { ...NO_INPUT }
  const self = state.fighters[player], opp = state.fighters[player === 0 ? 1 : 0]
  const move = moveOf(opp)
  const back = (opp.x >= self.x ? -1 : 1) as Axis
  return { x: back, y: move?.level === 'low' ? 1 : 0, a: false, b: false, c: false }
}
