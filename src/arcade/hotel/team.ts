/** Who is who in EL LOCAL: everybody is good at something and has a catch. They can work in any room. */
import { PLACES } from './local.ts'

export type Trait = {
  good: string; bad: string
  /** Multipliers: how fast, what they charge, how long they last, how people wait with them, DROP and stars. */
  speed?: number; pay?: number; energy?: number; calm?: number; hype?: number; stars?: number
  /** One job in n: without a box, paid by five, with an angry client. */
  free?: number; jackpot?: number; scare?: number
  /** Nobody gives them a tip. */
  noTips?: boolean
  /** Makes everybody else faster. */
  lifts?: number
}
/** In the order of the rooms: each one starts in their own. */
export const TRAITS: readonly Trait[] = [
  { good: 'Con él delante la cola protesta la mitad', bad: 'No ladra, muerde: asusta a uno de cada doce', calm: 2, scare: 12 },
  { good: 'Está en todas partes: reparte un 20 % más rápido', bad: 'Whisky a palo seco: se duerme antes', speed: 1.2, energy: 0.7 },
  { good: 'Llena el DROP el triple de rápido', bad: 'Graba una más por si acaso: tarda un 10 % más', hype: 3, speed: 0.9 },
  { good: 'Paz y amor: sus clientes aguantan el doble', bad: 'Le hace precio a todo el mundo: cobra un 10 % menos', calm: 2, pay: 0.9 },
  { good: 'A toda máquina: un 25 % más rápido', bad: 'Bebe cuando trabaja: aguanta la mitad', speed: 1.25, energy: 0.5 },
  { good: 'Uno de cada tres trabajos no gasta caja', bad: 'Repite lo que no le gusta: tarda un 10 % más', free: 3, speed: 0.9 },
  { good: 'Uno de cada ocho clientes le paga un imposible: por cinco', bad: 'Con el resto se eterniza: tarda un 20 % más', jackpot: 8, speed: 0.8 },
  { good: 'Cada cliente suyo sube el doble las estrellas', bad: 'Lo da todo: se cansa un 30 % antes', stars: 2, energy: 0.7 },
  { good: 'Lo vende todo un 30 % más caro', bad: 'Uno de cada diez clientes se da cuenta', pay: 1.3, scare: 10 },
  { good: 'Cobra un 35 % más, y nadie le discute', bad: 'No sonríe: jamás le dejan propina', pay: 1.35, noTips: true },
  { good: 'No se cansa: aguanta el doble', bad: 'Regala partidas: cobra un 10 % menos', energy: 2, pay: 0.9 },
  { good: 'Con su música todos van un 10 % más rápido', bad: 'Él va a lo suyo: tarda un 15 % más', lifts: 1.1, speed: 0.85 },
]
/** Out of their own room everybody is a bit slower. */
export const AWAY = 0.85
export const nameOf = (who: number) => PLACES[who].worker

/** What each one says when hired and when falling asleep, in the order of the rooms. */
export const SAYS: readonly { hello: string; sleepy: string }[] = [
  { hello: 'No ladro. Muerdo', sleepy: 'Un ojo cerrado, el otro en la puerta' }, { hello: 'Si yo ya estaba aquí', sleepy: 'La última y sigo' },
  { hello: 'Grabamos otra, por si acaso', sleepy: 'Esa era la buena…' }, { hello: 'Paz, amor y talla única', sleepy: 'No duermo, medito' },
  { hello: 'Yo grabo. La copa también', sleepy: 'Corten' }, { hello: 'Eso te lo imprimo', sleepy: 'Quedan cuatro horas de impresión' },
  { hello: '¿Imposible? Para ayer', sleepy: 'Imposible seguir despierto' }, { hello: '¿Quién quiere fiesta?', sleepy: 'Cinco minutos y subo la música' },
  { hello: 'Te hago precio, amigo', sleepy: 'La siesta también la cobro' }, { hello: 'Esta es mi cara de ilusión', sleepy: 'Esta es mi cara de sueño. Es la misma' },
  { hello: '¿Echamos una?', sleepy: 'Pausa' }, { hello: 'A esto le falta música', sleepy: 'Un silencio de redonda' },
]
