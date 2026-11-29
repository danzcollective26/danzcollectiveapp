/** Pure scrubbers for error reports: no personal data and no auth tokens leave the device. */

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi
const LONG_TOKEN = /\b[A-Za-z0-9_-]{32,}\b/g
const JWT = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g

/** Drop query string and hash: magic links and OAuth callbacks carry tokens there. */
export function stripUrl(url: string | undefined) {
  if (!url) return url
  const cut = url.search(/[?#]/)
  return cut === -1 ? url : url.slice(0, cut)
}

/** Mask emails, JWTs and long opaque tokens inside free text such as error messages. */
export function scrubText(text: string | undefined) {
  if (!text) return text
  return text.replace(JWT, '[token]').replace(EMAIL, '[email]').replace(LONG_TOKEN, '[token]')
}

/** Only real deployments report: production and Vercel previews, never local runs, tests or bots. */
export function shouldReport(hostname: string, webdriver: boolean) {
  if (webdriver) return false
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.local')) return false
  return hostname.endsWith('.vercel.app') || hostname.endsWith('danzcollective.com')
}

type Crumb = { message?: string; data?: Record<string, unknown> }
type ScrubbableEvent = {
  user?: unknown
  request?: { url?: string; query_string?: unknown; cookies?: unknown; headers?: unknown }
  message?: string
  exception?: { values?: { value?: string }[] }
  breadcrumbs?: Crumb[]
}

/** Remove identity, cookies, headers, query strings and tokens from an event before it is sent. */
export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  delete event.user
  if (event.request) {
    event.request.url = stripUrl(event.request.url)
    delete event.request.query_string
    delete event.request.cookies
    delete event.request.headers
  }
  event.message = scrubText(event.message)
  for (const value of event.exception?.values ?? []) value.value = scrubText(value.value)
  for (const crumb of event.breadcrumbs ?? []) {
    crumb.message = scrubText(crumb.message)
    if (crumb.data) for (const key of ['url', 'from', 'to']) if (typeof crumb.data[key] === 'string') crumb.data[key] = stripUrl(crumb.data[key] as string)
  }
  return event
}
