/** Lo que comparten los pintores de la sala: puntos, cuerpos girados y dibujos guardados. */
import { boxColors, fillPoly, HALF_H, HALF_W, iso, makeHD, outlineSolid, shade, type Ctx, type Pt } from "../idle/studio/pixel.ts"

export const C = boxColors
export const at = (o: Pt, x: number, y: number, z = 0): Pt => { const p = iso(x, y, z); return { x: p.x + o.x, y: p.y + o.y } }
export type Sprite = { canvas: HTMLCanvasElement; ox: number; oy: number }
const cache = new Map<string, Sprite>()
/** Dibuja una vez y guarda. El origen es la esquina de atrás de la baldosa. */
export function sprite(id: string, w: number, d: number, tall: number, paint: (ctx: Ctx, o: Pt) => void, low = 6): Sprite {
  const hit = cache.get(id)
  if (hit) return hit
  const { canvas, ctx } = makeHD((w + d) * HALF_W + 16, (w + d) * HALF_H + tall + low)
  const o = { x: d * HALF_W + 8, y: tall }
  paint(ctx, o)
  outlineSolid(canvas)
  const out = { canvas, ox: o.x, oy: o.y }
  cache.set(id, out)
  return out
}

/** Bloque girado un ángulo cualquiera en el suelo: karts, vagones y caballos. */
export function prism(ctx: Ctx, o: Pt, c: { x: number; y: number }, angle: number, f0: number, f1: number, half: number, z0: number, z1: number, color: string, taper = 1) {
  const ux = Math.cos(angle), uy = Math.sin(angle)
  const P = (f: number, s: number, z: number) => at(o, c.x + ux * f - uy * s, c.y + uy * f + ux * s, z)
  const front = half * taper
  const ring = [[f0, -half], [f1, -front], [f1, front], [f0, half]] as const
  ring.forEach(([f, s], i) => {
    const [g, t] = ring[(i + 1) % 4]!
    // normal hacia fuera: solo se ven las caras que miran a la cámara
    const nx = ux * (t - s) + uy * (g - f), ny = uy * (t - s) - ux * (g - f)
    if (nx + ny <= 0.001) return
    fillPoly(ctx, [P(f, s, z0), P(g, t, z0), P(g, t, z1), P(f, s, z1)], shade(color, nx > ny ? -0.3 : -0.16))
  })
  fillPoly(ctx, ring.map(([f, s]) => P(f, s, z1)), color)
}
