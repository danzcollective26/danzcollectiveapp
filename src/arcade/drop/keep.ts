import { DEFENSES, MAX_LEVEL, medalsOf, type DefenseType, type DropState, type Medal } from './engine.ts'

/** What stays in this browser from one night to the next: the nights of the day and the medals of each defense. */
export type DayResult = { won: boolean; lives: number; wave: number }
export type Medals = Partial<Record<DefenseType, Medal[]>>
const DAYS = 'danz-drop-days-v1', MEDALS = 'danz-drop-medals-v1', KEPT = 90
const read = <T extends object>(key: string): T => { try { const v = JSON.parse(localStorage.getItem(key) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {} as T } catch { return {} as T } }
const write = (key: string, v: object) => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* Kept only while the game is open. */ } }

export const readDays = () => read<Record<string, DayResult>>(DAYS)
const betterDay = (a: DayResult, b?: DayResult) => !b || (a.won !== b.won ? a.won : a.won ? a.lives > b.lives : a.wave > b.wave)
export function saveDay(key: string, result: DayResult): boolean {
  const days = readDays(); if (!betterDay(result, days[key])) return false
  days[key] = result; const kept = Object.keys(days).sort().slice(-KEPT)
  write(DAYS, Object.fromEntries(kept.map(k => [k, days[k]]))); return true
}
const before = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10) }
/** Nights of the day saved in a row. Today still to be played does not break it. */
export function streakOf(days: Record<string, DayResult>, today: string): number {
  let key = days[today]?.won ? today : before(today), n = 0
  while (days[key]?.won) { n++; key = before(key) }
  return n
}

export function readMedals(): Medals {
  const raw = read<Record<string, unknown>>(MEDALS), out: Medals = {}
  for (const t of Object.keys(DEFENSES) as DefenseType[]) { const v = raw[t]; if (Array.isArray(v)) { const list = ([1, 2, 3] as const).filter(m => v.includes(m)); if (list.length) out[t] = list } }
  return out
}
/** Adds what this night deserves and says which ones are new. */
export function saveMedals(s: Pick<DropState, 'phase' | 'defenses'>): { type: DefenseType; medal: Medal }[] {
  const have = readMedals(), fresh = medalsOf(s).filter(m => !have[m.type]?.includes(m.medal)); if (!fresh.length) return []
  for (const m of fresh) have[m.type] = [...(have[m.type] ?? []), m.medal].sort()
  write(MEDALS, have); return fresh
}
/** All three: that defense stands on gold from then on. */
export const goldOf = (medals: Medals): ReadonlySet<DefenseType> => new Set((Object.keys(medals) as DefenseType[]).filter(t => medals[t]!.length === 3))
export const MEDAL_NAME: Record<Medal, string> = { 1: 'BRONCE', 2: 'PLATA', 3: 'ORO' }
export const medalNote = (medal: Medal, feat: string) => medal === 1 ? 'salvar una noche con ella en pista' : medal === 2 ? `salvar una noche con ella en nivel ${MAX_LEVEL}` : `salvar una noche ${feat}`
