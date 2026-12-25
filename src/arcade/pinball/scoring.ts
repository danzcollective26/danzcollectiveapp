/**
 * TWO HANDS JOKANO · pinball rules (design doc docs/grok/ANEXO-TWO-HANDS-JOKANO-DESIGN.md, first prototype).
 * Pure and deterministic: the Phaser table reports hits with a timestamp and this module scores them.
 * Prototype scope: scoring table, chains and multiplier, J-K-O, drop bank, Mini/Super jackpots, ball save,
 * nudges and tilt, three balls, end-of-ball bonus and Jokano Rage. Multiball, mini-playfield and 3D Chaos come later.
 */
import type { Mission, MissionKey, TableText } from './tables'

export type HitKind = 'sling' | 'pop' | 'spinner' | 'drop' | 'ramp' | 'loop' | 'jko' | 'inlane' | 'saucer' | 'mover' | 'kickback' | 'skyramp' | 'toplane' | 'boss'
export type PinballPhase = 'ready' | 'launch' | 'playing' | 'tilt' | 'over'
export type PinballState = {
  phase: PinballPhase
  score: number
  ball: number
  balls: number
  chain: number
  lastMajorAt: number
  multiplier: number
  pops: number
  drops: boolean[]
  banks: number
  jko: [boolean, boolean, boolean]
  miniLit: boolean
  minis: number
  superLit: boolean
  ballSaveUntil: number
  nudges: number
  rage: { until: number; hits: number; multiplier: number } | null
  rageDone: number
  stats: { ramps: number; loops: number; drops: number }
  lastLoopAt: number
  message: string
  best: number
  /** Words of the table being played (letters, mode name, messages). */
  text: TableText
  /** Drop targets in this table's bank. */
  dropCount: number
  /** Session counters behind the missions. */
  counts: Record<MissionKey, number>
  missions: Mission[]
  missionsDone: boolean[]
  /** Multiball: balls in play besides the main one. Every point counts double while it is above 0. */
  extraBalls: number
  /** Difficulty level of the session, 1 to 4. It goes up with progress and never down until the next game. */
  level: number
  /** Difficulty tier of the table, 0 to 2. */
  tier: number
  /** Skill shot: the lit letter while the ball waits in the lane; hitting it right after the launch pays. */
  skill: number
  skillUntil: number
  /** Ball lock (tables with a saucer): letters light the lock, the saucer locks, the second lock starts multiball. */
  lockLit: boolean
  locks: number
  /** Jackpots scored in the current multiball. */
  jackpots: number
  /** Extra ball already given this session (three missions). */
  extraGiven: boolean
  /** Final mode: every point ×3 and each major shot pays a big jackpot until it runs out. */
  wizard: { until: number } | null
  wizardDone: number
  /** The ball in the lane was given back by the ball save: it relaunches by itself with a short save. */
  shootAgain: boolean
  /** Top rollover lanes lit this ball; the flippers move the lit lanes (lane change). */
  topLanes: [boolean, boolean, boolean]
  /** End-of-ball bonus multiplier, raised by completing the top lanes (up to ×5). */
  bonusX: number
  /** Last raised ramp ridden (index and time), for the two-ramp combo. */
  lastRamp: number
  lastRampAt: number
  /** Boss of the table: hits it takes (0 = no boss), hits left, and when it comes back after a defeat. */
  bossMax: number
  bossHp: number
  bossBackAt: number
}

/** Beating a boss pays this much for every hit it takes; it stays away for a while and comes back stronger. */
export const BOSS_BONUS = 50_000, BOSS_REST_MS = 25_000
/** Hits the boss has left right now; 0 while it is away (or on a table without one). */
export const bossLeft = (s: PinballState, now: number) => s.bossHp > 0 ? s.bossHp : s.bossMax && now >= s.bossBackAt ? s.bossMax : 0

export const SKILL_POINTS = 75_000, JACKPOT = 100_000, WIZARD_MS = 45_000

export const MISSION_BONUS = 100_000
/** Combo on tables with two ramps. */
export const COMBO_MS = 8000, COMBO_POINTS = 60_000

export const BALLS = 3, BALL_SAVE_MS = 8000, CHAIN_MS = 4000, MAX_NUDGES = 3, RAGE_MS = 60_000
export const POINTS: Record<HitKind, number> = { sling: 110, pop: 500, spinner: 150, drop: 1000, ramp: 7500, loop: 6000, jko: 2500, inlane: 250, saucer: 5000, mover: 5000, kickback: 2500, skyramp: 15000, toplane: 1000, boss: 10000 }
const MAJOR: HitKind[] = ['ramp', 'loop', 'skyramp']

/**
 * Levels make the table harder as the session goes on (owner's request, 11/12/2026). Progress comes from letter sets,
 * full drop banks and completed modes. Each level speeds the game up, shortens the ball save, opens the side lanes
 * that level 1 keeps closed, and from level 3 a moving target crosses the middle of the table. Points grow with it.
 */
export const LEVELS = [
  { at: 0, speed: 0.8, saveMs: 8000, leftOpen: false, rightOpen: false, mover: 0 },
  { at: 2, speed: 0.86, saveMs: 7000, leftOpen: true, rightOpen: false, mover: 0 },
  { at: 5, speed: 0.92, saveMs: 6000, leftOpen: true, rightOpen: false, mover: 1 },
  { at: 9, speed: 1, saveMs: 4000, leftOpen: true, rightOpen: true, mover: 1.6 },
] as const
export type LevelInfo = { at: number; speed: number; saveMs: number; leftOpen: boolean; rightOpen: boolean; mover: number }
/**
 * Each venue starts harder than the one before (owner's request, 25/12/2026). Tier 0 is LEVELS as it stands; tier 1
 * opens a side lane from the start, and tier 2 opens both and brings out the moving target at once.
 */
const TIERS = [
  { speed: 0, save: 0, left: 2, right: 4, mover: [0, 0, 1, 1.6] },
  { speed: 0.08, save: 2000, left: 1, right: 2, mover: [0, 1, 1.3, 1.8] },
  { speed: 0.15, save: 3500, left: 1, right: 1, mover: [1, 1.3, 1.7, 2.1] },
]
export function levelInfo(level: number, tier = 0): LevelInfo {
  const n = Math.max(1, Math.min(LEVELS.length, level)), base = LEVELS[n - 1], t = TIERS[tier] ?? TIERS[0]
  if (!tier) return base
  return { at: base.at, speed: base.speed + t.speed, saveMs: Math.max(2500, base.saveMs - t.save), leftOpen: n >= t.left, rightOpen: n >= t.right, mover: t.mover[n - 1] }
}
export function levelProgress(c: Record<MissionKey, number>) { return c.letterSets + c.banks + c.ragesDone * 2 + (c.bosses ?? 0) * 2 + Math.floor((c.skyramps ?? 0) / 3) }
export function levelFor(c: Record<MissionKey, number>) { const p = levelProgress(c); let l = 1; LEVELS.forEach((x, i) => { if (p >= x.at) l = i + 1 }); return l }
export function levelLine(level: number, text: TableText, tier = 0) {
  if (tier === 1) return ['', '', `Sale ${text.mover ?? 'el portero'}. Se abre el pasillo derecho.`, 'Más ritmo y menos ball save.', 'Velocidad máxima. Ball save mínimo.'][level] ?? ''
  if (tier === 2) return ['', '', `${text.mover ?? 'El portero'} se acelera. Más ritmo.`, 'Más ritmo y ball save mínimo.', 'Velocidad máxima. Sin red.'][level] ?? ''
  return ['', '', 'Se abre el pasillo izquierdo. Sube el ritmo.', `Sale ${text.mover ?? 'el portero'}. Más ritmo.`, 'Se abre el pasillo derecho. Velocidad máxima.'][level] ?? ''
}

export function multiplierFor(chain: number) { return chain >= 12 ? 5 : chain >= 8 ? 4 : chain >= 5 ? 3 : chain >= 3 ? 2 : 1 }

/** Wizard mode opens after one multiball, one completed timed mode and three letter sets (once per session at first). */
const wizardReady = (s: PinballState) => !s.wizard && s.counts.multiballs > s.wizardDone && s.counts.ragesDone > s.wizardDone && s.counts.letterSets >= 3 * (s.wizardDone + 1)
export const JOKANO_TEXT: TableText = { letters: ['J', 'K', 'O'], mode: 'JOKANO RAGE', first: 'BOLA 1 · Jokano a dos manos.', save: 'BALL SAVE. Otra vez, Jokano.', idle: 'Tira del lanzador. La cabina sigue sonando.', saucer: '' }

export function createPinball(best = 0, text: TableText = JOKANO_TEXT, dropCount = 4, missions: Mission[] = [], tier = 0, bossHits = 0): PinballState {
  return { tier, bossMax: bossHits, bossHp: bossHits, bossBackAt: 0, counts: { bosses: 0, letterSets: 0, banks: 0, saucers: 0, bestChain: 0, rages: 0, ragesDone: 0, supers: 0, minis: 0, multiballs: 0, skyramps: 0 }, missions, missionsDone: missions.map(() => false), extraBalls: 0, level: 1, phase: 'ready', score: 0, ball: 1, balls: BALLS, chain: 0, lastMajorAt: -1e9, multiplier: 1, pops: 0, drops: Array(dropCount).fill(false), banks: 0, text, dropCount,
    jko: [false, false, false], miniLit: false, minis: 0, superLit: false, ballSaveUntil: 0, nudges: 0, rage: null, rageDone: 0,
    stats: { ramps: 0, loops: 0, drops: 0 }, lastLoopAt: -1e9, message: text.idle, best,
    skill: 0, skillUntil: 0, lockLit: false, locks: 0, jackpots: 0, extraGiven: false, wizard: null, wizardDone: 0, shootAgain: false, topLanes: [false, false, false], bonusX: 1, lastRamp: -1, lastRampAt: -1e9 }
}

/** A new ball sits in the plunger lane. */
export function readyBall(s: PinballState): PinballState {
  return { ...s, phase: 'launch', chain: 0, multiplier: 1, nudges: 0, message: s.ball === 1 ? s.text.first : `BOLA ${s.ball}` }
}
export function launch(s: PinballState, now: number): PinballState {
  return s.phase === 'launch' ? { ...s, phase: 'playing', ballSaveUntil: now + (s.shootAgain ? 3000 : levelInfo(s.level, s.tier).saveMs), skillUntil: s.shootAgain ? 0 : now + 5000, shootAgain: false } : s
}
/** While the ball waits in the lane the skill-shot letter moves on (the game calls this every 0,7 s). */
export function cycleSkill(s: PinballState): PinballState {
  return s.phase === 'launch' && !s.shootAgain ? { ...s, skill: (s.skill + 1) % 3 } : s
}

function add(s: PinballState, base: number, now: number) {
  const rage = s.rage && s.rage.until > now ? s.rage.multiplier : 1, wiz = s.wizard && s.wizard.until > now ? 3 : 1
  return Math.round(base * s.multiplier * rage * wiz * (s.extraBalls > 0 ? 2 : 1) * (1 + 0.25 * (s.level - 1)))
}

export function hit(prev: PinballState, kind: HitKind, now: number, index = 0): PinballState {
  if (prev.phase !== 'playing') return prev
  const s: PinballState = { ...prev, counts: { ...prev.counts }, missionsDone: [...prev.missionsDone], drops: [...prev.drops], jko: [...prev.jko] as [boolean, boolean, boolean], stats: { ...prev.stats }, rage: prev.rage && prev.rage.until > now ? { ...prev.rage } : null }
  if (prev.rage && prev.rage.until <= now && !s.rage) s.message = `Se acabó ${s.text.mode}. Vuelve a por ella.`
  if (s.wizard && s.wizard.until <= now) { s.wizard = null; s.wizardDone++; s.message = `${s.text.wizard ?? 'MODO FINAL'} TERMINADO` }
  let base = POINTS[kind]
  // Skill shot: the lit letter hit within 5 s of the launch.
  if ((kind === 'jko' || kind === 'toplane') && now <= s.skillUntil && index === s.skill) { base += SKILL_POINTS; s.skillUntil = 0; s.message = `¡SKILL SHOT! ${(kind === 'jko' ? s.text.letters : s.text.lanes ?? s.text.letters)[index]}` }
  if (kind !== 'jko' && kind !== 'toplane' && kind !== 'sling' && kind !== 'pop' && kind !== 'inlane' && kind !== 'spinner') s.skillUntil = 0
  if (kind === 'pop') { s.pops++; base = Math.min(1000, 500 + Math.floor(s.pops / 10) * 50) }
  if (kind === 'drop') {
    if (s.drops[index]) return prev
    s.drops[index] = true; s.stats.drops++
    if (s.drops.every(Boolean)) {
      s.banks++; s.counts.banks++; base += 10_000; s.drops = Array(s.dropCount).fill(false)
      if (s.banks % 2 === 0) s.miniLit = true
      s.message = s.miniLit ? '¡BANCO COMPLETO! Mini Jackpot en la rampa.' : '¡BANCO COMPLETO!'
      if (s.banks % 2 === 0 && !s.rage) s.rage = startRage(s, now)
    }
  }
  if (kind === 'toplane') {
    if (s.topLanes[index]) base += 250 - POINTS.toplane
    else {
      s.topLanes = [...s.topLanes] as [boolean, boolean, boolean]; s.topLanes[index] = true
      if (s.topLanes.every(Boolean)) {
        s.topLanes = [false, false, false]; base += 20_000
        if (s.bonusX < 5) s.bonusX++
        s.message = `${(s.text.lanes ?? ['1', '2', '3']).join('-')} · BONUS ×${s.bonusX}`
      }
    }
  }
  if (kind === 'boss') {
    const left = bossLeft(s, now) - 1, name = s.text.boss ?? 'EL JEFE'
    if (left < 0) return prev
    s.bossHp = left
    if (left) s.message = `${name} · ${left === 1 ? 'QUEDA 1 GOLPE' : `QUEDAN ${left} GOLPES`}`
    else { base += BOSS_BONUS * s.bossMax; s.counts.bosses++; s.bossMax++; s.bossBackAt = now + BOSS_REST_MS; s.superLit = true; s.message = `¡${name} DERROTAD${/^LA /.test(name) ? 'A' : 'O'}! Super Jackpot en el loop.` }
  }
  if (kind === 'kickback') s.message = 'KICKBACK. La bola vuelve a la mesa.'
  const lockTable = Boolean(s.text.saucer)
  if (kind === 'saucer' && lockTable && s.lockLit && s.extraBalls === 0) {
    s.locks++; s.lockLit = false
    if (s.locks >= 2) { s.locks = 0; s.extraBalls = 2; s.jackpots = 0; s.counts.multiballs++; s.message = '¡MULTIBALL! Jackpots en todos los tiros.' }
    else s.message = `BOLA ${s.locks} BLOQUEADA · ${s.text.saucer}`
  }
  if (kind === 'saucer') {
    s.counts.saucers++
    // The saucer spots the next unlit letter.
    const next = s.jko.indexOf(false)
    if (next >= 0) { index = next; if (!/MULTIBALL|BLOQUEADA/.test(s.message)) s.message = `${s.text.saucer || 'SAUCER'} · ${s.text.letters[next]}` }
  }
  if (kind === 'jko' || (kind === 'saucer' && !s.jko[index])) {
    s.jko[index] = true
    if (s.jko.every(Boolean)) {
      s.jko = [false, false, false]; s.counts.letterSets++; base += 25_000; s.superLit = true; s.message = `${s.text.letters.join('-')}. Super Jackpot en el loop.`
      // Tables with a saucer light the lock; the others start a three-ball multiball every second set.
      if (lockTable) { if (s.extraBalls === 0) { s.lockLit = true; s.message = `${s.text.letters.join('-')} · LOCK ENCENDIDO en ${s.text.saucer}` } }
      else if (s.counts.letterSets % 2 === 0 && s.extraBalls === 0) { s.extraBalls = 2; s.counts.multiballs++; s.message = '¡MULTIBALL! Tres bolas, puntos dobles.' }
    }
  }
  if (MAJOR.includes(kind)) {
    s.chain = now - s.lastMajorAt <= CHAIN_MS ? s.chain + 1 : 1
    s.lastMajorAt = now
    s.counts.bestChain = Math.max(s.counts.bestChain, s.chain)
    s.multiplier = Math.max(s.multiplier, multiplierFor(s.chain))
    if (kind === 'skyramp') { s.counts.skyramps++; s.message = `${s.text.ramps?.[index] ?? 'RAMPA ELEVADA'} ×${s.counts.skyramps}`
      // Two ramps: going from one to the other within 8 s is the RELÁMPAGO combo.
      if (s.text.ramps && s.lastRamp >= 0 && s.lastRamp !== index && now - s.lastRampAt <= COMBO_MS) { base += COMBO_POINTS; s.message = '¡RELÁMPAGO! RAYO + TRUENO' }
      s.lastRamp = index; s.lastRampAt = now }
    if (kind === 'ramp' || kind === 'skyramp') {
      s.stats.ramps++
      if (s.miniLit) { base += 50_000 + 10_000 * s.minis; s.minis++; s.counts.minis++; s.miniLit = false; s.message = `MINI JACKPOT ×${s.minis}`; if (s.minis % 3 === 0) s.superLit = true }
      if (now - s.lastLoopAt <= 5000 && !s.rage) s.rage = startRage(s, now)
    } else {
      s.stats.loops++; s.lastLoopAt = now
      if (s.superLit) { base += 250_000; s.counts.supers++; s.superLit = false; s.message = '¡SUPER JACKPOT!' }
    }
    if (s.rage) {
      s.rage.hits++
      if (s.rage.hits % 3 === 0) s.rage.multiplier = Math.min(6, s.rage.multiplier + 1)
      if (s.rage.hits >= 6 - Math.min(2, s.rageDone)) { base += 500_000 * s.rage.multiplier; s.rage = null; s.rageDone++; s.counts.ragesDone++; s.superLit = true; s.message = `¡${s.text.mode} COMPLETADO!` }
    }
  }
  // Multiball: every major shot and the saucer pay a jackpot that grows; the third lights the Super Jackpot.
  if (s.extraBalls > 0 && (MAJOR.includes(kind) || kind === 'saucer') && !/MULTIBALL/.test(s.message)) {
    s.jackpots++; base += JACKPOT + 25_000 * (s.jackpots - 1); s.message = `¡JACKPOT ×${s.jackpots}!`
    if (s.jackpots % 3 === 0) { s.superLit = true; s.message = `¡JACKPOT ×${s.jackpots}! Super Jackpot en el loop.` }
  }
  // Wizard mode: every major shot pays big while it lasts.
  if (s.wizard && (MAJOR.includes(kind) || kind === 'saucer')) { base += 250_000; s.message = `${s.text.wizard ?? 'MODO FINAL'} · +250.000` }
  if (wizardReady(s)) { s.wizard = { until: now + WIZARD_MS }; s.message = `¡${s.text.wizard ?? 'MODO FINAL'}! Todo ×3 durante 45 s.` }
  s.score += add(s, base, now)
  const level = levelFor(s.counts)
  // The level-up banner always shows; the message line keeps a jackpot or multiball call if this hit made one.
  if (level > s.level) { s.level = level; s.score += 25_000 * level; if (s.message === prev.message) s.message = `NIVEL ${level} · ${levelLine(level, s.text, s.tier)}` }
  // Missions pay a flat bonus once per session.
  s.missions.forEach((m, i) => {
    if (!s.missionsDone[i] && s.counts[m.key] >= m.target) { s.missionsDone[i] = true; s.score += MISSION_BONUS; if (!/MULTIBALL|JACKPOT|COMPLETADO|NIVEL|DERROTAD/.test(s.message)) s.message = `MISIÓN CUMPLIDA · ${m.label}` }
  })
  // Three missions give one extra ball per session.
  if (!s.extraGiven && s.missionsDone.filter(Boolean).length >= 3) { s.extraGiven = true; s.balls++; s.message = '¡BOLA EXTRA!' }
  if (s.score > s.best) s.best = s.score
  return s
}

function startRage(s: PinballState, now: number) {
  s.counts.rages++
  s.message = `¡${s.text.mode}! Rampas y loops, rápido.`
  return { until: now + RAGE_MS, hits: 0, multiplier: 2 }
}

/** End-of-ball bonus, as in the design doc: (ramps × 2.000 + loops × 1.500 + drops × 500) × multiplier. */
export function ballBonus(s: PinballState) { return (s.stats.ramps * 2000 + s.stats.loops * 1500 + s.stats.drops * 500) * s.multiplier * (s.bonusX ?? 1) }

/** Lane change: a flipper press moves the lit top lanes one step (left button to the left, right to the right). */
export function laneChange(s: PinballState, dir: -1 | 1): PinballState {
  if (s.phase !== 'playing' || !s.topLanes || s.topLanes.every(l => l === s.topLanes[0])) return s
  const t = s.topLanes, next: [boolean, boolean, boolean] = dir > 0 ? [t[2], t[0], t[1]] : [t[1], t[2], t[0]]
  return { ...s, topLanes: next }
}

/** The ball went down the drain. Ball save returns it; otherwise bonus (lost on tilt) and the next ball. */
export function drain(prev: PinballState, now: number): PinballState {
  if (prev.phase !== 'playing' && prev.phase !== 'tilt') return prev
  if (prev.phase === 'playing' && now < prev.ballSaveUntil) return { ...prev, phase: 'launch', message: `SHOOT AGAIN · ${prev.text.save}`, shootAgain: true }
  const bonus = prev.phase === 'tilt' ? 0 : ballBonus(prev)
  const score = prev.score + bonus
  const base = { ...prev, score, best: Math.max(prev.best, score), stats: { ramps: 0, loops: 0, drops: 0 }, rage: null, chain: 0, multiplier: 1, bonusX: 1, topLanes: [false, false, false] as [boolean, boolean, boolean], extraBalls: 0, wizard: null, wizardDone: prev.wizard ? prev.wizardDone + 1 : prev.wizardDone, ballSaveUntil: 0, shootAgain: false }
  if (prev.ball >= prev.balls) return { ...base, phase: 'over', message: `FIN DE LA SESIÓN · ${score.toLocaleString('es-ES')}` }
  return readyBall({ ...base, ball: prev.ball + 1, message: bonus ? `BONUS ${bonus.toLocaleString('es-ES')}` : 'TILT. Bonus perdido.' })
}

/** One ball of a multiball drained while others are still in play: no bonus, the session goes on. */
export function drainExtra(prev: PinballState): PinballState {
  if (prev.extraBalls <= 0) return prev
  const extraBalls = prev.extraBalls - 1
  return { ...prev, extraBalls, message: extraBalls ? 'Quedan dos bolas.' : 'Fin del multiball.' }
}

/** Nudge: three per ball; the third warns, the fourth tilts (flippers die, bonus lost, the game goes on). */
export function nudge(prev: PinballState): PinballState {
  if (prev.phase !== 'playing') return prev
  const nudges = prev.nudges + 1
  if (nudges > MAX_NUDGES) return { ...prev, nudges, phase: 'tilt', message: 'TILT. Los flippers se apagan.' }
  return { ...prev, nudges, message: nudges === MAX_NUDGES ? 'TILT WARNING' : prev.message }
}

/** Local record per table. TWO HANDS JOKANO keeps its original key so earlier records survive. */
const bestKey = (table = 'jokano') => table === 'jokano' ? 'danz-pinball-best-v1' : `danz-pinball-best-${table}-v1`
export function readPinballBest(table?: string) { try { const v = Number(localStorage.getItem(bestKey(table))); return Number.isSafeInteger(v) && v > 0 ? v : 0 } catch { return 0 } }
export function savePinballBest(score: number, table?: string) { try { if (score > readPinballBest(table)) localStorage.setItem(bestKey(table), String(score)) } catch { /* Practice only. */ } }
