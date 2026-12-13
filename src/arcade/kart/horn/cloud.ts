import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../../types/database'
import { hornExtension, saveHorn, type StoredHorn } from './store.ts'

type Result = Promise<{ error: { message?: string } | null }>
type HornTable = {
  upsert: (row: object) => Result
  delete: () => { eq: (column: string, value: string) => Result }
  select: (columns: string) => Promise<{ data: { id: string; name: string; storage_path: string; created_at: string }[] | null; error: unknown }>
}
const table = (client: SupabaseClient<Database>) => (client as unknown as { from: (name: string) => HornTable }).from('kart_horns')
async function member(client: SupabaseClient<Database>) { const user = (await client.auth.getUser()).data.user; return user && !user.is_anonymous ? user : null }

/** Optional account copy of a recorded horn (signed-in members only). Failure keeps the device copy. */
export async function uploadHorn(client: SupabaseClient<Database>, horn: StoredHorn): Promise<string | null> {
  const user = await member(client); if (!user) return null
  const path = `${user.id}/${horn.id}.${hornExtension(horn.mime)}`
  const row = await table(client).upsert({ id: horn.id, user_id: user.id, name: horn.name, storage_path: path })
  if (row.error) return null
  const up = await client.storage.from('kart-horns').upload(path, new Blob([horn.bytes], { type: horn.mime }), { upsert: true, contentType: horn.mime, cacheControl: '3600' })
  if (up.error) { await table(client).delete().eq('id', horn.id); return null }
  return path
}
export async function deleteCloudHorn(client: SupabaseClient<Database>, id: string, path: string) {
  await client.storage.from('kart-horns').remove([path]); await table(client).delete().eq('id', id)
}
/** Brings your account's horns to this device (e.g. a new phone). Returns how many arrived. */
export async function restoreHorns(client: SupabaseClient<Database>, local: StoredHorn[]): Promise<number> {
  if (!await member(client)) return 0
  const rows = await table(client).select('id,name,storage_path,created_at'); if (rows.error || !rows.data) return 0
  let added = 0
  for (const row of rows.data.slice(0, 12)) {
    if (local.some(h => h.id === row.id)) continue
    const file = await client.storage.from('kart-horns').download(row.storage_path); if (file.error || !file.data) continue
    const ext = row.storage_path.split('.').pop(), mime = ext === 'ogg' ? 'audio/ogg' : ext === 'm4a' ? 'audio/mp4' : 'audio/webm'
    try { await saveHorn({ id: row.id, name: row.name, mime, bytes: await file.data.arrayBuffer(), cloudPath: row.storage_path, createdAt: Date.parse(row.created_at) || undefined }); added++ } catch { /* Skip a broken clip. */ }
  }
  return added
}
