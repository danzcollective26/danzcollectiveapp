import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createAudio } from '../src/arcade/maleta/audio.ts'
import { FROM, nextDay, specialOf } from '../src/arcade/maleta/daily.ts'
import { createGame, pieceAt, topOf } from '../src/arcade/maleta/engine.ts'
import { lastSlot, pack, putSlot, unpack, type Slots } from '../src/arcade/maleta/saved.ts'
import { inOrder, leave, openTill, parseSkips, tried, triesOf, TRIES, upNext } from '../src/arcade/maleta/skips.ts'

test('LA DE HOY has a character for each weekday, the same for everybody, and older days stay as they were', () => {
  assert.equal(specialOf(FROM - 1).mods, null); assert.equal(specialOf(20270101).name, 'VIERNES MOVIDO'); assert.equal(specialOf(20270108), specialOf(20270101))
  assert.equal(new Set(Array.from({ length: 7 }, (_, d) => specialOf(20270104 + d).name)).size, 7); assert.equal(nextDay(20261231), 20270101); assert.equal(nextDay(20270228), 20270301)
  assert.equal(topOf(createGame(1, null, [], Infinity, specialOf(20270103).mods)), 9.4)
  const thursday = { seed: 20270107, mods: specialOf(20270107).mods }; assert.deepEqual([8, 17, 26].map(i => pieceAt(thursday, i).kind), ['junk', 'junk', 'junk'])
})

test('a case of a special day opens again as it was', () => {
  const mods = specialOf(20270102).mods, fresh = () => createGame(20270102, null, [], Infinity, mods), g = fresh(); g.drops = 12; g.score = 40
  const back = unpack(pack(g, 0, 20270102)!, fresh())!; assert.equal(back.score, 40); assert.equal(back.twist?.bars?.length, 1); assert.equal(back.mods, mods)
})

test('after many tries a gig is left for later, the next one opens and the way comes back to it', () => {
  let s = parseSkips('{broken'); for (let i = 0; i < TRIES; i++) s = tried(s, 'gira', 2, false); assert.equal(triesOf(s, 'gira', 2), TRIES); assert.equal(triesOf(s, 'bola', 2), 0)
  assert.equal(triesOf(tried(s, 'gira', 2, true), 'gira', 2), 0); s = leave(leave(s, 'gira', 2), 'gira', 2); assert.deepEqual(s.gira, [2]); assert.deepEqual(parseSkips(JSON.stringify(s)), s)
  assert.equal(openTill([3, 1, 0, 0, 0]), 2); assert.equal(openTill([3, 1, 0, 0, 0], [2]), 3); assert.equal(upNext([3, 1, 0, 2, 0], [2]), 4); assert.equal(upNext([3, 1, 0, 2, 1], [2]), 2)
  assert.deepEqual(inOrder('[3,0,2,1]', 5, [1]), [3, 0, 2, 1, 0]); assert.deepEqual(inOrder('[3,0,2,1]', 5), [3, 0, 0, 0, 0])
})

test('the games without levels are never thrown away to make room for levels', () => {
  const g = createGame(5); g.drops = 4; const slot = pack(g, 0, null)!; let slots: Slots = putSlot({}, 'libre', 0, slot, 1); slots = putSlot(slots, 'dia', 0, slot, 2)
  for (let i = 0; i < 20; i++) slots = putSlot(slots, 'bola', i, slot, 10 + i); assert.ok(lastSlot(slots, 'libre') && lastSlot(slots, 'dia')); assert.equal(Object.keys(slots).filter(k => k.startsWith('bola')).length, 8)
})

test('without sound there is no audio engine at all, and turning it on starts the tune', () => {
  let engines = 0; const g = globalThis as Record<string, unknown>, before = g.window; g.window = { AudioContext: class { constructor() { engines++; throw new Error('no engine in tests') } }, setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, clearTimeout() {} }
  try { const a = createAudio(); a.set('nada'); a.start(0); a.tap(); a.resume(); assert.equal(engines, 0); a.set('todo'); a.resume(); assert.equal(engines, 1); a.dispose() } finally { g.window = before }
})
