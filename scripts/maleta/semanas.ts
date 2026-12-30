/** Pieces each gig takes a simulated ordinary player: node scripts/maleta/semanas.ts [part of] [parts] [games]. */
import { aim, CASE, createGame, drop, PIECES, shake, step } from '../../src/arcade/maleta/engine.ts'
import { complete } from '../../src/arcade/maleta/tour.ts'
import { WEEKS } from '../../src/arcade/maleta/weeks.ts'
const [part = 0, parts = 1, games = 40] = process.argv.slice(2).map(Number)
for (const [i, gig] of WEEKS.entries()) {
  if (i % parts !== part) continue
  const needed: number[] = []
  for (let seed = 1; seed <= games; seed++) {
    const g = createGame(gig.seed, { ...gig, pieces: 90 }); let s = seed * 7919 + i + 1; const random = () => (s = s * 16807 % 2147483647) / 2147483647; random(); random()
    while (g.phase === 'playing' && g.drops < 90) {
      if (complete(gig, g)) { needed.push(g.drops); break }
      if (g.cooldown <= 0) {
        const r = PIECES[g.current].r, same = g.currentKind === 'junk' ? undefined : g.pieces.filter(p => p.level === g.current && p.kind !== 'junk').sort((a, b) => b.y - a.y)[0]; let x = 5, low = Infinity
        if (same && !g.pieces.some(q => q !== same && q.y > same.y && Math.abs(q.x - same.x) < PIECES[q.level].r + r * .6)) x = same.x + (random() - .5) * .5
        else for (let k = 0; k < 11; k++) { const at = g.pad + r + (CASE.w - 2 * (g.pad + r)) * k / 10; let y = r; for (const p of g.pieces) { const rr = r + PIECES[p.level].r, d = Math.abs(p.x - at); if (d < rr) y = Math.max(y, p.y + Math.sqrt(rr * rr - d * d)) } y += random() * 1.6; if (y < low) { low = y; x = at } }
        aim(g, x); drop(g)
      }
      if (g.danger > .3) shake(g); for (let n = 0; n < 110; n++) step(g)
    }
  }
  needed.sort((a, b) => a - b); const at = (k: number) => needed[Math.min(needed.length - 1, Math.floor(games * k))] ?? 0, pieces = at(.88), three = Math.max(2, pieces - at(.25)), two = Math.max(1, Math.min(three - 1, pieces - at(.55)))
  console.log(JSON.stringify([i, gig.name, needed.length / games, pieces, three, two, needed[0]]))
}
