import type { Jolt } from './debris'

let loading: Promise<Jolt> | null = null
/** Jolt weighs about 0.9 MB: it is fetched when a game that uses it starts, once per visit, and never with data saver on. */
export function loadJolt(): Promise<Jolt> {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return Promise.reject(new Error('Data saver is on'))
  return loading ??= Promise.all([import('jolt-physics/wasm'), import('jolt-physics/jolt-physics.wasm.wasm?url')])
    .then(([{ default: init }, { default: url }]) => init({ locateFile: () => url }) as Promise<Jolt>)
    .catch(error => { loading = null; throw error })
}
