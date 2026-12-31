/** Marcas personales, el reto de cada día y su álbum de sellos. Reglas puras: ni red ni dibujo. */
import { KINDS, type Kind } from "./partida.ts"

export type Jugada = { kind: Kind; won: boolean; /** Décimas de segundo, baldosas, puntos, goles o rondas, según el juego. */ marca?: number; /** El pato no te ha visto ni una vez. */ limpio?: boolean }
const TIEMPO = new Set<Kind>(["karts", "pato"])
const QUE: Record<Kind, [una: string, varias: string]> = {
  silla: ["ronda", "rondas"], colores: ["ronda", "rondas"], tiburon: ["ronda", "rondas"], bomba: ["explosión", "explosiones"], pintura: ["baldosa", "baldosas"], futbol: ["gol", "goles"], bolos: ["punto", "puntos"], karts: ["", ""], pato: ["", ""],
}
export const dice = (k: Kind, v: number) => (TIEMPO.has(k) ? `${(v / 10).toFixed(1).replace(".", ",")} s` : `${v} ${QUE[k][v === 1 ? 0 : 1]}`)
/** En las carreras gana el tiempo más corto; en lo demás, el número más alto. */
export const mejora = (k: Kind, v: number, antes: number | undefined) => v > 0 && (antes === undefined || (TIEMPO.has(k) ? v < antes : v > antes))
const TUYO: Record<Kind, string> = { silla: "Has aguantado", colores: "Has aguantado", tiburon: "Has aguantado", bomba: "Te has librado de", pintura: "Has pintado", futbol: "Tu equipo ha metido", bolos: "Has hecho", karts: "Tu carrera:", pato: "Has llegado en" }
/** Lo que se lee al acabar una partida. */
export function resumen(j: Jugada, antes: number | undefined): string {
  if (j.marca === undefined) return antes === undefined ? "Llega a la meta y tendrás tu primera marca." : `Tu mejor: ${dice(j.kind, antes)}.`
  const hoy = `${TUYO[j.kind]} ${dice(j.kind, j.marca)}.`
  return !mejora(j.kind, j.marca, antes) ? (antes === undefined ? hoy : antes === j.marca ? `${hoy} Igualas tu mejor marca.` : `${hoy} Tu mejor: ${dice(j.kind, antes)}.`) : antes === undefined ? `${hoy} Es tu primera marca.` : `${hoy} ¡Tu mejor marca! Antes, ${dice(j.kind, antes)}.`
}

// ---------- el reto de hoy ----------
export type Reto = { kind: Kind; text: string; ok: (j: Jugada) => boolean }
const gana = (kind: Kind, text: string): Omit<Reto, "kind"> => ({ text, ok: (j) => j.kind === kind && j.won })
const llega = (kind: Kind, n: number, text: string): Omit<Reto, "kind"> => ({ text, ok: (j) => j.kind === kind && (j.marca ?? 0) >= n })
/** Quien gana ha aguantado todo lo que había que aguantar, aunque los demás caigan pronto. */
const aguanta = (kind: Kind, n: number, text: string): Omit<Reto, "kind"> => ({ text, ok: (j) => j.kind === kind && (j.won || (j.marca ?? 0) >= n) })
const RETOS: Record<Kind, [Omit<Reto, "kind">, Omit<Reto, "kind">]> = {
  silla: [aguanta("silla", 2, "Aguanta 2 rondas"), gana("silla", "Quédate con la última silla")],
  colores: [aguanta("colores", 3, "Aguanta 3 rondas o gana"), aguanta("colores", 5, "Aguanta 5 rondas o gana")],
  tiburon: [aguanta("tiburon", 3, "Aguanta 3 rondas o gana"), aguanta("tiburon", 5, "Aguanta 5 rondas o gana")],
  pato: [gana("pato", "Llega antes que nadie"), { text: "Gana sin que te vea ni una vez", ok: (j) => j.kind === "pato" && j.won && j.limpio === true }],
  karts: [gana("karts", "Gana la carrera"), { text: "Gana en menos de 27 segundos", ok: (j) => j.kind === "karts" && j.won && (j.marca ?? 999) < 270 }],
  bomba: [aguanta("bomba", 2, "Líbrate de 2 explosiones"), gana("bomba", "Que no te explote a ti")],
  pintura: [llega("pintura", 25, "Acaba con 25 baldosas"), llega("pintura", 32, "Acaba con 32 baldosas")],
  futbol: [llega("futbol", 1, "Que tu equipo meta un gol"), gana("futbol", "Gana el partido")],
  bolos: [llega("bolos", 20, "Haz 20 puntos"), llega("bolos", 30, "Haz 30 puntos")],
}
/** Un día, contado desde 1970: así un sello ocupa cinco cifras. */
export const diaDe = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 864e5)
/** Cada nueve días pasan los nueve juegos, y a la vuelta siguiente toca la otra meta. El mismo para todo el mundo. */
export function retoDe(day: string): Reto {
  const d = diaDe(day), kind = KINDS[(d * 4) % KINDS.length]!
  return { kind, ...RETOS[kind][Math.floor(d / KINDS.length) % 2]! }
}
export const RETO_FICHAS = 25
/** Lo que dan los sellos. No caducan ni hay que hacerlos seguidos. */
export const PREMIOS: Array<{ sellos: number; id: string }> = [{ sellos: 7, id: "gallina" }, { sellos: 15, id: "podio" }, { sellos: 30, id: "carretilla" }]
