/** Muebles y piezas propias de las salas nuevas y de las habitaciones. Mismo píxel que el resto. */
import { box, diamond, dot, fillPoly, hair, px, shade, type Ctx, type Pt } from "../idle/studio/pixel.ts"
import { at, C } from "./pincel.ts"

type Paint = (ctx: Ctx, o: Pt, w: number, d: number, tint: string) => void
const disc = (ctx: Ctx, p: Pt, r: number, c: string, flat = 1) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * flat, 0, 0, 7); ctx.fill() }
const face = (ctx: Ctx, o: Pt, y: number, a: number, b: number, z0: number, z1: number, c: string) => fillPoly(ctx, [at(o, a, y, z0), at(o, b, y, z0), at(o, b, y, z1), at(o, a, y, z1)], c)
const pole = (ctx: Ctx, o: Pt, z0: number, z1: number) => { box(ctx, o, 0.44, 0.44, z0, 0.12, 0.12, z1 - z0, C("#ffd23f")) }

export const muebles = {
  fuente(ctx, o, w, d) {
    box(ctx, o, 0.1, 0.1, 0, w - 0.2, d - 0.2, 9, C("#f4f1fb")); diamond(ctx, o, 0.3, 0.3, w - 0.6, d - 0.6, "#2fb2e6", 9)
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28, p = at(o, w / 2 + Math.cos(a) * 0.5, d / 2 + Math.sin(a) * 0.5, 9); hair(ctx, at(o, w / 2, d / 2, 40), p, "#c9f3ff"); dot(ctx, p.x, p.y, "#ffffff") }
    box(ctx, o, w / 2 - 0.12, d / 2 - 0.12, 9, 0.24, 0.24, 24, C("#d8cdec")); box(ctx, o, w / 2 - 0.35, d / 2 - 0.35, 28, 0.7, 0.7, 4, C("#f4f1fb")); diamond(ctx, o, w / 2 - 0.27, d / 2 - 0.27, 0.54, 0.54, "#7fdcff", 32)
  },
  butaca(ctx, o, _w, _d, tint) {
    // mira hacia la pantalla: se ve el respaldo
    box(ctx, o, 0.1, 0.12, 0, 0.8, 0.7, 7, C(shade(tint, -0.15))); box(ctx, o, 0.05, 0.12, 0, 0.12, 0.76, 13, C("#2a2233")); box(ctx, o, 0.83, 0.12, 0, 0.12, 0.76, 13, C("#2a2233"))
  },
  sillon(ctx, o, _w, _d, tint) {
    // el mismo asiento, de frente: para las habitaciones
    box(ctx, o, 0.12, 0.08, 0, 0.76, 0.18, 25, C(tint)); box(ctx, o, 0.1, 0.24, 0, 0.8, 0.62, 8, C(shade(tint, -0.12))); box(ctx, o, 0.03, 0.12, 0, 0.13, 0.76, 14, C("#2a2233")); box(ctx, o, 0.84, 0.12, 0, 0.13, 0.76, 14, C("#2a2233"))
  },
  respaldo(ctx, o, _w, _d, tint) { box(ctx, o, 0.12, 0.8, 0, 0.76, 0.16, 25, C(tint)); face(ctx, o, 0.965, 0.2, 0.8, 8, 22, shade(tint, -0.25)) },
  tele(ctx, o) {
    box(ctx, o, 0.05, 0.2, 0, 0.9, 0.5, 10, C("#8f5a32")); box(ctx, o, 0.06, 0.34, 10, 0.88, 0.16, 27, C("#26232c"))
    face(ctx, o, 0.51, 0.12, 0.88, 13, 34, "#3fb8ff"); face(ctx, o, 0.515, 0.12, 0.88, 13, 20, "#5fd35a"); face(ctx, o, 0.52, 0.56, 0.74, 20, 29, "#ffd23f")
  },
  camita(ctx, o, w, d, tint) {
    box(ctx, o, 0.06, 0.02, 0, w - 0.12, 0.12, 26, C("#8f5a32")); box(ctx, o, 0.06, 0.12, 0, w - 0.12, d - 0.18, 7, C("#7a4a28"))
    box(ctx, o, 0.1, 0.14, 7, w - 0.2, d - 0.24, 5, C("#fffdf5")); box(ctx, o, 0.2, 0.2, 12, w - 0.4, 0.4, 4, C("#f4f1fb"))
    box(ctx, o, 0.08, 0.8, 7, w - 0.16, d - 0.9, 7, C(tint)); for (let i = 0; i < 3; i++) diamond(ctx, o, 0.08, 1 + i * 0.35, w - 0.16, 0.12, shade(tint, 0.35), 14)
  },
  pecera(ctx, o) {
    box(ctx, o, 0.1, 0.2, 0, 0.8, 0.6, 14, C("#3a2458")); box(ctx, o, 0.12, 0.22, 14, 0.76, 0.56, 18, C("#3fc3ee"))
    for (const [x, z, c] of [[0.3, 20, "#ff8a3c"], [0.6, 25, "#ff5fa8"], [0.7, 18, "#ffd23f"]] as const) { const p = at(o, x, 0.79, z); px(ctx, p.x, p.y, c, 4, 2); px(ctx, p.x + 4, p.y - 1, c, 1, 4) }
    box(ctx, o, 0.1, 0.2, 32, 0.8, 0.6, 3, C("#26232c"))
  },
  estanteria(ctx, o) {
    box(ctx, o, 0.05, 0.1, 0, 0.9, 0.5, 46, C("#8f5a32"))
    for (const z of [4, 18, 32]) { face(ctx, o, 0.61, 0.12, 0.88, z, z + 11, "#4a2d18"); const cs = ["#e94f6b", "#6ad7ff", "#ffd23f", "#36b37e", "#ff7ab8", "#f4f1fb"]; for (let i = 0; i < 6; i++) face(ctx, o, 0.62, 0.14 + i * 0.12, 0.23 + i * 0.12, z, z + 7 + ((i * 5 + z) % 4), cs[(i + z) % 6]!) }
  },
  armario(ctx, o, _w, _d, tint) {
    box(ctx, o, 0.04, 0.1, 0, 0.92, 0.66, 52, C(tint)); face(ctx, o, 0.77, 0.1, 0.48, 4, 48, shade(tint, 0.15)); face(ctx, o, 0.77, 0.52, 0.9, 4, 48, shade(tint, 0.15)); for (const x of [0.43, 0.55]) face(ctx, o, 0.78, x, x + 0.04, 24, 29, "#ffd23f")
  },
  farol(ctx, o) { box(ctx, o, 0.38, 0.38, 0, 0.24, 0.24, 4, C("#26232c")); box(ctx, o, 0.46, 0.46, 4, 0.08, 0.08, 44, C("#26232c")); box(ctx, o, 0.32, 0.32, 48, 0.36, 0.36, 11, C("#ffe9a8")); box(ctx, o, 0.28, 0.28, 59, 0.44, 0.44, 3, C("#26232c")) },
  patito(ctx, o) {
    box(ctx, o, 0.2, 0.2, 0, 0.6, 0.6, 9, C("#4b3a78")); box(ctx, o, 0.28, 0.3, 9, 0.46, 0.42, 11, C("#ffc21a")); box(ctx, o, 0.34, 0.36, 20, 0.34, 0.34, 11, C("#ffd23f"))
    const p = at(o, 0.5, 0.71, 26); px(ctx, p.x - 5, p.y - 1, "#17131c", 2, 2); px(ctx, p.x + 2, p.y + 1, "#17131c", 2, 2); box(ctx, o, 0.42, 0.7, 21, 0.18, 0.12, 3, C("#ff8a3c"))
  },
  coronada(ctx, o) { box(ctx, o, 0.22, 0.22, 0, 0.56, 0.56, 22, C("#7b4bc4")); box(ctx, o, 0.16, 0.16, 22, 0.68, 0.68, 4, C("#f4f1fb")); box(ctx, o, 0.3, 0.3, 26, 0.4, 0.4, 5, C("#f2c14e")); for (const [x, y] of [[0.3, 0.6], [0.6, 0.6], [0.6, 0.3]] as const) box(ctx, o, x, y, 31, 0.1, 0.1, 6, C("#f2c14e")); const p = at(o, 0.5, 0.7, 29); px(ctx, p.x - 1, p.y, "#e94f6b", 3, 2) },
  caballete(ctx, o, _w, _d, tint) { for (const x of [0.15, 0.78]) box(ctx, o, x, 0.5, 0, 0.07, 0.07, 42, C("#8f5a32")); box(ctx, o, 0.1, 0.56, 14, 0.8, 0.06, 26, C("#fffdf5")); face(ctx, o, 0.63, 0.2, 0.55, 18, 30, tint); face(ctx, o, 0.635, 0.45, 0.82, 24, 36, "#ffd23f"); face(ctx, o, 0.64, 0.35, 0.65, 20, 25, "#17131c") },
  maletas(ctx, o) { box(ctx, o, 0.1, 0.2, 0, 0.7, 0.4, 17, C("#e3123d")); box(ctx, o, 0.2, 0.62, 0, 0.6, 0.3, 11, C("#ffd23f")); box(ctx, o, 0.22, 0.26, 17, 0.42, 0.28, 9, C("#3fb8ff")); hair(ctx, at(o, 0.35, 0.92, 11), at(o, 0.6, 0.92, 14), "#17131c") },
  tablon(ctx, o, w) {
    for (const x of [0.1, w - 0.2]) box(ctx, o, x, 0.4, 0, 0.1, 0.1, 50, C("#7a4a28")); box(ctx, o, 0.06, 0.44, 16, w - 0.12, 0.08, 36, C("#8f5a32"))
    const cs = ["#fffdf5", "#ffe066", "#ff9acb", "#9be2fb", "#d9ff6b"]; for (let i = 0; i < w * 4; i++) { const a = 0.18 + (i % (w * 2)) * 0.44, z = i < w * 2 ? 35 : 20; face(ctx, o, 0.53, a, a + 0.32, z, z + 12, cs[i % 5]!); face(ctx, o, 0.535, a + 0.05, a + 0.27, z + 4, z + 5, "#17131c"); face(ctx, o, 0.535, a + 0.05, a + 0.2, z + 7, z + 8, "#17131c") }
  },
  grifo(ctx, o, _w, _d, tint) { box(ctx, o, 0.1, 0.18, 0, 0.8, 0.66, 17, C("#3a2458")); box(ctx, o, 0, 0.12, 17, 1, 0.8, 3, C("#f3e7d0")); box(ctx, o, 0.28, 0.3, 20, 0.44, 0.36, 24, C(tint)); face(ctx, o, 0.665, 0.34, 0.66, 28, 40, "#fffdf5"); box(ctx, o, 0.42, 0.62, 25, 0.12, 0.14, 4, C("#c9ced8")); const p = at(o, 0.5, 0.8, 20); px(ctx, p.x - 2, p.y - 5, tint, 4, 5) },
  escaparate(ctx, o, w, _d, tint) { box(ctx, o, 0.05, 0.1, 0, w - 0.1, 0.8, 12, C(tint)); box(ctx, o, 0.02, 0.07, 12, w - 0.04, 0.86, 3, C("#fffdf5")) },
  // ---------- pasos entre plantas ----------
  barrabaja(ctx, o) {
    diamond(ctx, o, 0.02, 0.02, 0.96, 0.96, "#e3123d"); diamond(ctx, o, 0.12, 0.12, 0.76, 0.76, "#0a0610"); pole(ctx, o, -4, 74)
    for (const [x, y] of [[0.02, 0.02], [0.9, 0.02], [0.9, 0.9]] as const) box(ctx, o, x, y, 0, 0.08, 0.08, 18, C("#f7f3ff"))
    box(ctx, o, 0.02, 0.02, 16, 0.96, 0.07, 3, C("#e3123d")); box(ctx, o, 0.91, 0.02, 16, 0.07, 0.96, 3, C("#e3123d"))
  },
  barrasube(ctx, o) { diamond(ctx, o, 0, 0, 1, 1, "#ffd23f"); diamond(ctx, o, 0.1, 0.1, 0.8, 0.8, "#e3123d"); pole(ctx, o, 0, 92); box(ctx, o, 0.2, 0.2, 88, 0.6, 0.6, 5, C("#2a2233")) },
  tubo(ctx, o, _w, _d, tint) {
    // boca del tobogán cerrado
    box(ctx, o, 0.05, 0.1, 0, 0.9, 0.85, 8, C("#4b3a78")); const c = at(o, 0.5, 0.75, 30)
    for (const [r, col] of [[21, shade(tint, -0.35)], [19, tint], [14, shade(tint, -0.2)], [12, "#120a1c"]] as const) disc(ctx, c, r, col)
    for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; px(ctx, c.x + Math.cos(a) * 16.5 - 1, c.y + Math.sin(a) * 16.5 - 1, "#fffdf5", 2, 2) }
  },
  trampilla(ctx, o) { diamond(ctx, o, 0.02, 0.02, 0.96, 0.96, "#8f5a32"); diamond(ctx, o, 0.1, 0.1, 0.8, 0.8, "#0a0610"); box(ctx, o, 0.08, 0.02, 0, 0.84, 0.08, 26, C("#a86d3e")); face(ctx, o, 0.105, 0.42, 0.58, 14, 17, "#ffd23f") },
  caseta(ctx, o, w, _d, tint) { box(ctx, o, 0, 0, 0, w, 0.9, 52, C(tint)); face(ctx, o, 0.91, 0.12, 0.88, 0, 40, "#26232c"); face(ctx, o, 0.92, 0.17, 0.48, 1, 38, "#c9ced8"); face(ctx, o, 0.92, 0.52, 0.83, 1, 38, "#aab2bf"); face(ctx, o, 0.92, 0.38, 0.62, 43, 49, "#d9ff6b") },
  senal(ctx, o, _w, _d, tint) { box(ctx, o, 0.44, 0.44, 0, 0.12, 0.12, 46, C("#7a4a28")); box(ctx, o, 0.05, 0.5, 26, 0.9, 0.1, 13, C(tint)); const p = at(o, 0.5, 0.61, 32); px(ctx, p.x - 6, p.y - 1, "#17131c", 9, 2); px(ctx, p.x + 2, p.y - 3, "#17131c", 2, 6); px(ctx, p.x + 4, p.y - 2, "#17131c", 1, 4) },
} satisfies Record<string, Paint>
export type Mueble = keyof typeof muebles
