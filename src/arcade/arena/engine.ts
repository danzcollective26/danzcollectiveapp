import { drunkCurse, roped, stepBoss, type BossState } from './boss.ts'

export const ARENA_COLS = 11
export const ARENA_ROWS = 9
export const ROUND_MS = 60_000
export const FUSE_MS = 1900
export const BLAST_MS = 550
/** Collecta 2.0: the cleaning crew closes the floor during the last 15 s of a round. */
export const SUDDEN_MS = 15_000
/** Collecta 2.0: an eliminated player may take revenge from the stands for this long. */
export const GHOST_MS = 10_000
export const CURSE_MS = 9_000
export const REMOTE_MS = 8_000
export const BELT_MS = 500
export const DOOR_MS = 4_000
export const RING_FLIP_MS = 6_000
export const LIGHT_EVERY = 5_000
export const LIGHT_WARN = 1_500
export type PlayerId = 0 | 1 | 2 | 3
export type Direction = 'up' | 'down' | 'left' | 'right'
export type Phase = 'ready' | 'playing' | 'paused' | 'round-over' | 'match-over'
export type Tile = 0 | 1 | 2 | 3 // floor, speaker, flight case, closing wall (sudden death)
export type PickupKind = 'range' | 'stock' | 'speed' | 'kick' | 'glove' | 'remote' | 'curse'
export type CurseKind = 'invert' | 'slow' | 'leak' | 'short'
export type Curse = { kind: CurseKind; until: number; passAt: number }
export type Player = {
  x: number; y: number; alive: boolean; nextMove: number; range: number; capacity: number
  speed?: number; kick?: boolean; glove?: boolean; remote?: boolean; curse?: Curse | null
  facing?: Direction; slide?: Direction | null; teleReadyAt?: number
  ghost?: boolean; ghostUntil?: number; revengeUsed?: boolean
}
export type Flight = { fromX: number; fromY: number; at: number }
export type Bomb = { id: number; x: number; y: number; owner: PlayerId; range: number; due: number; remote?: boolean; slide?: Direction | null; nextSlide?: number; flight?: Flight; /** Dropped by a boss trick: does not use up their own discs. */ thrown?: boolean }
export type Blast = { cell: number; until: number }
export type Pickup = { cell: number; kind: PickupKind; readyAt: number }
export type Mechanic = 'belts' | 'ring' | 'ice' | 'tele' | 'doors' | 'lights'
export type StageId = 'club' | 'almacen' | 'cabina' | 'barra' | 'taquillas' | 'backstage' | 'escenario' | 'custom'
export type LayoutId = Exclude<StageId, 'custom'>
export type StageDef = { id: StageId; name: string; tagline: string; crates: number; mechanics: Mechanic[]; layout?: LayoutId }
export type Feature = null | { kind: 'belt'; dir: Direction; ring?: boolean } | { kind: 'ice' } | { kind: 'tele'; to: number } | { kind: 'door'; group: 0 | 1 }
export type PowerupSet = 'classic' | 'all' | 'none'
export type ArenaRules = { players?: 2 | 3 | 4; stage: StageId | 'rotation'; custom?: StageDef; banned?: [StageId | null, StageId | null]; wins: number; roundMs: number; suddenDeath: boolean; revenge: boolean; powerups: PowerupSet; /** After a draw, the next round is a short golden one. */ golden?: boolean }
export type PlayerStats = { discs: number; crates: number; pickups: number; chain: number; revenges: number }
export type ArenaEventKind = 'pickup' | 'death' | 'ghost' | 'revive' | 'tele' | 'throw' | 'kick' | 'light' | 'closing' | 'curse' | 'detonate' | 'trick' | 'strike'
export type ArenaEvent = { id: number; kind: ArenaEventKind; at: number; cell: number; player?: PlayerId; detail?: string }
export type Arena = {
  seed: number; round: number; phase: Phase; elapsed: number; tiles: Tile[]
  players: Player[]; scores: number[]; bombs: Bomb[]; blasts: Blast[]
  pickups: Pickup[]; winner: PlayerId | 'draw' | null; nextBomb: number
  rules?: ArenaRules; stage?: StageDef; features?: Feature[]; stats?: PlayerStats[]
  events?: ArenaEvent[]; nextEvent?: number; boss?: BossState
  /** Golden round: the rules of the match, to go back to when it ends. */
  golden?: ArenaRules
}
export type ArenaInput = (Direction | null)[]

/** Exactly the original duel: fixed club, two upgrades, no sudden death and no revenge. */
export const CLASSIC_RULES: ArenaRules = { stage: 'club', wins: 3, roundMs: ROUND_MS, suddenDeath: false, revenge: false, powerups: 'classic' }
/** Collecta 2.0 defaults offered by the menu. */
export const DEFAULT_RULES: ArenaRules = { stage: 'rotation', wins: 3, roundMs: ROUND_MS, suddenDeath: true, revenge: true, powerups: 'all', golden: true }

export const STAGES: readonly StageDef[] = [
  { id: 'club', name: 'PISTA PRINCIPAL', tagline: 'El clásico: rejilla de altavoces y flightcases.', crates: 4, mechanics: [] },
  { id: 'almacen', name: 'ALMACÉN', tagline: 'Estanterías largas y dos cintas que arrastran discos y gente.', crates: 5, mechanics: ['belts'] },
  { id: 'cabina', name: 'CABINA DJ', tagline: 'Pista abierta. Un anillo gira alrededor de la cabina y cambia de sentido.', crates: 3, mechanics: ['ring'] },
  { id: 'barra', name: 'BARRA MOJADA', tagline: 'Una barra larga parte el local y el suelo resbala: si entras, no paras.', crates: 3, mechanics: ['ice'] },
  { id: 'taquillas', name: 'TAQUILLAS', tagline: 'Pasillos de taquillas. Entra en una y sal por la de enfrente.', crates: 4, mechanics: ['tele'] },
  { id: 'backstage', name: 'BACKSTAGE', tagline: 'Pasillos y camerinos: las puertas se abren y cierran cada 4 segundos.', crates: 3, mechanics: ['doors'] },
  { id: 'escenario', name: 'ESCENARIO', tagline: 'Torres de truss en diagonal. Los focos caen: mira el aviso y apártate.', crates: 3, mechanics: ['lights'] },
]
/**
 * Collecta 2.1: each venue has its own floor plan (# = fixed piece). All plans are
 * point-symmetric, keep both spawn corners and the outer lanes open, and leave
 * every mechanic cell free. The club plan is the original pillar grid.
 */
export const LAYOUTS: Record<LayoutId, readonly string[]> = {
  club: ['###########', '#.........#', '#.#.#.#.#.#', '#.........#', '#.#.#.#.#.#', '#.........#', '#.#.#.#.#.#', '#.........#', '###########'],
  almacen: ['###########', '#.........#', '#.##...##.#', '#.........#', '#.##.#.##.#', '#.........#', '#.##...##.#', '#.........#', '###########'],
  cabina: ['###########', '#.........#', '#.#.....#.#', '#.........#', '#.#.###.#.#', '#.........#', '#.#.....#.#', '#.........#', '###########'],
  barra: ['###########', '#.........#', '#..#...#..#', '#.........#', '#..#####..#', '#.........#', '#..#...#..#', '#.........#', '###########'],
  taquillas: ['###########', '#.........#', '#..#.#.#..#', '#..#...#..#', '#.........#', '#..#...#..#', '#..#.#.#..#', '#.........#', '###########'],
  backstage: ['###########', '#.........#', '#.#.#.#.#.#', '#.........#', '#..##.##..#', '#.........#', '#.#.#.#.#.#', '#.........#', '###########'],
  escenario: ['###########', '#.........#', '#...#.#...#', '#.#.....#.#', '#...#.#...#', '#.#.....#.#', '#...#.#...#', '#.........#', '###########'],
}
export const LAYOUT_IDS = Object.keys(LAYOUTS) as LayoutId[]
export const layoutOf = (stage?: StageDef): LayoutId => stage?.layout ?? (stage && stage.id !== 'custom' ? stage.id : 'club')
export const ROTATION: readonly StageId[] = ['club', 'almacen', 'cabina', 'barra', 'taquillas', 'backstage', 'escenario']
export const MECHANIC_NAMES: Record<Mechanic, string> = { belts: 'CINTAS', ring: 'ANILLO', ice: 'SUELO MOJADO', tele: 'TAQUILLAS', doors: 'PUERTAS', lights: 'FOCOS' }

export const cellAt = (x: number, y: number) => y * ARENA_COLS + x
const offsets: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const opposite: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' }
const same = (a: { x: number; y: number }, b: { x: number; y: number }) => a.x === b.x && a.y === b.y
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < ARENA_COLS && y < ARENA_ROWS
export const mirrorCell = (cell: number) => ARENA_COLS * ARENA_ROWS - 1 - cell
export const hash = (seed: number, n: number) => { let x = (seed ^ Math.imul(n + 1, 0x45d9f3b)) >>> 0; x = Math.imul(x ^ x >>> 16, 0x45d9f3b); return (x ^ x >>> 16) >>> 0 }
const planSolid = (layout: LayoutId, x: number, y: number) => LAYOUTS[layout][y]?.[x] !== '.'
export const isSolid = (tile: Tile) => tile === 1 || tile === 3
export const onRing = (x: number, y: number) => inside(x, y) && (x === 0 || y === 0 || x === ARENA_COLS - 1 || y === ARENA_ROWS - 1)

export const rulesOf = (state: Arena) => state.rules ?? CLASSIC_RULES
export const roundMsOf = (state: Arena) => rulesOf(state).roundMs
export function stageFor(rules: ArenaRules, seed: number, round: number): StageDef {
  if (rules.stage === 'custom' && rules.custom) return rules.custom
  // Vetoes: each player may strike one stage from the rotation (never all of them).
  const pool = ROTATION.filter(id => !rules.banned?.includes(id)), list = pool.length ? pool : ROTATION
  const id = rules.stage === 'rotation' ? list[(round - 1 + seed) % list.length] : rules.stage
  return STAGES.find(s => s.id === id) ?? STAGES[0]
}

/** Features never sit on spawns or their escape lanes; every layout is point-symmetric. */
function buildFeatures(stage: StageDef): Feature[] {
  const features: Feature[] = Array(ARENA_COLS * ARENA_ROWS).fill(null)
  const m = new Set(stage.mechanics), layout = layoutOf(stage)
  if (m.has('belts')) for (let x = 2; x <= 8; x++) { features[cellAt(x, 3)] = { kind: 'belt', dir: 'right' }; features[cellAt(10 - x, 5)] = { kind: 'belt', dir: 'left' } }
  if (m.has('ring')) for (let y = 3; y <= 5; y++) for (let x = 3; x <= 7; x++) {
    if (x === 5 && y === 4) continue
    if (y !== 3 && y !== 5 && x !== 3 && x !== 7) continue
    const dir: Direction = y === 3 && x < 7 ? 'right' : x === 7 && y < 5 ? 'down' : y === 5 && x > 3 ? 'left' : 'up'
    features[cellAt(x, y)] = { kind: 'belt', dir, ring: true }
  }
  if (m.has('tele')) for (const [a, b] of [[cellAt(1, 4), cellAt(9, 4)], [cellAt(5, 1), cellAt(5, 7)]]) { features[a] = { kind: 'tele', to: b }; features[b] = { kind: 'tele', to: a } }
  if (m.has('doors')) for (const [x, y, group] of [[3, 2, 0], [7, 6, 0], [5, 2, 0], [5, 6, 0], [7, 2, 1], [3, 6, 1]] as const) features[cellAt(x, y)] = { kind: 'door', group }
  // Wet floor covers the open middle of whatever plan the stage uses.
  if (m.has('ice')) for (let y = 1; y < ARENA_ROWS - 1; y++) for (let x = 3; x <= 7; x++) if (!features[cellAt(x, y)] && !planSolid(layout, x, y) && !(m.has('ring') && x === 5 && y === 4)) features[cellAt(x, y)] = { kind: 'ice' }
  return features
}
/** Fixed pieces of a stage: its plan minus any mechanic cell, plus the DJ booth for the ring. */
export function stageSolid(stage: StageDef, features: Feature[], x: number, y: number): boolean {
  if (onRing(x, y)) return true
  if (stage.mechanics.includes('ring') && x === 5 && y === 4) return true
  if (features[cellAt(x, y)]) return false
  return planSolid(layoutOf(stage), x, y)
}

/** Spawn corners: the duel uses the first two (opposite ends); a crowd of 3 or 4 fills the other corners. */
export const SPAWNS: readonly [number, number, Direction][] = [[1, 1, 'right'], [9, 7, 'left'], [9, 1, 'left'], [1, 7, 'right']]
export const playerCount = (rules: ArenaRules) => rules.players ?? 2
export function createArena(seed = 1, round = 1, scores: number[] = [0, 0], rules: ArenaRules = CLASSIC_RULES, stats?: PlayerStats[]): Arena {
  const count = playerCount(rules)
  const stage = stageFor(rules, seed, round), features = buildFeatures(stage)
  const tiles: Tile[] = Array.from({ length: ARENA_COLS * ARENA_ROWS }, (_, i) => {
    const x = i % ARENA_COLS, y = Math.floor(i / ARENA_COLS)
    if (stageSolid(stage, features, x, y)) return 1
    // Symmetric cover and open perimeter lanes give both players an escape.
    if (x === 1 || x === 9 || y === 1 || y === 7) return 0
    const f = features[i]
    if (f && f.kind !== 'ice') return 0
    return hash(seed + round * 7919, Math.min(i, 98 - i)) % 5 >= 5 - stage.crates ? 2 : 0
  })
  const player = (x: number, y: number, facing: Direction): Player => ({ x, y, alive: true, nextMove: 0, range: 2, capacity: 2, speed: 0, kick: false, glove: false, remote: false, curse: null, facing, slide: null, teleReadyAt: 0, ghost: false, ghostUntil: 0, revengeUsed: false })
  const blank = (): PlayerStats => ({ discs: 0, crates: 0, pickups: 0, chain: 0, revenges: 0 })
  return {
    seed, round, phase: 'ready', elapsed: 0, tiles, players: SPAWNS.slice(0, count).map(([x, y, facing]) => player(x, y, facing)), scores: Array.from({ length: count }, (_, i) => scores[i] ?? 0), bombs: [], blasts: [], pickups: [], winner: null, nextBomb: 1,
    rules, stage, features, stats: Array.from({ length: count }, (_, i) => stats?.[i] ? { ...stats[i] } : blank()), events: [], nextEvent: 1,
  }
}

/** Ronda de oro: open floor, everyone armed alike, no second chances, and the cleaning crew is in after 10 s. */
export const GOLDEN_MS = 25_000
function goldenRound(state: Arena, rules: ArenaRules): Arena {
  const next = createArena(state.seed, state.round + 1, state.scores, { ...rules, roundMs: GOLDEN_MS, suddenDeath: true, revenge: false }, state.stats)
  return { ...next, golden: rules, tiles: next.tiles.map(t => t === 2 ? 0 : t), players: next.players.map(p => ({ ...p, range: 3, speed: 1 })) }
}

export function startArena(state: Arena): Arena {
  if (state.phase === 'playing') return state
  const rules = state.golden ?? rulesOf(state)
  if (state.phase === 'round-over' && state.winner === 'draw' && rules.golden) return { ...goldenRound(state, rules), phase: 'playing' }
  if (state.phase === 'match-over') return { ...createArena(state.seed + 1, 1, [], rules), phase: 'playing' }
  if (state.phase === 'round-over') return { ...createArena(state.seed, state.round + 1, state.scores, rules, state.stats), phase: 'playing' }
  return { ...state, phase: 'playing' }
}
export const pauseArena = (state: Arena): Arena => state.phase === 'playing' ? { ...state, phase: 'paused' } : state

/** Doors follow a fixed timetable but never close on a player or a disc. */
export function doorClosed(state: Arena, cell: number, time = state.elapsed): boolean {
  if (state.boss && roped(state, cell, time)) return true
  const f = state.features?.[cell]
  if (!f || f.kind !== 'door') return false
  if (Math.floor(time / DOOR_MS) % 2 !== f.group) return false
  return !state.players.some(p => p.alive && cellAt(p.x, p.y) === cell) && !state.bombs.some(b => cellAt(b.x, b.y) === cell)
}
export function beltDirection(state: Arena, cell: number, time = state.elapsed): Direction | null {
  const f = state.features?.[cell]
  if (!f || f.kind !== 'belt') return null
  return f.ring && Math.floor(time / RING_FLIP_MS) % 2 === 1 ? opposite[f.dir] : f.dir
}

/** Sudden death closes point-symmetric pairs of cells in a spiral, outside in, over the stage's open cells. */
const spiralCache = new Map<string, number[][]>()
function spiralFor(tiles: Tile[], key: string): number[][] {
  const cached = spiralCache.get(key)
  if (cached) return cached
  const order: number[] = []
  let left = 1, top = 1, right = ARENA_COLS - 2, bottom = ARENA_ROWS - 2
  while (left <= right && top <= bottom) {
    for (let x = left; x <= right; x++) order.push(cellAt(x, top))
    for (let y = top + 1; y <= bottom; y++) order.push(cellAt(right, y))
    if (top < bottom) for (let x = right - 1; x >= left; x--) order.push(cellAt(x, bottom))
    if (left < right) for (let y = bottom - 1; y > top; y--) order.push(cellAt(left, y))
    left++; top++; right--; bottom--
  }
  const seen = new Set<number>(), groups: number[][] = []
  for (const cell of order) {
    if (seen.has(cell) || tiles[cell] === 1) continue
    const pair = mirrorCell(cell); seen.add(cell); seen.add(pair)
    groups.push(pair === cell ? [cell] : [cell, pair])
  }
  spiralCache.set(key, groups)
  return groups
}
/** The spiral is fixed per stage plan, so it is computed from the round's starting pieces. */
const SPIRAL = (state: Arena) => {
  const stage = state.stage
  const base = stage ? createBasePlan(stage) : null
  return base ? spiralFor(base.tiles, base.key) : spiralFor(state.tiles.map(t => t === 3 ? 0 : t === 2 ? 0 : t) as Tile[], 'state')
}
function createBasePlan(stage: StageDef) {
  const key = `${layoutOf(stage)}:${[...stage.mechanics].sort().join(',')}`
  if (spiralCache.has(key)) return { key, tiles: [] as Tile[] }
  const features = buildFeatures(stage)
  const tiles = Array.from({ length: ARENA_COLS * ARENA_ROWS }, (_, i) => stageSolid(stage, features, i % ARENA_COLS, Math.floor(i / ARENA_COLS)) ? 1 : 0) as Tile[]
  return { key, tiles }
}
export function suddenStart(state: Arena) { return rulesOf(state).suddenDeath ? roundMsOf(state) - SUDDEN_MS : Infinity }
/** When a cell will be closed by the cleaning crew (Infinity if never this round). */
export function closingAt(state: Arena, cell: number): number {
  const start = suddenStart(state)
  if (!Number.isFinite(start)) return Infinity
  const spiral = SPIRAL(state), index = spiral.findIndex(group => group.includes(cell))
  return index < 0 ? Infinity : start + index * (SUDDEN_MS / spiral.length)
}
export const CLOSING_TIMES = (state: Arena) => { const spiral = SPIRAL(state); return spiral.map((group, index) => ({ cells: group, at: suddenStart(state) + index * (SUDDEN_MS / spiral.length) })) }

/** Falling stage lights: warnings start every 5 s, the strike lands 1.5 s later. */
function lightCells(state: Arena, k: number): number[] {
  const candidates: number[] = []
  const features = state.features ?? [], stage = state.stage ?? STAGES[0]
  for (let y = 1; y < ARENA_ROWS - 1; y++) for (let x = 1; x < ARENA_COLS - 1; x++) if (!stageSolid(stage, features, x, y) && !(x === 1 && y === 1) && !(x === 9 && y === 7) && !(state.players.length > 2 && ((x === 9 && y === 1) || (x === 1 && y === 7)))) candidates.push(cellAt(x, y))
  const cell = candidates[hash(state.seed * 31 + state.round, k) % candidates.length]
  return cell === mirrorCell(cell) ? [cell] : [cell, mirrorCell(cell)]
}
function strikeCells(tiles: Tile[], centre: number): number[] {
  const out = [centre], x0 = centre % ARENA_COLS, y0 = Math.floor(centre / ARENA_COLS)
  for (const [dx, dy] of Object.values(offsets)) { const x = x0 + dx, y = y0 + dy; if (inside(x, y) && !isSolid(tiles[cellAt(x, y)])) out.push(cellAt(x, y)) }
  return out
}
export function lightWarnings(state: Arena): { cells: number[]; strikeAt: number }[] {
  if (!state.stage?.mechanics.includes('lights')) return []
  const out: { cells: number[]; strikeAt: number }[] = []
  const k = Math.floor((state.elapsed - LIGHT_EVERY) / LIGHT_EVERY)
  for (const n of [k, k + 1]) {
    if (n < 0) continue
    const start = LIGHT_EVERY + n * LIGHT_EVERY, strikeAt = start + LIGHT_WARN
    if (state.elapsed >= start && state.elapsed < strikeAt) out.push({ cells: lightCells(state, n).flatMap(c => strikeCells(state.tiles, c)), strikeAt })
  }
  return out
}

function pushEvent(events: ArenaEvent[], counter: { n: number }, event: Omit<ArenaEvent, 'id'>) { events.push({ ...event, id: counter.n++ }) }
const free = (state: Arena, tiles: Tile[], bombs: Bomb[], players: Player[], cell: number, time: number) => {
  const x = cell % ARENA_COLS, y = Math.floor(cell / ARENA_COLS)
  return inside(x, y) && tiles[cell] === 0 && !doorClosed({ ...state, bombs, players }, cell, time) && !bombs.some(b => b.x === x && b.y === y) && !players.some(p => p.alive && p.x === x && p.y === y)
}

export function placeBomb(state: Arena, owner: PlayerId): Arena {
  const p = state.players[owner]
  if (state.phase !== 'playing' || !p.alive || state.bombs.some(b => same(b, p)) || state.bombs.filter(b => b.owner === owner && !b.thrown).length >= p.capacity) return state
  const remote = Boolean(p.remote), range = p.curse?.kind === 'short' ? 1 : p.range
  const bomb: Bomb = { id: state.nextBomb, x: p.x, y: p.y, owner, range, due: state.elapsed + (remote ? REMOTE_MS : FUSE_MS) }
  if (remote) bomb.remote = true
  const stats = state.stats ? state.stats.map((s, id) => id === owner ? { ...s, discs: s.discs + 1 } : s) : undefined
  return { ...state, nextBomb: state.nextBomb + 1, bombs: [...state.bombs, bomb], ...(stats ? { stats } : {}) }
}

/** Ghosts on the border ring throw a disc inwards; it lands on the first free cell from two steps in. */
export function ghostLanding(state: Arena, id: PlayerId): number | null {
  const p = state.players[id]
  if (!p.ghost) return null
  const dir: Direction | null = p.x === 0 && p.y > 0 && p.y < ARENA_ROWS - 1 ? 'right' : p.x === ARENA_COLS - 1 && p.y > 0 && p.y < ARENA_ROWS - 1 ? 'left' : p.y === 0 && p.x > 0 && p.x < ARENA_COLS - 1 ? 'down' : p.y === ARENA_ROWS - 1 && p.x > 0 && p.x < ARENA_COLS - 1 ? 'up' : null
  if (!dir) return null
  const [dx, dy] = offsets[dir]
  for (let d = 2; d < Math.max(ARENA_COLS, ARENA_ROWS) - 1; d++) {
    const x = p.x + dx * d, y = p.y + dy * d
    if (!inside(x, y) || onRing(x, y)) break
    // Never land in flames that are still burning: the disc would go off in the ghost's hand.
    if (free(state, state.tiles, state.bombs, state.players, cellAt(x, y), state.elapsed) && !state.blasts.some(b => b.cell === cellAt(x, y) && b.until > state.elapsed)) return cellAt(x, y)
  }
  return null
}
function throwFrom(state: Arena, bomb: Bomb, dir: Direction): Arena {
  const [dx, dy] = offsets[dir]
  const others = state.bombs.filter(b => b.id !== bomb.id)
  let land: number | null = null
  for (let d = 3; d < 12; d++) {
    const x = bomb.x + dx * d, y = bomb.y + dy * d
    if (!inside(x, y) || onRing(x, y)) {
      for (let back = d - 1; back >= 1; back--) { const c = cellAt(bomb.x + dx * back, bomb.y + dy * back); if (free(state, state.tiles, others, state.players, c, state.elapsed)) { land = c; break } }
      break
    }
    if (free(state, state.tiles, others, state.players, cellAt(x, y), state.elapsed)) { land = cellAt(x, y); break }
  }
  if (land === null) return state
  const moved: Bomb = { ...bomb, x: land % ARENA_COLS, y: Math.floor(land / ARENA_COLS), slide: null, due: Math.max(bomb.due, state.elapsed + 450), flight: { fromX: bomb.x, fromY: bomb.y, at: state.elapsed } }
  const events = [...(state.events ?? [])], counter = { n: state.nextEvent ?? 1 }
  pushEvent(events, counter, { kind: 'throw', at: state.elapsed, cell: land, player: bomb.owner })
  return { ...state, bombs: state.bombs.map(b => b.id === bomb.id ? moved : b), events, nextEvent: counter.n }
}

/** The single action button: ghost throw, glove throw, remote detonation or a new disc. */
export function actArena(state: Arena, id: PlayerId): Arena {
  if (state.phase !== 'playing') return state
  const p = state.players[id]
  if (p.ghost) {
    if (state.bombs.some(b => b.owner === id)) return state
    const land = ghostLanding(state, id)
    if (land === null) return state
    const events = [...(state.events ?? [])], counter = { n: state.nextEvent ?? 1 }
    pushEvent(events, counter, { kind: 'throw', at: state.elapsed, cell: land, player: id })
    const stats = state.stats?.map((s, n) => n === id ? { ...s, discs: s.discs + 1 } : s)
    return { ...state, nextBomb: state.nextBomb + 1, bombs: [...state.bombs, { id: state.nextBomb, x: land % ARENA_COLS, y: Math.floor(land / ARENA_COLS), owner: id, range: 2, due: state.elapsed + FUSE_MS, flight: { fromX: p.x, fromY: p.y, at: state.elapsed } }], events, nextEvent: counter.n, ...(stats ? { stats } : {}) }
  }
  if (!p.alive) return state
  const under = state.bombs.find(b => same(b, p))
  if (under && p.glove) return throwFrom(state, under, p.facing ?? 'right')
  if (p.remote && state.bombs.some(b => b.owner === id && b.remote)) {
    const events = [...(state.events ?? [])], counter = { n: state.nextEvent ?? 1 }
    pushEvent(events, counter, { kind: 'detonate', at: state.elapsed, cell: cellAt(p.x, p.y), player: id })
    return { ...state, bombs: state.bombs.map(b => b.owner === id && b.remote ? { ...b, due: state.elapsed } : b), events, nextEvent: counter.n }
  }
  return placeBomb(state, id)
}

/** What the action button does right now, for labels. */
export function actionLabel(state: Arena, id: PlayerId): 'DISCO' | 'LANZAR' | 'DETONAR' {
  const p = state.players[id]
  if (p.ghost) return 'LANZAR'
  if (p.glove && state.bombs.some(b => same(b, p))) return 'LANZAR'
  if (p.remote && state.bombs.some(b => b.owner === id && b.remote)) return 'DETONAR'
  return 'DISCO'
}

const CLASSIC_KINDS: PickupKind[] = ['range', 'stock']
const ALL_KINDS: PickupKind[] = ['range', 'range', 'stock', 'stock', 'speed', 'speed', 'kick', 'glove', 'remote', 'curse']
const CURSES: CurseKind[] = ['invert', 'slow', 'leak', 'short']
export const PICKUP_NAMES: Record<PickupKind, string> = { range: '+ALCANCE', stock: '+DISCO', speed: 'ZAPATILLAS', kick: 'PATADA', glove: 'GUANTE', remote: 'MANDO', curse: 'RESACA' }
export const CURSE_NAMES: Record<CurseKind, string> = { invert: 'MANDOS AL REVÉS', slow: 'PIES DE PLOMO', leak: 'SE TE CAEN LOS DISCOS', short: 'ONDA CORTA' }
function pickupFor(state: Arena, cell: number, readyAt: number): Pickup | null {
  const set = rulesOf(state).powerups
  if (set === 'none') return null
  const reward = hash(state.seed + state.round, cell)
  if (reward % 3 !== 0) return null
  if (set === 'classic') return { cell, kind: reward % 2 ? 'stock' : 'range', readyAt }
  return { cell, kind: ALL_KINDS[(reward >>> 5) % ALL_KINDS.length], readyAt }
}
void CLASSIC_KINDS

const cadence = (p: Player, sliding: boolean) => sliding ? 100 : p.curse?.kind === 'slow' ? 260 : 160 - 15 * Math.min(2, p.speed ?? 0)

/** Deterministic grid simulation, independent of the renderer and browser clocks. */
export function stepArena(state: Arena, input: ArenaInput, delta: number): Arena {
  if (state.phase !== 'playing') return state
  const before = state.elapsed
  const elapsed = state.elapsed + Math.max(0, Math.min(100, Number.isFinite(delta) ? delta : 0))
  const rules = rulesOf(state), features = state.features ?? []
  const players = state.players.map(p => ({ ...p }))
  const events = (state.events ?? []).filter(e => e.at > elapsed - 2000), counter = { n: state.nextEvent ?? 1 }
  const stats = state.stats ? state.stats.map(s => ({ ...s })) : null
  let tiles = state.tiles
  let bombs = state.bombs
  const editTiles = () => { if (tiles === state.tiles) tiles = [...state.tiles]; return tiles }
  const view = () => ({ ...state, tiles, bombs, players })
  const kicks: { bomb: number; dir: Direction }[] = []
  const moved = players.map(() => false)

  // Ghosts walk the border ring; they never collide with anything.
  players.forEach((p, id) => {
    if (!p.ghost) return
    if (elapsed >= (p.ghostUntil ?? 0)) { p.ghost = false; return }
    const direction = input[id]
    if (!direction || elapsed < p.nextMove) return
    const [dx, dy] = offsets[direction], x = p.x + dx, y = p.y + dy
    if (onRing(x, y)) { p.x = x; p.y = y; p.nextMove = elapsed + 140; p.facing = direction }
  })

  const candidates = players.map((p, id) => {
    if (!p.alive) return { x: p.x, y: p.y }
    const onIce = features[cellAt(p.x, p.y)]?.kind === 'ice' && Boolean(p.slide)
    let direction = onIce ? p.slide! : input[id]
    if (direction && !onIce && p.curse?.kind === 'invert') direction = opposite[direction]
    if (!direction || elapsed < p.nextMove) return { x: p.x, y: p.y }
    p.facing = direction
    const [dx, dy] = offsets[direction], x = p.x + dx, y = p.y + dy
    const blocked = !inside(x, y) || tiles[cellAt(x, y)] !== 0 || doorClosed(view(), cellAt(x, y), elapsed)
    const bomb = bombs.find(b => b.x === x && b.y === y)
    if (blocked || bomb) {
      if (bomb && !blocked && p.kick) kicks.push({ bomb: bomb.id, dir: direction })
      if (onIce) p.slide = null
      return { x: p.x, y: p.y }
    }
    return { x, y }
  })
  // Two players aiming at the same cell both stay put (with two players this is exactly the old rule).
  const clash = candidates.map((c, id) => players.some((o, j) => j !== id && o.alive && players[id].alive && same(c, candidates[j])))
  players.forEach((p, id) => {
    const conflict = clash[id]
    if (!p.alive || conflict || same(p, candidates[id])) { if (conflict && p.slide) p.slide = null; return }
    const sliding = features[cellAt(p.x, p.y)]?.kind === 'ice' && Boolean(p.slide)
    const direction = (sliding ? p.slide : p.facing) ?? 'right'
    p.x = candidates[id].x; p.y = candidates[id].y; moved[id] = true
    const here = features[cellAt(p.x, p.y)]
    p.slide = here?.kind === 'ice' ? direction : null
    p.nextMove = elapsed + cadence(p, Boolean(p.slide))
    if (here?.kind === 'tele' && elapsed >= (p.teleReadyAt ?? 0)) {
      const tx = here.to % ARENA_COLS, ty = Math.floor(here.to / ARENA_COLS)
      if (!bombs.some(b => b.x === tx && b.y === ty) && !players.some((o, j) => j !== id && o.alive && o.x === tx && o.y === ty)) {
        p.x = tx; p.y = ty; p.teleReadyAt = elapsed + 900
        pushEvent(events, counter, { kind: 'tele', at: elapsed, cell: here.to, player: id as PlayerId })
      }
    }
  })

  // Discs: kicks, slides, belts. Every movement only enters free floor.
  if (kicks.length) bombs = bombs.map(b => { const k = kicks.find(k => k.bomb === b.id); return k ? { ...b, slide: k.dir, nextSlide: elapsed } : b })
  if (kicks.length) for (const k of kicks) { const b = bombs.find(b => b.id === k.bomb)!; pushEvent(events, counter, { kind: 'kick', at: elapsed, cell: cellAt(b.x, b.y) }) }
  if (bombs.some(b => b.slide)) {
    bombs = bombs.map(b => ({ ...b }))
    for (const b of bombs) {
      let guard = 0
      while (b.slide && (b.nextSlide ?? 0) <= elapsed && guard++ < 4) {
        const [dx, dy] = offsets[b.slide], target = cellAt(b.x + dx, b.y + dy)
        if (free(state, tiles, bombs.filter(o => o !== b), players, target, elapsed)) { b.x += dx; b.y += dy; b.nextSlide = (b.nextSlide ?? elapsed) + 80 }
        else b.slide = null
      }
    }
  }
  if (features.some(f => f?.kind === 'belt') && Math.floor(before / BELT_MS) !== Math.floor(elapsed / BELT_MS)) {
    bombs = bombs.map(b => ({ ...b }))
    for (const b of bombs) {
      const dir = b.slide ? null : beltDirection(view(), cellAt(b.x, b.y), elapsed)
      if (!dir) continue
      const [dx, dy] = offsets[dir], target = cellAt(b.x + dx, b.y + dy)
      if (free(state, tiles, bombs.filter(o => o !== b), players, target, elapsed)) { b.x += dx; b.y += dy }
    }
    players.forEach((p, id) => {
      if (!p.alive || moved[id] || input[id]) return
      const dir = beltDirection(view(), cellAt(p.x, p.y), elapsed)
      if (!dir) return
      const [dx, dy] = offsets[dir], target = cellAt(p.x + dx, p.y + dy)
      if (free(state, tiles, bombs, players, target, elapsed)) { p.x += dx; p.y += dy; p.nextMove = Math.max(p.nextMove, elapsed + 80) }
    })
  }

  // Curses: leaking discs and passing the hangover on by standing next to the rival.
  players.forEach((p, id) => {
    if (p.curse && elapsed >= p.curse.until) p.curse = null
    if (p.alive && p.curse?.kind === 'leak') {
      const placed = placeBomb({ ...state, elapsed, bombs, players, ...(stats ? { stats } : {}) }, id as PlayerId)
      if (placed.bombs !== bombs) { bombs = placed.bombs; state = { ...state, nextBomb: placed.nextBomb }; if (stats && placed.stats) stats[id] = { ...placed.stats[id] } }
    }
  })
  for (let i = 0; i < players.length; i++) for (let j = i + 1; j < players.length; j++) {
    const a = players[i], b = players[j]
    if (a.alive && b.alive && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) <= 1 && Boolean(a.curse) !== Boolean(b.curse)) {
      const [from, to] = a.curse ? [a, b] : [b, a]
      if (elapsed >= from.curse!.passAt) { to.curse = { ...from.curse!, passAt: elapsed + 1500 }; from.curse = null; pushEvent(events, counter, { kind: 'curse', at: elapsed, cell: cellAt(to.x, to.y), player: (to === a ? i : j) as PlayerId, detail: to.curse.kind }) }
    }
  }

  let pickups = [...state.pickups]
  const blasts = state.blasts.filter(b => b.until > elapsed)
  const lit = new Set(blasts.map(b => b.cell))

  // Falling stage lights strike once their warning ends.
  if (state.stage?.mechanics.includes('lights')) {
    for (let k = Math.max(0, Math.floor((before - LIGHT_EVERY - LIGHT_WARN) / LIGHT_EVERY)); ; k++) {
      const strike = LIGHT_EVERY + k * LIGHT_EVERY + LIGHT_WARN
      if (strike > elapsed) break
      if (strike <= before) continue
      for (const centre of lightCells(state, k)) for (const cell of strikeCells(tiles, centre)) {
        if (tiles[cell] === 2) editTiles()[cell] = 0
        lit.add(cell); blasts.push({ cell, until: elapsed + BLAST_MS })
        pickups = pickups.filter(p => p.cell !== cell)
      }
      pushEvent(events, counter, { kind: 'light', at: elapsed, cell: lightCells(state, k)[0] })
    }
  }

  // A boss' trick: announced first, then applied with the same flames, discs and hangovers as everything else.
  const trick = state.boss ? stepBoss({ ...state, tiles, bombs, players }, elapsed) : null
  if (trick) {
    for (const cell of trick.lethal) { lit.add(cell); blasts.push({ cell, until: elapsed + BLAST_MS }) }
    if (trick.bombs.length) { bombs = [...bombs, ...trick.bombs]; state = { ...state, nextBomb: state.nextBomb + trick.bombs.length } }
    for (const id of trick.drunk) { players[id].curse = drunkCurse(elapsed); pushEvent(events, counter, { kind: 'curse', at: elapsed, cell: cellAt(players[id].x, players[id].y), player: id as PlayerId, detail: 'invert' }) }
    for (const e of trick.events) pushEvent(events, counter, { ...e, at: elapsed, player: 1 })
  }

  const queue = bombs.filter(b => b.due <= elapsed || lit.has(cellAt(b.x, b.y)))
  const detonated = new Set<number>(), fresh = new Set<number>(), broken = new Map<number, PlayerId>()
  const chainCount = players.map(() => 0)
  while (queue.length) {
    const bomb = queue.shift()!
    if (detonated.has(bomb.id)) continue
    detonated.add(bomb.id); chainCount[bomb.owner]++
    fresh.add(cellAt(bomb.x, bomb.y))
    for (const [dx, dy] of Object.values(offsets)) for (let distance = 1; distance <= bomb.range; distance++) {
      const x = bomb.x + dx * distance, y = bomb.y + dy * distance, cell = cellAt(x, y)
      if (!inside(x, y) || isSolid(tiles[cell]) || doorClosed(view(), cell, elapsed)) break
      fresh.add(cell)
      if (tiles[cell] === 2) { if (!broken.has(cell)) broken.set(cell, bomb.owner); break }
      // Every disc occupies its cell for this whole simulation step. A blast
      // must not travel farther merely because another due disc was processed first.
      const chain = bombs.find(b => b.x === x && b.y === y)
      if (chain) { if (!detonated.has(chain.id)) queue.push(chain); break }
    }
  }
  if (stats) chainCount.forEach((n, id) => { if (n > stats[id].chain) stats[id].chain = n })
  if (fresh.size) {
    bombs = bombs.filter(b => !detonated.has(b.id))
    pickups = pickups.filter(p => !fresh.has(p.cell))
    for (const cell of fresh) { lit.add(cell); blasts.push({ cell, until: elapsed + BLAST_MS }) }
    if (broken.size) {
      editTiles()
      for (const [cell, owner] of broken) {
        tiles[cell] = 0
        if (stats) stats[owner].crates++
        const pickup = pickupFor(state, cell, elapsed + BLAST_MS)
        if (pickup) pickups.push(pickup)
      }
    }
  }

  // Sudden death: the cleaning crew closes cells in symmetric pairs.
  const start = suddenStart(state)
  if (Number.isFinite(start) && elapsed >= start) {
    if (before < start) pushEvent(events, counter, { kind: 'closing', at: elapsed, cell: cellAt(5, 4) })
    for (const { cells, at } of CLOSING_TIMES(state)) {
      if (at > elapsed) break
      for (const cell of cells) {
        if (tiles[cell] === 3 || tiles[cell] === 1) continue
        editTiles()[cell] = 3
        bombs = bombs.filter(b => cellAt(b.x, b.y) !== cell)
        pickups = pickups.filter(p => p.cell !== cell)
        players.forEach(p => { if (p.alive && cellAt(p.x, p.y) === cell) lit.add(cell) })
      }
    }
  }

  const died = players.map(p => p.alive && lit.has(cellAt(p.x, p.y)))
  died.forEach((dead, id) => { if (dead) { players[id].alive = false; pushEvent(events, counter, { kind: 'death', at: elapsed, cell: cellAt(players[id].x, players[id].y), player: id as PlayerId }) } })
  // Revenge from the stands is a duel rule; crowds of 3 or 4 play without it.
  if (rules.revenge && players.length === 2 && died[0] !== died[1]) {
    const loser = (died[0] ? 0 : 1) as PlayerId, other = players[loser === 0 ? 1 : 0], p = players[loser]
    if (other.ghost) {
      // The survivor fell while the rival haunted the stands: the ghost walks back in.
      const back = reentry(state, tiles, bombs, players, lit, other)
      if (back !== null) {
        Object.assign(other, { alive: true, ghost: false, x: back % ARENA_COLS, y: Math.floor(back / ARENA_COLS), nextMove: elapsed + 250, range: 2, capacity: 2, speed: 0, kick: false, glove: false, remote: false, curse: null, slide: null })
        if (stats) stats[loser === 0 ? 1 : 0].revenges++
        pushEvent(events, counter, { kind: 'revive', at: elapsed, cell: back, player: (loser === 0 ? 1 : 0) as PlayerId })
      }
    }
    if (!p.revengeUsed && other.alive) {
      const seat = ringSeat(p.x, p.y)
      Object.assign(p, { ghost: true, ghostUntil: elapsed + GHOST_MS, revengeUsed: true, x: seat % ARENA_COLS, y: Math.floor(seat / ARENA_COLS), nextMove: elapsed + 200, curse: null, slide: null })
      pushEvent(events, counter, { kind: 'ghost', at: elapsed, cell: seat, player: loser })
    }
  }

  pickups = pickups.filter(pickup => {
    const id = players.findIndex(p => p.alive && pickup.readyAt <= elapsed && cellAt(p.x, p.y) === pickup.cell)
    if (id < 0) return true
    const p = players[id]
    if (pickup.kind === 'range') p.range = Math.min(4, p.range + 1)
    else if (pickup.kind === 'stock') p.capacity = Math.min(3, p.capacity + 1)
    else if (pickup.kind === 'speed') p.speed = Math.min(2, (p.speed ?? 0) + 1)
    else if (pickup.kind === 'kick') p.kick = true
    else if (pickup.kind === 'glove') p.glove = true
    else if (pickup.kind === 'remote') p.remote = true
    else p.curse = { kind: CURSES[hash(state.seed + pickup.cell, Math.floor(elapsed)) % CURSES.length], until: elapsed + CURSE_MS, passAt: elapsed + 1500 }
    if (stats) stats[id].pickups++
    pushEvent(events, counter, { kind: 'pickup', at: elapsed, cell: pickup.cell, player: id as PlayerId, detail: pickup.kind === 'curse' ? p.curse!.kind : pickup.kind })
    return false
  })

  let phase: Phase = 'playing', winner: Arena['winner'] = null
  const scores = [...state.scores]
  const inPlay = players.map(p => p.alive || Boolean(p.ghost))
  const standing = inPlay.filter(Boolean).length
  if (players.length === 2 ? !inPlay[0] || !inPlay[1] || elapsed >= rules.roundMs : standing <= 1 || elapsed >= rules.roundMs) {
    const alive = players.map((p, i) => p.alive ? i : -1).filter(i => i >= 0)
    winner = players.length === 2 ? (players[0].alive === players[1].alive ? 'draw' : players[0].alive ? 0 : 1) : alive.length === 1 ? alive[0] as PlayerId : 'draw'
    if (winner !== 'draw') scores[winner]++
    phase = Math.max(...scores) >= rules.wins ? 'match-over' : 'round-over'
    players.forEach(p => { p.ghost = false })
  }
  const next: Arena = { ...state, elapsed, players, bombs, tiles, blasts, pickups, phase, winner, scores }
  if (state.events) { next.events = events; next.nextEvent = counter.n }
  if (stats) next.stats = stats
  if (trick) next.boss = trick.boss
  return next
}

function ringSeat(x: number, y: number): number {
  const options = [[0, y], [ARENA_COLS - 1, y], [x, 0], [x, ARENA_ROWS - 1]].map(([rx, ry]) => ({ cell: cellAt(rx, ry), d: Math.abs(rx - x) + Math.abs(ry - y) }))
  return options.sort((a, b) => a.d - b.d)[0].cell
}
function reentry(state: Arena, tiles: Tile[], bombs: Bomb[], players: Player[], lit: Set<number>, ghost: Player): number | null {
  const start = cellAt(Math.min(ARENA_COLS - 2, Math.max(1, ghost.x)), Math.min(ARENA_ROWS - 2, Math.max(1, ghost.y)))
  const seen = new Set([start]), queue = [start]
  while (queue.length) {
    const cell = queue.shift()!
    if (!lit.has(cell) && free(state, tiles, bombs, players, cell, state.elapsed)) return cell
    const x = cell % ARENA_COLS, y = Math.floor(cell / ARENA_COLS)
    for (const [dx, dy] of Object.values(offsets)) { const nx = x + dx, ny = y + dy, n = cellAt(nx, ny); if (nx > 0 && ny > 0 && nx < ARENA_COLS - 1 && ny < ARENA_ROWS - 1 && !seen.has(n)) { seen.add(n); queue.push(n) } }
  }
  return null
}
