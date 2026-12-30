/** CHICHA-BASS, after his approved drawing: buzz cut with a fade, argyle jumper with white cuffs, dark jeans, black shoes, headphones. */
import { along, bodyOf, box, cone, cut, dot, ears, flat, hairLine, hands, headPart, join, legsOf, mid, norm, shoes, step, sub, topOf, torus } from './wardrobe.mjs'

const C = { skin: '#f3c79f', red: '#e2202f', white: '#f6f3ee', denim: '#4b4e55', seam: '#2c2e35', crease: '#26272e', stitch: '#6e1420', hair: '#2b2320', fade: '#a98f7c', black: '#23222b', sole: '#111016', metal: '#c9ced8', cup: '#17161d' }
export const body = bodyOf({ face: { jaw: 1.02, chin: 1.02, cheek: 1.02, long: 1.04 } })
const { L } = body, top = topOf(body), jeans = legsOf(body)
export const belt = p => cut(torus([p[0], 0, p[2] * 1.47], [0, 0, 0], [0, 1, 0], 25.3, 2.2) * 0.75, Math.abs(p[1] - 157) - 3.6, 0.8)
const buckle = p => box(p, [0, 157, 18.6], [6.4, 4.6, 1.8], 1)
const small = p => p.map(v => v / 1.07), line = hairLine(), hairAt = p => line(small(p)), earAt = p => ears(small(p)) * 0.8
const crown = p => p[1] / 1.07 - (42.5 - step(-4, -22, p[2]) * 6)

const tilt = norm([0, 0.94, 0.34]), band = p => torus(p, [0, 246, -1], tilt, 19.5, 2.5) + (p[2] > 13 ? 9 : 0)
const cupAxis = norm([0.42, 0.1, 0.9]), cupAt = [11.4, 236.5, 19.6], cup = p => { const v = sub(flat(p), cupAt), h = dot(v, cupAxis); return [h, Math.sqrt(Math.max(0, dot(v, v) - h * h))] }
const cups = p => { const [h, r] = cup(p); return join(cut(r - 9.4, Math.abs(h) - 4, 2.4), cut(r - 6.6, Math.abs(h - 4) - 1.6, 0.8), 0.4) }
const foreAt = t => mid(L.elbow, L.wrist, t), foreDir = norm(sub(L.wrist, L.elbow))
const forearm = p => { const m = flat(p); return join(cone(m, foreAt(0.2), foreAt(0.62), 8.8, 9), cone(m, foreAt(0.6), foreAt(1.02), 8.8, 6.8), 5) }
const wristband = p => { const m = flat(p), h = dot(sub(m, foreAt(0.9)), foreDir); return cut(along(m, foreAt(0.4), foreAt(1.4)).far - 9.1 + 0.3 * Math.cos(h * 1.25), Math.abs(h) - 5.4, 1.6) }
/** Tall diamonds that touch at the corners: chest, belly and one on each side, front and back. */
export const diamond = p => {
  const x = Math.abs(p[0])
  const one = 1 - x / 18.5 - Math.abs(p[1] - 212) / 27, two = 1 - x / 17.5 - Math.abs(p[1] - 164) / 21, three = 1 - Math.abs(x - 35) / 13.5 - Math.abs(p[1] - 217) / 30
  return Math.max(one, two, three) * 14
}

/** Every part: what it is, how fine it is sculpted, its colours in the order they are painted, and the bones it follows. */
export const parts = [
  { name: 'jumper', f: top.f, box: top.box, h: 3, rig: 'top', arm: top.arm, mat: 'cloth', color: C.red, paint: [[diamond, C.white], [p => top.far(p) + 10.5, C.white], [p => 156 - p[1], C.white], [top.band, C.white], ...top.ink(C.stitch)] },
  { name: 'jeans', f: jeans.f, box: jeans.box, h: 3.3, rig: 'legs', mat: 'cloth', color: C.denim, paint: [...jeans.seams(C.seam), ...jeans.ink(C.crease)] },
  { name: 'belt', f: belt, box: [[-32, 150, -24], [32, 164, 24]], h: 2.3, rig: 'hips', mat: 'leather', color: C.black, paint: [] },
  { name: 'buckle', f: buckle, box: [[-9, 150, 14], [9, 164, 23]], h: 1.6, rig: 'hips', mat: 'metal', color: C.metal, paint: [[p => 1 - Math.max(Math.abs(p[0]) / 4.2, Math.abs(p[1] - 157) / 2.5), C.black]] },
  headPart(body, C.skin, [[p => Math.min(hairAt(p), earAt(p)), C.fade, 'hair'], [p => Math.min(crown(p), hairAt(p), earAt(p)), C.hair, 'hair']], (d, p) => d - 1 * step(-0.2, 3, crown(p)) * step(-0.2, 3, hairAt(p))),
  { name: 'band', f: band, box: [[-26, 232, -27], [26, 262, 26]], h: 1.9, rig: 'neck', mat: 'leather', color: C.cup, paint: [] },
  { name: 'cups', f: cups, box: [[-28, 223, 8], [28, 250, 32]], h: 1.6, rig: 'chest', mat: 'leather', color: C.black, paint: [[p => { const [h, r] = cup(p); return h > 3 ? 5 - r : -9 }, '#4a4957'], [p => { const [h, r] = cup(p); return h > 3 ? 1.1 - Math.abs(r - 5.6) : -9 }, C.red]] },
  { name: 'forearms', f: forearm, box: [[-92, 160, -8], [92, 206, 56]], h: 2.4, rig: 'arms', mat: 'skin', color: C.skin, paint: [] },
  { name: 'wristbands', f: wristband, box: [[-90, 160, 18], [90, 190, 54]], h: 1.8, rig: 'arms', mat: 'cloth', color: C.white, paint: [] },
  ...hands(body, C.skin), ...shoes(body, { upper: C.black, laces: '#4d4c5a', sole: C.sole }),
]
