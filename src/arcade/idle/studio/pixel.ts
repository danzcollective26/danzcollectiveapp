/**
 * Primitivas de pixel art isométrico. Todo se rasteriza a mano con fillRect
 * para que los bordes queden nítidos al escalar (sin antialias).
 */
export type Pt = { x: number; y: number }
export type Ctx = CanvasRenderingContext2D

export const TILE_W = 32
export const TILE_H = 16
export const HALF_W = TILE_W / 2
export const HALF_H = TILE_H / 2

/** Proyección de un punto del mundo (en baldosas, z en píxeles) a la pantalla nativa. */
export function iso(x: number, y: number, z = 0): Pt {
  return { x: (x - y) * HALF_W, y: (x + y) * HALF_H - z }
}

/** Rellena un polígono convexo con muestreo en el centro del píxel. */
export function fillPoly(ctx: Ctx, pts: Pt[], color: string) {
  if (pts.length < 3) return
  ctx.fillStyle = color
  let minY = Infinity
  let maxY = -Infinity
  for (const p of pts) {
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
  }
  const y0 = Math.ceil(minY - 0.5)
  const y1 = Math.floor(maxY - 0.5)
  for (let py = y0; py <= y1; py++) {
    const sy = py + 0.5
    let lo = Infinity
    let hi = -Infinity
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!
      const b = pts[(i + 1) % pts.length]!
      if ((a.y <= sy && b.y > sy) || (b.y <= sy && a.y > sy)) {
        const t = (sy - a.y) / (b.y - a.y)
        const x = a.x + t * (b.x - a.x)
        if (x < lo) lo = x
        if (x > hi) hi = x
      }
    }
    if (lo === Infinity) continue
    const x0 = Math.ceil(lo - 0.5)
    const x1 = Math.floor(hi - 0.5)
    if (x1 >= x0) ctx.fillRect(x0, py, x1 - x0 + 1, 1)
  }
}

export function px(ctx: Ctx, x: number, y: number, color: string, w = 1, h = 1) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}

/** Línea de 1 píxel (Bresenham). */
export function line(ctx: Ctx, a: Pt, b: Pt, color: string) {
  ctx.fillStyle = color
  let x0 = Math.round(a.x)
  let y0 = Math.round(a.y)
  const x1 = Math.round(b.x)
  const y1 = Math.round(b.y)
  const dx = Math.abs(x1 - x0)
  const dy = -Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx + dy
  for (let guard = 0; guard < 4000; guard++) {
    ctx.fillRect(x0, y0, 1, 1)
    if (x0 === x1 && y0 === y1) break
    const e2 = 2 * err
    if (e2 >= dy) {
      err += dy
      x0 += sx
    }
    if (e2 <= dx) {
      err += dx
      y0 += sy
    }
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "")
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Aclara (+) u oscurece (-) un color. amount entre -1 y 1. */
export function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex)
  const f = (c: number) => {
    const v = amount >= 0 ? c + (255 - c) * amount : c * (1 + amount)
    return Math.max(0, Math.min(255, Math.round(v)))
  }
  return `#${[f(r), f(g), f(b)].map((v) => v.toString(16).padStart(2, "0")).join("")}`
}

export type BoxColors = { top: string; left: string; right: string; edge?: string }

export function boxColors(base: string, edge = true): BoxColors {
  return { top: shade(base, 0.18), left: shade(base, -0.08), right: shade(base, -0.3), edge: edge ? shade(base, 0.42) : undefined }
}

/**
 * Prisma isométrico. x,y en baldosas (pueden ser fracciones); w a lo largo de x,
 * d a lo largo de y, z y h en píxeles. origin desplaza el dibujo.
 */
export function box(ctx: Ctx, origin: Pt, x: number, y: number, z: number, w: number, d: number, h: number, colors: BoxColors) {
  const P = (a: number, b: number, c: number) => {
    const p = iso(a, b, c)
    return { x: p.x + origin.x, y: p.y + origin.y }
  }
  const x1 = x + w
  const y1 = y + d
  // cara izquierda (y = y1)
  fillPoly(ctx, [P(x, y1, z), P(x1, y1, z), P(x1, y1, z + h), P(x, y1, z + h)], colors.left)
  // cara derecha (x = x1)
  fillPoly(ctx, [P(x1, y, z), P(x1, y1, z), P(x1, y1, z + h), P(x1, y, z + h)], colors.right)
  // tapa
  fillPoly(ctx, [P(x, y, z + h), P(x1, y, z + h), P(x1, y1, z + h), P(x, y1, z + h)], colors.top)
  if (colors.edge) {
    line(ctx, P(x, y1, z + h), P(x1, y1, z + h), colors.edge)
    line(ctx, P(x1, y, z + h), P(x1, y1, z + h), colors.edge)
  }
}

/** Rombo de una baldosa (o de un rectángulo de baldosas) a altura z. */
export function diamond(ctx: Ctx, origin: Pt, x: number, y: number, w: number, d: number, color: string, z = 0) {
  const P = (a: number, b: number) => {
    const p = iso(a, b, z)
    return { x: p.x + origin.x, y: p.y + origin.y }
  }
  fillPoly(ctx, [P(x, y), P(x + w, y), P(x + w, y + d), P(x, y + d)], color)
}

/** Panel vertical en la pared izquierda (x constante) o derecha (y constante). */
export function wallPanel(ctx: Ctx, origin: Pt, side: "left" | "right", along: number, length: number, z: number, h: number, color: string, at = 0) {
  const P = (a: number, b: number, c: number) => {
    const p = iso(a, b, c)
    return { x: p.x + origin.x, y: p.y + origin.y }
  }
  if (side === "left") {
    fillPoly(ctx, [P(at, along, z), P(at, along + length, z), P(at, along + length, z + h), P(at, along, z + h)], color)
  } else {
    fillPoly(ctx, [P(along, at, z), P(along + length, at, z), P(along + length, at, z + h), P(along, at, z + h)], color)
  }
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.ceil(w))
  canvas.height = Math.max(1, Math.ceil(h))
  return canvas
}

/** Hash pequeño y estable para dar a cada persona un aspecto fijo. */
export function hashString(value: string): number {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
