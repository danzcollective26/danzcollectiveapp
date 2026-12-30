/**
 * TEKNO K.O. sculptor: bodies written as distance fields, so limbs, cloth and faces flow into each
 * other instead of being pieces put together. No dependencies; it runs offline and bakes a small file.
 */
export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = a => Math.hypot(a[0], a[1], a[2])
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const lerp = (a, b, t) => a + (b - a) * t
export const mirror = p => [-p[0], p[1], p[2]]

/** Smooth union and smooth cut, `k` wide. */
export const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }
export const cut = (a, b, k) => -join(-a, -b, k)

export const ball = (p, c, r) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r
export const egg = (p, c, r) => {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2)
  return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1
}
/** Where `p` falls along a segment, 0 to 1, and how far from it. */
export const along = (p, a, b) => { const d = sub(b, a), v = sub(p, a), t = clamp(dot(v, d) / dot(d, d)); return { t, far: len(add(v, d, -t)) } }
export const cone = (p, a, b, ra, rb) => { const { t, far } = along(p, a, b); return far - lerp(ra, rb, t) }
/** Rounded box in its own axes: `m` is [x axis, y axis, z axis]. */
export const box = (p, c, half, round, m) => {
  let q = sub(p, c); if (m) q = [dot(q, m[0]), dot(q, m[1]), dot(q, m[2])]
  const x = Math.abs(q[0]) - half[0] + round, y = Math.abs(q[1]) - half[1] + round, z = Math.abs(q[2]) - half[2] + round
  return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - round
}
export const torus = (p, c, axis, R, r) => { const v = sub(p, c), h = dot(v, axis); return Math.hypot(Math.sqrt(Math.max(0, dot(v, v) - h * h)) - R, h) - r }

/**
 * A crease: a groove from a to b that fades at both ends, with a soft ridge beside it. `.ink` is the
 * pen line along its bottom, as two signed edges to split the surface at, and `.inked` says what lies in it.
 */
export const crease = (a, b, wide, deep, ridge = [0, -1, 0], pen = 0) => {
  const way = norm(sub(b, a)), side = norm(add(ridge, way, -dot(ridge, way))), centre = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], reachOf = len(sub(b, a)) / 2 + wide * 4
  const away = p => Math.abs(p[0] - centre[0]) > reachOf || Math.abs(p[1] - centre[1]) > reachOf || Math.abs(p[2] - centre[2]) > reachOf
  const f = p => {
    if (away(p)) return 0
    const g = along(p, a, b), r = along(add(p, side, -wide * 1.7), a, b), fade = Math.sqrt(Math.max(0, Math.sin(Math.PI * clamp(g.t * 0.94 + 0.03))))
    return deep * fade * (Math.exp(-((g.far / wide) ** 2)) - 0.8 * Math.exp(-((r.far / (wide * 1.25)) ** 2)))
  }
  // Thick where the fold starts, a point where it ends.
  const thick = p => { const t = clamp(dot(sub(p, a), way) / len(sub(b, a))); return pen * Math.sin(Math.PI * Math.sqrt(t)) - 0.04 }, off = p => dot(sub(p, a), side)
  f.ink = pen ? [p => away(p) || along(p, a, b).far > 4 ? 9 : off(p) + thick(p), p => away(p) || along(p, a, b).far > 4 ? 9 : off(p) - thick(p)] : []
  f.inked = p => pen > 0 && !away(p) && along(p, a, b).far < 4 && Math.abs(off(p)) < thick(p)
  return f
}

const H = 0.05
export const slope = (f, p) => norm([f([p[0] + H, p[1], p[2]]) - f([p[0] - H, p[1], p[2]]), f([p[0], p[1] + H, p[2]]) - f([p[0], p[1] - H, p[2]]), f([p[0], p[1], p[2] + H]) - f([p[0], p[1], p[2] - H])])

/** Surface of `f` inside a box, as evenly spaced triangles of about `h` (surface nets). */
export function skinOf(f, [lo, hi], h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), v = new Float32Array(n[0] * n[1] * n[2]).fill(NaN)
  // Coarse look first: blocks far from the surface are not measured point by point.
  const B = 4
  for (let k0 = 0; k0 < n[2]; k0 += B) for (let j0 = 0; j0 < n[1]; j0 += B) for (let i0 = 0; i0 < n[0]; i0 += B) {
    const c = f([lo[0] + (i0 + B / 2) * h, lo[1] + (j0 + B / 2) * h, lo[2] + (k0 + B / 2) * h]), skip = Math.abs(c) > h * B * 2.2
    for (let k = k0; k < Math.min(n[2], k0 + B); k++) for (let j = j0; j < Math.min(n[1], j0 + B); j++) for (let i = i0; i < Math.min(n[0], i0 + B); i++) v[at(i, j, k)] = skip ? c : f([lo[0] + i * h, lo[1] + j * h, lo[2] + k * h])
  }
  const points = [], tris = [], cell = new Int32Array(v.length).fill(-1)
  const CORNERS = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = CORNERS.map(o => v[at(i + o[0], j + o[1], k + o[2])]); let inside = 0; for (const x of c) if (x < 0) inside++
    if (inside === 0 || inside === 8) continue
    let x = 0, y = 0, z = 0, m = 0
    for (const [a, b] of EDGES) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]), A = CORNERS[a], C = CORNERS[b]; x += lerp(A[0], C[0], t); y += lerp(A[1], C[1], t); z += lerp(A[2], C[2], t); m++ }
    let p = [lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h]
    // Slide it onto the real surface.
    for (let s = 0; s < 3; s++) p = add(p, slope(f, p), -clamp(f(p), -h / 2, h / 2))
    cell[at(i, j, k)] = points.length; points.push(p)
  }
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) [b, d] = [d, b]
    // The shorter diagonal keeps creases clean.
    if (len(sub(points[a], points[c])) <= len(sub(points[b], points[d]))) tris.push([a, b, c], [a, c, d]); else tris.push([b, c, d], [b, d, a])
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const s = v[at(i, j, k)] < 0
    if (s !== v[at(i + 1, j, k)] < 0) quad(cell[at(i, j, k)], cell[at(i, j - 1, k)], cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], s)
    if (s !== v[at(i, j + 1, k)] < 0) quad(cell[at(i, j, k)], cell[at(i, j, k - 1)], cell[at(i - 1, j, k - 1)], cell[at(i - 1, j, k)], s)
    if (s !== v[at(i, j, k + 1)] < 0) quad(cell[at(i, j, k)], cell[at(i - 1, j, k)], cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], s)
  }
  // Every triangle looks outwards.
  for (const t of tris) { const [a, b, c] = t.map(i => points[i]), g = slope(f, [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]); if (dot(cross(sub(b, a), sub(c, a)), g) < 0) t.reverse() }
  return { points, tris }
}

/** Splits the triangles along `line` = 0, so a colour can change there with a clean edge at any size. */
export function split(mesh, line, f) {
  const { points } = mesh, v = points.map(p => { const x = line(p); return Math.abs(x) < 0.04 ? 0 : x }), made = new Map(), out = []
  const between = (a, b) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`; let i = made.get(key)
    if (i === undefined) {
      let lo = points[a], hi = points[b], va = v[a]
      for (let s = 0; s < 12; s++) { const m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], x = line(m); if (x < 0 === va < 0) lo = m; else hi = m }
      const p = lo; i = points.length; points.push(add(p, slope(f, p), -clamp(f(p), -0.6, 0.6))); v.push(0); made.set(key, i)
    }
    return i
  }
  for (const t of mesh.tris) {
    // 9 or more: the line does not exist there. Only a side between two points that know it is split.
    const lost = t.findIndex(i => Math.abs(v[i]) >= 9)
    if (lost >= 0) { const [o, a, b] = [t[lost], t[(lost + 1) % 3], t[(lost + 2) % 3]]; if (Math.abs(v[a]) < 9 && Math.abs(v[b]) < 9 && v[a] * v[b] < 0) { const m = between(a, b); out.push([o, a, m], [o, m, b]) } else out.push(t); continue }
    const s = t.map(i => Math.sign(v[i])), pos = s.filter(x => x > 0).length, neg = s.filter(x => x < 0).length
    if (!pos || !neg) { out.push(t); continue }
    if (pos + neg === 2) { const z = s.indexOf(0), [a, b, c] = [t[z], t[(z + 1) % 3], t[(z + 2) % 3]], m = between(b, c); out.push([a, b, m], [a, m, c]); continue }
    const lone = s.indexOf(pos === 1 ? 1 : -1), [a, b, c] = [t[lone], t[(lone + 1) % 3], t[(lone + 2) % 3]], ab = between(a, b), ac = between(a, c)
    out.push([a, ab, ac], [ab, b, c], [ab, c, ac])
  }
  mesh.tris = out; return mesh
}
