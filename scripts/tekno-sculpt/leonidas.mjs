/** LEONIDAS: bronze helmet, dark visor, bare chest, red cape, leather belt and bracers, grey trousers in tall boots. */
import { add, armsOf, ball, bodyOf, box, clamp, cone, crease, cuffOf, cut, dot, egg, flat, hands, headPart, join, legsOf, lerp, mid, norm, onHead, pen, shoes, step, strip, sub, torus } from './wardrobe.mjs'

const C = { skin: '#e6b083', shade: '#9c5a34', bronze: '#b5893f', deep: '#6d4c1c', rivet: '#e8c676', lens: '#15131b', red: '#d3202f', blood: '#8a0f20', ink: '#3f0610', pants: '#5a5d68', seam: '#2f313a', leather: '#6e4629', dark: '#3f2614', metal: '#d5d9e2' }
export const body = bodyOf({ wide: 1.16, waist: 0.98, deep: 1.08, arm: 1.3, leg: 1.08, hand: 1.36, neck: 14, tail: [[0, 236, -25], [0, 184, -28], [0, 132, -31]], face: { jaw: 1.04, chin: 1.04, long: 1.03 } })
const { L, large, small } = body, arms = armsOf(body, { from: 0, line: 0.45 }), pants = legsOf(body, { end: 'boot' }), S = L.shoulder, sl = (a, b, w, d, ridge, ink) => crease(large(a), large(b), w, d, ridge, ink)
const cuts = [
  // Under the chest, collar bones, sides and the six squares of the belly.
  sl([4, 201, 24], [27, 205, 15], 2.2, 2.6, [0, -1, 0], 0.7), sl([4, 238, 10], [26, 238, 8], 1.7, 1.3, [0, -1, 0], 0.4), sl([2.5, 187, 21], [13, 188, 19], 1.6, 1.6, [0, -1, 0], 0.5), sl([2.5, 174, 20], [12, 175, 18], 1.6, 1.6, [0, -1, 0], 0.5),
  sl([15, 194, 18], [13, 164, 17], 2, 1.7, [-1, 0, 0], 0.5), sl([28, 201, 8], [19, 194, 16], 1.7, 1.3, [0, -1, 0], 0.4), sl([28, 193, 7], [19, 186, 15], 1.7, 1.2, [0, -1, 0], 0.4), sl([29, 212, 12], [36, 230, 11], 2.2, 1.8, [1, 0, 0], 0.5), sl([24, 166, 10], [14, 156, 17], 2, 1.4, [0, -1, 0], 0.4),
  sl([8, 214, -20], [22, 200, -19], 2.4, 1.6, [0, -1, 0], 0.4),
]
const middle = [sl([0, 226, 20], [0, 204, 23], 1.8, 2, [1, 0, 0], 0.45), sl([0, 200, 21], [0, 166, 18.5], 1.5, 1.4, [1, 0, 0], 0.4), sl([0, 236, -17], [0, 170, -16], 2.4, 1.6, [1, 0, 0], 0.4)]
const trunk = q => {
  const p = small(q), m = flat(p)
  let d = join(egg(p, [0, 211, -1], [33.5, 33, 20]), egg(p, [0, 172, 0], [25.4, 34, 16.4]), 13)
  d = join(d, egg(m, [14.6, 214.5, 10.5], [15.6, 12.6, 11.4]), 4)
  d = join(d, egg(m, [18, 207, -10], [15, 24, 11]), 8); d = join(d, cone(m, [5, 246, -5], [30, 236, -2], 11, 11.5), 9)
  for (const y of [193.5, 181, 168.5]) d = join(d, egg(m, [7, y, 14.4], [6.2, 5.8, 4.4]), 2)
  return d
}
const torso = p => { const m = flat(p); let d = join(trunk(p), egg(m, [S[0] + 1, S[1] - 1, 0], [18.4, 17.6, 17.6]), 6); d = join(d, arms.f(p), 6); for (const c of cuts) d += c(m); for (const c of middle) d += c(p); return cut(d, 146 - p[1], 1) }
const nipple = p => { const m = flat(small(p)); return p[2] > 0 ? 2.1 - Math.hypot(m[0] - 17.5, m[1] - 209.5) : -9 }
const belt = p => cut(torus([p[0] / 1.02, 0, p[2] * 1.42], [0, 0, 0], [0, 1, 0], 25.6, 2.6) * 0.75, Math.abs(p[1] - 156) - 5.4, 1), buckle = p => box(p, [0, 156, 20.4], [8, 6.4, 1.9], 1.2)
// Cape: a roll of cloth over the shoulders that falls behind.
const span = y => lerp(42, 70, clamp((238 - y) / 160)), sheet = p => { const t = clamp((238 - p[1]) / 160), x = p[0]; return -25 - t * 10 + 4 * t * Math.sin(x * 0.2 + 0.4) + 1.8 * t * Math.sin(x * 0.45 + 1) + (x / span(p[1])) ** 2 * (15 - t * 4) }
const cape = p => { let d = Math.abs(p[2] - sheet(p)) * 0.76 - 2.6; d = cut(d, Math.abs(p[0]) - span(p[1]), 2); return cut(cut(d, p[1] - 240, 2), 76 - Math.abs(p[0]) * 0.1 - p[1], 2) }
const roll = p => { const a = Math.atan2(p[0], p[2] + 4), front = Math.max(0, Math.cos(a)); let d = torus([p[0] / 1.42, p[1] + front ** 2 * 13 - Math.sin(a) ** 2 * 6, p[2]], [0, 243, -4], norm([0, 0.96, 0.2]), 22, 7.4 + front); d += 0.7 * Math.sin(a * 3 + p[1] * 0.62 + p[0] * 0.05); return d * 0.8 }
// Helmet: bowl with a crest, a brow band with rivets and long cheek plates.
const bowl = p => { let d = body.scalp(p, 4.4); d = cut(d, 41 - p[1], 1); const crest = cut(body.scalp(p, 6.8), Math.max(Math.abs(p[0]) - 3.6, 44 - p[1]), 1); return join(d, crest, 0.8) }
const brow = p => { const peak = Math.max(0, 7 - Math.abs(p[0])) * 0.7 * step(0, 10, p[2]); return cut(body.scalp([p[0], 40 + (p[1] - 40) * 0.25, p[2]], 6), Math.abs(p[1] - 43.6 - peak * 0.5) - 4.6 - peak * 0.5, 2.2) }
const plates = p => { const m = flat(p), t = clamp((40 - p[1]) / 38); let d = Math.abs(body.scalp([p[0], Math.max(p[1], 36), p[2]], 5) + t * -0.6) - 1.7; d = cut(d, Math.max(p[1] - 43, 3 - p[1], p[2] - 14.5 + t * 1.5), 1); return m[0] < 6 && p[2] > 0 ? 9 : cut(d, p[2] < -20 ? 9 - p[1] : -9, 1.8) }
const rivets = p => { let d = 1e9; for (const x of [-19, -9, 9, 19]) { const z = -3 + 31.6 * Math.sqrt(Math.max(0, 1 - (x / 27.6) ** 2)); d = Math.min(d, ball(p, [x, 43.4, z], 1.5)) } const m = flat(p); for (const y of [32, 22, 12]) d = Math.min(d, ball(m, [26.6, y, 5], 1.4)); return d }
const visor = p => { const m = flat(p), z = 28.8 - m[0] ** 2 * 0.021, low = 26.2 + Math.max(0, 4 - m[0]) * 1 + Math.max(0, m[0] - 10) * 0.25; return cut(cut(Math.abs(p[2] - z) - 1.6, Math.max(p[1] - 37.4, low - p[1]), 1), m[0] - 20.5, 1) }
const boot = s => p => { const A = body.J[s].ankle, K = body.J[s].knee, t = clamp((p[1] - A[1]) / (K[1] - A[1])), c = mid(A, K, t); return cut(cut(Math.hypot(p[0] - c[0], p[2] - c[2]) - lerp(11.6, 17.4, t / 0.62) - 1 * step(39, 41, p[1] - A[1]), p[1] - A[1] - 46, 1.6), A[1] - 2 - p[1], 2) + 0.7 * Math.sin((p[1] - A[1]) * 0.42 + (p[0] - c[0]) * 0.12) * step(34, 20, p[1] - A[1]) }
export const parts = [
  { name: 'torso', f: torso, box: [[-body.reach, 144, -30], [body.reach, 264, 58]], h: 2.9, rig: 'top', arm: p => step(-5, 7, trunk(p) - arms.f(p)), mat: 'skin', color: C.skin, paint: [[nipple, '#b9704b'], ...pen(cuts, C.shade, true), ...pen(middle, C.shade, false), ...arms.ink(C.shade)] },
  { name: 'cape', f: cape, box: [[-76, 60, -52], [76, 244, 6]], h: 4, rig: 'cape', mat: 'cloth', color: C.red, paint: [[p => p[2] - sheet(p) - 0.4, C.blood]] },
  { name: 'roll', f: roll, box: [[-46, 212, -38], [46, 268, 32]], h: 2.8, rig: 'chest', mat: 'cloth', color: C.red, paint: [strip(p => Math.sin(Math.atan2(p[0], p[2] + 4) * 3 + p[1] * 0.62 + p[0] * 0.05) - 0.93, 0.07, C.ink)] },
  { name: 'belt', f: belt, box: [[-33, 146, -25], [33, 166, 25]], h: 2.8, rig: 'hips', mat: 'leather', color: C.leather, paint: [strip(p => Math.abs(p[1] - 156) - 4, 0.35, C.dark)] }, { name: 'buckle', f: buckle, box: [[-10, 148, 16], [10, 164, 25]], h: 1.5, rig: 'hips', mat: 'metal', color: C.metal, paint: [[p => 1 - Math.max(Math.abs(p[0]) / 4.6, Math.abs(p[1] - 156) / 3.4), C.leather]] },
  { name: 'trousers', f: pants.f, box: pants.box, h: 3.4, rig: 'legs', mat: 'cloth', color: C.pants, paint: [...pants.seams(C.seam), ...pants.ink(C.seam)] },
  ...['L', 'R'].map(s => { const A = body.J[s].ankle, K = body.J[s].knee, x = (A[0] + K[0]) / 2; return { name: 'boot' + s, f: boot(s), box: [[x - 25, 8, -34], [x + 25, 66, 26]], h: 2.4, rig: 'shin' + s, mat: 'leather', color: C.leather, paint: [[p => p[1] - A[1] - 40, '#8d5e38'], strip(p => p[1] - A[1] - 39.6, 0.4, C.dark)] } }),
  { name: 'bracers', f: cuffOf(body, 0.74, 8.5, 11.6), box: [[-110, 150, 6], [110, 206, 62]], h: 2, rig: 'arms', mat: 'leather', color: C.leather, paint: [] },
  headPart(body, C.skin),
  onHead(body, 'helmet', p => Math.min(bowl(p), plates(p)), C.bronze, [[-34, 0, -40], [34, 72, 38]], { h: 2.2, mat: 'metal', paint: [strip(p => Math.abs(p[0]) - 3.7, 0.35, C.deep, p => p[1] > 47)] }), onHead(body, 'band', brow, '#a0742d', [[-34, 32, -40], [34, 58, 38]], { h: 1.7, mat: 'metal' }), onHead(body, 'rivets', rivets, C.rivet, [[-31, 9, 0], [31, 46, 34]], { h: 1, mat: 'metal' }),
  onHead(body, 'visor', visor, C.lens, [[-23, 22, 16], [23, 40, 34]], { h: 1.2, mat: 'metal', paint: [[p => p[2] > 20 ? 0.75 - Math.abs((flat(p)[0] - 10) * 0.8 + (p[1] - 32) * (p[0] > 0 ? -0.55 : 0.55)) : -9, '#8395b0']] }),
  ...hands(body, C.skin), ...shoes(body, { upper: C.leather, sole: '#2a190d' }),
]
