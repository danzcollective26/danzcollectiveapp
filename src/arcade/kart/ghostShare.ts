import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../types/database'
import type { GhostRun } from './ghost.ts'

/**
 * Fantasmas de amigos: share your best time-trial run with a six-letter code. Opt-in, signed-in
 * members only; the server keeps only the kart's path, time, colour and an alias you type. No list,
 * no search: only someone with the exact code can race it. Expires after 30 days or when you delete it.
 */
export type SharedGhost = { code: string; course: string; alias?: string; ms: number; expiresAt: string }
export type FriendGhost = { course: string; ghost: GhostRun }
type Rpc = (name: string, args?: object) => Promise<{ data: unknown; error: { message?: string; code?: string } | null }>
const rpc = (client: SupabaseClient<Database>) => (client as unknown as { rpc: Rpc }).rpc.bind(client)

const COURSE = /^(dock|backstage|speedway|vinilo|terraza|ocho|cuesta)(-r)?$/
export const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
export const validCode = (code: string) => /^[A-HJ-NP-Z2-9]{6}$/.test(code)
export const cleanAlias = (alias: string) => alias.replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12)
export const validAlias = (alias: string) => cleanAlias(alias) === alias.trim() && alias.trim().length >= 2

/** A missing function means the server part is not switched on yet. */
const unavailable = (error: { message?: string; code?: string } | null) => Boolean(error && (error.code === 'PGRST202' || error.code === '42883' || /could not find the function/i.test(error.message ?? '')))
export type ShareError = 'signin' | 'unavailable' | 'invalid' | 'failed'

export async function member(client: SupabaseClient<Database>) { const user = (await client.auth.getUser()).data.user; return Boolean(user && !user.is_anonymous) }

export async function shareGhost(client: SupabaseClient<Database>, course: string, ghost: GhostRun, alias: string): Promise<SharedGhost | ShareError> {
  if (!COURSE.test(course) || !validAlias(alias)) return 'invalid'
  if (!await member(client)) return 'signin'
  const { data, error } = await rpc(client)('kart_ghost_share', { p_course: course, p_alias: alias.trim(), p_ms: Math.round(ghost.ms), p_color: ghost.color, p_samples: ghost.samples })
  if (error) return unavailable(error) ? 'unavailable' : error.code === '42501' ? 'signin' : error.code === '22023' ? 'invalid' : 'failed'
  return data as SharedGhost
}

export async function fetchFriendGhost(client: SupabaseClient<Database>, code: string): Promise<FriendGhost | 'missing' | 'unavailable' | 'failed'> {
  const clean = normalizeCode(code); if (!validCode(clean)) return 'missing'
  const { data, error } = await rpc(client)('kart_ghost_fetch', { p_code: clean })
  if (error) return unavailable(error) ? 'unavailable' : 'failed'
  const g = data as { course?: string; alias?: string; ms?: number; color?: string; samples?: number[] } | null
  if (!g || !COURSE.test(g.course ?? '') || !Number.isFinite(g.ms) || !Array.isArray(g.samples) || g.samples.length % 3 || !g.samples.every(Number.isFinite) || !/^#[0-9a-f]{6}$/i.test(g.color ?? '')) return 'missing'
  return { course: g.course!, ghost: { ms: g.ms!, color: g.color!, samples: g.samples, label: (cleanAlias(g.alias ?? '') || 'AMIGO').toUpperCase() } }
}

export async function myShares(client: SupabaseClient<Database>): Promise<SharedGhost[]> {
  if (!await member(client)) return []
  const { data, error } = await rpc(client)('kart_ghost_mine'); return error || !Array.isArray(data) ? [] : data as SharedGhost[]
}

export async function unshareGhost(client: SupabaseClient<Database>, code: string) {
  const { data, error } = await rpc(client)('kart_ghost_unshare', { p_code: code }); return !error && data === true
}

/** The friend ghost you loaded, kept for this session only (never stored on the device). */
let loaded: FriendGhost | null = null
export function setFriendGhost(friend: FriendGhost | null) { loaded = friend }
export function friendGhostFor(course: string): GhostRun | null { return loaded && loaded.course === course ? loaded.ghost : null }
