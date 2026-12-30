/** COSA NOSTRA: cropped hair with a fade, the long beard, white hoodie, black coat over the shoulders, grey trousers and gold rings. */
import { add, ball, bodyOf, box, capOf, clamp, cone, crease, cut, dot, ears, egg, flat, hairLine, hands, headPart, join, legsOf, lerp, ruffled, mid, norm, onHead, shoes, step, strip, sub, topOf, torus } from './wardrobe.mjs'

const C = { skin: '#efc49e', white: '#f4f3f6', soft: '#dcdae5', ink: '#8e8b9d', coat: '#201f27', lining: '#3a3645', dark: '#08070b', pants: '#9a9aa2', seam: '#5d5d67', shoe: '#201f27', hair: '#1c1920', fade: '#8f7566', gold: '#ffc933' }
export const body = bodyOf({ wide: 1.12, waist: 1.12, deep: 1.1, arm: 1.16, leg: 1.1, hips: 1.05, neck: 13.6, hand: 1.34, tail: [[0, 234, -26], [0, 182, -30], [0, 130, -34]], face: { jaw: 1, chin: 0.98, long: 1.06 } })
const top = topOf(body, { to: 0.97, loose: 1.4, gather: 7, collar: 15 }), pants = legsOf(body)
const front = p => p[2] > 6 && Math.abs(p[0]) < 32
const pouch = p => { if (!front(p)) return 9; const y = p[1] - 172; return Math.max(Math.abs(y) - 11, Math.abs(p[0]) - 23 + Math.max(0, y + 2) * 0.7) }
const hood = p => { const roll = join(torus(p, [0, 246, -6], norm([0, 0.86, 0.5]), 21.5, 7), egg(p, [0, 238, -31], [22, 15, 10]), 10); return cut(roll, p[2] - 21 + Math.max(0, 10 - Math.abs(p[0])) * 1.2, 4) }
const cords = p => { const m = flat(p), w = body.large([8.5, 226, 0]); return Math.min(cone(m, [9, 236, 21], [9.6, 218, 30.5], 0.95, 0.95), cone(m, [9.6, 218, 30.5], [9.4, 199, 28.8], 0.95, 1.5)) }
// The coat: worn over the shoulders, open in front, and falling behind like a cape.
const shell = topOf(body, { sleeve: 'short', to: 0.86, loose: 4.4, gather: 0, hem: 172, collar: 20, folds: 0.7 }), openAt = p => 27 + (236 - p[1]) * 0.1 - Math.abs(p[0])
const coat = p => cut(shell.f(p), p[2] > -4 && shell.onTrunk(p) > -6 ? openAt(p) : -9 - Math.max(0, 0), 1.4)
const span = y => lerp(41, 68, clamp((236 - y) / 160)), sheet = p => { const t = clamp((236 - p[1]) / 160), x = p[0]; return -27 - t * 9 + 3.4 * t * Math.sin(x * 0.21 + 0.6) + 1.6 * t * Math.sin(x * 0.47) + (x / span(p[1])) ** 2 * (15 - t * 5) }
const cape = p => { let d = Math.abs(p[2] - sheet(p)) * 0.78 - 2.7; d = cut(d, Math.abs(p[0]) - span(p[1]), 2); return cut(cut(d, p[1] - 238, 2), 72 + Math.abs(p[0]) * -0.12 - p[1], 2) }
const line = hairLine({ front: 48.5, side: 43, ear: 25, back: 30 }), small = p => p.map(v => v / body.big)
const cap = capOf(body, p => p[1] / body.long - 45.5 + Math.max(0, -p[2] - 6) * 0.2, 1.8), spikes = ruffled(9, body, { low: t => Math.abs(t) < 60 ? 28 : 34, thick: 4.4, lift: 2, stand: 5, twist: 14, count: 17, crown: 10 })
const hair = p => join(cap(p), spikes(p), 1)
// Beard: grows from the jaw, falls to the chest and ends in points.
const beard = p => {
  const m = flat(p), skin = body.face(p.map(v => v * body.big)) / body.big
  let d = cut(skin - 2.4, Math.max(p[1] - 11.4 - Math.max(0, m[0] - 6) * 0.68, 1 - p[2]), 2.4)
  const y = p[1], t = clamp((8 - y) / 40), w = lerp(15.6, 5, t * t), z = lerp(17, 24, t), strand = 0.9 * Math.cos(p[0] * 1.05 + y * 0.06)
  let fall = (Math.hypot(p[0] / w, (p[2] - z) / (lerp(12, 6, t) + strand)) - 1) * Math.min(w, lerp(12, 6, t)); fall = cut(fall, y - 9, 4); fall = cut(fall, -33 + Math.abs(p[0]) * 1.5 + 3 * Math.cos(p[0] * 1.05) - y, 3)
  return cut(join(d, fall, 5), -egg(p, [0, 14.6, 26], [6.6, 3.5, 9]), 1.2)
}
const ring = z => p => torus(p, [-1.6, -15.2, z], [-0.99, -0.12, 0], 3.5, 0.95)
export const parts = [
  { name: 'hoodie', f: p => top.f(p, q => 1 * step(0.6, -0.6, pouch(q))), box: top.box, h: 3.1, rig: 'top', arm: top.arm, mat: 'cloth', color: C.white, paint: [[p => 157 - p[1], C.soft], [p => top.far(p) + 9, C.soft], ...top.ink(C.ink), strip(pouch, 0.5, C.ink)] },
  { name: 'hood', f: hood, box: [[-36, 216, -46], [36, 268, 26]], h: 2.4, rig: 'chest', mat: 'cloth', color: C.white, paint: [[p => 20 - Math.hypot(p[0], p[2] + 6), C.soft]] },
  { name: 'cords', f: cords, box: [[-13, 195, 14], [13, 240, 34]], h: 1.3, rig: 'chest', mat: 'cloth', color: C.soft, paint: [] },
  { name: 'coat', f: coat, box: [[-108, 168, -48], [108, 262, 42]], h: 3.2, rig: 'top', arm: shell.arm, mat: 'cloth', color: C.coat, paint: shell.ink(C.dark) },
  { name: 'cape', f: cape, box: [[-74, 58, -50], [74, 242, 2]], h: 3.6, rig: 'cape', mat: 'cloth', color: C.coat, paint: [[p => p[2] - sheet(p) - 0.4, C.lining]] },
  { name: 'trousers', f: pants.f, box: pants.box, h: 3.3, rig: 'legs', mat: 'cloth', color: C.pants, paint: [...pants.seams(C.seam), ...pants.ink(C.seam)] },
  headPart(body, C.skin, [[p => Math.min(hairLine({ front: 48.5, side: 38, ear: 24, back: 30 })(small(p)), ears(small(p))), C.fade, 'hair']]), onHead(body, 'hair', hair, C.hair, [[-32, 34, -38], [32, 76, 38]], { h: 1.8 }),
  onHead(body, 'beard', beard, C.hair, [[-28, -40, -14], [28, 36, 40]], { h: 1.8, paint: [strip(p => Math.cos(p[0] * 1.05 + p[1] * 0.06), 0.1, '#46414f', p => p[1] < 4 && p[2] > 18)] }),
  ...['L', 'R'].map(s => ({ name: 'griprings' + s, f: p => { const q = p.map(v => v / 1.34); q[0] *= s === 'L' ? 1 : -1; return Math.min(ring(2.3)(q), ring(-2.2)(q)) * 1.34 }, on: s, box: [[-20, -36, -17], [20, -10, 13]], h: 1.4, rig: 'fist' + s, mat: 'metal', color: C.gold, paint: [] })),
  ...hands(body, C.skin), ...shoes(body, { upper: C.shoe, sole: '#4a4853' }),
]
