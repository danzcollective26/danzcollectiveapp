/** Lo que se ve al tocar un objeto: cómo se mueve, qué suelta y cómo queda quien lo toca. La lista de gracias está en gracias.ts. */
import { GRACIAS, OFICIO, type Acto, type Echa } from "./gracias.ts"
import { largoDe, PARED_VIVA, wallSprite, type Colgado } from "./pared.ts"
import type { Sprite } from "./pincel.ts"
import type { Rect, XY } from "./plano.ts"
import { itemSprite, type Item } from "./room.ts"
import { VIVAS } from "./cosas.ts"

type Ctx2 = CanvasRenderingContext2D
/** Un objeto de la sala, de suelo o de pared. Su sitio en la lista es el número con el que viaja. */
export type Thing = { kind: string; tint?: string; item?: Item; deco?: Colgado; /** Baldosas que ocupa; las de pared, las de delante. */ at: Rect; /** Dónde se dibuja: baldosa del origen. */ x: number; y: number; depth: number }
export function thingsOf(items: Item[], deco: Colgado[], rect: Rect): Thing[] {
  return [
    ...items.filter((it) => !OFICIO.has(it.kind)).map((item): Thing => ({ kind: item.kind, tint: item.tint, item, at: { x: item.x, y: item.y, w: item.w ?? 1, d: item.d ?? 1 }, x: item.x, y: item.y, depth: item.flat ? -1000 + item.x + item.y : item.x + item.y + (item.solid ? (item.w ?? 1) - 0.5 : ((item.w ?? 1) + (item.d ?? 1) - 2) / 2) })),
    ...deco.map((d): Thing => {
      const from = Math.floor(d.along), len = Math.max(1, Math.ceil(d.along + largoDe(d)) - from), right = d.side === "right"
      return { kind: d.kind, tint: d.tint, deco: d, at: right ? { x: rect.x + from, y: rect.y, w: len, d: 1 } : { x: rect.x, y: rect.y + from, w: 1, d: len }, x: right ? rect.x + d.along : rect.x, y: right ? rect.y : rect.y + d.along, depth: -960 }
    }),
  ]
}
/** El dibujo de ahora mismo: su estado y su fotograma. */
export function thingSprite(t: Thing, i: number, n: number, now: number, frame: number, tint = t.tint): Sprite {
  const s = GRACIAS[t.kind]?.estados ? n : 0, live = t.deco ? PARED_VIVA[t.kind] : VIVAS[t.kind], f = live && now ? Math.floor((now + i * 377) / live[1]) % live[0] : 0
  return t.deco ? wallSprite(t.deco, s, f) : itemSprite(t.item!, frame, tint, s, f)
}

// ---------- cómo se mueve ----------
export type Gesto = { dx: number; dy: number; sx: number; sy: number; giro: number }
export const DURA: Record<Acto, number> = { nada: 0, salta: 620, tiembla: 460, gira: 900, aplasta: 640, late: 900, huye: 1700, vuela: 2800, rueda: 1300 }
/** k va de 0 a 1. Al acabar, todo vuelve a su sitio. */
export function gesto(a: Acto, k: number): Gesto {
  const g: Gesto = { dx: 0, dy: 0, sx: 1, sy: 1, giro: 0 }, fin = 1 - k
  switch (a) {
    case "salta": g.dy = -Math.abs(Math.sin(k * Math.PI * 2)) * 16 * fin; g.sy = 1 + Math.sin(k * Math.PI * 4) * 0.08 * fin; break
    case "tiembla": g.dx = Math.sin(k * 34) * 2.4 * fin; g.giro = Math.sin(k * 30) * 0.05 * fin; break
    case "gira": g.sx = Math.cos(k * Math.PI * 4); if (Math.abs(g.sx) < 0.12) g.sx = 0.12; break
    case "aplasta": g.sy = 1 - Math.cos(k * 14) * 0.34 * fin * fin; g.sx = 1 + Math.cos(k * 14) * 0.18 * fin * fin; break
    case "late": g.sx = g.sy = 1 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.14 * fin; break
    case "huye": { const lejos = Math.sin(k * Math.PI); g.dx = lejos * 34; g.dy = lejos * 9 - Math.abs(Math.sin(k * 38)) * 5; if (k > 0.5) g.sx = -1; break }
    case "vuela": { const lejos = Math.sin(k * Math.PI); g.dx = Math.sin(k * Math.PI * 2) * 46; g.dy = -lejos * 84 + Math.sin(k * 60) * 2; if (k > 0.25 && k < 0.75) g.sx = -1; break }
    case "rueda": { const lejos = Math.sin(k * Math.PI); g.dx = lejos * 26; g.dy = lejos * 13; g.giro = Math.sin(k * Math.PI * 4) * 0.12; break }
  }
  return g
}

// ---------- lo que suelta ----------
export type Mota = XY & { vx: number; vy: number; g: number; color: string; born: number; vida: number; forma: Echa | "confeti"; r: number }
const COLOR: Record<Echa, string[]> = {
  notas: ["#d9ff6b", "#ff7ab8", "#6ad7ff"], corazones: ["#ff5fa8", "#ff9acb"], burbujas: ["#c9f3ff", "#ffffff"], hojas: ["#3fa34d", "#7fce6a", "#d9a441"], gotas: ["#6ad7ff", "#c9f3ff"], estrellas: ["#ffe066", "#fffdf5"], humo: ["#e9e4f2", "#cfc8dd"],
  papeles: ["#ff5fa8", "#ffd23f", "#6ad7ff", "#d9ff6b", "#ff8a3c"], plumas: ["#fffdf5", "#f1e3cf"], fichas: ["#ffd23f"], maiz: ["#fff2c2", "#ffe066"], chispas: ["#ffb347", "#ffe066", "#ff5a2c"], arena: ["#f0d39a", "#d9b070"], polvo: ["#d8cfe0", "#bdb2c9"], zetas: ["#cfe6ff"],
}
/** Cuántas, velocidad, hacia dónde y cuánto duran. Las ligeras suben; las demás caen. */
const VUELO: Record<Echa, [n: number, ancho: number, sube: number, g: number, vida: number]> = {
  notas: [6, 40, 46, -4, 1700], corazones: [7, 44, 40, -6, 1700], burbujas: [12, 40, 34, -14, 1900], hojas: [12, 76, 44, 60, 1800], gotas: [18, 90, 96, 230, 1000], estrellas: [12, 100, 60, 20, 1100], humo: [14, 46, 30, -10, 2300], papeles: [26, 130, 110, 130, 1900],
  plumas: [9, 70, 40, 36, 2200], fichas: [10, 70, 120, 260, 1200], maiz: [16, 80, 120, 240, 1200], chispas: [18, 80, 90, 60, 1000], arena: [16, 80, 60, 200, 900], polvo: [9, 60, 18, -4, 1100], zetas: [4, 20, 26, -4, 2200],
}
export function suelta(e: Echa, x: number, y: number, now: number, poco = false): Mota[] {
  const [n, ancho, sube, g, vida] = VUELO[e], list = COLOR[e]
  return Array.from({ length: poco ? Math.min(4, n) : n }, (_, i) => ({ x: x + (Math.random() - 0.5) * 12, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * ancho, vy: -sube * (0.4 + Math.random() * 0.8), g, color: list[i % list.length]!, born: now + (g < 0 ? i * 70 : 0), vida: vida * (0.75 + Math.random() * 0.4), forma: e, r: Math.random() }))
}
export function pintaMota(ctx: Ctx2, m: Mota, now: number) {
  const old = (now - m.born) / m.vida
  if (old < 0 || old > 1) return
  ctx.globalAlpha = Math.max(0, 1 - old * old); ctx.fillStyle = m.color
  const x = Math.round(m.x * 2) / 2, y = Math.round(m.y * 2) / 2, vuelta = Math.sin(now / 90 + m.r * 9)
  switch (m.forma) {
    case "notas": case "corazones": case "estrellas": case "zetas": {
      ctx.font = `900 ${m.forma === "zetas" ? 8 + old * 7 : 11}px system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.strokeStyle = "#17131c"
      const t = m.forma === "notas" ? (m.r > 0.5 ? "♪" : "♫") : m.forma === "corazones" ? "♥" : m.forma === "zetas" ? "z" : "★", dx = x + Math.sin(old * 7 + m.r * 6) * 3
      ctx.strokeText(t, dx, y); ctx.fillText(t, dx, y); break
    }
    case "burbujas": ctx.strokeStyle = m.color; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + Math.sin(old * 9 + m.r * 6) * 3, y, 1.6 + m.r * 3, 0, 7); ctx.stroke(); break
    case "humo": case "polvo": ctx.globalAlpha *= 0.6; ctx.beginPath(); ctx.arc(x, y, (m.forma === "humo" ? 5 : 2.5) + old * (m.forma === "humo" ? 13 : 6), 0, 7); ctx.fill(); break
    case "fichas": ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.ellipse(x, y, 4, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = m.color; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.8, 3 * Math.abs(vuelta)), 3, 0, 0, 7); ctx.fill(); break
    case "hojas": case "plumas": ctx.beginPath(); ctx.ellipse(x + vuelta * 2, y, 3.4, 1.5, vuelta, 0, 7); ctx.fill(); break
    case "gotas": ctx.fillRect(x, y, 1.6, 4); break
    case "papeles": case "confeti": ctx.fillRect(x - 1.5, y - 1.5 * Math.abs(vuelta), 3, 0.6 + 3 * Math.abs(vuelta)); break
    case "maiz": ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.arc(x + 2, y - 1.6, 1.8, 0, 7); ctx.fill(); break
    default: ctx.fillRect(x - 1, y - 1, 2, 2)
  }
}

// ---------- luces ----------
/** Los que alumbran: altura, radio y color cuando no llevan el suyo. */
export const LUZ: Record<string, [z: number, r: number, c: string]> = {
  lamp: [40, 46, "#ffd27a"], farol: [50, 44, "#ffd27a"], neon: [34, 42, "#ff7ab8"], aplique: [44, 34, "#ffd27a"], bombillas: [66, 52, "#ffd9a0"], corazon: [46, 40, "#ff5fa8"], rayo: [46, 40, "#ffd23f"], hoguera: [8, 60, "#ff9a3c"], tele: [30, 46, "#6ad7ff"],
  lava: [26, 34, "#ff5fa8"], boladisco: [40, 60, "#d8cfff"], jukebox: [24, 40, "#ff8a3c"], pecera: [24, 34, "#6ad7ff"], acuario: [24, 42, "#6ad7ff"], semaforo: [40, 26, "#ff5a5a"], pantalla: [44, 40, "#a9c8ff"], adivina: [34, 36, "#b18cff"], gancho: [34, 32, "#ff7ab8"], expendedora: [30, 34, "#ff8a8a"], barbacoa: [18, 30, "#ff8a3c"], maquina: [30, 22, "#ffffff"],
}
const APAGA = new Set(["lamp", "farol", "neon", "aplique", "bombillas", "corazon", "rayo"])
export const encendida = (kind: string, n: number) => !APAGA.has(kind) || n % 2 === 0
const CANAL = ["#8e939c", "#6ad7ff", "#ff8a3c", "#ff7ab8"]
export const colorDe = (t: Thing, n: number) => (t.kind === "tele" ? CANAL[n % 4]! : t.kind === "semaforo" ? ["#ff5a5a", "#ffc21a", "#5fe07a"][n % 3]! : t.tint ?? LUZ[t.kind]![2])

// ---------- lo que le pasa a la persona ----------
/** Talla: crece o encoge con un golpe elástico y vuelve al final. */
export function tallaDe(k: number, born: number, until: number, now: number): number {
  if (now > until + 400 || now < born) return 1
  const e = now > until ? 1 - (now - until) / 400 : Math.min(1, (now - born) / 420), rebote = now > until ? e : 1 + Math.sin(e * 9) * (1 - e) * 0.3
  return 1 + (k - 1) * e * rebote
}
const HATS: Array<(c: Ctx2, x: number, y: number) => void> = [
  // vaquero, copa, cumpleaños, gorro de pollo, cocinero y cono
  (c, x, y) => { c.fillStyle = "#17131c"; c.fillRect(x - 11, y - 1, 22, 5); c.fillRect(x - 7, y - 8, 14, 9); c.fillStyle = "#a8642e"; c.fillRect(x - 10, y, 20, 3); c.fillRect(x - 6, y - 7, 12, 8); c.fillStyle = "#e3123d"; c.fillRect(x - 6, y - 2, 12, 2); c.fillStyle = "#c98a4e"; c.fillRect(x - 5, y - 7, 4, 4) },
  (c, x, y) => { c.fillStyle = "#17131c"; c.fillRect(x - 9, y - 1, 18, 4); c.fillRect(x - 6, y - 14, 12, 14); c.fillStyle = "#3a3444"; c.fillRect(x - 4, y - 13, 3, 9); c.fillStyle = "#ff5fa8"; c.fillRect(x - 6, y - 4, 12, 3) },
  (c, x, y) => { c.fillStyle = "#17131c"; c.beginPath(); c.moveTo(x - 8, y + 2); c.lineTo(x, y - 17); c.lineTo(x + 8, y + 2); c.fill(); c.fillStyle = "#6ad7ff"; c.beginPath(); c.moveTo(x - 6, y + 1); c.lineTo(x, y - 14); c.lineTo(x + 6, y + 1); c.fill(); c.fillStyle = "#ff5fa8"; c.fillRect(x - 4, y - 4, 8, 2); c.fillRect(x - 2, y - 9, 4, 2); c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(x, y - 16, 3, 0, 7); c.fill() },
  (c, x, y) => { c.fillStyle = "#17131c"; c.beginPath(); c.arc(x, y, 10, Math.PI, 0); c.fill(); c.fillStyle = "#fffdf5"; c.beginPath(); c.arc(x, y, 8.6, Math.PI, 0); c.fill(); c.fillStyle = "#e3123d"; for (const [a, b] of [[-3, -11], [0, -13], [3, -11]] as const) { c.beginPath(); c.arc(x + a, y + b + 1, 2.4, 0, 7); c.fill() } c.fillStyle = "#17131c"; c.fillRect(x - 4, y - 4, 2, 2); c.fillRect(x + 3, y - 4, 2, 2); c.fillStyle = "#ff8a3c"; c.fillRect(x - 1, y - 3, 3, 3) },
  (c, x, y) => { c.fillStyle = "#17131c"; c.fillRect(x - 7, y - 5, 14, 8); c.beginPath(); c.arc(x - 5, y - 8, 6, 0, 7); c.arc(x + 5, y - 8, 6, 0, 7); c.arc(x, y - 11, 6.4, 0, 7); c.fill(); c.fillStyle = "#fffdf5"; c.fillRect(x - 6, y - 5, 12, 7); c.beginPath(); c.arc(x - 5, y - 8, 4.8, 0, 7); c.arc(x + 5, y - 8, 4.8, 0, 7); c.arc(x, y - 11, 5.2, 0, 7); c.fill(); c.fillStyle = "#d8cfe0"; c.fillRect(x - 6, y - 1, 12, 1) },
  (c, x, y) => { c.fillStyle = "#17131c"; c.beginPath(); c.moveTo(x - 9, y + 3); c.lineTo(x - 2, y - 16); c.lineTo(x + 2, y - 16); c.lineTo(x + 9, y + 3); c.fill(); c.fillStyle = "#ff8a3c"; c.beginPath(); c.moveTo(x - 7, y + 2); c.lineTo(x - 1, y - 14); c.lineTo(x + 1, y - 14); c.lineTo(x + 7, y + 2); c.fill(); c.fillStyle = "#fffdf5"; c.fillRect(x - 4, y - 6, 8, 3) },
]
export const GORROS = HATS.length
export const gorro = (c: Ctx2, k: number, x: number, y: number) => HATS[k % HATS.length]!(c, x, y)
/** Lo que lleva en la mano y no es un vaso: helado, algodón, pizza o tarta. */
export function comida(c: Ctx2, n: number, x: number, y: number) {
  const ink = "#17131c", disc = (a: number, b: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(a, b, r, 0, 7); c.fill() }
  if (n === 6) { c.fillStyle = ink; c.beginPath(); c.moveTo(x - 1, y); c.lineTo(x + 7, y); c.lineTo(x + 3, y + 10); c.fill(); c.fillStyle = "#e0a75c"; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 6, y); c.lineTo(x + 3, y + 8); c.fill(); disc(x + 3, y - 2, 4.6, ink); disc(x + 3, y - 2, 3.6, "#ff9acb"); disc(x + 3, y - 6, 3.6, ink); disc(x + 3, y - 6, 2.7, "#fff2c2") }
  if (n === 7) { c.fillStyle = ink; c.fillRect(x + 2, y, 3, 9); c.fillStyle = "#fffdf5"; c.fillRect(x + 3, y, 1, 8); disc(x + 3, y - 4, 7, ink); disc(x + 3, y - 4, 6, "#ff9acb"); disc(x + 1, y - 6, 2.4, "#ffc9e4") }
  if (n === 8) { c.fillStyle = ink; c.beginPath(); c.moveTo(x - 2, y - 3); c.lineTo(x + 9, y - 3); c.lineTo(x + 3, y + 9); c.fill(); c.fillStyle = "#ffd23f"; c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x + 7, y - 1); c.lineTo(x + 3, y + 7); c.fill(); c.fillStyle = "#b0683f"; c.fillRect(x - 1, y - 2, 9, 2); disc(x + 2, y + 1.5, 1.2, "#e3123d"); disc(x + 5, y + 1, 1.2, "#e3123d") }
  if (n === 9) { c.fillStyle = ink; c.fillRect(x - 2, y - 5, 11, 10); c.fillStyle = "#f2c79a"; c.fillRect(x - 1, y - 1, 9, 5); c.fillStyle = "#ff9acb"; c.fillRect(x - 1, y - 4, 9, 3); c.fillRect(x - 1, y + 1, 9, 1); disc(x + 3.5, y - 6, 2.2, ink); disc(x + 3.5, y - 6, 1.4, "#e3123d") }
}
