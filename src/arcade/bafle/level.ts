import type { EnemyKind, WeaponId } from './engine'

/**
 * OPERACIÓN BAFLE · the missions, written as data. x runs along the street in units (a person is about 1.7).
 * The rules live in engine.ts and the drawing in stage3d.ts.
 */
export type Mate = 'roncero' | 'leonidas' | 'bauldozer' | 'alpixel' | 'luismisil' | 'jokannon'
export type Gift = WeaponId | 'corazon' | 'bolas'
export interface Platform { x: number; w: number; y: number; look: 'toldo' | 'andamio' | 'balcon' | 'kiosco' | 'pasarela' }
export interface Spawn { at: number; kind: EnemyKind; x: number; y?: number }
export interface Captive { x: number; y: number; who: Mate; gift: Gift; line: string; /** Nobody on the chair, only a postcard. */ away?: boolean }
export type CrateKind = 'caja' | 'contenedor' | 'torno'
export interface Crate { x: number; y: number; kind: CrateKind; gift?: Gift }
/** The camera stops here until the whole wave is dancing. */
export interface Ambush { x: number; from: number; to: number; waves: { kind: EnemyKind; side: -1 | 1; y?: number }[][] }
/** Something that crosses the picture from the right while the hero is in the stretch: a trolley on the rails, or what hangs and sticks out of a tunnel. */
export type SweepKind = 'vagoneta' | 'senal' | 'tubo'
export interface SweepZone { from: number; to: number; kinds: readonly SweepKind[]; every: number }
export type BossKind = 'barredora' | 'tuneladora'
export type LevelId = 'calle' | 'metro'
export interface Level {
  id: LevelId; title: string; /** How many may attack at once. */ attackers: number
  name: string; brief: string; length: number
  holes: readonly (readonly [number, number])[]; platforms: readonly Platform[]; spawns: readonly Spawn[]
  captives: readonly Captive[]; crates: readonly Crate[]; ambushes: readonly Ambush[]; checkpoints: readonly number[]
  /** Below 0, there is no van. */ van: number; /** Bollards: the van goes no further. */ vanEnd: number; /** Neighbours emptying buckets from a window, in turns. */ buckets: readonly { x: number; phase: number }[]; /** Steam from the floor, in turns. */ vents: readonly { x: number; phase: number }[]; sweeps: readonly SweepZone[]; boss: { kind: BossKind; hp: number; x: number; from: number; to: number }
}

export const STREET: Level = {
  id: 'calle', title: 'LA CALLE', attackers: 2, name: 'LA CALLE DEL CLUB', brief: 'Son las siete y la comunidad se ha llevado los bafles', length: 146,
  holes: [[61, 63], [68.5, 70.8]],
  platforms: [
    { x: 21, w: 7, y: 2.3, look: 'toldo' }, { x: 35, w: 5, y: 2.4, look: 'balcon' }, { x: 41.5, w: 5, y: 2.4, look: 'balcon' },
    { x: 57, w: 9, y: 2.3, look: 'andamio' }, { x: 60, w: 6, y: 4.5, look: 'andamio' }, { x: 84, w: 6, y: 2.4, look: 'toldo' }, { x: 104, w: 6, y: 2.3, look: 'balcon' },
    { x: 122, w: 4, y: 2.4, look: 'andamio' }, { x: 128.5, w: 4, y: 2.4, look: 'andamio' },
  ],
  spawns: [
    { at: 11, kind: 'vecino', x: 13 }, { at: 14, kind: 'vecino', x: 17 }, { at: 19, kind: 'escoba', x: 22 },
    { at: 24, kind: 'vecino', x: 28 }, { at: 29, kind: 'dron', x: 34, y: 4.6 },
    { at: 34, kind: 'senora', x: 37.5, y: 2.4 }, { at: 38, kind: 'escoba', x: 43 },
    { at: 55, kind: 'presidente', x: 59 }, { at: 58, kind: 'senora', x: 63.5, y: 4.5 }, { at: 60, kind: 'vecino', x: 65 }, { at: 63, kind: 'dron', x: 68, y: 4.8 }, { at: 67, kind: 'presidente', x: 73 },
    { at: 78, kind: 'vecino', x: 82 }, { at: 80, kind: 'escoba', x: 85 }, { at: 84, kind: 'megafono', x: 90 },
    
    { at: 101, kind: 'vecino', x: 104 }, { at: 102, kind: 'senora', x: 108, y: 2.3 },
  ],
  captives: [
    { x: 25.5, y: 2.3, who: 'roncero', gift: 'corazon', line: 'Paz, hermano. Toma, una flor.' },
    { x: 53, y: 0, who: 'luismisil', gift: 'graves', line: 'Estoy en Tokio. Os dejo esto.', away: true },
    { x: 65, y: 4.5, who: 'bauldozer', gift: 'casete', line: 'Pasaba por aquí.' },
    { x: 101, y: 0, who: 'bauldozer', gift: 'laser', line: 'Sí, otra vez yo.' },
    { x: 115, y: 0, who: 'leonidas', gift: 'bolas', line: '¿Imposible? Dame dos.' },
  ],
  crates: [
    { x: 27, y: 0, kind: 'caja', gift: 'casete' }, { x: 34.5, y: 0, kind: 'contenedor' }, { x: 43, y: 0, kind: 'caja', gift: 'bolas' },
    { x: 59, y: 2.3, kind: 'caja', gift: 'laser' }, { x: 84, y: 0, kind: 'contenedor' }, { x: 98.5, y: 0, kind: 'contenedor', gift: 'corazon' }, { x: 109, y: 0, kind: 'caja', gift: 'graves' },
    { x: 117.5, y: 0, kind: 'caja', gift: 'corazon' },
  ],
  ambushes: [
    { x: 46, from: 36, to: 53.5, waves: [[{ kind: 'vecino', side: 1 }, { kind: 'escoba', side: -1 }, { kind: 'vecino', side: 1 }], [{ kind: 'presidente', side: 1 }, { kind: 'dron', side: -1, y: 4.6 }, { kind: 'escoba', side: 1 }]] },
    { x: 89, from: 80, to: 100.5, waves: [[{ kind: 'escoba', side: -1 }, { kind: 'escoba', side: 1 }], [{ kind: 'presidente', side: 1 }, { kind: 'vecino', side: 1 }, { kind: 'dron', side: -1, y: 4.6 }]] },
    { x: 108, from: 100, to: 116, waves: [[{ kind: 'escoba', side: -1 }, { kind: 'presidente', side: 1 }], [{ kind: 'vecino', side: 1 }, { kind: 'escoba', side: -1 }, { kind: 'vecino', side: 1 }]] },
  ],
  checkpoints: [2, 47, 74, 114],
  van: 76, vanEnd: 101, buckets: [{ x: 30, phase: 0 }, { x: 33, phase: 1.3 }], vents: [], sweeps: [], boss: { kind: 'barredora', hp: 190, x: 122, from: 117, to: 136 },
}

/** Stretches of the metro: hall, platform, the line itself, the roof of a moving train and the depot. x is where each ends. */
export const METRO_PARTS = { hall: 32, platform: 56, line: 79, train: 130 } as const
export const METRO: Level = {
  id: 'metro', title: 'EL METRO', attackers: 3, name: 'PRIMER METRO', brief: 'Los bafles van en el primer tren', length: 170,
  holes: [[42.5, 44.6], [79.4, 81], [96, 98], [117, 119.2], [129.2, 131.2]],
  platforms: [
    { x: 13, w: 5, y: 2.3, look: 'kiosco' }, { x: 35, w: 5, y: 2.3, look: 'kiosco' }, { x: 41, w: 6, y: 4.3, look: 'pasarela' },
    { x: 59, w: 4.5, y: 2.3, look: 'pasarela' }, { x: 66, w: 4.5, y: 2.3, look: 'pasarela' }, { x: 73, w: 4.5, y: 2.3, look: 'pasarela' }, { x: 63, w: 4, y: 4.5, look: 'pasarela' },
    { x: 146, w: 4, y: 2.4, look: 'pasarela' }, { x: 153, w: 4, y: 2.4, look: 'pasarela' },
  ],
  spawns: [
    { at: 8, kind: 'revisor', x: 14 }, { at: 13, kind: 'tardon', x: 22 }, { at: 15, kind: 'paloma', x: 23, y: 4.4 }, { at: 17, kind: 'revisor', x: 25 }, { at: 21, kind: 'obrero', x: 30 },
    { at: 34, kind: 'paloma', x: 40, y: 4.4 }, { at: 36, kind: 'tardon', x: 47 }, { at: 40, kind: 'revisor', x: 44, y: 4.3 },
    { at: 52, kind: 'megafono', x: 55.5 }, { at: 57, kind: 'obrero', x: 62 }, { at: 62, kind: 'tardon', x: 72 }, { at: 60, kind: 'paloma', x: 67, y: 4.8 }, { at: 64, kind: 'revisor', x: 69, y: 2.3 }, { at: 68, kind: 'obrero', x: 75.5, y: 2.3 }, { at: 71, kind: 'paloma', x: 78, y: 4.6 },
    { at: 82, kind: 'tardon', x: 91 }, { at: 84, kind: 'obrero', x: 93 }, { at: 86, kind: 'revisor', x: 94.8 }, { at: 91, kind: 'paloma', x: 98, y: 4.5 },
    { at: 117, kind: 'paloma', x: 124, y: 4.5 }, { at: 119, kind: 'obrero', x: 126 }, { at: 120, kind: 'revisor', x: 127.8 }, { at: 122, kind: 'tardon', x: 131.6 }, { at: 132, kind: 'revisor', x: 138 }, { at: 133, kind: 'tardon', x: 142 },
  ],
  captives: [
    { x: 15.5, y: 2.3, who: 'alpixel', gift: 'casete', line: 'Te vendo el billete de vuelta.' },
    { x: 45.3, y: 4.3, who: 'bauldozer', gift: 'corazon', line: 'También cojo el metro.' },
    { x: 65, y: 4.5, who: 'luismisil', gift: 'laser', line: 'Estoy en Lima. Cambio y corto.', away: true },
    { x: 121.5, y: 0, who: 'roncero', gift: 'graves', line: 'Qué viaje, hermano.' },
    { x: 136, y: 0, who: 'jokannon', gift: 'bolas', line: 'Tres estaciones aquí atado.' },
  ],
  crates: [
    { x: 10, y: 0, kind: 'torno' }, { x: 19.8, y: 0, kind: 'caja', gift: 'laser' }, { x: 28, y: 0, kind: 'torno' }, { x: 37.5, y: 0, kind: 'caja', gift: 'bolas' },
    { x: 54, y: 0, kind: 'caja', gift: 'graves' }, { x: 77, y: 0, kind: 'caja', gift: 'corazon' }, { x: 88, y: 0, kind: 'caja', gift: 'casete' }, { x: 134, y: 0, kind: 'caja', gift: 'corazon' }, { x: 139.5, y: 0, kind: 'caja', gift: 'laser' },
  ],
  ambushes: [
    { x: 50, from: 45, to: 57, waves: [[{ kind: 'tardon', side: 1 }, { kind: 'revisor', side: 1 }], [{ kind: 'obrero', side: 1 }, { kind: 'tardon', side: -1 }, { kind: 'paloma', side: 1, y: 4.5 }], [{ kind: 'revisor', side: -1 }, { kind: 'revisor', side: 1 }]] },
    { x: 104, from: 100.5, to: 113, waves: [[{ kind: 'paloma', side: 1, y: 4.5 }, { kind: 'tardon', side: -1 }], [{ kind: 'obrero', side: 1 }, { kind: 'revisor', side: -1 }], [{ kind: 'tardon', side: 1 }, { kind: 'paloma', side: -1, y: 4.5 }, { kind: 'revisor', side: 1 }]] },
  ],
  checkpoints: [2, 34, 57.5, 82.5, 120, 133],
  van: -99, vanEnd: 0, buckets: [], vents: [{ x: 22.4, phase: 0 }, { x: 24.6, phase: 1.4 }, { x: 48.5, phase: .6 }, { x: 137, phase: 1 }],
  sweeps: [{ from: 58, to: 78, kinds: ['vagoneta'], every: 5 }, { from: 83, to: 128, kinds: ['senal', 'tubo'], every: 4.2 }],
  boss: { kind: 'tuneladora', hp: 280, x: 146, from: 141, to: 160 },
}
export const LEVELS: readonly Level[] = [STREET, METRO]
