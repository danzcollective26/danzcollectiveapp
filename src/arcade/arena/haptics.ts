/** Short vibrations on phones that support them. Off with reduced motion or when the player turned them off. */
const KEY = 'danz-collecta-haptics-v1'
export function readHaptics(): boolean { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }
export function saveHaptics(on: boolean) { try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* in memory only */ } }
export function buzz(pattern: number | number[]) {
  if (!pattern || (Array.isArray(pattern) && !pattern.length)) return
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  if (!readHaptics()) return
  try { navigator.vibrate(pattern) } catch { /* unsupported */ }
}
