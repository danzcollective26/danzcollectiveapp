/** El bolsillo: fichas, inventario, desafíos y habitación. Sin cuenta se guarda en el dispositivo; con ella, además en la cuenta (cuenta.ts). */
import { apunta, type Rival } from "./bots.ts"
import { CATALOG, firstCasa, FLOORS, MAX_ITEMS, objIndex, packCasa, PAPERS, parseCasa, SIZE_PRICE, SIZES, type Casa, type Placed } from "./casa.ts"
import { GRACIAS } from "./gracias.ts"
import { NOTAS_207, RASTROS } from "./llave.ts"
import { KINDS } from "./partida.ts"
import { diaDe, mejora, PREMIOS, RETO_FICHAS, retoDe, type Jugada } from "./retos.ts"
import { PUBLIC_ROOMS, type RoomId, type Way } from "./salas.ts"
import { RIDES } from "./toboganes.ts"
import { JOBS, type Job } from "./trabajos.ts"

export type Event =
  | ({ e: "game"; bots: boolean } & Jugada)
  | { e: "room"; id: RoomId } | { e: "way"; way: Way } | { e: "ride"; r: number } | { e: "job"; pay: number; job?: Job; /** Encargos cumplidos. */ n?: number } | { e: "strike" }
  | { e: "film" } | { e: "maze" } | { e: "drink" } | { e: "buy" } | { e: "visit" } | { e: "guest" } | { e: "place"; /** Qué se ha colocado: cuentan objetos distintos. */ id?: string } | { e: "serve" } | { e: "bag" } | { e: "clean" }
  /** Un tipo de objeto que se prueba por primera vez, Bau en su escondite de hoy y un diez en una prueba. */
  | { e: "find"; id: string } | { e: "bau"; id: RoomId } | { e: "pleno"; id: string }
  /** Una nota de la llave de la 207, en su orden. */
  | { e: "pista"; n: number }
export type Challenge = { id: string; name: string; goal: number; coins: number; prize?: string; /** Un texto cuenta cosas distintas; un número suma. */ hit: (e: Event) => string | number }
const n = (ok: boolean) => (ok ? 1 : 0)
/** Un turno cuenta para los desafíos si se ha trabajado de verdad. */
const turno = (e: Event) => e.e === "job" && e.pay >= 6

/** Los de siempre. Los seis primeros dan un objeto que no está en la tienda. */
export const FOREVER: Challenge[] = [
  { id: "salas", name: "Pisa todas las salas", goal: PUBLIC_ROOMS.length, coins: 40, prize: "hoguera", hit: (e) => (e.e === "room" && e.id !== "casa" ? e.id : 0) },
  { id: "atracciones", name: "Usa todas las atracciones y toboganes", goal: RIDES.length, coins: 40, prize: "flotador", hit: (e) => (e.e === "ride" ? `r${e.r}` : 0) },
  { id: "pato", name: "Gana a El Pato", goal: 1, coins: 30, prize: "patito", hit: (e) => n(e.e === "game" && e.kind === "pato" && e.won) },
  { id: "coronas", name: "Gana 10 partidas", goal: 10, coins: 60, prize: "corona", hit: (e) => n(e.e === "game" && e.won) },
  { id: "juntos", name: "Juega 10 partidas con gente", goal: 10, coins: 80, prize: "trofeos", hit: (e) => n(e.e === "game" && !e.bots) },
  { id: "turnos", name: "Completa 10 turnos de trabajo", goal: 10, coins: 60, prize: "canon", hit: (e) => n(turno(e)) },
  { id: "todos", name: "Juega a los nueve juegos", goal: KINDS.length, coins: 60, hit: (e) => (e.e === "game" ? e.kind : 0) },
  { id: "vias", name: "Baja por barra, tubo y trampilla", goal: 3, coins: 25, hit: (e) => (e.e === "way" && ["barra", "tubo", "trampilla"].includes(e.way) ? e.way : 0) },
  { id: "laberinto", name: "Llega al centro del laberinto", goal: 1, coins: 25, hit: (e) => n(e.e === "maze") },
  { id: "cine", name: "Ve tres cortos enteros en el cine", goal: 3, coins: 30, hit: (e) => n(e.e === "film") },
  { id: "decorar", name: "Coloca 12 objetos distintos en tu habitación", goal: 12, coins: 40, hit: (e) => (e.e === "place" && e.id ? e.id : 0) },
  { id: "visitar", name: "Visita la habitación de alguien", goal: 1, coins: 30, hit: (e) => n(e.e === "visit") },
  { id: "anfitrion", name: "Recibe tres visitas en tu habitación", goal: 3, coins: 40, hit: (e) => n(e.e === "guest") },
  { id: "camarero", name: "Sirve 30 vasos en la cafetería", goal: 30, coins: 50, hit: (e) => n(e.e === "serve") },
  { id: "bau", name: "Encuentra a Bau en todas las salas", goal: PUBLIC_ROOMS.length, coins: 60, prize: "bau", hit: (e) => (e.e === "bau" ? e.id : 0) },
  { id: "curioso", name: "Prueba 40 objetos distintos", goal: 40, coins: 40, prize: "xilofono", hit: (e) => (e.e === "find" ? e.id : 0) },
  { id: "curiosisimo", name: "Prueba 110 objetos distintos", goal: 110, coins: 100, prize: "dino", hit: (e) => (e.e === "find" ? e.id : 0) },
  { id: "barrio", name: "Haz un turno en los cuatro sitios del barrio", goal: 4, coins: 60, hit: (e) => (e.e === "job" && turno(e) && e.job && JOBS[e.job].mano ? e.job : 0) },
  { id: "bolos", name: "Haz 10 plenos en la bolera", goal: 10, coins: 50, hit: (e) => n(e.e === "strike") },
  { id: "plenos", name: "Saca un 10 en cuatro pruebas distintas", goal: 4, coins: 50, prize: "copa", hit: (e) => (e.e === "pleno" ? e.id : 0) },
  { id: "llave", name: "Encuentra la llave de la 207. Empieza por el casillero de recepción", goal: NOTAS_207.length, coins: 80, prize: "casillero", hit: (e) => (e.e === "pista" ? `p${e.n}` : 0) },
  { id: "luismi", name: "¿Dónde está Luismi? Prueba 6 cosas que sepan de él", goal: 6, coins: 60, hit: (e) => (e.e === "find" && RASTROS.includes(e.id) ? e.id : 0) },
]
/** Cada día salen tres, los mismos para todo el mundo. */
export const DAILY: Challenge[] = [
  { id: "d-juega", name: "Juega 2 partidas", goal: 2, coins: 20, hit: (e) => n(e.e === "game") },
  { id: "d-gana", name: "Gana una partida", goal: 1, coins: 25, hit: (e) => n(e.e === "game" && e.won) },
  { id: "d-salas", name: "Pasa por 5 salas", goal: 5, coins: 15, hit: (e) => (e.e === "room" ? e.id : 0) },
  { id: "d-atracciones", name: "Súbete a 3 atracciones distintas", goal: 3, coins: 20, hit: (e) => (e.e === "ride" ? `r${e.r}` : 0) },
  { id: "d-turno", name: "Haz un turno de trabajo", goal: 1, coins: 20, hit: (e) => n(turno(e)) },
  { id: "d-barra", name: "Baja por una barra de bomberos", goal: 1, coins: 12, hit: (e) => n(e.e === "way" && e.way === "barra") },
  { id: "d-corto", name: "Ve un corto entero en el cine", goal: 1, coins: 18, hit: (e) => n(e.e === "film") },
  { id: "d-limpia", name: "Recoge 8 cosas tiradas", goal: 8, coins: 18, hit: (e) => n(e.e === "clean") },
  { id: "d-maletas", name: "Entrega 2 maletas", goal: 2, coins: 20, hit: (e) => n(e.e === "bag") },
  { id: "d-vasos", name: "Sirve 6 vasos en la cafetería", goal: 6, coins: 18, hit: (e) => n(e.e === "serve") },
  { id: "d-bau", name: "Encuentra a Bau en 3 salas", goal: 3, coins: 22, hit: (e) => (e.e === "bau" ? e.id : 0) },
  { id: "d-curioso", name: "Prueba 6 objetos distintos", goal: 6, coins: 15, hit: (e) => (e.e === "find" ? e.id : 0) },
  { id: "d-barrio", name: "Haz un turno en el barrio", goal: 1, coins: 25, hit: (e) => n(e.e === "job" && turno(e) && Boolean(e.job && JOBS[e.job].mano)) },
  { id: "d-bolos", name: "Haz 2 plenos en la bolera", goal: 2, coins: 20, hit: (e) => n(e.e === "strike") },
  { id: "d-pleno", name: "Saca un 10 en una prueba", goal: 1, coins: 18, hit: (e) => n(e.e === "pleno") },
]
export const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
const mix = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0 }
export const todays = (day: string): Challenge[] => DAILY.map((c) => ({ c, h: mix(day + c.id) })).sort((a, b) => a.h - b.h).slice(0, 3).map((v) => v.c)
/** Una cosa a mitad de precio cada día, solo en la tienda. */
export const dealOf = (day: string) => { const list = CATALOG.map((o, i) => ({ o, i })).filter(({ o }) => o.price >= 30); return list[mix(`${day}oferta`) % list.length]!.i }

export type Bolsillo = { v: 1; coins: number; inv: Record<string, number>; casa: Casa; floors: number[]; papers: number[]; day: string; bots: number; /** Turnos cobrados hoy. */ turnos: number; /** Lo más que has hecho en un turno de cada trabajo. */ marcas: Record<string, number>; /** Tu mejor marca en cada juego. */ mejores: Record<string, number>; /** Los días que has cumplido el reto, y cuántos sellos son ya premio. */ sellos: number[]; /** Cómo de fuerte juegan contigo los bots. */ rivales: Record<string, Rival>; /** Qué pasos del primer día están hechos: un bit cada uno. */ guia: number; /** El objeto para el que ahorras. */ meta: string | null; daily: Record<string, string[] | number>; ever: Record<string, string[] | number>; done: string[]; /** Tipos de objeto ya probados. */ vistos: string[]; /** Regalos de una sola vez ya entregados. */ caja: number; /** Muebles puestos que esta versión no conoce: se guardan tal cual para no perderlos. */ raros?: number[][] }
/** Lo que da probar un objeto nuevo. */
export const CURIOSO = 2
export const START = 150, GIFT = 40
/** Partidas con bots que pagan al día: probar siempre se puede, vivir de ello no. */
export const BOT_PAID = 6
/** Turnos que se cobran enteros cada día; los demás, a la mitad. */
export const TURNOS = 5
const FREE_FLOORS = FLOORS.flatMap((f, i) => (f[2] === 0 ? [i] : [])), FREE_PAPERS = PAPERS.flatMap((p, i) => (p[2] === 0 ? [i] : []))
export const newBolsillo = (day = dayOf()): Bolsillo => ({ v: 1, coins: START, inv: { planta: 1, "cartel-rojo": 1 }, casa: firstCasa(), floors: FREE_FLOORS, papers: FREE_PAPERS, day, bots: 0, turnos: 0, marcas: {}, mejores: {}, sellos: [], rivales: {}, guia: 0, meta: null, daily: {}, ever: {}, done: [], vistos: [], caja: CAJA })
export const countOf = (v: string[] | number | undefined) => (Array.isArray(v) ? v.length : v ?? 0)

/** Día nuevo: regalo de bienvenida y desafíos a cero. */
export function newDay(b: Bolsillo, day = dayOf()): { b: Bolsillo; gift: number } {
  // atrasar el reloj del móvil no trae otro regalo
  return day <= b.day ? { b, gift: 0 } : { b: { ...b, day, bots: 0, turnos: 0, daily: {}, coins: b.coins + GIFT }, gift: GIFT }
}
/** Lo que recibe quien ya tenía habitación cuando llegaron los objetos que hacen cosas. Una vez. */
export const CAJA = 1
const REGALO = ["gata", "guitarra", "lava", "caja-sorpresa", "corazon", "interruptor", "pez", "tarta"]
export function openCaja(b: Bolsillo): { b: Bolsillo; news: string | null } {
  return b.caja >= CAJA ? { b, news: null } : { b: { ...b, caja: CAJA, inv: REGALO.reduce((inv, id) => add(inv, id, 1), b.inv) }, news: `Regalo del hotel: ${REGALO.length} objetos nuevos en tu armario` }
}
/** El primer día, paso a paso. Se puede saltar. */
export const GUIA: Array<{ id: "juega" | "trabaja" | "compra" | "coloca"; name: string; line: string; hit: (e: Event) => boolean }> = [
  { id: "juega", name: "Juega una partida", line: "Con gente o con bots. Elige juego y te llevo", hit: (e) => e.e === "game" },
  { id: "trabaja", name: "Haz un turno", line: "Un minuto de trabajo y a cobrar", hit: turno },
  { id: "compra", name: "Compra algo", line: "Ya tienes fichas. Alpi te espera", hit: (e) => e.e === "buy" },
  { id: "coloca", name: "Colócalo en tu habitación", line: "Así se nota que vive alguien", hit: (e) => e.e === "place" },
]
export const GUIADO = (1 << GUIA.length) - 1, GUIA_FICHAS = 60
export const pasoGuia = (b: Bolsillo) => GUIA.findIndex((_, i) => !(b.guia & (1 << i)))
export const sinGuia = (b: Bolsillo): Bolsillo => ({ ...b, guia: GUIADO })
export const retoHecho = (b: Bolsillo) => b.sellos.includes(diaDe(b.day))

/** Lo que se cobra. Jugar con gente es lo que mejor paga del hotel. */
export function payFor(e: Event, bots: number, turnos = 0): number {
  if (e.e === "job") return turnos >= TURNOS ? Math.ceil(e.pay / 2) : e.pay
  if (e.e !== "game") return 0
  if (e.bots) return bots >= BOT_PAID ? 0 : e.won ? 8 : 4
  return e.won ? 45 : 30
}
/** Aplica lo que ha pasado y devuelve lo que hay que celebrar. */
export function happen(b: Bolsillo, e: Event): { b: Bolsillo; news: string[] } {
  // lo ya probado no vuelve a pagar, pero cuenta para el desafío del día
  const news: string[] = [], pay = payFor(e, b.bots, b.turnos), nuevo = e.e === "find" && !b.vistos.includes(e.id)
  let next: Bolsillo = { ...b, coins: b.coins + pay + (nuevo ? CURIOSO : 0), vistos: nuevo ? [...b.vistos, e.id] : b.vistos, bots: b.bots + (e.e === "game" && e.bots ? 1 : 0), turnos: b.turnos + (e.e === "job" && pay ? 1 : 0) }
  if (pay) news.push(e.e === "job" && b.turnos >= TURNOS ? `+${pay} fichas: a partir del sexto turno del día se cobra la mitad` : `+${pay} fichas`)
  if (e.e === "job" && e.job && e.n && e.n > (b.marcas[e.job] ?? 0)) { if (b.marcas[e.job]) news.push(`Tu mejor turno: ${e.n}`); next.marcas = { ...b.marcas, [e.job]: e.n } }
  if (e.e === "game") {
    if (e.marca !== undefined && mejora(e.kind, e.marca, b.mejores[e.kind])) next.mejores = { ...b.mejores, [e.kind]: e.marca }
    if (e.bots) {
      const era = b.rivales[e.kind] ?? [0, 0], es = apunta(era, e.won)
      next.rivales = { ...b.rivales, [e.kind]: es }
      if (es[0] !== era[0]) news.push(es[0] > era[0] ? "Los bots te han cogido la medida: aquí van a apretar más" : "Los bots aflojan un poco en este juego")
    }
    const reto = retoDe(b.day)
    if (!retoHecho(b) && reto.ok(e)) {
      const sellos = [...b.sellos, diaDe(b.day)], premio = PREMIOS.find((p) => p.sellos === sellos.length)
      next = { ...next, sellos, coins: next.coins + RETO_FICHAS, inv: premio ? add(next.inv, premio.id, 1) : next.inv }
      news.push(`Reto de hoy cumplido: sello ${sellos.length} y +${RETO_FICHAS} fichas${premio ? `. Te llevas: ${CATALOG[objIndex(premio.id)]!.name}` : ""}`)
    }
  }
  if (b.guia !== GUIADO) {
    const guia = GUIA.reduce((n, g, i) => (g.hit(e) ? n | (1 << i) : n), b.guia)
    if (guia !== b.guia) next = guia === GUIADO ? { ...next, guia, coins: next.coins + GUIA_FICHAS, inv: add(next.inv, "seta", 1) } : { ...next, guia }
    if (guia === GUIADO) news.push(`Primer día completo: +${GUIA_FICHAS} fichas y una seta gigante para tu cuarto`)
  }
  const run = (list: Challenge[], where: "daily" | "ever") => {
    for (const c of list) {
      const id = where === "daily" ? `${next.day}:${c.id}` : c.id, hit = c.hit(e)
      if (!hit || (where === "daily" ? countOf(next.daily[c.id]) >= c.goal : next.done.includes(id))) continue
      const old = next[where][c.id]
      const now = typeof hit === "string" ? (Array.isArray(old) ? (old.includes(hit) ? old : [...old, hit]) : [...Array.from({ length: countOf(old) }, (_, i) => `antes${i}`), hit]) : countOf(old) + hit
      next = { ...next, [where]: { ...next[where], [c.id]: now } }
      if (countOf(now) < c.goal) continue
      next = { ...next, coins: next.coins + c.coins, done: where === "ever" ? [...next.done, id] : next.done, inv: c.prize ? add(next.inv, c.prize, 1) : next.inv }
      news.push(`${c.name}: +${c.coins} fichas${c.prize ? ` y ${CATALOG[objIndex(c.prize)]!.name}` : ""}`)
    }
  }
  run(todays(b.day), "daily"); run(FOREVER, "ever")
  return next.coins === b.coins && JSON.stringify(next) === JSON.stringify(b) ? { b, news } : { b: next, news }
}
const add = (inv: Record<string, number>, id: string, k: number) => { const out = { ...inv, [id]: Math.max(0, (inv[id] ?? 0) + k) }; if (!out[id]) delete out[id]; return out }

// ---------- comprar y colocar ----------
/** Apunta un objeto para ahorrar, o lo quita si ya lo era. */
export const quiero = (b: Bolsillo, id: string): Bolsillo => ({ ...b, meta: b.meta === id ? null : id })
export const priceOf = (b: Bolsillo, i: number, deal: boolean) => (deal && dealOf(b.day) === i ? Math.ceil(CATALOG[i]!.price / 2) : CATALOG[i]!.price)
export function buy(b: Bolsillo, i: number, deal = false): Bolsillo | null {
  const o = CATALOG[i], price = o && priceOf(b, i, deal)
  return !o || o.won || price! > b.coins ? null : { ...b, coins: b.coins - price!, inv: add(b.inv, o.id, 1), meta: b.meta === o.id ? null : b.meta }
}
export function buyStyle(b: Bolsillo, what: "floors" | "papers", i: number): Bolsillo | null {
  const price = (what === "floors" ? FLOORS : PAPERS)[i]?.[2]
  if (price === undefined) return null
  const own = b[what].includes(i)
  if (!own && price > b.coins) return null
  return { ...b, coins: b.coins - (own ? 0 : price), [what]: own ? b[what] : [...b[what], i], casa: { ...b.casa, [what === "floors" ? "floor" : "wall"]: i } }
}
export function grow(b: Bolsillo): Bolsillo | null {
  const i = SIZES.indexOf(b.casa.size as 8) + 1, price = SIZE_PRICE[i]
  return !price || price > b.coins ? null : { ...b, coins: b.coins - price, casa: { ...b.casa, size: SIZES[i]! } }
}
export function put(b: Bolsillo, p: Placed): Bolsillo | null {
  const id = CATALOG[p.o]!.id
  return !b.inv[id] || b.casa.items.length >= MAX_ITEMS ? null : { ...b, inv: add(b.inv, id, -1), casa: { ...b.casa, items: [...b.casa.items, p] } }
}
export function store(b: Bolsillo, at: number): Bolsillo {
  const p = b.casa.items[at]
  return p ? { ...b, inv: add(b.inv, CATALOG[p.o]!.id, 1), casa: { ...b.casa, items: b.casa.items.filter((_, i) => i !== at) } } : b
}

// ---------- guardar ----------
export const SIN_CUENTA = "danz-hotel-casa-v1"
type Box = Pick<Storage, "getItem" | "setItem">
const whole = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max
export function parseBolsillo(v: unknown): Bolsillo | null {
  if (typeof v !== "object" || v === null) return null
  const q = v as Record<string, unknown>, fuera: number[][] = [], casa = parseCasa(q.casa, fuera)
  if (q.v !== 1 || !whole(q.coins, 1e7) || !casa || typeof q.day !== "string") return null
  const inv: Record<string, number> = {}
  for (const [k, c] of Object.entries((q.inv ?? {}) as object)) if (/^[a-z0-9-]{1,40}$/.test(k) && whole(c, 999) && c) inv[k] = c
  // lo que se conoce pero ya no cabe donde estaba vuelve al armario
  const raros = fuera.filter(([o]) => !CATALOG[o!])
  for (const [o] of fuera) { const id = CATALOG[o!]?.id; if (id) inv[id] = (inv[id] ?? 0) + 1 }
  const tally = (t: unknown) => Object.fromEntries(Object.entries((t ?? {}) as object).filter(([, c]) => whole(c, 1e6) || (Array.isArray(c) && c.length < 300 && c.every((s) => typeof s === "string")))) as Bolsillo["daily"]
  const list = (t: unknown, len: number, free: number[]) => [...new Set([...free, ...(Array.isArray(t) ? t.filter((i): i is number => whole(i, len - 1)) : [])])]
  return { v: 1, coins: q.coins, inv, casa, floors: list(q.floors, FLOORS.length, FREE_FLOORS), papers: list(q.papers, PAPERS.length, FREE_PAPERS), day: q.day, bots: whole(q.bots, 1e6) ? q.bots : 0, turnos: whole(q.turnos, 1e6) ? q.turnos : 0, marcas: Object.fromEntries(Object.entries((q.marcas ?? {}) as object).filter(([k, c]) => k in JOBS && whole(c, 999))), mejores: Object.fromEntries(Object.entries((q.mejores ?? {}) as object).filter(([k, c]) => (KINDS as string[]).includes(k) && whole(c, 9999) && c > 0)),
    sellos: Array.isArray(q.sellos) ? [...new Set(q.sellos.filter((s): s is number => whole(s, 99_999)))].slice(0, 3000) : [],
    rivales: Object.fromEntries(Object.entries((q.rivales ?? {}) as object).filter(([k, r]) => (KINDS as string[]).includes(k) && Array.isArray(r) && r.length === 2 && whole(r[0], 2) && Number.isInteger(r[1]) && Math.abs(r[1]) < 3)),
    // quien ya jugaba antes de que hubiera primer día no lo necesita
    guia: whole(q.guia, GUIADO) ? q.guia : GUIADO, meta: typeof q.meta === "string" && CATALOG.some((o) => o.id === q.meta && !o.won) ? q.meta : null, daily: tally(q.daily), ever: tally(q.ever), done: Array.isArray(q.done) ? q.done.filter((s): s is string => FOREVER.some((c) => c.id === s)) : [], vistos: Array.isArray(q.vistos) ? [...new Set(q.vistos.filter((s): s is string => typeof s === "string" && s in GRACIAS))] : [], caja: whole(q.caja, 99) ? q.caja : 0, ...(raros.length ? { raros } : {}) }
}
export function loadBolsillo(box: Box): Bolsillo { try { return parseBolsillo(JSON.parse(box.getItem(SIN_CUENTA) ?? "null")) ?? newBolsillo() } catch { return newBolsillo() } }
/** Tal como se guarda. */
export const wire = ({ raros = [], ...b }: Bolsillo) => { const casa = packCasa(b.casa); return { ...b, casa: { ...casa, i: [...casa.i, ...raros] } } }
export function saveBolsillo(box: Box, b: Bolsillo) { try { box.setItem(SIN_CUENTA, JSON.stringify(wire(b))) } catch { /* se juega igual, sin guardar */ } }
