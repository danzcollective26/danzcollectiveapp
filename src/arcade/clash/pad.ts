/** TEKNO K.O. — what a thumb means. */
import type { Axis } from './engine'

export interface PadValue { x: Axis; y: Axis; /** The stick has just been pushed to the edge. */ run?: boolean }
/**
 * Eight directions out of a thumb that is never exact. Walking forward with the thumb a little high
 * must not jump, so the jumping diagonals only start 35 degrees above the horizontal.
 */
export function eightWay(dx: number, dy: number, dead: number): PadValue {
  if (Math.hypot(dx, dy) < dead) return { x: 0, y: 0 }
  const up = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI, side: Axis = dx < 0 ? -1 : 1
  return { x: Math.abs(up) > 67.5 ? 0 : side, y: up > 35 ? -1 : up < -22.5 ? 1 : 0 }
}
/**
 * What a real stick means, from how far and where the thumb leans it (1 is the rim). A little is enough
 * to walk, a jump or a crouch have to be meant, and every limit gives some way before letting go, so a
 * thumb resting on one does not flicker between two moves.
 */
export function stickWay(dx: number, dy: number, was: PadValue): PadValue {
  const lean = Math.hypot(dx, dy), moving = was.x !== 0 || was.y !== 0
  if (!Number.isFinite(lean) || lean < (moving ? 0.18 : 0.26)) return { x: 0, y: 0 }
  const up = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI, side: Axis = dx < 0 ? -1 : 1
  const y: Axis = up > (was.y === -1 ? 34 : 40) && lean > (was.y === -1 ? 0.4 : 0.55) ? -1
    : up < (was.y === 1 ? -26 : -32) && lean > (was.y === 1 ? 0.35 : 0.45) ? 1 : 0
  return { x: Math.abs(up) > (was.x === side ? 72 : 65) ? 0 : side, y }
}
/** Pushed past the rim, on the way out, not while it stays there. */
export const STICK_RUN = 1.3
/** Button under a touch: the nearest one of the block, however badly it lands. */
export function nearest<T extends { x: number; y: number }>(spots: T[], x: number, y: number): T {
  return spots.reduce((a, b) => Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)
}
/** Steps a thumb that has just let go still counts for the button pressed next. */
export const GRACE = 4
export interface Trail { x: Axis; y: Axis; left: number }
/**
 * Forward and GOLPE at the same time is the strong one, but a thumb often lets go a hair before. For a moment
 * the last forward or down still counts, only for a button that has just been pressed. Never a jump nor a block.
 */
export function lingering(trail: Trail, now: { x: Axis; y: Axis }, facing: number, pressed: boolean): { x: Axis; y: Axis } {
  if (now.x || now.y) { trail.x = now.x === facing ? now.x : 0; trail.y = now.y === 1 ? 1 : 0; trail.left = GRACE; return now }
  if (trail.left <= 0) return now
  trail.left--
  if (!pressed) return now
  trail.left = 0
  return { x: trail.x, y: trail.y }
}
