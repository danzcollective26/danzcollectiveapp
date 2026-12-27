/** Lo que cuelga de las paredes y el papel de cada sala. Los de pared también se tocan. */
import { hair, makeHD, outlineSolid, px, shade, wallPanel, type Ctx, type Pt } from "../idle/studio/pixel.ts"
import type { WallDeco } from "../idle/studio/layout.ts"
import { deco } from "../idle/studio/room.ts"
import { at, type Sprite } from "./pincel.ts"

const INK = "#17131c", WOOD = "#8f5a32", GOLD = "#f2c14e", CREAM = "#fffdf5", STEEL = "#c9ced8"
const FUN = ["#ff5fa8", "#ffd23f", "#6ad7ff", "#d9ff6b", "#ff8a3c", "#b18cff"]
/** P: un trozo de pared (de dónde, cuánto, altura, alto, color). W: un punto. */
type Tools = { ctx: Ctx; P: (a: number, l: number, z: number, h: number, c: string) => void; W: (a: number, z: number) => Pt; tint: string; s: number; f: number; k: 1 | -1 }
const oval = (ctx: Ctx, p: Pt, rx: number, ry: number, c: string) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, 7); ctx.fill() }

export const paredes = {
  ventana({ ctx, P, W, s, f }) {
    // qué se ve fuera: día, noche, lluvia y una visita
    const sky = ["#7fb8e6", "#1d2550", "#6d7f94", "#24123f"][s % 4]!
    P(-0.1, 1.8, 17, 40, WOOD); P(0, 1.6, 20, 34, sky); P(0, 1.6, 20, 10, shade(sky, 0.25))
    if (s % 4 === 0) { oval(ctx, W(1.2, 46), 4, 4, "#ffe066"); P(0.15, 0.6, 38, 3, CREAM); P(0.3, 0.4, 41, 2, CREAM); P(0, 1.6, 20, 6, "#5cb85a") }
    if (s % 4 === 1) { oval(ctx, W(1.2, 46), 4, 4, "#fff2c2"); for (const [a, z] of [[0.2, 48], [0.5, 38], [0.9, 43], [0.4, 30], [1.4, 33]] as const) { const p = W(a, z); px(ctx, p.x, p.y, CREAM, 1, 1) } for (let i = 0; i < 5; i++) P(i * 0.32, 0.3, 20, 5 + ((i * 7) % 8), "#101430") }
    if (s % 4 === 2) for (let i = 0; i < 14; i++) { const p = W(0.1 + ((i * 0.37) % 1.4), 50 - ((i * 7 + f * 8) % 28)); hair(ctx, p, { x: p.x - 1, y: p.y + 5 }, "#c9e6f5") }
    if (s % 4 === 3) { const p = W(0.8, 42 + (f % 2)); oval(ctx, p, 9, 3.4, STEEL); oval(ctx, { x: p.x, y: p.y - 3 }, 4.6, 4, "#8fe3ff"); oval(ctx, { x: p.x, y: p.y - 3 }, 1.6, 2, "#5fd35a"); for (const x of [-6, 0, 6]) px(ctx, p.x + x - 1, p.y, "#ffd23f", 2, 2); P(0.55, 0.5, 20, 16, "#ffe9a855") }
    P(0.77, 0.07, 20, 34, CREAM); P(0, 1.6, 36, 1.6, CREAM); P(-0.18, 1.96, 14, 4, shade(WOOD, 0.2)); P(-0.2, 0.34, 20, 38, "#e58bb0"); P(1.46, 0.34, 20, 38, "#e58bb0"); P(-0.08, 0.08, 20, 38, "#c25a86"); P(1.58, 0.08, 20, 38, "#c25a86"); P(-0.3, 2.2, 57, 3, GOLD)
  },
  aplique({ ctx, P, W, tint, s }) { P(0.34, 0.32, 32, 8, GOLD); const p = W(0.5, 44); ctx.fillStyle = GOLD; ctx.fillRect(p.x - 1, p.y, 2, 8); ctx.fillStyle = s ? "#6b5f55" : tint; ctx.beginPath(); ctx.moveTo(p.x - 7, p.y + 2); ctx.lineTo(p.x + 7, p.y + 2); ctx.lineTo(p.x + 4, p.y - 9); ctx.lineTo(p.x - 4, p.y - 9); ctx.fill(); if (!s) { ctx.fillStyle = "#fffbe0"; ctx.fillRect(p.x - 4, p.y - 2, 8, 3) } },
  reloj({ ctx, W, tint, k }) { const p = W(0.6, 48), h = new Date(), a = ((h.getHours() % 12) + h.getMinutes() / 60) / 12 * 6.283 - 1.57, b = h.getMinutes() / 60 * 6.283 - 1.57; ctx.save(); ctx.transform(1, 0.5 * k, 0, 1, p.x, p.y); oval(ctx, { x: 0, y: 0 }, 11, 12, INK); oval(ctx, { x: 0, y: 0 }, 9.8, 10.8, tint); oval(ctx, { x: 0, y: 0 }, 7.8, 8.8, CREAM); ctx.restore(); for (let i = 0; i < 12; i += 3) { const c = i * 0.5236, x = Math.cos(c) * 6; px(ctx, p.x + x - 0.5, p.y + Math.sin(c) * 7 + x * 0.5 * k, INK, 1, 1) } const hand = (c: number, r: number, col: string) => { const x = Math.cos(c) * r; hair(ctx, p, { x: p.x + x, y: p.y + Math.sin(c) * r + x * 0.5 * k }, col) }; hand(a, 4, INK); hand(b, 6.4, "#e3123d") },
  cuadro({ ctx, P, W, tint, s }) {
    P(-0.06, 1.52, 26, 38, shade(GOLD, -0.2)); P(0, 1.4, 28, 34, GOLD); P(0.1, 1.2, 31, 28, shade(tint, -0.35)); P(0.1, 1.2, 31, 9, shade(tint, -0.1))
    // retrato: los ojos se mueven según quién mire
    const p = W(0.7, 45); oval(ctx, { x: p.x, y: p.y + 9 }, 7, 5, tint); oval(ctx, p, 5.4, 6.4, "#e8b48c"); ctx.fillStyle = "#3a2418"; ctx.fillRect(p.x - 5, p.y - 7, 10, 3.4); const e = [-0.6, 0.8, 0][s % 3]!; for (const x of [-2.6, 1.4]) { px(ctx, p.x + x - 0.4, p.y - 2, CREAM, 2.4, 2); px(ctx, p.x + x + 0.4 + e, p.y - 2, INK, 1, 2) } if (s % 3 === 2) { px(ctx, p.x - 2, p.y + 2, "#a3402f", 4, 3); px(ctx, p.x - 1, p.y + 4, "#ff5fa8", 2, 2) } else px(ctx, p.x - 2, p.y + 2.4, INK, 4, 0.8)
  },
  marco({ ctx, P, W, tint, s }) { P(0, 1.9, 30, 30, INK); P(0.08, 1.74, 32, 26, ["#ffb37a", "#3b2863", "#9be2fb"][s % 3]!); P(0.08, 1.74, 32, 9, s % 3 === 1 ? "#1d1438" : "#2fb2e6"); for (let i = 0; i < 5; i++) P(0.16 + i * 0.32, 0.22, 41, 4 + ((i * 5) % 9), shade(tint, i * 0.1 - 0.2)); oval(ctx, W(1.4, 52), 3, 3, s % 3 === 1 ? CREAM : "#ffe066") },
  estante({ ctx, P, W, tint, s }) { P(0, 2, 32, 3, WOOD); P(0, 2, 30, 2, shade(WOOD, -0.3)); for (let i = 0; i < 6; i++) P(0.1 + i * 0.13, 0.11, 35, 9 + ((i * 5) % 5), FUN[(i + s) % 6]!); const p = W(1.18, 35); oval(ctx, { x: p.x, y: p.y - 4 }, 3.6, 4, tint); ctx.fillStyle = "#2f8f46"; for (const [x, y] of [[-3, -10], [0, -13], [3, -10]] as const) ctx.fillRect(p.x + x - 1, p.y + y, 2, 6); const q = W(1.62, 35); ctx.fillStyle = GOLD; ctx.fillRect(q.x - 2, q.y - 2, 4, 2); ctx.fillRect(q.x - 1, q.y - 5, 2, 4); oval(ctx, { x: q.x, y: q.y - 8 }, 3.4, 4, GOLD) },
  banderines({ ctx, W, f }) { for (let i = 0; i < 12; i++) { const a = i * 0.25, z = 66 - Math.sin((i / 12) * Math.PI) * 9, z2 = 66 - Math.sin(((i + 1) / 12) * Math.PI) * 9; hair(ctx, W(a, z), W(a + 0.25, z2), CREAM); const p = W(a + 0.03, z), q = W(a + 0.22, z2), m = W(a + 0.125 + (f % 2 ? 0.02 : -0.02), (z + z2) / 2 - 9); ctx.fillStyle = FUN[i % 6]!; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.lineTo(m.x, m.y); ctx.fill() } },
  bombillas({ ctx, W, s, f }) { for (let i = 0; i < 16; i++) { const a = i * 0.22, z = 72 - Math.sin(((i % 8) / 8) * Math.PI) * 6, z2 = 72 - Math.sin(((i % 8) + 1) / 8 * Math.PI) * 6; hair(ctx, W(a, z), W(a + 0.22, z2), INK); const p = W(a + 0.1, z - 3); oval(ctx, p, 1.8, 2.2, s ? "#5d5570" : (i + f) % 3 ? FUN[i % 6]! : CREAM) } },
  extintor({ ctx, P, W }) { P(0.1, 0.7, 10, 32, "#8c1530"); P(0.16, 0.58, 12, 28, "#f4f1fb"); const p = W(0.45, 14); ctx.fillStyle = "#e3123d"; ctx.fillRect(p.x - 3, p.y - 17, 6, 17); ctx.fillStyle = INK; ctx.fillRect(p.x - 4, p.y - 20, 8, 2); ctx.fillStyle = CREAM; ctx.fillRect(p.x - 2, p.y - 11, 4, 4) },
  tuberia({ ctx, P, W, tint }) { P(0, 2.4, 60, 5, tint); P(0, 2.4, 63, 1.4, shade(tint, 0.4)); P(0.4, 0.14, 24, 36, tint); P(1.9, 0.14, 24, 36, tint); for (const a of [0.34, 1.84, 1.1]) P(a, 0.26, 58, 9, shade(tint, -0.25)); const p = W(0.47, 40); oval(ctx, p, 5, 5, "#e3123d"); oval(ctx, p, 3, 3, shade(tint, -0.4)); px(ctx, p.x - 5, p.y - 0.6, "#e3123d", 10, 1.4) },
  pizarron({ P, s }) { P(0, 2.4, 24, 38, WOOD); P(0.1, 2.2, 27, 32, "#26432f"); for (let i = 0; i < 5; i++) P(0.2, 0.6 + ((i * 7 + s * 5) % 11) / 10, 53 - i * 5, 1.5, i ? CREAM : FUN[s % 6]!); P(1.6, 0.5, 34, 1.4, "#ffd23f"); P(1.6, 0.06, 34, 14, "#ffd23f"); P(1.74, 0.12, 35, 5, "#ff9acb"); P(1.94, 0.12, 35, 9 - (s % 3) * 2, "#9be2fb"); P(0.2, 1, 22, 2, shade(WOOD, 0.3)) },
  pantalla({ ctx, P, W, s, f }) {
    P(0, 2.6, 24, 42, INK); P(0.07, 2.46, 26, 38, ["#1d2550", "#36a35a", "#c22848", "#2a1440", "#101011"][s % 5]!)
    if (s % 5 === 0) { P(0.07, 2.46, 26, 12, "#ff8a3c"); oval(ctx, W(1.3, 43), 7, 7, "#ffe066"); for (let i = 0; i < 5; i++) P(0.2 + i * 0.5, 0.1, 26, 4 + ((i + f) % 3) * 3, "#5a2458") }
    if (s % 5 === 1) { P(1.27, 0.05, 26, 38, CREAM); oval(ctx, W(0.5 + ((f * 0.4) % 1.7), 42), 2.4, 2.6, CREAM); P(0.1, 0.5, 58, 4, INK) }
    if (s % 5 === 2) { const p = W(1.3, 44); oval(ctx, p, 9, 9, "#e8b48c"); px(ctx, p.x - 4, p.y - 3, INK, 2, 3); px(ctx, p.x + 2, p.y - 2, INK, 2, 3); px(ctx, p.x - 3, p.y + 4, INK, 6, f % 2 ? 3 : 1); P(0.07, 2.46, 27, 6, "#ffd23f") }
    if (s % 5 === 3) for (let i = 0; i < 9; i++) P(0.2 + i * 0.25, 0.16, 28, 6 + ((i * 7 + f * 9) % 26), FUN[i % 6]!)
    if (s % 5 === 4) for (let i = 0; i < 40; i++) { const p = W(0.12 + ((i * 0.61 + f * 0.17) % 2.3), 28 + ((i * 11 + f * 5) % 34)); px(ctx, p.x, p.y, i % 2 ? CREAM : "#8e939c", 2, 1) }
  },
  pez({ ctx, P, W, tint, f, s }) { P(0, 1.7, 30, 24, WOOD); P(0.08, 1.54, 32, 20, shade(WOOD, -0.25)); const p = W(0.85, 43), m = s && f % 2; oval(ctx, p, 10, 5.6, shade(tint, -0.2)); oval(ctx, { x: p.x, y: p.y - 0.8 }, 9, 4.4, tint); ctx.fillStyle = shade(tint, -0.2); ctx.beginPath(); ctx.moveTo(p.x + 8, p.y); ctx.lineTo(p.x + 14, p.y - 6); ctx.lineTo(p.x + 14, p.y + 7); ctx.fill(); px(ctx, p.x - 6, p.y - 3, CREAM, 3, 3); px(ctx, p.x - 5.6, p.y - 2.4, INK, 1.6, 1.8); px(ctx, p.x - 11, p.y + 1, "#ff5fa8", 5, m ? 4 : 1.4) },
  llavero({ ctx, P, W, s }) { P(0, 2.2, 28, 36, WOOD); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { P(0.1 + i * 0.34, 0.28, 30 + r * 11, 9, shade(WOOD, -0.4)); if ((i * 5 + r * 3 + s) % 4) { const p = W(0.24 + i * 0.34, 37 + r * 11); oval(ctx, p, 1.4, 1.4, GOLD); px(ctx, p.x - 0.6, p.y, GOLD, 1.2, 4) } } },
  diana({ ctx, P, W, k }) { P(0, 1.5, 28, 34, shade(WOOD, -0.2)); const p = W(0.75, 45); ctx.save(); ctx.transform(1, 0.5 * k, 0, 1, p.x, p.y); [[11, INK], [9.6, CREAM], [7, "#e3123d"], [4.6, CREAM], [2.2, "#e3123d"]].forEach(([r, c]) => oval(ctx, { x: 0, y: 0 }, r as number, (r as number) * 1.15, c as string)); ctx.restore(); hair(ctx, { x: p.x + 3, y: p.y - 3 }, { x: p.x + 10, y: p.y - 9 }, "#3b8fd1"); px(ctx, p.x + 9, p.y - 11, "#ffd23f", 3, 3) },
  interruptor({ P, s }) { P(0.2, 0.44, 26, 13, CREAM); P(0.34, 0.16, s ? 28 : 32, 5, s ? "#8e939c" : "#d9ff6b"); P(0.2, 0.44, 25, 1, "#b9b2c6") },
  corazon({ ctx, W, tint, s }) { const p = W(0.8, 46), c = s ? shade(tint, -0.6) : tint; ctx.lineJoin = "round"; for (const [w, col, a] of [[7, c, 0.25], [3, c, 1], [1, s ? c : CREAM, 1]] as const) { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y + 10); ctx.bezierCurveTo(p.x - 18, p.y - 4, p.x - 8, p.y - 16, p.x, p.y - 5); ctx.bezierCurveTo(p.x + 8, p.y - 16, p.x + 18, p.y - 4, p.x, p.y + 10); ctx.stroke() } ctx.globalAlpha = 1 },
  rayo({ ctx, W, tint, s }) { const p = W(0.8, 46), c = s ? shade(tint, -0.6) : tint; for (const [w, col, a] of [[7, c, 0.25], [3, c, 1], [1, s ? c : CREAM, 1]] as const) { ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x + 4, p.y - 15); ctx.lineTo(p.x - 6, p.y + 2); ctx.lineTo(p.x + 1, p.y + 2); ctx.lineTo(p.x - 4, p.y + 15); ctx.lineTo(p.x + 7, p.y - 3); ctx.lineTo(p.x, p.y - 3); ctx.closePath(); ctx.stroke() } ctx.globalAlpha = 1 },
  toallero({ P, tint }) { P(0, 1.3, 44, 2, STEEL); P(0.14, 0.42, 22, 22, tint); P(0.14, 0.42, 26, 3, CREAM); P(0.7, 0.42, 26, 18, CREAM); P(0.7, 0.42, 30, 3, tint) },
  menu({ P, s }) { for (let j = 0; j < 3; j++) { P(j * 0.9, 0.8, 28, 32, WOOD); P(j * 0.9 + 0.06, 0.68, 30, 28, "#26332c"); P(j * 0.9 + 0.14, 0.5, 52, 3, FUN[(j + s) % 6]!); for (let i = 0; i < 4; i++) P(j * 0.9 + 0.14, 0.3 + ((i * 7 + j * 3) % 4) * 0.06, 46 - i * 4, 1.4, CREAM) } },
  portadas({ P, tint, s }) {
    // rejilla de portadas: al tocarla cambian los discos expuestos
    P(-0.06, 2.32, 20, 47, "#4a2c18"); for (let i = 0; i < 6; i++) { const a = 0.06 + (i % 3) * 0.74, z = i < 3 ? 45 : 23, n = i * 5 + s * 7, c = ["#e3123d", "#3b8fd1", "#ffd23f", "#7b4bc4", "#36b37e", "#ff8a3c", INK, "#ff5fa8", tint][n % 9]!; P(a, 0.66, z, 19, c); if (n % 4 === 0) { P(a + 0.2, 0.26, z + 5, 9, CREAM) } else if (n % 4 === 1) { P(a, 0.66, z, 6, shade(c, -0.35)); P(a + 0.38, 0.16, z + 11, 5, "#ffe066") } else if (n % 4 === 2) { for (let k = 0; k < 3; k++) P(a + 0.08 + k * 0.19, 0.1, z + 3, 5 + ((k * 5 + n) % 9), CREAM) } else { P(a + 0.06, 0.54, z + 8, 3, CREAM); P(a + 0.06, 0.3, z + 4, 2, CREAM) } }
  },
  grafiti({ P, W: pared, ctx, tint, s, k }) {
    // en la pared izquierda se lee al revés si no se le da la vuelta
    const W = (a: number, z: number) => pared(k < 0 ? 2.8 - a : a, z)
    const c = [tint, "#6ad7ff", "#d9ff6b"][s % 3]!, d = ["#3a1f5c", "#5c1f3f", "#1f3f5c"][s % 3]!
    ctx.lineCap = "round"; ctx.lineJoin = "round"
    const trazo = (pts: Array<[number, number]>, w: number, col: string) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); pts.forEach(([a, z], i) => { const p = W(a, z); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y) }); ctx.stroke() }
    const L: Array<Array<[number, number]>> = [[[0.1, 14], [0.1, 32], [0.5, 30], [0.55, 17], [0.1, 14]], [[0.75, 13], [1, 32], [1.25, 13]], [[1.5, 13], [1.5, 32], [1.95, 13], [1.95, 32]], [[2.2, 32], [2.65, 32], [2.2, 14], [2.7, 14]]]
    for (const [w, col] of [[8, d], [4.6, c], [1.4, CREAM]] as const) for (const l of L) trazo(l, w, col)
    for (const a of [0.3, 1.2, 2.3]) P(a, 0.05, 5, 8, c)
  },
  marcador({ P, tint, f, s }) {
    P(-0.05, 2.5, 38, 28, INK); P(0.04, 2.32, 40, 24, "#16244a"); P(0.04, 2.32, 59, 5, tint)
    if (s) { for (let i = 0; i < 5; i++) P(0.2 + i * 0.42, 0.26, 43 + ((i + f) % 2) * 4, 9, FUN[(i + f) % 6]!) } else for (let j = 0; j < 3; j++) { P(0.12, 0.5, 42.4 + j * 5.4, 3.4, "#8fc6e6"); for (let i = 0; i < 6; i++) P(0.74 + i * 0.26, 0.18, 42.4 + j * 5.4, 3.4, (i + j * 2 + f) % 4 === 0 ? "#ffd23f" : "#3f5a94") }
  },
} satisfies Record<string, (t: Tools) => void>
export type Pared = keyof typeof paredes
export type Colgado = Omit<WallDeco, "kind"> & { kind: WallDeco["kind"] | Pared }
/** Lo que ocupa cada uno a lo largo de la pared; el resto, algo más de una baldosa. */
export const LARGO: Partial<Record<Colgado["kind"], number>> = { ventana: 1.6, window: 1.6, marco: 1.9, estante: 2, banderines: 3, bombillas: 3.5, tuberia: 2.4, pizarron: 2.4, pantalla: 2.6, pez: 1.7, llavero: 2.2, diana: 1.5, cuadro: 1.4, corazon: 1.6, rayo: 1.6, menu: 2.6, toallero: 1.3, interruptor: 0.8, portadas: 2.3, grafiti: 2.8, marcador: 2.4 }
export const largoDe = (d: Pick<Colgado, "kind">) => LARGO[d.kind] ?? 1.2
export const PARED_VIVA: Partial<Record<string, [number, number]>> = { ventana: [4, 200], pantalla: [6, 340], banderines: [2, 900], bombillas: [3, 700], pez: [2, 200], marcador: [2, 900] }

const cache = new Map<string, Sprite>()
/** Origen: donde empieza el objeto, a ras de suelo, en la línea de la pared. */
export function wallSprite(d: Colgado, s: number, f: number): Sprite {
  const right = d.side === "right", id = `${d.kind}|${d.side}|${d.tint}|${d.text}|${d.lv}|${s}|${d.kind === "reloj" ? Math.floor(Date.now() / 60000) : f}`, hit = cache.get(id)
  if (hit) return hit
  const { canvas, ctx } = makeHD(84, 128), o = { x: right ? 16 : 68, y: 88 }
  const kind = d.kind === "window" ? "ventana" : d.kind
  if (kind in paredes) paredes[kind as Pared]({ ctx, P: (a, l, z, h, c) => wallPanel(ctx, o, d.side, a, l, z, h, c), W: (a, z) => (right ? at(o, a, 0, z) : at(o, 0, a, z)), tint: d.tint ?? "#ffd27a", s, f, k: right ? 1 : -1 })
  else deco(ctx, o, { ...d, along: 0 } as WallDeco, 0)
  if (d.kind !== "corazon" && d.kind !== "rayo") outlineSolid(canvas)
  const out = { canvas, ox: o.x, oy: o.y }
  if (cache.size > 700) cache.clear()
  cache.set(id, out)
  return out
}

export type Papel = "listones" | "rayas" | "ladrillo" | "tablones" | "paneles" | "azulejo" | "deco"
/** Dibuja el papel de una pared entera sobre su color. */
export function empapelar(ctx: Ctx, corner: Pt, side: "left" | "right", len: number, H: number, c: string, papel: Papel) {
  const P = (a: number, l: number, z: number, h: number, col: string) => wallPanel(ctx, corner, side, Math.max(0, a), Math.min(len - Math.max(0, a), l), z, h, col)
  const from = papel === "ladrillo" || papel === "tablones" ? 5 : 22, top = H - 9
  switch (papel) {
    case "listones": for (let i = 0; i < len; i += 0.5) P(i, 0.05, from, top - from, shade(c, -0.09)); break
    case "rayas": for (let i = 0; i < len; i++) { P(i, 0.5, from, top - from, shade(c, 0.07)); P(i + 0.5, 0.04, from, top - from, shade(c, 0.22)) } break
    case "ladrillo": for (let z = from, r = 0; z < top; z += 6, r++) { P(0, len, z, 0.8, shade(c, -0.17)); for (let i = r % 2 ? 0.25 : 0; i < len; i += 0.5) { P(i, 0.05, z, Math.min(6, top - z), shade(c, -0.17)); if ((i * 14 + r * 11) % 9 < 1) P(i + 0.05, 0.45, z + 0.8, Math.min(5.2, top - z), shade(c, 0.1)); else if ((i * 10 + r * 7) % 11 < 1) P(i + 0.05, 0.45, z + 0.8, Math.min(5.2, top - z), shade(c, -0.08)) } } break
    case "tablones": for (let z = from, r = 0; z < top; z += 9, r++) { P(0, len, z, Math.min(9, top - z), shade(c, ((r * 5) % 4) * 0.035 - 0.05)); P(0, len, z, 1, shade(c, -0.26)); for (let i = (r * 1.7) % 3; i < len; i += 3) { P(i, 0.05, z, Math.min(9, top - z), shade(c, -0.26)); P(i + 0.12, 0.06, z + 4, 1.4, shade(c, -0.4)) } } break
    case "paneles": for (let i = 0.2; i + 1.4 < len; i += 1.8) { P(i, 1.4, 27, top - 34, shade(c, 0.2)); P(i + 0.06, 1.28, 28.5, top - 37, shade(c, 0.05)); P(i + 0.06, 1.28, 28.5, 1.4, shade(c, -0.18)) } break
    case "azulejo": for (let z = 22; z < 44; z += 7) { P(0, len, z, 7, "#f6efe4"); P(0, len, z, 0.7, "#d9cbb8"); for (let i = 0; i < len; i += 0.45) P(i, 0.03, z, 7, "#d9cbb8") } P(0, len, 44, 2.4, shade(c, -0.35)); for (let i = 0; i < len; i += 0.9) P(i, 0.45, 46.4, top - 46.4, shade(c, 0.08)); break
    case "deco": for (let i = 0.6; i < len; i += 2.2) { P(i, 0.44, 5, top - 5, shade(c, 0.12)); P(i + 0.05, 0.05, 5, top - 5, GOLD); P(i + 0.34, 0.05, 5, top - 5, GOLD); for (let k = 0; k < 4; k++) P(i - 0.1 + k * 0.05, 0.64 - k * 0.1, top - 8 + k * 2, 2, GOLD) }
  }
}
