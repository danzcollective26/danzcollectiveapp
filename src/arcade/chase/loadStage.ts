import type { CollectaLook } from '../arena/crew'
import { openStage } from '../arena/loadStage'
import type { Chase } from './engine'

export function openChase(parent: HTMLElement, read: () => Chase, advance: (dt: number) => void, ready: () => void, look: CollectaLook, onTurn: (turned: boolean) => void, failed: () => void) {
  let live = true
  const handle = openStage(
    lost => import('../collecta3d/chase3d').then(m => { if (!live) throw new Error('closed'); return m.createChaseStage(parent, read, advance, ready, look, onTurn, lost) }),
    () => import('./renderer').then(m => { if (!live) throw new Error('closed'); onTurn(false); return m.createChaseRenderer(parent, read, advance, ready, look) }),
    failed)
  return { wake: handle.wake, destroy() { live = false; handle.destroy() } }
}
