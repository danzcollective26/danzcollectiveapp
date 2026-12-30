import type { Bar, Twist } from './engine.ts'

/** CON OBSTÁCULOS: the normal case with something in the way. What is inside changes every CHANGE pieces, and after the last one it starts again. */
export type Obstacle = Twist & { name: string; text: string }
export const CHANGE = 15
/** Under every one there is room for a Yeppo, and beside every one for a BOMBO, the biggest piece you can be dealt: tests/maleta-obstacles.test.ts. */
const pin = (x: number, y: number, r = .32): Bar => ({ x1: x, y1: y, x2: x, y2: y, r })
export const OBSTACLES: readonly Obstacle[] = [
  { name: 'PIVOTES', text: 'Las piezas rebotan', clears: 2, bars: [pin(3.1, 7.1), pin(5, 9.9), pin(6.9, 7.1)] },
  { name: 'CINTA', text: 'El suelo arrastra y cambia de sentido', belt: { speed: 9, every: 8 } },
  { name: 'BALDAS', text: 'Las piezas ruedan hasta el hueco', clears: 2, bars: [{ x1: 0, y1: 9.5, x2: 3.4, y2: 8.6, r: .22 }, { x1: 10, y1: 6.9, x2: 6.6, y2: 6, r: .22 }] },
  { name: 'CURVAS', text: 'La maleta se inclina', tilt: { power: 16, every: 7 } },
  // It takes room from a case that is already full, so it throws small pieces out as it comes in (measured: no more endings than without it).
  { name: 'BRAZO', text: 'Entra echando fuera lo pequeño', clears: 5, bars: [{ x1: 3.8, y1: 7.5, x2: 6.2, y2: 7.5, r: .3, spin: .8 }] },
  { name: 'BARRA MÓVIL', text: 'Va y viene sobre el suelo que arrastra', clears: 3, belt: { speed: 6, every: 10 }, bars: [{ x1: 4, y1: 6.6, x2: 6, y2: 6.6, r: .26, move: { x: 2.6, y: 0, every: 6 } }] },
]
/** The second lap brings the same, faster and with company: what moves goes quicker and what stood still starts to move. */
const HARD: readonly (Partial<Obstacle> & { text: string })[] = [
  { text: 'Ahora se mueven', bars: [pin(3.1, 7.1), pin(5, 9.9), pin(6.9, 7.1)].map((b, i) => ({ ...b, move: { x: i % 2 ? 1.6 : 0, y: i % 2 ? 0 : .9, every: 5 + i * .6 } })) },
  { text: 'Más deprisa', belt: { speed: 13, every: 6 } },
  { text: 'Con el suelo en marcha', belt: { speed: 6, every: 9 } },
  { text: 'Más cerradas', tilt: { power: 21, every: 5.4 } },
  { text: 'Gira más y la maleta se inclina', bars: [{ x1: 3.8, y1: 7.5, x2: 6.2, y2: 7.5, r: .3, spin: 1.3 }], tilt: { power: 8, every: 8 } },
  { text: 'Dos a la vez', clears: 5, bars: [{ x1: 4, y1: 6.6, x2: 6, y2: 6.6, r: .26, move: { x: 2.6, y: 0, every: 5 } }, { x1: 4.3, y1: 9.8, x2: 5.7, y2: 9.8, r: .26, move: { x: -3, y: 0, every: 6 } }] },
]
/** Both laps, in the order they come. After the second one they start again. */
export const COURSE: readonly Obstacle[] = [...OBSTACLES, ...OBSTACLES.map((o, i) => ({ ...o, ...HARD[i], name: `${o.name} II` }))]
