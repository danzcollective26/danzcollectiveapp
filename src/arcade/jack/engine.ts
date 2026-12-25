import type { Direction, Point } from '../../snake.ts'
import { ROOM_H, ROOM_W, ROOMS, type DeviceKind, type RoomEvent } from './rooms.ts'

/**
 * LA FUGA · rules, independent of React and of the 3D stage. The game object is
 * mutated in place by `advance` (fixed 20 ms ticks) and every random draw comes
 * from its own seed, so a seed plus the inputs always gives the same night.
 *
 * It never touches the ranked Classic/Maze rules in src/snake.ts.
 */
export const TICK = 20
export const BASE_LENGTH = 3
export const CELLS_PER_CREW = 2
export const MAX_CREW = 12
export const MAX_FUSES = 3
const GRACE_MS = 170, CRASH_MS = 850, PLUG_STEP_MS = 95, CLEAR_MS = 3000, READY_MS = 1500
const OVERLOAD_MS = 7000, MAGNET_MS = 8000, BEER_MS = 8000, TIED_MS = 9000, KO_MS = 7000
/** A loop counts when it closes this many cells or fewer around the technician. */
export const LOOP_AREA = 22
const LOOP_CABLE = 4

export type ItemKind = 'cereza' | 'cinta' | 'birra' | 'iman'
export type Crew = { id: number; face: number }
export type Food = Point & Crew
export type Item = Point & { id: number; kind: ItemKind; left: number }
export type Device = {
  id: number; kind: DeviceKind; x: number; y: number; w: number; h: number
  socket: Point; mouth: Point; facing: Direction; need: number; charge: number; lit: boolean
}
export type Tech = Point & {
  id: number; px: number; py: number; door: Point; state: 'wait' | 'walk' | 'grab' | 'tied' | 'ko'
  timer: number; progress: number; stepMs: number; immune: number; facing: Direction
}
export type Robot = Point & { px: number; py: number; dir: Direction; progress: number; stepMs: number; stunned: number }
export type Puddle = Point & { warn: number; left: number }
export type CrashCause = 'muro' | 'cable' | 'tecnico' | 'robot' | 'cubata'
export type Phase = 'ready' | 'play' | 'plug' | 'crash' | 'clear' | 'over'
/** Things that just happened, for sound, effects and floating text. The view empties the list. */
export type Fx =
  | { type: 'pick'; at: Point; points: number; count: number }
  | { type: 'plug'; at: Point; device: number }
  | { type: 'charge'; at: Point; points: number; index: number; device: number }
  | { type: 'lit'; at: Point; points: number; device: number; kind: DeviceKind }
  | { type: 'empty'; at: Point }
  | { type: 'crash'; at: Point; cause: CrashCause }
  | { type: 'shield'; at: Point }
  | { type: 'pull'; at: Point; lost: number }
  | { type: 'tied'; at: Point; points: number }
  | { type: 'ko'; at: Point; points: number }
  | { type: 'item'; at: Point; kind: ItemKind }
  | { type: 'event'; event: RoomEvent }
  | { type: 'angry' } | { type: 'room' } | { type: 'fuse' }
  | { type: 'clear'; bonus: number }
  | { type: 'turn' } | { type: 'over' }

export type Fuga = {
  seed: number; w: number; h: number; room: number; loop: number; startRoom: number
  phase: Phase; phaseT: number; clock: number; roomClock: number
  solid: boolean[]; walls: Point[]
  snake: Point[]; tail: Point | null; dir: Direction; queue: Direction[]; moveT: number; graceT: number; waited: number
  crew: Crew[]; foods: Food[]; items: Item[]; devices: Device[]; techs: Tech[]; robots: Robot[]; puddles: Puddle[]
  fuses: number; score: number; streak: number; shield: boolean
  overload: number; magnet: number; beer: number; dark: number; invulnerable: number
  plug: { device: number; count: number } | null
  nextId: number; nextItem: number; nextEvent: number; eventIndex: number; magnetT: number; angry: number
  cause: CrashCause | null
  stats: { crew: number; bestDrop: number; ties: number; kos: number; rooms: number }
  fx: Fx[]
}

const MOVE: Record<Direction, Point> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }
export const OPPOSITE: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' }
const TRANSPOSED: Record<Direction, Direction> = { up: 'left', left: 'up', down: 'right', right: 'down' }
const DIRS: readonly Direction[] = ['up', 'right', 'down', 'left']
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y
const far = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
const add = (p: Point, d: Direction): Point => ({ x: p.x + MOVE[d].x, y: p.y + MOVE[d].y })
const towards = (a: Point, b: Point): Direction => b.x > a.x ? 'right' : b.x < a.x ? 'left' : b.y > a.y ? 'down' : 'up'

function random(g: Fuga) { g.seed = (g.seed * 48271) % 2147483647; return g.seed / 2147483647 }
const inside = (g: Fuga, p: Point) => p.x >= 0 && p.y >= 0 && p.x < g.w && p.y < g.h
const isSolid = (g: Fuga, p: Point) => !inside(g, p) || g.solid[p.y * g.w + p.x]
export const multiplier = (g: Fuga) => Math.min(5, 1 + g.streak)
export const lengthFor = (crew: number) => BASE_LENGTH + crew * CELLS_PER_CREW
/** What the crew on the cable is worth right now if it is plugged in: 10, 20, 30… each. */
export const dropValue = (crew: number, times = 1) => 5 * crew * (crew + 1) * times

export function moveMs(g: Fuga) {
  const base = Math.max(118, 188 - g.room * 5 - g.loop * 16)
  return g.overload > 0 ? base * .8 : base
}
function techMs(g: Fuga) {
  // Always slower than the cable; he gets closer to its pace every room, and if the room drags on.
  const ratio = Math.max(1.16, 1.72 - g.room * .05 - g.loop * .12) * (g.angry ? .9 : 1)
  return Math.max(118, 188 - g.room * 5 - g.loop * 16) * ratio * (g.beer > 0 ? 1.35 : 1)
}

export function createFuga(seed: number, startRoom = 0, landscape = false): Fuga {
  const g = {
    seed: Math.max(1, Math.floor(Math.abs(seed)) % 2147483647), w: ROOM_W, h: ROOM_H, startRoom, room: startRoom, loop: 0,
    clock: 0, fuses: MAX_FUSES, score: 0, streak: 0, shield: false, nextId: 1, cause: null,
    stats: { crew: 0, bestDrop: 0, ties: 0, kos: 0, rooms: 0 }, fx: [],
  } as unknown as Fuga
  enterRoom(g)
  if (landscape) transpose(g)
  return g
}

function enterRoom(g: Fuga) {
  const landscape = g.w > g.h
  g.w = ROOM_W; g.h = ROOM_H
  const room = ROOMS[g.room]
  g.solid = Array(ROOM_W * ROOM_H).fill(false); g.walls = []; g.devices = []; g.techs = []; g.robots = []
  g.foods = []; g.items = []; g.puddles = []; g.crew = []; g.plug = null; g.queue = []
  const boxes = new Map<string, Point[]>(), sockets = new Map<string, Point>()
  let start: Point = { x: 6, y: 10 }
  room.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return
    if (c === 'J') start = { x, y }
    else if (c === 'T') g.techs.push({ id: g.techs.length, x, y, px: x, py: y, door: { x, y }, state: 'wait', timer: 3200 + g.techs.length * 9000, progress: 0, stepMs: 300, immune: 0, facing: 'down' })
    else if (c === 'R') g.robots.push({ x, y, px: x, py: y, dir: 'right', progress: 0, stepMs: 330, stunned: 0 })
    else {
      g.solid[y * ROOM_W + x] = true
      if (c === '#') g.walls.push({ x, y })
      else { const id = c.toUpperCase(); boxes.set(id, [...boxes.get(id) ?? [], { x, y }]); if (c !== id) sockets.set(id, { x, y }) }
    }
  }))
  for (const id of [...boxes.keys()].sort()) {
    const cells = boxes.get(id)!, socket = sockets.get(id)!, spec = room.devices[id.charCodeAt(0) - 65]
    const x = Math.min(...cells.map(c => c.x)), y = Math.min(...cells.map(c => c.y))
    const facing = DIRS.find(d => !isSolid(g, add(socket, d)))!
    g.devices.push({ id: g.devices.length, kind: spec.kind, x, y, w: Math.max(...cells.map(c => c.x)) - x + 1, h: Math.max(...cells.map(c => c.y)) - y + 1, socket, mouth: add(socket, facing), facing, need: Math.min(MAX_CREW, spec.need + g.loop), charge: 0, lit: false })
  }
  g.snake = Array.from({ length: BASE_LENGTH }, (_, i) => ({ x: start.x, y: start.y + i }))
  g.tail = null; g.dir = 'up'; g.moveT = 0; g.graceT = 0; g.waited = 0
  g.phase = 'ready'; g.phaseT = 0; g.roomClock = 0; g.angry = 0
  g.overload = g.magnet = g.beer = g.dark = 0; g.invulnerable = 800; g.magnetT = 0
  g.nextItem = 9000; g.nextEvent = 16000; g.eventIndex = 0
  if (landscape) transpose(g)
  g.moveT = moveMs(g)
  refill(g)
  g.fx.push({ type: 'room' })
}

/** The phone was turned: swap rows and columns of the live room so it fills the new shape. */
export function transpose(g: Fuga) {
  const flip = <T extends Point>(p: T): T => ({ ...p, x: p.y, y: p.x })
  const solid = Array(g.w * g.h).fill(false)
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) solid[x * g.h + y] = g.solid[y * g.w + x]
  g.solid = solid; [g.w, g.h] = [g.h, g.w]
  g.walls = g.walls.map(flip); g.snake = g.snake.map(flip); g.tail = g.tail && flip(g.tail)
  g.foods = g.foods.map(flip); g.items = g.items.map(flip); g.puddles = g.puddles.map(flip)
  g.dir = TRANSPOSED[g.dir]; g.queue = g.queue.map(d => TRANSPOSED[d])
  g.devices = g.devices.map(d => ({ ...flip(d), w: d.h, h: d.w, socket: flip(d.socket), mouth: flip(d.mouth), facing: TRANSPOSED[d.facing] }))
  g.techs = g.techs.map(t => ({ ...flip(t), px: t.py, py: t.px, door: flip(t.door), facing: TRANSPOSED[t.facing] }))
  g.robots = g.robots.map(r => ({ ...flip(r), px: r.py, py: r.px, dir: TRANSPOSED[r.dir] }))
}

const onCable = (g: Fuga, p: Point) => g.snake.some(s => same(s, p))
function freeCells(g: Fuga, clear: number): Point[] {
  const out: Point[] = [], head = g.snake[0]
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const p = { x, y }
    if (isSolid(g, p) || far(p, head) < clear || onCable(g, p)) continue
    if (DIRS.filter(d => !isSolid(g, add(p, d))).length < 2) continue
    if (g.devices.some(d => same(d.mouth, p)) || [...g.foods, ...g.items, ...g.puddles, ...g.robots].some(o => same(o, p))) continue
    if (g.techs.some(t => t.state !== 'ko' && far(t, p) < 2)) continue
    out.push(p)
  }
  return out
}
const pickCell = (g: Fuga, cells: Point[]) => cells[Math.floor(random(g) * cells.length)]
function spawnFood(g: Fuga, at?: Point, crew?: Crew) {
  const p = at ?? pickCell(g, freeCells(g, 3)); if (!p) return
  const id = crew?.id ?? g.nextId++
  g.foods.push({ x: p.x, y: p.y, id, face: crew?.face ?? id - 1 })
}
function refill(g: Fuga) {
  if (g.crew.length + g.foods.length >= MAX_CREW) return
  while (g.foods.length < 4) { const n = g.foods.length; spawnFood(g); if (g.foods.length === n) break }
}
/** People shaken off the cable land on the nearest free cells. */
function scatter(g: Fuga, crew: Crew[], around: Point) {
  for (const person of crew) {
    const cells = freeCells(g, 1).sort((a, b) => far(a, around) - far(b, around)).slice(0, 6)
    if (cells.length && g.foods.length < MAX_CREW) spawnFood(g, pickCell(g, cells), person)
  }
}

/** Queues up to two turns. Returns whether the turn was accepted. */
export function steer(g: Fuga, dir: Direction): boolean {
  if (g.phase !== 'play' && g.phase !== 'ready') return false
  const last = g.queue.at(-1) ?? g.dir
  if (dir === last || dir === OPPOSITE[last] || g.queue.length >= 2) return false
  g.queue.push(dir); g.fx.push({ type: 'turn' })
  return true
}

/** The other end of the cable takes over: that is how the jack leaves a socket or a crash. */
function flipCable(g: Fuga) {
  g.snake = g.snake.slice(0, BASE_LENGTH).reverse(); g.tail = null; g.queue = []; g.moveT = 0; g.graceT = 0; g.waited = 0
  const [a, b] = g.snake
  g.dir = b ? towards(b, a) : OPPOSITE[g.dir]
}

function crash(g: Fuga, cause: CrashCause, at: Point) {
  if (g.shield) {
    g.shield = false; g.invulnerable = 1600; g.fx.push({ type: 'shield', at }); g.graceT = 0
    return
  }
  g.fuses--; g.streak = 0; g.cause = cause; g.phase = 'crash'; g.phaseT = 0; g.overload = 0
  g.fx.push({ type: 'crash', at, cause })
}
function recover(g: Fuga) {
  if (g.fuses <= 0) { g.phase = 'over'; g.phaseT = 0; g.fx.push({ type: 'over' }); return }
  const lost = g.crew, head = g.snake[0]
  g.crew = []; flipCable(g); scatter(g, lost.slice(0, 5), head)
  // Give the cable room to breathe: whoever caught it goes back to the door.
  for (const t of g.techs) if (t.state === 'walk' && far(t, g.snake[0]) < 5) { Object.assign(t, { state: 'wait', timer: 2200, x: t.door.x, y: t.door.y, px: t.door.x, py: t.door.y, progress: 0 }) }
  g.invulnerable = 1900; g.phase = 'play'; g.phaseT = 0
}

function award(g: Fuga, points: number) { g.score += points; return points }

function knockOut(g: Fuga, t: Tech) {
  const points = award(g, (t.state === 'tied' ? 200 : 150) * multiplier(g))
  g.stats.kos++; g.fx.push({ type: 'ko', at: { x: t.x, y: t.y }, points })
  t.state = 'ko'; t.timer = KO_MS
}
/** Head and technician share a cell. Returns true when it ends in a crash. */
function meet(g: Fuga, t: Tech): boolean {
  if (t.state === 'ko' || t.state === 'wait') return false
  if (t.state === 'tied' || g.overload > 0) { knockOut(g, t); return false }
  if (g.invulnerable > 0 || t.state === 'grab') return false
  crash(g, 'tecnico', t); return g.phase === 'crash'
}

function stepCable(g: Fuga): boolean {
  const head = g.snake[0]
  const growing = g.snake.length < lengthFor(g.crew.length)
  const body = growing ? g.snake : g.snake.slice(0, -1)
  const socketAt = (p: Point) => g.devices.find(d => same(d.socket, p) && same(d.mouth, head))
  const hits = (d: Direction): CrashCause | null => {
    const p = add(head, d)
    if (socketAt(p)) return null
    if (isSolid(g, p)) return 'muro'
    if (g.overload <= 0 && body.some(q => same(q, p))) return 'cable'
    return g.overload <= 0 && g.robots.some(r => r.stunned <= 0 && same(r, p)) ? 'robot' : null
  }
  while (g.queue.length && (g.queue[0] === g.dir || g.queue[0] === OPPOSITE[g.dir])) g.queue.shift()
  let dir = g.queue[0] ?? g.dir
  if (dir !== g.dir && hits(dir)) {
    // The turn came a little early: keep going and take the corner as soon as it opens.
    if (!hits(g.dir) && g.waited < 2) { g.waited++; dir = g.dir }
    else { g.queue.shift(); g.waited = 0; dir = g.dir }
  } else if (dir !== g.dir) { g.queue.shift(); g.waited = 0 }
  const next = add(head, dir)
  const socket = socketAt(next)
  if (socket) {
    g.dir = dir
    advanceHead(g, next)
    g.phase = 'plug'; g.phaseT = 0; g.plug = { device: socket.id, count: 0 }
    g.fx.push(g.crew.length ? { type: 'plug', at: next, device: socket.id } : { type: 'empty', at: next })
    return true
  }
  const cause = hits(dir)
  if (cause) {
    // A last-moment turn still saves the cable; right after a crash it simply waits for one.
    if (g.invulnerable > 0) return false
    if (g.graceT < GRACE_MS) { g.graceT += TICK; return false }
    crash(g, cause, next)
    return false
  }
  const robot = g.robots.find(r => r.stunned <= 0 && same(r, next))
  if (robot) { robot.stunned = 6000; award(g, 50) }
  g.dir = dir; g.graceT = 0
  advanceHead(g, next)
  for (const t of g.techs) if (same(t, next) && meet(g, t)) return true
  if (g.overload <= 0 && g.invulnerable <= 0 && g.puddles.some(p => p.warn <= 0 && same(p, next))) { g.puddles = g.puddles.filter(p => !same(p, next)); crash(g, 'cubata', next); return true }
  const food = g.foods.find(f => same(f, next)); if (food) collect(g, food)
  const item = g.items.find(i => same(i, next)); if (item) take(g, item)
  tangle(g)
  return true
}
function advanceHead(g: Fuga, next: Point) {
  g.snake.unshift(next)
  g.tail = g.snake.length > lengthFor(g.crew.length) ? g.snake.pop()! : null
}
function collect(g: Fuga, food: Food) {
  if (g.crew.length >= MAX_CREW) return
  g.foods = g.foods.filter(f => f !== food)
  g.crew.unshift({ id: food.id, face: food.face }); g.stats.crew++
  g.fx.push({ type: 'pick', at: food, points: award(g, 10 * multiplier(g)), count: g.crew.length })
  refill(g)
}
function take(g: Fuga, item: Item) {
  g.items = g.items.filter(i => i !== item)
  if (item.kind === 'cereza') { g.overload = OVERLOAD_MS }
  else if (item.kind === 'cinta') g.shield = true
  else if (item.kind === 'birra') g.beer = BEER_MS
  else g.magnet = MAGNET_MS
  g.fx.push({ type: 'item', at: item, kind: item.kind })
}

/** «La que has liao»: the technician is inside a small area closed off by the cable. */
function tangle(g: Fuga) {
  for (const t of g.techs) {
    if (t.state !== 'walk' || t.immune > 0) continue
    const seen = new Set<number>([t.y * g.w + t.x]), touched = new Set<number>(), stack: Point[] = [t]
    while (stack.length && seen.size <= LOOP_AREA) {
      const p = stack.pop()!
      for (const d of DIRS) {
        const q = add(p, d); if (isSolid(g, q)) continue
        const key = q.y * g.w + q.x
        if (onCable(g, q)) { touched.add(key); continue }
        if (!seen.has(key)) { seen.add(key); stack.push(q) }
      }
    }
    if (seen.size > LOOP_AREA || touched.size < LOOP_CABLE) continue
    t.state = 'tied'; t.timer = TIED_MS; t.progress = t.stepMs; t.px = t.x; t.py = t.y
    g.stats.ties++
    g.fx.push({ type: 'tied', at: { x: t.x, y: t.y }, points: award(g, 300 * multiplier(g)) })
  }
}

/** Steps to the target over floor the technician can walk; -1 where he cannot get. */
function distances(g: Fuga, target: Point, open: Point | null): number[] {
  const out = Array(g.w * g.h).fill(-1) as number[], queue = [target]
  out[target.y * g.w + target.x] = 0
  for (let i = 0; i < queue.length; i++) for (const d of DIRS) {
    const q = add(queue[i], d), key = q.y * g.w + q.x
    if (isSolid(g, q) || out[key] >= 0 || (onCable(g, q) && !(open && same(q, open)))) continue
    out[key] = out[queue[i].y * g.w + queue[i].x] + 1; queue.push(q)
  }
  return out
}
function stepTech(g: Fuga, t: Tech) {
  const head = g.snake[0], end = g.snake.at(-1)!
  // With people on the cable he goes for the tail; empty-handed, he goes for the jack.
  const wantsTail = g.crew.length > 0 && !(t.id % 2 === 1 && g.crew.length < 4)
  const target = wantsTail ? end : head, fleeing = g.overload > 0
  const map = distances(g, fleeing ? head : target, null)
  const options = DIRS.map(d => ({ d, p: add(t, d) })).filter(o => !isSolid(g, o.p) && (!onCable(g, o.p) || (!fleeing && same(o.p, target))) && !g.techs.some(o2 => o2 !== t && o2.state !== 'ko' && same(o2, o.p)))
  t.px = t.x; t.py = t.y; t.progress = 0; t.stepMs = techMs(g) * (fleeing ? 1.25 : 1)
  if (!options.length) return
  const value = (p: Point) => { const v = map[p.y * g.w + p.x]; return v < 0 ? 999 : v }
  let best = options[0]
  if (g.beer > 0 && random(g) < .5) best = options[Math.floor(random(g) * options.length)]
  else {
    const reachable = options.some(o => value(o.p) < 999)
    for (const o of options) {
      const a = reachable ? value(o.p) : far(o.p, target), b = reachable ? value(best.p) : far(best.p, target)
      if (fleeing ? (a === 999 ? -1 : a) > (b === 999 ? -1 : b) : a < b) best = o
    }
  }
  t.x = best.p.x; t.y = best.p.y; t.facing = best.d
  if (same(t, head)) { meet(g, t); return }
  if (same(t, end) && wantsTail) pull(g, t)
}
/** He caught the tail: the last two people fall off and he celebrates too early. */
function pull(g: Fuga, t: Tech) {
  const lost = g.crew.splice(-2)
  g.snake.length = Math.min(g.snake.length, lengthFor(g.crew.length)); g.tail = null
  t.state = 'grab'; t.timer = 1700; t.immune = 1700
  scatter(g, lost, t); g.fx.push({ type: 'pull', at: { x: t.x, y: t.y }, lost: lost.length })
}

function stepRobot(g: Fuga, r: Robot) {
  r.px = r.x; r.py = r.y; r.progress = 0
  const open = (d: Direction) => { const p = add(r, d); return !isSolid(g, p) && !onCable(g, p) }
  if (!open(r.dir)) { const turns = DIRS.filter(d => d !== r.dir && open(d)); if (!turns.length) return; const straight = turns.filter(d => d !== OPPOSITE[r.dir]); const list = straight.length ? straight : turns; r.dir = list[Math.floor(random(g) * list.length)] }
  const p = add(r, r.dir); r.x = p.x; r.y = p.y
  g.puddles = g.puddles.filter(d => !same(d, p))
}

function trigger(g: Fuga, event: RoomEvent) {
  if (event === 'apagon') g.dark = 8000
  else if (event === 'tanda') for (let i = 0; i < 4 && g.foods.length + g.crew.length < MAX_CREW; i++) spawnFood(g)
  else for (let i = 0; i < 4; i++) { const p = pickCell(g, freeCells(g, 4)); if (p) g.puddles.push({ ...p, warn: 1600, left: 10000 }) }
  g.fx.push({ type: 'event', event })
}

function stepPlug(g: Fuga) {
  const plug = g.plug!, device = g.devices[plug.device]
  if (g.phaseT < 200 + plug.count * PLUG_STEP_MS) return
  const person = g.crew.pop()
  if (person) {
    plug.count++
    g.fx.push({ type: 'charge', at: device.socket, index: plug.count, points: award(g, 10 * plug.count * multiplier(g)), device: device.id })
    device.charge = Math.min(device.need, device.charge + 1)
    g.snake.length = Math.min(g.snake.length, Math.max(BASE_LENGTH, lengthFor(g.crew.length))); g.tail = null
    return
  }
  if (g.phaseT < 420 + plug.count * PLUG_STEP_MS) return
  g.stats.bestDrop = Math.max(g.stats.bestDrop, plug.count)
  if (!device.lit && device.charge >= device.need) {
    device.lit = true
    g.fx.push({ type: 'lit', at: device.socket, device: device.id, kind: device.kind, points: award(g, 250 * multiplier(g)) })
    g.streak++
  }
  g.plug = null; flipCable(g); g.invulnerable = 1100; g.phase = 'play'; g.phaseT = 0
  if (g.devices.every(d => d.lit)) {
    const bonus = Math.max(0, 90 - Math.floor(g.roomClock / 1000)) * 10 + g.fuses * 100
    award(g, bonus); g.stats.rooms++; g.phase = 'clear'; g.phaseT = 0; g.fx.push({ type: 'clear', bonus })
    if ((g.room + 1) % 3 === 0 && g.fuses < MAX_FUSES) { g.fuses++; g.fx.push({ type: 'fuse' }) }
  } else refill(g)
}

/** One fixed 20 ms tick. */
export function advance(g: Fuga) {
  g.clock += TICK; g.phaseT += TICK
  if (g.phase === 'over') return
  if (g.phase === 'ready') { if (g.phaseT >= READY_MS) { g.phase = 'play'; g.phaseT = 0 } return }
  if (g.phase === 'plug') { stepPlug(g); return }
  if (g.phase === 'crash') { if (g.phaseT >= CRASH_MS) recover(g); return }
  if (g.phase === 'clear') {
    if (g.phaseT >= CLEAR_MS) { g.room++; if (g.room >= ROOMS.length) { g.room = 0; g.loop++ } enterRoom(g) }
    return
  }
  g.roomClock += TICK
  for (const key of ['overload', 'magnet', 'beer', 'dark', 'invulnerable'] as const) g[key] = Math.max(0, g[key] - TICK)
  if (!g.angry && g.roomClock > 80000) { g.angry = 1; g.fx.push({ type: 'angry' }) }

  // A pending turn hurries the current cell along, so swipes answer sooner.
  g.moveT += TICK * (g.queue.length ? 1.6 : 1)
  const ms = moveMs(g)
  if (g.moveT >= ms) { if (stepCable(g)) g.moveT = Math.max(0, g.moveT - ms) % ms; else g.moveT = ms }
  if (g.phase !== 'play') return

  for (const t of g.techs) {
    t.immune = Math.max(0, t.immune - TICK)
    if (t.state === 'walk') { t.progress += TICK; if (t.progress >= t.stepMs) { stepTech(g, t); if (g.phase !== 'play') return; tangle(g) } }
    else if ((t.timer -= TICK) <= 0) {
      if (t.state === 'ko') Object.assign(t, { state: 'wait', timer: 900, x: t.door.x, y: t.door.y, px: t.door.x, py: t.door.y })
      else if (t.state === 'wait') { if (far(t.door, g.snake[0]) < 3 || onCable(g, t.door)) t.timer = 500; else Object.assign(t, { state: 'walk', progress: 0, stepMs: techMs(g), immune: 600 }) }
      else { if (t.state === 'tied') t.immune = 4000; t.state = 'walk'; t.px = t.x; t.py = t.y; t.progress = 0; t.stepMs = techMs(g) }
    }
  }
  for (const r of g.robots) {
    if (r.stunned > 0) { r.stunned -= TICK; continue }
    r.progress += TICK; if (r.progress >= r.stepMs) stepRobot(g, r)
    if (same(r, g.snake[0]) && g.invulnerable <= 0) { if (g.overload > 0) r.stunned = 6000; else { crash(g, 'robot', r); if (g.phase !== 'play') return } }
  }
  for (const p of g.puddles) { if (p.warn > 0) p.warn -= TICK; else p.left -= TICK }
  g.puddles = g.puddles.filter(p => p.left > 0)
  for (const i of g.items) i.left -= TICK
  g.items = g.items.filter(i => i.left > 0)

  if (g.magnet > 0 && (g.magnetT += TICK) >= 130) {
    g.magnetT = 0; const head = g.snake[0]
    for (const f of [...g.foods]) {
      const d = far(f, head); if (d > 5) continue
      if (d <= 1) { collect(g, f); continue }
      const step = DIRS.map(k => add(f, k)).filter(p => far(p, head) < d && !isSolid(g, p) && !g.foods.some(o => same(o, p)))[0]
      if (step) { f.x = step.x; f.y = step.y }
    }
  }
  if ((g.nextItem -= TICK) <= 0) {
    g.nextItem = 13000 + random(g) * 5000
    const p = g.items.length ? null : pickCell(g, freeCells(g, 4))
    if (p) { const roll = random(g); g.items.push({ ...p, id: g.nextId++, kind: roll < .4 ? 'cereza' : roll < .6 ? 'cinta' : roll < .8 ? 'birra' : 'iman', left: 11000 }) }
  }
  if ((g.nextEvent -= TICK) <= 0) { const list = ROOMS[g.room].events; trigger(g, list[g.eventIndex++ % list.length]); g.nextEvent = 24000 }
}

// --- Progress kept in this browser only: no DANZPOINTS and no ranking. ---
const KEY = 'danz-jack-fuga-v1'
export type FugaProgress = { best: number; room: number; nights: number; ties: number; learned: boolean }
const EMPTY: FugaProgress = { best: 0, room: 0, nights: 0, ties: 0, learned: false }
const whole = (v: unknown, max: number) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0
export function readFuga(): FugaProgress {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<FugaProgress> | null
    return v && typeof v === 'object' ? { best: whole(v.best, 1e8), room: whole(v.room, ROOMS.length - 1), nights: whole(v.nights, 1e6), ties: whole(v.ties, 1e7), learned: v.learned === true } : { ...EMPTY }
  } catch { return { ...EMPTY } }
}
export function saveFuga(p: FugaProgress) { try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* The night can still be played. */ } }
/** The best score only counts for nights played from the first room. */
export function recordFuga(g: Fuga, before: FugaProgress): FugaProgress {
  return {
    best: g.startRoom === 0 ? Math.max(before.best, g.score) : before.best,
    room: Math.max(before.room, g.loop ? ROOMS.length - 1 : g.room),
    nights: before.nights + (g.loop > 0 ? 1 : 0), ties: before.ties + g.stats.ties, learned: before.learned || g.stats.rooms > 0,
  }
}
