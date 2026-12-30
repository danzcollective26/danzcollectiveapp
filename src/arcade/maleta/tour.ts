import { mult, queueAt, type Game, type Level, type Rules, type Turn } from './engine.ts'
import type { PlaceId } from './places.ts'

/** LA GIRA: fifteen gigs. Each one asks for something with a fixed number of pieces, always the same ones, and the case closes when you get it. */
export type Goal = { type: 'make'; level: Level; n: number } | { type: 'chain'; n: number } | { type: 'throw'; n: number } | { type: 'double'; n: number }
  | { /** Several of the same at once, without letting them join. */ type: 'both'; level: Level; n: number } | { /** That few pieces left inside. */ type: 'clear'; n: number } | { /** The fragile piece that was there gets to the end. */ type: 'keep'; level: Level }
export type Gig = { name: string; line: string; /** Where it is played: the ones of LA GIRA are in places.ts. */ place?: PlaceId; goals: readonly Goal[]; stars: readonly [three: number, two: number]; big?: boolean; news?: { title: string; text: string } } & Rules

export const make = (level: Level, n = 1): Goal => ({ type: 'make', level, n })
export const JUNK = { title: 'TRASTO', text: 'La zapatilla no se une con nada. Haz una unión a su lado y sale volando.' }
export const NARROW = { title: 'MALETA ESTRECHA', text: 'Han metido espuma a los lados. Cabe menos.' }
export const GLASS = { title: 'FRÁGIL', text: 'Si le cae encima algo distinto, se rompe. Únela pronto o déjala tranquila.' }

export const TOGETHER = { title: 'A LA VEZ', text: 'Los dos bombos tienen que estar dentro al mismo tiempo. Si se tocan, se unen y te quedas sin pareja.' }
export const LOW = { title: 'TECHO BAJO', text: 'La cinta está más abajo. Si algo se queda por encima, se acabó.' }
export const SWAY = { title: 'SE MUEVE', text: 'La maleta se inclina a un lado y a otro. La línea te dice dónde cae.' }
export const JAR = { title: 'EL JARRÓN', text: 'Hay un altavoz frágil dentro. Si le cae algo encima, se rompe y se acabó. Júntalo con otro y te lo quitas de encima.' }
export const LIGHT = { title: 'SOBRA EQUIPAJE', text: 'La maleta ya viene llena. Cada unión quita una pieza, y al final tienen que quedar cinco o menos.' }
/** What happens halfway through the big gigs. */
const LAMP: Turn = { at: 9, name: 'SE CAE UN FOCO', text: 'Se queda colgando, de lado a lado', twist: { bars: [{ x1: 4.2, y1: 8, x2: 5.8, y2: 8, r: .3, move: { x: 2.4, y: 0, every: 6 } }] } }
const FLOOR: Turn = { at: 14, name: 'LA PISTA SE MUEVE', text: 'El suelo arrastra. A ratos, para el otro lado', twist: { belt: { speed: 7, every: 9 } } }
const DAWN: readonly Turn[] = [{ at: 12, name: 'SE ENCIENDEN LAS LUCES', text: 'Todo el mundo empuja. La maleta se inclina', twist: { tilt: { power: 9, every: 8 } } }, { at: 28, name: 'NOS ECHAN', text: 'El suelo también se mueve', twist: { tilt: { power: 7, every: 8 }, belt: { speed: 6, every: 10 } } }]

/** Short gigs load the MENEO with fewer fusions, so it is there when it can still help. */
export const withNeed = (gig: Gig): Gig => ({ ...gig, need: gig.pieces <= 22 ? 8 : gig.pieces <= 32 ? 10 : undefined })
/** `stars` says how many pieces must be left over for three and for two stars. Tuned with simulated players (scripts/maleta/ajuste.ts): each one is a little harder to close than the one before, and three stars come out in about one of every four games. */
export const GIGS: readonly Gig[] = ([
  { name: 'EL GARAJE', line: 'Primer bolo. Cabemos cuatro y el coche.', goals: [make(2, 2)], pieces: 11, stars: [2, 1], seed: 10101 },
  { name: 'LA CASA DE ALGUIEN', line: 'Nadie sabe de quién es. El vecino tampoco.', goals: [make(3, 2)], pieces: 13, stars: [3, 1], seed: 15102 },
  { name: 'EL BAR DE ABAJO', line: 'Pagan en croquetas.', goals: [make(4, 1)], pieces: 10, stars: [2, 1], seed: 103 },
  { name: 'LA BODA', line: 'Han pedido Paquito. No lo llevamos.', goals: [{ type: 'both', level: 3, n: 2 }, make(4, 1)], pieces: 16, stars: [5, 2], seed: 18104, news: TOGETHER },
  { name: 'LA NAVE', line: 'Primer bolo gordo. Sin bola no hay pista.', goals: [make(5, 1)], pieces: 17, stars: [3, 1], seed: 19105, big: true, turns: [LAMP] },
  { name: 'EL SÓTANO', line: 'La maleta no entra por la escalera. La otra sí.', goals: [make(4, 2)], pieces: 13, stars: [3, 1], seed: 7106, pad: 1.4, news: NARROW },
  { name: 'EL CHIRINGUITO', line: 'Alguien ha guardado aquí sus zapatillas.', goals: [{ type: 'throw', n: 2 }, make(4, 2)], pieces: 13, stars: [2, 1], seed: 8107, start: [{ kind: 'junk', level: 2, x: 3 }, { kind: 'junk', level: 2, x: 7 }], news: JUNK },
  { name: 'LA FURGO', line: 'Somos siete y hay cinco cinturones.', goals: [make(4, 3)], pieces: 19, stars: [2, 1], seed: 26108, top: 6.4, junk: [5, 14], news: LOW },
  { name: 'LA AZOTEA', line: 'Seis pisos sin ascensor.', goals: [make(5, 1), { type: 'throw', n: 3 }], pieces: 24, stars: [7, 3], seed: 27109, junk: [4, 10, 16], pad: 1 },
  { name: 'EL AFTER', line: 'Yeppo dice que se viene. No cabe. Se viene.', goals: [make(6, 1)], pieces: 34, stars: [5, 2], seed: 21110, big: true, junk: [9, 22], turns: [FLOOR] },
  { name: 'EL BARCO', line: 'Se mueve todo menos la cola del baño.', goals: [make(4, 3)], pieces: 19, stars: [2, 1], seed: 12111, glass: .2, turns: [{ at: 0, name: 'MAREJADA', text: 'La maleta se inclina', twist: { tilt: { power: 11, every: 7 } } }], news: SWAY },
  { name: 'EL HOTEL', line: 'La habitación es para dormir. Ja.', goals: [{ type: 'keep', level: 4 }, make(5, 1)], pieces: 17, stars: [7, 2], seed: 15112, start: [{ kind: 'glass', level: 4, x: 1.8, keep: true }], news: JAR },
  { name: 'EL FESTIVAL', line: 'Tocamos a las cuatro. De la tarde.', goals: [make(5, 2)], pieces: 37, stars: [7, 2], seed: 24113, glass: .3, junk: [7, 19], news: GLASS },
  { name: 'EL AEROPUERTO', line: 'Facturar vale más que el bolo.', goals: [make(4, 2), { type: 'clear', n: 5 }], pieces: 15, stars: [4, 2], seed: 26114, pad: .8, junk: [12], start: [{ kind: 'plain', level: 3, x: 2.3 }, { kind: 'plain', level: 1, x: 4.4 }, { kind: 'plain', level: 2, x: 6.2 }, { kind: 'plain', level: 0, x: 7.7 }, { kind: 'junk', level: 2, x: 4, y: 3 }, { kind: 'plain', level: 0, x: 5.6, y: 3 }, { kind: 'plain', level: 1, x: 7.6, y: 3 }], news: LIGHT },
  { name: 'LAS SEIS', line: 'Último bolo. Uno ya está dentro. Falta el otro.', goals: [{ type: 'double', n: 1 }], pieces: 33, stars: [7, 2], seed: 13115, big: true, glass: .2, start: [{ kind: 'plain', level: 6, x: 2.7 }], junk: [15], turns: DAWN },
] as Gig[]).map(withNeed)

/** Whether the pieces it deals include the very one it asks for: only the ones you make count. */
export const dealt = (gig: Pick<Gig, 'goals' | 'pieces' | 'seed'>) => gig.goals.some(goal => goal.type === 'make' && Array.from({ length: gig.pieces }, (_, i) => queueAt(gig.seed, i)).includes(goal.level))
type Seen = Pick<Game, 'made' | 'chain' | 'thrown' | 'doubles'> & Partial<Pick<Game, 'pieces' | 'broken'>>
/** How much of a goal it takes. */
export const whole = (goal: Goal) => goal.type === 'clear' || goal.type === 'keep' ? 1 : goal.n
/** How much of a goal is done. */
export function done(goal: Goal, g: Seen): number {
  if (goal.type === 'keep') return g.broken ? 0 : 1
  if (goal.type === 'clear') return g.pieces && g.pieces.length <= goal.n && g.pieces.every(p => p.age > .4) ? 1 : 0
  // Two that are about to touch are about to be one: they count once they have settled.
  const n = goal.type === 'both' ? g.pieces?.filter(p => p.level === goal.level && p.kind !== 'junk' && p.age > .6).length ?? 0 : goal.type === 'make' ? g.made[goal.level] : goal.type === 'chain' ? g.chain : goal.type === 'throw' ? g.thrown : g.doubles
  return Math.min(goal.n, n)
}
/** How far it is, in a few characters. */
export const tell = (goal: Goal, g: Seen) => goal.type === 'clear' ? `${g.pieces?.length ?? 0}→${goal.n}` : goal.type === 'keep' ? done(goal, g) ? 'BIEN' : 'ROTA' : goal.type === 'chain' ? '' : `${done(goal, g)}/${goal.n}`
export const complete = (gig: Pick<Gig, 'goals'>, g: Seen) => gig.goals.every(goal => done(goal, g) >= whole(goal))
export const starsFor = (gig: Pick<Gig, 'stars'>, left: number) => left >= gig.stars[0] ? 3 : left >= gig.stars[1] ? 2 : 1

const PLURAL: Record<Level, string> = { 0: 'CHAPAS', 1: 'SINGLES', 2: 'LP', 3: 'BOMBOS', 4: 'ALTAVOCES', 5: 'BOLAS', 6: 'YEPPOS' }
const ONE: Record<Level, string> = { 0: 'UNA CHAPA', 1: 'UN SINGLE', 2: 'UN LP', 3: 'UN BOMBO', 4: 'UN ALTAVOZ', 5: 'UNA BOLA', 6: 'UN YEPPO' }
const THE: Record<Level, string> = { 0: 'LA CHAPA', 1: 'EL SINGLE', 2: 'EL LP', 3: 'EL BOMBO', 4: 'EL ALTAVOZ', 5: 'LA BOLA', 6: 'EL YEPPO' }
export function say(goal: Goal): string {
  if (goal.type === 'make') return goal.n === 1 ? `UNE Y SACA ${ONE[goal.level]}` : `UNE Y SACA ${goal.n} ${PLURAL[goal.level]}`
  if (goal.type === 'both') return `TEN ${goal.n} ${PLURAL[goal.level]} A LA VEZ`
  if (goal.type === 'clear') return `DEJA SOLO ${goal.n} PIEZAS`
  if (goal.type === 'keep') return `QUE NO SE ROMPA ${THE[goal.level]}`
  if (goal.type === 'chain') return `HAZ UNA CADENA ×${mult(goal.n)}`
  if (goal.type === 'throw') return goal.n === 1 ? 'ECHA UN TRASTO' : `ECHA ${goal.n} TRASTOS`
  return 'HAZ UN DOBLE YEPPO'
}

/** Best stars of each gig, kept in this browser. */
export function parseTour(raw: string | null): number[] {
  let saved: unknown = null; try { saved = JSON.parse(raw ?? 'null') } catch { /* Broken storage starts again. */ }
  const list = Array.isArray(saved) ? saved : []
  const stars = GIGS.map((_, i) => Number.isInteger(list[i]) ? Math.min(3, Math.max(0, list[i] as number)) : 0), stop = stars.indexOf(0)
  // Gigs open in order: nothing counts after the first one not passed.
  return stop < 0 ? stars : stars.map((s, i) => i < stop ? s : 0)
}
export const nextGig = (stars: readonly number[]) => { const i = stars.indexOf(0); return i < 0 ? GIGS.length - 1 : i }
