import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aiAction, apply, createHotseat, createMatch, nameOf, needsHuman, pile, DECK_SIZE, type SeisState } from '../src/arcade/seis/engine.ts'

function play(state: SeisState, action: string) {
  const next = apply(state, action)
  if (!next.ok) throw new Error(`${action} ${next.error} en ${state.phase}`)
  return next.state
}

test('pasa el móvil: every seat is human and keeps its name', () => {
  const state = createHotseat(77, ['ana', '', 'Mike'])
  assert.equal(state.players.length, 3)
  assert.ok(state.players.every(seat => !seat.ai))
  assert.deepEqual(state.names, ['ANA', 'JUGADOR 2', 'MIKE'])
  assert.equal(nameOf(state, 2), 'MIKE')
  assert.throws(() => createHotseat(77, ['solo']))
  assert.throws(() => createHotseat(77, ['a', 'b', 'c', 'd', 'e']))
})

test('pasa el móvil: a full table plays to the end with only human decisions', () => {
  for (const seed of [3, 41, 999, 123456]) {
    let state = createHotseat(seed, ['A', 'B', 'C', 'D'])
    for (let guard = 0; guard < 2000 && state.phase !== 'over'; guard += 1) {
      assert.equal(needsHuman(state), true)
      // The AI chooser is only used here as a stand-in for each person's decision.
      const action = state.phase === 'seis' ? 's' : aiAction(structuredClone(state))
      state = play(state, action)
      assert.deepEqual(pile(state).slice().sort((a, b) => a - b), Array.from({ length: DECK_SIZE }, (_, id) => id))
    }
    assert.equal(state.phase, 'over')
    assert.equal(state.caller, undefined)
  }
})

test('multa del portero: the peeker draws two and loses the next turn', () => {
  const state = createHotseat(9, ['A', 'B', 'C'])
  const before = state.players[1].hand.length
  const fined = play(state, 'x1')
  assert.equal(fined.players[1].hand.length, before + 2)
  assert.equal(fined.players[1].skip, true)
  assert.equal(fined.current, state.current)
  assert.match(fined.log.at(-1) ?? '', /MULTA DEL PORTERO: B/)
  assert.equal(apply(state, `x${state.current}`).ok, false)
  assert.equal(apply(createMatch(9, 2, 'normal'), 'x1').ok, false, 'the solo game never accepts a fine')
})

test('the solo game keeps seat 0 as the only caller', () => {
  const solo = createMatch(5, 2, 'normal')
  assert.equal(solo.names, undefined)
  const called = play({ ...solo, phase: 'seis' }, 's')
  assert.equal(called.players[0].saidSeis, true)
  assert.equal(called.caller, undefined)
})

test('parejas: four seats in two pairs, and the pair of whoever empties a hand wins', async () => {
  const { createHotseat, partnerOf, pairName, timeUp, apply, legalPlays, needsHuman } = await import('../src/arcade/seis/engine.ts')
  assert.throws(() => createHotseat(5, ['A', 'B', 'C'], true))
  const start = createHotseat(5, ['ana', 'bea', 'cris', 'dani'], true)
  assert.equal(start.teams, true)
  assert.equal(partnerOf(0), 2); assert.equal(partnerOf(3), 1)
  assert.equal(pairName(start, 3), 'BEA Y DANI')
  for (let seed = 1; seed <= 15; seed += 1) {
    let state = createHotseat(seed, ['a', 'b', 'c', 'd'], true)
    for (let guard = 0; guard < 3000 && state.phase !== 'over'; guard += 1) {
      assert.ok(needsHuman(state))
      const options = state.phase === 'seis' ? ['s'] : state.phase === 'play' ? [...legalPlays(state).map(id => `p${id}`), 'd'] : ['c0', 'y-', 'a0', 'a1', 'a2', 'a3', 'm0', 'w0', 'o0', 'r0', 'l0', 'g-', 'e0', 'b0', `q${state.players[state.current].hand[0]}`]
      const next = options.map(action => apply(state, action)).find(step => step.ok)
      assert.ok(next && next.ok, `seed ${seed} stuck in ${state.phase}`)
      state = next.state
    }
    assert.equal(state.phase, 'over')
    assert.ok(state.log.some(line => line.includes('Gana la pareja')) || state.capped, `seed ${seed}`)
  }
  const late = timeUp(createHotseat(9, ['a', 'b', 'c', 'd'], true))
  assert.ok(late.log.at(-1)!.includes('pareja'))
})
