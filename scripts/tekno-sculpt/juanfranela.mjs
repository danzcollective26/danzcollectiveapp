/** JUAN FRANELA: pointed beanie, black tracksuit with a hood and blue piping, tape measure round the neck, cargo trousers, pin in hand. */
import { add, ball, bodyOf, box, cone, crease, cut, dot, egg, ears, flat, hairLine, hands, headPart, join, legsOf, mid, norm, onHead, shoes, step, strip, sub, topOf, torus } from './wardrobe.mjs'

const C = { skin: '#efc6a2', cloth: '#2b2a34', dark: '#1d1c25', ink: '#0c0b12', blue: '#1f8fff', tape: '#57d3ff', gold: '#ffcf3a', shoe: '#201f28', steel: '#dfe6f2', wool: '#24232c', hair: '#2a2022' }
export const body = bodyOf({ wide: 0.95, waist: 0.93, arm: 0.97, leg: 0.98, face: { jaw: 0.94, chin: 0.86, cheek: 1.04, long: 1.08, nose: 1.05 } })
const { L } = body, top = topOf(body, { to: 0.97, loose: 0.8, collar: 14 }), pants = legsOf(body)
// Zip, seams along the sleeves and the tape hanging from the neck.
const front = p => p[2] > 6 && top.onTrunk(p) > 0, sleeveLine = p => { const m = flat(p), t = p[1] > L.elbow[1] ? L.shoulder : L.elbow; return top.onTrunk(p) > 0 || m[0] < t[0] + 3 ? 9 : m[2] - (p[1] > L.elbow[1] ? 0 : (L.elbow[1] - p[1]) * 1.25) }
const tape = p => { const m = flat(p), s = p[1] < 184 || !front(p) ? 9 : m[0] - 1.5 - (p[1] - 186) * 0.232; return s }
// Cargo pocket: a flat bag on the outside of the thigh.
const thigh = mid(L.hip, L.knee, 0.56), bag = p => { const m = flat(p); return m[0] < thigh[0] + 5 ? 9 : Math.max(Math.abs(p[1] - thigh[1]) - 15, Math.abs(m[2] - thigh[2] - 1) - 10.5) }
const hood = p => {
  const roll = join(torus([p[0], p[1], p[2] * 0.96], [0, 247, -5], norm([0, 0.9, 0.42]), 19.5, 6.6), egg(p, [0, 240, -25], [19, 13, 9]), 9)
  return cut(roll + 1.1 * Math.exp(-(((Math.hypot(p[0], p[2] + 5) - 19.5) / 1.6) ** 2)) * step(246, 252, p[1]), p[2] - 17.5 + Math.max(0, 9 - Math.abs(p[0])) * 0.9, 3)
}
const beanie = p => {
  let d = egg(p, [0, 43, -3], [22.6, 27.5, 26.4]); d = join(d, cone(p, [0, 60, -4], [0, 71.5, -6], 11, 4.4), 10)
  d += crease([-16, 60, 14], [-3, 66, 14], 2.4, 1.3, [0, 1, 0], 0)(p) + crease([17, 58, 10], [5, 67, 8], 2.4, 1.3, [0, 1, 0], 0)(p)
  // Turned-up band with its ribs.
  const a = Math.atan2(p[0], p[2] + 3), rib = 0.42 * Math.cos(a * 30), band = egg(p, [0, 42, -3], [24.3, 60, 28.8]) + rib
  d = cut(d, 44 - p[1], 1); return join(d, cut(band, Math.abs(p[1] - 46.6 - p[2] * 0.06) - 7, 2.4), 0.6)
}
const needle = p => cone(p, [-2, -13, 6], [-4, -13, 36], 0.75, 0.75)
export const parts = [
  { name: 'jacket', f: p => top.f(p) - 0.5 * Math.exp(-((p[0] / 1.6) ** 2)) * (p[2] > 6 ? 1 : 0), box: top.box, h: 3, rig: 'top', arm: top.arm, mat: 'cloth', color: C.cloth, paint: [
    [p => 157 - p[1], C.dark], [p => top.far(p) + 9, C.dark], ...top.ink(C.ink), strip(sleeveLine, 1, C.blue), strip(p => p[0], 0.9, C.blue, p => p[2] > 6 && p[1] > 157), strip(tape, 2.2, C.tape),
    [p => front(p) && p[1] > 180 ? 1 - Math.max(Math.abs(p[0]) / 3.2, Math.abs(p[1] - 185.5) / 4.6) : -9, C.gold], [p => front(p) ? 1 - Math.max(Math.abs(p[0] - 17) / 7, Math.abs(p[1] - 211) / 1.7) : -9, C.blue]] },
  { name: 'hood', f: hood, box: [[-32, 222, -40], [32, 266, 22]], h: 2.2, rig: 'chest', mat: 'cloth', color: C.cloth, paint: [[p => 18.4 - Math.hypot(p[0], p[2] + 5), C.dark]] },
  { name: 'trousers', f: p => pants.f(p, q => 1.5 * step(0.8, -0.8, bag(q))), box: pants.box, h: 3.2, rig: 'legs', mat: 'cloth', color: C.cloth, paint: [...pants.seams(C.ink), ...pants.ink(C.ink), strip(bag, 0.65, C.blue), strip(p => { const b = bag(p); return b > 0 ? 9 : p[1] - thigh[1] - 7 }, 0.4, C.ink)] },
  headPart(body, C.skin, [[p => { const q = p.map(v => v / body.big); return Math.min(hairLine({ front: 60, side: 26, ear: 23, back: 6, corner: 12 })(q), ears(q)) }, C.hair, 'hair']]), onHead(body, 'beanie', beanie, C.wool, [[-31, 32, -38], [31, 79, 34]], { h: 1.6, mat: 'cloth', paint: [strip(p => p[1] - 40.6 - p[2] * 0.06, 0.3, C.ink, p => p[1] > 60)] }),
  { name: 'gripneedle', f: needle, on: 'L', box: [[-7, -17, 2], [2, -9, 40]], h: 1.1, rig: 'gripL', mat: 'metal', color: C.steel, paint: [] },
  { name: 'griphead', f: p => ball(p, [-4, -13, 37], 2.4), on: 'L', box: [[-8, -17, 33], [0, -9, 41]], h: 1.2, rig: 'gripL', mat: 'leather', color: '#ff5fa8', paint: [] },
  ...hands(body, C.skin), ...shoes(body, { upper: C.shoe, laces: '#4d4c5a', sole: C.blue }),
]
