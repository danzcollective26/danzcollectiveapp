/** TEKNO K.O. — keyboard and game pads as the same buttons as the touch controls. */
import { NO_INPUT, type Axis, type ClashInput, type PlayerId } from './engine.ts'

export const KEYS: Record<string, [PlayerId, keyof ClashInput, number]> = {
  KeyA: [0, 'x', -1], KeyD: [0, 'x', 1], KeyW: [0, 'y', -1], KeyS: [0, 'y', 1], KeyF: [0, 'a', 1], KeyG: [0, 'b', 1], KeyH: [0, 'c', 1],
  ArrowLeft: [1, 'x', -1], ArrowRight: [1, 'x', 1], ArrowUp: [1, 'y', -1], ArrowDown: [1, 'y', 1], KeyK: [1, 'a', 1], KeyL: [1, 'b', 1], Semicolon: [1, 'c', 1],
}
/** What is in the hands of whoever plays, by the last thing they touched. */
export type Hands = 'touch' | 'keys' | 'pad'
/** What each button is called on a keyboard, per player, and on a pad. */
export const KEY_NAMES = [{ a: 'F', b: 'G', c: 'H' }, { a: 'K', b: 'L', c: 'Ñ' }] as const, PAD_NAMES = { a: 'A', b: 'B', c: 'LB' } as const
export const nameOf = (hands: Hands, player: PlayerId, button: 'a' | 'b' | 'c') => hands === 'keys' ? KEY_NAMES[player][button] : hands === 'pad' ? PAD_NAMES[button] : null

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

/** Which pad belongs to each player. A pad that goes to sleep keeps its place: the other one does not become player 1. */
export type Seats = [number | null, number | null]
export function seatPads(seats: Seats, plugged: readonly number[]): Seats {
  const next: Seats = [...seats], fresh = plugged.filter(i => !next.includes(i))
  for (const empty of [true, false]) for (const n of [0, 1] as const) if (fresh.length && (empty ? next[n] === null : !plugged.includes(next[n]!))) next[n] = fresh.shift()!
  return next
}
let seats: Seats = [null, null]
export const padInput = (n: PlayerId): ClashInput => { const on = pads(); seats = seatPads(seats, on.map(p => p.index)); const p = on.find(p => p.index === seats[n]); return p ? readPad(p) : NO_INPUT }
/** Somebody alone plays with whichever pad they pick up. */
export const anyPad = (): ClashInput => pads().reduce((sum, p) => merge(sum, readPad(p)), NO_INPUT)
