import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../types/database'
import { BOARDS, isBoard, type BoardId } from './boards.ts'

/**
 * Shared tables of ARCADANZ. Opt-in: nothing is sent until the person joins with an alias.
 * The server keeps only that alias and the best mark on each table.
 */
export type Client = SupabaseClient<Database>
export type Scope = 'week' | 'all'
export type Row = { place: number; alias: string; score: number; me: boolean }
export type Table = { total: number; rows: Row[]; mine: { place: number; score: number } | null }
export type Problem = 'signin' | 'unavailable' | 'invalid' | 'taken' | 'busy' | 'failed'
type Failure = { message?: string; code?: string }
type Rpc = (name: string, args?: object) => Promise<{ data: unknown; error: Failure | null }>
const rpc = (client: Client) => (client as unknown as { rpc: Rpc }).rpc.bind(client)

export const problemOf = (e: Failure): Problem => e.code === 'PGRST202' || e.code === '42883' || /could not find the function/i.test(e.message ?? '') ? 'unavailable'
  : e.code === '42501' ? 'signin' : e.code === '23505' ? 'taken' : e.code === '54000' ? 'busy' : e.code === '22023' || e.code === '23514' ? 'invalid' : 'failed'
export const cleanAlias = (alias: string) => alias.replace(/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, 12)
export const validAlias = (alias: string) => /^[A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ _.-]{2,12}$/.test(alias.trim())
export const dayOf = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()

/** Id of the signed-in account, or null. It only leaves this file to tell whose unsent marks are whose. */
export async function account(client: Client): Promise<string | null> {
  const user = (await client.auth.getSession()).data.session?.user
  return user && !user.is_anonymous ? user.id : null
}

/** Your alias: null while you have not joined. */
export async function me(client: Client): Promise<{ alias: string | null } | Problem> {
  if (!await account(client)) return 'signin'
  const { data, error } = await rpc(client)('arcade_me')
  return error ? problemOf(error) : { alias: typeof data === 'string' ? data : null }
}
export async function join(client: Client, alias: string): Promise<{ alias: string } | Problem> {
  if (!validAlias(alias)) return 'invalid'
  const { data, error } = await rpc(client)('arcade_join', { p_alias: alias.trim() })
  return error ? problemOf(error) : { alias: String(data) }
}
export async function leave(client: Client): Promise<true | Problem> {
  const { error } = await rpc(client)('arcade_leave')
  if (error) return problemOf(error)
  write([]); return true
}

type Pending = { user: string; board: BoardId; score: number; day: number }
const KEY = 'danz-arcade-ranking-pending-v1'
const read = (): Pending[] => { try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? (v as Pending[]).filter(p => p && typeof p.user === 'string' && isBoard(String(p.board)) && Number.isInteger(p.score) && Number.isInteger(p.day)) : [] } catch { return [] } }
const write = (list: Pending[]) => { try { if (list.length) localStorage.setItem(KEY, JSON.stringify(list.slice(-40))); else localStorage.removeItem(KEY) } catch { /* Without storage the mark is only sent now. */ } }
const same = (a: Pending, b: Pending) => a.user === b.user && a.board === b.board && a.day === b.day
const better = (board: BoardId, a: number, b: number) => BOARDS[board].unit === 'time' ? a < b : a > b

/** Saves a mark. Without signal it waits on this phone and goes out with the next one. */
export async function save(client: Client, board: BoardId, score: number, day = dayOf()): Promise<boolean | Problem> {
  const user = await account(client); if (!user) return 'signin'
  const mark: Pending = { user, board, score: Math.round(score), day }
  const kept = read().find(p => same(p, mark))
  if (!kept || better(board, mark.score, kept.score)) write([...read().filter(p => !same(p, mark)), mark])
  let answer: boolean | Problem = 'failed'
  for (const p of read().filter(p => p.user === user)) {
    let result: boolean | Problem = 'failed'
    try { const { data, error } = await rpc(client)('arcade_save', { p_board: p.board, p_score: p.score, p_day: p.day }); result = error ? problemOf(error) : data === true } catch { /* No signal: it stays for later. */ }
    // Saved, not joined or turned away: either way it is not worth sending again.
    if (result === true || result === false || result === 'invalid') write(read().filter(q => !same(q, p) || q.score !== p.score))
    if (same(p, mark)) answer = result
    if (result === 'failed' || result === 'busy' || result === 'unavailable') break
  }
  return answer
}

/** A mark made without an account, or on the way out of a game. It stays on this phone for an hour and goes out when the person is on the tables. */
export type Mark = { board: BoardId; score: number; day?: number }
const CLAIM = 'danz-arcade-ranking-claim-v1', HOUR = 3_600_000
export function keepClaim(mark: Mark, now = Date.now()) { try { localStorage.setItem(CLAIM, JSON.stringify({ board: mark.board, score: Math.round(mark.score), day: mark.day ?? dayOf(new Date(now)), until: now + HOUR })) } catch { /* It is lost, as before. */ } }
export function readClaim(now = Date.now()): Mark | null {
  try { const c = JSON.parse(localStorage.getItem(CLAIM) ?? 'null') as (Mark & { until?: number }) | null; return c && isBoard(String(c.board)) && Number.isInteger(c.score) && c.score > 0 && Number.isInteger(c.day) && Number(c.until) > now && Number(c.until) <= now + HOUR ? { board: c.board, score: c.score, day: c.day } : null } catch { return null }
}
export const dropClaim = () => { try { localStorage.removeItem(CLAIM) } catch { /* It expires by itself. */ } }
/** For who leaves without seeing the end card: it goes out now if they are on the tables, and waits for them if they are not. */
export async function offer(mark: Mark, connect: () => Promise<Client | null> = () => import('../../auth/client').then(m => m.supabase)): Promise<void> {
  if (!(mark.score > 0)) return
  keepClaim(mark)
  try { const client = await connect(), who = client && await me(client); if (client && who && typeof who !== 'string' && who.alias) { dropClaim(); await save(client, mark.board, mark.score, mark.day) } } catch { /* It waits. */ }
}

const isRow = (r: unknown): r is Row => { const v = r as Row; return Boolean(v) && typeof v.alias === 'string' && Number.isFinite(v.place) && Number.isFinite(v.score) }
export async function table(client: Client, board: BoardId, scope: Scope): Promise<Table | Problem> {
  if (!await account(client)) return 'signin'
  const { data, error } = await rpc(client)('arcade_board', { p_board: board, p_scope: scope })
  // A table this server does not know yet is not the person's mistake.
  if (error) { const why = problemOf(error); return why === 'invalid' ? 'unavailable' : why }
  const t = data as Table | null
  return t && Array.isArray(t.rows) ? { total: Number(t.total) || 0, rows: t.rows.filter(isRow), mine: t.mine && Number.isFinite(t.mine.place) ? t.mine : null } : 'failed'
}
