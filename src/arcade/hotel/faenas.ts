/** Los trabajos del barrio, dibujados de cerca: se toca lo que se ve. Lienzo de 200 × 190. Cada uno lleva sus reglas y su dibujo. */
import { box, disc, flor, star, stick } from "./primerplano.ts"
import type { Job } from "./trabajos.ts"

type Ctx = CanvasRenderingContext2D
export type Boton = { name: string; x: number; y: number }
export type Juego = {
  /** Lo que se lee arriba. */
  grito: string; bien: boolean
  pinta: (c: Ctx, now: number) => void
  /** Toque en el dibujo. Devuelve si ese toque ha servido de algo, para el sonido. */
  toca: (x: number, y: number, now: number) => "bien" | "mal" | "toc" | null
  /** Lo mismo, para quien no puede tocar el dibujo. */
  botones: () => Boton[]
  /** Encargos cumplidos desde la última vez que se miró. */
  cobra: () => number
  /** Lo que vale el último encargo, si no valen todos igual. */
  vale?: number
}
const INK = "#17131c", CREAM = "#fffdf5", GOLD = "#e8b93c", STEEL = "#aeb4c2", TAU = Math.PI * 2
const clamp = (v: number) => Math.max(0, Math.min(1, v)), mix = (a: number, b: number, k: number) => a + (b - a) * k
const PIELES = ["#f2c9a0", "#c98f6a", "#8a5a3c", "#e8b48c"], PELOS = ["#3a2418", "#8a4a22", "#e8c46a", "#5c5668", "#c2452d"]
type Animo = "normal" | "feliz" | "harto" | "duda"
/** Una cara de cliente, de frente. n decide cómo es. */
function cara(c: Ctx, x: number, y: number, r: number, n: number, animo: Animo, rojo = 0) {
  const piel = PIELES[n % 4]!, pelo = PELOS[(n * 3) % 5]!, ropa = ["#e3123d", "#3b8fd1", "#36b37e", "#7b4bc4", "#ff8a3c"][(n * 7) % 5]!
  box(c, x - r * 1.35, y + r * 0.95, r * 2.7, r * 1.7, r * 0.6, ropa); box(c, x - r * 0.34, y + r * 0.6, r * 0.68, r * 0.7, 3, piel)
  if (n % 3 === 1) disc(c, x, y + r * 0.1, r * 1.16, r * 1.3, pelo)
  disc(c, x - r * 0.98, y + 2, r * 0.2, r * 0.28, piel); disc(c, x + r * 0.98, y + 2, r * 0.2, r * 0.28, piel); disc(c, x, y, r, r * 1.08, piel)
  if (rojo > 0) { c.globalAlpha = rojo * 0.36; disc(c, x, y, r - 1, r * 1.05, "#e3123d", 0); c.globalAlpha = 1 }
  c.fillStyle = pelo; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, y - r * 0.42, r * 1.02, r * 0.74, 0, Math.PI, TAU); c.quadraticCurveTo(x, y - r * (n % 2 ? 0.7 : 0.2), x - r * 1.02, y - r * 0.42); c.fill(); c.stroke()
  if (n % 5 === 2) box(c, x - r * 1.1, y - r * 0.75, r * 2.2, r * 0.26, 3, ropa)
  for (const s of [-1, 1]) { const ex = x + s * r * 0.4; disc(c, ex, y - r * 0.02, r * 0.2, r * (animo === "harto" ? 0.12 : 0.22), CREAM, 1.2); disc(c, ex + (animo === "duda" ? r * 0.08 : 0), y + r * 0.02, r * 0.09, r * 0.1, INK, 0); stick(c, ex - r * 0.2, y - r * (animo === "harto" ? (s < 0 ? 0.42 : 0.26) : 0.38), ex + r * 0.2, y - r * (animo === "harto" ? (s < 0 ? 0.26 : 0.42) : animo === "duda" && s > 0 ? 0.52 : 0.38), 1.4, pelo) }
  if (n % 4 === 3) { c.strokeStyle = INK; c.lineWidth = 2; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.4, y, r * 0.32, 0, TAU); c.stroke() } c.beginPath(); c.moveTo(x - r * 0.1, y); c.lineTo(x + r * 0.1, y); c.stroke() }
  c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); if (animo === "feliz") { c.arc(x, y + r * 0.4, r * 0.34, 0.1, Math.PI - 0.1); c.closePath(); c.fillStyle = "#8a2f3f"; c.fill() } else if (animo === "harto") c.arc(x, y + r * 0.72, r * 0.26, Math.PI + 0.3, -0.3); else { c.moveTo(x - r * 0.2, y + r * 0.52); c.lineTo(x + r * 0.22, y + r * (animo === "duda" ? 0.44 : 0.52)) } c.stroke()
}
function bocadillo(c: Ctx, x: number, y: number, w: number, h: number, px: number, py: number) { c.fillStyle = INK; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, h + 4, 9); c.fill(); c.beginPath(); c.moveTo(px, py); c.lineTo(x + 3, y + h * 0.35 - 3); c.lineTo(x + 3, y + h * 0.75 + 3); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.roundRect(x, y, w, h, 7); c.fill(); c.beginPath(); c.moveTo(px + 3, py); c.lineTo(x + 2, y + h * 0.4); c.lineTo(x + 2, y + h * 0.7); c.fill() }
function texto(c: Ctx, t: string, x: number, y: number, size: number, color = INK, align: CanvasTextAlign = "center") { c.font = `800 ${size}px system-ui, sans-serif`; c.textAlign = align; c.textBaseline = "middle"; c.fillStyle = color; c.fillText(t, x, y) }
const barajar = <T,>(list: T[], rnd: () => number) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] } return a }

// ---------- la tienda de discos ----------
export const TINTAS = [["roja", "#e3123d"], ["azul", "#2f7fd1"], ["amarilla", "#ffcf33"], ["verde", "#2fa36a"], ["morada", "#7b4bc4"], ["rosa", "#ff7ab8"]] as const
export const MOTIVOS = ["un sol", "un gato", "una flor", "un rayo", "un ojo", "una palmera"] as const
export type Portada = { tinta: number; motivo: number }
/** Seis portadas distintas: una es la que piden y las demás se le parecen en algo. */
export function cubetaDe(rnd: () => number): { buena: number; lista: Portada[] } {
  const t = Math.floor(rnd() * 6), m = Math.floor(rnd() * 6), otra = (v: number, n: number) => (v + n) % 6, a = 1 + Math.floor(rnd() * 5), b = 1 + ((a + Math.floor(rnd() * 4)) % 5)
  const lista = barajar([{ tinta: t, motivo: m }, { tinta: t, motivo: otra(m, a) }, { tinta: t, motivo: otra(m, b) }, { tinta: otra(t, a), motivo: m }, { tinta: otra(t, b), motivo: m }, { tinta: otra(t, 1 + Math.floor(rnd() * 5)), motivo: otra(m, 1 + Math.floor(rnd() * 5)) }], rnd)
  return { buena: lista.findIndex((p) => p.tinta === t && p.motivo === m), lista }
}
function portada(c: Ctx, x: number, y: number, s: number, p: Portada, giro = 0) {
  c.save(); c.translate(x, y); c.rotate(giro); const h = s / 2; disc(c, h * 0.55, 0, h * 0.86, h * 0.86, "#201b28"); box(c, -h, -h, s, s, 2, TINTAS[p.tinta]![1]); c.fillStyle = "#ffffff30"; c.fillRect(-h + 2, -h + 2, 3, s - 4)
  const k = s / 56, claro = p.tinta === 2 ? "#7a2f1f" : CREAM
  switch (p.motivo) {
    case 0: for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; stick(c, Math.cos(a) * 14 * k, Math.sin(a) * 14 * k, Math.cos(a) * 20 * k, Math.sin(a) * 20 * k, 3 * k, "#ffe066") } disc(c, 0, 0, 11 * k, 11 * k, "#ffe066"); break
    case 1: disc(c, 0, 4 * k, 15 * k, 12 * k, claro); for (const q of [-1, 1]) { c.fillStyle = claro; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(q * 14 * k, -1 * k); c.lineTo(q * 13 * k, -17 * k); c.lineTo(q * 4 * k, -7 * k); c.fill(); c.stroke(); disc(c, q * 6 * k, 2 * k, 2.4 * k, 3 * k, INK, 0); stick(c, q * 9 * k, 8 * k, q * 20 * k, 7 * k, 0.6, claro) } disc(c, 0, 7 * k, 1.8 * k, 1.4 * k, "#ff5fa8", 0); break
    case 2: disc(c, 0, 0, 1, 1, claro, 0); stick(c, 0, 4 * k, 0, 22 * k, 2.4 * k, "#1f6b45"); flor(c, 0, -5 * k, 15 * k, p.tinta === 5 ? "#e3123d" : "#ffb3d9"); break
    case 3: c.fillStyle = "#ffe066"; c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); for (const [a, b] of [[4, -22], [-13, 3], [-2, 3], [-6, 22], [13, -5], [2, -5]] as const) c.lineTo(a * k, b * k); c.closePath(); c.fill(); c.stroke(); break
    case 4: c.fillStyle = CREAM; c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-21 * k, 0); c.quadraticCurveTo(0, -20 * k, 21 * k, 0); c.quadraticCurveTo(0, 20 * k, -21 * k, 0); c.fill(); c.stroke(); disc(c, 0, 0, 8 * k, 8.6 * k, "#17704f"); disc(c, 0, 0, 3.6 * k, 4 * k, INK, 0); disc(c, 2 * k, -3 * k, 1.6 * k, 1.6 * k, CREAM, 0); break
    default: stick(c, 2 * k, 21 * k, -2 * k, -4 * k, 4 * k, "#a5673a"); for (const a of [-2.9, -2.3, -1.2, -0.5, 0.1]) { c.strokeStyle = INK; c.lineWidth = 6 * k; c.beginPath(); c.moveTo(-2 * k, -6 * k); c.quadraticCurveTo(-2 * k + Math.cos(a) * 12 * k, -6 * k + Math.sin(a) * 14 * k, -2 * k + Math.cos(a) * 20 * k, Math.sin(a) * 8 * k); c.stroke(); c.strokeStyle = "#3fbf6a"; c.lineWidth = 3.4 * k; c.stroke() } }
  c.restore()
}
const HUECOS = Array.from({ length: 6 }, (_, i) => ({ x: 36 + (i % 3) * 63, y: 100 + Math.floor(i / 3) * 57 }))
function discos(rnd = Math.random): Juego {
  let n = Math.floor(rnd() * 40), cub = cubetaDe(rnd), hechos = 0, cobro = 0, born = performance.now(), sale: { i: number; at: number } | null = null, no: { i: number; at: number } | null = null
  const g: Juego = {
    grito: "", bien: false,
    pinta(c, now) {
      if (sale && now - sale.at > 620) { sale = null; n = (n + 1 + Math.floor(rnd() * 6)) % 40; cub = cubetaDe(rnd); born = now; g.grito = ""; g.bien = false }
      box(c, 2, 66, 196, 122, 8, "#8f5a32"); box(c, 7, 71, 186, 112, 5, "#4a2c18"); box(c, 7, 127, 186, 3, 0, "#8f5a32", 0)
      const enter = clamp((now - born) / 260), p = cub.lista[cub.buena]!
      cara(c, 34, 28 + (1 - enter) * 40, 17, n, sale ? "feliz" : no && now - no.at < 700 ? "harto" : "normal")
      if (enter >= 1) { bocadillo(c, 72, 6, 124, 46, 56, 34); if (sale) { texto(c, "¡Esa, esa!", 134, 29, 17) } else { texto(c, `La ${TINTAS[p.tinta]![0]}`, 134, 20, 15); texto(c, `con ${MOTIVOS[p.motivo]}`, 134, 38, 15) } }
      HUECOS.forEach((q, i) => { const out = sale?.i === i ? clamp((now - sale.at) / 420) : 0, bad = no?.i === i && now - no.at < 420 ? Math.sin((now - no.at) / 28) * 0.12 : 0; if (sale && sale.i !== i) c.globalAlpha = 0.5; portada(c, mix(q.x, 100, out), mix(q.y, 96, out) + (1 - enter) * 12 * ((i % 3) + 1), 50 + out * 16, cub.lista[i]!, bad - out * 0.1); c.globalAlpha = 1 })
    },
    toca(x, y, now) {
      if (sale || (no && now - no.at < 380)) return null
      const i = HUECOS.findIndex((q) => Math.abs(q.x - x) < 30 && Math.abs(q.y - y) < 28)
      if (i < 0) return null
      if (i !== cub.buena) { no = { i, at: now }; g.grito = "Esa no es"; g.bien = false; return "mal" }
      sale = { i, at: now }; no = null; hechos++; cobro++; g.grito = hechos % 5 === 0 ? `¡Van ${hechos}!` : "¡Vendido!"; g.bien = true; return "bien"
    },
    botones: () => cub.lista.map((p, i) => ({ name: `Portada ${TINTAS[p.tinta]![0]} con ${MOTIVOS[p.motivo]}`, ...HUECOS[i]! })),
    cobra: () => { const v = cobro; cobro = 0; return v },
  }
  return g
}

// ---------- las luces de la nave ----------
const FOCOS = [{ x: 29, c: "#ff5fa8", n: "rosa" }, { x: 76, c: "#ffd23f", n: "amarillo" }, { x: 124, c: "#6ad7ff", n: "azul" }, { x: 171, c: "#9dff5c", n: "verde" }]
const PASO_LUZ = 460
/** Cuántos focos toca repetir: empieza en dos y sube uno cada dos aciertos. */
export const largoLuces = (hechos: number) => Math.min(7, 2 + Math.floor(hechos / 1.5))
function luces(rnd = Math.random): Juego {
  let hechos = 0, cobro = 0, serie: number[] = [], va = 0, desde = performance.now() + 500, fin = 0, fallo = 0
  const last = { i: -1, at: -1e9 }
  const nueva = (now: number, len: number) => { serie = []; while (serie.length < len) { const v = Math.floor(rnd() * 4); if (serie.at(-1) !== v || rnd() < 0.2) serie.push(v) } va = 0; desde = now + 450; fin = 0; g.grito = "Mira…"; g.bien = false }
  const mostrando = (now: number) => now < desde + serie.length * PASO_LUZ
  const g: Juego = {
    grito: "", bien: false,
    pinta(c, now) {
      if (!serie.length) nueva(now, 2)
      if (fin && now > fin) nueva(now, largoLuces(hechos))
      const show = mostrando(now), t = now - desde, k = show && t >= 0 ? Math.floor(t / PASO_LUZ) : -1, on = k >= 0 && t % PASO_LUZ < PASO_LUZ * 0.72 ? serie[k]! : now - last.at < 240 ? last.i : -1, party = fin && !fallo
      if (!show && !fin && g.grito === "Mira…") g.grito = "¡Ahora tú!"
      c.fillStyle = "#120d1f"; c.beginPath(); c.roundRect(1, 0, 198, 188, 8); c.fill()
      // haces de luz
      FOCOS.forEach((f, i) => { const lit = party ? (Math.floor(now / 110) + i) % 2 === 0 : on === i; if (!lit) return; const q = c.createLinearGradient(0, 46, 0, 150); q.addColorStop(0, `${f.c}cc`); q.addColorStop(1, `${f.c}14`); c.fillStyle = q; c.beginPath(); c.moveTo(f.x - 12, 46); c.lineTo(f.x + 12, 46); c.lineTo(f.x + (100 - f.x) * 0.4 + 44, 152); c.lineTo(f.x + (100 - f.x) * 0.4 - 44, 152); c.fill() })
      box(c, 30, 122, 140, 26, 3, "#33303c"); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? "#ffd23f" : INK; c.fillRect(32 + i * 15.2, 141, 15.2, 4) }
      for (const x of [38, 148]) for (const y of [84, 103]) { box(c, x, y, 16, 18, 2, "#26232c"); disc(c, x + 8, y + 9, 5.6, 5.6, "#4a4557"); disc(c, x + 8, y + 9, 2, 2, STEEL, 0) }
      // quien pincha, detrás de su mesa
      const bob = party ? Math.abs(Math.sin(now / 90)) * 5 : Math.abs(Math.sin(now / 260)) * 2; disc(c, 100, 92 - bob, 9, 10, "#c98f6a"); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(100, 90 - bob, 11, Math.PI, 0); c.stroke(); disc(c, 89, 92 - bob, 3, 5, "#e3123d"); disc(c, 111, 92 - bob, 3, 5, "#e3123d"); box(c, 88, 101 - bob, 24, 12, 5, "#7b4bc4"); box(c, 72, 108, 56, 15, 3, "#4a4557"); disc(c, 85, 112, 7, 3, INK); disc(c, 115, 112, 7, 3, INK)
      // el público
      for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = 8 + i * 23 + r * 11, y = 164 + r * 14 - (party ? Math.abs(Math.sin(now / 100 + i * 1.7 + r)) * 11 : Math.sin(now / 300 + i) * 1.5); c.fillStyle = r ? "#07050d" : "#1d1631"; c.beginPath(); c.arc(x, y, 9, 0, TAU); c.fill(); c.fillRect(x - 12, y + 6, 24, 30); if (party && i % 2) { c.fillRect(x - 14, y - 16, 5, 24); c.fillRect(x + 9, y - 16, 5, 24) } }
      // el puente con los focos, que es lo que se toca
      box(c, 3, 8, 194, 9, 2, STEEL); for (let i = 0; i < 16; i++) { c.strokeStyle = "#6d7382"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(4 + i * 12, 16); c.lineTo(10 + i * 12, 9); c.lineTo(16 + i * 12, 16); c.stroke() }
      FOCOS.forEach((f, i) => { const lit = on === i || (party && (Math.floor(now / 110) + i) % 2 === 0); box(c, f.x - 3, 16, 6, 8, 1, "#4a4557"); box(c, f.x - 17, 21, 34, 20, 7, "#33303c"); disc(c, f.x, 41, 18, 15, "#26232c", 2); disc(c, f.x, 41, 14, 11.5, lit ? f.c : `${f.c}66`, 1.4); disc(c, f.x - 5, 37, lit ? 5 : 3, lit ? 3.4 : 2, lit ? CREAM : "#ffffff55", 0) })
      if (!show && !fin) serie.forEach((_, i) => disc(c, 100 + (i - (serie.length - 1) / 2) * 11, 67, 3.6, 3.6, i < va ? "#d9ff6b" : "#4a4460", 1.4))
    },
    toca(x, y, now) {
      if (y > 78 || fin || mostrando(now)) return null
      const i = FOCOS.reduce((b, f, k) => (Math.abs(f.x - x) < Math.abs(FOCOS[b]!.x - x) ? k : b), 0)
      last.i = i; last.at = now
      if (serie[va] !== i) { fallo = 1; fin = now + 900; g.grito = `Tocaba el ${FOCOS[serie[va]!]!.n}`; g.bien = false; hechos = Math.max(0, hechos - 2); return "mal" }
      if (++va < serie.length) return "toc"
      fallo = 0; hechos++; cobro++; fin = now + 1100; g.grito = "¡La nave se cae!"; g.bien = true; return "bien"
    },
    botones: () => FOCOS.map((f) => ({ name: `Foco ${f.n}`, x: f.x, y: 41 })),
    cobra: () => { const v = cobro; cobro = 0; return v },
  }
  return g
}

// ---------- los bolos tumbados ----------
const FILAS = [4, 3, 2, 1].flatMap((n, f) => Array.from({ length: n }, (_, i) => ({ x: 100 + (i - (n - 1) / 2) * (34 + f * 4), y: 98 + f * 26 })))
/** Cuántos se caen y cuánto tarda la bola: cada vez más y más deprisa. */
export const averia = (hechos: number) => ({ caen: Math.min(9, 3 + Math.floor(hechos / 2)), ms: Math.max(2300, 4600 - hechos * 190) })
export function pintaBolo(c: Ctx, x: number, y: number, k: number, giro = 0) {
  c.save(); c.translate(x, y); c.rotate(giro); c.scale(k, k); c.fillStyle = CREAM; c.strokeStyle = INK; c.lineWidth = 1.7 / k; c.beginPath(); c.moveTo(-5, 0); c.bezierCurveTo(-13, -17, -5, -25, -4.4, -33); c.arc(0, -38, 5.6, 2.5, 0.64); c.bezierCurveTo(5, -25, 13, -17, 5, 0); c.closePath(); c.fill(); c.stroke()
  c.fillStyle = "#dcd3e8"; c.beginPath(); c.ellipse(5, -13, 2.4, 9, 0.05, 0, TAU); c.fill(); c.fillStyle = "#e3123d"; c.fillRect(-4.6, -32, 9.2, 2.4); c.fillRect(-5, -28, 10, 2.4); c.restore()
}
function mecanico(rnd = Math.random): Juego {
  let hechos = 0, cobro = 0, down = new Map<number, number>(), from = 0, dur = 4600, boom = 0, ok = false
  const alza = new Map<number, number>()
  const nueva = (now: number) => { const a = averia(hechos); down = new Map(barajar(FILAS.map((_, i) => i), rnd).slice(0, a.caen).map((i) => [i, rnd() < 0.5 ? -1 : 1])); alza.clear(); from = now; dur = a.ms; boom = 0; g.grito = `${a.caen} tumbados`; g.bien = false }
  const g: Juego = {
    grito: "", bien: false,
    pinta(c, now) {
      if (!from) nueva(now)
      if (boom && now - boom > 1050) nueva(now)
      if (!boom && now - from >= dur) { boom = now; ok = down.size === 0; if (ok) { hechos++; cobro++; g.grito = "¡PLENO!"; g.bien = true } else { g.grito = `${down.size === 1 ? "Uno se quedó" : `${down.size} se quedaron`} en el suelo`; g.bien = false } }
      c.fillStyle = "#15101f"; c.beginPath(); c.roundRect(1, 0, 198, 188, 8); c.fill()
      // la pista viene de lejos hacia los bolos
      c.fillStyle = "#e8bd7c"; c.beginPath(); c.moveTo(84, 2); c.lineTo(116, 2); c.lineTo(196, 187); c.lineTo(4, 187); c.fill(); c.strokeStyle = "#c79a5a"; c.lineWidth = 1; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(84 + i * 4, 2); c.lineTo(4 + i * 24, 187); c.stroke() } c.fillStyle = "#3a3348"; c.beginPath(); c.moveTo(80, 2); c.lineTo(84, 2); c.lineTo(4, 187); c.lineTo(1, 187); c.lineTo(1, 178); c.fill(); c.beginPath(); c.moveTo(120, 2); c.lineTo(116, 2); c.lineTo(196, 187); c.lineTo(199, 187); c.lineTo(199, 178); c.fill()
      // la bola: crece según se acerca, y con ella el susto
      const k = boom ? 1 : (now - from) / dur, z = k * k, r = 4 + z * 17, by = 8 + z * 60, after = boom ? (now - boom) / 1050 : 0
      const bola = (y: number, q: number) => { c.globalAlpha = 0.25; disc(c, 100, y + q * 0.9, q, q * 0.3, INK, 0); c.globalAlpha = 1; disc(c, 100, y, q, q, "#7b4bc4"); const a = now / 90; for (const d of [0, 0.7, 1.5]) disc(c, 100 + Math.cos(a + d) * q * 0.45, y + Math.sin(a) * q * 0.5, q * 0.12, q * 0.14, INK, 0); disc(c, 100 - q * 0.36, y - q * 0.4, q * 0.24, q * 0.18, "#c9a8ff", 0) }
      if (!boom) bola(by, r)
      FILAS.forEach((p, i) => {
        const up = alza.get(i), lift = up ? clamp((now - up) / 170) : 1, side = down.get(i)
        if (boom && after > 0.08) { const a = clamp((after - 0.08) * 1.6), v = (i % 2 ? 1 : -1) * (0.6 + ((i * 7) % 5) / 5); if (ok || !side) { pintaBolo(c, p.x + v * a * 70, p.y - Math.sin(a * 2.6) * 50 + a * 40, 1.05, v * a * 5); return } }
        if (side) { c.save(); c.translate(p.x, p.y - 5); pintaBolo(c, -side * 18, 0, 1, side * 1.45); c.restore() } else { c.globalAlpha = 0.2; disc(c, p.x + 2, p.y, 9, 3, INK, 0); c.globalAlpha = 1; pintaBolo(c, p.x, p.y - Math.sin(lift * Math.PI) * 7, 1.05, (1 - lift) * 0.9) }
      })
      if (boom && after < 0.5) bola(mix(68, 150, after * 2), 21 + after * 8)
      if (!boom && k > 0.62) { c.globalAlpha = (k - 0.62) * 1.6 * (0.6 + Math.sin(now / 50) * 0.4); c.strokeStyle = "#ff5470"; c.lineWidth = 6; c.beginPath(); c.roundRect(4, 3, 192, 182, 7); c.stroke(); c.globalAlpha = 1 }
    },
    toca(x, y, now) {
      if (boom) return null
      const i = [...down.keys()].map((n) => ({ n, d: Math.hypot(FILAS[n]!.x - x, FILAS[n]!.y - 8 - y) })).sort((a, b) => a.d - b.d)[0]
      if (!i || i.d > 27) return null
      down.delete(i.n); alza.set(i.n, now)
      g.grito = down.size ? `${down.size} ${down.size === 1 ? "tumbado" : "tumbados"}` : "¡Todos en pie!"; g.bien = down.size === 0
      // con todos en pie no se espera: la bola llega ya
      if (!down.size) dur = Math.min(dur, now - from + 420)
      return "toc"
    },
    botones: () => [...down.keys()].map((n) => ({ name: `Levantar el bolo ${n + 1}`, x: FILAS[n]!.x, y: FILAS[n]!.y - 8 })),
    cobra: () => { const v = cobro; cobro = 0; return v },
  }
  return g
}

// ---------- el regateo ----------
const COSAS = [["Radio que casi va", 9], ["Jarrón pegado", 7], ["Lámpara con genio", 14], ["Reloj sin hora", 8], ["Tele de tubo", 12], ["Gafas de otro", 5]] as const
export type Trato = { cosa: number; costo: number; tope: number; sale: number }
/** Cada cliente tiene un tope que no dice. Siempre por encima de lo que costó, así que siempre hay trato. */
export function tratoDe(rnd: () => number): Trato { const cosa = Math.floor(rnd() * COSAS.length), costo = COSAS[cosa]![1]; return { cosa, costo, tope: costo + 4 + Math.floor(rnd() * costo * 1.3), sale: Math.max(1, Math.round(costo * 0.5)) } }
const SUBE = 430
function trasto(c: Ctx, x: number, y: number, n: number) {
  if (n === 0) { box(c, x - 23, y - 26, 46, 26, 4, "#a5673a"); disc(c, x + 11, y - 13, 7, 7, "#ffe9a8"); for (let i = 0; i < 4; i++) stick(c, x - 18, y - 20 + i * 5, x - 3, y - 20 + i * 5, 1, "#4a2c18"); stick(c, x + 16, y - 26, x + 26, y - 42, 1.4, STEEL) }
  else if (n === 1) { disc(c, x, y - 15, 15, 15, "#3b8fd1"); box(c, x - 7, y - 37, 14, 12, 2, "#3b8fd1"); disc(c, x, y - 37, 9, 3.4, "#5fb0ee"); c.strokeStyle = CREAM; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 9, y - 24); c.lineTo(x - 2, y - 16); c.lineTo(x - 7, y - 9); c.lineTo(x + 3, y - 3); c.stroke() }
  else if (n === 2) { disc(c, x, y - 3, 9, 4, "#b98a2a"); disc(c, x - 2, y - 15, 20, 10, GOLD); stick(c, x + 15, y - 16, x + 29, y - 27, 4, GOLD); c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.arc(x - 23, y - 15, 7, 0.6, 5.6); c.stroke(); disc(c, x - 2, y - 26, 6, 4, "#b98a2a"); disc(c, x - 2, y - 32, 3, 3, "#e3123d") }
  else if (n === 3) { disc(c, x, y - 19, 19, 19, "#e3123d"); disc(c, x, y - 19, 14.6, 14.6, CREAM); for (let i = 0; i < 12; i++) disc(c, x + Math.cos((i * TAU) / 12) * 11.6, y - 19 + Math.sin((i * TAU) / 12) * 11.6, 1, 1, INK, 0); disc(c, x, y - 19, 2, 2, INK, 0); for (const s of [-1, 1]) disc(c, x + s * 12, y - 38, 6, 5, GOLD) }
  else if (n === 4) { box(c, x - 25, y - 36, 50, 36, 6, "#7a4a28"); box(c, x - 20, y - 32, 32, 27, 7, "#8fb8c9"); for (const k of [-26, -16]) disc(c, x + 18, y + k, 3, 3, GOLD); stick(c, x - 3, y - 36, x - 14, y - 50, 1.4, STEEL); stick(c, x + 3, y - 36, x + 14, y - 50, 1.4, STEEL) }
  else { for (const s of [-1, 1]) { disc(c, x + s * 14, y - 13, 12, 11, "#ff5fa8", 2); disc(c, x + s * 14, y - 13, 8, 7.4, "#5b2f73", 0); disc(c, x + s * 14 - 3, y - 16, 2.6, 1.8, "#ffffffaa", 0) } stick(c, x - 3, y - 15, x + 3, y - 15, 2, "#ff5fa8") }
}
function puesto(rnd = Math.random): Juego {
  let n = Math.floor(rnd() * 40), t = tratoDe(rnd), from = performance.now() + 300, cobro = 0, fin: { at: number; ok: boolean; v: number } | null = null
  const oferta = (now: number) => Math.max(t.sale, t.sale + Math.floor((now - from) / SUBE))
  const g: Juego = {
    grito: "", bien: false,
    pinta(c, now) {
      if (fin && now - fin.at > 1100) { fin = null; n = (n + 1 + Math.floor(rnd() * 7)) % 40; t = tratoDe(rnd); from = now + 300; g.grito = ""; g.bien = false }
      const v = fin ? fin.v : Math.min(t.tope, oferta(now)), k = clamp((v - t.sale) / (t.tope - t.sale))
      if (!fin && oferta(now) > t.tope) { fin = { at: now, ok: false, v: t.tope }; g.grito = `Se va. Pagaba hasta ${t.tope}`; g.bien = false }
      const out = fin ? clamp((now - fin.at - 350) / 700) : 0, enter = clamp((now - from + 300) / 280), shake = !fin && k > 0.72 ? Math.sin(now / 34) * (k - 0.7) * 7 : 0
      for (let i = 0; i < 10; i++) { box(c, 2 + i * 19.6, 0, 19.6, 17, 0, i % 2 ? CREAM : "#e3123d", 0); c.fillStyle = i % 2 ? CREAM : "#e3123d"; c.beginPath(); c.arc(11.8 + i * 19.6, 17, 9.8, 0, Math.PI); c.fill() }
      cara(c, 76 + shake + out * (fin?.ok ? 0 : 160), 68 + (1 - enter) * 70 - (fin?.ok ? Math.abs(Math.sin(now / 90)) * 5 : 0), 25, n, fin ? (fin.ok ? "feliz" : "harto") : k > 0.72 ? "harto" : k > 0.4 ? "duda" : "normal", fin?.ok ? 0 : k)
      if (!fin && k > 0.6) for (let i = 0; i < 3; i++) disc(c, 108 + i * 5, 44 + ((now / 14 + i * 9) % 22), 2, 3, "#8fe3ff", 1)
      // el mostrador: el trasto, lo que costó y la mano con el dinero
      box(c, 2, 132, 196, 55, 6, "#a5673a"); box(c, 2, 128, 196, 10, 4, "#c98a4e"); for (const x of [50, 98, 146]) { c.fillStyle = "#8a5530"; c.fillRect(x, 140, 2, 46) }
      if (!(fin?.ok && now - fin.at > 350)) trasto(c, 45, 130, t.cosa)
      box(c, 16, 146, 60, 30, 4, CREAM); texto(c, "Te costó", 46, 154, 9, "#6d6478"); texto(c, String(t.costo), 46, 167, 15)
      if (enter >= 1 && !(fin && !fin.ok)) { const up = fin ? 0 : Math.abs(Math.sin(now / 200)) * 3, y = 118 - up; stick(c, 116, 106, 140, y + 6, 15, PIELES[n % 4]!); box(c, 128, y - 25, 56, 28, 4, "#8fdc8a"); box(c, 132, y - 21, 48, 20, 2, "#6fc46a", 1); texto(c, String(v), 156, y - 10.4, 19, v > t.costo ? "#12401f" : "#a3182f"); disc(c, 140, y + 4, 11, 8, PIELES[n % 4]!); for (const d of [-5, 0, 5]) stick(c, 134 + d, y - 1, 134 + d, y + 4, 3, PIELES[n % 4]!); if (!fin && v > t.costo) { c.strokeStyle = "#d9ff6b"; c.lineWidth = 3; c.globalAlpha = 0.6 + Math.sin(now / 110) * 0.4; c.beginPath(); c.roundRect(124, y - 29, 64, 47, 8); c.stroke(); c.globalAlpha = 1 } }
      if (fin?.ok) for (let i = 0; i < 9; i++) { const a = (now - fin.at) / 1100; star(c, 156 + Math.cos(i * 0.7) * 60 * a, 104 + Math.sin(i * 0.7) * 46 * a + a * a * 40, 5 * (1 - a), "#ffd23f", a * 6) }
      if (!fin && now > from) { texto(c, COSAS[t.cosa]![0], 137, 158, 10.4, CREAM); if (v <= t.costo) texto(c, "Aún pierdes", 137, 172, 10, "#ffd0b0") }
    },
    toca(x, y, now) {
      if (fin || now < from || x < 104 || y < 70 || y > 146) return null
      const v = Math.min(t.tope, oferta(now)); fin = { at: now, ok: v > t.costo, v }
      if (v <= t.costo) { g.grito = "Lo has vendido perdiendo"; g.bien = false; return "mal" }
      cobro++; const gana = v - t.costo; g.vale = v >= t.tope - 1 ? 7 : gana * 2 >= t.tope - t.costo ? 4 : 2; g.grito = v >= t.tope - 1 ? `¡Al límite! +${gana}` : `Trato. Has ganado ${gana}`; g.bien = true; return "bien"
    },
    botones: () => [{ name: "Cerrar el trato", x: 156, y: 108 }],
    cobra: () => { const v = cobro; cobro = 0; return v },
  }
  return g
}
export const FAENAS: Partial<Record<Job, (rnd?: () => number) => Juego>> = { discos, luces, bolera: mecanico, puesto }
