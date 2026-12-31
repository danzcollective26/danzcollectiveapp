/** BAULDOZER: yellow hard hat, moustache and soul patch, black T-shirt, hi-vis vest with silver bands, navy jeans, work boots and the flight case on the hip. */
import { add, armsOf, bodyOf, box, cone, cut, ears, egg, flat, hairLine, hands, headPart, join, legsOf, neckband, norm, onHead, shoes, step, strip, topOf } from './wardrobe.mjs'

const C = { skin: '#ecb890', shade: '#a5603c', black: '#24232b', ink: '#09080d', vis: '#e6f01e', dull: '#8f9a00', silver: '#d3d8e2', pants: '#323b4d', seam: '#171c28', hat: '#ffd21c', rim: '#e0a800', hair: '#5e5a5e', shoe: '#201f27', sole: '#0f0e13', steel: '#878e9b', edge: '#c9cfda', dark: '#3f434d' }
export const body = bodyOf({ wide: 1.12, waist: 1.12, deep: 1.12, arm: 1.24, leg: 1.12, hips: 1.05, hand: 1.36, neck: 14, face: { jaw: 1.03, chin: 0.96, cheek: 1.05, long: 1.02 } })
const top = topOf(body, { sleeve: 'short', to: 0.66, loose: 0.9, gather: 0, hem: 145, collar: 15 }), pants = legsOf(body), arms = armsOf(body, { from: 0.35, line: 0.45 })
// The vest is a second layer over the T-shirt: open in a V, cut out at the arms and pointed at the hem.
const vest = topOf(body, { sleeve: 'short', to: 0.3, loose: 3.4, gather: 0, hem: 152, collar: 18, folds: 0.9 }), S = body.L.shoulder
const vee = p => p[2] > 0 ? Math.max(p[1] > 184 ? (p[1] - 184) * 0.34 - Math.abs(p[0]) : -9, 0.7 - Math.abs(p[0])) : -9
const armhole = p => { const m = flat(p); return 20.5 - Math.hypot(m[0] - S[0] - 7, (m[1] - S[1] + 7) * 0.72, m[2] * 0.3) }
const gilet = p => cut(cut(cut(vest.trunk(p) + 0.6 * (vest.f(p) - vest.trunk(p)) * 0, vee(p), 1), armhole(p), 1.2), Math.max(151 + Math.max(0, 20 - Math.abs(Math.abs(p[0]) - 13)) * (p[2] > 0 ? -0.35 : 0) - p[1], p[1] - 250), 1.4)
const folds = p => { let w = 0; const m = flat(p); for (const f of vest.both) w += f(m); for (const f of vest.uneven) w += f(p); return w }
const upright = p => Math.abs(p[0]) - 25, across = p => p[1] - 180
const dome = p => { let d = cut(body.scalp([p[0], p[1] - 1, p[2]], 5.6), 45 - p[1], 1); for (const x of [0, 9.5]) d = join(d, cut(body.scalp([p[0], p[1] - 1, p[2]], x ? 6.8 : 8), Math.max(Math.abs(Math.abs(p[0]) - x) - (x ? 1.2 : 2.6), 50 - p[1]), 0.8), 1); return d }
const brim = p => { const long = p[2] > 0 ? 38 : 32, r = Math.hypot(p[0] / 30.5, (p[2] + 2) / long) - 1; return cut(r * 30, Math.abs(p[1] - 45.4 + p[2] * 0.09) - 1.5, 1.2) }
const clips = p => { const m = flat(p); return box(m, [21.5, 49.4, 17], [5, 2.8, 5], 0.8) }
// Flight case, hanging from the hip on the rear side.
const case0 = [-48 * 1.02, 124, -14], bag = p => box(p, case0, [9.5, 23, 30], 2), trims = p => { const x = Math.abs(p[0] - case0[0]), y = Math.abs(p[1] - case0[1]), z = Math.abs(p[2] - case0[2]); const corner = box([x, y, z], [7.6, 20.6, 27.6], [3, 4, 4], 1.4), seam = box([x, y, z], [0, 0, 0], [10.4, 24, 1.6], 0.6); return Math.min(corner, seam) }
const handle = p => { const y = p[1] - 149, z = p[2] - case0[2], x = p[0] - case0[0]; return Math.max(Math.abs(Math.hypot(Math.max(0, Math.abs(z) - 7), y) - 5) - 1.4, Math.abs(x) - 2, -y - 3) }
export const parts = [
  { name: 'shirt', f: top.f, box: top.box, h: 3, rig: 'top', arm: top.arm, mat: 'cloth', color: C.black, paint: top.ink(C.ink) },
  { name: 'vest', f: p => gilet(p) + 0.8 * folds(p), box: [[-52, 138, -40], [52, 256, 44]], h: 2.8, rig: 'top', arm: top.arm, mat: 'cloth', color: C.vis, paint: [strip(upright, 4.4, C.silver, p => p[1] > 184.5), strip(across, 4.6, C.silver), strip(p => Math.abs(upright(p)) - 4.4, 0.35, C.dull, p => p[1] > 184.5), strip(p => Math.abs(across(p)) - 4.6, 0.35, C.dull), [p => p[2] > 0 ? vee(p) + 1.9 : -9, C.black]] },
  { name: 'arms', f: arms.f, box: arms.box, h: 2.5, rig: 'arms', mat: 'skin', color: C.skin, paint: arms.ink(C.shade) },
  { name: 'jeans', f: pants.f, box: pants.box, h: 3.3, rig: 'legs', mat: 'cloth', color: C.pants, paint: [...pants.seams(C.seam), ...pants.ink(C.seam)] },
  { name: 'case', f: bag, box: [[-64, 98, -48], [-34, 150, 20]], h: 3, rig: 'item', at: [0, 0, 0], mat: 'metal', color: C.steel, paint: [] }, { name: 'trims', f: trims, box: [[-66, 96, -50], [-32, 152, 22]], h: 1.9, rig: 'item', at: [0, 0, 0], mat: 'metal', color: C.edge, paint: [] }, { name: 'handle', f: handle, box: [[-54, 143, -32], [-44, 158, 4]], h: 1.6, rig: 'item', at: [0, 0, 0], mat: 'leather', color: C.dark, paint: [] },
  neckband(body, C.black, 14.6, 2), headPart(body, C.skin, [[p => { const q = p.map(v => v / body.big); return Math.min(hairLine({ front: 60, side: 25, ear: 23, back: 8 })(q), ears(q)) }, C.hair, 'hair']]),
  onHead(body, 'hat', dome, C.hat, [[-32, 40, -38], [32, 76, 34]], { h: 1.8, mat: 'leather', paint: [strip(p => Math.abs(p[0]) - 2.8, 0.35, C.rim, p => p[1] > 52)] }), onHead(body, 'brim', brim, C.hat, [[-34, 39, -40], [34, 52, 40]], { h: 1.6, mat: 'leather' }), onHead(body, 'clips', clips, C.rim, [[-29, 44, 10], [29, 54, 24]], { h: 1.3, mat: 'leather' }),
  ...hands(body, C.skin), ...shoes(body, { upper: C.shoe, laces: '#565463', sole: C.sole, high: 8 }),
]
