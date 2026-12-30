import type { Game, Piece } from './engine.ts'

/**
 * The game in progress, one per mode, so nothing is lost when the phone rings, the page is reloaded or you go out for a moment. Only what moves is
 * written: the gig, the level or the obstacles are taken again from the code. A change of rules raises `RULES` and old games are not opened.
 */
export const SAVED = 'danz-maleta-seguir-v1', RULES = 1
export type Slot = { rules: number; gig: number; /** AAAAMMDD of LA DE HOY. */ day: number | null; game: Record<string, unknown> }
const PLAIN = ['time', 'score', 'combo', 'comboAt', 'handX', 'cooldown', 'drops', 'merges', 'best', 'shake', 'shaking', 'ids', 'danger', 'chain', 'thrown', 'doubles', 'idle', 'twistAt', 'current', 'next', 'seed'] as const
const round = (_: string, v: unknown) => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v
export type Slots = Partial<Record<string, Slot>>
export const parseSlots = (raw: string | null): Slots => { try { const v: unknown = JSON.parse(raw ?? 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? v as Slots : {} } catch { return {} } }
export const writeSlots = (slots: Slots) => JSON.stringify(slots, round)
/** Only a game that has started and is not over is worth keeping. */
export function pack(g: Game, gig: number, day: number | null): Slot | null {
  if (g.phase !== 'playing' || !g.drops) return null
  return { rules: RULES, gig, day, game: { ...Object.fromEntries(PLAIN.map(k => [k, g[k]])), made: g.made, kinds: [g.currentKind, g.nextKind], pieces: g.pieces, inside: g.shots?.inside, size: g.shots?.size, course: g.twist ? g.course.indexOf(g.twist) : -1 } }
}
const NUMBERS = ['id', 'level', 'x', 'y', 'vx', 'vy', 'a', 'w', 'age', 'over', 'squash', 'from'] as const
const isPiece = (p: unknown): p is Piece => Boolean(p) && typeof p === 'object' && NUMBERS.every(k => Number.isFinite((p as Record<string, unknown>)[k])) && ['plain', 'junk', 'glass'].includes((p as Piece).kind) && Number.isInteger((p as Piece).level) && (p as Piece).level >= 0 && (p as Piece).level <= 6
/** Puts what was saved into `fresh`, a new game of the same gig, level or mode. Null when it does not fit: then there is nothing to go on with. */
export function unpack(slot: Slot | undefined, fresh: Game): Game | null {
  const s = slot?.game; if (!s || slot.rules !== RULES || !Array.isArray(s.pieces) || s.pieces.length > 400 || !s.pieces.every(isPiece)) return null
  if (!PLAIN.every(k => Number.isFinite(s[k])) || !Array.isArray(s.made) || s.made.length !== fresh.made.length || !s.made.every(Number.isInteger)) return null
  if (fresh.rules && s.seed !== fresh.seed || fresh.shots && !(Array.isArray(s.inside) && s.inside.every(Number.isInteger) && Number.isFinite(s.size))) return null
  const g = Object.assign(fresh, Object.fromEntries(PLAIN.map(k => [k, s[k]])), { made: [...s.made], pieces: s.pieces.map(p => ({ ...p })) }) as Game, kinds = s.kinds as Game['currentKind'][]
  if (Array.isArray(kinds) && kinds.length === 2) [g.currentKind, g.nextKind] = kinds
  if (g.shots) { g.shots.inside = [...s.inside as number[]]; g.shots.size = Number(s.size) } else if (g.course.length) g.twist = g.course[Number(s.course)] ?? g.course[0]
  return g
}
