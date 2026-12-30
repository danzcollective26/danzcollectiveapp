/**
 * OPERACIÓN BAFLE · how a body takes a blow, dances and leaves. Whole-body poses, one a beat: the body snaps to each and
 * holds it, so it is read at arm's length. Pure numbers, no three.js.
 */
type P3 = readonly [number, number, number]
/** Facing the camera. x to the front of whoever dances, y up, z towards the camera. Hands from the hip, feet from the ground; `l` is the side of +x. */
export interface Figure { /** Hip: aside and down. */ hx: number; drop: number; /** Degrees: trunk aside, turned from the camera, head aside. */ lean: number; yaw: number; nod: number; l: P3; r: P3; fl: P3; fr: P3; /** A whole turn on the way into this pose. */ whirl?: boolean }
const flip = ([x, y, z]: P3): P3 => [-x, y, z]
const mirror = (f: Figure): Figure => ({ ...f, hx: -f.hx, lean: -f.lean, yaw: -f.yaw, nod: -f.nod, l: flip(f.r), r: flip(f.l), fl: flip(f.fr), fr: flip(f.fl) })

const STOMP: Figure = { hx: 12, drop: 14, lean: 9, yaw: -18, nod: 8, l: [50, 22, 34], r: [-58, 144, 14], fl: [34, 0, 0], fr: [-34, 58, 26] }
const POINT: Figure = { hx: -24, drop: 12, lean: -13, yaw: 14, nod: -9, l: [98, 136, 14], r: [-54, 6, 22], fl: [56, 0, 4], fr: [-30, 0, 0] }
const CROSS: Figure = { hx: 20, drop: 34, lean: 15, yaw: -26, nod: 12, l: [-34, 8, 48], r: [-56, 8, 20], fl: [44, 0, 0], fr: [-44, 0, 6] }
const SQUAT: Figure = { hx: 0, drop: 54, lean: 0, yaw: 0, nod: 0, l: [96, 112, 12], r: [-96, 112, 12], fl: [58, 0, 6], fr: [-58, 0, 6] }
const REACH: Figure = { hx: 0, drop: -4, lean: 0, yaw: 0, nod: 0, l: [44, 150, 10], r: [-44, 150, 10], fl: [20, 10, 0], fr: [-20, 10, 0] }
const SWAY: Figure = { hx: -28, drop: 26, lean: 18, yaw: 16, nod: 16, l: [112, 92, 16], r: [36, 142, 18], fl: [52, 0, 0], fr: [-36, 0, 4] }
const WINGS: Figure = { hx: 0, drop: 24, lean: 0, yaw: 0, nod: 0, l: [124, 66, 10], r: [-124, 66, 10], fl: [50, 0, 0], fr: [-50, 0, 0] }
const SPIN: Figure = { hx: 0, drop: 4, lean: 0, yaw: 0, nod: 0, l: [-14, 46, 44], r: [14, 58, 40], fl: [10, 0, 0], fr: [-8, 34, 14], whirl: true }
const STRIKE: Figure = { hx: 26, drop: 20, lean: -16, yaw: 20, nod: -10, l: [40, 148, 16], r: [-88, 14, 20], fl: [36, 0, 0], fr: [-56, 0, 8] }

/** Hammer of a techno floor, the finger to the ceiling, the wave of raised arms, and the turn. */
export const DANCES: readonly (readonly Figure[])[] = [[STOMP, mirror(STOMP)], [POINT, CROSS, mirror(POINT), mirror(CROSS)], [SQUAT, REACH, SWAY, REACH, SQUAT, REACH, mirror(SWAY), REACH], [WINGS, SPIN, STRIKE, mirror(STRIKE)]]
/** Folded backwards by the blow, one foot off the ground. */
export const STRUCK: Figure = { hx: -26, drop: 20, lean: 40, yaw: 34, nod: 30, l: [62, 92, -18], r: [44, 116, 46], fl: [52, 34, 0], fr: [-30, 0, 4] }
/** A star in the air: whoever leaves, leaves happy. */
export const STAR: Figure = { hx: 0, drop: 0, lean: 0, yaw: 0, nod: 0, l: [92, 126, 14], r: [-92, 126, 14], fl: [66, 26, 0], fr: [-66, 26, 0] }

const FIELDS = 17
/** Hip, trunk, hands and feet as a row of numbers, so that one pose can melt into the next. */
const flat = (f: Figure): number[] => [f.hx, f.drop, f.lean, f.yaw, f.nod, ...f.l, ...f.r, ...f.fl, ...f.fr]
const rows = new Map<Figure, number[]>(), row = (f: Figure) => { let r = rows.get(f); if (!r) rows.set(f, r = flat(f)); return r }
/** Goes past the pose a little and comes back: that is what makes it land on the beat. */
const snap = (t: number) => { const k = Math.min(1, t) - 1; return 1 + 2.7 * k ** 3 + 1.7 * k ** 2 }
/** The dance number `style` after `count` beats: a row of numbers and how much of a whole turn has been done, 0–1. */
export function danceAt(style: number, count: number, into: number[] = []): { row: number[]; whirl: number } {
  const steps = DANCES[style % DANCES.length], n = Math.floor(count), t = count - n, to = steps[n % steps.length], from = steps[(n + steps.length - 1) % steps.length], a = row(from), b = row(to), k = snap(t / .42)
  for (let i = 0; i < FIELDS; i++) into[i] = a[i] + (b[i] - a[i]) * k
  // Knees give between beats.
  into[1] += Math.sin(Math.min(1, t / .42) * Math.PI) * 12 + Math.max(0, t - .7) * 26
  for (const i of [12, 15]) into[i] = Math.max(0, into[i])
  return { row: into, whirl: to.whirl ? Math.min(1, t / .8) : 0 }
}
export const still = (f: Figure) => row(f)
