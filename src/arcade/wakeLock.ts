import { useEffect } from 'react'

type Lock = { release(): Promise<void> }
/** Keeps the screen on while `on` is true (a table waiting for its turn, a shared phone). Optional: some browsers have no Wake Lock. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || typeof navigator === 'undefined') return
    let lock: Lock | null = null, gone = false
    const api = (navigator as unknown as { wakeLock?: { request(kind: 'screen'): Promise<Lock> } }).wakeLock
    const awake = () => { if (document.hidden || !api) return; void api.request('screen').then(l => { if (gone) void l.release(); else lock = l }).catch(() => undefined) }
    awake()
    document.addEventListener('visibilitychange', awake)
    return () => { gone = true; void lock?.release().catch(() => undefined); document.removeEventListener('visibilitychange', awake) }
  }, [on])
}
