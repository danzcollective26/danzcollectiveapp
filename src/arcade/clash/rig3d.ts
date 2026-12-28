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
  /** Grabbing: lifted by the clothes, then thrown down over the hip. */
  lift: rig([8, 126], [-6, 60, 60, -8], [58, 0, -20], [-56, 0, 22], [104, 246, -18], [100, 240, 34], 0, 12),
  hurl: rig([30, 112], [32, 74, 66, 12], [84, 0, -20], [-62, 0, 22], [146, 150, -22], [140, 128, 34], 0, 32),
  held: rig([0, 138], [4, 40, 44, -16], [22, 10, -22], [-18, -4, 26], [66, 236, -26], [52, 232, 44], 38, 44),
  /** Swept: the lead foot leaves the floor and the trunk folds over it. */
  hurtLow: rig([-10, 118], [24, 34, 50, 10], [18, 26, -22], [-58, 0, 22], [66, 150, -34], [-54, 168, 62], 22, 0),
  /** Getting up: on one elbow, then on one knee. These two turn with the body. */
  elbow: rig([0, 134], [44, 58, 40, 14], [46, 44, -24], [2, 0, 26], [70, 214, 26], [-26, 176, 66], 20, 30),
  knee: rig([-4, 88], [26, 30, 34, -6], [48, 0, -18], [-50, 8, 24], [58, 122, 30], [-10, 100, 58], 0, 52),
  winFist: rig([0, 144], [-4, 18, 22, -8], [34, 0, -18], [-36, 0, 20], [52, 136, -30], [-26, 316, 34]),
  winArms: rig([0, 144], [-6, 8, 10, -8], [38, 0, -14], [-40, 0, 16], [70, 292, -10], [-74, 292, 14]),
  winFold: rig([0, 146], [-3, 14, 20, -4], [34, 0, -14], [-36, 0, 16], [-16, 186, 42], [22, 178, 50]),
  winPoint: rig([0, 142], [2, 16, 26, -2], [44, 0, -18], [-44, 0, 20], [112, 214, 74], [-46, 136, 26]),
} satisfies Record<string, Rig>
export type RigName = keyof typeof RIGS
const KEYS = Object.keys(RIGS.guard) as (keyof Rig)[]

/** What makes each of the 12 move like themselves: how they stand, bounce and walk, and their heavy blow. */
export interface Style {
  guard: Rig; cock: Rig; heavy: Rig
  /** 1 is the common amount. bounce: on the beat. lift: how high the feet go. lean: how much they lean into a step. */
  bounce: number; lift: number; lean: number
}
const like = (base: Rig, change: Partial<Rig>): Rig => ({ ...base, ...change })
const style = (guard: Partial<Rig>, cock: Partial<Rig>, heavy: Partial<Rig>, bounce = 1, lift = 1, lean = 1): Style => ({ guard: like(RIGS.guard, guard), cock: like(RIGS.cock, cock), heavy: like(RIGS.cross, heavy), bounce, lift, lean })
export const STYLE: Record<Fighter['def'], Style> = {
  // A tailor measuring: side on, needle ahead, and a fencer's lunge.
  juanfranela: style({ hy: 139, lean: 0, yaw: 6, ax: 46, bx: -44, px: 98, py: 188, pz: 22, qx: -30, qy: 226, qz: 44 }, { px: 44, py: 214, pz: 26, qx: -56, qy: 232, qz: 44, yaw: 14 }, { hx: 36, hy: 108, lean: 15, yaw: 4, look: 58, ax: 96, bx: -76, px: 178, py: 196, pz: -2, qx: -64, qy: 226, qz: 48, bt: 26 }, 0.8, 0.7, 0.6),
  // Nods to the beat with the hands on two decks; pushes the fader with both palms.
  chicharro: style({ hy: 132, lean: 8, ax: 52, bx: -50, px: 82, py: 204, pz: 14, qx: 10, qy: 214, qz: 60 }, { px: 30, py: 182, pz: 4, qx: -14, qy: 178, qz: 60, lean: -8 }, { hx: 28, hy: 122, lean: 22, yaw: 52, look: 62, px: 168, py: 188, pz: -14, qx: 160, qy: 176, qz: 34 }, 1.9, 1.3, 1),
  // Crouched behind the printed gauntlet; a wide hook with all its weight.
  jokannon: style({ hy: 124, lean: 12, yaw: 48, ax: 60, bx: -58, px: 60, py: 204, pz: -6, qx: 58, qy: 190, qz: 56 }, { hx: -10, hy: 116, lean: 6, yaw: -18, qx: -84, qy: 182, qz: 70, px: 76, py: 206, pz: 20 }, { hx: 28, hy: 116, lean: 20, yaw: 104, look: 66, qx: 150, qy: 196, qz: -8, px: 20, py: 176, pz: -52 }, 1, 0.9, 1.4),
  // On his toes with open arms; his heavy is a side kick.
  luismisil: style({ hy: 141, lean: -3, yaw: 30, ax: 40, bx: -40, px: 72, py: 160, pz: -14, qx: -34, qy: 158, qz: 70, at: 10, bt: 16 }, { hy: 140, lean: -8, ax: 34, ay: 62, at: 24, px: 60, py: 196, pz: -20, qx: -30, qy: 170, qz: 66 }, { hx: -6, hy: 136, lean: -30, yaw: 24, look: 60, nod: 10, ax: 146, ay: 74, az: -4, at: -52, bx: -14, by: 0, bz: 20, px: 34, py: 186, pz: -48, qx: -62, qy: 170, qz: 50, bt: 0 }, 1.7, 1.6, 1.2),
  // Leaning back as if he owned the place; slaps with the back of the hand that wears the watch.
  mesm: style({ hy: 137, lean: -7, yaw: 26, look: 26, nod: -8, ax: 50, bx: -44, px: 72, py: 146, pz: 34, qx: 12, qy: 178, qz: 58 }, { yaw: 62, lean: -6, px: -2, py: 210, pz: 40, qx: -30, qy: 150, qz: 60 }, { hx: 20, hy: 126, lean: 8, yaw: -8, look: 50, px: 168, py: 218, pz: -18, qx: -48, qy: 148, qz: 62, ax: 74 }, 0.8, 0.8, 0.6),
  // Upright and side on, one hand behind the back; a single straight.
  roncero: style({ hy: 143, lean: -2, yaw: 2, look: 38, ax: 38, bx: -36, px: 92, py: 206, pz: 8, qx: -34, qy: 152, qz: -12 }, { hy: 138, lean: -7, yaw: 16, px: 30, py: 208, pz: 20, qx: -38, qy: 150, qz: -8 }, { hx: 26, hy: 124, lean: 10, yaw: 0, look: 56, ax: 82, bx: -62, px: 176, py: 212, pz: -4, qx: -40, qy: 160, qz: -16 }, 0.5, 0.5, 0.4),
  // Heavy and low, fists at the waist; a hammer from above with both rings.
  cosanostra: style({ hy: 126, lean: 9, yaw: 28, nod: 6, ax: 62, bx: -62, px: 84, py: 164, pz: 14, qx: 24, qy: 158, qz: 76 }, { hy: 138, lean: -14, yaw: 40, px: 20, py: 306, pz: -10, qx: -10, qy: 304, qz: 44 }, { hx: 34, hy: 104, lean: 34, yaw: 60, look: 60, px: 148, py: 146, pz: -14, qx: 142, qy: 138, qz: 24, ax: 82, bx: -66 }, 0.6, 0.6, 1.3),
  // A wrestler looking for the hold; comes in with the whole shoulder.
  leonidas: style({ hy: 122, lean: 16, yaw: 36, nod: -8, ax: 64, bx: -60, px: 96, py: 196, pz: -30, qx: 56, qy: 184, qz: 84 }, { hx: -22, hy: 112, lean: 20, yaw: -24, px: 40, py: 172, pz: 20, qx: -60, qy: 150, qz: 70 }, { hx: 50, hy: 112, lean: 34, yaw: -34, look: 62, px: 126, py: 206, pz: 16, qx: -36, qy: 128, qz: 60, ax: 92, bx: -72 }, 0.9, 0.8, 1.5),
  // Bent like somebody who has been moving boxes all night; swings the flight case from below.
  bauldozer: style({ hy: 120, lean: 20, yaw: 30, nod: -10, ax: 62, bx: -58, px: 86, py: 158, pz: -10, qx: 30, qy: 146, qz: 78 }, { hx: -18, hy: 112, lean: 14, yaw: -26, px: 60, py: 176, pz: 0, qx: -104, qy: 116, qz: 50 }, { hx: 30, hy: 114, lean: 14, yaw: 100, look: 66, px: -20, py: 170, pz: -56, qx: 146, qy: 128, qz: 6 }, 0.7, 1, 1.6),
  // Axe on the shoulder; brings it down from above.
  tomyhawk: style({ hy: 130, lean: 6, yaw: 16, ax: 58, bx: -58, px: 82, py: 178, pz: 30, qx: -30, qy: 222, qz: 58 }, { hx: -14, hy: 138, lean: -16, yaw: 20, px: 74, py: 220, pz: 10, qx: -52, qy: 316, qz: 30 }, { hx: 32, hy: 108, lean: 30, yaw: 86, look: 64, px: 10, py: 146, pz: -50, qx: 150, qy: 150, qz: 6, ax: 84 }, 1, 1, 1.1),
  // A wall: straight, arms crossed low, hardly moving; a jab with the torch.
  monolito: style({ hy: 141, lean: -3, yaw: 18, look: 28, nod: 6, ax: 46, bx: -46, px: 52, py: 158, pz: 44, qx: 34, qy: 176, qz: 66 }, { hy: 136, lean: -6, yaw: 4, px: 78, py: 196, pz: 20, qx: -74, qy: 208, qz: 46 }, { hx: 22, hy: 126, lean: 14, yaw: 96, look: 68, qx: 176, qy: 206, qz: 6, px: 24, py: 168, pz: -40 }, 0.35, 0.5, 0.5),
  // Filming the whole time; swings the camera across.
  alpixel: style({ hy: 136, lean: -4, yaw: 14, look: 26, ax: 48, bx: -48, px: 78, py: 226, pz: 26, qx: 30, qy: 206, qz: 54 }, { yaw: 70, lean: -4, px: -6, py: 214, pz: 54, qx: -46, qy: 186, qz: 50 }, { hx: 20, hy: 126, lean: 10, yaw: -16, look: 52, px: 166, py: 212, pz: -22, qx: -36, qy: 190, qz: 62 }, 1.3, 1.2, 0.9),
}

/** Where the heavy blow of each one lands, from the feet. */
export const heavyHeight = (def: Fighter['def']) => { const { ax, ay, px, py, qx, qy } = STYLE[def].heavy; return [[px, py], [qx, qy], [ax - 20, ay]].sort((a, b) => b[0] - a[0])[0][1] }

/** Faces: opening of eyes and mouth, width of the mouth, height and tilt of the brows. */
export const FACE = {
  calm: { eyes: 0.82, mouth: 1, wide: 1, brow: 0, tilt: 0 },
  effort: { eyes: 0.62, mouth: 2.1, wide: 0.9, brow: -3, tilt: 0.24 },
  hurt: { eyes: 0.16, mouth: 2.8, wide: 0.8, brow: 1, tilt: -0.62 },
  smile: { eyes: 0.62, mouth: 1.9, wide: 1.35, brow: 4, tilt: -0.3 },
} satisfies Record<string, { eyes: number; mouth: number; wide: number; brow: number; tilt: number }>
export const faceOf = (f: Fighter): keyof typeof FACE => f.state === 'hitstun' || f.state === 'knockdown' || f.state === 'ko' || f.state === 'dizzy' ? 'hurt' : f.state === 'win' ? 'smile' : f.state === 'attack' && f.move !== 'jab' ? 'effort' : 'calm'

/** Frames the grabber holds the rival up before letting go. */
const HOLD = 5
const grabbing = (f: Fighter | null) => Boolean(f && f.state === 'attack' && f.contact === 'hit' && moveOf(f)?.level === 'throw')
/** A light blow only turns the head, a sweep takes the foot, a grab lifts straight up. */
export function react(f: Fighter, m: Motion, foe: Fighter | null): Motion {
  if (f.state === 'knockdown' && f.wake !== 'roll' && risen(f) > 23) {
    // One smooth turn from the back to the feet, a little lifted so nothing sinks in the floor.
    const t = Math.min(1, (risen(f) - 23) / 20), k = t * t * (3 - 2 * t)
    return { ...m, rot: -88 * (1 - k), lean: 0, head: 0, dx: 0, dy: 34 * Math.sin(k * Math.PI), stretch: 1, stance: 1, front: 0, back: 0 }
  }
  if (f.state !== 'hitstun' || !foe) return m
  if (grabbing(foe) && foe.contactAge <= HOLD) return { ...m, rot: 0, lean: 0, head: -12, stance: 0.8, front: 0, dy: 10 }
  if (f.y > 0 || foe.state !== 'attack') return m
  if (foe.move === 'jab') return { ...m, lean: m.lean * 0.45, head: m.head * 0.9, rot: 0, dx: m.dx * 0.6, stretch: 1 }
  if (foe.move === 'low') return { ...m, lean: Math.abs(m.lean) * 0.4, head: 6, rot: 4 }
  return m
}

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

const mix = (a: Rig, b: Rig, share: number) => blend({ ...a }, b, share)
/** The pose each fighter goes to: the common ones, or their own way of doing it. */
export function rigFor(f: Fighter, m: Motion, foe: Fighter | null = null): Rig {
  const own = STYLE[f.def], name = rigName(f, m)
  if (name === 'guard') return own.guard
  if (f.state === 'attack' && f.move === 'heavy') { if (name === 'cock') return own.cock; if (name === 'cross') return own.heavy }
  if (name === 'grab' && grabbing(f)) return f.contactAge <= HOLD ? RIGS.lift : RIGS.hurl
  if (f.state === 'hitstun' && foe) {
    if (grabbing(foe) && foe.contactAge <= HOLD) return RIGS.held
    if (f.y <= 0 && foe.state === 'attack') {
      if (foe.move === 'low') return RIGS.hurtLow
      if (foe.move === 'jab') return mix(own.guard, RIGS[name], 0.55)
    }
  }
  if (f.state === 'knockdown' && f.wake !== 'roll') { const t = risen(f); if (t > 33) return RIGS.knee; if (t > 23) return RIGS.elbow }
  return RIGS[name]
}

/** Moves `from` towards the pose, `share` of the way. */
export function blend(from: Rig, to: Rig, share: number) { for (const k of KEYS) from[k] += (to[k] - from[k]) * share; return from }
export const copyRig = (r: Rig): Rig => ({ ...r })
/** Share of the way per frame: strikes and hits snap, the rest flows. */
export const speed = (f: Fighter) => f.state === 'attack' ? 0.62 : f.state === 'hitstun' || f.state === 'blockstun' ? 0.6 : f.state === 'ko' || f.state === 'knockdown' ? 0.3 : 0.26

const RAD = Math.PI / 180, UNIT = 300 / TILE.standing
/** The pose with the breathing, steps, recoil and squash of this frame on top. */
export function settle(base: Rig, m: Motion, f: Fighter): Rig {
  const r = { ...base }, own = STYLE[f.def], idle = f.state === 'idle', walk = f.state === 'walk'
  const lean = m.lean * (idle ? own.bounce : walk ? own.lean : 1)
  const extra = lean * RAD, c = Math.cos(extra), s = Math.sin(extra), drop = r.hy * (1 - m.stretch) * 1.5 * (idle ? own.bounce : 1)
  r.lean += lean; r.nod += m.head * 0.8
  for (const [x, y] of [['px', 'py'], ['qx', 'qy']] as const) { const dx = r[x] - r.hx, dy = r[y] - r.hy; r[x] = r.hx + dx * c + dy * s; r[y] = r.hy - dx * s + dy * c - drop }
  r.hy -= drop
  r.ax = r.hx + (r.ax - r.hx) * m.stance; r.bx = r.hx + (r.bx - r.hx) * m.stance
  r.ay += m.front * UNIT * (walk ? own.lift : 1); r.by += m.back * UNIT * (walk ? own.lift : 1)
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
