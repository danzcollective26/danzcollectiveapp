import assert from 'node:assert/strict'
import { test } from 'node:test'
import { packChallenge, unpackChallenge } from '../src/arcade/jack/challenge.ts'
import { MODS, type FugaProgress } from '../src/arcade/jack/engine.ts'
import { noExtras, paceMs, spendShield, stepExtras, wouldCrash } from '../src/arcade/jack/practice.ts'
import { retroEvents } from '../src/arcade/jack/retroAudio.ts'
import { CABLES, JACKS, unlocked } from '../src/arcade/jack/skins.ts'
import { nextLevel, type Level } from '../src/arcade/jack/volume.ts'
import { gameReducer, initialGame, type Game } from '../src/snake.ts'

const start = () => gameReducer(initialGame(), { type: 'start' })
const tick = (g: Game) => gameReducer(g, { type: 'tick', random: .3 })

test('a challenge survives the link and rubbish does not', () => {
  for (const c of [{ seed: 1, score: 10, mod: null }, { seed: 99999999, score: 123456, mod: MODS[0].id }]) assert.deepEqual(unpackChallenge(packChallenge(c)), c)
  for (const bad of [null, '', 'j1-0-0-a', 'j1-a-9-a', 'j2-a-0-a', 'j1-a-0-', 'j1-a-0-a<b>', 'j1-zzzzzz-0-zzzzzz']) assert.equal(unpackChallenge(bad), null, String(bad))
})
test('the first jack and cable are always open, the rest are earned and announced once', () => {
  const none: FugaProgress = { best: 0, room: 0, ties: 0, nights: 0, rooms: Array(8).fill(0) as number[] }, all = { ...none, ties: 25, nights: 3, rooms: Array(8).fill(1) as number[] }
  assert.deepEqual([...JACKS, ...CABLES].filter(x => x.open(none)).map(x => x.id), ['oro', 'negro'])
  assert.equal(unlocked(none, all).length, JACKS.length + CABLES.length - 2); assert.deepEqual(unlocked(all, all), [])
})
test('the volume goes down step by step and round again', () => { let v: Level = 3; const seen = [1, 2, 3, 4].map(() => (v = nextLevel(v))); assert.deepEqual(seen, [2, 1, 0, 3]) })
test('practice runs at the pace of the competition, calm keeps the old one, and ranked ignores calm', () => {
  const g = initialGame(); assert.equal(paceMs(g, false), 150); assert.equal(paceMs(g, true), 240)
  assert.equal(paceMs(gameReducer(g, { type: 'ranked', mode: 'classic', seed: 5 }), true), 150)
})
test('things on the floor never touch the game; the tape stops one crash and is spent', () => {
  let g = start(), x = noExtras(); const frozen = () => Object.freeze(g)
  while (g.steps < 41 && !g.over) { const dir = wouldCrash(g) ? ({ right: 'down', down: 'left', left: 'up', up: 'right' } as const)[g.direction] : null; g = dir ? gameReducer(g, { type: 'input', direction: dir, random: .3 }) : tick(g); x = stepExtras(x, frozen(), .6) }
  assert.ok(x.item, 'something appears after forty cells'); assert.ok(![...g.snake.slice(1), ...g.walls, ...g.foods].some(p => p.x === x.item!.x && p.y === x.item!.y))
  x = stepExtras({ ...x, item: { ...g.snake[0], kind: 'cinta', until: 1e9 } }, g, .1); assert.ok(x.shield); assert.equal(x.said!.kind, 'cinta')
  x = spendShield(x); assert.equal(x.shield, false); assert.equal(x.said!.kind, 'salvado')
  assert.deepEqual(stepExtras(x, initialGame(), .1), noExtras())
})
test('a wall ahead is seen exactly when the next step would end the run', () => {
  let g = start(); for (let i = 0; i < 40 && !g.over; i++) { const crash = wouldCrash(g); g = tick(g); assert.equal(g.over, crash) } assert.ok(g.over)
})
test('RETRO beeps once per thing that happens and stays quiet when paused or restarted', () => {
  const g = start(), next = tick(g); assert.deepEqual(retroEvents(next, g), ['walk']); assert.deepEqual(retroEvents(next, next), [])
  assert.deepEqual(retroEvents(gameReducer(next, { type: 'pause' }), next), []); assert.deepEqual(retroEvents(initialGame(), next), [])
  assert.deepEqual(retroEvents({ ...next, over: true, running: false }, next), ['over']); assert.deepEqual(retroEvents({ ...next, score: 10 }, next), ['eat']); assert.deepEqual(retroEvents({ ...next, score: 50 }, { ...next, score: 40 }), ['level'])
})
