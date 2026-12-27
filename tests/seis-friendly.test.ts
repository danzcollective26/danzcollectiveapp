import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aiAction, apply, asFriendly, cardOf, CLOSING_LAPS, createHotseat, createMatch, DECK_SIZE, HAND_SIZE, LAST_CALL_LAPS, lapsToClose, needsHuman, stepAi, type Level, type SeisState } from '../src/arcade/seis/engine.ts'

const total = (state: SeisState) => state.deck.length + state.discard.length + state.wish.length + state.players.reduce((sum, seat) => sum + seat.hand.length, 0)
function play(seed: number, opponents: number, level: Level) {
  let state = asFriendly(createMatch(seed, opponents, level))
  for (let guard = 0; guard < 3000 && state.phase !== 'over'; guard += 1) {
    if (needsHuman(state)) {
      const step = apply(state, state.phase === 'seis' ? 's' : aiAction({ ...structuredClone(state), level: 'normal', friendly: undefined }))
      assert.ok(step.ok)
      if (step.ok) state = step.state
    } else state = stepAi(state)
    assert.equal(total(state), DECK_SIZE)
  }
  assert.equal(state.phase, 'over')
  return state
}
const wins = (level: Level, games: number) => { let won = 0; for (let i = 1; i <= games; i += 1) if (play(i * 7919, 1, level).winner === 0) won += 1; return won / games }

test('friendly levels really differ: easy is kinder and hard is tougher than normal', () => {
  const easy = wins('facil', 160), normal = wins('normal', 160), hard = wins('dificil', 160)
  assert.ok(easy > normal + 0.08, `easy ${easy} vs normal ${normal}`)
  assert.ok(hard < normal - 0.02, `hard ${hard} vs normal ${normal}`)
})

test('ranked and daily tables keep the original deal; only friendly hard rivals start one card short', () => {
  assert.deepEqual(createMatch(77, 2, 'dificil').players.map(seat => seat.hand.length), [HAND_SIZE, HAND_SIZE, HAND_SIZE])
  assert.deepEqual(asFriendly(createMatch(77, 2, 'dificil')).players.map(seat => seat.hand.length), [HAND_SIZE, HAND_SIZE - 1, HAND_SIZE - 1])
  assert.deepEqual(asFriendly(createMatch(77, 2, 'normal')).players.map(seat => seat.hand.length), [HAND_SIZE, HAND_SIZE, HAND_SIZE])
  assert.ok(asFriendly(createHotseat(77, ['A', 'B'])).players.every(seat => seat.hand.length === HAND_SIZE))
})

test('the hard rival decides from what it can see: swapping hidden cards does not change its move', () => {
  const state = asFriendly(createMatch(4242, 1, 'dificil'))
  state.current = 1
  const other = structuredClone(state)
  // Two hidden cards trade places: one in the human hand, one in the deck. Counts stay the same.
  const plain = other.deck.findIndex(id => !cardOf(id).special)
  const hidden = other.players[0].hand[0]
  other.players[0].hand[0] = other.deck[plain]
  other.deck[plain] = hidden
  const pool = (value: SeisState) => [...value.deck, ...value.players[0].hand].sort((a, b) => a - b)
  assert.deepEqual(pool(state), pool(other))
  assert.equal(aiAction(structuredClone(state)), aiAction(structuredClone(other)))
})

test('endless tables get a last call and close at six; the original table does not', () => {
  const state = asFriendly(createMatch(5, 1, 'normal'))
  state.step = LAST_CALL_LAPS * 2 - 1
  const called = apply(state, 'd')
  assert.ok(called.ok)
  if (!called.ok) return
  assert.equal(lapsToClose(called.state), CLOSING_LAPS - LAST_CALL_LAPS)
  assert.ok(called.state.log.some(line => line.includes('Última ronda')))
  state.step = CLOSING_LAPS * 2 - 1
  const closed = apply(state, 'd')
  assert.ok(closed.ok && closed.state.phase === 'over' && closed.state.winner !== null)
  const ranked = createMatch(5, 1, 'normal')
  ranked.step = CLOSING_LAPS * 2 - 1
  const open = apply(ranked, 'd')
  assert.ok(open.ok && open.state.phase !== 'over')
  assert.equal(lapsToClose(ranked), null)
})
