/**
 * TEKNO K.O. (antes DANZ CLASH) — F0 placeholder fighters.
 *
 * Names come from the studio crew already used in Idle Studio. In F0 they are
 * abstract silhouettes with colours and initials only: no likeness, photos or
 * invented personal data. Real looks wait for the F1 photos and permission.
 *
 * Frame data is expressed in 60 Hz frames. Boxes are [forward offset, bottom,
 * width, height] in world pixels relative to the fighter's feet; "forward"
 * follows the fighter's facing.
 */
export type HitLevel = 'high' | 'mid' | 'low' | 'throw'
export type MoveSlot = 'jab' | 'heavy' | 'low' | 'air' | 'throw' | 'special' | 'special2' | 'antiair' | 'super'

export interface ProjectileData { speed: number; w: number; h: number; y: number; life: number }
export interface MoveData {
  name: string
  startup: number
  active: number
  recovery: number
  damage: number
  hitstun: number
  blockstun: number
  /** Horizontal push applied to the defender, in px per frame for 8 frames. */
  push: number
  box: [number, number, number, number]
  level: HitLevel
  /** Forward travel during startup/active frames, px per frame. */
  advance?: number
  /** Frames (inclusive, 1-based) that absorb one hit without flinching. */
  armor?: [number, number]
  /** Frames (inclusive, 1-based) without a hurtbox. */
  invuln?: [number, number]
  projectile?: ProjectileData
  /** Number of separate hits during the active window. */
  hits?: number
  knockdown?: boolean
  /** Upward velocity given on hit (air launch). */
  launch?: number
  /** Jump-like rise during the move (anti-airs). */
  rise?: number
}

export interface FighterDef {
  id: 'chicharro' | 'roncero'
  name: string
  studio: string
  initials: string
  color: string
  accent: string
  walk: number
  backWalk: number
  jumpVelocity: number
  jumpSpeed: number
  health: number
  moves: Record<MoveSlot, MoveData>
  quotes: { intro: string; win: string; super: string }
}

const common = {
  jab: { name: 'Corte rápido', startup: 4, active: 3, recovery: 7, damage: 40, hitstun: 14, blockstun: 9, push: 3, box: [38, 150, 70, 40], level: 'mid' },
  low: { name: 'Barrido', startup: 7, active: 4, recovery: 16, damage: 60, hitstun: 18, blockstun: 12, push: 4, box: [30, 0, 100, 40], level: 'low', knockdown: false },
  air: { name: 'Caída', startup: 6, active: 10, recovery: 6, damage: 70, hitstun: 18, blockstun: 12, push: 3, box: [10, -70, 90, 130], level: 'high' },
  throw: { name: 'Al guardarropa', startup: 5, active: 2, recovery: 28, damage: 120, hitstun: 40, blockstun: 0, push: 10, box: [30, 60, 60, 140], level: 'throw', knockdown: true },
} satisfies Partial<Record<MoveSlot, MoveData>>

export const FIGHTERS: Record<FighterDef['id'], FighterDef> = {
  chicharro: {
    id: 'chicharro', name: 'CHICHARRO', studio: 'Estación música', initials: 'CH', color: '#ff2f6d', accent: '#ffd23f',
    walk: 5.2, backWalk: 4.2, jumpVelocity: 21, jumpSpeed: 6, health: 1000,
    quotes: { intro: 'Una más y nos vamos.', win: 'Era la última. Ahora sí.', super: '¡SUBE ESE BAJO!' },
    moves: {
      ...common,
      heavy: { name: 'Fader al fondo', startup: 9, active: 4, recovery: 18, damage: 95, hitstun: 20, blockstun: 14, push: 5, box: [40, 110, 95, 50], level: 'mid', advance: 2 },
      special: { name: 'Final-final-3', startup: 10, active: 18, recovery: 20, damage: 50, hitstun: 16, blockstun: 10, push: 2, box: [30, 80, 85, 100], level: 'mid', advance: 7, hits: 3 },
      special2: { name: 'Botón rojo', startup: 18, active: 5, recovery: 22, damage: 130, hitstun: 26, blockstun: 16, push: 9, box: [35, 70, 95, 110], level: 'mid', advance: 5, armor: [4, 18], knockdown: true },
      antiair: { name: 'Subidón', startup: 3, active: 9, recovery: 26, damage: 110, hitstun: 30, blockstun: 18, push: 3, box: [10, 140, 70, 150], level: 'mid', invuln: [1, 8], rise: 14, launch: 12, knockdown: true },
      super: { name: 'DROP: Bajo pesado', startup: 8, active: 24, recovery: 30, damage: 55, hitstun: 22, blockstun: 12, push: 2, box: [20, 0, 150, 260], level: 'mid', advance: 6, hits: 5, invuln: [1, 8], knockdown: true },
    },
  },
  roncero: {
    id: 'roncero', name: 'RONCERO', studio: 'Estación moda', initials: 'RO', color: '#3fd0ff', accent: '#c8ff3f',
    walk: 4.8, backWalk: 4.4, jumpVelocity: 20, jumpSpeed: 5.6, health: 1000,
    quotes: { intro: 'Ese look no pasa el corte.', win: 'Fuera de temporada.', super: '¡DESFILE FINAL!' },
    moves: {
      ...common,
      heavy: { name: 'Manga decisión', startup: 11, active: 4, recovery: 20, damage: 90, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 135, 36], level: 'mid' },
      special: { name: 'Etiqueta volando', startup: 13, active: 1, recovery: 24, damage: 70, hitstun: 18, blockstun: 12, push: 4, box: [40, 120, 40, 40], level: 'mid', projectile: { speed: 9, w: 46, h: 34, y: 130, life: 110 } },
      special2: { name: 'Corte recto', startup: 12, active: 10, recovery: 22, damage: 85, hitstun: 22, blockstun: 14, push: 5, box: [20, 0, 90, 60], level: 'low', advance: 10, knockdown: true },
      antiair: { name: 'Patrón alto', startup: 4, active: 8, recovery: 24, damage: 100, hitstun: 28, blockstun: 16, push: 3, box: [20, 150, 90, 130], level: 'mid', invuln: [1, 7], rise: 10, launch: 11, knockdown: true },
      super: { name: 'DROP: Desfile final', startup: 6, active: 30, recovery: 28, damage: 50, hitstun: 20, blockstun: 10, push: 2, box: [10, 0, 120, 240], level: 'mid', advance: 9, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
}

export const FIGHTER_IDS = Object.keys(FIGHTERS) as FighterDef['id'][]
export const moveLength = (move: MoveData) => move.startup + move.active + move.recovery
