import assert from 'node:assert/strict'
import test from 'node:test'
import { buyDecor, canTour, goOnTour, handOrder, happenNow, orderShare, ORDERS, payAt, prizeReady, prizeReward, stockRoom, takePrize, worth, createLocal, GOALS, parse, priceAt, route, serialize, startDrop, stationCost, step, TIRED, upgradeMe, upgradeStaff, upgradeStation, VIP_TIMES, type Event, type Local } from '../src/arcade/hotel/engine.ts'
import { DECOR, DISCS, LEON, PRIZES, type Kind } from '../src/arcade/hotel/more.ts'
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
  play(g, 60 * 60, true, e => { if (e.type === 'open') opened.push(g.time / 60) })
  assert.ok(opened.length >= 7, `${opened.length} rooms`); assert.ok(opened[0] > 1.5 && opened[0] < 6, `first room at ${opened[0]}`); assert.ok(g.goal >= 20)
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
  for (let i = 0; i < COUNT; i++) { for (const p of [padOf(i), cashOf(i), openPadOf(i), ...SLOTS.map(([x, z]) => inside(i, x, z))]) assert.ok(walkable(p.x, p.z, COUNT / 2), `${PLACES[i].id} ${p.x},${p.z}`); assert.ok(Math.hypot(padOf(i).x - stackOf(i).x, padOf(i).z - stackOf(i).z) < 1.4) }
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
/** A place that is already running, with something about to happen. */
const busy = (kind: Kind) => { const g = createLocal(6); g.goal = GOALS.length; g.rooms.forEach((r, i) => { if (i < 5) { r.level = 3; r.staff = 2; r.energy = 1; r.stock = 2 } }); g.vipIn = 1e9; Object.assign(g.me, { x: 4.9, z: -13 }); happenNow(g, kind); return g }
const reach = (g: Local) => { g.me.x = g.event!.x; g.me.z = g.event!.z }

test('what happens never solves itself, and the player can solve all of it', () => {
  for (const kind of ['rata', 'baul', 'paquete', 'alpi', 'apagon', 'leon'] as const) { const g = busy(kind), seen = run(g, 38); assert.ok(!seen.some(e => e.type === 'solved'), kind); assert.equal(g.done.solved, 0) }
  for (const kind of ['rata', 'baul', 'paquete', 'alpi', 'apagon'] as const) { const g = busy(kind); g.loops = 1e6; reach(g); const seen = run(g, 1.6).find(e => e.type === 'solved'); assert.ok(seen, kind); assert.equal(g.event, null); assert.ok(g.eventIn > 30) }
  const parcel = busy('paquete'); reach(parcel); run(parcel, 0.1); assert.equal(parcel.discs.length, 1)
  const poor = busy('alpi'); poor.loops = 0; reach(poor); assert.ok(run(poor, 1.2).some(e => e.type === 'short')); assert.equal(poor.loops, 0); assert.ok(poor.event)
  const rich = busy('alpi'); rich.loops = 1e5; reach(rich); run(rich, 1.1); assert.ok(rich.loops < 1e5); assert.ok(rich.rooms[4].stock >= stockRoom(3) - 1)
})
test('nobody appears on top of the player', () => { for (let seed = 1; seed < 60; seed++) { const g = createLocal(seed); g.rooms[3].level = 1; Object.assign(g.me, { x: 0.4, z: seed % 2 ? 1.4 : -4.8 }); happenNow(g, 'baul'); assert.ok(Math.hypot(g.event!.x - g.me.x, g.event!.z - g.me.z) > 2.4) } })
test('a dark room stops until somebody goes to the switch, and there is no blackout for ever elsewhere', () => {
  const g = busy('apagon'), i = g.event!.place; g.clients = [{ id: 1, look: 0, vip: false, state: 'wait', place: i, slot: 0, ...inside(i, -1, -0.4), ry: 0, walking: false, path: [], patience: 1, progress: 0, paid: true, mood: 'ok' }]
  run(g, 10); assert.equal(g.clients.find(c => c.id === 1)!.progress, 0); Object.assign(g.me, padOf(i)); run(g, 10); assert.equal(g.event, null); assert.ok(g.rooms[i].cash > 0)
})
test('León pays the impossible only when it is done by hand and on time', () => {
  const g = busy('leon'); reach(g); run(g, 0.1); assert.ok(g.event?.started); g.done.mine += LEON.clients; assert.ok(run(g, 0.1).some(e => e.type === 'solved' && e.amount > 0)); assert.equal(g.done.feats, 1)
  const late = busy('leon'); reach(late); run(late, 0.1); Object.assign(late.me, { x: 4.9, z: -13 }); assert.ok(run(late, LEON.seconds + 1).some(e => e.type === 'missed')); assert.equal(late.done.feats, 0)
})
test('orders are always possible, pay once and bring records', () => {
  const g = createLocal(8); play(g, 60 * 14); assert.equal(g.orders.length, ORDERS); assert.ok(g.done.orders > 3); for (const o of g.orders) assert.ok(o.need > 0 && o.reward > 0 && g.rooms[o.place].level > 0)
  const o = g.orders[0]; assert.equal(handOrder(g, 9), null); if (orderShare(g, o) < 1) assert.equal(handOrder(g, 0), null)
  o.from = -1e12; o.disc = true; const before = g.loops, discs = g.discs.length, got = handOrder(g, 0)!; assert.equal(g.loops, before + o.reward); assert.ok(got.disc && g.discs.length === discs + 1); assert.notEqual(g.orders[0], o); assert.equal(g.orders.length, ORDERS)
})
test('records, scenery and tours make everything pay more; prizes pay once', () => {
  const g = full(), base = payAt(g, 2); g.discs = DISCS.map(d => d.id); assert.ok(payAt(g, 2) > base * 1.6); g.loops = 1e9; for (const d of DECOR) { assert.ok(buyDecor(g, d.id)); assert.equal(buyDecor(g, d.id), false); assert.ok(walkable(d.at.x, d.at.z, COUNT / 2) || Math.abs(d.at.x) > 2) }
  const k = PRIZES.findIndex(p => p.of === 'discs' && p.need === 24); assert.ok(prizeReady(g, k)); const due = prizeReward(g, k); assert.ok(due > worth(g) * 10); assert.equal(takePrize(g, k), due); assert.equal(takePrize(g, k), 0)
  assert.equal(canTour(g), false, 'Tomy first'); g.rooms[COUNT - 1].served = 10; assert.ok(canTour(g)); const prizes = [...g.prizes]; assert.ok(goOnTour(g)); assert.equal(g.city, 1); assert.equal(g.discs.length, DISCS.length); assert.deepEqual(g.prizes, prizes); assert.equal(g.decor.length, 0); assert.equal(g.rooms.filter(r => r.level).length, 3); assert.ok(payAt(g, 2) > 10 * 1.6 * 1.5); assert.equal(goOnTour(g), false); play(g, 240); assert.ok(g.rooms[3].level > 0, 'the next city can be played')
  const back = parse(serialize(g))!; assert.equal(back.city, 1); assert.equal(back.discs.length, DISCS.length); assert.deepEqual([...back.prizes].sort(), [...g.prizes].sort())
})
test('a save from before the board still opens, and rubbish in the new parts is ignored', () => {
  const old = parse('{"v":1,"loops":50,"goal":12,"rooms":[{"level":2},{"level":2},{"level":3},{"level":1},{"level":0},{"level":0},{"level":0},{"level":0}],"done":{"mine":9}}')!; assert.equal(old.rooms.length, COUNT); assert.equal(old.done.mine, 9); assert.equal(old.city, 0); run(old, 2); assert.equal(old.orders.length, ORDERS)
  const odd = parse('{"v":1,"rooms":[],"orders":[null,{"kind":"x"},{"kind":"serve","place":11,"need":-4}],"discs":["d0","zz",4],"decor":"no","prizes":[{}],"city":-3}')!; assert.equal(odd.orders.length, 0); assert.deepEqual(odd.discs, ['d0']); assert.deepEqual(odd.decor, []); assert.equal(odd.city, 0)
})
