import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { nightCalendar, nightHours, parseNight, splitNights } from '../src/events/nights.ts'
import { nightSlug, readNights, sha256, studioNightsHandler, type StudioNight } from '../supabase/functions/studio-nights/handler.ts'

const A = 'aaaaaaaa-0000-4000-8000-000000000001', B = 'bbbbbbbb-0000-4000-8000-000000000002'
const gig = (over: Record<string, unknown> = {}) => ({ id: A, title: 'Bolo de León', starts_at: '2027-01-15T22:30:00Z', ends_at: null, place: 'Sala Sol', all_day: false, ...over })
const db = new PGlite()
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const sync = async (rows: unknown[]) => (await db.query<{ v: { updated: number; hidden: number } }>('select public.danz_sync_studio_nights($1::jsonb) v', [JSON.stringify(readNights(rows))])).rows[0].v
const night = async (slug: string) => (await db.query<Record<string, unknown>>('select * from public.danz_nights where slug=$1', [slug])).rows[0]

before(async () => {
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls; create schema danz_private;')
  await db.exec(read('supabase/migrations/20261202100000_danz_public_nights.sql'))
  await db.exec(read('supabase/migrations/20261225140000_danz_studio_nights.sql'))
})
after(async () => { await db.close() })

test('only public fields are copied and one bad row rejects the whole list', () => {
  const [row] = readNights([gig({ notes: 'Caché 300 €', created_by: B })])!
  assert.deepEqual(Object.keys(row).sort(), ['ends_at', 'id', 'slug', 'starts_at', 'time_tbc', 'title', 'venue'])
  assert.equal(row.slug, 'bolo-de-leon-2027-01-15-aaaaaaaa')
  assert.match(nightSlug('🔥'.repeat(40), '2027-01-15T22:30:00Z', A), /^noche-2027-01-15-aaaaaaaa$/)
  assert.ok(nightSlug('x'.repeat(120), '2027-01-15T22:30:00Z', A).length <= 60)
  for (const bad of [{ id: 'x' }, { title: ' ' }, { starts_at: 'mañana' }, { ends_at: '2020-01-01T00:00:00Z' }, { all_day: 'no' }]) assert.equal(readNights([gig(), gig({ id: B, ...bad })]), null)
  assert.equal(readNights([gig(), gig()]), null)
})

test('the endpoint needs the shared secret and contract version', async () => {
  const calls: StudioNight[][] = []
  const handler = studioNightsHandler({ keyHash: () => sha256('secreto'), sync: async rows => { calls.push(rows); return { updated: 1, hidden: 0 } } })
  const send = (body: unknown, token = 'secreto') => handler(new Request('https://example.com', { method: 'POST', headers: { 'x-studio-token': token }, body: JSON.stringify(body) }))
  assert.equal((await send({ version: 1, nights: [gig()] }, 'otro')).status, 403)
  assert.equal((await send({ version: 2, nights: [] })).status, 400)
  assert.equal((await send({ version: 1 })).status, 400)
  assert.equal(calls.length, 0)
  assert.equal((await send({ version: 1, nights: [gig()] })).status, 200)
  assert.equal(calls.length, 1)
  assert.equal((await studioNightsHandler({ keyHash: async () => null, sync: async () => null })(new Request('https://example.com', { method: 'POST', headers: { 'x-studio-token': 'secreto' } }))).status, 503)
})

test('publishing, changing and withdrawing a gig is mirrored without touching manual nights or extras', async () => {
  await db.exec("insert into public.danz_nights(slug,title,starts_at,status) values('a-mano','A mano',now(),'published')")
  const slug = 'bolo-de-leon-2027-01-15-aaaaaaaa'
  assert.deepEqual(await sync([gig()]), { updated: 1, hidden: 0 })
  assert.deepEqual(await sync([gig()]), { updated: 0, hidden: 0 })
  await db.query("update public.danz_nights set city='Madrid', ticket_url='https://tickets.example.com' where slug=$1", [slug])
  await sync([gig({ title: 'Bolo cambiado', starts_at: '2027-01-16T22:30:00Z', place: null })])
  const changed = await night(slug)
  assert.equal(changed.title, 'Bolo cambiado'); assert.equal(changed.venue, null); assert.equal(changed.city, 'Madrid'); assert.equal(changed.ticket_url, 'https://tickets.example.com')
  await db.query("update public.danz_nights set status='cancelled' where slug=$1", [slug])
  await sync([gig({ title: 'Bolo cambiado otra vez' })])
  assert.equal((await night(slug)).status, 'cancelled')
  assert.deepEqual(await sync([]), { updated: 0, hidden: 1 })
  assert.equal((await night(slug)).status, 'draft'); assert.equal((await night('a-mano')).status, 'published')
  await sync([gig()]); assert.equal((await night(slug)).status, 'published')
})

test('clients cannot sync nights or see the link table', async () => {
  for (const role of ['anon', 'authenticated']) {
    await db.exec(`set role ${role}`)
    try {
      await assert.rejects(db.query("select public.danz_sync_studio_nights('[]')"), /permission denied/)
      await assert.rejects(db.query('select * from danz_private.studio_nights'), /permission denied/)
      await assert.rejects(db.query('select public.danz_studio_nights_key()'), /permission denied/)
    } finally { await db.exec('reset role') }
  }
})

test('a night without a time says so and stays upcoming through the night', () => {
  const n = parseNight({ slug: 'sin-hora', title: 'Sin hora', starts_at: '2027-01-15T11:00:00Z', time_tbc: true, status: 'published' })!
  assert.equal(nightHours(n), 'Hora por confirmar')
  assert.equal(splitNights([n], new Date('2027-01-15T23:00:00Z')).upcoming.length, 1)
  assert.equal(splitNights([n], new Date('2027-01-16T06:00:00Z')).past.length, 1)
  assert.match(nightCalendar(n, 'https://example.com'), /DTSTART;VALUE=DATE:20270115\r\nDTEND;VALUE=DATE:20270116/)
})
