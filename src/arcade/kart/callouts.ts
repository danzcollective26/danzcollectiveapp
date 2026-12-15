import { RIVALS, raceOrder, racerName, withCrew, type ItemKind, type Race } from './engine.ts'

const ITEM: Record<ItemKind, string> = { turbo: 'TURBO', charco: 'CHARCO', escudo: 'ESCUDO' }
/**
 * v8 CALLOUTS: one short line for P1 when something happens between two physics states: an item in
 * hand, a CHARCO (yours or theirs) and, against the crew, who passed whom with that rival's catchphrase.
 */
export function raceCallout(prev: Race, next: Race): string | null {
  if (next.phase !== 'playing' || prev.phase !== 'playing') return null
  const me = next.cars[0], was = prev.cars[0]
  if (me.spun !== undefined && me.spun !== was.spun) return me.spunBy === 0 ? '¡TU PROPIO CHARCO!' : `CHARCO DE ${racerName(next.mode, me.spunBy ?? 1)}`
  const victim = next.cars.find((c, i) => c.id !== 0 && c.spunBy === 0 && c.spun !== undefined && c.spun !== prev.cars[i]?.spun)
  if (victim) return `¡${racerName(next.mode, victim.id)} PISA TU CHARCO!`
  if (me.item && !was.item) return `TIENES ${ITEM[me.item]}`
  if (!withCrew(next.mode) || next.elapsed < 5000 || me.finishedAt !== null) return null
  const before = raceOrder(prev).findIndex(c => c.id === 0), after = raceOrder(next).findIndex(c => c.id === 0)
  if (after > before) { const rival = raceOrder(next)[after-1]; if (rival.id > 0) { const r = RIVALS[(rival.id-1) % RIVALS.length]; return `${r.name} TE PASA · «${r.line}»` } }
  if (after < before) { const rival = raceOrder(next)[after+1]; if (rival && rival.id > 0) return `ADELANTAS A ${racerName(next.mode, rival.id)}` }
  return null
}
