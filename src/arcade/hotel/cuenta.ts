/** Lo que acompaña a la cuenta: fichas, armario, habitación, mote y personaje. Sin cuenta, todo se queda en el dispositivo. */
import type { SupabaseClient } from "@supabase/supabase-js"
import type { Database } from "../../types/database"
import { newBolsillo, parseBolsillo, SIN_CUENTA, wire, type Bolsillo } from "./bolsillo.ts"
import { cleanName, parseLook, type Look } from "./wire.ts"

export type Client = SupabaseClient<Database>
export type Ficha = { b: Bolsillo; name: string; look: Look | null; wins: number }
/** Copia de la cuenta en este dispositivo: de qué versión viene y si le queda algo por subir. */
export type Copia = Ficha & { rev: number; dirty: boolean }
type Box = Pick<Storage, "getItem" | "setItem" | "removeItem">

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)
/** Corta una petición que tarda demasiado. Los iPhone anteriores a iOS 16 no traen `AbortSignal.timeout`. */
export function corta(ms: number): AbortSignal {
  if (typeof AbortSignal.timeout === "function") return AbortSignal.timeout(ms)
  const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal
}
export function parseFicha(v: unknown): Ficha | null {
  if (!isObj(v)) return null
  const b = parseBolsillo(v.b)
  return b && { b, name: cleanName(v.name), look: parseLook(v.look), wins: Number.isInteger(v.wins) && (v.wins as number) >= 0 ? (v.wins as number) : 0 }
}
export const packFicha = ({ b, name, look, wins }: Ficha) => ({ b: wire(b), name, look, wins })

const keyOf = (user: string) => `danz-hotel-cuenta-v1:${user}`
export function loadCopia(box: Box, user: string): Copia | null {
  try {
    const raw = JSON.parse(box.getItem(keyOf(user)) ?? "null") as unknown, f = parseFicha(raw)
    return f && isObj(raw) && Number.isInteger(raw.rev) ? { ...f, rev: raw.rev as number, dirty: raw.dirty === true } : null
  } catch { return null }
}
export function saveCopia(box: Box, user: string, c: Copia) { try { box.setItem(keyOf(user), JSON.stringify({ ...packFicha(c), rev: c.rev, dirty: c.dirty })) } catch { /* se juega igual, sin guardar */ } }

/** ¿Se ha hecho algo con este bolsillo, o está como el primer día? */
export function usado(b: Bolsillo): boolean {
  const n = newBolsillo(b.day)
  return b.done.length > 0 || b.vistos.length > 0 || Object.keys(b.ever).length > 1 || JSON.stringify([b.inv, b.casa]) !== JSON.stringify([n.inv, n.casa])
}

/**
 * Con qué se empieza. La cuenta manda, salvo que este dispositivo tenga cambios sin subir sobre esa misma versión.
 * Lo jugado sin cuenta pasa a una cuenta vacía; si las dos tienen cosas, se pregunta (`otra`).
 */
export function elige(remota: { rev: number; ficha: Ficha | null }, copia: Copia | null, suelta: Ficha): { copia: Copia; sube: boolean; otra: Ficha | null; gasta: boolean } {
  if (!remota.ficha) {
    if (copia) return { copia: { ...copia, rev: remota.rev }, sube: true, otra: null, gasta: false }
    return { copia: { ...suelta, rev: remota.rev, dirty: true }, sube: true, otra: null, gasta: true }
  }
  if (copia?.dirty && copia.rev === remota.rev) return { copia, sube: true, otra: null, gasta: false }
  // este móvil tenía cambios sin subir y la cuenta ha seguido en otro: se pregunta con cuál se queda
  const otra = copia?.dirty && !misma(copia, remota.ficha) ? copia : !copia && usado(suelta.b) ? suelta : null
  return { copia: { ...remota.ficha, rev: remota.rev, dirty: false }, sube: false, otra: otra && { b: otra.b, name: otra.name, look: otra.look, wins: otra.wins }, gasta: false }
}
/** La partida de este móvil que espera respuesta: se guarda aparte para no perderla si se cierra la app sin elegir. */
const pendiente = (user: string) => `danz-hotel-pendiente-v1:${user}`
export function loadPendiente(box: Box, user: string): Ficha | null { try { return parseFicha(JSON.parse(box.getItem(pendiente(user)) ?? "null")) } catch { return null } }
export function savePendiente(box: Box, user: string, f: Ficha | null) { try { if (f) box.setItem(pendiente(user), JSON.stringify(packFicha(f))); else box.removeItem(pendiente(user)) } catch { /* sin guardar */ } }
export const vacia = (box: Box) => { try { box.removeItem(SIN_CUENTA) } catch { /* nada que borrar */ } }

export type Portal = { /** Cómo te conocen los demás; null si no se puede entrar en directo. */ me: string | null; why: "cuenta" | "cerrado" | "red" | null }
/** Pregunta a la cuenta. Sin respuesta en seis segundos se entra con lo que haya en el dispositivo. */
export async function abre(client: Client): Promise<{ portal: Portal; rev: number; ficha: Ficha | null; ok: boolean; /** La cuenta trae algo que esta versión no entiende: no se toca. */ ilegible: boolean }> {
  const fallo = (why: Portal["why"]) => ({ portal: { me: null, why }, rev: 0, ficha: null, ok: false, ilegible: false })
  try {
    const { data, error } = await client.rpc("danz_hotel_load").abortSignal(corta(6000))
    // PGRST202: la función todavía no existe en el servidor
    if (error) return fallo(error.code === "PGRST202" ? "cerrado" : "red")
    if (!isObj(data) || typeof data.me !== "string") return fallo("red")
    const ficha = parseFicha(data.data)
    return { portal: { me: data.me, why: null }, rev: Number.isInteger(data.rev) ? (data.rev as number) : 0, ficha, ok: true, ilegible: !ficha && data.data != null }
  } catch { return fallo("red") }
}

const ESPERA = 4000
/** Una subida que falla se repite sola, cada vez con más calma. */
const REINTENTOS = [10_000, 30_000, 60_000]
/** Igual por dentro, venga en el orden que venga (el servidor reordena las claves). */
const huella = (v: unknown): string => (Array.isArray(v) ? `[${v.map(huella)}]` : isObj(v) ? `{${Object.keys(v).sort().map((k) => `${k}:${huella(v[k])}`)}}` : JSON.stringify(v) ?? "")
export const misma = (a: Ficha, b: Ficha) => huella(packFicha(a)) === huella(packFicha(b))
/** Sube los cambios agrupados. Si otro dispositivo guardó antes, gana lo de la cuenta y se avisa. */
export class Guardado {
  private timer = 0
  private busy = false
  private again = false
  private closed = false
  private fallos = 0
  private readonly client: Client
  private readonly user: string
  private copia: Copia
  /** Último envío sin respuesta: puede que el servidor sí lo guardara. */
  private dudoso: Ficha | null = null
  /** La cuenta traía algo más nuevo: se cambia lo que se está viendo. */
  onOld: ((f: Ficha) => void) | null = null
  constructor(client: Client, user: string, copia: Copia) { this.client = client; this.user = user; this.copia = copia; if (copia.dirty) this.put(copia) }
  /** Lo último de la cuenta en este dispositivo, subido o no. */
  get ficha(): Ficha { return this.copia }
  put(f: Ficha) {
    this.copia = { ...f, rev: this.copia.rev, dirty: true }
    saveCopia(localStorage, this.user, this.copia)
    window.clearTimeout(this.timer)
    this.timer = window.setTimeout(() => void this.flush(), ESPERA)
  }
  async flush() {
    window.clearTimeout(this.timer)
    if (!this.copia.dirty) return
    if (this.busy) { this.again = true; return }
    this.busy = true
    let bien = false
    const sent = this.copia
    try {
      const { data, error } = await this.client.rpc("danz_hotel_save", { p_data: packFicha(sent), p_rev: sent.rev }).abortSignal(corta(8000))
      this.dudoso = error ? sent : this.dudoso
      if (!error && isObj(data) && Number.isInteger(data.rev)) {
        bien = true
        const rev = data.rev as number
        const f = data.state === "saved" ? null : parseFicha(data.data)
        if (data.state === "saved") this.copia = { ...this.copia, rev, dirty: this.copia !== sent }
        // lo que hay en la cuenta es lo que mandamos nosotros y no nos contestaron: se sigue desde ahí
        else if (f && this.dudoso && misma(f, this.dudoso)) { this.copia = { ...this.copia, rev, dirty: true }; this.again = true }
        else { if (f) { this.copia = { ...f, rev, dirty: false }; if (!this.closed) this.onOld?.(f) } }
        this.dudoso = null
        saveCopia(localStorage, this.user, this.copia)
      }
    } catch { this.dudoso = sent }
    this.busy = false
    if (bien) this.fallos = 0
    else if (!this.closed) { window.clearTimeout(this.timer); this.timer = window.setTimeout(() => void this.flush(), REINTENTOS[Math.min(this.fallos++, 2)]); this.again = false; return }
    if (this.again) { this.again = false; if (this.copia.dirty) void this.flush() }
  }
  close() { void this.flush(); this.closed = true }
}
