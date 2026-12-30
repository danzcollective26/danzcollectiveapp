import { sentryEnvironment } from '../../monitoring/sentry.ts'
import type { Game } from './engine.ts'

/**
 * Where each game ends, counted without knowing whose it is.
 *
 * Nothing about the person: no account, no name, no cookie, nothing stored on the device and no place. The only
 * identifier is a random one per game, kept in memory, so two games of the same person cannot be put together.
 * Silent in local and tests, with «No rastrear» in the browser, or when it is turned off in the menu.
 */
const URL_EU = 'https://eu.i.posthog.com/i/v0/e/'
/** Public key: it can only write events. */
const KEY = 'phc_D2pg3shmFQkpTgNPMGDaKmg69qfbbAVEfvFDTK2DSqhC'

export type What = 'empieza' | 'cae' | 'gana' | 'sale' | 'vuelve'
type Facts = Record<string, string | number | boolean>
export interface Tally { /** One picture drawn, in seconds: how smoothly it runs. */ frame(seconds: number): void; mark(what: What, g: Game, more?: Facts): void }

/** How far, in tens of the way to the boss, or the boss itself. */
export const reached = (g: Pick<Game, 'boss' | 'hero' | 'level'>) => g.boss ? 'jefe' : `${Math.min(90, Math.max(0, Math.floor(g.hero.x / g.level.boss.from * 10) * 10))} %`

const post = (body: string) => { try { void fetch(URL_EU, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {}) } catch { /* Counting never gets in the way of playing. */ } }

export function refuses(n: { doNotTrack?: string | null; globalPrivacyControl?: boolean }) { return n.doNotTrack === '1' || n.globalPrivacyControl === true }

export function createTally(facts: Facts, on: boolean, where = typeof location === 'undefined' ? '' : location.hostname, send = post): Tally {
  const place = sentryEnvironment(where)
  if (!on || !place || refuses(navigator)) return { frame() {}, mark() {} }
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
  let frames = 0, seconds = 0, late = 0
  return {
    // A long gap is a phone that slept, not a slow one.
    frame(s) { if (s > 0 && s < .5) { frames++; seconds += s; if (s > 1 / 40) late++ } },
    mark(what, g, more) {
      send(JSON.stringify({ api_key: KEY, event: `bafle_${what}`, distinct_id: id, properties: {
        ...facts, ...more, mision: g.level.id, punto: reached(g), segundos: Math.round(g.time), puntos: g.score, vidas: Math.max(0, g.hero.hearts), ...(seconds > 3 ? { fps: Math.round(frames / seconds), /** Of every hundred pictures, how many came late. */ tirones: Math.round(late / frames * 100) } : {}),
        entorno: place, $process_person_profile: false, $geoip_disable: true, $ip: '0.0.0.0',
      } }))
    },
  }
}
