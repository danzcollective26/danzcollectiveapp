import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { GRACE, lingering, type Trail } from '../src/arcade/clash/pad.ts'
import { nameOf, seatPads } from '../src/arcade/clash/pads.ts'
import { nextSpot } from '../src/arcade/clash/spots.ts'

test('forward counts for a moment after the thumb lets go, only for a fresh press', () => {
  const trail = (): Trail => ({ x: 0, y: 0, left: 0 }), still = { x: 0, y: 0 } as const
  const t = trail(); lingering(t, { x: 1, y: 0 }, 1, false)
  assert.deepEqual(lingering(t, still, 1, false), still)
  assert.deepEqual(lingering(t, still, 1, true), { x: 1, y: 0 }); assert.deepEqual(lingering(t, still, 1, true), still)
  // Too late.
  lingering(t, { x: 1, y: 0 }, 1, false); for (let i = 0; i < GRACE; i++) lingering(t, still, 1, false)
  assert.deepEqual(lingering(t, still, 1, true), still)
  // Down counts; back and up do not.
  lingering(t, { x: 0, y: 1 }, 1, false); assert.deepEqual(lingering(t, still, 1, true), { x: 0, y: 1 })
  lingering(t, { x: -1, y: -1 }, 1, false); assert.deepEqual(lingering(t, still, 1, true), still)
  // Looking left, forward is left.
  lingering(t, { x: -1, y: 0 }, -1, false); assert.deepEqual(lingering(t, still, -1, true), { x: -1, y: 0 })
})

test('a pad that goes to sleep keeps its player', () => {
  let s = seatPads([null, null], [0, 1]); assert.deepEqual(s, [0, 1])
  s = seatPads(s, [1]); assert.deepEqual(s, [0, 1])
  assert.deepEqual(seatPads(s, [0, 1]), [0, 1])
  // Another one takes the empty place, and nobody else moves.
  assert.deepEqual(seatPads(s, [1, 2]), [2, 1])
  assert.deepEqual(seatPads([null, null], [3]), [3, null])
})

test('the focus goes to the nearest button that way', () => {
  //  0 1 2
  //  3 4 5
  //    6 (wide)
  const at = (x: number, y: number, w = 90) => ({ x, y, w, h: 40 }), all = [at(0, 0), at(100, 0), at(200, 0), at(0, 50), at(100, 50), at(200, 50), at(0, 100, 290)]
  assert.equal(nextSpot(all, 0, 'right'), 1); assert.equal(nextSpot(all, 1, 'down'), 4); assert.equal(nextSpot(all, 3, 'down'), 6); assert.equal(nextSpot(all, 6, 'up'), 4)
  assert.equal(nextSpot(all, 2, 'right'), null); assert.equal(nextSpot(all, 0, 'up'), null)
})

test('buttons say their key, and no letter of the game is smaller than 14 px', () => {
  assert.equal(nameOf('touch', 0, 'a'), null); assert.equal(nameOf('keys', 1, 'c'), 'Ñ'); assert.equal(nameOf('pad', 0, 'a'), 'A')
  for (const file of ['clash.css', 'clashMenu.css']) {
    const css = readFileSync(new URL(`../src/arcade/clash/${file}`, import.meta.url), 'utf8')
    const small = [...css.matchAll(/font(?:-size)?:[^;}]*?(?:clamp\()?(\d+(?:\.\d+)?)px/g)].filter(m => Number(m[1]) < 14).map(m => m[0])
    assert.deepEqual(small, [], file)
  }
})

test('music and effects have three volumes, and old settings keep the normal one', () => {
  const src = readFileSync(new URL('../src/arcade/clash/ClashSettings.tsx', import.meta.url), 'utf8')
  assert.match(src, /'MÚSICA', pad\.music/); assert.match(src, /'EFECTOS', pad\.sfx/); assert.match(src, /v === 0 \|\| v === 50 \? v : 100/)
})
