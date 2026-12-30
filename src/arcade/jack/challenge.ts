import { MODS, type Mod } from './engine.ts'

/** PICAR A UN COLEGA: the same night and the mark to beat, all inside the link. No server, no account and no name. */
export type Challenge = { seed: number; score: number; mod: Mod | null }
export const packChallenge = (c: Challenge) => ['j1', c.seed.toString(36), MODS.findIndex(m => m.id === c.mod) + 1, c.score.toString(36)].join('-')
export function unpackChallenge(raw: string | null): Challenge | null {
  const m = /^j1-([0-9a-z]{1,6})-([0-6])-([0-9a-z]{1,6})$/.exec(raw ?? ''); if (!m) return null
  const seed = parseInt(m[1], 36), score = parseInt(m[3], 36)
  return seed > 0 && seed < 2147483647 && score > 0 && score <= 5e7 ? { seed, score, mod: MODS[Number(m[2]) - 1]?.id ?? null } : null
}
const PARAM = 'pique'
export const challengeLink = (c: Challenge, origin: string) => `${origin}/?seccion=arcade&juego=jack&${PARAM}=${packChallenge(c)}`
export const challengeFromAddress = (): Challenge | null => { try { const q = new URLSearchParams(window.location.search); return q.get('juego') === 'jack' ? unpackChallenge(q.get(PARAM)) : null } catch { return null } }
