import type { CollectaLook } from '../arena/crew'
import { createArena, DEFAULT_RULES, type StageDef } from '../arena/engine'
import { createChase, type ChaseMapId } from '../chase/engine'
import { createArenaStage } from './arena3d'
import { createChaseStage } from './chase3d'

export type Wanted = { stage: StageDef } | { map: ChaseMapId }
export type StagePreview = { show: (next: Wanted) => void; play: (on: boolean) => void; destroy: () => void }
const FRAME = 40, LOOP = 12_000

/**
 * The match stage without a match: nobody plays, only the clock of the scenery runs, so belts move and doors swing.
 * It draws at 25 fps at most and holds one picture without a real GPU, with reduced motion or when frames come late.
 */
export function createPreview(parent: HTMLElement, first: Wanted, look: CollectaLook, ready: () => void, lost: () => void): StagePreview {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const arenaOf = (stage: StageDef) => createArena(426, 1, [0, 0], { ...DEFAULT_RULES, stage: 'custom', custom: stage })
  let arena = arenaOf('stage' in first ? first.stage : { id: 'club', name: '', tagline: '', crates: 0, mechanics: [] })
  const room = createChase(1, { map: 'map' in first ? first.map : 'club', mode: 'tag', items: false })
  let clock = 0, timer = 0, last = 0, late = 0, still = calm
  const none = () => {}
  const handle = 'map' in first
    ? createChaseStage(parent, () => ({ ...room, elapsed: clock }), none, ready, look, none, lost, true)
    : createArenaStage(parent, () => ({ ...arena, elapsed: clock }), none, ready, true, look, none, lost, true)
  still ||= handle.software
  const stop = () => { window.clearInterval(timer); timer = 0 }
  const tick = () => {
    if (document.hidden) { last = 0; return }
    const now = performance.now(), gap = last ? now - last : FRAME; last = now
    // Ten late frames in a row: keep the picture and give the time back to the menu.
    late = gap > 95 && gap < 1000 ? late + 1 : 0
    if (late > 10) { still = true; stop(); return }
    clock = (clock + Math.min(gap, 100)) % LOOP; handle.wake()
  }
  const play = (on: boolean) => { stop(); last = 0; if (on && !still) timer = window.setInterval(tick, FRAME) }
  return {
    show(next) { if ('stage' in next) { arena = arenaOf(next.stage); clock = 0; handle.wake() } },
    play,
    destroy() { stop(); handle.destroy() },
  }
}
