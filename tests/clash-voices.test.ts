import assert from 'node:assert/strict'
import test from 'node:test'
import { FIGHTERS } from '../src/arcade/clash/fighters.ts'
import type { ClashEvent } from '../src/arcade/clash/engine.ts'
import { FREEZE, MATTER, SIGNATURE, TAIL, type Kit } from '../src/arcade/clash/signatures.ts'
import { RECORDED, lineFor } from '../src/arcade/clash/voices.ts'

const written = (play: (k: Kit) => void) => { const notes: { kind: string; hertz: number; from: number; to: number }[] = []; play({
  tone: (f, _end, long, _v, _t, at = 0) => { notes.push({ kind: 'tone', hertz: f, from: at, to: at + long }) }, burst: (long, _v, f, at = 0) => { notes.push({ kind: 'burst', hertz: f, from: at, to: at + long }) },
}); return notes }

test('every fighter starts their DROP in their own way, inside the freeze and where a phone can play it', () => {
  const all = Object.keys(FIGHTERS) as (keyof typeof FIGHTERS)[], seen = new Set<string>()
  for (const id of all) {
    const notes = written(SIGNATURE[id]); seen.add(JSON.stringify(notes)); assert.ok(notes.length >= 3, id)
    assert.ok(notes.every(n => n.hertz >= 300), id); assert.ok(Math.min(...notes.map(n => n.from)) < 0.02 && Math.max(...notes.map(n => n.to)) <= FREEZE + 0.03, id)
    assert.ok(MATTER[id])
  }
  assert.equal(seen.size, 12)
  for (const m of ['metal', 'tela', 'chispa'] as const) assert.ok(Math.max(...written(k => TAIL[m](k, 1)).map(n => n.to)) >= 0.15, m)
})

const ev = (type: ClashEvent['type'], o: Partial<ClashEvent> = {}): ClashEvent => ({ type, player: 0, x: 0, y: 0, ...o }), cast = ['mesm', 'leonidas'] as const

test('nobody has recorded yet: no line and nothing to download', () => {
  assert.deepEqual(RECORDED, {}); assert.equal(lineFor([ev('super'), ev('ko')], cast, { hits: 0 }), null)
})

test('with recordings, the most important line is said, takes take turns and moans are one in three', () => {
  const recorded = { mesm: ['drop', 'gana'], leonidas: ['quejido-1', 'quejido-2', 'caida'], club: ['ko', 'ronda1'] }, count = { hits: 0 }, say = (...l: ClashEvent[]) => { const x = lineFor(l, cast, count, recorded); return x && `${x.who}/${x.clip}` }
  assert.equal(say(ev('hit'), ev('super')), 'mesm/drop'); assert.equal(say(ev('ko', { value: 0 })), 'club/ko'); assert.equal(say(ev('round', { value: 1 })), 'club/ronda1'); assert.equal(say(ev('round', { value: 2 })), null); assert.equal(say(ev('over')), 'mesm/gana')
  const moans = Array.from({ length: 12 }, () => say(ev('hit'))).filter(Boolean)
  assert.equal(moans.length, 4); assert.equal(new Set(moans).size, 2)
})
