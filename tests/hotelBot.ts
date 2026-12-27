/** Plays EL LOCAL like a person: goes where it is needed, buys what it can. Used by the tests and to tune prices. */
import { buyDecor, decorFits, handOrder, ORDERS, prizeReady, takePrize, worth, boxTime, carryOf, goalOf, isTired, nextPlace, route, staffCost, startDrop, stationCost, step, stockRoom, upgradeMe, upgradeStaff, upgradeStation, giftCost, GIFT_TOP, type Event, type Local } from '../src/arcade/hotel/engine.ts'
import { DECOR, PRIZES } from '../src/arcade/hotel/more.ts'
import { cashOf, FIRST, openPadOf, padOf, PLACES, slotsAt, TOP_LEVEL, type Point } from '../src/arcade/hotel/local.ts'

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export function buy(g: Local) {
  if (startDrop(g)) return
  for (let k = 0; k < ORDERS; k++) handOrder(g, k); PRIZES.forEach((_, k) => { if (prizeReady(g, k)) takePrize(g, k) })
  const next = nextPlace(g), save = next !== null ? PLACES[next].open - g.opening : Infinity, options: [number, () => void][] = []
  g.rooms.forEach((r, i) => { if (!r.level) return; if (r.level < TOP_LEVEL) options.push([stationCost(g, i) * (i < FIRST ? 1.6 : 1), () => upgradeStation(g, i)]); if (r.staff < TOP_LEVEL) options.push([staffCost(g, i) * (r.staff ? 1.3 : 0.6), () => upgradeStaff(g, i)]) })
  for (const k of ['legs', 'arms', 'magnet'] as const) if (g.me[k] < GIFT_TOP) options.push([giftCost(g, k) * 1.2, () => upgradeMe(g, k)])
  for (const d of DECOR) if (!g.decor.includes(d.id) && decorFits(g, d.id)) options.push([d.cost * 1.4, () => buyDecor(g, d.id)])
  options.sort((a, b) => a[0] - b[0]); if (options[0] && options[0][0] < save * 0.6) options[0][1]()
}
export function target(g: Local): Point {
  const next = nextPlace(g), open = g.rooms.flatMap((r, i) => i >= FIRST && r.level ? [i] : []), wish: [number, Point][] = []
  if (next !== null && g.loops + g.opening >= PLACES[next].open) wish.push([60, openPadOf(next)])
  const at = goalOf(g)?.at(g); if (at && g.goal < 5) wish.push([80, at])
  const e = g.event; if (e && !(e.kind === 'leon' && e.started) && e.kind !== 'cola' && (e.kind !== 'alpi' || g.loops > worth(g) * 8)) wish.push([e.kind === 'apagon' ? 45 : 32, e])
  const space = open.some(i => g.clients.filter(c => c.place === i && (c.state === 'go' || c.state === 'wait')).length < slotsAt(g.rooms[i].level))
  if (space && g.clients.some(c => c.state === 'queue' && !c.walking)) wish.push([g.rooms[0].staff && !isTired(g, 0) ? 1 : 22, padOf(0)])
  const dry = open.filter(i => g.rooms[i].stock < 2 && stockRoom(g.rooms[i].level) > 0)
  if (g.me.carry) { for (const i of open) if (g.rooms[i].stock < stockRoom(g.rooms[i].level) - 1) wish.push([g.rooms[i].stock ? 12 : 34, padOf(i)]) } else if (dry.length && g.boxes >= Math.min(2, carryOf(g.me)) && boxTime(1)) wish.push([30, padOf(1)])
  g.rooms.forEach((_, i) => { if (isTired(g, i)) wish.push([28, padOf(i)]) })
  for (const i of open) { const c = g.clients.filter(c => c.state === 'wait' && c.place === i); if (c.length && (g.rooms[i].stock || c.some(x => x.paid))) wish.push([(c.some(x => x.vip) ? 50 : g.rooms[i].staff ? 8 : 24) , padOf(i)]); if (g.rooms[i].cash) wish.push([10 + Math.min(20, g.rooms[i].cash / Math.max(20, PLACES[i].price) * 3), cashOf(i)]) }
  let best = padOf(0), top = -Infinity; for (const [v, p] of wish) { const s = v - far(g.me, p) * 1.6; if (s > top) { top = s; best = p } }
  return best
}
/** Runs the game for some seconds; `hands` false leaves the player still. */
export function play(g: Local, seconds: number, hands = true, seen: (e: Event, g: Local) => void = () => {}, dt = 1 / 20) {
  let goal: Point | null = null, think = 0, shop = 0
  for (let t = 0; t < seconds; t += dt) {
    let input = { x: 0, z: 0 }
    if (hands) {
      think -= dt; shop -= dt; if (shop <= 0) { shop = 2; buy(g) }
      if (think <= 0 || !goal) { goal = target(g); think = 0.7 }
      const p = route(g.me, goal).find(q => far(g.me, q) > 0.25); if (p) { const d = far(g.me, p); input = { x: (p.x - g.me.x) / d, z: (p.z - g.me.z) / d } }
    }
    for (const e of step(g, input, dt)) seen(e, g)
  }
  return g
}
