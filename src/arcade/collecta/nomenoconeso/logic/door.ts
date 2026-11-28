import type { HiddenItemId, Metrics, Person, PersonArchetypeId } from '../types.ts'
import { NIGHTS } from '../data/nights.ts'
import { HIDDEN_ITEMS } from '../data/items.ts'
import { generatePerson, hashDraw } from './people.ts'
import { resolveInspection } from './inspection.ts'
import { updateMetrics } from './metrics.ts'
import { NAMES, REPLY, SAY_BY_REASON, SAY_BY_TYPE, WHY, pick } from '../data/lines.ts'

/**
 * NomeNoConEso v2 — the door in real time (owner decision 28/11):
 * live queue with patience, QR scan that can expose fakes, frisk hotspots,
 * an isometric room where admitted guests walk in, and trouble that breaks
 * out inside when the wrong person passes. Pure and deterministic (seeded).
 */

export const ZONES = ['pista', 'barra', 'chill', 'banos', 'cabina'] as const
export type Zone = (typeof ZONES)[number]
export const HOTSPOTS = ['chaqueta', 'bolsillos', 'bolso', 'zapatos'] as const
export type Hotspot = (typeof HOTSPOTS)[number]
export type TroubleKind = 'pelea' | 'botella' | 'directo' | 'drama' | 'hater' | 'menor'
export type ScanStatus = 'valida' | 'falsa' | 'sin-entrada' | 'vetado'

export type Waiting = { person: Person; arrivedAtMs: number; patienceMs: number }
export type Guest = {
  id: string
  person: Person | null
  zone: Zone
  slot: number
  enteredAtMs: number
  leaveAtMs: number
  trouble: TroubleKind | null
  troubleAtMs: number | null
  securityUntilMs: number | null
}
export type ScanResult = { status: ScanStatus; reason: string }
export type FriskState = { startedAtMs: number; windowMs: number; hidden: Hotspot | null; item: HiddenItemId | null; checked: Hotspot[]; found: HiddenItemId | null; done: boolean }
export type DoorLog = { atMs: number; text: string; tone: 'good' | 'bad' | 'info' }
export type DoorPhase = 'lista' | 'puerta' | 'pausa' | 'cierre' | 'game-over'
export type DoorEnd = 'vibe-cero' | 'aforo-reventado' | 'objetivos-cumplidos' | 'objetivos-fallidos' | 'abandonada'

export type DoorConfig = {
  id: string
  name: string
  briefing: string
  durationMs: number
  spawnEveryMs: number
  startQueue: number
  maxQueue: number
  patienceMs: number
  start: Metrics
  objectives: { minVibe: number; minScore: number; maxCapacity: number }
  archetypeIds: readonly PersonArchetypeId[]
}

export const SCAN_MS = 1100
export const FRISK_WINDOW_MS = 4200
export const FRISK_TAP_MS = 450
export const SECURITY_MS = 2500
export const TROUBLE_DRAIN_PER_S = 1.2
export const WALKOUT_VIBE = -4
export const SPEED_BONUS_MS = 5000
export const SPEED_BONUS = 4

/** Night 1 of the standalone door: same numbers as the plan's night 1, richer cast. */
export const DOOR_NIGHTS: readonly DoorConfig[] = [{
  id: NIGHTS[0].id,
  name: NIGHTS[0].name,
  briefing: 'Abre la puerta. Escanea el QR si dudas, cachea si algo abulta y no tardes: la cola se impacienta y lo que dejes pasar se ve dentro.',
  durationMs: 110_000,
  spawnEveryMs: 5200,
  startQueue: 3,
  maxQueue: 7,
  patienceMs: 24_000,
  start: { ...NIGHTS[0].start },
  objectives: { ...NIGHTS[0].objectives },
  archetypeIds: ['normal', 'crew', 'escondite', 'influencer', 'vvip', 'hater'],
}]

export type DoorState = {
  phase: DoorPhase
  resumePhase: DoorPhase | null
  configId: string
  seed: number
  nextIndex: number
  elapsedMs: number
  spawnClockMs: number
  metrics: Metrics
  queue: Waiting[]
  current: Waiting | null
  doorSinceMs: number
  scan: ScanResult | null
  scanUntilMs: number | null
  frisk: FriskState | null
  guests: Guest[]
  log: DoorLog[]
  lastDecision: { name: string; correct: boolean; line: string; choice: 'pasa' | 'fuera'; reply: string; why: string; fast: boolean } | null
  stats: { admitted: number; rejected: number; wrong: number; incidents: number; resolved: number; walkouts: number; fakesCaught: number }
  end: DoorEnd | null
  reducedMotion: boolean
}

export type DoorAction =
  | { type: 'empezar'; seed: number }
  | { type: 'tick'; dtMs: number }
  | { type: 'pausar' }
  | { type: 'reanudar' }
  | { type: 'salir' }
  | { type: 'escanear' }
  | { type: 'cachear' }
  | { type: 'tocar'; spot: Hotspot }
  | { type: 'cerrar-cacheo' }
  | { type: 'decidir'; choice: 'pasa' | 'fuera' }
  | { type: 'seguridad'; guestId: string }

const unit = (seed: number, index: number, salt: number) => hashDraw(seed, index, salt) / 4294967296
const config = (id: string) => DOOR_NIGHTS.find(item => item.id === id) ?? DOOR_NIGHTS[0]

export const TROUBLE_TEXT: Record<TroubleKind, { where: string; text: string }> = {
  pelea: { where: 'en la pista', text: 'SE ESTÁ LIANDO EN LA PISTA' },
  botella: { where: 'en la barra', text: 'BOTELLA DE FUERA EN LA BARRA' },
  directo: { where: 'en la cabina', text: 'DIRECTO SIN PERMISO JUNTO A LA CABINA' },
  drama: { where: 'en el chill', text: 'DRAMA EN EL CHILL' },
  hater: { where: 'en la pista', text: 'UN HATER CRITICANDO AL DJ' },
  menor: { where: 'en la barra', text: 'UN MENOR PIDIENDO EN LA BARRA' },
}

/** Trouble a wrong admit causes inside, by prohibition. A gate-crasher without ticket only costs money. */
export function troubleFor(person: Person): TroubleKind | null {
  switch (person.prohibition) {
    case 'botella-exterior': return 'botella'
    case 'objeto-peligroso': return 'pelea'
    case 'hater': return 'hater'
    case 'mal-rollo': return 'directo'
    case 'energia-negativa': return 'drama'
    case 'expulsado': return 'pelea'
    case 'menor': return 'menor'
    default: return null
  }
}

const TROUBLE_ZONE: Record<TroubleKind, Zone> = { pelea: 'pista', botella: 'barra', directo: 'cabina', drama: 'chill', hater: 'pista', menor: 'barra' }

/** What the QR reader says. Scanning is the only way to see a fake pass. */
export function scanPass(person: Person, seed: number, index: number): ScanResult {
  const t = person.ticket
  if (t.kind === 'ninguno') return { status: 'sin-entrada', reason: 'No hay QR que leer.' }
  if (person.prohibition === 'expulsado') return { status: 'vetado', reason: 'QR bueno… pero vetado en otra noche.' }
  if (!t.valid) {
    if (t.holder && t.holder !== person.displayName) return { status: 'falsa', reason: `El QR es de «${t.holder}».` }
    if (person.hiddenItemId === 'entrada-falsa') return { status: 'falsa', reason: 'Sello que brilla demasiado: copia.' }
    const reasons = ['QR de otra fecha.', 'Código de otra fiesta.', 'QR ya usado esta noche.']
    return { status: 'falsa', reason: reasons[hashDraw(seed, index, 9) % reasons.length] }
  }
  return { status: 'valida', reason: t.kind === 'lista' ? 'En la lista de esta noche.' : t.kind === 'invitacion' ? 'Invitación de esta noche.' : 'Pase de esta noche.' }
}

/** Gives each generated person a nickname, an arrival line and a matching ticket holder. */
export function dressPerson(person: Person, seed: number, index: number): Person {
  const key = person.prohibition === 'menor' ? 'menor' : person.prohibition === 'expulsado' ? 'expulsado' : person.archetypeId
  const name = pick(NAMES[key], unit(seed, index, 21))
  const say = person.prohibition ? pick(SAY_BY_REASON[person.prohibition], unit(seed, index, 22)) : pick(SAY_BY_TYPE[person.archetypeId], unit(seed, index, 22))
  const ownTicket = person.ticket.holder === person.displayName
  const holder = person.ticket.kind === 'ninguno' ? '' : ownTicket ? name : pick(NAMES.normal.filter(n => n !== name), unit(seed, index, 23))
  return { ...person, displayName: name, say, ticket: { ...person.ticket, holder } }
}

function spawn(state: DoorState, cfg: DoorConfig, atMs: number): DoorState {
  const person = dressPerson(generatePerson({ nightId: cfg.id, index: state.nextIndex, seed: state.seed, archetypeIds: cfg.archetypeIds }), state.seed, state.nextIndex)
  const patienceMs = Math.round(cfg.patienceMs * (0.8 + unit(state.seed, state.nextIndex, 4) * 0.4))
  return { ...state, queue: [...state.queue, { person, arrivedAtMs: atMs, patienceMs }], nextIndex: state.nextIndex + 1 }
}

function pullNext(state: DoorState): DoorState {
  const [next, ...rest] = state.queue
  return { ...state, current: next ?? null, queue: rest, doorSinceMs: state.elapsedMs, scan: null, scanUntilMs: null, frisk: null }
}

function log(state: DoorState, text: string, tone: DoorLog['tone']): DoorState {
  return { ...state, log: [...state.log.slice(-5), { atMs: state.elapsedMs, text, tone }] }
}

function addVibe(metrics: Metrics, delta: number): Metrics {
  return { ...metrics, vibe: Math.max(0, Math.min(100, metrics.vibe + delta)) }
}

function capacityOf(state: DoorState): number {
  return state.guests.length
}

function closeIfDone(state: DoorState): DoorState {
  if (state.phase !== 'puerta') return state
  const cfg = config(state.configId)
  const m = state.metrics
  let end: DoorEnd | null = null
  if (m.vibe <= 0) end = 'vibe-cero'
  else if (m.capacity > m.capacityMax) end = 'aforo-reventado'
  else if (state.elapsedMs >= cfg.durationMs) end = m.vibe >= cfg.objectives.minVibe && m.score >= cfg.objectives.minScore && m.capacity <= cfg.objectives.maxCapacity ? 'objetivos-cumplidos' : 'objetivos-fallidos'
  if (!end) return state
  return { ...state, phase: end === 'vibe-cero' || end === 'aforo-reventado' ? 'game-over' : 'cierre', end }
}

export function createDoorState(configId = DOOR_NIGHTS[0].id, reducedMotion = false): DoorState {
  const cfg = config(configId)
  return {
    phase: 'lista', resumePhase: null, configId: cfg.id, seed: 1, nextIndex: 0, elapsedMs: 0, spawnClockMs: 0,
    metrics: { ...cfg.start }, queue: [], current: null, doorSinceMs: 0, scan: null, scanUntilMs: null, frisk: null,
    guests: [], log: [], lastDecision: null,
    stats: { admitted: 0, rejected: 0, wrong: 0, incidents: 0, resolved: 0, walkouts: 0, fakesCaught: 0 },
    end: null, reducedMotion,
  }
}

/** Ambient crowd already inside when the door opens (counts for capacity, never causes trouble). */
function ambientGuests(cfg: DoorConfig, seed: number): Guest[] {
  return Array.from({ length: cfg.start.capacity }, (_, i) => ({
    id: `ambiente-${i}`, person: null, zone: (['pista', 'pista', 'barra', 'chill'] as const)[i % 4], slot: i,
    enteredAtMs: -10_000, leaveAtMs: 30_000 + Math.round(unit(seed, i, 7) * 60_000), trouble: null, troubleAtMs: null, securityUntilMs: null,
  }))
}

function pickZone(person: Person, seed: number, index: number): Zone {
  if (person.archetypeId === 'crew' || person.archetypeId === 'vvip') return unit(seed, index, 5) < 0.5 ? 'cabina' : 'pista'
  const r = unit(seed, index, 5)
  return r < 0.5 ? 'pista' : r < 0.75 ? 'barra' : r < 0.9 ? 'chill' : 'banos'
}

export function reduceDoor(state: DoorState, action: DoorAction): DoorState {
  const cfg = config(state.configId)
  switch (action.type) {
    case 'empezar': {
      if (state.phase !== 'lista') return state
      let next: DoorState = { ...createDoorState(cfg.id, state.reducedMotion), seed: action.seed | 0, phase: 'puerta' }
      next = { ...next, guests: ambientGuests(cfg, next.seed) }
      for (let i = 0; i < cfg.startQueue; i++) next = spawn(next, cfg, 0)
      return log(pullNext(next), 'Puerta abierta. Primera persona.', 'info')
    }
    case 'pausar':
      return state.phase === 'puerta' ? { ...state, phase: 'pausa', resumePhase: 'puerta' } : state
    case 'reanudar':
      return state.phase === 'pausa' ? { ...state, phase: state.resumePhase ?? 'puerta', resumePhase: null } : state
    case 'salir':
      return state.phase === 'cierre' || state.phase === 'game-over' ? state : { ...state, phase: 'cierre', end: 'abandonada' }
    case 'tick': {
      if (state.phase !== 'puerta' || !Number.isFinite(action.dtMs) || action.dtMs <= 0) return state
      const dt = Math.min(250, action.dtMs)
      const now = Math.min(cfg.durationMs, state.elapsedMs + dt)
      let next: DoorState = { ...state, elapsedMs: now, spawnClockMs: state.spawnClockMs + dt }
      // Arrivals.
      while (next.spawnClockMs >= cfg.spawnEveryMs) {
        next = { ...next, spawnClockMs: next.spawnClockMs - cfg.spawnEveryMs }
        if (next.queue.length < cfg.maxQueue) next = spawn(next, cfg, now)
        else next = log({ ...next, metrics: addVibe(next.metrics, -2) }, 'Cola llena: la calle se calienta.', 'bad')
      }
      if (!next.current && next.queue.length) next = pullNext(next)
      // Patience: people in the queue give up.
      const leaving = next.queue.filter(w => now - w.arrivedAtMs >= w.patienceMs)
      if (leaving.length) {
        next = { ...next, queue: next.queue.filter(w => now - w.arrivedAtMs < w.patienceMs), metrics: addVibe(next.metrics, WALKOUT_VIBE * leaving.length), stats: { ...next.stats, walkouts: next.stats.walkouts + leaving.length } }
        next = log(next, leaving.length === 1 ? `${leaving[0].person.displayName} se va harto de esperar.` : `${leaving.length} personas se van hartas de esperar.`, 'bad')
      }
      // Scan finishes.
      if (next.scanUntilMs !== null && now >= next.scanUntilMs && next.current) {
        const scan = scanPass(next.current.person, next.seed, next.nextIndex)
        next = { ...next, scan, scanUntilMs: null }
      }
      // Frisk window closes.
      if (next.frisk && !next.frisk.done && now >= next.frisk.startedAtMs + next.frisk.windowMs) next = { ...next, frisk: { ...next.frisk, done: true } }
      // Inside: trouble breaks out, drains vibe, security clears it, guests leave.
      let drain = 0
      const guests: Guest[] = []
      for (const g of next.guests) {
        if (g.securityUntilMs !== null && now >= g.securityUntilMs) { next = log({ ...next, stats: { ...next.stats, resolved: next.stats.resolved + 1 }, metrics: { ...next.metrics, score: next.metrics.score + 5 } }, 'Seguridad lo saca. Vuelve la calma.', 'good'); continue }
        if (g.trouble && g.troubleAtMs !== null && g.securityUntilMs === null) {
          if (now >= g.troubleAtMs && state.elapsedMs < g.troubleAtMs) next = log({ ...next, stats: { ...next.stats, incidents: next.stats.incidents + 1 } }, TROUBLE_TEXT[g.trouble].text, 'bad')
          if (now >= g.troubleAtMs) drain += TROUBLE_DRAIN_PER_S * dt / 1000
        }
        if (!g.trouble && now >= g.leaveAtMs) continue
        guests.push(g)
      }
      next = { ...next, guests, metrics: { ...addVibe(next.metrics, -drain), capacity: guests.length } }
      return closeIfDone(next)
    }
    case 'escanear': {
      if (state.phase !== 'puerta' || !state.current || state.scan || state.scanUntilMs !== null || state.frisk) return state
      return { ...state, scanUntilMs: state.elapsedMs + SCAN_MS }
    }
    case 'cachear': {
      if (state.phase !== 'puerta' || !state.current || state.frisk || state.scanUntilMs !== null) return state
      const person = state.current.person
      const hidden = person.hiddenItemId ? HOTSPOTS[hashDraw(state.seed, state.nextIndex, 11) % HOTSPOTS.length] : null
      return { ...state, frisk: { startedAtMs: state.elapsedMs, windowMs: FRISK_WINDOW_MS, hidden, item: person.hiddenItemId, checked: [], found: null, done: false } }
    }
    case 'tocar': {
      const f = state.frisk
      if (state.phase !== 'puerta' || !f || f.done || f.checked.includes(action.spot)) return state
      const hit = f.hidden === action.spot
      const checked = [...f.checked, action.spot]
      const next: FriskState = { ...f, checked, found: hit ? f.item : f.found, done: hit || checked.length === HOTSPOTS.length }
      // Each pat-down costs a little time at the door.
      return { ...state, frisk: next, elapsedMs: Math.min(cfg.durationMs, state.elapsedMs + FRISK_TAP_MS) }
    }
    case 'cerrar-cacheo':
      return state.frisk ? { ...state, frisk: { ...state.frisk, done: true } } : state
    case 'decidir': {
      if (state.phase !== 'puerta' || !state.current || state.scanUntilMs !== null) return state
      const person = state.current.person
      const res = resolveInspection({ person, choice: action.choice, revealedItem: Boolean(state.frisk?.found), frisked: Boolean(state.frisk) })
      const fast = res.correct && state.elapsedMs - state.doorSinceMs <= SPEED_BONUS_MS
      let metrics = updateMetrics(state.metrics, { ...res, capacity: 0, score: res.score + (fast ? SPEED_BONUS : 0) })
      let next: DoorState = { ...state, metrics }
      const stats = { ...state.stats, wrong: state.stats.wrong + (res.correct ? 0 : 1) }
      if (action.choice === 'pasa') {
        const trouble = troubleFor(person)
        const zone = trouble ? TROUBLE_ZONE[trouble] : pickZone(person, state.seed, state.nextIndex)
        const guest: Guest = {
          id: person.id, person, zone, slot: state.nextIndex, enteredAtMs: state.elapsedMs,
          leaveAtMs: state.elapsedMs + 40_000 + Math.round(unit(state.seed, state.nextIndex, 6) * 30_000),
          trouble, troubleAtMs: trouble ? state.elapsedMs + 3000 + Math.round(unit(state.seed, state.nextIndex, 8) * 4000) : null, securityUntilMs: null,
        }
        const guests = [...state.guests, guest]
        metrics = { ...metrics, capacity: guests.length }
        next = { ...next, guests, metrics, stats: { ...stats, admitted: stats.admitted + 1 } }
      } else {
        const caught = state.scan?.status === 'falsa' || state.scan?.status === 'vetado' ? 1 : 0
        next = { ...next, stats: { ...stats, rejected: stats.rejected + 1, fakesCaught: stats.fakesCaught + caught } }
      }
      const replies = action.choice === 'pasa' ? (res.correct ? REPLY.passGood : REPLY.passBad) : (res.correct ? REPLY.outGood : REPLY.outBad)
      const reply = pick(replies, unit(state.seed, state.nextIndex, 31))
      const why = WHY[person.prohibition ?? 'clean']
      next = { ...next, lastDecision: { name: person.displayName, correct: res.correct, line: res.line, choice: action.choice, reply, why, fast } }
      return closeIfDone(pullNext(next))
    }
    case 'seguridad': {
      if (state.phase !== 'puerta') return state
      const target = state.guests.find(g => g.id === action.guestId)
      if (!target || !target.trouble || target.troubleAtMs === null || state.elapsedMs < target.troubleAtMs || target.securityUntilMs !== null) return state
      return log({ ...state, guests: state.guests.map(g => g.id === target.id ? { ...g, securityUntilMs: state.elapsedMs + SECURITY_MS } : g) }, `Seguridad va ${TROUBLE_TEXT[target.trouble].where}.`, 'info')
    }
  }
}

/** Active incidents (already broken out, not yet cleared). */
export function activeIncidents(state: DoorState): Guest[] {
  return state.guests.filter(g => g.trouble && g.troubleAtMs !== null && state.elapsedMs >= g.troubleAtMs)
}

export function capacityLabel(state: DoorState): string {
  return `${capacityOf(state)}/${state.metrics.capacityMax}`
}

export function itemName(id: HiddenItemId | null): string {
  return id ? HIDDEN_ITEMS.find(item => item.id === id)?.name ?? id : 'Nada raro'
}
