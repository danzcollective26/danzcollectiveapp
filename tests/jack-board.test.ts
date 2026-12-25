import assert from 'node:assert/strict'
import { test } from 'node:test'
import { events, follow } from '../src/arcade/jack/board.ts'
import type { View } from '../src/arcade/jack/stage3d.ts'
import { gameReducer, initialGame, type Game } from '../src/snake.ts'

const view = () => ({ board: { key: '', stepMs: 240, lag: 0, trail: [], energy: 0 } }) as unknown as View
const start = (mode: 'classic' | 'maze' = 'classic') => gameReducer(initialGame(mode), { type: 'start' })
const tick = (g: Game) => gameReducer(g, { type: 'tick', random: .1 })

test('the 3D board shows exactly the cells of the game and trails one cell behind', () => {
  const v = view(), a = start(), b = tick(a)
  follow(v, a, null, 1, 240); assert.equal(v.board!.lag, 0)
  follow(v, b, a, 1, 240)
  assert.deepEqual(v.snake, b.snake); assert.equal(v.board!.lag, 1)
  // The cell the tail left keeps the drawn cable whole while it catches up.
  assert.deepEqual(v.board!.trail, [a.snake.at(-1)])
})
test('two moves between frames do not jump; a new game does start clean', () => {
  const v = view(), a = start(), c = tick(tick(a))
  follow(v, a, null, 1, 240); follow(v, c, a, 1, 240)
  assert.equal(v.board!.lag, 2); assert.deepEqual(v.board!.trail, a.snake.slice(-2))
  follow(v, initialGame(), c, 1, 240); assert.equal(v.board!.lag, 0); assert.deepEqual(v.board!.trail, [])
})
test('eating keeps the tail in place and puts the person on the cable', () => {
  let g = start(); const v = view(); follow(v, g, null, 1, 240)
  for (let i = 0; i < 4; i++) { const before = g; g = tick(g); follow(v, g, before, 1, 240); if (g.score) assert.equal(events(g, before, 1, 1)[0].type, 'pick') }
  assert.equal(g.score, 10); assert.deepEqual(v.crew, [{ id: 0, face: 0 }]); assert.equal(v.foods.length, g.foods.length)
})
test('drawing never changes the game: a ranked run keeps its replay', () => {
  let g = gameReducer(initialGame(), { type: 'ranked', mode: 'classic', seed: 77 }); const v = view(), frozen = (x: Game) => Object.freeze({ ...x, snake: Object.freeze([...x.snake]) as Game['snake'], foods: Object.freeze([...x.foods]) as Game['foods'] })
  let plain = g
  for (let i = 0; i < 20 && !g.over; i++) { const before = g; g = frozen(gameReducer(g, { type: 'tick', random: .5 })); follow(v, g, before, 1, 150); plain = gameReducer(plain, { type: 'tick', random: .5 }) }
  assert.equal(g.replay, plain.replay); assert.equal(g.score, plain.score); assert.ok(g.over); assert.equal(v.phase, 'crash')
})
