import { driftTier, raceOrder, withCrew, type Race } from './engine.ts'

/** v9 RESUMEN: what P1 did in the race, counted frame to frame from the HUD state. Display only. */
export type RaceStats = { turbos: number; bestTier: number; overtakes: number; items: number; hits: number; draftMs: number; purple?: number }
export const NO_STATS: RaceStats = { turbos: 0, bestTier: 0, overtakes: 0, items: 0, hits: 0, draftMs: 0, purple: 0 }

export function trackStats(stats: RaceStats, previous: Race, next: Race): RaceStats {
  if (next.phase !== 'playing' && next.phase !== 'finished') return stats
  if (previous.phase !== 'playing') return stats
  const a = previous.cars[0], b = next.cars[0]; if (!a || !b || a.finishedAt !== null) return stats
  let { turbos, bestTier, overtakes, items, hits, draftMs } = stats, purple = stats.purple ?? 0
  const tier = driftTier(a.charge)
  if (a.drifting && !b.drifting && tier > 0 && b.boosting > a.boosting) { turbos++; bestTier = Math.max(bestTier, tier); if (tier === 3) purple++ }
  if (withCrew(next.mode)) { const before = raceOrder(previous).findIndex(c => c.id === 0), after = raceOrder(next).findIndex(c => c.id === 0); if (after < before) overtakes += before-after }
  if (a.item && !b.item) items++
  if ((b.spun !== undefined && b.spun !== a.spun) || (b.waved !== undefined && b.waved !== a.waved)) hits++
  if ((b.draft ?? 0) > .35) draftMs += next.elapsed-previous.elapsed
  return { turbos, bestTier, overtakes, items, hits, draftMs, purple }
}
export function statLines(stats: RaceStats, bestLap: number | null, format: (ms: number) => string, crew: boolean): string[] {
  const lines: string[] = []
  if (bestLap !== null) lines.push(`MEJOR VUELTA ${format(bestLap)}`)
  lines.push(stats.turbos === 1 ? '1 TURBO DE DERRAPE' : `${stats.turbos} TURBOS DE DERRAPE`)
  if (stats.bestTier === 3) lines.push('CHISPA MORADA')
  if (crew) lines.push(stats.overtakes === 1 ? '1 ADELANTAMIENTO' : `${stats.overtakes} ADELANTAMIENTOS`)
  if (stats.draftMs >= 1000) lines.push(`${Math.round(stats.draftMs/1000)} S DE REBUFO`)
  if (stats.items > 0) lines.push(stats.items === 1 ? '1 OBJETO' : `${stats.items} OBJETOS`)
  return lines
}
