/** TEKNO K.O. — the six pairs that have something pending: a question, an answer and a last word each. */
import { FIGHTERS, type FighterDef } from './fighters.ts'

type Id = FighterDef['id']
interface Rivalry { pair: [Id, Id]; /** The first asks, the second answers. */ talk: [string, string]; last: [string, string] }
export const RIVALRIES: Rivalry[] = [
  { pair: ['juanfranela', 'roncero'], talk: ['Ese esmoquin no es de mi taller.', 'Por eso me queda bien.'], last: ['Te lo arreglo. El traje, digo.', 'Quédate la cinta. Yo voy de memoria.'] },
  { pair: ['chicharro', 'luismisil'], talk: ['Ese jersey es el mío.', 'Volando queda mejor.'], last: ['Devuélvelo planchado.', 'Te lo mando desde Tokio.'] },
  { pair: ['jokannon', 'bauldozer'], talk: ['Esto lo imprimo en una noche.', 'Y yo lo monto antes de que enfríe.'], last: ['La próxima, con soportes.', 'Tu pieza va en el camión.'] },
  { pair: ['mesm', 'monolito'], talk: ['¿Cuánto por entrar?', 'No hay billete tan grande.'], last: ['Al final sí tenías precio.', 'Guarda el cambio. A la calle.'] },
  { pair: ['cosanostra', 'alpixel'], talk: ['¿Has borrado mi toma?', 'Se llama edición.'], last: ['Plano final. El mío.', 'Te he dejado en los descartes.'] },
  { pair: ['leonidas', 'tomyhawk'], talk: ['¡Dos reyes no caben en un sello!', 'Pues hago sitio con el hacha.'], last: ['¡Fichado! Quieras o no.', 'Ese casco, para la portada.'] },
]
/** What each one says before the fight and after winning it; `answers` when it speaks second. */
export function talkOf(id: Id, other: Id): { intro: string; win: string; rivals: boolean; answers: boolean } {
  const r = RIVALRIES.find(v => v.pair.includes(id) && v.pair.includes(other) && id !== other), { quotes } = FIGHTERS[id]
  if (!r) return { intro: quotes.intro, win: quotes.win, rivals: false, answers: false }
  const at = r.pair.indexOf(id)
  return { intro: r.talk[at], win: r.last[at], rivals: true, answers: at === 1 }
}
