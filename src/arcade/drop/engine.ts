/**
 * DROP DEFENSE: la culpa es de Mike — pure, deterministic tower defense engine.
 * One path, fixed build pads (touch-friendly), five defenses, ten waves and Mike's ability.
 * No DANZPOINTS, no randomness: the same inputs always give the same game.
 */
export type DefenseType = 'altavoz' | 'luz' | 'barrera' | 'laser' | 'taquilla'
/** Who a cannon or a laser shoots at; the one furthest along the path unless the player says otherwise. */
export type DefenseAim = 'primero' | 'ultimo' | 'duro' | 'cerca'
export type EnemyType = 'waterparty' | 'guysong' | 'tentacion' | 'hippies' | 'multipasao' | 'patinetero' | 'becario' | 'segurata'
export type Point = { x: number; y: number }
export type DefenseBranch = 'a' | 'b'
export type DefenseLevel = 1 | 2 | 3 | 4
export type Defense = { spent?: number; pad: number; type: DefenseType; level: DefenseLevel; cooldown: number; shotAt: number; target: number | null; branch?: DefenseBranch; targets?: number[]; dealt?: number; aim?: DefenseAim; /** Extra caja a ticket booth has made tonight. */ earned?: number }
/** cheap: part of a closing stampede, worth 1 of caja. jitter: small sideways offset so a queue doesn't stack into one blob. */
export type Enemy = { id: number; type: EnemyType; lane?: number; distance: number; hp: number; maxHp: number; slowUntil: number; stunUntil: number; cheap?: boolean; /** The wave it walked in with. */ wave?: number; /** Called in on top of another wave: how much hurry it is in. */ hot?: number }
/** Lobby modes: how busy the night is. Normal keeps the original tuning. */
export type DropDifficulty = 'tranquila' | 'normal' | 'lleno'
export const DIFFICULTIES: Record<DropDifficulty, { name: string; badge: string; note: string; lives: number; money: number; hp: number; buildMs: number; bonus: number; speed: number; /** Extra health per wave from the seventh on. */ late: number }> = {
  tranquila: { name: 'NOCHE TRANQUILA', badge: 'PARA EMPEZAR', note: 'Más aforo, más caja y colados más blandos.', lives: 20, money: 140, hp: .8, buildMs: 9000, bonus: 1.2, speed: 1.35, late: .1 },
  normal: { name: 'NOCHE DE SÁBADO', badge: 'LA DE SIEMPRE', note: 'El aforo justo y diez oleadas que aprietan.', lives: 15, money: 110, hp: .92, buildMs: 7000, bonus: 1, speed: 1, late: .24 },
  lleno: { name: 'LLENO TOTAL', badge: 'SOLO PARA PORTEROS', note: 'Menos aforo, menos montaje y colados duros.', lives: 10, money: 200, hp: 1.23, buildMs: 6000, bonus: .9, speed: 1, late: .1 },
}
/** One-frame notifications for juice (floaters, flashes, sounds). Not part of the rules. */
export type DropEvent = { kind: 'kill'; x: number; y: number; amount: number; type: EnemyType } | { kind: 'leak'; bite: number } | { kind: 'wave'; wave: number } | { kind: 'clear'; bonus: number } | { kind: 'won' } | { kind: 'lost' } | { kind: 'mike' } | { kind: 'boss' }
export type DropPhase = 'ready' | 'build' | 'wave' | 'paused' | 'won' | 'lost'
export type DropState = {
  difficulty: DropDifficulty; phase: DropPhase; resumePhase: 'build' | 'wave'; elapsed: number; wave: number; money: number; lives: number
  defenses: Defense[]; enemies: Enemy[]; queue: QueuedEnemy[]; waveStartedAt: number
  nextId: number; events?: DropEvent[]; mike: number; mikeUntil: number; mikeLevel: number; kills: number; leaked: number; /** Who got in, by kind. */ leaks?: Partial<Record<EnemyType, number>>; message: string; buildEndsAt: number
  /** For the third-star challenges: Mike uses and the most defenses standing at once. */
  mikeUses?: number; peakDefenses?: number
  /** Mike comes once per wave at most. */
  mikeWave?: number
  /** Waves called one on top of another without ever emptying the floor: each one comes in harder and faster. */
  heat?: number
  /** AFTER HOURS: the night was saved and goes on without an end. */
  after?: boolean
  /** Written when the night ends: the last wave fully dealt with. */
  cleared?: number
  /** AFTER HOURS ended because the player chose to stop. */
  retired?: boolean
}
export type QueuedEnemy = { type: EnemyType; at: number; cheap?: boolean }

export const BOARD = { w: 640, h: 900 } as const
export const PATH: Point[] = [
  { x: 90, y: -30 }, { x: 90, y: 150 }, { x: 360, y: 150 }, { x: 360, y: 320 }, { x: 130, y: 320 },
  { x: 130, y: 500 }, { x: 520, y: 500 }, { x: 520, y: 670 }, { x: 200, y: 670 }, { x: 200, y: 820 }, { x: 560, y: 820 }, { x: 560, y: 940 },
]
/** Build pads beside the path, never on it. */
export const PADS: Point[] = [
  { x: 150, y: 90 }, { x: 250, y: 235 }, { x: 410, y: 260 }, { x: 190, y: 440 }, { x: 460, y: 450 }, { x: 330, y: 585 },
  { x: 460, y: 610 }, { x: 570, y: 610 }, { x: 420, y: 760 }, { x: 250, y: 750 }, { x: 380, y: 880 }, { x: 510, y: 750 },
]
export const DEFENSES: Record<DefenseType, { name: string; cost: number; range: number; damage: number; cooldown: number; note: string }> = {
  altavoz: { name: 'CAÑÓN BAFLE', cost: 50, range: 125, damage: 2.2, cooldown: 800, note: 'Dispara por el woofer: un objetivo, mucho daño' },
  luz: { name: 'MORTERO BOMBO', cost: 60, range: 95, damage: 1.1, cooldown: 1000, note: 'Cada golpe de bombo es una onda que daña a todos en su radio' },
  barrera: { name: 'AMPLI ALAMBRADA', cost: 40, range: 90, damage: 0, cooldown: 0, note: 'Amplis con alambre de cuerdas de guitarra: frena a la mitad' },
  laser: { name: 'LÁSER DE PISTA', cost: 70, range: 150, damage: 2, cooldown: 1000, note: 'El rayo atraviesa a todos los que pille en línea' },
  taquilla: { name: 'TAQUILLA', cost: 45, range: 100, damage: 0, cooldown: 0, note: 'No dispara: cobra en cada oleada superada y los que caen a su lado dejan más caja' },
}
/** Stars (all nights together) that open the two extra defenses. The first three are always there. */
export const UNLOCKS: Partial<Record<DefenseType, number>> = { laser: 2, taquilla: 5 }
export const unlocked = (type: DefenseType, stars: number) => stars >= (UNLOCKS[type] ?? 0)
/** Half the width of a laser beam, in board units. */
export const BEAM = 24
/** Balance knobs, checked by the bot simulations in tests/drop.test.ts. */
export const TUNE = { hpGrowth: .45, hpCompound: 1.05, waveBonus: 8, sellBack: .7, swarmFrom: 5, swarmPerWave: 3, swarmGap: 140, rampWaves: 5, jamRange: 95, zapEvery: 500, zapDamage: .18, stunMs: 250, starCost: 6, starCrew: 6, starDamage: 1.45, afterHp: 1.09, afterBoss: .3, afterCrowd: 45, dazzleMs: 180, lateFrom: 6, heatHp: .16, heatSpeed: .1, heatMax: 3, dark: .72, combo: 1.25, variety: .2, firstNight: .68 }
/**
 * single / area: share of cannon (one target) and bombo (area) damage that gets through.
 * Each enemy asks for a different answer: sequins shrug off the bombo, afros soak the cannon.
 * bite: aforo lost if it gets in. calm: slow-immune. jam: defenses this close stop firing.
 */
export type EnemyInfo = { name: string; hp: number; speed: number; reward: number; single: number; area: number; bite: number; calm?: boolean; jam?: number; boss?: boolean; trait: string }
export const ENEMIES: Record<EnemyType, EnemyInfo> = {
  waterparty: { name: 'WATER PARTY', hp: 6, speed: 46, reward: 6, single: 1, area: 1, bite: 1, trait: 'El de siempre. Aguanta poco.' },
  guysong: { name: 'GUY SONG', hp: 4, speed: 80, reward: 6, single: 1, area: .8, bite: 1, trait: 'Rapidísimo. Frénalo con amplis.' },
  tentacion: { name: 'TENTACIÓN', hp: 24, speed: 30, reward: 11, single: 1, area: .35, bite: 2, trait: 'Lenta y dura. Las lentejuelas se ríen del bombo: cañón. Si entra, cuesta 2 de aforo.' },
  hippies: { name: 'HIPPIES', hp: 3, speed: 56, reward: 3, single: .6, area: 1, bite: 1, trait: 'Vienen en manada y el afro amortigua el cañón. Mejor el bombo.' },
  multipasao: { name: 'MULTIPASAO', hp: 11, speed: 42, reward: 8, single: 1, area: .7, bite: 1, trait: 'Al caer se parte en dos hippies.' },
  patinetero: { name: 'PATINETERO', hp: 5, speed: 130, reward: 5, single: 1, area: .6, bite: 1, calm: true, trait: 'Patinete eléctrico: el alambre no le frena. Cañones con alcance.' },
  becario: { name: 'SEGURATA EN PRÁCTICAS', hp: 8, speed: 34, reward: 12, single: 1, area: .6, bite: 2, jam: 62, trait: 'Trae un walkie pequeño: apaga lo que tiene pegado. Túmbalo antes de que llegue a tus cañones.' },
  segurata: { name: 'EL SEGURATA', hp: 270, speed: 22, reward: 60, single: 1, area: .5, bite: 5, jam: TUNE.jamRange, boss: true, trait: 'El jefe de la última oleada. Su walkie apaga las defensas que tiene cerca. Si entra, 5 de aforo.' },
}
export const WAVES = 10, START_LIVES = 15, START_MONEY = 110, BUILD_MS = 7000, MIKE_FULL = 15, MIKE_MS = 2500
export const MAX_LEVEL = 4
/** The clock of the rules, in ms. Always the same step, so a night does not depend on how many frames the phone draws. */
export const STEP = 25
export const pathLength = (path: readonly Point[]) => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - path[i].x, p.y - path[i].y), 0)
export const PATH_LENGTH = pathLength(PATH)

/** Point at `distance` along a path (the club path by default). */
export function pointAt(distance: number, path: readonly Point[] = PATH): Point {
  let d = Math.max(0, distance)
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y)
    if (d <= len) { const t = len ? d / len : 0; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t } }
    d -= len
  }
  return { ...path[path.length - 1] }
}

/**
 * Each night has its own venue: the quiet night is a long spiral boardwalk on a beach terrace,
 * Saturday is the club, and the full house is a warehouse rave with two doors whose queues
 * merge halfway. Floors are rendered from the same coordinates (scripts/drop-art).
 */
export type DropMap = { name: string; note: string; floor: string; lanes: Point[][]; pads: Point[]; doors: Point[]; vip: Point }
const pts = (list: [number, number][]) => list.map(([x, y]) => ({ x, y }))
/**
 * Rounds every corner of a lane with a short arc (radius r, 6 steps), so the walk reads as a
 * real path and enemies glide round bends instead of snapping 90°. The floors are rendered
 * from these same rounded lanes (scripts/drop-art/drop_floors.py reads them as JSON).
 */
export function rounded(points: Point[], r = 46): Point[] {
  const out: Point[] = [points[0]]
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], p = points[i], b = points[i + 1]
    const la = Math.hypot(p.x - a.x, p.y - a.y), lb = Math.hypot(b.x - p.x, b.y - p.y)
    const k = Math.min(r, la / 2, lb / 2)
    const s = { x: p.x + (a.x - p.x) * k / la, y: p.y + (a.y - p.y) * k / la }, e = { x: p.x + (b.x - p.x) * k / lb, y: p.y + (b.y - p.y) * k / lb }
    for (let t = 0; t <= 6; t++) { const u = t / 6, v = 1 - u; out.push({ x: v * v * s.x + 2 * v * u * p.x + u * u * e.x, y: v * v * s.y + 2 * v * u * p.y + u * u * e.y }) }
  }
  out.push(points[points.length - 1])
  return out.filter((q, i) => i === 0 || Math.hypot(q.x - out[i - 1].x, q.y - out[i - 1].y) > .01)
}
const lane = (list: [number, number][]) => rounded(pts(list))
// LA NAVE: two queues cut diagonally across the warehouse, cross in an X, meet again and zigzag to the VIP.
const NAVE_SHARED: [number, number][] = [[320, 420], [320, 490], [90, 490], [90, 600], [550, 600], [550, 710], [90, 710], [90, 820], [320, 820], [320, 940]]
export const MAPS: Record<DropDifficulty, DropMap> = {
  tranquila: {
    name: 'LA TERRAZA', note: 'Pasarela en espiral hasta la cabaña VIP: largo camino, mucho tiempo para frenarlos.', floor: 'floor-terraza',
    lanes: [lane([[-30, 90], [580, 90], [580, 820], [70, 820], [70, 240], [440, 240], [440, 670], [210, 670], [210, 400], [320, 400]])],
    pads: pts([[160, 590], [160, 490], [530, 600], [530, 370], [490, 490], [530, 720], [530, 190], [370, 720], [120, 720], [490, 280], [390, 340], [370, 190]]),
    doors: pts([[60, 56]]), vip: { x: 320, y: 380 },
  },
  normal: {
    name: 'EL CLUB', note: 'La alfombra roja de siempre, de la puerta a la zona VIP.', floor: 'floor',
    lanes: [rounded(PATH)], pads: PADS, doors: pts([[90, 44]]), vip: { x: 560, y: 838 },
  },
  lleno: {
    name: 'LA NAVE', note: 'Dos puertas a la vez: las colas cruzan la nave en diagonal, se cortan en X y se juntan antes de la zona VIP.', floor: 'floor-nave',
    lanes: [lane([[-30, 75], [110, 75], [110, 150], [530, 330], [530, 400], ...NAVE_SHARED]), lane([[670, 75], [530, 75], [530, 150], [110, 330], [110, 400], ...NAVE_SHARED])],
    pads: pts([[190, 545], [430, 545], [200, 655], [440, 655], [190, 765], [430, 765], [320, 190], [320, 300], [210, 880], [400, 875], [200, 125], [440, 125]]),
    doors: pts([[70, 66], [570, 66]]), vip: { x: 320, y: 880 },
  },
}
export const mapOf = (s: Pick<DropState, 'difficulty'>) => MAPS[s.difficulty ?? 'normal']
export const laneOf = (s: Pick<DropState, 'difficulty'>, e: Pick<Enemy, 'lane'>) => { const lanes = mapOf(s).lanes; return lanes[(e.lane ?? 0) % lanes.length] }
/** Where an enemy is drawn and targeted. */
export const enemyPoint = (s: Pick<DropState, 'difficulty'>, e: Pick<Enemy, 'lane' | 'distance'>) => pointAt(e.distance, laneOf(s, e))
const LENGTHS = new Map<Point[], number>()
const laneLength = (lane: Point[]) => { let v = LENGTHS.get(lane); if (v === undefined) { v = pathLength(lane); LENGTHS.set(lane, v) } return v }
/** The bouncer closes the night; in AFTER HOURS he comes back every five waves, and brings a colleague from wave 20. */
export const bossCount = (wave: number) => wave === WAVES ? 1 : wave > WAVES && wave % 5 === 0 ? 1 + Math.floor((wave - WAVES) / 10) : 0
/** Waves 7, 8 and 9 have a moment of their own, and they come back every ten in AFTER HOURS. */
export type WaveMoment = 'prisa' | 'apagon' | 'practicas'
export const MOMENTS: Record<WaveMoment, { name: string; note: string }> = {
  prisa: { name: 'HORA PUNTA', note: 'Abren corriendo patinetes y Guy Songs.' },
  apagon: { name: 'APAGÓN', note: 'Cañones y láseres llegan menos lejos.' },
  practicas: { name: 'EN PRÁCTICAS', note: 'Seguratas novatos con walkie pequeño.' },
}
export const momentOf = (wave: number): WaveMoment | null => wave < 7 ? null : wave % 10 === 7 ? 'prisa' : wave % 10 === 8 ? 'apagon' : wave % 10 === 9 ? 'practicas' : null
/** The lights are out: whoever aims by eye sees less. Bombos, wires and booths do not mind. */
export const isDark = (s: Pick<DropState, 'phase' | 'resumePhase' | 'wave'>) => (s.phase === 'wave' || s.phase === 'paused' && s.resumePhase === 'wave') && momentOf(s.wave) === 'apagon'
/** Deterministic wave composition: the mix grows harder each wave, the last one brings the boss. */
export function waveQueue(wave: number): QueuedEnemy[] {
  const order: EnemyType[] = []
  const add = (type: EnemyType, n: number) => { for (let i = 0; i < n; i++) order.push(type) }
  add('waterparty', 4 + wave)
  if (wave >= 2) add('guysong', Math.floor(wave / 2) + 1)
  if (wave >= 3) add('hippies', wave + 1)
  if (wave >= 4) add('multipasao', Math.floor(wave / 3))
  if (wave >= 5) add('patinetero', Math.floor((wave - 3) / 2))
  if (wave >= 5) add('tentacion', Math.floor((wave - 3) / 2))
  // Round-robin by type so waves feel mixed rather than grouped.
  const groups = [...new Set(order)].map(type => order.filter(t => t === type)), mixed: EnemyType[] = []
  while (groups.some(g => g.length)) for (const g of groups) { const next = g.shift(); if (next) mixed.push(next) }
  const gap = Math.max(380, 820 - wave * 45)
  const moment = momentOf(wave), queue: QueuedEnemy[] = []
  // Rush hour opens with a sprint, tight enough to outrun a defense that only looks at the end of the lane.
  if (moment === 'prisa') for (let i = 0; i < Math.min(24, wave + 2); i++) queue.push({ type: i % 2 ? 'guysong' : 'patinetero', at: i * 320 })
  const from = queue.length ? queue.at(-1)!.at + 900 : 0
  mixed.forEach((type, i) => queue.push({ type, at: from + i * gap }))
  // The trainees come spread through the crowd.
  if (moment === 'practicas') { const n = Math.min(6, 3 + Math.floor((wave - 9) / 10)), crowd = queue.length; for (let i = 0; i < n; i++) { const k = Math.floor(crowd * (i + 1) / (n + 1)) + i; queue.splice(k, 0, { type: 'becario', at: queue[k].at - gap / 2 }) } }
  // The last wave: the bouncer walks in a third of the way through, shielded by the crowd.
  const bosses = bossCount(wave), crowd = queue.length
  for (let i = 0; i < bosses; i++) { const k = Math.floor(crowd * (i + 1) / (bosses + 2)); queue.splice(k, 0, { type: 'segurata', at: queue[k].at - gap / 2 }) }
  // From wave 5 a hippie stampede closes the wave: too many at once for single-target guns, made for the bombo. Each is worth 1.
  if (wave >= TUNE.swarmFrom) { const start = queue.at(-1)!.at + 1200; for (let i = 0; i < Math.min(TUNE.afterCrowd, wave * TUNE.swarmPerWave) * (moment === 'practicas' ? .7 : 1); i++) queue.push({ type: 'hippies', at: start + i * TUNE.swarmGap, cheap: true }) }
  return queue
}
/** Counts per type for the next-wave preview. */
export const waveSummary = (wave: number) => { const out = new Map<EnemyType, number>(); for (const q of waveQueue(wave)) out.set(q.type, (out.get(q.type) ?? 0) + 1); return { counts: [...out.entries()], stampede: wave >= TUNE.swarmFrom, boss: bossCount(wave) > 0, moment: momentOf(wave) } }
/** Harder nights ramp in: early waves are near-normal, the full extra health lands by wave 5. */
const hpScale = (wave: number, difficulty: DropDifficulty) => { const m = DIFFICULTIES[difficulty].hp; return m > 1 ? 1 + (m - 1) * Math.min(1, wave / TUNE.rampWaves) : m }
/** The boss's health is fixed (it only appears in the last wave); everyone else grows each wave. */
export const hpFor = (type: EnemyType, wave: number, difficulty: DropDifficulty = 'normal') => {
  const late = Math.max(0, wave - WAVES)
  return ENEMIES[type].boss ? ENEMIES[type].hp * hpScale(WAVES, difficulty) * (1 + late * TUNE.afterBoss) : ENEMIES[type].hp * (1 + (wave - 1) * TUNE.hpGrowth) * TUNE.hpCompound ** (wave - 1) * hpScale(wave, difficulty) * TUNE.afterHp ** late * (1 + DIFFICULTIES[difficulty].late * Math.max(0, Math.min(WAVES, wave) - TUNE.lateFrom)) * (difficulty === 'tranquila' && wave <= 4 ? TUNE.firstNight : 1)
}
/** Upgrade paths (block 4, as in Bloons TD 6): from level 2 each defense follows one of two branches. */
export const BRANCHES: Record<DefenseType, Record<DefenseBranch, { name: string; note: string }>> = {
  altavoz: { a: { name: 'SUBWOOFER', note: 'Más daño. Nivel 3: doble cono, dispara a dos' }, b: { name: 'LINE ARRAY', note: 'Más alcance y cadencia' } },
  luz: { a: { name: 'DOBLE BOMBO', note: 'Más daño en el área' }, b: { name: 'GONG DE ASEDIO', note: 'Más alcance. Nivel 3: cada golpe aturde' } },
  barrera: { a: { name: 'CUERDAS DE ACERO', note: 'Frena más. Nivel 3: da calambre' }, b: { name: 'MURO DE AMPLIS', note: 'Cubre más pista' } },
  laser: { a: { name: 'PRISMA', note: 'Más daño. Nivel 3: dos rayos a la vez' }, b: { name: 'CABEZA MÓVIL', note: 'Más alcance y cadencia. Nivel 3: deslumbra' } },
  taquilla: { a: { name: 'ENTRADA ANTICIPADA', note: 'Cada caído paga todavía más' }, b: { name: 'LISTA NEGRA', note: 'Los de su zona reciben más daño' } },
}
/** Level 4, the headliner: one per branch, expensive, and it changes a rule instead of only a number. */
export const HEADLINERS: Record<DefenseType, Record<DefenseBranch, { name: string; note: string }>> = {
  altavoz: { a: { name: 'TRIPLE GRAVE', note: 'Triple cono: dispara a tres a la vez' }, b: { name: 'TORRE DE ESTADIO', note: 'El walkie del Segurata no lo apaga' } },
  luz: { a: { name: 'BATERÍA TOTAL', note: 'Atraviesa las lentejuelas de Tentación' }, b: { name: 'GONG DEL JUICIO', note: 'Aturde el doble y pega más fuerte' } },
  barrera: { a: { name: 'VALLA ELÉCTRICA', note: 'Calambre a lo bestia a todo el que pasa' }, b: { name: 'MURO TOTAL', note: 'Frena hasta al patinetero' } },
  laser: { a: { name: 'MATRIZ LÁSER', note: 'Tres rayos a la vez' }, b: { name: 'RAYO DE FESTIVAL', note: 'El rayo cruza la sala de pared a pared' } },
  taquilla: { a: { name: 'SOLD OUT', note: 'Cada oleada superada paga un extra' }, b: { name: 'PERSONA NON GRATA', note: 'Mucho más daño, y el walkie no la apaga' } },
}
export const defenseStats = (d: Pick<Defense, 'type' | 'level' | 'branch'>) => {
  const base = DEFENSES[d.type], n = Math.min(3, d.level) - 1, star = d.level === MAX_LEVEL
  let range = base.range + n * 14, damage = base.damage * (1 + n * 0.45), cooldown = base.cooldown, slow = d.type === 'barrera' ? 0.5 - n * 0.08 : 1
  if (d.branch === 'a') { if (d.type === 'barrera') slow -= n * 0.06; else if (d.type !== 'taquilla') damage *= 1 + n * 0.25 }
  if (d.branch === 'b') { range += n * (d.type === 'barrera' ? 28 : 18); if (d.type !== 'barrera') cooldown *= 1 - n * 0.12 }
  const top = d.level >= 3, a = d.branch === 'a', b = d.branch === 'b'
  if (star) { damage *= TUNE.starDamage; range += b ? 24 : 8; if (d.type === 'barrera') slow -= .05 }
  const booth = d.type === 'taquilla'
  return { range, damage, cooldown, slow: Math.max(0.15, slow), shots: top && (d.type === 'altavoz' || d.type === 'laser') && a ? star ? 3 : 2 : 1, stun: top && d.type === 'luz' && b ? TUNE.stunMs * (star ? 2 : 1) : top && d.type === 'laser' && b ? TUNE.dazzleMs : 0, zap: top && d.type === 'barrera' && a ? TUNE.zapDamage * (star ? 5 : 1) : 0,
    /** Headliner rules: immune to the walkie, least share of area damage that gets through, slows even the calm ones. */
    loud: star && (d.type === 'altavoz' || booth) && b, pierce: star && d.type === 'luz' && a ? .9 : 0, grip: star && d.type === 'barrera' && b,
    /** The laser's beam: how far it goes past the target. */
    beam: d.type !== 'laser' ? 0 : star && b ? 1200 : range,
    /** Ticket booth: extra share of caja per knock-down in its zone, extra damage taken there, caja per cleared wave. */
    pay: booth ? .5 + (a ? n * .25 : 0) : 0, mark: booth && b ? n * .1 + (star ? .15 : 0) : 0, gate: booth ? 8 + n * 5 + (star && a ? 25 : 0) : 0 }
}
/** A varied bill plays better: every kind of defense past the second gives all of them more punch. */
export const varietyOf = (s: Pick<DropState, 'defenses'>) => TUNE.variety * Math.max(0, new Set(s.defenses.map(d => d.type)).size - 2)
/** How far a defense reaches right now: in a blackout the ones that aim by eye fall short. */
export const reachOf = (s: Pick<DropState, 'phase' | 'resumePhase' | 'wave'>, d: Pick<Defense, 'type'>, range: number) => canAim(d.type) && isDark(s) ? range * TUNE.dark : range
/** Pairs that work better together, when their zones touch on this floor. */
export function comboOf(s: Pick<DropState, 'difficulty' | 'defenses'>, d: Defense): string | null {
  const mate = ({ luz: 'barrera', barrera: 'luz', laser: 'taquilla', taquilla: 'laser' } as Partial<Record<DefenseType, DefenseType>>)[d.type]; if (!mate) return null
  const pads = mapOf(s).pads, at = pads[d.pad], r = defenseStats(d).range
  if (!s.defenses.some(o => o.type === mate && Math.hypot(pads[o.pad].x - at.x, pads[o.pad].y - at.y) < r + defenseStats(o).range)) return null
  return d.type === 'luz' || d.type === 'barrera' ? 'A CONTRATIEMPO: el bombo pega un 25 % más a los que frena el ampli.' : 'CONTROL DE ACCESO: el láser pega un 25 % más en la zona de la taquilla.'
}
/** Defenses near a segurata go silent. */
export function jammed(s: Pick<DropState, 'difficulty' | 'enemies'>, d: Defense) { return !defenseStats(d).loud && jammedPads(s).has(d.pad) }
/** Pads silenced by a segurata right now (computed once per step, not per enemy). */
export function jammedPads(s: Pick<DropState, 'difficulty' | 'enemies'>) {
  const out = new Set<number>(), pads = mapOf(s).pads
  for (const e of s.enemies) {
    const r = ENEMIES[e.type].jam; if (!r || e.hp <= 0) continue
    const p = enemyPoint(s, e); pads.forEach((pad, i) => { if (Math.hypot(pad.x - p.x, pad.y - p.y) <= r) out.add(i) })
  }
  return out
}
export const upgradeCost = (d: Defense) => Math.round(DEFENSES[d.type].cost * (d.level === 1 ? 0.9 : d.level === 2 ? 1.4 : TUNE.starCost))

export function createDrop(difficulty: DropDifficulty = 'normal'): DropState {
  const d = DIFFICULTIES[difficulty]
  return { difficulty, phase: 'ready', resumePhase: 'build', elapsed: 0, wave: 0, money: d.money, lives: d.lives, defenses: [], enemies: [], queue: [], waveStartedAt: 0,
    nextId: 1, mike: 0, mikeUntil: 0, mikeLevel: 1, kills: 0, leaked: 0, message: 'Coloca defensas en las placas. Mike lo para todo.', buildEndsAt: 0, mikeUses: 0, peakDefenses: 0 }
}
export function startDrop(s: DropState, difficulty: DropDifficulty = s.difficulty ?? 'normal'): DropState {
  if (s.phase === 'paused') return { ...s, phase: s.resumePhase }
  if (s.phase !== 'ready' && s.phase !== 'won' && s.phase !== 'lost') return s
  const buildMs = DIFFICULTIES[difficulty].buildMs
  return { ...createDrop(difficulty), phase: 'build', buildEndsAt: buildMs, message: `FASE DE MONTAJE. La primera oleada llega en ${buildMs / 1000} s.` }
}
export function pauseDrop(s: DropState): DropState {
  return s.phase === 'build' || s.phase === 'wave' ? { ...s, phase: 'paused', resumePhase: s.phase } : s
}
export function buildDefense(s: DropState, pad: number, type: DefenseType): DropState {
  if (!['build', 'wave'].includes(s.phase) || !mapOf(s).pads[pad]) return s
  const existing = s.defenses.find(d => d.pad === pad)
  if (existing) {
    if (existing.level >= MAX_LEVEL) return { ...s, message: 'Esa defensa ya está al máximo.' }
    const cost = upgradeCost(existing)
    if (s.money < cost) return { ...s, message: `Faltan ${cost - s.money} de caja para mejorarla.` }
    return upgradeDefense(s, pad, existing.branch ?? 'a')
  }
  const cost = DEFENSES[type].cost
  if (s.money < cost) return { ...s, message: `Faltan ${cost - s.money} de caja.` }
  const defenses = [...s.defenses, { pad, type, level: 1 as const, cooldown: 0, shotAt: -1e9, target: null, spent: cost, dealt: 0 }]
  const variety = varietyOf({ defenses })
  return { ...s, money: s.money - cost, defenses, peakDefenses: Math.max(s.peakDefenses ?? 0, defenses.length), message: `${DEFENSES[type].name} montado.${variety > varietyOf(s) ? ` Cartel variado: +${Math.round(variety * 100)} % de daño.` : ''}` }
}
/** The name a defense goes by: its headliner, its branch or its type. */
export const towerName = (d: Pick<Defense, 'type' | 'branch' | 'level'>) => !d.branch || d.level < 2 ? DEFENSES[d.type].name : (d.level === MAX_LEVEL ? HEADLINERS : BRANCHES)[d.type][d.branch].name
/** A headliner needs a full bill: with fewer defenses standing nobody can carry the night alone. */
export const starLocked = (s: Pick<DropState, 'defenses'>, d: Pick<Defense, 'level'>) => d.level === 3 && s.defenses.length < TUNE.starCrew
/** Upgrades a built defense; the first upgrade fixes its branch, later ones keep it. */
export function upgradeDefense(s: DropState, pad: number, branch: DefenseBranch): DropState {
  if (!['build', 'wave'].includes(s.phase)) return s
  const existing = s.defenses.find(d => d.pad === pad)
  if (!existing) return s
  if (existing.level >= MAX_LEVEL) return { ...s, message: 'Esa defensa ya está al máximo.' }
  if (starLocked(s, existing)) return { ...s, message: `El nivel 4 pide ${TUNE.starCrew} defensas en pista.` }
  const cost = upgradeCost(existing)
  if (s.money < cost) return { ...s, message: `Faltan ${cost - s.money} de caja para mejorarla.` }
  const chosen = existing.branch ?? branch
  return { ...s, money: s.money - cost, defenses: s.defenses.map(d => d === existing ? { ...d, level: (d.level + 1) as DefenseLevel, branch: chosen, spent: (d.spent ?? DEFENSES[d.type].cost) + cost } : d), message: `${towerName({ type: existing.type, branch: chosen, level: (existing.level + 1) as DefenseLevel })} · nivel ${existing.level + 1}.` }
}
/** Tells a cannon or a laser who to shoot first. */
export function aimDefense(s: DropState, pad: number, aim: DefenseAim): DropState {
  return s.defenses.some(d => d.pad === pad && canAim(d.type) && (d.aim ?? 'primero') !== aim) ? { ...s, defenses: s.defenses.map(d => d.pad === pad ? { ...d, aim } : d) } : s
}
export const canAim = (type: DefenseType) => type === 'altavoz' || type === 'laser'
export const sellValue = (d: Defense) => Math.floor((d.spent ?? DEFENSES[d.type].cost) * TUNE.sellBack)
/** Sell a defense for 70% of everything spent on it, freeing the pad. */
export function sellDefense(s: DropState, pad: number): DropState {
  if (!['build', 'wave'].includes(s.phase)) return s
  const d = s.defenses.find(x => x.pad === pad); if (!d) return s
  const back = sellValue(d)
  return { ...s, money: s.money + back, defenses: s.defenses.filter(x => x !== d), message: `${DEFENSES[d.type].name} vendido por ${back}.` }
}
/** Seconds left on the build clock that calling early would skip; they are paid in caja. */
export const earlyBonus = (s: DropState) => s.phase === 'build' && s.defenses.length ? Math.max(0, Math.ceil((s.buildEndsAt - s.elapsed) / 1000)) : 0
/** Once a wave has fully walked in, the next one can be called on top of it: the clear bonus and the whole build time are paid now. */
export const canRush = (s: DropState) => s.phase === 'wave' && !s.queue.length && (s.after || s.wave < WAVES) && s.enemies.length > 0
export const rushBonus = (s: DropState) => { const d = DIFFICULTIES[s.difficulty ?? 'normal']; return clearBonus(s) + gateBonus(s) + Math.round(d.buildMs / 1000) }
const clearBonus = (s: DropState) => Math.round((TUNE.waveBonus + s.wave) * DIFFICULTIES[s.difficulty ?? 'normal'].bonus)
/** The best ticket booth standing takes the door money of every wave; SOLD OUT sells it whole. */
const gateBonus = (s: DropState) => s.defenses.reduce((sum, d) => Math.max(sum, defenseStats(d).gate), 0)
/** The booth that took the door money writes it on its own account. */
const credit = (s: DropState): Defense[] => { const gate = gateBonus(s), best = gate ? s.defenses.find(d => defenseStats(d).gate === gate) : undefined; return best ? s.defenses.map(d => d === best ? { ...d, earned: (d.earned ?? 0) + gate } : d) : s.defenses }
export function callWave(s: DropState): DropState {
  if (canRush(s)) { const bonus = rushBonus(s), heat = Math.min(TUNE.heatMax, (s.heat ?? 0) + 1), next = beginWave({ ...s, money: s.money + bonus, heat, defenses: credit(s) }); return { ...next, message: `${next.message.replace(/\.$/, '')} · +${bonus}, pero vienen con prisa${heat > 1 ? ` ×${heat}` : ''}` } }
  if (s.phase !== 'build') return s
  const bonus = earlyBonus(s), next = beginWave({ ...s, money: s.money + bonus })
  return bonus ? { ...next, message: `${next.message.replace(/\.$/, '')} · +${bonus} por adelantarte` } : next
}
/** A saved night can go on with the same defenses, caja and aforo, with no last wave: how far do you get? */
export function startAfter(s: DropState): DropState {
  if (s.phase !== 'won') return s
  return { ...s, phase: 'build', after: true, events: [], buildEndsAt: s.elapsed + DIFFICULTIES[s.difficulty].buildMs * 2, message: 'AFTER HOURS. Sin última oleada: aguanta lo que puedas.' }
}
/** Waves with nobody left inside or at the door. Calling the next one early does not count until the crowd is dealt with. */
export function clearedWaves(s: DropState): number {
  if (s.cleared !== undefined) return s.cleared
  if (s.phase === 'won' || s.phase === 'build' || (s.phase === 'paused' && s.resumePhase === 'build')) return s.wave
  return s.enemies.reduce((least, e) => Math.min(least, e.wave ?? s.wave), s.wave) - 1
}
/** Stop an AFTER HOURS night on your own terms: what you survived counts the same as if you had been overrun. */
export function leaveAfter(s: DropState): DropState {
  if (!s.after || s.phase === 'won' || s.phase === 'lost' || s.phase === 'ready') return s
  const cleared = clearedWaves(s)
  return { ...s, phase: 'lost', cleared, retired: true, queue: [], events: [], message: `TE PLANTAS CON ${cleared} OLEADAS SUPERADAS.` }
}
function beginWave(s: DropState): DropState {
  const wave = s.wave + 1, moment = momentOf(wave)
  return { ...s, phase: 'wave', wave, queue: waveQueue(wave), waveStartedAt: s.elapsed, message: wave === WAVES ? `ÚLTIMA OLEADA: ¡VIENE EL SEGURATA!` : moment ? `${MOMENTS[moment].name}. ${MOMENTS[moment].note}` : wave > WAVES ? `AFTER HOURS · OLEADA ${wave}` : `OLEADA ${wave} DE ${WAVES}`, events: [...(s.events ?? []), { kind: 'wave', wave }] }
}
/** Mike as a hero (block 4): every use levels him up to 3. Level n stuns for 2.5 s + 0.75 s per extra level and hits for 3n. */
export const MIKE_MAX_LEVEL = 3
export function mikePower(level: number) { const n = Math.max(1, Math.min(MIKE_MAX_LEVEL, level)); return { stunMs: MIKE_MS + (n - 1) * 500, damage: 3 * n, share: .1 + (n - 1) * .05, push: 50 + (n - 1) * 20 } }
/** Charge Mike needs at each level: 15, 25, 40 (a hippie charges half). Late Mikes are rare and earned. */
const MIKE_NEEDS = [MIKE_FULL, 30, 50]
export const mikeNeed = (level: number) => MIKE_NEEDS[Math.max(1, Math.min(MIKE_MAX_LEVEL, level)) - 1]
export function useMike(s: DropState): DropState {
  if (s.phase !== 'wave' || s.mike < mikeNeed(s.mikeLevel) || s.mikeWave === s.wave) return s
  const { stunMs, damage, share, push } = mikePower(s.mikeLevel)
  // Mike knocks everyone back towards the door, stuns them and takes a share of their max health.
  // The bouncer is too big to throw: he only takes the flat hit and a short stun.
  const enemies = s.enemies.map(e => e.type === 'segurata' ? { ...e, hp: e.hp - damage * 2, stunUntil: s.elapsed + stunMs / 2 } : ({ ...e, hp: e.hp - damage - e.maxHp * share, distance: Math.max(0, e.distance - push), stunUntil: s.elapsed + stunMs }))
  const mikeLevel = Math.min(MIKE_MAX_LEVEL, s.mikeLevel + 1)
  return settle({ ...s, mikeWave: s.wave, mikeUses: (s.mikeUses ?? 0) + 1, events: [...(s.events ?? []), { kind: 'mike' }], mike: 0, mikeUntil: s.elapsed + stunMs, mikeLevel, enemies, message: mikeLevel > s.mikeLevel ? `¡MIKE LO PARA TODO! Sube a nivel ${mikeLevel}.` : '¡MIKE LO PARA TODO!' })
}
/** Standing defenses of a type that no walkie is silencing, with where they are and what they do. */
function working(s: DropState, type: DefenseType) {
  const list = s.defenses.filter(d => d.type === type); if (!list.length) return []
  const quiet = jammedPads(s)
  return list.map(d => ({ pad: d.pad, at: mapOf(s).pads[d.pad], stats: defenseStats(d) })).filter(d => d.stats.loud || !quiet.has(d.pad))
}
/** Best target first, for each way of aiming. */
const PICK: Record<DefenseAim, (pad: Point, s: DropState) => (a: Enemy, b: Enemy) => number> = {
  primero: () => (a, b) => b.distance - a.distance,
  ultimo: () => (a, b) => a.distance - b.distance,
  duro: () => (a, b) => b.hp - a.hp || b.distance - a.distance,
  cerca: (pad, s) => { const far = (e: Enemy) => { const p = enemyPoint(s, e); return Math.hypot(p.x - pad.x, p.y - pad.y) }; return (a, b) => far(a) - far(b) },
}
function settle(s: DropState): DropState {
  let { money, kills, mike, nextId } = s
  const booths = working(s, 'taquilla'), paid = new Map<number, number>()
  const survivors: Enemy[] = [], events = [...(s.events ?? [])]
  for (const e of s.enemies) {
    if (e.hp > 0) { survivors.push(e); continue }
    const reward = e.cheap ? 1 : Math.max(1, Math.round(ENEMIES[e.type].reward * DIFFICULTIES[s.difficulty ?? 'normal'].bonus))
    const at = enemyPoint(s, e)
    // The best ticket booth in reach charges its extra; the 1-caja stampede has nothing to charge.
    const booth = e.cheap ? undefined : booths.filter(b => Math.hypot(b.at.x - at.x, b.at.y - at.y) <= b.stats.range).sort((a, b) => b.stats.pay - a.stats.pay)[0], extra = booth ? Math.round(reward * booth.stats.pay) : 0
    if (booth) paid.set(booth.pad, (paid.get(booth.pad) ?? 0) + extra)
    money += reward + extra; kills++; mike = Math.min(mikeNeed(s.mikeLevel), mike + (e.type === 'hippies' ? .5 : 1))
    events.push({ kind: 'kill', x: at.x, y: at.y, amount: reward + extra, type: e.type })
    // A multipasao splits into two hippies where it falls.
    if (e.type === 'multipasao') for (const offset of [-10, 10]) survivors.push({ id: nextId++, type: 'hippies', cheap: e.cheap, lane: e.lane, wave: e.wave, ...(e.hot ? { hot: e.hot } : {}), distance: Math.max(0, e.distance + offset), hp: hpFor('hippies', s.wave, s.difficulty), maxHp: hpFor('hippies', s.wave, s.difficulty), slowUntil: 0, stunUntil: e.stunUntil })
  }
  const defenses = paid.size ? s.defenses.map(d => paid.has(d.pad) ? { ...d, earned: (d.earned ?? 0) + paid.get(d.pad)!, shotAt: s.elapsed } : d) : s.defenses
  return { ...s, defenses, enemies: survivors, money, kills, mike, nextId, events }
}
export function stepDrop(previous: DropState, ms: number): DropState {
  if (!['build', 'wave'].includes(previous.phase) || !Number.isFinite(ms) || ms <= 0) return previous
  const dt = Math.min(100, ms)
  let s: DropState = { ...previous, elapsed: previous.elapsed + dt, events: [] }
  if (s.phase === 'build') {
    // The very first build waits until the first defense is placed: nobody starts the night unprotected by accident.
    if (s.wave === 0 && !s.defenses.length) return { ...s, buildEndsAt: s.buildEndsAt + dt }
    return s.elapsed >= s.buildEndsAt ? beginWave(s) : s
  }
  // Spawn due enemies.
  const due = s.queue.filter(q => s.elapsed - s.waveStartedAt >= q.at)
  if (due.length) {
    if (due.some(q => q.type === 'segurata')) s = { ...s, events: [...(s.events ?? []), { kind: 'boss' }], message: '¡EL SEGURATA! Apaga las defensas que tiene cerca.' }
    let nextId = s.nextId
    const heat = s.heat ?? 0, hard = 1 + heat * TUNE.heatHp
    const lanes = mapOf(s).lanes.length
    s = { ...s, queue: s.queue.filter(q => !due.includes(q)), enemies: [...s.enemies, ...due.map(q => ({ id: nextId, lane: nextId++ % lanes, wave: s.wave, type: q.type, distance: 0, hp: hpFor(q.type, s.wave, s.difficulty) * hard, maxHp: hpFor(q.type, s.wave, s.difficulty) * hard, slowUntil: 0, stunUntil: 0, ...(q.cheap ? { cheap: true } : {}), ...(heat ? { hot: heat } : {}) }))] }
    s.nextId = nextId
  }
  // Move enemies (barriers slow, Mike stuns).
  const silent = jammedPads(s)
  const wires = s.defenses.filter(d => d.type === 'barrera' && !silent.has(d.pad)).map(d => ({ at: mapOf(s).pads[d.pad], ...defenseStats(d) }))
  const slowAt = (e: Enemy) => {
    const p = enemyPoint(s, e), calm = ENEMIES[e.type].calm
    return wires.reduce((m, w) => (!calm || w.grip) && Math.hypot(w.at.x - p.x, w.at.y - p.y) <= w.range ? Math.min(m, w.slow) : m, 1)
  }
  let lives = s.lives, leaked = s.leaked, leaks = s.leaks
  const speed = DIFFICULTIES[s.difficulty ?? 'normal'].speed, events = [...(s.events ?? [])]
  const moved: Enemy[] = []
  for (const e of s.enemies) {
    const slow = slowAt(e), factor = e.stunUntil > s.elapsed ? 0 : slow
    const distance = e.distance + ENEMIES[e.type].speed * speed * factor * (1 + (e.hot ?? 0) * TUNE.heatSpeed) * dt / 1000
    if (distance >= laneLength(laneOf(s, e))) { lives -= ENEMIES[e.type].bite; leaked++; leaks = { ...leaks, [e.type]: (leaks?.[e.type] ?? 0) + 1 }; events.push({ kind: 'leak', bite: ENEMIES[e.type].bite }); continue }
    moved.push({ ...e, distance, slowUntil: slow < 1 ? s.elapsed + 150 : e.slowUntil })
  }
  s = { ...s, enemies: moved, lives, leaked, leaks, events, message: leaked > previous.leaked ? '¡SE HA COLADO! Mira el aforo.' : s.message }
  // Defenses fire.
  const defenses = s.defenses.map(d => ({ ...d, cooldown: Math.max(0, d.cooldown - dt) }))
  let enemies = s.enemies.map(e => ({ ...e }))
  const quiet = jammedPads({ ...s, enemies })
  // Whoever stands in a black-list zone takes more from everybody.
  const booths = working({ ...s, enemies }, 'taquilla'), lists = booths.filter(b => b.stats.mark > 0)
  const nearBooth = (e: Enemy) => { if (!booths.length) return false; const p = enemyPoint(s, e); return booths.some(b => Math.hypot(b.at.x - p.x, b.at.y - p.y) <= b.stats.range) }
  const marked = (e: Enemy) => { if (!lists.length) return 1; const p = enemyPoint(s, e); return 1 + lists.reduce((m, b) => Math.hypot(b.at.x - p.x, b.at.y - p.y) <= b.stats.range ? Math.max(m, b.stats.mark) : m, 0) }
  const punch = 1 + varietyOf(s)
  for (const d of defenses) {
    if (d.cooldown > 0) continue
    const st = defenseStats(d)
    if (d.type === 'taquilla' || (d.type === 'barrera' && !st.zap)) continue
    if (quiet.has(d.pad) && !st.loud) continue
    const pad = mapOf(s).pads[d.pad], reach = reachOf(s, d, st.range)
    const inRange = enemies.filter(e => { const p = enemyPoint(s, e); return e.hp > 0 && Math.hypot(pad.x - p.x, pad.y - p.y) <= reach })
    if (!inRange.length) { d.target = null; d.targets = undefined; continue }
    let dealt = 0
    if (d.type === 'altavoz') {
      // Front-most first unless told otherwise; the SUBWOOFER's double cone takes the next one too.
      const picks = [...inRange].sort(PICK[d.aim ?? 'primero'](pad, s)).slice(0, st.shots)
      for (const e of picks) { const hit = punch * st.damage * ENEMIES[e.type].single * marked(e); dealt += Math.min(hit, e.hp); e.hp -= hit }
      d.target = picks[0].id; d.targets = picks.map(e => e.id)
      d.cooldown = st.cooldown
    } else if (d.type === 'laser') {
      // Each beam goes through everybody standing on its line, but nobody is burnt twice by the same shot.
      const picks = [...inRange].sort(PICK[d.aim ?? 'primero'](pad, s)).slice(0, st.shots), burnt = new Set<number>()
      for (const pick of picks) {
        const to = enemyPoint(s, pick), l = Math.hypot(to.x - pad.x, to.y - pad.y) || 1, ux = (to.x - pad.x) / l, uy = (to.y - pad.y) / l
        for (const e of enemies) {
          if (e.hp <= 0 || burnt.has(e.id)) continue
          const p = enemyPoint(s, e), along = (p.x - pad.x) * ux + (p.y - pad.y) * uy, off = Math.abs((p.x - pad.x) * uy - (p.y - pad.y) * ux)
          if (along < 0 || along > st.beam || off > BEAM) continue
          burnt.add(e.id); const hit = punch * st.damage * ENEMIES[e.type].single * marked(e) * (nearBooth(e) ? TUNE.combo : 1); dealt += Math.min(hit, e.hp); e.hp -= hit
          if (st.stun && e.type !== 'segurata') e.stunUntil = Math.max(e.stunUntil, s.elapsed + st.stun)
        }
      }
      d.target = picks[0].id; d.targets = picks.map(e => e.id); d.cooldown = st.cooldown
    } else if (d.type === 'luz') {
      for (const e of inRange) { const hit = punch * st.damage * Math.max(ENEMIES[e.type].area, st.pierce) * marked(e) * (e.slowUntil > s.elapsed ? TUNE.combo : 1); dealt += Math.min(hit, e.hp); e.hp -= hit; if (st.stun && e.type !== 'segurata') e.stunUntil = Math.max(e.stunUntil, s.elapsed + st.stun) }
      d.target = null; d.cooldown = st.cooldown
    } else {
      for (const e of inRange) { const hit = punch * st.zap * ENEMIES[e.type].area * marked(e); dealt += Math.min(hit, e.hp); e.hp -= hit }
      d.cooldown = TUNE.zapEvery
    }
    d.dealt = (d.dealt ?? 0) + dealt
    d.shotAt = s.elapsed
  }
  s = settle({ ...s, defenses, enemies })
  if (s.lives <= 0) return { ...s, lives: 0, phase: 'lost', cleared: clearedWaves(previous), queue: [], events: [...(s.events ?? []), { kind: 'lost' }], message: s.after ? `EL AFTER ACABA EN LA OLEADA ${s.wave}.` : 'AFORO DESBORDADO. La culpa, de Mike.' }
  if (!s.queue.length && !s.enemies.length) {
    if (s.wave >= WAVES && !s.after) return { ...s, phase: 'won', events: [...(s.events ?? []), { kind: 'won' }], message: '¡NOCHE SALVADA! Mike invita a la última.' }
    const d = DIFFICULTIES[s.difficulty ?? 'normal'], bonus = clearBonus(s) + gateBonus(s)
    return { ...s, phase: 'build', heat: 0, defenses: credit(s), buildEndsAt: s.elapsed + d.buildMs, money: s.money + bonus, events: [...(s.events ?? []), { kind: 'clear', bonus }], message: `Oleada ${s.wave} superada. +${bonus} de caja.` }
  }
  return s
}

/**
 * Third star: one challenge per night, so each one asks for a different way to play.
 * The other two stars are for winning and for keeping half the aforo.
 */
export const CHALLENGES: Record<DropDifficulty, { label: string; done: (s: Pick<DropState, 'leaked' | 'mikeUses' | 'peakDefenses'>) => boolean }> = {
  tranquila: { label: 'Sin que se cuele nadie', done: s => s.leaked === 0 },
  normal: { label: 'Sin llamar a Mike', done: s => (s.mikeUses ?? 0) === 0 },
  lleno: { label: 'Con 8 defensas o menos', done: s => (s.peakDefenses ?? 0) <= 8 },
}
export function starsOf(s: Pick<DropState, 'phase' | 'difficulty' | 'lives' | 'leaked' | 'mikeUses' | 'peakDefenses'>) {
  if (s.phase !== 'won') return 0
  return 1 + (s.lives >= DIFFICULTIES[s.difficulty].lives * .75 ? 1 : 0) + (CHALLENGES[s.difficulty].done(s) ? 1 : 0)
}
/** The defense that dealt the most damage tonight. */
export const mvpOf = (s: Pick<DropState, 'defenses'>) => s.defenses.reduce<Defense | null>((best, d) => (d.dealt ?? 0) > (best?.dealt ?? 0) ? d : best, null)
