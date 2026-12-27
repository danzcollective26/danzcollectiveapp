import type { EnemyKind, WeaponId } from './engine'

/**
 * OPERACIÓN BAFLE · mission 1, written as data. x runs along the street in units (a person is about 1.7).
 * The rules live in engine.ts and the drawing in stage3d.ts.
 */
export type Mate = 'roncero' | 'leonidas' | 'bauldozer' | 'alpixel' | 'luismisil' | 'jokannon'
export type Gift = WeaponId | 'corazon' | 'bolas'
export interface Platform { x: number; w: number; y: number; look: 'toldo' | 'andamio' | 'balcon' | 'camion' }
export interface Spawn { at: number; kind: EnemyKind; x: number; y?: number }
export interface Captive { x: number; y: number; who: Mate; gift: Gift; line: string; /** Nobody on the chair, only a postcard. */ away?: boolean }
export interface Crate { x: number; y: number; kind: 'caja' | 'contenedor'; gift?: Gift }
/** The camera stops here until the whole wave is dancing. */
export interface Ambush { x: number; from: number; to: number; waves: { kind: EnemyKind; side: -1 | 1; y?: number }[][] }
export interface Level {
  name: string; brief: string; length: number
  holes: readonly (readonly [number, number])[]; platforms: readonly Platform[]; spawns: readonly Spawn[]
  captives: readonly Captive[]; crates: readonly Crate[]; ambushes: readonly Ambush[]; checkpoints: readonly number[]
  van: number; boss: { x: number; from: number; to: number }
}

export const STREET: Level = {
  name: 'LA CALLE DEL CLUB', brief: 'Son las siete y la comunidad se ha llevado los bafles', length: 146,
  holes: [[61, 63], [68.5, 70.8]],
  platforms: [
    { x: 21, w: 7, y: 2.3, look: 'toldo' }, { x: 35, w: 5, y: 2.4, look: 'balcon' }, { x: 41.5, w: 5, y: 2.4, look: 'balcon' },
    { x: 57, w: 9, y: 2.3, look: 'andamio' }, { x: 60, w: 6, y: 4.5, look: 'andamio' }, { x: 84, w: 6, y: 2.4, look: 'toldo' }, { x: 104, w: 6, y: 2.3, look: 'balcon' },
    { x: 122, w: 4, y: 2.4, look: 'andamio' }, { x: 128.5, w: 4, y: 2.4, look: 'andamio' },
  ],
  spawns: [
    { at: 11, kind: 'vecino', x: 13 }, { at: 14, kind: 'vecino', x: 17 }, { at: 19, kind: 'escoba', x: 22 },
    { at: 23, kind: 'vecino', x: 26 }, { at: 24, kind: 'vecino', x: 27.5 }, { at: 29, kind: 'dron', x: 33, y: 4.6 },
    { at: 34, kind: 'senora', x: 37.5, y: 2.4 }, { at: 35, kind: 'escoba', x: 39 }, { at: 40, kind: 'senora', x: 44, y: 2.4 }, { at: 41, kind: 'vecino', x: 45 },
    { at: 55, kind: 'presidente', x: 59 }, { at: 58, kind: 'senora', x: 63.5, y: 4.5 }, { at: 60, kind: 'vecino', x: 65 }, { at: 63, kind: 'dron', x: 68, y: 4.8 }, { at: 67, kind: 'presidente', x: 73 },
    { at: 78, kind: 'vecino', x: 82 }, { at: 78.5, kind: 'escoba', x: 83 }, { at: 79, kind: 'vecino', x: 84 }, { at: 82, kind: 'megafono', x: 88 }, { at: 83, kind: 'senora', x: 87, y: 2.4 },
    { at: 88, kind: 'dron', x: 93, y: 4.6 }, { at: 90, kind: 'presidente', x: 95 }, { at: 91, kind: 'escoba', x: 96 }, { at: 92, kind: 'escoba', x: 97.5 }, { at: 95, kind: 'megafono', x: 100 },
    { at: 101, kind: 'vecino', x: 105 }, { at: 102, kind: 'senora', x: 107, y: 2.3 }, { at: 103, kind: 'dron', x: 108, y: 4.8 }, { at: 106, kind: 'presidente', x: 111 }, { at: 107, kind: 'vecino', x: 112 },
  ],
  captives: [
    { x: 25.5, y: 2.3, who: 'roncero', gift: 'corazon', line: 'Paz, hermano. Toma, una flor.' },
    { x: 53, y: 0, who: 'luismisil', gift: 'graves', line: 'Estoy en Tokio. Os dejo esto.', away: true },
    { x: 65, y: 4.5, who: 'bauldozer', gift: 'casete', line: 'Pasaba por aquí.' },
    { x: 101, y: 0, who: 'bauldozer', gift: 'laser', line: 'Sí, otra vez yo.' },
    { x: 115, y: 0, who: 'leonidas', gift: 'bolas', line: '¿Imposible? Dame dos.' },
  ],
  crates: [
    { x: 18.5, y: 0, kind: 'caja', gift: 'casete' }, { x: 32, y: 0, kind: 'contenedor' }, { x: 43, y: 0, kind: 'caja', gift: 'bolas' },
    { x: 59, y: 2.3, kind: 'caja', gift: 'laser' }, { x: 86, y: 0, kind: 'contenedor' }, { x: 93, y: 0, kind: 'contenedor', gift: 'corazon' }, { x: 109, y: 0, kind: 'caja', gift: 'graves' },
    { x: 117.5, y: 0, kind: 'caja', gift: 'corazon' },
  ],
  ambushes: [
    { x: 46, from: 36, to: 53.5, waves: [[{ kind: 'vecino', side: 1 }, { kind: 'escoba', side: -1 }, { kind: 'vecino', side: 1 }], [{ kind: 'presidente', side: 1 }, { kind: 'dron', side: -1, y: 4.6 }, { kind: 'escoba', side: 1 }]] },
  ],
  checkpoints: [2, 47, 74, 114],
  van: 76, boss: { x: 122, from: 117, to: 136 },
}
