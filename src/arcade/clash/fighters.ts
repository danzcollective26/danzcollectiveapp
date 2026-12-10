/**
 * TEKNO K.O. (antes DANZ CLASH) — F0 placeholder fighters.
 *
 * Roster with the owner-approved fighter names (06/12/2026). The 12 people gave
 * permission to appear. Fighters with finished cel-shaded artwork are playable;
 * the rest wait for their portrait. Internal ids `chicharro` and `roncero` are
 * kept so saved setups and tests stay valid.
 *
 * Frame data is expressed in 60 Hz frames. Boxes are [forward offset, bottom,
 * width, height] in world pixels relative to the fighter's feet; "forward"
 * follows the fighter's facing.
 */
export type HitLevel = 'high' | 'mid' | 'low' | 'throw'
export type MoveSlot = 'jab' | 'heavy' | 'low' | 'air' | 'throw' | 'special' | 'special2' | 'antiair' | 'super'

/** Drawing used for a projectile; the hitbox stays the plain rectangle in the engine. */
export type ShotLook = 'pins' | 'match' | 'bills' | 'missile' | 'tag'
export interface ProjectileData { speed: number; w: number; h: number; y: number; life: number; look?: ShotLook }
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
  id: 'juanfranela' | 'chicharro' | 'jokannon' | 'luismisil' | 'mesm' | 'roncero' | 'monolito'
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
  /** Cut-out rig over the portrait (fractions of the image); defaults to DEFAULT_RIG. */
  rig?: Partial<FighterRig>
}

/**
 * Where the portrait is cut into pieces for animation, as fractions of the image: chin line,
 * waist line, body centre and the front fist box [x, y, w, h] that flies out on punches.
 */
export interface FighterRig { neck: number; hip: number; cx: number; fist?: [number, number, number, number] }
export const DEFAULT_RIG: FighterRig = { neck: 0.215, hip: 0.56, cx: 0.5 }
export const rigOf = (def: FighterDef): FighterRig => ({ ...DEFAULT_RIG, ...def.rig })

const common = {
  jab: { name: 'Corte rápido', startup: 4, active: 3, recovery: 7, damage: 40, hitstun: 14, blockstun: 9, push: 3, box: [38, 150, 70, 40], level: 'mid' },
  low: { name: 'Barrido', startup: 7, active: 4, recovery: 16, damage: 60, hitstun: 18, blockstun: 12, push: 4, box: [30, 0, 100, 40], level: 'low', knockdown: false },
  air: { name: 'Caída', startup: 6, active: 10, recovery: 6, damage: 70, hitstun: 18, blockstun: 12, push: 3, box: [10, -70, 90, 130], level: 'high' },
  throw: { name: 'Al guardarropa', startup: 5, active: 2, recovery: 28, damage: 120, hitstun: 40, blockstun: 0, push: 10, box: [30, 60, 60, 140], level: 'throw', knockdown: true },
} satisfies Partial<Record<MoveSlot, MoveData>>

export const FIGHTERS: Record<FighterDef['id'], FighterDef> = {
  chicharro: {
    id: 'chicharro', name: 'CHICHA-BASS', studio: 'Música · técnico', initials: 'CB', color: '#e8213a', accent: '#f4f0e6',
    walk: 5.2, backWalk: 4.2, jumpVelocity: 21, jumpSpeed: 6, health: 1000,
    rig: { fist: [0.47, 0.34, 0.2, 0.12] },
    quotes: { intro: 'Una más y nos vamos.', win: 'Era la última. Ahora sí.', super: '¡HIPHOP BASS!' },
    moves: {
      ...common,
      heavy: { name: 'Fader al fondo', startup: 9, active: 4, recovery: 18, damage: 95, hitstun: 20, blockstun: 14, push: 5, box: [40, 110, 95, 50], level: 'mid', advance: 2 },
      special: { name: 'Scratch', startup: 10, active: 18, recovery: 20, damage: 50, hitstun: 16, blockstun: 10, push: 2, box: [30, 80, 85, 100], level: 'mid', advance: 7, hits: 3 },
      special2: { name: 'Contragolpe al beat', startup: 18, active: 5, recovery: 22, damage: 130, hitstun: 26, blockstun: 16, push: 9, box: [35, 70, 95, 110], level: 'mid', advance: 5, armor: [4, 18], knockdown: true },
      antiair: { name: 'Cascos sónicos', startup: 3, active: 9, recovery: 26, damage: 110, hitstun: 30, blockstun: 18, push: 3, box: [10, 140, 70, 150], level: 'mid', invuln: [1, 8], rise: 14, launch: 12, knockdown: true },
      super: { name: 'DROP: HipHop Bass', startup: 8, active: 24, recovery: 30, damage: 55, hitstun: 22, blockstun: 12, push: 2, box: [20, 0, 150, 260], level: 'mid', advance: 6, hits: 5, invuln: [1, 8], knockdown: true },
    },
  },
  roncero: {
    id: 'roncero', name: 'RON007', studio: 'Moda y gestión · distancia', initials: 'R7', color: '#1f7bff', accent: '#9fd2ff',
    walk: 4.8, backWalk: 4.4, jumpVelocity: 20, jumpSpeed: 5.6, health: 1000,
    rig: { fist: [0.52, 0.31, 0.19, 0.15] },
    quotes: { intro: 'Me llamo Ron. Ron Cero Cero Siete.', win: 'Agitado, no removido.', super: '¡LICENCIA PARA BAILAR!' },
    moves: {
      ...common,
      heavy: { name: 'Manga decisión', startup: 11, active: 4, recovery: 20, damage: 90, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 135, 36], level: 'mid' },
      special: { name: 'Cerilla explosiva', startup: 13, active: 1, recovery: 24, damage: 70, hitstun: 18, blockstun: 12, push: 4, box: [40, 120, 40, 40], level: 'mid', projectile: { speed: 9, w: 46, h: 34, y: 130, life: 110, look: 'match' } },
      special2: { name: 'Dossier', startup: 12, active: 10, recovery: 22, damage: 85, hitstun: 22, blockstun: 14, push: 5, box: [20, 0, 90, 60], level: 'low', advance: 10, knockdown: true },
      antiair: { name: 'Paraguas blindado', startup: 4, active: 8, recovery: 24, damage: 100, hitstun: 28, blockstun: 16, push: 3, box: [20, 150, 90, 130], level: 'mid', invuln: [1, 7], rise: 10, launch: 11, knockdown: true },
      super: { name: 'DROP: Licencia para bailar', startup: 6, active: 30, recovery: 28, damage: 50, hitstun: 20, blockstun: 10, push: 2, box: [10, 0, 120, 240], level: 'mid', advance: 9, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },

  juanfranela: {
    id: 'juanfranela', name: 'JUANFRANELA', studio: 'Moda · distancia', initials: 'JF', color: '#5fd4ff', accent: '#0b0b0f',
    walk: 4.7, backWalk: 4.5, jumpVelocity: 20, jumpSpeed: 5.6, health: 980,
    rig: { fist: [0.54, 0.35, 0.19, 0.12] },
    quotes: { intro: 'Te tomo medidas en un segundo.', win: 'Te queda grande.', super: '¡MORDISCO A MEDIDA!' },
    moves: {
      ...common,
      heavy: { name: 'Pespunte', startup: 10, active: 4, recovery: 19, damage: 88, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 120, 40], level: 'mid' },
      special: { name: 'Lluvia de alfileres', startup: 12, active: 1, recovery: 22, damage: 65, hitstun: 18, blockstun: 12, push: 4, box: [40, 130, 40, 40], level: 'mid', projectile: { speed: 11, w: 54, h: 26, y: 150, life: 100, look: 'pins' } },
      special2: { name: 'Cinta métrica', startup: 14, active: 5, recovery: 24, damage: 80, hitstun: 22, blockstun: 12, push: -6, box: [40, 110, 190, 34], level: 'mid' },
      antiair: { name: 'Planchado al vapor', startup: 4, active: 9, recovery: 25, damage: 100, hitstun: 28, blockstun: 16, push: 3, box: [10, 140, 80, 150], level: 'mid', invuln: [1, 8], rise: 10, launch: 11, knockdown: true },
      super: { name: 'DROP: Mordisco a medida', startup: 8, active: 26, recovery: 28, damage: 52, hitstun: 22, blockstun: 12, push: 2, box: [20, 0, 150, 220], level: 'mid', advance: 8, hits: 5, invuln: [1, 8], knockdown: true },
    },
  },
  jokannon: {
    id: 'jokannon', name: 'JOKANNON', studio: 'Impresión 3D · agresivo', initials: 'JK', color: '#ff8a1f', accent: '#3a3a40',
    walk: 5.6, backWalk: 4.4, jumpVelocity: 21, jumpSpeed: 6.2, health: 960,
    rig: { fist: [0.55, 0.3, 0.26, 0.18] },
    quotes: { intro: 'Capa a capa, como debe ser.', win: 'Impresión terminada.', super: '¡IMPRESIÓN XL!' },
    moves: {
      ...common,
      heavy: { name: 'Guantelete', startup: 8, active: 4, recovery: 17, damage: 98, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 100, 50], level: 'mid', advance: 3 },
      special: { name: 'Capa a capa', startup: 8, active: 20, recovery: 20, damage: 38, hitstun: 14, blockstun: 9, push: 2, box: [30, 100, 90, 80], level: 'mid', advance: 5, hits: 4 },
      special2: { name: 'Embestida de boquilla', startup: 12, active: 10, recovery: 22, damage: 115, hitstun: 24, blockstun: 16, push: 8, box: [30, 80, 100, 110], level: 'mid', advance: 12, knockdown: true },
      antiair: { name: 'Escudo hexagonal', startup: 4, active: 8, recovery: 24, damage: 95, hitstun: 26, blockstun: 16, push: 6, box: [10, 140, 80, 140], level: 'mid', armor: [1, 10], rise: 6, launch: 10, knockdown: true },
      super: { name: 'DROP: Impresión XL', startup: 10, active: 20, recovery: 30, damage: 60, hitstun: 24, blockstun: 12, push: 2, box: [20, 0, 170, 300], level: 'mid', advance: 5, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
  luismisil: {
    id: 'luismisil', name: 'LUISMÍSIL', studio: 'Música · aéreo', initials: 'LM', color: '#ff4fa8', accent: '#f4f0e6',
    walk: 5, backWalk: 4.4, jumpVelocity: 23, jumpSpeed: 6.6, health: 970,
    rig: { fist: [0.52, 0.36, 0.19, 0.12] },
    quotes: { intro: 'Tres, dos, uno…', win: 'Impacto confirmado.', super: '¡CUENTA ATRÁS!' },
    moves: {
      ...common,
      heavy: { name: 'Propulsor', startup: 9, active: 5, recovery: 18, damage: 90, hitstun: 20, blockstun: 14, push: 5, box: [40, 40, 110, 60], level: 'mid', advance: 2 },
      special: { name: 'Misil teledirigido', startup: 14, active: 1, recovery: 24, damage: 75, hitstun: 20, blockstun: 12, push: 4, box: [40, 140, 40, 40], level: 'mid', projectile: { speed: 6, w: 50, h: 28, y: 170, life: 170, look: 'missile' } },
      special2: { name: 'Picado', startup: 9, active: 12, recovery: 20, damage: 100, hitstun: 22, blockstun: 14, push: 6, box: [20, 40, 100, 180], level: 'high', advance: 11, knockdown: true },
      antiair: { name: 'Despegue', startup: 3, active: 10, recovery: 27, damage: 115, hitstun: 30, blockstun: 18, push: 3, box: [10, 140, 70, 160], level: 'mid', invuln: [1, 9], rise: 16, launch: 13, knockdown: true },
      super: { name: 'DROP: Cuenta atrás', startup: 12, active: 18, recovery: 30, damage: 62, hitstun: 24, blockstun: 12, push: 2, box: [0, 0, 180, 300], level: 'mid', advance: 10, hits: 5, invuln: [1, 14], knockdown: true },
    },
  },
  mesm: {
    id: 'mesm', name: 'M$M', studio: 'Impresión · tramposo', initials: 'M$', color: '#f2c230', accent: '#f4f0e6',
    walk: 4.9, backWalk: 4.4, jumpVelocity: 20, jumpSpeed: 5.8, health: 1000,
    quotes: { intro: '¿Cuánto cuesta esta pista?', win: 'Comprado. Con factura.', super: '¡LO COMPRO TODO!' },
    moves: {
      ...common,
      heavy: { name: 'Reloj de oro', startup: 9, active: 4, recovery: 18, damage: 94, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 100, 46], level: 'mid', advance: 2 },
      special: { name: 'Lluvia de billetes', startup: 12, active: 1, recovery: 23, damage: 68, hitstun: 18, blockstun: 12, push: 4, box: [40, 120, 40, 40], level: 'mid', projectile: { speed: 8, w: 60, h: 34, y: 130, life: 120, look: 'bills' } },
      special2: { name: 'Inversión', startup: 16, active: 5, recovery: 22, damage: 125, hitstun: 26, blockstun: 16, push: 9, box: [35, 80, 95, 100], level: 'mid', advance: 4, armor: [3, 16], knockdown: true },
      antiair: { name: 'Cadenazo', startup: 4, active: 9, recovery: 25, damage: 105, hitstun: 28, blockstun: 16, push: 3, box: [10, 140, 90, 140], level: 'mid', invuln: [1, 8], rise: 9, launch: 11, knockdown: true },
      super: { name: 'DROP: Lo compro todo', startup: 8, active: 28, recovery: 28, damage: 52, hitstun: 22, blockstun: 12, push: 2, box: [10, 0, 160, 250], level: 'mid', advance: 7, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
  monolito: {
    id: 'monolito', name: 'MONOLITO', studio: 'Seguridad · jefe final', initials: 'MO', color: '#ffd400', accent: '#0b0b0f',
    walk: 4.1, backWalk: 3.6, jumpVelocity: 18, jumpSpeed: 5, health: 1150,
    rig: { fist: [0.5, 0.36, 0.21, 0.13] },
    quotes: { intro: 'Hoy no entras.', win: 'Fuera. Y no vuelvas.', super: '¡LISTA NEGRA!' },
    moves: {
      ...common,
      throw: { name: 'A la calle', startup: 5, active: 3, recovery: 28, damage: 140, hitstun: 40, blockstun: 0, push: 14, box: [30, 60, 70, 140], level: 'throw', knockdown: true },
      heavy: { name: 'Linterna', startup: 11, active: 5, recovery: 20, damage: 110, hitstun: 22, blockstun: 16, push: 6, box: [40, 120, 110, 50], level: 'mid' },
      special: { name: 'Derecho de admisión', startup: 9, active: 3, recovery: 30, damage: 150, hitstun: 40, blockstun: 0, push: 18, box: [30, 60, 80, 150], level: 'throw', advance: 4, knockdown: true },
      special2: { name: 'Ensalada de yemas', startup: 7, active: 24, recovery: 20, damage: 26, hitstun: 12, blockstun: 8, push: 3, box: [30, 140, 80, 70], level: 'mid', hits: 6 },
      antiair: { name: 'Brazos cruzados', startup: 3, active: 10, recovery: 26, damage: 100, hitstun: 28, blockstun: 16, push: 4, box: [10, 150, 80, 140], level: 'mid', armor: [1, 12], rise: 5, launch: 10, knockdown: true },
      super: { name: 'DROP: Lista negra', startup: 8, active: 22, recovery: 30, damage: 64, hitstun: 24, blockstun: 12, push: 4, box: [20, 0, 150, 260], level: 'mid', advance: 6, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
}

/** Playable fighters (they have finished art). M$M waits for a corrected portrait. */
export const FIGHTER_IDS: FighterDef['id'][] = ['juanfranela', 'chicharro', 'jokannon', 'luismisil', 'roncero', 'monolito']
/** The 12 approved fighters in roster (photo) order; entries without id are still locked. */
export const ROSTER: { name: string; id?: FighterDef['id'] }[] = [
  { name: 'JUANFRANELA', id: 'juanfranela' }, { name: 'CHICHA-BASS', id: 'chicharro' }, { name: 'JOKANNON', id: 'jokannon' },
  { name: 'LUISMÍSIL', id: 'luismisil' }, { name: 'M$M' }, { name: 'RON007', id: 'roncero' },
  { name: 'COSA NOSTRA' }, { name: 'LEÓNIDAS' }, { name: 'BAULDOZER' },
  { name: 'TOMYHAWK' }, { name: 'MONOLITO', id: 'monolito' }, { name: 'ALPIXEL' },
]
export const UPCOMING_FIGHTERS = ROSTER.filter(r => !r.id || !FIGHTER_IDS.includes(r.id)).map(r => r.name)
export const fighterArt = (id: FighterDef['id']) => `/arcade/tekno-ko/${id}.webp`
export const fighterFace = (id: FighterDef['id']) => `/arcade/tekno-ko/${id}-cara.webp`
export const moveLength = (move: MoveData) => move.startup + move.active + move.recovery
