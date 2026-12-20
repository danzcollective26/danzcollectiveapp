import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../types/database'
import type { DailyRecord } from './collectaSession.ts'

/**
 * Crews: the daily challenge board among friends. Opt-in and signed-in members only. The server keeps
 * only an alias you type and your best daily run (seconds, stars, tries) for 8 days. Only members of a
 * crew see its board; there is no list or search of crews.
 */
export type Crew = { code: string; alias: string; members: number }
export type BoardRow = { alias: string; seconds: number; stars: number; tries: number; me: boolean }
export type CrewError = 'signin' | 'unavailable' | 'invalid' | 'full' | 'missing' | 'failed'
type Rpc = (name: string, args?: object) => Promise<{ data: unknown; error: { message?: string; code?: string } | null }>
const rpc = (client: SupabaseClient<Database>) => (client as unknown as { rpc: Rpc }).rpc.bind(client)

export const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
export const validCode = (code: string) => /^[A-HJ-NP-Z2-9]{6}$/.test(code)
export const cleanAlias = (alias: string) => alias.replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]/g, '').replace(/\s+/g, ' ').replace(/^\s+/, '').slice(0, 12)
export const validAlias = (alias: string) => /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]{2,12}$/.test(alias.trim()) && alias.trim().length >= 2

/** Remembered on this phone so a daily result is only sent once you have joined a crew. */
const CREW_FLAG = 'danz-collecta-crews-v1'
export const inCrew = () => { try { return localStorage.getItem(CREW_FLAG) === '1' } catch { return false } }
const setInCrew = (on: boolean) => { try { if (on) localStorage.setItem(CREW_FLAG, '1'); else localStorage.removeItem(CREW_FLAG) } catch { /* memory only */ } }

const unavailable = (error: { message?: string; code?: string } | null) => Boolean(error && (error.code === 'PGRST202' || error.code === '42883' || /could not find the function/i.test(error.message ?? '')))
const failure = (error: { message?: string; code?: string }): CrewError => unavailable(error) ? 'unavailable' : error.code === '42501' ? 'signin' : error.code === '54000' ? 'full' : error.code === '22023' || error.code === '23514' ? 'invalid' : 'failed'

export async function member(client: SupabaseClient<Database>) { const user = (await client.auth.getUser()).data.user; return Boolean(user && !user.is_anonymous) }

export async function myCrews(client: SupabaseClient<Database>): Promise<Crew[] | CrewError> {
  if (!await member(client)) return 'signin'
  const { data, error } = await rpc(client)('collecta_crew_mine')
  if (error) return failure(error)
  const list = Array.isArray(data) ? (data as Crew[]).filter(c => validCode(c.code)) : []
  setInCrew(list.length > 0); return list
}

export async function createCrew(client: SupabaseClient<Database>, alias: string): Promise<string | CrewError> {
  if (!validAlias(alias)) return 'invalid'
  if (!await member(client)) return 'signin'
  const { data, error } = await rpc(client)('collecta_crew_create', { p_alias: alias.trim() })
  if (error) return failure(error)
  setInCrew(true); return String(data)
}

export async function joinCrew(client: SupabaseClient<Database>, code: string, alias: string): Promise<true | CrewError> {
  const clean = normalizeCode(code); if (!validCode(clean)) return 'missing'
  if (!validAlias(alias)) return 'invalid'
  if (!await member(client)) return 'signin'
  const { data, error } = await rpc(client)('collecta_crew_join', { p_code: clean, p_alias: alias.trim() })
  if (error) return failure(error)
  if (data !== true) return 'missing'
  setInCrew(true); return true
}

export async function leaveCrew(client: SupabaseClient<Database>, code: string) {
  const { data, error } = await rpc(client)('collecta_crew_leave', { p_code: code }); return !error && data === true
}

export async function crewBoard(client: SupabaseClient<Database>, code: string, day: number): Promise<BoardRow[] | CrewError> {
  const { data, error } = await rpc(client)('collecta_crew_board', { p_code: code, p_day: day })
  if (error) return failure(error)
  if (!Array.isArray(data)) return 'missing'
  return (data as BoardRow[]).filter(r => typeof r.alias === 'string' && Number.isFinite(r.seconds) && Number.isFinite(r.stars) && Number.isFinite(r.tries))
}

/** Sends today's won run, only when you are in a crew. Losses are not sent. */
export async function sendDaily(client: SupabaseClient<Database>, record: DailyRecord | null) {
  if (!record || !record.won || !inCrew() || record.seconds < 5 || record.seconds > 3600) return false
  if (!await member(client)) return false
  const { data, error } = await rpc(client)('collecta_daily_save', { p_day: record.day, p_seconds: record.seconds, p_stars: Math.max(0, Math.min(3, record.stars)), p_tries: Math.max(1, Math.min(999, record.tries)) })
  return !error && data === true
}

export const formatSeconds = (s: number) => s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`
