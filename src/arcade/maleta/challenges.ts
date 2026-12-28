import type { Gig } from './tour.ts'
import type { Bar } from './engine.ts'

/** DESAFÍOS: six cases with something inside. Same rules as LA GIRA (an order, counted pieces, stars), all open from the start. */
const pin = (x: number, y: number, r = .32): Bar => ({ x1: x, y1: y, x2: x, y2: y, r })
export const CHALLENGES: readonly Gig[] = [
  { name: 'EL PINBALL', line: 'Alguien ha montado un pinball dentro. Nadie confiesa.', goals: [{ type: 'make', level: 5, n: 1 }], pieces: 31, stars: [9, 3], seed: 201,
    twist: { bars: [pin(2.6, 7), pin(5, 7.9), pin(7.4, 7), pin(3.8, 4.8), pin(6.2, 4.8)] }, news: { title: 'PIVOTES', text: 'Las piezas rebotan. Apunta pensando en el rebote.' } },
  { name: 'LAS BALDAS', line: 'La maleta tiene dos pisos. El ascensor eres tú.', goals: [{ type: 'make', level: 5, n: 1 }], pieces: 36, stars: [12, 5], seed: 202,
    twist: { bars: [{ x1: 0, y1: 8.2, x2: 5.2, y2: 7, r: .22 }, { x1: 10, y1: 4.9, x2: 6, y2: 4, r: .22 }] }, news: { title: 'BALDAS', text: 'Ruedan cuesta abajo hasta el hueco. Que no se atasque.' } },
  { name: 'LA CINTA', line: 'Cinta de equipajes número seis. Da la vuelta.', goals: [{ type: 'make', level: 5, n: 2 }, { type: 'chain', n: 3 }], pieces: 40, stars: [9, 4], seed: 203,
    twist: { belt: { speed: 9, every: 8 } }, news: { title: 'SUELO MÓVIL', text: 'El suelo arrastra y cambia de sentido. Espera al momento.' } },
  { name: 'LAS CURVAS', line: 'Conduce Luismi. Ha visto un atajo.', goals: [{ type: 'make', level: 5, n: 2 }], pieces: 39, stars: [8, 4], seed: 204,
    twist: { tilt: { power: 16, every: 7 } }, news: { title: 'CURVAS', text: 'La maleta se inclina y todo rueda. Úsalo para juntar.' } },
  { name: 'EL TOCADISCOS', line: 'Lo han dejado encendido. A 33.', goals: [{ type: 'make', level: 5, n: 1 }, { type: 'make', level: 4, n: 3 }], pieces: 25, stars: [7, 3], seed: 205,
    twist: { bars: [{ x1: 3.1, y1: 5.6, x2: 6.9, y2: 5.6, r: .3, spin: 1.1 }] }, news: { title: 'BRAZO', text: 'Gira sin parar y remueve lo que pilla.' } },
  { name: 'TODO A LA VEZ', line: 'Se ha juntado todo. Como en cada bolo.', goals: [{ type: 'make', level: 6, n: 1 }], pieces: 44, stars: [10, 4], seed: 206, big: true,
    twist: { belt: { speed: 6, every: 10 }, bars: [{ x1: 4, y1: 6.6, x2: 6, y2: 6.6, r: .26, move: { x: 2.6, y: 0, every: 6 } }, pin(5, 9.2)] }, news: { title: 'CINTA Y BARRA', text: 'El suelo arrastra y la barra va y viene.' } },
]
/** Best stars of each challenge, kept in this browser. */
export function parseChallenges(raw: string | null): number[] {
  let saved: unknown = null; try { saved = JSON.parse(raw ?? 'null') } catch { /* Broken storage starts again. */ }
  const list = Array.isArray(saved) ? saved : []
  return CHALLENGES.map((_, i) => Number.isInteger(list[i]) ? Math.min(3, Math.max(0, list[i] as number)) : 0)
}
