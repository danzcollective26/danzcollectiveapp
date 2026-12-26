import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AWAY_CAP, awayEarnings, build, canTour, capacityOf, catchDisc, cheer, costOf, countFor, createBuilding, DROP_SECONDS, goOnTour, incomeOf, MAX_LEVEL, nextBuild, parse, priceOf, productionOf, serialize, short,
  startDrop, step, topFloor, tripTime, upgrade, type Building,
} from '../src/arcade/edificio/engine.ts'
import { FLOORS, stageOf, TOP } from '../src/arcade/edificio/floors.ts'
import { makeRoom, PART_IDS } from '../src/arcade/edificio/rooms.ts'

const steady = () => 0.5
const run = (b: Building, seconds: number) => { for (let t = 0; t < seconds; t += 0.1) step(b, 0.1, steady) }

test('the crates go down in the lift and the van pays without touching anything', () => {
  const b = createBuilding(); run(b, 60)
  assert.ok(b.loops > 40 && b.loops <= 60, `got ${b.loops}`)
  assert.equal(b.loops, b.earned)
})

test('a lift that is too small holds the building back, and upgrading it fixes it', () => {
  const b = createBuilding(); b.levels = [1, 40, 0, 0, 0, 0, 0]
  assert.ok(incomeOf(b) < productionOf(b)); assert.equal(incomeOf(b), capacityOf(b) / tripTime(b))
  const before = incomeOf(b); b.levels[0] = 5; assert.ok(incomeOf(b) > before)
})

test('upgrades and new floors charge the exact price and never leave debt', () => {
  const b = createBuilding(); assert.equal(upgrade(b, 1, 1), false); assert.equal(build(b), null); assert.equal(nextBuild(b), 2)
  b.loops = priceOf(b, 1, 10); assert.equal(countFor(b, 1, 'max'), 10); assert.ok(upgrade(b, 1, 10)); assert.equal(b.loops, 0); assert.equal(b.levels[1], 11)
  assert.equal(upgrade(b, 3, 1), false, 'a closed floor cannot be upgraded')
  b.loops = FLOORS[2].build; assert.equal(build(b), 2); assert.equal(b.loops, 0); assert.equal(topFloor(b), 2)
  b.levels[1] = MAX_LEVEL; b.loops = 1e15; assert.equal(countFor(b, 1, 10), 0); assert.equal(upgrade(b, 1, 1), false)
})

test('the DROP needs full hype, earns more and ends by itself', () => {
  const plain = createBuilding(), party = createBuilding(); plain.levels = [20, 10, 5, 0, 0, 0, 0]; party.levels = [...plain.levels]
  assert.equal(startDrop(party), false); party.hype = 100; assert.ok(startDrop(party)); assert.equal(startDrop(party), false)
  run(plain, DROP_SECONDS + 6); run(party, DROP_SECONDS + 6)
  assert.equal(party.drop, 0); assert.ok(party.earned > plain.earned * 2)
})

test('cheering helps, and the golden record pays once', () => {
  const b = createBuilding(); assert.ok(cheer(b, 1) > 0); assert.ok(b.hype > 0); assert.equal(cheer(b, 4), 0)
  assert.equal(catchDisc(b), 0); b.discOn = 5; assert.ok(catchDisc(b) >= 25); assert.equal(catchDisc(b), 0)
})

test('time away is paid at half and stops at eight hours', () => {
  const b = createBuilding(); b.levels = [10, 10, 0, 0, 0, 0, 0]
  assert.equal(awayEarnings(b, 30), 0); assert.equal(awayEarnings(b, Number.NaN), 0); assert.equal(awayEarnings(b, -100), 0)
  assert.equal(awayEarnings(b, 1000), Math.floor(incomeOf(b) * 500)); assert.equal(awayEarnings(b, AWAY_CAP * 9), awayEarnings(b, AWAY_CAP))
})

test('a save comes back the same, and a broken one never breaks the game', () => {
  const b = createBuilding(2); b.levels = [12, 30, 8, 3, 0, 0, 0]; b.loops = 1234.5; run(b, 20)
  const back = parse(serialize(b, 777))!
  assert.equal(back.savedAt, 777); assert.deepEqual(back.building.levels, b.levels); assert.equal(back.building.loops, b.loops); assert.equal(back.building.tour, 2)
  for (const bad of [null, '', '{', 'null', '[]', '{"v":2,"levels":[]}', '{"v":1}']) assert.equal(parse(bad), null)
  const odd = parse('{"v":1,"levels":[-4,"x",5,0,9,900,1],"loops":-5,"tour":1e9,"stock":"no","hype":1e9}')!.building
  assert.deepEqual(odd.levels, [1, 1, 5, 0, 0, 0, 0]); assert.equal(odd.loops, 0); assert.equal(odd.hype, 100); assert.equal(odd.tour, 12); run(odd, 5)
})

test('someone who plays with some care sees every floor and the tour in one sitting', () => {
  const b = createBuilding(), opened: number[] = []
  for (let t = 0; t < 7200 && !canTour(b); t += 0.1) {
    step(b, 0.1, steady)
    if (Math.round(t * 10) % 5 === 0 && (t < 120 || t % 60 < 20)) cheer(b, topFloor(b))
    startDrop(b); catchDisc(b)
    if (Math.round(t * 10) % 10) continue
    if (build(b) !== null) opened.push(t / 60)
    let best = -1, value = 0
    for (let i = 0; i <= TOP; i++) if (b.levels[i] > 0) { const now = incomeOf(b) + 0.02 * productionOf(b); b.levels[i]++; const gain = incomeOf(b) + 0.02 * productionOf(b) - now; b.levels[i]--; if (gain / costOf(i, b.levels[i]) > value) { value = gain / costOf(i, b.levels[i]); best = i } }
    if (best >= 0) upgrade(b, best, 1)
  }
  assert.equal(opened.length, 5); assert.ok(opened[0] < 2, `Moda at ${opened[0]}`); assert.ok(b.time / 60 > 20 && b.time / 60 < 70, `tour at ${b.time / 60}`)
  const next = goOnTour(b)!; assert.equal(next.tour, 1); assert.equal(productionOf(next), productionOf(createBuilding()) * 3)
})

test('numbers read well in Spanish', () => {
  assert.deepEqual([0, 950, 1250, 34_000, 999_999, 2.5e9].map(short), ['0', '950', '1,2K', '34K', '999K', '2,5MM'])
  assert.deepEqual([1, 9, 10, 25, 50, 200].map(stageOf), [0, 0, 1, 2, 3, 3])
})

test('every room is made of sound geometry with its light inside', () => {
  for (const id of PART_IDS) {
    const { baked } = makeRoom(id, 3), points = baked.position.length / 3
    assert.ok(baked.position.every(Number.isFinite), id); assert.ok(baked.index.every(i => i < points), id)
    assert.equal(baked.light.length, points * 4, id); assert.ok(baked.light.some(v => v > 60), `${id} is dark`)
  }
})
