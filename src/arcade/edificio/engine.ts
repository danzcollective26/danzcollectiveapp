/**
 * IDLE STUDIO · EL EDIFICIO — rules only, no drawing. Every floor leaves crates by the lift, the lift
 * carries them down and the van pays. Pure functions over one state object, so a game can be simulated.
 */
import { CITIES, FLOORS, MILESTONES, TOP } from './floors.ts'

export const SAVE_KEY = 'danz-idle-edificio-v1'
export const MAX_LEVEL = 200, MAX_LOOPS = 1e15
export const DROP_SECONDS = 14, DROP_TIMES = 4
export const AWAY_CAP = 8 * 3600, AWAY_SHARE = 0.5
const FLOOR_TIME = 0.55, STOP_TIME = 0.35, UNLOAD_TIME = 0.6
/** Crates wait by the lift up to this many seconds of work. */
const SHELF_SECONDS = 180

export type Lift = { at: number; to: number; load: number; wait: number }
export type Building = {
  v: 1; loops: number; earned: number; tour: number
  /** 0 = not built. Index 0 is Envíos: its level is the lift and the van. */
  levels: number[]
  stock: number[]
  lift: Lift; hype: number; drop: number
  /** Seconds until the golden record flies by, and seconds it is still on screen. */
  disc: number; discOn: number
  time: number
}
export type Event = { type: 'sale'; amount: number } | { type: 'pick'; floor: number } | { type: 'disc' } | { type: 'drop-end' }

export const createBuilding = (tour = 0): Building => ({
  v: 1, loops: 0, earned: 0, tour, levels: FLOORS.map((_, i) => i < 2 ? 1 : 0), stock: FLOORS.map(() => 0),
  lift: { at: 0, to: 0, load: 0, wait: 0 }, hype: 0, drop: 0, disc: 45, discOn: 0, time: 0,
})

const boosts = (level: number) => 2 ** MILESTONES.filter(m => level >= m).length
export const tourTimes = (tour: number) => 3 ** tour
/** Loops per second a floor makes by itself. */
export const rateOf = (b: Building, floor: number, level = b.levels[floor]) => floor === 0 || level < 1 ? 0 : FLOORS[floor].rate * level * boosts(level) * tourTimes(b.tour)
export const productionOf = (b: Building) => b.levels.reduce((sum, _, i) => sum + rateOf(b, i), 0)
/** What fits in one trip of the lift. */
export const capacityOf = (b: Building, level = b.levels[0]) => 11 * level * 1.09 ** (level - 1) * boosts(level) ** 0.5 * tourTimes(b.tour)
export const topFloor = (b: Building) => { let top = 1; for (let i = 1; i <= TOP; i++) if (b.levels[i] > 0) top = i; return top }
/** Seconds of a full round trip when every floor has something to load. */
export const tripTime = (b: Building) => { const top = topFloor(b); return 2 * top * FLOOR_TIME + top * STOP_TIME + UNLOAD_TIME }
/** What really reaches the till, per second. */
export const incomeOf = (b: Building) => Math.min(productionOf(b), capacityOf(b) / tripTime(b))
export const liftIsShort = (b: Building) => capacityOf(b) / tripTime(b) < productionOf(b) * 0.7

export function costOf(floor: number, level: number) {
  const { cost } = FLOORS[floor], growth = floor === 0 ? 1.17 : 1.15
  return Math.ceil(cost * growth ** (level - 1))
}
export function priceOf(b: Building, floor: number, count: number) {
  let total = 0
  for (let i = 0; i < count && b.levels[floor] + i < MAX_LEVEL; i++) total += costOf(floor, b.levels[floor] + i)
  return total
}
/** How many levels the button buys: 1, 10 or all that fit in the wallet (at least one). */
export function countFor(b: Building, floor: number, mode: 1 | 10 | 'max') {
  const left = MAX_LEVEL - b.levels[floor]
  if (mode !== 'max') return Math.min(left, mode)
  let count = 0, spent = 0
  while (count < left) { const next = costOf(floor, b.levels[floor] + count); if (spent + next > b.loops) break; spent += next; count++ }
  return Math.min(left, Math.max(1, count))
}
export function upgrade(b: Building, floor: number, count: number): boolean {
  if (b.levels[floor] < 1 || count < 1 || b.levels[floor] + count > MAX_LEVEL) return false
  const price = priceOf(b, floor, count)
  if (price > b.loops) return false
  b.loops -= price; b.levels[floor] += count
  return true
}
export const nextBuild = (b: Building) => { const i = b.levels.findIndex(level => level < 1); return i < 0 ? null : i }
export function build(b: Building): number | null {
  const floor = nextBuild(b)
  if (floor === null || FLOORS[floor].build > b.loops) return null
  b.loops -= FLOORS[floor].build; b.levels[floor] = 1
  return floor
}

const addStock = (b: Building, floor: number, amount: number) => { b.stock[floor] = Math.min(rateOf(b, floor) * SHELF_SECONDS, b.stock[floor] + amount) }
/** «¡Otra toma!»: a tap makes the room finish a bit more than half a second of work at once. */
export function cheer(b: Building, floor: number) {
  if (b.levels[floor] < 1) return 0
  if (b.drop <= 0) b.hype = Math.min(100, b.hype + 1.5)
  if (floor === 0) { b.lift.wait = 0; return 0 }
  const amount = rateOf(b, floor) * 0.6
  addStock(b, floor, amount)
  return amount
}
export function startDrop(b: Building) { if (b.hype < 100 || b.drop > 0) return false; b.hype = 0; b.drop = DROP_SECONDS; return true }

const earn = (b: Building, amount: number) => { b.loops = Math.min(MAX_LOOPS, b.loops + amount); b.earned = Math.min(MAX_LOOPS, b.earned + amount) }
export const discPrize = (b: Building) => Math.ceil(Math.max(25, incomeOf(b) * 45))
export function catchDisc(b: Building) { if (b.discOn <= 0) return 0; const prize = discPrize(b); earn(b, prize); b.discOn = 0; return prize }

export function step(b: Building, dt: number, random: () => number = Math.random): Event[] {
  const events: Event[] = [], fast = b.drop > 0
  b.time += dt
  for (let i = 1; i <= TOP; i++) if (b.levels[i] > 0) addStock(b, i, rateOf(b, i) * dt * (fast ? DROP_TIMES : 1))
  if (fast) { b.drop = Math.max(0, b.drop - dt); if (b.drop === 0) events.push({ type: 'drop-end' }) }
  else b.hype = Math.min(100, b.hype + dt * 0.9)
  // The golden record.
  if (b.discOn > 0) b.discOn = Math.max(0, b.discOn - dt)
  else if ((b.disc -= dt) <= 0) { b.disc = 70 + random() * 60; b.discOn = 11; events.push({ type: 'disc' }) }
  // The lift goes up to the highest floor and loads on the way down.
  let left = dt * (fast ? 3 : 1)
  const lift = b.lift
  for (let guard = 0; left > 1e-9 && guard < 40; guard++) {
    if (lift.wait > 0) { const w = Math.min(left, lift.wait); lift.wait -= w; left -= w; continue }
    if (lift.at === lift.to) {
      const floor = lift.at, room = capacityOf(b) * (fast ? DROP_TIMES : 1) - lift.load
      if (floor === 0) {
        if (lift.load > 0) { earn(b, lift.load); events.push({ type: 'sale', amount: lift.load }); lift.load = 0; lift.wait = UNLOAD_TIME; continue }
        if (!b.stock.some((s, i) => i > 0 && s > 0)) break
        lift.to = topFloor(b); continue
      }
      const take = Math.min(room, b.stock[floor])
      if (take > 0) { b.stock[floor] -= take; lift.load += take; lift.wait = STOP_TIME; events.push({ type: 'pick', floor }); lift.to = floor - 1; continue }
      lift.to = floor - 1; continue
    }
    const way = lift.to - lift.at, can = left / FLOOR_TIME
    if (Math.abs(way) <= can) { lift.at = lift.to; left -= Math.abs(way) * FLOOR_TIME } else { lift.at += Math.sign(way) * can; left = 0 }
  }
  return events
}

export function awayEarnings(b: Building, seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 60) return 0
  return Math.floor(incomeOf(b) * Math.min(AWAY_CAP, seconds) * AWAY_SHARE)
}
export const collectAway = (b: Building, amount: number) => earn(b, amount)

/** The tour opens with the rooftop at 10: a new city from zero, with everything worth three times more. */
export const TOUR_LEVEL = 10
export const canTour = (b: Building) => b.levels[TOP] >= TOUR_LEVEL
export const cityOf = (b: Building) => CITIES[b.tour % CITIES.length]
export const goOnTour = (b: Building) => canTour(b) ? createBuilding(b.tour + 1) : null

export type Goal = { text: string; floor: number; share: number }
export function goalOf(b: Building): Goal {
  const next = nextBuild(b)
  if (b.levels[1] < 3) return { text: 'Mejora Música', floor: 1, share: (b.levels[1] - 1) / 2 }
  if (liftIsShort(b) && b.levels[0] < MAX_LEVEL) return { text: 'Se acumulan cajas: mejora Envíos', floor: 0, share: Math.min(1, b.loops / costOf(0, b.levels[0])) }
  if (next !== null) return { text: `Construye ${FLOORS[next].name}`, floor: next, share: Math.min(1, b.loops / FLOORS[next].build) }
  if (!canTour(b)) return { text: `Azotea a nivel ${TOUR_LEVEL} y os vais de gira`, floor: TOP, share: b.levels[TOP] / TOUR_LEVEL }
  return { text: `Gira lista: ${CITIES[(b.tour + 1) % CITIES.length].name}`, floor: TOP, share: 1 }
}

export function serialize(b: Building, now: number) { return JSON.stringify({ ...b, savedAt: now }) }
export function parse(raw: string | null): { building: Building; savedAt: number } | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<Building> & { savedAt?: unknown }
    const num = (x: unknown, max: number, whole = false) => typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.min(max, whole ? Math.floor(x) : x) : 0
    if (v?.v !== 1 || !Array.isArray(v.levels)) return null
    const b = createBuilding(num(v.tour, 12, true))
    b.loops = num(v.loops, MAX_LOOPS); b.earned = num(v.earned, MAX_LOOPS); b.hype = num(v.hype, 100); b.time = num(v.time, 1e12)
    let open = true
    b.levels = FLOORS.map((_, i) => { const level = Math.max(i < 2 ? 1 : 0, num((v.levels as unknown[])[i], MAX_LEVEL, true)); open = open && level > 0; return open ? level : 0 })
    b.stock = FLOORS.map((_, i) => Math.min(rateOf(b, i) * SHELF_SECONDS, num((v.stock as unknown[] | undefined)?.[i], MAX_LOOPS)))
    return { building: b, savedAt: num(v.savedAt, 1e15) }
  } catch { return null }
}

const UNITS = ['', 'K', 'M', 'MM', 'B', 'BB']
/** Short Spanish numbers: 950, 1,2K, 34M, 2,5MM (thousand million). */
export function short(value: number) {
  let n = Math.max(0, value), u = 0
  while (n >= 1000 && u < UNITS.length - 1) { n /= 1000; u++ }
  const text = u === 0 ? String(Math.floor(n + 1e-6)) : n < 10 ? (Math.floor(n * 10) / 10).toString() : String(Math.floor(n))
  return text.replace('.', ',') + UNITS[u]
}
