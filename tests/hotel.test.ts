import assert from 'node:assert/strict'
import test from 'node:test'
import { createLocal, GOALS, parse, priceAt, route, serialize, startDrop, stationCost, step, TIRED, upgradeMe, upgradeStaff, upgradeStation, VIP_TIMES, type Event, type Local } from '../src/arcade/hotel/engine.ts'
import { cashOf, COUNT, FIRST, openPadOf, padOf, PLACES, ROW, slotsAt, SLOTS, inside, stackOf, walkable } from '../src/arcade/hotel/local.ts'
import { makePart } from '../src/arcade/hotel/parts.ts'
import { play } from './hotelBot.ts'

const still = { x: 0, z: 0 }
const run = (g: Local, seconds: number) => { const out: Event[] = []; for (let t = 0; t < seconds; t += 0.05) out.push(...step(g, still, 0.05)); return out }
const full = () => { const g = createLocal(5); g.rooms.forEach(r => { r.level = 10; r.staff = 10; r.energy = 25; r.stock = 10 }); return g }

test('time alone never earns anything, not even with every room and person at the top', () => {
  const fresh = createLocal(2); play(fresh, 900, false); assert.equal(fresh.loops, 0); assert.equal(fresh.done.checkins, 0)
  const g = full(); play(g, 1800, false); assert.equal(g.loops, 0); assert.equal(g.earned, 0)
  assert.ok(g.done.served > 0, 'the team works for a while on its own'); const before = g.done.served; play(g, 900, false); assert.ok(g.done.served - before < 60, 'and stops when the till is full and nobody wakes them up')
})
test('somebody who plays opens every room, and the first one soon', () => {
  const g = createLocal(7), opened: number[] = []
  play(g, 60 * 62, true, e => { if (e.type === 'open') opened.push(g.time / 60) })
  assert.equal(opened.length, COUNT - FIRST - 1); assert.ok(opened[0] > 1.5 && opened[0] < 6, `first room at ${opened[0]}`); assert.ok(g.goal >= 20)
  for (let i = 1; i < opened.length; i++) assert.ok(opened[i] - opened[i - 1] < 20, `too long before room ${i}`)
})
test('hiring helps: the same hands earn more with a team', () => {
  const earn = (staff: number) => { const g = createLocal(4); g.rooms[2].level = g.rooms[3].level = 5; g.rooms.forEach((r, i) => { if (i < 4) { r.staff = staff; r.energy = 12 } }); g.goal = GOALS.length; const spent = g.loops; play(g, 240, true, () => { g.loops = 0 }); return g.earned - spent }
  assert.ok(earn(4) > earn(0) * 1.25)
})
test('a station needs boxes, and the client who waits too long leaves angry', () => {
  const g = createLocal(3); Object.assign(g.me, padOf(0)); const seen = run(g, 6); assert.ok(seen.some(e => e.type === 'checkin'))
  Object.assign(g.me, padOf(2)); run(g, 8); assert.equal(g.done.served, 0); g.rooms[2].stock = 1; run(g, 4); assert.equal(g.done.served, 1); assert.ok(g.rooms[2].cash >= PLACES[2].price)
  Object.assign(g.me, cashOf(2)); run(g, 0.1); assert.equal(g.rooms[2].cash, 0); assert.ok(g.loops >= PLACES[2].price)
  const rating = g.rating; assert.ok(run(g, 90).some(e => e.type === 'angry')); assert.ok(g.rating < rating)
})
test('nobody leaves while the player learns the first round', () => {
  const g = createLocal(3); Object.assign(g.me, padOf(0)); run(g, 6); Object.assign(g.me, padOf(1)); assert.ok(!run(g, 300).some(e => e.type === 'angry')); assert.ok(g.clients.some(c => c.state === 'wait' && c.place === 2))
  Object.assign(g.me, padOf(2)); run(g, 8); assert.equal(g.done.mine, 1); Object.assign(g.me, padOf(1)); assert.ok(run(g, 120).some(e => e.type === 'angry'), 'after that the clock counts')
})
test('a tired person works slowly until the player passes by', () => {
  const g = createLocal(3); g.rooms[2].staff = 1; g.rooms[2].energy = 0; Object.assign(g.me, padOf(1)); run(g, 0.2); assert.equal(g.rooms[2].energy, 0)
  Object.assign(g.me, padOf(2)); assert.ok(run(g, 0.1).some(e => e.type === 'awake' && e.place === 2)); assert.ok(g.rooms[2].energy > 0); assert.ok(TIRED < 0.5)
})
test('a VIP only trusts the player and pays more', () => {
  const g = createLocal(3); g.rooms[3].level = 1; g.rooms.forEach(r => { r.stock = 4 }); g.rooms[2].staff = g.rooms[3].staff = 5; g.rooms[2].energy = g.rooms[3].energy = 15; g.vipIn = 0.1
  Object.assign(g.me, padOf(1)); run(g, 20); const vip = g.clients.find(c => c.vip)!; assert.equal(vip.state, 'wait'); assert.equal(vip.paid, false)
  Object.assign(g.me, padOf(vip.place)); const paid = run(g, 4).find(e => e.type === 'paid' && e.client.vip); assert.ok(paid && paid.type === 'paid' && paid.amount >= priceAt(vip.place, 1) * VIP_TIMES)
})
test('buying needs money and stops at the top', () => {
  const g = createLocal(); assert.equal(upgradeStation(g, 2), false); assert.equal(upgradeStaff(g, 3), false); g.loops = 1e9
  const cost = stationCost(g, 2); assert.ok(upgradeStation(g, 2)); assert.equal(g.loops, 1e9 - cost); for (let i = 0; i < 20; i++) { upgradeStation(g, 2); upgradeStaff(g, 2); upgradeMe(g, 'arms') }
  assert.equal(g.rooms[2].level, 10); assert.equal(g.rooms[2].staff, 10); assert.equal(g.me.arms, 5); assert.equal(upgradeStation(g, 4), false, 'closed rooms cannot be improved')
  assert.equal(startDrop(g), false); g.hype = 100; assert.ok(startDrop(g)); assert.equal(startDrop(g), false)
})
test('standing on the sign opens the next room and only that one', () => {
  const g = createLocal(); g.loops = PLACES[3].open + 5; Object.assign(g.me, openPadOf(4)); run(g, 3); assert.equal(g.rooms[4].level, 0)
  Object.assign(g.me, openPadOf(3)); assert.ok(run(g, 3).some(e => e.type === 'open')); assert.equal(g.rooms[3].level, 1); assert.equal(g.rooms[4].level, 0)
})
test('every circle, pile and place to stand can be reached', () => {
  for (let i = 0; i < COUNT; i++) { for (const p of [padOf(i), cashOf(i), openPadOf(i), ...SLOTS.map(([x, z]) => inside(i, x, z))]) assert.ok(walkable(p.x, p.z, 4), `${PLACES[i].id} ${p.x},${p.z}`); assert.ok(Math.hypot(padOf(i).x - stackOf(i).x, padOf(i).z - stackOf(i).z) < 1.4) }
  assert.equal(walkable(-3.25, -2, 4), false); assert.equal(walkable(0, -ROW * 2 - 2.5, 3), false); assert.equal(walkable(9, 0, 4), false)
  const way = route(padOf(1), padOf(6)); assert.ok(way.length >= 2 && way.slice(0, -1).every(p => Math.abs(p.x) < 0.9)); assert.equal(slotsAt(1), 1); assert.equal(slotsAt(7), 3)
})
test('the save keeps what was bought and survives rubbish', () => {
  const g = createLocal(9); play(g, 400); const back = parse(serialize(g))!; assert.equal(back.loops, g.loops); assert.deepEqual(back.rooms.map(r => [r.level, r.staff]), g.rooms.map(r => [r.level, r.staff])); assert.equal(back.goal, g.goal); assert.equal(back.clients.length, 0)
  for (const bad of [null, '', '{}', '[]', '{"v":2}', '{"v":1}']) assert.equal(parse(bad), null)
  const odd = parse('{"v":1,"loops":-5,"goal":999,"rooms":[null,{"level":99,"staff":"x"},{},{"level":0},{"level":5}],"me":3,"rating":null}')!; assert.equal(odd.loops, 0); assert.equal(odd.rooms[1].level, 10); assert.equal(odd.rooms[4].level, 0, 'no gaps between open rooms'); run(odd, 5)
})
test('the mirrored rooms are lit and closed, with their faces the right way round', () => {
  for (const [id, stage] of [['recepcion', 0], ['envios', 1], ['obra', 0]] as const) {
    const a = makePart(id, stage, false).baked, b = makePart(id, stage, true).baked; assert.equal(a.index.length, b.index.length); assert.equal(a.position[0], -b.position[0]); assert.ok(a.light.some(v => v > 8000)); assert.ok(a.index.every(i => i < a.position.length / 3))
    const facing = (m: typeof a) => { const [i, j, k] = m.index, v = (n: number) => [0, 1, 2].map(c => m.position[n * 3 + c]), [p, q, r] = [v(i), v(j), v(k)], u = q.map((x, c) => x - p[c]), w = r.map((x, c) => x - p[c]); return (u[1] * w[2] - u[2] * w[1]) * m.normal[i * 4] + (u[2] * w[0] - u[0] * w[2]) * m.normal[i * 4 + 1] + (u[0] * w[1] - u[1] * w[0]) * m.normal[i * 4 + 2] }
    assert.equal(Math.sign(facing(a)), Math.sign(facing(b)))
  }
})
