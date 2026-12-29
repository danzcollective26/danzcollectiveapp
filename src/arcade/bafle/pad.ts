/** OPERACIÓN BAFLE · console controllers, read with the browser's standard layout. */
export interface Pad { x: number; up: boolean; down: boolean; jump: boolean; fire: boolean; ball: boolean; pause: boolean; ok: boolean }
type Raw = { axes: readonly number[]; buttons: readonly { pressed: boolean }[] }
/** Stick or cross to move and aim, A jumps, X or the right triggers fire, B or Y throws the ball, START pauses. */
export function readPad(raw: Raw): Pad {
  const on = (...n: number[]) => n.some(i => raw.buttons[i]?.pressed), [h = 0, v = 0] = raw.axes
  return { x: on(15) || h > .35 ? 1 : on(14) || h < -.35 ? -1 : 0, up: on(12) || v < -.5, down: on(13) || v > .6, jump: on(0), fire: on(2, 5, 7), ball: on(1, 3), pause: on(9), ok: on(0) }
}
export const REST: Pad = { x: 0, up: false, down: false, jump: false, fire: false, ball: false, pause: false, ok: false }
export const currentPad = (): Pad | null => { try { const raw = navigator.getGamepads?.().find(p => p?.connected); return raw ? readPad(raw) : null } catch { return null } }
