import type { BotLevel } from '../arena/bot.ts'

export const CHASE_WIDTH = 880
export const CHASE_HEIGHT = 600
export const CHASE_RADIUS = 24
export const CHASE_DURATION = 60_000
export const DASH_MS = 190
export const DASH_COOLDOWN = 3000
export const TAG_GRACE = 1200
export type PlayerId = 0 | 1
export type Vector = { x: number; y: number }
export type ChasePlayer = Vector & { score: number; dashUntil: number; dashReadyAt: number; facing: Vector; moving: boolean; hiddenUntil?: number; slowUntil?: number }
/** Collecta 2.0: map, rules variant and items. The classic club with plain tag stays the default. */
export type ChaseMapId = 'club' | 'ropero' | 'cocina' | 'parking'
export type ChaseMode = 'tag' | 'hot'
export type ChaseConfig = { map: ChaseMapId; mode: ChaseMode; items: boolean; bestOf?: 1 | 3; /** Against the machine: P2 is automatic. */ cpu?: BotLevel }
export type ChaseItemKind = 'cono' | 'vip' | 'foco'
export type ChaseItem = Vector & { id: number; kind: ChaseItemKind }
export type Cone = Vector & { until: number }
export type ChaseEvent = { id: number; kind: 'item' | 'boom' | 'tag'; at: number; player: PlayerId; detail?: string }
export const CLASSIC_CHASE: ChaseConfig = { map: 'club', mode: 'tag', items: false }
export const HOT_TARGET = 3
export const CONE_SIZE = 34
export type Chase = {
  phase: 'ready' | 'playing' | 'paused' | 'over'; elapsed: number; match: number
  players: [ChasePlayer, ChasePlayer]; hunter: PlayerId; protectedUntil: number
  tags: number; lastTagAt: number; lastCatcher: PlayerId | null; winner: PlayerId | 'draw' | null
  /** Best of 3: rounds won so far, whether the series is decided, and who lost the last round (catch-up). */
  series?: [number, number]; seriesOver?: boolean; comeback?: PlayerId | null; seriesRound?: number
  /** Against the machine, plain tag: how long each side has held the invoice. Holding it less wins. */
  held?: [number, number]
  config?: ChaseConfig; items?: ChaseItem[]; cones?: Cone[]; nextItem?: number; hotUntil?: number; booms?: number; lastBoomAt?: number; events?: ChaseEvent[]; nextEvent?: number
}
export type Obstacle = { x: number; y: number; w: number; h: number; kind: 'booth' | 'speaker' | 'rack' | 'counter' | 'column' | 'door' | 'car'; door?: 0 | 1 }
/** Symmetric club with two open loops and room for both players to turn. */
export const CHASE_OBSTACLES: readonly Obstacle[] = [
  { x: 360, y: 232, w: 160, h: 136, kind: 'booth' },
  { x: 168, y: 122, w: 128, h: 62, kind: 'speaker' }, { x: 584, y: 122, w: 128, h: 62, kind: 'speaker' },
  { x: 168, y: 416, w: 128, h: 62, kind: 'speaker' }, { x: 584, y: 416, w: 128, h: 62, kind: 'speaker' },
]
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
const other = (id: PlayerId): PlayerId => id === 0 ? 1 : 0
function unit(input: Vector): Vector {
  const x = Number.isFinite(input.x) ? input.x : 0, y = Number.isFinite(input.y) ? input.y : 0
  const length = Math.hypot(x, y)
  return length > 1 ? { x: x / length, y: y / length } : { x, y }
}
const mirror = (list: Obstacle[]): Obstacle[] => [...list, ...list.map(r => ({ ...r, x: CHASE_WIDTH - r.x - r.w, y: CHASE_HEIGHT - r.y - r.h }))]
export const CHASE_MAPS: { id: ChaseMapId; name: string; note: string; obstacles: readonly Obstacle[]; tunnel?: boolean }[] = [
  { id: 'club', name: 'EL CLUB', note: 'Cabina en el centro y cuatro altavoces. El clásico.', obstacles: CHASE_OBSTACLES },
  { id: 'ropero', name: 'EL ROPERO', note: 'Pasillos entre burras de abrigos y dos cortinas que se abren y cierran.', obstacles: mirror([
    { x: 170, y: 70, w: 22, h: 190, kind: 'rack' }, { x: 300, y: 150, w: 22, h: 200, kind: 'rack' }, { x: 420, y: 40, w: 40, h: 120, kind: 'rack' },
    { x: 170, y: 340, w: 22, h: 150, kind: 'rack' }, { x: 192, y: 260, w: 108, h: 18, kind: 'door', door: 0 },
  ]) },
  { id: 'cocina', name: 'LA COCINA', note: 'Islas de acero y puertas de vaivén que cambian cada 3 segundos.', obstacles: mirror([
    { x: 210, y: 120, w: 170, h: 60, kind: 'counter' }, { x: 210, y: 270, w: 60, h: 120, kind: 'counter' },
    { x: 400, y: 250, w: 18, h: 100, kind: 'door', door: 1 }, { x: 60, y: 470, w: 120, h: 40, kind: 'counter' },
  ]) },
  { id: 'parking', name: 'EL PARKING', note: 'Columnas, coches y un túnel: sal por un lado y entra por el otro.', tunnel: true, obstacles: mirror([
    { x: 190, y: 100, w: 36, h: 36, kind: 'column' }, { x: 190, y: 464, w: 36, h: 36, kind: 'column' }, { x: 330, y: 200, w: 36, h: 36, kind: 'column' },
    { x: 260, y: 30, w: 110, h: 54, kind: 'car' }, { x: 300, y: 380, w: 54, h: 100, kind: 'car' },
  ]) },
]
export const DOOR_SWING = 3000
const configOf = (s: Chase) => s.config ?? CLASSIC_CHASE
export const chaseMapOf = (s: Chase) => CHASE_MAPS.find(m => m.id === configOf(s).map) ?? CHASE_MAPS[0]
export const doorShut = (r: Obstacle, time: number) => r.kind !== 'door' || Math.floor(time / DOOR_SWING) % 2 === r.door
/** Solid scenery right now: static pieces, shut doors and dropped cones. */
export function chaseSolids(s: Chase, time = s.elapsed): Obstacle[] {
  const map = chaseMapOf(s)
  return [...map.obstacles.filter(r => doorShut(r, time)), ...(s.cones ?? []).filter(c => c.until > time).map(c => ({ x: c.x - CONE_SIZE / 2, y: c.y - CONE_SIZE / 2, w: CONE_SIZE, h: CONE_SIZE, kind: 'column' as const }))]
}
const overlaps = (p: Vector, r: Obstacle) => (p.x - clamp(p.x, r.x, r.x + r.w)) ** 2 + (p.y - clamp(p.y, r.y, r.y + r.h)) ** 2 < CHASE_RADIUS ** 2 - .0001
export function chaseBlocked(p: Vector, obstacles: readonly Obstacle[] = CHASE_OBSTACLES): boolean {
  return obstacles.some(r => overlaps(p, r))
}
/** A capture cannot reach through solid scenery, even at a corner. */
function blockedSight(a: Vector, b: Vector, obstacles: readonly Obstacle[] = CHASE_OBSTACLES): boolean {
  return obstacles.some(r => {
    let enter = 0, leave = 1
    for (const [origin, delta, lo, hi] of [[a.x, b.x - a.x, r.x, r.x + r.w], [a.y, b.y - a.y, r.y, r.y + r.h]]) {
      if (Math.abs(delta) < 1e-8) { if (origin < lo || origin > hi) return false }
      else { const t1 = (lo - origin) / delta, t2 = (hi - origin) / delta; enter = Math.max(enter, Math.min(t1, t2)); leave = Math.min(leave, Math.max(t1, t2)); if (enter > leave) return false }
    }
    return true
  })
}
const hashN = (a: number, b: number) => { let x = (a ^ Math.imul(b + 1, 0x45d9f3b)) >>> 0; x = Math.imul(x ^ x >>> 16, 0x45d9f3b); return (x ^ x >>> 16) >>> 0 }
export const hotFuse = (match: number, n: number) => 12_000 + hashN(match, n) % 6000
const ITEM_SPOTS: Vector[] = [{ x: 440, y: 90 }, { x: 440, y: 510 }, { x: 250, y: 300 }, { x: 630, y: 300 }, { x: 120, y: 80 }, { x: 760, y: 520 }]
export const ITEM_NAMES: Record<ChaseItemKind, string> = { cono: 'CONO', vip: 'PASE VIP', foco: 'FOCO' }
export function createChase(match = 1, config?: ChaseConfig): Chase {
  const player = (x: number, facing: number): ChasePlayer => ({ x, y: 300, score: 0, dashUntil: 0, dashReadyAt: 0, facing: { x: facing, y: 0 }, moving: false })
  const base: Chase = { phase: 'ready', elapsed: 0, match, players: [player(110, 1), player(770, -1)], hunter: match % 2 ? 0 : 1, protectedUntil: 0, tags: 0, lastTagAt: -9999, lastCatcher: null, winner: null }
  if (!config) return base
  return { ...base, config, items: [], cones: [], nextItem: 1, hotUntil: config.mode === 'hot' ? hotFuse(match, 0) : undefined, booms: 0, lastBoomAt: -9999, events: [], nextEvent: 1, ...(config.cpu && config.mode === 'tag' ? { held: [0, 0] as [number, number] } : {}), ...(config.bestOf === 3 ? { series: [0, 0] as [number, number], seriesRound: 1 } : {}) }
}
export const COMEBACK_COOLDOWN = 1800
export const SERIES_MAX_ROUNDS = 5
export function startChase(s: Chase): Chase {
  if (s.phase === 'playing') return s
  if (s.phase !== 'over') return { ...s, phase: 'playing' }
  const next = createChase(s.match + 1, s.config)
  // Best of 3: the series carries over and the loser of the last round recharges the sprint faster.
  if (s.config?.bestOf === 3 && s.series && !s.seriesOver) return { ...next, phase: 'playing', series: [...s.series], seriesRound: seriesRounds(s) + 1, comeback: typeof s.winner === 'number' ? other(s.winner) : null }
  return { ...next, phase: 'playing' }
}
export const pauseChase = (s: Chase): Chase => s.phase === 'playing' ? { ...s, phase: 'paused' } : s
export function dashChase(s: Chase, id: PlayerId): Chase {
  if (s.phase !== 'playing' || s.players[id].dashReadyAt > s.elapsed) return s
  const players = [...s.players] as Chase['players']
  players[id] = { ...players[id], dashUntil: s.elapsed + DASH_MS, dashReadyAt: s.elapsed + (s.comeback === id ? COMEBACK_COOLDOWN : DASH_COOLDOWN) }
  return { ...s, players }
}

/** Pure simulation with <=8ms collision steps; no browser, wall clock or network. */
export function stepChase(previous: Chase, input: [Vector, Vector], delta: number): Chase {
  if (previous.phase !== 'playing' || !Number.isFinite(delta) || delta <= 0) return previous
  const state: Chase = { ...previous, players: previous.players.map(p => ({ ...p, facing: { ...p.facing } })) as Chase['players'] }
  const config = configOf(state), map = chaseMapOf(state), hot = config.mode === 'hot'
  if (state.items) state.items = [...state.items]
  if (state.held) state.held = [...state.held]
  if (state.cones) state.cones = state.cones.filter(c => c.until > state.elapsed)
  if (state.events) state.events = state.events.filter(e => e.at > state.elapsed - 2000)
  const push = (e: Omit<ChaseEvent, 'id'>) => { if (state.events) { state.events.push({ ...e, id: state.nextEvent ?? 1 }); state.nextEvent = (state.nextEvent ?? 1) + 1 } }
  const end = Math.min(CHASE_DURATION, state.elapsed + Math.min(1000, delta)), intent = input.map(unit)
  while (state.elapsed < end && state.phase === 'playing') {
    const dt = Math.min(8, end - state.elapsed, ...state.players.filter(p => p.dashUntil > state.elapsed).map(p => p.dashUntil - state.elapsed))
    const before = state.elapsed
    state.elapsed += dt
    if (state.held) state.held[state.hunter] += dt
    const solids = state.config ? chaseSolids(state, state.elapsed) : CHASE_OBSTACLES
    for (const id of [0, 1] as const) {
      const p = state.players[id], direction = intent[id]
      p.moving = Math.hypot(direction.x, direction.y) > .01
      if (p.moving) p.facing = direction
      // A player already inside a door's swing may always walk out of it.
      const mine = solids.filter(r => !(r.kind === 'door' && overlaps(p, r)))
      const velocity = before < p.dashUntil ? p.facing : direction
      const slow = (p.slowUntil ?? 0) > before ? .6 : 1
      const distance = (id === state.hunter ? 180 : 170) * (before < p.dashUntil ? 1.95 : 1) * slow * dt / 1000
      let rawX = p.x + velocity.x * distance
      // Parking tunnel: the middle band of each side wall wraps around.
      if (map.tunnel && p.y > 255 && p.y < 345) { if (rawX < CHASE_RADIUS - 1) rawX = CHASE_WIDTH - CHASE_RADIUS; else if (rawX > CHASE_WIDTH - CHASE_RADIUS + 1) rawX = CHASE_RADIUS }
      const x = clamp(rawX, CHASE_RADIUS, CHASE_WIDTH - CHASE_RADIUS)
      if (!chaseBlocked({ x, y: p.y }, mine)) p.x = x
      const y = clamp(p.y + velocity.y * distance, CHASE_RADIUS, CHASE_HEIGHT - CHASE_RADIUS)
      if (!chaseBlocked({ x: p.x, y }, mine)) p.y = y
    }
    // Items: picked up by touch and used at once.
    if (config.items && state.items) {
      const slot = Math.floor(state.elapsed / 7000)
      if (slot > 0 && Math.floor(before / 7000) !== slot && state.items.length < 2) {
        // Only spots that are open floor on this map (and stay open when doors shut).
        const spots = ITEM_SPOTS.filter(at => !chaseBlocked(at, map.obstacles))
        const spot = spots[hashN(state.match, slot) % spots.length], kinds: ChaseItemKind[] = ['cono', 'vip', 'foco']
        const kind = kinds[hashN(state.match * 7, slot) % 3]
        for (const at of [spot, { x: CHASE_WIDTH - spot.x, y: CHASE_HEIGHT - spot.y }]) if (!state.items.some(i => Math.hypot(i.x - at.x, i.y - at.y) < 10)) state.items.push({ ...at, kind, id: (state.nextItem = (state.nextItem ?? 1) + 1) })
      }
      for (const id of [0, 1] as const) {
        const p = state.players[id], item: ChaseItem | undefined = state.items.find((i: ChaseItem) => Math.hypot(i.x - p.x, i.y - p.y) < CHASE_RADIUS + 16)
        if (!item) continue
        state.items = state.items.filter((i: ChaseItem) => i !== item)
        const rival = state.players[id === 0 ? 1 : 0]
        if (item.kind === 'vip') p.hiddenUntil = state.elapsed + 2500
        else if (item.kind === 'foco') rival.slowUntil = state.elapsed + 2000
        else {
          const back = { x: clamp(p.x - p.facing.x * 60, 40, CHASE_WIDTH - 40), y: clamp(p.y - p.facing.y * 60, 40, CHASE_HEIGHT - 40) }
          if (!chaseBlocked(back, [{ x: rival.x - CHASE_RADIUS, y: rival.y - CHASE_RADIUS, w: CHASE_RADIUS * 2, h: CHASE_RADIUS * 2, kind: 'column' }])) state.cones = [...(state.cones ?? []), { ...back, until: state.elapsed + 5000 }]
        }
        push({ kind: 'item', at: state.elapsed, player: id, detail: item.kind })
      }
    }
    const [a, b] = state.players
    if (state.elapsed >= state.protectedUntil && Math.hypot(a.x - b.x, a.y - b.y) <= CHASE_RADIUS * 2 && !blockedSight(a, b, solids)) {
      if (!hot) state.players[state.hunter].score++
      state.lastCatcher = state.hunter; state.hunter = other(state.hunter)
      state.tags++; state.lastTagAt = state.elapsed; state.protectedUntil = state.elapsed + TAG_GRACE
      push({ kind: 'tag', at: state.elapsed, player: state.lastCatcher })
    }
    // Marrón caliente: whoever holds the invoice when the fuse ends hands the rival a point.
    if (hot && state.hotUntil !== undefined && state.elapsed >= state.hotUntil) {
      const loser = state.hunter, winner = other(loser)
      state.players[winner].score++
      state.booms = (state.booms ?? 0) + 1; state.lastBoomAt = state.elapsed
      push({ kind: 'boom', at: state.elapsed, player: loser })
      state.players[0] = { ...state.players[0], x: 110, y: 300, dashUntil: 0 }; state.players[1] = { ...state.players[1], x: 770, y: 300, dashUntil: 0 }
      state.protectedUntil = state.elapsed + TAG_GRACE; state.hotUntil = state.elapsed + hotFuse(state.match, state.booms)
      if (state.players[winner].score >= HOT_TARGET) { state.phase = 'over'; state.winner = winner }
    }
  }
  if (state.phase === 'playing' && state.elapsed >= CHASE_DURATION) {
    state.phase = 'over'
    // Roles swap on every capture, so captures alone end level: against the machine the clock decides.
    if (state.held) state.winner = state.held[0] === state.held[1] ? 'draw' : state.held[0] < state.held[1] ? 0 : 1
    else state.winner = state.players[0].score === state.players[1].score ? 'draw' : state.players[0].score > state.players[1].score ? 0 : 1
  }
  if ((state.phase as Chase['phase']) === 'over' && state.config?.bestOf === 3) {
    const series: [number, number] = [...(state.series ?? [0, 0])]
    if (typeof state.winner === 'number') series[state.winner]++
    state.series = series
    state.seriesOver = series[0] >= 2 || series[1] >= 2 || seriesRounds(state) >= SERIES_MAX_ROUNDS
  }
  return state
}
/** Rounds played in the current series, draws included. */
const seriesRounds = (s: Chase) => s.seriesRound ?? 1
