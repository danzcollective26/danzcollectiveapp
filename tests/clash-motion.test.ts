import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createClash } from '../src/arcade/clash/engine.ts'
import { FIGHTERS, FIGHTER_IDS, type MoveSlot } from '../src/arcade/clash/fighters.ts'
import { fighterMotion, type MotionFrame } from '../src/arcade/clash/motion.ts'

test('each fighter takes a drawn low guard and distinct contact poses on the first active frame', () => {
  const expected: Partial<Record<MoveSlot, MotionFrame>> = { jab: 'jab', heavy: 'cross', antiair: 'upper', low: 'sweep', air: 'sweep' }
  for (const id of FIGHTER_IDS) {
    const f = createClash({ p1: id, p2: id }).fighters[0]
    f.state = 'crouch'
    assert.equal(fighterMotion(f).frame, 'crouch', id)
    f.state = 'attack'
    for (const [slot, frame] of Object.entries(expected)) {
      f.move = slot as MoveSlot
      const move = FIGHTERS[id].moves[f.move]
      f.frame = move.startup + 1
      assert.equal(fighterMotion(f).frame, frame, id + ' ' + slot)
      f.frame = move.startup + move.active + move.recovery
      assert.notEqual(fighterMotion(f).frame, frame, 'return to guard ' + slot)
    }
  }
})

test('multi-hit strikes alternate hands within the engine active window', () => {
  const f = createClash({ p1: 'chicharro', p2: 'mesm' }).fighters[0]
  Object.assign(f, { state: 'attack', move: 'special' })
  const m = FIGHTERS.chicharro.moves.special
  const frames = Array.from({ length: m.active }, (_, i) => { f.frame = m.startup + 1 + i; return fighterMotion(f).frame })
  assert.deepEqual([...new Set(frames)], ['jab', 'cross'])
})
