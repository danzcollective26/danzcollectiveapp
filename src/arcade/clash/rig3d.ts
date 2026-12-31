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
  /** Pushed: pulled close by the shirt, then both palms. */
  pull: rig([-8, 126], [-6, 50, 60, -4], [56, 0, -20], [-60, 0, 22], [94, 214, -16], [90, 206, 32], 0, 8),
  shove: rig([38, 116], [24, 78, 66, 0], [92, 0, -20], [-70, 0, 22], [178, 204, -20], [174, 194, 32], 0, 36),
  /** Tripped: an arm across the chest and the leg taken from behind. */
  hook: rig([10, 124], [6, 40, 62, 0], [84, 10, -4], [-46, 0, 20], [112, 224, -18], [98, 206, 38], -10, 8),
  reap: rig([-4, 114], [30, 26, 60, 14], [122, 62, 6], [-20, 0, 18], [112, 132, -26], [96, 112, 42], -34, 6),
  /** Carried over the head like one more box, then down with the whole body. */
  press: rig([0, 142], [-6, 16, 26, -24], [54, 0, -18], [-54, 0, 22], [48, 314, -34], [-36, 314, 40]),
  slam: rig([34, 90], [46, 60, 60, 0], [94, 0, -20], [-62, 0, 22], [146, 92, -28], [140, 80, 36], 0, 38),
  held: rig([0, 138], [4, 40, 44, -16], [22, 10, -22], [-18, -4, 26], [66, 236, -26], [52, 232, 44], 38, 44),
  /** Swept: the lead foot leaves the floor and the trunk folds over it. */
  hurtLow: rig([-10, 118], [24, 34, 50, 10], [18, 26, -22], [-58, 0, 22], [66, 150, -34], [-54, 168, 62], 22, 0),
  /** Whipped back by a blow to the head: chin up, arms left behind. */
  hurtHead: rig([-14, 127], [-14, 8, 6, -30], [60, 6, -20], [-58, 0, 22], [66, 152, -76], [-66, 158, 78], -16, 0),
  /** The air knocked out: folded round the fist, both hands to the belly. */
  hurtGut: rig([-36, 110], [30, 52, 62, 24], [54, 0, -20], [-46, 0, 22], [44, 132, 6], [34, 122, 42], 0, 30),
  /** Turned round by the blow, back to the rival. */
  hurtSpin: rig([-6, 122], [16, -72, -84, 12], [50, 0, -14], [-52, 10, 18], [58, 168, -84], [-72, 142, 26], 0, 36),
  /** Struck by something thrown: every limb stiff. */
  hurtShock: rig([0, 142], [-6, 34, 26, -20], [48, 8, -26], [-50, 0, 28], [92, 226, -78], [-82, 224, 84], 14, 24),
  /** In the air: lifted by the chin, or folded in two by a great blow. */
  flyUp: rig([0, 140], [-20, 34, 16, -34], [12, 26, -20], [-34, 4, 24], [24, 292, -72], [-54, 282, 76], 48, 50),
  flyFold: rig([-30, 128], [30, 48, 40, 18], [84, 74, -26], [74, 50, 28], [96, 186, -66], [90, 172, 70], -16, -8),
  /** On the floor by parts: the back lands first, then legs and arms fall. */
  crash: rig([0, 134], [12, 62, 30, 26], [84, 56, -26], [62, 38, 28], [58, 246, -76], [40, 240, 80], 12, 12),
  slump: rig([0, 134], [-4, 62, 30, -10], [50, 14, -26], [16, 4, 28], [-6, 214, -88], [-12, 196, 86], 30, 24),
  /** Getting up: on one elbow, then on one knee. These two turn with the body. */
  elbow: rig([0, 134], [44, 58, 40, 14], [46, 44, -24], [2, 0, 26], [70, 214, 26], [-26, 176, 66], 20, 30),
  knee: rig([-4, 88], [26, 30, 34, -6], [48, 0, -18], [-50, 8, 24], [58, 122, 30], [-10, 100, 58], 0, 52),
  winFist: rig([0, 144], [-4, 18, 22, -8], [34, 0, -18], [-36, 0, 20], [52, 136, -30], [-26, 316, 34]),
  winArms: rig([0, 144], [-6, 8, 10, -8], [38, 0, -14], [-40, 0, 16], [70, 292, -10], [-74, 292, 14]),
  winFold: rig([0, 146], [-3, 14, 20, -4], [34, 0, -14], [-36, 0, 16], [-16, 186, 42], [22, 178, 50]),
  winPoint: rig([0, 142], [2, 16, 26, -2], [44, 0, -18], [-44, 0, 20], [112, 214, 74], [-46, 136, 26]),
  /** The other way of winning: both arms flexed, or a stage bow. */
  winFlex: rig([0, 138], [-8, 6, 14, -10], [58, 0, -16], [-58, 0, 18], [64, 282, -34], [-64, 282, 38]),
  winBow: rig([-10, 130], [44, 34, 30, 20], [40, 0, -16], [-44, 0, 20], [34, 146, 40], [-100, 210, 60]),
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

/** Their own way into a DROP, held while the world stops, and the last blow, held after it lands. */
interface Drop { enter: Rig; finish: Rig; /** Hands open in each. */ open: [boolean, boolean] }
const drop = (enter: Partial<Rig>, finish: Partial<Rig>, open: Drop['open'] = [false, false]): Drop => ({ enter: like(RIGS.guard, enter), finish: like(RIGS.cross, finish), open })
export const DROP: Record<Fighter['def'], Drop> = {
  // Draws the needle to the ceiling; the deepest lunge.
  juanfranela: drop({ hy: 143, lean: -8, yaw: 0, nod: -10, ax: 30, bx: -30, px: 34, py: 316, pz: 10, qx: -50, qy: 150, qz: 30 }, { hx: 52, hy: 86, lean: 18, yaw: 2, look: 56, ax: 122, bx: -92, px: 208, py: 180, pz: -2, qx: -58, qy: 212, qz: 40, bt: 40 }),
  // One hand on the headphones and the other asking for noise; both palms bring the fader down.
  chicharro: drop({ hy: 138, lean: -4, look: 20, nod: 10, px: 40, py: 318, pz: -10, qx: 14, qy: 262, qz: 48 }, { hx: 28, hy: 84, lean: 36, yaw: 50, look: 60, ax: 78, bx: -62, px: 124, py: 84, pz: -26, qx: 118, qy: 78, qz: 34 }, [true, true]),
  // Calls the great fist from above; hammers it into the floor.
  jokannon: drop({ hy: 134, lean: -10, yaw: 20, nod: -22, ax: 56, bx: -56, px: 60, py: 170, pz: -30, qx: 6, qy: 322, qz: 34 }, { hx: 34, hy: 74, lean: 40, yaw: 92, look: 60, ax: 92, bx: -56, px: -30, py: 160, pz: -56, qx: 118, qy: 52, qz: 8, bt: 44 }),
  // Arms open to the whole floor; a flying kick held in the air.
  luismisil: drop({ hy: 146, lean: -10, yaw: 12, look: 14, nod: -18, ax: 24, bx: -26, px: 86, py: 268, pz: -30, qx: -84, qy: 268, qz: 50, at: 26, bt: 26 }, { hx: 6, hy: 150, lean: -34, yaw: 24, look: 60, nod: 14, ax: 150, ay: 140, az: -4, at: -46, bx: 26, by: 84, bz: 24, bt: 36, px: 20, py: 240, pz: -64, qx: -84, qy: 206, qz: 56 }, [true, false]),
  // Throws the notes in the air; the back of the hand and the chin up.
  mesm: drop({ hy: 142, lean: -12, yaw: 14, look: 20, nod: -16, px: 72, py: 292, pz: 10, qx: -64, qy: 292, qz: 40 }, { hx: 18, hy: 134, lean: -6, yaw: -24, look: 30, nod: -12, ax: 64, bx: -48, px: 160, py: 246, pz: -20, qx: -36, qy: 150, qz: 60 }, [true, true]),
  // Does up the jacket; one straight without looking.
  roncero: drop({ hy: 146, lean: -2, yaw: 14, look: 24, nod: 4, ax: 24, bx: -24, px: 22, py: 184, pz: 48, qx: 12, qy: 170, qz: 56 }, { hx: 24, hy: 134, lean: 2, yaw: -2, look: -30, nod: -4, ax: 66, bx: -58, px: 184, py: 220, pz: 0, qx: -30, qy: 152, qz: -14 }),
  // Joins the hands under the chin; both rings from the ceiling to the floor.
  cosanostra: drop({ hy: 132, lean: 2, yaw: 24, look: 22, nod: 14, ax: 56, bx: -56, px: 40, py: 220, pz: 40, qx: 34, qy: 216, qz: 52 }, { hx: 38, hy: 78, lean: 46, yaw: 58, look: 60, nod: -14, ax: 94, bx: -60, px: 126, py: 60, pz: -14, qx: 120, qy: 54, qz: 26, bt: 40 }),
  // Beats the chest at the crowd; carries the rival away with the shoulder.
  leonidas: drop({ hy: 138, lean: -16, yaw: 10, look: 10, nod: -24, ax: 62, bx: -62, px: 90, py: 238, pz: -40, qx: -90, qy: 238, qz: 60 }, { hx: 66, hy: 90, lean: 46, yaw: -40, look: 62, nod: -20, ax: 112, bx: -88, px: 128, py: 170, pz: 24, qx: -60, qy: 128, qz: 60, bt: 44 }),
  // Lifts the flight case over his head; throws the whole body after it.
  bauldozer: drop({ hy: 126, lean: -12, yaw: 24, nod: -20, ax: 66, bx: -62, px: 40, py: 312, pz: -30, qx: 22, qy: 312, qz: 50 }, { hx: 48, hy: 82, lean: 42, yaw: 56, look: 62, nod: -16, ax: 104, bx: -78, px: 146, py: 104, pz: -34, qx: 142, qy: 96, qz: 36, bt: 42 }),
  // The axe to the sky with both hands; the cut stays in the floor.
  tomyhawk: drop({ hy: 142, lean: -10, yaw: 14, look: 20, nod: -14, ax: 48, bx: -52, px: 30, py: 316, pz: 16, qx: 6, qy: 322, qz: 42 }, { hx: 36, hy: 76, lean: 42, yaw: 74, look: 62, ax: 100, bx: -60, px: 116, py: 76, pz: -10, qx: 128, qy: 66, qz: 10, bt: 40 }),
  // Arms folded: not today; the palm that sends you home.
  monolito: drop({ hy: 146, lean: -5, yaw: 10, look: 18, nod: -6, ax: 40, bx: -40, px: -14, py: 188, pz: 46, qx: 28, qy: 182, qz: 54 }, { hx: 20, hy: 138, lean: 4, yaw: 92, look: 66, ax: 72, bx: -58, px: -6, py: 142, pz: -40, qx: 176, qy: 224, qz: 8 }, [false, true]),
  // Frames the shot with the fingers; cut, with the arm across.
  alpixel: drop({ hy: 138, lean: 2, yaw: 40, look: 44, px: 84, py: 246, pz: -12, qx: 78, qy: 232, qz: 40 }, { hx: 14, hy: 116, lean: 4, yaw: -40, look: 40, ax: 86, bx: -66, px: 146, py: 176, pz: -50, qx: -66, qy: 226, qz: 60 }, [true, true]),
}
export const dropTime = (f: Fighter): 'enter' | 'finish' | null => {
  const move = f.state === 'attack' && f.move === 'super' ? moveOf(f) : null
  if (!move) return null
  if (f.frame <= move.startup - 2) return 'enter'
  const last = move.startup + move.active * (1 - 1 / (move.hits ?? 1))
  return f.frame > last && f.frame < move.startup + move.active + move.recovery * 0.85 ? 'finish' : null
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

/** How a blow is taken. It is decided when it lands and kept until the next one. */
export type Hurt = 'light' | 'head' | 'gut' | 'leg' | 'spin' | 'shock' | 'launch' | 'thrown' | 'blast'
export function hurtOf(f: Fighter, foe: Fighter | null): Hurt {
  const move = foe && foe.state === 'attack' ? moveOf(foe) : null
  if (!move || !foe || move.projectile && foe.contact !== 'hit') return 'shock'
  if (move.level === 'throw') return 'thrown'
  // A DROP beats the rival about, each hit a different way, and the last one folds them in two.
  if (foe.move === 'super') return f.y > 0 ? 'blast' : (['head', 'gut', 'spin'] as const)[f.combo % 3]
  if (move.launch || foe.encore) return 'launch'
  if (foe.move === 'jab') return f.y > 0 ? 'head' : 'light'
  if (move.level === 'low') return 'leg'
  if (foe.move === 'air' || (move.hits ?? 1) > 1) return f.combo % 2 ? 'head' : 'gut'
  if (foe.move === 'heavy') return heavyHeight(foe.def) > 190 ? 'head' : 'gut'
  return move.level === 'high' ? 'spin' : foe.move === 'special' ? 'spin' : 'gut'
}
/** What a body remembers: the blow it is suffering, and frames since it reached the floor. */
export interface Memory { hurt: Hurt; down: number; /** Has just thrown somebody who is still in the air. */ threw?: boolean; /** The clock ran out and it lost. */ beaten?: boolean; /** Another way of celebrating, earned on the club card. */ win?: RigName }
const recall = (f: Fighter, foe: Fighter | null): Memory => ({ hurt: hurtOf(f, foe), down: f.frame })
/** What each blow adds to its pose: trunk, neck and step back. */
const JOLT: Record<Hurt, [lean: number, head: number, dx: number]> = { light: [-9, -20, -5], head: [-17, -16, -13], gut: [12, 10, -15], leg: [10, 6, -4], spin: [5, 4, -10], shock: [-5, -8, -6], launch: [-10, -16, -4], thrown: [0, -12, 0], blast: [8, 8, -8] }

/** Four ways of throwing somebody, three fighters each. hold: frames in the hands. at: where the rival hangs, ahead of and above the grabber's feet. */
export type Grab = 'hip' | 'push' | 'trip' | 'press'
export const GRAB: Record<Grab, { hold: number; at: [number, number]; take: RigName; cast: RigName }> = {
  hip: { hold: 5, at: [112, 40], take: 'lift', cast: 'hurl' },
  push: { hold: 6, at: [104, 14], take: 'pull', cast: 'shove' },
  trip: { hold: 5, at: [104, 8], take: 'hook', cast: 'reap' },
  press: { hold: 11, at: [8, 158], take: 'press', cast: 'slam' },
}
export const GRABS: Record<Fighter['def'], Grab> = {
  juanfranela: 'hip', jokannon: 'hip', alpixel: 'hip', chicharro: 'push', mesm: 'push', monolito: 'push',
  luismisil: 'trip', roncero: 'trip', tomyhawk: 'trip', cosanostra: 'press', leonidas: 'press', bauldozer: 'press',
}

export const grabbing = (f: Fighter | null) => Boolean(f && f.state === 'attack' && f.contact === 'hit' && moveOf(f)?.level === 'throw')
/** Holding somebody up. */
export const caught = (foe: Fighter) => grabbing(foe) && foe.contactAge <= GRAB[GRABS[foe.def]].hold
/** A light blow only turns the head, a sweep takes the foot, a grab lifts straight up. */
export function react(f: Fighter, m: Motion, foe: Fighter | null, { hurt, down }: Memory = recall(f, foe)): Motion {
  if (dropTime(f)) return { ...m, lean: 0, head: 0, dx: 0, stretch: 1, stance: 1, front: 0, back: 0 }
  const dead = f.state === 'ko' || f.state === 'knockdown'
  if ((f.state === 'hitstun' || f.state === 'ko') && f.y > 0) {
    const way = foe ? GRABS[foe.def] : 'hip'
    if (foe && caught(foe)) return { ...m, rot: way === 'press' ? -88 * Math.min(1, foe.contactAge / 8) : 0, lean: 0, head: -12, stance: 0.8, front: 0, dy: 0 }
    const fall = Math.max(0, Math.min(1, (5.5 - f.vy) / 16.5))
    // Pushed: flat and backwards. Tripped: the feet go up first. From above: already lying, straight down.
    if (hurt === 'thrown' && way === 'push') return { ...m, rot: -88 * fall ** 0.7, lean: -14, head: -16, stance: 0.9, front: 10, dy: 6 }
    if (hurt === 'thrown' && way === 'trip') return { ...m, rot: -88 - 34 * Math.sin(fall * Math.PI), lean: 6, head: 14, stance: 1, front: 26, dy: 0 }
    if (hurt === 'thrown' && way === 'press') return { ...m, rot: -88 - 16 * Math.sin(fall * Math.PI), lean: -12, head: -14, stance: 1, front: 0, dy: 10 }
    // Thrown head over heels: one turn, and it ends on the back like the others.
    if (hurt === 'thrown') return { ...m, rot: -448 * fall, lean: 8, head: 10, stance: 0.8, front: 0, dy: 20 }
    if (hurt === 'blast') return { ...m, rot: m.rot * (0.72 + 0.28 * Math.max(0, Math.min(1, -f.vy / 10))), lean: 6, head: 8, stance: 1, front: 0 }
    if (hurt === 'launch') return { ...m, rot: m.rot * 0.8, lean: -8, front: 0, stance: 0.8 }
    return m
  }
  // Two bounces: the back, and then the rest.
  if (dead && f.y <= 0 && !(f.state === 'knockdown' && risen(f) > 23)) return { ...m, dy: down < 10 ? 17 * Math.sin(down / 10 * Math.PI) : down < 17 ? 5 * Math.sin((down - 10) / 7 * Math.PI) : 0 }
  if (f.state === 'knockdown' && f.wake !== 'roll' && risen(f) > 23) {
    // One smooth turn from the back to the feet, a little lifted so nothing sinks in the floor.
    const t = Math.min(1, (risen(f) - 23) / 20), k = t * t * (3 - 2 * t)
    return { ...m, rot: -88 * (1 - k), lean: 0, head: 0, dx: 0, dy: 34 * Math.sin(k * Math.PI), stretch: 1, stance: 1, front: 0, back: 0 }
  }
  if (f.state !== 'hitstun' || !foe) return m
  const snap = Math.min(1, Math.abs(m.lean) / 23), [lean, head, dx] = JOLT[hurt], shake = hurt === 'shock' ? Math.sin(f.frame * 2.4) * 7 * snap : 0
  return { ...m, lean: lean * snap + shake, head: head * snap, dx: dx * snap, rot: 0, stretch: 1, stance: 1, front: 0, back: 0 }
}

/** How each of the 12 celebrates. */
export const WIN2: Record<Fighter['def'], RigName> = {
  juanfranela: 'winBow', chicharro: 'winFold', jokannon: 'winFlex', luismisil: 'winBow', mesm: 'winBow', roncero: 'winPoint',
  cosanostra: 'winBow', leonidas: 'winFlex', bauldozer: 'winFlex', tomyhawk: 'winFlex', monolito: 'winFlex', alpixel: 'winBow',
}
export const WIN: Record<Fighter['def'], RigName> = {
  juanfranela: 'winPoint', chicharro: 'winFist', jokannon: 'winFist', luismisil: 'winArms', mesm: 'winPoint', roncero: 'winFold',
  cosanostra: 'winFold', leonidas: 'winArms', bauldozer: 'winArms', tomyhawk: 'winFist', monolito: 'winFold', alpixel: 'winPoint',
}

const HURT: Record<Hurt, [floor: RigName, air: RigName]> = { light: ['hurtBack', 'fly'], head: ['hurtHead', 'fly'], gut: ['hurtGut', 'flyFold'], leg: ['hurtLow', 'fly'], spin: ['hurtSpin', 'fly'], shock: ['hurtShock', 'fly'], launch: ['hurtHead', 'flyUp'], thrown: ['held', 'tuck'], blast: ['hurtGut', 'flyFold'] }

export function rigName(f: Fighter, m: Motion, { hurt, down, win, beaten }: Memory = { hurt: 'light', down: f.frame }): RigName {
  const move = moveOf(f)
  if (beaten && f.y <= 0 && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch')) return 'limp'
  switch (f.state) {
    case 'blockstun': return f.crouchBlock ? 'blockLow' : 'block'
    case 'hitstun': return HURT[hurt][f.y > 0 ? 1 : 0]
    case 'dizzy': return 'limp'
    case 'land': return 'crouch'
    case 'knockdown': return f.wake === 'roll' && f.frame > 30 || risen(f) > 33 ? 'crouch' : down < 7 ? 'crash' : down < 17 ? 'slump' : 'lie'
    case 'ko': return f.y > 0 ? HURT[hurt][1] : down < 7 ? 'crash' : down < 17 ? 'slump' : 'lie'
    case 'win': return f.frame < 8 ? 'crouch' : win ?? WIN[f.def]
    case 'jump': return f.frame >= 4 && f.vy <= 9 && f.vy > -9 ? 'tuck' : 'rise'
    case 'attack': {
      const time = dropTime(f); if (time) return DROP[f.def].open[time === 'enter' ? 0 : 1] ? 'cast' : 'cross'
      if (move && f.y <= 0 && f.frame < move.startup && move.startup > 7 && f.contact === null && (m.pose === 'guard' || m.pose === 'crouch')) return m.pose === 'crouch' || move.level === 'low' || f.move === 'antiair' ? 'cockLow' : 'cock'
      if (grabbing(f)) return 'grab'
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
export function rigFor(f: Fighter, m: Motion, foe: Fighter | null = null, memory: Memory = recall(f, foe)): Rig {
  const own = STYLE[f.def], name = rigName(f, m, memory), time = dropTime(f)
  if (time) return DROP[f.def][time]
  if (name === 'guard') return own.guard
  if (f.state === 'attack' && f.move === 'heavy') { if (name === 'cock') return own.cock; if (name === 'cross') return own.heavy }
  const grab = GRAB[GRABS[f.def]]
  if (grabbing(f)) return RIGS[caught(f) ? grab.take : grab.cast]
  // The throw is held until the rival touches the floor.
  if (memory.threw && f.state === 'idle') return RIGS[grab.cast]
  if ((f.state === 'hitstun' || f.state === 'ko') && foe) {
    if (caught(foe)) return GRABS[foe.def] === 'press' ? RIGS.flyFold : RIGS.held
    if (f.y > 0 && memory.hurt === 'thrown' && GRABS[foe.def] !== 'hip') return RIGS[GRABS[foe.def] === 'push' ? 'fly' : 'flyFold']
    if (f.state === 'hitstun' && f.y <= 0 && memory.hurt === 'light') return mix(own.guard, RIGS[name], 0.6)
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

/**
 * Feet that hold the floor. Each foot keeps its place in the world until the body has gone too far
 * from it, and then takes a step, one at a time. Works the same walking, being pushed or changing stance.
 */
export class Steps {
  private at: [number, number] = [0, 0]
  private swing: { foot: 0 | 1; t: number; from: number } | null = null
  private last: 0 | 1 = 1
  private ready = false
  /** The next stance starts from wherever the feet are. */
  release() { this.ready = false; this.swing = null }
  /** Where each foot goes, `want` in the world, for a body moving at `speed`; also how high it is, 0 to 1. */
  move(want: [number, number], speed: number, k: number): { at: [number, number]; up: [number, number] } {
    if (!this.ready) { this.at = [...want]; this.ready = true }
    const pace = Math.abs(speed), time = pace > 0.5 ? Math.max(6, Math.min(11, 38 / pace)) : 7, up: [number, number] = [0, 0]
    if (this.swing) {
      const s = this.swing; s.t = Math.min(1, s.t + k / time)
      const e = s.t * s.t * (3 - 2 * s.t); this.at[s.foot] = s.from + (want[s.foot] + speed * time * (1.5 - s.t) - s.from) * e; up[s.foot] = Math.sin(s.t * Math.PI)
      if (s.t >= 1) { this.last = s.foot; this.swing = null }
    }
    if (!this.swing && k) {
      // The foot left furthest behind goes next; walking they take turns.
      const off = [Math.abs(want[0] - this.at[0]), Math.abs(want[1] - this.at[1])], limit = Math.max(9, pace * time * 0.42), other = this.last ? 0 : 1
      const foot = off[other] > limit ? other : off[this.last] > limit * 1.5 ? this.last : null
      if (foot !== null) this.swing = { foot, t: 0, from: this.at[foot] }
    }
    // Shoved harder than anyone can step: the foot drags.
    for (const i of [0, 1] as const) this.at[i] = Math.max(want[i] - 48, Math.min(want[i] + 48, this.at[i]))
    return { at: [this.at[0], this.at[1]], up }
  }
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
