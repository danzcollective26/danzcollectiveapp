/** Los cuatro bots: cada uno con su manera de jugar, y aprietan más si les ganas seguido. Reglas puras. */
import type { Bot } from "./partida.ts"

export type Caracter = { /** Cuánto se equivoca respecto a lo normal. */ falla: number; /** Cuánto tarda en decidirse. */ ritmo: number; /** Lo que suma al volante. */ volante: number; gana: string }
export const CARACTER: Record<string, Caracter> = {
  Paco: { falla: 1.6, ritmo: 1.15, volante: -0.15, gana: "Ah, ¿que era yo?" },
  Loli: { falla: 1.25, ritmo: 0.65, volante: 0.1, gana: "¡Primera! ¿Quién viene detrás?" },
  Manolo: { falla: 0.55, ritmo: 1.35, volante: -0.05, gana: "Despacito y buena letra." },
  Puri: { falla: 0.4, ritmo: 0.85, volante: 0.25, gana: "Bip. Lo de siempre." },
}
export const BOTS: Bot[] = Object.keys(CARACTER).map((n) => ({ id: `bot:${n}`, name: `Bot ${n}` }))
export const caracterDe = (id: string): Caracter => CARACTER[id.slice(4)] ?? { falla: 1, ritmo: 1, volante: 0, gana: "Bip. He ganado." }
/** En qué orden se ofrecen para esta partida: con tres huecos, cada vez falta uno distinto. */
export function sortea(seed: number): Bot[] {
  const list = [...BOTS]; let s = seed >>> 0
  for (let i = list.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = (s >>> 16) % (i + 1);[list[i], list[j]] = [list[j]!, list[i]!] }
  return list
}
/** Nivel de los bots en un juego (0 a 2) y la racha: victorias en positivo, derrotas en negativo. */
export type Rival = [nivel: number, racha: number]
export const SUBE = 3, BAJA = 2
export function apunta([nivel, racha]: Rival, won: boolean): Rival {
  const r = won ? Math.max(0, racha) + 1 : Math.min(0, racha) - 1
  if (r >= SUBE) return [Math.min(2, nivel + 1), 0]
  return r <= -BAJA ? [Math.max(0, nivel - 1), 0] : [nivel, r]
}
/** Lo que multiplica a los fallos y a la tardanza en cada nivel. */
export const FALLA = [1, 0.55, 0.25], PRISA = [1, 0.85, 0.7], VOLANTE = [0, 0.25, 0.5]
