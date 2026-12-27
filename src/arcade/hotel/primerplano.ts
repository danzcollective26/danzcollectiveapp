/** Los objetos que se juegan, dibujados de cerca. Lienzo de 200 × 190; cada escena pinta y dice qué se ha tocado. */
type Ctx = CanvasRenderingContext2D
export const ANCHO = 200, ALTO = 190
const INK = "#17131c", CREAM = "#fffdf5", GOLD = "#e8b93c", STEEL = "#aeb4c2", WOOD = "#a5673a", COAL = "#2b2833"
export const COLORES = ["#ff5fa8", "#ff8a3c", "#ffd23f", "#d9ff6b", "#5fe07a", "#6ad7ff", "#7b9cff", "#b18cff"]
const TAU = Math.PI * 2, clamp = (v: number) => Math.max(0, Math.min(1, v)), mix = (a: number, b: number, k: number) => a + (b - a) * k

// ---------- pinceles ----------
export function disc(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, ink = 1.6) {
  c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); c.fillStyle = fill; c.fill()
  if (ink) { c.lineWidth = ink; c.strokeStyle = INK; c.stroke() }
}
export function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string, ink = 1.6) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill()
  if (ink) { c.lineWidth = ink; c.strokeStyle = INK; c.stroke() }
}
export function stick(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string) {
  c.lineCap = "round"
  for (const [k, s] of [[w + 3, INK], [w, color]] as const) { c.lineWidth = k; c.strokeStyle = s; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke() }
}
export function star(c: Ctx, x: number, y: number, r: number, color: string, turn = 0, ink = true) {
  c.beginPath(); for (let i = 0; i < 16; i++) { const a = turn + (i / 16) * TAU, k = i % 2 ? r * 0.55 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k) } c.closePath()
  c.fillStyle = color; c.fill(); if (ink) { c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke() }
}
/** La flor de DANZ, en los parches y los escudos. */
export function flor(c: Ctx, x: number, y: number, r: number, color: string) {
  for (let i = 0; i < 6; i++) disc(c, x + Math.cos((i / 6) * TAU) * r * 0.62, y + Math.sin((i / 6) * TAU) * r * 0.62, r * 0.36, r * 0.36, color, 0)
  disc(c, x, y, r * 0.3, r * 0.3, CREAM, 0)
}
function cilindro(c: Ctx, x: number, y: number, rx: number, ry: number, h: number, color: string, skin = CREAM) {
  c.beginPath(); c.moveTo(x - rx, y); c.lineTo(x - rx, y + h); c.ellipse(x, y + h, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + rx, y); c.closePath()
  c.fillStyle = color; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke()
  c.fillStyle = "#0003"; c.fillRect(x + rx * 0.45, y + ry * 0.5, rx * 0.5, h); c.fillStyle = "#fff4"; c.fillRect(x - rx * 0.8, y + ry * 0.6, 3, h - 2)
  for (const k of [-0.62, 0, 0.62]) box(c, x + rx * k - 1.6, y + ry * 0.8 + h * 0.25, 3.2, h * 0.45, 1.2, GOLD, 1)
  disc(c, x, y, rx, ry, STEEL); disc(c, x, y, rx * 0.84, ry * 0.82, skin, 1)
}
function plato(c: Ctx, x: number, y: number, rx: number, ry: number, k: number, now: number) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(now / 24) * 0.16 * k - 0.05)
  disc(c, 0, 0, rx, ry, GOLD); disc(c, 0, 0, rx * 0.7, ry * 0.66, "#f4cf62", 0); disc(c, 0, -0.5, rx * 0.4, ry * 0.36, GOLD, 0); disc(c, 0, -ry * 0.25, rx * 0.18, ry * 0.42, "#fbe39a", 1)
  c.fillStyle = "#fff8"; c.fillRect(-rx * 0.6, -ry * 0.45, rx * 0.3, 1.6); c.restore()
}

// ---------- instrumentos ----------
export type Instrumento = {
  /** Qué suena donde se toca, o -1. */
  hit: (x: number, y: number) => number
  /** Dónde está cada sonido, para que vayan las baquetas. */
  at: Array<[x: number, y: number]>
  /** Con las cuerdas y las teclas se puede pasar el dedo. */
  roza?: boolean
  baquetas?: "madera" | "bola"
  pinta: (c: Ctx, now: number, k: (n: number) => number) => void
}
const elipse = (x: number, y: number, cx: number, cy: number, rx: number, ry: number) => Math.hypot((x - cx) / rx, (y - cy) / ry)
/** Ocho columnas iguales entre dos orillas. */
const columna = (x0: number, w: number) => (x: number) => { const n = Math.floor((x - x0) / w); return n >= 0 && n < 8 ? n : -1 }

const KIT: Array<[x: number, y: number, rx: number, ry: number]> = [[100, 132, 41, 41], [35, 116, 34, 19], [33, 58, 31, 15], [102, 30, 27, 13], [35, 116, 22, 10], [76, 74, 25, 14], [165, 122, 29, 17], [160, 52, 37, 16]]
const bateria: Instrumento = {
  baquetas: "madera", at: [[100, 128], [35, 103], [33, 56], [102, 28], [35, 116], [76, 72], [165, 120], [160, 50]],
  hit: (x, y) => {
    for (const n of [7, 2, 3, 5, 4, 1, 6, 0]) { const [a, b, rx, ry] = KIT[n]!; if (elipse(x, y, a, b, rx, ry) <= 1) return n }
    if (x < 66 && y > 105 && y < 165) return 4
    return x > 136 && y > 105 && y < 175 ? 6 : -1
  },
  pinta(c, now, k) {
    disc(c, 100, 172, 98, 17, "#3b2863", 0); disc(c, 100, 172, 88, 13, "#4d3480", 0)
    for (const [x, y] of [[33, 58], [160, 52], [102, 32]] as const) { stick(c, x, y, x, 168, 1.6, STEEL); stick(c, x, 158, x - 11, 176, 1.6, STEEL); stick(c, x, 158, x + 11, 176, 1.6, STEEL) }
    const b = 1 + k(0) * 0.05
    disc(c, 107, 130, 42 * b, 42 * b, "#7e1430"); disc(c, 100, 132, 42 * b, 42 * b, "#e3123d"); disc(c, 100, 132, 36 * b, 36 * b, CREAM, 1.2); flor(c, 100, 132, 22 * b, "#ff5fa8")
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; box(c, 100 + Math.cos(a) * 39 * b - 2, 132 + Math.sin(a) * 39 * b - 2, 4, 4, 1, GOLD, 0.8) }
    stick(c, 76, 88, 92, 98, 2, STEEL); cilindro(c, 76, 72 + k(5) * 2, 23, 11, 17, "#e3123d", k(5) > 0.2 ? "#ffd9ec" : CREAM)
    for (const x of [18, 52]) stick(c, x, 138, x, 174, 1.8, STEEL); cilindro(c, 35, 116 + k(4) * 2, 27, 13, 15, "#c9ced9", k(4) > 0.2 ? "#ffd9ec" : CREAM)
    if (k(1) > 0) { c.beginPath(); c.ellipse(35, 116, 27, 13, 0, 0, TAU); c.lineWidth = 3; c.strokeStyle = COLORES[1]!; c.stroke() }
    for (const x of [142, 188]) stick(c, x, 160, x, 178, 1.8, STEEL); cilindro(c, 165, 120 + k(6) * 2, 28, 14, 38, "#e3123d", k(6) > 0.2 ? "#ffd9ec" : CREAM)
    plato(c, 33, 61, 27, 7, 0, now); plato(c, 33, 57 + k(2) * 3, 27, 7, k(2) * 0.4, now); plato(c, 102, 30, 24, 7, k(3), now); plato(c, 160, 51, 35, 10, k(7), now)
  },
}
const teclaX = columna(12, 22), NEGRAS = [0, 1, 3, 5, 6]
const piano: Instrumento = {
  roza: true, at: Array.from({ length: 8 }, (_, i) => [23 + i * 22, 150]), hit: (x, y) => (y > 84 && y < 182 ? teclaX(x) : -1),
  pinta(c, now, k) {
    box(c, 2, 22, 196, 168, 5, "#6d3f22"); box(c, 0, 16, 200, 10, 3, "#8a5230"); box(c, 9, 32, 182, 44, 3, "#7d4a29"); for (const y of [38, 50, 63]) { c.fillStyle = "#0002"; c.fillRect(12, y, 176, 1) }
    box(c, 66, 30, 33, 42, 1, CREAM); box(c, 101, 30, 33, 42, 1, "#f1ecdf")
    for (const x of [70, 105]) for (let i = 0; i < 4; i++) { c.fillStyle = "#8b8494"; c.fillRect(x, 36 + i * 9, 25, 0.8); c.fillRect(x, 38.4 + i * 9, 25, 0.8); disc(c, x + 4 + ((i * 7 + x) % 18), 37 + i * 9, 1.7, 1.4, INK, 0) }
    for (const x of [30, 170]) { box(c, x - 3, 0, 6, 16, 1, CREAM); const f = Math.sin(now / 130 + x) * 0.8; disc(c, x + f, -5, 5, 8, "#ffd23f33", 0); disc(c, x + f * 0.5, -4, 2.4, 4.6, "#ffb13c", 0) }
    c.fillStyle = "#b3123a"; c.fillRect(10, 82, 180, 4); c.fillStyle = INK; c.fillRect(10, 86, 180, 96)
    for (let i = 0; i < 8; i++) {
      const p = k(i), x = 12.5 + i * 22, y = 87 + p * 4
      box(c, x, y, 21, 90, 2.5, p > 0.1 ? "#fff3c9" : CREAM, 1); if (p < 0.4) { c.fillStyle = "#cfc6bb"; c.fillRect(x + 1, y + 84, 19, 5) }
      if (p > 0) { c.globalAlpha = p; disc(c, x + 10.5, y + 72, 6, 6, COLORES[i]!, 0); c.globalAlpha = 1 }
    }
    for (const i of NEGRAS) { box(c, 28 + i * 22, 86, 13, 50, 2, INK, 1); c.fillStyle = "#4a4456"; c.fillRect(31 + i * 22, 88, 5, 40) }
    box(c, 2, 180, 196, 10, 2, "#8a5230")
  },
}
const synth: Instrumento = {
  at: Array.from({ length: 8 }, (_, i) => [34 + (i % 4) * 44, i < 4 ? 160 : 116]),
  hit: (x, y) => { const a = Math.floor((x - 12) / 44), b = y > 138 ? 0 : 1; return a >= 0 && a < 4 && y > 94 && y < 184 ? a + b * 4 : -1 },
  pinta(c, now, k) {
    box(c, 2, 32, 196, 158, 9, "#3a3444"); box(c, 5, 35, 190, 152, 7, COAL, 0); for (const x of [0, 192]) box(c, x, 38, 8, 146, 3, WOOD)
    box(c, 14, 42, 92, 42, 4, "#0d1f1a"); let on = 0; for (let i = 0; i < 8; i++) on = Math.max(on, k(i))
    c.beginPath(); for (let x = 0; x <= 84; x++) { const y = 63 + Math.sin(x / 5 + now / 90) * (2 + on * 13) * Math.sin((x / 84) * Math.PI); if (x) c.lineTo(18 + x, y); else c.moveTo(18, y) } c.strokeStyle = "#d9ff6b"; c.lineWidth = 1.8; c.stroke()
    for (let i = 0; i < 6; i++) { const x = 122 + (i % 3) * 25, y = 52 + Math.floor(i / 3) * 22, a = -2.2 + i * 0.7 + on * 0.5; disc(c, x, y, 8, 8, "#514a5e"); stick(c, x, y, x + Math.cos(a) * 5, y + Math.sin(a) * 5, 1.2, CREAM) }
    for (let i = 0; i < 8; i++) {
      const [x, y] = synth.at[i]!, p = k(i)
      if (p > 0) { c.globalAlpha = p * 0.5; box(c, x - 24, y - 23, 48, 46, 9, COLORES[i]!, 0); c.globalAlpha = 1 }
      box(c, x - 19, y - 17, 38, 37, 5, INK, 0); box(c, x - 19, y - 19 + p * 3, 38, 36, 5, COLORES[i]!); box(c, x - 15, y - 16 + p * 3, 30, 5, 2, p > 0.2 ? "#fff" : "#fff6", 0)
    }
  },
}
const guitarra: Instrumento = {
  roza: true, at: Array.from({ length: 8 }, (_, i) => [44 + i * 16, 118]), hit: (x, y) => (y > 4 ? columna(36, 16)(x) : -1),
  pinta(c, now, k) {
    c.beginPath(); c.moveTo(66, 34); c.bezierCurveTo(12, 18, -4, 62, 22, 90); c.bezierCurveTo(-26, 118, -10, 214, 100, 212); c.bezierCurveTo(210, 214, 226, 118, 178, 90); c.bezierCurveTo(204, 62, 188, 18, 134, 34); c.closePath()
    c.fillStyle = "#d98a3c"; c.fill(); c.lineWidth = 7; c.strokeStyle = "#7a3f1c"; c.stroke(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke()
    c.lineWidth = 1; c.strokeStyle = "#0000001c"; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(20 + i * 20, 50); c.quadraticCurveTo(26 + i * 18, 120, 20 + i * 20, 188); c.stroke() }
    disc(c, 100, 104, 52, 40, "#7a3f1c"); disc(c, 100, 104, 48, 36.5, CREAM, 0); disc(c, 100, 104, 45, 34, "#3a1c10")
    for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; disc(c, 100 + Math.cos(a) * 50, 104 + Math.sin(a) * 38.3, 1.3, 1.3, COLORES[i % 8]!, 0) }
    box(c, 34, -6, 132, 66, 3, "#4a2716"); for (const y of [12, 34, 54]) { c.fillStyle = STEEL; c.fillRect(35, y, 130, 2.4) } for (const x of [66, 100, 134]) disc(c, x, 24, 3, 3, CREAM, 0)
    box(c, 28, 158, 144, 15, 4, "#4a2716"); box(c, 34, 156, 132, 4, 2, CREAM, 1)
    for (let i = 0; i < 8; i++) {
      const x = 44 + i * 16, p = k(i), sway = Math.sin(now / 9 + i) * p * 4.5; c.beginPath(); c.moveTo(x, -4); c.quadraticCurveTo(x + sway * 2, 80, x, 159)
      c.lineWidth = 3.6 - i * 0.2; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.1 - i * 0.14; c.strokeStyle = p > 0.05 ? COLORES[i]! : i < 4 ? "#e0b45c" : "#f1ecdf"; c.stroke(); disc(c, x, 165, 2.6, 2.6, CREAM, 1)
    }
  },
}
const xilofono: Instrumento = {
  roza: true, baquetas: "bola", at: Array.from({ length: 8 }, (_, i) => [20 + i * 23, 108]), hit: (x, y) => (y > 34 && y < 184 ? columna(8.5, 23)(x) : -1),
  pinta(c, now, k) {
    disc(c, 100, 178, 96, 11, "#0004", 0)
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(2, 108 + s * 50); c.lineTo(198, 108 + s * 28); c.lineTo(198, 108 + s * 28 + 11); c.lineTo(2, 108 + s * 50 + 11); c.closePath(); c.fillStyle = WOOD; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke() }
    for (let i = 0; i < 8; i++) { const h = 142 - i * 10, p = k(i), x = 10.5 + i * 23, y = 108 - h / 2 + Math.sin(now / 14) * p * 2.4; box(c, x + 1, y + 4, 19, h, 5, INK, 0); box(c, x, y, 19, h, 5, COLORES[i]!); box(c, x + 3, y + 5, 4, h - 10, 2, p > 0.1 ? "#fff" : "#fff7", 0); for (const s of [-1, 1]) disc(c, x + 9.5, 108 + s * (h / 2 - 13), 2.6, 2.6, STEEL, 1) }
  },
}
const bombo: Instrumento = {
  baquetas: "bola", at: [[100, 116], [100, 45], [100, 116], [34, 32], [100, 116], [142, 142], [100, 116], [166, 32]],
  hit: (x, y) => { if (elipse(x, y, 34, 32, 34, 18) <= 1) return 3; if (elipse(x, y, 166, 32, 34, 18) <= 1) return 7; const d = Math.hypot(x - 100, y - 116); return d < 36 ? 0 : d < 59 ? 5 : d < 76 ? 1 : -1 },
  pinta(c, now, k) {
    for (const x of [34, 166]) { stick(c, x, 32, x, 176, 2, STEEL); stick(c, x - 12, 180, x + 12, 180, 2, STEEL) }
    stick(c, 66, 168, 48, 186, 6, WOOD); stick(c, 134, 168, 152, 186, 6, WOOD)
    const b = 1 + k(0) * 0.035 + k(5) * 0.02; disc(c, 108, 114, 70, 70, "#7e1430"); disc(c, 100, 116, 71, 71, "#e3123d"); disc(c, 100, 116, 61, 61, STEEL); disc(c, 100, 116, 58 * b, 58 * b, CREAM, 1); flor(c, 100, 116, 34 * b, "#e3123d")
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; disc(c, 100 + Math.cos(a) * 66, 116 + Math.sin(a) * 66, 2.8, 2.8, k(1) > 0.1 ? CREAM : GOLD, 1) }
    plato(c, 34, 32, 32, 10, k(3), now); plato(c, 166, 32, 32, 10, k(7), now)
  },
}
export const INSTRUMENTOS: Record<string, Instrumento> = { bateria, piano, synth, guitarra, xilofono, bombo }

/** Las dos manos con baquetas: cada una baja a lo último que ha tocado. */
export function baquetas(c: Ctx, tipo: "madera" | "bola", manos: Array<{ x: number; y: number; k: number }>) {
  manos.forEach(({ x, y, k }, i) => {
    const s = i ? 1 : -1, e = k ** 0.5, tx = mix(100 + s * 34, x, e), ty = mix(150, y, e), hx = mix(100 + s * 62, x + s * 34, e), hy = 204
    stick(c, hx, hy, tx, ty, 3.4, "#e2b878"); disc(c, tx, ty, tipo === "bola" ? 6.5 : 3.4, tipo === "bola" ? 6.5 : 3.4, tipo === "bola" ? "#ff5fa8" : "#f1d3a0")
  })
}
export type Vuelo = { x: number; y: number; n: number; born: number }
/** Notas de color que suben de lo que suena. */
export function vuelan(c: Ctx, list: Vuelo[], now: number) {
  for (const v of list) {
    const k = (now - v.born) / 900; if (k >= 1) continue
    const x = v.x + Math.sin(k * 7 + v.n) * 6, y = v.y - 12 - k * 62; c.globalAlpha = Math.min(1, (1 - k) * 2)
    stick(c, x + 3.4, y, x + 3.4, y - 13, 1.4, COLORES[v.n]!); disc(c, x, y, 4.2, 3.2, COLORES[v.n]!, 1.2); stick(c, x + 3.4, y - 13, x + 8, y - 9, 1.4, COLORES[v.n]!); c.globalAlpha = 1
  }
}

// ---------- pruebas ----------
/** k: por dónde va el pulso (0 a 1, lo bueno en el medio). n: lo sacado, cuando ya se ha tirado. t: ms desde que se tocó. */
export type Tirada = { k: number; n: number | null; t: number; now: number }
export type Prueba = { pista: string; /** Cuándo llega el golpe, en ms. */ golpe: number; boton: string; pinta: (c: Ctx, s: Tirada) => void }

const martillo: Prueba = {
  pista: "Toca cuando el aro encaje en el botón", golpe: 300, boton: "Dar el martillazo",
  pinta(c, { k, n, t, now }) {
    const hit = n !== null && t > 300, up = hit ? (n! / 10) * Math.sin(clamp((t - 300) / 1100) * Math.PI) ** 0.6 : 0, top = hit ? (n! / 10) * clamp((t - 300) / 420) : 0
    disc(c, 104, 176, 96, 13, "#0004", 0)
    box(c, 134, 24, 42, 150, 4, "#e3123d"); box(c, 139, 30, 32, 138, 3, CREAM); for (let i = 0; i < 10; i++) { const on = top * 10 > i + 0.2; box(c, 143, 155 - i * 13.4, 7, 9, 2, on ? ["#5fe07a", "#5fe07a", "#5fe07a", "#d9ff6b", "#d9ff6b", "#ffd23f", "#ffd23f", "#ff8a3c", "#ff8a3c", "#ff5fa8"][i]! : "#cfc6bb", 1) }
    box(c, 156, 32, 8, 134, 3, COAL, 1); box(c, 152, 156 - up * 124, 16, 9, 3, GOLD)
    const ring = hit && n === 10 && t < 1500 ? Math.sin(now / 22) * 0.2 : 0
    if (ring) star(c, 155, 13, 25, "#ffd23f", now / 400)
    c.save(); c.translate(155, 2); c.rotate(ring); c.beginPath(); c.moveTo(-14, 20); c.quadraticCurveTo(-11, 0, 0, 0); c.quadraticCurveTo(11, 0, 14, 20); c.closePath(); c.fillStyle = GOLD; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); disc(c, 0, 21, 3.4, 3.4, "#b98a1f"); c.restore()
    box(c, 74, 166, 70, 8, 3, COAL); box(c, 40, 154, 64, 20, 5, "#5b2a86"); const down = hit && t < 700 ? 5 : 0; box(c, 46, 146 + down, 52, 12, 5, "#7e1430"); disc(c, 72, 146 + down, 26, 10, "#e3123d"); disc(c, 66, 143 + down, 9, 2.6, "#ff7d95", 0)
    if (n === null) { const r = 0.3 + k * 1.4; c.beginPath(); c.ellipse(72, 146, 26 * r, 10 * r, 0, 0, TAU); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2.8; c.strokeStyle = Math.abs(k - 0.5) < 0.09 ? "#d9ff6b" : CREAM; c.stroke() }
    if (hit && t < 520) star(c, 72, 134, 12 + n! * 2.4, "#ffd23f", 0.2)
    // el mazo: coge impulso, baja y se queda
    const q = n === null ? 0 : t < 150 ? -0.2 * (t / 150) : t < 300 ? mix(-0.2, 1, ((t - 150) / 150) ** 2) : 1, a = mix(-1.42, -0.5, q)
    c.save(); c.translate(18, 168); c.rotate(a + Math.PI / 2); stick(c, 0, 0, 0, -66, 5, "#c98a4e"); box(c, -20, -84, 40, 24, 5, "#8a5230"); for (const x of [-20, 13]) box(c, x, -85, 7, 26, 2, STEEL); c.restore()
    disc(c, 18, 168, 7, 7, "#f0c39a")
  },
}
const pato = (c: Ctx, x: number, y: number, color: string, s = 1) => { disc(c, x, y, 13 * s, 8.5 * s, color); c.beginPath(); c.moveTo(x - 11 * s, y - 2 * s); c.lineTo(x - 17 * s, y - 9 * s); c.lineTo(x - 7 * s, y - 6 * s); c.closePath(); c.fillStyle = color; c.fill(); disc(c, x + 7 * s, y - 11 * s, 7 * s, 7 * s, color); disc(c, x + 15 * s, y - 10 * s, 4.4 * s, 2.4 * s, "#ff8a3c", 1.2); disc(c, x + 9 * s, y - 13 * s, 1.5 * s, 1.9 * s, INK, 0); disc(c, x - 2 * s, y - 1 * s, 6 * s, 3.4 * s, "#0002", 0) }
const PATOS = Array.from({ length: 10 }, (_, i) => ({ x: 26 + (i % 5) * 37, y: i < 5 ? 82 : 122 }))
const mirilla = (c: Ctx, x: number, y: number, bien: boolean) => { const color = bien ? "#d9ff6b" : CREAM; for (const [w, s] of [[5, INK], [2.6, color]] as const) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.arc(x, y, 12, 0, TAU); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { c.moveTo(x + a * 7, y + b * 7); c.lineTo(x + a * 18, y + b * 18) } c.stroke() } }
const patitos: Prueba = {
  pista: "Toca cuando apuntes al pato dorado", golpe: 320, boton: "Lanzar la pelota",
  pinta(c, { k, n, t, now }) {
    box(c, 4, 20, 192, 168, 4, "#2a4a86"); for (let i = 0; i < 7; i++) star(c, 20 + i * 27, 46 + (i % 2) * 9, 4, "#ffd23f99", 0, false)
    const aim = 100 + (k - 0.5) * 170, hit = n !== null && t > 320, caen = new Set(hit ? PATOS.map((p, i) => ({ i, d: Math.abs(p.x - aim) + (i === 7 ? -50 : 0) })).sort((a, b) => a.d - b.d).slice(0, n!).map((q) => q.i) : [])
    PATOS.forEach((p, i) => {
      const f = caen.has(i) ? clamp((t - 320 - (Math.abs(p.x - aim) * 1.6)) / 220) : 0, bob = Math.sin(now / 260 + i) * 1.6
      if (f < 1) { c.save(); c.translate(p.x, p.y + 12); c.scale(1, 1 - f); pato(c, 0, -14 + bob, i === 7 ? "#ffd23f" : i % 2 ? "#ff8fc4" : "#f7f3ff", 0.95); c.restore() }
      if (i === 4 || i === 9) { const y = i === 4 ? 92 : 132; c.beginPath(); c.moveTo(5, y + 16); for (let x = 5; x <= 195; x += 5) c.lineTo(x, y + Math.sin(x / 9 + now / 300 + i) * 2.6); c.lineTo(195, y + 16); c.closePath(); c.fillStyle = i === 4 ? "#3fa9ea" : "#6ad7ff"; c.fill(); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke() }
    })
    box(c, 0, 146, 200, 44, 4, "#e3123d"); for (let i = 0; i < 5; i++) { c.fillStyle = CREAM; c.fillRect(20 + i * 40, 148, 20, 41) } box(c, -2, 142, 204, 9, 3, WOOD)
    for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(i * 25, 6); c.lineTo(i * 25 + 25, 6); c.lineTo(i * 25 + 25, 26); c.arc(i * 25 + 12.5, 26, 12.5, 0, Math.PI); c.closePath(); c.fillStyle = i % 2 ? CREAM : "#e3123d"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke() }
    if (n === null) { mirilla(c, aim, 112, Math.abs(k - 0.5) < 0.09); disc(c, 100, 178, 12, 12, "#d9ff6b") }
    else if (t < 700) { const u = clamp(t / 320), back = clamp((t - 320) / 380); disc(c, mix(100, aim, u) + back * (k - 0.5) * 60, mix(178, 112, u) - Math.sin(u * Math.PI) * 34 + back * back * 90, mix(12, 6, u), mix(12, 6, u), "#d9ff6b"); if (t > 320 && t < 480) star(c, aim, 112, 20, "#ffd23f") }
  },
}
const canasta: Prueba = {
  pista: "Toca cuando apuntes al aro", golpe: 560, boton: "Lanzar a canasta",
  pinta(c, { k, n, t }) {
    const aim = 100 + (k - 0.5) * 180, dentro = n !== null && n >= 7, aro = n !== null && n >= 4 && n < 7
    box(c, 94, 0, 12, 24, 0, COAL); box(c, 46, 6, 108, 66, 4, CREAM); c.lineWidth = 3; c.strokeStyle = "#e3123d"; c.strokeRect(51, 11, 98, 56); c.strokeRect(80, 30, 40, 30); flor(c, 64, 24, 8, "#ff5fa8")
    const bola = (x: number, y: number, r: number, turn: number) => { disc(c, x, y, r, r, "#ff8a3c"); c.save(); c.translate(x, y); c.rotate(turn); c.lineWidth = 1.4; c.strokeStyle = INK; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.moveTo(-r * 0.75, -r * 0.66); c.quadraticCurveTo(0, 0, -r * 0.75, r * 0.66); c.moveTo(r * 0.75, -r * 0.66); c.quadraticCurveTo(0, 0, r * 0.75, r * 0.66); c.stroke(); c.restore() }
    let ball: (() => void) | null = null, delante = true
    if (n !== null) {
      const u = t / 560, tx = dentro ? 100 : aro ? 100 + Math.sign(k - 0.5 || 1) * 21 : aim
      if (u < 1) { ball = () => bola(mix(100, tx, u), mix(166, 70, u) - Math.sin(u * Math.PI) * 62, mix(20, 12, u), u * 6) }
      else { const v = (t - 560) / 1000; delante = !dentro || v > 0.3; ball = () => bola(tx + (dentro ? 0 : Math.sign(k - 0.5 || 1) * v * (aro ? 120 : 60)), 70 + (dentro ? v * 150 : aro ? -v * 90 + v * v * 330 : v * v * 260), 12, 6 + v * 5) }
    }
    if (ball && !delante) ball()
    const swish = dentro && t > 560 && t < 1000 ? Math.sin((t - 560) / 50) * 4 : 0
    c.lineWidth = 1.5; c.strokeStyle = CREAM; for (let i = 0; i <= 6; i++) { const x = 78 + i * 7.4; c.beginPath(); c.moveTo(x, 78); c.lineTo(86 + ((i + 1) % 7) * 4.6 + swish, 112); c.moveTo(x, 78); c.lineTo(86 + Math.max(0, i - 1) * 4.6 + swish, 112); c.stroke() }
    for (const [w, s] of [[7, INK], [4, "#ff5a2c"]] as const) { c.beginPath(); c.ellipse(100, 77, 24, 7, 0, 0, TAU); c.lineWidth = w; c.strokeStyle = s; c.stroke() }
    if (ball && delante) ball()
    if (n === null) {
      const bien = Math.abs(k - 0.5) < 0.09; for (let i = 1; i < 9; i++) { const u = i / 9; disc(c, mix(100, aim, u), mix(166, 70, u) - Math.sin(u * Math.PI) * 62, 2.6, 2.6, bien ? "#d9ff6b" : CREAM, 1) }
      mirilla(c, aim, 70, bien); bola(100, 166, 20, 0)
    }
  },
}
const DIANA = [["#17131c", 70], ["#fffdf5", 62], ["#2b2833", 50], ["#fffdf5", 38], ["#5fe07a", 27], ["#e3123d", 15], ["#ffd23f", 6]] as const
const diana: Prueba = {
  pista: "Toca cuando la mira pase por el centro", golpe: 240, boton: "Lanzar el dardo",
  pinta(c, { k, n, t, now }) {
    const x = 100 + (k - 0.5) * 168, y = 82 + Math.sin(k * TAU) * 26, hit = n !== null && t > 240, j = hit && t < 460 ? Math.sin(now / 14) * 1.6 : 0
    c.save(); c.translate(j, 0); disc(c, 100, 82, 78, 78, WOOD); for (const [f, r] of DIANA) disc(c, 100, 82, r, r, f, 1)
    c.lineWidth = 0.9; c.strokeStyle = "#17131c88"; for (let i = 0; i < 20; i++) { const a = ((i + 0.5) / 20) * TAU; c.beginPath(); c.moveTo(100 + Math.cos(a) * 16, 82 + Math.sin(a) * 16); c.lineTo(100 + Math.cos(a) * 62, 82 + Math.sin(a) * 62); c.stroke() } c.restore()
    if (n === null) mirilla(c, x, y, Math.abs(k - 0.5) < 0.05)
    const dardo = (px: number, py: number, s: number, a: number) => { c.save(); c.translate(px, py); c.rotate(a); c.scale(s, s); stick(c, 0, 0, 0, 12, 1.2, STEEL); box(c, -3, 10, 6, 17, 2, "#7b4bc4"); stick(c, 0, 27, 0, 36, 1.6, COAL); for (const q of [-1, 1]) { c.beginPath(); c.moveTo(0, 32); c.lineTo(q * 9, 40); c.lineTo(q * 9, 50); c.lineTo(0, 45); c.closePath(); c.fillStyle = "#ff5fa8"; c.fill(); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke() } c.restore() }
    if (n === null) dardo(128, 130, 1.2, -0.3); else { const u = clamp(t / 240); dardo(mix(128, x, u) + j, mix(130, y, u), mix(1.2, 0.72, u), mix(-0.3, 0, u)); if (hit && t < 420 && n >= 7) { c.globalAlpha = 0.9; star(c, x, y - 4, 13, "#ffd23f"); c.globalAlpha = 1; dardo(x + j, y, 0.72, 0) } }
  },
}
const saco: Prueba = {
  pista: "Pega cuando el saco esté recto", golpe: 170, boton: "Pegar al saco",
  pinta(c, { k, n, t, now }) {
    const hit = n !== null && t > 170, v = (t - 170) / 1000, a = hit ? Math.sin(v * 9) * Math.exp(-v * 2) * (0.08 + n! * 0.045) : (0.5 - k) * 1.35
    if (n === null) { c.setLineDash([5, 5]); c.lineWidth = 2.4; c.strokeStyle = Math.abs(k - 0.5) < 0.09 ? "#d9ff6b" : "#fffdf566"; c.beginPath(); c.roundRect(70, 30, 60, 116, 16); c.stroke(); c.setLineDash([]) }
    c.save(); c.translate(100, -30); c.rotate(a); for (let y = 24; y < 58; y += 7) { c.lineWidth = 2.4; c.strokeStyle = STEEL; c.beginPath(); c.ellipse(0, y, 3, 4.6, 0, 0, TAU); c.stroke() }
    const s = hit && t < 330 ? 1 : 0; box(c, -28 - s * 3, 62, 56 + s * 6, 112, 14, "#c22040"); c.fillStyle = "#fff3"; c.fillRect(-20, 74, 6, 88); c.fillStyle = "#0003"; c.fillRect(13, 70, 11, 96); for (const y of [82, 142]) { c.fillStyle = CREAM; c.fillRect(-27, y, 54, 6) } flor(c, 0, 116, 15, "#ffd23f"); box(c, -28, 58, 56, 9, 4, COAL); c.restore()
    if (hit && t < 420) star(c, 100, 92, 14 + n! * 2.6, n! >= 7 ? "#ffd23f" : CREAM, now / 500)
    const guante = (x: number, y: number, m: number, r: number) => { c.save(); c.translate(x, y); c.scale(m * r, r); box(c, -13, 14, 26, 22, 4, CREAM); disc(c, 0, 0, 21, 20, "#e3123d"); disc(c, -15, 4, 8, 11, "#c22040"); disc(c, 5, -9, 8, 4, "#ff7d95", 0); c.restore() }
    const u = n === null ? 0 : t < 170 ? (t / 170) ** 2 : Math.max(0, 1 - (t - 170) / 260), idle = Math.sin(now / 220) * 2
    guante(46, 156 + idle, -1, 1); guante(mix(154, 112, u), mix(156 - idle, 100, u), 1, mix(1, 0.82, u))
  },
}
export const PRUEBAS: Record<string, Prueba> = { martillo, canasta, diana, saco, patitos }
/** Cuánto dura una tirada antes de poder repetir. */
export const DURACION = 1550
