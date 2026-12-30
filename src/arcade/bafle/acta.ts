import { LEVELS, type Level } from './level.ts'

/**
 * PASAR EL ACTA: a mission, how it was dealt and the points of whoever sends it, inside the link.
 * No server and no account: nothing leaves the phone but the address the player decides to share, and it has no name.
 */
export type Acta = { level: Level; seed: number; score: number }
const PARAM = 'acta'
/** Changes when the mission does: beating an old one would mean nothing. */
const mark = (l: Level) => { let h = 2166136261; for (const c of JSON.stringify([l.id, l.length, l.spawns, l.ambushes, l.boss.hp])) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 46656).toString(36) }
export const packActa = (a: Acta) => ['1', LEVELS.findIndex(l => l.id === a.level.id) + 1, a.seed.toString(36), a.score.toString(36), mark(a.level)].join('-')
/** Whatever came in the address, checked piece by piece. Null when it is not a challenge, or it is of a mission that has changed. */
export function unpackActa(raw: string | null): Acta | null {
  const m = /^1-([1-9])-([0-9a-z]{1,7})-([0-9a-z]{1,6})-([0-9a-z]{1,4})$/.exec(raw ?? ''); if (!m) return null
  const level = LEVELS[Number(m[1]) - 1], seed = parseInt(m[2], 36), score = parseInt(m[3], 36)
  return level && mark(level) === m[4] && seed < 1e9 && score > 0 && score <= 5_000_000 ? { level, seed, score } : null
}
export const actaLink = (a: Acta, origin: string) => `${origin}/?seccion=arcade&juego=operacion-bafle&${PARAM}=${packActa(a)}`
export const actaFromAddress = () => { try { return unpackActa(new URLSearchParams(window.location.search).get(PARAM)) } catch { return null } }
/** Once read, the address forgets it. */
export function forgetActa() { try { const url = new URL(window.location.href); if (!url.searchParams.has(PARAM)) return; url.searchParams.delete(PARAM); window.history.replaceState(window.history.state, '', url) } catch { /* It stays as it was. */ } }
