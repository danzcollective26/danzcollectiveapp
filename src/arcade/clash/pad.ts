/** TEKNO K.O. — what a thumb means. */
import type { Axis } from './engine'

export interface PadValue { x: Axis; y: Axis }
/**
 * Eight directions out of a thumb that is never exact. Walking forward with the thumb a little high
 * must not jump, so the jumping diagonals only start 35 degrees above the horizontal.
 */
export function eightWay(dx: number, dy: number, dead: number): PadValue {
  if (Math.hypot(dx, dy) < dead) return { x: 0, y: 0 }
  const up = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI, side: Axis = dx < 0 ? -1 : 1
  return { x: Math.abs(up) > 67.5 ? 0 : side, y: up > 35 ? -1 : up < -22.5 ? 1 : 0 }
}
/** Button under a touch: the nearest one of the block, however badly it lands. */
export function nearest<T extends { x: number; y: number }>(spots: T[], x: number, y: number): T {
  return spots.reduce((a, b) => Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)
}
