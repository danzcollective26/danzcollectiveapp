/** Toboganes y trampolín: por dónde va cada recorrido. Todas las pantallas lo calculan igual. */
import type { Dir } from "../idle/studio/avatar.ts"
import type { XY } from "./plano.ts"

/** Tramo de una baldosa: entra por z0 y sale por z1 hacia (dx,dy). */
export type Cell = XY & { dx: number; dy: number; z0: number; z1: number; bend?: boolean }
export type Ride = { id: string; name: string; ladder: XY; top: number; cells: Cell[]; exit: XY; tint: string; plank?: boolean }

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
]

const CLIMB = 1.5
const FLY = 0.45
export type RidePos = XY & { z: number; dir: Dir; pose: "walk" | "sit" | "stand"; done: boolean; splash: boolean }
const face = (dx: number, dy: number): Dir => (dx > 0 ? "se" : dx < 0 ? "nw" : dy > 0 ? "sw" : "ne")

/** Dónde va quien lleva t segundos de recorrido. */
export function rideAt(r: Ride, t: number): RidePos {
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
