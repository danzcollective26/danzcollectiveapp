/** Lo pintado del barrio que no son objetos: las fachadas de la calle, el viaducto del metro, las pistas de bolos y los suelos. */
import { diamond, fillPoly, hair, hashString, px, shade, wallPanel, type Ctx, type Pt } from "../idle/studio/pixel.ts"
import { CELDA, type Celda } from "./letras.ts"
import { at, C } from "./pincel.ts"
import { box } from "../idle/studio/pixel.ts"
import { roomDef } from "./salas.ts"

const INK = "#17131c", CREAM = "#fffdf5", GOLD = "#f2c14e", STEEL = "#c9ced8", LIME = "#d9ff6b"
type P = (a: number, l: number, z: number, h: number, c: string) => void
export type Letras = (text: string, cell: Celda) => void
const luz = (n: number) => hashString(`v${n}`) % 5 < 3
/** Ventana de fachada: con luz o a oscuras, y a veces con alguien detrás. */
function ventana(p: P, a: number, z: number, n: number, marco: string, l = 0.8, h = 17) {
  const on = luz(n); p(a - 0.07, l + 0.14, z - 1.5, h + 3, marco); p(a, l, z, h, on ? ["#ffe2a0", "#ffd27a", "#ffc9a0"][n % 3]! : "#26304d"); if (on) { p(a, l * 0.24, z, h, shade("#e58bb0", (n % 3) * 0.1 - 0.1)); p(a + l * 0.76, l * 0.24, z, h, shade("#e58bb0", (n % 3) * 0.1 - 0.2)); if (n % 4 === 1) { p(a + l * 0.4, l * 0.22, z, 8, "#6b4a3a"); p(a + l * 0.42, l * 0.18, z + 8, 4, "#c98f6a") } } else p(a + 0.08, 0.1, z + 3, h - 6, "#3f4d74"); p(a + l / 2 - 0.02, 0.04, z, h, marco); p(a, l, z + h * 0.6, 1, marco)
}
function balcon(p: P, a: number, z: number, l: number, n: number) {
  p(a - 0.2, l + 0.4, z - 2, 2, "#d8cdb8"); for (let i = 0; i < (l + 0.3) * 7; i++) p(a - 0.15 + i / 7, 0.03, z, 7, INK); p(a - 0.17, l + 0.34, z + 7, 1.2, INK)
  if (n % 3 === 0) for (let i = 0; i < 3; i++) { p(a + i * 0.26, 0.2, z + 6, 3, "#36a35a"); p(a + 0.05 + i * 0.26, 0.08, z + 8.6, 2, ["#ff5fa8", "#ffd23f", "#e3123d"][i]!) }
  if (n % 3 === 1) [["#fffdf5", 6], ["#3fb8ff", 8], ["#ff8a3c", 5]].forEach(([c, h], i) => p(a - 0.06 + i * 0.32, 0.24, z + 7 - (h as number), h as number, c as string))
}
function ladrillo(p: P, a: number, l: number, z0: number, z1: number, c: string) {
  p(a, l, z0, z1 - z0, c); for (let z = z0, r = 0; z < z1; z += 6, r++) { p(a, l, z, 0.7, shade(c, -0.16)); for (let i = r % 2 ? 0.25 : 0; i < l; i += 0.5) { p(a + i, 0.04, z, Math.min(6, z1 - z), shade(c, -0.16)); if ((i * 14 + r * 11) % 9 < 1) p(a + i + 0.04, Math.min(0.44, l - i - 0.04), z + 0.7, Math.min(5.3, z1 - z), shade(c, 0.1)) } }
}
function escaparate(p: P, a: number, l: number, marco: string, dentro: (p: P, a: number, l: number) => void) { p(a - 0.1, l + 0.2, 4, 40, marco); p(a, l, 8, 33, "#ffe6b0"); p(a, l, 8, 9, "#d9a868"); dentro(p, a, l); p(a + 0.1, 0.14, 14, 24, "#fff6dc"); p(a + l / 2 - 0.03, 0.06, 8, 33, marco); p(a - 0.16, l + 0.32, 3, 3, shade(marco, 0.2)) }
function toldo(p: P, a: number, l: number, z: number, c: string) { for (let i = 0; i < l * 2; i++) { const k = i % 2 ? CREAM : c; p(a + i / 2, 0.5, z, 9, k); p(a + i / 2, 0.5, z - 3, 3, shade(k, -0.2)); p(a + i / 2 + 0.06, 0.38, z - 4.4, 1.4, shade(k, -0.2)) } }

export function paintFachadas(ctx: Ctx, corner: Pt, letras: Letras) {
  const p: P = (a, l, z, h, c) => { if (l > 0 && h > 0) wallPanel(ctx, corner, "right", a, l, z, h, c) }
  const rotulo = (text: string, a: number, z: number, size: number, c: string) => letras(text, (u, v) => p(a + u * size, size * CELDA.du * 1.35, z + (5 - v - CELDA.dv) * size * 18, size * CELDA.dv * 18, c))
  const canto = (x: number, h: number, c: string) => { const q = (y: number, z: number) => at(corner, x, y, z); fillPoly(ctx, [q(0, 0), q(-0.4, 0), q(-0.4, h), q(0, h)], shade(c, -0.4)) }
  const tejado = (a: number, l: number, h: number, c: string) => { fillPoly(ctx, [at(corner, a, -0.4, h), at(corner, a + l, -0.4, h), at(corner, a + l, 0, h), at(corner, a, 0, h)], shade(c, 0.3)); p(a, l, h - 4, 4, shade(c, 0.22)); p(a, l, h - 6, 2, shade(c, -0.2)) }
  // casa de vecinos
  p(0, 6, 0, 112, "#c98f6a"); for (let z = 14; z < 108; z += 14) p(0, 6, z, 0.8, "#b87f5c"); p(0, 6, 0, 12, "#7a5a4a")
  for (const [i, a] of [0.7, 2.6, 4.5].entries()) for (const [j, z] of [30, 57, 84].entries()) { ventana(p, a, z, i * 3 + j * 7 + 1, "#f0dcc0"); balcon(p, a, z - 2, 0.8, i + j * 2) }
  p(2.2, 1.3, 0, 27, "#4a2c18"); p(2.3, 1.1, 0, 25, "#7a4a28"); p(2.82, 0.06, 0, 25, "#4a2c18"); p(2.72, 0.06, 11, 2, GOLD); p(3.7, 0.3, 11, 8, STEEL); for (let i = 0; i < 6; i++) p(3.74 + (i % 2) * 0.12, 0.08, 12 + Math.floor(i / 2) * 2.4, 1.4, INK)
  tejado(0, 6, 112, "#c98f6a"); canto(6, 112, "#c98f6a")
  // el hotel
  p(6, 9, 0, 126, "#8c3f5c"); for (let i = 6; i < 15; i += 0.75) p(i, 0.05, 44, 78, "#7d3650"); p(6, 9, 0, 40, "#5e2a40"); p(6, 9, 40, 4, GOLD)
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) ventana(p, 6.6 + i * 1.44, 74 + j * 23, 31 + i * 5 + j * 11, GOLD, 0.74, 15)
  p(6.7, 7.6, 54, 18, "#241226"); p(6.7, 7.6, 54, 1.2, GOLD); p(6.7, 7.6, 71, 1.2, GOLD); rotulo("HOTEL DANZ", 7.1, 55.5, 0.17, LIME)
  for (const a of [7.1, 12.6]) { p(a, 1.7, 9, 25, GOLD); p(a + 0.08, 1.54, 10.5, 22, "#ffd9a0"); p(a + 0.08, 1.54, 10.5, 5, "#a3552f"); p(a + 0.55, 0.4, 15.5, 11, "#36a35a"); p(a + 0.8, 0.05, 10.5, 22, GOLD) }
  p(9.3, 2.5, 38.5, 6, "#e3123d"); p(9.3, 2.5, 37, 1.6, GOLD); for (let i = 0; i < 9; i++) p(9.4 + i * 0.27, 0.12, 40.4, 2, "#fff2c2")
  tejado(6, 9, 126, "#8c3f5c"); canto(15, 126, "#8c3f5c")
  // la tienda de discos
  ladrillo(p, 15, 8, 0, 94, "#3f7f7a"); for (let i = 0; i < 3; i++) ventana(p, 15.9 + i * 2.5, 68, 61 + i * 3, CREAM, 1.2, 15)
  escaparate(p, 15.6, 3, "#17474a", (q, a) => { for (let i = 0; i < 9; i++) { const x = a + 0.12 + (i % 5) * 0.56, z = i < 5 ? 9 : 24; q(x, 0.44, z, 11, ["#e3123d", "#3b8fd1", "#ffd23f", "#7b4bc4", "#36b37e", "#ff8a3c", INK, "#ff5fa8", CREAM][i]!); q(x + 0.12, 0.2, z + 3, 5, i % 2 ? INK : CREAM) } })
  escaparate(p, 20.6, 1.9, "#17474a", (q, a) => { q(a + 0.3, 1.2, 9, 8, "#8f5a32"); const c = at(corner, a + 0.9, 0, 26); for (const [r, k] of [[9, INK], [7, "#332c40"], [3, "#e3123d"]] as const) { ctx.fillStyle = k; ctx.beginPath(); ctx.ellipse(c.x, c.y, r * 0.8, r, 0, 0, 7); ctx.fill() } })
  toldo(p, 15.5, 7.2, 48, "#ffd23f"); p(16.2, 5.6, 57.5, 9, "#17474a"); rotulo("DISCOS", 17.3, 58.4, 0.105 * 1.35, "#ffd23f")
  tejado(15, 8, 94, "#3f7f7a"); canto(23, 94, "#3f7f7a")
  // la bolera, con sus bolos en el tejado
  p(23, 10, 0, 84, "#2b4a8c"); for (let i = 0; i < 10; i++) p(23 + i, 0.5, 0, 46, "#325599"); p(23, 10, 46, 3, "#ff7ab8"); p(23, 10, 76, 2, "#ff7ab8")
  rotulo("BOLERA", 24, 54, 0.2, "#ffd23f"); p(23.6, 0.12, 50, 25, LIME); p(32.3, 0.12, 50, 25, LIME)
  for (const a of [24, 30.2]) { p(a, 2, 7, 30, "#17284f"); p(a + 0.1, 1.8, 9, 26, "#ffb8d6"); p(a + 0.1, 1.8, 9, 7, "#c98a4e"); for (let i = 0; i < 4; i++) { p(a + 0.28 + i * 0.42, 0.2, 16, 9, CREAM); p(a + 0.33 + i * 0.42, 0.1, 25, 4, CREAM); p(a + 0.33 + i * 0.42, 0.1, 24.4, 1, "#e3123d") } }
  p(27.4, 2.3, 40, 5, "#ff7ab8"); for (let i = 0; i < 8; i++) p(27.5 + i * 0.28, 0.12, 41.6, 1.8, "#fff2c2")
  tejado(23, 10, 84, "#2b4a8c"); for (const [a, k] of [[30.6, 1], [31.6, 1.3], [32.4, 0.9]] as const) { const b = at(corner, a, -0.2, 84), cut = (g: number, c: string) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(b.x, b.y - 9 * k, 5.4 * k + g, 9.4 * k + g, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(b.x, b.y - 23 * k, 3.6 * k + g, 4.6 * k + g, 0, 0, 7); ctx.fill(); ctx.fillRect(b.x - 2.6 * k - g, b.y - 21 * k, 5.2 * k + 2 * g, 8 * k) }; cut(1.2, INK); cut(0, CREAM); ctx.fillStyle = "#e3123d"; ctx.fillRect(b.x - 2.8 * k, b.y - 17.6 * k, 5.6 * k, 1.8 * k) }
  canto(33, 84, "#2b4a8c")
  // el garaje del final
  ladrillo(p, 33, 3, 0, 106, "#a8586a"); for (const [i, z] of [62, 84].entries()) { ventana(p, 33.5, z, 90 + i, CREAM); ventana(p, 34.8, z, 95 + i * 2, CREAM) }
  p(33.4, 2.2, 0, 46, "#4a4557"); for (let z = 0; z < 44; z += 3) { p(33.5, 2, z, 2.6, "#8e8a98"); p(33.5, 2, z, 0.6, "#6d6976") } tejado(33, 3, 106, "#a8586a"); canto(36, 106, "#a8586a")
  p(0, 36, 0, 2.4, "#3a3044")

  // el viaducto del metro por la izquierda, con la calle pasando por debajo
  const v: P = (a, l, z, h, c) => { if (l > 0 && h > 0) wallPanel(ctx, corner, "left", a, l, z, h, c) }
  ladrillo(v, 0, 14, 0, 66, "#8a5a50"); v(0, 14, 58, 8, "#a08c86"); v(0, 14, 57, 1.4, "#6e4a42")
  const arco = (a: number, l: number, h: number, dentro: string) => { for (let i = 0; i < 24; i++) { const t = (i + 0.5) / 12 - 1, top = h * 0.62 + Math.sqrt(1 - t * t) * h * 0.38; v(a - 0.18 + (i / 24) * (l + 0.36), (l + 0.36) / 24 + 0.02, 0, top + 4, "#d8b8a0") } for (let i = 0; i < 24; i++) { const t = (i + 0.5) / 12 - 1, top = h * 0.62 + Math.sqrt(1 - t * t) * h * 0.38; v(a + (i / 24) * l, l / 24 + 0.02, 0, top, dentro) } }
  arco(4, 6, 52, "#15101f"); for (const a of [5.2, 8.4]) { v(a, 0.34, 9, 4, "#fff2b0"); v(a - 0.1, 0.54, 8, 6, "#fff2b055") } v(6.6, 0.8, 34, 1.4, "#5a4a7a")
  arco(0.7, 2, 34, "#2a2038"); v(0.9, 1.6, 0, 12, "#6b4a7a"); arco(11.3, 2, 34, "#2a2038")
  const q = (y: number, z: number, x = 0) => at(corner, x, y, z); fillPoly(ctx, [q(0, 66), q(14, 66), q(14, 66, -0.8), q(0, 66, -0.8)], "#7a6a70"); for (let i = 0; i < 28; i++) hair(ctx, q(i / 2, 66.4, -0.1), q(i / 2, 66.4, -0.7), "#4a3a40"); for (const x of [-0.2, -0.56]) hair(ctx, q(0, 67, x), q(14, 67, x), STEEL)
}
/** El metro que cruza el viaducto: de cuando en cuando y a la misma hora en todas las pantallas. */
export const TREN = { cada: 21_000, dura: 5200, largo: 9 }
export function paintTren(ctx: Ctx, corner: Pt, ms: number) {
  const k = (ms % TREN.cada) / TREN.dura
  if (k > 1) return
  const from = -TREN.largo + k * (14 + TREN.largo), v: P = (a, l, z, h, c) => { const s = Math.max(0, a), e = Math.min(14, a + l); if (e > s) wallPanel(ctx, corner, "left", s, e - s, z, h, c) }
  for (let i = 0; i < 3; i++) { const a = from + i * 3; v(a + 0.04, 2.92, 68, 23, INK); v(a + 0.1, 2.8, 69, 20, "#e8e4ee"); v(a + 0.1, 2.8, 69, 4, "#e3123d"); v(a + 0.1, 2.8, 88, 2, "#b9b3c6"); for (let j = 0; j < 4; j++) v(a + 0.24 + j * 0.68, 0.5, 76, 9, j === 1 ? "#ffe9a8" : "#ffd98a"); v(a + 0.98, 0.08, 73, 14, "#8e8a98") }
}

// ---------- suelos ----------
export type Suelo = "acera" | "asfalto" | "hormigon" | "moqueta" | "arce" | "tierra"
export const SUELOS: Record<Suelo, [string, string]> = { acera: ["#b9b0c2", "#b1a7bb"], asfalto: ["#4a4754", "#474451"], hormigon: ["#77737f", "#716d79"], moqueta: ["#3a2f6e", "#352a66"], arce: ["#e8bd7c", "#e2b572"], tierra: ["#d9b88a", "#d2b081"] }
export const esSuelo = (s: string): s is Suelo => s in SUELOS
export function sueloDe(x: number, y: number): Suelo | "wood" {
  if (y >= 92) { if (x < 20) return "hormigon"; if (x < 44) return y < 105 && x < 39 ? "arce" : "moqueta"; return "tierra" }
  return x >= 58 ? "wood" : y >= 78 && y < 84 ? "asfalto" : "acera"
}
/** Grano de cada suelo, por encima de su cuadro. Q: un punto de la baldosa; rnd: azar fijo. */
export function granoDe(ctx: Ctx, o: Pt, x: number, y: number, kind: Suelo, base: string, h: number, Q: (u: number, v: number) => Pt, rnd: (i: number) => number) {
  if (kind === "acera") { hair(ctx, Q(0, 0), Q(1, 0), shade(base, -0.14)); hair(ctx, Q(0, 0), Q(0, 1), shade(base, -0.14)); hair(ctx, Q(0.5, 0), Q(0.5, 1), shade(base, -0.07)); hair(ctx, Q(0, 0.5), Q(1, 0.5), shade(base, -0.07)); if (h % 11 === 0) { const p = Q(rnd(1), rnd(2)); px(ctx, p.x, p.y, "#8e8399", 2.4, 1.2) } }
  if (kind === "asfalto" || kind === "hormigon") for (let i = 0; i < 9; i++) { const p = Q(rnd(i), rnd(i + 20)); px(ctx, p.x, p.y, shade(base, i % 2 ? 0.12 : -0.14), 1, 1) }
  if (kind === "hormigon") { if (x % 4 === 0) hair(ctx, Q(0, 0), Q(0, 1), shade(base, -0.2)); if (y % 4 === 0) hair(ctx, Q(0, 0), Q(1, 0), shade(base, -0.2)); if (h % 9 === 0) hair(ctx, Q(rnd(3), 0.1), Q(rnd(4), 0.9), shade(base, -0.16)) }
  if (kind === "arce") for (let i = 0; i < 4; i++) { diamond(ctx, o, x + i / 4, y, 0.25, 1, shade(base, (rnd(i) - 0.5) * 0.09)); hair(ctx, Q(i / 4, 0), Q(i / 4, 1), shade(base, -0.14)) }
  if (kind === "tierra") for (let i = 0; i < 10; i++) { const p = Q(rnd(i), rnd(i + 20)); px(ctx, p.x, p.y, shade(base, i % 2 ? 0.14 : -0.16), 1.4, 1) }
  // la moqueta de toda bolera que se precie: garabatos de colores
  if (kind === "moqueta") { const c = ["#ff5fa8", "#6ad7ff", "#ffd23f", "#d9ff6b"][h % 4]!, u = 0.2 + rnd(1) * 0.4, v = 0.2 + rnd(2) * 0.4; if (h % 3 === 0) { hair(ctx, Q(u, v), Q(u + 0.2, v + 0.1), c); hair(ctx, Q(u + 0.2, v + 0.1), Q(u + 0.1, v + 0.3), c); hair(ctx, Q(u + 0.1, v + 0.3), Q(u + 0.36, v + 0.36), c) } else if (h % 3 === 1) { const p = Q(u, v); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(p.x, p.y, 3.4, 1.8, 0, 0, 7); ctx.stroke() } }
}
/** Bordillos, línea y paso de cebra. */
export function paintCalzada(ctx: Ctx, o: Pt) {
  const { x, w } = roomDef("calle").rect
  for (const y of [77.82, 84]) { diamond(ctx, o, x, y, w, 0.18, "#e2dbe8"); for (let i = 0; i < w; i++) diamond(ctx, o, x + i, y, 0.05, 0.18, "#8e8399") }
  for (let i = 0; i < w; i += 2) if (i < 8 || i > 12) diamond(ctx, o, x + i + 0.3, 80.92, 1.2, 0.14, "#f2e9d0")
  for (let i = 0; i < 6; i++) diamond(ctx, o, x + 8.4, 78.2 + i, 3.4, 0.55, "#f2edf7")
}

// ---------- la bolera ----------
/** Las ocho pistas: dónde empieza cada una, su ancho y hasta dónde llega. */
export const PISTA = { x: 23, y: 92, paso: 2, ancho: 1.1, margen: 0.2, foul: 103.6, bolos: 94.9, n: 8 }
export const carril = (i: number) => PISTA.x + i * PISTA.paso + PISTA.margen + 0.2
export function paintPistas(ctx: Ctx, o: Pt, corner: Pt) {
  const p: P = (a, l, z, h, c) => wallPanel(ctx, corner, "right", a, l, z, h, c)
  // el fondo: la máquina de los bolos y su mural
  p(0.9, 16.2, 0, 26, "#120d1c"); p(0.9, 16.2, 26, 26, "#17284f"); for (let i = 0; i < 16; i++) { p(0.9 + i * 1.0125, 0.5, 26, 26, "#1d3260"); p(1 + i * 1.0125, 0.3, 30 + (i % 3) * 6, 4, ["#ff5fa8", "#ffd23f", "#6ad7ff"][i % 3]!) } p(0.9, 16.2, 25, 1.6, "#ff7ab8"); p(0.9, 16.2, 51, 1.6, "#ff7ab8")
  diamond(ctx, o, 22, 92, 17, 11.6, "#2a2140")
  for (let i = 0; i < PISTA.n; i++) {
    const x = carril(i), len = PISTA.foul - 92
    diamond(ctx, o, x - 0.24, 92, PISTA.ancho + 0.48, len, "#4a4557"); diamond(ctx, o, x - 0.2, 92, 0.16, len, "#15101f"); diamond(ctx, o, x + PISTA.ancho + 0.04, 92, 0.16, len, "#15101f")
    for (let k = 0; k < 5; k++) diamond(ctx, o, x + (k * PISTA.ancho) / 5, 92, PISTA.ancho / 5, len, shade("#ecc386", ((k * 7 + i) % 3) * 0.04 - 0.05)); diamond(ctx, o, x + 0.1, 92, 0.14, len, "#fbe6bf")
    for (let k = -2; k <= 2; k++) { const a = at(o, x + PISTA.ancho / 2 + k * 0.2, 99.4 + Math.abs(k) * 0.34, 0); fillPoly(ctx, [{ x: a.x + 2.4, y: a.y - 1.6 }, { x: a.x - 1.6, y: a.y - 0.2 }, { x: a.x + 0.8, y: a.y + 1.4 }], "#e3123d") }
    diamond(ctx, o, x - 0.24, PISTA.foul - 0.12, PISTA.ancho + 0.48, 0.12, "#e3123d")
    // separadores entre pistas
    box(ctx, o, x - 0.44, 92, 0, 0.14, len, 2.4, C(i % 2 ? "#ff7ab8" : "#3fb8ff"))
  }
}
