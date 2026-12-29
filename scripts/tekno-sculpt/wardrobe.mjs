/** Clothes, arms, legs and hair cut to the size of each body. Every garment is a distance field with its folds, plus what it needs to be painted. */
import { add, along, ball, box, clamp, cone, crease, cross, cut, dot, egg, join, lerp, norm, step, sub, torus } from './sdf.mjs'
import { handOf, headOf, neckOf, shoeOf } from './anatomy.mjs'
import { jointsOf, mid } from './skeleton.mjs'

export const flat = p => [Math.abs(p[0]), p[1], p[2]]
/** A thin line along f = 0, split at both edges. */
export const strip = (f, w, color, where = () => true) => [p => where(p) ? w - Math.abs(f(p)) : -9, color, undefined, [p => where(p) ? f(p) + w : 9, p => where(p) ? f(p) - w : 9]]
/** The pen lines of the folds; `flip` when they are drawn on both sides. */
export const pen = (folds, color, flip) => folds.filter(f => f.ink.length).map(f => { const at = flip ? flat : p => p; return [p => f.inked(at(p)) ? 1 : -1, color, undefined, f.ink.map(l => p => l(at(p)))] })
const sum = (folds, p) => { let w = 0; for (const f of folds) w += f(p); return w }

/** The size of a body: width of shoulders and waist, depth of the chest, thickness of arms and legs, and the shape of the head. */
export function bodyOf({ wide = 1, waist = wide, deep = 1, arm = 1, leg = 1, hips = 1, big = 1.07, neck = 12.6, face = {}, hand = 1.26, tail } = {}) {
  const J = jointsOf(38 * wide, 15 * hips, tail), at = y => lerp(waist, wide, step(168, 212, y)), skull = headOf(face)
  return {
    J, L: J.L, wide, waist, deep, arm, leg, hips, big, hand, reach: J.L.wrist[0] + 24,
    /** From the body to the pattern the clothes are cut in, and back. */
    small: p => { const w = at(p[1]); return [p[0] / w, p[1], p[2] / deep] }, large: p => { const w = at(p[1]); return [p[0] * w, p[1], p[2] * deep] },
    face: p => skull([p[0] / big, p[1] / big, p[2] / big]) * big, neck: neckOf(neck), long: face.long ?? 1,
    /** The skull, `grow` thicker, for hair and hats. */
    scalp: (p, grow) => egg(p, [0, 37.5 * (face.long ?? 1), -3], [21.2 + grow, 20.5 * (face.long ?? 1) + grow, 25.2 + grow]),
    /** In the measures of the head, whatever its size. */
    onHead: f => p => f([p[0] / big, p[1] / big, p[2] / big]) * big,
  }
}

// ---- Tops ----
export function topOf(b, { sleeve = 'long', to = 0.56, loose = 0, hem = 148.5, gather = 5.4, collar = 13.2, folds = 1, flare = 0 } = {}) {
  const { L, large, small } = b, a = b.arm, S = L.shoulder, E = L.elbow, W = L.wrist, k = Math.min(b.wide, b.waist, b.deep, 1)
  const cuffAt = sleeve === 'short' ? mid(S, E, to) : mid(E, W, to), way = norm(sleeve === 'short' ? sub(E, S) : sub(W, E)), far = p => dot(sub(flat(p), cuffAt), way)
  const trunk = q => {
    const p = small(q), m = flat(p)
    let d = egg(p, [0, 210, -1], [34.5, 34, 22])
    d = join(d, egg(p, [0, 176, 0], [27.5, 32, 18.5]), 14)
    // Chest, shoulder blades and the slope of the neck muscles.
    d = join(d, egg(m, [14.5, 217, 12], [17, 12, 10.5]), 9)
    d = join(d, egg(m, [16, 218, -14], [15, 17, 9]), 9)
    d = join(d, cone(m, [6, 244, -4], [31, 234.5, -2], 10.5, 11), 9)
    d = join(d, egg(p, [0, 231, -9], [17, 16, 13.5]), 7)
    // The cloth falls over the hem and gathers there.
    if (gather) d = join(d, torus([p[0], p[1], p[2] * 1.42], [0, hem + 9, 0], [0, 1, 0], 24.8, gather), 9)
    else d = join(d, egg(p, [0, hem + 6, 0], [28.4 + flare, 22, 19.6 + flare]), 10)
    return d * k - loose
  }
  const sleeves = q => {
    const m = flat(q), r = v => v * a + loose
    let d = join(egg(m, [S[0] - 1, S[1] - 1, 0], [r(17), r(16), r(16)]), cone(m, S, sleeve === 'short' ? cuffAt : E, r(13.8), r(sleeve === 'short' ? 14.2 : 11.4)), 6)
    // Biceps and forearm under the cloth.
    d = join(d, egg(m, add(mid(S, E, 0.5), [0, 0, 3]), [r(12.2), 15, r(13)]), 5)
    if (sleeve !== 'short') { d = join(d, cone(m, E, cuffAt, r(11.6), r(to > 0.8 ? 9.6 : 11)), 4); if (to < 0.5) d = join(d, egg(m, add(E, [0, 2, 3]), [r(13), r(13), r(13)]), 5) }
    return d
  }
  const e = (x, y, z) => add(E, [x * a, y, z * a]), t = (p, q, w, deep, ridge, ink) => crease(large(p), large(q), w, deep, ridge, ink)
  const s = (from, u, v) => { const c = mid(S, E, from); return add(c, [u * a, 0, v * a]) }
  const both = [
    ...(sleeve === 'short' ? [
      crease(s(0.62, -12, 8), s(0.4, 10, 13), 2.2, 1.6, [0, 1, 0], 0.4), crease(s(0.5, -11, -9), s(0.3, 9, -13), 2.3, 1.5, [0, 1, 0], 0.35), crease(s(0.7, 12, 6), s(0.42, 14, 3), 2.2, 1.3, [0, 0, 1]),
    ] : [
      // Inside of the elbow: folds across, one behind the other.
      crease(e(-9, 6, 9), e(8, 1, 13), 1.9, 2.3, [0, 1, -0.4], 0.5), crease(e(-10, 14, 6), e(8, 13, 11), 2.1, 2, [0, 1, 0], 0.4), crease(e(-7, -2, 14), e(10, -7, 15), 1.8, 1.9, [0, -0.6, 1]),
      crease(e(8, 15, 7), e(11, 1, -4), 2, 1.6, [1, 0.4, 0], 0.4), crease(e(-10, 2, -4), e(-2, -10, -4), 2, 1.5, [0, 1, 0]), crease(e(-9, 24, 8), e(6, 28, 12), 2.3, 1.3, [0, 1, 0]),
    ]),
    // Pull from the armpit to the shoulder and to the chest.
    t([26, 212, 15], [41, 234, 12], 2.3, 2.1, [1, -0.6, 0], 0.55), t([29, 206, 13], [46, 222, 11], 2.1, 1.9, [1, -0.6, 0], 0.4), t([27, 211, -14], [41, 231, -12], 2.4, 2, [1, -0.6, 0], 0.5),
    t([31, 206, 12], [15, 201, 21], 2.3, 1.9, [0, -1, 0], 0.5), t([32, 199, 9], [18, 190, 19], 2.4, 1.8, [0, -1, 0], 0.4), t([31, 205, -12], [15, 198, -21], 2.4, 1.8, [0, -1, 0], 0.4),
    // Waist: the cloth twists and sits on the hem.
    t([30, 187, 5], [10, 178, 19], 2.4, 1.8, [0, -1, 0], 0.4), t([29, 176, 8], [7, 168, 20], 2.2, 2.2, [0, -1, 0], 0.55), t([29, 166, 6], [14, 162, 19], 1.8, 1.8, [0, -1, 0], 0.4),
    t([29, 185, -6], [9, 176, -18], 2.5, 1.9, [0, -1, 0], 0.5), t([29, 172, -8], [6, 166, -19], 2.1, 1.9, [0, -1, 0], 0.4),
  ]
  const uneven = [t([-7, 173, 21], [10, 166, 21], 1.9, 1.7, [0, -1, 0], 0.4), t([-25, 193, 14], [-7, 185, 20], 2.4, 1.3, [0, -1, 0]), t([5, 184, 20], [24, 193, 15], 2.4, 1.2, [0, -1, 0])]
  const ribs = gather > 0
  /** `extra` thickens the cloth (positive) where something is sewn on. */
  const f = (p, extra) => {
    const m = flat(p), c = far(p), body = trunk(p); let arm = sleeves(p)
    if (sleeve !== 'short') arm += 1.3 * step(-11.5, -9.5, c); else arm -= 0.5 * step(-4.2, -3.4, c)
    let d = join(body, cut(arm, c, 1.2), 8)
    d += folds * (sum(both, m) + sum(uneven, p)) * step(hem + 1.5, hem + 13.5, p[1])
    if (extra) d -= extra(p, body, arm)
    // Ribbed cuff and hem, tighter than the cloth above them.
    if (ribs) d += 1.5 * step(hem + 8.5, hem + 6.5, p[1])
    d = cut(d, hem - p[1], 1.4)
    // Neck opening.
    return cut(d, -cone(p, [0, 246, 1], [0, 270, 3], collar - 0.6, collar + 6.8), 1.6)
  }
  const band = p => collar + 0.2 + (p[1] - 246) * 0.35 + 2.6 - Math.hypot(p[0], p[2] + 3), x = b.reach + 8
  return {
    f, trunk, sleeves, far, band, both, uneven, box: [[-x, hem - 5, -36 * b.deep - 4], [x, 262, 62]], arm: p => step(-5, 7, trunk(p) - sleeves(p)),
    /** Is it the trunk rather than a sleeve? */
    onTrunk: p => sleeves(p) - trunk(p), ink: color => [...pen(both, color, true), ...pen(uneven, color, false)],
  }
}

/** The band that closes a round neck. */
export const neckband = (b, color, r = 13.6, thick = 2.5) => ({ name: 'neckband', f: p => torus([p[0], p[1], p[2] * 0.96], [0, 245.4, -2.2], norm([0, 0.93, 0.36]), r, thick), box: [[-20, 230, -23], [20, 258, 18]], h: 1.5, rig: 'chest', mat: 'cloth', color, paint: [] })

// ---- Trousers and shorts ----
export function legsOf(b, { short = false, end = 'straight', to = 0.74, waist = 161 } = {}) {
  const { L, hips: w } = b, g = b.leg, H = L.hip, K = L.knee, A = L.ankle, kn = (x, y, z) => add(K, [x * g, y, z * g]), an = (x, y, z) => add(A, [x * g, y, z * g]), c = (x, y, z) => [x * w, y, z]
  const both = [
    // From the crotch outwards.
    crease(c(3, 139, 16), c(27, 148, 14), 2, 2, [0, -1, 0], 0.55), crease(c(4, 132, 16), c(30, 137, 14), 2.2, 2, [0, -1, 0], 0.6), crease(c(7, 123, 16), c(29, 123, 14), 2.4, 1.7, [0, -1, 0], 0.4), crease(c(6, 126, -15), c(26, 138, -16), 2.4, 2, [0, -1, 0], 0.5), crease(c(9, 116, -14), c(27, 122, -14), 2.4, 1.5, [0, -1, 0]),
    // Along the thigh.
    crease(c(14, 118, 17), c(27, 98, 16), 2.6, 1.4, [1, 0, 0]), crease(c(31, 126, 4), c(35, 98, 6), 2.8, 1.5, [0, 0, 1], 0.4),
    ...(short ? [] : [
      // Knee: a bow above, bows below and the folds of the hollow behind.
      crease(kn(-12, 15, 8), kn(10, 9, 13), 2.2, 1.8, [0, 1, 0], 0.4), crease(kn(-10, -9, 11), kn(11, -13, 10), 2.2, 2.3, [0, -1, 0], 0.6), crease(kn(-11, -18, 9), kn(8, -25, 11), 2.3, 1.9, [0, -1, 0], 0.5), crease(kn(12, 8, 3), kn(11, -18, 3), 2.4, 1.5, [0, 0, -1], 0.4), crease(kn(-10, -30, 7), kn(5, -38, 9), 2.3, 1.4, [0, -1, 0]),
      crease(kn(-11, 5, -12), kn(10, 2, -13), 1.9, 2.4, [0, 1, 0], 0.6), crease(kn(-10, -5, -12), kn(10, -8, -12), 1.9, 2.3, [0, -1, 0], 0.5), crease(kn(-9, 15, -13), kn(9, 11, -15), 2.2, 1.8, [0, 1, 0], 0.4),
      // Extra length gathered over the shoe.
      crease(an(-12, 22, 8), an(10, 17, 12), 2, 2.5, [0, -1, 0], 0.6), crease(an(-9, 14, 12), an(12, 11, 7), 1.7, 2.2, [0, -1, 0], 0.5), crease(an(-10, 28, -8), an(10, 23, -11), 2.1, 2.1, [0, -1, 0], 0.5), crease(an(-12, 16, -5), an(7, 12, -12), 1.8, 2, [0, -1, 0], 0.4), crease(an(-11, 34, 7), an(8, 29, 10), 2.3, 1.6, [0, -1, 0]),
    ]),
  ]
  const uneven = short ? [] : [crease([K[0] - 11, K[1] + 35, 15], [K[0] + 11, K[1] + 24, 16], 2.6, 1.7, [0, -1, 0], 0.5), crease([-K[0] - 12, K[1] + 24, 13], [-K[0] + 10, K[1] + 36, 16], 2.6, 1.7, [0, -1, 0], 0.5)]
  const pocket = p => Math.hypot(Math.abs(p[0]) / w - 29, p[1] - 158) - 14, stop = mid(H, K, to), down = norm(sub(K, H)), hemFar = p => dot(sub(flat(p), stop), down)
  const f = (p, extra) => {
    const m = flat(p)
    let d = join(egg([p[0] / w, p[1], p[2]], [0, 148, 0], [26, 19, 17.5]), egg(m, [11 * w, 141, -8], [13.5, 14, 13]), 8), leg
    if (short) { leg = cone(m, add(H, [1, -4, 0]), add(stop, [1, 0, 0]), 18.6 * g, 18.8 * g); leg = join(leg, egg(m, mid(H, K, 0.42), [17.4 * g, 27, 18.4 * g]), 7); leg = cut(leg, hemFar(p), 1.2) } else {
      leg = join(cone(m, add(H, [1, -4, 0]), K, 18.6 * g, 13 * g), cone(m, K, add(A, [0, 6, 0]), 13 * g, 12), 5)
      leg = join(leg, egg(m, mid(H, K, 0.42), [16.6 * g, 27, 17.6 * g]), 7)
      leg = join(leg, egg(m, add(mid(K, A, 0.3), [0, 0, -4]), [12.6 * g, 19, 12.8 * g]), 7)
      // Joggers puff out over a tight cuff.
      if (end === 'jogger') { leg = join(leg, egg(m, an(0, 21, 0), [14, 12, 14]), 6); leg += 3.6 * step(12, 8, p[1] - A[1]) }
    }
    d = join(d, leg, 7)
    d += sum(both, m) + sum(uneven, p)
    d -= 0.7 * step(waist - 7, waist - 5, p[1])
    // Raised seams: pockets and fly.
    d -= 0.35 * Math.exp(-((pocket(p) / 0.8) ** 2)) * (p[2] > 0 ? 1 : 0)
    if (short) d -= 0.4 * step(-4.4, -3.6, hemFar(p)) * (p[1] < 130 ? 1 : 0)
    if (extra) d -= extra(p)
    d = cut(d, p[1] - waist, 1); return short ? d : cut(d, an(0, end === 'boot' ? 34 : 5.5, 0)[1] - p[1], 1.2)
  }
  const side = p => { const m = flat(p), t = p[1] > K[1] ? mid(H, K, clamp((H[1] - p[1]) / (H[1] - K[1]))) : mid(K, A, clamp((K[1] - p[1]) / (K[1] - A[1]))); return p[1] > 150 || m[0] < t[0] ? 9 : m[2] - t[2] + 1 }
  const x = A[0] + 22 * g
  return {
    f, box: [[-x, short ? 72 : 4, -32 * g], [x, waist + 2, 36 * g]], hemFar, side, pocket,
    seams: color => [strip(pocket, 0.42, color, p => p[2] > 4 && p[1] > 143), strip(p => p[0] - 1.5, 0.42, color, p => p[2] > 5 && p[1] > 136), strip(p => Math.hypot(p[0] - 1.5, (p[1] - 143) * 0.62) - 5, 0.38, color, p => p[2] > 5 && p[1] > 134 && p[0] > 1.5), strip(side, 0.42, color, p => p[1] < 150)],
    ink: color => [...pen(both, color, true), ...pen(uneven, color, false)],
  }
}

// ---- Skin of arms and legs ----
export function armsOf(b, { from = 0.2, line = 0 } = {}) {
  const { L } = b, a = b.arm, S = L.shoulder, E = L.elbow, W = L.wrist, u = t => mid(S, E, t), w = t => mid(E, W, t), wrist = lerp(6.8, 8.2, clamp((a - 1) / 0.35))
  const folds = line ? [crease(add(E, [-7 * a, 1, 5 * a]), add(E, [5 * a, -1, 9 * a]), 1.3, 1, [0, 1, 0], line), crease(add(u(0.34), [-5 * a, 0, 9 * a]), add(u(0.82), [-6 * a, 0, 6 * a]), 1.7, 0.9, [1, 0, 0], line), crease(add(w(0.15), [7 * a, 0, -4]), add(w(0.6), [6 * a, 2, 0]), 1.6, 0.9, [0, 1, 0], line)] : []
  const f = p => {
    const m = flat(p)
    let d = cone(m, w(0.1), w(0.55), 8.7 * a, 8.6 * a)
    d = join(d, cone(m, w(0.5), w(1.02), 8.5 * a, wrist), 5)
    d = join(d, egg(m, add(w(0.26), [1.6 * a, 1.5, -1]), [9.7 * a, 9.8 * a, 12.4 * a]), 5)
    if (from < 1) {
      d = join(d, cone(m, u(from), E, 9.4 * a, 8.5 * a), 4)
      d = join(d, egg(m, add(u(0.52), [-1, 0, 3.4 * a]), [8.8 * a, 13.5, 9.6 * a]), 4); d = join(d, egg(m, add(u(0.45), [1.5, 0, -3.6 * a]), [8.6 * a, 14.5, 8.8 * a]), 4)
    }
    return d + sum(folds, m)
  }
  const x = b.reach
  return { f, folds, ink: color => pen(folds, color, true), box: [[-x, 158, -20 * a], [x, 232, 58]] }
}
/** A band round the forearm, `at` along it. */
export const cuffOf = (b, at, tall, r, side = 0) => p => { const { L } = b, m = flat(p), dir = norm(sub(L.wrist, L.elbow)), h = dot(sub(m, mid(L.elbow, L.wrist, at)), dir); return side && p[0] * side < 0 ? 9 : cut(along(m, mid(L.elbow, L.wrist, at - 0.5), mid(L.elbow, L.wrist, at + 0.5)).far - r, Math.abs(h) - tall, 1.4) }
export function bareLegsOf(b, line = 0.4) {
  const { L } = b, g = b.leg, H = L.hip, K = L.knee, A = L.ankle, k = (x, y, z) => add(K, [x * g, y, z * g])
  const folds = [crease(k(-6, 9, 9), k(-3, -8, 11), 1.5, 1, [1, 0, 0], line), crease(k(7, 6, 9), k(4, -8, 11), 1.5, 1, [-1, 0, 0], line), crease(k(7, -14, 4), k(4, -42, 5), 1.9, 1, [0, 0, -1], line), crease(k(-8, -16, 1), k(-5, -36, 2), 1.9, 0.9, [0, 0, -1])]
  const f = p => {
    const m = flat(p)
    let d = join(cone(m, mid(H, K, 0.45), K, 14.6 * g, 10.6 * g), cone(m, K, mid(K, A, 0.5), 10 * g, 8.6 * g), 5)
    d = join(d, cone(m, mid(K, A, 0.45), add(A, [0, -4, 0]), 8.4 * g, 6.6), 6)
    d = join(d, egg(m, k(0, 1, 4.6), [7.4 * g, 8, 7 * g]), 4)
    d = join(d, egg(m, add(mid(K, A, 0.3), [0.6, 0, -4.6 * g]), [10.4 * g, 18, 9.6 * g]), 6)
    return d + sum(folds, m)
  }
  const x = A[0] + 18 * g; return { f, folds, ink: color => pen(folds, color, true), box: [[-x, 2, -26], [x, 114, 34]] }
}

// ---- Hands, shoes and head, ready to be listed ----
export const hands = (b, color, only = ['L', 'R'], size = b.hand) => only.flatMap(s => [[true, 'fist'], [false, 'open']].map(([closed, bone]) => { const h = handOf(closed, size), k = size / 1.26; return { name: bone + s, f: s === 'L' ? h : p => h([-p[0], p[1], p[2]]), hand: s, box: [[-25 * k, -52 * k, -18 * k], [25 * k, 9 * k, 29 * k]], h: 1.6 * k, rig: bone + s, mat: 'skin', color, paint: [] } }))
export const shoes = (b, { upper, laces, sole, paint = [], mat = 'leather', high = 0 }) => ['L', 'R'].flatMap(s => {
  const shoe = shoeOf(), top = high ? p => join(shoe.upper(p), cut(cone(p, [0, -2, -3], [0, high + 6, -2.4], 9.6, 10.6), p[1] - high, 1.4), 4) : shoe.upper
  return [['upper', upper, 2], ...(laces ? [['laces', laces, 1.2]] : []), ['sole', sole, 1.8]].map(([k, color, h]) => ({ name: k + s, f: k === 'upper' ? top : shoe[k], at: b.J[s].ankle, box: [[-15, -14, -20], [15, 14 + high, 39]], h, rig: 'foot' + s, mat, color, paint: k === 'upper' ? paint : [] }))
})
/** `under` is what grows on the skin itself: shaved sides, a buzz cut. */
export const headPart = (b, color, paint = [], shape = d => d) => ({ name: 'head', f: p => shape(join(b.face(p), b.neck(p), 6), p), at: b.J.neck, box: [[-32, -18, -36], [32, 72, 39]], h: 1.9, rig: 'head', mat: 'skin', color, face: b.big, paint })
/** Anything worn on the head, written in the measures of a plain one. */
export const onHead = (b, name, f, color, box, { h = 1.7, mat = 'hair', paint = [] } = {}) => ({ name, f: b.onHead(f), at: b.J.neck, box: box.map(c => c.map(v => v * b.big)), h, rig: 'head', mat, color, paint: paint.map(([line, c, m, edges]) => [p => line(p.map(v => v / b.big)), c, m, edges?.map(e => p => e(p.map(v => v / b.big)))]) })
export const ears = p => { const m = flat(p); return egg([m[0] + (p[2] + 4) * 0.25, p[1], p[2]], [22.4, 27, -4], [3.6, 8.6, 5.4]) }

// ---- Hair ----
/** Above 0 there is hair: `front` is the height at the forehead, `side` that of the shaved part, `back` where it ends behind. */
export const hairLine = ({ front = 47.6, side = 37, back = 24, ear = 24, corner = 12 } = {}) => p => {
  const x = Math.abs(p[0]), z = p[2], s = lerp(side, ear, step(9, 3, z)) - (z < -9 ? step(-9, -20, z) * (ear - back + 12) : 0)
  return Math.max(p[1] - front + Math.max(0, x - corner) ** 2 * 0.012, Math.min(p[1] - s - (z > 1 ? (z - 1) * 0.6 : 0), 9 - Math.max(0, p[1] - 40) * 0.2 - z))
}
/** The hair that lies on the skull, thin where it begins. */
export const capOf = (b, line, grow = 2.4) => p => { const l = line(p); return cut(b.scalp(p, 0.5 + grow * step(-0.5, 7, l)), -l, 0.8) }
/**
 * Locks of hair that follow the skull: from a height (90 is the crown) down to another, at an angle round it
 * (0 is the forehead), turning on the way and lifting off at the point.
 */
export const lock = (turn, from, to, { thick = 5, twist = 0, lift = 3, long = 1, grow = 0.5 } = {}) => {
  const at = (t, out) => { const a = (turn + twist * t) * Math.PI / 180, e = lerp(from, to, t) * Math.PI / 180, up = Math.sin(e), side = Math.cos(e); return [Math.sin(a) * side * (21.2 + out), (37.5 + up * 20.5) * long + up * out, -3 + Math.cos(a) * side * (25.2 + out)] }
  const line = [0, 0.38, 0.72, 1].map(t => at(t, grow + lift * t * t)), size = [0.7, 1, 0.78, 0.1].map(v => v * thick), middle = mid(line[0], line[3], 0.5)
  return { line, size, middle, far: Math.max(...line.map(p => Math.hypot(...sub(p, middle)))) + thick + 8 }
}
export const locks = (list, k = 0.8) => p => { let d = 1e9; for (const { line, size, middle, far } of list) { if (Math.abs(p[0] - middle[0]) + Math.abs(p[1] - middle[1]) + Math.abs(p[2] - middle[2]) > far * 1.7) continue; let one = 1e9; for (let i = 0; i < 3; i++) one = join(one, cone(p, line[i], line[i + 1], size[i], size[i + 1]), 0.6); d = join(d, one, k) } return d }
/** Ruffled hair: a layer that covers the head and a shorter one on top, standing up. `low` says where each lock ends. */
export const ruffled = (seed, b, { low, count = 19, thick = 6, lift = 4, crown = 9, stand = 9, twist = 26 }) => {
  const r = dice(seed), all = [], long = b.long, way = () => (r() - 0.5) * 2
  for (let i = 0; i < count; i++) { const turn = (i + 0.5) / count * 360 - 180; all.push(lock(turn - twist * 0.6, 84, low(turn) + way() * 4, { thick: thick * (0.9 + r() * 0.25), twist: twist * (0.6 + r() * 0.8), lift: lift + r() * 3, long })) }
  for (let i = 0; i < count * 0.7; i++) { const turn = (i + 0.2) / (count * 0.7) * 360 - 180; all.push(lock(turn, 80, lerp(low(turn), 60, 0.42) + way() * 6, { thick: thick * 0.95, twist: twist * (0.3 + r()), lift: lift + 3 + r() * 3, long, grow: 1.6 })) }
  for (let i = 0; i < crown; i++) all.push(lock(i / crown * 360 + way() * 12, 88, 52 + way() * 9, { thick: thick * 0.92, twist: twist * way(), lift: stand + r() * 3, long, grow: 2.4 }))
  return locks(all)
}
export const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
export { add, along, ball, box, clamp, cone, crease, cross, cut, dot, egg, join, lerp, mid, norm, step, sub, torus }
