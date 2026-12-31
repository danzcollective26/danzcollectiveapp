/** Mensajes de la sala. Todo lo que llega de fuera pasa por aquí antes de tocar el juego. */
import { CUTS, HAIRS, SKINS } from "../idle/doll-look.ts"
import { TEE_COLORS, type Accessory, type AvatarSpec } from "../idle/studio/avatar.ts"
import { PITCH, type Ball } from "./balon.ts"
import { KART, KART_GOAL } from "./parque.ts"
import { CHAIRS, HECHO, KINDS, MAX_ROUND, MAX_SEATS, PATO_LEN, type Kind, type Partida, type Phase } from "./partida.ts"
import { parseCasa, packCasa, type Casa, type Wired } from "./casa.ts"
import { PISTAS } from "./bolos.ts"
import { COLS, ROWS } from "./plano.ts"
import { HUESPED, moteMalo, sinDatos, sinFeas } from "./modales.ts"
import { TOPE } from "./gracias.ts"
import { PORTALS, ROOMS, type RoomId } from "./salas.ts"
import { RIDES } from "./toboganes.ts"

/** piel, pelo, corte, color de arriba, género, color de abajo, accesorio, prenda, abajo, zapatillas */
export type Look = [number, number, number, number, number, number, number, number, number, number]
/** Los tres cortes del Idle Studio y cuatro del hotel. */
export const CORTES = [...CUTS, "Rizos", "Trenzas", "Rapado", "Cresta"]
export const PRENDAS = [{ name: "Camiseta" }, { name: "Sudadera", prenda: "sudadera" }, { name: "Tirantes", prenda: "tirantes" }, { name: "Chaqueta", prenda: "chaqueta" }] as const
export const ABAJO = [{ name: "Pantalón" }, { name: "Bermudas", abajo: "corto" }, { name: "Falda", abajo: "falda" }] as const
export const ZAPATOS = ["#f4f4f0", "#26262b", "#e3123d", "#3b8fd1", "#ffd23f", "#d9ff6b"]
export const PLAIN_SHIRTS = ["#d9ff6b", "#e94f6b", "#3a6ea5", "#f2b533", "#7b4bc4", "#36b37e", "#ef7d3c", "#2a2a2e"]
export const SHIRT_COUNT = TEE_COLORS.length + PLAIN_SHIRTS.length
export const PANTS = ["#26324f", "#3a3a40", "#8a6a4a", "#1f2a24", "#8b8f9a", "#7a2440"]
export const ACCESSORIES: Array<{ name: string; acc: Accessory[] }> = [
  { name: "Nada", acc: [] }, { name: "Gorra", acc: ["cap"] }, { name: "Gafas", acc: ["glasses"] },
  { name: "Cascos", acc: ["headphones"] }, { name: "Gorro", acc: ["beanie"] }, { name: "Barba", acc: ["beard"] },
]
const LOOK_SIZES = [SKINS.length, HAIRS.length, CORTES.length, SHIRT_COUNT, 2, PANTS.length, ACCESSORIES.length, PRENDAS.length, ABAJO.length, ZAPATOS.length]
const VIEJO = 7
export const DEFAULT_LOOK: Look = [1, 0, 0, 0, 0, 0, 0, 0, 0, 0]
export const randomLook = (rnd = Math.random): Look => LOOK_SIZES.map((n) => Math.floor(rnd() * n)) as Look

export function parseLook(v: unknown): Look | null {
  if (!Array.isArray(v) || (v.length !== LOOK_SIZES.length && v.length !== VIEJO)) return null
  const full = [...v, 0, 0, 0].slice(0, LOOK_SIZES.length)
  return full.every((n, i) => Number.isInteger(n) && n >= 0 && n < LOOK_SIZES[i]!) ? (full as Look) : null
}
/** En la sala viaja partido en dos: lo de siempre, que entiende quien aún tiene la versión anterior, y lo nuevo. */
export const packLook = (look: Look) => ({ l: [...look.slice(0, 2), look[2] % CUTS.length, ...look.slice(3, VIEJO)], x: [look[2], ...look.slice(VIEJO)] })
const unpackLook = (l: unknown, x: unknown): Look | null => (Array.isArray(l) && Array.isArray(x) && l.length === VIEJO && x.length === 4 ? parseLook([...l.slice(0, 2), x[0], ...l.slice(3), ...x.slice(1)]) : null) ?? parseLook(l)

export function specOf(look: Look): AvatarSpec {
  const tee = TEE_COLORS[look[3]] ?? { shirt: PLAIN_SHIRTS[look[3] - TEE_COLORS.length]!, mark: ["#101011", "#f3eee2"] }
  return {
    ...("prenda" in PRENDAS[look[7]]! ? { prenda: (PRENDAS[look[7]] as { prenda: AvatarSpec["prenda"] }).prenda } : {}), ...("abajo" in ABAJO[look[8]]! ? { abajo: (ABAJO[look[8]] as { abajo: AvatarSpec["abajo"] }).abajo } : {}), espalda: true,
    skin: SKINS[look[0]]!, hair: HAIRS[look[1]]!, cut: look[2], gender: look[4], shirt: tee.shirt, mark: tee.mark,
    pants: PANTS[look[5]]!, shoes: ZAPATOS[look[9]]!, acc: ACCESSORIES[look[6]]!.acc,
  }
}

export const NAME_MAX = 14
export const CHAT_MAX = 90
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Co}\p{Zl}\p{Zp}]/gu
const clean = (v: unknown, max: number) => (typeof v !== "string" ? "" : [...v.slice(0, max * 4).normalize("NFC").replace(INVISIBLE, "").replace(/\s+/g, " ").trim()].slice(0, max).join("").trim())

export function cleanName(v: unknown): string {
  const name = clean(v, NAME_MAX).replace(/[^\p{L}\p{N} ._&'-]/gu, "").trim()
  return [...name].length >= 2 ? name : ""
}

/** Sin enlaces, correos ni teléfonos: la sala es para charlar, no para dejar datos. */
export function cleanChat(v: unknown): string {
  return sinFeas(sinDatos(clean(v, CHAT_MAX)).trim())
}

export const PHRASES = ["¡Buenas!", "¿Jugamos?", "¡Temazo!", "Me lo he ganado", "¡Al agua!", "Voy a la barra", "Eso era mío", "¡Otra!", "Jajaja", "Me piro", "¡Voy!", "Sígueme", "Gracias", "Perdona"]
export const BAILES = ["House", "Disco", "Techno"]
export const EMOTES = ["👋", "❤️", "😂", "🔥", "👏", "😴", "🦆", "🦈", "⚽", "👑", "😱", "🍹", "🏁", "💣", "🎨", "🎡"]
/** Los cuatro primeros los sirve cualquier barra; los de la cafetería son los que se llevan a las mesas. */
export const DRINKS = [
  { name: "Una limonada", color: "#ffe066" }, { name: "Una cola con hielo", color: "#7a3b22" },
  { name: "Un agua con gas", color: "#a9e4ff" }, { name: "Un zumo de neón", color: "#d9ff6b" },
  { name: "Palomitas", color: "#fff2c2" }, { name: "Un helado", color: "#ff9acb" }, { name: "Algodón de azúcar", color: "#ff9acb" }, { name: "Una porción", color: "#ffd23f" }, { name: "Un trozo de tarta", color: "#ff9acb" },
]

export type { Casa }
export type Spot = { id: string; x: number; y: number; dance: boolean; /** Qué baile. */ b?: number; drink: number; busy: boolean; /** Lleva la corona. */ c?: boolean }
export type Score = [number, number]
export type Wire =
  | { t: "hola" }
  | { t: "mv"; fx: number; fy: number; x: number; y: number }
  | { t: "bot"; id: string; x: number; y: number }
  | { t: "st"; dance: boolean; b?: number; drink: number; busy: boolean; c?: boolean }
  | { t: "ph"; i: number }
  | { t: "em"; i: number }
  | { t: "in"; k: Kind; b: boolean } | { t: "off" } | { t: "go" } | { t: "nx"; on: boolean }
  /** Tobogán o trampolín. */
  | { t: "ride"; r: number }
  /** El Pato y los karts: aprieta o suelta, por dónde va y a qué velocidad. */
  | { t: "run"; on: boolean; p: number; v: number }
  /** Fuegos artificiales. */
  | { t: "fx" }
  /** Se va por una conexión de la sala, o acaba de llegar por ella. */
  | { t: "dep"; p: number }
  | { t: "arr"; p: number }
  /** La habitación, enviada por quien vive en ella. */
  | { t: "casa"; c: Wired }
  | { t: "meta" }
  | { t: "back"; id: string }
  | { t: "botrun"; id: string; on: boolean; p: number }
  /** Balón: patada de quien pasa y gol que canta la anfitriona. */
  | { t: "kick"; b: Ball }
  | { t: "gol"; s: Score; w: 0 | 1 }
  | { t: "sit"; c: number }
  /** Una bola: en qué pista, cómo sale y qué bolos había en pie. Lo que cae lo calcula cada pantalla, y da igual en todas. */
  | { t: "bola"; l: number; x: number; a: number; q: number }
  | { t: "g"; s: Partida }
  /** Alguien toca un objeto de la sala: cuál y con qué resultado. */
  | { t: "obj"; i: number; n: number }
  | { t: "w"; p: Spot[]; s: Partida; b: Ball; sc: Score; /** Cómo están los objetos que cambian de estado. */ o: Array<[number, number]> }

/** Más objetos que esto no hay en ninguna sala. */
export const THINGS = 200
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
const int = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < max
const real = (v: unknown, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max
const isId = (v: unknown): v is string => typeof v === "string" && /^[\w:-]{3,48}$/.test(v)
const PHASES: Phase[] = ["idle", "lobby", "ready", "music", "stop", "out", "win"]

export function parsePartida(v: unknown): Partida | null {
  if (!isObj(v) || !PHASES.includes(v.phase as Phase) || !real(v.t, 90_100) || !real(v.ends, 90_000) || !int(v.round, MAX_ROUND + 1) || !KINDS.includes(v.kind as Kind) || !int(v.seed, 1e9) || typeof v.bots !== "boolean") return null
  if (!(v.champ === null || isId(v.champ)) || !Array.isArray(v.chairs) || v.chairs.length > CHAIRS || !v.chairs.every((c) => int(c, v.kind === "bolos" ? 120 : CHAIRS))) return null
  if (!Array.isArray(v.seats) || v.seats.length > MAX_SEATS) return null
  const seats: Partida["seats"] = []
  for (const p of v.seats) {
    if (!isObj(p) || !isId(p.id) || typeof p.alive !== "boolean" || typeof p.bot !== "boolean" || !(p.chair === null || int(p.chair, v.kind === "bolos" ? HECHO + 1 : CHAIRS))) return null
    seats.push({ id: p.id, name: cleanName(p.name) || "Alguien", bot: p.bot, alive: p.alive, chair: p.chair as number | null })
  }
  // las versiones anteriores no mandan la lista de la siguiente
  const next = Array.isArray(v.next) ? v.next.slice(0, MAX_SEATS).flatMap((p) => (isObj(p) && isId(p.id) ? [{ id: p.id, name: cleanName(p.name) || "Alguien" }] : [])) : []
  return { kind: v.kind as Kind, seed: v.seed, phase: v.phase as Phase, t: v.t, ends: v.ends, round: v.round, chairs: v.chairs.slice(), seats, champ: v.champ as string | null, bots: v.bots, next }
}

const speed = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 12
function parseBall(v: unknown): Ball | null {
  if (!isObj(v) || !real(v.x, COLS) || !real(v.y, ROWS) || !speed(v.vx) || !speed(v.vy)) return null
  // fuera del campo no hay balón
  if (v.x < PITCH.x - 1 || v.x > PITCH.x + PITCH.w + 1 || v.y < PITCH.y || v.y > PITCH.y + PITCH.d) return null
  return { x: v.x, y: v.y, vx: v.vx, vy: v.vy }
}
const parseScore = (v: unknown): Score | null => (Array.isArray(v) && v.length === 2 && int(v[0], 10) && int(v[1], 10) ? [v[0], v[1]] : null)

export function parseWire(v: unknown): Wire | null {
  if (!isObj(v)) return null
  switch (v.t) {
    case "hola": case "off": case "go": case "meta": case "fx": return { t: v.t }
    case "nx": return typeof v.on === "boolean" ? { t: "nx", on: v.on } : null
    case "in": return KINDS.includes(v.k as Kind) && typeof v.b === "boolean" ? { t: "in", k: v.k as Kind, b: v.b } : null
    case "dep": case "arr": return int(v.p, PORTALS.length) ? { t: v.t, p: v.p } : null
    case "casa": { const c = parseCasa(v.c); return c ? { t: "casa", c: packCasa(c) } : null }
    case "ride": return int(v.r, RIDES.length) ? { t: "ride", r: v.r } : null
    case "run": return typeof v.on === "boolean" && real(v.p, Math.max(PATO_LEN, KART_GOAL)) && real(v.v, KART.top) ? { t: "run", on: v.on, p: v.p, v: v.v } : null
    case "botrun": return isId(v.id) && typeof v.on === "boolean" && real(v.p, PATO_LEN) ? { t: "botrun", id: v.id, on: v.on, p: v.p } : null
    case "back": return isId(v.id) ? { t: "back", id: v.id } : null
    case "kick": { const b = parseBall(v.b); return b ? { t: "kick", b } : null }
    case "gol": { const s = parseScore(v.s); return s && (v.w === 0 || v.w === 1) ? { t: "gol", s, w: v.w } : null }
    case "mv": return real(v.fx, COLS - 1) && real(v.fy, ROWS - 1) && int(v.x, COLS) && int(v.y, ROWS) ? { t: "mv", fx: v.fx, fy: v.fy, x: v.x, y: v.y } : null
    case "bot": return isId(v.id) && int(v.x, COLS) && int(v.y, ROWS) ? { t: "bot", id: v.id, x: v.x, y: v.y } : null
    case "st": return typeof v.dance === "boolean" && typeof v.busy === "boolean" && int(v.drink, DRINKS.length + 1) ? { t: "st", dance: v.dance, b: int(v.b, BAILES.length) ? v.b : 0, drink: v.drink, busy: v.busy, c: v.c === true } : null
    case "ph": return int(v.i, PHRASES.length) ? { t: "ph", i: v.i } : null
    case "em": return int(v.i, EMOTES.length) ? { t: "em", i: v.i } : null
    case "obj": return int(v.i, THINGS) && int(v.n, TOPE) ? { t: "obj", i: v.i, n: v.n } : null
    case "bola": return int(v.l, PISTAS) && typeof v.x === "number" && Math.abs(v.x) <= 1 && typeof v.a === "number" && Math.abs(v.a) <= 1 && int(v.q, 1024) ? { t: "bola", l: v.l, x: v.x, a: v.a, q: v.q } : null
    case "sit": return int(v.c, CHAIRS) ? { t: "sit", c: v.c } : null
    case "g": { const s = parsePartida(v.s); return s ? { t: "g", s } : null }
    case "w": {
      const s = parsePartida(v.s)
      const b = parseBall(v.b), sc = parseScore(v.sc)
      if (!s || !b || !sc || !Array.isArray(v.p) || v.p.length > 40 || !Array.isArray(v.o) || v.o.length > THINGS) return null
      const p = v.p.filter((q): q is Spot => isObj(q) && isId(q.id) && int(q.x, COLS) && int(q.y, ROWS) && typeof q.dance === "boolean" && typeof q.busy === "boolean" && int(q.drink, DRINKS.length + 1))
      return { t: "w", p: p.map(({ id, x, y, dance, b, drink, busy, c }) => ({ id, x, y, dance, b: int(b, BAILES.length) ? b : 0, drink, busy, c: c === true })), s, b, sc, o: v.o.filter((q): q is [number, number] => Array.isArray(q) && q.length === 2 && int(q[0], THINGS) && int(q[1], TOPE)).map(([i, n]) => [i, n]) }
    }
    default: return null
  }
}

/** Ficha de cada persona en la lista de presentes. */
export type Member = { id: string; name: string; look: Look; at: number; away: boolean; /** Acaba de entrar y aún no sabe cómo va la sala: no puede llevarla. */ nuevo?: boolean }
export function parseMember(id: string, v: unknown): Member | null {
  if (!isId(id) || /^(casa|bot|cliente):/.test(id) || !isObj(v)) return null
  const look = unpackLook(v.l, v.x)
  const name = cleanName(v.n)
  if (!look || !name || typeof v.at !== "number" || !Number.isFinite(v.at)) return null
  return { id, name: moteMalo(name) ? HUESPED : name, look, at: v.at, away: v.v === true, ...(v.r === 0 ? { nuevo: true } : {}) }
}

/** Cuánta gente hay en cada sala, y quién tiene la puerta abierta o busca con quién jugar. */
export type Censo = { total: number; /** Suma de los cuadrados de cada sala: lo que cuesta que se mueva todo el mundo. */ load: number; rooms: Record<string, number>; list: Abroad[] }
export const NADIE: Censo = { total: 0, load: 0, rooms: {}, list: [] }
export function parseCenso(v: unknown): Censo {
  if (!isObj(v)) return NADIE
  const rooms: Record<string, number> = {}
  if (isObj(v.rooms)) for (const r of ROOMS) { const n = v.rooms[r.id]; if (int(n, 1000)) rooms[r.id] = n }
  const list = Array.isArray(v.list) ? v.list.slice(0, 40).flatMap((p) => { const a = isObj(p) && typeof p.i === "string" ? parseAbroad(p.i, p) : null; return a ? [a] : [] }) : []
  return { total: int(v.total, 1000) ? v.total : 0, load: real(v.load, 1e6) ? v.load : 0, rooms, list }
}

export type Abroad = { id: string; name: string; room: RoomId; open: boolean; kind: Kind | null }
export function parseAbroad(id: string, v: unknown): Abroad | null {
  if (!isId(id) || /^(casa|bot|cliente):/.test(id) || !isObj(v)) return null
  const name = cleanName(v.n)
  if (!name || !ROOMS.some((r) => r.id === v.r)) return null
  return { id, name: moteMalo(name) ? HUESPED : name, room: v.r as RoomId, open: v.o === true, kind: KINDS.includes(v.k as Kind) ? (v.k as Kind) : null }
}

/** La anfitriona es quien lleva más tiempo con la sala a la vista. */
export function hostOf(members: Member[]): string | null {
  const order = (a: Member, b: Member) => a.at - b.at || (a.id < b.id ? -1 : 1)
  const saben = members.some((m) => !m.nuevo) ? members.filter((m) => !m.nuevo) : [...members]
  return (saben.filter((m) => !m.away).sort(order)[0] ?? saben.sort(order)[0])?.id ?? null
}

/** Freno por persona: ráfaga corta y después un goteo. */
export class Throttle {
  private left = new Map<string, { n: number; at: number }>()
  private readonly burst: number
  private readonly perSecond: number
  constructor(burst = 12, perSecond = 5) { this.burst = burst; this.perSecond = perSecond }
  ok(id: string, now: number): boolean {
    const b = this.left.get(id) ?? { n: this.burst, at: now }
    const n = Math.min(this.burst, b.n + ((now - b.at) / 1000) * this.perSecond)
    this.left.set(id, { n: n >= 1 ? n - 1 : n, at: now })
    return n >= 1
  }
  drop(id: string) { this.left.delete(id) }
}
