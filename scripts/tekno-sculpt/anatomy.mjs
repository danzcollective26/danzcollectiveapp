/** Parts any of the twelve can share: head, hands and shoes, each in the space of its own bone. */
import { add, ball, box, cone, crease, cut, egg, join, lerp, norm, step, torus, clamp } from './sdf.mjs'

/** Head from the base of the neck; it looks towards +z. The numbers are what makes each face theirs. */
export function headOf({ jaw = 1, chin = 1, cheek = 1, nose = 1, long = 1 } = {}) {
  return q => {
    const p = [q[0], q[1] / long, q[2]], m = [Math.abs(p[0]), p[1], p[2]]
    let d = egg(p, [0, 37.5, -3], [21.2, 20.5, 25.2])
    d = join(d, egg(p, [0, 31, 6], [18.6, 21, 17.5]), 7)
    // Jaw: a wedge from the ears to the chin.
    d = join(d, cone(m, [16.4 * jaw, 20, -3], [7 * chin, 7.2, 15.5], 5.2, 4.6), 9)
    d = join(d, egg(p, [0, 14, 10], [13.4 * jaw, 10.5, 12]), 7)
    d = join(d, egg(p, [0, 6.6, 18.4], [6.4 * chin, 4.4, 4.6]), 6)
    d = join(d, egg(m, [13.4 * cheek, 24.5, 14], [5, 4.6, 5]), 6)
    // Brow, sockets and nose.
    d = join(d, cone(m, [4, 35.4, 22.2], [14.5, 36.4, 17], 2.1, 2), 5)
    d = cut(d, -egg(m, [8.4, 30.8, 25.2], [6.4, 3.3, 4]), 3.4)
    d = join(d, cone(p, [0, 34, 22.6], [0, 23.4, 28.2 * nose], 1.5, 2.3), 3)
    d = join(d, egg(m, [2.5, 22, 25], [1.9, 1.7, 2.2]), 1.7)
    // Lips and the dent below them.
    d = join(d, egg(p, [0, 15.4, 21.6], [5.6, 1.5, 2.6]), 1.8)
    d = join(d, egg(p, [0, 12.5, 21.2], [4.6, 1.6, 2.6]), 1.8)
    d += 0.5 * Math.exp(-(((p[1] - 14) / 0.8) ** 2) - (p[0] / 6) ** 2 - ((p[2] - 23.5) / 3) ** 2)
    // Ears.
    const e = [m[0] - (p[2] + 4) * -0.25, m[1], m[2]]
    let ear = egg(e, [22, 27, -4], [2.5, 7.4, 4.7]); ear = cut(ear, -egg(e, [24.2, 28, -3], [1.7, 4.9, 2.6]), 1); ear = join(ear, egg(e, [22, 20.8, -2.6], [1.8, 2.4, 2.1]), 1.4)
    return join(d, ear, 1.5)
  }
}
export const neckOf = (r = 11.4) => p => {
  let d = join(cone(p, [0, -6, -3.4], [0, 18, -4], r * 1.04, r), cone(p, [0, -13, 3], [0, -5, -2], r * 0.92, r * 1.02), 5)
  d = join(d, cone([Math.abs(p[0]), p[1], p[2]], [3, -5, 7], [13.5, 18, -3], 2.2, 2.6), 4)
  return d
}

/**
 * Left hand from the wrist: fingers down, back of the hand to +x, thumb side to +z.
 * `curl` 1 is a fist, 0 an open hand.
 */
export function handOf(fist, size = 1) {
  const fingers = [[6.7, 3.05, 1], [2.3, 3.2, 1.07], [-2.2, 3.05, 1.02], [-6.3, 2.65, 0.84]].map(([z, r, l], i) => {
    const k = [2.4, -14.6 - (i === 1 ? 0.8 : i === 3 ? -1 : 0), z], chain = [k]
    const spread = fist ? z * -0.03 : (z - 0.5) * 0.045
    const turns = fist ? [1.45, 3.05, 4.3] : [0.22, 0.5, 0.75], lengths = fist ? [8.8, 6.6, 4.4] : [9.2, 6.6, 5]
    let at = k; turns.forEach((a, j) => { at = add(at, [-Math.sin(a), -Math.cos(a), spread], lengths[j] * l); chain.push(at) })
    return { chain, r }
  })
  const thumb = fist ? [[0.5, -4.5, 6.8], [-3.2, -10.6, 10.6], [-9.4, -14.6, 8], [-12, -15.8, 3]] : [[0.5, -4.5, 6.5], [-3.6, -9.4, 11.6], [-5.6, -14.8, 15.4], [-6.6, -20, 17]]
  return q => {
    const p = [q[0] / size, q[1] / size, q[2] / size]
    // Palm: wider at the knuckles than at the wrist.
    let d = cone(p, [0, 6, 0], [0, -3, 0], 5.8, 5.6)
    const w = lerp(0.72, 1, clamp(-p[1] / 11))
    d = join(d, box([p[0], p[1], p[2] / w], [0.2, -8.6, 0.2], [4.6, 7.8, 9.4], 4.2) * w, 4)
    let f = 1e9
    for (const { chain, r } of fingers) {
      let one = 1e9; for (let i = 0; i < 3; i++) one = join(one, cone(p, chain[i], chain[i + 1], r * (1 - i * 0.05), r * (0.95 - i * 0.05)), 0.8)
      one = join(one, ball(p, chain[0], r * 1.12), 1.4); f = join(f, one, 0.45)
    }
    d = join(d, f, 1.6)
    let t = 1e9; for (let i = 0; i < 3; i++) t = join(t, cone(p, thumb[i], thumb[i + 1], [4.3, 3.4, 3.1][i], [3.4, 3.1, 2.5][i]), 1)
    return join(d, t, 1.1) * size
  }
}

/** Shoe from the ankle: toes to +z, floor 13 below. Returns upper and sole apart. */
export function shoeOf() {
  const width = z => lerp(7.8, 10, step(-10, 16, z)) * (z > 22 ? Math.sqrt(Math.max(0.05, 1 - ((z - 22) / 13.5) ** 2)) : 1) * (z < -7 ? Math.sqrt(Math.max(0.05, 1 - ((z + 7) / 9) ** 2)) : 1)
  const upper = p => {
    let d = cone(p, [0, 2, -4], [0, -4, -4], 8.6, 9.6)
    d = join(d, cone(p, [0, 0, 0], [0, -6, 20], 8.6, 7), 7)
    d = join(d, egg(p, [0.4, -7, 23], [10.2, 7.4, 12]), 5)
    d = join(d, egg(p, [0, -5, -7], [8.6, 9, 8.6]), 5)
    // Bends where the toes start.
    d += 0.5 * Math.exp(-(((p[2] - 16 + Math.abs(p[0]) * 0.3) / 1) ** 2)) * step(-9, -2, p[1])
    return cut(d, -8.8 - p[1], 0.6)
  }
  const sole = p => {
    const y = p[1] + 10.7 - step(16, 34, p[2]) * 1.6, w = lerp(8.8, 11, step(-8, 16, p[2])), x = p[0] - 0.4
    const flat = Math.hypot(Math.max(Math.abs(x) - w + 9, 0), Math.max(Math.abs(p[2] - 9.5) - 25.5 + 9, 0)) - 9
    return cut(flat, Math.abs(y) - 2.3, 1.4)
  }
  const laces = p => { let d = 1e9; for (let i = 0; i < 4; i++) { const z = 2.5 + i * 3.6, y = 8.2 - i * 2.1; d = Math.min(d, cone([Math.abs(p[0]), p[1], p[2]], [0, y, z + 0.6], [4.6, y - 2.4, z - 0.4], 0.85, 0.85)) } return d }
  return { upper, sole, laces }
}
export { add, ball, box, cone, crease, cut, egg, join, lerp, norm, step, torus }
