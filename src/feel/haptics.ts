export type Pulse = 'tap' | 'confirm' | 'drop' | 'join' | 'heavy' | 'huge' | 'lose'

const patterns: Record<Pulse, number | number[]> = {
  tap: 12,
  confirm: [12, 36, 18],
  // Games: a touch, two things that fit, a blow, the best moment and the worst.
  drop: 8,
  join: [10, 28, 22],
  heavy: 45,
  huge: [30, 45, 30, 45, 110],
  lose: [90, 60, 40],
}

export function canVibrate() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function'
}

/** Short vibration on devices that expose it. No-op everywhere else. */
export function pulse(kind: Pulse = 'tap') {
  if (!canVibrate()) return
  try { navigator.vibrate(patterns[kind]) } catch { /* Optional feedback. */ }
}
