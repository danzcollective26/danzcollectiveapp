/**
 * TWO HANDS JOKANO · pinball rules (design doc docs/grok/ANEXO-TWO-HANDS-JOKANO-DESIGN.md, first prototype).
 * Pure and deterministic: the Phaser table reports hits with a timestamp and this module scores them.
 * Prototype scope: scoring table, chains and multiplier, J-K-O, drop bank, Mini/Super jackpots, ball save,
 * nudges and tilt, three balls, end-of-ball bonus and Jokano Rage. Multiball, mini-playfield and 3D Chaos come later.
 */
import type { Mission, MissionKey, TableText } from './tables'

export type HitKind = 'sling' | 'pop' | 'spinner' | 'drop' | 'ramp' | 'loop' | 'jko' | 'inlane' | 'saucer' | 'mover' | 'kickback' | 'skyramp' | 'toplane' | 'boss'
/** Everything the display, the sound and the vibration react to. The wording never decides anything. */
export type GameEvent = 'tilt' | 'over' | 'multiball' | 'wizard' | 'super' | 'modeDone' | 'bossDown' | 'extraBall' | 'jackpot' | 'modeStart' | 'combo' | 'skill' | 'mini' | 'lock' | 'lockLit' | 'level' | 'mission' | 'set' | 'bank' | 'bossHit' | 'lanes' | 'ramp' | 'letter' | 'saved' | 'bonus' | 'ball' | 'warning' | 'kickback' | 'modeEnd' | 'lostBall'
/** A call-out: `big` fits the display at double size (10 characters) and `line` at normal size (21). */
export type Call = { event: GameEvent; big: string; line: string; text: string }
/** When one shot sets off several, the first of these leads. */
export const PRIORITY: readonly GameEvent[] = ['tilt', 'over', 'multiball', 'wizard', 'super', 'modeDone', 'bossDown', 'extraBall', 'jackpot', 'modeStart', 'combo', 'skill', 'mini', 'lock', 'lockLit', 'level', 'mission', 'set', 'bank', 'bossHit', 'lanes', 'ramp', 'letter', 'saved', 'bonus', 'ball', 'warning', 'kickback', 'modeEnd', 'lostBall']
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
  /** Tilt meter: each nudge adds one and it cools down by one every NUDGE_COOL_MS. */
  nudges: number
  nudgeAt: number
  rage: { until: number; hits: number; multiplier: number } | null
  rageDone: number
  stats: { ramps: number; loops: number; drops: number }
  lastLoopAt: number
  message: string
  /** What the last change set off, most important first. A new array each time something happens. */
  events: Call[]
  /** First game on this phone: a longer ball save on the first ball. */
  guided: boolean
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
  /** Final mode: hits count ×3, prizes double and each aimed shot pays a jackpot until it runs out. */
  wizard: { until: number } | null
  wizardDone: number
  /** The ball in the lane was given back by the ball save: it relaunches by itself with a short save. */
  shootAgain: boolean
  /** The ball save gives each ball back once. */
  saveUsed: boolean
  /** Multiball: the saucer pays its jackpot again only after a loop or a ramp. */
  saucerJackpot: boolean
  /** Multiball: until then a lost ball comes back. */
  multiSaveUntil: number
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

export const JACKPOT = 50_000, JACKPOT_STEP = 10_000, SUPER = 150_000, MODE_PRIZE = 100_000, WIZARD_SHOT = 50_000, WIZARD_MS = 45_000, MULTI_SAVE_MS = 10_000, MAX_HITS_X = 10
export const skillPoints = (tier: number) => 25_000 * (tier + 1)
/** Shots a timed mode asks for: four the first time, then five, then six. */
export const modeShots = (done: number) => Math.min(6, 4 + done)

export const MISSION_BONUS = 100_000
/** Combo on tables with two ramps. */
export const COMBO_MS = 8000, COMBO_POINTS = 60_000

export const BALLS = 3, BALL_SAVE_MS = 8000, CHAIN_MS = 4000, MAX_NUDGES = 3, NUDGE_COOL_MS = 5000, GUIDED_SAVE_MS = 15_000, RAGE_MS = 60_000
export const POINTS: Record<HitKind, number> = { sling: 110, pop: 500, spinner: 150, drop: 1000, ramp: 7500, loop: 6000, jko: 2500, inlane: 250, saucer: 5000, mover: 5000, kickback: 2500, skyramp: 15000, toplane: 1000, boss: 10000 }
const MAJOR: HitKind[] = ['ramp', 'loop', 'skyramp']
/** Shots that count for a mode, a jackpot and the final mode. */
const AIMED: HitKind[] = [...MAJOR, 'saucer', 'boss']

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
 * opens a side lane from the start, and tier 2 opens both; its moving target waits for level 2 so the second ramp can be hit.
 */
const TIERS = [
  { speed: 0, save: [0, 0, 0, 0], left: 2, right: 4, mover: [0, 0, 1, 1.6] },
  { speed: 0.08, save: [2000, 2000, 2000, 2000], left: 1, right: 2, mover: [0, 1, 1.3, 1.8] },
  { speed: 0.15, save: [2000, 2000, 3500, 3500], left: 1, right: 1, mover: [0, 1.3, 1.7, 2.1] },
]
export function levelInfo(level: number, tier = 0): LevelInfo {
  const n = Math.max(1, Math.min(LEVELS.length, level)), base = LEVELS[n - 1], t = TIERS[tier] ?? TIERS[0]
  if (!tier) return base
  return { at: base.at, speed: base.speed + t.speed, saveMs: Math.max(2500, base.saveMs - t.save[n - 1]), leftOpen: n >= t.left, rightOpen: n >= t.right, mover: t.mover[n - 1] }
}
export function levelProgress(c: Record<MissionKey, number>) { return c.letterSets + c.banks + c.ragesDone * 2 + (c.bosses ?? 0) * 2 + Math.floor((c.skyramps ?? 0) / 3) }
export function levelFor(c: Record<MissionKey, number>) { const p = levelProgress(c); let l = 1; LEVELS.forEach((x, i) => { if (p >= x.at) l = i + 1 }); return l }
export function levelLine(level: number, text: TableText, tier = 0) {
  if (tier === 1) return ['', '', `Sale ${text.mover ?? 'el portero'}. Se abre el pasillo derecho.`, 'Más ritmo y menos red.', 'Velocidad máxima. Casi sin red.'][level] ?? ''
  if (tier === 2) return ['', '', `Sale ${text.mover ?? 'el portero'}. Más ritmo.`, 'Más ritmo y casi sin red.', 'Velocidad máxima. Sin red.'][level] ?? ''
  return ['', '', 'Se abre el pasillo izquierdo. Sube el ritmo.', `Sale ${text.mover ?? 'el portero'}. Más ritmo.`, 'Se abre el pasillo derecho. Velocidad máxima.'][level] ?? ''
}

export function multiplierFor(chain: number) { return chain >= 12 ? 5 : chain >= 8 ? 4 : chain >= 5 ? 3 : chain >= 3 ? 2 : 1 }

/** The final mode opens after two multiballs, one completed timed mode and four letter sets, and again after as many more. */
const wizardReady = (s: PinballState) => !s.wizard && s.counts.multiballs >= 2 * (s.wizardDone + 1) && s.counts.ragesDone > s.wizardDone && s.counts.letterSets >= 4 * (s.wizardDone + 1)
export const JOKANO_TEXT: TableText = { letters: ['J', 'K', 'O'], mode: 'JOKANO RAGE', first: 'BOLA 1 · Jokano a dos manos.', save: 'Otra vez, Jokano.', idle: 'Tira del lanzador. La cabina sigue sonando.', saucer: '', short: { mode: 'RABIA', saucer: '', last: 'ÚLTIMA BOLA', tilt: 'SIN FLIPPERS' } }

export function createPinball(best = 0, text: TableText = JOKANO_TEXT, dropCount = 4, missions: Mission[] = [], tier = 0, bossHits = 0): PinballState {
  return { tier, bossMax: bossHits, bossHp: bossHits, bossBackAt: 0, counts: { bosses: 0, letterSets: 0, banks: 0, saucers: 0, bestChain: 0, rages: 0, ragesDone: 0, supers: 0, minis: 0, multiballs: 0, skyramps: 0 }, missions, missionsDone: missions.map(() => false), extraBalls: 0, level: 1, phase: 'ready', score: 0, ball: 1, balls: BALLS, chain: 0, lastMajorAt: -1e9, multiplier: 1, pops: 0, drops: Array(dropCount).fill(false), banks: 0, text, dropCount,
    jko: [false, false, false], miniLit: false, minis: 0, superLit: false, ballSaveUntil: 0, nudges: 0, rage: null, rageDone: 0,
    stats: { ramps: 0, loops: 0, drops: 0 }, lastLoopAt: -1e9, message: text.idle, events: [], guided: false, nudgeAt: 0, multiSaveUntil: 0, saveUsed: false, saucerJackpot: true, best,
    skill: 0, skillUntil: 0, lockLit: false, locks: 0, jackpots: 0, extraGiven: false, wizard: null, wizardDone: 0, shootAgain: false, topLanes: [false, false, false], bonusX: 1, lastRamp: -1, lastRampAt: -1e9 }
}

/** Records what happened. In `hit` the most important call leads the display and the message line. */
function say(s: PinballState, event: GameEvent, big: string, line: string, text = `${big} · ${line}`) { s.events.push({ event, big, line, text }) }
const num = (n: number) => n.toLocaleString('es-ES')
/** The table's own names for its lanes: nobody has to know what a loop is. */
export const loopName = (t: TableText) => t.sideNames?.[0] || 'EL LOOP'
/** Where the Super Jackpot is collected: on the ramp where there is one (with two, the one not ridden last); otherwise on the side lane. */
export const superShot = (s: PinballState): 'loop' | 'ramp' | 'ramp2' | 'ramps' => s.text.ramps ? s.lastRamp < 0 ? 'ramps' : s.lastRamp ? 'ramp' : 'ramp2' : s.text.ramp ? 'ramp' : 'loop'
export function superName(s: PinballState) { const at = superShot(s); return at === 'loop' ? loopName(s.text) : at === 'ramps' ? 'LAS RAMPAS' : s.text.ramps?.[at === 'ramp' ? 0 : 1] ?? s.text.ramp ?? 'LA RAMPA' }
export const rampName = (t: TableText) => t.ramps?.join(' O ') || t.ramp || t.sideNames?.[1] || 'LA RAMPA'

/** A new ball sits in the plunger lane. */
export function readyBall(s: PinballState): PinballState {
  const last = s.ball === s.balls && s.ball > 1
  const call: Call = { event: 'ball', big: `BOLA ${s.ball}`, line: s.ball === 1 ? '' : last ? s.text.short.last : 'OTRA VEZ A LA PISTA', text: s.ball === 1 ? s.text.first : last ? `BOLA ${s.ball} · ${s.text.short.last}` : `BOLA ${s.ball}` }
  return { ...s, phase: 'launch', chain: 0, multiplier: 1, nudges: 0, saveUsed: false, shootAgain: false, message: call.text, events: s.ball === 1 ? [] : [call] }
}
export function launch(s: PinballState, now: number): PinballState {
  if (s.phase !== 'launch') return s
  const save = s.saveUsed ? 0 : now + (s.guided && s.ball === 1 ? GUIDED_SAVE_MS : levelInfo(s.level, s.tier).saveMs)
  return { ...s, phase: 'playing', ballSaveUntil: save, skillUntil: s.shootAgain ? 0 : now + 5000, shootAgain: false }
}
/** While the ball waits in the lane the skill-shot letter moves on (the game calls this every 0,7 s). */
export function cycleSkill(s: PinballState): PinballState {
  return s.phase === 'launch' && !s.shootAgain ? { ...s, skill: (s.skill + 1) % 3 } : s
}

const levelX = (s: PinballState) => 1 + 0.25 * (s.level - 1)
/**
 * Hits and prizes grow apart, so no single shot decides a session. A hit is worth its chain times the best state running
 * (they do not pile up), ten times at most; a prize only grows with the level, and doubles in the final mode.
 */
function add(s: PinballState, base: number, prize: number, now: number) {
  const mode = s.rage && s.rage.until > now ? s.rage.multiplier : 1, final = Boolean(s.wizard && s.wizard.until > now)
  const x = Math.min(MAX_HITS_X, s.multiplier * Math.max(mode, final ? 3 : 1, s.extraBalls > 0 ? 2 : 1))
  return Math.round((base * x + prize * (final ? 2 : 1)) * levelX(s))
}

export function hit(prev: PinballState, kind: HitKind, now: number, index = 0): PinballState {
  if (prev.phase !== 'playing') return prev
  if (kind === 'drop' && prev.drops[index]) return prev
  if (kind === 'boss' && bossLeft(prev, now) < 1) return prev
  const s: PinballState = { ...prev, events: [], counts: { ...prev.counts }, missionsDone: [...prev.missionsDone], drops: [...prev.drops], jko: [...prev.jko] as [boolean, boolean, boolean], stats: { ...prev.stats }, rage: prev.rage && prev.rage.until > now ? { ...prev.rage } : null }
  const t = s.text, set = t.letters.join('-')
  if (prev.rage && !s.rage) say(s, 'modeEnd', 'SE ACABÓ', 'TUMBA LAS DIANAS', `Se acabó ${t.mode}. Tumba las dianas y vuelve.`)
  if (s.wizard && s.wizard.until <= now) { s.wizard = null; s.wizardDone++; say(s, 'modeEnd', 'SE ACABÓ', t.short.mode, `${t.wizard ?? 'MODO FINAL'} TERMINADO`) }
  let base = POINTS[kind], prize = 0
  // Skill shot: the lit letter hit within 5 s of the launch.
  if ((kind === 'jko' || kind === 'toplane') && now <= s.skillUntil && index === s.skill) {
    const skill = skillPoints(s.tier); prize += skill; s.skillUntil = 0
    say(s, 'skill', '¡CLAVADO!', `SKILL SHOT +${num(skill)}`, `¡SKILL SHOT! ${(kind === 'jko' ? t.letters : t.lanes ?? t.letters)[index]}`)
  }
  if (kind !== 'jko' && kind !== 'toplane' && kind !== 'sling' && kind !== 'pop' && kind !== 'inlane' && kind !== 'spinner') s.skillUntil = 0
  if (kind === 'pop') { s.pops++; base = Math.min(1000, 500 + Math.floor(s.pops / 10) * 50) }
  if (kind === 'drop') {
    s.drops[index] = true; s.stats.drops++
    if (s.drops.every(Boolean)) {
      s.banks++; s.counts.banks++; prize += 10_000; s.drops = Array(s.dropCount).fill(false)
      if (s.banks % 2 === 0) s.miniLit = true
      say(s, 'bank', '¡DIANAS!', s.miniLit ? `MINI EN ${rampName(t)}` : 'TODAS ABAJO', s.miniLit ? `¡DIANAS ABAJO! Mini Jackpot en ${rampName(t)}.` : '¡DIANAS ABAJO!')
      // The banks take turns: the first opens the timed mode, the next lights the Mini Jackpot, and so on.
      if (!s.rage && s.banks % 2 === 1) s.rage = startRage(s, now)
    }
  }
  if (kind === 'toplane') {
    if (s.topLanes[index]) base += 250 - POINTS.toplane
    else {
      s.topLanes = [...s.topLanes] as [boolean, boolean, boolean]; s.topLanes[index] = true
      if (s.topLanes.every(Boolean)) {
        s.topLanes = [false, false, false]; prize += 20_000
        if (s.bonusX < 5) s.bonusX++
        const lanes = (t.lanes ?? ['1', '2', '3']).join('-')
        say(s, 'lanes', lanes, `BONUS DE BOLA ×${s.bonusX}`, `${lanes} · BONUS ×${s.bonusX}`)
      }
    }
  }
  if (kind === 'boss') {
    const left = bossLeft(s, now) - 1, name = t.boss ?? 'EL JEFE'
    s.bossHp = left
    if (left) say(s, 'bossHit', left === 1 ? 'QUEDA 1' : `QUEDAN ${left}`, name, `${name} · ${left === 1 ? 'QUEDA 1 GOLPE' : `QUEDAN ${left} GOLPES`}`)
    else {
      const o = /^LA /.test(name) ? 'A' : 'O'
      prize += BOSS_BONUS * s.bossMax; s.counts.bosses++; s.bossMax++; s.bossBackAt = now + BOSS_REST_MS; s.superLit = true
      say(s, 'bossDown', `DERROTAD${o}`, name, `¡${name} DERROTAD${o}! Super Jackpot en ${superName(s)}.`)
    }
  }
  if (kind === 'kickback') say(s, 'kickback', 'REBOTE', 'VUELVE A LA MESA', 'REBOTE. La bola vuelve a la mesa.')
  const lockTable = Boolean(t.saucer), inMultiball = prev.extraBalls > 0
  if (kind === 'saucer' && lockTable && s.lockLit && !inMultiball) {
    s.locks++; s.lockLit = false
    if (s.locks >= 2) { s.locks = 0; startMultiball(s, now) }
    else say(s, 'lock', `BLOQUEO ${s.locks}`, 'OTRA Y MULTIBALL', `BOLA ${s.locks} BLOQUEADA · ${t.saucer}`)
  }
  if (kind === 'saucer') {
    s.counts.saucers++
    // The saucer spots the next unlit letter.
    const next = s.jko.indexOf(false)
    if (next >= 0) { index = next; say(s, 'letter', t.letters[next], t.saucer || 'LETRA DE REGALO', `${t.saucer || 'SAUCER'} · ${t.letters[next]}`) }
  }
  if (kind === 'jko' || (kind === 'saucer' && !s.jko[index])) {
    s.jko[index] = true
    if (s.jko.every(Boolean)) {
      s.jko = [false, false, false]; s.counts.letterSets++; prize += 25_000
      // Tables with a saucer light the lock. The others light the Super Jackpot, and every second set start a three-ball multiball.
      const lock = lockTable && s.extraBalls === 0; if (!lock) s.superLit = true
      if (lock) { s.lockLit = true; say(s, 'lockLit', set, `BLOQUEO: ${t.short.saucer}`, `${set} · BLOQUEO ENCENDIDO en ${t.saucer}`) }
      else say(s, 'set', set, `SUPER EN ${superName(s)}`, `${set}. Super Jackpot en ${superName(s)}.`)
      if (!lockTable && s.counts.letterSets % 2 === 0 && s.extraBalls === 0) startMultiball(s, now)
    }
  }
  if (MAJOR.includes(kind)) {
    // The lit Super Jackpot is read before this shot changes which ramp comes next.
    const at = superShot(s), here = kind === 'loop' ? 'loop' : kind === 'skyramp' && index ? 'ramp2' : 'ramp'
    if (s.superLit && (at === here || (at === 'ramps' && kind === 'skyramp'))) { prize += SUPER; s.counts.supers++; s.superLit = false; say(s, 'super', '¡SUPER!', 'SUPER JACKPOT', '¡SUPER JACKPOT!') }
    s.chain = now - s.lastMajorAt <= CHAIN_MS ? s.chain + 1 : 1
    s.lastMajorAt = now
    s.counts.bestChain = Math.max(s.counts.bestChain, s.chain)
    s.multiplier = Math.max(s.multiplier, multiplierFor(s.chain))
    if (kind === 'skyramp') {
      const name = t.ramps?.[index] ?? t.ramp ?? 'RAMPA'
      s.counts.skyramps++; say(s, 'ramp', name, `VAN ${s.counts.skyramps}`, `${name} ×${s.counts.skyramps}`)
      // Two ramps: going from one to the other within 8 s is the RELÁMPAGO combo.
      if (t.ramps && s.lastRamp >= 0 && s.lastRamp !== index && now - s.lastRampAt <= COMBO_MS) { prize += COMBO_POINTS; say(s, 'combo', 'RELÁMPAGO', 'RAYO + TRUENO', '¡RELÁMPAGO! RAYO + TRUENO') }
      s.lastRamp = index; s.lastRampAt = now
    }
    if (kind === 'ramp' || kind === 'skyramp') {
      s.stats.ramps++
      if (s.miniLit) { prize += 50_000 + 10_000 * s.minis; s.minis++; s.counts.minis++; s.miniLit = false; say(s, 'mini', `MINI ×${s.minis}`, 'MINI JACKPOT', `MINI JACKPOT ×${s.minis}`); if (s.minis % 3 === 0) s.superLit = true }
      if (now - s.lastLoopAt <= 5000 && !s.rage) s.rage = startRage(s, now)
    } else {
      s.stats.loops++; s.lastLoopAt = now
    }
  }
  // Timed mode: ramps, loops, the saucer and the boss all count.
  if (s.rage && prev.rage && AIMED.includes(kind)) {
    s.rage.hits++
    if (s.rage.hits % 3 === 0) s.rage.multiplier = Math.min(3, s.rage.multiplier + 1)
    if (s.rage.hits >= modeShots(s.rageDone)) { prize += MODE_PRIZE + 50_000 * s.rageDone; s.rage = null; s.rageDone++; s.counts.ragesDone++; s.superLit = true; say(s, 'modeDone', '¡HECHO!', t.mode, `${t.mode}: ¡HECHO!`) }
  }
  // Multiball: major shots and the saucer pay a jackpot that grows; the third lights the Super Jackpot.
  if (inMultiball && (MAJOR.includes(kind) || (kind === 'saucer' && s.saucerJackpot))) {
    s.saucerJackpot = kind !== 'saucer'
    prize += JACKPOT + Math.min(50_000, JACKPOT_STEP * s.jackpots); s.jackpots++
    const lit = s.jackpots % 3 === 0; if (lit) s.superLit = true
    say(s, 'jackpot', `JACKPOT ×${s.jackpots}`.slice(0, 10), lit ? `SUPER EN ${superName(s)}` : 'SIGUE, QUE HAY MÁS', `¡JACKPOT ×${s.jackpots}!${lit ? ` Super Jackpot en ${superName(s)}.` : ''}`)
  }
  // Wizard mode: every aimed shot pays big while it lasts.
  if (s.wizard && (MAJOR.includes(kind) || kind === 'saucer')) { prize += WIZARD_SHOT; say(s, 'jackpot', `+${num(WIZARD_SHOT * 2)}`, t.short.mode, `${t.wizard ?? 'MODO FINAL'} · +${num(WIZARD_SHOT * 2)}`) }
  if (wizardReady(s)) { s.wizard = { until: now + WIZARD_MS }; say(s, 'wizard', 'MODO FINAL', 'PREMIOS DOBLES 45 S', `¡${t.wizard ?? 'MODO FINAL'}! Premios dobles durante 45 s.`) }
  s.score += add(s, base, prize, now)
  const level = levelFor(s.counts)
  if (level > s.level) { s.level = level; s.score += 25_000 * level; say(s, 'level', `NIVEL ${level}`, s.tier || level < 4 ? 'MÁS RÁPIDO' : 'VELOCIDAD MÁXIMA', `NIVEL ${level} · ${levelLine(level, t, s.tier)}`) }
  // Missions pay a flat bonus once per session.
  s.missions.forEach((m, i) => {
    if (!s.missionsDone[i] && s.counts[m.key] >= m.target) { s.missionsDone[i] = true; s.score += MISSION_BONUS; say(s, 'mission', 'MISIÓN', `+${num(MISSION_BONUS)}`, `MISIÓN CUMPLIDA · ${m.label}`) }
  })
  // Three missions give one extra ball per session.
  if (!s.extraGiven && s.missionsDone.filter(Boolean).length >= 3) { s.extraGiven = true; s.balls++; say(s, 'extraBall', 'BOLA EXTRA', 'POR TRES MISIONES', '¡BOLA EXTRA!') }
  if (s.score > s.best) s.best = s.score
  if (s.events.length) { s.events.sort((a, b) => PRIORITY.indexOf(a.event) - PRIORITY.indexOf(b.event)); s.message = s.events[0].text }
  else s.events = prev.events
  return s
}

function startMultiball(s: PinballState, now: number) {
  s.extraBalls = 2; s.multiSaveUntil = now + MULTI_SAVE_MS; s.jackpots = 0; s.saucerJackpot = true; s.counts.multiballs++
  say(s, 'multiball', 'MULTIBALL', 'TIROS EN BLANCO: ORO', '¡MULTIBALL! Tres bolas y golpes dobles. Los tiros en blanco dan JACKPOT.')
}
function startRage(s: PinballState, now: number) {
  s.counts.rages++
  say(s, 'modeStart', s.text.short.mode, `${modeShots(s.rageDone)} TIROS EN 60 S`, `¡${s.text.mode}! ${modeShots(s.rageDone)} tiros a las luces naranjas en 60 s.`)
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

/** The ball went down the drain. Ball save returns it once; otherwise bonus (lost on tilt) and the next ball. */
export function drain(prev: PinballState, now: number): PinballState {
  if (prev.phase !== 'playing' && prev.phase !== 'tilt') return prev
  if (prev.phase === 'playing' && !prev.saveUsed && now < prev.ballSaveUntil) return { ...prev, phase: 'launch', saveUsed: true, shootAgain: true, message: `BOLA SALVADA · ${prev.text.save}`, events: [{ event: 'saved', big: 'SALVADA', line: 'OTRA VEZ', text: `BOLA SALVADA · ${prev.text.save}` }] }
  const tilted = prev.phase === 'tilt', bonus = tilted ? 0 : ballBonus(prev)
  const score = prev.score + bonus
  const call: Call = tilted ? { event: 'lostBall', big: 'TILT', line: 'BONUS PERDIDO', text: 'TILT. Bonus perdido.' }
    : { event: 'bonus', big: bonus ? bonus < 10_000_000 ? `+${num(bonus)}` : num(bonus) : 'SIN BONUS', line: bonus ? `BONUS DE BOLA${prev.bonusX > 1 ? ` ×${prev.bonusX}` : ''}` : 'RAMPAS Y DIANAS LO DAN', text: bonus ? `BONUS ${num(bonus)}` : 'Sin bonus.' }
  const base = { ...prev, score, best: Math.max(prev.best, score), stats: { ramps: 0, loops: 0, drops: 0 }, rage: null, chain: 0, multiplier: 1, bonusX: 1, topLanes: [false, false, false] as [boolean, boolean, boolean], extraBalls: 0, wizard: null, wizardDone: prev.wizard ? prev.wizardDone + 1 : prev.wizardDone, ballSaveUntil: 0, shootAgain: false }
  if (prev.ball >= prev.balls) return { ...base, phase: 'over', message: `${call.text} · FIN DE LA SESIÓN · ${num(score)}`, events: [call, { event: 'over', big: 'FIN', line: 'FIN DE LA SESIÓN', text: 'FIN DE LA SESIÓN' }] }
  const next = readyBall({ ...base, ball: prev.ball + 1 })
  return { ...next, message: `${call.text} · ${next.message}`, events: [call, ...next.events] }
}

/** One ball of a multiball drained while others are still in play: no bonus, the session goes on. In the first seconds it comes back. */
export function drainExtra(prev: PinballState, now = Infinity): PinballState {
  if (prev.extraBalls <= 0) return prev
  if (prev.phase === 'playing' && now < prev.multiSaveUntil) return { ...prev, message: 'Bola salvada: vuelve al multiball.', events: [{ event: 'saved', big: 'SALVADA', line: 'SIGUEN LAS TRES', text: 'Bola salvada: vuelve al multiball.' }] }
  const extraBalls = prev.extraBalls - 1
  return { ...prev, extraBalls, message: extraBalls ? 'Quedan dos bolas.' : 'Fin del multiball.' }
}

/** What is left on the tilt meter right now. */
export const nudgesNow = (s: PinballState, now: number) => Math.max(0, s.nudges - Math.floor((now - s.nudgeAt) / NUDGE_COOL_MS))
/** Nudge: three in a row at most; the third warns, the fourth tilts (flippers die, bonus lost, the game goes on). */
export function nudge(prev: PinballState, now = 0): PinballState {
  if (prev.phase !== 'playing') return prev
  const nudges = nudgesNow(prev, now) + 1, s = { ...prev, nudges, nudgeAt: now }
  if (nudges > MAX_NUDGES) return { ...s, phase: 'tilt', message: `TILT · ${s.text.short.tilt}. Los flippers se apagan.`, events: [{ event: 'tilt', big: 'TILT', line: s.text.short.tilt, text: 'TILT. Los flippers se apagan.' }] }
  return nudges === MAX_NUDGES ? { ...s, message: 'CUIDADO: otro empujón y TILT', events: [{ event: 'warning', big: 'CUIDADO', line: 'OTRO MÁS Y TILT', text: 'CUIDADO: otro empujón y TILT' }] } : s
}

/** What each shot is worth right now, for the arrows on the playfield: white = jackpot, amber = mode, blue = lock. */
export type ShotLight = 'jackpot' | 'mode' | 'lock' | null
export type ShotLights = { loop: ShotLight; ramp: ShotLight; /** Second raised ramp. */ ramp2: ShotLight; saucer: ShotLight; boss: ShotLight }
export function shotLights(s: PinballState, now: number): ShotLights {
  if (s.phase !== 'playing') return { loop: null, ramp: null, ramp2: null, saucer: null, boss: null }
  const multi = s.extraBalls > 0, final = Boolean(s.wizard && s.wizard.until > now), mode: ShotLight = s.rage && s.rage.until > now ? 'mode' : null, superAt = s.superLit ? superShot(s) : null
  return {
    loop: multi || final || superAt === 'loop' ? 'jackpot' : mode,
    ramp: multi || final || s.miniLit || superAt === 'ramp' || superAt === 'ramps' ? 'jackpot' : mode,
    ramp2: multi || final || s.miniLit || superAt === 'ramp2' || superAt === 'ramps' ? 'jackpot' : mode,
    saucer: final || (multi && s.saucerJackpot) ? 'jackpot' : !multi && s.lockLit ? 'lock' : mode,
    boss: bossLeft(s, now) > 0 ? mode : null,
  }
}

const secs = (until: number, now: number) => `${Math.max(0, Math.ceil((until - now) / 1000))}s`
/** Fixed lines of the display while nothing is being called out: what is running, and what to shoot. Up to 21 characters each. */
export function displayLines(s: PinballState, now: number): { top: string; bottom: string } {
  const top = `BOLA ${Math.min(s.ball, s.balls)}/${s.balls}`, t = s.text.short, right = (v: string) => `${top}${' '.repeat(Math.max(1, 21 - top.length - v.length))}${v}`
  const mult = `N${s.level} ×${s.multiplier}`
  if (s.phase === 'tilt') return { top: right(mult), bottom: 'TILT · SIN FLIPPERS' }
  if (s.phase === 'launch' && !s.shootAgain) return { top: right(mult), bottom: `APUNTA A: ${(s.text.lanes ?? s.text.letters)[s.skill]}` }
  if (s.phase !== 'playing') return { top: right(mult), bottom: '' }
  if (s.wizard && s.wizard.until > now) return { top: right(secs(s.wizard.until, now)), bottom: 'FINAL: PREMIO DOBLE' }
  if (s.extraBalls > 0) return { top: right('GOLPES ×2'), bottom: s.superLit ? `SUPER EN ${superName(s)}` : 'JACKPOT EN LO BLANCO' }
  if (s.rage && s.rage.until > now) return { top: right(`${secs(s.rage.until, now)} ×${s.rage.multiplier}`), bottom: `${t.mode}: FALTAN ${modeShots(s.rageDone) - s.rage.hits}` }
  if (s.lockLit) return { top: right(mult), bottom: `BLOQUEO: ${t.saucer}` }
  if (s.superLit) return { top: right(mult), bottom: `SUPER EN ${superName(s)}` }
  if (s.miniLit) return { top: right(mult), bottom: `MINI EN ${rampName(s.text)}` }
  const left = s.drops.filter(d => !d).length
  // The goal closest to being done.
  if (left <= 2 && s.drops.some(Boolean)) return { top: right(mult), bottom: left === 1 ? 'FALTA 1 DIANA' : `FALTAN ${left} DIANAS` }
  return { top: right(mult), bottom: `ENCIENDE ${s.text.letters.filter((_, i) => !s.jko[i]).join('-')}` }
}

/** Local record per table. TWO HANDS JOKANO keeps its original key so earlier records survive. */
const bestKey = (table = 'jokano') => table === 'jokano' ? 'danz-pinball-best-v1' : `danz-pinball-best-${table}-v1`
export function readPinballBest(table?: string) { try { const v = Number(localStorage.getItem(bestKey(table))); return Number.isSafeInteger(v) && v > 0 ? v : 0 } catch { return 0 } }
export function savePinballBest(score: number, table?: string) { try { if (score > readPinballBest(table)) localStorage.setItem(bestKey(table), String(score)) } catch { /* Practice only. */ } }
