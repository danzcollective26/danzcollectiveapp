/**
 * TEKNO K.O. — how the 3D bodies move. A pose says where hips, hands and feet are; arms and legs
 * follow with two-bone IK. The timing (wind-ups, recoils, falls, the 120 BPM bounce) comes from the
 * same `fighterMotion` as the drawn look, so both read the fight in the same way. No three.js here.
 */
import type { Fighter } from './engine.ts'
import { moveOf, risen } from './engine.ts'
import { TILE, type Motion } from './motion.ts'

/** x forward, y up, z towards the camera, from the feet, in world units. Angles in degrees. */
export interface Rig {
  hx: number; hy: number
  /** lean: trunk forward. yaw: chest turned from the camera (0) to the rival (90). look, nod: the same for the head. */
  lean: number; yaw: number; look: number; nod: number
  /** Lead foot, rear foot, lead hand, rear hand. */
  ax: number; ay: number; az: number; bx: number; by: number; bz: number
  px: number; py: number; pz: number; qx: number; qy: number; qz: number
  /** Toes: positive points down. */
  at: number; bt: number
}
type Triple = [number, number, number]
const rig = (hip: [number, number], turn: [lean: number, yaw: number, look: number, nod: number], a: Triple, b: Triple, p: Triple, q: Triple, at = 0, bt = 0): Rig => ({
  hx: hip[0], hy: hip[1], lean: turn[0], yaw: turn[1], look: turn[2], nod: turn[3], ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], px: p[0], py: p[1], pz: p[2], qx: q[0], qy: q[1], qz: q[2], at, bt,
})

export const RIGS = {
  guard: rig([0, 134], [5, 22, 34, 3], [54, 0, -16], [-54, 0, 20], [80, 206, 28], [-14, 200, 58]),
  crouch: rig([-8, 76], [14, 24, 36, 0], [54, 0, -20], [-48, 0, 24], [74, 148, 28], [-18, 140, 58], 0, 24),
  jab: rig([12, 130], [10, 12, 48, 2], [60, 0, -20], [-54, 0, 22], [165, 222, 0], [-4, 196, 62], 0, 14),
  cross: rig([24, 120], [19, 88, 70, 0], [74, 0, -20], [-64, 0, 22], [42, 200, -26], [172, 200, 20], 0, 34),
  /** Wind-ups: weight on the rear leg, striking arm cocked. */
  cock: rig([-16, 126], [-4, 0, 40, 4], [50, 6, -16], [-56, 0, 20], [84, 218, 30], [-78, 206, 44], -14, 0),
  cockLow: rig([-6, 104], [18, 6, 44, 0], [48, 0, -18], [-52, 0, 22], [76, 176, 30], [-52, 116, 50], 0, 22),
  upper: rig([16, 146], [-4, 76, 62, -14], [50, 0, -20], [-44, 0, 22], [38, 186, -28], [66, 312, 20], 0, 38),
  sweep: rig([-16, 72], [-10, 34, 62, 4], [140, 14, -6], [-34, 0, 20], [44, 152, -30], [10, 138, 46], -58, 10),
  kick: rig([0, 138], [-10, 34, 62, 4], [140, 104, -4], [-8, 66, 20], [50, 200, -34], [-10, 178, 52], -46, 46),
  grab: rig([24, 122], [18, 58, 66, 0], [68, 0, -20], [-58, 0, 22], [150, 208, -20], [146, 196, 34], 0, 26),
  cast: rig([12, 130], [10, 84, 68, 0], [62, 0, -20], [-52, 0, 22], [20, 180, -34], [160, 214, 24], 0, 22),
  block: rig([-6, 128], [-2, 30, 36, 14], [46, 0, -20], [-54, 0, 22], [52, 236, 44], [16, 224, 62]),
  blockLow: rig([-10, 76], [10, 30, 36, 8], [48, 0, -22], [-48, 0, 24], [52, 178, 40], [16, 164, 60], 0, 24),
  hurtBack: rig([-4, 134], [0, 26, 42, -18], [50, 0, -20], [-52, 0, 22], [56, 172, -56], [-40, 178, 60]),
  hurtFront: rig([-16, 124], [8, 58, 66, 22], [48, 0, -20], [-56, 0, 22], [58, 122, -8], [46, 112, 34]),
  limp: rig([0, 128], [6, 34, 40, 18], [44, 0, -20], [-46, 0, 22], [40, 112, -36], [-8, 106, 52]),
  fly: rig([0, 134], [0, 40, 36, -14], [48, 24, -22], [-14, 6, 24], [46, 236, -62], [-20, 240, 66], 30, 40),
  lie: rig([0, 134], [0, 62, 30, 4], [30, 6, -24], [-6, 0, 26], [18, 196, -84], [8, 172, 80], 40, 30),
  rise: rig([0, 142], [6, 26, 36, -6], [34, 30, -18], [-24, 6, 20], [74, 232, 20], [-14, 216, 60], 34, 44),
  tuck: rig([0, 138], [16, 28, 38, 4], [46, 72, -18], [4, 56, 22], [72, 184, 24], [4, 176, 62], 20, 34),
  winFist: rig([0, 144], [-4, 18, 22, -8], [34, 0, -18], [-36, 0, 20], [52, 136, -30], [-26, 316, 34]),
  winArms: rig([0, 144], [-6, 8, 10, -8], [38, 0, -14], [-40, 0, 16], [70, 292, -10], [-74, 292, 14]),
  winFold: rig([0, 146], [-3, 14, 20, -4], [34, 0, -14], [-36, 0, 16], [-16, 186, 42], [22, 178, 50]),
  winPoint: rig([0, 142], [2, 16, 26, -2], [44, 0, -18], [-44, 0, 20], [112, 214, 74], [-46, 136, 26]),
} satisfies Record<string, Rig>
export type RigName = keyof typeof RIGS
const KEYS = Object.keys(RIGS.guard) as (keyof Rig)[]

/** How each of the 12 celebrates. */
export const WIN: Record<Fighter['def'], RigName> = {
  juanfranela: 'winPoint', chicharro: 'winFist', jokannon: 'winFist', luismisil: 'winArms', mesm: 'winPoint', roncero: 'winFold',
  cosanostra: 'winFold', leonidas: 'winArms', bauldozer: 'winArms', tomyhawk: 'winFist', monolito: 'winFold', alpixel: 'winPoint',
}

export function rigName(f: Fighter, m: Motion): RigName {
  const move = moveOf(f)
  switch (f.state) {
    case 'blockstun': return f.crouchBlock ? 'blockLow' : 'block'
    case 'hitstun': return f.y > 0 ? 'fly' : f.combo % 2 ? 'hurtBack' : 'hurtFront'
    case 'dizzy': return 'limp'
    case 'land': return 'crouch'
    case 'knockdown': return f.wake === 'roll' && f.frame > 30 || risen(f) > 33 ? 'crouch' : 'lie'
    case 'ko': return f.y > 0 ? 'fly' : 'lie'
    case 'win': return f.frame < 8 ? 'crouch' : WIN[f.def]
    case 'jump': return f.frame >= 4 && f.vy <= 9 && f.vy > -9 ? 'tuck' : 'rise'
    case 'attack': {
      if (move && f.y <= 0 && f.frame < move.startup && move.startup > 7 && f.contact === null && (m.pose === 'guard' || m.pose === 'crouch')) return m.pose === 'crouch' || move.level === 'low' || f.move === 'antiair' ? 'cockLow' : 'cock'
      if (!move || m.pose === 'guard' || m.pose === 'crouch') return m.pose === 'crouch' ? 'crouch' : f.y > 0 ? 'rise' : 'guard'
      if (move.level === 'throw') return 'grab'
      if (m.pose === 'sweep') return f.y > 0 || f.move === 'air' || move.level === 'high' ? 'kick' : 'sweep'
      if (f.move === 'special' && move.projectile) return 'cast'
      return m.pose
    }
  }
  return m.pose
}

/** Moves `from` towards the pose, `share` of the way. */
export function blend(from: Rig, to: Rig, share: number) { for (const k of KEYS) from[k] += (to[k] - from[k]) * share; return from }
export const copyRig = (r: Rig): Rig => ({ ...r })
/** Share of the way per frame: strikes and hits snap, the rest flows. */
export const speed = (f: Fighter) => f.state === 'attack' ? 0.62 : f.state === 'hitstun' || f.state === 'blockstun' ? 0.6 : f.state === 'ko' || f.state === 'knockdown' ? 0.3 : 0.26

const RAD = Math.PI / 180, UNIT = 300 / TILE.standing
/** The pose with the breathing, steps, recoil and squash of this frame on top. */
export function settle(base: Rig, m: Motion): Rig {
  const r = { ...base }
  const extra = m.lean * RAD, c = Math.cos(extra), s = Math.sin(extra), drop = r.hy * (1 - m.stretch) * 1.5
  r.lean += m.lean; r.nod += m.head * 0.8
  for (const [x, y] of [['px', 'py'], ['qx', 'qy']] as const) { const dx = r[x] - r.hx, dy = r[y] - r.hy; r[x] = r.hx + dx * c + dy * s; r[y] = r.hy - dx * s + dy * c - drop }
  r.hy -= drop
  r.ax = r.hx + (r.ax - r.hx) * m.stance; r.bx = r.hx + (r.bx - r.hx) * m.stance
  r.ay += m.front * UNIT; r.by += m.back * UNIT
  return r
}

/** Middle joint of a limb from `a` to `b` with these lengths, bent towards the pole. Also returns the reached end. */
export function reach(a: Triple, b: Triple, upper: number, lower: number, pole: Triple): { joint: Triple; end: Triple } {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  const far = Math.hypot(dx, dy, dz) || 1, d = Math.max(Math.abs(upper - lower) + 4, Math.min(upper + lower - 0.6, far))
  dx /= far; dy /= far; dz /= far
  const along = (upper * upper - lower * lower + d * d) / (2 * d), out = Math.sqrt(Math.max(0, upper * upper - along * along))
  const dot = pole[0] * dx + pole[1] * dy + pole[2] * dz
  let nx = pole[0] - dx * dot, ny = pole[1] - dy * dot, nz = pole[2] - dz * dot
  const n = Math.hypot(nx, ny, nz) || 1; nx /= n; ny /= n; nz /= n
  return { joint: [a[0] + dx * along + nx * out, a[1] + dy * along + ny * out, a[2] + dz * along + nz * out], end: [a[0] + dx * d, a[1] + dy * d, a[2] + dz * d] }
}
