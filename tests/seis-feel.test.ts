import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scenario } from '../src/arcade/seis/engine.ts'
import { diffTable } from '../src/arcade/seis/feel.ts'

const clone = <T,>(value: T): T => structuredClone(value)

test('a new top card is a card cue and records who played it', () => {
  const prev = scenario({ hands: [[1, 2], [3, 4]], top: 5, deck: [6, 7, 8] })
  const next = clone(prev); next.step += 1; next.discard = [1, ...next.discard]; next.current = 1
  const fx = diffTable(prev, next)
  assert.equal(fx.from, 0)
  assert.ok(fx.cues.includes('card') || fx.cues.includes('special'))
})

test('saying SEIS throws the party and forgetting it brings the rooster', () => {
  const prev = scenario({ hands: [[1], [3]], top: 5, deck: [6, 7, 8] })
  const said = clone(prev); said.step += 1; said.players[0].saidSeis = true
  assert.equal(diffTable(prev, said).seis, 0)
  const forgot = clone(prev); forgot.step += 1; forgot.players[1].hand = [3, 6, 7]
  const fx = diffTable(prev, forgot)
  assert.equal(fx.rooster, 1)
  assert.ok(fx.cues.includes('rooster'))
})

test('a fresh game makes no noise', () => {
  const next = scenario({ hands: [[1], [3]], top: 5 })
  assert.deepEqual(diffTable(null, next).cues, [])
})

test('joke awards go to the seat that earned them', async () => {
  const { awardsFor, blankStats } = await import('../src/arcade/seis/feel.ts')
  const stats = [{ ...blankStats(), drawn: 5 }, { ...blankStats(), drawn: 2, forgot: 1, fines: 1 }]
  const list = awardsFor(stats, i => ['ANA', 'LUIS'][i], false)
  assert.deepEqual(list.map(a => a.who), ['ANA · 5', 'LUIS · 1', 'LUIS · 1'])
  assert.equal(awardsFor(stats, () => 'X', true)[0].who, 'TÚ · 5')
  assert.deepEqual(awardsFor([blankStats()], () => 'X', true), [])
})
