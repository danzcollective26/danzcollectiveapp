import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aiAction, apply, createHotseat, createMatch, needsHuman, stepAi, withRules, type HouseRules, type SeisState } from '../src/arcade/seis/engine.ts'

// Stress test: many full tables (solo, pasa el móvil, parejas) with every house rule mix.
// Every table must end, never stall, never reject the AI's own choice and never duplicate a card.
const RULES: HouseRules[] = [{}, { chain: true }, { barra: true }, { basic: true }, { swap: true }, { basic: true, chain: true, swap: true, barra: true }]
const cards = (s: SeisState) => [...s.deck, ...s.discard, ...s.players.flatMap(p => p.hand)]

test('210 random tables with house rules always finish cleanly', () => {
  for (let seed = 1; seed <= 210; seed += 1) {
    const rules = RULES[seed % RULES.length]
    const kind = seed % 3
    let s = withRules(kind === 0 ? createMatch(seed, 1 + (seed % 3), (['facil', 'normal', 'dificil'] as const)[seed % 3]) : createHotseat(seed, ['A', 'B', 'C', 'D'].slice(0, 2 + (seed % 3)), kind === 2 && seed % 2 === 0), rules)
    let n = 0
    while (s.phase !== 'over') {
      n += 1
      assert.ok(n < 3000, `seed ${seed} did not end`)
      if (needsHuman(s)) {
        const draft = structuredClone(s)
        const action = s.phase === 'seis' ? (n % 5 ? 's' : 'n') : aiAction(draft)
        const step = apply({ ...s, rng: draft.rng }, action)
        assert.ok(step.ok, `seed ${seed}: ${action} refused in ${s.phase}`)
        s = step.state
      } else {
        const next = stepAi(s)
        assert.notEqual(next, s, `seed ${seed} stalled in ${s.phase}`)
        s = next
      }
      const all = cards(s)
      assert.equal(new Set(all).size, all.length, `seed ${seed} duplicated a card`)
    }
    assert.ok(s.winner !== null && s.winner >= 0 && s.winner < s.players.length)
  }
})
