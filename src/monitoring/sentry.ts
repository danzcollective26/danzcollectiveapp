/**
 * Error monitoring with Sentry, loaded after the page is interactive so it never delays the first paint.
 *
 * Privacy rules (AGENTS.md): no session replay, no user data collection, and URLs are reduced to the path plus the
 * harmless `seccion` and `juego` parameters, because event passes and auth callbacks travel in the URL.
 * Without VITE_SENTRY_DSN (local, tests, forks) nothing is loaded at all.
 */
const SAFE_PARAMS = ['seccion', 'juego']

export function scrubUrl(raw: string | undefined): string | undefined {
  if (!raw) return raw
  try {
    const url = new URL(raw, 'https://danz.invalid')
    const kept = new URLSearchParams()
    for (const key of SAFE_PARAMS) { const value = url.searchParams.get(key); if (value) kept.set(key, value) }
    const query = kept.toString()
    const origin = url.origin === 'https://danz.invalid' ? '' : url.origin
    return `${origin}${url.pathname}${query ? `?${query}` : ''}`
  } catch {
    return raw.split(/[?#]/)[0]
  }
}

type Breadcrumb = { data?: Record<string, unknown> }
type ScrubbableEvent = { request?: { url?: string; query_string?: unknown; cookies?: unknown; headers?: Record<string, string> }; breadcrumbs?: Breadcrumb[]; user?: unknown }

/** Removes anything that could identify a person or carry a pass code before an event leaves the browser. */
export function scrubEvent<T extends ScrubbableEvent>(event: T): T {
  if (event.request) {
    event.request.url = scrubUrl(event.request.url)
    delete event.request.query_string
    delete event.request.cookies
    if (event.request.headers) delete event.request.headers.Referer
  }
  delete event.user
  for (const crumb of event.breadcrumbs ?? []) {
    if (!crumb.data) continue
    for (const key of ['url', 'from', 'to']) if (typeof crumb.data[key] === 'string') crumb.data[key] = scrubUrl(crumb.data[key] as string)
  }
  return event
}

export function sentryEnvironment(hostname: string): string | null {
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.localhost')) return null
  if (hostname === 'danzcollectiveapp.vercel.app' || hostname.endsWith('danzcollective.com')) return 'production'
  if (hostname.endsWith('.vercel.app')) return 'preview'
  return null
}

export function startMonitoring() {
  const env = (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env
  const dsn = env.VITE_SENTRY_DSN
  const environment = typeof window === 'undefined' ? null : sentryEnvironment(window.location.hostname)
  if (!dsn || !environment) return
  // Errors thrown before Sentry finishes loading are kept and sent once it is ready.
  const early: unknown[] = []
  const onError = (event: ErrorEvent) => { early.push(event.error ?? event.message) }
  const onRejection = (event: PromiseRejectionEvent) => { early.push(event.reason) }
  window.addEventListener('error', onError)
  window.addEventListener('unhandledrejection', onRejection)
  const load = () => {
    import('@sentry/react').then(Sentry => {
      Sentry.init({
        dsn,
        environment,
        release: env.VITE_RELEASE,
        // SDK 11: collect no user fields, cookies, headers, bodies or query strings.
        dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
        tracesSampleRate: 0,
        beforeSend: event => scrubEvent(event),
        beforeBreadcrumb: crumb => { if (crumb.data) scrubEvent({ breadcrumbs: [crumb] }); return crumb },
        ignoreErrors: ['ResizeObserver loop limit exceeded', 'ResizeObserver loop completed with undelivered notifications'],
      })
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
      for (const error of early.splice(0)) Sentry.captureException(error)
    }).catch(() => { /* Monitoring is optional: a failed load never affects the app. */ })
  }
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, options?: { timeout: number }) => number }).requestIdleCallback
  if (document.readyState === 'complete') { if (idle) idle(load, { timeout: 4000 }); else setTimeout(load, 1500) }
  else window.addEventListener('load', () => { if (idle) idle(load, { timeout: 4000 }); else setTimeout(load, 1500) }, { once: true })
}
