/** Toboganes y trampolín: por dónde va cada recorrido. Todas las pantallas lo calculan igual. */
import type { Dir } from "../idle/studio/avatar.ts"
import { COASTER, COASTER_TIME, coasterAt, NORIA, noriaAt, TIOVIVO, tiovivoAt } from "./parque.ts"
import type { XY } from "./plano.ts"

/** Tramo de una baldosa: entra por z0 y sale por z1 hacia (dx,dy). */
export type Cell = XY & { dx: number; dy: number; z0: number; z1: number; bend?: boolean }
export type Ride = { id: string; name: string; ladder: XY; top: number; cells: Cell[]; exit: XY; tint: string; plank?: boolean; kind?: "noria" | "tiovivo" | "rusa" | "tirolina" | "canon"; /** Dónde se toca, si no es un tobogán. */ spot?: XY & { z: number; r: number } }

const run = (from: XY, steps: Array<[number, number, number]>, top: number, end: number): Cell[] => {
  const cells: Cell[] = []
  const total = steps.reduce((n, s) => n + s[2], 0)
  let { x, y } = from, i = 0
  steps.forEach(([dx, dy, n], leg) => { for (let k = 0; k < n; k++) {
    x += dx; y += dy
    const z = (j: number) => Math.round(top - (top - end) * Math.pow(j / total, 0.9))
    cells.push({ x, y, dx, dy, z0: z(i), z1: z(i + 1), bend: leg > 0 && k === 0 }); i++
  } })
  return cells
}
export const RIDES: Ride[] = [
  { id: "recto", name: "El Rápido", ladder: { x: 30, y: 17 }, top: 56, cells: [{ x: 29, y: 17, dx: 0, dy: 1, z0: 56, z1: 56 }, ...run({ x: 29, y: 17 }, [[0, 1, 5]], 56, 5)], exit: { x: 29, y: 24 }, tint: "#ff5fa8" },
  { id: "curvas", name: "La Culebra", ladder: { x: 33, y: 16 }, top: 88, cells: [{ x: 32, y: 16, dx: 0, dy: 1, z0: 88, z1: 88 }, ...run({ x: 32, y: 16 }, [[0, 1, 2], [1, 0, 3], [0, 1, 4]], 88, 5)], exit: { x: 35, y: 24 }, tint: "#d9ff6b" },
  { id: "trampolin", name: "El Trampolín", ladder: { x: 38, y: 28 }, top: 26, cells: [{ x: 37, y: 28, dx: -1, dy: 0, z0: 26, z1: 26 }, { x: 36, y: 28, dx: -1, dy: 0, z0: 26, z1: 26 }], exit: { x: 32, y: 28 }, tint: "#6ad7ff", plank: true },
  { id: "noria", name: "La Noria", kind: "noria", ladder: { x: 34, y: 44 }, top: 0, cells: [], exit: { x: 33, y: 44 }, tint: "#ff5fa8", spot: { x: 34, y: 42, z: 80, r: 72 } },
  { id: "tiovivo", name: "El Tiovivo", kind: "tiovivo", ladder: { x: 43, y: 46 }, top: 0, cells: [], exit: { x: 42, y: 46 }, tint: "#ffd23f", spot: { x: 43, y: 43, z: 26, r: 40 } },
  { id: "rusa", name: "La Rusa", kind: "rusa", ladder: { x: 14, y: 54 }, top: 0, cells: [], exit: { x: 11, y: 54 }, tint: "#e3123d", spot: { x: 14, y: 53, z: 16, r: 34 } },
  { id: "tirolina", name: "La Tirolina", kind: "tirolina", ladder: { x: 48, y: 38 }, top: 96, cells: [{ x: 47, y: 38, dx: 0, dy: 1, z0: 96, z1: 96 }], exit: { x: 64, y: 51 }, tint: "#ff8a3c" },
  { id: "canon", name: "El Cañón", kind: "canon", ladder: { x: 51, y: 44 }, top: 0, cells: [], exit: { x: 67, y: 52 }, tint: "#6ad7ff", spot: { x: 50, y: 44, z: 14, r: 24 } },
]
/** El hierro de la noria y del tiovivo gira con el reloj; quien sube lleva su propia cabina. */
export const RIDE_ANGLE = { noria: (t: number) => (t / NORIA.turn) * Math.PI * 2, tiovivo: (t: number) => Math.PI / 2 + (t / TIOVIVO.turn) * Math.PI * 2 }
/** Punta del cable de la tirolina. */
export const CABLE = { from: { x: 47, y: 38, z: 128 }, to: { x: 62, y: 49.5, z: 40 } }
const ease = (k: number) => k * k * (3 - 2 * k)
const lerp = (a: number, b: number, k: number) => a + (b - a) * k
function parkAt(r: Ride, t: number): RidePos {
  const { ladder: l, exit: e } = r
  const end = (from: { x: number; y: number; z: number }, k: number, dir: Dir, splash = false, hop = 10): RidePos => ({ x: lerp(from.x, e.x, k), y: lerp(from.y, e.y, k), z: Math.max(0, lerp(from.z, 0, k) + Math.sin(k * Math.PI) * hop), dir, pose: "stand", done: k >= 1, splash: splash && k >= 1 })
  if (r.kind === "noria" || r.kind === "tiovivo") {
    const angle = RIDE_ANGLE[r.kind], at = (u: number) => (r.kind === "noria" ? noriaAt(angle(u)) : tiovivoAt(angle(u))), time = r.kind === "noria" ? NORIA.turn : TIOVIVO.turn * 2
    if (t < 0.6) { const q = at(0), k = ease(t / 0.6); return { x: lerp(l.x, q.x, k), y: lerp(l.y, q.y, k), z: q.z * k, dir: "ne", pose: "walk", done: false, splash: false } }
    if (t < 0.6 + time) { const q = at(t - 0.6), a = angle(t - 0.6); return { ...q, dir: r.kind === "noria" ? "sw" : face2(-Math.sin(a), Math.cos(a)), pose: "sit", done: false, splash: false } }
    return end(at(time), Math.min(1, (t - 0.6 - time) / 0.5), "sw")
  }
  if (r.kind === "rusa") {
    const s = COASTER[0]!
    if (t < 0.8) { const k = ease(t / 0.8); return { x: lerp(l.x, s.x, k), y: lerp(l.y, s.y, k), z: (s.z + 4) * k, dir: "ne", pose: "walk", done: false, splash: false } }
    if (t < 0.8 + COASTER_TIME) { const q = coasterAt(t - 0.8); return { x: q.x, y: q.y, z: q.z + 4, dir: face2(q.dx, q.dy), pose: "sit", done: false, splash: false } }
    return end({ ...s, z: s.z + 4 }, Math.min(1, (t - 0.8 - COASTER_TIME) / 0.5), "sw")
  }
  if (r.kind === "canon") {
    const mouth = { x: 50, y: 44, z: 20 }
    if (t < 1.4) { const k = ease(Math.min(1, t / 0.7)); return { x: lerp(l.x, 50, k), y: l.y, z: 20 * k, dir: "se", pose: k < 1 ? "walk" : "stand", done: false, splash: false } }
    return { ...end(mouth, Math.min(1, (t - 1.4) / 1.9), "se", true, 190), pose: "sit" }
  }
  // tirolina: escalera como la de un tobogán y, desde arriba, colgando del cable
  const c = r.cells[0]!, hang = 46
  if (t < 1.7) { const k = t / 1.7, up = Math.min(1, k / 0.85), step = Math.max(0, (k - 0.85) / 0.15); return { x: lerp(l.x, c.x, 0.45 + 0.55 * step), y: l.y, z: r.top * up, dir: "nw", pose: "walk", done: false, splash: false } }
  const k = Math.min(1, ((t - 1.7) / 2.6) ** 1.35), q = { x: lerp(CABLE.from.x, CABLE.to.x, k), y: lerp(CABLE.from.y, CABLE.to.y, k), z: Math.max(4, lerp(CABLE.from.z, CABLE.to.z, k) - hang - Math.sin(k * Math.PI) * 8 + 14 * (1 - k)) }
  if (k < 1) return { ...q, dir: "se", pose: "stand", done: false, splash: false }
  return { ...end(q, Math.min(1, (t - 4.3) / 0.4), "se", true), pose: "sit" }
}
/** Por dónde mira quien avanza hacia (dx,dy), también en diagonal. */
export const face2 = (dx: number, dy: number): Dir => (dx + dy >= 0 ? (dx >= dy ? "se" : "sw") : dx >= dy ? "ne" : "nw")

const CLIMB = 1.5
const FLY = 0.45
export type RidePos = XY & { z: number; dir: Dir; pose: "walk" | "sit" | "stand"; done: boolean; splash: boolean }
const face = (dx: number, dy: number): Dir => (dx > 0 ? "se" : dx < 0 ? "nw" : dy > 0 ? "sw" : "ne")

/** Dónde va quien lleva t segundos de recorrido. */
export function rideAt(r: Ride, t: number): RidePos {
  if (r.kind) return parkAt(r, t)
  const first = r.cells[0]!, last = r.cells.at(-1)!
  if (t < CLIMB) {
    const k = t / CLIMB, up = Math.min(1, k / 0.85), step = Math.max(0, (k - 0.85) / 0.15)
    const near = 0.45
    return { x: r.ladder.x + (first.x - r.ladder.x) * (near + (1 - near) * step), y: r.ladder.y + (first.y - r.ladder.y) * (near + (1 - near) * step), z: r.top * up, dir: face(first.x - r.ladder.x, first.y - r.ladder.y), pose: "walk", done: false, splash: false }
  }
  // cuesta abajo se acelera
  const s = t - CLIMB, dist = r.plank ? s * 2.4 : s * 2.2 + s * s * 2.1, len = r.cells.length - (r.plank ? 0.6 : 0.5)
  if (dist < len) {
    const i = Math.min(r.cells.length - 1, Math.floor(dist + 0.5)), c = r.cells[i]!, k = dist + 0.5 - i
    const prev = r.cells[i - 1] ?? c
    // media baldosa con la dirección de entrada y media con la de salida: así toma las curvas
    const a = k < 0.5 ? { dx: c.dx, dy: c.dy, m: k - 0.5 } : { dx: (r.cells[i + 1] ?? c).dx, dy: (r.cells[i + 1] ?? c).dy, m: k - 0.5 }
    return { x: c.x + a.dx * a.m, y: c.y + a.dy * a.m, z: c.z0 + (c.z1 - c.z0) * k, dir: face(a.dx || prev.dx, a.dy), pose: r.plank ? "walk" : "sit", done: false, splash: false }
  }
  const tEnd = r.plank ? len / 2.4 : (-2.2 + Math.sqrt(2.2 * 2.2 + 4 * 2.1 * len)) / 4.2
  const fly = (r.plank ? 0.9 : FLY), k = Math.min(1, (s - tEnd) / fly)
  const ax = last.x + last.dx * 0.5, ay = last.y + last.dy * 0.5
  return { x: ax + (r.exit.x - ax) * k, y: ay + (r.exit.y - ay) * k, z: Math.max(0, last.z1 * (1 - k) + (r.plank ? 44 : 7) * Math.sin(k * Math.PI)), dir: face(last.dx, last.dy), pose: r.plank ? "stand" : "sit", done: k >= 1, splash: k >= 1 }
}
