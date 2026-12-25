import { CHASE_HEIGHT, CHASE_RADIUS, CHASE_WIDTH, chaseBlocked, chaseMapOf, chaseSolids, type Chase, type Obstacle, type PlayerId, type Vector } from './engine.ts'
import type { BotLevel } from '../arena/bot.ts'

/** How one automatic rival plays: same speed limits and rules as a person, only slower to think or to run. */
export type ChaseSkill = { think: number; pace: number; wobble: number; lead: number; rest: number; dash: number; items: number }
export const CHASE_SKILLS: Record<BotLevel, ChaseSkill> = {
  easy: { think: 420, pace: .82, wobble: .5, lead: 0, rest: 1150, dash: .25, items: 90 },
  normal: { think: 200, pace: .96, wobble: .16, lead: .22, rest: 620, dash: .6, items: 170 },
  hard: { think: 110, pace: 1, wobble: .05, lead: .32, rest: 450, dash: 1, items: 240 },
}
export type ChaseBot = { nextThink: number; move: Vector; seen: Vector | null }
export type ChaseBotDecision = { brain: ChaseBot; move: Vector; dash: boolean }
export const createChaseBot = (): ChaseBot => ({ nextThink: 0, move: { x: 0, y: 0 }, seen: null })

const STEP = 16, COLS = Math.floor((CHASE_WIDTH - CHASE_RADIUS * 2) / STEP) + 1, ROWS = Math.floor((CHASE_HEIGHT - CHASE_RADIUS * 2) / STEP) + 1
const FAR = 1e9, STILL: Vector = { x: 0, y: 0 }
const SIDES = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]] as const
const at = (n: number): Vector => ({ x: CHASE_RADIUS + n % COLS * STEP, y: CHASE_RADIUS + Math.floor(n / COLS) * STEP })
const gap = (a: Vector, b: Vector) => Math.hypot(a.x - b.x, a.y - b.y)
/** Same dice for the same match and moment, so a game can be replayed and tested. */
const chance = (match: number, time: number, salt: number) => { let x = Math.imul(match + 11, 0x45d9f3b) ^ Math.imul(Math.floor(time) + salt * 7919, 0x27d4eb2d); x = Math.imul(x ^ x >>> 15, 0x2c1b3c6d); return ((x ^ x >>> 13) >>> 0) / 4294967296 }

type Floor = { open: Uint8Array; solids: Obstacle[]; tunnel: boolean }
let kept: { key: string; floor: Floor } | null = null
function floorOf(s: Chase): Floor {
  // A door about to shut already counts as shut; one about to open is still a wall.
  const solids = [...chaseSolids(s)], map = chaseMapOf(s)
  for (const r of chaseSolids(s, s.elapsed + 350)) if (r.kind === 'door' && !solids.includes(r)) solids.push(r)
  const key = map.id + solids.map(r => `${r.x},${r.y}`).join('|')
  if (kept?.key === key) return kept.floor
  const open = new Uint8Array(COLS * ROWS)
  for (let n = 0; n < open.length; n++) open[n] = chaseBlocked(at(n), solids) ? 0 : 1
  const floor = { open, solids, tunnel: Boolean(map.tunnel) }
  kept = { key, floor }
  return floor
}
/** Straight walk with the whole body, not only its centre. */
function clear(a: Vector, b: Vector, solids: readonly Obstacle[]) {
  const steps = Math.ceil(gap(a, b) / 8)
  for (let i = 1; i <= steps; i++) if (chaseBlocked({ x: a.x + (b.x - a.x) * i / steps, y: a.y + (b.y - a.y) * i / steps }, solids)) return false
  return true
}
function nodeOf(p: Vector, floor: Floor) {
  const col = Math.round((p.x - CHASE_RADIUS) / STEP), row = Math.round((p.y - CHASE_RADIUS) / STEP)
  let best = -1, close = FAR
  for (let r = Math.max(0, row - 2); r <= Math.min(ROWS - 1, row + 2); r++) for (let c = Math.max(0, col - 2); c <= Math.min(COLS - 1, col + 2); c++) {
    const n = r * COLS + c, d = gap(p, at(n))
    if (floor.open[n] && d < close) { close = d; best = n }
  }
  return best
}
/** Walking distance from one spot to the whole floor, around scenery and through the car park tunnel. */
function distances(from: Vector, floor: Floor) {
  const out = new Float64Array(COLS * ROWS).fill(FAR), start = nodeOf(from, floor)
  if (start < 0) return out
  const rings: number[][] = [[start]]; out[start] = 0
  const reach = (n: number, cost: number) => { if (floor.open[n] && cost < out[n] - 1e-6) { out[n] = cost; (rings[Math.floor(cost)] ??= []).push(n) } }
  for (let ring = 0; ring < rings.length; ring++) for (const n of rings[ring] ?? []) {
    const cost = out[n]
    if (Math.floor(cost) !== ring) continue
    const c = n % COLS, r = Math.floor(n / COLS), y = CHASE_RADIUS + r * STEP
    for (const [dx, dy, length] of SIDES) {
      const x = c + dx, z = r + dy
      if (x < 0 || x >= COLS || z < 0 || z >= ROWS) continue
      if (dx && dy && (!floor.open[r * COLS + x] || !floor.open[z * COLS + c])) continue
      reach(z * COLS + x, cost + length)
    }
    if (floor.tunnel && y > 260 && y < 340 && (c === 0 || c === COLS - 1)) reach(r * COLS + (c ? 0 : COLS - 1), cost + 1)
  }
  return out
}
/** First straight stretch of the shortest way to a goal; `field` holds distances measured from that goal. */
function heading(from: Vector, goal: Vector, field: Float64Array, floor: Floor): Vector {
  if (gap(from, goal) < 300 && clear(from, goal, floor.solids)) return { x: goal.x - from.x, y: goal.y - from.y }
  let n = nodeOf(from, floor), target: Vector | null = null
  if (n < 0 || field[n] >= FAR) return STILL
  for (let i = 0; i < 16 && field[n] > 0; i++) {
    const c = n % COLS, r = Math.floor(n / COLS)
    let next = -1, best = field[n]
    for (const [dx, dy] of SIDES) {
      const x = c + dx, z = r + dy, to = z * COLS + x
      if (x < 0 || x >= COLS || z < 0 || z >= ROWS || field[to] >= best) continue
      if (dx && dy && (!floor.open[r * COLS + x] || !floor.open[z * COLS + c])) continue
      best = field[to]; next = to
    }
    // Only the far mouth of the tunnel is closer: keep walking into the wall to come out there.
    if (next < 0) { if (!target) return { x: c ? 1 : -1, y: (at(n).y - from.y) / STEP }; break }
    if (target && !clear(from, at(next), floor.solids)) break
    n = next; target = at(n)
  }
  return target ? { x: target.x - from.x, y: target.y - from.y } : STILL
}

/** Pure decision: reads the match, never changes it. A hidden rival is chased where they were last seen. */
export function thinkChase(s: Chase, id: PlayerId, brain: ChaseBot, skill: ChaseSkill): ChaseBotDecision {
  if (s.phase !== 'playing') return { brain, move: STILL, dash: false }
  if (s.elapsed < brain.nextThink && brain.nextThink - s.elapsed <= skill.think) return { brain, move: brain.move, dash: false }
  const me = s.players[id], rival = s.players[id === 0 ? 1 : 0], hunting = s.hunter === id
  const hidden = (rival.hiddenUntil ?? 0) > s.elapsed, seen: Vector = hidden && brain.seen ? brain.seen : { x: rival.x, y: rival.y }
  const done = (move: Vector, dash = false): ChaseBotDecision => {
    const length = Math.hypot(move.x, move.y), turn = (chance(s.match, s.elapsed, 1) - .5) * 2 * skill.wobble
    const go = length < 1e-6 ? STILL : { x: (move.x * Math.cos(turn) - move.y * Math.sin(turn)) / length * skill.pace, y: (move.x * Math.sin(turn) + move.y * Math.cos(turn)) / length * skill.pace }
    return { brain: { nextThink: s.elapsed + skill.think, move: go, seen }, move: go, dash: dash && me.dashReadyAt <= s.elapsed && chance(s.match, s.elapsed, 2) < skill.dash }
  }
  // Just got the bill: read it before running, so the other player can get away.
  if (hunting && s.tags > 0 && s.elapsed < s.lastTagAt + skill.rest) return done(STILL)
  const floor = floorOf(s), mine = distances(me, floor), away = gap(me, seen)
  const errand = (safe: (n: number) => boolean) => {
    let pick: Vector | null = null, cost = skill.items / STEP
    for (const item of s.items ?? []) { const n = nodeOf(item, floor); if (n >= 0 && mine[n] < cost && safe(n)) { cost = mine[n]; pick = item } }
    return pick
  }
  if (hunting) {
    const ahead = Math.min(skill.lead, away / 600) * 170, guess = rival.moving && !hidden ? { x: seen.x + rival.facing.x * ahead, y: seen.y + rival.facing.y * ahead } : seen
    const goal = chaseBlocked(guess, floor.solids) ? seen : guess, item = away > 150 ? errand(() => true) : null
    // Behind a shut door there is no way yet: lean towards them and wait for it to open.
    const to = item ?? goal, path = heading(me, to, distances(to, floor), floor), move = path === STILL ? { x: seen.x - me.x, y: seen.y - me.y } : path
    return done(move, !item && !hidden && away < 135 && clear(me, seen, floor.solids))
  }
  // Running: of the places reached before the hunter, the one that leaves them furthest behind.
  const theirs = distances(seen, floor), ahead = (n: number) => theirs[n] / 180 - mine[n] / 170 > 1.2 / STEP
  const item = errand(ahead)
  let goal: Vector | null = item, best = -FAR
  if (!goal) for (let n = 0; n < mine.length; n++) {
    if (mine[n] >= FAR || mine[n] > 34 || !ahead(n)) continue
    const p = at(n), corner = Math.min(p.x - 24, CHASE_WIDTH - 24 - p.x) < 40 && Math.min(p.y - 24, CHASE_HEIGHT - 24 - p.y) < 40 ? 6 : 0
    const value = Math.min(theirs[n], 90) - mine[n] * .35 - corner
    if (value > best) { best = value; goal = p }
  }
  if (!goal) return done({ x: me.x - seen.x, y: me.y - seen.y }, away < 120)
  return done(heading(me, goal, distances(goal, floor), floor), away < 105)
}
