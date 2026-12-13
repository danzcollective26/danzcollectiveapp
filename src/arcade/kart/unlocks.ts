import { LIVERIES, UNDERGLOWS } from './garage.ts'

/** Garage cosmetics earned by racing. Local to this device; no DANZPOINTS and no effect on handling. */
export type KartProgress = { wins: string[]; finishes: string[]; crewBeaten: string[] }
export const UNLOCKS_KEY = 'danzporter-unlocks-v1'
const TRACK_COUNT = 5
type Rule = { part: 'livery' | 'glow'; id: string; how: string; earned: (p: KartProgress) => boolean }
const won = (p: KartProgress, track: string) => p.wins.some(w => w === track || w === `${track}-r`)
export const UNLOCK_RULES: Rule[] = [
  { part:'livery', id:'llamas', how:'Gana una Crew Race para desbloquearlo.', earned: p => p.wins.length > 0 },
  { part:'livery', id:'cuadros', how:'Gana a LA CREW en contrarreloj para desbloquearlo.', earned: p => p.crewBeaten.length > 0 },
  { part:'livery', id:'flores', how:'Termina una carrera en los 5 circuitos para desbloquearlo.', earned: p => new Set(p.finishes.map(f => f.replace(/-r$/, ''))).size >= TRACK_COUNT },
  { part:'glow', id:'#ff6fa8', how:'Gana en la Curva del Vinilo para desbloquearlo.', earned: p => won(p, 'vinilo') },
  { part:'glow', id:'#2fd3e0', how:'Gana en el Backstage Ring para desbloquearlo.', earned: p => won(p, 'backstage') },
  { part:'glow', id:'#ba9efa', how:'Gana una carrera en sentido inverso para desbloquearlo.', earned: p => p.wins.some(w => w.endsWith('-r')) },
]
const list = (v: unknown) => Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && x.length < 24))] : []
export function readProgress(): KartProgress {
  try { const v = JSON.parse(localStorage.getItem(UNLOCKS_KEY) ?? '{}'); return { wins: list(v?.wins), finishes: list(v?.finishes), crewBeaten: list(v?.crewBeaten) } } catch { return { wins: [], finishes: [], crewBeaten: [] } }
}
/** Why a cosmetic is still locked, or null when it can be used. */
export function lockedReason(part: string, id: string, progress: KartProgress = readProgress()): string | null {
  const rule = UNLOCK_RULES.find(r => r.part === part && r.id === id)
  return rule && !rule.earned(progress) ? rule.how : null
}
const nameOf = (rule: Rule) => (rule.part === 'livery' ? LIVERIES : UNDERGLOWS).find(x => x.id === rule.id)?.name ?? rule.id
/** Records a result and returns the names of cosmetics it just unlocked. */
export function recordResult(result: { course: string; won?: boolean; beatCrew?: boolean }): string[] {
  const before = readProgress(), after: KartProgress = {
    wins: result.won ? list([...before.wins, result.course]) : before.wins,
    finishes: list([...before.finishes, result.course]),
    crewBeaten: result.beatCrew ? list([...before.crewBeaten, result.course]) : before.crewBeaten,
  }
  try { localStorage.setItem(UNLOCKS_KEY, JSON.stringify(after)) } catch { return [] }
  return UNLOCK_RULES.filter(r => !r.earned(before) && r.earned(after)).map(nameOf)
}
