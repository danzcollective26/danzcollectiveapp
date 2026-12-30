import { CHANGE, OBSTACLES } from './obstacles.ts'
import { count, sum } from './numbers.ts'
import { GIGS } from './tour.ts'
import { ZONES } from './shotLevels.ts'

/** The nine stickers of the case: six zones of LA BOLA and one for each of the other ways to play. 0 missing, 1 won, 2 golden. */
export type Feats = { /** LIBRE and LA DE HOY. */ yeppo: number; /** CON OBSTÁCULOS. */ lap: number }
export const FEATS = 'danz-maleta-logros-v1'
/** Pieces of a whole lap of obstacles. */
export const LAP = CHANGE * OBSTACLES.length
export function parseFeats(raw: string | null): Feats {
  let saved: Partial<Record<keyof Feats, unknown>> | null = null; try { saved = JSON.parse(raw ?? 'null') } catch { /* Broken storage starts again. */ }
  const level = (v: unknown) => Math.min(2, count(v)); return { yeppo: level(saved?.yeppo), lap: level(saved?.lap) }
}
/** What a game without an order adds to them. */
export function featsAfter(feats: Feats, g: { made: readonly number[]; doubles: number; drops: number }, obstacles: boolean): Feats {
  if (obstacles) return { ...feats, lap: Math.max(feats.lap, g.drops >= LAP * 1.5 ? 2 : g.drops >= LAP ? 1 : 0) }
  return { ...feats, yeppo: Math.max(feats.yeppo, g.doubles > 0 ? 2 : g.made[6] > 0 ? 1 : 0) }
}
export const zoneStickers = (shots: readonly number[]) => ZONES.map((_, z) => { const own = shots.slice(z * 10, z * 10 + 10); return own.every(n => n > 2) ? 2 : own.every(n => n > 0) ? 1 : 0 })
/** All nine, in the order they are stuck on the case. */
export const stickersOf = (shots: readonly number[], tour: readonly number[], feats: Feats) => [...zoneStickers(shots), feats.yeppo, feats.lap, sum(tour) === GIGS.length * 3 ? 2 : tour.every(Boolean) ? 1 : 0]
/** How each one is won, and how it turns golden. */
export const HOW: readonly { how: string; gold: string }[] = [
  ...ZONES.map(z => ({ how: `Pasa los diez niveles de ${z}`, gold: 'Con todas sus estrellas' })),
  { how: 'Saca un Yeppo en LIBRE o en LA DE HOY', gold: 'Con un doble Yeppo' },
  { how: `Llega a la pieza ${LAP} CON OBSTÁCULOS`, gold: `Llega a la ${LAP * 1.5}` },
  { how: 'Cierra los quince bolos de LA GIRA', gold: 'Con todas sus estrellas' },
]
/** Every gig closed and every level passed. */
export const allDone = (tour: readonly number[], shots: readonly number[]) => tour.every(Boolean) && shots.every(Boolean)
