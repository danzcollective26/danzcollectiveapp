import type { Bar, Twist } from './engine.ts'

/** CON OBSTÁCULOS: the normal case with something in the way. What is inside changes every CHANGE pieces, and after the last one it starts again. */
export type Obstacle = Twist & { name: string; text: string }
export const CHANGE = 15
const pin = (x: number, y: number, r = .32): Bar => ({ x1: x, y1: y, x2: x, y2: y, r })
export const OBSTACLES: readonly Obstacle[] = [
  { name: 'PIVOTES', text: 'Las piezas rebotan', bars: [pin(2.6, 7), pin(5, 7.9), pin(7.4, 7), pin(3.8, 4.8), pin(6.2, 4.8)] },
  { name: 'CINTA', text: 'El suelo arrastra y cambia de sentido', belt: { speed: 9, every: 8 } },
  { name: 'BALDAS', text: 'Ruedan hasta el hueco', bars: [{ x1: 0, y1: 8.2, x2: 5.2, y2: 7, r: .22 }, { x1: 10, y1: 4.9, x2: 6, y2: 4, r: .22 }] },
  { name: 'CURVAS', text: 'La maleta se inclina', tilt: { power: 16, every: 7 } },
  // It takes room from a case that is already full, so it throws small pieces out as it comes in (measured: no more endings than without it).
  { name: 'BRAZO', text: 'Entra echando fuera lo pequeño', clears: 5, bars: [{ x1: 3.8, y1: 6, x2: 6.2, y2: 6, r: .3, spin: .8 }] },
  { name: 'BARRA MÓVIL', text: 'Va y viene sobre el suelo que arrastra', belt: { speed: 6, every: 10 }, bars: [{ x1: 4, y1: 6.6, x2: 6, y2: 6.6, r: .26, move: { x: 2.6, y: 0, every: 6 } }] },
]
