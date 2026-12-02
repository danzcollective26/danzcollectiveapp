import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BALL_SAVE_MS, ballBonus, createPinball, drain, hit, launch, multiplierFor, nudge, readyBall } from '../src/arcade/pinball/scoring.ts'

const playing = (now = 0) => launch(readyBall(createPinball()), now)

test('base points follow the design table and pop bumpers grow to 1.000', () => {
  let s = playing()
  s = hit(s, 'sling', 10); assert.equal(s.score, 110)
  for (let i = 0; i < 100; i++) s = hit(s, 'pop', 20)
  const before = s.score; s = hit(s, 'pop', 30); assert.equal(s.score - before, 1000)
})

test('major shots within 4 s build the chain into the multiplier', () => {
  assert.deepEqual([1, 3, 5, 8, 12].map(multiplierFor), [1, 2, 3, 4, 5])
  let s = playing()
  for (let i = 0; i < 5; i++) s = hit(s, 'ramp', i * 3000)
  assert.equal(s.chain, 5); assert.equal(s.multiplier, 3)
  s = hit(s, 'loop', 5 * 3000 + 4100); assert.equal(s.chain, 1, 'a gap over 4 s breaks the chain'); assert.equal(s.multiplier, 3, 'the multiplier is kept until the drain')
})

test('drop bank and J-K-O light the jackpots; two banks also start Jokano Rage', () => {
  let s = playing()
  for (let bank = 0; bank < 2; bank++) for (let i = 0; i < 4; i++) s = hit(s, 'drop', bank * 1000 + i, i)
  assert.equal(s.banks, 2); assert.equal(s.miniLit, true); assert.ok(s.rage)
  const before = s.score; s = hit(s, 'ramp', 3000)
  assert.ok(s.score - before >= (7500 + 50_000) * 2, 'Mini Jackpot paid under the rage multiplier'); assert.equal(s.minis, 1)
  for (const i of [0, 1, 2]) s = hit(s, 'jko', 4000 + i, i)
  assert.equal(s.superLit, true)
})

test('ball save, bonus, tilt and three balls', () => {
  let s = playing(0)
  s = drain(s, BALL_SAVE_MS - 1); assert.equal(s.phase, 'launch'); assert.equal(s.ball, 1, 'ball save keeps the ball')
  s = launch(s, 10_000); s = hit(s, 'ramp', 10_500); s = hit(s, 'loop', 11_000)
  const bonus = ballBonus(s); assert.ok(bonus > 0)
  const scored = s.score; s = drain(s, 30_000); assert.equal(s.ball, 2); assert.equal(s.score, scored + bonus)
  s = launch(s, 31_000); for (let i = 0; i < 4; i++) s = nudge(s)
  assert.equal(s.phase, 'tilt'); assert.equal(hit(s, 'ramp', 32_000).score, s.score, 'no points while tilted')
  const tilted = s.score; s = drain(s, 40_000); assert.equal(s.score, tilted, 'tilt loses the bonus'); assert.equal(s.ball, 3)
  s = drain(launch(s, 50_000), 60_000); assert.equal(s.phase, 'over')
})
