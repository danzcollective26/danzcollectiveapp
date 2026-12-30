import { GIGS, JAR, make, withNeed, type Gig } from './tour.ts'

/**
 * EL BOLO DE LA SEMANA: one more gig every Monday, with the rules of LA GIRA. The ones that have passed stay open for good, so missing a week costs
 * nothing. They are written here and not drawn by lot, because each one was tuned with simulated players (scripts/maleta/ajuste.ts).
 */
export const FIRST_MONDAY = new Date(2026, 11, 28)
export const WEEKS: readonly Gig[] = ([
  { name: 'EL CUMPLE DE TU PRIMO', line: 'Cumple treinta. Ha pedido reguetón.', place: 'casa', goals: [make(4, 2)], pieces: 15, stars: [3, 1], seed: 301 },
  { name: 'LA PEÑA', line: 'Hay cerveza. No hay enchufes.', place: 'barra', goals: [make(3, 4)], pieces: 21, stars: [3, 1], seed: 1302 },
  { name: 'EL TARDEO', line: 'Empezamos con sol y gafas. Acabamos igual.', place: 'aire', hour: '18:00', goals: [{ type: 'throw', n: 2 }, make(4, 1)], pieces: 16, stars: [4, 2], seed: 1303, junk: [3, 9] },
  { name: 'LA RAVE DEL PINAR', line: 'Coge el desvío. No, ese no.', place: 'aire', goals: [make(5, 1)], pieces: 22, stars: [7, 4], seed: 3304, glass: .25 },
  { name: 'EL PUEBLO', line: 'Fiestas patronales. La orquesta nos mira mal.', place: 'festival', goals: [{ type: 'both', level: 3, n: 2 }, make(4, 1)], pieces: 18, stars: [6, 2], seed: 5305, pad: 1.2 },
  { name: 'LA RADIO', line: 'Una hora en directo. Nada de tacos.', place: 'nave', goals: [make(4, 1), { type: 'chain', n: 2 }], pieces: 13, stars: [4, 2], seed: 306 },
  { name: 'EL KARAOKE', line: 'Alguien va a cantar Camela. Seguro.', place: 'barra', goals: [make(3, 4)], pieces: 22, stars: [3, 1], seed: 3307, glass: .3 },
  { name: 'EL TREN', line: 'Tres horas de pie, junto al baño.', place: 'furgo', goals: [make(4, 2)], pieces: 15, stars: [2, 1], seed: 3308, pad: 1.6 },
  { name: 'LA BODA DEL EX', line: 'Vamos por la barra libre.', place: 'boda', goals: [make(5, 1), { type: 'throw', n: 1 }], pieces: 15, stars: [2, 1], seed: 309, junk: [8], top: 8 },
  { name: 'EL CLUB VACÍO', line: 'Son las doce. Ya vendrán.', place: 'pista', hour: '00:00', goals: [make(5, 1)], pieces: 18, stars: [4, 2], seed: 2310, pad: 1 },
  { name: 'LA PISCINA', line: 'El cable no toca el agua. De momento.', place: 'aire', goals: [make(4, 3)], pieces: 19, stars: [2, 1], seed: 3311, glass: .25 },
  { name: 'EL SÓTANO DOS', line: 'El primero se quedó pequeño.', place: 'escalera', goals: [make(4, 2), { type: 'throw', n: 2 }], pieces: 18, stars: [3, 2], seed: 3312, pad: 1.3, junk: [4, 11] },
  { name: 'EL FERRY', line: 'La mesa resbala a babor.', place: 'barco', goals: [make(5, 1)], pieces: 19, stars: [4, 2], seed: 313, glass: .2, turns: [{ at: 0, name: 'MAREJADA', text: 'La maleta se inclina', twist: { tilt: { power: 10, every: 7 } } }] },
  { name: 'LA RESIDENCIA', line: 'Todos los jueves. Hasta que nos echen.', place: 'pista', goals: [make(5, 1), { type: 'chain', n: 2 }], pieces: 18, stars: [4, 1], seed: 3314 },
  { name: 'EL MERCADILLO', line: 'Vinilos a un euro. Nos llevamos veinte.', place: 'garaje', goals: [make(2, 5)], pieces: 24, stars: [2, 1], seed: 5315 },
  { name: 'EL PALACIO', line: 'No se toca nada. Lo hemos tocado todo.', place: 'hotel', goals: [{ type: 'keep', level: 4 }, make(5, 1)], pieces: 23, stars: [8, 3], seed: 4112, start: [{ kind: 'glass', level: 4, x: 1.8, keep: true }], news: JAR },
  { name: 'LA MUDANZA', line: 'Dijeron que eran cuatro cajas.', place: 'furgo', goals: [{ type: 'throw', n: 3 }, make(4, 2)], pieces: 22, stars: [7, 4], seed: 317, junk: [2, 7, 12] },
  { name: 'EL VUELO DE LAS SEIS', line: 'Con la ropa de anoche.', place: 'aeropuerto', goals: [make(5, 2)], pieces: 31, stars: [5, 2], seed: 5318, pad: .6 },
  { name: 'EL CIERRE DEL CLUB', line: 'Última noche. Que tiemble el techo.', place: 'ventilador', goals: [make(6, 1)], pieces: 34, stars: [9, 5], seed: 5319 },
  { name: 'LA GRAN NOCHE', line: 'Yeppo ha traído a un amigo.', place: 'festival', goals: [{ type: 'double', n: 1 }], pieces: 50, stars: [13, 7], seed: 320, glass: .15, junk: [14], start: [{ kind: 'plain', level: 6, x: 2.7 }] },
] as Gig[]).map(withNeed)
/** Index of the gig of this week. It counts days and not hours, so the change of clock does not move it. */
export function weekOf(now: Date) {
  const days = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(FIRST_MONDAY.getFullYear(), FIRST_MONDAY.getMonth(), FIRST_MONDAY.getDate())) / 864e5)
  return Math.max(0, Math.floor(days / 7))
}
/** The one of this week. After the last one they come round again. */
export const weekNow = (now: Date) => weekOf(now) % WEEKS.length
/** The ones you can play today: the one of this week and then the others, the newest first. */
export const weeksOpen = (now: Date) => { const at = weekNow(now); return [at, ...WEEKS.map((_, i) => i).filter(i => i <= weekOf(now) && i !== at).reverse()] }
/** What each one is called on a card: only one is the one of this week. */
export const weekName = (i: number, now: Date) => i === weekNow(now) ? 'EL BOLO DE LA SEMANA' : `SEMANA ${i + 1}`
/** Best stars of each one, kept in this browser. Here any of them can be missing. */
export function parseWeeks(raw: string | null): number[] {
  let saved: unknown = null; try { saved = JSON.parse(raw ?? 'null') } catch { /* Broken storage starts again. */ }
  const list = Array.isArray(saved) ? saved : []
  return WEEKS.map((_, i) => Number.isInteger(list[i]) ? Math.min(3, Math.max(0, list[i] as number)) : 0)
}
/** The fifteen of LA GIRA and then the ones of the week: a game knows its gig by its place in this list. */
export const ALL_GIGS: readonly Gig[] = [...GIGS, ...WEEKS]
export const isWeek = (gig: number) => gig >= GIGS.length
