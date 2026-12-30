import type { Level } from './levels.ts'

/**
 * PÍCALE: a level, the way it was dealt, the time and the shadow of whoever sends it, all inside the link.
 * No server and no account: nothing leaves the phone except the address the player decides to share, and
 * it carries no name. Letters and digits only, so no chat app mistakes part of it for formatting.
 */
export type Challenge = { level: number; round: 0 | 1; seed: number; time: number; /** x, y ten times a second, like the shadows kept at home. */ path: number[] }

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
/** 2: since the cylinders no longer depend on the pace of whoever plays. Links from before still open, with their time and shadow. */
const VERSION = '2', RATE = 4, GRID = 4, REACH = 30, JUMP = DIGITS[61], LONGEST = 120 * RATE
/** Changes when the level is rebuilt: an old shadow would walk through the walls. */
export function levelMark(l: Level) {
  let h = 2166136261
  for (const c of JSON.stringify([l.floors, l.ladders, l.bouncers, l.movers, l.doors, l.start, l.goal, ...(l.duel ? [l.duel] : [])])) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return ((h >>> 0) % 46656).toString(36)
}

/** Four points a second on a coarse grid, each one as the step from the last: two letters a point. */
export function packPath(path: number[]): string {
  const n = Math.floor(path.length / 2); let out = '', px = 0, py = 0
  const wide = (v: number) => DIGITS[Math.floor(v / 62)] + DIGITS[v % 62]
  for (let k = 0; k < LONGEST && k * 10 / RATE <= n - 1; k++) {
    // Going through a door is a cut, not a flight across the board.
    const at = k * 10 / RATE, i = Math.floor(at), j = Math.min(n - 1, i + 1), u = Math.hypot(path[j * 2] - path[i * 2], path[j * 2 + 1] - path[i * 2 + 1]) > 80 ? 0 : at - i
    const x = Math.max(0, Math.round((path[i * 2] * (1 - u) + path[j * 2] * u) / GRID)), y = Math.max(0, Math.round((path[i * 2 + 1] * (1 - u) + path[j * 2 + 1] * u) / GRID))
    out += k && Math.abs(x - px) <= REACH && Math.abs(y - py) <= REACH ? DIGITS[x - px + REACH] + DIGITS[y - py + REACH] : JUMP + wide(x) + wide(y)
    px = x; py = y
  }
  return out
}
export function unpackPath(text: string): number[] {
  const points: [number, number, boolean][] = []; let x = 0, y = 0
  for (let i = 0; i < text.length && points.length < LONGEST;) {
    const far = text[i] === JUMP, chunk = text.slice(far ? i + 1 : i, i + (far ? 5 : 2)), v = [...chunk].map(c => DIGITS.indexOf(c))
    if (chunk.length < (far ? 4 : 2) || v.includes(-1)) return []
    if (far) { x = v[0] * 62 + v[1]; y = v[2] * 62 + v[3] } else { x += v[0] - REACH; y += v[1] - REACH }
    if (x < 0 || y < 0 || x > 100 || y > 160) return []
    points.push([x * GRID, y * GRID, far]); i += far ? 5 : 2
  }
  const out: number[] = []
  for (let k = 0; points.length && k * RATE / 10 <= points.length - 1; k++) {
    const at = k * RATE / 10, i = Math.floor(at), a = points[i], b = points[i + 1] ?? a, u = b[2] ? 0 : at - i
    out.push(Math.round(a[0] + (b[0] - a[0]) * u), Math.round(a[1] + (b[1] - a[1]) * u))
  }
  return out
}

export const packChallenge = (c: Challenge, route: Level[]) => [VERSION, c.level + 1, c.round, (c.seed >>> 0).toString(36), Math.round(c.time * 100).toString(36), levelMark(route[c.level]), packPath(c.path)].join('-')
/** Whatever came in the address, checked piece by piece. Null when it is not a challenge. */
export function unpackChallenge(raw: string | null, route: Level[]): Challenge | null {
  const m = /^[12]-(\d{1,2})-([01])-([0-9a-z]{1,7})-([0-9a-z]{1,4})-([0-9a-z]{1,4})-([0-9A-Za-z]{0,2600})$/.exec(raw ?? '')
  if (!m) return null
  const level = Number(m[1]) - 1, seed = parseInt(m[3], 36), time = parseInt(m[4], 36) / 100
  if (!route[level] || seed > 0xffffffff || time < 1 || time > 900) return null
  return { level, round: m[2] === '1' ? 1 : 0, seed, time, path: levelMark(route[level]) === m[5] ? unpackPath(m[6]) : [] }
}

const PARAM = 'pique'
export const challengeLink = (code: string, origin: string) => `${origin}/?seccion=arcade&juego=witzmi&${PARAM}=${code}`
export const challengeFromAddress = (route: Level[]) => { try { return unpackChallenge(new URLSearchParams(window.location.search).get(PARAM), route) } catch { return null } }
/** Once read, the address forgets it: coming back to the game must not start it again. */
export function forgetChallenge() {
  try { const url = new URL(window.location.href); if (!url.searchParams.has(PARAM)) return; url.searchParams.delete(PARAM); window.history.replaceState(window.history.state, '', url) } catch { /* the address stays as it was */ }
}
/** Straight from the tap: browsers only open the share sheet right after one. */
export async function shareChallenge(text: string, url: string): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  if (navigator.share) try { await navigator.share({ text, url }); return 'shared' } catch (e) { if ((e as Error)?.name === 'AbortError') return 'cancelled' }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copied' } catch { return 'failed' }
}
