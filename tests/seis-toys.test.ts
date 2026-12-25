import { test } from 'node:test'
import assert from 'node:assert/strict'

const store = new Map<string, string>()
;(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v) }, removeItem: (k: string) => { store.delete(k) } }
const { SHOUTS, chooseShout, readShout, shoutText } = await import('../src/arcade/seis/progress.ts')

const fresh = { wins: 0, streak: 0, best: 0, perfect: 0, back: 'clasico' }

test('SEIS shouts unlock by playing and locked ones are refused', () => {
  assert.equal(new Set(SHOUTS.map(item => item.id)).size, SHOUTS.length)
  assert.equal(readShout(fresh, 0), 'seis')
  assert.equal(chooseShout(fresh, 0, 'tiembla'), 'seis')
  const veteran = { ...fresh, wins: 3, perfect: 1 }
  assert.equal(chooseShout(veteran, 0, 'tiembla'), 'tiembla')
  assert.equal(readShout(veteran, 0), 'tiembla')
  assert.equal(shoutText('tiembla'), '¡QUE TIEMBLE LA MESA!')
  // If progress is lost, the saved shout falls back to the default.
  assert.equal(readShout(fresh, 0), 'seis')
  assert.equal(chooseShout(fresh, 6, 'after'), 'after')
})
