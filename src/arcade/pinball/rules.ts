import { TABLES, type TableId } from './tables.ts'

/**
 * DANZ PINBALL · rules. Pure and deterministic: the table reports what the ball touched with a
 * timestamp and these functions score it. Missions climb a rank ladder (De público a headliner);
 * finishing them all lights «Cierre de pista», a two-ball multiball. One or two players by turns.
 * The table reads `actions` (kickback, new ball, re-serve) and clears them with takeActions.
 */
export const BALLS = 3, BALL_SAVE_MS = 8000, CHAIN_MS = 4000, MAX_NUDGES = 3, MULTIBALL_SAVE_MS = 10_000
export const RANKS = ['PÚBLICO', 'HABITUAL', 'VIP', 'BACKSTAGE', 'RESIDENTE', 'HEADLINER'] as const
export const POINTS = { sling: 110, pop: 500, spinner: 150, lane: 1000, lanes: 15_000, drop: 1000, bank: 10_000, focus: 2500, focusAll: 15_000, loop: 6000, ramp: 7500, scoop: 5000, inlane: 250, mission: 25_000, jackpot: 100_000 } as const

export type MissionId = 'puerta' | 'barra' | 'bano' | 'cabina' | 'altavoces'
export const MISSIONS: { id: MissionId; name: string; text: string; goal: number }[] = [
  { id: 'puerta', name: 'LA PUERTA', text: 'Enciende D-A-N-Z arriba. Usa los flippers para mover las luces.', goal: 1 },
  { id: 'barra', name: 'LA BARRA', text: 'Tira los cuatro vasos de la barra.', goal: 1 },
  { id: 'bano', name: 'COLA DEL BAÑO', text: 'Tres vueltas al baño por la izquierda.', goal: 3 },
  { id: 'cabina', name: 'PIDE UN TEMA', text: 'Dos subidas a la cabina por la derecha.', goal: 2 },
  { id: 'altavoces', name: 'ALTAVOCES A TOPE', text: 'Veinticinco golpes a los altavoces.', goal: 25 },
]

export type Action = { type: 'kickback'; ball: number } | { type: 'addBall' } | { type: 'serve' }
export type Player = {
  score: number; ball: number
  lanes: boolean[]; drops: boolean[]; focus: boolean[]
  progress: Record<MissionId, number>; done: MissionId[]; rank: number; round: number
  kickback: boolean; multiballLit: boolean; bonusX: number
  stats: { lanes: number; loops: number; ramps: number; drops: number; missions: number }
}
export type Phase = 'ready' | 'launch' | 'playing' | 'tilt' | 'over'
export type PinballGame = {
  table: TableId; phase: Phase; players: Player[]; turn: number
  ballSaveUntil: number; chain: number; lastMajorAt: number; multiplier: number; nudges: number; pops: number
  multiball: { jackpots: number } | null
  message: string; messageAt: number; actions: Action[]; unlocked: TableId | null
}

const fresh = (): Player => ({
  score: 0, ball: 1, lanes: [false, false, false, false], drops: [false, false, false, false], focus: [false, false, false],
  progress: { puerta: 0, barra: 0, bano: 0, cabina: 0, altavoces: 0 }, done: [], rank: 0, round: 1,
  kickback: false, multiballLit: false, bonusX: 1, stats: { lanes: 0, loops: 0, ramps: 0, drops: 0, missions: 0 },
})

export function createGame(table: TableId = 'antro', players = 1): PinballGame {
  return { table, phase: 'ready', players: Array.from({ length: Math.max(1, Math.min(2, players)) }, fresh), turn: 0, ballSaveUntil: 0, chain: 0, lastMajorAt: -1e9, multiplier: 1, nudges: 0, pops: 0, multiball: null, message: 'Tira del lanzador.', messageAt: 0, actions: [], unlocked: null }
}

export const current = (g: PinballGame) => g.players[g.turn]
export function multiplierFor(chain: number) { return chain >= 12 ? 5 : chain >= 8 ? 4 : chain >= 5 ? 3 : chain >= 3 ? 2 : 1 }
export function takeActions(g: PinballGame) { const a = g.actions; g.actions = []; return a }

function clone(g: PinballGame): PinballGame {
  const players = g.players.map(p => ({ ...p, lanes: [...p.lanes], drops: [...p.drops], focus: [...p.focus], progress: { ...p.progress }, done: [...p.done], stats: { ...p.stats } }))
  return { ...g, players, multiball: g.multiball ? { ...g.multiball } : null, actions: [...g.actions] }
}
const say = (g: PinballGame, text: string, now: number) => { g.message = text; g.messageAt = now }
const who = (g: PinballGame) => g.players.length > 1 ? `J${g.turn + 1} · ` : ''

export function readyBall(prev: PinballGame, now = 0): PinballGame {
  const g = clone(prev)
  g.phase = 'launch'; g.chain = 0; g.multiplier = 1; g.nudges = 0; g.multiball = null
  say(g, `${who(g)}BOLA ${current(g).ball} · ${RANKS[current(g).rank]}`, now)
  return g
}
export function launch(prev: PinballGame, now: number): PinballGame {
  if (prev.phase !== 'launch') return prev
  return { ...prev, phase: 'playing', ballSaveUntil: now + BALL_SAVE_MS }
}

function award(g: PinballGame, base: number) {
  const p = current(g), pts = Math.round(base * g.multiplier)
  p.score += pts
  return pts
}

function advance(g: PinballGame, id: MissionId, now: number, by = 1) {
  const p = current(g), m = MISSIONS.find(x => x.id === id)!
  if (p.done.includes(id)) return
  p.progress[id] = Math.min(m.goal * p.round, p.progress[id] + by)
  if (p.progress[id] < m.goal * p.round) return
  p.done.push(id); p.stats.missions++
  p.rank = Math.min(RANKS.length - 1, p.rank + 1)
  award(g, POINTS.mission * (p.rank + 1))
  if (p.done.length === MISSIONS.length) { p.multiballLit = true; say(g, `${m.name} ✓ · ${RANKS[p.rank]} · CIERRE DE PISTA listo: al guardarropa`, now) }
  else say(g, `${m.name} ✓ · AHORA ERES ${RANKS[p.rank]}`, now)
}

export type Hit = 'sling' | 'pop' | 'spinner' | 'lane' | 'drop' | 'focus' | 'loop' | 'ramp' | 'scoop' | 'inlane' | 'outlane'

export function hit(prev: PinballGame, kind: Hit, now: number, index = 0, ball = 0): PinballGame {
  if (prev.phase !== 'playing') return prev
  const g = clone(prev), p = current(g)
  switch (kind) {
    case 'sling': award(g, POINTS.sling); break
    case 'inlane': award(g, POINTS.inlane); break
    case 'spinner': award(g, POINTS.spinner); break
    case 'pop': g.pops++; award(g, Math.min(1000, POINTS.pop + Math.floor(g.pops / 10) * 50)); advance(g, 'altavoces', now); break
    case 'lane': {
      if (p.lanes[index]) { award(g, 100); break }
      p.lanes[index] = true; award(g, POINTS.lane)
      if (p.lanes.every(Boolean)) {
        p.lanes = [false, false, false, false]; p.stats.lanes++; p.bonusX = Math.min(5, p.bonusX + 1)
        award(g, POINTS.lanes); say(g, `D-A-N-Z · BONUS ×${p.bonusX}`, now); advance(g, 'puerta', now)
      }
      break
    }
    case 'drop': {
      if (p.drops[index]) return prev
      p.drops[index] = true; p.stats.drops++; award(g, POINTS.drop)
      if (p.drops.every(Boolean)) {
        p.drops = [false, false, false, false]; p.kickback = true
        award(g, POINTS.bank); say(g, 'RONDA EN LA BARRA · MONOLITO vigila la salida izquierda', now); advance(g, 'barra', now)
      }
      break
    }
    case 'focus': {
      p.focus[index] = true; award(g, POINTS.focus)
      if (p.focus.every(Boolean)) { p.focus = [false, false, false]; award(g, POINTS.focusAll); g.ballSaveUntil = Math.max(g.ballSaveUntil, now + 10_000); say(g, 'FOCOS · MÁQUINA DE HUMO: bola salvada 10 s', now) }
      break
    }
    case 'loop': case 'ramp': {
      g.chain = now - g.lastMajorAt <= CHAIN_MS ? g.chain + 1 : 1
      g.lastMajorAt = now
      g.multiplier = Math.max(g.multiplier, multiplierFor(g.chain))
      award(g, kind === 'loop' ? POINTS.loop : POINTS.ramp)
      if (kind === 'loop') { p.stats.loops++; advance(g, 'bano', now) } else { p.stats.ramps++; advance(g, 'cabina', now) }
      if (g.multiball) { g.multiball.jackpots++; award(g, POINTS.jackpot + 25_000 * (g.multiball.jackpots - 1)); say(g, `JACKPOT ×${g.multiball.jackpots}`, now) }
      else if (g.chain >= 3 && now - g.messageAt > 1500) say(g, `COMBO ${g.chain} · MULTI ×${g.multiplier}`, now)
      break
    }
    case 'scoop': {
      award(g, POINTS.scoop)
      if (p.multiballLit && !g.multiball) {
        p.multiballLit = false; g.multiball = { jackpots: 0 }; g.ballSaveUntil = now + MULTIBALL_SAVE_MS
        g.actions.push({ type: 'addBall' }); say(g, 'CIERRE DE PISTA · MULTIBOLA · Jackpots en baño y cabina', now)
      } else {
        const gifts = ['GUARDARROPA · 20.000', 'GUARDARROPA · MONOLITO en la puerta', 'GUARDARROPA · luz D-A-N-Z', 'GUARDARROPA · bola salvada']
        const pick = (p.stats.loops + p.stats.ramps + p.stats.drops + g.pops) % gifts.length
        if (pick === 0) award(g, 20_000)
        if (pick === 1) p.kickback = true
        if (pick === 2) { const i = p.lanes.indexOf(false); if (i >= 0) p.lanes[i] = true }
        if (pick === 3) g.ballSaveUntil = Math.max(g.ballSaveUntil, now + 8000)
        say(g, gifts[pick], now)
      }
      break
    }
    case 'outlane':
      if (index === 0 && p.kickback) { p.kickback = false; g.actions.push({ type: 'kickback', ball }); say(g, 'MONOLITO: «Tú no te vas todavía».', now) }
      break
  }
  return g
}

/** Flipper press moves the lit top lanes (lane change), as on classic tables. */
export function laneChange(prev: PinballGame, side: 'left' | 'right'): PinballGame {
  if (prev.phase !== 'playing') return prev
  const g = clone(prev), p = current(g)
  p.lanes = side === 'left' ? [...p.lanes.slice(1), p.lanes[0]] : [p.lanes[3], ...p.lanes.slice(0, 3)]
  return g
}

export function ballBonus(p: Player) { return (p.stats.lanes * 5000 + p.stats.loops * 1500 + p.stats.ramps * 2000 + p.stats.drops * 500 + p.stats.missions * 10_000) * p.bonusX }

/**
 * A ball went down the drain. `left` is how many balls are still on the table. Multiball goes on while
 * one ball remains; ball save re-serves; otherwise bonus (lost on tilt) and the next turn.
 */
export function drain(prev: PinballGame, now: number, left = 0): PinballGame {
  if (prev.phase !== 'playing' && prev.phase !== 'tilt') return prev
  const g = clone(prev)
  if (left > 0) {
    if (g.phase === 'playing' && now < g.ballSaveUntil) { g.actions.push({ type: 'addBall' }); say(g, 'BOLA SALVADA', now) }
    else if (g.multiball && left === 1) {
      const p = current(g)
      g.multiball = null; p.done = []; p.round++; say(g, `FIN DEL CIERRE · VUELTA ${p.round}: misiones otra vez, más duras`, now)
    }
    return g
  }
  if (g.phase === 'playing' && now < g.ballSaveUntil) { g.actions.push({ type: 'serve' }); g.phase = 'launch'; say(g, 'BOLA SALVADA · Otra vez', now); return g }
  const p = current(g), bonus = g.phase === 'tilt' ? 0 : ballBonus(p)
  p.score += bonus; p.bonusX = 1; p.stats = { lanes: 0, loops: 0, ramps: 0, drops: 0, missions: 0 }; p.ball++
  if (g.multiball) { g.multiball = null; p.done = []; p.round++ }
  const nextTurn = g.players.findIndex((q, i) => i > g.turn && q.ball <= BALLS)
  const turn = nextTurn >= 0 ? nextTurn : g.players.findIndex(q => q.ball <= BALLS)
  if (turn < 0) { g.phase = 'over'; say(g, overText(g), now); return g }
  g.turn = turn
  const next = readyBall(g, now)
  next.message = `${bonus ? `BONUS ${bonus.toLocaleString('es-ES')} · ` : 'TILT · sin bonus · '}${who(next)}BOLA ${current(next).ball}`
  return next
}

function overText(g: PinballGame) {
  if (g.players.length === 1) return `FIN · ${g.players[0].score.toLocaleString('es-ES')} · ${RANKS[g.players[0].rank]}`
  const [a, b] = g.players
  return a.score === b.score ? 'EMPATE. Revancha.' : `GANA J${a.score > b.score ? 1 : 2} · ${Math.max(a.score, b.score).toLocaleString('es-ES')}`
}

export function nudge(prev: PinballGame, now = 0): PinballGame {
  if (prev.phase !== 'playing') return prev
  const g = clone(prev)
  g.nudges++
  if (g.nudges > MAX_NUDGES) { g.phase = 'tilt'; say(g, 'TILT · los flippers se apagan', now) }
  else if (g.nudges === MAX_NUDGES) say(g, 'CUIDADO · un empujón más y TILT', now)
  return g
}

/** Progress kept in this browser: best score per table and unlocked tables. Practice only, no DANZPOINTS. */
export type Progress = { best: Partial<Record<TableId, number>>; unlocked: TableId[] }
const KEY = 'danz-pinball-progress-v1'
export function readProgress(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Progress | null
    const ids = TABLES.map(t => t.id)
    const unlocked = Array.isArray(raw?.unlocked) ? raw.unlocked.filter(id => ids.includes(id)) : []
    const best: Progress['best'] = {}
    for (const id of ids) { const v = Number(raw?.best?.[id]); if (Number.isSafeInteger(v) && v > 0) best[id] = v }
    return { best, unlocked: Array.from(new Set<TableId>(['antro', ...unlocked])) }
  } catch { return { best: {}, unlocked: ['antro'] } }
}
export function saveProgress(p: Progress) { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* Practice only. */ } }

/** Tables whose unlock goal this game meets (any player, same game). */
export function goalsMet(g: PinballGame, progress: Progress): TableId[] {
  return TABLES.filter(t => t.unlock && !progress.unlocked.includes(t.id) && t.unlock.table === g.table && g.players.some(p => p.rank >= t.unlock!.rank && p.score >= t.unlock!.score)).map(t => t.id)
}
export function recordGame(g: PinballGame, progress: Progress): Progress {
  const top = Math.max(...g.players.map(p => p.score))
  return { best: { ...progress.best, [g.table]: Math.max(progress.best[g.table] ?? 0, top) }, unlocked: [...progress.unlocked, ...goalsMet(g, progress)] }
}
