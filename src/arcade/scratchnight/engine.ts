/**
 * SCRATCH · you hold the record. Pure rules with a seed: the 3D scene and the sound only read this state.
 * Marks fly to the needle with a direction; the plate has to START moving that way when they arrive.
 * Turning a finger round and round is one single start, so it no longer plays the session by itself.
 */
export const TICK = 10
export type Dir = 1 | -1
export type Judge = 'perfecto' | 'bien'
/** `len` > 0: a long mark, the plate must keep travelling that way until it ends. */
export type Mark = { id: number; at: number; dir: Dir; len: number; hit: boolean; kept: number }
export type Phase = 'intro' | 'play' | 'clear' | 'over' | 'win'
export type Fx =
  | { type: 'hit'; judge: Judge; dir: Dir; points: number; combo: number; late: number } | { type: 'long'; points: number; clean: boolean }
  | { type: 'miss'; why: 'tarde' | 'alreves' | 'suelta' } | { type: 'noise' } | { type: 'free'; dir: Dir; points: number; beat: boolean }
  | { type: 'ready' } | { type: 'drop' } | { type: 'dropEnd' } | { type: 'level'; times: number }
  | { type: 'tema'; tema: number } | { type: 'clear'; bonus: number; clean: boolean } | { type: 'over' } | { type: 'win' }
export type Scratch = {
  seed: number; phase: Phase; phaseAt: number; time: number; beatMs: number; latency: number
  tema: number; score: number; combo: number; best: number; energy: number; flow: number; dropUntil: number; freeAt: number
  marks: Mark[]; long: Mark | null; /** First beat of the track, in ms. */ from: number; phrase: number; last: number; lastDir: Dir
  /** The hand: how far it has travelled without stopping or turning back. */
  hand: { down: boolean; run: number; since: number; moved: number; fired: boolean }
  /** Radians, for the picture. */ angle: number; speed: number
  temaMisses: number; ids: number; fx: Fx[]
  stats: { hits: number; perfects: number; misses: number; noises: number; longs: number; drops: number; clean: number }
}

/** Four beats each: [beat, length in beats]. Later tracks take harder ones. */
const CELLS: readonly (readonly (readonly [number, number])[])[] = [
  [[0, 0], [2, 0]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 1.5], [2, 0], [3, 0]],
  [[0, 0], [1, 0], [2, 0], [2.5, 0], [3, 0]],
  [[0, 0], [.5, 0], [1, 0], [2, 1.5]],
  [[0, 0], [1.5, 0], [3, 0]],
  [[0, 0], [.5, 0], [1, 0], [2, 0], [2.5, 0], [3, 0]],
  [[0, 0], [1.5, 0], [2, 0], [3, 0], [3.5, 0]],
  [[0, 0], [.75, 0], [1.5, 0], [2, 1.5]],
  [[0, 0], [.5, 0], [1, 0], [1.5, 0], [2, 0], [3, 0]],
  [[0, 0], [.25, 0], [.5, 0], [2, 0], [2.5, 0], [3, 0]],
  [[.5, 0], [1.5, 0], [2.5, 0], [3.5, 0]],
  [[0, 0], [.75, 0], [1.5, 0], [2.25, 0], [3, 0]],
  [[0, 0], [.5, 0], [1, 0], [1.5, 0], [2, 0], [2.25, 0], [2.5, 0], [3, 0]],
]
export const TEMAS = [
  { name: 'CALIENTA', line: 'EMPUJA CUANDO LA MARCA TOQUE LA AGUJA', phrases: 5, cells: [0, 1, 2, 3], same: 0, loss: 6, room: 0 },
  { name: 'IDA Y VUELTA', line: 'LARGAS: NO PARES EL PLATO', phrases: 5, cells: [2, 3, 4, 5, 6], same: .15, loss: 9, room: 1 },
  { name: 'A CONTRATIEMPO', line: 'ESCUCHA ANTES DE EMPUJAR', phrases: 6, cells: [5, 6, 7, 8, 9, 12], same: .25, loss: 10, room: 3 },
  { name: 'MANO LOCA', line: 'TODO LO QUE SABES, SEGUIDO', phrases: 6, cells: [7, 9, 10, 11, 13, 14], same: .25, loss: 11, room: 5 },
] as const
export const PERFECT_MS = 50, GOOD_MS = 110, START_RAD = .06, REST_MS = 75, DROP_BEATS = 12, START_ENERGY = 80, LEAD_BEATS = 4
export const MEDALS = { oro: 110_000, plata: 60_000, bronce: 20_000 } as const
export type Medal = keyof typeof MEDALS
export const medalOf = (score: number): Medal | null => score >= MEDALS.oro ? 'oro' : score >= MEDALS.plata ? 'plata' : score >= MEDALS.bronce ? 'bronce' : null
export const multiplier = (g: Pick<Scratch, 'combo'>) => Math.min(5, 1 + Math.floor(g.combo / 8))
export const dropping = (g: Pick<Scratch, 'dropUntil' | 'time'>) => g.dropUntil > g.time
/** What the player hears, not what the clock says. */
const heard = (g: Scratch) => g.time - g.latency

const random = (g: Scratch) => { g.seed = g.seed * 48271 % 2147483647; return g.seed / 2147483647 }

export function createScratch(seed: number, bpm = 120, latency = 0): Scratch {
  return {
    seed: Math.max(1, Math.floor(seed) % 2147483647), phase: 'intro', phaseAt: 0, time: 0, beatMs: 60_000 / bpm, latency,
    tema: 0, score: 0, combo: 0, best: 0, energy: START_ENERGY, flow: 0, dropUntil: 0, freeAt: 0,
    marks: [], long: null, from: 0, phrase: 0, last: -1, lastDir: -1, hand: { down: false, run: 0, since: 0, moved: -1000, fired: false }, angle: 0, speed: 0,
    temaMisses: 0, ids: 1, fx: [{ type: 'tema', tema: 0 }], stats: { hits: 0, perfects: 0, misses: 0, noises: 0, longs: 0, drops: 0, clean: 0 },
  }
}

/** Eight new beats: two cells, never the same twice in a row, and directions that a hand can really do. */
function writePhrase(g: Scratch) {
  const tema = TEMAS[g.tema], base = g.from + g.phrase * 8 * g.beatMs; let before = -9
  for (const half of [0, 4]) {
    let cell = tema.cells[Math.floor(random(g) * tema.cells.length)]
    if (cell === g.last) cell = tema.cells[(tema.cells.indexOf(cell as never) + 1) % tema.cells.length]
    if (g.tema === 0 && g.phrase === 0) cell = half ? 1 : 0
    g.last = cell
    for (const [beat, len] of CELLS[cell]) {
      const at = half + beat, far = at - before >= 1, dir: Dir = far && random(g) < tema.same ? g.lastDir : g.lastDir === 1 ? -1 : 1
      g.marks.push({ id: g.ids++, at: base + at * g.beatMs, dir, len: len * g.beatMs, hit: false, kept: 0 }); g.lastDir = dir; before = at + len
    }
  }
  g.phrase++
}
/** The first phrase is a rehearsal: mistakes there cost no people. */
export const rehearsal = (g: Pick<Scratch, 'tema' | 'time' | 'from' | 'beatMs'>) => g.tema === 0 && g.time < g.from + 8 * g.beatMs - g.beatMs / 2

function setPhase(g: Scratch, phase: Phase) { g.phase = phase; g.phaseAt = g.time }
function hurt(g: Scratch, amount: number) {
  if (dropping(g) || rehearsal(g)) return
  g.energy = Math.max(0, g.energy - amount); if (g.energy <= 0) { setPhase(g, 'over'); g.marks = []; g.long = null; g.fx.push({ type: 'over' }) }
}
function miss(g: Scratch, why: 'tarde' | 'alreves' | 'suelta') { g.combo = 0; g.stats.misses++; g.temaMisses++; g.fx.push({ type: 'miss', why }); hurt(g, TEMAS[g.tema].loss * (why === 'suelta' ? .5 : 1)) }
function charge(g: Scratch, amount: number) { if (dropping(g) || g.flow >= 100) return; g.flow = Math.min(100, g.flow + amount); if (g.flow >= 100) g.fx.push({ type: 'ready' }) }

/** The plate has just started to travel in `dir`; `at` is when it began. */
function strike(g: Scratch, dir: Dir, at: number) {
  if (g.phase !== 'play') return
  if (dropping(g)) {
    // The DROP is yours: every honest stroke pays, and more on the half beat.
    if (g.time < g.freeAt) return
    const off = (at - g.from) % (g.beatMs / 2), beat = Math.min(Math.abs(off), g.beatMs / 2 - Math.abs(off)) <= PERFECT_MS, points = (beat ? 160 : 60) * multiplier(g)
    g.freeAt = g.time + 110; g.score += points; g.fx.push({ type: 'free', dir, points, beat }); return
  }
  const mark = g.marks.find(m => !m.hit && Math.abs(m.at - at) <= GOOD_MS)
  if (!mark) {
    // Between phrases you may play with the record; in the middle of one, extra strokes are noise.
    if (g.long || !g.marks.some(m => !m.hit && Math.abs(m.at - at) < g.beatMs)) return
    g.combo = 0; g.stats.noises++; g.fx.push({ type: 'noise' }); hurt(g, 3); return
  }
  if (mark.dir !== dir) { g.marks = g.marks.filter(m => m !== mark); miss(g, 'alreves'); return }
  const late = at - mark.at, judge: Judge = Math.abs(late) <= PERFECT_MS ? 'perfecto' : 'bien', before = multiplier(g)
  mark.hit = true; g.combo++; g.best = Math.max(g.best, g.combo); g.stats.hits++; if (judge === 'perfecto') g.stats.perfects++
  const points = (judge === 'perfecto' ? 150 : 80) * multiplier(g)
  g.score += points; g.energy = Math.min(100, g.energy + (judge === 'perfecto' ? 1.8 : .9)); charge(g, judge === 'perfecto' ? 3.4 : 2)
  g.fx.push({ type: 'hit', judge, dir, points, combo: g.combo, late })
  if (multiplier(g) > before) g.fx.push({ type: 'level', times: multiplier(g) })
  if (mark.len) g.long = mark; else g.marks = g.marks.filter(m => m !== mark)
}

export function grab(g: Scratch) { g.hand = { down: true, run: 0, since: heard(g), moved: -1000, fired: false } }
export function release(g: Scratch) { g.hand.down = false; g.hand.run = 0; g.hand.fired = false }
/** The hand turns the plate (radians, clockwise positive). */
export function turn(g: Scratch, amount: number) {
  const h = g.hand; if (!h.down || !amount) return
  g.angle += amount
  if (h.run && Math.sign(amount) !== Math.sign(h.run)) { h.run = 0; h.fired = false }
  if (!h.run) h.since = heard(g)
  h.run += amount; h.moved = heard(g)
  if (!h.fired && Math.abs(h.run) >= START_RAD) { h.fired = true; strike(g, h.run > 0 ? 1 : -1, h.since) }
}
/** Keyboard and switch players: one press is one stroke; keep it down for the long ones. */
export function press(g: Scratch, dir: Dir) { grab(g); turn(g, START_RAD * dir) }

export function trigger(g: Scratch) {
  if (g.phase !== 'play' || g.flow < 100 || dropping(g)) return false
  g.flow = 0; g.dropUntil = g.time + DROP_BEATS * g.beatMs; g.stats.drops++; g.long = null
  // The marks under the DROP leave with a clean sheet; there is half a beat to breathe afterwards.
  g.marks = g.marks.filter(m => m.at > g.dropUntil + g.beatMs / 2); g.fx.push({ type: 'drop' }); return true
}

export function advance(g: Scratch) {
  if (g.phase === 'over' || g.phase === 'win') return
  const was = dropping(g); g.time += TICK; const now = heard(g), h = g.hand
  if (was && !dropping(g)) g.fx.push({ type: 'dropEnd' })
  // A hand that stops can push again the same way.
  if (h.down && h.run && now - h.moved > REST_MS) { h.run = 0; h.fired = false }
  if (g.phase === 'intro') {
    const bar = g.beatMs * 4
    if (g.time - g.phaseAt >= 1400 && Math.floor(g.time / bar) !== Math.floor((g.time - TICK) / bar)) { setPhase(g, 'play'); g.from = Math.round(g.time / bar) * bar + LEAD_BEATS * g.beatMs; g.phrase = 0; g.temaMisses = 0 }
    return
  }
  if (g.phase === 'clear') {
    if (g.time - g.phaseAt < 2400) return
    if (g.tema >= TEMAS.length - 1) { setPhase(g, 'win'); g.fx.push({ type: 'win' }); return }
    g.tema++; setPhase(g, 'intro'); g.fx.push({ type: 'tema', tema: g.tema }); return
  }
  const tema = TEMAS[g.tema]
  if (g.phrase < tema.phrases && g.time >= g.from + (g.phrase * 8 - LEAD_BEATS) * g.beatMs) { writePhrase(g); if (dropping(g)) g.marks = g.marks.filter(m => m.hit || m.at > g.dropUntil + g.beatMs / 2) }
  const long = g.long
  if (long) {
    if (h.down && Math.sign(h.run) === long.dir && now - h.moved <= REST_MS) long.kept += TICK
    if (now >= long.at + long.len) {
      g.long = null; g.marks = g.marks.filter(m => m !== long); const share = long.kept / long.len
      if (share < .5) miss(g, 'suelta')
      else { const clean = share >= .8, points = Math.round((clean ? 400 : 200) * multiplier(g)); g.score += points; g.stats.longs++; g.energy = Math.min(100, g.energy + 1.5); charge(g, 4); g.fx.push({ type: 'long', points, clean }) }
    }
  }
  for (const m of [...g.marks]) if (g.phase === 'play' && !m.hit && now - m.at > GOOD_MS) { g.marks = g.marks.filter(o => o !== m); miss(g, 'tarde') }
  if (g.phase === 'play' && !g.marks.length && !dropping(g) && g.phrase >= tema.phrases && g.time > g.from + tema.phrases * 8 * g.beatMs) {
    const clean = g.temaMisses === 0, bonus = Math.round(g.energy) * 20 + (clean ? 3000 : 0)
    g.score += bonus; if (clean) g.stats.clean++; g.energy = Math.min(100, g.energy + 12); setPhase(g, 'clear'); g.fx.push({ type: 'clear', bonus, clean })
  }
}

const KEY = 'danz-groove-plate-v1'
export type ScratchRecord = { best: number; tema: number; wins: number }
export function readScratch(music = 'practice'): ScratchRecord {
  const empty = { best: 0, tema: 0, wins: 0 }
  try {
    const v = JSON.parse(localStorage.getItem(`${KEY}-${music}`) ?? 'null'), n = (x: unknown, max: number) => Number.isSafeInteger(x) && (x as number) >= 0 && (x as number) <= max ? x as number : 0
    return v && typeof v === 'object' ? { best: n(v.best, 10_000_000), tema: n(v.tema, TEMAS.length), wins: n(v.wins, 100_000) } : empty
  } catch { return empty }
}
export function saveScratch(g: Scratch, before: ScratchRecord, music = 'practice'): ScratchRecord {
  const after = { best: Math.max(before.best, g.score), tema: Math.max(before.tema, g.tema + 1), wins: before.wins + (g.phase === 'win' ? 1 : 0) }
  try { localStorage.setItem(`${KEY}-${music}`, JSON.stringify(after)) } catch { /* Optional local record. */ }
  return after
}
