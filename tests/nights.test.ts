import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { nightCalendar, parseNight, splitNights } from '../src/events/nights.ts'

const row = (over: Record<string, unknown> = {}) => ({ slug: 'after-diciembre', title: 'After de diciembre', starts_at: '2026-12-20T23:30:00Z', ends_at: '2026-12-21T06:00:00Z', venue: 'Sala', city: 'Madrid', poster_url: 'https://example.com/cartel.webp', ticket_url: 'https://tickets.example.com/x', lineup: [{ name: 'Chicharro (ES)', time: '01:30' }, 'TonyDawgs'], status: 'published', ...over })

test('nights from the database are validated before they reach the page', () => {
  const night = parseNight(row())!
  assert.equal(night.slug, 'after-diciembre'); assert.equal(night.lineup.length, 2); assert.deepEqual(night.lineup[1], { name: 'TonyDawgs', time: null })
  assert.equal(parseNight(row({ slug: 'Bad Slug!' })), null)
  assert.equal(parseNight(row({ title: '  ' })), null)
  assert.equal(parseNight(row({ starts_at: 'not a date' })), null)
  // Only https links are kept (no javascript: or http:).
  assert.equal(parseNight(row({ ticket_url: 'javascript:alert(1)' }))!.ticketUrl, null)
  assert.equal(parseNight(row({ poster_url: 'http://example.com/x.jpg' }))!.posterUrl, null)
  assert.equal(parseNight(row({ status: 'cancelled' }))!.cancelled, true)
})

test('a night stays upcoming until it ends; upcoming soonest first, past newest first', () => {
  const nights = ['2026-12-01T22:00:00Z', '2026-12-20T23:30:00Z', '2026-11-10T22:00:00Z'].map((startsAt, i) => parseNight(row({ slug: `noche-${i}`, starts_at: startsAt, ends_at: null }))!)
  const { upcoming, past } = splitNights(nights, new Date('2026-12-02T03:00:00Z'))
  assert.deepEqual(upcoming.map(n => n.slug), ['noche-0', 'noche-1'])
  assert.deepEqual(past.map(n => n.slug), ['noche-2'])
})

test('the calendar file escapes text and carries the night times', () => {
  const ics = nightCalendar(parseNight(row({ title: 'Fiesta; con, comas' }))!, 'https://danzcollectiveapp.vercel.app/?seccion=danzers&noche=after-diciembre')
  assert.match(ics, /DTSTART:20261220T233000Z/); assert.match(ics, /DTEND:20261221T060000Z/)
  assert.match(ics, /SUMMARY:DANZ · Fiesta\\; con\\, comas/)
})

test('the public nights table is read-only for clients and hides drafts', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261202100000_danz_public_nights.sql', import.meta.url), 'utf8')
  assert.match(sql, /enable row level security/)
  assert.match(sql, /for select to anon, authenticated\s+using \(status in \('published', 'cancelled'\)\)/)
  assert.doesNotMatch(sql, /for (insert|update|delete|all)/i)
  assert.match(sql, /grant select on table public\.danz_nights to anon, authenticated/)
})
