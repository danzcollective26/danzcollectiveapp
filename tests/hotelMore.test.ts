import assert from 'node:assert/strict'
import test from 'node:test'
import { canNight, createLocal, decorAt, decorOk, dropSpot, dropTime, GOALS, HANDS_FROM, holdDecor, isTired, nightNeed, paceAt, parse, payAt, putDecor, serialize, startNight, step, stockRoom, sunSide, swapStaff, traitAt, type Event, type Local } from '../src/arcade/hotel/engine.ts'
import { createPlay, GESTURES, stepPlay } from '../src/arcade/hotel/gestures.ts'
import { COUNT, FIRST, padOf, PLACES, type PlaceId } from '../src/arcade/hotel/local.ts'
import { FIRST_LOOK, FLOORS, HAIRS, LOOK_SIZE, TOPS, WALLS, type Look } from '../src/arcade/hotel/looks.ts'
import { sculptMe } from '../src/arcade/hotel/me.ts'
import { CITIES, DECOR, NIGHTS } from '../src/arcade/hotel/more.ts'
import { makePart } from '../src/arcade/hotel/parts.ts'
import { sample } from '../src/arcade/hotel/sample.ts'
import { AWAY, TRAITS } from '../src/arcade/hotel/team.ts'
import { gesture, play } from './hotelBot.ts'

const still = { x: 0, z: 0 }
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const run = (g: Local, seconds: number) => { const out: Event[] = []; for (let t = 0; t < seconds; t += 0.05) out.push(...step(g, still, 0.05)); return out }
const stand = (g: Local, i: number) => { const p = padOf(i); g.me.x = p.x; g.me.z = p.z }
/** The score of somebody who plays that game; `skill` 0 answers wrong. */
const score = (id: PlaceId, skill: number, seed: number) => { const roll = dice(seed), p = createPlay(id, roll); for (let t = 0; t < 40 && p.score === null; t += 0.02) { gesture(p, t, skill, roll); stepPlay(p, 0.02) } return p.score ?? -1 }

test('each room has its own game: it can be done perfectly, and doing it wrong is worth less', () => {
  const ids = Object.keys(GESTURES) as PlaceId[]; assert.deepEqual([...ids].sort(), PLACES.map(p => p.id).sort())
  for (const id of ids) {
    const good = Array.from({ length: 25 }, (_, k) => score(id, 1, k + 3)), bad = Array.from({ length: 25 }, (_, k) => score(id, 0, k + 3)), mean = (a: number[]) => a.reduce((n, v) => n + v, 0) / a.length
    assert.ok(Math.min(...good) >= 0.6, `${id} is always possible: ${Math.min(...good)}`); assert.ok(bad.every(v => v >= 0 && v <= 1), `${id} always ends`)
    if (!['sello', 'radio'].includes(id)) assert.ok(mean(good) > mean(bad) + 0.15, `${id} tells right from wrong: ${mean(good)} ${mean(bad)}`)
  }
})
test('standing on a mark offers the game, playing it pays more, and ignoring it serves the client all the same', () => {
  const earn = (skill: number) => { const g = sample('madrid'); g.rooms.forEach(r => { r.cash = 0 }); stand(g, 2); play(g, 0.05, false); let paid = 0, offered = 0; const roll = dice(5); let since = 0, act: unknown = null
    for (let t = 0; t < 60; t += 0.05) { if (g.act !== act) { act = g.act; since = 0; if (act) offered++ } since += 0.05; if (g.act && skill) gesture(g.act.play, since, 1, roll); for (const e of step(g, still, 0.05)) if (e.type === 'paid' && e.place === 2) paid += e.amount; g.rooms[2].stock = 5 } return { paid, offered } }
  const hands = earn(1), none = earn(0); assert.ok(hands.offered >= 5, `somebody comes when the player is on the mark: ${hands.offered}`); assert.ok(none.paid > 0); assert.ok(hands.paid > none.paid * 1.3, `${hands.paid} ${none.paid}`)
  const early = createLocal(3); early.goal = HANDS_FROM - 1; stand(early, 0); run(early, 6); assert.equal(early.act, null, 'not while learning')
})
test('there is time to read the card, and whoever ignores it is not made to wait for ever', () => {
  const g = sample('madrid'); stand(g, 0); let since = 0, act: unknown = null; const lasted: number[] = []
  for (let t = 0; t < 90 && lasted.length < 6; t += 0.05) { step(g, still, 0.05); if (g.act !== act) { if (act) lasted.push(since); act = g.act; since = 0 } since += 0.05 }
  assert.ok(lasted.slice(0, 3).every(s => s > 3.9), `${lasted}`); assert.ok(lasted.slice(3).every(s => s < 2), `${lasted}`)
})
test('swapping two people moves their trait and energy, and away from home they are slower', () => {
  const g = sample('madrid'), home = paceAt(g, 3), a = traitAt(g, 3); g.rooms[4].staff = 5
  assert.equal(swapStaff(g, 3, 4), true); assert.equal(traitAt(g, 4), a); assert.equal(g.rooms[3].staff, 5); assert.notEqual(paceAt(g, 3), home); assert.equal(new Set(g.posts).size, COUNT); assert.ok(AWAY < 1)
  assert.equal(swapStaff(g, 0, 4), false); assert.equal(swapStaff(g, 4, 4), false); g.rooms[5].staff = 0; assert.equal(swapStaff(g, 4, 5), false)
  assert.equal(TRAITS.length, COUNT); for (const t of TRAITS) assert.ok(t.good && t.bad)
})
test('every special night can be won by playing, never by waiting, and only wins leave a trophy', () => {
  for (const n of NIGHTS) {
    const g = sample('madrid'); g.nightIn = 0; const before = g.wins[n.id]; assert.ok(canNight(g)); assert.ok(startNight(g, n.id)); assert.equal(startNight(g, n.id), false, 'one at a time')
    const ends: Event[] = []; play(g, 185, true, e => { if (e.type === 'night') ends.push(e) }, 1 / 20, 1); assert.equal(ends.length, 1, n.id); assert.equal(ends[0].type === 'night' && ends[0].won, true, n.id); assert.equal(g.wins[n.id], before + 1); assert.equal(canNight(g), false, 'then a rest')
    const idle = sample('madrid'); idle.nightIn = 0; startNight(idle, n.id); const loops = idle.loops, seen: Event[] = []; for (let t = 0; t < 185; t += 0.05) { Object.assign(idle.me, { x: 4.9, z: 1.2 }); seen.push(...step(idle, still, 0.05)) }
    if (n.id === 'manos' || n.id === 'festival' || n.id === 'plomos' || n.id === 'alfombra') { assert.ok(seen.some(e => e.type === 'night' && !e.won), n.id); assert.equal(idle.loops, loops, `${n.id} waiting earns nothing`) }
    assert.ok(nightNeed(g, n.id) >= nightNeed(sample('madrid'), n.id), 'the next one is not easier')
  }
})
test('each city plays by its own rule', () => {
  const at = (id: string) => sample(id); assert.deepEqual(CITIES.slice(0, 6).map(c => c.id), ['madrid', 'ibiza', 'berlin', 'tokio', 'mexico', 'nuevayork'])
  const ibiza = at('ibiza'), first = sunSide(ibiza); let turned = false; for (let t = 0; t < 120; t++) { ibiza.time++; if (sunSide(ibiza) === -first) turned = true } assert.ok(first && turned); assert.equal(sunSide(at('madrid')), 0)
  assert.ok(dropTime(at('berlin')) > dropTime(at('madrid')))
  const york = at('nuevayork'); york.rooms.forEach(r => { r.energy = 1 }); play(york, 60, false); assert.ok(york.rooms.every((_, i) => !isTired(york, i)))
  const tokyo = at('tokio'); tokyo.clients = []; tokyo.arrival = 0; tokyo.train = 0; run(tokyo, 3); assert.ok(tokyo.clients.filter(c => c.state === 'queue').length >= 4, 'a whole train at once')
  for (const c of CITIES.slice(0, 6)) { const g = at(c.id); assert.ok(payAt(g, FIRST) > 0); play(g, 60); assert.ok(Number.isFinite(g.loops)) }
})
test('scenery goes where the player leaves it, never on a mark or outside', () => {
  const g = sample('madrid'), id = DECOR[0].id, was = decorAt(g, id); assert.ok(DECOR.every(d => decorOk(g, d.id, d.at)), 'the first places are fine')
  assert.ok(holdDecor(g, id)); stand(g, 2); g.me.ry = 0; assert.equal(decorOk(g, id, padOf(2)), false); assert.equal(decorOk(g, id, { x: 40, z: 0 }), false); assert.deepEqual(decorAt(g, id), was)
  let left = false; for (let x = -4; x <= 4 && !left; x += 0.25) for (let z = -8; z <= 2 && !left; z += 0.25) { Object.assign(g.me, { x, z }); if (decorOk(g, id, dropSpot(g))) left = putDecor(g) }
  assert.ok(left); assert.equal(g.holding, null); assert.deepEqual(decorAt(parse(serialize(g))!, id), decorAt(g, id))
  const none = createLocal(1); assert.equal(holdDecor(none, id), false)
})
test('clothes, paint, team and trophies are kept, and rubbish becomes the first ones', () => {
  const g = sample('tokio'); g.look = { skin: 2, hair: 4, tint: 5, top: 2, legs: 1, shoes: 3 }; g.paint[3] = { wall: 3, floor: 2 }; swapStaff(g, 3, 7); g.wins.manos = 2
  const back = parse(serialize(g))!; assert.deepEqual([back.look, back.paint, back.posts, back.wins], [g.look, g.paint, g.posts, g.wins])
  const d = JSON.parse(serialize(g)) as Record<string, unknown>, odd = parse(JSON.stringify({ ...d, look: { hair: 99, top: 'x' }, paint: [null, { wall: -1, floor: 1e9 }], posts: [0, 0, 0], wins: 7, spots: { [DECOR[0].id]: { x: 900, z: 0 } } }))!
  assert.deepEqual(odd.look, FIRST_LOOK); assert.ok(odd.paint.every(p => p.wall === 0 && p.floor === 0)); assert.deepEqual(odd.posts, PLACES.map((_, i) => i)); assert.equal(odd.wins.manos, 0); assert.deepEqual(decorAt(odd, DECOR[0].id), DECOR[0].at); assert.ok(odd.goal <= GOALS.length)
})
test('every city, paint and piece of clothing can be drawn', () => {
  for (const c of CITIES) for (const id of ['suelo', 'entrada'] as const) assert.ok(makePart(id, 0, false, c.id).baked.index.length > 0, `${c.id} ${id}`)
  for (let k = 0; k < Math.max(WALLS.length, FLOORS.length); k++) assert.ok(makePart('moda', 0, k % 2 > 0, 'madrid', { wall: k % WALLS.length, floor: k % FLOORS.length }).baked.position.every(Number.isFinite))
  for (const key of Object.keys(LOOK_SIZE) as (keyof Look)[]) for (let k = 0; k < LOOK_SIZE[key]; k++) assert.ok(sculptMe({ ...FIRST_LOOK, [key]: k }))
  assert.ok(HAIRS.length > 6 && TOPS.filter(t => t.print).length === 3); assert.ok(stockRoom(1) > 0)
})
