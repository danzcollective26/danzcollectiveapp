/** TEKNO K.O. — what the phone does in your hands: one short pattern per frame, the strongest thing that happened. */
import type { ClashEvent, PlayerId } from './engine'

/** Taps, heavy blows, and what sends you flying. */
const weigh = (e: ClashEvent) => e.slot === 'special' || e.slot === 'special2' || e.slot === 'antiair' || e.slot === 'throw' || (e.value ?? 0) >= 110 ? 2 : (e.value ?? 0) >= 60 ? 1 : 0

/** Vibration in ms (on, off, on…) and how much it matters. `me` is null when two people share the phone. */
export function feelOf(events: ClashEvent[], me: PlayerId | null): { pattern: number[]; weight: number } | null {
  let best: { pattern: number[]; weight: number } | null = null
  const feel = (weight: number, ...pattern: number[]) => { if (!best || weight > best.weight) best = { pattern, weight } }
  for (const e of events) {
    const mine = me === null || e.player === me
    switch (e.type) {
      // Two knocks for the winner and a long one for the loser; when the clock decides, only a tap.
      case 'ko': if (events.some(x => x.type === 'timeup')) feel(9, 40); else if (me === null || e.value === -1) feel(9, 60, 40, 140); else if (mine) feel(9, 60, 50, 60); else feel(9, 220); break
      case 'hit': if (e.final) feel(8, 40, 30, 80); else if (!mine) feel(5, [20, 40, 60][weigh(e)]); else feel(3, weigh(e) ? 30 : 18); break
      case 'throw': feel(5, mine ? 30 : 60); break
      case 'break': feel(7, 30, 20, 60); break
      case 'cut': if (mine) feel(6, 10, 20, 30); break
      // The event names the attacker: feeling a block means it was yours.
      case 'block': if (me === null || !mine) feel(2, e.slot === 'heavy' || weigh(e) === 2 || e.slot === 'super' ? 25 : 12); break
      case 'fall': feel(e.value ? 7 : 4, e.value ? 45 : 20); break
      case 'super': if (mine) feel(4, 20); else feel(6, 30, 30, 30, 30, 30); break
    }
  }
  return best
}

/** Leaves at least 60 ms between two pulses, unless the new one is stronger. */
export function createFeel(vibrate = (pattern: number[]) => { try { navigator.vibrate?.(pattern) } catch { /* Not on this phone. */ } }, now = () => performance.now()) {
  let until = 0, weight = 0
  return (events: ClashEvent[], me: PlayerId | null) => {
    const f = feelOf(events, me), t = now()
    if (!f || (t < until && f.weight <= weight)) return
    weight = f.weight; until = t + f.pattern.reduce((a, b) => a + b, 0) + 60
    vibrate(f.pattern)
  }
}
export const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && window.matchMedia?.('(pointer: coarse)').matches === true
