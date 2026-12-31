import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createCpu, cpuInput } from '../src/arcade/clash/ai.ts'
import { createClash, stepClash } from '../src/arcade/clash/engine.ts'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'

for (const [difficulty, name] of [[2, 'DIFÍCIL'], [1, 'half way'], [0.6, 'NORMAL']] as [number, string][]) test(`balance: no playable fighter wins under 40% or over 60% of CPU-vs-CPU matches at ${name}`, () => {
  // Fixed seeds, so this is deterministic. Every ordered pairing, both sides, at each
  // CPU level. It is a proxy for real play, but it catches a fighter that falls off.
  const points = new Map<string, number>(), games = new Map<string, number>()
  for (const p1 of FIGHTER_IDS) for (const p2 of FIGHTER_IDS) {
    if (p1 === p2) continue
    for (let seed = 1; seed <= 20; seed++) {
      const s = createClash({ p1, p2 })
      const a = createCpu(0, difficulty, seed * 7 + 1), b = createCpu(1, difficulty, seed * 13 + 5)
      for (let i = 0; i < 60000 && s.phase !== 'over'; i++) stepClash(s, [cpuInput(a, s), cpuInput(b, s)])
      assert.equal(s.phase, 'over', `${p1} vs ${p2} seed ${seed} did not finish`)
      for (const id of [p1, p2]) games.set(id, (games.get(id) ?? 0) + 1)
      if (s.winner === 0 || s.winner === 1) { const w = s.winner === 0 ? p1 : p2; points.set(w, (points.get(w) ?? 0) + 1) }
      else for (const id of [p1, p2]) points.set(id, (points.get(id) ?? 0) + 0.5)
    }
  }
  for (const id of FIGHTER_IDS) {
    const rate = (points.get(id) ?? 0) / games.get(id)!
    assert.ok(rate >= 0.4 && rate <= 0.6, `${id} wins ${(rate * 100).toFixed(0)}% at level ${difficulty}`)
  }
})
