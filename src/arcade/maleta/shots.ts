import { aim, barsOf, CASE, createGame, HAND_Y, left, STEP, tiltAt, win, type Ask, type Bar, type Game, type Placed, type Twist } from './engine.ts'

/**
 * LA BOLA: balls of several colours fall through the obstacles into the box at the bottom. Two alike join into the next colour, inside the box or
 * when they touch on the way down. A level asks for one ball of a colour in the box. Levels live in shotLevels.ts.
 */
export const TONES = [{ name: 'ROSA', size: .42 }, { name: 'AZUL', size: .5 }, { name: 'NARANJA', size: .57 }, { name: 'DORADA', size: .64 }, { name: 'DE ESPEJOS', size: .5 }] as const
/** The mirror ball joins with any other. */
export const WILD = 4
/**
 * Balls with an effect: a code of the queue is its colour plus 10 (PESADA: it hardly bounces and nothing drags it) or plus 20 (DOBLE: it splits in
 * two at the first blow; both halves are whole balls of that colour, and they join if both get in).
 */
export const HEAVY = 10, TWIN = 20
export const toneOf = (code: number) => code % 10, effectOf = (code: number) => code - code % 10
/** `plus`: a second box, small and still, where a ball counts as the next colour. */
export type ShotLevel = { box: { x: number; w: number; move?: { x: number; every: number } }; plus?: { x: number; w: number }; bars: readonly Bar[]; tilt?: Twist['tilt']; goal: number; /** Instead of `goal`. */ ask?: Ask; queue: readonly number[] }
export const BOX_H = 1.05, POST = .14
const GRAVITY = -21, FASTEST = 15, BOUNCE = .46, COOLDOWN = .7, LONGEST = 9.8

export function createShots(level: ShotLevel): Game {
  const g = createGame(1, null, [{ bars: level.bars, tilt: level.tilt }])
  g.current = g.next = 5; g.shots = { queue: level.queue, goal: level.goal, ask: level.ask, inside: [], row: 0, golds: 0, size: TONES[toneOf(level.queue[0])].size, box: level.box, plus: level.plus }
  return g
}
/** The colour two balls make together, or -1 when they do not join. The last colour joins with nothing. */
export const joined = (a: number, b: number) => { const t = a === WILD ? b : a; return t === WILD ? 1 : t < WILD - 1 && (a === b || a === WILD || b === WILD) ? t + 1 : -1 }
/** Puts a ball in the box and joins all that can be joined, the biggest first. Returns the colours that came out of it. */
export function store(inside: number[], tone: number): number[] {
  const made: number[] = []; inside.push(tone)
  for (;;) {
    let best = -1, at: [number, number] = [0, 0]
    for (let i = 0; i < inside.length; i++) for (let j = i + 1; j < inside.length; j++) { const t = joined(inside[i], inside[j]); if (t > best) { best = t; at = [i, j] } }
    if (best < 0) return made
    inside.splice(at[1], 1); inside.splice(at[0], 1, best); made.push(best)
  }
}
/** Whether what is in the box is what was asked for. */
const holds = (inside: readonly number[], goal: number, ask?: Ask) => ask?.type === 'set' ? ask.tones.every(t => inside.includes(t)) : !ask && inside.some(t => t !== WILD && t >= goal)
/** How far it is, for the panel: a mark per colour, or how many. */
export const progress = (s: NonNullable<Game['shots']>, won = false) => s.ask?.type === 'set' ? s.ask.tones.map(t => s.inside.includes(t) ? 1 : 0).join('') : s.ask ? String(Math.min(s.ask.n, s.ask.type === 'row' ? s.row : s.golds)) : won ? '1' : '0'
export type Move = 'main' | 'plus' | 'skip'
/**
 * The fewest of these balls that make what is asked, and what to do with the first one. For several colours at once it is a small puzzle: two alike
 * become another colour, so sometimes the best thing to do with a ball is to let it go.
 */
export function plan(goal: { goal: number; ask?: Ask }, plus: boolean, inside: readonly number[], balls: readonly number[]): { balls: number; move: Move } | null {
  if (holds(inside, goal.goal, goal.ask)) return { balls: 0, move: 'skip' }
  let now = new Map<string, { box: number[]; move: Move }>([[inside.join(), { box: [...inside], move: 'skip' }]])
  for (const [i, code] of balls.entries()) {
    const next: typeof now = new Map(), copies = effectOf(code) === TWIN ? [1, 2] : [1]
    for (const { box, move } of now.values()) for (const how of ['main', 'plus', 'skip'] as const) for (const n of how === 'skip' ? [0] : copies) {
      if (how === 'plus' && !plus) continue
      const after = [...box]; for (let k = 0; k < n; k++) store(after, how === 'plus' ? raised(toneOf(code)) : toneOf(code))
      const first = i ? move : how; if (holds(after, goal.goal, goal.ask)) return { balls: i + 1, move: first }
      after.sort(); const key = after.join(); if (!next.has(key)) next.set(key, { box: after, move: first })
    }
    now = next
  }
  return null
}
/** How many balls the level needs when none is missed. */
export function needed(level: Pick<ShotLevel, 'goal' | 'queue' | 'ask'>): number {
  const ask = level.ask
  if (ask?.type === 'set') return plan(level, false, [], level.queue)?.balls ?? Infinity
  if (ask) { let n = 0; for (const [i, code] of level.queue.entries()) { n += effectOf(code) === TWIN ? 2 : 1; if (n >= ask.n) return i + 1 } return Infinity }
  const inside: number[] = []; for (const [i, t] of level.queue.entries()) { store(inside, toneOf(t)); if (holds(inside, level.goal)) return i + 1 } return Infinity
}
/** What a ball is worth in the small box. */
export const raised = (tone: number) => tone >= WILD - 1 ? tone : tone + 1
export const boxAt = (g: Pick<Game, 'shots' | 'time'>) => { const b = g.shots!.box; return b.x + (b.move ? b.move.x * Math.sin(g.time / b.move.every * Math.PI * 2) : 0) }
export function shoot(g: Game): boolean {
  if (g.phase !== 'playing' || g.cooldown > 0 || left(g) <= 0) return false
  const s = g.shots!, code = s.queue[g.drops], tone = toneOf(code), size = TONES[tone].size
  g.pieces.push({ id: g.ids++, kind: 'plain', level: 5, x: g.handX, y: HAND_Y, vx: 0, vy: -4, a: 0, w: 0, age: 1, over: 0, squash: 0, from: size, size, tone, effect: effectOf(code) })
  g.events.push({ type: 'drop', level: 5, x: g.handX }); g.drops++; g.cooldown = COOLDOWN; s.size = TONES[toneOf(s.queue[g.drops] ?? 0)].size; aim(g, g.handX); return true
}
/** Balls that cannot join ignore each other: a level is the same whether you wait or not, except for what moves. */
export function stepShots(g: Game) {
  g.time += STEP; g.cooldown = Math.max(0, g.cooldown - STEP); const s = g.shots; if (!s) return
  const before = g.events.length
  const at = boxAt(g), half = s.box.w / 2, drift = s.box.move ? (at - boxAt({ shots: s, time: g.time - STEP })) / STEP : 0, lean = tiltAt(g.twist?.tilt, g.time - g.twistAt)
  const post = (x: number): Placed & { kick?: number } => ({ x1: x, y1: 0, x2: x, y2: BOX_H - POST, r: POST, cx: x, cy: 0, vx: drift, vy: 0, w: 0 })
  const bars: (Placed & { kick?: number })[] = [...barsOf(g).map((b, i) => ({ ...b, kick: g.twist?.bars?.[i].kick })), post(at - half), post(at + half), ...s.plus ? [-1, 1].map(k => ({ ...post(s.plus!.x + k * s.plus!.w / 2), vx: 0 })) : []]
  for (let i = 0; i < g.pieces.length; i++) for (let j = i + 1; j < g.pieces.length; j++) {
    const a = g.pieces[i], b = g.pieces[j], tone = joined(a.tone!, b.tone!); if (tone < 0 || a.pair !== undefined && a.pair === b.pair || Math.hypot(a.x - b.x, a.y - b.y) > a.size! + b.size!) continue
    a.tone = tone; a.size = TONES[tone].size; a.x = (a.x + b.x) / 2; a.y = (a.y + b.y) / 2; a.vx = (a.vx + b.vx) / 2; a.vy = (a.vy + b.vy) / 2; a.age = 1; a.squash = 1; a.effect = 0; a.pair = undefined
    g.pieces.splice(j--, 1); g.events.push({ type: 'join', x: a.x, y: a.y, tone })
  }
  for (const p of [...g.pieces]) {
    const BALL = p.size!, heavy = p.effect === HEAVY
    p.age += STEP; p.squash = Math.max(0, p.squash - STEP * 4)
    p.vx += lean * (heavy ? .25 : 1) * STEP; p.vy += GRAVITY * STEP
    const speed = Math.hypot(p.vx, p.vy); if (speed > FASTEST) { p.vx *= FASTEST / speed; p.vy *= FASTEST / speed }
    p.x += p.vx * STEP; p.y += p.vy * STEP; p.a -= p.vx * STEP / BALL
    for (const b of bars) {
      const ex = b.x2 - b.x1, ey = b.y2 - b.y1, long = ex * ex + ey * ey, t = long ? Math.max(0, Math.min(1, ((p.x - b.x1) * ex + (p.y - b.y1) * ey) / long)) : 0
      const qx = b.x1 + ex * t, qy = b.y1 + ey * t, dx = p.x - qx, dy = p.y - qy, d = Math.hypot(dx, dy) || 1e-6, reach = BALL + b.r; if (d >= reach) continue
      const nx = dx / d, ny = dy / d, sx = b.vx - b.w * (qy + ny * b.r - b.cy), sy = b.vy + b.w * (qx + nx * b.r - b.cx), into = (p.vx - sx) * nx + (p.vy - sy) * ny
      p.x = qx + nx * reach; p.y = qy + ny * reach
      if (into >= 0) continue
      const push = b.kick && p.age < 6 ? b.kick * (heavy ? .45 : 1) - into : -into * (1 + (into < -1.5 ? heavy ? .12 : BOUNCE : 0)); p.vx += nx * push; p.vy += ny * push
      if (p.effect === TWIN && p.age > 1.05) {
        // The halves leave to both sides, each with half of what the blow left.
        p.effect = 0; p.pair = p.id; p.x = Math.max(BALL, Math.min(CASE.w - BALL, p.x)); const other = { ...p, id: g.ids++ }; p.vx = p.vx * .5 - 2.6; other.vx = other.vx * .5 + 2.6; p.vy = other.vy = Math.max(p.vy, 2.4); g.pieces.push(other); g.events.push({ type: 'split', x: p.x, y: p.y, tone: p.tone! })
      }
      if (into < -3) { p.squash = Math.min(1, -into / 14); g.events.push({ type: 'hit', level: b.kick ? 0 : 2, x: qx, y: qy, speed: b.kick ? 20 : -into }) }
    }
    for (const [wall, side] of [[BALL, 1], [CASE.w - BALL, -1]]) if ((p.x - wall) * side < 0) { p.x = wall; if (p.vx * side < 0) p.vx *= -BOUNCE }
    // Balanced or wedged somewhere: if it is where it was a moment ago, it hops towards the middle, and harder if it is still at it after a while.
    // `w` counts that moment and `from` and `over` keep the place: balls do not use them for anything else.
    p.w += STEP; if (p.w > .5) { if (Math.hypot(p.x - p.from, p.y - p.over) < .02 && Math.hypot(p.vx, p.vy) < .8) { const hard = (heavy ? 1.6 : 1) * (p.age > 5 ? 1.7 : 1); p.vx = p.x < CASE.w / 2 ? 3 * hard : -3 * hard; p.vy = p.age > 5 ? 8 : 5 } p.w = 0; p.from = p.x; p.over = p.y }
    const main = Math.abs(p.x - at) < half && p.y < BOX_H * .6, small = !main && Boolean(s.plus) && Math.abs(p.x - s.plus!.x) < s.plus!.w / 2 && p.y < BOX_H * .6, inside = main || small, worth = small ? raised(p.tone!) : p.tone!
    if (!inside && p.y > BALL && p.age < LONGEST) continue
    g.pieces.splice(g.pieces.indexOf(p), 1)
    g.events.push(inside ? { type: 'in', x: p.x, y: p.y, tone: worth, plus: small } : { type: 'lost', x: p.x, y: p.y })
    if (inside) { s.row++; if (small) s.golds++ } else s.row = 0
    if (inside) for (const tone of store(s.inside, worth)) g.events.push({ type: 'join', x: at, y: BOX_H, tone })
  }
  if (g.phase !== 'playing' || !g.events.slice(before).some(e => e.type === 'in' || e.type === 'lost' || e.type === 'join')) return
  if (s.ask?.type === 'row' ? s.row >= s.ask.n : s.ask?.type === 'gold' ? s.golds >= s.ask.n : holds(s.inside, s.goal, s.ask)) win(g)
  else if (!possible(g)) { g.phase = 'short'; g.events.push({ type: 'short' }) }
}
/** Whether the balls in the box, in the air and still to come could make what is asked. A mirror ball counts for the most it could be worth. */
function possible(g: Game) {
  const s = g.shots!, twin = (effect: number) => effect === TWIN ? 2 : 1
  if (s.ask?.type === 'set') return Boolean(plan(s, Boolean(s.plus), s.inside, [...g.pieces.map(p => p.tone! + (p.effect ?? 0)), ...s.queue.slice(g.drops)]))
  if (s.ask) return (s.ask.type === 'row' ? s.row : s.golds) + g.pieces.reduce((n, p) => n + twin(p.effect ?? 0), 0) + s.queue.slice(g.drops).reduce((n, t) => n + twin(effectOf(t)), 0) >= s.ask.n
  const worth = (t: number) => t === WILD ? 2 ** Math.max(0, s.goal - 1) : 2 ** t, best = (t: number, effect: number) => worth(s.plus ? raised(t) : t) * twin(effect)
  return s.inside.reduce((sum, t) => sum + worth(t), 0) + g.pieces.reduce((sum, p) => sum + best(p.tone!, p.effect ?? 0), 0) + s.queue.slice(g.drops).reduce((sum, t) => sum + best(toneOf(t), effectOf(t)), 0) >= 2 ** s.goal
}
/** Three stars forgive one miss, unless that would leave no room for two; two ask for one ball to spare. */
export const shotStars = (level: ShotLevel, rest: number) => { const spare = level.queue.length - needed(level); return rest >= Math.min(spare, Math.max(2, spare - 1)) ? 3 : rest >= 1 ? 2 : 1 }
