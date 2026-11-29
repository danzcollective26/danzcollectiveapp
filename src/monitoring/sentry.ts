import * as Sentry from '@sentry/react'
import { scrubEvent, scrubText, shouldReport } from './privacy'

/**
 * Public client key of the Sentry project «danz-app» (EU region). A DSN only lets
 * the browser send error reports; it grants no read access (Sentry documents it as
 * safe to expose). VITE_SENTRY_DSN overrides it, and an empty value disables reporting.
 */
const DEFAULT_DSN = 'https://7e8707aed903052b16cf172221907913@o4512515879141376.ingest.de.sentry.io/4512515931177040'

declare const __DANZ_BUILD__: { env: string; sha: string; ref: string } | undefined

export let monitoringEnabled = false

/** Errors only, no session replay or feedback widgets, and every event scrubbed of personal data. */
export function initMonitoring() {
  const dsn = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_SENTRY_DSN ?? DEFAULT_DSN
  if (!dsn || typeof window === 'undefined' || !shouldReport(location.hostname, navigator.webdriver === true)) return
  const build = typeof __DANZ_BUILD__ === 'undefined' ? undefined : __DANZ_BUILD__
  Sentry.init({
    dsn,
    environment: build?.env === 'production' ? 'production' : build?.env ?? 'preview',
    release: build?.sha ? `danz-app@${build.sha}` : undefined,
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, urlQueryParams: false },
    // Errors only: tracing and replay would add weight to every phone for little gain today.
    ignoreErrors: ['ResizeObserver loop limit exceeded', 'ResizeObserver loop completed with undelivered notifications', /^AbortError/, 'NotAllowedError'],
    denyUrls: [/^chrome-extension:\/\//, /^moz-extension:\/\//, /^safari-web-extension:\/\//],
    beforeSend: event => scrubEvent(event),
    beforeBreadcrumb: crumb => {
      if (crumb.category === 'console' && crumb.level !== 'error') return null
      crumb.message = scrubText(crumb.message)
      return crumb
    },
  })
  monitoringEnabled = true
}

/** Send one error captured by React's root hooks or the lazy queue. */
export function report(error: unknown) {
  if (monitoringEnabled) Sentry.captureException(error)
}
