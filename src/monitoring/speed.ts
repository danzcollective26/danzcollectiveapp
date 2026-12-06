import { scrubUrl, sentryEnvironment } from './sentry'

/**
 * Real-user Core Web Vitals through Vercel Speed Insights. Off unless VITE_SPEED_INSIGHTS=true, because the
 * collection endpoint only exists once Speed Insights is enabled for the project in the Vercel dashboard.
 * Reported URLs drop query strings and fragments (event passes travel in the URL).
 */
export function startSpeedInsights() {
  const env = (import.meta as ImportMeta & { env: Record<string, string | undefined> }).env
  if (env.VITE_SPEED_INSIGHTS !== 'true' || typeof window === 'undefined') return
  if (sentryEnvironment(window.location.hostname) !== 'production') return
  import('@vercel/speed-insights').then(({ injectSpeedInsights }) => {
    injectSpeedInsights({
      framework: 'vite-react',
      route: window.location.pathname,
      beforeSend: event => ({ ...event, url: scrubUrl(event.url) ?? event.url }),
    })
  }).catch(() => { /* Optional metrics never affect the app. */ })
}
