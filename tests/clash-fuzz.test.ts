import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as fc from 'fast-check'
import { GUARD_MAX, HYPE_MAX, STAGE, clashSignature, createClash, stepClash, type ClashInput, type ClashState } from '../src/arcade/clash/engine.ts'
import { FIGHTERS, FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'

const axis = fc.constantFrom(-1 as const, 0 as const, 1 as const)
const press = fc.record({ x: axis, y: axis, a: fc.boolean(), b: fc.boolean(), c: fc.boolean(), hold: fc.integer({ min: 1, max: 14 }) })
const hands = fc.array(press, { minLength: 60, maxLength: 160 })
const id = fc.constantFrom(...FIGHTER_IDS)
const mirror = (i: ClashInput): ClashInput => ({ ...i, x: -i.x as ClashInput['x'] })
/** Held presses, one input per frame; hands of different length go on with nothing pressed. */
const frames = (list: (ClashInput & { hold: number })[]) => list.flatMap(({ hold, ...i }) => Array.from({ length: hold }, () => i as ClashInput))
const NONE: ClashInput = { x: 0, y: 0, a: false, b: false, c: false }
const play = (p1: typeof FIGHTER_IDS[number], p2: typeof p1, one: ClashInput[], two: ClashInput[], each?: (s: ClashState) => void) => {
  const s = createClash({ p1, p2 }); s.phase = 'fight'
  s.fighters.forEach(f => { f.hype = 60 }); s.fighters[0].x = 560; s.fighters[1].x = 840
  for (let i = 0; i < Math.max(one.length, two.length); i++) { stepClash(s, [one[i] ?? NONE, two[i] ?? NONE]); each?.(s) }
  return s
}
const run = { numRuns: 200, seed: 20261228 }

test('whatever two people press, the fight stays legal and repeats itself exactly', async () => {
  await fc.assert(fc.property(id, id, hands, hands, (p1, p2, h1, h2) => {
    const one = frames(h1), two = frames(h2)
    const s = play(p1, p2, one, two, now => {
      for (const f of now.fighters) {
        assert.ok(f.hp >= 0 && f.hp <= FIGHTERS[f.def].health && f.hype >= 0 && f.hype <= HYPE_MAX && f.guard <= GUARD_MAX)
        assert.ok(f.x >= STAGE.left && f.x <= STAGE.right && f.y >= 0 && Number.isFinite(f.vx + f.vy))
      }
      assert.ok(now.hitstop <= 60)
    })
    assert.equal(clashSignature(s), clashSignature(play(p1, p2, one, two)))
  }), run)
})

test('swapping seats swaps the result: neither side of the screen is better', async () => {
  await fc.assert(fc.property(id, id, hands, hands, (p1, p2, h1, h2) => {
    const one = frames(h1), two = frames(h2)
    const s = play(p1, p2, one, two), t = play(p2, p1, two.map(mirror), one.map(mirror))
    s.fighters.forEach((f, i) => {
      const g = t.fighters[1 - i]
      assert.deepEqual([g.hp, g.hype, g.state, g.rounds, Math.round((STAGE.width - g.x) * 100)], [f.hp, f.hype, f.state, f.rounds, Math.round(f.x * 100)])
    })
  }), run)
})
