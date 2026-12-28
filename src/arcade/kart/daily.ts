import { TRACKS, RACE_LIMIT, type TrackId } from './engine.ts'
import { VENUES, type VenueId } from './garage.ts'

/** RETO DEL DÍA: one CONTRARRELOJ setup per local calendar day, the same for everyone on that date. */
export type DailyChallenge = { key: string; track: TrackId; reverse: boolean; venue: VenueId }
export const DAILY_KEY = 'danzporter-daily-v1'

const dayKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
// A small integer hash (FNV-1a) so neighbouring days land on different circuits.
function hash(text: string) { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) } return h >>> 0 }

export function dailyChallenge(date: Date = new Date()): DailyChallenge {
  const key = dayKey(date), h = hash(key), tracks = Object.keys(TRACKS) as TrackId[]
  return { key, track: tracks[h % tracks.length], reverse: Boolean((h >>> 8) & 1), venue: VENUES[(h >>> 12) % VENUES.length].id }
}
export const isDaily = (d: DailyChallenge, s: { track: TrackId; reverse?: boolean; mode: string }, venue: string) => s.mode === 'time' && s.track === d.track && Boolean(s.reverse) === d.reverse && venue === d.venue

/** RACHA: days in a row with a time in the RETO DEL DÍA. A missed day starts over at 1. */
export const STREAK_KEY = 'danzporter-streak-v1'
const previousDay = (key: string) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m-1, d-1)) }
export function readStreak(today: string = dayKey(new Date())): number {
  try { const v = JSON.parse(localStorage.getItem(STREAK_KEY) ?? 'null'); return v && Number.isInteger(v.count) && v.count > 0 && (v.last === today || v.last === previousDay(today)) ? v.count : 0 } catch { return 0 }
}
export function markStreak(today: string): number {
  let v: { last?: string; count?: number } | null = null
  try { v = JSON.parse(localStorage.getItem(STREAK_KEY) ?? 'null') } catch { v = null }
  if (v?.last === today && Number.isInteger(v.count)) return v.count!
  const count = v?.last === previousDay(today) && Number.isInteger(v.count) ? v.count!+1 : 1
  try { localStorage.setItem(STREAK_KEY, JSON.stringify({ last: today, count })) } catch { /* private mode: no streak */ }
  return count
}
/** Only today's best is kept: a new day starts clean. */
export function readDailyBest(key: string): number | null {
  try { const v = JSON.parse(localStorage.getItem(DAILY_KEY) ?? 'null'); return v && v.key === key && Number.isFinite(v.ms) && v.ms > 0 && v.ms <= RACE_LIMIT ? v.ms : null } catch { return null }
}
export function saveDailyBest(key: string, ms: number): boolean {
  if (!Number.isFinite(ms) || ms <= 0 || ms > RACE_LIMIT) return false
  markStreak(key)
  const previous = readDailyBest(key); if (previous !== null && previous <= ms) return false
  try { localStorage.setItem(DAILY_KEY, JSON.stringify({ key, ms })); return true } catch { return false }
}
