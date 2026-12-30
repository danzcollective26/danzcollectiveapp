/** DESTRUCCIÓN · LA NOCHE: the arsenal, who is afraid of what, and the eight rooms of the night. Plain data. */
export type WeaponId = 'blaster' | 'scatter' | 'laser' | 'paint' | 'cannon' | 'boomerang' | 'flower' | 'yeppo'
export type EnemyKind = 'gancho' | 'lente' | 'vinilo' | 'single' | 'blindado' | 'fantasma' | 'maxi' | 'gemelo' | 'casete' | 'bola' | 'dorado' | 'acople' | 'vida' | 'aguja' | 'puno' | 'plato' | 'nucleo'

export type Weapon = {
  name: string; short: string; color: string; damage: number
  /** Milliseconds until this same weapon is ready again; each weapon recharges on its own. */
  cooldown: number
  /** Extra reach around the finger, as an angle (tangent), so it feels the same near and far. */
  reach: number
}
export const WEAPONS: Record<WeaponId, Weapon> = {
  blaster: { name: 'Bláster', short: 'Rápido y preciso', color: '#ff9a1f', damage: 1, cooldown: 240, reach: .04 },
  scatter: { name: 'Escopeta disco', short: 'Barre enjambres de singles', color: '#ffd21f', damage: 1, cooldown: 640, reach: .16 },
  laser: { name: 'Rayo continuo', short: 'Columna que atraviesa blindajes', color: '#ff4b3e', damage: 3, cooldown: 620, reach: .045 },
  paint: { name: 'Pistola de pintura', short: 'Mancha y frena a los fantasmas', color: '#6fe04a', damage: 2, cooldown: 820, reach: .17 },
  cannon: { name: 'Cañón de graves', short: 'Empuja y revienta los maxis', color: '#ff8f6b', damage: 3, cooldown: 980, reach: .15 },
  boomerang: { name: 'Vinilo bumerán', short: 'Salta entre gemelos', color: '#ffb347', damage: 2, cooldown: 720, reach: .06 },
  flower: { name: 'Lanzaflores', short: 'Deja un jardín que derrite casetes', color: '#fff2b9', damage: 1, cooldown: 1700, reach: .15 },
  yeppo: { name: 'Guante de Yeppo', short: 'Un puñetazo para la bola de espejos', color: '#b9f23c', damage: 6, cooldown: 1200, reach: .09 },
}
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[]

export type Enemy = {
  name: string; hp: number
  /** Radius in metres and speed in metres per second towards the player. */
  radius: number; speed: number; points: number
  weak?: WeaponId
}
export const ENEMIES: Record<EnemyKind, Enemy> = {
  vinilo: { name: 'VINILO', hp: 2, radius: 1, speed: 3.3, points: 100, weak: 'blaster' },
  single: { name: 'SINGLES', hp: 1, radius: .62, speed: 4, points: 60, weak: 'scatter' },
  blindado: { name: 'BLINDADO', hp: 7, radius: 1.2, speed: 2.5, points: 250, weak: 'laser' },
  fantasma: { name: 'ACETATO FANTASMA', hp: 3, radius: .95, speed: 4.4, points: 200, weak: 'paint' },
  maxi: { name: 'MAXI', hp: 9, radius: 1.7, speed: 2.1, points: 300, weak: 'cannon' },
  gemelo: { name: 'GEMELOS', hp: 3, radius: .95, speed: 2.8, points: 180, weak: 'boomerang' },
  casete: { name: 'CASETE', hp: 7, radius: 1.15, speed: 5, points: 300, weak: 'flower' },
  bola: { name: 'BOLA DE ESPEJOS', hp: 20, radius: 1.6, speed: 1.7, points: 600, weak: 'yeppo' },
  dorado: { name: 'DORADO', hp: 1, radius: .85, speed: 0, points: 400 },
  acople: { name: 'ACOPLE', hp: 1, radius: 1.05, speed: 2.2, points: 0 },
  vida: { name: 'VIDA', hp: 1, radius: .9, speed: 0, points: 0 },
  aguja: { name: 'AGUJA', hp: 1, radius: .5, speed: 7, points: 30 },
  puno: { name: 'ALTAVOZ', hp: 22, radius: 1.9, speed: 0, points: 500 },
  plato: { name: 'PLATO', hp: 20, radius: 1.5, speed: 0, points: 500 },
  gancho: { name: 'GANCHO', hp: 14, radius: 1.45, speed: 0, points: 400 },
  lente: { name: 'GAFAS', hp: 40, radius: 1.7, speed: 0, points: 500 },
  nucleo: { name: 'NÚCLEO', hp: 46, radius: 1.8, speed: 0, points: 2000 },
}

/** How it reaches you: flying straight, from a side, dropping from the roof, rolling on the floor or jumping out of the crowd. */
export type Route = 'lado' | 'techo' | 'suelo' | 'publico'
/** at (ms from the start of the wave), who, how many, how they arrive and by which way. */
export type Group = readonly [at: number, kind: EnemyKind, count: number, gap?: number, route?: Route]
export type BossId = 'percha' | 'gramola' | 'sol' | 'bucle'
/** Things of the set that break. `cosa` looks like whatever its room says; `trampa` hangs over everyone and is worth saving. */
export type PropKind = 'foco' | 'altavoz' | 'pantalla' | 'neon' | 'cosa' | 'trampa'
export type PropSpec = readonly [kind: PropKind, fx: number, y: number, d: number, radius: number, hp: number, look?: string]
/** Something that happens once in each room and changes it for a few seconds. */
export type EventId = 'cola' | 'percheros' | 'chupitos' | 'inundacion' | 'humo' | 'lluvia' | 'apagon' | 'bucle'
export type Room = {
  name: string; hour: string; line: string
  /** Wall, floor, neon and accent. Taken from the cover of Groove Ninja: teal, red, yellow and cream. */
  wall: string; floor: string; neon: string; accent: string
  /** Where the side walls stand, as a share of the widest room. */
  wide: number
  set: readonly PropSpec[]
  /** What falls on everyone when you shoot it. */
  trap: string
  event: { id: EventId; wave: number; at: number; title: string; line: string }
  waves: readonly (readonly Group[])[]
  boss?: BossId
  /** The weapon you find when the room is destroyed. */
  prize?: WeaponId
  /** Points for bronze, silver and gold. */
  medals: readonly [number, number, number]
}
/** Small changes that make each night different: three rooms of the night get one. */
export type TwistId = 'oro' | 'gigantes' | 'prisa' | 'racha'
export const TWISTS: Record<TwistId, string> = { oro: 'HOY: LLUVIA DE DORADOS', gigantes: 'HOY: VINILOS GIGANTES', prisa: 'HOY: CON PRISA Y MÁS PUNTOS', racha: 'HOY: LA RACHA SUBE EL DOBLE' }

/** The main stage: lamps, loudspeakers, the big screen and the two signs. */
const STAGE: readonly PropSpec[] = [
  ...[-.72, -.36, 0, .36, .72].map(fx => ['foco', fx, 9.6, 23, .8, 1] as const),
  ...[-1, 1].flatMap(s => [['altavoz', s * .76, 1.6, 23, 1.5, 3], ['altavoz', s * .76, 4.6, 23, 1.5, 3], ['neon', s * .72, 7.9, 23.5, 1.1, 2]] as const),
  ['pantalla', 0, 5.6, 24.5, 3.2, 6],
]
const row = (look: string, at: readonly number[], y: number, d: number, radius: number, hp = 1): PropSpec[] => at.map(fx => ['cosa', fx, y, d, radius, hp, look])

export const ROOMS: readonly Room[] = [
  { name: 'LA PUERTA', hour: '00:00', line: 'ROMPE LOS VINILOS ANTES DE QUE LLEGUEN', wall: '#0f6f78', floor: '#0b3f56', neon: '#ffd21f', accent: '#ff3d33', wide: 1, prize: 'scatter', medals: [9000, 13500, 17000],
    set: [['neon', -.27, 9.7, 25, 1.3, 2], ['neon', .27, 9.7, 25, 1.3, 2], ...row('farola', [-.52, .52], 7.6, 17, .8), ...row('ventana', [-.78, -.55, .55, .78], 9, 25.4, 1.1), ...row('ventana', [-.78, .78], 5.2, 25.4, 1.1), ['trampa', 0, 11, 18, 1.3, 2, 'cartel']], trap: '¡ABAJO EL CARTEL!',
    event: { id: 'cola', wave: 2, at: 400, title: '¡SE CUELAN!', line: 'LA COLA ENTRA DE GOLPE' },
    waves: [[[0, 'vinilo', 4, 1500]], [[0, 'vinilo', 3, 900], [2800, 'dorado', 1], [3600, 'vinilo', 4, 800]], [[0, 'vinilo', 4, 700], [2500, 'dorado', 1], [3600, 'vinilo', 2, 900, 'suelo'], [5400, 'vinilo', 8, 340]]] },
  { name: 'EL GUARDARROPA', hour: '01:00', line: 'ENJAMBRES: SACA LA ESCOPETA', wall: '#c4362f', floor: '#5a1430', neon: '#38e0d0', accent: '#ffd21f', wide: .74, boss: 'percha', prize: 'laser', medals: [18000, 44000, 60000],
    set: [...row('abrigo', [-.5, -.32, .32, .5], 6.2, 23, 1.2), ...row('lampara', [-.4, 0, .4], 9.2, 20, .8), ['trampa', 0, 10.2, 15.5, 1.3, 2, 'burra']], trap: '¡CAE EL PERCHERO!',
    event: { id: 'percheros', wave: 1, at: 500, title: '¡LOS PERCHEROS!', line: 'SALEN DE ENTRE LOS ABRIGOS' },
    waves: [[[0, 'single', 5, 130], [3800, 'vinilo', 3, 800]], [[0, 'single', 6, 120, 'lado'], [3000, 'acople', 1], [4000, 'single', 6, 120, 'lado'], [6400, 'dorado', 1], [7000, 'vinilo', 3, 600]]] },
  { name: 'LA BARRA', hour: '02:00', line: 'BLINDADOS: EL RAYO LOS ATRAVIESA', wall: '#e08a1c', floor: '#5b2413', neon: '#ff3d6e', accent: '#19c3c0', wide: .9, prize: 'paint', medals: [9000, 21000, 33000],
    set: [...row('botella', [-.6, -.36, -.12, .12, .36, .6], 6.9, 24.6, .8), ...row('botella', [-.48, -.24, .24, .48], 9.1, 24.6, .8), ...row('lampara', [-.42, .42], 9.4, 18, .8), ['trampa', 0, 9.9, 16, 1.3, 2, 'barril']], trap: '¡BARRA LIBRE!',
    event: { id: 'chupitos', wave: 1, at: 400, title: '¡INVITA LA CASA!', line: 'RUEDAN POR EL SUELO Y POR LOS LADOS' },
    waves: [[[0, 'vinilo', 3, 800], [2600, 'blindado', 1]], [[0, 'single', 6, 120], [2600, 'blindado', 1], [4800, 'acople', 1], [5600, 'dorado', 1], [6200, 'vinilo', 3, 800, 'suelo']], [[0, 'blindado', 2, 2600], [2600, 'single', 6, 120, 'lado'], [6200, 'vinilo', 4, 600], [9200, 'blindado', 1]]] },
  { name: 'LOS BAÑOS', hour: '03:00', line: 'FANTASMAS: PÍNTALOS', wall: '#1fa3a8', floor: '#123a6b', neon: '#c9ff3d', accent: '#ff5fa8', wide: .8, boss: 'gramola', prize: 'cannon', medals: [15000, 40000, 60000],
    set: [...row('retrete', [-.52, -.18, .18, .52], 3.2, 25.2, 1.5, 3), ...row('tubo', [-.4, 0, .4], 10.3, 21, .9), ...row('espejo', [-.6, .6], 5.6, 19, 1.1), ['trampa', 0, 9.8, 15.5, 1.3, 2, 'cisterna']], trap: '¡TIRA DE LA CADENA!',
    event: { id: 'inundacion', wave: 1, at: 500, title: '¡SE INUNDA!', line: 'CON EL AGUA VAN MÁS LENTOS' },
    waves: [[[0, 'fantasma', 3, 1400], [3600, 'vinilo', 4, 600]], [[0, 'fantasma', 4, 700], [2600, 'blindado', 2, 900], [4200, 'dorado', 1], [5000, 'single', 7, 110, 'techo'], [5600, 'acople', 1]]] },
  { name: 'LA PISTA', hour: '04:00', line: 'MAXIS: GRAVES CONTRA GRAVES', wall: '#5b2fb8', floor: '#2a1470', neon: '#ff3dbb', accent: '#ffd21f', wide: 1, prize: 'boomerang', medals: [60000, 98000, 135000],
    set: [...STAGE, ['trampa', 0, 10.4, 15, 1.5, 3, 'bolaza']], trap: '¡CAE LA BOLA!',
    event: { id: 'humo', wave: 2, at: 300, title: '¡HUMO!', line: 'SALTAN DE ENTRE LA GENTE' },
    waves: [[[0, 'maxi', 2, 2600], [2600, 'single', 6, 120]], [[0, 'maxi', 2, 1300], [2200, 'fantasma', 4, 600], [4400, 'acople', 1], [5400, 'dorado', 1], [5800, 'blindado', 2, 900]], [[0, 'maxi', 3, 1500], [1500, 'vinilo', 5, 700, 'publico'], [6000, 'single', 8, 100], [7500, 'fantasma', 3, 500, 'publico']], [[0, 'fantasma', 6, 330], [2200, 'maxi', 3, 1100], [4200, 'single', 8, 100, 'techo'], [6000, 'acople', 1], [6400, 'vinilo', 6, 380]]] },
  { name: 'LA TERRAZA', hour: '05:00', line: 'GEMELOS: ROMPE LOS DOS A LA VEZ', wall: '#ff6a3d', floor: '#7a1f58', neon: '#ffe45c', accent: '#17b8c4', wide: 1, boss: 'sol', prize: 'flower', medals: [40000, 78000, 104000],
    set: [...row('sombrilla', [-.5, .5], 4.4, 17, 1.5, 2), ...row('farolillo', [-.6, -.3, .3, .6], 9.4, 19, .8), ...row('tumbona', [-.72, .72], 1.6, 22, 1.2), ['trampa', 0, 10.6, 16, 1.4, 2, 'pinata']], trap: '¡PIÑATA!',
    event: { id: 'lluvia', wave: 1, at: 500, title: '¡SE PONE A LLOVER!', line: 'NADIE SE VA A CASA' },
    waves: [[[0, 'gemelo', 2], [2600, 'gemelo', 2], [4600, 'vinilo', 4, 500]], [[0, 'gemelo', 4, 500], [2800, 'maxi', 1], [4200, 'dorado', 1], [4600, 'fantasma', 4, 500, 'lado'], [5600, 'acople', 1]], [[0, 'gemelo', 4, 300], [2400, 'blindado', 2, 800], [4600, 'single', 8, 100, 'techo'], [6400, 'gemelo', 4, 300]]] },
  { name: 'EL BACKSTAGE', hour: '06:00', line: 'CASETES: TE DISPARAN DESDE LEJOS', wall: '#127f5c', floor: '#0c3b3d', neon: '#ff9a1f', accent: '#ff3d6e', wide: .74, prize: 'yeppo', medals: [55000, 90000, 130000],
    set: [...row('caja', [-.5, .5], 2.2, 18, 1.4, 2), ...row('caja', [-.34, .34], 5.4, 24, 1.3, 2), ...row('lampara', [-.38, 0, .38], 9.6, 20, .8), ['trampa', 0, 10.2, 15.5, 1.4, 2, 'carga']], trap: '¡CUIDADO ABAJO!',
    event: { id: 'apagon', wave: 1, at: 500, title: '¡SE HA IDO LA LUZ!', line: 'APUNTA A LAS CARAS' },
    waves: [[[0, 'casete', 2, 900], [3400, 'vinilo', 5, 500]], [[0, 'casete', 2, 700], [1800, 'gemelo', 4, 400], [4600, 'acople', 1], [5200, 'dorado', 1], [5600, 'maxi', 2, 1100]], [[0, 'casete', 3, 600], [2000, 'blindado', 3, 700], [5200, 'fantasma', 5, 420], [7200, 'single', 8, 100]], [[0, 'casete', 4, 500], [1800, 'gemelo', 6, 450], [4600, 'blindado', 4, 600], [7000, 'vinilo', 9, 280], [8600, 'maxi', 2, 700]]] },
  { name: 'LA CABINA', hour: '07:00', line: 'DJ BUCLE LLEVA NUEVE HORAS CON EL MISMO TEMA', wall: '#b3203f', floor: '#3a0d4a', neon: '#38e0ff', accent: '#ffd21f', wide: .94, boss: 'bucle', medals: [45000, 78000, 108000],
    set: [...STAGE, ['trampa', 0, 10.4, 15.5, 1.5, 3, 'puente']], trap: '¡SE CAE EL PUENTE!',
    event: { id: 'bucle', wave: 1, at: 4200, title: '¡OTRA VEZ EL MISMO TEMA!', line: 'VUELVEN A EMPEZAR' },
    waves: [[[0, 'bola', 1], [2400, 'vinilo', 5, 500], [5200, 'casete', 2, 600]], [[0, 'bola', 2, 2500], [1800, 'gemelo', 4, 400], [4800, 'fantasma', 4, 420], [5600, 'dorado', 1], [6400, 'maxi', 2, 900], [7600, 'acople', 1]]] },
]

export type BossPart = { kind: 'puno' | 'plato' | 'gancho' | 'lente' | 'nucleo'; x: number; y: number; hp: number }
/** Each stage of a boss is a set of parts; breaking them all opens the next one. The last one is always the core. */
export const BOSSES: Record<BossId, { name: string; line: string; stages: readonly (readonly BossPart[])[]; every: number; crew: readonly EnemyKind[] }> = {
  percha: { name: 'EL ABRIGO OLVIDADO', line: '«SIN TICKET NO SALE NADIE»', every: 5600, crew: ['single', 'vinilo'],
    stages: [[{ kind: 'gancho', x: -3.4, y: .4, hp: 12 }, { kind: 'gancho', x: 3.4, y: .4, hp: 12 }], [{ kind: 'nucleo', x: 0, y: -.8, hp: 24 }]] },
  gramola: { name: 'LA GRAMOLA', line: 'SE HA TRAGADO UNA MONEDA', every: 5200, crew: ['vinilo', 'single'],
    stages: [[{ kind: 'plato', x: -2.3, y: 1.7, hp: 16 }, { kind: 'plato', x: 2.3, y: 1.7, hp: 16 }], [{ kind: 'nucleo', x: 0, y: -.8, hp: 34 }]] },
  sol: { name: 'EL AMANECER', line: '«VENGA, CADA UNO A SU CASA»', every: 4800, crew: ['vinilo', 'single', 'gemelo'],
    stages: [[{ kind: 'lente', x: -1.9, y: 1.1, hp: 32 }, { kind: 'lente', x: 1.9, y: 1.1, hp: 32 }], [{ kind: 'nucleo', x: 0, y: -1.5, hp: 62 }]] },
  bucle: { name: 'DJ BUCLE', line: '«LA ÚLTIMA Y NOS VAMOS»', every: 4400, crew: ['vinilo', 'single', 'fantasma', 'gemelo'],
    stages: [[{ kind: 'puno', x: -4.1, y: -.9, hp: 34 }, { kind: 'puno', x: 4.1, y: -.9, hp: 34 }], [{ kind: 'plato', x: -1.75, y: 2.1, hp: 32 }, { kind: 'plato', x: 1.75, y: 2.1, hp: 32 }], [{ kind: 'nucleo', x: 0, y: -.7, hp: 95 }]] },
}
