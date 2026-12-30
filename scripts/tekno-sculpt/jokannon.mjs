/** JOKANNON: ruffled black hair, square glasses, toothpick, grey jumper and the printed orange gauntlet on the rear arm. */
import { add, ball, bodyOf, box, capOf, cone, crease, cut, dot, ears, flat, hairLine, hands, headPart, join, legsOf, ruffled, mid, neckband, norm, onHead, shoes, step, strip, sub, topOf, torus } from './wardrobe.mjs'

const C = { skin: '#eec19b', cloth: '#53555f', dark: '#3d3f48', ink: '#24252c', pants: '#474a53', shoe: '#54382a', sole: '#22160f', hair: '#211e27', frame: '#17151c', orange: '#ff8a1f', deep: '#c95c08', pale: '#ffae57', wood: '#e2c08a' }
export const body = bodyOf({ wide: 1, arm: 1.02, face: { jaw: 0.96, chin: 0.92, long: 1.03 } })
const { L, J } = body, top = topOf(body, { to: 0.97, loose: 0.6, gather: 6 }), pants = legsOf(body)
const line = hairLine({ front: 50, side: 27, ear: 26, back: 12 }), around = turn => { const a = Math.abs(turn); return a < 62 ? 12 : a < 100 ? -6 : -30 }
const cap = capOf(body, line), tufts = ruffled(11, body, { low: around }), hair = p => join(cap(p), tufts(p), 1.2)
/** Rectangular frame round each eye, bridge and arms. */
const glasses = p => {
  const m = flat(p), z = 28.6 - (m[0] - 3) ** 2 * 0.018, r = box([m[0], p[1], 0], [10.4, 31, 0], [7.8, 4.9, 1], 2.2)
  const ring = Math.max(Math.abs(r) - 0.5, Math.abs(p[2] - z) - 0.8), bridge = cone(m, [0, 32.4, 28.8], [3, 32, 28.6], 0.55, 0.55), arm = cone(m, [18, 33, 25.4], [23, 32, -3], 0.6, 0.6)
  return Math.min(ring * 0.9, bridge, arm)
}
// Gauntlet: a flared sleeve in rings and a big fist with square plates on the back.
const way = norm(sub(L.wrist, L.elbow)), g = p => { const v = sub([-p[0], p[1], p[2]], L.elbow), h = dot(v, way); return [h, Math.sqrt(Math.max(0, dot(v, v) - h * h))] }
const sleeve = p => { const [h, r] = g(p); let d = r - (21 - step(4, 44, h) * 8.6) + 0.9 * step(0.72, 0.95, Math.cos(h * 0.72)); d = join(d, Math.hypot(Math.max(r - 21.4, 0), h - 6) - 2.6, 1.5); d = cut(d, Math.abs(h - 24) - 21, 1.6); const a = Math.atan2(p[2], p[0]); return d }
const bolts = p => { let d = 1e9; for (const [h, a] of [[12, 0.6], [12, 2.4], [34, 1.2], [34, -0.7]]) { const side = norm([way[1], -way[0], 0]), up = [way[1] * side[2] - way[2] * side[1], way[2] * side[0] - way[0] * side[2], way[0] * side[1] - way[1] * side[0]], c = add(add(add(L.elbow, way, h), side, Math.cos(a) * (h < 20 ? 19.4 : 14.6)), up, Math.sin(a) * (h < 20 ? 19.4 : 14.6)); d = Math.min(d, ball([-p[0], p[1], p[2]], c, 2.6)) } return d }
const big = hands(body, C.orange, ['R'], 1.72).map(h => ({ ...h, mat: 'leather', h: 1.9, f: h.name === 'fistR' ? p => { let d = h.f(p); for (const z of [-12, -4, 4, 12]) d = Math.min(d, box(p, [-8 - 2, -21, z], [3, 7, 3.3], 1.2)); return d } : h.f, box: h.box.map((c, i) => c.map(v => v + (i ? 3 : -3))), paint: [[p => 1 - Math.max(Math.abs(p[1] + 21) / 7.6, 0) - (p[0] > -8.6 ? 2 : 0), C.pale]] }))
export const parts = [
  { name: 'jumper', f: top.f, box: top.box, h: 3, rig: 'top', arm: top.arm, mat: 'cloth', color: C.cloth, paint: [[p => 157 - p[1], C.dark], [p => top.far(p) + 9, C.dark], [p => top.band(p) + 2, C.dark], ...top.ink(C.ink)] },
  { name: 'trousers', f: pants.f, box: pants.box, h: 3.2, rig: 'legs', mat: 'cloth', color: C.pants, paint: [...pants.seams(C.ink), ...pants.ink(C.ink)] },
  neckband(body, C.dark), headPart(body, C.skin), onHead(body, 'hair', hair, C.hair, [[-42, 8, -46], [42, 86, 42]], { h: 2 }),
  onHead(body, 'glasses', glasses, C.frame, [[-26, 24, -6], [26, 39, 33]], { h: 0.7, mat: 'leather' }),
  onHead(body, 'plugs', p => ball(flat(p), [23.2, 20.2, -2], 2.2), C.frame, [[-27, 16, -6], [27, 24, 2]], { h: 1.3, mat: 'metal' }),
  onHead(body, 'pick', p => cone(p, [-3.6, 14.6, 23.4], [-12, 11.4, 36], 0.8, 0.62), C.wood, [[-14, 9, 20], [0, 17, 39]], { h: 1, mat: 'cloth' }),
  { name: 'gauntlet', f: sleeve, box: [[-104, 150, -26], [-34, 226, 62]], h: 2.4, rig: 'foreR', mat: 'leather', color: C.orange, paint: [strip(p => g(p)[0] - 21, 1.1, C.deep), strip(p => g(p)[0] - 38, 1.1, C.deep), [p => 6 - g(p)[0], C.deep]] },
  { name: 'bolts', f: bolts, box: [[-104, 150, -30], [-34, 226, 62]], h: 1.7, rig: 'foreR', mat: 'metal', color: C.deep, paint: [] },
  ...hands(body, C.skin, ['L']), ...big, ...shoes(body, { upper: C.shoe, sole: C.sole }),
]
