/** Mensajes de la sala. Todo lo que llega de fuera pasa por aquí antes de tocar el juego. */
import { CUTS, HAIRS, SKINS } from "../idle/doll-look.ts"
import { TEE_COLORS, type Accessory, type AvatarSpec } from "../idle/studio/avatar.ts"
import { COLS, ROWS } from "../idle/studio/layout.ts"
import { CHAIRS, MAX_SEATS, type Phase, type Silla } from "./silla.ts"

/** piel, pelo, corte, camiseta, género, pantalón, accesorio */
export type Look = [number, number, number, number, number, number, number]
export const PLAIN_SHIRTS = ["#d9ff6b", "#e94f6b", "#3a6ea5", "#f2b533", "#7b4bc4", "#36b37e", "#ef7d3c", "#2a2a2e"]
export const SHIRT_COUNT = TEE_COLORS.length + PLAIN_SHIRTS.length
export const PANTS = ["#26324f", "#3a3a40", "#8a6a4a", "#1f2a24", "#8b8f9a", "#7a2440"]
export const ACCESSORIES: Array<{ name: string; acc: Accessory[] }> = [
  { name: "Nada", acc: [] }, { name: "Gorra", acc: ["cap"] }, { name: "Gafas", acc: ["glasses"] },
  { name: "Cascos", acc: ["headphones"] }, { name: "Gorro", acc: ["beanie"] }, { name: "Barba", acc: ["beard"] },
]
const LOOK_SIZES = [SKINS.length, HAIRS.length, CUTS.length, SHIRT_COUNT, 2, PANTS.length, ACCESSORIES.length]
export const DEFAULT_LOOK: Look = [1, 0, 0, 0, 0, 0, 0]
export const randomLook = (rnd = Math.random): Look => LOOK_SIZES.map((n) => Math.floor(rnd() * n)) as Look

export function parseLook(v: unknown): Look | null {
  if (!Array.isArray(v) || v.length !== LOOK_SIZES.length) return null
  return v.every((n, i) => Number.isInteger(n) && n >= 0 && n < LOOK_SIZES[i]!) ? (v.slice() as Look) : null
}

export function specOf(look: Look): AvatarSpec {
  const tee = TEE_COLORS[look[3]] ?? { shirt: PLAIN_SHIRTS[look[3] - TEE_COLORS.length]!, mark: ["#101011", "#f3eee2"] }
  return {
    skin: SKINS[look[0]]!, hair: HAIRS[look[1]]!, cut: look[2], gender: look[4], shirt: tee.shirt, mark: tee.mark,
    pants: PANTS[look[5]]!, shoes: "#f4f4f0", acc: ACCESSORIES[look[6]]!.acc,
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
  return clean(v, CHAT_MAX)
    .replace(/(?:https?:\/\/|www\.)\S+/gi, "···")
    .replace(/\S+@\S+\.\S+/g, "···")
    .replace(/\b[\w-]+\.(?:com|es|net|org|io|gg|me|app|link|xyz)\b\S*/gi, "···")
    .replace(/(?:\+?\d[\s.-]?){9,}/g, "··· ")
    .trim()
}

export const PHRASES = ["¡Buenas!", "¿Una silla?", "¡Temazo!", "Me lo he ganado", "¿Quién pincha?", "Voy a la barra", "Eso era mío", "¡Otra!", "Jajaja", "Me piro"]
export const EMOTES = ["👋", "❤️", "😂", "🔥", "👏", "😴"]
export const DRINKS = [
  { name: "limonada", color: "#ffe066" }, { name: "cola con hielo", color: "#7a3b22" },
  { name: "agua con gas", color: "#a9e4ff" }, { name: "zumo de neón", color: "#d9ff6b" },
]

export type Spot = { id: string; x: number; y: number; dance: boolean; drink: number }
export type Wire =
  | { t: "hola" }
  | { t: "mv"; fx: number; fy: number; x: number; y: number }
  | { t: "bot"; id: string; x: number; y: number }
  | { t: "st"; dance: boolean; drink: number }
  | { t: "say"; m: string }
  | { t: "ph"; i: number }
  | { t: "em"; i: number }
  | { t: "in" } | { t: "off" } | { t: "go" }
  | { t: "sit"; c: number }
  | { t: "g"; s: Silla }
  | { t: "w"; p: Spot[]; s: Silla }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
const int = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < max
const real = (v: unknown, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max
const isId = (v: unknown): v is string => typeof v === "string" && /^[\w:-]{3,48}$/.test(v)
const PHASES: Phase[] = ["idle", "lobby", "ready", "music", "stop", "out", "win"]

export function parseSilla(v: unknown): Silla | null {
  if (!isObj(v) || !PHASES.includes(v.phase as Phase) || !real(v.t, 60_000) || !real(v.ends, 60_000) || !int(v.round, 20)) return null
  if (!(v.champ === null || isId(v.champ)) || !Array.isArray(v.chairs) || v.chairs.length > CHAIRS || !v.chairs.every((c) => int(c, CHAIRS))) return null
  if (!Array.isArray(v.seats) || v.seats.length > MAX_SEATS) return null
  const seats: Silla["seats"] = []
  for (const p of v.seats) {
    if (!isObj(p) || !isId(p.id) || typeof p.alive !== "boolean" || typeof p.bot !== "boolean" || !(p.chair === null || int(p.chair, CHAIRS))) return null
    seats.push({ id: p.id, name: cleanName(p.name) || "Alguien", bot: p.bot, alive: p.alive, chair: p.chair as number | null })
  }
  return { phase: v.phase as Phase, t: v.t, ends: v.ends, round: v.round, chairs: v.chairs.slice(), seats, champ: v.champ as string | null }
}

export function parseWire(v: unknown): Wire | null {
  if (!isObj(v)) return null
  switch (v.t) {
    case "hola": case "in": case "off": case "go": return { t: v.t }
    case "mv": return real(v.fx, COLS - 1) && real(v.fy, ROWS - 1) && int(v.x, COLS) && int(v.y, ROWS) ? { t: "mv", fx: v.fx, fy: v.fy, x: v.x, y: v.y } : null
    case "bot": return isId(v.id) && int(v.x, COLS) && int(v.y, ROWS) ? { t: "bot", id: v.id, x: v.x, y: v.y } : null
    case "st": return typeof v.dance === "boolean" && int(v.drink, DRINKS.length + 1) ? { t: "st", dance: v.dance, drink: v.drink } : null
    case "say": { const m = cleanChat(v.m); return m ? { t: "say", m } : null }
    case "ph": return int(v.i, PHRASES.length) ? { t: "ph", i: v.i } : null
    case "em": return int(v.i, EMOTES.length) ? { t: "em", i: v.i } : null
    case "sit": return int(v.c, CHAIRS) ? { t: "sit", c: v.c } : null
    case "g": { const s = parseSilla(v.s); return s ? { t: "g", s } : null }
    case "w": {
      const s = parseSilla(v.s)
      if (!s || !Array.isArray(v.p) || v.p.length > 40) return null
      const p = v.p.filter((q): q is Spot => isObj(q) && isId(q.id) && int(q.x, COLS) && int(q.y, ROWS) && typeof q.dance === "boolean" && int(q.drink, DRINKS.length + 1))
      return { t: "w", p: p.map(({ id, x, y, dance, drink }) => ({ id, x, y, dance, drink })), s }
    }
    default: return null
  }
}

/** Ficha de cada persona en la lista de presentes. */
export type Member = { id: string; name: string; look: Look; at: number; away: boolean; guest: boolean }
export function parseMember(id: string, v: unknown): Member | null {
  if (!isId(id) || id.startsWith("casa:") || !isObj(v)) return null
  const look = parseLook(v.l)
  const name = cleanName(v.n)
  if (!look || !name || typeof v.at !== "number" || !Number.isFinite(v.at)) return null
  return { id, name, look, at: v.at, away: v.v === true, guest: v.g !== false }
}

/** La anfitriona es quien lleva más tiempo con la sala a la vista. */
export function hostOf(members: Member[]): string | null {
  const order = (a: Member, b: Member) => a.at - b.at || (a.id < b.id ? -1 : 1)
  return ([...members].filter((m) => !m.away).sort(order)[0] ?? [...members].sort(order)[0])?.id ?? null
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
