/**
 * BUTANO · the three classic screens (the career's twelve live in career.ts). Logical pixels on a 360 × 564 stage, y grows downwards and a floor's y is
 * its walking surface. Each screen adds one idea of its own; everything else is shared.
 */
export const W = 360
export const H = 564

export type Floor = { id: number; x0: number; x1: number; y0: number; y1: number; roll: -1 | 0 | 1
  /** Conveyor: carries whoever stands on it, in pixels a second. */
  belt?: number
  /** Freshly mopped: slow to start and slower to stop. */
  wet?: boolean
  /** Chute: you can run up it, slowly, while it drags you back down. Cylinders love it. */
  chute?: boolean
}
export type Ladder = { id: number; x: number; lower: number; upper: number; broken?: boolean }
/** Awning (toldo) or old mattress: bounces you to the floor above. Gives way after a few uses. */
export type Bouncer = { id: number; x: number; w: number; floor: number; lift: number; uses: number }
/** What a moving platform is: a clothes line (default), a film reel that turns, a printed slab that comes and goes, a loose plank, an equaliser bar, a cloud or a crane hook. */
export type MoverKind = 'cuerda' | 'bobina' | 'impresa' | 'tabla' | 'barra' | 'nube' | 'gancho'
export type Mover = { kind?: MoverKind; id: number; x: number; y: number; w: number; ax: number; ay: number; period: number; phase: number }
export type Pot = { id: number; x: number; floor: number; lift: number }
export type Walker = { kind: 'paloma' | 'gato'; floor: number; x0: number; x1: number; fromLoop?: number }
export type ItemKind = 'movil' | 'cartera' | 'gafas' | 'llave' | 'vinilo' | 'cable' | 'factura' | 'pizza' | 'pase' | 'mechero' | 'casete' | 'cafe' | 'copa' | 'pasaporte'
export type Item = { id: number; kind: ItemKind; x: number; floor: number; lift: number }
/** Club laser standing on a floor: on for 40 % of its period, and it blinks before it fires. */
export type Beam = { /** Jaws bite; a camera does not hurt, it charges. */ kind?: 'boca' | 'camara'; id: number; floor: number; x: number; period: number; phase: number }
/** Doors in pairs: go in through one and come out of the other. */
export type Door = { id: number; x: number; floor: number; to: number; ink: string }
export type Look = 'nube' | 'fachada' | 'patio' | 'azotea' | 'estudio' | 'club'
export type FriendId = 'mike' | 'juanfran' | 'roncero' | 'alpi' | 'jokano' | 'taro' | 'mono' | 'leon' | 'tomy' | 'bau' | 'cosa' | 'yeppo'
export type Level = {
  id: string; look: Look; number: number; name: string; brief: string
  floors: Floor[]; ladders: Ladder[]; bouncers: Bouncer[]; movers: Mover[]; pots: Pot[]; walkers: Walker[]; items: Item[]
  fountain: { x: number; floor: number }
  start: { x: number; floor: number }
  boss: { kind: 'butanero' | 'vecina' | 'tecnico' | 'mike' | 'paloma'; x: number; floor: number; spots: number[]; throws: 'rueda' | 'zapatilla' | 'loca'; every: number }
  goal: { x: number; floor: number; needsKeys: boolean }
  /** Tiny painted notices, in board pixels (180 × 282). */
  signs?: { x: number; y: number; text: string; ink?: string }[]
  beams?: Beam[]
  doors?: Door[]
  /** Gravity, 1 by default. */
  float?: number
  /** The whole building rocks: how hard it pushes, in pixels a second, and how often. */
  sway?: { push: number; period: number }
  /** Added to the vuelta when working out how fast everything goes. */
  heat?: number
  /** Beats of peace before the first throw, 3 by default: for levels that teach something at the start. */
  calm?: number
  /** Lights out until every `llave` or `cable` has been picked up. */
  dark?: boolean
  /** Lights out for the whole level, whatever you pick up. */
  night?: boolean
  /** Most hearts you may carry, for the days when it is not three. */
  lives?: number
  /** A second pair of hands: takes every other throw. */
  helper?: { x: number; floor: number }
  /** Bau is everywhere: where he is standing this time, glass in hand, minding his own business. */
  bau?: { x: number; floor: number }
  /** His own level has him everywhere at once. */
  crowd?: { x: number; floor: number }[]
  /** The last one: with the keys in hand, the pigeon comes down to the roof and wants to be stepped on three times. */
  duel?: true
  /** Who is waiting at the door in the career, and on which side of it. */
  friend?: { id: FriendId; side: -1 | 1 }
}

/** How wide a sign comes out, in board pixels: three a letter, a little more for the wide ones. */
export const signWidth = (text: string) => [...text].reduce((n, c) => n + (c === 'N' ? 5 : c === 'M' || c === 'W' ? 6 : 4), 3)
export const flat = (id: number, x0: number, x1: number, y: number): Floor => ({ id, x0, x1, y0: y, y1: y, roll: 0 })

/** 1 · LA FACHADA. Crooked ledges: whatever is dropped at the top zig-zags all the way down. Idea: awnings. */
export const FACHADA: Level = {
  id: 'fachada', look: 'fachada', number: 1, name: 'LA FACHADA', brief: 'SUBE HASTA LA VENTANA ABIERTA',
  floors: [
    { id: 0, x0: 0, x1: 360, y0: 540, y1: 534, roll: -1 },
    { id: 1, x0: 0, x1: 322, y0: 450, y1: 458, roll: 1 },
    { id: 2, x0: 38, x1: 360, y0: 374, y1: 366, roll: -1 },
    { id: 3, x0: 0, x1: 322, y0: 282, y1: 290, roll: 1 },
    { id: 4, x0: 38, x1: 360, y0: 206, y1: 198, roll: -1 },
    { id: 5, x0: 0, x1: 306, y0: 116, y1: 123, roll: 1 },
  ],
  ladders: [
    { id: 0, x: 292, lower: 0, upper: 1 },
    { id: 1, x: 64, lower: 1, upper: 2 },
    { id: 2, x: 292, lower: 2, upper: 3 },
    { id: 3, x: 64, lower: 3, upper: 4 },
    { id: 4, x: 272, lower: 4, upper: 5 },
    { id: 5, x: 196, lower: 1, upper: 2, broken: true },
    { id: 6, x: 128, lower: 3, upper: 4, broken: true },
  ],
  bouncers: [{ id: 0, x: 142, w: 58, floor: 0, lift: 30, uses: 2 }, { id: 1, x: 214, w: 54, floor: 2, lift: 30, uses: 2 }],
  movers: [],
  pots: [{ id: 0, x: 176, floor: 3, lift: 62 }],
  walkers: [{ kind: 'paloma', floor: 2, x0: 96, x1: 186 }, { kind: 'paloma', floor: 4, x0: 150, x1: 240, fromLoop: 1 }],
  items: [{ id: 0, kind: 'movil', x: 312, floor: 1, lift: 16 }, { id: 1, kind: 'gafas', x: 14, floor: 3, lift: 16 }, { id: 2, kind: 'cartera', x: 346, floor: 4, lift: 16 }],
  fountain: { x: 342, floor: 2 },
  start: { x: 52, floor: 0 },
  boss: { kind: 'butanero', x: 30, floor: 5, spots: [30], throws: 'rueda', every: 4 },
  goal: { x: 146, floor: 5, needsKeys: false },
  signs: [{ x: 48, y: 212, text: 'SE ALQUILA' }, { x: 98, y: 254, text: 'NO BUTANO' }],
}

/** 2 · EL PATIO DE LUCES. Ledges on both walls and laundry in between. Idea: moving clothes lines. */
export const PATIO: Level = {
  id: 'patio', look: 'patio', number: 2, name: 'EL PATIO', brief: 'CRUZA POR LOS TENDEDEROS',
  floors: [
    flat(0, 0, 360, 540),
    flat(1, 0, 108, 456), flat(2, 252, 360, 456),
    flat(3, 0, 108, 372), flat(4, 146, 214, 372), flat(5, 252, 360, 372),
    flat(6, 0, 108, 288), flat(7, 252, 360, 288),
    flat(8, 0, 108, 204), flat(9, 252, 360, 204),
    flat(10, 0, 360, 120),
  ],
  ladders: [
    { id: 0, x: 322, lower: 0, upper: 2 },
    { id: 1, x: 36, lower: 1, upper: 3 },
    { id: 2, x: 322, lower: 5, upper: 7 },
    { id: 3, x: 36, lower: 6, upper: 8 },
    { id: 4, x: 322, lower: 9, upper: 10 },
  ],
  bouncers: [{ id: 0, x: 180, w: 56, floor: 0, lift: 28, uses: 3 }],
  movers: [
    { id: 0, x: 180, y: 456, w: 60, ax: 40, ay: 0, period: 5.2, phase: 0 },
    { id: 1, x: 180, y: 288, w: 54, ax: 43, ay: 0, period: 4.2, phase: 1.6 },
    { id: 2, x: 180, y: 204, w: 74, ax: 0, ay: 34, period: 4.6, phase: 0 },
  ],
  pots: [{ id: 0, x: 78, floor: 3, lift: 60 }, { id: 1, x: 282, floor: 7, lift: 60 }],
  walkers: [{ kind: 'gato', floor: 5, x0: 266, x1: 348 }, { kind: 'paloma', floor: 10, x0: 130, x1: 250 }, { kind: 'gato', floor: 8, x0: 56, x1: 96, fromLoop: 2 }],
  items: [{ id: 0, kind: 'cartera', x: 12, floor: 1, lift: 16 }, { id: 1, kind: 'gafas', x: 180, floor: 4, lift: 58 }, { id: 2, kind: 'movil', x: 348, floor: 9, lift: 16 }],
  fountain: { x: 14, floor: 6 },
  start: { x: 44, floor: 0 },
  boss: { kind: 'vecina', x: 180, floor: 10, spots: [96, 180, 264], throws: 'zapatilla', every: 5 },
  goal: { x: 46, floor: 10, needsKeys: false },
  signs: [{ x: 68, y: 217, text: 'SILENCIO' }, { x: 108, y: 256, text: 'NO TENDER' }],
}

/** 3 · LA AZOTEA. Two ways up and a locked door. Idea: the four keys are scattered on both sides. */
export const AZOTEA: Level = {
  id: 'azotea', look: 'azotea', number: 3, name: 'LA AZOTEA', brief: 'COGE LAS 4 LLAVES Y ABRE LA PUERTA',
  floors: [
    flat(0, 0, 360, 540),
    // The side terraces send whatever lands on them back towards the middle.
    { ...flat(1, 0, 160, 456), roll: 1 }, { ...flat(2, 200, 360, 456), roll: -1 },
    flat(3, 40, 320, 372),
    { ...flat(4, 0, 138, 288), roll: 1 }, { ...flat(5, 222, 360, 288), roll: -1 },
    flat(6, 40, 320, 204),
    flat(7, 84, 276, 120),
  ],
  ladders: [
    { id: 0, x: 40, lower: 0, upper: 1 }, { id: 1, x: 320, lower: 0, upper: 2 },
    { id: 2, x: 92, lower: 1, upper: 3 }, { id: 3, x: 268, lower: 2, upper: 3 },
    { id: 4, x: 60, lower: 3, upper: 4 }, { id: 5, x: 300, lower: 3, upper: 5 },
    { id: 6, x: 108, lower: 4, upper: 6 }, { id: 7, x: 252, lower: 5, upper: 6 },
    { id: 8, x: 180, lower: 6, upper: 7 },
  ],
  bouncers: [{ id: 0, x: 180, w: 58, floor: 0, lift: 13, uses: 3 }, { id: 1, x: 180, w: 54, floor: 3, lift: 13, uses: 3 }],
  movers: [{ id: 0, x: 180, y: 288, w: 50, ax: 14, ay: 0, period: 3.8, phase: 0 }],
  pots: [],
  walkers: [{ kind: 'paloma', floor: 3, x0: 110, x1: 160 }, { kind: 'paloma', floor: 6, x0: 200, x1: 300 }, { kind: 'paloma', floor: 2, x0: 214, x1: 300, fromLoop: 1 }],
  items: [{ id: 0, kind: 'llave', x: 12, floor: 1, lift: 16 }, { id: 1, kind: 'llave', x: 348, floor: 2, lift: 16 }, { id: 2, kind: 'llave', x: 12, floor: 4, lift: 16 }, { id: 3, kind: 'llave', x: 348, floor: 5, lift: 16 }],
  fountain: { x: 56, floor: 6 },
  start: { x: 180, floor: 0 },
  boss: { kind: 'butanero', x: 112, floor: 7, spots: [112], throws: 'loca', every: 4 },
  goal: { x: 246, floor: 7, needsKeys: true },
  signs: [{ x: 42, y: 238, text: 'NO SUBIR' }],
}

export const ROUTE: Level[] = [FACHADA, PATIO, AZOTEA]
