import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CUT_WINDOW, NO_INPUT, createClash, stepClash, type ClashEvent, type ClashInput, type ClashState } from '../src/arcade/clash/engine.ts'
import { FIGHTERS, FIGHTER_IDS, type FighterDef } from '../src/arcade/clash/fighters.ts'

import { RIVALRIES, talkOf } from '../src/arcade/clash/rivals.ts'
import { LAYERS } from '../src/arcade/clash/scenery.ts'

type Id = FighterDef['id']
const N = NO_INPUT, press = (p: Partial<ClashInput>): ClashInput => ({ ...N, ...p })
function ready(p1: Id, p2: Id, gap: number) {
  const s = createClash({ p1, p2 })
  for (let i = 0; i < 600 && s.phase !== 'fight'; i++) stepClash(s, [N, N])
  s.fighters[0].x = 700 - gap / 2; s.fighters[1].x = 700 + gap / 2
  stepClash(s, [N, N]); return s
}
function play(s: ClashState, frames: number, p1: (i: number) => ClashInput = () => N, p2: (i: number) => ClashInput = () => N) {
  const events: ClashEvent[] = []
  for (let i = 0; i < frames; i++) { stepClash(s, [p1(i), p2(i)]); events.push(...s.events) }
  return events
}
const at = (frame: number, p: Partial<ClashInput>) => (i: number) => i === frame ? press(p) : N
const lost = (s: ClashState, i: 0 | 1 = 1) => FIGHTERS[s.fighters[i].def].health - s.fighters[i].hp

test('every fighter has a rule of its own, with a name and one line that explains it', () => {
  assert.equal(new Set(FIGHTER_IDS.map(id => FIGHTERS[id].perk.name)).size, 12)
  for (const id of FIGHTER_IDS) assert.ok(FIGHTERS[id].perk.how.length > 20 && FIGHTERS[id].perk.how.length < 90, id)
})

test('A MEDIDA: the same blow hurts more from far away', () => {
  const hit = (gap: number) => { const s = ready('juanfranela', 'monolito', gap); play(s, 30, at(0, { x: 1, a: true })); return lost(s) }
  assert.equal(hit(150), 98); assert.equal(hit(190), Math.round(98 * 1.2))
})

test('AL COMPÁS: one attack on the beat is enough and the counter comes out earlier', () => {
  const start = (id: Id, late: number) => { const s = ready(id, 'monolito', 400); while ((s.frame + 1 - late) % 30) stepClash(s, [N, N]); const before = s.frame; for (let i = 0; i < 40; i++) { stepClash(s, [i ? N : press({ x: 1, b: true }), N]); if (s.events.some(e => e.type === 'swing')) return { frames: s.frame - before, beat: s.fighters[0].moveOnBeat } } return null }
  const on = start('chicharro', 0)!, off = start('chicharro', 15)!
  assert.ok(on.beat); assert.ok(!off.beat); assert.equal(off.frames - on.frames, FIGHTERS.chicharro.perk.beat)
  assert.ok(!start('mesm', 0)!.beat)
})

test('SEGUNDA FASE: one more jump in the air, and only with a new press', () => {
  const top = (id: Id, up: (i: number) => boolean) => { const s = ready(id, 'monolito', 500); let y = 0; for (let i = 0; i < 90; i++) { stepClash(s, [up(i) ? press({ y: -1 }) : N, N]); y = Math.max(y, s.fighters[0].y) } return y }
  const twice = (i: number) => i < 4 || (i > 14 && i < 18) || (i > 30 && i < 34)
  assert.ok(top('luismisil', twice) > top('luismisil', i => i < 25) + 40)
  assert.equal(top('mesm', twice), top('mesm', i => i < 4))
})
test('the missile climbs towards a rival in the air', () => {
  const s = ready('luismisil', 'monolito', 600); play(s, 16, at(0, { b: true })); const y = s.projectiles[0].y
  s.fighters[1].y = 200; s.fighters[1].vy = 6; play(s, 12); assert.ok(s.projectiles[0].y > y + 10)
})

test('TODO TIENE PRECIO: a special that landed chains another one for 25 HYPE', () => {
  const chain = (hype: number, id: Id = 'mesm') => { const s = ready(id, 'monolito', 130); s.fighters[0].hype = hype; const events = play(s, 60, i => i === 0 ? press({ x: 1, b: true }) : i > 16 && i % 2 ? press({ b: true }) : N); return { bought: events.some(e => e.type === 'buy'), shot: events.some(e => e.type === 'projectile'), s } }
  const rich = chain(60); assert.ok(rich.bought && rich.shot)
  assert.ok(!chain(5).bought); assert.ok(!chain(60, 'alpixel').bought)
})

test('SANGRE FRÍA: RON007 has a wider window for the CORTE', () => {
  // The rival's jab touches on its fifth frame; the guard goes up `early` frames before.
  const cut = (id: Id, early: number) => { const s = ready(id, 'jokannon', 120); s.fighters[0].x = 70; s.fighters[1].x = 190; const events = play(s, 40, i => i >= 24 - early ? press({ x: -1 }) : N, at(20, { a: true })); return events.some(e => e.type === 'cut') }
  const wide = CUT_WINDOW + 2
  assert.ok(cut('roncero', wide)); assert.ok(!cut('juanfranela', wide)); assert.ok(cut('juanfranela', CUT_WINDOW - 2))
})

test('CAPA SOBRE CAPA, OFERTA IRRECHAZABLE and PUERTA CERRADA: combos, guard and pushes', () => {
  const third = (id: Id) => { const s = ready(id, 'monolito', 120); s.fighters[1].combo = 3; s.fighters[1].state = 'hitstun'; s.fighters[1].stun = 40; return play(s, 20, at(0, { x: 1, a: true })).find(e => e.type === 'hit')?.value }
  assert.equal(third('jokannon'), Math.round(93 * 0.82)); assert.equal(third('mesm'), Math.round(86 * 0.7))
  const guard = (id: Id) => { const s = ready(id, 'alpixel', 120); s.fighters[0].x = 1210; s.fighters[1].x = 1330; play(s, 28, at(20, { a: true }), () => press({ x: 1 })); return 100 - s.fighters[1].guard }
  assert.ok(guard('cosanostra') > guard('leonidas') * 1.2)
  const pushed = (id: Id) => { const s = ready('jokannon', id, 165), x = s.fighters[1].x; play(s, 40, at(0, { x: 1, a: true })); return s.fighters[1].x - x }
  assert.ok(pushed('monolito') < pushed('mesm') * 0.7)
})

test('FICHAJE CERRADO: grabs from where the others cannot', () => {
  const grab = (id: Id) => play(ready(id, 'monolito', 138), 30, at(0, { x: 1, a: true })).some(e => e.type === 'throw')
  assert.ok(grab('leonidas')); assert.ok(!grab('mesm'))
})

test('CARGA PESADA: the flight case takes a blow and lands', () => {
  const s = ready('bauldozer', 'mesm', 130), events = play(s, 40, at(0, { x: 1, a: true }), at(2, { a: true }))
  assert.ok(events.some(e => e.type === 'armor' && e.player === 0)); assert.ok(events.some(e => e.type === 'hit' && e.player === 0))
})

test('BUMERÁN: the axe comes back, hits again from behind and never twice on the same trip', () => {
  const s = ready('tomyhawk', 'luismisil', 380)
  // The rival jumps the axe on its way out and is hit on the way back, for half.
  const events = play(s, 200, at(0, { b: true }), i => i > 22 && i < 26 ? press({ y: -1 }) : N)
  const hits = events.filter(e => e.type === 'hit')
  assert.equal(hits.length, 1); assert.equal(hits[0].value, 35); assert.ok(events.some(e => e.type === 'back')); assert.equal(s.projectiles.length, 0)
  const still = play(ready('tomyhawk', 'monolito', 400), 200, at(0, { b: true }))
  assert.deepEqual(still.filter(e => e.type === 'hit').map(e => e.value), [70]); assert.ok(still.some(e => e.type === 'back'))
})

test('GLITCH: a dash goes through the rival and ends behind them', () => {
  const cross = (id: Id) => { const s = ready(id, 'monolito', 130); play(s, 30, i => i === 0 || i === 3 ? press({ x: 1 }) : N); return s.fighters[0].x > s.fighters[1].x }
  assert.ok(cross('alpixel')); assert.ok(!cross('jokannon'))
})

test('six rivalries cover the twelve, and each pair has its own question, answer and last word', () => {
  assert.deepEqual(RIVALRIES.flatMap(r => r.pair).sort(), [...FIGHTER_IDS].sort())
  for (const { pair: [a, b], talk, last } of RIVALRIES) {
    assert.deepEqual(talkOf(a, b), { intro: talk[0], win: last[0], rivals: true, answers: false })
    assert.deepEqual(talkOf(b, a), { intro: talk[1], win: last[1], rivals: true, answers: true })
    for (const line of [...talk, ...last]) assert.ok(line.length <= 40, line)
  }
  assert.equal(talkOf('mesm', 'mesm').rivals, false)
  assert.equal(talkOf('mesm', 'alpixel').win, FIGHTERS.mesm.quotes.win)
})

test('the three places exist in the retro look too', () => {
  for (const name of ['pista', 'estudio', 'puerta'] as const) assert.ok(LAYERS[name].length > 1, name)
})
