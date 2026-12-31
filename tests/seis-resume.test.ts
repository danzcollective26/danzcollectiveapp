import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { createMatch, playUntilHuman } from '../src/arcade/seis/engine.ts'
import { diffTable } from '../src/arcade/seis/feel.ts'
import { PENDING_KEY, prizeLine, readPending, readTable, RESUME_KEY, saveTable, savePending, savedLabel } from '../src/arcade/seis/resume.ts'

const store = new Map<string, string>()
;(globalThis as { localStorage?: Storage }).localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => void store.set(k, String(v)), removeItem: k => void store.delete(k), clear: () => store.clear(), key: () => null, length: 0 } as Storage
beforeEach(() => store.clear())

test('a half-played table comes back after a reload, and a finished one is forgotten', () => {
  const match = playUntilHuman(createMatch(42, 2, 'normal'))
  saveTable({ mode: 'ia', match, daily: null, learning: false, series: null, ticket: null }, 1_000)
  const back = readTable(1_000 + 60_000)!
  assert.deepEqual(back.match, match)
  assert.match(savedLabel(back, 1_000 + 120_000), /contra la IA a medias · hace 2 min/)
  assert.equal(readTable(1_000 + 13 * 3600_000), null, 'pasadas 12 horas se descarta')
  assert.equal(store.has(RESUME_KEY), false)
  saveTable({ mode: 'ia', match: { ...match, phase: 'over' }, daily: null, learning: false, series: null, ticket: null })
  assert.equal(readTable(), null)
})

test('a prize table keeps only while the server would still accept it', () => {
  const match = playUntilHuman(createMatch(7, 1, 'normal'))
  saveTable({ mode: 'ia', match, daily: null, learning: false, series: null, ticket: { id: 'x', actions: ['d', 'p3'] } }, 0)
  assert.deepEqual(readTable(30 * 60_000)?.ticket?.actions, ['d', 'p3'])
  assert.equal(readTable(46 * 60_000), null)
})

test('an unanswered prize result waits in the phone, and the answer reads as a sentence', () => {
  savePending({ id: 'abc', actions: 'd,p3', at: 5 })
  assert.deepEqual(readPending(), { id: 'abc', actions: 'd,p3', at: 5 })
  savePending(null)
  assert.equal(store.has(PENDING_KEY), false)
  assert.equal(prizeLine(true, 10, 'awarded'), 'Victoria validada por el servidor: +10 DANZPOINTS.')
  assert.match(prizeLine(true, 0, 'week-limit'), /3 victorias con premio de esta semana/)
  assert.doesNotMatch(prizeLine(true, 0, 'year-limit'), /limit/)
})

test('losing and taking a hit have their own sound', () => {
  const start = playUntilHuman(createMatch(11, 1, 'normal'))
  const lost = structuredClone(start); lost.phase = 'over'; lost.winner = 1
  assert.ok(diffTable(start, lost).cues.includes('lose'))
  const won = structuredClone(start); won.phase = 'over'; won.winner = 0; won.players[0].hand = []
  assert.ok(diffTable(start, won).cues.includes('win'))
  const hit = structuredClone(start); hit.step += 1; hit.players[0].hand.push(1, 2, 3, 4)
  assert.ok(diffTable(start, hit).cues.includes('hit'))
})
