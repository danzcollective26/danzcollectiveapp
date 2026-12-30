/** TOMYHAWK: straight fringe over a fade, crooked smile, green sweatshirt pushed up, navy jeans, slip-ons and the big axe. */
import { add, armsOf, bodyOf, box, capOf, cone, crease, cut, dice, ears, egg, flat, hairLine, hands, headPart, join, legsOf, lock, locks, neckband, norm, onHead, ruffled, shoes, step, strip, topOf } from './wardrobe.mjs'

const C = { skin: '#f0c099', shade: '#a8643f', green: '#2f9e47', dark: '#1f7533', ink: '#0d3b18', pants: '#3c4661', seam: '#1c2233', hair: '#1f1d25', fade: '#8d7468', shoe: '#24232c', sole: '#e4e1ea', wood: '#a9743a', grip: '#6b4520', steel: '#6f7c90', edge: '#e6ebf4', iron: '#4a5464' }
export const body = bodyOf({ wide: 1.04, waist: 1.08, deep: 1.05, arm: 1.12, leg: 1.06, hips: 1.02, hand: 1.32, neck: 13.4, face: { jaw: 1.08, chin: 1.06, cheek: 1.06, long: 0.99 } })
const top = topOf(body, { to: 0.14, loose: 1.6, gather: 7.4 }), pants = legsOf(body), arms = armsOf(body, { from: 0.8, line: 0.4 })
const line = hairLine({ front: 45, side: 40, ear: 25, back: 28 }), small = p => p.map(v => v / body.big)
const fringe = (() => { const r = dice(5), all = []; for (let i = 0; i < 11; i++) { const t = i / 10 * 2 - 1; all.push(lock(t * 62 - 8, 82, 13 + r() * 7 + Math.abs(t) * 7, { thick: 4.4, twist: 14, lift: 2, long: body.long, grow: 1 })) } return locks(all, 0.5) })()
const cap = capOf(body, p => p[1] - (p[2] > 0 ? 46 : 41 + Math.max(0, 5 + Math.min(0, p[2])) )), back = ruffled(3, body, { low: t => Math.abs(t) < 70 ? 40 : 26, thick: 5, lift: 0.6, stand: 2.4, crown: 8, twist: 12, count: 15 }), hair = p => join(join(cap(p), back(p), 1), fringe(p), 0.6)
// Axe, in its own space: the hand at the origin and the handle along z.
const T = body.J.item, wood = p => cone(p, [0, 0, -38], [0, 0, 98], 4.2, 3.9) + 0.3 * Math.sin(p[2] * 0.9) * step(-6, -14, p[2])
const head = p => {
  const y = p[1], z = p[2] - 84, a = Math.abs(y), flare = 13 + a * a * 0.013
  let d = Math.max(Math.abs(p[0]) - Math.max(0.5, 6 - Math.max(0, a - 6) * 0.135), Math.abs(z) - flare) * 0.86
  d = cut(d, Math.hypot(a * 0.9 + 12, z * 0.62) - 53, 1); return join(d, box(p, [0, 0, 84], [6.6, 8.5, 14.5], 2), 1)
}
const blade = p => Math.hypot(Math.abs(p[1]) * 0.9 + 12, (p[2] - 84) * 0.62) - 46.5
export const parts = [
  { name: 'jumper', f: top.f, box: top.box, h: 3, rig: 'top', arm: top.arm, mat: 'cloth', color: C.green, paint: [[p => 157 - p[1], C.dark], ...top.ink(C.ink)] }, neckband(body, C.dark, 14.4, 3),
  { name: 'arms', f: arms.f, box: arms.box, h: 2.4, rig: 'arms', mat: 'skin', color: C.skin, paint: arms.ink(C.shade) },
  { name: 'jeans', f: pants.f, box: pants.box, h: 3.2, rig: 'legs', mat: 'cloth', color: C.pants, paint: [...pants.seams(C.seam), ...pants.ink(C.seam)] },
  headPart(body, C.skin, [[p => Math.min(line(small(p)), ears(small(p))), C.fade, 'hair']]), onHead(body, 'hair', hair, C.hair, [[-32, 28, -38], [32, 72, 38]], { h: 1.8 }),
  { name: 'handle', f: wood, box: [[-7, -7, -45], [7, 7, 105]], h: 2.2, rig: 'item', mat: 'cloth', color: C.wood, paint: [[p => -10 - p[2], C.grip]] },
  { name: 'axe', f: head, box: [[-9, -50, 40], [9, 50, 128]], h: 1.9, rig: 'item', mat: 'metal', color: C.steel, paint: [[blade, C.edge], [p => 10 - Math.abs(p[1]) - (Math.abs(p[2] - 84) > 15 ? 20 : 0), C.iron]] },
  ...hands(body, C.skin), ...shoes(body, { upper: C.shoe, sole: C.sole, mat: 'cloth' }),
]
