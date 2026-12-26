/**
 * Shapes made from numbers, without three.js, so the light can be baked in a worker. Every shape keeps
 * its colour and how it answers to light; big shapes also cast shadow through their bounding box.
 */
export type V3 = readonly [number, number, number]
export type Finish = {
  /** Corner radius of a box. */
  r?: number
  rx?: number; ry?: number; rz?: number
  /** 0 matt … 1 polished: how much it reflects the lamps. */
  gloss?: number
  /** 0 … 1: gives its own light. */
  glow?: number
  /** Beats with the music (screens, speakers, neon). */
  pulse?: number
  /** Leave it out of the shadows. */
  ghost?: boolean
  /** Longest side of a face without a vertex: smaller shows softer shadows. */
  cell?: number
  sides?: number
}
/** min x, y, z, max x, y, z of something that blocks light; `part` is who it belongs to. */
export type Blocker = { box: Float32Array; part: number }
export type Halo = { p: V3; size: number; color: string; pulse: number; sy?: number }

export function rgb(hex: string): V3 {
  const n = parseInt(hex.slice(1), 16), lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  return [lin(n >> 16 & 255), lin(n >> 8 & 255), lin(n & 255)]
}

export class Sculpt {
  pos: number[] = []; nor: number[] = []; col: number[] = []; mat: number[] = []; own: number[] = []; index: number[] = []
  blockers: Blocker[] = []; halos: Halo[] = []
  private part = 0
  /** Where the next pieces go: position and turn of a whole piece of furniture. */
  private at: V3 = [0, 0, 0]; private turn = 0; private size = 1

  /** Everything built inside `make` is placed as one object. */
  group(x: number, y: number, z: number, ry: number, make: () => void, size = 1) {
    const { at, turn, size: before } = this
    const [gx, gy, gz] = this.spot(x, y, z)
    this.at = [gx, gy, gz]; this.turn = turn + ry; this.size = before * size
    make()
    this.at = at; this.turn = turn; this.size = before
    return this
  }
  private spot(x: number, y: number, z: number): V3 {
    const c = Math.cos(this.turn), s = Math.sin(this.turn), k = this.size
    return [this.at[0] + (x * c + z * s) * k, this.at[1] + y * k, this.at[2] + (z * c - x * s) * k]
  }
  /** Adds loose vertices centred on the origin, turned by the finish and moved to x, y, z. */
  private place(p: number[], n: number[], index: number[], color: string | number[], x: number, y: number, z: number, f: Finish, blocks: number) {
    const id = ++this.part, first = this.pos.length / 3, count = p.length / 3
    const cx = Math.cos(f.rx ?? 0), sx = Math.sin(f.rx ?? 0), cy = Math.cos(f.ry ?? 0), sy = Math.sin(f.ry ?? 0), cz = Math.cos(f.rz ?? 0), sz = Math.sin(f.rz ?? 0)
    const gc = Math.cos(this.turn), gs = Math.sin(this.turn), one = typeof color === 'string' ? rgb(color) : null
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
    const rotate = (a: number, b: number, c: number): V3 => {
      const x1 = a * cz - b * sz, y1 = a * sz + b * cz
      const y2 = y1 * cx - c * sx, z2 = y1 * sx + c * cx
      return [x1 * cy + z2 * sy, y2, z2 * cy - x1 * sy]
    }
    for (let i = 0; i < count; i++) {
      const [a, b, c] = rotate(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), [q, r, s] = this.spot(a + x, b + y, c + z)
      const [d, e, g] = rotate(n[i * 3], n[i * 3 + 1], n[i * 3 + 2])
      this.pos.push(q, r, s); this.nor.push(d * gc + g * gs, e, g * gc - d * gs)
      if (one) this.col.push(...one); else this.col.push((color as number[])[i * 3], (color as number[])[i * 3 + 1], (color as number[])[i * 3 + 2])
      this.mat.push(f.gloss ?? 0.12, f.glow ?? 0, f.pulse ?? 0); this.own.push(id)
      if (q < lo[0]) lo[0] = q; if (r < lo[1]) lo[1] = r; if (s < lo[2]) lo[2] = s
      if (q > hi[0]) hi[0] = q; if (r > hi[1]) hi[1] = r; if (s > hi[2]) hi[2] = s
    }
    for (const i of index) this.index.push(first + i)
    if (blocks > 0 && !f.ghost && !f.glow) {
      const box = new Float32Array(6)
      for (let a = 0; a < 3; a++) { const mid = (lo[a] + hi[a]) / 2, half = (hi[a] - lo[a]) / 2 * blocks; box[a] = mid - half; box[a + 3] = mid + half }
      if (Math.max(box[3] - box[0], box[4] - box[1], box[5] - box[2]) > 0.07) this.blockers.push({ box, part: id })
    }
    return this
  }
  /** Rounded box standing on y. */
  box(color: string, w: number, h: number, d: number, x = 0, y = 0, z = 0, f: Finish = {}) {
    const half = [w / 2, h / 2, d / 2], small = Math.min(...half), r = Math.min(f.r ?? 0.03, small * 0.98), cell = f.cell ?? 0.5
    const p: number[] = [], n: number[] = [], index: number[] = []
    const lines = half.map(a => {
      if (r < 0.006) { const steps = Math.max(1, Math.ceil(2 * a / cell)); return Array.from({ length: steps + 1 }, (_, i) => -a + 2 * a * i / steps) }
      const inner = a - r, steps = Math.max(1, Math.ceil(2 * inner / cell)), arc = r > 0.05 ? [0, 0.4, 0.72] : r > 0.018 ? [0, 0.58] : [0]
      return [...arc.map(t => -a + r * t), ...Array.from({ length: steps + 1 }, (_, i) => -inner + 2 * inner * i / steps), ...arc.map(t => a - r * t).reverse()]
    })
    for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
      const u = (axis + 1) % 3, v = (axis + 2) % 3, us = lines[u], vs = lines[v], first = p.length / 3
      for (const b of vs) for (const a of us) {
        const q = [0, 0, 0]; q[axis] = side * half[axis]; q[u] = a; q[v] = b
        if (r < 0.006) { p.push(...q); n.push(axis === 0 ? side : 0, axis === 1 ? side : 0, axis === 2 ? side : 0); continue }
        const c = q.map((t, i) => Math.max(-half[i] + r, Math.min(half[i] - r, t))), e = q.map((t, i) => t - c[i]), len = Math.hypot(...e) || 1
        for (let i = 0; i < 3; i++) { p.push(c[i] + e[i] / len * r); n.push(e[i] / len) }
      }
      const row = us.length
      for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < row - 1; i++) {
        const a = first + j * row + i, b = a + 1, c = a + row, e = c + 1
        if (side > 0) index.push(a, b, e, a, e, c); else index.push(a, e, b, a, c, e)
      }
    }
    return this.place(p, n, index, color, x, y + h / 2, z, f, 0.94)
  }
  /** Turned shape: [radius, height] pairs from bottom to top. A repeated point makes a sharp edge. */
  lathe(color: string, profile: readonly (readonly [number, number])[], x = 0, y = 0, z = 0, f: Finish = {}, blocks = 0.76) {
    const sides = f.sides ?? 18, p: number[] = [], n: number[] = [], index: number[] = []
    for (let s = 0; s < profile.length - 1; s++) {
      const [r0, y0] = profile[s], [r1, y1] = profile[s + 1], len = Math.hypot(r1 - r0, y1 - y0)
      if (len < 1e-6) continue
      const smooth = (i: number, step: number) => {
        const a = profile[i + step], b = profile[i]
        if (!a || Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) return null
        const dy = (a[1] - b[1]) * step, dr = (a[0] - b[0]) * step, l = Math.hypot(dy, dr); return [dy / l, -dr / l]
      }
      const own = [(y1 - y0) / len, -(r1 - r0) / len]
      const blend = (other: number[] | null) => { if (!other || other[0] * own[0] + other[1] * own[1] < 0.5) return own; const a = own[0] + other[0], b = own[1] + other[1], l = Math.hypot(a, b); return [a / l, b / l] }
      const n0 = blend(smooth(s, -1)), n1 = blend(smooth(s + 1, 1)), first = p.length / 3
      for (let i = 0; i <= sides; i++) {
        const a = i / sides * Math.PI * 2, c = Math.cos(a), q = Math.sin(a)
        p.push(r0 * c, y0, r0 * q, r1 * c, y1, r1 * q); n.push(n0[0] * c, n0[1], n0[0] * q, n1[0] * c, n1[1], n1[0] * q)
      }
      for (let i = 0; i < sides; i++) { const a = first + i * 2; if (r1 > 1e-5) index.push(a, a + 1, a + 3); if (r0 > 1e-5) index.push(a, a + 3, a + 2) }
    }
    return this.place(p, n, index, color, x, y, z, f, blocks)
  }
  /** Cylinder standing on y with softened edges; `top` is the upper radius. */
  tube(color: string, r: number, h: number, x = 0, y = 0, z = 0, f: Finish = {}, top = r) {
    const e = Math.min(f.r ?? 0.015, h / 3, r / 3, Math.max(top, 0.001) / 3)
    const base = h / 2
    return this.lathe(color, [[0, -base], [r - e, -base], [r, -base + e], [top, base - e], [top - e, base], [0, base]], x, y + base, z, { sides: r < 0.04 ? 8 : r < 0.12 ? 12 : 20, ...f })
  }
  /** Ball centred on x, y, z; the last three numbers stretch it. */
  ball(color: string, r: number, x = 0, y = 0, z = 0, f: Finish = {}, sx = 1, sy = 1, sz = 1) {
    const sides = f.sides ?? (r < 0.05 ? 8 : r < 0.15 ? 12 : 20), rows = Math.max(5, Math.round(sides * 0.6)), p: number[] = [], n: number[] = [], index: number[] = []
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) {
      const b = j / rows * Math.PI, a = i / sides * Math.PI * 2, nx = Math.sin(b) * Math.cos(a), ny = Math.cos(b), nz = Math.sin(b) * Math.sin(a), l = Math.hypot(nx / sx, ny / sy, nz / sz)
      p.push(nx * r * sx, ny * r * sy, nz * r * sz); n.push(nx / sx / l, ny / sy / l, nz / sz / l)
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) { const a = j * (sides + 1) + i, b = a + sides + 1; if (j > 0) index.push(a, a + 1, b + 1); if (j < rows - 1) index.push(a, b + 1, b) }
    return this.place(p, n, index, color, x, y, z, f, 0.7)
  }
  /** Ring lying flat (turn it with rx). `arc` below 1 leaves it open. */
  ring(color: string, r: number, thick: number, x = 0, y = 0, z = 0, f: Finish = {}, arc = 1) {
    const sides = f.sides ?? 22, tube = 7, p: number[] = [], n: number[] = [], index: number[] = []
    for (let i = 0; i <= sides; i++) for (let j = 0; j <= tube; j++) {
      const a = i / sides * Math.PI * 2 * arc, b = j / tube * Math.PI * 2, nx = Math.cos(b) * Math.cos(a), ny = Math.sin(b), nz = Math.cos(b) * Math.sin(a)
      p.push(Math.cos(a) * r + nx * thick, ny * thick, Math.sin(a) * r + nz * thick); n.push(nx, ny, nz)
    }
    for (let i = 0; i < sides; i++) for (let j = 0; j < tube; j++) { const a = i * (tube + 1) + j, b = a + tube + 1; index.push(a, a + 1, b + 1, a, b + 1, b) }
    return this.place(p, n, index, color, x, y, z, f, 0)
  }
  /** Straight rod between two points. */
  rod(color: string, r: number, a: V3, b: V3, f: Finish = {}) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d), rx = Math.acos(d[1] / len), ry = Math.atan2(d[0], d[2])
    return this.lathe(color, [[r, -len / 2], [r, len / 2]], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { sides: 6, ghost: true, ...f, rx, ry })
  }
  /** Hanging cable: a sagging run of short rods. */
  cable(color: string, r: number, a: V3, b: V3, sag: number, f: Finish = {}, parts = 8) {
    let last = a
    for (let i = 1; i <= parts; i++) { const t = i / parts, next: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; this.rod(color, r, last, next, f); last = next }
    return this
  }
  /**
   * Floor or wall as a grid of small tiles, each with the colour that `paint` gives to its centre, so
   * boards and joints need no texture and shadows fall softly on it. `u` × `v` must point to the viewer.
   */
  sheet(paint: (a: number, b: number) => string | null, from: V3, u: V3, v: V3, nu: number, nv: number, f: Finish = {}) {
    const n0 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n0), lu = Math.hypot(...u), lv = Math.hypot(...v)
    const p: number[] = [], n: number[] = [], index: number[] = [], colors: number[] = []
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const hex = paint((i + 0.5) / nu * lu, (j + 0.5) / nv * lv); if (!hex) continue
      const c = rgb(hex), first = p.length / 3
      for (const [di, dj] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const s = (i + di) / nu, t = (j + dj) / nv
        for (let a = 0; a < 3; a++) p.push(from[a] + u[a] * s + v[a] * t)
        n.push(n0[0] / len, n0[1] / len, n0[2] / len); colors.push(...c)
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    }
    return this.place(p, n, index, colors, 0, 0, 0, f, 0)
  }
  halo(color: string, size: number, x: number, y: number, z: number, pulse = 0, sy = 1) { this.halos.push({ p: this.spot(x, y, z), size: size * this.size, color, pulse, sy }); return this }
  /** An invisible thing that only blocks light. */
  block(w: number, h: number, d: number, x: number, y: number, z: number) { this.blockers.push({ box: new Float32Array([x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2]), part: 0 }); return this }
}

/** Same number always: rooms look the same every time they are built. */
export function dice(seed: number) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export function mix(a: string, b: string, t: number) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), at = (s: number) => Math.round((x >> s & 255) + ((y >> s & 255) - (x >> s & 255)) * t)
  return `#${(at(16) << 16 | at(8) << 8 | at(0)).toString(16).padStart(6, '0')}`
}
