import { DAY_RULES, DEFENSES, MAPS, WAVES, clearedWaves, nightOfDay, type DayRule, type DefenseType, type DropDifficulty, type DropState } from './engine.ts'

/**
 * PICAR A UN COLEGA: the room, the rule, the mark to beat and the bill it was done with, all inside the link.
 * No server and no account: nothing leaves the phone except the address the player decides to share, and it carries no name.
 */
export type DropDare = { room: DropDifficulty; rule: DayRule | null; kind: 'won' | 'lost' | 'after'
  /** People left when the night was saved; waves dealt with when it was not, or in AFTER HOURS. */ main: number
  /** Breaks a tie: seconds the night took, or people stopped. */ tie: number
  /** Defenses standing at the end, as many of each as there were. */ bill: Partial<Record<DefenseType, number>> }

const ROOMS: DropDifficulty[] = ['tranquila', 'normal', 'azotea', 'lleno', 'parking'], RULES: DayRule[] = ['singraves', 'aoscuras', 'rebajas', 'hippies', 'corriendo', 'fiesta', 'resaca']
const TYPES: DefenseType[] = ['altavoz', 'luz', 'barrera', 'laser', 'taquilla'], KINDS = 'wla'

/** The mark of a finished night, or nothing worth sending. */
export function markOf(s: DropState): DropDare | null {
  if (s.phase !== 'won' && s.phase !== 'lost') return null
  const kind = s.after ? 'after' : s.phase, waves = clearedWaves(s), bill: DropDare['bill'] = {}
  if (kind !== 'won' && waves < 1) return null
  for (const d of s.defenses) bill[d.type] = (bill[d.type] ?? 0) + 1
  return { room: s.difficulty, rule: s.day?.rule ?? null, kind, main: kind === 'won' ? s.lives : waves, tie: kind === 'won' ? Math.max(1, Math.round(s.elapsed / 1000)) : s.kills, bill }
}
const RANK = { lost: 0, won: 1, after: 2 }
/** Above zero when `mine` beats `theirs`: a saved night beats a lost one, then the mark, then the tie-break. */
export const compareMarks = (mine: DropDare, theirs: DropDare) => RANK[mine.kind] - RANK[theirs.kind] || mine.main - theirs.main || (mine.kind === 'won' ? theirs.tie - mine.tie : mine.tie - theirs.tie)

export const packDare = (d: DropDare) => ['d1', `${ROOMS.indexOf(d.room)}${d.rule ? RULES.indexOf(d.rule) + 1 : 0}${KINDS[RANK_ORDER.indexOf(d.kind)]}`, d.main.toString(36), d.tie.toString(36), TYPES.map(t => Math.min(35, d.bill[t] ?? 0).toString(36)).join('')].join('-')
const RANK_ORDER: DropDare['kind'][] = ['won', 'lost', 'after']
export function unpackDare(raw: string | null): DropDare | null {
  const m = /^d1-([0-4])([0-7])([wla])-([0-9a-z]{1,2})-([0-9a-z]{1,4})-([0-9a-z]{5})$/.exec(raw ?? ''); if (!m) return null
  const room = ROOMS[Number(m[1])], rule = RULES[Number(m[2]) - 1] ?? null, kind = RANK_ORDER[KINDS.indexOf(m[3])], main = parseInt(m[4], 36), tie = parseInt(m[5], 36), counts = [...m[6]].map(c => parseInt(c, 36))
  if (counts.reduce((a, b) => a + b, 0) > MAPS[room].pads.length || kind === 'after' && rule) return null
  if (kind === 'won' ? main < 1 || main > 20 || tie < 1 : kind === 'lost' ? main < 1 || main >= WAVES : main < WAVES) return null
  return { room, rule, kind, main, tie, bill: Object.fromEntries(TYPES.flatMap((t, i) => counts[i] ? [[t, counts[i]]] : [])) }
}
export const dareLink = (d: DropDare, origin: string) => `${origin}/?seccion=arcade&juego=drop-defense&pique=${packDare(d)}`
export function dareFromAddress(): DropDare | null { try { const q = new URLSearchParams(window.location.search); return q.get('juego') === 'drop-defense' ? unpackDare(q.get('pique')) : null } catch { return null } }

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, waves = (n: number) => `${n} ${n === 1 ? 'oleada' : 'oleadas'}`
export const sayMark = (d: DropDare) => d.kind === 'won' ? `${d.main} de aforo en ${clock(d.tie)}` : d.kind === 'after' ? `${waves(d.main)} en AFTER HOURS` : `${waves(d.main)} antes de caer`
/** «EL PARKING, REBAJAS» */
export const sayNight = (d: DropDare) => `${MAPS[d.room].name}${d.rule ? `, ${DAY_RULES[d.rule].name}` : ''}`
export const sayBill = (d: DropDare) => TYPES.filter(t => d.bill[t]).map(t => `${d.bill[t]} × ${DEFENSES[t].name}`).join(' · ')
/** A dare on tonight's night of the day still counts as tonight's; on any other date it is only a dare. */
export function dayOf(d: DropDare, tonight = nightOfDay()): DropState['day'] { return d.rule ? { key: tonight.rule === d.rule && tonight.room === d.room ? tonight.key : '', rule: d.rule } : undefined }
