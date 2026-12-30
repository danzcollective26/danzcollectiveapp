/** MESM: ruffled brown hair, easy smile, white T-shirt, thick gold chain and watch, dark shorts, black shoes. */
import { add, along, armsOf, bareLegsOf, bodyOf, box, capOf, cone, cross, cuffOf, cut, dot, flat, hairLine, hands, headPart, join, legsOf, ruffled, mid, neckband, norm, onHead, shoes, strip, sub, topOf, torus } from './wardrobe.mjs'

const C = { skin: '#f0c29b', shade: '#a8643f', white: '#f6f5f3', ink: '#8f8c9c', shorts: '#47474f', dark: '#26262d', hair: '#4b3128', shoe: '#26252d', sole: '#131218', gold: '#ffc933', deep: '#b87a10' }
export const body = bodyOf({ wide: 0.99, waist: 0.98, arm: 1.04, face: { jaw: 0.98, chin: 0.95, long: 1.02 } })
const { L } = body, top = topOf(body, { sleeve: 'short', to: 0.66, loose: 0.9, gather: 0, hem: 146, collar: 14 }), shorts = legsOf(body, { short: true, to: 0.78 }), arms = armsOf(body, { from: 0.35, line: 0.4 }), legs = bareLegsOf(body)
const line = hairLine({ front: 51, side: 30, ear: 27, back: 14 }), around = turn => { const a = Math.abs(turn); return a < 60 ? 20 : a < 100 ? 0 : -26 }
const cap = capOf(body, line), tufts = ruffled(29, body, { low: around, twist: -30, thick: 5.8, stand: 10 }), hair = p => join(cap(p), tufts(p), 1.2)
// Links along a loop from the nape to the breastbone, lying on the shirt.
const rest = ([x, y, z]) => { const o = norm([x * 0.5, 0, z + 2]); let p = [x * 0.4, y, 0]; for (let i = 0; i < 40; i++) p = add(p, o, Math.max(-3, Math.min(3, 3 - top.f(p)))); return [p[0] * 0.5 + x * 0.5, p[1], p[2]] }
const loop = Array.from({ length: 27 }, (_, i) => { const a = i / 27 * Math.PI * 2, down = Math.max(0, -Math.cos(a)); return [Math.sin(a) * (17.5 - down * down * 5), 243 - down * 31 + Math.max(0, Math.cos(a)) * 6, -Math.cos(a) * 15 - 1 + down * down * 12.5] }).map(q => q[2] > -8 ? rest(q) : q)
const chain = p => { let d = 1e9; for (let i = 0; i < loop.length; i++) { const a = loop[i]; if (Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1]) > 12) continue; const b = loop[(i + 1) % loop.length], dir = norm(sub(b, a)), out = norm(add(cross(dir, norm([a[0], 0, a[2]])), norm([a[0], 0, a[2]]), i % 2 ? 0.9 : -0.9)), v = sub(p, add(a, sub(b, a), 0.5)), y = dot(v, dir), q = add(v, dir, -Math.max(-1.6, Math.min(1.6, y))); d = Math.min(d, torus(q, [0, 0, 0], out, 2.1, 1.05)) } return d }
const strap = cuffOf(body, 0.88, 2.7, 8.6, 1), way = norm(sub(L.wrist, L.elbow)), out = norm(add([0.72, 0.62, 0.3], way, -dot([0.72, 0.62, 0.3], way))), dialAt = add(mid(L.elbow, L.wrist, 0.88), out, 8.6)
const dial = p => { const v = sub(p, dialAt), h = dot(v, out), r = Math.sqrt(Math.max(0, dot(v, v) - h * h)); return cut(r - 5.6, Math.abs(h) - 1.8, 0.8) }
export const parts = [
  { name: 'shirt', f: top.f, box: top.box, h: 2.9, rig: 'top', arm: top.arm, mat: 'cloth', color: C.white, paint: [strip(top.band, 0.45, '#b9b6c4'), ...top.ink(C.ink)] },
  { name: 'arms', f: arms.f, box: arms.box, h: 2.3, rig: 'arms', mat: 'skin', color: C.skin, paint: arms.ink(C.shade) },
  { name: 'chain', f: chain, box: [[-23, 205, -20], [23, 254, 32]], h: 1.35, rig: 'chest', mat: 'metal', color: C.gold, paint: [] },
  { name: 'watch', f: strap, box: [[40, 155, 14], [100, 205, 60]], h: 1.6, rig: 'arms', mat: 'metal', color: C.gold, paint: [] },
  { name: 'dial', f: dial, box: [[40, 155, 14], [110, 210, 66]], h: 1.3, rig: 'foreL', mat: 'metal', color: C.gold, paint: [[p => { const v = sub(p, dialAt), h = dot(v, out); return h > 0.9 ? 4.1 - Math.sqrt(Math.max(0, dot(v, v) - h * h)) : -9 }, '#fff3cf']] },
  { name: 'shorts', f: shorts.f, box: shorts.box, h: 3, rig: 'legs', mat: 'cloth', color: C.shorts, paint: [...shorts.seams(C.dark), ...shorts.ink(C.dark)] },
  { name: 'legs', f: legs.f, box: legs.box, h: 2.5, rig: 'legs', mat: 'skin', color: C.skin, paint: legs.ink(C.shade) },
  neckband(body, C.white, 14, 1.8), headPart(body, C.skin), onHead(body, 'hair', hair, C.hair, [[-42, 8, -46], [42, 86, 42]], { h: 2 }),
  ...hands(body, C.skin), ...shoes(body, { upper: C.shoe, laces: '#55535f', sole: C.sole }),
]
