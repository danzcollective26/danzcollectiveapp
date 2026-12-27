/** Atracciones de recorrido y circuito de karts: geometría pura, igual en todas las pantallas. */
import type { XY } from "./plano.ts"

export type P3 = XY & { z: number }
/** Curva cerrada suave por los puntos dados, en pasos de media baldosa aproximada. */
export function smoothLoop(points: P3[], step = 0.5): P3[] {
  const raw: P3[] = [], n = points.length
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [points[(i + n - 1) % n]!, points[i]!, points[(i + 1) % n]!, points[(i + 2) % n]!]
    for (let k = 0; k < 24; k++) {
      const t = k / 24
      const f = (q: number, r: number, s: number, u: number) => 0.5 * (2 * r + (s - q) * t + (2 * q - 5 * r + 4 * s - u) * t * t + (3 * r - q - 3 * s + u) * t * t * t)
      raw.push({ x: f(a.x, b.x, c.x, d.x), y: f(a.y, b.y, c.y, d.y), z: Math.max(8, f(a.z, b.z, c.z, d.z)) })
    }
  }
  // mismo largo para cada tramo: la velocidad no depende de dónde se pusieron los puntos
  const out: P3[] = [raw[0]!]
  let left = step
  for (let i = 0; i < raw.length; i++) {
    let a = raw[i]!
    const b = raw[(i + 1) % raw.length]!
    let d = Math.hypot(b.x - a.x, b.y - a.y)
    while (d >= left && d > 0) {
      const k = left / d
      a = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }
      out.push(a); d -= left; left = step
    }
    left -= d
  }
  if (Math.hypot(out.at(-1)!.x - out[0]!.x, out.at(-1)!.y - out[0]!.y) < step * 0.6) out.pop()
  return out
}
/** Punto de un camino de tramos iguales; i puede llevar decimales. */
export function along(path: P3[], i: number, loop = true): P3 & { dx: number; dy: number } {
  const n = path.length, j = Math.floor(i), k = i - j
  const a = path[loop ? ((j % n) + n) % n : Math.min(n - 1, j)]!, b = path[loop ? (((j + 1) % n) + n) % n : Math.min(n - 1, j + 1)]!
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, dx: b.x - a.x, dy: b.y - a.y }
}

export const COASTER_STEP = 0.5
export const COASTER = smoothLoop([
  { x: 14, y: 53, z: 12 }, { x: 8, y: 53, z: 12 }, { x: 3.4, y: 51.4, z: 22 }, { x: 2.6, y: 46.5, z: 58 }, { x: 3.4, y: 41, z: 96 }, { x: 7.5, y: 38.8, z: 104 },
  { x: 12, y: 38.8, z: 46 }, { x: 16, y: 38.8, z: 26 }, { x: 20, y: 38.8, z: 66 }, { x: 24.2, y: 40.4, z: 74 }, { x: 25.4, y: 45, z: 34 }, { x: 24.8, y: 49.8, z: 58 }, { x: 21, y: 53, z: 24 },
], COASTER_STEP)
const TOP = COASTER.reduce((best, p, i) => (p.z > COASTER[best]!.z ? i : best), 0)
/** Tiempo en que se pasa por cada tramo: la cadena sube despacio y luego manda la caída. */
const COASTER_T = (() => {
  const t = [0]
  for (let i = 0; i < COASTER.length; i++) t.push(t[i]! + COASTER_STEP / (i < TOP ? 6 : 4 + Math.sqrt(Math.max(0, 108 - COASTER[i]!.z)) * 1.05))
  return t
})()
export const COASTER_TIME = COASTER_T.at(-1)!
export function coasterAt(t: number) {
  let lo = 0, hi = COASTER.length
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (COASTER_T[m]! <= t) lo = m; else hi = m }
  const k = Math.min(1, (t - COASTER_T[lo]!) / (COASTER_T[lo + 1]! - COASTER_T[lo]!))
  return along(COASTER, lo + k)
}

export const NORIA = { x: 34, y: 42, z: 84, r: 66, turn: 16 }
export const TIOVIVO = { x: 43, y: 43, r: 1.95, turn: 6 }
/** Cabina o caballo a un ángulo dado. */
export const noriaAt = (a: number): P3 => ({ x: NORIA.x + Math.sin(a) * (NORIA.r / 18), y: NORIA.y, z: NORIA.z - Math.cos(a) * NORIA.r - 22 })
export const tiovivoAt = (a: number): P3 => ({ x: TIOVIVO.x + Math.cos(a) * TIOVIVO.r, y: TIOVIVO.y + Math.sin(a) * TIOVIVO.r, z: 9 + Math.sin(a * 4) * 3 })

// ---------- karts ----------
/** Vértices del circuito (línea central) y radio de las curvas. */
const CORNERS: XY[] = [{ x: 50, y: 18 }, { x: 68, y: 18 }, { x: 68, y: 27 }, { x: 60, y: 27 }, { x: 60, y: 33 }, { x: 50, y: 33 }]
const RADIUS = 2.6
export const KART_STEP = 0.25
export type TrackPoint = XY & { tx: number; ty: number; curve: boolean }
export const CIRCUIT: TrackPoint[] = (() => {
  const out: TrackPoint[] = [], n = CORNERS.length
  const unit = (a: XY, b: XY) => { const d = Math.hypot(b.x - a.x, b.y - a.y); return { x: (b.x - a.x) / d, y: (b.y - a.y) / d } }
  let left = 0
  const line = (a: XY, b: XY) => { const u = unit(a, b), d = Math.hypot(b.x - a.x, b.y - a.y); for (; left < d; left += KART_STEP) out.push({ x: a.x + u.x * left, y: a.y + u.y * left, tx: u.x, ty: u.y, curve: false }); left -= d }
  for (let i = 0; i < n; i++) {
    const a = CORNERS[i]!, b = CORNERS[(i + 1) % n]!, c = CORNERS[(i + 2) % n]!, u = unit(a, b), v = unit(b, c)
    line({ x: a.x + u.x * RADIUS, y: a.y + u.y * RADIUS }, { x: b.x - u.x * RADIUS, y: b.y - u.y * RADIUS })
    const o = { x: b.x - u.x * RADIUS + v.x * RADIUS, y: b.y - u.y * RADIUS + v.y * RADIUS }, len = (Math.PI / 2) * RADIUS
    for (; left < len; left += KART_STEP) { const w = left / RADIUS; out.push({ x: o.x - v.x * RADIUS * Math.cos(w) + u.x * RADIUS * Math.sin(w), y: o.y - v.y * RADIUS * Math.cos(w) + u.y * RADIUS * Math.sin(w), tx: u.x * Math.cos(w) + v.x * Math.sin(w), ty: u.y * Math.cos(w) + v.y * Math.sin(w), curve: true }) }
    left -= len
  }
  return out
})()
export const KART = { laps: 3, lap: CIRCUIT.length * KART_STEP, start: 6, top: 12, safe: 7.4, gas: 6.5, brake: 9, spin: 1.3, half: 1.75 }
export const KART_GOAL = KART.laps * KART.lap
const trackIndex = (p: number) => Math.floor((p + KART.start) / KART_STEP)
export function kartAt(p: number, lane: number): XY & { tx: number; ty: number; curve: boolean } {
  const n = CIRCUIT.length, i = trackIndex(p), k = (p + KART.start) / KART_STEP - i
  const a = CIRCUIT[((i % n) + n) % n]!, b = CIRCUIT[(((i + 1) % n) + n) % n]!, side = (lane - 3.5) * 0.4
  const tx = a.tx + (b.tx - a.tx) * k, ty = a.ty + (b.ty - a.ty) * k
  return { x: a.x + (b.x - a.x) * k - ty * side, y: a.y + (b.y - a.y) * k + tx * side, tx, ty, curve: a.curve }
}
export const curveIn = (p: number) => { const n = CIRCUIT.length, i = trackIndex(p); for (let k = 0; k < 40; k++) if (CIRCUIT[(i + k) % n]!.curve) return k * KART_STEP; return 10 }

export type Kart = { p: number; v: number; on: boolean; spin: number }
/** Un paso de coche: gas al apretar, freno al soltar; si se entra pasado en la curva, trompo. */
export function driveKart(k: Kart, dt: number): boolean {
  if (k.spin > 0) { k.spin = Math.max(0, k.spin - dt); k.v = 0; return false }
  k.v = Math.max(k.on ? 0 : k.p > 0 ? 1.2 : 0, Math.min(KART.top, k.v + (k.on ? KART.gas : -KART.brake) * dt))
  k.p += k.v * dt
  if (k.v > KART.safe + 0.7 && kartAt(k.p, 0).curve) { k.spin = KART.spin; k.v = 0; return true }
  return false
}
/** La casa conduce igual en todas las pantallas: sin mensajes. skill entre 0 y 1. */
export const houseFoot = (k: Kart, skill: number) => { const free = curveIn(k.p); return k.v < KART.safe - 1.3 + skill * 0.9 || free > (k.v * k.v - 36) / (2 * KART.brake) + 1.1 }

// ---------- laberinto ----------
export const MAZE = { x: 7, y: 42, w: 15, d: 9 }
/** 1 = seto. Siempre el mismo: se genera con una semilla fija. */
export const MAZE_WALLS: XY[] = (() => {
  const { w, d } = MAZE, open = new Set<string>(["1,1"]), stack = [{ x: 1, y: 1 }]
  let s = 20261
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  while (stack.length) {
    const c = stack.at(-1)!
    const next = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(([x, y]) => ({ x: c.x + x!, y: c.y + y! })).filter((q) => q.x > 0 && q.y > 0 && q.x < w - 1 && q.y < d - 1 && !open.has(`${q.x},${q.y}`))
    if (!next.length) { stack.pop(); continue }
    const q = next[Math.floor(rnd() * next.length)]!
    open.add(`${(c.x + q.x) / 2},${(c.y + q.y) / 2}`); open.add(`${q.x},${q.y}`); stack.push(q)
  }
  open.add(`${w - 1},7`); open.add("3,0")
  return Array.from({ length: w * d }, (_, i) => ({ x: i % w, y: Math.floor(i / w) })).filter((q) => !open.has(`${q.x},${q.y}`)).map((q) => ({ x: q.x + MAZE.x, y: q.y + MAZE.y }))
})()
export const PRIZE = { x: MAZE.x + 7, y: MAZE.y + 5 }
