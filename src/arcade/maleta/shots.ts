import { barsOf, CASE, createGame, HAND_Y, left, STEP, tiltAt, win, type Bar, type Game, type Placed, type Twist } from './engine.ts'

/** LA BOLA: a mirror ball falls through the obstacles and has to land in the box at the bottom. Levels live in shotLevels.ts. */
export type ShotLevel = { box: { x: number; w: number; move?: { x: number; every: number } }; bars: readonly Bar[]; tilt?: Twist['tilt']; need: number; balls: number }
export const BALL = .5, BOX_H = 1.05, POST = .14
const GRAVITY = -21, FASTEST = 15, BOUNCE = .46, COOLDOWN = .7, LONGEST = 12

export function createShots(level: ShotLevel): Game {
  const g = createGame(1, null, [{ bars: level.bars, tilt: level.tilt }])
  g.current = g.next = 5; g.shots = { balls: level.balls, need: level.need, in: 0, size: BALL, box: level.box }
  return g
}
export const boxAt = (g: Pick<Game, 'shots' | 'time'>) => { const b = g.shots!.box; return b.x + (b.move ? b.move.x * Math.sin(g.time / b.move.every * Math.PI * 2) : 0) }
export function shoot(g: Game): boolean {
  if (g.phase !== 'playing' || g.cooldown > 0 || left(g) <= 0) return false
  g.pieces.push({ id: g.ids++, kind: 'plain', level: 5, x: g.handX, y: HAND_Y, vx: 0, vy: -4, a: 0, w: 0, age: 1, over: 0, squash: 0, from: BALL, size: BALL })
  g.events.push({ type: 'drop', level: 5, x: g.handX }); g.drops++; g.cooldown = COOLDOWN; return true
}
/** Balls ignore each other: a level is the same whether you wait or not, except for what moves. */
export function stepShots(g: Game) {
  g.time += STEP; g.cooldown = Math.max(0, g.cooldown - STEP); const s = g.shots; if (!s) return
  const at = boxAt(g), half = s.box.w / 2, drift = s.box.move ? (at - boxAt({ shots: s, time: g.time - STEP })) / STEP : 0, lean = tiltAt(g.twist?.tilt, g.time - g.twistAt)
  const post = (x: number): Placed & { kick?: number } => ({ x1: x, y1: 0, x2: x, y2: BOX_H - POST, r: POST, cx: x, cy: 0, vx: drift, vy: 0, w: 0 })
  const bars: (Placed & { kick?: number })[] = [...barsOf(g).map((b, i) => ({ ...b, kick: g.twist?.bars?.[i].kick })), post(at - half), post(at + half)]
  for (const p of [...g.pieces]) {
    p.age += STEP; p.squash = Math.max(0, p.squash - STEP * 4)
    p.vx += lean * STEP; p.vy += GRAVITY * STEP
    const speed = Math.hypot(p.vx, p.vy); if (speed > FASTEST) { p.vx *= FASTEST / speed; p.vy *= FASTEST / speed }
    p.x += p.vx * STEP; p.y += p.vy * STEP; p.a -= p.vx * STEP / BALL
    for (const b of bars) {
      const ex = b.x2 - b.x1, ey = b.y2 - b.y1, long = ex * ex + ey * ey, t = long ? Math.max(0, Math.min(1, ((p.x - b.x1) * ex + (p.y - b.y1) * ey) / long)) : 0
      const qx = b.x1 + ex * t, qy = b.y1 + ey * t, dx = p.x - qx, dy = p.y - qy, d = Math.hypot(dx, dy) || 1e-6, reach = BALL + b.r; if (d >= reach) continue
      const nx = dx / d, ny = dy / d, sx = b.vx - b.w * (qy + ny * b.r - b.cy), sy = b.vy + b.w * (qx + nx * b.r - b.cx), into = (p.vx - sx) * nx + (p.vy - sy) * ny
      p.x = qx + nx * reach; p.y = qy + ny * reach
      if (into >= 0) continue
      const push = b.kick && p.age < 6 ? b.kick - into : -into * (1 + (into < -1.5 ? BOUNCE : 0)); p.vx += nx * push; p.vy += ny * push
      if (into < -3) { p.squash = Math.min(1, -into / 14); g.events.push({ type: 'hit', level: b.kick ? 0 : 2, x: qx, y: qy, speed: b.kick ? 20 : -into }) }
    }
    for (const [wall, side] of [[BALL, 1], [CASE.w - BALL, -1]]) if ((p.x - wall) * side < 0) { p.x = wall; if (p.vx * side < 0) p.vx *= -BOUNCE }
    // Balanced or wedged somewhere: after a moment it hops towards the middle. `w` counts that moment; balls do not use it for anything else.
    p.w = Math.hypot(p.vx, p.vy) < .5 ? p.w + STEP : 0; if (p.w > .4) { p.w = 0; p.vx = p.x < CASE.w / 2 ? 3 : -3; p.vy = 5 }
    const inside = Math.abs(p.x - at) < half && p.y < BOX_H * .6
    if (!inside && p.y > BALL && p.age < LONGEST) continue
    g.pieces.splice(g.pieces.indexOf(p), 1)
    if (inside) s.in++
    g.events.push({ type: inside ? 'in' : 'lost', x: p.x, y: p.y })
  }
  if (g.phase !== 'playing') return
  if (s.in >= s.need) win(g)
  else if (g.pieces.length + left(g) < s.need - s.in) { g.phase = 'short'; g.events.push({ type: 'short' }) }
}
/** Three stars forgive one miss; two ask for one ball to spare. */
export const shotStars = (level: ShotLevel, rest: number) => rest >= level.balls - level.need - 1 ? 3 : rest >= 1 ? 2 : 1
