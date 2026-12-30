import type { EnemyKind, WeaponId } from './engine'

/**
 * OPERACIÓN BAFLE · the missions, written as data. x runs along the street in units (a person is about 1.7).
 * The rules live in engine.ts and the drawing in stage3d.ts.
 */
export type Mate = 'roncero' | 'leonidas' | 'bauldozer' | 'alpixel' | 'luismisil' | 'jokannon'
export type Gift = WeaponId | 'corazon' | 'bolas'
export interface Platform { x: number; w: number; y: number; look: 'toldo' | 'andamio' | 'balcon' | 'kiosco' | 'pasarela' | 'furgon' | 'conducto' | 'estante' | 'mesa' | 'caseta' | 'deposito' | 'tendedero' | 'colchon'; /** Throws whoever lands on it back up. */ spring?: true }
export interface Spawn { at: number; kind: EnemyKind; x: number; y?: number; /** Bursts out of a door when you are next to it. */ door?: true; /** Catches you up from behind when you go past x. */ back?: true }
/** A gold record. `shut`: inside a loudspeaker on the wall, which has to be shot open. */
export interface Secret { x: number; y: number; shut?: true }
/** The seal each mission has of its own; the other two, the records and the conga, are for all. */
export type SealId = 'discos' | 'conga' | 'furgo' | 'bate' | 'drop' | 'limpio'
export interface Captive { x: number; y: number; who: Mate; gift: Gift; line: string; /** Nobody on the chair, only a postcard. */ away?: boolean }
export type CrateKind = 'caja' | 'contenedor' | 'torno'
export interface Crate { x: number; y: number; kind: CrateKind; gift?: Gift }
/** The camera stops here until the whole wave is dancing. */
export type AmbushRule = 'cubos' | 'frenazo' | 'coches' | 'olas'
export interface Ambush { title: string; line: string; /** What only happens in this one. */ rule?: AmbushRule; x: number; from: number; to: number; waves: { kind: EnemyKind; side: -1 | 1; y?: number }[][] }
/** Something that crosses the picture from the right while the hero is in the stretch: a trolley on the rails, or what hangs and sticks out of a tunnel. */
export type SweepKind = 'vagoneta' | 'senal' | 'tubo' | 'coche' | 'carrito' | 'sabana' | 'ola'
export interface SweepZone { from: number; to: number; kinds: readonly SweepKind[]; every: number }
export type BossKind = 'barredora' | 'tuneladora' | 'fotocopiadora' | 'helicoptero'
export type LevelId = 'calle' | 'metro' | 'garaje' | 'azotea'
/** Gusts that push whoever is on their feet; crouching holds the ground. */
export interface WindZone { from: number; to: number; push: number; every: number; /** What brings the air: nothing, or a train the other way. */ train?: true }
export interface Level {
  id: LevelId; title: string; /** How many may attack at once. */ attackers: number
  name: string; brief: string; length: number
  holes: readonly (readonly [number, number])[]; platforms: readonly Platform[]; spawns: readonly Spawn[]
  captives: readonly Captive[]; crates: readonly Crate[]; ambushes: readonly Ambush[]; checkpoints: readonly number[]
  /** Below 0, there is no van. */ van: number; /** Bollards: the van goes no further. */ vanEnd: number; /** Neighbours emptying buckets from a window, in turns. */ buckets: readonly { x: number; phase: number }[]; /** Steam from the floor, in turns. */ vents: readonly { x: number; phase: number }[]; sweeps: readonly SweepZone[]; /** Oil or water: the feet take a while to answer. */ slicks?: readonly (readonly [number, number])[]; winds?: readonly WindZone[]
  secrets: readonly Secret[]; seal: SealId; /** Car park barriers at head height, in turns. */ gates?: readonly { x: number; phase: number }[]; /** Water up to the ankles: slower on foot. */ flood?: readonly [number, number]; /** Where the lights go out now and then. */ blackout?: readonly [number, number]
  /** Told after the medal: where the loudspeakers have gone. */ outro: string; /** Banners of the boss, and what it says when it falls. */ bossOut: string; bossTitle: string; bossName: string; bossTip: string; boss: { kind: BossKind; hp: number; /** What falls at two thirds and at one third of its energy. */ gifts: readonly [Gift, Gift]; x: number; from: number; to: number }
}

export const STREET: Level = {
  id: 'calle', title: 'LA CALLE', attackers: 2, name: 'LA CALLE DEL CLUB', brief: 'Se han llevado los bafles. Y a medio colectivo', length: 146,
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
    
    { at: 31, kind: 'escoba', x: 31, back: true }, { at: 82, kind: 'vecino', x: 82, back: true }, { at: 104, kind: 'escoba', x: 104, back: true },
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
    { x: 27, y: 0, kind: 'caja', gift: 'casete' }, { x: 34.5, y: 0, kind: 'contenedor', gift: 'confeti' }, { x: 43, y: 0, kind: 'caja', gift: 'bolas' },
    { x: 59, y: 2.3, kind: 'caja', gift: 'laser' }, { x: 72.5, y: 0, kind: 'caja', gift: 'vinilo' }, { x: 84, y: 0, kind: 'contenedor' }, { x: 98.5, y: 0, kind: 'contenedor', gift: 'corazon' }, { x: 109, y: 0, kind: 'caja', gift: 'graves' },
    { x: 114.6, y: 0, kind: 'caja', gift: 'cohete' }, { x: 116.1, y: 0, kind: 'caja', gift: 'corazon' },
  ],
  ambushes: [
    { title: '¡JUNTA DE VECINOS!', line: 'Punto uno: tú', x: 46, from: 36, to: 53.5, waves: [[{ kind: 'vecino', side: 1 }, { kind: 'escoba', side: -1 }, { kind: 'vecino', side: 1 }], [{ kind: 'presidente', side: 1 }, { kind: 'dron', side: -1, y: 4.6 }, { kind: 'escoba', side: 1 }]] },
    { title: '¡SEGUNDA CONVOCATORIA!', line: 'Ya hay quórum', x: 89, from: 80, to: 100.5, waves: [[{ kind: 'escoba', side: -1 }, { kind: 'escoba', side: 1 }, { kind: 'vecino', side: 1 }], [{ kind: 'presidente', side: 1 }, { kind: 'vecino', side: 1 }, { kind: 'dron', side: -1, y: 4.6 }]] },
    { title: '¡RUEGOS Y PREGUNTAS!', line: 'Caen cubos: sal de la marca', rule: 'cubos', x: 108, from: 100, to: 116, waves: [[{ kind: 'escoba', side: -1 }, { kind: 'presidente', side: 1 }, { kind: 'vecino', side: -1 }], [{ kind: 'vecino', side: 1 }, { kind: 'escoba', side: -1 }, { kind: 'vecino', side: 1 }], [{ kind: 'presidente', side: -1 }, { kind: 'escoba', side: 1 }, { kind: 'vecino', side: 1 }], [{ kind: 'escoba', side: 1 }, { kind: 'dron', side: 1, y: 4.6 }, { kind: 'escoba', side: -1 }]] },
  ],
  checkpoints: [2, 47, 74, 114],
  secrets: [{ x: 44, y: 5.6 }, { x: 62.4, y: 7.7 }, { x: 94, y: 4.4, shut: true }], seal: 'furgo',
  van: 76, vanEnd: 101, buckets: [{ x: 30, phase: 0 }, { x: 33, phase: 1.3 }], vents: [], sweeps: [],
  outro: 'La barredora iba vacía. Los bafles van en metro.', bossTitle: 'LIMPIEZA MUNICIPAL', bossName: 'LA BARREDORA', bossTip: 'Agua: agáchate o salta. Si embiste, atrás del todo', bossOut: 'PUES LIMPIA TÚ',
  boss: { kind: 'barredora', hp: 130, gifts: ['graves', 'laser'], x: 122, from: 117, to: 136 },
}

/** Stretches of the metro: hall, platform, the line itself, the roof of a moving train and the depot. x is where each ends. */
export const METRO_PARTS = { hall: 32, platform: 56, line: 79, train: 130 } as const
export const METRO: Level = {
  id: 'metro', title: 'EL METRO', attackers: 2, name: 'PRIMER METRO', brief: 'Los bafles van en el primer tren. Sin billete', length: 170,
  holes: [[42.5, 44.6], [79.4, 81], [96, 98], [117, 119.2], [129.2, 131.2]],
  platforms: [
    { x: 13, w: 5, y: 2.3, look: 'kiosco' }, { x: 35, w: 5, y: 2.3, look: 'kiosco' }, { x: 41, w: 6, y: 4.3, look: 'pasarela' },
    { x: 59, w: 4.5, y: 2.3, look: 'pasarela' }, { x: 66, w: 4.5, y: 2.3, look: 'pasarela' }, { x: 73, w: 4.5, y: 2.3, look: 'pasarela' }, { x: 63, w: 4, y: 4.5, look: 'pasarela' },
    { x: 146, w: 4, y: 2.4, look: 'pasarela' }, { x: 153, w: 4, y: 2.4, look: 'pasarela' },
  ],
  spawns: [
    { at: 8, kind: 'revisor', x: 14 }, { at: 13, kind: 'tardon', x: 22 }, { at: 27, kind: 'paloma', x: 34, y: 4.4 }, { at: 17, kind: 'revisor', x: 25 }, { at: 21, kind: 'obrero', x: 30 },
    { at: 34, kind: 'paloma', x: 40, y: 4.4 }, { at: 36, kind: 'tardon', x: 47 }, { at: 40, kind: 'revisor', x: 44, y: 4.3 },
    { at: 52, kind: 'megafono', x: 55.5 }, { at: 57, kind: 'obrero', x: 62 }, { at: 62, kind: 'tardon', x: 72 }, { at: 60, kind: 'paloma', x: 67, y: 4.8 }, { at: 64, kind: 'revisor', x: 69, y: 2.3 }, { at: 68, kind: 'obrero', x: 75.5, y: 2.3 }, { at: 71, kind: 'paloma', x: 78, y: 4.6 },
    { at: 86, kind: 'tardon', x: 95 }, { at: 84, kind: 'obrero', x: 93 }, { at: 86, kind: 'revisor', x: 94.8 }, { at: 91, kind: 'paloma', x: 98, y: 4.5 },
    { at: 117, kind: 'paloma', x: 124, y: 4.5 }, { at: 119, kind: 'obrero', x: 126 }, { at: 120, kind: 'revisor', x: 127.8 }, { at: 122, kind: 'tardon', x: 131.6 }, { at: 30, kind: 'revisor', x: 30, back: true }, { at: 70, kind: 'tardon', x: 70, back: true }, { at: 90, kind: 'tardon', x: 90, back: true }, { at: 98, kind: 'revisor', x: 105 }, { at: 132, kind: 'revisor', x: 138 }, { at: 133, kind: 'tardon', x: 142 },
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
    { x: 54, y: 0, kind: 'caja', gift: 'humo' }, { x: 77, y: 0, kind: 'caja', gift: 'corazon' }, { x: 88, y: 0, kind: 'caja', gift: 'vinilo' }, { x: 134, y: 0, kind: 'caja', gift: 'corazon' }, { x: 139.5, y: 0, kind: 'caja', gift: 'cohete' },
  ],
  ambushes: [
    { title: '¡CONTROL DE BILLETES!', line: 'El bafle paga aparte', x: 50, from: 45, to: 57, waves: [[{ kind: 'tardon', side: 1 }, { kind: 'revisor', side: 1 }, { kind: 'paloma', side: -1, y: 4.5 }], [{ kind: 'obrero', side: 1 }, { kind: 'tardon', side: -1 }, { kind: 'paloma', side: 1, y: 4.5 }], [{ kind: 'revisor', side: -1 }, { kind: 'revisor', side: 1 }, { kind: 'tardon', side: 1 }, { kind: 'obrero', side: -1 }]] },
    { title: '¡TREN COMPLETO!', line: 'El tren frena: agáchate', rule: 'frenazo', x: 104, from: 100.5, to: 113, waves: [[{ kind: 'paloma', side: 1, y: 4.5 }, { kind: 'tardon', side: -1 }, { kind: 'tardon', side: 1 }], [{ kind: 'obrero', side: 1 }, { kind: 'revisor', side: -1 }, { kind: 'tardon', side: 1 }], [{ kind: 'tardon', side: 1 }, { kind: 'paloma', side: -1, y: 4.5 }, { kind: 'revisor', side: 1 }, { kind: 'obrero', side: -1 }]] },
  ],
  checkpoints: [2, 34, 57.5, 82.5, 120, 133],
  van: -99, vanEnd: 0, buckets: [], vents: [{ x: 22.4, phase: 0 }, { x: 48.5, phase: .6 }, { x: 137, phase: 1 }],
  secrets: [{ x: 44.6, y: 7.5 }, { x: 97, y: 2.9 }, { x: 71.6, y: 4.6, shut: true }], seal: 'bate', winds: [{ from: 83, to: 93, push: -2, every: 5.4, train: true }],
  sweeps: [{ from: 58, to: 78, kinds: ['vagoneta'], every: 6.5 }, { from: 83, to: 128, kinds: ['senal', 'tubo'], every: 4.2 }],
  outro: 'Final de línea: el garaje de la comunidad.', bossOut: 'FIN DE TRAYECTO', bossTitle: 'LA TUNELADORA', bossName: 'LA TUNELADORA', bossTip: 'Si el suelo avisa, súbete o salta',
  boss: { kind: 'tuneladora', hp: 144, gifts: ['cohete', 'vinilo'], x: 146, from: 141, to: 160 },
}

/** Floors of the car park: each one has a colour, like in every car park, and none helps to find the car. x is where each ends. */
export const GARAGE_PARTS = { one: 36, two: 73, store: 104, three: 142 } as const
export const GARAGE: Level = {
  id: 'garaje', title: 'EL GARAJE', attackers: 4, name: 'LA JUNTA', brief: 'Junta en el sótano. Único punto: tus bafles', length: 180,
  holes: [[46, 48], [89, 90.9], [113, 115.3], [123, 125.2]],
  platforms: [
    { x: 15, w: 4.8, y: 2.1, look: 'furgon' }, { x: 25, w: 4.8, y: 2.1, look: 'furgon' }, { x: 28.5, w: 6, y: 4.3, look: 'conducto' }, { x: 40, w: 4.8, y: 2.1, look: 'furgon' },
    { x: 53, w: 4.8, y: 2.1, look: 'furgon' }, { x: 57, w: 6.5, y: 4.3, look: 'conducto' }, { x: 63.5, w: 4.8, y: 2.1, look: 'furgon' },
    { x: 77, w: 5, y: 2.3, look: 'estante' }, { x: 80, w: 6, y: 4.5, look: 'conducto' }, { x: 93, w: 5, y: 2.3, look: 'estante' }, { x: 111.5, w: 5.5, y: 2.3, look: 'estante' }, { x: 121.5, w: 5.2, y: 2.3, look: 'estante' },
    { x: 154, w: 4, y: 2.3, look: 'mesa' }, { x: 159.5, w: 4, y: 2.3, look: 'mesa' },
  ],
  spawns: [
    { at: 8, kind: 'portero', x: 14 }, { at: 12, kind: 'robot', x: 20 }, { at: 14, kind: 'vecino', x: 17.5, y: 2.1 }, { at: 20, kind: 'robot', x: 28 }, { at: 24, kind: 'portero', x: 31, y: 4.3 }, { at: 27, kind: 'escoba', x: 35 },
    { at: 22, kind: 'escoba', x: 22, back: true }, { at: 68, kind: 'robot', x: 68, back: true }, { at: 100.5, kind: 'escoba', x: 98, back: true }, { at: 138, kind: 'portero', x: 138, back: true },
    { at: 38, kind: 'abogada', x: 42.5, y: 2.1 }, { at: 41, kind: 'robot', x: 45 }, { at: 47, kind: 'portero', x: 53 },
    { at: 60, kind: 'abogada', x: 66, y: 2.1 }, { at: 64, kind: 'portero', x: 71 }, { at: 73, kind: 'robot', x: 79 }, { at: 75, kind: 'abogada', x: 83, y: 4.5 }, { at: 78, kind: 'presidente', x: 86 }, { at: 80, kind: 'vecino', x: 84.7, door: true }, { at: 90, kind: 'escoba', x: 94.6, door: true }, { at: 86, kind: 'portero', x: 95, y: 2.3 }, { at: 90, kind: 'robot', x: 97 },
    { at: 112, kind: 'abogada', x: 119 }, { at: 116, kind: 'robot', x: 121 }, { at: 119, kind: 'portero', x: 124, y: 2.3 }, { at: 124, kind: 'presidente', x: 131 }, { at: 128, kind: 'abogada', x: 135 }, { at: 132, kind: 'robot', x: 139 }, { at: 134, kind: 'robot', x: 141 },
  ],
  captives: [
    { x: 32.5, y: 4.3, who: 'jokannon', gift: 'humo', line: 'Llevo en doble fila desde el martes.' },
    { x: 61, y: 4.3, who: 'bauldozer', gift: 'corazon', line: 'Aquí abajo también estaba.' },
    { x: 84.3, y: 4.5, who: 'alpixel', gift: 'cohete', line: 'Te alquilo la plaza. Precio de amigo.' },
    { x: 101, y: 0, who: 'leonidas', gift: 'vinilo', line: 'Mover el edificio dos metros. Fácil.' },
    { x: 137, y: 0, who: 'luismisil', gift: 'bolas', line: 'Estoy en Tánger. Voto por correo.', away: true },
  ],
  crates: [
    { x: 11, y: 0, kind: 'caja', gift: 'confeti' }, { x: 22.5, y: 0, kind: 'contenedor' }, { x: 38, y: 0, kind: 'caja', gift: 'cohete' }, { x: 51, y: 0, kind: 'caja', gift: 'corazon' }, { x: 69.5, y: 0, kind: 'caja', gift: 'graves' },
    { x: 75.5, y: 0, kind: 'caja', gift: 'humo' }, { x: 92, y: 0, kind: 'contenedor', gift: 'bolas' }, { x: 110, y: 0, kind: 'caja', gift: 'laser' }, { x: 127.5, y: 0, kind: 'caja', gift: 'confeti' }, { x: 144.5, y: 0, kind: 'caja', gift: 'corazon' }, { x: 148, y: 0, kind: 'caja', gift: 'vinilo' },
  ],
  ambushes: [
    { title: '¡DERRAMA!', line: 'Tocas a doce mil', x: 58, from: 52, to: 64, waves: [[{ kind: 'robot', side: 1 }, { kind: 'robot', side: -1 }, { kind: 'escoba', side: 1 }], [{ kind: 'portero', side: 1 }, { kind: 'abogada', side: 1 }, { kind: 'vecino', side: -1 }], [{ kind: 'presidente', side: 1 }, { kind: 'robot', side: -1 }, { kind: 'escoba', side: 1 }, { kind: 'abogada', side: -1 }]] },
    { title: '¡OTRA DERRAMA!', line: 'Pasan coches: salta', rule: 'coches', x: 104, from: 99, to: 111, waves: [[{ kind: 'portero', side: 1 }, { kind: 'portero', side: -1 }, { kind: 'vecino', side: 1 }], [{ kind: 'robot', side: 1 }, { kind: 'robot', side: 1 }, { kind: 'abogada', side: -1 }], [{ kind: 'presidente', side: 1 }, { kind: 'escoba', side: -1 }, { kind: 'robot', side: 1 }, { kind: 'portero', side: -1 }], [{ kind: 'robot', side: -1 }, { kind: 'abogada', side: 1 }, { kind: 'vecino', side: 1 }]] },
  ],
  checkpoints: [2, 35, 66, 92, 126, 146],
  van: -99, vanEnd: 0, buckets: [], vents: [], sweeps: [{ from: 126, to: 142, kinds: ['carrito', 'coche'], every: 4.4 }],
  secrets: [{ x: 31, y: 7.4 }, { x: 114.2, y: 2.9 }, { x: 70.6, y: 4.6, shut: true }], seal: 'drop', gates: [{ x: 13, phase: 0 }, { x: 31.6, phase: 1.7 }], blackout: [GARAGE_PARTS.one, GARAGE_PARTS.two], flood: [GARAGE_PARTS.store, GARAGE_PARTS.three],
  outro: 'Consta en acta: están en la azotea.', bossOut: 'SIN TÓNER', bossTitle: 'LA FOTOCOPIADORA', bossName: 'LA FOTOCOPIADORA', bossTip: 'Salta la luz. Si te subes, te busca arriba',
  boss: { kind: 'fotocopiadora', hp: 260, gifts: ['laser', 'graves'], x: 154, from: 149, to: 169 },
}
/** The rooftops: flats, clothes lines, the pool nobody may use, the aerials and the helipad nobody voted for. */
export const ROOF_PARTS = { flats: 38, lines: 70, pool: 105, aerials: 142 } as const
export const ROOF: Level = {
  id: 'azotea', title: 'LA AZOTEA', attackers: 4, name: 'ÚLTIMO PISO', brief: 'Los han subido al ático. Sin ascensor', length: 186,
  holes: [[22, 24.2], [38, 40.4], [56, 58.4], [70, 72.4], [92, 94.4], [105, 107.4], [119, 121.4], [134, 136.4]],
  platforms: [
    { x: 9, w: 4, y: 2.3, look: 'caseta' }, { x: 27, w: 4.5, y: 2.3, look: 'caseta' }, { x: 32, w: 4, y: 4.5, look: 'deposito' },
    { x: 43, w: 2.4, y: .8, look: 'colchon', spring: true }, { x: 46, w: 5.5, y: 4.9, look: 'deposito' }, { x: 47, w: 5.5, y: 2.3, look: 'tendedero' }, { x: 60, w: 6, y: 2.3, look: 'tendedero' },
    { x: 75, w: 4, y: 2.3, look: 'caseta' }, { x: 85.5, w: 2.4, y: .8, look: 'colchon', spring: true }, { x: 88, w: 3.6, y: 4.9, look: 'deposito' }, { x: 98, w: 4.5, y: 2.3, look: 'caseta' },
    { x: 110, w: 5, y: 2.3, look: 'tendedero' }, { x: 124, w: 4, y: 2.3, look: 'caseta' }, { x: 128.5, w: 4, y: 4.5, look: 'deposito' },
    { x: 156, w: 4, y: 2.3, look: 'caseta' }, { x: 163, w: 4, y: 2.3, look: 'caseta' },
  ],
  spawns: [
    { at: 7, kind: 'paraguas', x: 13, y: 7 }, { at: 11, kind: 'socorrista', x: 18 }, { at: 25, kind: 'yogui', x: 31, y: 3.4 }, { at: 27, kind: 'paraguas', x: 33, y: 7 }, { at: 31, kind: 'escoba', x: 37 },
    { at: 35, kind: 'dron', x: 35, y: 4.7, back: true }, { at: 62, kind: 'paloma', x: 62, y: 4.6, back: true }, { at: 110, kind: 'paloma', x: 110, y: 4.6, back: true }, { at: 125, kind: 'dron', x: 125, y: 4.7, back: true }, { at: 108, kind: 'escoba', x: 117 }, { at: 124, kind: 'escoba', x: 132.5 },
    { at: 41, kind: 'yogui', x: 46, y: 2.6 }, { at: 45, kind: 'socorrista', x: 52, y: 2.3 }, { at: 48, kind: 'dron', x: 55, y: 4.7 }, { at: 58, kind: 'senora', x: 63, y: 2.3 }, { at: 61, kind: 'paraguas', x: 67, y: 7 }, { at: 63, kind: 'paraguas', x: 69, y: 8.5 },
    { at: 72, kind: 'socorrista', x: 77, y: 2.3 }, { at: 91, kind: 'paloma', x: 97, y: 4.6 }, { at: 95, kind: 'yogui', x: 101, y: 3.4 }, { at: 97, kind: 'portero', x: 103.5 },
    { at: 107, kind: 'paraguas', x: 113, y: 7 }, { at: 110, kind: 'abogada', x: 116 }, { at: 113, kind: 'dron', x: 119, y: 4.7 }, { at: 121, kind: 'socorrista', x: 127, y: 2.3 }, { at: 124, kind: 'paraguas', x: 130, y: 7.5 }, { at: 127, kind: 'yogui', x: 133, y: 2.8 },
    { at: 136, kind: 'presidente', x: 142 }, { at: 139, kind: 'paraguas', x: 145, y: 7 }, { at: 141, kind: 'socorrista', x: 147 },
  ],
  captives: [
    { x: 34, y: 4.5, who: 'roncero', gift: 'vinilo', line: 'Desde aquí se ve todo, hermano.' },
    { x: 49, y: 4.9, who: 'bauldozer', gift: 'humo', line: 'Subí a tender.' },
    { x: 89.8, y: 4.9, who: 'alpixel', gift: 'cohete', line: 'La piscina es mía. Desde hoy.' },
    { x: 130.5, y: 4.5, who: 'leonidas', gift: 'confeti', line: '¿Un helicóptero? Con la mano.' },
    { x: 150.5, y: 0, who: 'luismisil', gift: 'corazon', line: 'Os veo desde el avión. Saludad.', away: true },
  ],
  crates: [
    { x: 15, y: 0, kind: 'caja', gift: 'humo' }, { x: 26, y: 0, kind: 'caja', gift: 'casete' }, { x: 42, y: 0, kind: 'caja', gift: 'confeti' }, { x: 61, y: 0, kind: 'caja', gift: 'corazon' }, { x: 74, y: 0, kind: 'caja', gift: 'graves' },
    { x: 97, y: 0, kind: 'caja', gift: 'laser' }, { x: 109, y: 0, kind: 'caja', gift: 'bolas' }, { x: 123, y: 0, kind: 'caja', gift: 'cohete' }, { x: 149, y: 0, kind: 'caja', gift: 'corazon' }, { x: 153.6, y: 0, kind: 'caja', gift: 'cohete' },
  ],
  ambushes: [
    { title: '¡HORARIO DE PISCINA!', line: 'Vienen olas: salta', rule: 'olas', x: 81, from: 73.5, to: 91, waves: [[{ kind: 'socorrista', side: 1 }, { kind: 'paraguas', side: -1, y: 7 }, { kind: 'escoba', side: 1 }], [{ kind: 'yogui', side: 1, y: 2.8 }, { kind: 'socorrista', side: -1 }, { kind: 'paraguas', side: 1, y: 7 }], [{ kind: 'presidente', side: 1 }, { kind: 'dron', side: -1, y: 4.7 }, { kind: 'escoba', side: -1 }, { kind: 'paraguas', side: 1, y: 7 }], [{ kind: 'socorrista', side: 1 }, { kind: 'escoba', side: -1 }, { kind: 'paraguas', side: 1, y: 7 }]] },
    { title: '¡ÚLTIMO PUNTO!', line: 'Se levanta la azotea', x: 144.5, from: 137.5, to: 152, waves: [[{ kind: 'paraguas', side: 1, y: 7 }, { kind: 'paraguas', side: -1, y: 7 }, { kind: 'escoba', side: 1 }], [{ kind: 'abogada', side: 1 }, { kind: 'robot', side: -1 }, { kind: 'socorrista', side: 1 }, { kind: 'dron', side: -1, y: 4.7 }], [{ kind: 'yogui', side: 1, y: 3 }, { kind: 'presidente', side: -1 }, { kind: 'portero', side: 1 }, { kind: 'paraguas', side: -1, y: 7 }]] },
  ],
  checkpoints: [2, 41, 73.5, 95.5, 122, 146.5],
  van: -99, vanEnd: 0, buckets: [], vents: [{ x: 65, phase: 0 }, { x: 101.5, phase: 1.1 }], sweeps: [{ from: 41, to: 48, kinds: ['sabana'], every: 5 }, { from: 107, to: 134, kinds: ['sabana'], every: 4.6 }],
  secrets: [{ x: 48.6, y: 8 }, { x: 120.2, y: 2.9 }, { x: 103.4, y: 4.4, shut: true }], seal: 'limpio',
  slicks: [[78, 85]], winds: [{ from: 57, to: 70, push: -2.1, every: 4.6 }, { from: 106, to: 135, push: -2.3, every: 4.8 }],
  outro: 'La comunidad ha votado: una más y a casa.', bossOut: 'ME BAJO YA', bossTitle: 'EL MOSCARDÓN', bossName: 'EL MOSCARDÓN', bossTip: 'Apunta arriba. Cuando baje, agáchate',
  boss: { kind: 'helicoptero', hp: 168, gifts: ['cohete', 'casete'], x: 156, from: 151.5, to: 171.5 },
}
export const LEVELS: readonly Level[] = [STREET, METRO, GARAGE, ROOF]
