import { prefersReducedMotion } from './motion.ts'

export const DELIGHT_KEY = 'danz-delight-muted'
export const DELIGHT_EVENT = 'danz-delight-preference'
export type Delight = 'tap' | 'stamp' | 'achieve'

const notes: Record<Delight, number[]> = {
  tap: [620],
  stamp: [523, 659, 784],
  achieve: [392, 523, 659],
}

export function delightMuted() {
  try { return localStorage.getItem(DELIGHT_KEY) === 'true' } catch { return false }
}

export function setDelightMuted(value: boolean) {
  try { localStorage.setItem(DELIGHT_KEY, String(value)) } catch { /* The button still reflects the tap. */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DELIGHT_EVENT))
}

/**
 * Until December 2026 the only switch for this preference was DROP DEFENSE's own button, so muting that
 * game also silenced OPERACIÓN BAFLE and SEIS with no way back. The choice moves, once, to where it belongs.
 */
export const DROP_MUTE_KEY = 'danz-drop-muted-v1'
try {
  if (typeof window !== 'undefined' && localStorage.getItem(DROP_MUTE_KEY) === null) {
    const old = delightMuted(); localStorage.setItem(DROP_MUTE_KEY, String(old)); if (old) localStorage.removeItem(DELIGHT_KEY)
  }
} catch { /* Private browsing: nothing was stored either. */ }

let context: AudioContext | null = null

/** Very quiet tones generated in the browser. Nothing plays while muted or without Web Audio. */
export function playDelight(kind: Delight) {
  if (typeof window === 'undefined' || delightMuted() || prefersReducedMotion()) return
  const AudioCtx = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return
  try {
    context ??= new AudioCtx()
    if (context.state === 'suspended') void context.resume().catch(() => {})
    const now = context.currentTime
    notes[kind].forEach((frequency, index) => {
      const osc = context!.createOscillator()
      const gain = context!.createGain()
      osc.type = kind === 'tap' ? 'triangle' : 'sine'
      osc.frequency.value = frequency
      const start = now + index * 0.07
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.03, start + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16)
      osc.connect(gain).connect(context!.destination)
      osc.start(start)
      osc.stop(start + 0.18)
    })
  } catch { /* Audio is optional. */ }
}
