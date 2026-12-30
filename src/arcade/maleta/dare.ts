import { count, num } from './numbers.ts'
import { SHOT_LEVELS } from './shotLevels.ts'
import { GIGS } from './tour.ts'
import { WEEKS, weekOf } from './weeks.ts'

/**
 * A dare in a link: the way to play, what you got and the same pieces you had. Nobody is behind it, no account and no server: whoever opens it plays
 * that very case. It says nothing about who sent it.
 */
export type Dare = { mode: 'libre' | 'obstaculos' | 'dia'; score: number; /** The queue of pieces; in LA DE HOY it is the day. */ seed: number } | { mode: 'gira' | 'bola'; /** Index of the gig (the ones of the week after the fifteen) or of the level. */ at: number; stars: number; /** Pieces or balls to spare: with the same stars, they decide. */ left?: number }
const LETTER = { libre: 'l', obstaculos: 'o', dia: 'h', gira: 'g', bola: 'b' } as const, MODE = { l: 'libre', o: 'obstaculos', h: 'dia', g: 'gira', b: 'bola' } as const
export const writeDare = (d: Dare) => 'at' in d ? `${LETTER[d.mode]}${d.at + 1}-${d.stars}${d.left === undefined ? '' : `s${d.left}`}` : `${LETTER[d.mode]}${d.score}-${d.seed.toString(36)}`
/** A gig of a week that has not come yet is not opened by a link. */
export function readDare(code: string | null, now = new Date()): Dare | null {
  const found = /^([lohgb])(\d{1,6})-([0-9a-z]{1,8})$/.exec(code ?? ''); if (!found) return null
  const mode = MODE[found[1] as keyof typeof MODE], n = Number(found[2])
  if (mode === 'gira' || mode === 'bola') { const end = /^([1-3])(?:s(\d{1,2}))?$/.exec(found[3]); if (!end) return null; const stars = Number(end[1]); return n > 0 && n <= (mode === 'gira' ? GIGS.length + Math.min(WEEKS.length, weekOf(now) + 1) : SHOT_LEVELS.length) ? { mode, at: n - 1, stars, ...end[2] ? { left: Number(end[2]) } : {} } : null }
  const seed = parseInt(found[3], 36); return count(n) && Number.isSafeInteger(seed) && seed <= 0xffffffff ? { mode, score: n, seed } : null
}
/** Its own short address, with its own picture in the previews: public/maleta/index.html takes you to the game. */
export const dareLink = (d: Dare, origin = window.location.origin) => `${origin}/maleta?r=${writeDare(d)}`
export const starWord = (n: number) => `${n} ${n === 1 ? 'estrella' : 'estrellas'}`
/** What the friend reads next to the link. */
export function dareText(d: Dare, name: string) {
  if ('at' in d) return `${name}, en LA MALETA: la he cerrado con ${starWord(d.stars)}. ¿A ti te cierra?`
  return `${num(d.score)} puntos en LA MALETA${d.mode === 'dia' ? ' DE HOY' : d.mode === 'obstaculos' ? ' CON OBSTÁCULOS' : ''}. Con las mismas piezas. ¿A ti te cierra?`
}
/** Who wins, said to the one who was dared. With the same stars, whoever has more to spare. */
export function verdict(d: Dare, got: number, left = 0): { won: boolean; text: string } {
  const say = (by: number, what: string) => ({ won: by > 0, text: `${by > 0 ? 'LE HAS GANADO' : 'TE GANA'} POR ${what.toUpperCase()}` }), tie = { won: true, text: 'EMPATE. HAY QUE REPETIR' }
  if (!('at' in d)) { const by = got - d.score, n = Math.abs(by); return by ? say(by, `${num(n)} ${n === 1 ? 'punto' : 'puntos'}`) : tie }
  if (got !== d.stars) return say(got - d.stars, starWord(Math.abs(got - d.stars)))
  const by = d.left === undefined ? 0 : left - d.left, n = Math.abs(by), one = d.mode === 'bola' ? 'bola' : 'pieza'; return by ? say(by, `${n} ${one}${n === 1 ? '' : 's'}`) : tie
}
