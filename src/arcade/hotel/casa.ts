/** La habitación propia: catálogo, plano y comprobaciones. Reglas puras, sin red ni dibujo. */
import type { Dir } from "../idle/studio/avatar.ts"
import type { Cosa } from "./cosas.ts"
import type { FurniKind } from "../idle/studio/layout.ts"
import type { Mueble } from "./muebles.ts"
import { largoDe, type Colgado } from "./pared.ts"
import type { XY } from "./plano.ts"

export type Group = "Sentarse" | "Muebles" | "Fiesta" | "Plantas y luz" | "Rarezas" | "Pared" | "Caprichos"
export type Obj = {
  id: string; name: string; price: number; group: Group; kind: FurniKind | Mueble | Cosa | "maquina" | "sombrilla" | "flotador" | "cama" | "hoguera" | "canon"
  w?: number; d?: number; tint?: string; seat?: Dir; flat?: boolean
  /** Cuelga de la pared. */
  wall?: Colgado["kind"]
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
  { id: "recreativa", name: "Recreativa que funciona", price: 95, group: "Fiesta", kind: "arcade" },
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
  // todo lo de aquí abajo hace algo al tocarlo, como lo de arriba
  { id: "piano", name: "Piano", price: 150, group: "Fiesta", kind: "piano", w: 2, tint: "#3a2458" },
  { id: "bateria", name: "Batería", price: 140, group: "Fiesta", kind: "bateria", w: 2, d: 2, tint: "#e3123d" },
  { id: "guitarra", name: "Guitarra", price: 60, group: "Fiesta", kind: "guitarra", tint: "#d9743a" },
  { id: "bola-disco", name: "Bola de disco", price: 90, group: "Fiesta", kind: "boladisco" },
  { id: "humo", name: "Máquina de humo", price: 55, group: "Fiesta", kind: "humo" },
  { id: "tarta", name: "Tarta con velas", price: 25, group: "Fiesta", kind: "tarta", tint: "#ff9acb" },
  { id: "laser", name: "Foco láser", price: 70, group: "Fiesta", kind: "laser", tint: "#ff5fa8" },
  { id: "futbolin", name: "Futbolín", price: 120, group: "Fiesta", kind: "futbolin", w: 2 },
  { id: "billar", name: "Billar", price: 180, group: "Fiesta", kind: "billar", w: 3, d: 2 },
  { id: "gancho", name: "Máquina del gancho", price: 130, group: "Fiesta", kind: "gancho", tint: "#ff5fa8" },
  { id: "fotomaton", name: "Fotomatón", price: 160, group: "Fiesta", kind: "fotomaton", w: 2, tint: "#7b4bc4" },
  { id: "chicles", name: "Máquina de chicles", price: 45, group: "Fiesta", kind: "chicles", tint: "#e3123d" },
  { id: "gata", name: "Gata Bafle", price: 75, group: "Rarezas", kind: "gato", tint: "#ff9a4d" },
  { id: "peluche", name: "Oso gigante", price: 50, group: "Rarezas", kind: "peluche", tint: "#d9964a" },
  { id: "acuario", name: "Acuario grande", price: 120, group: "Rarezas", kind: "acuario", w: 2 },
  { id: "vater", name: "Váter", price: 35, group: "Rarezas", kind: "vater", tint: "#ff9acb" },
  { id: "ducha", name: "Ducha", price: 60, group: "Rarezas", kind: "ducha", tint: "#6ad7ff" },
  { id: "globo", name: "Globo terráqueo", price: 55, group: "Rarezas", kind: "globo", tint: "#3fb8ff" },
  { id: "telefono", name: "Teléfono antiguo", price: 40, group: "Rarezas", kind: "telefono", tint: "#c22040" },
  { id: "reloj-pie", name: "Reloj de pie", price: 85, group: "Muebles", kind: "relojpie" },
  { id: "armadura", name: "Armadura", price: 110, group: "Rarezas", kind: "armadura" },
  { id: "maniqui", name: "Maniquí", price: 45, group: "Rarezas", kind: "maniqui", tint: "#ff8a3c" },
  { id: "telescopio", name: "Telescopio", price: 95, group: "Rarezas", kind: "telescopio" },
  { id: "flamenco", name: "Flamenco de jardín", price: 30, group: "Rarezas", kind: "flamenco", tint: "#ff7ab8" },
  { id: "caja-sorpresa", name: "Caja sorpresa", price: 28, group: "Rarezas", kind: "cajasorpresa", tint: "#7b4bc4" },
  { id: "cofre", name: "Cofre del tesoro", price: 80, group: "Rarezas", kind: "cofre" },
  { id: "saco", name: "Saco de boxeo", price: 65, group: "Rarezas", kind: "saco", tint: "#c22040" },
  { id: "canasta", name: "Canasta", price: 70, group: "Rarezas", kind: "canasta", tint: "#ff8a3c" },
  { id: "semaforo", name: "Semáforo", price: 48, group: "Plantas y luz", kind: "semaforo" },
  { id: "kart", name: "Kart sin motor", price: 140, group: "Rarezas", kind: "kart", w: 2, tint: "#e3123d" },
  { id: "lava", name: "Lámpara de lava", price: 38, group: "Plantas y luz", kind: "lava", tint: "#ff5fa8" },
  { id: "ventilador", name: "Ventilador", price: 32, group: "Muebles", kind: "ventiladorpie", tint: "#6ad7ff" },
  { id: "jarron", name: "Jarrón carísimo", price: 44, group: "Plantas y luz", kind: "jarron", tint: "#3b8fd1" },
  { id: "jardinera", name: "Jardinera", price: 26, group: "Plantas y luz", kind: "jardinera", w: 2, tint: "#c98a4e" },
  { id: "perchero", name: "Perchero con gorros", price: 36, group: "Muebles", kind: "perchero" },
  { id: "columna", name: "Columna", price: 42, group: "Muebles", kind: "columna" },
  { id: "banco", name: "Banco de parque", price: 34, group: "Sentarse", kind: "banco", w: 2, seat: "sw", tint: "#d9a066" },
  { id: "cuadro", name: "Retrato antiguo", price: 40, group: "Pared", kind: "lamp", wall: "cuadro", tint: "#c22848" },
  { id: "pez", name: "Pez cantarín", price: 45, group: "Pared", kind: "lamp", wall: "pez", tint: "#36b37e" },
  { id: "reloj", name: "Reloj", price: 28, group: "Pared", kind: "lamp", wall: "reloj", tint: "#ff8a3c" },
  { id: "corazon", name: "Neón de corazón", price: 48, group: "Pared", kind: "lamp", wall: "corazon", tint: "#ff5fa8" },
  { id: "rayo", name: "Neón de rayo", price: 48, group: "Pared", kind: "lamp", wall: "rayo", tint: "#ffd23f" },
  { id: "repisa", name: "Repisa", price: 24, group: "Pared", kind: "lamp", wall: "estante", tint: "#ff8a3c" },
  { id: "diana", name: "Diana", price: 38, group: "Pared", kind: "lamp", wall: "diana" },
  { id: "banderines", name: "Banderines", price: 16, group: "Pared", kind: "lamp", wall: "banderines" },
  { id: "bombillas", name: "Guirnalda de luces", price: 26, group: "Pared", kind: "lamp", wall: "bombillas" },
  { id: "pantalla", name: "Pantalla grande", price: 95, group: "Pared", kind: "lamp", wall: "pantalla" },
  { id: "interruptor", name: "Interruptor", price: 10, group: "Pared", kind: "lamp", wall: "interruptor" },
  { id: "aplique", name: "Aplique", price: 20, group: "Pared", kind: "lamp", wall: "aplique", tint: "#ffd27a" },
  { id: "paisaje", name: "Paisaje de playa", price: 32, group: "Pared", kind: "lamp", wall: "marco", tint: "#2a1a4f" },
  { id: "xilofono", name: "Xilófono", price: 0, group: "Fiesta", kind: "xilofono", w: 2, won: "Prueba 40 objetos distintos" },
  { id: "dino", name: "Dinosaurio", price: 0, group: "Rarezas", kind: "dino", tint: "#36b37e", won: "Prueba 110 objetos distintos" },
  { id: "bau", name: "Bau de cartón", price: 0, group: "Rarezas", kind: "bau", won: "Encuentra a Bau en todas las salas" },
  { id: "copa", name: "La Copa", price: 0, group: "Rarezas", kind: "copa", won: "Saca un 10 en cuatro pruebas" },
  // para quien ya lo tiene todo: cuestan varios días de ahorro
  { id: "loro", name: "Loro bocazas", price: 600, group: "Caprichos", kind: "loro", tint: "#36b37e" },
  { id: "torre-luz", name: "Torre de focos", price: 700, group: "Caprichos", kind: "torreluz" },
  { id: "genio", name: "Lámpara del genio", price: 900, group: "Caprichos", kind: "genio", tint: "#f2c14e" },
  { id: "adivina", name: "Adivina mecánica", price: 1000, group: "Caprichos", kind: "adivina", tint: "#7b4bc4" },
  { id: "barca", name: "Barca de remos", price: 1200, group: "Caprichos", kind: "barca", w: 2, tint: "#3b8fd1" },
  { id: "muralla", name: "Pared de bafles", price: 1500, group: "Caprichos", kind: "muralla", w: 3, tint: "#ff5fa8" },
  { id: "moto", name: "Moto en el salón", price: 1800, group: "Caprichos", kind: "moto", w: 2, tint: "#7b4bc4" },
  { id: "coche", name: "Coche en el salón", price: 2500, group: "Caprichos", kind: "coche", w: 2, tint: "#ffc21a" },
  { id: "casillero", name: "Casillero de la 207", price: 0, group: "Pared", kind: "lamp", wall: "llavero", won: "Encuentra la llave de la 207" },
  // los sellos del reto de hoy y el primer día
  { id: "gallina", name: "Gallina de compañía", price: 0, group: "Rarezas", kind: "gallina", tint: "#fffdf5", won: "Reúne 7 sellos" },
  { id: "podio", name: "Podio de salón", price: 0, group: "Rarezas", kind: "podio", w: 3, won: "Reúne 15 sellos" },
  { id: "carretilla", name: "Carretilla elevadora", price: 0, group: "Rarezas", kind: "toro", w: 3, tint: "#f2a33c", won: "Reúne 30 sellos" },
  { id: "seta", name: "Seta gigante", price: 0, group: "Rarezas", kind: "seta", tint: "#7f5bd6", won: "Completa tu primer día" },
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
/** El cuarto recién estrenado ya tiene vida: cama, música, una gata y algo que tocar en cada rincón. */
const ESTRENO: Array<[id: string, x: number, y: number, r?: 1]> = [
  ["alfombra", 2, 3], ["cama", 5, 0], ["lampara", 4, 0], ["estanteria", 3, 0], ["lava", 7, 0], ["planta", 0, 0], ["puf-verde", 3, 4], ["puf-rosa", 5, 6, 1], ["mesa", 4, 5], ["gata", 6, 3], ["guitarra", 1, 0], ["tele", 0, 5, 1], ["caja-sorpresa", 7, 7],
  ["ventana", 2, -1], ["corazon", 5, -1], ["cartel-rojo", 0, -1], ["repisa", -1, 5], ["interruptor", -1, 1],
]
export const firstCasa = (): Casa => ({ size: 8, floor: 0, wall: 0, items: ESTRENO.map(([id, x, y, r]) => ({ o: objIndex(id), x, y, r: r ?? 0 })) })
export const DOOR_AT: XY[] = [{ x: 0, y: 3 }, { x: 1, y: 3 }]

const FLIP: Record<Dir, Dir> = { se: "sw", sw: "se", ne: "nw", nw: "ne" }
/** Medidas y asiento del objeto ya girado. */
export function shapeOf(p: Placed) {
  const o = CATALOG[p.o]!, w = o.w ?? 1, d = o.d ?? 1
  return { def: o, w: p.r ? d : w, d: p.r ? w : d, seat: o.seat && (p.r ? FLIP[o.seat] : o.seat) }
}
/** Lo que ocupa en la pared. */
const wide = (o: Obj) => largoDe({ kind: o.wall! })
const cells = (p: Placed) => { const { w, d } = shapeOf(p); return Array.from({ length: w * d }, (_, i) => ({ x: p.x + (i % w), y: p.y + Math.floor(i / w) })) }
/** ¿Cabe ahí? El objeto que se está moviendo no se estorba a sí mismo. */
export function fits(c: Casa, p: Placed, except = -1): boolean {
  const { def } = shapeOf(p), n = c.size
  if (def.wall) {
    if ((p.x === -1) === (p.y === -1)) return false
    const along = p.x === -1 ? p.y : p.x
    // la puerta del ascensor está en la pared izquierda
    if (along < 0 || along + wide(def) > n || (p.x === -1 && along < 4.4 && along + wide(def) > 2.7)) return false
    return !c.items.some((q, i) => { const o = shapeOf(q).def, a = q.x === -1 ? q.y : q.x; return i !== except && o.wall && (q.x === -1) === (p.x === -1) && a < along + Math.ceil(wide(def)) && along < a + Math.ceil(wide(o)) })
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
    if (def.wall ? (p.x === -1 ? x === -1 && y >= p.y && y < p.y + Math.ceil(wide(def)) : y === -1 && x >= p.x && x < p.x + Math.ceil(wide(def))) : cells(p).some((t) => t.x === x && t.y === y)) { if (!def.flat) return i; if (flat < 0) flat = i }
  }
  return flat
}

/** Compacta para enviarla a quien visita, y comprobada al llegar. */
export type Wired = { z: number; f: number; w: number; i: number[][] }
export const packCasa = (c: Casa): Wired => ({ z: c.size, f: c.floor, w: c.wall, i: c.items.map((p) => [p.o, p.x, p.y, p.r]) })
/** Con `aparta`, lo que no se entiende o no cabe se deja ahí en vez de dar por mala la habitación entera. */
export function parseCasa(v: unknown, aparta?: number[][]): Casa | null {
  if (typeof v !== "object" || v === null) return null
  const { z, f, w, i } = v as Record<string, unknown>
  if (!(SIZES as readonly unknown[]).includes(z) || !Number.isInteger(f) || !FLOORS[f as number] || !Number.isInteger(w) || !PAPERS[w as number] || !Array.isArray(i) || i.length > MAX_ITEMS) return null
  const c: Casa = { size: z as number, floor: f as number, wall: w as number, items: [] }
  for (const q of i) {
    if (!Array.isArray(q) || q.length !== 4 || !q.every(Number.isInteger) || q[0] < 0 || (q[3] !== 0 && q[3] !== 1)) return null
    if (!CATALOG[q[0]]) { if (!aparta) return null; aparta.push(q); continue }
    const p: Placed = { o: q[0], x: q[1], y: q[2], r: q[3] }
    if (!fits(c, p)) { if (!aparta) return null; aparta.push(q); continue }
    c.items.push(p)
  }
  return c
}
