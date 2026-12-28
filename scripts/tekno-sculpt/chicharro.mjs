/** CHICHA-BASS, after his approved drawing: buzz cut with a fade, argyle jumper with white cuffs, dark jeans, black shoes, headphones. */
import { add, along, ball, box, clamp, cone, crease, cross, cut, dot, egg, join, lerp, norm, step, sub, torus } from './sdf.mjs'
import { headOf, handOf, neckOf, shoeOf } from './anatomy.mjs'
import { J, mid } from './skeleton.mjs'

const C = { skin: '#f3c79f', red: '#e2202f', white: '#f6f3ee', denim: '#4b4e55', seam: '#2c2e35', crease: '#26272e', stitch: '#6e1420', hair: '#2b2320', fade: '#a98f7c', black: '#23222b', sole: '#111016', metal: '#c9ced8', cup: '#17161d' }
const L = J.L, flat = p => [Math.abs(p[0]), p[1], p[2]]

// ---- Jumper: trunk and both sleeves in one piece ----
const CUFF = 0.56, cuffAt = mid(L.elbow, L.wrist, CUFF)
const trunk = p => {
  const m = flat(p)
  let d = egg(p, [0, 210, -1], [34.5, 34, 22])
  d = join(d, egg(p, [0, 176, 0], [27.5, 32, 18.5]), 14)
  // Chest, shoulder blades and the slope of the neck muscles.
  d = join(d, egg(m, [14.5, 217, 12], [17, 12, 10.5]), 9)
  d = join(d, egg(m, [16, 218, -14], [15, 17, 9]), 9)
  d = join(d, cone(m, [6, 244, -4], [31, 234.5, -2], 10.5, 11), 9)
  // The cloth falls over the hem and gathers there.
  d = join(d, torus([p[0], p[1], p[2] * 1.42], [0, 157.5, 0], [0, 1, 0], 24.8, 5.4), 9)
  return d
}
const sleeve = p => {
  const m = flat(p)
  let d = join(egg(m, [L.shoulder[0] - 1, L.shoulder[1] - 1, 0], [17, 16, 16]), cone(m, L.shoulder, L.elbow, 13.8, 11.4), 6)
  // Biceps and forearm under the cloth.
  d = join(d, egg(m, add(mid(L.shoulder, L.elbow, 0.5), [0, 0, 3]), [12.2, 15, 13]), 5)
  d = join(d, cone(m, L.elbow, cuffAt, 11.6, 11), 4)
  return d
}
const e = L.elbow, el = (x, y, z) => add(e, [x, y, z])
const jumperFolds = [
  // Inside of the elbow: folds across, one behind the other.
  crease(el(-9, 6, 9), el(8, 1, 13), 1.9, 2.3, [0, 1, -0.4], 0.5), crease(el(-10, 14, 6), el(8, 13, 11), 2.1, 2, [0, 1, 0], 0.4), crease(el(-7, -2, 14), el(10, -7, 15), 1.8, 1.9, [0, -0.6, 1]),
  crease(el(8, 15, 7), el(11, 1, -4), 2, 1.6, [1, 0.4, 0], 0.4), crease(el(-10, 2, -4), el(-2, -10, -4), 2, 1.5, [0, 1, 0]), crease(el(-9, 24, 8), el(6, 28, 12), 2.3, 1.3, [0, 1, 0]),
  // Pull from the armpit to the shoulder and to the chest.
  crease([26, 212, 15], [41, 234, 12], 2.3, 2.1, [1, -0.6, 0], 0.55), crease([29, 206, 13], [46, 222, 11], 2.1, 1.9, [1, -0.6, 0], 0.4), crease([27, 211, -14], [41, 231, -12], 2.4, 2, [1, -0.6, 0], 0.5),
  crease([31, 206, 12], [15, 201, 21], 2.3, 1.9, [0, -1, 0], 0.5), crease([32, 199, 9], [18, 190, 19], 2.4, 1.8, [0, -1, 0], 0.4), crease([31, 205, -12], [15, 198, -21], 2.4, 1.8, [0, -1, 0], 0.4),
  // Waist: the cloth twists and sits on the hem.
  crease([30, 187, 5], [10, 178, 19], 2.4, 1.8, [0, -1, 0], 0.4), crease([29, 176, 8], [7, 168, 20], 2.2, 2.2, [0, -1, 0], 0.55), crease([29, 166, 6], [14, 162, 19], 1.8, 1.8, [0, -1, 0], 0.4),
  crease([29, 185, -6], [9, 176, -18], 2.5, 1.9, [0, -1, 0], 0.5), crease([29, 172, -8], [6, 166, -19], 2.1, 1.9, [0, -1, 0], 0.4),
]
const uneven = [crease([-7, 173, 21], [10, 166, 21], 1.9, 1.7, [0, -1, 0], 0.4), crease([-25, 193, 14], [-7, 185, 20], 2.4, 1.3, [0, -1, 0]), crease([5, 184, 20], [24, 193, 15], 2.4, 1.2, [0, -1, 0])]
const cuffFar = p => dot(sub(flat(p), cuffAt), norm(sub(L.wrist, L.elbow)))
const jumper = p => {
  const m = flat(p)
  let d = join(trunk(p), sleeve(p), 8)
  let w = 0; for (const f of jumperFolds) w += f(m); for (const f of uneven) w += f(p)
  d += w * step(150, 162, p[1])
  // Ribbed cuff and hem, tighter than the cloth above them.
  const c = cuffFar(p); d += 1.3 * step(-11.5, -9.5, c) * step(0.3, 0, trunk(p) < 6 ? 1 : 0)
  d += 1.5 * step(157, 155, p[1])
  d = cut(d, c - 0, 1.2); d = cut(d, 148.5 - p[1], 1.4)
  // Neck opening.
  return cut(d, -cone(p, [0, 243, -3], [0, 270, 3], 13.2, 20), 1.6)
}

// ---- Jeans ----
const K = L.knee, A = L.ankle, kn = (x, y, z) => add(K, [x, y, z]), an = (x, y, z) => add(A, [x, y, z])
const jeanFolds = [
  // From the crotch outwards.
  crease([3, 139, 16], [27, 148, 14], 2, 2, [0, -1, 0], 0.55), crease([4, 132, 16], [30, 137, 14], 2.2, 2, [0, -1, 0], 0.6), crease([7, 123, 16], [29, 123, 14], 2.4, 1.7, [0, -1, 0], 0.4), crease([6, 126, -15], [26, 138, -16], 2.4, 2, [0, -1, 0], 0.5), crease([9, 116, -14], [27, 122, -14], 2.4, 1.5, [0, -1, 0]),
  // Along the thigh.
  crease([14, 118, 17], [27, 98, 16], 2.6, 1.4, [1, 0, 0]), crease([31, 126, 4], [35, 98, 6], 2.8, 1.5, [0, 0, 1], 0.4),
  // Knee: a bow above, bows below and the folds of the hollow behind.
  crease(kn(-12, 15, 8), kn(10, 9, 13), 2.2, 1.8, [0, 1, 0], 0.4), crease(kn(-10, -9, 11), kn(11, -13, 10), 2.2, 2.3, [0, -1, 0], 0.6), crease(kn(-11, -18, 9), kn(8, -25, 11), 2.3, 1.9, [0, -1, 0], 0.5), crease(kn(12, 8, 3), kn(11, -18, 3), 2.4, 1.5, [0, 0, -1], 0.4), crease(kn(-10, -30, 7), kn(5, -38, 9), 2.3, 1.4, [0, -1, 0]),
  crease(kn(-11, 5, -12), kn(10, 2, -13), 1.9, 2.4, [0, 1, 0], 0.6), crease(kn(-10, -5, -12), kn(10, -8, -12), 1.9, 2.3, [0, -1, 0], 0.5), crease(kn(-9, 15, -13), kn(9, 11, -15), 2.2, 1.8, [0, 1, 0], 0.4),
  // Extra length gathered over the shoe.
  crease(an(-12, 22, 8), an(10, 17, 12), 2, 2.5, [0, -1, 0], 0.6), crease(an(-9, 14, 12), an(12, 11, 7), 1.7, 2.2, [0, -1, 0], 0.5), crease(an(-10, 28, -8), an(10, 23, -11), 2.1, 2.1, [0, -1, 0], 0.5), crease(an(-12, 16, -5), an(7, 12, -12), 1.8, 2, [0, -1, 0], 0.4), crease(an(-11, 34, 7), an(8, 29, 10), 2.3, 1.6, [0, -1, 0]),
]
const uneasy = [crease([K[0] - 11, K[1] + 35, 15], [K[0] + 11, K[1] + 24, 16], 2.6, 1.7, [0, -1, 0], 0.5), crease([-K[0] - 12, K[1] + 24, 13], [-K[0] + 10, K[1] + 36, 16], 2.6, 1.7, [0, -1, 0], 0.5)]
const jeans = p => {
  const m = flat(p)
  let d = join(egg(p, [0, 148, 0], [26, 19, 17.5]), egg(m, [11, 141, -8], [13.5, 14, 13]), 8)
  let leg = join(cone(m, add(L.hip, [1, -4, 0]), K, 18.6, 13), cone(m, K, add(A, [0, 6, 0]), 13, 12), 5)
  leg = join(leg, egg(m, mid(L.hip, K, 0.42), [16.6, 27, 17.6]), 7)
  leg = join(leg, egg(m, add(mid(K, A, 0.3), [0, 0, -4]), [12.6, 19, 12.8]), 7)
  d = join(d, leg, 7)
  // Legs stay apart at the inside.
  let w = 0; for (const f of jeanFolds) w += f(m); for (const f of uneasy) w += f(p)
  d += w
  d -= 0.7 * step(154, 156, p[1])
  // Raised seams: pockets and fly.
  d -= 0.35 * Math.exp(-((pocket(p) / 0.8) ** 2)) * (p[2] > 0 ? 1 : 0)
  d = cut(d, p[1] - 161, 1); return cut(d, dot(sub([m[0], m[1], m[2]], an(0, 5.5, 0)), [0, -1, 0]), 1.2)
}
const pocket = p => Math.hypot(Math.abs(p[0]) - 29, p[1] - 158) - 14
const belt = p => cut(torus([p[0], 0, p[2] * 1.47], [0, 0, 0], [0, 1, 0], 25.3, 2.2) * 0.75, Math.abs(p[1] - 157) - 3.6, 0.8)
const buckle = p => box(p, [0, 157, 18.6], [6.4, 4.6, 1.8], 1)

// ---- Head ----
const BIG = 1.07, faceAt = headOf({ jaw: 1.02, chin: 1.02, cheek: 1.02, long: 1.04 }), face = p => faceAt(p.map(v => v / BIG)) * BIG, neck = neckOf(12.6)
/** Above 0 there is hair: straight across the forehead, a corner at each temple, down to the ears. */
const hairLine = q => {
  const p = q.map(v => v / BIG), x = Math.abs(p[0]), z = p[2], front = 47.6 - Math.max(0, x - 12) ** 2 * 0.012
  const side = lerp(37, 24, step(9, 3, z)) - (z < -9 ? step(-9, -20, z) * 12 : 0)
  return z > 9 - Math.max(0, p[1] - 40) * 0.2 || p[1] > 47 && z > 6 ? p[1] - front : p[1] - side - (z > 1 ? (z - 1) * 0.6 : 0)
}
const crown = p => p[1] / BIG - (42.5 - step(-4, -22, p[2]) * 6)
const ears = q => { const p = q.map(v => v / BIG), m = flat(p); return egg([m[0] + (p[2] + 4) * 0.25, p[1] / 1.04, p[2]], [22.4, 27, -4], [3.6, 8.4, 5.4]) }
const head = p => join(face(p), neck(p), 6) - 1 * step(-0.2, 3, crown(p)) * step(-0.2, 3, hairLine(p))

// ---- Headphones round the neck, forearms, wristbands, hands and shoes ----
const tilt = norm([0, 0.94, 0.34])
const band = p => torus(p, [0, 246, -1], tilt, 19.5, 2.5) + (p[2] > 13 ? 9 : 0)
const cupAxis = norm([0.42, 0.1, 0.9]), cupAt = [11.4, 236.5, 19.6]
const cups = p => { const m = flat(p), v = sub(m, cupAt), h = dot(v, cupAxis), r = Math.sqrt(Math.max(0, dot(v, v) - h * h)); return join(cut(r - 9.4, Math.abs(h) - 4, 2.4), cut(r - 6.6, Math.abs(h - 4) - 1.6, 0.8), 0.4) }
const foreDir = norm(sub(L.wrist, L.elbow)), foreAt = t => mid(L.elbow, L.wrist, t)
const forearm = p => { const m = flat(p); let d = cone(m, foreAt(0.2), foreAt(0.62), 8.8, 9); return join(d, cone(m, foreAt(0.6), foreAt(1.02), 8.8, 6.8), 5) }
const wristband = p => { const m = flat(p), h = dot(sub(m, foreAt(0.9)), foreDir); return cut(along(m, foreAt(0.4), foreAt(1.4)).far - 9.1 + 0.3 * Math.cos(h * 1.25), Math.abs(h) - 5.4, 1.6) }
const shoe = shoeOf()

const diamond = p => {
  // Tall diamonds that touch at the corners: chest, belly and one on each side, front and back.
  const x = Math.abs(p[0])
  const one = 1 - x / 18.5 - Math.abs(p[1] - 212) / 27, two = 1 - x / 17.5 - Math.abs(p[1] - 164) / 21, three = 1 - Math.abs(x - 35) / 13.5 - Math.abs(p[1] - 217) / 30
  return Math.max(one, two, three) * 14
}
const denimSide = p => { const m = flat(p), t = p[1] > K[1] ? mid(L.hip, K, clamp((L.hip[1] - p[1]) / (L.hip[1] - K[1]))) : mid(K, A, clamp((K[1] - p[1]) / (K[1] - A[1]))); return p[1] > 150 || m[0] < t[0] ? 9 : m[2] - t[2] + 1 }
/** A thin line along f = 0, split at both edges. */
const strip = (f, w, color, where = () => true) => [p => where(p) ? w - Math.abs(f(p)) : -9, color, undefined, [p => where(p) ? f(p) + w : 9, p => where(p) ? f(p) - w : 9]]
/** The pen lines of the folds; `flip` when they are drawn on both sides. */
const pen = (folds, color, flip) => folds.filter(f => f.ink.length).map(f => { const at = flip ? flat : p => p; return [p => f.inked(at(p)) ? 1 : -1, color, undefined, f.ink.map(l => p => l(at(p)))] })

/** Every part: what it is, how fine it is sculpted, its colours in the order they are painted, and the bones it follows. */
export const parts = [
  { name: 'jumper', f: jumper, box: [[-92, 144, -34], [92, 262, 58]], h: 2.7, rig: 'top', arm: p => step(-5, 7, trunk(p) - sleeve(p)), mat: 'cloth', color: C.red, paint: [
    [diamond, C.white], [p => cuffFar(p) + 10.5, C.white], [p => 156 - p[1], C.white], [p => 13.4 + (p[1] - 246) * 0.35 + 2.6 - Math.hypot(p[0], p[2] + 3), C.white], ...pen(jumperFolds, C.stitch, true), ...pen(uneven, C.stitch, false)] },
  { name: 'jeans', f: jeans, box: [[-48, 4, -30], [48, 163, 34]], h: 3, rig: 'legs', mat: 'cloth', color: C.denim, paint: [
    strip(pocket, 0.42, C.seam, p => p[2] > 4 && p[1] > 143), strip(p => p[0] - 1.5, 0.42, C.seam, p => p[2] > 5 && p[1] > 136), strip(p => Math.hypot(p[0] - 1.5, (p[1] - 143) * 0.62) - 5, 0.38, C.seam, p => p[2] > 5 && p[1] > 134 && p[0] > 1.5), strip(denimSide, 0.42, C.seam, p => p[1] < 150),
    ...pen(jeanFolds, C.crease, true), ...pen(uneasy, C.crease, false)] },
  { name: 'belt', f: belt, box: [[-32, 150, -24], [32, 164, 24]], h: 2, rig: 'hips', mat: 'leather', color: C.black, paint: [] },
  { name: 'buckle', f: buckle, box: [[-9, 150, 14], [9, 164, 23]], h: 1.5, rig: 'hips', mat: 'metal', color: C.metal, paint: [[p => 1 - Math.max(Math.abs(p[0]) / 4.2, Math.abs(p[1] - 157) / 2.5), C.black]] },
  { name: 'head', f: head, at: J.neck, box: [[-32, -9, -36], [32, 68, 39]], h: 1.7, rig: 'head', mat: 'skin', color: C.skin, face: BIG, paint: [
    [p => Math.min(hairLine(p), ears(p) * 0.8), C.fade, 'hair'], [p => Math.min(crown(p), hairLine(p), ears(p) * 0.8), C.hair, 'hair']] },
  { name: 'band', f: band, box: [[-26, 232, -27], [26, 262, 26]], h: 1.7, rig: 'neck', mat: 'leather', color: C.cup, paint: [] },
  { name: 'cups', f: cups, box: [[-28, 223, 8], [28, 250, 32]], h: 1.5, rig: 'chest', mat: 'leather', color: C.black, paint: [
    [p => { const v = sub(flat(p), cupAt), h = dot(v, cupAxis); return h > 3 ? 5 - Math.sqrt(Math.max(0, dot(v, v) - h * h)) : -9 }, '#4a4957'], [p => { const v = sub(flat(p), cupAt), h = dot(v, cupAxis); return h > 3 ? 1.1 - Math.abs(Math.sqrt(Math.max(0, dot(v, v) - h * h)) - 5.6) : -9 }, C.red]] },
  { name: 'forearms', f: forearm, box: [[-92, 160, -8], [92, 206, 56]], h: 2.2, rig: 'arms', mat: 'skin', color: C.skin, paint: [] },
  { name: 'wristbands', f: wristband, box: [[-90, 160, 18], [90, 190, 54]], h: 1.7, rig: 'arms', mat: 'cloth', color: C.white, paint: [] },
  ...['L', 'R'].flatMap(s => [[true, 'fist'], [false, 'open']].map(([closed, bone]) => { const h = handOf(closed, 1.26); return { name: bone + s, f: s === 'L' ? h : p => h([-p[0], p[1], p[2]]), hand: s, box: [[-25, -52, -18], [25, 9, 29]], h: 1.4, rig: bone + s, mat: 'skin', color: C.skin, paint: [] } })),
  ...['L', 'R'].flatMap(s => [['upper', C.black, 1.9], ['laces', '#4d4c5a', 1.1], ['sole', C.sole, 1.5]].map(([k, color, h]) => ({ name: k + s, f: shoe[k], at: J[s].ankle, box: [[-14, -14, -19], [14, 14, 39]], h, rig: 'foot' + s, mat: 'leather', color, paint: [] }))),
]
