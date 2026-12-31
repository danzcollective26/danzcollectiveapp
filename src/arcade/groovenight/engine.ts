/**
 * VINYL CUT · the night: six tracks and two bosses, put together by the seed. Pure rules with a seed: the 3D scene and the sound
 * only read this state. Positions are in the picture plane: x −1…1 (left…right), y 0…1 (bottom…top);
 * `k` is depth (1 = within reach, bigger = still flying in from the crowd).
 */
export const TICK = 10
export type Kind = 'vinilo' | 'mini' | 'oro' | 'maxi' | 'maleta' | 'acople' | 'cubata' | 'flecha'
export type UpgradeId = 'filo' | 'aguja' | 'cascos' | 'oro' | 'barra' | 'fiel' | 'graves' | 'eco'
/** Two upgrades that know each other do something neither does alone. */
export type PairId = 'onda' | 'pulso' | 'after' | 'familia' | 'resaca'
export type BossId = 'rallado' | 'bola' | 'master' | 'altavoz'
export type NightMode = 'libre' | 'hoy' | 'dificil'
export type Judge = 'ok' | 'limpio' | 'beat' | 'perfecto'
export type Disc = {
  id: number; kind: Kind; skin: number; born: number; up: number; life: number; gravity: number
  x0: number; x1: number; y0: number; apex: number; k0: number; spin: number; r: number; hp: number; hitAt: number
  /** Angle the blade must travel (radians, y up), arrow records only. */ dir?: number
  /** Dropping it costs nothing (minis, DROP rain, boss confetti). */ free: boolean
}
export type Boss = { id: BossId; /** A second cut follows the first at once. */ chain: boolean; hp: number; max: number; r: number; x: number; y: number; angle: number; open: boolean; at: number; until: number; born: number; hurtAt: number; last: number; scars: number[] }
export type Phase = 'intro' | 'play' | 'clear' | 'shop' | 'over' | 'win'
export type Fx =
  | { type: 'throw'; x: number; kind: Kind } | { type: 'meet'; kind: Kind }
  | { type: 'cut'; id: number; kind: Kind; skin: number; x: number; y: number; k: number; r: number; angle: number; vx: number; vy: number; points: number; judge: Judge; combo: number; whole: boolean }
  | { type: 'multi'; count: number; points: number; x: number; y: number }
  | { type: 'miss'; x: number } | { type: 'clank'; x: number; y: number }
  | { type: 'acople'; x: number; y: number; shield: boolean }
  | { type: 'ready' } | { type: 'swish' } | { type: 'drop' } | { type: 'dropEnd' } | { type: 'cubata' } | { type: 'eco'; x: number; y: number }
  | { type: 'tema'; tema: number } | { type: 'clear'; bonus: number; clean: boolean }
  | { type: 'boss' } | { type: 'bossLine' } | { type: 'bossHit'; x: number; y: number; angle: number; points: number; left: number } | { type: 'bossMiss' } | { type: 'bossDown'; x: number; y: number; points: number }
  | { type: 'pair'; id: PairId } | { type: 'level'; times: number } | { type: 'over' } | { type: 'win' }
export type Night = {
  mode: NightMode; plan: readonly Tema[]; /** The night itself: what is thrown never depends on how you play. */ code: number; script: number
  /** Everything that may change with your cuts (splinters, DROP rain). */ seed: number; w: number; h: number; phase: Phase; phaseAt: number
  /** Music time: never slows down. */ time: number
  /** Flight time: slowed by a drink or the DROP. */ flight: number
  beatMs: number; exactBeat: boolean; latency: number
  tema: number; score: number; combo: number; best: number; energy: number; flow: number; dropUntil: number; slowUntil: number; stopUntil: number
  /** Short-circuited blade: no cuts until then. */ jam: number
  /** The keyboard slash is ready again from then on. */ keyAt: number
  discs: Disc[]; boss: Boss | null; queue: { beat: number; x0: number; x1: number; kind: Kind; rain: boolean; dir?: number; roll?: number }[]
  /** Beats into the track; held while the DROP is on. */ beat: number; phrase: number; nextFree: number
  upgrades: Partial<Record<UpgradeId, number>>; offer: UpgradeId[]; shield: number
  stroke: { points: { x: number; y: number; at: number }[]; count: number; last: number; x: number; y: number; clanked: boolean } | null
  met: Kind[]; temaMisses: number; ids: number; fx: Fx[]
  stats: { cuts: number; misses: number; perfects: number; beats: number; bestMulti: number; drops: number; bosses: number; golds: number; clean: number }
}

export type Tema = { name: string; line: string; phrases: number; pool: readonly number[]; double: number; up: number; oro: number; acople: number; cubata: number; maxi: number; maleta: number; flecha: number; rain: number; loss: number; dark?: boolean; boss?: BossId }
/** The two of the first half are slower; the two that close the night hit harder. */
export const BOSSES: Record<BossId, { name: string; line: string; hp: number; beats: number; sway: number; pace: number; chain: boolean; final: boolean }> = {
  rallado: { name: 'EL RALLADO', line: 'CÓRTALO SIGUIENDO LA LÍNEA', hp: 5, beats: 5, sway: .16, pace: .9, chain: false, final: false },
  bola: { name: 'LA BOLA', line: 'NO SE ESTÁ QUIETA: SÍGUELA', hp: 5, beats: 6, sway: .42, pace: 1.25, chain: false, final: false },
  master: { name: 'EL MÁSTER DE ORO', line: 'CÓRTALO SIGUIENDO LA LÍNEA', hp: 8, beats: 4, sway: .16, pace: .9, chain: false, final: true },
  altavoz: { name: 'EL ALTAVOZ', line: 'DOS TAJOS SEGUIDOS CADA VEZ', hp: 8, beats: 5, sway: .1, pace: .7, chain: true, final: true },
}
const NONE = { double: 0, oro: .35, acople: 0, cubata: 0, maxi: 0, maleta: 0, flecha: 0, rain: 0 }
const OPEN: Tema = { ...NONE, name: 'ABREN PUERTAS', line: 'LA GENTE TE LANZA SUS DISCOS', phrases: 6, pool: [0, 1, 2, 3], up: 2.2, oro: .3, loss: 10 }
/** Second track: something new and still kind. */
const EARLY: readonly Tema[] = [
  { ...NONE, name: 'SUBE LA MEZCLA', line: 'CUIDADO CON LOS ACOPLES', phrases: 7, pool: [1, 2, 3, 4, 5], double: .35, up: 1.9, acople: .8, cubata: .15, maleta: .25, loss: 12 },
  { ...NONE, name: 'DÍA DE SINGLES', line: 'ABRE LAS MALETAS DE UN TAJO', phrases: 7, pool: [1, 2, 3, 4], double: .3, up: 1.9, oro: .25, acople: .6, cubata: .1, maleta: .6, loss: 12 },
  { ...NONE, name: 'BARRA ABIERTA', line: 'CORTA CUBATAS Y TODO VA LENTO', phrases: 7, pool: [2, 3, 4, 5], double: .55, up: 1.75, acople: .9, cubata: .6, maleta: .15, loss: 12 },
]
const PEAK: Tema = { ...NONE, name: 'HORA PUNTA', line: '', phrases: 6, pool: [2, 3, 4, 5, 6], double: .55, up: 1.8, acople: 1.1, cubata: .15, maxi: .35, maleta: .35, loss: 13 }
/** Fourth and fifth: two different ones every night, in any order. */
const LATE: readonly Tema[] = [
  { ...NONE, name: 'SE FUE LA LUZ', line: 'CORTA HACIA DONDE DICE LA FLECHA', phrases: 7, pool: [1, 3, 4, 5, 6], double: .6, up: 1.75, oro: .4, acople: 1.2, cubata: .2, maxi: .2, maleta: .3, flecha: .32, loss: 14, dark: true },
  { ...NONE, name: 'LLUEVEN VINILOS', line: 'AHORA TAMBIÉN CAEN DEL TECHO', phrases: 7, pool: [2, 3, 4, 5, 6, 7], double: .75, up: 1.65, oro: .4, acople: 1.5, cubata: .25, maxi: .35, maleta: .35, flecha: .12, rain: .5, loss: 15 },
  { ...NONE, name: 'SESIÓN DE MAXIS', line: 'TRES TAJOS A CADA UNO', phrases: 7, pool: [1, 2, 3, 5], double: .55, up: 1.8, oro: .35, acople: 1.2, cubata: .2, maxi: .85, maleta: .2, loss: 14 },
  { ...NONE, name: 'FIEBRE DEL ORO', line: 'MUCHO DORADO Y MUCHO ACOPLE', phrases: 7, pool: [2, 3, 4, 6, 7], double: .65, up: 1.65, oro: .75, acople: 2.2, cubata: .2, maxi: .15, maleta: .2, loss: 15 },
]
const LAST: Tema = { ...NONE, name: 'EL ÚLTIMO', line: '', phrases: 7, pool: [3, 4, 5, 6, 7], double: .9, up: 1.55, oro: .45, acople: 1.8, cubata: .25, maxi: .4, maleta: .45, flecha: .18, rain: .25, loss: 16 }
export const TRACKS = 6
/** A number from other numbers: the same ones always give the same one. */
export function mix(...parts: number[]) { let h = 2166136261; for (const p of parts) { h ^= p | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15 } return (h >>> 0) % 2147483646 + 1 }
/** The order of the night: which tracks, which bosses. */
export function planOf(code: number, mode: NightMode = 'libre'): Tema[] {
  const at = (slot: number, size: number) => mix(code, 77, slot) % size, first = at(3, LATE.length), second = (first + 1 + at(4, LATE.length - 1)) % LATE.length
  const middle: BossId = at(2, 2) ? 'bola' : 'rallado', final: BossId = at(5, 2) ? 'altavoz' : 'master'
  const plan = [OPEN, EARLY[at(1, EARLY.length)], { ...PEAK, boss: middle, line: `AL FINAL TE ESPERA ${BOSSES[middle].name}` }, LATE[first], LATE[second], { ...LAST, boss: final, line: `TODO A LA VEZ Y ${BOSSES[final].name}` }]
  return mode === 'dificil' ? plan.map(t => ({ ...t, up: t.up * .92, acople: t.acople * 1.2 + .2, double: Math.min(1, t.double + .2), loss: t.loss * 1.15 })) : plan
}
/** The hard night pays half as much again. */
export const HARD_POINTS = 1.5
/** Madrid's date as AAAAMMDD: the night of today changes at midnight there, for everyone at once. */
export const nightDay = (now = new Date()) => Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now).replaceAll('-', ''))
export const daySeed = (day: number) => mix(day, 2026)
/** Throwing figures, eight beats long: [beat, from, to]. */
const FIGURES: readonly (readonly [number, number, number])[][] = [
  [[0, 0, 0], [2, -.5, -.4], [4, .5, .4], [6, 0, .1]],
  [[0, -.45, -.35], [0, .45, .35], [4, -.7, -.5], [4, .7, .5]],
  [[0, -.7, -.62], [0, 0, 0], [0, .7, .62], [4, -.35, -.35], [4, .35, .35]],
  [[0, -.75, -.6], [.5, -.35, -.3], [1, 0, 0], [1.5, .35, .3], [2, .75, .6], [5, .4, .4], [5, -.4, -.4]],
  [[0, -.85, .5], [0, .85, -.5], [3, -.85, .3], [3, .85, -.3], [6, 0, 0]],
  [[0, -.4, -.4], [.5, -.4, -.4], [1, -.4, -.4], [4, .4, .4], [4.5, .4, .4], [5, .4, .4]],
  [[0, -.72, -.62], [0, -.24, -.2], [0, .24, .2], [0, .72, .62], [4, -.5, -.5], [4, 0, 0], [4, .5, .5]],
  [[0, -.6, -.6], [1, .6, .6], [2, -.3, -.3], [3, .3, .3], [4, -.6, -.5], [5, .6, .5], [6, 0, 0]],
]
export const UPGRADES: Record<UpgradeId, { name: string; text: string; max: number }> = {
  filo: { name: 'DOBLE FILO', text: 'Tu tajo es más ancho.', max: 2 },
  aguja: { name: 'AGUJA FINA', text: 'Cortes limpios más fáciles y con más puntos.', max: 2 },
  cascos: { name: 'CASCOS', text: 'Aguantas dos acoples sin daño.', max: 3 },
  oro: { name: 'MANO DE ORO', text: 'Salen más vinilos dorados.', max: 2 },
  barra: { name: 'BARRA LIBRE', text: 'La pista sube 35 ahora y salen más cubatas.', max: 3 },
  fiel: { name: 'PÚBLICO FIEL', text: 'Cada disco perdido echa a menos gente.', max: 2 },
  graves: { name: 'MÁS GRAVES', text: 'El DROP dura más y se carga antes.', max: 2 },
  eco: { name: 'ECO', text: 'Cada diez cortes, una onda corta lo que tengas cerca.', max: 2 },
}
export const PAIRS: Record<PairId, { of: readonly [UpgradeId, UpgradeId]; name: string; text: string }> = {
  onda: { of: ['filo', 'eco'], name: 'ONDA EXPANSIVA', text: 'El eco llega casi al doble de lejos.' },
  pulso: { of: ['aguja', 'oro'], name: 'PULSO DE ORO', text: 'Un dorado bien centrado vale el doble.' },
  after: { of: ['graves', 'barra'], name: 'AFTER', text: 'Durante el DROP vuelve mucha más gente.' },
  familia: { of: ['cascos', 'fiel'], name: 'LA FAMILIA', text: 'Cada acople parado con cascos trae gente.' },
  resaca: { of: ['graves', 'eco'], name: 'RESACA', text: 'Al acabar el DROP, una onda corta lo que quede.' },
}
export const RADIUS: Record<Kind, number> = { vinilo: 1.02, mini: .66, oro: 1, maxi: 1.6, maleta: 1.15, acople: 1, cubata: .85, flecha: 1.12 }
const POINTS: Record<Kind, number> = { vinilo: 100, mini: 40, oro: 300, maxi: 60, maleta: 150, acople: 0, cubata: 100, flecha: 200 }
export const DROP_MS = 6000, JAM_MS = 700, SHOP_COUNT = 3, START_ENERGY = 80
export const MEDALS = { oro: 1_500_000, plata: 500_000, bronce: 100_000 } as const
export type Medal = keyof typeof MEDALS
export const medalOf = (score: number): Medal | null => score >= MEDALS.oro ? 'oro' : score >= MEDALS.plata ? 'plata' : score >= MEDALS.bronce ? 'bronce' : null

const random = (g: Night) => { g.seed = g.seed * 48271 % 2147483647; return g.seed / 2147483647 }
/** The script: reseeded for every phrase, boss and shop, so everybody gets the same night. */
const scripted = (g: Night, ...where: number[]) => { g.script = mix(g.code, ...where) }
const told = (g: Night) => { g.script = g.script * 48271 % 2147483647; return g.script / 2147483647 }
const pick = <T,>(g: Night, list: readonly T[]) => list[Math.floor(told(g) * list.length) % list.length]
const has = (g: Night, id: UpgradeId) => g.upgrades[id] ?? 0
export const paired = (g: Pick<Night, 'upgrades'>, id: PairId) => PAIRS[id].of.every(u => (g.upgrades[u] ?? 0) > 0)
/** The pair that choosing this upgrade would complete now. */
export const completes = (g: Pick<Night, 'upgrades'>, id: UpgradeId) => (Object.keys(PAIRS) as PairId[]).find(p => !g.upgrades[id] && PAIRS[p].of.includes(id) && PAIRS[p].of.every(u => u === id || (g.upgrades[u] ?? 0) > 0))
export const multiplier = (g: Pick<Night, 'combo'>) => Math.min(5, 1 + Math.floor(g.combo / 8))
export const dropping = (g: Night) => g.dropUntil > g.time
/** Portrait fields are 16 tall, landscape ones 9: records keep a thumb-friendly size in both. */
export function fieldSize(width: number, height: number) { const h = width >= height ? 9.1 : 16; return { w: h * width / Math.max(1, height), h } }

export function createNight(seed: number, w: number, h: number, bpm = 120, exactBeat = true, latency = 0, mode: NightMode = 'libre'): Night {
  const code = Math.max(1, Math.floor(seed) % 2147483647)
  const g: Night = {
    mode, plan: planOf(code, mode), code, script: code, seed: code, w, h, phase: 'intro', phaseAt: 0, time: 0, flight: 0, beatMs: 60_000 / bpm, exactBeat, latency,
    tema: 0, score: 0, combo: 0, best: 0, energy: mode === 'dificil' ? 75 : START_ENERGY, flow: 0, dropUntil: 0, slowUntil: 0, stopUntil: 0, jam: 0, keyAt: 0,
    discs: [], boss: null, queue: [], beat: 0, phrase: 0, nextFree: 0, upgrades: {}, offer: [], shield: 0, stroke: null, met: [], temaMisses: 0, ids: 1, fx: [],
    stats: { cuts: 0, misses: 0, perfects: 0, beats: 0, bestMulti: 0, drops: 0, bosses: 0, golds: 0, clean: 0 },
  }
  g.fx.push({ type: 'tema', tema: 0 })
  return g
}

/**
 * Every screen plays the same night: records fly inside a lane as wide as a hand can sweep, however wide
 * the picture is. Otherwise a phone on its side (three times wider) was far harder for the same table.
 */
export const LANE = 4.6
export const laneOf = (g: Pick<Night, 'w'>) => Math.min(1, LANE / (g.w / 2))

/** Where a record is seen, and how deep it still is. */
export function place(d: Disc, flight: number) {
  const t = Math.max(0, flight - d.born) / 1000, u = Math.min(1.1, t / d.life), v = t - d.up
  const near = Math.min(1, t / Math.max(.2, d.up * .8))
  return { x: d.x0 + (d.x1 - d.x0) * u, y: d.apex - d.gravity * v * v / 2, k: 1 + (d.k0 - 1) * (1 - near) ** 1.7, t }
}
function launch(g: Night, kind: Kind, x0: number, x1: number, options: { rain?: boolean; free?: boolean; /** x0 and x1 are already places on screen, not in the lane. */ placed?: boolean; dir?: number; y?: number; k?: number; upBeats?: number; apex?: number; /** Already decided by the script. */ roll?: number } = {}) {
  if (!options.placed) { const lane = laneOf(g); x0 *= lane; x1 *= lane }
  const portrait = g.h > g.w, beat = g.beatMs / 1000
  const y0 = options.y ?? (options.rain ? 1.08 : portrait ? .34 : .3), apex = options.rain ? 1.08 : options.apex ?? (portrait ? .7 : .68) + (options.roll ?? random(g)) * .1
  // The top of the arc always lands on a beat; gravity follows from the climb.
  const up = options.rain ? 0 : (options.upBeats ?? g.plan[g.tema].up) * beat
  const gravity = options.rain ? 2 * 1.2 / (4.4 * beat) ** 2 : 2 * Math.max(.05, apex - y0) / up ** 2
  const life = up + Math.sqrt(2 * (apex + .1) / gravity)
  const edge = 1 - RADIUS[kind] / (g.w / 2) * .8, clamp = (x: number) => Math.max(-edge, Math.min(edge, x))
  g.discs.push({
    id: g.ids++, kind, skin: Math.floor(random(g) * 4), born: g.flight, up, life, gravity, x0: clamp(x0), x1: clamp(x1), y0, apex,
    k0: options.k ?? (options.rain ? 1.25 : 2.7), spin: (random(g) - .5) * 5, r: RADIUS[kind], hp: kind === 'maxi' ? 3 : 1, hitAt: -1000, free: options.free ?? (kind === 'mini' || kind === 'cubata' || kind === 'acople'), dir: options.dir,
  })
  if (!options.rain && !options.free) g.fx.push({ type: 'throw', x: x0, kind })
  if (!g.met.includes(kind)) { g.met.push(kind); g.fx.push({ type: 'meet', kind }) }
}
function writePhrase(g: Night) {
  const tema = g.plan[g.tema], base = g.phrase * 8, calm = g.tema === 0 && g.phrase === 0
  scripted(g, 1, g.tema, g.phrase)
  const add = (figure: (typeof FIGURES)[number], shift: number, scale: number) => {
    const flip = told(g) < .5 ? -1 : 1
    const list = figure.map(([beat, a, b]) => ({ beat: base + beat + shift, x0: a * flip * scale, x1: b * flip * scale, kind: 'vinilo' as Kind, rain: told(g) < tema.rain, dir: undefined as number | undefined }))
    if (!calm) for (const [kind, chance] of [['oro', tema.oro], ['maleta', tema.maleta], ['maxi', tema.maxi]] as const) if (told(g) < chance) {
      const free = list.filter(e => e.kind === 'vinilo'); if (!free.length) break
      const e = pick(g, free); e.kind = kind; if (kind !== 'oro') { e.rain = false; e.x0 *= .6; e.x1 *= .6 }
    }
    for (const e of list) if (e.kind === 'vinilo' && told(g) < tema.flecha) { e.kind = 'flecha'; e.dir = Math.floor(told(g) * 4) * Math.PI / 2 }
    g.queue.push(...list)
  }
  add(calm ? FIGURES[0] : FIGURES[pick(g, tema.pool)], 0, 1)
  if (g.phrase > 0 && told(g) < tema.double) add(pick(g, [FIGURES[0], FIGURES[1]]), 1.5, .8)
  // Feedback speakers travel in the gaps: half a beat away from the records and to one side.
  let speakers = tema.acople; while (speakers > 0) { if (told(g) < speakers) { const x = (told(g) < .5 ? -1 : 1) * (.15 + told(g) * .65); g.queue.push({ beat: base + pick(g, [.75, 2.75, 4.75, 6.75]), x0: x, x1: -x * .6, kind: 'acople', rain: false }) } speakers -= 1 }
  for (const e of g.queue) e.roll ??= told(g)
  // What your upgrades add comes last, so it moves nothing else: the night of today is the same for everyone.
  const drink = told(g), from = told(g) - .5, to = told(g) - .5, plain = g.queue.filter(e => e.kind === 'vinilo' && e.beat >= base)
  if (drink < tema.cubata + has(g, 'barra') * .15) g.queue.push({ beat: base + 3, x0: from, x1: to, kind: 'cubata', rain: false, roll: drink })
  if (plain.length && told(g) < has(g, 'oro') * .45) pick(g, plain).kind = 'oro'
  g.queue.sort((a, b) => a.beat - b.beat); g.phrase++
}

function setPhase(g: Night, phase: Phase) { g.phase = phase; g.phaseAt = g.time }
function hurt(g: Night, amount: number) {
  if (dropping(g)) return
  g.energy = Math.max(0, g.energy - amount)
  if (g.energy <= 0) { setPhase(g, 'over'); g.stroke = null; g.fx.push({ type: 'over' }) }
}
function breakCombo(g: Night) { g.combo = 0 }
function chargeFlow(g: Night, amount: number) {
  if (dropping(g) || g.flow >= 100) return
  g.flow = Math.min(100, g.flow + amount * (1 + has(g, 'graves') * .3)); if (g.flow >= 100) g.fx.push({ type: 'ready' })
}
function closeStroke(g: Night) {
  const s = g.stroke; if (!s) return
  if (s.count >= 3) { const points = s.count * s.count * 25 * worth(g) * multiplier(g) * (dropping(g) ? 2 : 1); g.score += points; g.stats.bestMulti = Math.max(g.stats.bestMulti, s.count); chargeFlow(g, s.count * 2); g.fx.push({ type: 'multi', count: s.count, points, x: s.x, y: s.y }) }
  s.count = 0
}

export function trigger(g: Night) {
  if (g.phase !== 'play' || g.flow < 100 || dropping(g)) return false
  g.flow = 0; g.dropUntil = g.time + DROP_MS + has(g, 'graves') * 2000; g.nextFree = g.time; g.stats.drops++
  for (const d of g.discs) if (d.kind === 'acople') { d.kind = 'oro'; d.r = RADIUS.oro; d.free = true }
  g.fx.push({ type: 'drop' }); return true
}
export function choose(g: Night, index: number) {
  const id = g.offer[index]; if (g.phase !== 'shop' || !id) return false
  const pair = completes(g, id); g.upgrades[id] = has(g, id) + 1
  if (id === 'cascos') g.shield += 2
  if (id === 'barra') g.energy = Math.min(100, g.energy + 35)
  g.offer = []; g.tema++; g.beat = 0; g.phrase = 0; g.queue = []; g.discs = []; g.temaMisses = 0
  setPhase(g, 'intro'); g.fx.push({ type: 'tema', tema: g.tema }); if (pair) g.fx.push({ type: 'pair', id: pair }); return true
}

const ANGLES = [0, Math.PI / 4, Math.PI / 2, Math.PI * 3 / 4]
function summon(g: Night) {
  const id = g.plan[g.tema].boss!, kind = BOSSES[id], hp = kind.hp + (g.mode === 'dificil' ? 2 : 0)
  g.boss = { id, chain: false, hp, max: hp, r: Math.min(g.w * .33, g.h * .27), x: 0, y: .6, angle: 0, open: false, at: g.time + g.beatMs * 4, until: 0, born: g.time, hurtAt: -1000, last: -1, scars: [] }
  g.fx.push({ type: 'boss' })
}
function bossThrow(g: Night, angry: boolean) {
  const count = g.tema > 3 ? 3 : 2
  for (let i = 0; i < count; i++) { const x = (i - (count - 1) / 2) * 1.1 / Math.max(1, count - 1) + (random(g) - .5) * .2; launch(g, 'vinilo', x * .5, x * 1.4, { y: .5, k: 1.5, apex: .72, upBeats: 1 }) }
  if (angry) launch(g, 'acople', 0, random(g) < .5 ? -.5 : .5, { y: .5, k: 1.5, apex: .8, upBeats: 1.5 })
}
function advanceBoss(g: Night) {
  const b = g.boss!, tema = g.plan[g.tema], kind = BOSSES[b.id]
  b.r = Math.min(g.w * .33, g.h * .27); b.x = Math.sin((g.time - b.born) / 1000 * kind.pace) * kind.sway
  if (dropping(g) && !b.open) b.at = Math.min(b.at, g.time + 200)
  if (!b.open && g.time >= b.at) { scripted(g, 2, g.tema, b.max - b.hp, b.scars.length); let next = Math.floor(told(g) * 4); if (next === b.last) next = (next + 1) % 4; b.last = next; b.angle = ANGLES[next]; b.open = true; b.until = g.time + (b.chain ? 4 : kind.beats) * g.beatMs; g.fx.push({ type: 'bossLine' }) }
  else if (b.open && g.time >= b.until) { b.open = false; b.chain = false; b.at = g.time + g.beatMs * 4; g.fx.push({ type: 'bossMiss' }); breakCombo(g); hurt(g, tema.loss + 2); if (g.phase === 'play') bossThrow(g, true) }
}
const worth = (g: Night) => g.mode === 'dificil' ? HARD_POINTS : 1
function hitBoss(g: Night, angle: number) {
  const b = g.boss!, points = 500 * worth(g) * multiplier(g) * (dropping(g) ? 2 : 1), y = b.y
  b.hp--; b.open = false; b.hurtAt = g.time; b.scars.push(b.angle); b.chain = BOSSES[b.id].chain && !b.chain; b.at = g.time + g.beatMs * (b.chain ? .5 : dropping(g) ? 1 : 3)
  g.combo += 2; g.best = Math.max(g.best, g.combo); g.score += points; g.energy = Math.min(100, g.energy + 3); g.stopUntil = g.time + 70; chargeFlow(g, 8)
  g.fx.push({ type: 'bossHit', x: b.x, y, angle, points, left: b.hp })
  if (b.hp > 0) { if (!b.chain) bossThrow(g, false); return }
  const prize = 4000 * worth(g) * (g.tema > 3 ? 2 : 1); g.score += prize; g.stats.bosses++; g.boss = null; g.energy = Math.min(100, g.energy + 20)
  g.discs = g.discs.filter(d => d.kind !== 'acople')
  for (let i = 0; i < 16; i++) launch(g, i % 4 ? 'mini' : 'oro', b.x + (random(g) - .5) * .5 * laneOf(g), (random(g) - .5) * 1.9 * laneOf(g), { free: true, placed: true, y: .55, k: 1, apex: .72 + random(g) * .2, upBeats: 1 + random(g) })
  g.fx.push({ type: 'bossDown', x: b.x, y, points: prize })
}

export function advance(g: Night) {
  if (g.phase === 'over' || g.phase === 'win') return
  g.time += TICK
  const wasDropping = g.dropUntil > g.time - TICK
  const pace = g.time < g.stopUntil ? .06 : (g.slowUntil > g.time ? .5 : 1) * (dropping(g) ? .8 : 1)
  if (g.phase !== 'shop') g.flight += TICK * pace
  if (g.stroke?.count && g.time - g.stroke.last > 320) closeStroke(g)
  if (wasDropping && !dropping(g)) {
    g.fx.push({ type: 'dropEnd' })
    if (g.phase === 'play' && paired(g, 'resaca')) { g.fx.push({ type: 'eco', x: 0, y: .5 }); for (const o of [...g.discs]) if (o.kind !== 'acople') { const q = place(o, g.flight); if (g.discs.includes(o)) cut(g, o, q, .6, 1, true) } }
  }
  if (g.phase === 'intro') { if (g.time - g.phaseAt >= 1500 && Math.floor(g.time / g.beatMs) !== Math.floor((g.time - TICK) / g.beatMs)) { setPhase(g, 'play'); g.beat = 0 } return }
  if (g.phase === 'clear') {
    if (g.time - g.phaseAt < 2600) return
    if (g.tema >= TRACKS - 1) { setPhase(g, 'win'); g.fx.push({ type: 'win' }); return }
    const pool = (Object.keys(UPGRADES) as UpgradeId[]).filter(id => has(g, id) < UPGRADES[id].max); g.offer = []
    scripted(g, 3, g.tema)
    // Once you own half of a pair, the other half is always among the three.
    const half = pool.filter(id => completes(g, id)); if (half.length) { const id = pick(g, half); g.offer.push(id); pool.splice(pool.indexOf(id), 1) }
    while (g.offer.length < SHOP_COUNT && pool.length) g.offer.push(pool.splice(Math.floor(told(g) * pool.length), 1)[0])
    if (half.length && told(g) < .67) g.offer.reverse()
    setPhase(g, 'shop'); g.stroke = null; return
  }
  if (g.phase !== 'play') return
  const tema = g.plan[g.tema]
  if (dropping(g)) {
    // The DROP: gold and black rain from everywhere, nothing to lose.
    while (g.nextFree <= g.time) { const side = random(g) < .5 ? -1 : 1; launch(g, random(g) < .3 ? 'oro' : 'vinilo', side * random(g) * .9, side * (random(g) - .5) * 1.4, { free: true, y: -.08, k: 1, apex: .45 + random(g) * .4, upBeats: 1.5 }); g.nextFree += g.beatMs / 3 }
  } else if (!g.boss) {
    g.beat += TICK / g.beatMs
    if (g.phrase < tema.phrases && g.beat >= g.phrase * 8 - .5) writePhrase(g)
    while (g.queue.length && g.queue[0].beat <= g.beat) { const e = g.queue.shift()!; launch(g, e.kind, e.x0, e.x1, { rain: e.rain, dir: e.dir, roll: e.roll }) }
  }
  if (g.boss) advanceBoss(g)
  g.discs = g.discs.filter(d => {
    if (g.phase !== 'play' || g.flight - d.born < d.life * 1000) return true
    if (d.free || dropping(g)) return false
    g.stats.misses++; g.temaMisses++; breakCombo(g); g.fx.push({ type: 'miss', x: d.x1 }); hurt(g, tema.loss * (1 - has(g, 'fiel') * .3)); return false
  })
  if (g.phase !== 'play' || dropping(g)) return
  if (g.phrase >= tema.phrases && !g.queue.length && !g.discs.some(d => d.kind !== 'acople')) {
    if (tema.boss && g.stats.bosses < (g.tema > 3 ? 2 : 1)) { if (!g.boss) summon(g); return }
    closeStroke(g); const clean = g.temaMisses === 0, bonus = Math.round(g.energy) * 20 + (clean ? 3000 : 0)
    g.score += bonus; if (clean) g.stats.clean++; g.energy = Math.min(100, g.energy + 10); g.discs = []; setPhase(g, 'clear'); g.fx.push({ type: 'clear', bonus, clean })
  }
}

function distance(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}
export function beatError(g: Night) { const t = (g.time - g.latency) % g.beatMs; return Math.min(Math.abs(t), Math.abs(g.beatMs - t)) }

function cut(g: Night, d: Disc, p: { x: number; y: number; k: number }, angle: number, offset: number, echo = false) {
  const clean = !echo && offset < .3 + has(g, 'aguja') * .15, beat = !echo && g.exactBeat && beatError(g) <= 85
  const judge: Judge = clean && (beat || !g.exactBeat) ? 'perfecto' : beat ? 'beat' : clean ? 'limpio' : 'ok'
  d.hp--; d.hitAt = g.time; const whole = d.hp > 0, before = multiplier(g)
  g.combo++; g.best = Math.max(g.best, g.combo); g.stats.cuts++
  if (beat) g.stats.beats++; if (judge === 'perfecto') g.stats.perfects++
  // Points only look at the cut: being on the beat can't be judged with the real songs, and every night shares one table.
  const quality = (clean ? 1.75 + has(g, 'aguja') * .5 : 1) * (clean && d.kind === 'oro' && paired(g, 'pulso') ? 2 : 1) * worth(g)
  const points = Math.round((POINTS[d.kind] + (d.kind === 'maxi' && !whole ? 400 : 0)) * quality * multiplier(g) * (dropping(g) ? 2 : 1))
  g.score += points; g.energy = Math.min(100, g.energy + (dropping(g) ? paired(g, 'after') ? .5 : .15 : d.kind === 'oro' ? 1.6 : d.kind === 'mini' ? .1 : .5)); chargeFlow(g, d.kind === 'mini' ? .6 : clean ? 2.6 : 2)
  if (multiplier(g) > before) g.fx.push({ type: 'level', times: multiplier(g) })
  if (g.stroke && !echo) { g.stroke.count++; g.stroke.last = g.time; g.stroke.x = p.x; g.stroke.y = p.y; if (g.stroke.count === 3) g.stopUntil = g.time + 60 }
  const v = g.flight - d.born - d.up * 1000
  g.fx.push({ type: 'cut', id: d.id, kind: d.kind, skin: d.skin, x: p.x, y: p.y, k: p.k, r: d.r, angle, vx: (d.x1 - d.x0) / d.life, vy: -d.gravity * v / 1000, points, judge, combo: g.combo, whole })
  if (whole) return
  g.discs = g.discs.filter(o => o !== d)
  if (d.kind === 'oro') g.stats.golds++
  if (d.kind === 'cubata') { g.slowUntil = g.time + 4000; g.fx.push({ type: 'cubata' }) }
  if (d.kind === 'maleta') for (let i = 0; i < 6; i++) launch(g, 'mini', p.x, p.x + (i - 2.5) * .32 * laneOf(g), { free: true, placed: true, y: p.y, k: 1, apex: Math.min(.92, p.y + .12 + random(g) * .12), upBeats: .8 + random(g) * .5 })
  if (!echo && has(g, 'eco') && g.combo % (has(g, 'eco') > 1 ? 6 : 10) === 0) {
    g.fx.push({ type: 'eco', x: p.x, y: p.y })
    for (const o of [...g.discs]) { if (o.kind === 'acople' || o.kind === 'maxi' || g.flight - o.born < 250) continue; const q = place(o, g.flight); if (Math.hypot((q.x - p.x) * g.w / 2, (q.y - p.y) * g.h) < (paired(g, 'onda') ? 6 : 3.4)) cut(g, o, q, angle + .6, 1, true) }
  }
}

export function beginStroke(g: Night, x: number, y: number) { closeStroke(g); g.stroke = { points: [{ x, y, at: g.time }], count: 0, last: 0, x, y, clanked: false } }
export function endStroke(g: Night) { closeStroke(g); g.stroke = null }
/** The blade travels to a new point; everything between the last point and this one is cut. */
export function strokeTo(g: Night, x: number, y: number) {
  const s = g.stroke; if (!s || g.phase !== 'play' || g.time < g.jam) return
  const from = s.points[s.points.length - 1], W = g.w / 2, H = g.h, ax = from.x * W, ay = from.y * H, bx = x * W, by = y * H, length = Math.hypot(bx - ax, by - ay)
  if (length < .1) return
  s.points.push({ x, y, at: g.time }); while (s.points.length > 2 && (g.time - s.points[0].at > 180 || s.points.length > 40)) s.points.shift()
  const angle = Math.atan2(by - ay, bx - ax), reach = 1.1 + has(g, 'filo') * .32
  const order = g.discs.map(d => { const p = place(d, g.flight), px = p.x * W, py = p.y * H; return { d, p, px, py, along: (px - ax) * (bx - ax) + (py - ay) * (by - ay) } }).sort((a, b) => a.along - b.along)
  for (const { d, p, px, py } of order) {
    if (g.phase !== 'play' || g.time < g.jam) return
    if (p.t < .16 || !g.discs.includes(d) || g.time - d.hitAt < 150) continue
    const r = d.r / p.k, gap = distance(px, py, ax, ay, bx, by)
    if (gap > (d.kind === 'acople' ? r * .78 : r * reach + .1)) continue
    if (d.kind === 'acople') {
      g.discs = g.discs.filter(o => o !== d); const shield = g.shield > 0
      g.fx.push({ type: 'acople', x: p.x, y: p.y, shield })
      if (shield) { g.shield--; if (paired(g, 'familia')) g.energy = Math.min(100, g.energy + 10) } else { breakCombo(g); g.flow = g.flow >= 100 ? 100 : g.flow * .6; s.count = 0; g.stroke = null; g.jam = g.time + JAM_MS; hurt(g, 24) }
      continue
    }
    if (d.dir !== undefined && Math.cos(angle - d.dir) < .5) { d.hitAt = g.time; g.fx.push({ type: 'clank', x: p.x, y: p.y }); continue }
    const offset = Math.abs((px - ax) * Math.sin(angle) - (py - ay) * Math.cos(angle)) / r
    cut(g, d, p, angle, offset)
  }
  const b = g.boss
  if (b?.open && g.phase === 'play') {
    const first = s.points[0], cx = b.x * W, cy = b.y * H, fx = first.x * W, fy = first.y * H, chord = Math.hypot(bx - fx, by - fy)
    if (chord > b.r * .9 && distance(cx, cy, fx, fy, bx, by) < b.r * .4) {
      const swing = Math.atan2(by - fy, bx - fx)
      if (Math.abs(Math.cos(swing - b.angle)) > Math.cos(.5)) { hitBoss(g, swing); s.points = [{ x, y, at: g.time }] }
      else if (!s.clanked) { s.clanked = true; g.fx.push({ type: 'clank', x: b.x, y: b.y }) }
    }
  }
}
/**
 * Keyboard: ← and → slash the record on that side; ↑ and ↓ the one in the middle. Arrow records and bosses ask
 * for their own direction. A slash at nothing breaks the combo and leaves the arm out for a moment, so
 * hammering the keys no longer plays the night by itself.
 */
export const KEY_MS = 190, KEY_MISS_MS = 520
export function keySlash(g: Night, angle: number) {
  if (g.phase !== 'play' || g.time < g.jam || g.time < g.keyAt) return
  const dx = Math.cos(angle), dy = Math.sin(angle), W = g.w / 2, side = Math.abs(dx) > .5 ? Math.sign(dx) : 0, lane = laneOf(g)
  const b = g.boss
  if (b?.open) {
    if (side ? b.angle < 1 : b.angle > 1) { g.keyAt = g.time + KEY_MS; hitBoss(g, b.angle) }
    else { g.keyAt = g.time + KEY_MISS_MS; g.fx.push({ type: 'clank', x: b.x, y: b.y }) }
    return
  }
  const seen = g.discs.filter(d => d.kind !== 'acople' && g.flight - d.born > 350 && g.time - d.hitAt > 150).map(d => ({ d, p: place(d, g.flight) }))
    .filter(({ d, p }) => d.dir !== undefined ? Math.cos(angle - d.dir) > .5 : side ? p.x * side > .12 * lane : Math.abs(p.x) < .42 * lane)
  const target = seen.sort((a, b) => (a.d.born + a.d.life * 1000) - (b.d.born + b.d.life * 1000))[0]
  if (!target) { g.keyAt = g.time + KEY_MISS_MS; if (g.discs.length) breakCombo(g); g.fx.push({ type: 'swish' }); return }
  g.keyAt = g.time + KEY_MS
  const { p } = target, l = .3
  beginStroke(g, p.x - dx * l / W, p.y - dy * l / g.h); strokeTo(g, p.x + dx * l / W, p.y + dy * l / g.h); endStroke(g)
}
export function resize(g: Night, w: number, h: number) { g.w = w; g.h = h; g.stroke = null }

const KEY = 'danz-groove-night-v1'
/** The hard night keeps its own record. */
export const nightKey = (music: string, mode: NightMode) => mode === 'dificil' ? `${music}-dificil` : music
export type NightRecord = { best: number; tema: number; wins: number; seen: Kind[] }
export function readNight(music = 'practice'): NightRecord {
  const empty: NightRecord = { best: 0, tema: 0, wins: 0, seen: [] }
  try {
    const v = JSON.parse(localStorage.getItem(`${KEY}-${music}`) ?? 'null'), n = (x: unknown, max: number) => Number.isSafeInteger(x) && (x as number) >= 0 && (x as number) <= max ? x as number : 0
    return v && typeof v === 'object' ? { best: n(v.best, 10_000_000), tema: n(v.tema, TRACKS), wins: n(v.wins, 100_000), seen: Array.isArray(v.seen) ? v.seen.filter((k: unknown): k is Kind => typeof k === 'string' && k in RADIUS) : [] } : empty
  } catch { return empty }
}
export function saveNight(r: NightRecord, music = 'practice') { try { localStorage.setItem(`${KEY}-${music}`, JSON.stringify(r)) } catch { /* Optional local record. */ } }
/** The shared table of each kind of night. */
export const BOARD_OF = { libre: 'vinyl-cut', hoy: 'vinyl-cut-hoy', dificil: 'vinyl-cut-dificil' } as const satisfies Record<NightMode, string>
/** Today's own best, apart from the free nights. */
export const DAY_KEY = 'danz-groove-night-day-v1'
export function readDay(day = nightDay()) { try { const v = JSON.parse(localStorage.getItem(DAY_KEY) ?? 'null'); return v && v.day === day && Number.isSafeInteger(v.best) && v.best > 0 && v.best <= 10_000_000 ? v.best as number : 0 } catch { return 0 } }
export function saveDay(day: number, score: number) { const best = Math.max(score, readDay(day)); try { localStorage.setItem(DAY_KEY, JSON.stringify({ day, best })) } catch { /* Optional local record. */ } return best }
/** The hard night opens once you have closed one, with any music. */
export const hardOpen = () => ['practice', 'funky', 'wthimh'].some(music => readNight(music).wins > 0)
export function recordNight(g: Night, before: NightRecord): NightRecord { return { best: Math.max(before.best, g.score), tema: Math.max(before.tema, g.tema + 1), wins: before.wins + (g.phase === 'win' ? 1 : 0), seen: [...new Set([...before.seen, ...g.met])] } }
