/** Cuidar a la gente: frases con las que alguien busca datos o verse a solas, y qué dice el servidor sobre tu cuenta. */
import type { Client } from "./cuenta.ts"
import { corta } from "./cuenta.ts"

const plano = (v: string) => ` ${v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim()} `
const RED = "(numero|movil|telefono|whatsapp|wasap|wasa|insta|instagram|tiktok|snap|snapchat|telegram|discord)"
const SENALES = [
  new RegExp(` (pasa|pasame|dame|dime|manda|mandame|tienes|cual es) (tu |el |un )?${RED} `), new RegExp(` (hablamos|hablame|escribeme|agregame|seguimos|vamos) (por|al|en) (el )?${RED} `),
  / (manda|mandame|pasa|pasame|envia|enviame|ensename) (una |unas |tu |tus |alguna )?(foto|fotos|selfie|selfies|video|videos) /, / (pon|enciende) la (camara|cam) /,
  / (cuantos años|cuantos anos|que edad) tienes /, / (donde vives|en que calle|tu direccion|a que cole|en que cole|a que colegio|en que colegio|a que instituto|en que instituto) /,
  / (estas|te quedas) (solo|sola) (en casa|en tu casa|ahora) /, / (estan|esta) (tus padres|tu madre|tu padre) (en casa|ahi|contigo) /,
  / no (se )?lo (digas|cuentes) a (nadie|tus padres|tu madre|tu padre) /, / (es|sera) (nuestro|un) secreto /, / (quedamos|vernos|nos vemos) (a solas|en persona|tu y yo solos) /, / ven solo | ven sola /,
]
/** Alguien pide datos, fotos o verse a solas: no se tapa, pero a quien lo lee se le ofrece ayuda. */
export const incomoda = (text: string) => { const t = plano(text); return SENALES.some((s) => s.test(t)) }

export type Porque = "insultos" | "acoso" | "datos" | "nombre" | "otro" | "aviso" | null
export type Mio = { muted: { until: number; why: Porque } | null; banned: { until: number; why: Porque } | null; reviewed: number }
const PORQUES = ["insultos", "acoso", "datos", "nombre", "otro", "aviso"]
export function parseMio(v: unknown): Mio {
  const q = (typeof v === "object" && v !== null ? v : {}) as Record<string, unknown>
  const pena = (p: unknown) => { const { until, why } = (typeof p === "object" && p !== null ? p : {}) as { until?: unknown; why?: unknown }, t = typeof until === "string" ? Date.parse(until) : NaN; return Number.isFinite(t) ? { until: t, why: PORQUES.includes(why as string) ? (why as Porque) : null } : null }
  return { muted: pena(q.muted), banned: pena(q.banned), reviewed: Number.isInteger(q.reviewed) && (q.reviewed as number) > 0 ? (q.reviewed as number) : 0 }
}
/** Lo tuyo con la moderación. Sin conexión, o si el servidor aún no lo sabe decir, null. */
export async function lomio(client: Client): Promise<Mio | null> {
  try { const { data, error } = await client.rpc("danz_hotel_mine").abortSignal(corta(8000)); return error || !data ? null : parseMio(data) } catch { return null }
}
const DICHO: Record<Exclude<Porque, null>, string> = {
  insultos: "por insultar", acoso: "por molestar a alguien", datos: "por pedir o contar datos personales", nombre: "por un mote que ofende", otro: "por algo que ha molestado a alguien",
  aviso: "porque varias personas han avisado de ti, y alguien lo va a revisar",
}
export const porque = (w: Porque) => (w ? DICHO[w] : "por decisión de quien modera")

/** Cuánto rato seguido antes de proponer estirar las piernas. */
export const DESCANSO = 60 * 60_000
