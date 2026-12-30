/**
 * DANZ PINBALL · the big moments, for the ear and for the eye. Pure: no sound and no drawing here.
 * `line` decides which prize is heard next when one shot sets off several; `Cheer` is the wave of light that runs
 * through the lamps of the table when something big happens.
 */
import { PRIORITY, type GameEvent } from './scoring.ts'

/** Seconds each prize needs before the next one can be heard. The shots missing here already have the sound of their hit. */
export const CUE_LEN: Partial<Record<GameEvent, number>> = {
  tilt: 1, over: 1.2, multiball: 1.5, wizard: 1.9, super: 1.3, modeDone: 0.95, bossDown: 1.15, extraBall: 0.85, jackpot: 0.6, modeStart: 0.8, combo: 0.6, skill: 0.5, mini: 0.45,
  lock: 0.55, lockLit: 0.45, level: 0.6, mission: 0.55, set: 0.4, bank: 0.4, lanes: 0.4, saved: 0.45, bonus: 0.7, ball: 0.35, warning: 0.35, modeEnd: 0.6, lostBall: 0.5,
}
/** A prize that waits longer than this belongs to something already gone. */
export const CUE_WAIT = 3
export type Cue = { event: GameEvent; until: number }
export type CueLine = { playing: GameEvent | null; endsAt: number; waiting: Cue[] }
export const quiet = (): CueLine => ({ playing: null, endsAt: 0, waiting: [] })
/** The end of the session comes after its bonus. */
const rank = (e: GameEvent) => e === 'over' ? PRIORITY.length : PRIORITY.indexOf(e)

/** New prizes join the line: the best two wait, in order of importance and each one only once. */
export function line(prev: CueLine, events: readonly GameEvent[], now: number): CueLine {
  // Nothing from before the last ball is told after it.
  const waiting = events.includes('over') ? [] : [...prev.waiting]
  for (const event of events) if (CUE_LEN[event] && !waiting.some(c => c.event === event)) waiting.push({ event, until: now + CUE_WAIT })
  // One that matters more takes over at once; room is kept for two more behind it.
  waiting.sort((a, b) => rank(a.event) - rank(b.event))
  const busy = prev.playing !== null && now < prev.endsAt, takes = waiting.length > 0 && (!busy || rank(waiting[0].event) < rank(prev.playing!))
  return { ...prev, waiting: waiting.slice(0, takes ? 3 : 2) }
}
/** The prize to play now, if any, and the line after it. */
export function nextCue(prev: CueLine, now: number): { play: GameEvent | null; line: CueLine } {
  const waiting = prev.waiting.filter(c => c.until > now), busy = prev.playing !== null && now < prev.endsAt, first = waiting[0]
  if (!first || (busy && rank(first.event) >= rank(prev.playing!))) return { play: null, line: { playing: busy ? prev.playing : null, endsAt: prev.endsAt, waiting } }
  return { play: first.event, line: { playing: first.event, endsAt: now + CUE_LEN[first.event]!, waiting: waiting.slice(1) } }
}

export type CheerKind = 'final' | 'multiball' | 'super' | 'boss' | 'mode' | 'jackpot'
/** Waves of light, how far apart, and how long the room follows. Apart enough to stay under three flashes a second. */
export const CHEERS: Record<CheerKind, { waves: number; ms: number; color: number }> = {
  final: { waves: 5, ms: 3400, color: 0xffffff }, multiball: { waves: 3, ms: 2400, color: 0xffffff }, super: { waves: 4, ms: 2800, color: 0xffc23d },
  boss: { waves: 3, ms: 2400, color: 0xffc23d }, mode: { waves: 2, ms: 1900, color: 0xff9a1f }, jackpot: { waves: 1, ms: 1200, color: 0xffffff },
}
export const WAVE_GAP = 420, WAVE_SPEED = 0.9, WAVE_WIDTH = 95
const CHEER_OF: Partial<Record<GameEvent, CheerKind>> = { wizard: 'final', multiball: 'multiball', super: 'super', bossDown: 'boss', modeDone: 'mode', jackpot: 'jackpot' }
/** The celebration of the most important event of a shot, or null when it is not one of the big ones. */
export const cheerOf = (events: readonly { event: GameEvent }[]): CheerKind | null => events.map(e => CHEER_OF[e.event]).find(Boolean) ?? null
/** Light (0 to 1) of a lamp `dist` table pixels away from where it happened, `age` milliseconds later. */
export function wave(kind: CheerKind, age: number, dist: number) {
  const c = CHEERS[kind]; let v = 0
  if (age < 0 || age > c.ms) return 0
  for (let i = 0; i < c.waves; i++) v = Math.max(v, 1 - Math.abs(dist - (age - i * WAVE_GAP) * WAVE_SPEED) / WAVE_WIDTH)
  return v
}
/** Slow swell of the room light, 1 to 0. It is all there is with soft effects. */
export const swell = (kind: CheerKind, age: number) => age < 0 || age >= CHEERS[kind].ms ? 0 : Math.min(1, age / 120) * (1 - age / CHEERS[kind].ms)
