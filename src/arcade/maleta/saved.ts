import { tightAt, twistOf, type Game, type Piece } from './engine.ts'

/**
 * The games in progress, one per mode and in LA GIRA and LA BOLA one per gig or level, so nothing is lost when the phone rings, the page is reloaded or you go out for a moment. Only what moves is
 * written: the gig, the level or the obstacles are taken again from the code. A change of rules raises `RULES` and old games are not opened.
 */
export const SAVED = 'danz-maleta-seguir-v1', RULES = 2
export type Slot = { rules: number; gig: number; /** AAAAMMDD of LA DE HOY. */ day: number | null; game: Record<string, unknown>; /** The record there was to beat when it began. */ bar?: number; /** When it was left; 0 once you have finished another one: it is still on the map, but the menu does not offer it. */ at?: number }
const PLAIN = ['time', 'score', 'combo', 'comboAt', 'handX', 'cooldown', 'drops', 'merges', 'best', 'shake', 'shaking', 'ids', 'danger', 'chain', 'thrown', 'doubles', 'idle', 'twistAt', 'current', 'next', 'seed'] as const
const round = (_: string, v: unknown) => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v
export type Slots = Partial<Record<string, Slot>>
const isSlot = (s: unknown): s is Slot => { const v = s as Slot; return Boolean(v) && typeof v === 'object' && Number.isInteger(v.gig) && v.gig >= 0 && (v.day === null || Number.isInteger(v.day)) && Boolean(v.game) && typeof v.game === 'object' }
export const parseSlots = (raw: string | null): Slots => { try { const v: unknown = JSON.parse(raw ?? 'null'); return v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, s]) => isSlot(s))) : {} } catch { return {} } }
/** Every gig and every level keeps its own: looking at another one does not throw away the first. */
export const slotKey = (mode: string, gig: number) => mode === 'gira' || mode === 'bola' ? `${mode}:${gig}` : mode
const MOST = 8, modeOf = (key: string) => key.split(':')[0]
/** Keeps `slot`, or forgets that game when it is null because it is over. Only the last few gigs and levels are kept. */
export function putSlot(slots: Slots, mode: string, gig: number, slot: Slot | null, now = Date.now()): Slots {
  const key = slotKey(mode, gig), rest = Object.entries(slots).filter(([k]) => k !== key) as [string, Slot][]
  if (!slot) return Object.fromEntries(rest.map(([k, s]) => [k, modeOf(k) === mode ? { ...s, at: 0 } : s]))
  // LIBRE, the obstacles, LA DE HOY and a dare always have their place: only gigs and levels push each other out.
  const all = [[key, { ...slot, at: now }] as [string, Slot], ...rest.sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0))], many = (k: string) => k.includes(':'), few = all.filter(([k]) => many(k)).slice(0, MOST)
  return Object.fromEntries(all.filter(o => !many(o[0]) || few.includes(o)))
}
/** The one the menu offers: the last you left in that mode. */
export const lastSlot = (slots: Slots, mode: string): Slot | undefined => (Object.entries(slots) as [string, Slot][]).filter(([k, s]) => modeOf(k) === mode && (s.at ?? 1) > 0).sort((a, b) => (b[1].at ?? 0) - (a[1].at ?? 0))[0]?.[1]
export const writeSlots = (slots: Slots) => JSON.stringify(slots, round)
/** Only a game that has started and is not over is worth keeping. */
export function pack(g: Game, gig: number, day: number | null): Slot | null {
  if (g.phase !== 'playing' || !g.drops) return null
  return { rules: RULES, gig, day, game: { ...Object.fromEntries(PLAIN.map(k => [k, g[k]])), made: g.made, kinds: [g.currentKind, g.nextKind], pieces: g.pieces, inside: g.shots?.inside, size: g.shots?.size, row: g.shots?.row, golds: g.shots?.golds, course: g.twist ? g.course.indexOf(g.twist) : -1, n: g.chainOf } }
}
const NUMBERS = ['id', 'level', 'x', 'y', 'vx', 'vy', 'a', 'w', 'age', 'over', 'squash', 'from'] as const
const isPiece = (p: unknown): p is Piece => Boolean(p) && typeof p === 'object' && NUMBERS.every(k => Number.isFinite((p as Record<string, unknown>)[k])) && ['plain', 'junk', 'glass'].includes((p as Piece).kind) && Number.isInteger((p as Piece).level) && (p as Piece).level >= 0 && (p as Piece).level <= 6
/** Puts what was saved into `fresh`, a new game of the same gig, level or mode. Null when it does not fit: then there is nothing to go on with. */
export function unpack(slot: Slot | undefined, fresh: Game): Game | null {
  const s = slot?.game; if (!s || slot.rules !== RULES || !Array.isArray(s.pieces) || s.pieces.length > 400 || !s.pieces.every(isPiece)) return null
  if (!PLAIN.every(k => Number.isFinite(s[k])) || !Array.isArray(s.made) || s.made.length !== fresh.made.length || !s.made.every(Number.isInteger)) return null
  if (fresh.rules && s.seed !== fresh.seed || fresh.shots && !(Array.isArray(s.inside) && s.inside.every(Number.isInteger) && Number.isFinite(s.size))) return null
  // A gig or a level that now gives fewer pieces starts again.
  if (Number(s.drops) > (fresh.rules?.pieces ?? fresh.shots?.queue.length ?? Infinity)) return null
  // What you hold and what comes next must exist: LA BOLA takes both from its queue.
  if (![s.current, s.next].every(n => Number.isInteger(n) && Number(n) >= 0 && Number(n) <= 6) || s.kinds !== undefined && !(Array.isArray(s.kinds) && s.kinds.every(k => ['plain', 'junk', 'glass'].includes(k as string)))) return null
  const g = Object.assign(fresh, Object.fromEntries(PLAIN.map(k => [k, s[k]])), { made: [...s.made], pieces: s.pieces.map(p => ({ ...p })) }) as Game, kinds = s.kinds as Game['currentKind'][]
  if (Array.isArray(kinds) && kinds.length === 2) [g.currentKind, g.nextKind] = kinds
  g.chainOf = Number(s.n) || 0
  if (!g.rules && !g.shots && !g.course.length) g.pad = (g.mods?.pad ?? 0) + tightAt(g.drops)
  if (g.shots) { g.shots.inside = [...s.inside as number[]]; g.shots.size = Number(s.size); g.shots.row = Number(s.row) || 0; g.shots.golds = Number(s.golds) || 0 } else if (g.course.length) g.twist = g.course[Number(s.course)] ?? g.course[0]; else if (g.mods?.turns) g.twist = twistOf(g)
  return g
}
