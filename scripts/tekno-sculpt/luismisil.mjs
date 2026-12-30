/** LUISMISIL: tight curls over shaved sides, aviators, hoops, black and white argyle jumper, joggers and white high-tops with pink rockets. */
import { add, armsOf, ball, bodyOf, box, cone, cut, dice, dot, ears, egg, flat, hairLine, hands, headPart, join, legsOf, mid, norm, onHead, shoes, step, strip, sub, topOf, torus } from './wardrobe.mjs'
import { diamond } from './chicharro.mjs'

const C = { skin: '#d99f72', shade: '#a5663d', black: '#26252e', ink: '#0b0a10', white: '#f5f3f6', hair: '#1b1820', fade: '#8a6148', shoe: '#f4f2f6', pink: '#ff4fa8', lens: '#1c212b', gold: '#dfe3ec' }
export const body = bodyOf({ wide: 0.97, waist: 0.95, arm: 1, face: { jaw: 0.95, chin: 0.92, cheek: 1.05, long: 1.04, nose: 1.02 } })
const top = topOf(body, { to: 0.2, loose: 0.8, collar: 13 }), pants = legsOf(body, { end: 'jogger' }), arms = armsOf(body, { from: 0.8, line: 0.35 })
const line = hairLine({ front: 49, side: 40, ear: 25, back: 30 }), small = p => p.map(v => v / body.big)
const curls = (() => { const r = dice(3), all = []; for (let i = 0; i < 120; i++) { const y = 1 - (i + 0.5) / 120 * 0.86, a = i * 2.39996, s = Math.sqrt(1 - y * y), d = [Math.sin(a) * s, y, Math.cos(a) * s], c = [d[0] * 23.6, 37.5 + d[1] * 25, -3 + d[2] * 27.4]; if (c[1] < 47 - Math.max(0, -c[2] - 8) * 0.35) continue; all.push([c, norm([d[0] + (r() - 0.5) * 1.6, d[1] + (r() - 0.5) * 1.6, d[2] + (r() - 0.5) * 1.6]), 2.7 + r() * 0.9]) } return all })()
const hair = p => { let d = cut(body.scalp(p, 1.6), 47.6 - Math.max(0, -p[2] - 8) * 0.35 - p[1], 2); for (const [c, way, r] of curls) if (Math.abs(p[0] - c[0]) + Math.abs(p[1] - c[1]) + Math.abs(p[2] - c[2]) < 20) d = join(d, torus(p, c, way, r, 1.5), 0.35); return d }
const lensAt = p => { const m = flat(p), y = p[1] - 30.6, x = m[0] - 10.6; return Math.hypot(x * 0.86 + y * 0.12, y * (y > 0 ? 1.2 : 0.98)) - 7 }
const curve = m => 28.4 - (m[0] - 3) ** 2 * 0.02
const lenses = p => cut(lensAt(p), Math.abs(p[2] - curve(flat(p))) - 1.1, 0.8)
const frame = p => { const m = flat(p); return Math.min(Math.hypot(lensAt(p), p[2] - curve(m)) - 0.6, cone(m, [0, 35.6, 28.8], [6, 36.4, 28.6], 0.5, 0.5), cone(m, [17.4, 34, 25], [23, 32, -3], 0.6, 0.6)) }
const collar = p => cut(torus([p[0], p[1], p[2]], [0, 250, -4], norm([0, 1, 0.18]), 13.8, 4.6), Math.abs(p[1] - 251 + p[2] * 0.18) - 7, 2)
export const parts = [
  { name: 'jumper', f: top.f, box: top.box, h: 3, rig: 'top', arm: top.arm, mat: 'cloth', color: C.black, paint: [[diamond, C.white], [p => 157 - p[1], C.white], ...top.ink(C.ink)] },
  { name: 'collar', f: collar, box: [[-22, 238, -26], [22, 264, 20]], h: 1.9, rig: 'neck', mat: 'cloth', color: C.white, paint: [] },
  { name: 'arms', f: arms.f, box: arms.box, h: 2.4, rig: 'arms', mat: 'skin', color: C.skin, paint: arms.ink(C.shade) },
  { name: 'joggers', f: pants.f, box: pants.box, h: 3.2, rig: 'legs', mat: 'cloth', color: C.black, paint: [...pants.seams(C.ink).slice(1, 3), ...pants.ink(C.ink)] },
  headPart(body, C.skin, [[p => Math.min(line(small(p)), ears(small(p))), C.fade, 'hair']]), onHead(body, 'hair', hair, C.hair, [[-34, 34, -40], [34, 72, 36]], { h: 1.75 }),
  onHead(body, 'lenses', lenses, C.lens, [[-20, 20, 18], [20, 39, 33]], { h: 0.95, mat: 'metal', paint: [[p => 0.9 - Math.abs((flat(p)[0] - 9) * 0.8 + (p[1] - 31) * (p[0] > 0 ? -0.6 : 0.6)), '#5d6f86']] }),
  onHead(body, 'frame', frame, '#3a3d47', [[-26, 20, -7], [26, 40, 33]], { h: 0.75, mat: 'metal' }),
  onHead(body, 'hoops', p => { const m = flat(p); return torus(m, [23.6, 15.6, -2], norm([0.9, 0, 0.45]), 3.4, 0.75) }, C.gold, [[-30, 9, -9], [30, 22, 6]], { h: 0.8, mat: 'metal' }),
  ...hands(body, C.skin), ...shoes(body, { upper: C.shoe, laces: '#c9c4d2', sole: '#ffffff', high: 13, paint: [[p => { const x = Math.abs(p[0]); return x < 3 ? -9 : 1 - Math.abs(p[2] - 12 - p[1] * 0.5) / 7 - Math.abs(p[1] + 1) / 5.5 }, C.pink], [p => 1 - Math.abs(p[2] + 5) / 5 - Math.abs(p[1] - 8) / 4.4, C.pink]] }),
]
