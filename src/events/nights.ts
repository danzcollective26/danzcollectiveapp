import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'

/** One announced night on the public agenda (table public.danz_nights). */
export type Night = {
  slug: string
  title: string
  startsAt: Date
  endsAt: Date | null
  venue: string | null
  city: string | null
  address: string | null
  posterUrl: string | null
  ticketUrl: string | null
  lineup: { name: string; time: string | null }[]
  cancelled: boolean
  /** The day is known but the time is not: startsAt is only a placeholder at midday. */
  timeTbc: boolean
}
export type NightsResult = { status: 'ready'; upcoming: Night[]; past: Night[] } | { status: 'unavailable' }

const text = (value: unknown, max: number) => typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null
const https = (value: unknown) => { const v = text(value, 500); try { return v && new URL(v).protocol === 'https:' ? v : null } catch { return null } }

/** Validates one row; anything malformed is dropped instead of reaching the page. */
export function parseNight(row: unknown): Night | null {
  if (!row || typeof row !== 'object') return null
  const r = row as Record<string, unknown>
  const slug = text(r.slug, 60), title = text(r.title, 120), startsAt = new Date(String(r.starts_at ?? ''))
  if (!slug || !/^[a-z0-9-]{3,60}$/.test(slug) || !title || Number.isNaN(startsAt.getTime())) return null
  const ends = r.ends_at ? new Date(String(r.ends_at)) : null
  const lineup = Array.isArray(r.lineup) ? r.lineup.slice(0, 24).flatMap(item => {
    if (typeof item === 'string') { const name = text(item, 60); return name ? [{ name, time: null }] : [] }
    if (item && typeof item === 'object') { const name = text((item as Record<string, unknown>).name, 60); return name ? [{ name, time: text((item as Record<string, unknown>).time, 12) }] : [] }
    return []
  }) : []
  return {
    slug, title, startsAt, endsAt: ends && !Number.isNaN(ends.getTime()) ? ends : null,
    venue: text(r.venue, 120), city: text(r.city, 80), address: text(r.address, 200),
    posterUrl: https(r.poster_url), ticketUrl: https(r.ticket_url), lineup, cancelled: r.status === 'cancelled', timeTbc: r.time_tbc === true,
  }
}

/** A night is "upcoming" until it ends (or 8 h after it starts when no end time is set; without a known time, until the next morning). */
export function splitNights(nights: Night[], now = new Date()) {
  const over = (n: Night) => (n.timeTbc ? (n.endsAt ?? n.startsAt).getTime() + 18 * 3600_000 : (n.endsAt?.getTime() ?? n.startsAt.getTime() + 8 * 3600_000)) < now.getTime()
  const upcoming = nights.filter(n => !over(n)).sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
  const past = nights.filter(over).sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())
  return { upcoming, past }
}

export async function loadNights(client: SupabaseClient<Database> | null, signal?: AbortSignal): Promise<NightsResult> {
  if (!client) return { status: 'unavailable' }
  try {
    // Every column is public here; asking for all of them keeps the agenda working before and after a new column arrives.
    let query = client.from('danz_nights').select('*').in('status', ['published', 'cancelled']).order('starts_at', { ascending: false }).limit(200)
    if (signal) query = query.abortSignal(signal)
    const { data, error } = await query
    // Before the migration is applied the table does not exist: the agenda shows its empty state.
    if (error) return { status: 'unavailable' }
    return { status: 'ready', ...splitNights((data ?? []).map(parseNight).filter((n): n is Night => n !== null)) }
  } catch { return { status: 'unavailable' } }
}

const DAY = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
const TIME = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })
const MONTH = new Intl.DateTimeFormat('es-ES', { month: 'short' })
export const nightDay = (n: Night) => DAY.format(n.startsAt)
export const nightHours = (n: Night) => n.timeTbc ? 'Hora por confirmar' : n.endsAt ? `${TIME.format(n.startsAt)}–${TIME.format(n.endsAt)}` : TIME.format(n.startsAt)
export const nightBadge = (n: Night) => ({ month: MONTH.format(n.startsAt).replace('.', '').toUpperCase(), day: String(n.startsAt.getDate()).padStart(2, '0') })
export const nightPlace = (n: Night) => [n.venue, n.city].filter(Boolean).join(' · ')

const icsText = (value: string) => value.replace(/[\\;,]/g, m => `\\${m}`).replace(/\n/g, '\\n')
const icsDay = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(d).replace(/-/g, '')
const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
/** A calendar file so the night lands in the phone's calendar. */
export function nightCalendar(n: Night, url: string): string {
  const end = n.endsAt ?? new Date(n.startsAt.getTime() + 6 * 3600_000)
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DANZ Collective//Noches//ES', 'BEGIN:VEVENT', `UID:${n.slug}@danzcollective`, `DTSTAMP:${icsDate(new Date())}`,
    ...(n.timeTbc
      ? [`DTSTART;VALUE=DATE:${icsDay(n.startsAt)}`, `DTEND;VALUE=DATE:${icsDay(new Date((n.endsAt ?? n.startsAt).getTime() + 24 * 3600_000))}`]
      : [`DTSTART:${icsDate(n.startsAt)}`, `DTEND:${icsDate(end)}`]),
    `SUMMARY:${icsText(`DANZ · ${n.title}`)}`,
    ...(n.venue || n.address ? [`LOCATION:${icsText([n.venue, n.address, n.city].filter(Boolean).join(', '))}`] : []), `URL:${url}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
}

const GOING_KEY = 'danz-nights-going-v1'
/** "Me apunto" is a local reminder for now; it sends nothing to the server. */
export function readGoing(): string[] { try { const v = JSON.parse(localStorage.getItem(GOING_KEY) ?? '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 100) : [] } catch { return [] } }
export function saveGoing(slugs: string[]) { try { localStorage.setItem(GOING_KEY, JSON.stringify(slugs.slice(0, 100))) } catch { /* Reminder only. */ } }
