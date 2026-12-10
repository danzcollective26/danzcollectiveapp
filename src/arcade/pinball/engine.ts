/**
 * DANZ PINBALL · own 2D ball physics (no Matter): balls against capsule walls, round bumpers and
 * rotating flippers, with sub-stepping. Each sub-step moves every ball and every flipper tip less
 * than MAX_STEP_FRACTION of the ball radius, so the ball centre can never cross a wall or a flipper
 * (the reason Matter was dropped: fast flipper hits went through). Pure and deterministic: it runs
 * the same in the browser and in Node tests. Units: px and seconds, y grows downwards.
 */
export type Ball = { id: number; x: number; y: number; vx: number; vy: number; r: number; held: number; heldBy: string | null; scoopCooldown: number; still: number }
export type Segment = { id: string; ax: number; ay: number; bx: number; by: number; r: number; e: number; kick?: number; oneWay?: { nx: number; ny: number }; on: boolean }
export type Bumper = { id: string; x: number; y: number; r: number; e: number; kick: number }
export type Flipper = { id: string; side: 1 | -1; px: number; py: number; len: number; r0: number; r1: number; rest: number; up: number; angle: number; omega: number; pressed: boolean; speedUp: number; speedDown: number }
export type Sensor = { id: string; ax: number; ay: number; bx: number; by: number; dx: number; dy: number }
export type Scoop = { id: string; x: number; y: number; r: number; holdMs: number; ejectVx: number; ejectVy: number; on: boolean }
export type PhysicsEvent =
  | { type: 'hit'; id: string; speed: number; ball: number }
  | { type: 'cross'; id: string; ball: number }
  | { type: 'capture'; id: string; ball: number }
  | { type: 'eject'; id: string; ball: number }
  | { type: 'drain'; ball: number }
export type World = {
  w: number; h: number; gravity: number; maxSpeed: number
  balls: Ball[]; segments: Segment[]; bumpers: Bumper[]; flippers: Flipper[]; sensors: Sensor[]; scoops: Scoop[]
  events: PhysicsEvent[]; nextBall: number; substeps: number
}

export const MAX_STEP_FRACTION = 0.3
export const MAX_SUBSTEPS = 48

export function createWorld(w: number, h: number, parts: Partial<Pick<World, 'segments' | 'bumpers' | 'flippers' | 'sensors' | 'scoops'>> = {}, gravity = 1250, maxSpeed = 2600): World {
  return { w, h, gravity, maxSpeed, balls: [], segments: parts.segments ?? [], bumpers: parts.bumpers ?? [], flippers: parts.flippers ?? [], sensors: parts.sensors ?? [], scoops: parts.scoops ?? [], events: [], nextBall: 1, substeps: 1 }
}

export function addBall(world: World, x: number, y: number, vx = 0, vy = 0, r = 8): Ball {
  const ball: Ball = { id: world.nextBall++, x, y, vx, vy, r, held: 0, heldBy: null, scoopCooldown: 0, still: 0 }
  world.balls.push(ball)
  return ball
}

/** Wall made of consecutive capsules through the given points. */
export function polyline(id: string, points: [number, number][], r = 3, e = 0.5): Segment[] {
  return points.slice(1).map(([bx, by], i) => ({ id, ax: points[i][0], ay: points[i][1], bx, by, r, e, on: true }))
}

export function flipperTip(f: Flipper) { return { x: f.px + Math.cos(f.angle) * f.len, y: f.py + Math.sin(f.angle) * f.len } }

const clamp = (v: number, lo: number, hi: number) => v < lo ? lo : v > hi ? hi : v

/**
 * Push a ball out of a capsule a→b whose radius goes from r0 (t=0) to r1 (t=1). The surface may move
 * (flippers): its velocity at the contact point is (svx, svy) given by surfaceVelocity. Returns the
 * normal impact speed (0 when touching without closing in) or -1 when there is no contact.
 */
function capsule(ball: Ball, ax: number, ay: number, bx: number, by: number, r0: number, r1: number, e: number, surface?: (cx: number, cy: number) => [number, number]) {
  const abx = bx - ax, aby = by - ay, len2 = abx * abx + aby * aby
  const t = len2 > 0 ? clamp(((ball.x - ax) * abx + (ball.y - ay) * aby) / len2, 0, 1) : 0
  const cx = ax + abx * t, cy = ay + aby * t
  const dx = ball.x - cx, dy = ball.y - cy, d2 = dx * dx + dy * dy
  const min = ball.r + r0 + (r1 - r0) * t
  if (d2 >= min * min) return -1
  const d = Math.sqrt(d2)
  let nx: number, ny: number
  if (d > 1e-6) { nx = dx / d; ny = dy / d } else { const l = Math.sqrt(len2) || 1; nx = -aby / l; ny = abx / l }
  ball.x = cx + nx * min; ball.y = cy + ny * min
  const [svx, svy] = surface ? surface(cx, cy) : [0, 0]
  const rvx = ball.vx - svx, rvy = ball.vy - svy, vn = rvx * nx + rvy * ny
  if (vn >= 0) return 0
  const j = -(1 + e) * vn
  ball.vx += j * nx; ball.vy += j * ny
  // A little rolling friction along the surface keeps balls from skating forever.
  const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty
  ball.vx -= vt * tx * 0.02; ball.vy -= vt * ty * 0.02
  return -vn
}

function hitThreshold(world: World, ev: PhysicsEvent) { world.events.push(ev) }

function collideBall(world: World, ball: Ball) {
  for (const s of world.segments) {
    if (!s.on) continue
    if (s.oneWay && (ball.x - s.ax) * s.oneWay.nx + (ball.y - s.ay) * s.oneWay.ny < 0) continue
    const speed = capsule(ball, s.ax, s.ay, s.bx, s.by, s.r, s.r, s.e)
    if (speed < 0) continue
    const abx = s.bx - s.ax, aby = s.by - s.ay, l = Math.hypot(abx, aby) || 1
    const along = ((ball.x - s.ax) * abx + (ball.y - s.ay) * aby) / (l * l)
    if (s.kick && speed > 40 && along > 0.1 && along < 0.9) {
      // Active face (slingshots): fire along the face normal, away from the wall line. The rounded ends do not fire.
      let nx = -aby / l, ny = abx / l
      if ((ball.x - s.ax) * nx + (ball.y - s.ay) * ny < 0) { nx = -nx; ny = -ny }
      ball.vx += nx * s.kick; ball.vy += ny * s.kick
    }
    if (speed > 0) hitThreshold(world, { type: 'hit', id: s.id, speed, ball: ball.id })
  }
  for (const b of world.bumpers) {
    const speed = capsule(ball, b.x, b.y, b.x, b.y, b.r, b.r, b.e)
    if (speed < 0) continue
    const dx = ball.x - b.x, dy = ball.y - b.y, d = Math.hypot(dx, dy) || 1
    if (b.kick) { ball.vx += dx / d * b.kick; ball.vy += dy / d * b.kick }
    hitThreshold(world, { type: 'hit', id: b.id, speed: Math.max(speed, 1), ball: ball.id })
  }
  for (const f of world.flippers) {
    const tip = flipperTip(f)
    const speed = capsule(ball, f.px, f.py, tip.x, tip.y, f.r0, f.r1, 0.22, (cx, cy) => [-f.omega * (cy - f.py), f.omega * (cx - f.px)])
    if (speed > 0) hitThreshold(world, { type: 'hit', id: f.id, speed, ball: ball.id })
  }
}

function sensorsFor(world: World, ball: Ball, ox: number, oy: number) {
  for (const s of world.sensors) {
    const ex = s.bx - s.ax, ey = s.by - s.ay
    const side0 = (ox - s.ax) * ey - (oy - s.ay) * ex, side1 = (ball.x - s.ax) * ey - (ball.y - s.ay) * ex
    if (side0 === 0 || (side0 > 0) === (side1 > 0)) continue
    const mx = ball.x - ox, my = ball.y - oy
    if (mx * s.dx + my * s.dy <= 0) continue
    // Where the path meets the sensor line, as a fraction along the sensor.
    const denom = mx * ey - my * ex
    if (denom === 0) continue
    const u = ((s.ax - ox) * my - (s.ay - oy) * mx) / denom
    if (u >= -0.05 && u <= 1.05) world.events.push({ type: 'cross', id: s.id, ball: ball.id })
  }
}

/** Largest distance any ball or flipper surface may travel in dt, used to pick the sub-step count. */
export function substepsFor(world: World, dt: number) {
  let fastest = 0
  for (const b of world.balls) if (!b.held) fastest = Math.max(fastest, Math.hypot(b.vx, b.vy) + world.gravity * dt)
  for (const f of world.flippers) {
    const target = f.pressed ? f.up : f.rest
    if (Math.abs(target - f.angle) > 1e-4 || f.omega) fastest = Math.max(fastest, (f.pressed ? f.speedUp : f.speedDown) * (f.len + f.r1))
  }
  const minR = world.balls.reduce((m, b) => Math.min(m, b.r), 8)
  return clamp(Math.ceil(fastest * dt / (minR * MAX_STEP_FRACTION)), 1, MAX_SUBSTEPS)
}

function moveFlipper(f: Flipper, h: number) {
  const target = f.pressed ? f.up : f.rest, diff = target - f.angle
  if (Math.abs(diff) < 1e-6) { f.omega = 0; f.angle = target; return }
  const speed = f.pressed ? f.speedUp : f.speedDown, step = speed * h
  if (Math.abs(diff) <= step) { f.omega = diff / h; f.angle = target } else { f.omega = Math.sign(diff) * speed; f.angle += f.omega * h }
}

/** Advance the world by dt seconds. Events are appended to world.events (the caller drains them). */
export function step(world: World, dt: number) {
  const n = substepsFor(world, dt), h = dt / n
  world.substeps = n
  for (let i = 0; i < n; i++) {
    for (const f of world.flippers) moveFlipper(f, h)
    for (const ball of world.balls) {
      if (ball.scoopCooldown > 0) ball.scoopCooldown -= h
      if (ball.held > 0) {
        ball.held -= h
        if (ball.held <= 0) {
          const scoop = world.scoops.find(s => s.id === ball.heldBy)
          ball.held = 0; ball.heldBy = null; ball.scoopCooldown = 0.7
          if (scoop) { ball.vx = scoop.ejectVx; ball.vy = scoop.ejectVy; world.events.push({ type: 'eject', id: scoop.id, ball: ball.id }) }
        }
        continue
      }
      const ox = ball.x, oy = ball.y
      ball.vy += world.gravity * h
      ball.x += ball.vx * h; ball.y += ball.vy * h
      collideBall(world, ball)
      sensorsFor(world, ball, ox, oy)
      for (const s of world.scoops) {
        if (!s.on || ball.scoopCooldown > 0) continue
        if ((ball.x - s.x) ** 2 + (ball.y - s.y) ** 2 < s.r * s.r) {
          ball.x = s.x; ball.y = s.y; ball.vx = ball.vy = 0; ball.held = s.holdMs / 1000; ball.heldBy = s.id
          world.events.push({ type: 'capture', id: s.id, ball: ball.id })
        }
      }
      const v = Math.hypot(ball.vx, ball.vy)
      if (v > world.maxSpeed) { ball.vx *= world.maxSpeed / v; ball.vy *= world.maxSpeed / v }
    }
    // Ball against ball (multiball), equal masses.
    for (let a = 0; a < world.balls.length; a++) for (let b = a + 1; b < world.balls.length; b++) {
      const p = world.balls[a], q = world.balls[b]
      if (p.held || q.held) continue
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), min = p.r + q.r
      if (d >= min || d < 1e-6) continue
      const nx = dx / d, ny = dy / d, push = (min - d) / 2
      p.x -= nx * push; p.y -= ny * push; q.x += nx * push; q.y += ny * push
      const vn = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny
      if (vn < 0) { const j = -0.95 * vn; p.vx -= j * nx; p.vy -= j * ny; q.vx += j * nx; q.vy += j * ny }
    }
  }
  for (const ball of [...world.balls]) {
    ball.still = Math.hypot(ball.vx, ball.vy) < 12 && !ball.held ? ball.still + dt : 0
    if (ball.y > world.h + ball.r * 2 || !Number.isFinite(ball.x) || !Number.isFinite(ball.y)) {
      world.balls.splice(world.balls.indexOf(ball), 1)
      world.events.push({ type: 'drain', ball: ball.id })
    }
  }
}
