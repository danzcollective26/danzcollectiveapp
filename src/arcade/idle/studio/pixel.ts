/**
 * Primitivas de pixel art isométrico. Todo se rasteriza a mano con fillRect
 * para que los bordes queden nítidos al escalar (sin antialias).
 */
export type Pt = { x: number; y: number }
export type Ctx = CanvasRenderingContext2D

/** Resolución de los lienzos HD (suelo, paredes y muebles): 2 píxeles por píxel lógico. */
export const RES = 2
const HD = new WeakMap<Ctx, number>()

/** Lienzo HD: se dibuja en coordenadas lógicas y se rasteriza al doble. */
export function makeHD(w: number, h: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = makeCanvas(w * RES, h * RES)
  const ctx = canvas.getContext("2d")!
  ctx.setTransform(RES, 0, 0, RES, 0, 0)
  ctx.imageSmoothingEnabled = false
  HD.set(ctx, RES)
  return { canvas, ctx }
}

/** Píxeles de dispositivo por píxel lógico (1 en lienzos normales). */
export function resOf(ctx: Ctx): number {
  return HD.get(ctx) ?? 1
}

/** Un punto fino (1 píxel real en HD). */
export function dot(ctx: Ctx, x: number, y: number, color: string) {
  const r = resOf(ctx)
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x * r) / r, Math.round(y * r) / r, 1 / r, 1 / r)
}

/** Línea fina de 1 píxel real (en HD, la mitad de un píxel lógico). */
export function hair(ctx: Ctx, a: Pt, b: Pt, color: string) {
  const r = resOf(ctx)
  ctx.fillStyle = color
  let x0 = Math.round(a.x * r)
  let y0 = Math.round(a.y * r)
  const x1 = Math.round(b.x * r)
  const y1 = Math.round(b.y * r)
  const dx = Math.abs(x1 - x0)
  const dy = -Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx + dy
  for (let guard = 0; guard < 8000; guard++) {
    ctx.fillRect(x0 / r, y0 / r, 1 / r, 1 / r)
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

export const TILE_W = 32
export const TILE_H = 16
export const HALF_W = TILE_W / 2
export const HALF_H = TILE_H / 2

/** Proyección de un punto del mundo (en baldosas, z en píxeles) a la pantalla nativa. */
export function iso(x: number, y: number, z = 0): Pt {
  return { x: (x - y) * HALF_W, y: (x + y) * HALF_H - z }
}

/** Rellena un polígono convexo con muestreo en el centro del píxel. */
export function fillPoly(ctx: Ctx, pts: Pt[], color: string | CanvasGradient) {
  if (pts.length < 3) return
  ctx.fillStyle = color
  const r = resOf(ctx)
  if (r !== 1) pts = pts.map((p) => ({ x: p.x * r, y: p.y * r }))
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
    if (x1 >= x0) ctx.fillRect(x0 / r, py / r, (x1 - x0 + 1) / r, 1 / r)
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
  const hd = resOf(ctx) > 1 && h >= 3
  // en HD las caras son planas por bandas (estilo pixel): color base y una
  // franja más oscura junto al suelo, sin degradados suaves
  const band = Math.max(1, Math.round(h * 0.28))
  const faces: [Pt, Pt, Pt, Pt, string][] = [
    [P(x, y1, z), P(x1, y1, z), P(x1, y1, z + h), P(x, y1, z + h), colors.left],
    [P(x1, y, z), P(x1, y1, z), P(x1, y1, z + h), P(x1, y, z + h), colors.right],
  ]
  faces.forEach(([a, b, c, d, color], i) => {
    fillPoly(ctx, [a, b, c, d], color)
    if (hd && h >= 6) {
      const lift = (p: Pt): Pt => ({ x: p.x, y: p.y - band })
      fillPoly(ctx, [a, b, lift(b), lift(a)], shade(color, i === 0 ? -0.12 : -0.1))
    }
  })
  // tapa
  fillPoly(ctx, [P(x, y, z + h), P(x1, y, z + h), P(x1, y1, z + h), P(x, y1, z + h)], colors.top)
  if (hd) {
    // arista vertical delantera con brillo y contacto con el suelo
    hair(ctx, P(x1, y1, z + 1), P(x1, y1, z + h - 1), shade(colors.left, 0.16))
    if (z === 0) {
      hair(ctx, P(x, y1, 0), P(x1, y1, 0), shade(colors.right, -0.35))
      hair(ctx, P(x1, y, 0), P(x1, y1, 0), shade(colors.right, -0.35))
    }
  }
  if (colors.edge) {
    if (hd) {
      hair(ctx, P(x, y1, z + h), P(x1, y1, z + h), colors.edge)
      hair(ctx, P(x1, y, z + h), P(x1, y1, z + h), colors.edge)
      hair(ctx, P(x, y, z + h), P(x1, y, z + h), shade(colors.top, 0.1))
      hair(ctx, P(x, y, z + h), P(x, y1, z + h), shade(colors.top, 0.1))
    } else {
      line(ctx, P(x, y1, z + h), P(x1, y1, z + h), colors.edge)
      line(ctx, P(x1, y, z + h), P(x1, y1, z + h), colors.edge)
    }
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

/**
 * Escalado 2x de pixel art que suaviza las diagonales (EPX / Scale2x):
 * mantiene los colores originales y redondea los escalones.
 */
export function scale2x(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width
  const h = src.height
  const out = makeCanvas(w * 2, h * 2)
  const sctx = src.getContext("2d")
  const octx = out.getContext("2d")
  if (!sctx || !octx) return src
  const s = new Uint32Array(sctx.getImageData(0, 0, w, h).data.buffer.slice(0))
  const img = octx.createImageData(w * 2, h * 2)
  const o = new Uint32Array(img.data.buffer)
  const at = (x: number, y: number) => s[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))]!
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const P = at(x, y)
      const A = at(x, y - 1)
      const B = at(x + 1, y)
      const C = at(x - 1, y)
      const D = at(x, y + 1)
      const i = y * 2 * w * 2 + x * 2
      o[i] = C === A && C !== D && A !== B ? A : P
      o[i + 1] = A === B && A !== C && B !== D ? B : P
      o[i + w * 2] = D === C && D !== B && C !== A ? C : P
      o[i + w * 2 + 1] = B === D && B !== A && D !== C ? D : P
    }
  }
  octx.putImageData(img, 0, 0)
  return out
}

/**
 * Contorno oscuro de 1 px alrededor de lo opaco (como los avatares).
 * Lo semitransparente (sombras, halos) no cuenta como sólido.
 */
export function outlineSolid(canvas: HTMLCanvasElement, solid = 140) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return
  const { width: w, height: h } = canvas
  const img = ctx.getImageData(0, 0, w, h)
  const src = new Uint8ClampedArray(img.data)
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[(y * w + x) * 4 + 3]!)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (a(x, y) >= solid) continue
      let j = -1
      if (a(x - 1, y) >= solid) j = (y * w + x - 1) * 4
      else if (a(x + 1, y) >= solid) j = (y * w + x + 1) * 4
      else if (a(x, y - 1) >= solid) j = ((y - 1) * w + x) * 4
      else if (a(x, y + 1) >= solid) j = ((y + 1) * w + x) * 4
      if (j < 0) continue
      const i = (y * w + x) * 4
      img.data[i] = Math.round(src[j]! * 0.28 + 8)
      img.data[i + 1] = Math.round(src[j + 1]! * 0.24 + 6)
      img.data[i + 2] = Math.round(src[j + 2]! * 0.3 + 14)
      img.data[i + 3] = 235
    }
  }
  ctx.putImageData(img, 0, 0)
}

const silCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()

/** Silueta de un solo color de un sprite (objetos de un espacio aún cerrado). */
export function silhouette(src: HTMLCanvasElement, color = "#2c2637"): HTMLCanvasElement {
  const hit = silCache.get(src)
  if (hit) return hit
  const out = document.createElement("canvas")
  out.width = src.width
  out.height = src.height
  const c = out.getContext("2d")!
  c.drawImage(src, 0, 0)
  c.globalCompositeOperation = "source-in"
  c.fillStyle = color
  c.fillRect(0, 0, out.width, out.height)
  silCache.set(src, out)
  return out
}
