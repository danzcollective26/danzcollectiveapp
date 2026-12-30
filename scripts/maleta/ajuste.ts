/**
 * Tunes the gigs of LA GIRA and the ones of the week with a simulated player: how many pieces to give so that a given share of games closes, and the leftovers of
 * three and two stars. node scripts/maleta/ajuste.ts gira|semana part parts games [gigs] [seeds]
 */
import { aim, CASE, createGame, drop, fall, landing, left, PIECES, queueAt, shake, step, type Game } from '../../src/arcade/maleta/engine.ts'
import { complete, GIGS, type Gig } from '../../src/arcade/maleta/tour.ts'
import { WEEKS } from '../../src/arcade/maleta/weeks.ts'
const [which = 'gira', part = '0', parts = '1', games = '40', only = '', seeds = '1'] = process.argv.slice(2), list = which === 'gira' ? GIGS : WEEKS, own = only ? only.split(',').map(Number) : list.map((_, i) => i)
/** Share of games an ordinary player should close: from nearly all to a bit more than half. */
const target = (i: number) => which === 'gira' ? [.95, .93, .88, .86, .78, .8, .78, .75, .72, .62, .7, .66, .62, .66, .5][i] : .8
/** One game: joins equals when the way is clear, keeps apart what must not join, never drops on what is fragile, and has an unsteady hand. */
export function play(gig: Gig, seed: number, i: number, pieces: number, random = false): Game {
  const g = createGame(gig.seed, { ...gig, pieces }); let s = seed * 7919 + i + 1; const R = () => (s = s * 16807 % 2147483647) / 2147483647; R(); R()
  const apart = gig.goals.find(o => o.type === 'both')?.level
  while (g.phase === 'playing') {
    if (complete(gig, g)) break
    if (g.cooldown <= 0 && left(g) > 0) {
      const r = PIECES[g.current].r; let x = R() * 10, best = -Infinity
      if (!random) for (let k = 0; k <= 22; k++) {
        const at = g.pad + r + (CASE.w - 2 * (g.pad + r)) * k / 22; aim(g, at); const end = g.twist ? fall(g).at(-1)! : { x: g.handX, y: landing(g) }; let v = -end.y * 1.2 + R() * 1.6
        for (const p of g.pieces) if (Math.hypot(p.x - end.x, p.y - end.y) - PIECES[p.level].r - r < .15) {
          const same = p.level === g.current && p.kind !== 'junk' && g.currentKind !== 'junk'
          v += same ? p.level === apart ? -9 : 14 : p.level === g.current + 1 ? 3 : -Math.abs(p.level - g.current) * .8; if (p.kind === 'glass' && !same && p.y < end.y) v -= p.keep ? 30 : 5
        }
        if (v > best) { best = v; x = g.handX }
      }
      aim(g, x + (random ? 0 : (R() - .5) * .7)); drop(g)
    }
    if (left(g) === 0 || g.danger > .3) shake(g); for (let n = 0; n < 100; n++) step(g)
  }
  return g
}
if (import.meta.filename === process.argv[1]) for (const i of own) {
  for (let extra = 0; extra < Number(seeds); extra++) {
    if ((i + extra) % Number(parts) !== Number(part)) continue
    const gig = { ...list[i], seed: list[i].seed + extra * 1000 }, N = Number(games), need: number[] = [], level = gig.goals.flatMap(o => o.type === 'make' ? [o] : []); let rand = 0
    for (let seed = 1; seed <= N; seed++) { const g = play(gig, seed, i, 70); if (g.phase === 'playing') need.push(g.drops) }
    need.sort((a, b) => a - b); const at = (q: number) => need[Math.min(need.length - 1, Math.ceil(N * q) - 1)] ?? 0, pieces = at(Math.min(target(i), need.length / N))
    for (let seed = 1; seed <= N; seed++) if (play(gig, seed, i, pieces, true).phase === 'playing') rand++
    let worth = 0, least = 0; const ask = level.reduce((n, o) => n + o.n * 2 ** o.level, 0); while (worth < ask && least < 99) worth += 2 ** queueAt(gig.seed, least++)
    const three = Math.max(2, pieces - at(.25)), two = Math.max(1, Math.min(three - 1, pieces - at(.55)))
    console.log(JSON.stringify([i + 1, gig.name, 'seed', gig.seed, 'closes', need.length / N, 'pieces', pieces, 'stars', three, two, 'random', +(rand / N).toFixed(2), 'best', need[0], 'least', least]))
  }
}
