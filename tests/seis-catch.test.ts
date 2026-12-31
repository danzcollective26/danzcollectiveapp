import assert from 'node:assert/strict'
import { test } from 'node:test'
import { apply, asFriendly, canCatch, createMatch, playUntilHuman, aiAction, needsHuman, type SeisState } from '../src/arcade/seis/engine.ts'

function oneLeft(state: SeisState, seat: number) {
  state.deck.push(...state.players[seat].hand.splice(1))
}

test('¡TE PILLÉ! makes a quiet rival take two, and a false alarm costs you one', () => {
  const state = asFriendly(createMatch(41, 1, 'normal'))
  oneLeft(state, 1)
  assert.equal(canCatch(state, 1), true)
  state.catchable = 1
  const caught = apply(state, 'h1')
  assert.equal(caught.ok, true)
  if (!caught.ok) return
  assert.equal(caught.state.players[1].hand.length, 3)
  assert.equal(caught.state.catchable, undefined)
  assert.equal(caught.state.current, state.current)
  const mine = state.players[0].hand.length
  delete state.catchable
  const wrong = apply(state, 'h1')
  assert.equal(wrong.ok, true)
  if (wrong.ok) assert.equal(wrong.state.players[0].hand.length, mine + 1)
})

test('catching is only for friendly solo tables, so prize games replay as before', () => {
  const ranked = createMatch(41, 1, 'normal')
  oneLeft(ranked, 1)
  assert.equal(canCatch(ranked, 1), false)
  assert.equal(apply(ranked, 'h1').ok, false)
})

test('rivals sometimes keep quiet on friendly tables and get away if nobody catches them', () => {
  let quiet = 0, escaped = 0
  for (let seed = 1; seed <= 120; seed += 1) {
    let state = playUntilHuman(asFriendly(createMatch(seed, 2, 'facil')))
    for (let guard = 0; guard < 400 && state.phase !== 'over'; guard += 1) {
      if (state.catchable !== undefined) quiet += 1
      const action = needsHuman(state) ? aiAction(structuredClone(state)) : null
      if (!action) break
      const next = apply(state, action)
      if (!next.ok) break
      state = playUntilHuman(next.state)
      if (state.log.at(-1)?.includes('se libra') || state.log.some(line => line.includes('se libra'))) { escaped += 1; break }
    }
  }
  assert.ok(quiet > 0, 'some rival kept quiet')
  assert.ok(escaped > 0, 'some rival got away')
})

test('friendly tables with the reworked specials never get stuck, from 1 to 3 rivals and every level', async () => {
  const { stepAi } = await import('../src/arcade/seis/engine.ts')
  for (const rivals of [1, 2, 3]) for (const level of ['facil', 'normal', 'dificil'] as const) for (let seed = 1; seed <= 20; seed += 1) {
    let state = asFriendly(createMatch(seed * 101 + rivals, rivals, level))
    for (let guard = 0; guard < 1500 && state.phase !== 'over'; guard += 1) {
      if (needsHuman(state)) {
        const next = apply(state, state.phase === 'seis' ? 's' : aiAction(structuredClone(state)))
        assert.equal(next.ok, true, `${rivals} ${level} ${seed} ${state.phase}`)
        if (next.ok) state = next.state
        continue
      }
      const next = stepAi(state)
      assert.notEqual(next, state, `rival parado: ${rivals} ${level} ${seed} ${state.phase}`)
      state = next
    }
    assert.equal(state.phase, 'over')
  }
})
