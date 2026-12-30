import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aim, createGame, drop, STEP, step, takeEvents, type Game } from '../src/arcade/maleta/engine.ts'
import { CHANGE, OBSTACLES } from '../src/arcade/maleta/obstacles.ts'
import { GIG_PLACES, hourOf, NIGHT, nightAt, placeOfDay, PLACES, ZONE_PLACES } from '../src/arcade/maleta/places.ts'
import { pack, parseSlots, unpack, writeSlots } from '../src/arcade/maleta/saved.ts'
import { SHOT_LEVELS, ZONE_LINES, ZONE_NEWS, ZONES } from '../src/arcade/maleta/shotLevels.ts'
import { createShots, shoot, stepShots } from '../src/arcade/maleta/shots.ts'
import { caseFor, isOpen, parseSkin, SKINS } from '../src/arcade/maleta/skins.ts'
import { shotEnd, shotNote } from '../src/arcade/maleta/texts.ts'
import { GIGS } from '../src/arcade/maleta/tour.ts'
import { parseSound } from '../src/arcade/maleta/audio.ts'

const play = (g: Game, drops: number, from = 0) => { for (let i = from; i < from + drops; i++) { aim(g, 1 + i * 2.7 % 8); drop(g); for (let t = 0; t < .9; t += STEP) step(g) } takeEvents(g) }
const again = (g: Game, gig: number, fresh: Game, day: number | null = null) => unpack(parseSlots(writeSlots({ x: pack(g, gig, day)! })).x, fresh)

test('a game left halfway goes on with the same pieces, points and what comes next', () => {
  const g = createGame(4242); play(g, 14); const b = again(g, 0, createGame(99))!
  assert.equal(b.score, g.score); assert.equal(b.pieces.length, g.pieces.length); assert.equal(b.drops, 14); assert.deepEqual(b.made, g.made)
  play(g, 6, 14); play(b, 6, 14); assert.equal(b.drops, g.drops); assert.deepEqual([b.current, b.next], [g.current, g.next]); assert.ok(Math.abs(b.score - g.score) < g.score * .5 + 40)
})
test('gigs, obstacles and LA BOLA take their rules from the code, not from what was saved', () => {
  const gig = createGame(GIGS[3].seed, GIGS[3]); play(gig, 4); assert.equal(again(gig, 3, createGame(GIGS[3].seed, GIGS[3]))?.rules, GIGS[3])
  assert.equal(again(gig, 3, createGame(GIGS[4].seed, GIGS[4])), null, 'the game of another gig does not fit')
  const hard = createGame(7, null, OBSTACLES, CHANGE); play(hard, CHANGE + 2); assert.equal(again(hard, 0, createGame(8, null, OBSTACLES, CHANGE))?.twist, hard.twist)
  const i = 12, ball = createShots(SHOT_LEVELS[i]); aim(ball, 5); shoot(ball); for (let t = 0; t < 1; t += STEP) stepShots(ball)
  if (ball.phase === 'playing') assert.deepEqual(again(ball, i, createShots(SHOT_LEVELS[i]))?.shots?.inside, ball.shots!.inside)
})
test('nothing to go on with: not started, over, broken or from other rules', () => {
  const g = createGame(1); assert.equal(pack(g, 0, null), null); play(g, 3); const slot = pack(g, 0, null)!
  assert.equal(unpack({ ...slot, rules: 0 }, createGame(1)), null); assert.equal(unpack({ ...slot, game: { ...slot.game, pieces: [{ id: 1 }] } }, createGame(1)), null)
  assert.equal(unpack({ ...slot, game: { ...slot.game, score: 'x' } }, createGame(1)), null); g.phase = 'over'; assert.equal(pack(g, 0, null), null)
  for (const raw of [null, '', '{oops', '[]', '7']) assert.deepEqual(parseSlots(raw), {})
})
test('every zone and every gig opens somewhere, and the night always moves on', () => {
  assert.equal(GIG_PLACES.length, GIGS.length); for (const id of [...GIG_PLACES, ...ZONE_PLACES]) assert.ok(PLACES[id])
  for (const list of [ZONES, ZONE_LINES, ZONE_NEWS]) assert.equal(list.length, ZONE_PLACES.length)
  assert.equal(new Set(Array.from({ length: 10 }, (_, d) => placeOfDay(20261220 + d))).size, 10)
  assert.equal(hourOf(0), '00:06'); assert.equal(hourOf(59), '06:00')
  assert.equal(nightAt(NIGHT - 1).place, null); assert.equal(nightAt(NIGHT).place, 'cola'); assert.deepEqual([nightAt(999).place, nightAt(999).hour], ['seis', '06:00'])
  assert.notEqual(nightAt(0, CHANGE).place, nightAt(CHANGE, CHANGE).place)
})
test('the stars of LA BOLA open cases, and an old or odd one falls back to the usual', () => {
  const neon = SKINS.find(s => s.id === 'neon')!; assert.equal(isOpen(neon, [], 59), false); assert.equal(isOpen(neon, [], 60), true)
  assert.equal(caseFor(58, 61), neon); assert.equal(caseFor(61, 62), undefined); assert.equal(parseSkin('neon', [], 20).id, 'serie'); assert.equal(parseSkin('neon', [], 90).id, 'neon')
})
test('the sound keeps what was chosen, also the old switch', () => {
  assert.deepEqual([parseSound('efectos', null), parseSound(null, '1'), parseSound(null, null), parseSound('raro', null)], ['efectos', 'nada', 'todo', 'todo'])
})
test('LA BOLA says why it is over and what is new', () => {
  const i = SHOT_LEVELS.findIndex(l => l.goal > 1), g = createShots(SHOT_LEVELS[i]); g.phase = 'over'; assert.equal(shotEnd(g, i).title, 'YA NO LLEGA'); g.drops = SHOT_LEVELS[i].queue.length; assert.equal(shotEnd(g, i).title, 'SIN BOLAS')
  assert.match(shotNote(0), /Mete la bola/); assert.ok(SHOT_LEVELS.every((_, n) => shotNote(n).length < 44))
})
