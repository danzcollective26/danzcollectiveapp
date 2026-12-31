/** Lo que se avisa de oído durante una partida. Solo reglas: recibe cómo estaba y cómo está, y dice qué hay que hacer sonar. */
import type { Nivel } from "./musica.ts"
import { alive, holderOf, type Partida } from "./partida.ts"

export type Aviso = "cuenta" | "ya" | "tic" | "tac" | "prisa"
export const TIC_MS = 500
const quedan = (s: Partida) => Math.ceil((s.ends - s.t) / 1000)
const juego = (s: Partida, me: string) => s.seats.some((p) => p.id === me && p.alive)

export function avisoDe(antes: Partida, ahora: Partida, me: string): Aviso | null {
  if (!juego(ahora, me)) return null
  if (ahora.phase === "music" && antes.phase === "ready" && ahora.round <= 1 && ahora.kind !== "silla") return "ya"
  // si la hora se ha corregido hacia atrás no se repite nada
  if (ahora.phase !== antes.phase || ahora.round !== antes.round || ahora.t <= antes.t) return null
  const n = quedan(ahora), baja = n < quedan(antes)
  if (ahora.phase === "ready") return ahora.round <= 1 && baja && n >= 1 && n <= 3 ? "cuenta" : null
  if (ahora.phase !== "music") return null
  // a ritmo fijo: el tictac no chiva cuándo va a explotar
  if (ahora.kind === "bomba") return Math.floor(ahora.t / TIC_MS) > Math.floor(antes.t / TIC_MS) ? (holderOf(ahora)?.id === me ? "tac" : "tic") : null
  if (ahora.kind === "futbol" || ahora.kind === "pintura") return baja && n >= 1 && n <= 5 ? "prisa" : null
  return null
}

/** Cuánto aprieta la música, según cómo vaya tu partida. Quien mira la oye como siempre. */
export function nivelDe(s: Partida, me: string): Nivel {
  if (!s.seats.some((p) => p.id === me)) return "libre"
  if (s.phase === "lobby" || (s.phase === "ready" && s.round <= 1)) return "espera"
  if (!["ready", "music", "stop", "out"].includes(s.phase)) return "libre"
  const reloj = (s.kind === "futbol" || s.kind === "pintura") && s.phase === "music" && s.ends - s.t < 15_000
  const pocos = !["futbol", "pintura", "karts", "bolos", "pato"].includes(s.kind) && s.seats.length > 2 && alive(s).length <= 2
  return reloj || pocos ? "final" : "partida"
}
