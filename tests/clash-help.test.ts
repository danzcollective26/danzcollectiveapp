import assert from 'node:assert/strict'
import { test } from 'node:test'
import { levelName, profileAt } from '../src/arcade/clash/ai.ts'
import { NO_INPUT, createClash, stepClash, type ClashEvent } from '../src/arcade/clash/engine.ts'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'
import { easyChain, moveList, newTally, tallyUp, tipFor } from '../src/arcade/clash/help.ts'

test('on FÁCIL three GOLPE in a row end in the heavy one; without help they do not', () => {
  const play = (help: boolean, every: number) => {
    const s = createClash({ p1: 'chicharro', p2: 'roncero', training: true }), hits: string[] = []
    s.fighters[0].x = 600; s.fighters[1].x = 715
    for (let i = 0; i < 110; i++) {
      const press = { ...NO_INPUT, a: i % every < 2 }
      stepClash(s, [help ? easyChain(s, press) : press, NO_INPUT])
      for (const e of s.events) if (e.type === 'hit') hits.push(e.slot!)
    }
    return hits
  }
  // Whatever the rhythm of the thumb.
  for (const every of [8, 12, 18, 22]) { assert.deepEqual(play(true, every).slice(0, 3), ['jab', 'jab', 'heavy'], `every ${every}`); assert.ok(!play(false, every).includes('heavy')) }
})

test('the advice after losing comes from what happened', () => {
  const s = createClash({ p1: 'chicharro', p2: 'roncero' }), e = (type: ClashEvent['type'], extra: Partial<ClashEvent> = {}): ClashEvent => ({ type, player: 1, x: 0, y: 0, ...extra })
  const tip = (...events: ClashEvent[]) => { const t = newTally(); tallyUp(t, s, [...events, e('block'), e('block'), e('block')]); return tipFor(t) }
  const many = (n: number, x: ClashEvent) => Array.from({ length: n }, () => x)
  assert.match(tip(...many(4, e('throw'))), /agarrado/); assert.match(tip(...many(6, e('hit', { slot: 'low' }))), /agachado/); assert.match(tip(...many(4, e('hit', { slot: 'air' }))), /Abajo \+ ESPECIAL/)
  assert.match(tip(...many(5, e('hit', { slot: 'special', by: 'roncero' }))), /disparos/); assert.match(tip(...many(20, e('swing', { player: 0, slot: 'jab' }))), /Repites/)
  assert.match(tip(), /sigue con/); assert.match(tipFor(newTally()), /bloquear/)
})

test('every fighter has its full list of moves, and the level goes up without steps', () => {
  for (const id of FIGHTER_IDS) { const list = moveList(id); assert.equal(list.length, 9); assert.ok(list.every(m => m.name && m.how), id) }
  for (let l = 0.1; l <= 2; l += 0.1) { const a = profileAt(l - 0.1), b = profileAt(l); assert.ok(b.delay <= a.delay && b.block >= a.block && b.punish >= a.punish && b.idle <= a.idle) }
  assert.deepEqual([0, 0.3, 0.6, 0.9, 2].map(levelName), ['facil', 'facil', 'normal', 'dificil', 'dificil'])
  assert.ok(profileAt(2).delay >= 12, 'nobody reacts faster than a person')
})
