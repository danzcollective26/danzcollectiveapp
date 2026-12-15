import { test } from 'node:test'
import assert from 'node:assert/strict'
import { apply, BASIC_SPECIALS, cardOf, createMatch, fingerprint, playUntilHuman, replay, scenario, SPECIALS, withRules, legalPlays } from '../src/arcade/seis/engine.ts'
import { dailyDay, dailySeed } from '../src/arcade/seis/progress.ts'

const DJ = 70 + SPECIALS.indexOf('doble-jack')
const DJ2 = 70 + SPECIALS.lastIndexOf('doble-jack')
const GORDO = 70 + SPECIALS.indexOf('jack-gordo')

function step(state: ReturnType<typeof scenario>, action: string) {
  const next = apply(state, action)
  assert.ok(next.ok, action)
  return next.state
}

test('ronda encadenada: a Doble Jack can be answered and the next seat takes the whole round', () => {
  let state = withRules(scenario({ hands: [[DJ, 1, 2], [DJ2, 3, 4], [5, 6, 7]], top: 0, deck: Array.from({ length: 20 }, (_, i) => 10 + i) }), { chain: true })
  state.players.forEach(seat => { seat.ai = false })
  state = step(state, `p${DJ}`)
  assert.equal(state.current, 1)
  assert.deepEqual(state.stack, { count: 2, skip: false })
  assert.deepEqual(legalPlays(state), [DJ2])
  state = step(state, `p${DJ2}`)
  assert.equal(state.stack, undefined)
  assert.equal(state.current, 2)
  assert.equal(state.players[2].hand.length, 3 + 4)
})

test('ronda encadenada: drawing eats the round and ends the turn', () => {
  let state = withRules(scenario({ hands: [[GORDO, 1, 2], [DJ, 3, 4], [5, 6]], top: 70 + SPECIALS.indexOf('jack-cruzado'), deck: Array.from({ length: 20 }, (_, i) => 10 + i) }), { chain: true })
  state.players.forEach(seat => { seat.ai = false })
  state = step(state, `p${GORDO}`)
  assert.equal(state.stack?.count, 4)
  state = step(state, 'd')
  assert.equal(state.players[1].hand.length, 3 + 4)
  assert.equal(state.current, 2)
})

test('without house rules the Doble Jack hits as before', () => {
  let state = scenario({ hands: [[DJ, 1, 2], [DJ2, 3, 4]], top: 0, deck: Array.from({ length: 20 }, (_, i) => 10 + i) })
  state.players.forEach(seat => { seat.ai = false })
  state = step(state, `p${DJ}`)
  assert.equal(state.stack, undefined)
  assert.equal(state.players[1].hand.length, 5)
})

test('barra libre draws until a card can be played', () => {
  const deck = [5, 45, 46, 31, 22, 13]
  let state = withRules(scenario({ hands: [[11, 12], [21, 23]], top: 0, color: 'negro', deck }), { barra: true })
  state.players.forEach(seat => { seat.ai = false })
  assert.equal(legalPlays(state).length, 0)
  state = step(state, 'd')
  assert.equal(state.discard[0], 5)
  assert.equal(cardOf(5).color, 'negro')
  assert.equal(state.players[0].hand.length, 2 + 5)
})

test('house rules never reach ranked replays and AI tables still finish with them on', () => {
  assert.equal(createMatch(42, 2, 'normal').rules, undefined)
  const ranked = replay(42, 1, 'normal', '')
  assert.ok(ranked.ok && ranked.state.rules === undefined)
  for (let seed = 1; seed <= 40; seed += 1) {
    let state = withRules(createMatch(seed, 3, 'dificil'), { chain: true, barra: true })
    state.players[0].ai = true
    state = playUntilHuman(state)
    assert.ok(state.phase === 'over' || state.step > 0, `seed ${seed}`)
    assert.ok(fingerprint(state).length > 0)
  }
})

test('the daily seed is the same all day and changes the next day', () => {
  assert.equal(dailySeed('2026-12-13'), dailySeed('2026-12-13'))
  assert.notEqual(dailySeed('2026-12-13'), dailySeed('2026-12-14'))
  assert.equal(dailyDay(new Date('2026-12-13T23:30:00Z')), '2026-12-14')
  const seed = dailySeed('2026-12-13'); assert.ok(seed >= 1 && seed <= 2147483646)
})

test('mesa básica keeps only the six easy specials and full hands', () => {
  for (let seed = 1; seed <= 30; seed += 1) {
    const state = withRules(createMatch(seed, 3, 'normal'), { basic: true })
    const all = [...state.deck, ...state.discard, ...state.players.flatMap(seat => seat.hand)]
    assert.ok(all.every(id => { const special = cardOf(id).special; return special === null || BASIC_SPECIALS.includes(special) }), `seed ${seed}`)
    assert.equal(new Set(all).size, all.length)
    for (const seat of state.players) assert.equal(seat.hand.length, createMatch(seed, 3, 'normal').players[0].hand.length)
    state.players[0].ai = true
    assert.ok(playUntilHuman(state).step > 0)
  }
})

test('cambio de pareja: a plain 6 lets you swap whole hands, or keep yours', () => {
  let state = withRules(scenario({ hands: [[6, 1, 2, 3], [21, 22]], top: 0, deck: Array.from({ length: 20 }, (_, i) => 30 + i) }), { swap: true })
  state.players.forEach(seat => { seat.ai = false })
  state = step(state, 'p6')
  assert.equal(state.phase, 'swap')
  assert.equal(apply(state, 'k0').ok, false)
  state = step(state, 'k1')
  assert.deepEqual(state.players[0].hand, [21, 22])
  assert.deepEqual(state.players[1].hand, [1, 2, 3])
  let keep = withRules(scenario({ hands: [[6, 1], [21, 22]], top: 0, deck: Array.from({ length: 20 }, (_, i) => 30 + i) }), { swap: true })
  keep.players.forEach(seat => { seat.ai = false })
  keep = step(step(keep, 'p6'), 'k-')
  assert.deepEqual(keep.players[0].hand, [1])
  const plain = step(scenario({ hands: [[6, 1], [21, 22]], top: 0 }), 'p6')
  assert.notEqual(plain.phase, 'swap')
})

test('AI tables finish with every house rule on', () => {
  for (let seed = 1; seed <= 30; seed += 1) {
    let state = withRules(createMatch(seed, 3, 'normal'), { swap: true, chain: true, barra: true })
    state.players[0].ai = true
    state = playUntilHuman(state)
    assert.equal(state.phase, 'over', `seed ${seed}`)
  }
})
