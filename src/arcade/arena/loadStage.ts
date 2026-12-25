import type { CollectaLook } from './crew'
import type { Arena } from './engine'
import { readStyle } from './style'

export type StageHandle = { wake: (resetClock?: boolean) => void; present?: (ms: number) => void; /** The round is over: how long the replay of the last fall takes (0 = none). */ replay?: () => number; skip?: () => void; destroy: () => void }
/** One probe per visit: a phone without WebGL plays on the 2D stage. */
let webgl: boolean | null = null
export function hasWebGL() {
  if (webgl === null) try {
    const probe = document.createElement('canvas').getContext('webgl2'); webgl = Boolean(probe); probe?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch { webgl = false }
  return webgl
}
/**
 * Opens the 3D stage, or the flat one if the player chose the retro look. Falls back to the 2D one if it cannot start or loses the graphics context.
 * Both are separate downloads, so nobody pays for the one they do not use.
 */
export function openStage(solid: (lost: () => void) => Promise<StageHandle>, flat: () => Promise<StageHandle>, failed: () => void): StageHandle {
  let closed = false, current: StageHandle | null = null, flatStarted = false
  const keep = (handle: StageHandle) => { if (closed) handle.destroy(); else { current = handle; handle.wake(true) } }
  const fallback = () => { if (closed || flatStarted) return; flatStarted = true; current?.destroy(); current = null; flat().then(keep).catch(() => { if (!closed) failed() }) }
  if (readStyle() === '3d' && hasWebGL()) solid(fallback).then(handle => { if (flatStarted) handle.destroy(); else keep(handle) }).catch(fallback)
  else fallback()
  return { wake: reset => current?.wake(reset), present: ms => current?.present?.(ms), replay: () => current?.replay?.() ?? 0, skip: () => current?.skip?.(), destroy() { closed = true; current?.destroy(); current = null } }
}
export function openArena(parent: HTMLElement, read: () => Arena, advance: (delta: number) => void, ready: () => void, solo: boolean, look: CollectaLook, onTurn: (turned: boolean) => void, failed: () => void) {
  let live = true
  const handle = openStage(
    lost => import('../collecta3d/arena3d').then(m => { if (!live) throw new Error('closed'); return m.createArenaStage(parent, read, advance, ready, solo, look, onTurn, lost) }),
    () => import('./renderer').then(m => { if (!live) throw new Error('closed'); onTurn(false); return m.createArenaRenderer(parent, read, advance, ready, solo, look) }),
    failed)
  return { wake: handle.wake, present: handle.present, replay: handle.replay, skip: handle.skip, destroy() { live = false; handle.destroy() } }
}
