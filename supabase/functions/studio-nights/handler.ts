/** Receives the gigs published in DANZ Studio. Contract v1, documented in README.md. */
export type StudioNight = { id: string; slug: string; title: string; starts_at: string; ends_at: string | null; venue: string | null; time_tbc: boolean }
type Services = { keyHash: () => Promise<string | null>; sync: (nights: StudioNight[]) => Promise<{ updated: number; hidden: number } | null> }

const MAX_BYTES = 256_000, MAX_NIGHTS = 500
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('')
}

/** Compares without leaking the position of the first difference. */
export function sameSecret(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export function nightSlug(title: string, startsAt: string, id: string): string {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(startsAt))
  const name = title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 38).replace(/^-+|-+$/g, '')
  return [name || 'noche', day, id.slice(0, 8)].join('-')
}

/** Copies only the public fields; anything else that arrives is ignored. One bad row rejects the list. */
export function readNights(value: unknown): StudioNight[] | null {
  if (!Array.isArray(value) || value.length > MAX_NIGHTS) return null
  const nights: StudioNight[] = [], ids = new Set<string>()
  for (const row of value) {
    if (!row || typeof row !== 'object') return null
    const { id, title, starts_at, ends_at, place, all_day } = row as Record<string, unknown>
    if (typeof id !== 'string' || !UUID.test(id) || ids.has(id)) return null
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) return null
    if (typeof starts_at !== 'string' || Number.isNaN(Date.parse(starts_at))) return null
    if (ends_at != null && (typeof ends_at !== 'string' || !(Date.parse(ends_at) >= Date.parse(starts_at)))) return null
    if (place != null && (typeof place !== 'string' || place.length > 120)) return null
    if (typeof all_day !== 'boolean') return null
    ids.add(id)
    nights.push({
      id, slug: nightSlug(title, starts_at, id), title: title.trim(), starts_at: new Date(starts_at).toISOString(),
      ends_at: typeof ends_at === 'string' ? new Date(ends_at).toISOString() : null,
      venue: typeof place === 'string' && place.trim() ? place.trim() : null, time_tbc: all_day,
    })
  }
  return nights
}

export function studioNightsHandler(services: Services) {
  return async (request: Request): Promise<Response> => {
    const reply = (status: number, body: object) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
    if (request.method !== 'POST') return reply(405, { code: 'method_denied' })
    const token = request.headers.get('x-studio-token') ?? ''
    if (!token || token.length > 200) return reply(403, { code: 'forbidden' })
    let expected: string | null = null
    try { expected = await services.keyHash() } catch { /* Answered below. */ }
    if (!expected) return reply(503, { code: 'not_configured' })
    if (!sameSecret(await sha256(token), expected)) return reply(403, { code: 'forbidden' })
    let nights: StudioNight[] | null = null
    try {
      const text = await request.text()
      if (text.length > MAX_BYTES) return reply(413, { code: 'too_large' })
      const body = JSON.parse(text)
      if (body?.version === 1) nights = readNights(body.nights)
    } catch { /* Answered below. */ }
    if (!nights) return reply(400, { code: 'invalid_request' })
    try {
      const result = await services.sync(nights)
      return result ? reply(200, { ok: true, ...result }) : reply(503, { code: 'unavailable' })
    } catch { return reply(503, { code: 'unavailable' }) }
  }
}
