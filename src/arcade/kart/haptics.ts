import { driftTier, raceOrder, type Race } from './engine.ts'

/** v9 VIBRACIÓN: short pulses for P1 on Android (navigator.vibrate). Never in DUELO, where two people share the phone. */
export type Pulse = number | number[]
export function hapticFor(previous: Race, next: Race): Pulse | null {
  if (next.mode === 'duel') return null
  const a = previous.cars[0], b = next.cars[0]; if (!a || !b) return null
  if (next.phase === 'finished' && previous.phase !== 'finished') return b.finishedAt !== null && raceOrder(next)[0]?.id === 0 ? [70, 60, 140] : null
  if (next.phase !== 'playing') return null
  if (b.launch === 'perfect' && previous.phase === 'countdown') return 35
  if ((b.spun !== undefined && b.spun !== a.spun) || (b.waved !== undefined && b.waved !== a.waved)) return [60, 40, 60]
  if (b.impacts > a.impacts) return 45
  if (b.drifting && driftTier(b.charge) > driftTier(a.charge)) return 6+driftTier(b.charge)*4
  if (a.drifting && !b.drifting && b.boosting > a.boosting && driftTier(a.charge) > 0) return 12+driftTier(a.charge)*8
  return null
}
export const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
export function pulse(p: Pulse) { try { if (canVibrate()) navigator.vibrate(p) } catch { /* Some browsers refuse without a user gesture; that is fine. */ } }
