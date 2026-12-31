/** MONOLITO: shaved head, square beard, earpiece, black uniform shirt, yellow armband, belt and a torch that is always on. */
import { add, armsOf, ball, bodyOf, box, cone, cut, dot, ears, egg, flat, hairLine, hands, headPart, join, legsOf, mid, norm, onHead, shoes, step, strip, sub, topOf, torus } from './wardrobe.mjs'

const C = { skin: '#dfa97c', shade: '#925631', black: '#2a2932', dark: '#1d1c24', ink: '#08070b', buzz: '#5a4a45', hair: '#1c181d', yellow: '#ffd21c', metal: '#ccd2dc', torch: '#34333d', grip: '#1c1b22', light: '#fffbe0', shoe: '#1c1b22' }
export const body = bodyOf({ wide: 1.2, waist: 1.1, deep: 1.14, arm: 1.34, leg: 1.12, hips: 1.05, hand: 1.4, neck: 15, big: 1.05, face: { jaw: 1.1, chin: 1.14, cheek: 1.02, long: 1.05 } })
const { L } = body, front = p => p[2] > 4 && Math.abs(p[0]) < 33, pocket = p => { if (!front(p) || p[1] < 190) return 9; return Math.max(Math.abs(Math.abs(p[0]) - 20) - 9.5, Math.abs(p[1] - 208) - 10.5 - (p[1] < 208 ? Math.max(0, 9.5 - Math.abs(Math.abs(p[0]) - 20)) * 0.15 : 0)) }
const top = topOf(body, { sleeve: 'short', to: 0.6, loose: 1, gather: 0, hem: 150, collar: 16.5 }), pants = legsOf(body), arms = armsOf(body, { from: 0.3, line: 0.5 })
const shirt = p => top.f(p, q => 0.9 * step(0.5, -0.5, pocket(q)) + 0.6 * step(4.4, 3.4, Math.abs(q[0])) * (q[2] > 4 ? 1 : 0))
const wings = p => { const m = flat(p); let d = box(m, [11.5, 239.5, 14.5], [8.6, 1.7, 8], 1.2, [norm([0.84, -0.34, 0.3]), norm([0.24, 0.86, 0.45]), norm([-0.45, -0.3, 0.84])]); return join(d, cut(torus(p, [0, 248, -4], norm([0, 1, 0.3]), 16.4, 2.2), p[2] - 8, 2), 2) }
const S = L.shoulder, E = L.elbow, u = norm(sub(E, S)), armAt = mid(S, E, 0.36), armband = p => { if (p[0] < 0) return 9; const h = dot(sub(p, armAt), u), d = top.sleeves(p) - 1.6; return cut(d, Math.abs(h) - 7.4, 1.2) }
const patch = p => { const v = sub(p, armAt), h = dot(v, u); return v[2] > 4 || v[0] > 4 ? Math.max(Math.abs(h) - 4.4, Math.abs(v[2] - 10) - 7) : 9 }
const belt = p => cut(torus([p[0] / 1.07, 0, p[2] * 1.42], [0, 0, 0], [0, 1, 0], 26, 2.6) * 0.75, Math.abs(p[1] - 156) - 4.8, 1), buckle = p => box(p, [0, 156, 20.8], [8, 5.4, 1.8], 1)
const line = hairLine({ front: 46.5, side: 30, ear: 25, back: 13, corner: 10 }), small = p => p.map(v => v / body.big)
const beard = p => { const m = flat(p), skin = body.face(p.map(v => v * body.big)) / body.big; let d = cut(skin - 1.7, Math.max(p[1] - 11.6 - Math.max(0, m[0] - 6) * 0.95, -4 - p[2]), 1.6); d = join(d, egg(p, [0, 5.6, 15.6], [13.6, 6, 11]), 4); return cut(d, -egg(p, [0, 14.4, 27], [6.4, 3.6, 9]), 1.2) }
// Earpiece on the near ear and its curly wire down to the collar.
const wire = p => { const t = Math.max(0, Math.min(1, (24 - p[1]) / 30)), a = p[1] * 1.35, c = [-24.5 + t * 6 + Math.sin(a) * 1.5, p[1], -5 - t * 2 + Math.cos(a) * 1.5]; return cut((Math.hypot(p[0] - c[0], p[2] - c[2]) - 1.15) * 0.55, Math.abs(p[1] - 9.5) - 15, 0.5) }
// Torch, held like a hammer: the light comes out by the thumb.
const tx = 5.5, ty = -17.5, torch = p => join(cone(p, [tx, ty, -22], [tx, ty, 26], 5.4, 5.4), cone(p, [tx, ty, 27], [tx, ty, 41], 6, 11.5), 2), lens = p => cut(ball(p, [tx, ty, 37], 13.5), Math.max(Math.hypot(p[0] - tx, p[1] - ty) - 12.2, 40 - p[2]), 1)
const only = (name, f, box, color, mat, h) => ({ name, f, on: 'R', box, h, rig: 'gripR', mat, color, paint: [] })
export const parts = [
  { name: 'shirt', f: shirt, box: top.box, h: 3, rig: 'top', arm: top.arm, mat: 'cloth', color: C.black, paint: [...top.ink(C.ink), strip(pocket, 0.5, C.ink), strip(p => p[1] - 211.5 + Math.max(0, 9.5 - Math.abs(Math.abs(p[0]) - 20)) * 0.3, 0.45, C.ink, p => pocket(p) < 0), strip(p => p[0] + 4, 0.45, C.ink, p => p[2] > 5 && p[1] < 236), ...[226, 211, 196, 181, 167].map(y => [p => p[2] > 5 ? 1.7 - Math.hypot(p[0], p[1] - y) : -9, '#5a5866'])] },
  { name: 'collar', f: wings, box: [[-28, 222, -28], [28, 262, 30]], h: 1.9, rig: 'chest', mat: 'cloth', color: C.dark, paint: [] },
  { name: 'arms', f: arms.f, box: arms.box, h: 2.6, rig: 'arms', mat: 'skin', color: C.skin, paint: arms.ink(C.shade) },
  { name: 'armband', f: armband, box: [[34, 192, -26], [84, 238, 28]], h: 2, rig: 'arms', mat: 'cloth', color: C.yellow, paint: [strip(patch, 0.5, C.ink), [p => patch(p) < -1.6 ? 1.1 - Math.abs(Math.abs(dot(sub(p, armAt), u)) - 1.6) : -9, C.ink]] },
  { name: 'trousers', f: pants.f, box: pants.box, h: 3.3, rig: 'legs', mat: 'cloth', color: C.black, paint: [...pants.seams(C.ink), ...pants.ink(C.ink)] },
  { name: 'belt', f: belt, box: [[-36, 146, -26], [36, 166, 26]], h: 2.2, rig: 'hips', mat: 'leather', color: C.grip, paint: [] }, { name: 'buckle', f: buckle, box: [[-10, 148, 16], [10, 164, 25]], h: 1.5, rig: 'hips', mat: 'metal', color: C.metal, paint: [strip(p => Math.max(Math.abs(p[0]) / 5.6, Math.abs(p[1] - 156) / 3.2) - 1, 0.08, C.torch)] },
  headPart(body, C.skin, [[p => Math.min(line(small(p)), ears(small(p))), C.buzz, 'hair']], (d, p) => d - 0.7 * step(-0.2, 2, line(small(p)))), onHead(body, 'beard', beard, C.hair, [[-26, -6, -10], [26, 36, 34]], { h: 1.7 }),
  onHead(body, 'bud', p => ball(p, [-23.6, 27, -1], 3.1), C.grip, [[-28, 22, -6], [-19, 32, 4]], { h: 1.2, mat: 'leather' }), onHead(body, 'wire', wire, C.grip, [[-29, -8, -12], [-14, 26, 1]], { h: 0.8, mat: 'leather' }),
  only('griptorch', torch, [[-9, -32, -30], [20, -3, 45]], C.torch, 'metal', 1.9), only('griplens', lens, [[-8, -31, 36], [19, -4, 52]], C.light, 'cloth', 1.5),
  ...hands(body, C.skin), ...shoes(body, { upper: C.shoe, laces: '#4d4b59', sole: C.ink }),
]
