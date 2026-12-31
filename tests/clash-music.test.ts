import test from 'node:test'
import assert from 'node:assert/strict'
import { CALM, DROP_BEATS, VENUES, dropAlive, fightOf, loop, moveAt, tuneAt, score, sectionOf, type Section } from '../src/arcade/clash/music.ts'
import { HYPE_MAX, createClash } from '../src/arcade/clash/engine.ts'

const PLACES = ['pista', 'estudio', 'puerta'] as const, SECTIONS: Section[] = [0, 1, 2, 3, 'drop']

test('every beat of every section has a drum on it, so AL BEAT can always be heard', () => {
  for (const place of PLACES) for (const section of SECTIONS) for (let beat = 0; beat < 64; beat++) {
    const notes = score(place, section, beat)
    assert.ok(notes.some(n => n.at === 0 && (n.part === 'kick' || n.part === 'clap') && n.vol >= 0.3), `${place} ${section} ${beat}`)
    for (const n of notes) { assert.ok(n.at >= 0 && n.at < 4 && n.vol > 0 && n.vol <= 0.9); assert.equal(n.freq === undefined, !['bass', 'stab', 'lead'].includes(n.part)); if (n.freq) assert.ok(n.freq > 60 && n.freq < 4000, `${place} ${section} ${n.part} ${n.freq}`) }
  }
})

test('the music grows with the danger and each place has its own', () => {
  const load = (place: typeof PLACES[number], section: Section) => { let n = 0; for (let beat = 0; beat < DROP_BEATS; beat++) n += score(place, section, beat).length; return n }
  for (const place of PLACES) for (let i = 1; i < SECTIONS.length; i++) assert.ok(load(place, SECTIONS[i]) > load(place, SECTIONS[i - 1]), `${place} ${SECTIONS[i]}`)
  const tune = (place: typeof PLACES[number]) => JSON.stringify(Array.from({ length: 32 }, (_, beat) => score(place, 2, beat)))
  assert.equal(new Set(PLACES.map(tune)).size, 3); assert.equal(tune('pista'), tune('pista'))
  assert.equal(new Set(PLACES.map(p => VENUES[p].root)).size, 3)
})

test('the section follows life, HYPE and the deciding round', () => {
  assert.equal(sectionOf(CALM, 0), 0); assert.equal(sectionOf(CALM, 20), 1)
  assert.equal(sectionOf({ ...CALM, life: 0.5 }, 20), 2); assert.equal(sectionOf({ ...CALM, decider: true }, 20), 2)
  assert.equal(sectionOf({ ...CALM, hype: 1 }, 20), 3); assert.equal(sectionOf({ ...CALM, life: 0.2 }, 20), 3)
  const s = createClash({ p1: 'mesm', p2: 'leonidas' }); assert.deepEqual(fightOf(s), CALM)
  s.fighters[1].hype = HYPE_MAX; s.fighters[0].rounds = s.fighters[1].rounds = 1; assert.deepEqual(fightOf(s), { life: 1, hype: 1, decider: true })
  s.training = true; assert.deepEqual(fightOf(s), CALM)
})

test('menu, victory and defeat sound different', () => {
  for (const place of PLACES) assert.equal(new Set((['menu', 'win', 'lose'] as const).map(w => JSON.stringify(Array.from({ length: 32 }, (_, b) => loop(w, place, b))))).size, 3)
})

test('each place has a tune of eight notes that comes round every eight bars and goes with the chord', () => {
  for (const place of PLACES) {
    assert.equal(VENUES[place].tune.length, 8)
    const heard = (from: number) => JSON.stringify(Array.from({ length: 32 }, (_, i) => score(place, 2, from + i).filter(n => n.part === 'lead')))
    assert.equal(heard(32), heard(64)); assert.notEqual(JSON.stringify([0, 1, 2, 3, 4, 5, 6, 7].map(b => tuneAt(place, b))), JSON.stringify([8, 9, 10, 11, 12, 13, 14, 15].map(b => tuneAt(place, b))))
    // Also when the floor holds its breath, and in the quiet part.
    for (const section of [1, 2, 3, 'drop'] as Section[]) for (let beat = 0; beat < 32; beat++) assert.equal(score(place, section, beat).some(n => n.part === 'lead'), tuneAt(place, beat).length > 0, `${place} ${section} ${beat}`)
    for (const scene of ['menu', 'win', 'lose'] as const) assert.ok(Array.from({ length: 16 }, (_, b) => loop(scene, place, b)).flat().some(n => n.part === 'lead'))
  }
  // No note half a tone away from the chord; at the door that rub is on purpose.
  for (const place of ['pista', 'estudio'] as const) for (const [, n] of [...VENUES[place].tune, [0, VENUES[place].ask], [0, VENUES[place].reply]]) for (const c of VENUES[place].chord) assert.ok(![1, 11].includes(((n - c) % 12 + 12) % 12), `${place} ${n} ${c}`)
  assert.equal(moveAt('estudio', 8), 5); assert.equal(moveAt('estudio', 40), 5)
})

test('a DROP is on its way until it can no longer land', () => {
  const s = createClash({ p1: 'mesm', p2: 'leonidas' }), f = s.fighters[0]; assert.equal(dropAlive(s), false)
  f.move = 'super'; f.frame = 5; assert.equal(dropAlive(s), true); f.frame = 60; assert.equal(dropAlive(s), false)
})
