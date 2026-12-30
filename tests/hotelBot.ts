/** Plays EL LOCAL like a person: goes where it is needed, buys what it can. Used by the tests and to tune prices. */
import { buyDecor, decorFits, handOrder, ORDERS, prizeReady, takePrize, worth, boxTime, carryOf, goalOf, isTired, nextPlace, openCost, route, staffCost, startDrop, stationCost, step, stockRoom, upgradeMe, upgradeStaff, upgradeStation, giftCost, GIFT_TOP, type Event, type Local } from '../src/arcade/hotel/engine.ts'
import { canNight, nightNeed, startNight } from '../src/arcade/hotel/engine.ts'
import { COINS, layerAt, lift, press, subject, tune, watching, type Play } from '../src/arcade/hotel/gestures.ts'
import { DECOR, NIGHTS, PRIZES } from '../src/arcade/hotel/more.ts'
import { cashOf, FIRST, openPadOf, padOf, PLACES, slotsAt, TOP_LEVEL, type Point } from '../src/arcade/hotel/local.ts'

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
/** Hands that know every game. `skill` 1 never fails; less than that, answers wrong now and then. Called many times a second. */
export function gesture(p: Play, clock: number, skill = 1, luck: () => number = Math.random) {
  if (p.score !== null) return
  const ok = luck() < skill, pause = () => p.ago > 0.35
  switch (p.id) {
    case 'recepcion': if (clock > 1) press(p, (p.data[0] === p.data[2] && p.data[1] === p.data[3]) === ok ? 0 : 1); return
    case 'envios': if (pause()) press(p, ok ? p.data[p.n] : 1 - p.data[p.n]); return
    case 'musica': if (!p.on || p.t > p.data[p.n] - 0.02 + (ok ? 0 : 0.2)) press(p); return
    case 'moda': if (p.ago > 0.8) press(p, ok ? p.data.slice(p.n * 5 + 1, p.n * 5 + 5).indexOf(p.data[p.n * 5]) : 0); return
    case 'video': if (!p.on || (pause() && Math.abs(subject(p)) < (ok ? 0.1 : 0.4))) press(p); return
    case 'primos': if (!p.on || (pause() && Math.abs(layerAt(p) - p.data[p.data.length - 1]) < (ok ? 0.04 : 0.15))) press(p); return
    case 'sello': if (p.ago > 0.25) press(p, p.n); return
    case 'azotea': if (!p.hold) press(p); else if (p.x > p.data[0] + (ok ? 0 : 0.12)) lift(p); return
    case 'tienda': if (pause()) { const left = p.data[0] - p.x; press(p, left >= 5 || !ok ? 2 : left >= COINS[1] ? 1 : 0) } return
    case 'radio': tune(p, p.x + Math.max(-0.02, Math.min(0.02, p.data[0] - p.x))); return
    case 'arcade': if (!p.on || pause()) press(p, ok ? p.data[p.n] : (p.data[p.n] + 1) % 6); return
    case 'sala': if (!p.on) press(p); else if (!watching(p) && pause()) press(p, ok ? p.data[p.n] : (p.data[p.n] + 1) % 4); return
  }
}
/** How it spends: like most people, or keeping everything for the next room. */
let mode: 'normal' | 'some' | 'save' = 'normal'
export const setMode = (m: typeof mode) => { mode = m }
export function buy(g: Local) {
  if (startDrop(g)) return
  for (let k = 0; k < ORDERS; k++) handOrder(g, k); PRIZES.forEach((_, k) => { if (prizeReady(g, k)) takePrize(g, k) })
  if (canNight(g) && nightNeed(g, 'manos')) startNight(g, NIGHTS[g.done.nights % NIGHTS.length].id)
  const next = nextPlace(g), save = next !== null ? openCost(g, next) - g.opening : Infinity, options: [number, () => void][] = []
  g.rooms.forEach((r, i) => { if (!r.level) return; if (r.level < TOP_LEVEL) options.push([stationCost(g, i) * (i < FIRST ? 1.6 : 1), () => upgradeStation(g, i)]); if (r.staff < TOP_LEVEL) options.push([staffCost(g, i) * (r.staff ? 1.3 : 0.6), () => upgradeStaff(g, i)]) })
  for (const k of ['legs', 'arms', 'magnet'] as const) if (g.me[k] < GIFT_TOP) options.push([giftCost(g, k) * 1.2, () => upgradeMe(g, k)])
  for (const d of DECOR) if (!g.decor.includes(d.id) && decorFits(g, d.id)) options.push([d.cost * 1.4, () => buyDecor(g, d.id)])
  options.sort((a, b) => a[0] - b[0]); if (options[0] && options[0][0] < save * { normal: 0.6, some: 0.15, save: 0 }[mode]) options[0][1]()
}
export function target(g: Local): Point {
  const next = nextPlace(g), open = g.rooms.flatMap((r, i) => i >= FIRST && r.level ? [i] : []), wish: [number, Point][] = []
  if (next !== null && g.loops + g.opening >= openCost(g, next)) wish.push([60, openPadOf(next)])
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
export function play(g: Local, seconds: number, hands = true, seen: (e: Event, g: Local) => void = () => {}, dt = 1 / 20, skill = 0.75) {
  let act: unknown = null, since = 0, lucky = 7; const luck = () => { lucky = (lucky * 16807) % 2147483647; return lucky / 2147483647 }
  let goal: Point | null = null, think = 0, shop = 0
  for (let t = 0; t < seconds; t += dt) {
    let input = { x: 0, z: 0 }
    if (hands) {
      if (g.act !== act) { act = g.act; since = 0 } since += dt
      // Half of the clients get the little game; with one on the hands nobody walks away.
      if (g.act && skill > 0 && (g.act.play.on || g.night?.id === 'manos' || g.done.tries < 1 || g.nextId % 2)) { if (since > 0.3) gesture(g.act.play, since, skill, luck); if (g.act.play.on) { for (const e of step(g, input, dt)) seen(e, g); continue } }
      think -= dt; shop -= dt; if (shop <= 0) { shop = 2; buy(g) }
      if (think <= 0 || !goal) { goal = target(g); think = 0.7 }
      const p = route(g.me, goal).find(q => far(g.me, q) > 0.25); if (p) { const d = far(g.me, p); input = { x: (p.x - g.me.x) / d, z: (p.z - g.me.z) / d } }
    }
    for (const e of step(g, input, dt)) seen(e, g)
  }
  return g
}
