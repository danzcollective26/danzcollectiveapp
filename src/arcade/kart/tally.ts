import { sentryEnvironment } from '../../monitoring/sentry.ts'
import { refuses } from '../bafle/stats.ts'
import { lapsOf, raceOrder, recordKey, withCrew, type Race } from './engine.ts'

/**
 * v14 RECUENTO: where races start, end and are abandoned, counted without knowing whose they are. Same rules as
 * OPERACIÓN BAFLE: no account, no name, no cookie, nothing stored and no place; a random id per race, kept in memory.
 * Silent in local and tests, with «No rastrear» in the browser, or with CONTAR PARTIDAS off in AJUSTES.
 */
const URL_EU = 'https://eu.i.posthog.com/i/v0/e/'
/** Public key: it can only write events. */
const KEY = 'phc_D2pg3shmFQkpTgNPMGDaKmg69qfbbAVEfvFDTK2DSqhC'
export type KartWhat = 'empieza' | 'termina' | 'abandona'
type Facts = Record<string, string | number | boolean>
export interface KartTally { frame(seconds: number): void; mark(what: KartWhat, s: Race, more?: Facts): void }
const post = (body: string) => { try { void fetch(URL_EU, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {}) } catch { /* Counting never gets in the way of racing. */ } }

export function kartFacts(s: Race): Facts {
  const me = s.cars[0], order = raceOrder(s)
  return { modo: s.mode, circuito: recordKey(s), vueltas: lapsOf(s), vuelta: Math.min(lapsOf(s), me.laps+1), segundos: Math.round(s.elapsed/1000),
    ...(withCrew(s.mode) ? { puesto: order.findIndex(c => c.id === 0)+1 } : {}), boxes: me.stops, golpes: me.impacts, calado: me.launch === 'early', salida_perfecta: me.launch === 'perfect' }
}
export function createKartTally(facts: Facts, on: boolean, where = typeof location === 'undefined' ? '' : location.hostname, send = post): KartTally {
  const place = sentryEnvironment(where)
  if (!on || !place || typeof navigator === 'undefined' || refuses(navigator)) return { frame() {}, mark() {} }
  let id = '', frames = 0, seconds = 0, late = 0
  const fresh = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
  return {
    // A long gap is a phone that slept, not a slow one.
    frame(sec) { if (sec > 0 && sec < .5) { frames++; seconds += sec; if (sec > 1/40) late++ } },
    mark(what, s, more) {
      if (what === 'empieza') { id = fresh(); frames = 0; seconds = 0; late = 0 }
      if (!id) return
      send(JSON.stringify({ api_key: KEY, event: `kart_${what}`, distinct_id: id, properties: {
        ...facts, ...kartFacts(s), ...more, ...(seconds > 3 ? { fps: Math.round(frames/seconds), tirones: Math.round(late/frames*100) } : {}),
        entorno: place, $process_person_profile: false, $geoip_disable: true, $ip: '0.0.0.0',
      } }))
      if (what !== 'empieza') id = ''
    },
  }
}
