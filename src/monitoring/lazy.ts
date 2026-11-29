import { shouldReport } from './privacy'

/**
 * Loads the Sentry SDK only on real deployments and only after the app has painted,
 * so phones download nothing extra up front. Errors React reports before the SDK is
 * ready wait in a short queue and are sent once it loads.
 */
type Module = typeof import('./sentry')
let loaded: Module | null = null
const queue: unknown[] = []

export function startMonitoring() {
  if (typeof window === 'undefined' || !shouldReport(location.hostname, navigator.webdriver === true)) return
  const load = () => import('./sentry').then(module => {
    module.initMonitoring(); loaded = module
    for (const error of queue.splice(0)) module.report(error)
  }).catch(() => { /* reporting is optional */ })
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback
  if (idle) idle(load, { timeout: 4000 }); else window.setTimeout(load, 1500)
}

function forward(error: unknown) {
  if (loaded) loaded.report(error)
  else if (queue.length < 10) queue.push(error)
}

/** React 19 root hooks: keep React's default console output and forward the error. */
export const rootErrorHandlers = {
  onUncaughtError: (error: unknown) => { console.error(error); forward(error) },
  onCaughtError: (error: unknown) => { console.error(error); forward(error) },
  onRecoverableError: (error: unknown) => { console.warn(error); forward(error) },
}
