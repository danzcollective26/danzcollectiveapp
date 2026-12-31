import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createFeel, feelOf } from '../src/arcade/clash/feel.ts'
import { eightWay, nearest, stickWay } from '../src/arcade/clash/pad.ts'
import type { ClashEvent } from '../src/arcade/clash/engine.ts'

const e = (type: ClashEvent['type'], player: 0 | 1, extra: Partial<ClashEvent> = {}): ClashEvent => ({ type, player, x: 0, y: 0, ...extra })

test('the phone feels what matters most, and a hit you take more than one you land', () => {
  assert.equal(feelOf([e('beat', 0), e('swing', 0)], 0), null)
  assert.deepEqual(feelOf([e('hit', 0, { value: 40 })], 0)?.pattern, [18])
  assert.deepEqual(feelOf([e('hit', 0, { value: 90 })], 0)?.pattern, [30])
  assert.deepEqual([40, 90, 140].map(value => feelOf([e('hit', 1, { value })], 0)?.pattern), [[20], [40], [60]])
  assert.deepEqual(feelOf([e('hit', 0, { value: 200, final: true }), e('ko', 0)], 0)?.pattern, [60, 50, 60])
  assert.deepEqual(feelOf([e('ko', 1)], 0)?.pattern, [220], 'losing is one long pulse')
  assert.deepEqual(feelOf([e('timeup', 0), e('ko', 1)], 0)?.pattern, [40], 'nobody was knocked out')
  assert.deepEqual(feelOf([e('super', 1)], 0)?.pattern, [30, 30, 30, 30, 30], 'the DROP of the rival gives warning')
  assert.equal(feelOf([e('block', 0)], 0), null, 'the rival blocks: nothing in your hands')
  assert.deepEqual(feelOf([e('block', 1)], 0)?.pattern, [12])
  assert.deepEqual(feelOf([e('block', 1, { slot: 'heavy' })], 0)?.pattern, [25])
})

test('pulses do not pile up, but something stronger gets through', () => {
  let t = 0; const felt: number[][] = [], feel = createFeel(p => felt.push(p), () => t)
  feel([e('hit', 0, { value: 40 })], 0); t = 30; feel([e('hit', 0, { value: 40 })], 0)
  assert.equal(felt.length, 1)
  feel([e('ko', 0)], 0); assert.equal(felt.length, 2)
  t = 1000; feel([e('hit', 0, { value: 40 })], 0); assert.equal(felt.length, 3)
})

test('a thumb a little high walks; jumping forward needs a clear diagonal', () => {
  const at = (degrees: number) => { const a = degrees * Math.PI / 180, { x, y } = eightWay(Math.cos(a), -Math.sin(a), 0.22); return [x, y] }
  assert.deepEqual(at(0), [1, 0]); assert.deepEqual(at(30), [1, 0]); assert.deepEqual(at(40), [1, -1]); assert.deepEqual(at(80), [0, -1])
  assert.deepEqual(at(150), [-1, 0]); assert.deepEqual(at(135), [-1, -1])
  assert.deepEqual(at(-30), [1, 1], 'crouching keeps its wide diagonal, to block low'); assert.deepEqual(at(-90), [0, 1])
  assert.deepEqual(eightWay(0.1, 0.1, 0.22), { x: 0, y: 0 })
})

test('the stick walks with a little, jumps and crouches when it is meant, and does not flicker', () => {
  const lean = (degrees: number, far: number, was = { x: 0, y: 0 } as ReturnType<typeof stickWay>) => { const a = degrees * Math.PI / 180, { x, y } = stickWay(Math.cos(a) * far, -Math.sin(a) * far, was); return [x, y] }
  assert.deepEqual(lean(0, 0.15), [0, 0]); assert.deepEqual(lean(0, 0.3), [1, 0]); assert.deepEqual(lean(180, 1), [-1, 0])
  assert.deepEqual(lean(30, 1), [1, 0], 'a thumb a little high walks'); assert.deepEqual(lean(50, 1), [1, -1]); assert.deepEqual(lean(130, 1), [-1, -1]); assert.deepEqual(lean(90, 1), [0, -1])
  assert.deepEqual(lean(90, 0.4), [0, 0], 'half a push up is not a jump'); assert.deepEqual(lean(-90, 0.6), [0, 1]); assert.deepEqual(lean(-145, 1), [-1, 1], 'blocking low')
  assert.deepEqual(lean(37, 1), [1, 0]); assert.deepEqual(lean(37, 1, { x: 1, y: -1 }), [1, -1], 'on the limit it keeps what it was doing')
  assert.deepEqual(stickWay(NaN, 0, { x: 0, y: 0 }), { x: 0, y: 0 })
  // All the way round there is always an answer: no dead angles.
  for (let d = 0; d < 360; d += 5) assert.notDeepEqual(lean(d, 1), [0, 0], String(d))
})

test('a touch in the gap between buttons goes to the nearest one', () => {
  const spots = [{ key: 'c', x: 110, y: 30 }, { key: 'b', x: 30, y: 100 }, { key: 'a', x: 110, y: 100 }]
  assert.equal(nearest(spots, 74, 104).key, 'a'); assert.equal(nearest(spots, 60, 104).key, 'b'); assert.equal(nearest(spots, 30, 30).key, 'b')
})
