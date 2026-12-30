import { left, type Game, type Level } from './engine.ts'
import { SHOT_LEVELS, zoneOf, FIRST_HEAVY, FIRST_PLUS, FIRST_TWIN } from './shotLevels.ts'
import { TONES } from './shots.ts'

/** Everything LA MALETA says at the end of a game, and what a level of LA BOLA asks for. */
export const CHEERS = ['¡CABE!', '¡OTRA!', '¡QUÉ ARTE!', '¡NO PARES!', '¡ESO ENTRA!', '¡APRIETA!']
const ENDINGS: Record<Level, readonly string[]> = {
  0: ['Ni la chapa has metido bien.', 'La chapa se queda en casa.', 'Has traído una maleta vacía. Con estilo.'],
  1: ['Un single no llena una noche.', 'Una canción y a casa.', 'La cara B se queda sin sonar.'],
  2: ['Con un LP ya se abre la pista.', 'Un disco entero. Por algo se empieza.', 'Hay LP. Falta quien baile.'],
  3: ['Hay bombo. Falta sonido.', 'El bombo cabe. El batería no.', 'Mucho golpe para tan poca maleta.'],
  4: ['Con ese altavoz se queja el vecino.', 'Suena. Cerrar, no cierra.', 'El altavoz ocupa lo que un amigo.'],
  5: ['La bola ya brilla. Falta quien la mire.', 'Bola hay. Ahora búscale techo.', 'Tan cerca de Yeppo que casi se oye.'],
  6: ['Has metido a Yeppo en una maleta. Respeto.', 'Yeppo dice que la próxima, en primera.', 'Yeppo ha viajado peor. Eso dice.', 'Con Yeppo dentro no pasa el control.'],
}
export const ending = (best: Level, score: number) => ENDINGS[best][score % ENDINGS[best].length]
const MISSES = ['La caja estaba ahí. La has visto.', 'Por fuera rueda muy bien.', 'Respira. Apunta. Otra vez.', 'La maleta te mira raro.', 'Ha sido el viento. Seguro.']
export const miss = (n: number) => MISSES[n % MISSES.length]
const one = (t: number) => TONES[t].name.toLowerCase()
/** What a level asks for. The first level with something new says how it works instead. */
export function shotNote(i: number) {
  const { goal } = SHOT_LEVELS[i]
  if (i === FIRST_PLUS) return 'La caja dorada sube la bola un color'; if (i === FIRST_HEAVY) return 'La de hierro pesa: casi no rebota'; if (i === FIRST_TWIN) return 'La doble se parte en dos al primer golpe'
  if (!goal) return 'Mete la bola en la caja'
  return SHOT_LEVELS.findIndex(l => l.goal === goal) === i ? `Dos bolas ${['rosas', 'azules', 'naranjas'][goal - 1]} hacen una ${one(goal)}` : `Consigue una bola ${one(goal)} en la caja`
}
/** The end of a level: with balls left it is not that you ran out, it is that they do not add up. */
export function shotEnd(g: Game, i: number): { title: string; text: string } {
  const rest = left(g), goal = one(SHOT_LEVELS[i].goal)
  if (g.phase === 'won') return { title: '', text: rest === 0 ? 'Con la última bola.' : rest === 1 ? 'Te sobra una bola.' : `Te sobran ${rest} bolas.` }
  return rest > 0 ? { title: 'YA NO LLEGA', text: `${rest === 1 ? 'La bola que queda no da' : `Las ${rest} bolas que quedan no dan`} para la ${goal}.` } : { title: 'SIN BOLAS', text: `Te faltaba la ${goal}. ${miss(i + g.drops + zoneOf(i))}` }
}
/** «30 DIC», for LA DE HOY. */
export const dayName = (day: number) => `${day % 100} ${['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'][Math.floor(day / 100) % 100 - 1]}`
