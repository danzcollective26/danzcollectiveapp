import assert from 'node:assert/strict'
import { test } from 'node:test'
import { apply, cardLabel, humanWon, legalPlays, pile, stepAi, type SeisState } from '../src/arcade/seis/engine.ts'
import { createLesson, LESSON_HAND, nextLesson, stepOf, whatFits, whyFits } from '../src/arcade/seis/lesson.ts'

const ok = (result: ReturnType<typeof apply>) => { assert.ok(result.ok); return result.state }
/** Follows Yeppo's hint every turn and, without one, plays the first card that fits. */
function follow(seed: number) {
  let state: SeisState = createLesson(seed)
  const taught = new Set<string>(), order: string[] = []
  for (let guard = 0; guard < 400 && state.phase !== 'over'; guard += 1) {
    if (state.phase !== 'seis' && state.current !== 0) { state = stepAi(state); continue }
    if (state.phase === 'seis') { state = ok(apply(state, 's')); continue }
    if (state.phase === 'color') { state = ok(apply(state, 'c1')); continue }
    if (state.phase === 'demand') { state = ok(apply(state, 'y-')); continue }
    const hint = nextLesson(state, taught), legal = legalPlays(state)
    if (hint) { assert.ok(legal.includes(hint.card)); assert.ok(hint.step === 'special' || hint.text.includes(cardLabel(hint.card))); taught.add(hint.step); order.push(hint.step) }
    state = ok(apply(state, hint ? `p${hint.card}` : legal.length ? `p${legal[0]}` : 'd'))
  }
  return { state, order }
}

test('the lesson deals five cards each, keeps the whole basic deck and starts with the easy idea', () => {
  const state = createLesson(9)
  assert.deepEqual(state.players.map(seat => seat.hand.length), [LESSON_HAND, LESSON_HAND])
  const all = pile(state)
  assert.equal(new Set(all).size, all.length)
  const hint = nextLesson(state, new Set())
  assert.equal(hint?.step, 'color')
  assert.equal(stepOf(state, hint!.card), 'color')
  assert.equal(whatFits(state), 'color ROSA, otro 3 o una especial')
  assert.match(whyFits(state, 27), /es ROSA/)
  assert.match(whyFits({ ...state, discard: [24, ...state.discard] }, 14), /un 4, aunque cambie el color/)
})

test('all three ideas are taught, colour first and almost always number before special, and following the hints ends the game', () => {
  let wins = 0, straight = 0
  for (let seed = 1; seed <= 200; seed += 1) {
    const { state, order } = follow(seed)
    assert.equal(state.phase, 'over', `seed ${seed}`)
    assert.equal(order[0], 'color', `seed ${seed}`)
    assert.equal(new Set(order).size, 3, `seed ${seed}`)
    // The easy rival sometimes lets its rosa 4 go: then the special card is the only one that shows something new.
    if (order[1] === 'number') straight += 1
    if (humanWon(state)) wins += 1
  }
  assert.ok(straight >= 190, `only ${straight} of 200 in the intended order`)
  assert.ok(wins >= 120, `only ${wins} of 200 first games were won`)
})
