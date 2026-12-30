import type { Game } from './engine.ts'

/**
 * MIKE&MONEY · smooth pictures between two steps of the game. The rules move 60 times a second whatever the screen does,
 * so a 90 Hz phone repeated one picture out of three, and slow motion moved 21 times a second. This remembers where
 * everything was before the last step; while a frame is drawn, everything stands where it was on the way.
 * The game never sees those places: they are put back as soon as the picture is done.
 */
type Spot = { x: number; y: number }
/** Further than this in one step is a jump, not a walk: it is shown where it lands. */
const JUMP = 60

export function createTween() {
  const things: Spot[] = []; let from = new Float64Array(2048), real = new Float64Array(2048), count = 0, chain = 0, guard = 0
  const keep = (o: Spot) => {
    if (count * 2 + 2 > from.length) { const wider = new Float64Array(from.length * 2); wider.set(from); from = wider; real = new Float64Array(from.length) }
    things[count] = o; from[count * 2] = o.x; from[count * 2 + 1] = o.y; count++
  }
  return {
    /** Call it right before a step. */
    before(g: Game) {
      count = 0; keep(g.mike); for (const e of g.enemies) keep(e); for (const s of g.shots) keep(s); for (const p of g.pickups) keep(p)
      things.length = count; chain = g.chainAngle; guard = g.guardAngle
    },
    /** Draws with everything `k` of the way (0 to 1) through the last step. */
    show(g: Game, k: number, draw: () => void) {
      if (!count || k >= 1) { draw(); return }
      const c = g.chainAngle, a = g.guardAngle
      for (let i = 0; i < count; i++) {
        const o = things[i], x = real[i * 2] = o.x, y = real[i * 2 + 1] = o.y, dx = x - from[i * 2], dy = y - from[i * 2 + 1]
        if (dx * dx + dy * dy < JUMP * JUMP) { o.x = x - dx * (1 - k); o.y = y - dy * (1 - k) }
      }
      g.chainAngle = chain + (c - chain) * k; g.guardAngle = guard + (a - guard) * k
      try { draw() } finally {
        for (let i = 0; i < count; i++) { things[i].x = real[i * 2]; things[i].y = real[i * 2 + 1] }
        g.chainAngle = c; g.guardAngle = a
      }
    },
  }
}
