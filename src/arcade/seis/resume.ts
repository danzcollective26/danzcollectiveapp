import type { HouseRules, SeisState } from './engine.ts'

/** Mesa a medias guardada en este navegador: si se cierra o se recarga la app, se puede seguir. */
export const RESUME_KEY = 'danz-seis-resume-v1'
/** Partida con premio terminada que el servidor aún no ha confirmado: se reenvía hasta que conteste. */
export const PENDING_KEY = 'danz-seis-pending-v1'

export type SeisSaved = {
  v: 1
  at: number
  mode: string
  match: SeisState
  daily: string | null
  learning: boolean
  series: { scores: number[]; round: number; rule: keyof HouseRules | null } | null
  ticket: { id: string; actions: string[] } | null
}
export type SeisPending = { id: string; actions: string; at: number }

/** Una mesa normal se guarda 12 horas; una con premio, lo que deja el servidor (45 minutos). */
export const RESUME_MS = 12 * 3600_000
export const RANKED_MS = 44 * 60_000

const read = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const write = (key: string, value: string | null) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value) } catch { /* optional */ } }

export function saveTable(saved: Omit<SeisSaved, 'v' | 'at'>, now = Date.now()) {
  if (saved.match.phase === 'over') { write(RESUME_KEY, null); return }
  write(RESUME_KEY, JSON.stringify({ ...saved, v: 1, at: now }))
}
export function forgetTable() { write(RESUME_KEY, null) }
export function readTable(now = Date.now()): SeisSaved | null {
  try {
    const raw = JSON.parse(read(RESUME_KEY) ?? 'null') as SeisSaved | null
    if (!raw || raw.v !== 1 || !raw.match || !Array.isArray(raw.match.players) || raw.match.phase === 'over') return null
    if (now - raw.at > (raw.ticket ? RANKED_MS : RESUME_MS) || raw.at > now + 60_000) { write(RESUME_KEY, null); return null }
    return raw
  } catch { write(RESUME_KEY, null); return null }
}

export function savePending(item: SeisPending | null) { write(PENDING_KEY, item ? JSON.stringify(item) : null) }
export function readPending(): SeisPending | null {
  try {
    const raw = JSON.parse(read(PENDING_KEY) ?? 'null') as SeisPending | null
    return raw && typeof raw.id === 'string' && typeof raw.actions === 'string' ? raw : null
  } catch { return null }
}

/** Lo que el servidor contesta al validar, en palabras. */
export function prizeLine(won: boolean, points: number, reason: string) {
  if (!won) return 'El servidor ha revisado la partida: esta vez no hay puntos.'
  if (reason === 'week-limit') return 'Victoria validada. Ya llevas las 3 victorias con premio de esta semana: esta no suma puntos.'
  if (reason === 'year-limit') return 'Victoria validada. Has llegado al máximo de victorias con premio del año: esta no suma puntos.'
  return `Victoria validada por el servidor: +${points} DANZPOINTS.`
}
/** Errores del servidor que no se arreglan reintentando. */
export function finalError(code: string | undefined) { return code === '22023' || code === '55000' || code === '42501' }
export function savedLabel(saved: SeisSaved, now = Date.now()) {
  const minutes = Math.max(1, Math.round((now - saved.at) / 60_000))
  const when = minutes < 60 ? `hace ${minutes} min` : `hace ${Math.round(minutes / 60)} h`
  const what = saved.ticket ? 'con premio' : saved.daily ? 'del reto' : saved.mode === 'movil' ? 'de pasa el móvil' : saved.learning ? 'de Aprende' : 'contra la IA'
  return `Partida ${what} a medias · ${when}`
}
