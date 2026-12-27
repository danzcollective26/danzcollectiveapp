/** Medidas de la sala y camino entre baldosas. Sin dibujo: lo usan también las pruebas. */
import { HALF_H, HALF_W, iso, type Pt } from "../idle/studio/pixel.ts"

export type XY = { x: number; y: number }
export type Rect = XY & { w: number; d: number }
export const COLS = 72
export const ROWS = 112
export const WALL_H = 84
const MARGIN = 24
export const WORLD_W = (COLS + ROWS) * HALF_W + MARGIN * 2
export const WORLD_H = (COLS + ROWS) * HALF_H + WALL_H + MARGIN * 2 + 22
export const ORIGIN: Pt = { x: ROWS * HALF_W + MARGIN, y: WALL_H + MARGIN }
export function worldPt(x: number, y: number, z = 0): Pt {
  const p = iso(x, y, z)
  return { x: p.x + ORIGIN.x, y: p.y + ORIGIN.y }
}
export const inside = (r: Rect, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.d

/** 0 = no se pisa, 1 = suelo, 2 = agua. */
export type Grid = Uint8Array
export const at = (g: Grid, x: number, y: number) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? 0 : g[y * COLS + x]!)
export const isWalk = (g: Grid, x: number, y: number) => at(g, x, y) > 0
/** Nadar cansa: si el destino está en tierra, se rodea la piscina. */
const WATER_COST = 2.4

/** A* en 8 direcciones sin cortar esquinas. Devuelve las baldosas sin la de salida. */
export function findPath(g: Grid, from: XY, to: XY): XY[] {
  const sx = Math.round(from.x), sy = Math.round(from.y)
  if (!isWalk(g, to.x, to.y) || (sx === to.x && sy === to.y)) return []
  const n = COLS * ROWS, cost = new Float32Array(n).fill(Infinity), came = new Int32Array(n).fill(-1), done = new Uint8Array(n)
  const start = sy * COLS + sx, goal = to.y * COLS + to.x
  const guess = (k: number) => Math.hypot((k % COLS) - to.x, Math.floor(k / COLS) - to.y)
  // montículo: el mapa es grande y buscar el mejor uno a uno se notaba
  const heap: Array<[number, number]> = [[0, start]]
  const less = (a: [number, number], b: [number, number]) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
  const push = (v: [number, number]) => { let i = heap.push(v) - 1; while (i) { const up = (i - 1) >> 1; if (!less(heap[i]!, heap[up]!)) break; [heap[i], heap[up]] = [heap[up]!, heap[i]!]; i = up } }
  const pop = () => {
    const top = heap[0]!, last = heap.pop()!
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && less(heap[c]!, heap[k]!)) k = c; if (k === i) break; [heap[i], heap[k]] = [heap[k]!, heap[i]!]; i = k } }
    return top[1]
  }
  cost[start] = 0
  while (heap.length) {
    const cur = pop()
    if (cur === goal) break
    if (done[cur]) continue
    done[cur] = 1
    const cx = cur % COLS, cy = Math.floor(cur / COLS)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || !isWalk(g, cx + dx, cy + dy)) continue
      if (dx && dy && (!isWalk(g, cx + dx, cy) || !isWalk(g, cx, cy + dy))) continue
      const k = (cy + dy) * COLS + cx + dx
      const c = cost[cur]! + (dx && dy ? 1.414 : 1) * (g[k] === 2 ? WATER_COST : 1)
      if (!done[k] && c < cost[k]!) { cost[k] = c; came[k] = cur; push([c + guess(k), k]) }
    }
  }
  if (came[goal] === -1) return []
  const path: XY[] = []
  for (let k = goal; k !== start; k = came[k]!) path.unshift({ x: k % COLS, y: Math.floor(k / COLS) })
  return path
}
