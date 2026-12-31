/**
 * TEKNO K.O. — the little theatre of each of the 12: how they walk in, how they enjoy a win and how
 * they take losing on time. Only poses and moments; the fight does not know about it. No three.js here.
 */
import type { Fighter } from './engine.ts'
import type { Rig } from './rig3d.ts'

export type ActFace = 'sure' | 'win' | 'shout' | 'tired' | 'startled' | 'effort' | 'braced'
/** `at`: frame when the body starts going there. `aim`: where an axe points, in degrees from straight ahead. */
export interface Key { at: number; rig: Rig; open: boolean; face: ActFace; aim?: number }
interface Act { enter: Key[]; win: Key[]; /** Two poses that alternate with the beat once the win is done. */ loop: [Key, Key]; lose: Key }
/** Frames of a walk-in, counted from the moment the card leaves the screen. */
export const ENTER = 54
export const BEAT = 30

/** Standing at ease: straight legs and arms hanging. */
const EASE: Rig = { hx: 0, hy: 145, lean: -2, yaw: 14, look: 18, nod: 0, ax: 28, ay: 0, az: -16, bx: -28, by: 0, bz: 18, px: 34, py: 130, pz: -34, qx: -12, qy: 126, qz: 50, at: 0, bt: 0 }
const key = (at: number, change: Partial<Rig>, face: ActFace = 'sure', open = false, aim?: number): Key => {
  const rig = { ...EASE, ...change }
  // On their feet, with the knees straight; only a fighter crouches.
  if (rig.hy >= 136) rig.hy = Math.min(155, rig.hy + 9)
  return { at, rig, open, face, ...(aim === undefined ? {} : { aim }) }
}
const to = (k: Key, change: Partial<Rig>, face = k.face): Key => ({ ...k, at: 0, rig: { ...k.rig, ...change }, face })

const act = (enter: Key[], win: Key[], other: (last: Key) => Key, lose: Key): Act => ({ enter, win, loop: [win[win.length - 1], other(win[win.length - 1])], lose })
export const ACTS: Record<Fighter['def'], Act> = {
  // Looks at the needle against the light; the winning stitch is pulled tight. Losing, he goes over the seam again.
  juanfranela: act(
    [key(0, { px: 46, py: 258, pz: 44, qx: -34, qy: 146, qz: 30, look: 34, nod: -16 }), key(26, { px: 54, py: 250, pz: 34, qx: -104, qy: 214, qz: 40, lean: -6, look: 30 })],
    [key(8, { px: 52, py: 210, pz: 46, qx: 34, qy: 206, qz: 56, nod: 16, look: 26 }, 'braced'), key(38, { px: 60, py: 262, pz: 30, qx: -112, qy: 176, qz: 46, lean: -9, look: 6, nod: -8 }, 'win')],
    k => to(k, { px: 56, py: 300, qx: -84, qy: 150, lean: -5, hy: 142 }),
    key(0, { px: 42, py: 164, pz: 40, qx: 30, qy: 158, qz: 56, nod: 30, look: 24, lean: 10 }, 'tired')),
  // One ear on the headphones; the other hand asks for noise. Losing, both hands to the head.
  chicharro: act(
    [key(0, { qx: -44, qy: 264, qz: 54, px: 62, py: 176, pz: -20, nod: 14, lean: 6, hy: 138 }), key(28, { qx: -44, qy: 264, qz: 54, px: 72, py: 300, pz: -20, nod: -10, lean: -6 }, 'shout')],
    [key(8, { qx: -44, qy: 264, qz: 54, px: 60, py: 170, pz: -10, nod: 20, lean: 8, hy: 134 }), key(36, { qx: -44, qy: 264, qz: 54, px: 46, py: 318, pz: -18, nod: -12, lean: -8 }, 'win')],
    k => to(k, { px: 74, py: 252, nod: 12, lean: 4, hy: 134 }),
    key(0, { px: 20, py: 262, pz: -40, qx: -12, qy: 262, qz: 46, nod: 22, lean: 4 }, 'startled', true)),
  // The great fist against the palm; then up, and to the chest. Losing, it weighs more than he does.
  jokannon: act(
    [key(0, { px: 84, py: 196, pz: -30, qx: 40, qy: 190, qz: 60, lean: 4, hy: 136, ax: 44, bx: -44 }, 'braced'), key(24, { px: 64, py: 198, pz: 16, qx: 52, qy: 196, qz: 36, lean: 10, hy: 132, ax: 46, bx: -46 }, 'effort')],
    [key(8, { qx: 24, qy: 196, qz: 52, px: 40, py: 134, pz: -40, lean: 8, hy: 134, ax: 44, bx: -44 }, 'effort'), key(36, { qx: -52, qy: 312, qz: 44, px: 48, py: 142, pz: -50, lean: -8, nod: -14, ax: 46, bx: -46, hy: 140 }, 'shout')],
    k => to(k, { qx: -40, qy: 262, qz: 62, lean: 2, nod: 0, hy: 134 }, 'win'),
    key(0, { qx: 52, qy: 78, qz: 50, px: 26, py: 106, pz: -30, lean: 32, nod: 6, hy: 132 }, 'tired')),
  // Opens his arms to the floor and dances it. Losing, hands on the hips and a long look at the ceiling.
  luismisil: act(
    [key(0, { px: 50, py: 188, pz: -10, qx: -30, qy: 260, qz: 50, lean: 6, yaw: 40, hy: 138, at: 16 }), key(24, { px: 104, py: 246, pz: -30, qx: -98, qy: 246, qz: 52, lean: -8, nod: -12, yaw: 6, look: 8 }, 'win', true)],
    [key(8, { px: 74, py: 150, pz: 30, qx: -70, qy: 262, qz: 40, yaw: 46, lean: 8, hy: 132, at: 20 }), key(36, { px: 108, py: 262, pz: -26, qx: -102, qy: 262, qz: 46, yaw: 4, look: 6, lean: -9, nod: -14 }, 'win', true)],
    k => to(k, { px: 96, py: 190, qx: -100, qy: 300, lean: 8, hy: 136, yaw: 24, nod: 4 }),
    key(0, { px: 34, py: 156, pz: -52, qx: -34, qy: 154, qz: 60, lean: -8, nod: -26, look: 8 }, 'tired')),
  // Looks at the watch: you are late. Pays the round for everybody. Losing, empty pockets.
  mesm: act(
    [key(0, { px: 46, py: 210, pz: 50, qx: -26, qy: 146, qz: 58, nod: 18, look: 26 }), key(28, { px: 90, py: 176, pz: 20, qx: -26, qy: 146, qz: 58, nod: -14, lean: -8, look: 30 }, 'sure', true)],
    [key(8, { px: 34, py: 188, pz: 44, qx: 24, qy: 180, qz: 58, nod: 12 }), key(34, { px: 78, py: 300, pz: 10, qx: -70, qy: 296, qz: 44, lean: -12, nod: -18, look: 8 }, 'win', true), key(70, { px: 26, py: 236, pz: 30, qx: -34, qy: 152, qz: 56, lean: -8, nod: -8, look: 12 }, 'win', true)],
    k => to(k, { px: 62, py: 242, pz: 24, nod: -2, lean: -5 }),
    key(0, { px: 74, py: 164, pz: -48, qx: -56, qy: 164, qz: 74, lean: -6, nod: 12, look: 14 }, 'startled', true)),
  // The bow tie, always. Wins without looking. Losing, he buttons the jacket and holds the pose.
  roncero: act(
    [key(0, { px: 26, py: 222, pz: 46, qx: 14, qy: 220, qz: 52, nod: 6, hy: 146 }), key(28, { px: 24, py: 180, pz: 50, qx: -36, qy: 150, qz: -12, nod: -6, look: 34, hy: 147, lean: -4 })],
    [key(8, { px: 26, py: 222, pz: 46, qx: 14, qy: 220, qz: 52, hy: 146, look: -20 }), key(38, { px: 22, py: 262, pz: 44, qx: -36, qy: 150, qz: -12, look: -44, yaw: -24, lean: -5, nod: -6, hy: 147 }, 'win')],
    k => to(k, { px: 34, py: 232, look: -34, nod: 4 }),
    key(0, { px: 24, py: 176, pz: 48, qx: 12, qy: 166, qz: 56, nod: 24, look: 20, hy: 146 }, 'braced')),
  // Joins his hands: let us talk. Opens them: it was not me. Losing, a hand to the heart.
  cosanostra: act(
    [key(0, { px: 34, py: 226, pz: 40, qx: 26, qy: 222, qz: 52, nod: 12, lean: 4, ax: 40, bx: -40, hy: 141 }), key(28, { px: 88, py: 176, pz: -26, qx: -66, qy: 176, qz: 72, nod: -6, lean: -5, ax: 40, bx: -40, hy: 141 }, 'sure', true)],
    [key(8, { px: 30, py: 256, pz: 42, qx: -30, qy: 150, qz: 56, nod: 14, lean: 4, ax: 40, bx: -40, hy: 141 }), key(40, { px: 98, py: 204, pz: -30, qx: -82, qy: 204, qz: 70, nod: -12, lean: -8, look: 8, ax: 40, bx: -40, hy: 141 }, 'win', true)],
    k => to(k, { py: 184, qy: 184, nod: -2, lean: -3, hy: 138 }),
    key(0, { px: 30, py: 200, pz: 44, qx: -30, qy: 146, qz: 56, nod: 28, lean: 14 }, 'tired', true)),
  // Beats his chest, one fist and the other. Losing, hands on the knees.
  leonidas: act(
    [key(0, { px: 34, py: 204, pz: 40, qx: -74, qy: 214, qz: 60, lean: -8, ax: 48, bx: -48, hy: 138, nod: -8 }, 'effort'), key(22, { px: 92, py: 226, pz: -30, qx: 20, qy: 204, qz: 52, lean: -12, ax: 48, bx: -48, hy: 138, nod: -20 }, 'shout')],
    [key(8, { px: 40, py: 150, pz: -30, qx: -20, qy: 146, qz: 54, lean: 12, ax: 48, bx: -48, hy: 132, nod: 16 }, 'effort'), key(34, { px: 78, py: 284, pz: -34, qx: -78, qy: 284, qz: 42, lean: -12, ax: 50, bx: -50, hy: 138, nod: -24, look: 6 }, 'shout')],
    k => to(k, { px: 62, py: 250, qx: -62, qy: 250, lean: -4, nod: -8, hy: 132 }, 'win'),
    key(0, { px: 52, py: 104, pz: -26, qx: -16, qy: 100, qz: 48, lean: 46, nod: -8, ax: 46, bx: -46, hy: 124 }, 'tired')),
  // Spits on his hands and gets to it. Lifts the invisible box. Losing, wipes his brow.
  bauldozer: act(
    [key(0, { px: 52, py: 196, pz: 20, qx: 40, qy: 192, qz: 50, nod: 18, lean: 8, ax: 42, bx: -42, hy: 139 }, 'braced'), key(26, { px: 72, py: 172, pz: -46, qx: -52, qy: 172, qz: 72, nod: -8, lean: -6, ax: 46, bx: -46, hy: 137 }, 'win')],
    [key(8, { px: 70, py: 108, pz: -30, qx: 60, qy: 104, qz: 50, lean: 34, ax: 50, bx: -50, hy: 116 }, 'effort'), key(38, { px: 52, py: 314, pz: -40, qx: -26, qy: 314, qz: 46, lean: -8, nod: -18, ax: 48, bx: -48, hy: 138 }, 'win', true)],
    k => to(k, { py: 284, qy: 284, hy: 130, lean: -3, nod: -8 }),
    key(0, { px: 34, py: 262, pz: 42, qx: -38, qy: 154, qz: 58, nod: 12, lean: 8, ax: 40, bx: -40, hy: 140 }, 'tired')),
  // Weighs the axe; raises it to the sky. Losing, he leans on it.
  tomyhawk: act(
    [key(0, { qx: 40, qy: 186, qz: 56, px: 76, py: 176, pz: 10, nod: 14, lean: 4 }, 'sure', false, 62), key(28, { qx: -24, qy: 216, qz: 56, px: 40, py: 146, pz: -50, nod: -8, lean: -6 }, 'sure', false, 125)],
    [key(8, { qx: 30, qy: 170, qz: 56, px: 40, py: 140, pz: -46, lean: 10, hy: 134 }, 'effort', false, 40), key(36, { qx: -56, qy: 304, qz: 50, px: 46, py: 148, pz: -50, lean: -9, nod: -18, ax: 44, bx: -44, hy: 140 }, 'shout', false, 92)],
    k => to(k, { qy: 268, lean: -2, nod: -6, hy: 134 }, 'win'),
    key(0, { qx: 62, qy: 150, qz: 34, px: 54, py: 158, pz: 24, lean: 18, nod: 20, hy: 140 }, 'tired', false, -84)),
  // Arms folded. Shows the way out with the torch. Losing, looks the other way: he saw nothing.
  monolito: act(
    [key(0, { px: -10, py: 186, pz: 46, qx: 30, qy: 180, qz: 54, hy: 147, look: 30 }, 'braced'), key(30, { px: -10, py: 186, pz: 46, qx: 120, qy: 226, qz: 30, hy: 147, yaw: 50, look: 50 }, 'braced')],
    [key(8, { px: -10, py: 186, pz: 46, qx: 30, qy: 180, qz: 54, hy: 147, nod: 14 }, 'braced'), key(40, { px: 24, py: 146, pz: -44, qx: -134, qy: 226, qz: 40, hy: 146, yaw: -8, look: 20, nod: -4, lean: -3 }, 'win')],
    k => to(k, { px: -10, py: 186, pz: 46, qx: 30, qy: 180, qz: 54, nod: 8, look: 14 }),
    key(0, { px: 34, py: 126, pz: -40, qx: -14, qy: 122, qz: 54, look: -46, nod: -10, hy: 146 }, 'braced')),
  // Checks the focus; the winner's portrait is with himself in it. Losing, deletes the take.
  alpixel: act(
    [key(0, { px: 56, py: 248, pz: 30, qx: 34, qy: 236, qz: 44, look: 40, lean: 5 }), key(28, { px: 72, py: 240, pz: 8, qx: -46, qy: 170, qz: 62, look: 24, nod: -8, lean: -6 }, 'win')],
    [key(8, { px: 62, py: 236, pz: 26, qx: 40, qy: 226, qz: 44, look: 44, lean: 10, hy: 138, nod: 10 }), key(40, { px: 100, py: 266, pz: 52, qx: -52, qy: 286, qz: 50, look: 26, nod: -8, lean: -9, yaw: 6 }, 'win', false)],
    k => to(k, { px: 92, py: 276, qx: -34, qy: 258, look: 14, nod: 2, lean: -4 }, 'sure'),
    key(0, { px: 50, py: 192, pz: 36, qx: 34, qy: 180, qz: 52, nod: 28, look: 28, lean: 8 }, 'tired')),
}
const WAIT = Object.fromEntries(Object.keys(ACTS).map(id => [id, key(0, id === 'tomyhawk' ? { qx: -24, qy: 210, qz: 56 } : {}, 'sure', false, id === 'tomyhawk' ? 125 : undefined)])) as Record<Fighter['def'], Key>

export type Scene = 'enter' | 'again' | 'win' | 'lose'
/** What this fighter is doing `time` frames into a scene; null when it is over. `still`: the pose that tells it, without moving. */
export function sceneKey(def: Fighter['def'], scene: Scene, time: number, still = false): Key | null {
  const { enter, win, loop, lose } = ACTS[def]
  if (scene === 'lose') return lose
  if (scene === 'enter') return time < 0 || still ? WAIT[def] : time >= ENTER ? null : enter.filter(k => k.at <= time).at(-1)!
  // In the next rounds, only the second half: they already know each other.
  if (scene === 'again') return time < ENTER ? enter[enter.length - 1] : null
  if (still) return win[win.length - 1]
  const last = win[win.length - 1].at + BEAT
  return time < last ? win.filter(k => k.at <= time).at(-1) ?? win[0] : loop[Math.floor((time - last) / BEAT) % 2 ? 0 : 1]
}
