/** DESTRUCCIÓN · LA NOCHE: the arsenal, who is afraid of what, and the eight rooms of the night. Plain data. */
export type WeaponId = 'blaster' | 'scatter' | 'laser' | 'paint' | 'cannon' | 'boomerang' | 'flower' | 'yeppo'
export type EnemyKind = 'vinilo' | 'single' | 'blindado' | 'fantasma' | 'maxi' | 'gemelo' | 'casete' | 'bola' | 'dorado' | 'acople' | 'vida' | 'aguja' | 'puno' | 'plato' | 'nucleo'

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
  nucleo: { name: 'NÚCLEO', hp: 46, radius: 1.8, speed: 0, points: 2000 },
}

/** at (ms from the start of the wave), who, how many, and how they arrive. */
export type Group = readonly [at: number, kind: EnemyKind, count: number, gap?: number]
export type BossId = 'gramola' | 'bucle'
export type Room = {
  name: string; hour: string; line: string
  /** Wall, floor, neon and accent. Taken from the cover of Groove Ninja: teal, red, yellow and cream. */
  wall: string; floor: string; neon: string; accent: string
  waves: readonly (readonly Group[])[]
  boss?: BossId
  /** The weapon you find when the room is destroyed. */
  prize?: WeaponId
  /** Points for bronze, silver and gold. */
  medals: readonly [number, number, number]
}

export const ROOMS: readonly Room[] = [
  { name: 'LA PUERTA', hour: '00:00', line: 'ROMPE LOS VINILOS ANTES DE QUE LLEGUEN', wall: '#0f6f78', floor: '#0b3f56', neon: '#ffd21f', accent: '#ff3d33', prize: 'scatter', medals: [5000, 7200, 8500],
    waves: [[[0, 'vinilo', 4, 1500]], [[0, 'vinilo', 3, 900], [2800, 'dorado', 1], [3600, 'vinilo', 4, 800]], [[0, 'vinilo', 5, 700], [2500, 'dorado', 1], [4500, 'vinilo', 5, 520]]] },
  { name: 'EL GUARDARROPA', hour: '01:00', line: 'ENJAMBRES: SACA LA ESCOPETA', wall: '#c4362f', floor: '#5a1430', neon: '#38e0d0', accent: '#ffd21f', prize: 'laser', medals: [12000, 24000, 34000],
    waves: [[[0, 'single', 5, 130], [3800, 'vinilo', 3, 800]], [[0, 'single', 6, 120], [3000, 'acople', 1], [3400, 'single', 6, 120], [6200, 'dorado', 1]], [[0, 'vinilo', 4, 600], [1600, 'single', 6, 120], [4600, 'single', 7, 110], [6000, 'vinilo', 4, 500]]] },
  { name: 'LA BARRA', hour: '02:00', line: 'BLINDADOS: EL RAYO LOS ATRAVIESA', wall: '#e08a1c', floor: '#5b2413', neon: '#ff3d6e', accent: '#19c3c0', prize: 'paint', medals: [10000, 24000, 40000],
    waves: [[[0, 'blindado', 2, 2600], [2800, 'vinilo', 4, 700]], [[0, 'single', 6, 120], [2200, 'blindado', 2, 1200], [4600, 'acople', 1], [5600, 'dorado', 1], [6200, 'vinilo', 4, 500]], [[0, 'blindado', 3, 1300], [1800, 'single', 7, 110], [5400, 'vinilo', 5, 420], [7000, 'blindado', 1]]] },
  { name: 'LOS BAÑOS', hour: '03:00', line: 'FANTASMAS: PÍNTALOS', wall: '#1fa3a8', floor: '#123a6b', neon: '#c9ff3d', accent: '#ff5fa8', boss: 'gramola', prize: 'cannon', medals: [14000, 30000, 44000],
    waves: [[[0, 'fantasma', 3, 1400], [3600, 'vinilo', 4, 600]], [[0, 'fantasma', 4, 700], [2600, 'blindado', 2, 900], [4200, 'dorado', 1], [5000, 'single', 7, 110], [5600, 'acople', 1]]] },
  { name: 'LA PISTA', hour: '04:00', line: 'MAXIS: GRAVES CONTRA GRAVES', wall: '#5b2fb8', floor: '#2a1470', neon: '#ff3dbb', accent: '#ffd21f', prize: 'boomerang', medals: [40000, 75000, 100000],
    waves: [[[0, 'maxi', 2, 2600], [2600, 'single', 6, 120]], [[0, 'maxi', 2, 1300], [2200, 'fantasma', 4, 600], [4400, 'acople', 1], [5400, 'dorado', 1], [5800, 'blindado', 2, 900]], [[0, 'maxi', 3, 1500], [1500, 'vinilo', 5, 450], [5000, 'single', 8, 100], [6500, 'fantasma', 3, 500]], [[0, 'fantasma', 6, 330], [2200, 'maxi', 3, 1000], [4400, 'vinilo', 8, 330], [6800, 'single', 9, 90]]] },
  { name: 'LA TERRAZA', hour: '05:00', line: 'GEMELOS: ROMPE LOS DOS A LA VEZ', wall: '#ff6a3d', floor: '#7a1f58', neon: '#ffe45c', accent: '#17b8c4', prize: 'flower', medals: [36000, 68000, 95000],
    waves: [[[0, 'gemelo', 2], [2600, 'gemelo', 2], [4600, 'vinilo', 4, 500]], [[0, 'gemelo', 4, 500], [2800, 'maxi', 1], [4200, 'dorado', 1], [4600, 'fantasma', 4, 500], [5600, 'acople', 1]], [[0, 'gemelo', 4, 300], [2400, 'blindado', 2, 800], [4600, 'single', 8, 100], [6400, 'gemelo', 4, 300]], [[0, 'vinilo', 7, 320], [2000, 'gemelo', 6, 500], [4600, 'maxi', 2, 900], [6400, 'fantasma', 6, 320], [8200, 'single', 9, 90]]] },
  { name: 'EL BACKSTAGE', hour: '06:00', line: 'CASETES: TE DISPARAN DESDE LEJOS', wall: '#127f5c', floor: '#0c3b3d', neon: '#ff9a1f', accent: '#ff3d6e', prize: 'yeppo', medals: [36000, 70000, 98000],
    waves: [[[0, 'casete', 2, 900], [3400, 'vinilo', 5, 500]], [[0, 'casete', 2, 700], [1800, 'gemelo', 4, 400], [4600, 'acople', 1], [5200, 'dorado', 1], [5600, 'maxi', 2, 1100]], [[0, 'casete', 3, 600], [2000, 'blindado', 3, 700], [5200, 'fantasma', 5, 420], [7200, 'single', 8, 100]], [[0, 'casete', 4, 500], [1800, 'gemelo', 6, 450], [4600, 'blindado', 4, 600], [7000, 'vinilo', 9, 280], [8600, 'maxi', 2, 700]]] },
  { name: 'LA CABINA', hour: '07:00', line: 'DJ BUCLE LLEVA NUEVE HORAS CON EL MISMO TEMA', wall: '#b3203f', floor: '#3a0d4a', neon: '#38e0ff', accent: '#ffd21f', boss: 'bucle', medals: [25000, 50000, 70000],
    waves: [[[0, 'bola', 1], [2400, 'vinilo', 5, 500], [5200, 'casete', 2, 600]], [[0, 'bola', 2, 2500], [1800, 'gemelo', 4, 400], [4800, 'fantasma', 4, 420], [5600, 'dorado', 1], [6400, 'maxi', 2, 900], [7600, 'acople', 1]]] },
]

export type BossPart = { kind: 'puno' | 'plato' | 'nucleo'; x: number; y: number; hp: number }
/** Each stage of a boss is a set of parts; breaking them all opens the next one. The last one is always the core. */
export const BOSSES: Record<BossId, { name: string; line: string; stages: readonly (readonly BossPart[])[]; every: number; crew: readonly EnemyKind[] }> = {
  gramola: { name: 'LA GRAMOLA', line: 'SE HA TRAGADO UNA MONEDA', every: 5200, crew: ['vinilo', 'single'],
    stages: [[{ kind: 'plato', x: -2.3, y: 1.7, hp: 16 }, { kind: 'plato', x: 2.3, y: 1.7, hp: 16 }], [{ kind: 'nucleo', x: 0, y: -.8, hp: 34 }]] },
  bucle: { name: 'DJ BUCLE', line: '«LA ÚLTIMA Y NOS VAMOS»', every: 4400, crew: ['vinilo', 'single', 'fantasma', 'gemelo'],
    stages: [[{ kind: 'puno', x: -4.1, y: -.9, hp: 34 }, { kind: 'puno', x: 4.1, y: -.9, hp: 34 }], [{ kind: 'plato', x: -1.75, y: 2.1, hp: 32 }, { kind: 'plato', x: 1.75, y: 2.1, hp: 32 }], [{ kind: 'nucleo', x: 0, y: -.7, hp: 95 }]] },
}
