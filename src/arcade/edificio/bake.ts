/**
 * Light of a room, worked out once and stored in its vertices: lamps with soft shadows, the dark of the
 * corners and three party spots that stay apart so the DROP can paint them live. The phone then draws
 * the room for the price of a flat colour.
 */
import { rgb, type Sculpt, type V3 } from './sculpt.ts'

export type Lamp = { p: V3; color: string; power: number; /** Size of the lamp: bigger, softer shadow. */ soft?: number }
export type Mood = { lamps: readonly Lamp[]; /** Light from above and bounced from below. */ sky: string; ground: string; fill: number; spots?: readonly V3[]; /** Open to the street: nearby lamps count less. */ open?: boolean }
export type Baked = {
  position: Float32Array; normal: Int8Array; albedo: Uint8Array; finish: Uint8Array; light: Uint16Array; party: Uint8Array; index: Uint32Array
  halos: { p: V3; size: number; color: string; pulse: number; sy?: number }[]
}
/** Brightest light that fits in the stored number. */
export const LIGHT_MAX = 8
export const SPOTS: readonly V3[] = [[-1.55, 2.45, -0.9], [0.1, 2.45, -1.9], [1.7, 2.45, -0.9]]

const AROUND: V3[] = Array.from({ length: 14 }, (_, i) => { const y = 0.12 + 0.88 * (i + 0.5) / 14, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r] })
const JITTER: V3[] = [[0, 0, 0], [1, 0.2, 0.3], [-0.8, -0.3, 0.6], [0.2, 0.4, -1], [-0.5, 0.5, -0.5], [0.6, -0.5, 0.8]]
const NEAR = 1.15
const MOON: V3 = [0.62, 0.5, 0.92]

export function bake(s: Sculpt, mood: Mood): Baked {
  const count = s.pos.length / 3, out: Baked = {
    position: new Float32Array(s.pos), normal: new Int8Array(count * 4), albedo: new Uint8Array(count * 4), finish: new Uint8Array(count * 4),
    light: new Uint16Array(count * 4), party: new Uint8Array(count * 4), index: new Uint32Array(s.index), halos: s.halos,
  }
  const boxes = s.blockers, flat = new Float32Array(boxes.length * 6), part = new Int32Array(boxes.length)
  boxes.forEach((b, i) => { flat.set(b.box, i * 6); part[i] = b.part })
  /** Is there something between a point and another `far` away? Things around the point itself do not count. */
  const blocked = (px: number, py: number, pz: number, dx: number, dy: number, dz: number, far: number, own: number, list: Int32Array, size: number) => {
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9)
    for (let k = 0; k < size; k++) {
      const b = list[k]; if (part[b] === own) continue
      const o = b * 6
      let a = (flat[o] - px) * ix, c = (flat[o + 3] - px) * ix, near = a < c ? a : c, end = a < c ? c : a
      a = (flat[o + 1] - py) * iy; c = (flat[o + 4] - py) * iy; let lo = a < c ? a : c, hi = a < c ? c : a; if (lo > near) near = lo; if (hi < end) end = hi
      if (near > end) continue
      a = (flat[o + 2] - pz) * iz; c = (flat[o + 5] - pz) * iz; lo = a < c ? a : c; hi = a < c ? c : a; if (lo > near) near = lo; if (hi < end) end = hi
      if (near <= end && near > 0 && near < far) return true
    }
    return false
  }
  const lamps = mood.lamps.map(l => ({ ...l, c: rgb(l.color).map(v => v * l.power) })), spots = mood.spots ?? SPOTS
  const sky = rgb(mood.sky).map(v => v * mood.fill), ground = rgb(mood.ground).map(v => v * mood.fill)
  const close = new Int32Array(boxes.length), every = Int32Array.from(boxes, (_, i) => i)
  const known = new Map<string, number>()
  for (let i = 0; i < count; i++) {
    const nx = s.nor[i * 3], ny = s.nor[i * 3 + 1], nz = s.nor[i * 3 + 2], own = s.own[i], glow = s.mat[i * 3 + 1]
    for (let a = 0; a < 3; a++) out.albedo[i * 4 + a] = Math.round(Math.sqrt(s.col[i * 3 + a]) * 255)
    out.normal.set([Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127), 0], i * 4)
    out.finish.set([Math.round(s.mat[i * 3] * 255), Math.round(glow * 255), Math.round(s.mat[i * 3 + 2] * 255), 0], i * 4)
    if (glow >= 1) { out.light.fill(65535, i * 4 + 3, i * 4 + 4); continue }
    const px = s.pos[i * 3] + nx * 0.012, py = s.pos[i * 3 + 1] + ny * 0.012, pz = s.pos[i * 3 + 2] + nz * 0.012
    // Tiles and boxes share corners: the same point facing the same way is worked out once.
    const key = `${Math.round(px * 400)},${Math.round(py * 400)},${Math.round(pz * 400)},${Math.round(nx * 20)},${Math.round(ny * 20)},${Math.round(nz * 20)}`, before = known.get(key)
    if (before !== undefined) { out.light.copyWithin(i * 4, before * 4, before * 4 + 4); out.party.copyWithin(i * 4, before * 4, before * 4 + 4); continue }
    known.set(key, i)
    // Corners: how much of the space around is free.
    let size = 0
    for (let b = 0; b < boxes.length; b++) { const o = b * 6; if (flat[o] < px + NEAR && flat[o + 3] > px - NEAR && flat[o + 1] < py + NEAR && flat[o + 4] > py - NEAR && flat[o + 2] < pz + NEAR && flat[o + 5] > pz - NEAR) close[size++] = b }
    let free = 0, weight = 0
    const tx = Math.abs(nx) > 0.7 ? 0 : 1, ty = tx ? 0 : 1, ax = ty * nz, ay = -tx * nz, az = tx * ny - ty * nx, al = Math.hypot(ax, ay, az) || 1
    const ux = ax / al, uy = ay / al, uz = az / al, vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux
    for (const [a, up, c] of AROUND) { weight += up; if (!size || !blocked(px, py, pz, ux * a + nx * up + vx * c, uy * a + ny * up + vy * c, uz * a + nz * up + vz * c, NEAR, own, close, size)) free += up }
    const open = 0.18 + 0.82 * free / weight, h = ny * 0.5 + 0.5
    const sum = [0, 1, 2].map(a => (ground[a] + (sky[a] - ground[a]) * h) * open)
    // Moon and street light on whatever looks out of the building.
    const out0 = nz > 0.2 && pz > -0.12 ? nz : nx < -0.5 && px < -2.4 ? 0.75 : 0
    if (out0 > 0) for (let a = 0; a < 3; a++) sum[a] += MOON[a] * out0 * open
    const reach = (lp: V3, soft: number, samples: number) => {
      const dx = lp[0] - px, dy = lp[1] - py, dz = lp[2] - pz, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2), facing = (dx * nx + dy * ny + dz * nz) / d
      if (facing <= 0) return 0
      let lit = 0
      for (let k = 0; k < samples; k++) {
        const [jx, jy, jz] = JITTER[k], ex = dx + jx * soft, ey = dy + jy * soft, ez = dz + jz * soft, l = Math.hypot(ex, ey, ez)
        if (!blocked(px, py, pz, ex / l, ey / l, ez / l, l - 0.12, own, every, boxes.length)) lit++
      }
      return lit / samples * facing / (0.35 + d2)
    }
    for (const lamp of lamps) { const v = reach(lamp.p, lamp.soft ?? 0.16, 6) * (0.6 + 0.4 * open); if (v) for (let a = 0; a < 3; a++) sum[a] += lamp.c[a] * v }
    for (let a = 0; a < 3; a++) out.light[i * 4 + a] = Math.min(65535, Math.round(Math.sqrt(sum[a] / LIGHT_MAX) * 65535))
    out.light[i * 4 + 3] = Math.round(open * 65535)
    for (let a = 0; a < 3; a++) out.party[i * 4 + a] = Math.min(255, Math.round(Math.sqrt(reach(spots[a], 0.1, 3) / 1.6) * 255))
  }
  return out
}
