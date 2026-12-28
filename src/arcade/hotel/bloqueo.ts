/** A quién has bloqueado. Con cuenta la lista va contigo; sin red o sin cuenta, se queda en el dispositivo hasta poder subirla. */
import type { Client } from "./cuenta.ts"
import { cleanName } from "./wire.ts"

export type Bloqueado = { id: string; name: string }
type Lista = { list: Bloqueado[]; /** El servidor ya tiene lo de aquí. */ alDia: boolean }
const KEY = "danz-hotel-bloqueados-v1", ANTES = "danz-hotel-callados-v1", MAX = 300
const leer = (v: unknown): Bloqueado[] => (Array.isArray(v) ? v : []).flatMap((p: unknown) => { const q = (typeof p === "string" ? { i: p } : p ?? {}) as { i?: unknown; n?: unknown }; return typeof q.i === "string" && q.i ? [{ id: q.i, name: cleanName(q.n) || "Alguien" }] : [] }).slice(-MAX)

export function loadBloqueo(box: Pick<Storage, "getItem">): Lista {
  try {
    const v = JSON.parse(box.getItem(KEY) ?? "null") as { l?: unknown; d?: unknown } | null
    return v ? { list: leer(v.l), alDia: v.d === true } : { list: leer(JSON.parse(box.getItem(ANTES) ?? "[]")), alDia: false }
  } catch { return { list: [], alDia: false } }
}
export function saveBloqueo(box: Pick<Storage, "setItem">, v: Lista) { try { box.setItem(KEY, JSON.stringify({ l: v.list.map((p) => ({ i: p.id, n: p.name })), d: v.alDia })) } catch { /* dura lo que la visita */ } }

const pide = async (client: Client, args: { p_who?: string; p_on?: boolean }): Promise<Bloqueado[] | null> => {
  try { const { data, error } = await client.rpc("danz_hotel_block", args); return error || !Array.isArray(data) ? null : leer(data) } catch { return null }
}
/** Al entrar: si aquí hay algo que la cuenta no sabe, se sube; después manda la cuenta. */
export async function junta(client: Client, v: Lista): Promise<Lista> {
  let suya = await pide(client, {})
  if (!suya) return v
  if (!v.alDia) for (const p of v.list) if (!suya.some((q) => q.id === p.id)) { const next = await pide(client, { p_who: p.id, p_on: true }); if (!next) return v; suya = next }
  return { list: suya, alDia: true }
}
export async function bloquea(client: Client | null, v: Lista, p: Bloqueado, on: boolean): Promise<Lista> {
  const list = [...v.list.filter((q) => q.id !== p.id), ...(on ? [p] : [])].slice(-MAX)
  return { list, alDia: client ? (await pide(client, { p_who: p.id, p_on: on })) !== null && v.alDia : false }
}
