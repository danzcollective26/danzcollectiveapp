/** ALPIXEL: brown hair combed to one side, rainbow visor, black T-shirt with RGB stripes, dark shorts, trainers and the camera in the lead hand. */
import { add, armsOf, bareLegsOf, bodyOf, box, capOf, clamp, cone, cut, dot, flat, hairLine, hands, headPart, join, legsOf, lock, locks, neckband, norm, onHead, ruffled, shoes, strip, sub, topOf, torus, ball } from './wardrobe.mjs'

const C = { skin: '#f1c6a3', shade: '#ab6845', black: '#25242d', ink: '#09080d', shorts: '#38464c', seam: '#1a2226', hair: '#6f4327', shoe: '#23222a', sole: '#3f3d49', frame: '#17161d', cam: '#2c2b34', ring: '#0f0e14', glass: '#2ec8ff' }
export const body = bodyOf({ wide: 0.99, waist: 0.97, arm: 1.03, leg: 1.02, face: { jaw: 1, chin: 0.98, long: 1.03 } })
const top = topOf(body, { sleeve: 'short', to: 0.68, loose: 1, gather: 0, hem: 147, collar: 14 }), shorts = legsOf(body, { short: true, to: 0.7 }), arms = armsOf(body, { from: 0.35, line: 0.4 }), legs = bareLegsOf(body)
const line = hairLine({ front: 50, side: 33, ear: 26, back: 16 }), around = t => { const a = Math.abs(t); return a < 58 ? 38 : a < 100 ? 6 : -20 }
const cap = capOf(body, line), tufts = ruffled(17, body, { low: around, thick: 5.4, lift: 1.6, stand: 6, twist: 34, crown: 8 }), sweep = locks([-34, -20, -6, 8, 22, 34].map((t, i) => lock(t + 24, 62, 36 + i % 2 * 3, { thick: 4.8, twist: -38, lift: 8 + i % 3, long: body.long, grow: 2 })), 0.6)
const hair = p => join(join(cap(p), tufts(p), 1.1), sweep(p), 0.6)
const visor = p => { const m = flat(p), z = 28.9 - m[0] ** 2 * 0.0225, low = 26.6 + Math.max(0, 4.4 - m[0]) * 1.1 + Math.max(0, m[0] - 9) * 0.32; return cut(cut(Math.abs(p[2] - z) - 1.3, Math.max(p[1] - 36.4, low - p[1]), 1), m[0] - 20.6, 1) }
const rim = p => { const m = flat(p), z = 28.9 - m[0] ** 2 * 0.0225; return Math.min(cut(Math.hypot(p[1] - 36.8, p[2] - z) - 1.35, m[0] - 21.4, 0.8), cone(m, [20.6, 35.4, 19.6], [23.4, 31.6, -4], 1.5, 1)) }
const rainbow = ['#ff4a3a', '#ff9d2e', '#ffe23f', '#3fe07a', '#2ec8ff', '#5a6cff', '#b04cff'], hue = p => p[0] - (p[1] - 31) * 0.5
// The camera hangs from the palm and looks the way the arm points: these are its own axes.
const lensUp = [0, -0.8, 0.6], lensWay = [0, -0.6, -0.8], camAt = [-9, -23, -3], seen = f => p => { const v = sub(p, camAt); return f([v[0], dot(v, lensUp), dot(v, lensWay)]) }
const cam = seen(p => join(box(p, [0, 0, 0], [13, 11, 7.5], 2.6), box(p, [0, 11.6, 0], [5.4, 3, 5.4], 1.4), 0.8)), barrel = seen(p => Math.min(cone(p, [0, -1, 8], [0, -1, 20], 8.4, 8), torus(p, [0, -1, 20], [0, 0, 1], 7.4, 1.5))), glass = seen(p => ball(p, [0, -1, 14.6], 7.3))
const room = [[-34, -52, -34], [16, 2, 24]]
export const parts = [
  { name: 'shirt', f: top.f, box: top.box, h: 3, rig: 'top', arm: top.arm, mat: 'cloth', color: C.black, paint: [...[['#33c65b', 212], ['#2f6bff', 205.5], ['#33c65b', 199], ['#ff3b4c', 192.5]].map(([c, y]) => strip(p => p[1] - y, 1.55, c, p => top.onTrunk(p) > -3)), ...top.ink(C.ink)] }, neckband(body, C.black, 14, 1.9),
  { name: 'arms', f: arms.f, box: arms.box, h: 2.4, rig: 'arms', mat: 'skin', color: C.skin, paint: arms.ink(C.shade) },
  { name: 'shorts', f: shorts.f, box: shorts.box, h: 3, rig: 'legs', mat: 'cloth', color: C.shorts, paint: [...shorts.seams(C.seam), ...shorts.ink(C.seam)] }, { name: 'legs', f: legs.f, box: legs.box, h: 2.5, rig: 'legs', mat: 'skin', color: C.skin, paint: legs.ink(C.shade) },
  headPart(body, C.skin), onHead(body, 'hair', hair, C.hair, [[-36, 14, -42], [36, 82, 42]], { h: 1.9 }),
  onHead(body, 'visor', visor, rainbow[0], [[-23, 23, 14], [23, 39, 33]], { h: 1.1, mat: 'metal', paint: rainbow.slice(1).map((c, i) => [p => hue(p) + 15 - i * 6, c]) }), onHead(body, 'rim', rim, C.frame, [[-26, 27, -7], [26, 40, 33]], { h: 0.95, mat: 'leather' }),
  { name: 'gripcam', f: cam, on: 'L', box: room, h: 1.8, rig: 'gripL', mat: 'leather', color: C.cam, paint: [] }, { name: 'griplens', f: barrel, on: 'L', box: room, h: 1.5, rig: 'gripL', mat: 'metal', color: C.ring, paint: [] }, { name: 'gripglass', f: glass, on: 'L', box: room, h: 1.5, rig: 'gripL', mat: 'metal', color: C.glass, paint: [[seen(p => 2.6 - Math.hypot(p[0], p[1] + 1)), '#123a6b']] },
  ...hands(body, C.skin), ...shoes(body, { upper: C.shoe, laces: '#5a5866', sole: C.sole }),
]
