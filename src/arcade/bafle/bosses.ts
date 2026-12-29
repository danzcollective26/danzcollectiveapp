/** OPERACIÓN BAFLE · the bosses of missions 3 and 4. Same rules as engine.ts: pure, and every blow is announced before it lands. */
import { BOSS_BOX, addShot, announce, clamp, hurt, near, random, spawnFoe, target, STEP, type Boss, type BossMove, type Game } from './engine.ts'

type Next = (m: BossMove) => void
/** Heights where the boss can be hit and hurts to touch. The helicopter is the only one that leaves the ground. */
export const bossBody = (g: Game, b: Boss) => g.level.boss.kind === 'helicoptero' ? { y0: b.y, y1: b.y + 2.1 } : { y0: -1, y1: g.level.boss.kind === 'tuneladora' ? 4.4 : g.level.boss.kind === 'fotocopiadora' ? 4 : BOSS_BOX.height }
/** True on the step in which the move reaches `at`. */
const now = (b: Boss, at: number) => b.t >= at && b.t - STEP < at
const wall = (g: Game, b: Boss) => { const h = g.hero; if (near(h.x, b.x, BOSS_BOX.half + .2) && h.y < bossBody(g, b).y1) { if (b.move !== 'atasco') hurt(g); h.x = Math.min(h.x, b.x - BOSS_BOX.half - .32) } }

/** Where the copier's light is: it leaves the machine, reaches the other end and, when it is angry, comes back. */
export const scan = (g: Game, b: Boss) => {
  if (b.move !== 'escaner' || b.t < .9) return null
  const a = b.x - BOSS_BOX.half, z = g.level.boss.from + .2, k = (b.t - .9) / 1.25; if (k > (b.warned ? 2 : 1)) return null
  return k <= 1 ? a + (z - a) * k : z + (a - z) * (k - 1)
}
/** Mission 3 · it scans, prints, stamps and copies neighbours. Every so often the paper jams: that is the moment. */
export function moveCopier(g: Game, b: Boss, next: Next) {
  const { from, to } = g.level.boss, h = g.hero, rest = to - 3, left = b.hp / b.max, angry = left < .66, last = left < .33
  b.x += (rest - b.x) * .06
  if (b.move === 'idle') { if (b.t > (angry ? .55 : .9)) { const order: BossMove[] = last && !g.reinforced ? ['copias'] : angry ? ['escaner', 'papel', 'atasco', 'sellos', 'escaner', 'atasco'] : ['papel', 'escaner', 'atasco', 'sellos']; const m = order[b.turn++ % order.length]; next(m); if (m === 'escaner') { b.warned = angry; b.roof = h.y > 1.8 } announce(g, b) } }
  // Three fans of paper with a gap: at the feet, at the head, at the feet.
  else if (b.move === 'papel') { const n = angry ? 4 : 3; for (let i = 0; i < n; i++) if (now(b, .75 + i * .85)) { const low = i % 2 === 0; for (const a of low ? [.02, -.09] : [.02, .13]) addShot(g, { kind: 'papel', mine: false, x: b.x - BOSS_BOX.half, y: low ? .5 : 1.75, vx: -7.4, vy: Math.sin(a) * 2, size: .24, life: 4 }); g.fx.push({ type: 'throw', kind: 'papel', x: b.x - 2, y: 1.6 }) } if (b.t > 1.2 + n * .85) next('idle') }
  else if (b.move === 'escaner') { const x = scan(g, b); if (now(b, .9)) g.fx.push({ type: 'shock', x: b.x - 2, y: .4 }); if (x !== null && near(h.x, x, .42) && (b.roof ? h.y > 1.7 && h.y < 3.3 : h.y < 1.05)) hurt(g); if (b.t > (b.warned ? 3.6 : 2.4)) next('idle') }
  else if (b.move === 'atasco') { if (now(b, .25)) g.fx.push({ type: 'say', x: b.x - 1.4, y: 4.2, line: 'ATASCO EN BANDEJA 2' }); if (b.t > (angry ? 2.1 : 2.6)) next('idle') }
  else if (b.move === 'sellos') { const n = angry ? 7 : 5; for (let i = 0; i < n; i++) if (now(b, .3 + i * .42)) { const x = i % 3 === 2 ? from + 1 + random(g) * (rest - from - 4) : clamp(h.x + (i % 2 ? h.vx * .35 : 0), from + .6, rest - 2.6); addShot(g, { kind: 'sello', mine: false, x, y: 9.4, vx: 0, vy: 0, g: 18, size: .44, life: 4 }); g.fx.push({ type: 'mark', x, y: 0 }) } if (b.t > 1.3 + n * .42) next('idle') }
  else if (b.move === 'copias') { if (now(b, .5)) { g.reinforced = true; b.turn = 0; for (const [k, d] of [['vecino', 0], ['vecino', 1.6], ['portero', 3.2]] as const) spawnFoe(g, k, from - .5 - d, 0, true); g.fx.push({ type: 'say', x: b.x - 1.4, y: 4.2, line: 'COPIANDO: 3 VECINOS' }) } if (b.t > 1.5) next('idle') }
  wall(g, b)
}

/** Mission 4 · the only boss that flies: aim up, duck its dive, and make the most of it when it tangles in the aerial. */
export function moveHelicopter(g: Game, b: Boss, next: Next) {
  const { from, to } = g.level.boss, h = target(g), left = b.hp / b.max, angry = left < .66, last = left < .33, mid = (from + to) / 2
  const go = (x: number, y: number, k = .05) => { b.x += clamp((x - b.x) * k, -.22, .22); b.y += clamp((y - b.y) * k, -.16, .16) }
  if (b.move === 'idle') {
    go(mid + 1.5 + Math.sin(g.time * 1.1) * 4.6, 3.5 + Math.sin(g.time * 2.3) * .3, .06)
    if (b.t > (angry ? 1.5 : 2.1)) { const order: BossMove[] = last && !g.reinforced ? ['refuerzos'] : angry ? ['pasada', 'foco', 'botes', 'rafaga'] : ['botes', 'pasada', 'foco']; next(order[b.turn++ % order.length]); announce(g, b) }
  }
  // Goes to the right, comes down to head height and crosses the whole roof.
  else if (b.move === 'pasada') { if (b.t < 1.25) go(to + .4, 1.2, .1); else if (b.t < 2.6) { b.y = 1.2; b.x -= 15.5 * STEP } if (b.t >= 2.6) next('enredo') }
  else if (b.move === 'enredo') { if (b.t < .5) { b.x = b.x < from ? Math.min(b.x + 14 * STEP, from + 1.4) : b.x; go(to - 3, 1.1, .12) } else go(to - 3, .75, .1); if (now(b, .5)) g.fx.push({ type: 'say', x: b.x, y: 3.4, line: '¡La antena de la tele!' }); if (b.t > 3) next('idle') }
  else if (b.move === 'botes') { const n = angry ? 8 : 6; go(from + 2 + (to - from - 4) * Math.min(1, b.t / (.6 + n * .32)), 4.1, .14); for (let i = 0; i < n; i++) if (now(b, .6 + i * .32)) { addShot(g, { kind: 'bote', mine: false, x: b.x, y: b.y - .1, vx: 0, vy: -1, g: 13, size: .32, life: 3 }); g.fx.push({ type: 'throw', kind: 'bote', x: b.x, y: b.y }) } if (b.t > 1 + n * .32) next('idle') }
  // The searchlight looks for you and the megaphone speaks along it.
  else if (b.move === 'foco') { go(clamp(h.x + (h.x < mid ? 6 : -6), from + 2.5, to - 2.5), 3.4); const n = angry ? 4 : 3; for (let i = 0; i < n; i++) if (now(b, 1.2 + i * .5)) { const a = Math.atan2(h.y + .9 - b.y - .4, h.x - b.x); addShot(g, { kind: 'chist', mine: false, x: b.x + Math.cos(a) * 1.4, y: b.y + .4 + Math.sin(a) * .8, vx: Math.cos(a) * 7.4, vy: Math.sin(a) * 7.4, size: .32, life: 3 }); g.fx.push({ type: 'throw', kind: 'chist', x: b.x, y: b.y }) } if (b.t > 1.5 + n * .5) next('idle') }
  else if (b.move === 'rafaga') { go(to - 2.5, 3.2, .08); if (now(b, .1)) g.fx.push({ type: 'wind', x: h.x, y: h.y + 2.4 }); for (let i = 0; i < 3; i++) if (now(b, 1 + i * .75)) { addShot(g, { kind: 'flotador', mine: false, x: to - .4, y: .8, vx: -7.2, vy: 0, g: 16, size: .34, life: 4 }); g.fx.push({ type: 'throw', kind: 'flotador', x: to - 1, y: .8 }) } if (b.t > 3.6) next('idle') }
  else if (b.move === 'refuerzos') { go(mid, 4.4); if (now(b, .4)) { g.reinforced = true; b.turn = 0; spawnFoe(g, 'paraguas', from + 3, 7, true); spawnFoe(g, 'paraguas', to - 6, 8, true) } if (b.t > 1.6) next('idle') }
  const { y0, y1 } = bossBody(g, b)
  if (b.move !== 'enredo' && near(h.x, b.x, BOSS_BOX.half - .2 + h.half) && h.y < y1 && h.y + h.height > y0 + .15) hurt(g)
}
