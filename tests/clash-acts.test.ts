import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ACTS, BEAT, ENTER, sceneKey } from '../src/arcade/clash/acts3d.ts'
import { Buzz } from '../src/arcade/clash/buzz.ts'
import { KO_FRAMES, NO_INPUT, createClash, stepClash, type ClashInput } from '../src/arcade/clash/engine.ts'
import { SCULPTED } from '../src/arcade/clash/sculpt3d.ts'

const ids = Object.keys(ACTS) as (keyof typeof ACTS)[]
test('each of the 12 walks in, wins and loses in their own way', () => {
  assert.deepEqual([...ids].sort(), [...SCULPTED].sort())
  for (const pick of [(id: typeof ids[number]) => ACTS[id].enter[1].rig, (id: typeof ids[number]) => ACTS[id].win.at(-1)!.rig, (id: typeof ids[number]) => ACTS[id].lose.rig]) assert.equal(new Set(ids.map(id => JSON.stringify(pick(id)))).size, 12)
})
test('a win reaches its great pose before the round goes on, and then keeps the beat', () => {
  for (const id of ids) {
    assert.ok(ACTS[id].win.at(-1)!.at < KO_FRAMES - 40)
    const late = ACTS[id].win.at(-1)!.at + BEAT, a = sceneKey(id, 'win', late + 1), b = sceneKey(id, 'win', late + BEAT + 1), c = sceneKey(id, 'win', late + BEAT * 2 + 1)
    assert.notEqual(a, b); assert.equal(a, c); assert.equal(sceneKey(id, 'win', 900, true), sceneKey(id, 'win', 0, true))
    assert.equal(sceneKey(id, 'enter', ENTER), null); assert.equal(sceneKey(id, 'again', ENTER), null)
  }
})

const none = { ...NO_INPUT }
test('the room is quiet in a quiet fight, bursts with a K.O. and never touches the fight', () => {
  const s = createClash({ p1: 'mesm', p2: 'monolito' }), plain = createClash({ p1: 'mesm', p2: 'monolito' }), buzz = new Buzz()
  const step = (a: ClashInput) => { stepClash(s, [a, none]); stepClash(plain, [a, none]); buzz.hear(s.events, s); buzz.step(s, 1) }
  while (s.phase !== 'fight') step(none)
  for (let i = 0; i < 60; i++) step(none)
  assert.ok(buzz.wild < 0.05 && buzz.party < 0.05 && buzz.tense < 0.05 && buzz.entry < 0.1); assert.equal(buzz.word, null)
  for (const x of [s, plain]) { x.fighters[1].hp = 1; x.fighters[0].x = 620; x.fighters[1].x = 780 }
  for (let i = 0; i < 20; i++) step(none)
  assert.ok(buzz.tense > 0.4)
  for (let i = 0; i < 90 && s.phase === 'fight'; i++) step({ ...none, a: i % 12 === 0, x: 1 })
  assert.equal(s.phase, 'ko'); for (let i = 0; i < 40; i++) step(none)
  assert.ok(buzz.party > 0.9); assert.equal(buzz.word, 'K.O.'); assert.deepEqual(s, plain)
  while (s.phase !== 'fight') step(none)
  for (let i = 0; i < 60; i++) step(none)
  assert.ok(buzz.party < 0.05); assert.equal(buzz.word, null)
})
test('with reduced motion nothing pulses', () => {
  const s = createClash({ p1: 'mesm', p2: 'monolito' }), buzz = new Buzz(true), seen = new Set<number>()
  for (let i = 0; i < 90; i++) { stepClash(s, [none, none]); buzz.hear(s.events, s); seen.add(buzz.step(s, 1).pulse) }
  assert.equal(seen.size, 1)
})
