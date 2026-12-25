import test from 'node:test'
import assert from 'node:assert/strict'
import { CLASSIC_RULES, createArena, DEFAULT_RULES, GOLDEN_MS, placeBomb, rulesOf, startArena, stepArena, suddenStart, type Arena } from '../src/arcade/arena/engine.ts'
import { createTape, REPLAY_TAIL } from '../src/arcade/arena/replay.ts'
import { parseRules } from '../src/arcade/arena/collectaSession.ts'

const drawn = (rules = DEFAULT_RULES): Arena => ({ ...createArena(9, 2, [1, 1], { ...rules, wins: 3 }), phase: 'round-over', winner: 'draw' })

test('tras un empate llega una ronda de oro corta, abierta e igual para todos', () => {
  const golden = startArena(drawn())
  assert.equal(rulesOf(golden).roundMs, GOLDEN_MS); assert.equal(suddenStart(golden), GOLDEN_MS - 15_000); assert.equal(rulesOf(golden).revenge, false)
  assert.ok(!golden.tiles.includes(2)); assert.deepEqual(golden.scores, [1, 1]); assert.equal(golden.round, 3)
  assert.equal(golden.players[0].range, golden.players[1].range)
})
test('al acabar la ronda de oro vuelven las reglas de la partida, y otro empate la repite', () => {
  const golden = startArena(drawn()), next = startArena({ ...golden, phase: 'round-over', winner: 0 })
  assert.equal(next.golden, undefined); assert.equal(rulesOf(next).roundMs, 60_000); assert.equal(rulesOf(next).revenge, true)
  const again = startArena({ ...golden, phase: 'round-over', winner: 'draw' })
  assert.equal(rulesOf(again).roundMs, GOLDEN_MS); assert.equal(again.golden?.roundMs, 60_000)
  assert.equal(startArena({ ...golden, phase: 'match-over', winner: 1 }).golden, undefined)
})
test('el duelo clásico y quien la quite en las reglas no tienen ronda de oro', () => {
  assert.equal(startArena(drawn(CLASSIC_RULES)).golden, undefined); assert.equal(startArena(drawn({ ...DEFAULT_RULES, golden: false })).golden, undefined)
  assert.equal(parseRules({}).golden, true); assert.equal(parseRules({ golden: false }).golden, false)
})
test('la repetición enseña la última caída sin tocar la partida', () => {
  const tape = createTape(); let state = startArena(createArena(3, 1, [], { ...DEFAULT_RULES, revenge: false, stage: 'club' }))
  state = placeBomb(state, 0); tape.record(state)
  while (state.phase === 'playing') { state = stepArena(state, [null, null], 50); tape.record(state) }
  assert.equal(state.winner, 1); const saved = JSON.stringify(state), cut = tape.cut()!
  assert.equal(cut.cell, 12); assert.equal(cut.fall, state.elapsed)
  assert.equal(tape.at(cut, 0).players[0].alive, true); const end = tape.at(cut, cut.ms + 999)
  assert.equal(end.players[0].alive, false); assert.equal(end.phase, 'playing'); assert.equal(end.elapsed, cut.fall + REPLAY_TAIL); assert.equal(JSON.stringify(state), saved)
})
test('sin caídas no hay repetición y una ronda nueva empieza la cinta de cero', () => {
  const tape = createTape(); let state = startArena(createArena(3, 1, [], { ...DEFAULT_RULES, revenge: false }))
  for (let i = 0; i < 20; i++) { tape.record(state); state = stepArena(state, [null, null], 50) }
  assert.equal(tape.cut(), null)
  tape.record({ ...state, players: state.players.map(p => ({ ...p, alive: false })) }); tape.record(startArena(createArena(3, 2)))
  assert.equal(tape.cut(), null)
})
