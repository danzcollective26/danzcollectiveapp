/** The save on the phone: a spare copy in case it gets damaged, and only one window writing at a time. */
import { parse, SAVE_KEY, serialize, type Local } from './engine.ts'

type Store = Pick<Storage, 'getItem' | 'setItem'>
export const COPY_KEY = `${SAVE_KEY}-copia`, BROKEN_KEY = `${SAVE_KEY}-rota`, TURN_KEY = `${SAVE_KEY}-ventana`
/** `saved` as always; `copy`, the save was damaged and the spare one is in use; `broken`, neither could be read. */
export type Found = { game: Local | null; how: 'saved' | 'new' | 'copy' | 'broken' }
export function openSave(store: Store): Found {
  try {
    const raw = store.getItem(SAVE_KEY), game = parse(raw); if (game) { store.setItem(COPY_KEY, raw!); return { game, how: 'saved' } }
    const spare = parse(store.getItem(COPY_KEY)); if (!raw) return spare ? { game: spare, how: 'copy' } : { game: null, how: 'new' }
    // What cannot be read is kept apart: a newer version may understand it.
    store.setItem(BROKEN_KEY, raw); return spare ? { game: spare, how: 'copy' } : { game: null, how: 'broken' }
  } catch { return { game: null, how: 'new' } }
}
export const takeTurn = (store: Store, id: string) => { try { store.setItem(TURN_KEY, id) } catch { /* Private mode. */ } }
export const myTurn = (store: Store, id: string) => { try { const now = store.getItem(TURN_KEY); return now === null || now === id } catch { return true } }
/** False when another window has the game now: then nothing is written. */
export function writeSave(store: Store, id: string, g: Local, copy = false): boolean {
  if (!myTurn(store, id)) return false
  try { const raw = serialize(g); store.setItem(SAVE_KEY, raw); if (copy) store.setItem(COPY_KEY, raw) } catch { /* Private mode: the game goes on without saving. */ }
  return true
}
