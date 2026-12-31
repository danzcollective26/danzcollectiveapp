/** El Estadio al aire libre: gradas, focos, vallas y marcador. La grada se pinta con la sala; el público, en cada fotograma. */
import { box, diamond, fillPoly, px, shade, wallPanel, type Ctx, type Pt } from "../idle/studio/pixel.ts"
import { blocks, CELDA, largoDe } from "./letras.ts"
import { at, C } from "./pincel.ts"
import type { Rect } from "./plano.ts"

/** Filas de grada, lo que sube la primera y lo que sube cada una. */
const FILAS = 3, BASE = 17, SUBE = 15
/** Lo que la grada se sale de la sala por detrás, para el lienzo. */
export const VUELO = 3.6
/** El marcador, sobre postes detrás de la última fila. */
export const MARCADOR = { along: 32.2, len: 8.8, y: -3.2, z: 76, h: 40 }
const PUERTA = 14, ASIENTOS = ["#3fb8ff", "#ff5fa8"], INK = "#17131c"

export function paintGradas(ctx: Ctx, o: Pt, r: Rect) {
  const X = r.x + r.w, Y = r.y + r.d, tope = BASE + SUBE * (FILAS - 1)
  // tres torres de focos detrás de todo
  for (const [x, y, z] of [[r.x - 3.3, r.y - 3.3, 104], [X - 1, r.y - 3.3, 112], [r.x - 3.3, Y - 1, 112]] as const) {
    box(ctx, o, x, y, 0, 0.24, 0.24, z, C("#8e939c")); box(ctx, o, x - 0.6, y - 0.5, z, 1.5, 1.2, 4, C("#3a3548"))
    for (let i = 0; i < 6; i++) { const p = at(o, x - 0.35 + (i % 3) * 0.5, y + 0.6, z + 12 - Math.floor(i / 3) * 7); ctx.fillStyle = INK; ctx.fillRect(p.x - 4, p.y - 3.5, 8, 7); ctx.fillStyle = "#fff7d0"; ctx.fillRect(p.x - 3, p.y - 2.5, 6, 5); ctx.fillStyle = "#ffffff"; ctx.fillRect(p.x - 2, p.y - 1.5, 3, 2) }
  }
  // el marcador va sobre dos postes
  const M = MARCADOR
  for (const a of [M.along + 0.5, M.along + M.len - 0.8]) box(ctx, o, a, M.y - 0.1, 0, 0.3, 0.2, M.z, C("#5a5468"))
  const fondo = at(o, 0, M.y)
  wallPanel(ctx, fondo, "right", M.along - 0.25, M.len + 0.5, M.z - 3, M.h + 6, INK); wallPanel(ctx, fondo, "right", M.along - 0.25, M.len + 0.5, M.z + M.h + 3, 2, "#d9ff6b")
  wallPanel(ctx, fondo, "right", M.along, M.len, M.z, M.h, "#1b1030")
  // de la fila de atrás a la de delante, en ele
  for (let j = FILAS - 1; j >= 0; j--) {
    const h = BASE + SUBE * j, k = j + 1, gris = shade("#8f8aa3", j * 0.07)
    box(ctx, o, r.x - k, r.y, 0, 1, r.d, h, C(gris)); box(ctx, o, r.x - k, r.y - k, 0, r.w + k, 1, h, C(gris))
    // asientos por bloques, con escaleras cada cuatro
    const asiento = (x: number, y: number, n: number, derecha: boolean) => {
      if (n % 5 === 4) { diamond(ctx, o, x, y, 1, 1, "#d8d2e4", h); return }
      const c = shade(ASIENTOS[derecha ? 1 : 0]!, -0.14 - j * 0.05)
      if (derecha) box(ctx, o, x + 0.14, y + 0.1, h, 0.72, 0.26, 7, C(c)); else box(ctx, o, x + 0.1, y + 0.14, h, 0.26, 0.72, 7, C(c))
    }
    for (let y = 0; y < r.d; y++) asiento(r.x - k, r.y + y, y, false)
    for (let x = 0; x < r.w; x++) asiento(r.x + x, r.y - k, x, true)
  }
  // la valla del fondo, con sus anuncios
  const esquina = at(o, r.x, r.y), TINTA = ["#e3123d", "#17131c", "#3b5fa8", "#17131c"]
  for (const [side, len] of [["right", r.w], ["left", r.d]] as const) {
    wallPanel(ctx, esquina, side, 0, len, 0, BASE + 1, "#2a2140")
    for (let a = 0, n = 0; a < len; a += 4, n++) {
      const l = Math.min(4, len - a) - 0.08, c = TINTA[n % 4]!
      wallPanel(ctx, esquina, side, a + 0.04, l, 2, BASE - 3, c); wallPanel(ctx, esquina, side, a + 0.04, l, BASE - 2, 1.4, shade(c, 0.5))
      const t = ["DANZ", "HOTEL", "YEPPO", "BAFLE"][(n + (side === "left" ? 1 : 0)) % 4]!, s = 0.12, w = largoDe(t) * s
      if (l < w + 0.3 || (a < PUERTA + 1.2 && a + 4 > PUERTA)) continue
      const desde = a + (4 - w) / 2
      blocks(t, (u, v) => wallPanel(ctx, esquina, side, side === "left" ? desde + w - (u + CELDA.du) * s : desde + u * s, CELDA.du * s, 4 + (5 - v - CELDA.dv) * s * 18, CELDA.dv * s * 18, n % 2 ? "#d9ff6b" : "#fffdf5"))
    }
    // túnel de cada puerta: atraviesa la grada
    wallPanel(ctx, esquina, side, PUERTA - 0.35, 1.7, 0, tope + 14, "#3a3548"); wallPanel(ctx, esquina, side, PUERTA - 0.35, 1.7, tope + 11, 3, "#d9ff6b")
  }
}
/** Calles de la pista roja y banderines de córner. */
export function paintAtletismo(ctx: Ctx, o: Pt, r: Rect, campo: Rect) {
  const linea = (x: number, y: number, w: number, d: number) => diamond(ctx, o, x, y, w, d, "#f3d9cf")
  for (const y of [4, 5, 6]) linea(r.x + 1, y, r.w - 1, 0.05)
  linea(r.x + 0.5, r.y + 3.4, 0.05, r.d - 3.8)
  for (let i = 0; i < 4; i++) linea(33 + i * 0.32, 3.2, 0.12, 3.6)
  for (const [x, y] of [[campo.x, campo.y], [campo.x + campo.w, campo.y], [campo.x, campo.y + campo.d], [campo.x + campo.w, campo.y + campo.d]] as const) {
    const p = at(o, x, y); px(ctx, p.x - 0.5, p.y - 18, "#fffdf5", 1, 18); fillPoly(ctx, [{ x: p.x, y: p.y - 18 }, { x: p.x + 7, y: p.y - 15.5 }, { x: p.x, y: p.y - 13 }], "#ffd23f")
  }
}
/** Dónde está cada espectador, de atrás adelante: baldosa y altura. */
export const PUBLICO = (r: Rect) => {
  const out: Array<{ x: number; y: number; z: number; lado: "sw" | "se"; n: number }> = []
  for (let j = FILAS - 1; j >= 0; j--) {
    for (const x of [[1, 5, 8, 11], [0, 3, 6, 10, 13], [2, 6, 8, 12]][j]!) out.push({ x: r.x + x + 0.5, y: r.y - j - 0.45, z: BASE + SUBE * j, lado: "sw", n: out.length })
    for (const y of [[2, 6, 10], [3, 7, 11], [1, 5, 8, 12]][j]!) out.push({ x: r.x - j - 0.45, y: r.y + y + 0.5, z: BASE + SUBE * j, lado: "se", n: out.length })
  }
  return out
}
