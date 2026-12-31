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
export type ShotLook = 'pins' | 'match' | 'bills' | 'missile' | 'axe' | 'pixel' | 'tag'
export interface ProjectileData { speed: number; w: number; h: number; y: number; life: number; look?: ShotLook; /** Climbs or drops towards the rival, px per frame. */ seek?: number }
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

/** What only this fighter can do. The engine reads the numbers; `name` and `how` explain them to the player. */
export interface Perk {
  name: string; how: string
  /** Extra damage from this distance on. */
  far?: [distance: number, extra: number]
  /** One attack on the beat is already rhythm, and on the beat the counter skips these frames. */
  beat?: number
  /** Damage lost per hit of a combo (0.1 for everybody else). */
  fade?: number
  /** Jumps in the air. */
  jumps?: number
  /** HYPE paid to chain a special that has landed into another one. */
  buy?: number
  /** Extra frames to do a CORTE. */
  cut?: number
  /** How much more its blows spend the guard of the rival. */
  grind?: number
  /** Extra reach of the grabs. */
  grip?: number
  /** Its shot turns round and comes back, this strong. */
  back?: number
  /** Share of the pushes it takes, and how much faster its guard recovers. */
  rock?: [push: number, guard: number]
  /** Its dash goes through the rival. */
  ghost?: boolean
}

export interface FighterDef {
  id: 'juanfranela' | 'chicharro' | 'jokannon' | 'luismisil' | 'mesm' | 'roncero' | 'cosanostra' | 'leonidas' | 'bauldozer' | 'tomyhawk' | 'monolito' | 'alpixel'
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
  perk: Perk
  moves: Record<MoveSlot, MoveData>
  quotes: { intro: string; win: string; super: string }
}

/** What everybody shares. Each fighter changes one of these four for their own version. */
export const common = {
  jab: { name: 'Corte rápido', startup: 4, active: 3, recovery: 7, damage: 40, hitstun: 14, blockstun: 9, push: 3, box: [38, 150, 70, 40], level: 'mid' },
  low: { name: 'Barrido', startup: 7, active: 4, recovery: 16, damage: 60, hitstun: 18, blockstun: 12, push: 4, box: [30, 0, 100, 40], level: 'low', knockdown: false },
  air: { name: 'Caída', startup: 6, active: 10, recovery: 6, damage: 70, hitstun: 18, blockstun: 12, push: 3, box: [10, -70, 90, 130], level: 'high' },
  throw: { name: 'Al guardarropa', startup: 5, active: 2, recovery: 28, damage: 120, hitstun: 40, blockstun: 0, push: 10, box: [30, 60, 60, 140], level: 'throw', knockdown: true },
} satisfies Partial<Record<MoveSlot, MoveData>>

export const FIGHTERS: Record<FighterDef['id'], FighterDef> = {
  chicharro: {
    id: 'chicharro', name: 'CHICHA-BASS', studio: 'Música · técnico', initials: 'CB', color: '#e8213a', accent: '#f4f0e6',
    walk: 5.2, backWalk: 4.2, jumpVelocity: 21, jumpSpeed: 6, health: 1100,
    perk: { name: 'AL COMPÁS', how: 'Le basta un golpe al ritmo para tener premio, y al ritmo su contragolpe sale antes.', beat: 6 },
    quotes: { intro: 'Una más y nos vamos.', win: 'Era la última. Ahora sí.', super: '¡HIPHOP BASS!' },
    moves: {
      ...common,
      low: { ...common.low, name: 'Aguja al suelo', active: 8, recovery: 14, damage: 34, hits: 2 },
      heavy: { name: 'Fader al fondo', startup: 9, active: 4, recovery: 19, damage: 89, hitstun: 20, blockstun: 14, push: 5, box: [40, 110, 112, 50], level: 'mid', advance: 2 },
      special: { name: 'Scratch', startup: 8, active: 18, recovery: 22, damage: 68, hitstun: 16, blockstun: 10, push: 2, box: [30, 80, 85, 100], level: 'mid', advance: 7, hits: 3 },
      special2: { name: 'Contragolpe al beat', startup: 18, active: 5, recovery: 24, damage: 110, hitstun: 26, blockstun: 16, push: 9, box: [35, 70, 95, 110], level: 'mid', advance: 5, armor: [4, 18], knockdown: true },
      antiair: { name: 'Cascos sónicos', startup: 3, active: 9, recovery: 26, damage: 106, hitstun: 30, blockstun: 18, push: 3, box: [10, 140, 70, 150], level: 'mid', invuln: [1, 8], rise: 14, launch: 12, knockdown: true },
      super: { name: 'DROP: HipHop Bass', startup: 8, active: 24, recovery: 30, damage: 54, hitstun: 22, blockstun: 12, push: 2, box: [20, 0, 150, 260], level: 'mid', advance: 6, hits: 5, invuln: [1, 8], knockdown: true },
    },
  },
  roncero: {
    id: 'roncero', name: 'RON007', studio: 'Moda y gestión · distancia', initials: 'R7', color: '#1f7bff', accent: '#9fd2ff',
    walk: 5, backWalk: 4.4, jumpVelocity: 20, jumpSpeed: 5.6, health: 1022,
    perk: { name: 'SANGRE FRÍA', how: 'Tiene más margen para hacer el CORTE.', cut: 4 },
    quotes: { intro: 'Me llamo Ron. Ron Cero Cero Siete.', win: 'Agitado, no removido.', super: '¡LICENCIA PARA BAILAR!' },
    moves: {
      ...common,
      low: { ...common.low, name: 'Zapato italiano', startup: 5, recovery: 13, damage: 50 },
      heavy: { name: 'Manga decisión', startup: 10, active: 4, recovery: 19, damage: 106, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 122, 36], level: 'mid' },
      special: { name: 'Cerilla explosiva', startup: 15, active: 1, recovery: 24, damage: 50, hitstun: 18, blockstun: 12, push: 4, box: [40, 120, 40, 40], level: 'mid', projectile: { speed: 9, w: 46, h: 34, y: 130, life: 110, look: 'match' } },
      special2: { name: 'Dossier', startup: 10, active: 10, recovery: 16, damage: 62, hitstun: 22, blockstun: 14, push: 5, box: [20, 0, 90, 60], level: 'low', advance: 10, knockdown: true },
      antiair: { name: 'Paraguas blindado', startup: 4, active: 8, recovery: 24, damage: 100, hitstun: 28, blockstun: 16, push: 3, box: [20, 150, 90, 130], level: 'mid', invuln: [1, 7], rise: 10, launch: 11, knockdown: true },
      super: { name: 'DROP: Licencia para bailar', startup: 6, active: 30, recovery: 28, damage: 62, hitstun: 20, blockstun: 10, push: 2, box: [10, 0, 120, 240], level: 'mid', advance: 9, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },

  juanfranela: {
    id: 'juanfranela', name: 'JUANFRANELA', studio: 'Moda · distancia', initials: 'JF', color: '#5fd4ff', accent: '#0b0b0f',
    walk: 5.1, backWalk: 4.5, jumpVelocity: 20, jumpSpeed: 5.6, health: 1050,
    perk: { name: 'A MEDIDA', how: 'Sus golpes desde lejos pegan un 20 % más.', far: [165, 0.2] },
    quotes: { intro: 'Te tomo medidas en un segundo.', win: 'Te queda grande.', super: '¡MORDISCO A MEDIDA!' },
    moves: {
      ...common,
      jab: { ...common.jab, name: 'Jaboncillo largo', startup: 5, recovery: 11, damage: 34, box: [38, 150, 82, 36] },
      heavy: { name: 'Pespunte', startup: 9, active: 4, recovery: 21, damage: 98, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 120, 40], level: 'mid' },
      special: { name: 'Lluvia de alfileres', startup: 12, active: 1, recovery: 22, damage: 65, hitstun: 18, blockstun: 12, push: 4, box: [40, 130, 40, 40], level: 'mid', projectile: { speed: 11, w: 54, h: 26, y: 150, life: 100, look: 'pins' } },
      special2: { name: 'Cinta métrica', startup: 12, active: 5, recovery: 22, damage: 88, hitstun: 22, blockstun: 12, push: -6, box: [40, 110, 190, 34], level: 'mid' },
      antiair: { name: 'Planchado al vapor', startup: 4, active: 9, recovery: 25, damage: 100, hitstun: 28, blockstun: 16, push: 3, box: [10, 140, 80, 150], level: 'mid', invuln: [1, 8], rise: 10, launch: 11, knockdown: true },
      super: { name: 'DROP: Mordisco a medida', startup: 8, active: 26, recovery: 28, damage: 52, hitstun: 22, blockstun: 12, push: 2, box: [20, 0, 150, 220], level: 'mid', advance: 8, hits: 5, invuln: [1, 8], knockdown: true },
    },
  },
  jokannon: {
    id: 'jokannon', name: 'JOKANNON', studio: 'Impresión 3D · agresivo', initials: 'JK', color: '#ff8a1f', accent: '#3a3a40',
    walk: 5.6, backWalk: 4.4, jumpVelocity: 21, jumpSpeed: 6.2, health: 915,
    perk: { name: 'CAPA SOBRE CAPA', how: 'Sus combos casi no pierden fuerza.', fade: 0.06 },
    quotes: { intro: 'Capa a capa, como debe ser.', win: 'Impresión terminada.', super: '¡IMPRESIÓN XL!' },
    moves: {
      ...common,
      jab: { ...common.jab, name: 'Doble capa', active: 6, damage: 24, hits: 2 },
      heavy: { name: 'Guantelete', startup: 8, active: 4, recovery: 17, damage: 93, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 100, 50], level: 'mid', advance: 3 },
      special: { name: 'Capa a capa', startup: 8, active: 20, recovery: 20, damage: 36, hitstun: 14, blockstun: 9, push: 2, box: [30, 100, 90, 80], level: 'mid', advance: 5, hits: 4 },
      special2: { name: 'Embestida de boquilla', startup: 12, active: 10, recovery: 22, damage: 110, hitstun: 24, blockstun: 16, push: 8, box: [30, 80, 100, 110], level: 'mid', advance: 12, knockdown: true },
      antiair: { name: 'Escudo hexagonal', startup: 4, active: 8, recovery: 24, damage: 91, hitstun: 26, blockstun: 16, push: 6, box: [10, 140, 80, 140], level: 'mid', armor: [1, 10], rise: 6, launch: 10, knockdown: true },
      super: { name: 'DROP: Impresión XL', startup: 10, active: 20, recovery: 30, damage: 57, hitstun: 24, blockstun: 12, push: 2, box: [20, 0, 170, 300], level: 'mid', advance: 5, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
  luismisil: {
    id: 'luismisil', name: 'LUISMÍSIL', studio: 'Música · aéreo', initials: 'LM', color: '#ff4fa8', accent: '#f4f0e6',
    walk: 5, backWalk: 4.4, jumpVelocity: 23, jumpSpeed: 6.6, health: 950,
    perk: { name: 'SEGUNDA FASE', how: 'Salta otra vez en el aire, y su misil persigue.', jumps: 1 },
    quotes: { intro: 'Tres, dos, uno…', win: 'Impacto confirmado.', super: '¡CUENTA ATRÁS!' },
    moves: {
      ...common,
      air: { ...common.air, name: 'Reentrada', box: [-70, -70, 170, 130] },
      heavy: { name: 'Propulsor', startup: 9, active: 5, recovery: 19, damage: 85, hitstun: 20, blockstun: 14, push: 5, box: [40, 40, 110, 60], level: 'mid', advance: 2 },
      special: { name: 'Misil teledirigido', startup: 14, active: 1, recovery: 24, damage: 56, hitstun: 20, blockstun: 12, push: 4, box: [40, 140, 40, 40], level: 'mid', projectile: { speed: 6, w: 50, h: 28, y: 170, life: 170, seek: 1.5, look: 'missile' } },
      special2: { name: 'Picado', startup: 9, active: 12, recovery: 20, damage: 97, hitstun: 22, blockstun: 14, push: 6, box: [20, 40, 100, 180], level: 'high', advance: 11, knockdown: true },
      antiair: { name: 'Despegue', startup: 3, active: 10, recovery: 27, damage: 114, hitstun: 30, blockstun: 18, push: 3, box: [10, 140, 70, 160], level: 'mid', invuln: [1, 9], rise: 16, launch: 13, knockdown: true },
      super: { name: 'DROP: Cuenta atrás', startup: 12, active: 18, recovery: 30, damage: 66, hitstun: 24, blockstun: 12, push: 2, box: [0, 0, 180, 300], level: 'mid', advance: 10, hits: 5, invuln: [1, 14], knockdown: true },
    },
  },
  mesm: {
    id: 'mesm', name: 'M$M', studio: 'Impresión · tramposo', initials: 'M$', color: '#f2c230', accent: '#f4f0e6',
    walk: 4.9, backWalk: 4.4, jumpVelocity: 20, jumpSpeed: 5.8, health: 1010,
    perk: { name: 'TODO TIENE PRECIO', how: 'Si acierta un especial, paga 25 de HYPE y encadena otro.', buy: 25 },
    quotes: { intro: '¿Cuánto cuesta esta pista?', win: 'Comprado. Con factura.', super: '¡LO COMPRO TODO!' },
    moves: {
      ...common,
      low: { ...common.low, name: 'Billete en el suelo', startup: 8, damage: 54, box: [30, 0, 128, 36] },
      heavy: { name: 'Reloj de oro', startup: 9, active: 4, recovery: 18, damage: 86, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 100, 46], level: 'mid', advance: 2 },
      special: { name: 'Lluvia de billetes', startup: 12, active: 1, recovery: 23, damage: 70, hitstun: 18, blockstun: 12, push: 4, box: [40, 120, 40, 40], level: 'mid', projectile: { speed: 8, w: 60, h: 34, y: 130, life: 120, look: 'bills' } },
      special2: { name: 'Inversión', startup: 15, active: 5, recovery: 22, damage: 108, hitstun: 26, blockstun: 16, push: 9, box: [35, 80, 95, 100], level: 'mid', advance: 4, armor: [3, 16], knockdown: true },
      antiair: { name: 'Cadenazo', startup: 4, active: 9, recovery: 25, damage: 96, hitstun: 28, blockstun: 16, push: 3, box: [10, 140, 90, 140], level: 'mid', invuln: [1, 8], rise: 9, launch: 11, knockdown: true },
      super: { name: 'DROP: Lo compro todo', startup: 8, active: 28, recovery: 28, damage: 48, hitstun: 22, blockstun: 12, push: 2, box: [10, 0, 160, 250], level: 'mid', advance: 7, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
  cosanostra: {
    id: 'cosanostra', name: 'COSA NOSTRA', studio: 'Vídeo y diseño · pesado', initials: 'CN', color: '#c9a227', accent: '#0b0b0f',
    walk: 4, backWalk: 3.6, jumpVelocity: 18, jumpSpeed: 5, health: 1255,
    perk: { name: 'OFERTA IRRECHAZABLE', how: 'Bloquearle gasta la guardia mucho antes.', grind: 0.25 },
    quotes: { intro: 'Esto es cosa nuestra.', win: 'Y… ¡corten!', super: '¡AFTERMOVIE!' },
    moves: {
      ...common,
      jab: { ...common.jab, name: 'Dedo en el pecho', startup: 5, recovery: 8, damage: 52, push: 5 },
      heavy: { name: 'Anillazo', startup: 11, active: 5, recovery: 22, damage: 98, hitstun: 22, blockstun: 17, push: 6, box: [40, 120, 105, 50], level: 'mid', advance: 2 },
      special: { name: 'Cláusula', startup: 18, active: 5, recovery: 24, damage: 146, hitstun: 26, blockstun: 24, push: 10, box: [40, 110, 110, 60], level: 'mid', advance: 4, armor: [6, 16], knockdown: true },
      special2: { name: 'Fotocopa', startup: 10, active: 6, recovery: 22, damage: 63, hitstun: 34, blockstun: 12, push: 3, box: [40, 140, 130, 90], level: 'mid' },
      antiair: { name: 'Toma falsa', startup: 2, active: 10, recovery: 26, damage: 115, hitstun: 28, blockstun: 16, push: 5, box: [10, 140, 90, 150], level: 'mid', armor: [1, 12], rise: 4, launch: 10, knockdown: true },
      super: { name: 'DROP: AfterMovie', startup: 8, active: 26, recovery: 30, damage: 63, hitstun: 24, blockstun: 12, push: 3, box: [10, 0, 160, 260], level: 'mid', advance: 6, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
  leonidas: {
    id: 'leonidas', name: 'LEÓNIDAS', studio: 'Música y sello · agarres', initials: 'LE', color: '#d8202c', accent: '#c9923a',
    walk: 4.5, backWalk: 3.9, jumpVelocity: 19, jumpSpeed: 5.2, health: 1085,
    perk: { name: 'FICHAJE CERRADO', how: 'Agarra desde más lejos que nadie.', grip: 18 },
    quotes: { intro: '¡Esto es DANZ!', win: 'Esta noche cenamos en la pista.', super: '¡DISCO DE ORO!' },
    moves: {
      ...common,
      air: { ...common.air, name: 'Sandalia', damage: 84, recovery: 8, push: 6 },
      heavy: { name: 'Escudazo', startup: 10, active: 4, recovery: 19, damage: 95, hitstun: 20, blockstun: 14, push: 6, box: [40, 110, 100, 60], level: 'mid', advance: 2 },
      special: { name: 'Fichaje', startup: 7, active: 3, recovery: 30, damage: 127, hitstun: 40, blockstun: 0, push: 6, box: [30, 60, 75, 150], level: 'throw', advance: 3, knockdown: true },
      special2: { name: '¡Esto es DANZ!', startup: 13, active: 5, recovery: 22, damage: 99, hitstun: 24, blockstun: 16, push: 16, box: [40, 40, 110, 90], level: 'mid', advance: 3, knockdown: true },
      antiair: { name: 'Contrato blindado', startup: 4, active: 9, recovery: 26, damage: 122, hitstun: 32, blockstun: 0, push: 8, box: [10, 150, 90, 150], level: 'mid', invuln: [1, 7], rise: 8, launch: 6, knockdown: true },
      super: { name: 'DROP: Disco de oro', startup: 6, active: 20, recovery: 32, damage: 65, hitstun: 26, blockstun: 12, push: 3, box: [20, 0, 130, 260], level: 'mid', advance: 7, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
  bauldozer: {
    id: 'bauldozer', name: 'BAULDOZER', studio: 'Producción · cargas', initials: 'BZ', color: '#ffd21f', accent: '#0b0b0f',
    walk: 4.6, backWalk: 4, jumpVelocity: 19, jumpSpeed: 5.4, health: 945,
    perk: { name: 'CARGA PESADA', how: 'Su golpe fuerte aguanta un golpe sin pararse.' },
    quotes: { intro: 'Esto lo monto yo.', win: 'Hecho a medida.', super: '¡DESMONTAJE!' },
    moves: {
      ...common,
      low: { ...common.low, name: 'Traspalé', startup: 9, recovery: 19, damage: 72, push: 7, box: [30, 0, 122, 46] },
      heavy: { name: 'Flight case', startup: 11, active: 5, recovery: 20, damage: 100, hitstun: 22, blockstun: 15, push: 7, box: [40, 60, 105, 90], level: 'mid', advance: 2, armor: [5, 12] },
      special: { name: 'Carretilla', startup: 12, active: 14, recovery: 28, damage: 98, hitstun: 26, blockstun: 16, push: 10, box: [30, 30, 100, 130], level: 'mid', advance: 13, armor: [4, 10], knockdown: true },
      special2: { name: 'Truss', startup: 13, active: 6, recovery: 24, damage: 66, hitstun: 22, blockstun: 12, push: 6, box: [30, 0, 200, 50], level: 'low', knockdown: true },
      antiair: { name: 'Mesa personalizada', startup: 5, active: 10, recovery: 26, damage: 115, hitstun: 28, blockstun: 16, push: 5, box: [10, 140, 90, 140], level: 'mid', armor: [1, 9], rise: 6, launch: 10, knockdown: true },
      super: { name: 'DROP: Desmontaje', startup: 8, active: 26, recovery: 30, damage: 70, hitstun: 24, blockstun: 12, push: 3, box: [10, 0, 170, 280], level: 'mid', advance: 12, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
  tomyhawk: {
    id: 'tomyhawk', name: 'TOMYHAWK', studio: 'Música y sello · distancia', initials: 'TH', color: '#2fbf4f', accent: '#a8743a',
    walk: 5.1, backWalk: 4.5, jumpVelocity: 20, jumpSpeed: 5.8, health: 975,
    perk: { name: 'BUMERÁN', how: 'El hacha vuelve y puede dar otra vez.', back: 0.5 },
    quotes: { intro: 'Afilando el lanzamiento.', win: 'Corte final.', super: '¡LLUVIA DE HACHAS!' },
    moves: {
      ...common,
      air: { ...common.air, name: 'Hacha en picado', damage: 62, box: [10, -80, 124, 130] },
      heavy: { name: 'Hachazo', startup: 10, active: 4, recovery: 19, damage: 93, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 125, 50], level: 'mid' },
      special: { name: 'Bumerán', startup: 13, active: 1, recovery: 24, damage: 70, hitstun: 20, blockstun: 12, push: 4, box: [40, 130, 40, 40], level: 'mid', projectile: { speed: 9, w: 54, h: 44, y: 150, life: 120, look: 'axe' } },
      special2: { name: 'Single', startup: 9, active: 6, recovery: 20, damage: 68, hitstun: 18, blockstun: 12, push: 4, box: [40, 110, 160, 30], level: 'mid', advance: 4 },
      antiair: { name: 'Molinete', startup: 3, active: 12, recovery: 26, damage: 101, hitstun: 28, blockstun: 16, push: 3, box: [0, 140, 110, 160], level: 'mid', invuln: [1, 8], rise: 6, launch: 11, hits: 2, knockdown: true },
      super: { name: 'DROP: Lluvia de hachas', startup: 10, active: 24, recovery: 30, damage: 54, hitstun: 22, blockstun: 12, push: 2, box: [20, 0, 170, 300], level: 'mid', advance: 6, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
  alpixel: {
    id: 'alpixel', name: 'ALPIXEL', studio: 'Vídeo y diseño · glitch', initials: 'AP', color: '#ff2fd6', accent: '#30e6ff',
    walk: 5.1, backWalk: 4.6, jumpVelocity: 21, jumpSpeed: 6, health: 1030,
    perk: { name: 'GLITCH', how: 'Su carrera atraviesa al rival y le sale por la espalda.', ghost: true },
    quotes: { intro: 'Esto no es un bug, es una feature.', win: 'Error 404: rival no encontrado.', super: '¡EXPORTANDO!' },
    moves: {
      ...common,
      jab: { ...common.jab, name: 'Clic', startup: 3, recovery: 6, damage: 34 },
      heavy: { name: 'Gimbal', startup: 9, active: 4, recovery: 18, damage: 86, hitstun: 20, blockstun: 14, push: 5, box: [40, 120, 105, 46], level: 'mid', advance: 2 },
      special: { name: 'Píxel muerto', startup: 11, active: 1, recovery: 22, damage: 69, hitstun: 20, blockstun: 12, push: 4, box: [40, 40, 40, 40], level: 'mid', projectile: { speed: 4, w: 40, h: 40, y: 30, life: 140, look: 'pixel' } },
      special2: { name: 'Render', startup: 14, active: 6, recovery: 22, damage: 104, hitstun: 24, blockstun: 14, push: 8, box: [35, 90, 120, 90], level: 'mid', advance: 3, knockdown: true },
      antiair: { name: 'Pantallazo azul', startup: 3, active: 9, recovery: 26, damage: 93, hitstun: 28, blockstun: 16, push: 3, box: [10, 140, 80, 150], level: 'mid', invuln: [1, 10], rise: 9, launch: 11, knockdown: true },
      super: { name: 'DROP: Exportar', startup: 10, active: 24, recovery: 30, damage: 54, hitstun: 24, blockstun: 12, push: 3, box: [10, 0, 170, 280], level: 'mid', advance: 8, hits: 5, invuln: [1, 12], knockdown: true },
    },
  },
  monolito: {
    id: 'monolito', name: 'MONOLITO', studio: 'Seguridad · jefe final', initials: 'MO', color: '#ffd400', accent: '#0b0b0f',
    walk: 4.4, backWalk: 3.6, jumpVelocity: 18, jumpSpeed: 5, health: 1225,
    perk: { name: 'PUERTA CERRADA', how: 'Casi no retrocede y recupera antes la guardia.', rock: [0.4, 2] },
    quotes: { intro: 'Hoy no entras.', win: 'Fuera. Y no vuelvas.', super: '¡LISTA NEGRA!' },
    moves: {
      ...common,
      throw: { name: 'A la calle', startup: 5, active: 3, recovery: 28, damage: 140, hitstun: 40, blockstun: 0, push: 14, box: [30, 60, 70, 140], level: 'throw', knockdown: true },
      heavy: { name: 'Linterna', startup: 10, active: 5, recovery: 21, damage: 108, hitstun: 22, blockstun: 16, push: 6, box: [40, 120, 110, 50], level: 'mid' },
      special: { name: 'Derecho de admisión', startup: 9, active: 3, recovery: 32, damage: 138, hitstun: 40, blockstun: 0, push: 18, box: [30, 60, 80, 150], level: 'throw', advance: 4, knockdown: true },
      special2: { name: 'Ensalada de yemas', startup: 7, active: 24, recovery: 20, damage: 28, hitstun: 18, blockstun: 8, push: 1, box: [30, 140, 80, 70], level: 'mid', advance: 2, hits: 6 },
      antiair: { name: 'Brazos cruzados', startup: 3, active: 10, recovery: 26, damage: 108, hitstun: 28, blockstun: 16, push: 4, box: [10, 150, 80, 140], level: 'mid', armor: [1, 12], rise: 5, launch: 10, knockdown: true },
      super: { name: 'DROP: Lista negra', startup: 8, active: 22, recovery: 30, damage: 69, hitstun: 24, blockstun: 12, push: 4, box: [20, 0, 150, 260], level: 'mid', advance: 6, hits: 5, invuln: [1, 10], knockdown: true },
    },
  },
}

/** Playable fighters: the 12 of the studio, all with finished art. */
export const FIGHTER_IDS: FighterDef['id'][] = ['juanfranela', 'chicharro', 'jokannon', 'luismisil', 'mesm', 'roncero', 'cosanostra', 'leonidas', 'bauldozer', 'tomyhawk', 'monolito', 'alpixel']
/** The 12 approved fighters in roster (photo) order; entries without id are still locked. */
export const ROSTER: { name: string; id?: FighterDef['id'] }[] = [
  { name: 'JUANFRANELA', id: 'juanfranela' }, { name: 'CHICHA-BASS', id: 'chicharro' }, { name: 'JOKANNON', id: 'jokannon' },
  { name: 'LUISMÍSIL', id: 'luismisil' }, { name: 'M$M', id: 'mesm' }, { name: 'RON007', id: 'roncero' },
  { name: 'COSA NOSTRA', id: 'cosanostra' }, { name: 'LEÓNIDAS', id: 'leonidas' }, { name: 'BAULDOZER', id: 'bauldozer' },
  { name: 'TOMYHAWK', id: 'tomyhawk' }, { name: 'MONOLITO', id: 'monolito' }, { name: 'ALPIXEL', id: 'alpixel' },
]
export const UPCOMING_FIGHTERS = ROSTER.filter(r => !r.id || !FIGHTER_IDS.includes(r.id)).map(r => r.name)
export const fighterArt = (id: FighterDef['id']) => `/arcade/tekno-ko/${id}.webp`
export const fighterFace = (id: FighterDef['id']) => `/arcade/tekno-ko/${id}-cara.webp`
export const moveLength = (move: MoveData) => move.startup + move.active + move.recovery
