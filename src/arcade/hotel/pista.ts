/** La pista de bolos de cerca, desde detrás de la raya. Lienzo de 200 × 190. */
import { ancho, CAER, MEDIA, RODAR, type Foto, type Tiro } from "./bolos.ts"
import { pintaBolo } from "./faenas.ts"
import { box, disc } from "./primerplano.ts"

type Ctx = CanvasRenderingContext2D
const INK = "#17131c", LEJOS = 66, CERCA = 176, S1 = 1 / 3
const escala = (k: number) => 1 / (1 + 2 * k)
/** De metros de pista a píxeles. k: cuánto de lejos, 0 en la raya y 1 en los bolos. */
export function punto(x: number, k: number) { const s = escala(k); return { x: 100 + (x / MEDIA) * 74 * s, y: LEJOS + ((s - S1) / (1 - S1)) * (CERCA - LEJOS), s } }
export type Vista = { t: Tiro; /** Ya va rodando: ms desde que salió, y lo que pasa al llegar. */ rueda: { ms: number; fotos: Foto[] } | null; en: Foto["bolos"]; tinta: string; now: number; apunta: boolean }
export function pintaPista(c: Ctx, v: Vista) {
  c.fillStyle = "#15101f"; c.beginPath(); c.roundRect(1, 0, 198, 188, 8); c.fill()
  c.save(); c.beginPath(); c.roundRect(1, 0, 198, 188, 8); c.clip()
  // el mural del fondo
  box(c, -4, 6, 208, 30, 0, "#223c73"); for (let i = 0; i < 9; i++) disc(c, 8 + i * 23, 21, 7, 7, ["#ff5fa8", "#ffd23f", "#6ad7ff", "#d9ff6b"][i % 4]!, 1.4); c.fillStyle = "#ff7ab8"; c.fillRect(0, 34, 200, 3); c.fillRect(0, 5, 200, 2)
  // tu pista y las de los lados
  for (const n of [-2, -1, 1, 2, 0]) {
    const q = (x: number, k: number) => punto(x + n * 1.34, k), poly = (a: number, b: number, col: string, k0 = -0.06, k1 = 1.2) => { c.fillStyle = col; c.beginPath(); for (const [x, k] of [[a, k0], [a, k1], [b, k1], [b, k0]] as const) { const p = q(x, k); c.lineTo(p.x, p.y) } c.fill() }
    poly(-0.67, 0.67, "#4a4557"); poly(-0.64, -0.54, "#0d0915"); poly(0.54, 0.64, "#0d0915"); for (let i = 0; i < 8; i++) poly(-MEDIA + (i * MEDIA) / 4, -MEDIA + ((i + 1) * MEDIA) / 4, ["#ecc386", "#e2b572", "#e8bd7c", "#dfb06a"][(i * 3) % 4]!); c.globalAlpha = 0.35; poly(-0.3, -0.18, "#fff6dc"); c.globalAlpha = 1
    for (let i = -2; i <= 2; i++) { const p = q(i * 0.17, 0.42 + Math.abs(i) * 0.05); c.fillStyle = "#e3123d"; c.beginPath(); c.moveTo(p.x, p.y - 7 * p.s); c.lineTo(p.x + 5 * p.s, p.y + 5 * p.s); c.lineTo(p.x - 5 * p.s, p.y + 5 * p.s); c.fill() }
    if (n) { for (let i = 0; i < 4; i++) { const p = q((i - 1.5) * 0.28, 1.12); pintaBolo(c, p.x, p.y, 0.42) } c.fillStyle = "#15101fa8"; c.beginPath(); for (const [x, k] of [[-0.67, -0.06], [-0.67, 1.2], [0.67, 1.2], [0.67, -0.06]] as const) { const p = q(x, k); c.lineTo(p.x, p.y) } c.fill() }
  }
  const raya = punto(-0.67, 0), fin = punto(0.67, 0); c.fillStyle = "#e3123d"; c.fillRect(raya.x, raya.y + 3, fin.x - raya.x, 3)
  c.fillStyle = "#0d0915"; c.fillRect(66, 36, 68, 15)
  // por dónde iría
  if (v.apunta && !v.rueda) for (let i = 1; i < 11; i++) { const k = i / 11, p = punto(ancho(v.t, k), k); c.globalAlpha = 0.95 - k * 0.35; disc(c, p.x, p.y, 4.6 * p.s + 0.8, 3 * p.s + 0.6, "#d9ff6b", 1.2); c.globalAlpha = 1 }
  // bolos, los de atrás primero, y la bola entre ellos
  const golpe = v.rueda ? v.rueda.ms - RODAR : -1, idx = v.rueda ? Math.max(0, Math.min(v.rueda.fotos.length - 1, Math.floor((golpe / CAER) * v.rueda.fotos.length))) : 0, foto = v.rueda && golpe >= 0 ? v.rueda.fotos[idx]! : null
  const list: Array<{ y: number; draw: () => void }> = []
  const sobre = (x: number, y: number) => { const p = punto(x * 1.12, 1); return { x: p.x, y: p.y - y * 17 } }
  ;(foto?.bolos ?? v.en).forEach((b, i) => {
    if (!b) return
    const p = sobre(b.x, b.y), k = 0.78 - b.y * 0.13
    if (!b.cae) { list.push({ y: b.y, draw: () => pintaBolo(c, p.x, p.y, k) }); return }
    const desde = v.rueda ? v.rueda.fotos.findIndex((f) => f.bolos[i]?.cae) : 0, t = Math.min(1, ((idx - desde) * CAER) / Math.max(1, v.rueda?.fotos.length ?? 1) / 330), dir = b.cae.x >= 0 ? 1 : -1
    list.push({ y: b.y, draw: () => pintaBolo(c, p.x, p.y - Math.sin(t * Math.PI) * 11, k, dir * t * (1.45 + (i % 3) * 0.12)) })
  })
  const tinta = v.tinta, bola = (x: number, y: number, r: number, giro: number) => { c.globalAlpha = 0.28; disc(c, x + r * 0.1, y + r * 0.86, r * 1.05, r * 0.32, INK, 0); c.globalAlpha = 1; disc(c, x, y, r, r, tinta, 1.8); for (const [a, b] of [[-0.24, -0.1], [0.2, -0.14], [0, 0.26]] as const) { const yy = Math.sin(giro + b * 2) * 0.72, vis = Math.cos(giro + b * 2); if (vis > 0) disc(c, x + a * r, y - yy * r, r * 0.13, r * 0.15 * vis + 0.4, INK, 0) } disc(c, x - r * 0.36, y - r * 0.44, r * 0.26, r * 0.19, "#ffffff99", 0) }
  if (!v.rueda) { const p = punto(v.t.x * 0.4, 0), lat = Math.sin(v.now / 260) * 1.2; list.push({ y: -9, draw: () => bola(p.x, p.y - 12 + lat, 19, 0.5) }) }
  else if (golpe < 0) { const k = v.rueda.ms / RODAR, p = punto(ancho(v.t, k), k * 0.98); list.push({ y: -9, draw: () => bola(p.x, p.y - 12 * p.s, 19 * p.s, 0.5 + v.rueda!.ms / 70) }) }
  else if (foto && foto.bola.y < 1.5) { const p = sobre(foto.bola.x, foto.bola.y); list.push({ y: foto.bola.y, draw: () => bola(p.x, p.y - 4, 6.2, v.rueda!.ms / 60) }) }
  list.sort((a, b) => b.y - a.y).forEach((d) => d.draw())
  // la máquina tapa el fondo
  box(c, 60, 28, 80, 10, 2, "#33303c"); c.fillStyle = "#ffd23f"; for (let i = 0; i < 7; i++) c.fillRect(64 + i * 11, 31.4, 6, 3)
  c.restore()
}
export const DE_PIE = (mask: number, sitios: ReadonlyArray<{ x: number; y: number }>): Foto["bolos"] => sitios.map((p, i) => ((mask >> i) & 1 ? { ...p, cae: null } : null))
