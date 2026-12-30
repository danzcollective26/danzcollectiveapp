import { mult, queueAt, type Game, type Level, type Rules } from './engine.ts'
import type { PlaceId } from './places.ts'

/** LA GIRA: fifteen gigs. Each one asks for something with a fixed number of pieces, always the same ones, and the case closes when you get it. */
export type Goal = { type: 'make'; level: Level; n: number } | { type: 'chain'; n: number } | { type: 'throw'; n: number } | { type: 'double'; n: number }
export type Gig = { name: string; line: string; /** Where it is played: the ones of LA GIRA are in places.ts. */ place?: PlaceId; goals: readonly Goal[]; stars: readonly [three: number, two: number]; big?: boolean; news?: { title: string; text: string } } & Rules

export const make = (level: Level, n = 1): Goal => ({ type: 'make', level, n })
export const JUNK = { title: 'TRASTO', text: 'La zapatilla no se une con nada. Haz una unión a su lado y sale volando.' }
export const NARROW = { title: 'MALETA ESTRECHA', text: 'Han metido espuma a los lados. Cabe menos.' }
export const GLASS = { title: 'FRÁGIL', text: 'Si le cae encima algo distinto, se rompe. Únela pronto o déjala tranquila.' }

/** `stars` says how many pieces must be left over for three and for two stars. Tuned with simulated players in tests/maleta-tour.test.ts. */
export const GIGS: readonly Gig[] = [
  { name: 'EL GARAJE', line: 'Primer bolo. Cabemos cuatro y el coche.', goals: [make(2, 2)], pieces: 11, stars: [3, 2], seed: 101 },
  { name: 'LA CASA DE ALGUIEN', line: 'Nadie sabe de quién es. El vecino tampoco.', goals: [make(3, 2)], pieces: 20, stars: [5, 2], seed: 102 },
  { name: 'EL BAR DE ABAJO', line: 'Pagan en croquetas.', goals: [make(4, 1)], pieces: 11, stars: [2, 1], seed: 103 },
  { name: 'LA BODA', line: 'Han pedido Paquito. No lo llevamos.', goals: [make(3, 3)], pieces: 19, stars: [4, 2], seed: 104 },
  { name: 'LA NAVE', line: 'Primer bolo gordo. Sin bola no hay pista.', goals: [make(5, 1)], pieces: 23, stars: [8, 2], seed: 105, big: true },
  { name: 'EL SÓTANO', line: 'La maleta no entra por la escalera. La otra sí.', goals: [make(4, 2)], pieces: 21, stars: [7, 3], seed: 106, pad: 1.4, news: NARROW },
  { name: 'EL CHIRINGUITO', line: 'Alguien ha guardado aquí sus zapatillas.', goals: [{ type: 'throw', n: 2 }, make(4, 2)], pieces: 16, stars: [3, 1], seed: 107, start: [{ kind: 'junk', level: 2, x: 3 }, { kind: 'junk', level: 2, x: 7 }], news: JUNK },
  { name: 'LA FURGO', line: 'Somos siete y hay cinco cinturones.', goals: [make(4, 3)], pieces: 27, stars: [4, 1], seed: 108, pad: 1.4, junk: [5, 14] },
  { name: 'LA AZOTEA', line: 'Seis pisos sin ascensor.', goals: [make(5, 1), { type: 'throw', n: 2 }], pieces: 25, stars: [4, 2], seed: 109, junk: [4, 10, 18] },
  { name: 'EL AFTER', line: 'Yeppo dice que se viene. No cabe. Se viene.', goals: [make(6, 1)], pieces: 40, stars: [7, 3], seed: 110, big: true, junk: [9, 22] },
  { name: 'EL BARCO', line: 'Se mueve todo menos la cola del baño.', goals: [make(4, 3)], pieces: 26, stars: [3, 1], seed: 111, glass: .35, news: GLASS },
  { name: 'EL HOTEL', line: 'La habitación es para dormir. Ja.', goals: [make(5, 1), { type: 'chain', n: 2 }], pieces: 22, stars: [5, 2], seed: 112, glass: .4, pad: 1 },
  { name: 'EL FESTIVAL', line: 'Tocamos a las cuatro. De la tarde.', goals: [make(5, 2)], pieces: 38, stars: [6, 3], seed: 113, glass: .3, junk: [7, 19] },
  { name: 'EL AEROPUERTO', line: 'Facturar vale más que el bolo.', goals: [make(6, 1)], pieces: 32, stars: [5, 2], seed: 114, glass: .3, pad: .8, junk: [12] },
  { name: 'LAS SEIS', line: 'Último bolo. Uno ya está dentro. Falta el otro.', goals: [{ type: 'double', n: 1 }], pieces: 47, stars: [19, 9], seed: 115, big: true, glass: .2, start: [{ kind: 'plain', level: 6, x: 2.7 }], junk: [15] },
]

/** Whether the pieces it deals include the very one it asks for: only the ones you make count. */
export const dealt = (gig: Pick<Gig, 'goals' | 'pieces' | 'seed'>) => gig.goals.some(goal => goal.type === 'make' && Array.from({ length: gig.pieces }, (_, i) => queueAt(gig.seed, i)).includes(goal.level))
/** How much of a goal is done. */
export function done(goal: Goal, g: Pick<Game, 'made' | 'chain' | 'thrown' | 'doubles'>): number {
  const n = goal.type === 'make' ? g.made[goal.level] : goal.type === 'chain' ? g.chain : goal.type === 'throw' ? g.thrown : g.doubles
  return Math.min(goal.n, n)
}
export const complete = (gig: Pick<Gig, 'goals'>, g: Pick<Game, 'made' | 'chain' | 'thrown' | 'doubles'>) => gig.goals.every(goal => done(goal, g) >= goal.n)
export const starsFor = (gig: Pick<Gig, 'stars'>, left: number) => left >= gig.stars[0] ? 3 : left >= gig.stars[1] ? 2 : 1

const PLURAL: Record<Level, string> = { 0: 'CHAPAS', 1: 'SINGLES', 2: 'LPS', 3: 'BOMBOS', 4: 'ALTAVOCES', 5: 'BOLAS', 6: 'YEPPOS' }
const ONE: Record<Level, string> = { 0: 'UNA CHAPA', 1: 'UN SINGLE', 2: 'UN LP', 3: 'UN BOMBO', 4: 'UN ALTAVOZ', 5: 'UNA BOLA', 6: 'UN YEPPO' }
export const say = (goal: Goal) => goal.type === 'make' ? goal.n === 1 ? `UNE Y SACA ${ONE[goal.level]}` : `UNE Y SACA ${goal.n} ${PLURAL[goal.level]}` : goal.type === 'chain' ? `ENCADENA UN ×${mult(goal.n)}` : goal.type === 'throw' ? `ECHA ${goal.n} TRASTOS` : 'HAZ UN DOBLE YEPPO'

/** Best stars of each gig, kept in this browser. */
export function parseTour(raw: string | null): number[] {
  let saved: unknown = null; try { saved = JSON.parse(raw ?? 'null') } catch { /* Broken storage starts again. */ }
  const list = Array.isArray(saved) ? saved : []
  const stars = GIGS.map((_, i) => Number.isInteger(list[i]) ? Math.min(3, Math.max(0, list[i] as number)) : 0), stop = stars.indexOf(0)
  // Gigs open in order: nothing counts after the first one not passed.
  return stop < 0 ? stars : stars.map((s, i) => i < stop ? s : 0)
}
export const nextGig = (stars: readonly number[]) => { const i = stars.indexOf(0); return i < 0 ? GIGS.length - 1 : i }
