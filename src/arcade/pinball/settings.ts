/** Preferences of the pinball on this phone, and what the player has done on each table so far. */
import { TABLES, isUnlocked, tableById, type TableId } from './tables.ts'

export type SoundMode = 'all' | 'machine' | 'off'
export type PinballSettings = { effects: 'full' | 'soft'; vibration: boolean; sound: SoundMode; saver: boolean }
const KEY = 'danz-pinball-ajustes-v1', OLD_MUTE = 'danz-pinball-muted'
const read = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null } }
const write = (key: string, value: unknown) => { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Private mode. */ } }

export function cleanSettings(raw: unknown, calm: boolean, wasMuted = false): PinballSettings {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Partial<PinballSettings>
  return {
    effects: v.effects === 'full' || v.effects === 'soft' ? v.effects : calm ? 'soft' : 'full',
    vibration: v.vibration !== false, saver: v.saver === true,
    sound: v.sound === 'all' || v.sound === 'machine' || v.sound === 'off' ? v.sound : wasMuted ? 'off' : 'all',
  }
}
export const readSettings = () => cleanSettings(read(KEY), typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), read(OLD_MUTE) === true)
export const saveSettings = (s: PinballSettings) => write(KEY, s)

/** Missions done across every game, by index, and the tables that are open for good. */
export type PinballProgress = { opened: TableId[]; tables: Partial<Record<TableId, { missions: number[]; games: number }>> }
export const MISSIONS_TO_OPEN = 3
const PROGRESS = 'danz-pinball-progreso-v1'
export function cleanProgress(raw: unknown): PinballProgress {
  const v = (raw && typeof raw === 'object' ? raw : {}) as Partial<PinballProgress>, out: PinballProgress = { opened: [], tables: {} }
  for (const t of TABLES) {
    if (Array.isArray(v.opened) && v.opened.includes(t.id)) out.opened.push(t.id)
    const p = v.tables?.[t.id]; if (!p || typeof p !== 'object') continue
    const missions = Array.isArray(p.missions) ? [...new Set(p.missions.filter(i => Number.isInteger(i) && i >= 0 && i < t.missions.length))].sort((a, b) => a - b) : []
    out.tables[t.id] = { missions, games: Number.isSafeInteger(p.games) && p.games > 0 ? p.games : 0 }
  }
  return out
}
export const readProgress = () => cleanProgress(read(PROGRESS))
export const saveProgress = (p: PinballProgress) => write(PROGRESS, p)
/** Missions of the previous table already done towards opening this one. */
export const missionsTowards = (p: PinballProgress, id: TableId) => { const u = tableById(id).unlock; return u ? p.tables[u.table]?.missions.length ?? 0 : 0 }
/** A table opens with PLATA on the one before or with three of its missions, in any number of games. Once open it stays open. */
export function tableOpen(p: PinballProgress, id: TableId, best: (t: TableId) => number, all = false) {
  const t = tableById(id)
  return p.opened.includes(id) || isUnlocked(t, best, all) || missionsTowards(p, id) >= MISSIONS_TO_OPEN
}
/** Adds what a session did. `ended` counts one more game. */
export function markProgress(p: PinballProgress, id: TableId, done: boolean[], best: (t: TableId) => number, ended = false): PinballProgress {
  const was = p.tables[id] ?? { missions: [], games: 0 }, missions = [...new Set([...was.missions, ...done.flatMap((d, i) => d ? [i] : [])])].sort((a, b) => a - b)
  const next: PinballProgress = { opened: p.opened, tables: { ...p.tables, [id]: { missions, games: was.games + (ended ? 1 : 0) } } }
  next.opened = TABLES.filter(t => t.unlock && tableOpen(next, t.id, best)).map(t => t.id)
  return next.opened.length === p.opened.length && missions.length === was.missions.length && !ended ? p : next
}

const GUIDE = 'danz-pinball-guia-v1'
export const guideSeen = () => read(GUIDE) === true
export const setGuideSeen = (seen: boolean) => write(GUIDE, seen)

/** A score sent by a friend: a whole number, or nothing. */
export function parseChallenge(raw: string | null): number | null { if (!raw || !/^[1-9]\d{0,8}$/.test(raw)) return null; return Number(raw) }
