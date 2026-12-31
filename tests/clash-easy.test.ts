import test from 'node:test'
import assert from 'node:assert/strict'
import { createClash, stepClash, NO_INPUT } from '../src/arcade/clash/engine.ts'
import { createCpu, cpuInput } from '../src/arcade/clash/ai.ts'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'

/** Attacks per ten seconds against somebody who only stands there. */
function pace(level: number) {
  let attacks = 0, frames = 0
  FIGHTER_IDS.forEach((id, i) => {
    const state = createClash({ p1: FIGHTER_IDS[(i + 1) % FIGHTER_IDS.length], p2: id }), cpu = createCpu(1, level, i * 131 + 17)
    let seen = 0
    for (let n = 0; n < 20000 && state.phase !== 'over'; n++) {
      if (state.phase === 'fight') frames++
      stepClash(state, [NO_INPUT, cpuInput(cpu, state)])
      const now = state.fighters[1].attacks
      if (now > seen) attacks += now - seen
      seen = now
    }
  })
  return attacks / frames * 600
}

test('FÁCIL leaves room to breathe: it attacks less than half as often as NORMAL, and NORMAL never rests', () => {
  const easy = pace(0), normal = pace(0.6)
  assert.ok(easy > 1, `FÁCIL still fights: ${easy.toFixed(1)}`)
  assert.ok(easy < normal * 0.5, `FÁCIL ${easy.toFixed(1)}, NORMAL ${normal.toFixed(1)}`)
  assert.equal(createCpu(1, 'normal').rest, 0)
})
