/** RON007: hair combed back and loose behind, goatee, match, dinner jacket, white shirt and blue bow tie. */
import { add, ball, bodyOf, box, clamp, cone, crease, cut, dot, egg, flat, hairLine, hands, headPart, join, legsOf, mid, norm, onHead, shoes, step, strip, sub, topOf, torus, lerp, cuffOf } from './wardrobe.mjs'

const C = { skin: '#ebbe96', cloth: '#25242d', satin: '#43414f', ink: '#09080d', white: '#f7f5f1', hair: '#1c1922', blue: '#2766ff', deep: '#153fb8', shoe: '#17161d', wood: '#e2c08a', fire: '#ff4a3d' }
export const body = bodyOf({ wide: 0.97, waist: 0.92, arm: 0.98, leg: 0.97, tail: [[0, 281, -27], [0, 250, -30], [0, 220, -32]], face: { jaw: 0.9, chin: 0.84, cheek: 1.08, long: 1.08, nose: 1.08 } })
const top = topOf(body, { to: 0.93, loose: 1, gather: 0, hem: 131, collar: 13, folds: 0.8, flare: 3.4 }), pants = legsOf(body)
// The jacket closes at one button: above it the shirt, below it opens.
const m0 = p => Math.abs(p[0]), front = p => p[2] > 3 && Math.abs(p[0]) < 29
const vee = p => front(p) && p[1] > 183 ? (p[1] - 184) * 0.24 - m0(p) : -9, open = p => front(p) && p[1] < 172 ? (171 - p[1]) * 0.3 - m0(p) : -9
const lapel = p => { if (!front(p) || p[1] < 183) return -9; const w = 5 + step(184, 222, p[1]) * 6.4, x = m0(p) - (p[1] - 184) * 0.24, notch = p[1] > 219 && p[1] < 223 ? (p[1] - 219) * 1.1 : 0; return Math.min(x + 0.01, w - x - notch, 243 - p[1]) }
const jacket = p => cut(top.f(p, q => 1.3 * step(-0.4, 0.4, lapel(q)) - 1.2 * step(-0.3, 0.3, vee(q))), open(p), 1)
const bow = p => { const m = flat(p); let d = cone(m, [0, 239.5, 17.4], [12, 240, 17.6], 1.6, 6.2); d = cut(d, Math.abs(p[2] - 17.8 + m[0] * 0.12) - 2.9, 1.6); d = cut(d, m[0] - 14, 1); d += 0.8 * Math.exp(-(((p[1] - 240) / 1.2) ** 2)) * step(3, 7, m[0]) * step(13, 9, m[0]); return join(d, box(p, [0, 239.5, 18.8], [2.8, 3.6, 3], 1.4), 0.6) }
const collar = p => cut(torus(p, [0, 248, -4], norm([0, 1, 0.3]), 14, 2) * 0.8 - 0.6, Math.abs(p[1] - 248 + p[2] * 0.24) - 5.6, 1.2)
const cuff = cuffOf(body, 0.94, 5.2, 9)
const line = hairLine({ front: 49.5, side: 32, ear: 26, back: 6, corner: 9 })
const combed = p => { const x = Math.abs(p[0]), a = Math.atan2(p[0], p[1] - 34); return 0.5 * Math.cos(a * 17 + p[2] * 0.03) * step(16, 2, p[2] - 4) + (x < 6 ? 0 : 0) }
const hair = p => { const widow = Math.max(0, 5 - Math.abs(p[0])) * 0.9; let d = cut(body.scalp(p, 3) + combed(p) * 0.8, -line([p[0], p[1] + (p[2] > 6 ? widow : 0), p[2]]), 2.4); return join(d, egg(p, [0, 26, -20], [19, 20, 11]) + combed(p) * 0.6, 5) }
// Loose hair down the back, in strands that end in points.
const mane = p => { const t = clamp((286 - p[1]) / 100), x = p[0], w = lerp(19, 12.5, t) + 1.6 * Math.sin(p[1] * 0.09), z = -27 - t * 5, strand = Math.cos(x * 0.74 + p[1] * 0.03), end = 187 + 11 * Math.abs(Math.sin(x * 0.37 + 0.6)); let d = Math.hypot(x / w, (p[2] - z) / (lerp(9, 5, t) + strand * 0.9)) - 1; d *= lerp(9, 5, t) * 0.85; d = cut(d, end - p[1], 5); return cut(d, p[1] - 292, 8) }
export const parts = [
  { name: 'jacket', f: jacket, box: [[top.box[0][0], 126, top.box[0][2]], top.box[1]], h: 2.9, rig: 'top', arm: top.arm, mat: 'cloth', color: C.cloth, paint: [
    ...top.ink(C.ink), [lapel, C.satin, 'leather'], [vee, C.white], strip(lapel, 0.45, C.ink, p => front(p) && lapel(p) > -4 && lapel(p) < 4 && p[1] > 184), strip(p => p[0], 0.35, '#c9c6d2', p => vee(p) > 0.5),
    ...[226, 212, 199].map(y => [p => vee(p) > -8 ? 1.2 - Math.hypot(p[0], p[1] - y) : -9, C.ink]), [p => front(p) ? 1.9 - Math.hypot(p[0], p[1] - 178) : -9, C.ink], strip(p => p[0], 0.5, C.ink, p => front(p) && p[1] < 176),
    [p => front(p) ? 1 - Math.max(Math.abs(p[0] - 21.5) / 5, Math.abs(p[1] - 216.5 - Math.abs(p[0] - 21) * 0.4) / 2.4) : -9, C.white], strip(p => p[1] - 160 - Math.abs(p[0]) * 0.06, 0.5, C.ink, p => p[2] > 6 && Math.abs(Math.abs(p[0]) - 18) < 8)] },
  { name: 'collar', f: collar, box: [[-20, 236, -24], [20, 260, 16]], h: 1.8, rig: 'neck', mat: 'cloth', color: C.white, paint: [] },
  { name: 'bow', f: bow, box: [[-17, 230, 10], [17, 249, 25]], h: 1.5, rig: 'chest', mat: 'leather', color: C.blue, paint: [strip(p => Math.abs(p[0]) - 2.9, 0.45, C.deep)] },
  { name: 'cuffs', f: cuff, box: [[-100, 152, 14], [100, 200, 60]], h: 1.8, rig: 'arms', mat: 'cloth', color: C.white, paint: [] },
  { name: 'trousers', f: pants.f, box: pants.box, h: 3.2, rig: 'legs', mat: 'cloth', color: C.cloth, paint: [...pants.ink(C.ink), strip(pants.side, 0.9, C.satin, p => p[1] < 150)] },
  headPart(body, C.skin), onHead(body, 'hair', hair, C.hair, [[-30, 2, -44], [30, 68, 34]], { h: 1.8, paint: [strip(p => Math.sin(Math.atan2(p[0], p[1] - 34) * 8.5 + p[2] * 0.015), 0.09, '#4a4657', p => p[2] < 16 && p[1] > 44)] }),
  { name: 'mane', f: mane, box: [[-26, 180, -46], [26, 296, -12]], h: 2, rig: 'mane', mat: 'hair', color: C.hair, paint: [] },
  onHead(body, 'goatee', p => cut(body.face(p.map(v => v * body.big)) / body.big - 1, Math.max(Math.abs(p[0]) - 5.6 + (9 - p[1]) * 0.15, p[1] - 9.4, 6 - p[2]), 1.6), C.hair, [[-9, -2, 6], [9, 14, 30]], { h: 1.2 }),
  onHead(body, 'match', p => cone(p, [-3.4, 14.8, 23.6], [-11.4, 11.6, 35], 0.75, 0.65), C.wood, [[-13, 9, 20], [0, 18, 38]], { h: 1, mat: 'cloth' }), onHead(body, 'spark', p => ball(p, [-11.9, 11.4, 35.6], 1.6), C.fire, [[-15, 8, 32], [-9, 15, 39]], { h: 0.9, mat: 'leather' }),
  ...hands(body, C.skin), ...shoes(body, { upper: C.shoe, sole: C.ink, mat: 'metal' }),
]
