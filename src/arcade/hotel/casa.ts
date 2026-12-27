/** La habitación propia: catálogo, plano y comprobaciones. Reglas puras, sin red ni dibujo. */
import type { Dir } from "../idle/studio/avatar.ts"
import type { FurniKind, WallDeco } from "../idle/studio/layout.ts"
import type { Mueble } from "./muebles.ts"
import type { XY } from "./plano.ts"

export type Group = "Sentarse" | "Muebles" | "Fiesta" | "Plantas y luz" | "Rarezas" | "Pared"
export type Obj = {
  id: string; name: string; price: number; group: Group; kind: FurniKind | Mueble | "maquina" | "sombrilla" | "flotador" | "cama" | "hoguera" | "canon"
  w?: number; d?: number; tint?: string; seat?: Dir; flat?: boolean
  /** Cuelga de la pared. */
  wall?: WallDeco["kind"]
  /** No se vende: se gana con un desafío. */
  won?: string
}
/** El orden es el número con el que viaja cada objeto: los nuevos, siempre al final. */
export const CATALOG: Obj[] = [
  { id: "sofa", name: "Sofá de tres", price: 60, group: "Sentarse", kind: "sofa", w: 3, seat: "sw" },
  { id: "puf-verde", name: "Puf lima", price: 18, group: "Sentarse", kind: "pouf", seat: "sw" },
  { id: "puf-rosa", name: "Puf rosa", price: 18, group: "Sentarse", kind: "pouf", tint: "#ff7ab8", seat: "sw" },
  { id: "puf-azul", name: "Puf azul", price: 18, group: "Sentarse", kind: "pouf", tint: "#6ad7ff", seat: "sw" },
  { id: "silla", name: "Silla", price: 14, group: "Sentarse", kind: "chair", tint: "#ff8a3c", seat: "se" },
  { id: "taburete", name: "Taburete", price: 16, group: "Sentarse", kind: "stool", tint: "#ff7ab8", seat: "ne" },
  { id: "butaca", name: "Butaca de cine", price: 45, group: "Sentarse", kind: "sillon", tint: "#c22848", seat: "sw" },
  { id: "cama", name: "Cama", price: 70, group: "Muebles", kind: "camita", w: 2, d: 2, tint: "#7b4bc4" },
  { id: "mesa", name: "Mesa baja", price: 25, group: "Muebles", kind: "table", w: 2 },
  { id: "estanteria", name: "Estantería", price: 40, group: "Muebles", kind: "estanteria" },
  { id: "armario", name: "Armario", price: 45, group: "Muebles", kind: "armario", tint: "#3b8fd1" },
  { id: "tele", name: "Tele", price: 90, group: "Muebles", kind: "tele" },
  { id: "discos", name: "Mueble de vinilos", price: 65, group: "Muebles", kind: "recordshelf", w: 2 },
  { id: "nevera", name: "Nevera", price: 55, group: "Muebles", kind: "fridge" },
  { id: "alfombra", name: "Alfombra grande", price: 35, group: "Muebles", kind: "rug", w: 4, d: 3, tint: "#2c5a63", flat: true },
  { id: "alfombra-rosa", name: "Alfombra rosa", price: 30, group: "Muebles", kind: "rug", w: 3, d: 3, tint: "#a83a6b", flat: true },
  { id: "cama-perro", name: "Cama de Taro", price: 25, group: "Muebles", kind: "dogbed" },
  { id: "altavoz", name: "Altavoz", price: 50, group: "Fiesta", kind: "speaker" },
  { id: "cabina", name: "Cabina de DJ", price: 160, group: "Fiesta", kind: "djbooth", d: 2 },
  { id: "pista", name: "Pista de baile", price: 140, group: "Fiesta", kind: "dancefloor", w: 3, d: 3, flat: true },
  { id: "jukebox", name: "Jukebox", price: 110, group: "Fiesta", kind: "jukebox" },
  { id: "recreativa", name: "Recreativa (de adorno)", price: 95, group: "Fiesta", kind: "arcade" },
  { id: "sinte", name: "Sintetizador", price: 85, group: "Fiesta", kind: "synth" },
  { id: "micro", name: "Micrófono", price: 30, group: "Fiesta", kind: "mic" },
  { id: "pizza", name: "Pizza abierta", price: 12, group: "Fiesta", kind: "pizza" },
  { id: "planta", name: "Planta", price: 15, group: "Plantas y luz", kind: "plant" },
  { id: "palmera", name: "Palmera", price: 28, group: "Plantas y luz", kind: "palm" },
  { id: "lampara", name: "Lámpara cálida", price: 22, group: "Plantas y luz", kind: "lamp", tint: "#ffd27a" },
  { id: "farol", name: "Farol", price: 38, group: "Plantas y luz", kind: "farol" },
  { id: "neon", name: "Neón de pie", price: 48, group: "Plantas y luz", kind: "neon" },
  { id: "pecera", name: "Pecera", price: 80, group: "Rarezas", kind: "pecera" },
  { id: "caballete", name: "Cuadro a medias", price: 42, group: "Rarezas", kind: "caballete", tint: "#ff5fa8" },
  { id: "sombrilla", name: "Sombrilla", price: 32, group: "Rarezas", kind: "sombrilla", tint: "#ff8a3c" },
  { id: "elastica", name: "Cama elástica", price: 130, group: "Rarezas", kind: "cama", w: 2, d: 2 },
  { id: "maletas", name: "Maletas sin dueño", price: 26, group: "Rarezas", kind: "maletas" },
  { id: "fuente", name: "Fuente de mármol", price: 220, group: "Rarezas", kind: "fuente", w: 2, d: 2 },
  { id: "ventana", name: "Ventana", price: 20, group: "Pared", kind: "lamp", wall: "window" },
  { id: "cartel-rojo", name: "Cartel rojo", price: 12, group: "Pared", kind: "lamp", wall: "poster", tint: "#e94f6b" },
  { id: "cartel-azul", name: "Cartel azul", price: 12, group: "Pared", kind: "lamp", wall: "poster", tint: "#3b8fd1" },
  { id: "disco-oro", name: "Disco de oro", price: 60, group: "Pared", kind: "lamp", wall: "golddisc" },
  { id: "flor", name: "Flor DANZ", price: 40, group: "Pared", kind: "lamp", wall: "flower" },
  { id: "camiseta", name: "Camiseta enmarcada", price: 34, group: "Pared", kind: "lamp", wall: "teeposter" },
  { id: "espejo", name: "Espejo", price: 30, group: "Pared", kind: "lamp", wall: "mirror" },
  // solo con desafíos
  { id: "patito", name: "El Pato de bolsillo", price: 0, group: "Rarezas", kind: "patito", won: "Gana a El Pato" },
  { id: "corona", name: "Vitrina con corona", price: 0, group: "Rarezas", kind: "coronada", won: "Gana 10 partidas" },
  { id: "flotador", name: "Flotador", price: 0, group: "Rarezas", kind: "flotador", tint: "#ffd23f", won: "Usa todas las atracciones" },
  { id: "hoguera", name: "Hoguera portátil", price: 0, group: "Plantas y luz", kind: "hoguera", won: "Pisa todas las salas" },
  { id: "trofeos", name: "Estantería de trofeos", price: 0, group: "Rarezas", kind: "trophies", won: "Juega diez partidas con gente" },
  { id: "canon", name: "Cañón de salón", price: 0, group: "Rarezas", kind: "canon", won: "Completa diez turnos de trabajo" },
]
export const objIndex = (id: string) => CATALOG.findIndex((o) => o.id === id)

export const FLOORS = [["wood", "Tarima", 0], ["checker", "Damero", 0], ["carpet", "Moqueta", 0], ["velvet", "Terciopelo", 40], ["tiles", "Baldosa", 40], ["marmol", "Mármol", 70], ["deck", "Madera de terraza", 50], ["grass", "Césped", 60], ["sand", "Arena de playa", 60], ["blanco", "Blanco", 30]] as const
export const PAPERS: Array<[wall: string, name: string, price: number]> = [["#6a4aa0", "Violeta", 0], ["#b0683f", "Teja", 0], ["#3d7a4d", "Verde", 0], ["#2d6f8c", "Azul", 30], ["#c25a86", "Rosa", 30], ["#d9a441", "Mostaza", 30], ["#d8cfe6", "Claro", 30], ["#2a2433", "Noche", 45]]
export const SIZES = [8, 10, 12] as const
/** Lo que cuesta pasar al siguiente tamaño. */
export const SIZE_PRICE = [0, 180, 360]
export const MAX_ITEMS = 80

/** o: objeto; x,y: baldosa (en la pared, −1); r: 1 si está girado. */
export type Placed = XY & { o: number; r: 0 | 1 }
export type Casa = { size: number; floor: number; wall: number; items: Placed[] }
export const firstCasa = (): Casa => ({ size: 8, floor: 0, wall: 0, items: [{ o: objIndex("cama"), x: 5, y: 0, r: 0 }, { o: objIndex("puf-verde"), x: 3, y: 5, r: 0 }, { o: objIndex("lampara"), x: 4, y: 0, r: 0 }, { o: objIndex("ventana"), x: 2, y: -1, r: 0 }] })
export const DOOR_AT: XY[] = [{ x: 0, y: 3 }, { x: 1, y: 3 }]

const FLIP: Record<Dir, Dir> = { se: "sw", sw: "se", ne: "nw", nw: "ne" }
/** Medidas y asiento del objeto ya girado. */
export function shapeOf(p: Placed) {
  const o = CATALOG[p.o]!, w = o.w ?? 1, d = o.d ?? 1
  return { def: o, w: p.r ? d : w, d: p.r ? w : d, seat: o.seat && (p.r ? FLIP[o.seat] : o.seat) }
}
const cells = (p: Placed) => { const { w, d } = shapeOf(p); return Array.from({ length: w * d }, (_, i) => ({ x: p.x + (i % w), y: p.y + Math.floor(i / w) })) }
/** ¿Cabe ahí? El objeto que se está moviendo no se estorba a sí mismo. */
export function fits(c: Casa, p: Placed, except = -1): boolean {
  const { def } = shapeOf(p), n = c.size
  if (def.wall) {
    if ((p.x === -1) === (p.y === -1)) return false
    const along = p.x === -1 ? p.y : p.x
    // la puerta del ascensor está en la pared izquierda
    if (along < 0 || along + 1.6 > n || (p.x === -1 && along >= 2 && along <= 4)) return false
    return !c.items.some((q, i) => i !== except && shapeOf(q).def.wall && (q.x === -1) === (p.x === -1) && Math.abs((q.x === -1 ? q.y : q.x) - along) < 2)
  }
  const mine = cells(p)
  if (mine.some((t) => t.x < 0 || t.y < 0 || t.x >= n || t.y >= n)) return false
  if (!def.flat && mine.some((t) => DOOR_AT.some((q) => q.x === t.x && q.y === t.y))) return false
  return !c.items.some((q, i) => { const s = shapeOf(q).def; return i !== except && !s.wall && Boolean(s.flat) === Boolean(def.flat) && cells(q).some((t) => mine.some((m) => m.x === t.x && m.y === t.y)) })
}
/** Qué objeto hay en la baldosa: lo de encima antes que la alfombra. */
export function objAt(c: Casa, x: number, y: number): number {
  let flat = -1
  for (let i = c.items.length - 1; i >= 0; i--) {
    const p = c.items[i]!, { def } = shapeOf(p)
    if (def.wall ? (p.x === -1 ? x === -1 && (y === p.y || y === p.y + 1) : y === -1 && (x === p.x || x === p.x + 1)) : cells(p).some((t) => t.x === x && t.y === y)) { if (!def.flat) return i; if (flat < 0) flat = i }
  }
  return flat
}

/** Compacta para enviarla a quien visita, y comprobada al llegar. */
export type Wired = { z: number; f: number; w: number; i: number[][] }
export const packCasa = (c: Casa): Wired => ({ z: c.size, f: c.floor, w: c.wall, i: c.items.map((p) => [p.o, p.x, p.y, p.r]) })
export function parseCasa(v: unknown): Casa | null {
  if (typeof v !== "object" || v === null) return null
  const { z, f, w, i } = v as Record<string, unknown>
  if (!(SIZES as readonly unknown[]).includes(z) || !Number.isInteger(f) || !FLOORS[f as number] || !Number.isInteger(w) || !PAPERS[w as number] || !Array.isArray(i) || i.length > MAX_ITEMS) return null
  const c: Casa = { size: z as number, floor: f as number, wall: w as number, items: [] }
  for (const q of i) {
    if (!Array.isArray(q) || q.length !== 4 || !q.every(Number.isInteger) || !CATALOG[q[0]] || (q[3] !== 0 && q[3] !== 1)) return null
    const p: Placed = { o: q[0], x: q[1], y: q[2], r: q[3] }
    if (!fits(c, p)) return null
    c.items.push(p)
  }
  return c
}
