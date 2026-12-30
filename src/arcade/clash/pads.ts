/** TEKNO K.O. — keyboard and game pads as the same buttons as the touch controls. */
import { NO_INPUT, type Axis, type ClashInput, type PlayerId } from './engine.ts'

export const KEYS: Record<string, [PlayerId, keyof ClashInput, number]> = {
  KeyA: [0, 'x', -1], KeyD: [0, 'x', 1], KeyW: [0, 'y', -1], KeyS: [0, 'y', 1], KeyF: [0, 'a', 1], KeyG: [0, 'b', 1], KeyH: [0, 'c', 1],
  ArrowLeft: [1, 'x', -1], ArrowRight: [1, 'x', 1], ArrowUp: [1, 'y', -1], ArrowDown: [1, 'y', 1], KeyK: [1, 'a', 1], KeyL: [1, 'b', 1], Semicolon: [1, 'c', 1],
}
const toAxis = (v: number): Axis => v > 0 ? 1 : v < 0 ? -1 : 0
export const merge = (a: ClashInput, b: ClashInput): ClashInput => ({ x: toAxis(a.x + b.x), y: toAxis(a.y + b.y), a: a.a || b.a, b: a.b || b.b, c: a.c || b.c })

type Pad = Pick<Gamepad, 'axes' | 'buttons'>
/** Cross or stick to move; the two lower-left buttons hit, the other two are the special and the shoulders the DROP. */
export function readPad(pad: Pad): ClashInput {
  const on = (...list: number[]) => list.some(i => pad.buttons[i]?.pressed), lean = (i: number, least: number) => Math.abs(pad.axes[i] ?? 0) > least ? Math.sign(pad.axes[i]) : 0
  // Up is a jump, so the stick has to mean it.
  return { x: toAxis((on(15) ? 1 : 0) - (on(14) ? 1 : 0) + lean(0, 0.4)), y: toAxis((on(13) ? 1 : 0) - (on(12) ? 1 : 0) + lean(1, 0.6)), a: on(0, 2), b: on(1, 3), c: on(4, 5, 6, 7) }
}
/** The pads plugged in, in order. */
export function pads(): Gamepad[] { try { return [...navigator.getGamepads()].filter((p): p is Gamepad => Boolean(p?.connected)) } catch { return [] } }
export const padInput = (n: number): ClashInput => { const p = pads()[n]; return p ? readPad(p) : NO_INPUT }
