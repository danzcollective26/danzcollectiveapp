import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aiAction, createMatch, personaOf, PERSONAS, timeUp, QUICK_MS, seatName } from '../src/arcade/seis/engine.ts'

test('each rival has a distinct persona; the human has none', () => {
  assert.equal(personaOf(0), null)
  assert.deepEqual([1, 2, 3].map(i => personaOf(i)?.style), PERSONAS.map(p => p.style))
  assert.equal(new Set(PERSONAS.map(p => p.style)).size, 3)
})

test('quick game: time up awards the fewest cards and ends the match once', () => {
  const state = createMatch(1234, 3, 'normal')
  state.players[0].hand = state.players[0].hand.slice(0, 5)
  state.players[1].hand = state.players[1].hand.slice(0, 2)
  const done = timeUp(state)
  assert.equal(done.phase, 'over'); assert.equal(done.winner, 1)
  assert.match(done.log.at(-1)!, new RegExp(seatName(1)))
  assert.equal(timeUp(done), done)
  assert.equal(state.phase === 'over', false, 'original state untouched')
  assert.equal(QUICK_MS, 180000)
})

test('AI still returns a legal action shape with personas', () => {
  const state = createMatch(99, 3, 'dificil')
  state.current = 3
  assert.match(aiAction(state), /^[pdcyamwolrqgebn]/)
})
