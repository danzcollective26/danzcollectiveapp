import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CARDS, deckList, LEADERS } from '../src/arcade/afterdanz/cards.ts'
import { apply, attackTargets, canDrop, createGame, ecoMax, legalActions, RULES, type Side, type State } from '../src/arcade/afterdanz/engine.ts'
import { aiTurn, chooseAction } from '../src/arcade/afterdanz/ai.ts'

const put = (s: State, side: Side, slot: number, card: string, extra: Partial<State['players'][0]['board'][0] & object> = {}) => {
  const c = CARDS[card]
  s.players[side].board[slot] = { uid: 900 + slot + side * 10, card, attack: c.attack!, health: c.health!, damage: 0, tempAttack: 0, canAttack: true, summonedThisTurn: false, frozen: false, ...extra }
}

test('decks: 40 cards in Batalla, 25 in Escaramuza, max 3 copies, every card exists', () => {
  for (const f of ['graves', 'flor'] as const) {
    assert.equal(deckList(f, 'batalla').length, 40)
    assert.equal(deckList(f, 'escaramuza').length, 25)
    const counts = new Map<string, number>()
    for (const id of deckList(f, 'batalla')) { assert.ok(CARDS[id], id); assert.equal(CARDS[id].faction, f); counts.set(id, (counts.get(id) ?? 0) + 1) }
    for (const n of counts.values()) assert.ok(n <= 3)
    assert.ok(LEADERS[f].dropText)
  }
})

test('setup: opening hands, second player draws one more, first turn eco', () => {
  const s = createGame(['graves', 'flor'], 'batalla', 7)
  assert.equal(s.players[0].hand.length, 5)
  assert.equal(s.players[1].hand.length, 6)
  assert.equal(s.players[0].eco, 1)
  assert.equal(s.players[0].refuge, 20)
  const k = createGame(['graves', 'flor'], 'escaramuza', 7)
  assert.equal(k.players[0].eco, RULES.escaramuza.startEco)
  assert.equal(k.players[0].refuge, 12)
})

test('same seed, same game', () => {
  assert.deepEqual(createGame(['flor', 'graves'], 'batalla', 42).players[0].hand, createGame(['flor', 'graves'], 'batalla', 42).players[0].hand)
})

test('pinchar: once per turn, +1 eco now and every turn after', () => {
  let s = createGame(['graves', 'flor'], 'batalla', 3)
  const before = s.players[0].hand.length
  s = apply(s, { type: 'pinchar', hand: 0 })
  assert.equal(s.players[0].hand.length, before - 1)
  assert.equal(s.players[0].eco, 2)
  assert.equal(apply(s, { type: 'pinchar', hand: 0 }), s, 'second pinchar is refused')
  s = apply(apply(s, { type: 'end' }), { type: 'end' })
  assert.equal(ecoMax(s.players[0]), 3)
})

test('guardia must be attacked first; units cannot attack the turn they arrive', () => {
  const s = createGame(['graves', 'flor'], 'batalla', 5)
  put(s, 0, 0, 'tamborilera')
  put(s, 1, 2, 'enredadera')
  put(s, 1, 3, 'polinizador')
  const t = attackTargets(s, 0, 0)
  assert.deepEqual(t, [{ kind: 'unit', side: 1, slot: 2 }])
  put(s, 0, 1, 'tamborilera', { canAttack: false, summonedThisTurn: true })
  assert.equal(attackTargets(s, 0, 1).length, 0)
})

test('combat trades damage, destroys and Retumbe pumps the rest of the Graves', () => {
  let s = createGame(['graves', 'flor'], 'batalla', 5)
  put(s, 0, 0, 'perforadora') // 3/2
  put(s, 0, 1, 'tamborilera') // 2/3
  put(s, 1, 0, 'polinizador') // 2/1
  s = apply(s, { type: 'attack', slot: 0, target: { kind: 'unit', side: 1, slot: 0 } })
  assert.equal(s.players[1].board[0], null)
  assert.equal(s.players[0].board[0], null, '3/2 dies to 2 damage')
  assert.equal(s.players[0].board[1]!.tempAttack, 1)
  assert.equal(s.players[0].ritmo, 2)
})

test('arrollar sends excess damage to the refuge', () => {
  let s = createGame(['graves', 'flor'], 'batalla', 5)
  put(s, 0, 0, 'subgrave-gigante') // 5/5
  put(s, 1, 0, 'semilla-bajo') // 1/2
  s = apply(s, { type: 'attack', slot: 0, target: { kind: 'unit', side: 1, slot: 0 } })
  assert.equal(s.players[1].refuge, 17)
})

test('florecer replaces the base unit, costs 1 less for La Flor and can attack at once', () => {
  let s = createGame(['flor', 'graves'], 'batalla', 9)
  const p = s.players[0]
  put(s, 0, 2, 'semilla-bajo')
  p.hand = ['brote-ritmico']; p.eco = 2
  s = apply(s, { type: 'play', hand: 0 })
  assert.equal(s.players[0].board[2]!.card, 'brote-ritmico')
  assert.equal(s.players[0].board[2]!.canAttack, true)
  assert.equal(s.players[0].eco, 0)
  assert.ok(s.players[0].discard.includes('semilla-bajo'))
})

test('drop charges with ritmo and fires once: Mamut hits the whole rival board', () => {
  let s = createGame(['graves', 'flor'], 'escaramuza', 11)
  put(s, 1, 0, 'semilla-bajo'); put(s, 1, 1, 'enredadera')
  assert.equal(canDrop(s, 0), false)
  s.players[0].ritmo = RULES.escaramuza.dropAt
  s = apply(s, { type: 'drop' })
  assert.equal(s.players[1].board[0], null)
  assert.equal(s.players[1].board[1]!.damage, 3)
  assert.equal(canDrop(s, 0), false)
})

test('Madre Raíz drop makes seeds bloom', () => {
  let s = createGame(['flor', 'graves'], 'batalla', 11)
  put(s, 0, 0, 'semilla-bajo'); put(s, 0, 1, 'jardinera')
  s.players[0].ritmo = 10
  s = apply(s, { type: 'drop' })
  assert.equal(s.players[0].board[0]!.card, 'brote-ritmico')
  assert.equal(s.players[0].board[1]!.attack, 3)
})

test('marea del Silencio: a Mudo arrives on round 4', () => {
  let s = createGame(['graves', 'flor'], 'batalla', 2)
  while (s.round < 4) s = apply(s, { type: 'end' })
  assert.ok(s.mudo)
})

test('illegal actions leave the state untouched', () => {
  const s = createGame(['graves', 'flor'], 'batalla', 1)
  assert.equal(apply(s, { type: 'attack', slot: 3, target: { kind: 'refuge', side: 1 } }), s)
  s.players[0].hand = ['tamborra']
  assert.equal(apply(s, { type: 'play', hand: 0 }), s, 'not enough eco')
  assert.ok(legalActions(s).some(a => a.type === 'end'))
})

test('AI against AI always finishes, in both modes and both match-ups', () => {
  let wins = [0, 0]
  for (const mode of ['escaramuza', 'batalla'] as const) for (const pair of [['graves', 'flor'], ['flor', 'graves']] as const) for (let seed = 1; seed <= 12; seed++) {
    let s = createGame([pair[0], pair[1]], mode, seed * 97)
    let guard = 0
    while (s.winner === null && guard++ < 80) { const steps = aiTurn(s); s = steps[steps.length - 1] }
    assert.notEqual(s.winner, null, `${mode} ${pair} seed ${seed} finished`)
    assert.ok(s.round < 40, `${mode} lasts ${s.round} rounds`)
    wins[s.players[s.winner!].faction === 'graves' ? 0 : 1]++
  }
  // Ninguna facción debe arrasar: entre 25 % y 75 % de victorias.
  const total = wins[0] + wins[1]
  assert.ok(wins[0] / total > 0.25 && wins[0] / total < 0.75, `balance graves ${wins[0]} / flor ${wins[1]}`)
})

test('chooseAction returns a legal action', () => {
  const s = createGame(['flor', 'graves'], 'batalla', 77)
  const a = chooseAction(s)
  assert.ok(legalActions(s).some(b => JSON.stringify(b) === JSON.stringify(a)) || a.type === 'end')
})
