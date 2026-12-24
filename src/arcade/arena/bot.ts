import { ARENA_COLS, ARENA_ROWS, FUSE_MS, cellAt, closingAt, doorClosed, ghostLanding, isSolid, onRing, placeBomb, roundMsOf, stepArena, type Arena, type Direction, type PlayerId } from './engine.ts'

export type BotLevel = 'easy' | 'normal' | 'hard'
export type ArenaBot = { nextThink: number; level?: BotLevel }
/** drop places a disc; act asks the action button for a ghost throw or a remote detonation. */
export type BotDecision = { brain: ArenaBot; direction: Direction | null; drop: boolean; act?: 'throw' | 'detonate' }
export const createArenaBot = (level: BotLevel = 'normal'): ArenaBot => level === 'normal' ? { nextThink: 0 } : { nextThink: 0, level }
export const BOT_LEVELS: { id: BotLevel; name: string; note: string }[] = [
  { id: 'easy', name: 'BECARIO', note: 'Piensa despacio y a veces se le olvida el disco.' },
  { id: 'normal', name: 'ENCARGADO', note: 'La crew de siempre: prudente y con ganas.' },
  { id: 'hard', name: 'JEFE DE SALA', note: 'Reacciona rápido, persigue y usa el mando.' },
]
const THINK: Record<BotLevel, number> = { easy: 380, normal: 140, hard: 90 }
const AGGRESSION: Record<BotLevel, number> = { easy: 1, normal: 3, hard: 4.5 }
const HORIZON = 2800, MOVE = 180, MARGIN = 100, SLIDE = 100
const moves: [Direction | null, number, number][] = [['left', -1, 0], ['up', 0, -1], ['right', 1, 0], ['down', 0, 1], [null, 0, 0]]
type Forecast = { frames: { time: number; state: Arena }[]; danger: number[][]; end: number }
type Route = { cell: number; tick: number; first: Direction | null }

/** Project the actual engine, including chain reactions and destroyed cover.
 * Spectators sit on indestructible corner speakers so a simulated death cannot
 * stop the projection. Their positions do not change the field's physics. */
function forecast(state: Arena): Forecast {
  const spectator = (id: 0 | 1, x: number, y: number) => ({ ...state.players[id], x, y, alive: true, ghost: false, curse: null, slide: null })
  let future: Arena = { ...state, players: [spectator(0, 0, 0), spectator(1, ARENA_COLS - 1, ARENA_ROWS - 1)], ...(state.boss ? { boss: { ...state.boss, next: Infinity } } : {}) }
  const frames = [{ time: state.elapsed, state: future }]
  const danger: number[][] = Array.from({ length: ARENA_COLS * ARENA_ROWS }, () => [])
  const record = () => { for (const blast of future.blasts) danger[blast.cell]?.push(future.elapsed) }
  record()
  const end = Math.min(state.elapsed + HORIZON, roundMsOf(state))
  // Cells the cleaning crew will close inside the horizon are lethal from that moment on.
  for (let cell = 0; cell < danger.length; cell++) { const at = closingAt(state, cell); if (at <= end + 400) for (let t = Math.max(at, state.elapsed); t <= end + 400; t += 200) danger[cell].push(t) }
  while (future.phase === 'playing' && future.elapsed < end) {
    future = stepArena(future, [null, null], Math.min(100, end - future.elapsed))
    frames.push({ time: future.elapsed, state: future }); record()
  }
  return { frames, danger, end }
}

function safe(f: Forecast, cell: number, from: number, to: number) {
  return f.danger[cell].every(time => time < from - MARGIN || time > to + MARGIN)
}
function at(f: Forecast, time: number) {
  return f.frames[Math.min(f.frames.length - 1, Math.max(0, Math.floor((time - f.frames[0].time) / 100)))].state
}

/** Bounded space/time search: waiting is a move; existing discs block re-entry.
 * Every first step is safe immediately, rather than only at its future ETA. */
function routes(state: Arena, f: Forecast): Route[] {
  const p = state.players[1], start = cellAt(p.x, p.y), rival = cellAt(state.players[0].x, state.players[0].y)
  const queue: Route[] = [{ cell: start, tick: 0, first: null }], settled = new Set([start])
  const result: Route[] = [], maxTick = Math.ceil((f.end - state.elapsed) / MOVE)
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i], arrival = state.elapsed + node.tick * MOVE
    // Belts and the ring carry whoever stands on them, so they are never a place to wait.
    if (safe(f, node.cell, arrival, f.end) && state.features?.[node.cell]?.kind !== 'belt') result.push(node)
    if (node.tick >= maxTick) continue
    for (const [direction, dx, dy] of moves) {
      const x = node.cell % ARENA_COLS + dx, y = Math.floor(node.cell / ARENA_COLS) + dy
      if (x < 0 || y < 0 || x >= ARENA_COLS || y >= ARENA_ROWS) continue
      const cell = cellAt(x, y), tick = node.tick + 1, time = state.elapsed + tick * MOVE, field = at(f, time)
      const key = tick * ARENA_COLS * ARENA_ROWS + cell
      if (settled.has(key) || cell === rival || field.tiles[cell] !== 0) continue
      // Lockers and closed doors make a one-cell route a lie; plan around them.
      if (cell !== start && (state.features?.[cell]?.kind === 'tele' || doorClosed(field, cell, time) || doorClosed(field, cell, time + MOVE))) continue
      if (field.bombs.some(b => cellAt(b.x, b.y) === cell) && !(cell === node.cell && cell === start)) continue
      // The next movement happens now; it cannot enter a currently blocked tile.
      if (node.tick === 0 && cell !== start && (state.tiles[cell] !== 0 || state.bombs.some(b => cellAt(b.x, b.y) === cell))) continue
      if (!safe(f, cell, node.tick === 0 ? state.elapsed : time - MOVE, time + MOVE)) continue
      // Wet floor: entering it means sliding on until something stops you, so plan the whole slide.
      // Each slid cell takes SLIDE ms, so later cells are checked at the time the bot really reaches them.
      let end = cell, slideSafe = true, slid = 0
      if (direction && state.features?.[cell]?.kind === 'ice') for (let guard = 0; guard < 10; guard++) {
        const nx = end % ARENA_COLS + dx, ny = Math.floor(end / ARENA_COLS) + dy, n = cellAt(nx, ny)
        if (nx < 0 || ny < 0 || nx >= ARENA_COLS || ny >= ARENA_ROWS || field.tiles[n] !== 0 || n === rival || field.bombs.some(b => cellAt(b.x, b.y) === n)) break
        slid++
        if (!safe(f, n, time - MOVE + (slid - 1) * SLIDE, time + MOVE + slid * SLIDE)) { slideSafe = false; break }
        end = n
        if (state.features?.[n]?.kind !== 'ice') break
      }
      if (!slideSafe) continue
      if (slid) {
        const endTick = tick + Math.ceil(slid * SLIDE / MOVE)
        if (endTick > maxTick) continue
        const endKey = endTick * ARENA_COLS * ARENA_ROWS + end
        if (settled.has(endKey)) continue
        settled.add(key); settled.add(endKey); queue.push({ cell: end, tick: endTick, first: node.tick === 0 ? direction : node.first })
        continue
      }
      const endKey = tick * ARENA_COLS * ARENA_ROWS + end
      if (end !== cell && settled.has(endKey)) continue
      settled.add(key); settled.add(endKey); queue.push({ cell: end, tick, first: node.tick === 0 ? direction : node.first })
    }
  }
  return result
}

function usefulDisc(state: Arena) {
  const p = state.players[1], rival = state.players[0]
  for (const [, dx, dy] of moves.slice(0, 4)) for (let d = 1; d <= p.range; d++) {
    const x = p.x + dx * d, y = p.y + dy * d, tile = state.tiles[cellAt(x, y)]
    if (x < 0 || y < 0 || x >= ARENA_COLS || y >= ARENA_ROWS || isSolid(tile)) break
    if (tile === 2 || (rival.x === x && rival.y === y)) return true
    if (state.bombs.some(b => b.x === x && b.y === y)) break
  }
  return false
}

/** The floor manager looks one move further: a refuge the rival can walk up to and seal with a disc is a trap. */
function refuge(armed: Arena, ways: Route[]): Route | undefined {
  const rival = armed.players[0]
  if (!rival.alive) return ways[0]
  // How long the rival needs to reach every open cell.
  const from = cellAt(rival.x, rival.y), steps = new Map([[from, 0]]), queue = [from]
  for (const cell of queue) for (const [, dx, dy] of moves.slice(0, 4)) {
    const next = cell + dx + dy * ARENA_COLS
    if (steps.has(next) || armed.tiles[next] !== 0 || armed.bombs.some(b => cellAt(b.x, b.y) === next)) continue
    steps.set(next, steps.get(cell)! + 1); queue.push(next)
  }
  const seen = new Set<number>()
  for (const way of ways) {
    if (seen.has(way.cell)) continue
    seen.add(way.cell)
    if (seen.size > 4) break
    // The nearest seat from which a disc would reach this refuge.
    let seal: { cell: number; at: number } | null = null
    for (const [, dx, dy] of moves.slice(0, 4)) for (let d = 1; d <= rival.range; d++) {
      const cell = way.cell + dx * d + dy * d * ARENA_COLS, at = steps.get(cell)
      if (armed.tiles[cell] !== 0) break
      if (at !== undefined && (!seal || at < seal.at)) seal = { cell, at }
    }
    if (!seal || seal.at * 160 > 1500) return way
    const x = seal.cell % ARENA_COLS, y = Math.floor(seal.cell / ARENA_COLS)
    const shut: Arena = { ...armed, players: [rival, { ...armed.players[1], x: way.cell % ARENA_COLS, y: Math.floor(way.cell / ARENA_COLS) }], nextBomb: armed.nextBomb + 1, bombs: [...armed.bombs, { id: armed.nextBomb, x, y, owner: 0, range: rival.range, due: armed.elapsed + FUSE_MS + Math.max(0, seal.at * 160 - way.tick * MOVE) }] }
    if (routes(shut, forecast(shut)).length) return way
  }
  return undefined
}

function routeValue(state: Arena, route: Route, aggression = 3) {
  const x = route.cell % ARENA_COLS, y = Math.floor(route.cell / ARENA_COLS), rival = state.players[0]
  const crates = moves.slice(0, 4).filter(([, dx, dy]) => state.tiles[cellAt(x + dx, y + dy)] === 2).length
  const pickup = state.pickups.some(p => p.cell === route.cell && p.readyAt <= state.elapsed + route.tick * MOVE)
  const target = rival.alive ? rival : { x: 5, y: 4 }
  return -aggression * (Math.abs(x - target.x) + Math.abs(y - target.y)) + crates * 5 + (pickup ? 18 : 0) - route.tick * 1.2
}

/** Local deterministic opponent: no network, hidden inputs or special physics.
 * Re-plan at movement cadence; never run a path search every rendered frame. */
export function thinkArenaBot(state: Arena, brain: ArenaBot, delta = 0): BotDecision {
  const idle = { brain, direction: null, drop: false }
  const p = state.players[1], level = brain.level ?? 'normal'
  if (state.phase !== 'playing' || state.elapsed < brain.nextThink || state.elapsed + delta < p.nextMove) return idle
  if (p.ghost) return ghostThink(state, level)
  if (!p.alive) return idle
  const next: ArenaBot = level === 'normal' ? { nextThink: state.elapsed + THINK.normal } : { nextThink: state.elapsed + THINK[level], level }
  // A hangover that inverts the controls is answered by inverting the plan.
  const steer = (direction: Direction | null) => direction && p.curse?.kind === 'invert' && state.features?.[cellAt(p.x, p.y)]?.kind !== 'ice' ? ({ up: 'down', down: 'up', left: 'right', right: 'left' } as const)[direction] : direction
  const f = forecast(state), cell = cellAt(p.x, p.y), choices = routes(state, f)
  // Escape takes priority over attacking or collecting an upgrade.
  if (!safe(f, cell, state.elapsed, f.end)) return { brain: next, direction: steer(choices[0]?.first ?? null), drop: false }
  if (level !== 'easy' && p.remote && state.bombs.some(b => b.owner === 1 && b.remote)) {
    const fired: Arena = { ...state, bombs: state.bombs.map(b => b.owner === 1 && b.remote ? { ...b, due: state.elapsed } : b) }
    const ff = forecast(fired), rival = state.players[0]
    if (safe(ff, cell, state.elapsed, ff.end) && rival.alive && !safe(ff, cellAt(rival.x, rival.y), state.elapsed, state.elapsed + 700)) return { brain: next, direction: null, drop: false, act: 'detonate' }
  }
  const forgetful = level === 'easy' && Math.floor(state.elapsed / 400) % 3 === 0
  // Mid-slide on wet floor the next cells are not ours to choose, so never drop a disc there.
  if (!forgetful && !p.slide && usefulDisc(state)) {
    const armed = placeBomb(state, 1)
    if (armed !== state) {
      const ways = routes(armed, forecast(armed)).filter(r => r.first !== null && r.tick * MOVE < 1600)
      const escape = level === 'hard' ? refuge(armed, ways) : ways[0]
      if (escape) return { brain: next, direction: steer(escape.first), drop: true }
    }
  }
  let best = choices[0]
  for (const choice of choices) if (!best || routeValue(state, choice, AGGRESSION[level]) > routeValue(state, best, AGGRESSION[level])) best = choice
  return { brain: next, direction: steer(best?.first ?? null), drop: false }
}

/** From the stands: walk the border to the seat whose throw lands nearest the rival, then throw. */
function ghostThink(state: Arena, level: BotLevel): BotDecision {
  const p = state.players[1], rival = state.players[0]
  const next: ArenaBot = level === 'normal' ? { nextThink: state.elapsed + THINK.normal } : { nextThink: state.elapsed + THINK[level], level }
  const start = cellAt(p.x, p.y), dist = new Map([[start, 0]]), from = new Map<number, Direction | null>([[start, null]]), queue = [start]
  const steps: [Direction, number, number][] = [['left', -1, 0], ['up', 0, -1], ['right', 1, 0], ['down', 0, 1]]
  while (queue.length) {
    const c = queue.shift()!, x = c % ARENA_COLS, y = Math.floor(c / ARENA_COLS)
    for (const [d, dx, dy] of steps) { const n = cellAt(x + dx, y + dy); if (onRing(x + dx, y + dy) && !dist.has(n)) { dist.set(n, dist.get(c)! + 1); from.set(n, from.get(c) ?? d); queue.push(n) } }
  }
  let best: { cell: number; score: number } | null = null
  for (const [cell, d] of dist) {
    const seat: Arena = { ...state, players: [rival, { ...p, x: cell % ARENA_COLS, y: Math.floor(cell / ARENA_COLS) }] }
    const land = ghostLanding(seat, 1)
    if (land === null) continue
    const score = (Math.abs(land % ARENA_COLS - rival.x) + Math.abs(Math.floor(land / ARENA_COLS) - rival.y)) * 4 + d
    if (!best || score < best.score) best = { cell, score }
  }
  if (!best) return { brain: next, direction: null, drop: false }
  if (best.cell === start) return state.bombs.some(b => b.owner === 1) ? { brain: next, direction: null, drop: false } : { brain: next, direction: null, drop: false, act: 'throw' }
  return { brain: next, direction: from.get(best.cell) ?? null, drop: false }
}

/** Crowds of 3 or 4: the same brain plays any seat. It sees the nearest living opponent as its rival
 * (seat 0) and itself as seat 1; everyone else keeps their discs on the board. */
export function thinkArenaBotAs(state: Arena, brain: ArenaBot, delta: number, id: number): BotDecision {
  if (id === 1 && state.players.length === 2) return thinkArenaBot(state, brain, delta)
  const me = state.players[id]
  const others = state.players.map((p, i) => ({ p, i })).filter(o => o.i !== id)
  const living = others.filter(o => o.p.alive)
  const rival = (living.length ? living : others).sort((a, b) => Math.abs(a.p.x - me.x) + Math.abs(a.p.y - me.y) - (Math.abs(b.p.x - me.x) + Math.abs(b.p.y - me.y)))[0].i
  const order = [rival, id, ...state.players.map((_, i) => i).filter(i => i !== rival && i !== id)]
  const seat = new Map(order.map((original, index) => [original, index]))
  const view: Arena = {
    ...state,
    players: order.map(i => state.players[i]),
    scores: order.map(i => state.scores[i] ?? 0),
    ...(state.stats ? { stats: order.map(i => state.stats![i]) } : {}),
    bombs: state.bombs.map(b => ({ ...b, owner: seat.get(b.owner) as PlayerId })),
  }
  return thinkArenaBot(view, brain, delta)
}
