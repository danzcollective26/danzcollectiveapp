import { test } from 'node:test'
import assert from 'node:assert/strict'
import { earnedLogros, LOGROS } from '../src/arcade/seis/progress.ts'

const base = { solo: true, won: false, perfect: false, daily: false, streak: 0, teams: false, drawn: 3, jacks: 0, maxHand: 7, forgot: 0, colors: 0, fines: 0 }

test('logros are earned from what happened in the game', () => {
  assert.equal(new Set(LOGROS.map(item => item.id)).size, 12)
  assert.deepEqual(earnedLogros(base), [])
  assert.deepEqual(earnedLogros({ ...base, won: true, perfect: true, drawn: 0, daily: true, streak: 3 }), ['primera', 'perfecto', 'sinrobar', 'racha', 'reto'])
  assert.deepEqual(earnedLogros({ ...base, jacks: 3, drawn: 12, maxHand: 12, won: true, forgot: 1, colors: 3 }), ['primera', 'jacks', 'remontada', 'marrones', 'gallo', 'dj'])
})

test('pasa el móvil only gives the social logros', () => {
  assert.deepEqual(earnedLogros({ ...base, solo: false, won: true, teams: true, fines: 1, drawn: 0 }), ['parejas', 'portero'])
})
