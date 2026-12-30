import { count } from './numbers.ts'

/** The calendar of LA DE HOY: the best mark of every day you played, and nothing about the ones you did not. */
export type Days = Readonly<Record<number, number>>
export const DAYS = 'danz-maleta-dias-v1'
const real = (day: number) => { const y = Math.floor(day / 10000), m = Math.floor(day / 100) % 100, d = day % 100, at = new Date(y, m - 1, d); return y > 2025 && y < 2100 && at.getMonth() === m - 1 && at.getDate() === d }
/** `last` is the only day that was kept before there was a calendar. */
export function parseDays(raw: string | null, last?: { day: number; best: number } | null): Days {
  let saved: unknown = null; try { saved = JSON.parse(raw ?? 'null') } catch { /* Broken storage starts again. */ }
  const days: Record<number, number> = {}
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) for (const [k, v] of Object.entries(saved)) if (real(Number(k)) && count(v)) days[Number(k)] = count(v)
  return last ? mark(days, last.day, last.best) : days
}
export const mark = (days: Days, day: number, best: number): Days => best > (days[day] ?? 0) && real(day) ? { ...days, [day]: best } : days
/** A month as a page of the calendar: weeks start on Monday and the holes before the first are null. */
export function page(month: number): (number | null)[] {
  const y = Math.floor(month / 100), m = month % 100, gap = (new Date(y, m - 1, 1).getDay() + 6) % 7, last = new Date(y, m, 0).getDate()
  return [...Array<null>(gap).fill(null), ...Array.from({ length: last }, (_, i) => month * 100 + i + 1)]
}
export const MONTHS = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'] as const
/** The months with something to see, from the first day you played to the one you are in. */
export function months(days: Days, today: number): number[] {
  const now = Math.floor(today / 100), first = Math.min(now, ...Object.keys(days).map(d => Math.floor(Number(d) / 100))), out: number[] = []
  for (let m = first; m <= now; m = m % 100 === 12 ? m + 89 : m + 1) out.push(m)
  return out
}
