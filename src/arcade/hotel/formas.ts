/** Las formas con las que se dibuja cualquier objeto de suelo: caras, cilindros, bolas, patas. */
import { box, fillPoly, px, shade, type Ctx, type Pt } from "../idle/studio/pixel.ts"
import { at, C } from "./pincel.ts"

export type Paint = (ctx: Ctx, o: Pt, w: number, d: number, tint: string, s: number, f: number) => void
export const INK = "#17131c", WOOD = "#8f5a32", DARKWOOD = "#5e3a22", STEEL = "#c9ced8", GOLD = "#f2c14e", CREAM = "#fffdf5", COAL = "#26232c"
export const FUN = ["#ff5fa8", "#ffd23f", "#6ad7ff", "#d9ff6b", "#ff8a3c", "#b18cff"]
export const oval = (ctx: Ctx, p: Pt, rx: number, ry: number, c: string) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, 7); ctx.fill() }
/** Cara que mira a la izquierda (y fija) y cara que mira a la derecha (x fija). */
export const face = (ctx: Ctx, o: Pt, y: number, a: number, b: number, z0: number, z1: number, c: string) => fillPoly(ctx, [at(o, a, y, z0), at(o, b, y, z0), at(o, b, y, z1), at(o, a, y, z1)], c)
export const side = (ctx: Ctx, o: Pt, x: number, a: number, b: number, z0: number, z1: number, c: string) => fillPoly(ctx, [at(o, x, a, z0), at(o, x, b, z0), at(o, x, b, z1), at(o, x, a, z1)], c)
/** Bola con su luz y su sombra. */
export function ball(ctx: Ctx, p: Pt, r: number, c: string) { oval(ctx, p, r, r, shade(c, -0.25)); oval(ctx, { x: p.x - r * 0.12, y: p.y - r * 0.14 }, r * 0.86, r * 0.84, c); oval(ctx, { x: p.x - r * 0.35, y: p.y - r * 0.4 }, r * 0.3, r * 0.24, shade(c, 0.55)) }
/** Cilindro de pie: r en baldosas. */
export function drum(ctx: Ctx, o: Pt, x: number, y: number, z: number, r: number, h: number, c: string, top = shade(c, 0.22)) {
  const p = at(o, x, y, z), rx = r * 22.6, ry = r * 11.3
  oval(ctx, p, rx, ry, shade(c, -0.22)); ctx.fillStyle = shade(c, -0.06); ctx.fillRect(p.x - rx, p.y - h, rx * 1.2, h); ctx.fillStyle = shade(c, -0.26); ctx.fillRect(p.x + rx * 0.2, p.y - h, rx * 0.8, h)
  oval(ctx, { x: p.x - rx * 0.1, y: p.y }, rx * 0.88, ry * 0.9, shade(c, -0.14)); ctx.fillStyle = shade(c, 0.12); ctx.fillRect(p.x - rx * 0.72, p.y - h, rx * 0.22, h)
  oval(ctx, { x: p.x, y: p.y - h }, rx, ry, top)
}
export const tri = (ctx: Ctx, a: Pt, b: Pt, c: Pt, col: string) => fillPoly(ctx, [a, b, c], col)
export const mv = (p: Pt, x: number, y: number): Pt => ({ x: p.x + x, y: p.y + y })
export const eyes = (ctx: Ctx, p: Pt, gap = 5, c = INK, w = 2, h = 3) => { px(ctx, p.x - gap / 2 - w / 2, p.y, c, w, h); px(ctx, p.x + gap / 2 - w / 2, p.y, c, w, h) }
export const legs = (ctx: Ctx, o: Pt, w: number, d: number, h: number, c: string, t = 0.08) => { for (const [x, y] of [[0.08, 0.1], [w - 0.08 - t, 0.1], [0.08, d - 0.1 - t], [w - 0.08 - t, d - 0.1 - t]] as const) box(ctx, o, x, y, 0, t, t, h, C(c)) }
