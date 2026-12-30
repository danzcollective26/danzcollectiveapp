import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dareLink, dareText, readDare, verdict, writeDare, type Dare } from '../src/arcade/maleta/dare.ts'
import { mark, months, page, parseDays } from '../src/arcade/maleta/days.ts'
import { createGame } from '../src/arcade/maleta/engine.ts'
import { allDone, featsAfter, HOW, LAP, parseFeats, stickersOf } from '../src/arcade/maleta/feats.ts'
import { GIG_PLACES, PLACES } from '../src/arcade/maleta/places.ts'
import { STICKERS } from '../src/arcade/maleta/stickers.ts'
import { gigLost } from '../src/arcade/maleta/texts.ts'
import { GIGS } from '../src/arcade/maleta/tour.ts'
import { ALL_GIGS, FIRST_MONDAY, isWeek, parseWeeks, WEEKS, weekNow, weekOf, weeksOpen } from '../src/arcade/maleta/weeks.ts'

test('a dare says how you play, what you got and the same pieces, and nothing else', () => {
  const list: Dare[] = [{ mode: 'libre', score: 3107, seed: 0xffffffff }, { mode: 'obstaculos', score: 1, seed: 5 }, { mode: 'dia', score: 900, seed: 20261230 }, { mode: 'gira', at: 3, stars: 2 }, { mode: 'gira', at: GIGS.length, stars: 1 }, { mode: 'bola', at: 59, stars: 3 }]
  for (const d of list) { assert.deepEqual(readDare(writeDare(d), new Date(2026, 11, 30)), d); assert.match(writeDare(d), /^[lohgb]\d{1,6}-[0-9a-z]{1,8}$/) }
  for (const bad of [null, '', 'x3-1', 'g99-2', 'g1-4', 'g0-1', 'b61-1', 'l0-a', 'l99-zzzzzzzz', 'l9999999-1', 'l5-1&juego=otro', '<b>']) assert.equal(readDare(bad), null, String(bad))
  assert.equal(dareLink(list[0], 'https://x.es'), 'https://x.es/maleta?r=l3107-1z141z3'); assert.match(dareText(list[2], ''), /900 puntos en LA MALETA DE HOY/)
})
test('a link does not open the gig of a week that has not come', () => {
  const last = `g${GIGS.length + 2}-3`; assert.equal(readDare(last, new Date(2026, 11, 30)), null); assert.ok(readDare(last, new Date(2027, 0, 4)))
  assert.match(dareText({ mode: 'gira', at: 0, stars: 2 }, 'EL GARAJE'), /LA MALETA/)
})
test('the one who was dared knows who wins and by how much', () => {
  const d: Dare = { mode: 'libre', score: 1000, seed: 1 }; assert.deepEqual([verdict(d, 1200).won, verdict(d, 1000).won, verdict(d, 999)], [true, true, { won: false, text: 'TE GANA POR 1 PUNTO' }])
  assert.equal(verdict({ mode: 'gira', at: 0, stars: 1 }, 3).text, 'LE HAS GANADO POR 2 ESTRELLAS')
})
test('the calendar keeps the best of each day and starts from the mark that was there', () => {
  let days = parseDays('{"20261229":500,"20261301":9,"hola":3,"20261228":-4}', { day: 20261230, best: 700 }); assert.deepEqual(days, { 20261229: 500, 20261230: 700 })
  days = mark(days, 20261230, 600); assert.equal(days[20261230], 700); assert.equal(mark(days, 20261230, 900)[20261230], 900); assert.deepEqual(parseDays('no'), {})
  assert.deepEqual(months({ 20261115: 1 }, 20270102), [202611, 202612, 202701]); assert.deepEqual(months({}, 20261230), [202612])
  const december = page(202612); assert.equal(december.indexOf(20261201), 1, 'the first of December of 2026 is a Tuesday'); assert.equal(december.at(-1), 20261231); assert.equal(page(202802).at(-1), 20280229)
})
test('a gig every Monday, and the ones before stay open', () => {
  assert.equal(FIRST_MONDAY.getDay(), 1); const on = (d: number) => new Date(2026, 11, 28 + d, 23, 59)
  assert.deepEqual([0, 6, 7, 13, 14].map(d => weekOf(on(d))), [0, 0, 1, 1, 2]); assert.equal(weekOf(new Date(2026, 5, 1)), 0); assert.deepEqual(weeksOpen(on(15)), [2, 1, 0])
  assert.equal(weeksOpen(new Date(2030, 0, 1)).length, WEEKS.length); assert.equal(weekNow(new Date(2027, 4, 17)), 0, 'after the last one they come round again'); assert.deepEqual(weeksOpen(new Date(2027, 4, 24)).slice(0, 2), [1, 19]); assert.equal(weekOf(new Date(2027, 2, 29, 0, 5)), 13, 'the change of clock does not move it')
  for (const [i, g] of WEEKS.entries()) { assert.ok(g.place && PLACES[g.place], g.name); assert.ok(g.stars[0] > g.stars[1] && g.stars[1] > 0 && g.pieces > g.stars[0], g.name); assert.ok(isWeek(GIGS.length + i)); assert.equal(ALL_GIGS[GIGS.length + i], g); createGame(g.seed, g) }
  assert.equal(new Set(ALL_GIGS.map(g => g.name)).size, ALL_GIGS.length); assert.deepEqual(parseWeeks('[1,9,null,2]').slice(0, 4), [1, 3, 0, 2])
})
test('every gig of the tour is somewhere else and has its own way of losing', () => {
  assert.equal(new Set(GIG_PLACES).size, GIGS.length); assert.equal(new Set(GIGS.map((_, i) => gigLost(i, 0))).size, GIGS.length); assert.ok(gigLost(20, 3))
})
test('nine stickers: six zones, a Yeppo, a lap and the tour', () => {
  assert.equal(HOW.length, STICKERS.length); const none = parseFeats(null), g = { made: [0, 0, 0, 0, 0, 0, 1], doubles: 0, drops: 40 }
  assert.deepEqual(featsAfter(none, g, false), { yeppo: 1, lap: 0 }); assert.deepEqual(featsAfter(none, { ...g, doubles: 1 }, false), { yeppo: 2, lap: 0 }); assert.deepEqual(featsAfter({ yeppo: 2, lap: 0 }, { ...g, drops: LAP }, true), { yeppo: 2, lap: 1 })
  const shots = Array(60).fill(1), tour = Array(15).fill(3); assert.deepEqual(stickersOf(shots, tour, { yeppo: 0, lap: 2 }), [1, 1, 1, 1, 1, 1, 0, 2, 2])
  assert.ok(allDone(tour, shots)); shots[59] = 0; assert.ok(!allDone(tour, shots)); assert.deepEqual(parseFeats('{"yeppo":7,"lap":"x"}'), { yeppo: 2, lap: 0 })
})
