import { rememberHornAudio, forgetHornAudio } from '../KartAudio.ts'

/** A horn recorded with the mic. Only the short clip is kept, never a longer take. */
export type StoredHorn = { id: string; name: string; createdAt: number; mime: string; bytes: ArrayBuffer; cloudPath?: string }
export const MAX_HORN_BYTES = 160_000, MAX_HORN_MS = 2000
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(webm|ogg|m4a)$/

export const hornRef = (id: string) => `mic:${id}` as const
export const hornExtension = (mime: string) => mime.includes('ogg') ? 'ogg' : mime.includes('mp4') || mime.includes('aac') ? 'm4a' : 'webm'
export function packHorn(input: Omit<StoredHorn, 'createdAt'> & { createdAt?: number }): StoredHorn {
  const id = input.id.toLowerCase()
  if (!ID.test(id)) throw new Error('Claxon no válido')
  if (!/^audio\/(webm|ogg|mp4|aac)/.test(input.mime)) throw new Error('Formato de audio no admitido')
  if (!(input.bytes instanceof ArrayBuffer) || input.bytes.byteLength < 200 || input.bytes.byteLength > MAX_HORN_BYTES) throw new Error('La grabación no vale: repítela más corta')
  const name = input.name.replace(/[^\p{L}\p{N} .'!¡-]/gu, '').trim().slice(0, 16) || 'MI CLAXON'
  const horn: StoredHorn = { id, name, createdAt: input.createdAt ?? Date.now(), mime: input.mime, bytes: input.bytes }
  if (input.cloudPath && PATH.test(input.cloudPath) && input.cloudPath.split('/')[1].startsWith(id)) horn.cloudPath = input.cloudPath
  return horn
}

export interface HornVault { list(): Promise<StoredHorn[]>; put(horn: StoredHorn): Promise<void>; delete(id: string): Promise<void> }
export function memoryHornVault(seed: StoredHorn[] = []): HornVault {
  const rows = new Map(seed.map(h => [h.id, h]))
  return { async list() { return [...rows.values()].sort((a, b) => a.createdAt - b.createdAt) }, async put(h) { rows.set(h.id, h) }, async delete(id) { rows.delete(id) } }
}
function idbHornVault(): HornVault {
  const open = () => new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('danzporter-horns', 1)
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('horns')) request.result.createObjectStore('horns', { keyPath: 'id' }) }
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error)
  })
  const run = async <T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest, map: (result: unknown) => T) => {
    const db = await open()
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction('horns', mode), request = action(tx.objectStore('horns'))
        request.onsuccess = () => resolve(map(request.result)); request.onerror = () => reject(request.error); tx.onerror = () => reject(tx.error)
      })
    } finally { db.close() }
  }
  return {
    list: () => run('readonly', s => s.getAll(), r => (r as StoredHorn[]).sort((a, b) => a.createdAt - b.createdAt)),
    put: horn => run('readwrite', s => s.put(horn), () => undefined),
    delete: id => run('readwrite', s => s.delete(id), () => undefined),
  }
}
let active: HornVault | null = null
export function installHornVault(vault: HornVault) { active = vault }
const vault = () => active ??= typeof indexedDB === 'undefined' ? memoryHornVault() : idbHornVault()

export async function listHorns(): Promise<StoredHorn[]> {
  const horns = await vault().list()
  for (const horn of horns) rememberHornAudio(horn.id, horn.bytes)
  return horns
}
export async function saveHorn(input: Parameters<typeof packHorn>[0]): Promise<StoredHorn> {
  const horn = packHorn(input)
  await vault().put(horn); rememberHornAudio(horn.id, horn.bytes)
  return horn
}
export async function deleteHorn(id: string) { await vault().delete(id); forgetHornAudio(id) }
