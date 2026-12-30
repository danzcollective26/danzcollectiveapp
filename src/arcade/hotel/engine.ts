/**
 * Rules of EL LOCAL, without drawing anything. Nothing is earned by waiting: money stays on the floor
 * until the player walks over it, stations need boxes and tired people need a visit.
 */
import { createPlay, stepPlay, type Play } from './gestures.ts'
import { cleanLook, cleanPaint, FIRST_LOOK, type Look, type Paint } from './looks.ts'
import { CITIES, dailyNight, DECOR, DISC_BONUS, DISCS, HAPPENS, LEON, LUISMI, NIGHT_BONUS, NIGHT_SECONDS, NIGHT_WAIT, NIGHTS, PRIZES, TOUR_BONUS, type Count, type DecorId, type Kind, type NightId, type Twist } from './more.ts'
import { AWAY, TRAITS } from './team.ts'
import { cashOf, CENTER, COUNT, DOOR, FIRST, inside, openPadOf, padOf, PLACES, QUEUE, queueLine as line, queueSpot, ROW, SLOTS, slotsAt, stackOf, TOP_LEVEL, walkable, type Point } from './local.ts'

export const SAVE_KEY = 'danz-idle-local-v1', DROP_SECONDS = 12, DROP_TIMES = 3, VIP_TIMES = 8, LOOKS = 7
export type ClientState = 'queue' | 'go' | 'wait' | 'leave'
export type Client = { id: number; look: number; vip: boolean; state: ClientState; place: number; slot: number; x: number; z: number; ry: number; walking: boolean; path: Point[]; patience: number; progress: number; paid: boolean; mood: 'ok' | 'happy' | 'angry' }
export type Room = { level: number; staff: number; stock: number; cash: number; /** Jobs left before the person gets tired. */ energy: number; /** Clients served, for the orders. */ served: number }
export type Me = Point & { ry: number; walking: boolean; carry: number; legs: number; arms: number; magnet: number }
export type Courier = Point & { ry: number; walking: boolean; carry: number; to: number; path: Point[] }
/** Something that happens and waits for the player. `n` is what León asked for and `hold` how long one has stood there. */
export type Happening = Point & { kind: Kind; left: number; place: number; hold: number; n: number; started: boolean; ry: number; walking: boolean; path: Point[]; text: string }
/** What the player is doing with their hands: optional, and only while standing on the mark. */
export type Act = { place: number; client: number; play: Play; paid: boolean; /** Seconds on the screen. */ age: number }
/** `need` of something before the time is up; `noise` only counts with the neighbours. */
export type Night = { id: NightId; left: number; count: number; need: number; noise: number; twist: Twist | null; /** Date of the night of the day, or null. */ day: string | null }
export type OrderKind = 'serve' | 'mine' | 'boxes' | 'tips' | 'cash' | 'vip' | 'drop' | 'hands'
export type Order = { kind: OrderKind; place: number; need: number; from: number; reward: number; disc: boolean }
export type Local = {
  time: number; loops: number; earned: number; rating: number; hype: number; drop: number; goal: number; seed: number
  rooms: Room[]; me: Me; courier: Courier; clients: Client[]; opening: number; arrival: number; vipIn: number; desk: number; boxes: number; nextBox: number; nextId: number; hand: number
  event: Happening | null; eventIn: number; orders: Order[]; discs: string[]; decor: DecorId[]; prizes: string[]; city: number
  done: Record<Count, number>
  /** Who works in each room, by the room where they started. */
  posts: number[]
  act: Act | null; /** Seconds standing still, seconds the next client waits for the hands, good ones in a row and until there are more boxes to sort. */ rest: number; keen: number; streak: number; sortIn: number; /** Cards left untouched in a row. */ ignored: number
  night: Night | null; nightIn: number; wins: Record<NightId, number>
  look: Look; paint: Paint[]; spots: Partial<Record<DecorId, Point>>; /** Scenery in the arms of the player. */ holding: DecorId | null
  /** People still to come out of the train, in Tokyo. */ train: number
  /** Last night of the day that was won, and how many. */ today: string; dailies: number
}
export type Event =
  | { type: 'checkin' | 'start' | 'vip' | 'angry'; client: Client } | { type: 'paid'; client: Client; place: number; amount: number; tip: boolean }
  | { type: 'cash'; place: number; amount: number } | { type: 'pick' } | { type: 'deliver' | 'open' | 'tired' | 'awake'; place: number } | { type: 'goal'; index: number; reward: number; /** How many at once. */ met: number } | { type: 'drop-end' }
  | { type: 'happen' | 'missed'; kind: Kind; text: string } | { type: 'hands'; place: number; score: number; amount: number; streak: number } | { type: 'night'; id: NightId; won: boolean; first: boolean; amount: number; noisy: boolean; disc: string | null }
  | { type: 'solved'; kind: Kind; amount: number; disc: string | null; at: Point } | { type: 'short' }
export type Input = { x: number; z: number }

const room = (level = 0): Room => ({ level, staff: 0, stock: 0, cash: 0, energy: 0, served: 0 })
export function createLocal(seed = 1): Local {
  return {
    time: 0, loops: 0, earned: 0, rating: 3, hype: 0, drop: 0, goal: 0, seed, rooms: PLACES.map((_, i) => room(i <= FIRST ? 1 : 0)), me: { x: -0.4, z: 1.2, ry: 0, walking: false, carry: 0, legs: 0, arms: 0, magnet: 0 }, courier: { ...inside(1, -0.6, -0.5), ry: 0, walking: false, carry: 0, to: -1, path: [] },
    clients: [], opening: 0, arrival: 0.4, vipIn: 70, desk: 0, boxes: 4, nextBox: 0, nextId: 1, hand: 0, done: { checkins: 0, picked: 0, delivered: 0, mine: 0, served: 0, collected: 0, vips: 0, drops: 0, lost: 0, woken: 0, tips: 0, solved: 0, rats: 0, orders: 0, feats: 0, tours: 0, tries: 0, hands: 0, nights: 0 },
    event: null, eventIn: 55, orders: [], discs: [], decor: [], prizes: [], city: 0,
    posts: PLACES.map((_, i) => i), act: null, rest: 0, keen: 0, streak: 0, sortIn: 0, ignored: 0, night: null, nightIn: 0, wins: Object.fromEntries(NIGHTS.map(n => [n.id, 0])) as Record<NightId, number>, look: { ...FIRST_LOOK }, paint: PLACES.map(() => ({ wall: 0, floor: 0 })), spots: {}, holding: null, train: 0, today: '', dailies: 0,
  }
}
const roll = (g: Local) => { g.seed = (g.seed * 1664525 + 1013904223) >>> 0; return g.seed / 4294967296 }
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

/* ---------- numbers ---------- */
/** Prices go up with every city as what is paid there does, so none of them is over in a few minutes. */
export const cityCost = (g: Local) => (g.city ? (1 + g.city * TOUR_BONUS) * (0.42 + Math.min(12, g.city) * 0.05) : 1)
export const openCost = (g: Local, i: number) => Math.round(PLACES[i].open * cityCost(g))
/** What a level adds to the price and to the next cost: getting better has to beat saving for the next room. */
export const GROWTH = 1.34, STEP = 1.5
export const priceAt = (i: number, level: number) => Math.round(PLACES[i].price * GROWTH ** (level - 1))
export const stationCost = (g: Local, i: number) => Math.round(PLACES[i].cost * STEP ** (g.rooms[i].level - 1) * cityCost(g))
/** What a person costs goes with the person, wherever they work. */
export const staffCost = (g: Local, i: number) => Math.round(PLACES[g.posts[i]].hire * (g.rooms[i].staff ? 0.62 * STEP ** g.rooms[i].staff : 1) * cityCost(g))
/** Seconds a person needs for one job, and jobs before a rest. */
export const staffTime = (i: number, staff: number) => (i === 0 ? 3 : 6.2) / (1 + 0.13 * (staff - 1))
export const staffEnergy = (staff: number) => 5 + staff * 2
export const traitAt = (g: Local, i: number) => TRAITS[g.posts[i]]
/** How fast whoever is in a room goes, with their gift, their catch and the music of Tomy. */
export const paceAt = (g: Local, i: number) => (g.night?.twist === 'resaca' ? 0.6 : 1) * (traitAt(g, i).speed ?? 1) * (g.posts[i] === i ? 1 : AWAY) * g.rooms.reduce((n, r, k) => k !== i && r.staff && r.energy > 0 ? n * (traitAt(g, k).lifts ?? 1) : n, 1)
export const energyAt = (g: Local, i: number) => Math.max(2, Math.round(staffEnergy(g.rooms[i].staff) * (traitAt(g, i).energy ?? 1)))
const wakeAll = (g: Local) => g.rooms.forEach((r, i) => { if (r.staff) r.energy = energyAt(g, i) })
export const TIRED = 0.3
export const boxTime = (level: number) => 3 / (1 + 0.22 * (level - 1))
export const boxRoom = (level: number) => 6 + level * 2
export const stockRoom = (level: number) => 3 + level
const has = (g: Local, does: string) => DECOR.filter(d => d.does === does && g.decor.includes(d.id)).length
export const cityOf = (g: Local) => CITIES[g.city % CITIES.length]
/** Records, scenery and cities make everything pay more. */
export const payTimes = (g: Local) => (1 + g.discs.length * DISC_BONUS) * (1 + (g.decor.includes('flor') ? 0.05 : 0) + (g.decor.includes('laser') ? 0.1 : 0)) * (1 + g.city * TOUR_BONUS) * (1 + NIGHTS.filter(n => g.wins[n.id]).length * NIGHT_BONUS)
export const calmTimes = (g: Local) => 1 + has(g, 'calm') * 0.12
/** Fame brings more people, more VIPs and better nights, and people who wait less: stars have to be kept. */
export const patienceTimes = (g: Local) => (1.15 - Math.max(0, g.rating - 3) * 0.3) * (g.night?.twist === 'prisa' ? 0.65 : 1)
export const starVips = (g: Local) => g.rating >= 4.5 ? 1.8 : g.rating >= 4 ? 1.3 : g.rating < 2.5 ? 0.5 : 1
export const starNights = (g: Local) => g.rating >= 4.5 ? 1.5 : g.rating >= 4 ? 1.2 : 1
export const hypeTimes = (g: Local) => (1 + has(g, 'hype') * 0.2) * cityOf(g).hype * (g.night?.id === 'festival' ? 3 : 1)
/** What a client pays today. */
export const payAt = (g: Local, i: number, level = g.rooms[i].level) => Math.round(priceAt(i, level) * payTimes(g))
export const cashRoom = (g: Local, i: number) => payAt(g, i) * 16
export const arrivalTime = (g: Local) => { const open = g.rooms.slice(FIRST).filter(r => r.level > 0).length; return 7.4 / (0.75 + 0.42 * open) / (1 + 0.07 * (g.rooms[0].level - 1)) / (0.55 + g.rating * 0.15) / cityOf(g).crowd / (g.night?.id === 'inauguracion' ? 1.6 : 1) / (g.night?.twist === 'gentio' ? 1.5 : 1) }
/** In Ibiza the sun is on one side of the place, and then on the other. */
export const SUN = 40
export const sunSide = (g: Local) => cityOf(g).id !== 'ibiza' ? 0 : Math.floor(g.time / SUN) % 2 ? -1 : 1
export const dropTime = (g: Local) => cityOf(g).id === 'berlin' ? 20 : DROP_SECONDS
export type Gift = 'legs' | 'arms' | 'magnet'
export const GIFT_TOP = 5
export const giftCost = (g: Local, k: Gift) => Math.round(({ legs: 60, arms: 90, magnet: 75 })[k] * 3.6 ** g.me[k] * cityCost(g))
export const speedOf = (me: Me) => 3.75 + me.legs * 0.4
export const carryOf = (me: Me) => 2 + me.arms
export const reachOf = (me: Me) => 0.95 + me.magnet * 0.32
export const nextPlace = (g: Local) => { const i = g.rooms.findIndex(r => r.level === 0); return i < 0 ? null : i }
/** Rows of the building that can be seen: those with an open room, or the one about to open. */
export const rowsOf = (g: Local) => PLACES[nextPlace(g) ?? COUNT - 1].row + 1
const tired = (r: Room) => r.staff > 0 && r.energy <= 0
export const isTired = (g: Local, i: number) => tired(g.rooms[i])

/* ---------- buying ---------- */
const spend = (g: Local, cost: number) => { if (g.loops < cost) return false; g.loops -= cost; return true }
export function upgradeStation(g: Local, i: number) { const r = g.rooms[i]; if (r.level < 1 || r.level >= TOP_LEVEL || !spend(g, stationCost(g, i))) return false; r.level++; return true }
export function upgradeStaff(g: Local, i: number) { const r = g.rooms[i]; if (r.level < 1 || r.staff >= TOP_LEVEL || !spend(g, staffCost(g, i))) return false; r.staff++; r.energy = energyAt(g, i); return true }
/** Two people change rooms. Baul and Mono never leave theirs. */
export function swapStaff(g: Local, i: number, k: number) { const a = g.rooms[i], b = g.rooms[k]; if (i === k || i < FIRST || k < FIRST || !a?.staff || !b?.staff) return false; [a.staff, b.staff] = [b.staff, a.staff]; [a.energy, b.energy] = [b.energy, a.energy]; [g.posts[i], g.posts[k]] = [g.posts[k], g.posts[i]]; return true }
export function upgradeMe(g: Local, k: Gift) { if (g.me[k] >= GIFT_TOP || !spend(g, giftCost(g, k))) return false; g.me[k]++; return true }
export function startDrop(g: Local) { if (g.hype < 100 || g.drop > 0) return false; g.hype = 0; g.drop = dropTime(g); g.done.drops++; if (g.night?.id === 'festival') g.night.count++; wakeAll(g); return true }

/* ---------- board: orders, records, scenery, prizes and tour ---------- */
/** Best paid client right now: rewards grow with the place. */
export const worth = (g: Local) => Math.max(...g.rooms.map((r, i) => i >= FIRST && r.level ? payAt(g, i) : 0))
export const ORDERS = 3, ORDERS_FROM = 9
const countOf = (g: Local, o: Pick<Order, 'kind' | 'place'>) => o.kind === 'serve' ? g.rooms[o.place].served : o.kind === 'mine' ? g.done.mine : o.kind === 'boxes' ? g.done.delivered : o.kind === 'tips' ? g.done.tips : o.kind === 'cash' ? g.earned : o.kind === 'vip' ? g.done.vips : o.kind === 'hands' ? g.done.hands : g.done.drops
export const orderShare = (g: Local, o: Order) => Math.max(0, Math.min(1, (countOf(g, o) - o.from) / o.need))
export const orderDone = (g: Local, o: Order) => Math.min(o.need, Math.max(0, countOf(g, o) - o.from))
export function orderText(o: Order): string {
  switch (o.kind) { case 'serve': return `${o.need} clientes contentos en ${PLACES[o.place].name}`; case 'mine': return `Atiende tú a ${o.need} clientes`; case 'boxes': return `Reparte tú ${o.need} cajas`; case 'tips': return `Consigue ${o.need} propinas`; case 'cash': return `Gana ${short(o.need)} Loops`; case 'vip': return `Atiende a ${o.need === 1 ? 'un VIP' : `${o.need} VIP`}`; case 'hands': return `Borda ${o.need} gestos`; case 'drop': return `Suelta ${o.need === 1 ? 'un DROP' : `${o.need} DROP`}` }
}
function newOrder(g: Local): Order {
  const open = g.rooms.flatMap((r, i) => i >= FIRST && r.level ? [i] : []), kinds = (['serve', 'serve', 'mine', 'boxes', 'tips', 'cash', 'vip', 'drop', ...(g.done.hands ? ['hands', 'hands'] : [])] as OrderKind[]).filter(k => !g.orders.some(o => o.kind === k)), kind = kinds[Math.floor(roll(g) * kinds.length)], place = open[Math.floor(roll(g) * open.length)], w = worth(g), hard = 1 + Math.min(1, g.done.orders / 20)
  const need = kind === 'serve' ? Math.round((8 + roll(g) * 6) * hard) : kind === 'mine' ? Math.round(8 * hard) : kind === 'boxes' ? Math.round(10 * hard) : kind === 'tips' ? Math.round(7 * hard) : kind === 'cash' ? Math.round(w * 22 * hard) : kind === 'hands' ? Math.round(4 * hard) : 1
  return { kind, place, need, from: countOf(g, { kind, place }), reward: Math.round(w * (kind === 'serve' ? 4 + place / 3 : 5) * hard), disc: (g.done.orders + g.orders.length) % 4 === 3 }
}
/** Next record that is missing, or null with the whole collection. */
function newDisc(g: Local): string | null { const left = DISCS.filter(d => !d.city && !g.discs.includes(d.id)); if (!left.length) return null; const d = left[Math.floor(roll(g) * left.length)]; g.discs.push(d.id); return d.id }
/** Record of the city one is leaving; each is given once. */
export const cityDisc = (g: Local) => DISCS.find(d => d.city === cityOf(g).id)?.id ?? null
const earn = (g: Local, n: number) => { g.loops += n; g.earned += n }
export function handOrder(g: Local, k: number): { reward: number; disc: string | null } | null { const o = g.orders[k]; if (!o || orderShare(g, o) < 1) return null; g.orders.splice(k, 1); earn(g, o.reward); g.done.orders++; const disc = o.disc ? newDisc(g) : null; g.orders.splice(k, 0, newOrder(g)); return { reward: o.reward, disc } }
export function buyDecor(g: Local, id: DecorId) { const d = DECOR.find(d => d.id === id); if (!d || g.decor.includes(id) || !decorFits(g, id) || !spend(g, d.cost)) return false; if (!decorOk(g, id, d.at)) { const spot = freeSpot(g, id); if (spot) g.spots[id] = spot } g.decor.push(id); return true }
/** Something else can already be standing in its place. */
function freeSpot(g: Local, id: DecorId): Point | null { for (let row = 0; row < rowsOf(g); row++) for (const x of [-4.9, 4.9, -4, 4, -3, 3, -2, 2]) for (const z of [1.7, 1.2]) { const p = { x, z: z - row * ROW - (row ? 0.4 : 0) }; if (decorOk(g, id, p)) return p } return null }
/** Scenery goes in front of rooms that can be seen already. */
export const decorFits = (g: Local, id: DecorId) => { const d = DECOR.find(d => d.id === id)!; return -Math.round((d.at.z - 1.3) / ROW) < rowsOf(g) }
export const prizeCount = (g: Local, k: number) => { const { of } = PRIZES[k]; return of === 'discs' ? g.discs.length : of === 'decor' ? g.decor.length : of === 'rooms' ? g.done.tours ? COUNT : g.rooms.filter(r => r.level).length : g.done[of] }
export const prizeReward = (g: Local, k: number) => Math.round(PRIZES[k].pays * worth(g) * 0.6)
export const prizeReady = (g: Local, k: number) => !g.prizes.includes(PRIZES[k].id) && prizeCount(g, k) >= PRIZES[k].need
export function takePrize(g: Local, k: number) { if (!prizeReady(g, k)) return 0; const n = prizeReward(g, k); g.prizes.push(PRIZES[k].id); earn(g, n); return n }
/** Everything open and the last room put to work: nobody leaves without having heard Tomy. */
export const TOUR_SERVED = 10
export const canTour = (g: Local) => nextPlace(g) === null && g.rooms[COUNT - 1].served >= TOUR_SERVED
/** The place closes and opens in the next city. Records, prizes and what was learnt go along. */
export function goOnTour(g: Local) { if (!canTour(g)) return false; const { prizes, done, seed, time, wins, look, paint, today, dailies } = g, city = g.city + 1, disc = cityDisc(g), discs = disc && !g.discs.includes(disc) ? [...g.discs, disc] : g.discs; Object.assign(g, createLocal(seed), { today, dailies, discs, prizes, done, time, wins, look, paint, city, goal: TOUR_GOAL }); g.loops = Math.round(60 * cityCost(g)); done.tours++; return true }

/* ---------- moving the scenery ---------- */
export const decorAt = (g: Local, id: DecorId): Point => g.spots[id] ?? DECOR.find(d => d.id === id)!.at
/** Where it would land: just in front of the player. */
export const dropSpot = (g: Local): Point => ({ x: g.me.x + Math.sin(g.me.ry) * 0.6, z: g.me.z + Math.cos(g.me.ry) * 0.6 })
/** Not in the aisle, nor on top of a mark, the money, the boxes, the queue or another piece. */
export function decorOk(g: Local, id: DecorId, p: Point) {
  const row = Math.max(0, Math.round((1.3 - p.z) / ROW)); if (row >= rowsOf(g) || Math.abs(p.x) < 1.35 || Math.abs(p.x) > CENTER + 2.1 || !walkable(p.x, Math.min(p.z, 1.99), rowsOf(g)) || p.z > 2.05) return false
  const busy = PLACES.flatMap((q, i) => q.row !== row ? [] : [padOf(i), cashOf(i), stackOf(i), openPadOf(i)]); if (!row) busy.push(...line)
  return busy.every(q => far(p, q) > 0.85) && g.decor.every(k => k === id || far(p, decorAt(g, k)) > 0.95)
}
export function holdDecor(g: Local, id: DecorId | null) { if (id && !g.decor.includes(id)) return false; g.holding = id; return true }
export function putDecor(g: Local) { const id = g.holding, p = dropSpot(g); if (!id || !decorOk(g, id, p)) return false; g.spots[id] = { x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100 }; g.holding = null; return true }

/* ---------- special nights ---------- */
export const canNight = (g: Local) => !g.night && g.nightIn <= 0 && g.goal >= ORDERS_FROM && g.rooms[FIRST + 1].level > 0
/** What is asked grows with the place and with every time it has been won. */
export function nightNeed(g: Local, id: NightId) {
  const hard = 1 + Math.min(5, g.wins[id]) * (id === 'manos' ? 0.08 : 0.18), rooms = g.rooms.slice(FIRST).filter(r => r.level).length
  return Math.round(hard * ({ inauguracion: 11 + rooms * 2.2, vecinos: 8 + rooms * 1.7, manos: 6, festival: 3, plomos: 7 + rooms * 0.3, alfombra: 6 + Math.min(4, rooms) * 0.5 })[id])
}
export const nightPrize = (g: Local, id: NightId) => Math.round(worth(g) * 20 * (1 + Math.min(5, g.wins[id]) * 0.18) * starNights(g))
/** The night of the day: the same for everybody, once a day, and nothing is lost by not coming. */
export const DAILY_TIMES = 2, DAILY_DISC = 3
export const canDaily = (g: Local, day: string) => !g.night && g.goal >= ORDERS_FROM && g.rooms[FIRST + 1].level > 0 && g.today !== day
export function startDaily(g: Local, day: string) { if (!canDaily(g, day)) return false; const { night, twist } = dailyNight(day), wait = g.nightIn; g.nightIn = 0; if (!startNight(g, night)) { g.nightIn = wait; return false } Object.assign(g.night!, { twist, day }); return true }
export function startNight(g: Local, id: NightId) { if (!canNight(g)) return false; g.night = { id, left: NIGHT_SECONDS, count: 0, need: nightNeed(g, id), noise: 20, twist: null, day: null }; g.event = null; if (id === 'alfombra') g.vipIn = 2; return true }

/* ---------- walking ---------- */
const lane = (to: Point, from: Point) => to.z < from.z ? 0.38 : -0.38
/** Along the aisle and then in: nobody crosses a wall. */
export function route(from: Point, to: Point): Point[] {
  const row = (p: Point) => Math.round(-(p.z - 0.4) / ROW), path: Point[] = []
  if (row(from) !== row(to) || from.z > 2.1 || to.z > 2.1) { const x = lane(to, from), z0 = from.z > 2.1 ? from.z : -Math.max(0, row(from)) * ROW + 0.75, z1 = to.z > 2.1 ? to.z : -Math.max(0, row(to)) * ROW + 0.75; if (Math.abs(from.x) > 0.75) path.push({ x, z: z0 }); path.push({ x, z: z1 }) }
  path.push(to); return path
}
type Walker = Point & { ry: number; walking: boolean; path: Point[] }
function walk(w: Walker, speed: number, dt: number) {
  let left = speed * dt; w.walking = w.path.length > 0
  while (left > 0 && w.path.length) { const t = w.path[0], d = far(w, t); if (d <= left) { w.x = t.x; w.z = t.z; left -= d; w.path.shift() } else { w.ry = Math.atan2(t.x - w.x, t.z - w.z); w.x += (t.x - w.x) / d * left; w.z += (t.z - w.z) / d * left; left = 0 } }
  return w.path.length === 0
}

/* ---------- goals ---------- */
export type Goal = { text: string; share(g: Local): number; at(g: Local): Point | null; reward: number }
const buyRoom = (i: number, reward: number): Goal => ({ text: `Abre ${PLACES[i].name}`, share: g => g.rooms[i].level ? 1 : Math.min(0.99, (g.opening + g.loops) / openCost(g, i)), at: g => g.loops + g.opening >= openCost(g, i) ? openPadOf(i) : null, reward })
const hire = (i: number, reward: number): Goal => ({ text: `Toca ${PLACES[i].name} y contrata a ${PLACES[i].worker}`, share: g => g.rooms[i].staff ? 1 : Math.min(0.99, g.loops / staffCost(g, i)), at: g => g.loops >= staffCost(g, i) ? padOf(i) : null, reward })
const raise = (i: number, level: number, reward: number): Goal => ({ text: `Toca ${PLACES[i].name} y sube el puesto al ${level}`, share: g => Math.min(1, g.rooms[i].level / level), at: g => g.loops >= stationCost(g, i) ? padOf(i) : null, reward })
/** After a tour the first lessons are skipped. */
const TOUR_GOAL = 5
export const GOALS: readonly Goal[] = [
  { text: 'Ponte en la marca de la Puerta', share: g => Math.min(1, g.done.checkins), at: () => padOf(0), reward: 0 },
  { text: 'Coge cajas en Envíos', share: g => Math.min(1, g.done.picked), at: () => padOf(1), reward: 0 },
  { text: 'Lleva las cajas a Música', share: g => Math.min(1, g.done.delivered), at: g => g.me.carry ? padOf(2) : padOf(1), reward: 0 },
  { text: 'Graba con el cliente desde la marca', share: g => Math.min(1, g.done.mine), at: g => g.clients.some(c => c.state !== 'queue' && c.state !== 'leave') ? g.rooms[2].stock || g.clients.some(c => c.paid) ? padOf(2) : g.me.carry ? padOf(2) : padOf(1) : padOf(0), reward: 0 },
  { text: 'Pisa el dinero para cobrar', share: g => Math.min(1, g.done.collected), at: () => cashOf(2), reward: 15 },
  raise(2, 2, 15), hire(2, 25),
  { text: 'En la marca de Música, clava el ritmo', share: g => g.rooms[3].level ? 1 : Math.min(1, g.done.tries), at: () => padOf(2), reward: 25 },
  buyRoom(3, 40),
  { text: 'Atiende tú a 6 clientes en total', share: g => Math.min(1, g.done.mine / 6), at: () => null, reward: 60 },
  raise(2, 3, 60), hire(0, 80), hire(3, 120),
  { text: 'Llena el DROP y suéltalo', share: g => g.done.drops ? 1 : Math.min(0.99, g.hype / 100), at: () => null, reward: 150 },
  hire(1, 200), buyRoom(4, 300),
  { text: 'Atiende tú a un VIP', share: g => Math.min(1, g.done.vips), at: g => { const c = g.clients.find(c => c.vip && c.state === 'wait'); return c ? padOf(c.place) : null }, reward: 400 },
  hire(4, 400), raise(3, 6, 700), buyRoom(5, 1200), hire(5, 1500), raise(4, 6, 2500), buyRoom(6, 5000), hire(6, 6000),
  { text: 'Llega casi a 5 estrellas', share: g => g.rating >= 4.8 ? 1 : g.rating / 4.8, at: () => null, reward: 8000 },
  { text: 'Entrega un encargo del Tablón', share: g => Math.min(1, g.done.orders), at: () => null, reward: 9000 },
  buyRoom(7, 20000), hire(7, 25000), raise(2, 10, 30000), buyRoom(8, 60000), hire(8, 80000), buyRoom(9, 200000), hire(9, 250000),
  { text: 'Consigue 8 discos', share: g => Math.min(1, g.discs.length / 8), at: () => null, reward: 300000 },
  { text: 'Supera una noche especial', share: g => Math.min(1, g.done.nights), at: () => null, reward: 400000 },
  buyRoom(10, 700000), hire(10, 800000), buyRoom(11, 2000000), hire(11, 2500000),
  { text: 'Todas las salas al nivel 10', share: g => g.rooms.reduce((n, r) => n + r.level, 0) / (COUNT * TOP_LEVEL), at: () => null, reward: 1_000_000 },
  { text: 'Todo el equipo al nivel 10', share: g => g.rooms.reduce((n, r) => n + r.staff, 0) / (COUNT * TOP_LEVEL), at: () => null, reward: 5_000_000 },
]
export const goalOf = (g: Local) => GOALS[g.goal] ?? null

/* ---------- things that happen ---------- */
/** Starts one of them somewhere that can be reached, and returns what the sign says. */
export function happenNow(g: Local, kind: Kind): string {
  const open = g.rooms.flatMap((r, i) => i >= FIRST && r.level ? [i] : []), rows = rowsOf(g), place = open[Math.floor(roll(g) * open.length)], spot = (row: number) => -row * ROW + (row ? 1.15 : 1.5),
    // Never on top of the player: one has to go and find them.
    away = Array.from({ length: rows }, (_, row) => row).filter(row => Math.abs(spot(row) - g.me.z) > 2.5), row = away[Math.floor(roll(g) * away.length)] ?? 0, side = roll(g) < 0.5 ? -1 : 1
  const at = kind === 'apagon' ? padOf(place) : kind === 'paquete' ? { x: 0.45, z: 2.5 } : kind === 'cola' ? DOOR : kind === 'rata' ? { x: 0, z: -(rows - 1) * ROW - 0.4 } : { x: side * 0.5, z: spot(row) }
  const text = kind === 'paquete' ? `Está en ${LUISMI[Math.floor(roll(g) * LUISMI.length)]}. Recógelo en la entrada` : kind === 'apagon' ? `${PLACES[place].name} a oscuras: sube el diferencial` : kind === 'alpi' ? `Todas las cajas por ${short(worth(g) * 2)}. No preguntes` : HAPPENS[kind].line
  g.event = { kind, ...at, left: HAPPENS[kind].seconds, place, hold: 0, n: 0, started: false, ry: side < 0 ? 0.6 : -0.6, walking: false, path: [], text }; return text
}

/** The first round is learnt without anything else on the screen. */
export const HANDS_FROM = 5
/** The little games get harder, and pay better, with the level of the room. */
export const hardAt = (level: number) => level >= 8 ? 2 : level >= 4 ? 1 : 0
/** Seconds to read the card before everything goes on without it. Whoever ignores it three times is not made to wait again until they touch one. */
export const LOOK_AT_IT = 4
const handed = (g: Local) => !!g.act && (g.act.play.on || g.act.age < (g.ignored < 3 ? LOOK_AT_IT : 0))

/* ---------- one step ---------- */
export function step(g: Local, input: Input, dt: number): Event[] {
  const out: Event[] = [], times = g.drop > 0 ? DROP_TIMES : 1, me = g.me, rows = rowsOf(g); g.time += dt
  if (g.drop > 0) { g.drop = Math.max(0, g.drop - dt); if (!g.drop) { out.push({ type: 'drop-end' }); if (cityOf(g).id === 'berlin') g.rooms.forEach((r, i) => { if (r.staff && r.energy > 0) { r.energy = 0; out.push({ type: 'tired', place: i }) } }) } }

  // The player: slides along the walls instead of stopping.
  const push = Math.hypot(input.x, input.z); me.walking = push > 0.12
  if (me.walking) {
    const v = speedOf(me) * Math.min(1, push) * dt, dx = input.x / push * v, dz = input.z / push * v; me.ry = Math.atan2(dx, dz)
    if (walkable(me.x + dx, me.z + dz, rows)) { me.x += dx; me.z += dz } else if (walkable(me.x + dx, me.z, rows)) me.x += dx; else if (walkable(me.x, me.z + dz, rows)) me.z += dz
  }
  g.rest = me.walking ? 0 : g.rest + dt; if (g.act) { stepPlay(g.act.play, dt); g.act.age += dt }
  const on = (i: number) => far(me, padOf(i)) < 0.95, calm = calmTimes(g) * patienceTimes(g), city = cityOf(g), dark = g.event?.kind === 'apagon' ? g.event.place : -1

  // People arrive while there is room in the queue.
  // Until the first client is served nobody gets tired: the player is still learning where things are.
  const learning = !g.done.mine
  const queue = g.clients.filter(c => c.state === 'queue'), open = g.rooms.flatMap((r, i) => i >= FIRST && r.level ? [i] : [])
  g.arrival -= dt
  if (g.arrival <= 0 && queue.length < QUEUE) {
    // In Tokyo they come out of the train all together; the average is the same.
    if (city.id === 'tokio' && !learning) { if (g.train <= 0) g.train = QUEUE; g.train--; g.arrival = g.train > 0 ? 0.3 : arrivalTime(g) * QUEUE * 0.85 } else g.arrival = arrivalTime(g) * (0.75 + roll(g) * 0.5)
    g.clients.push({ id: g.nextId++, look: g.nextId * 3 % LOOKS, vip: false, state: 'queue', place: 0, slot: -1, ...DOOR, x: DOOR.x + (roll(g) - 0.5) * 0.6, ry: Math.PI, walking: true, path: [], patience: 1, progress: 0, paid: false, mood: 'ok' }) }
  const free = (i: number) => { for (let s = 0; s < slotsAt(g.rooms[i].level); s++) if (!g.clients.some(c => c.place === i && c.slot === s && (c.state === 'go' || c.state === 'wait'))) return s; return -1 }
  const send = (c: Client, i: number, slot: number) => { c.state = 'go'; c.place = i; c.slot = slot; c.patience = 1; c.path = route(c, inside(i, ...SLOTS[slot] as [number, number])) }
  // Now and then somebody important, who only trusts the player.
  const red = g.night?.id === 'alfombra'; if (open.length > 1) g.vipIn -= dt * (red ? 1 : city.vips * starVips(g))
  if (g.vipIn <= 0) { const spots = open.filter(i => free(i) >= 0), i = spots[Math.floor(roll(g) * spots.length)]; if (i !== undefined) { g.vipIn = red ? 9 : 60 + roll(g) * 30; const c: Client = { id: g.nextId++, look: 0, vip: true, state: 'go', place: i, slot: free(i), ...DOOR, ry: Math.PI, walking: true, path: [], patience: 1, progress: 0, paid: false, mood: 'ok' }; g.clients.push(c); send(c, i, c.slot); out.push({ type: 'vip', client: c }) } }

  // Reception: the first of the queue goes to a free place.
  const desk = g.rooms[0]
  queue.forEach((c, k) => { const spot = queueSpot(k); if (far(c, spot) > 0.05 && (!c.path.length || far(c.path[c.path.length - 1], spot) > 0.05)) c.path = c.z > 2.1 ? [{ x: 0, z: 2 }, spot] : [spot]; if (walk(c, 2.3, dt)) c.ry = k < 3 ? Math.PI : -Math.PI / 2; if (!c.walking && !learning && !(g.act?.client === c.id && handed(g))) c.patience -= dt / calm / 75 / (desk.staff && !tired(desk) ? traitAt(g, 0).calm ?? 1 : 1) })
  const first = queue[0], places = open.filter(i => free(i) >= 0)
  if (first && !first.walking && first.patience > 0 && places.length) {
    const asked = g.act?.client === first.id && handed(g); if (asked) g.desk = g.act!.play.score === null ? Math.min(0.9, g.desk) : 1; else if (on(0) && g.keen <= 0) g.desk += dt / 0.9; if (desk.staff && !asked) g.desk += dt / staffTime(0, desk.staff) * paceAt(g, 0) * (tired(desk) ? TIRED : 1)
    if (g.desk >= 1) {
      g.desk = 0; g.done.checkins++; const guard = desk.staff > 0 && !on(0); if (guard) useUp(desk, 0)
      if (guard && scares(0)) { g.rating = Math.max(1, g.rating - 0.06); leave(first, 'angry'); out.push({ type: 'angry', client: first }) } else {
      // Dearer rooms are asked for more often.
      let ticket = roll(g) * places.reduce((n, i) => n + i, 0), to = places[0]; for (const i of places) { ticket -= i; if (ticket <= 0) { to = i; break } }
      send(first, to, free(to)); out.push({ type: 'checkin', client: first }) }
    }
  } else if (!first) g.desk = 0
  // Standing on the mark of an empty room calls the next one over: whoever wants to work always has somebody to look after.
  const post = open.find(i => on(i)), waits = g.clients.find(c => c.state === 'queue')
  if (post && waits && !waits.walking && !g.act && g.goal >= HANDS_FROM && g.rest > 0.35 && g.rooms[post].stock > 0 && post !== dark && free(post) >= 0 && !g.clients.some(c => c.place === post && (c.state === 'go' || c.state === 'wait'))) { g.desk = 0; g.done.checkins++; send(waits, post, free(post)); out.push({ type: 'checkin', client: waits }) }
  /** One in so many, with whoever works there. */
  function scares(i: number) { const n = traitAt(g, i).scare; return n !== undefined && roll(g) < 1 / n }
  function useUp(r: Room, i: number) { if (city.id === 'nuevayork') return; if (r.energy > 0 && --r.energy <= 0) out.push({ type: 'tired', place: i }) }

  // Stations.
  function leave(c: Client, mood: 'happy' | 'angry') { c.state = 'leave'; c.mood = mood; c.path = route(c, { x: DOOR.x - 0.4, z: DOOR.z }) }
  let served: { client: Client; place: number } | null = null
  for (const c of g.clients) {
    if (c.state === 'go') { if (walk(c, 2.4, dt)) { c.state = 'wait'; c.ry = Math.PI + PLACES[c.place].side * (0.35 - c.slot * 0.35) } }
    else if (c.state === 'leave') walk(c, c.mood === 'angry' ? 3 : 2.3, dt)
  }
  for (const i of open) {
    const r = g.rooms[i], here = g.clients.filter(c => c.state === 'wait' && c.place === i).sort((a, b) => a.patience - b.patience), full = r.cash >= cashRoom(g, i) || i === dark
    const trait = traitAt(g, i), begin = (c: Client, free = false) => { if (!r.stock) return false; if (!free) r.stock--; c.paid = true; out.push({ type: 'start', client: c }); return true }
    const finish = (c: Client, mine: boolean, score = -1) => {
      const w = mine ? {} as typeof trait : trait, tip = c.patience > 0.6 && !w.noTips && !(score >= 0 && score < 0.3), star = !!w.jackpot && !c.vip && roll(g) < 1 / w.jackpot, kind = city.id === 'mexico' ? 1.8 : 1.25
      const base = payAt(g, i) * times, extra = score >= 0.3 ? Math.round(base * score * (1.8 + 0.2 * hardAt(g.rooms[i].level)) * (1 + Math.min(5, g.streak) * 0.1) * (c.vip ? 3 : 1)) : 0, amountPaid = Math.round(base * (c.vip ? VIP_TIMES : 1) * (w.pay ?? 1) * (star ? 5 : 1) * (tip ? kind : 1)) + extra
      r.cash += amountPaid; g.done.served++; r.served++; if (tip) g.done.tips++; if (mine) g.done.mine++; if (c.vip) g.done.vips++; g.rating = Math.max(1, Math.min(5, g.rating + (c.patience < 0.35 ? -0.05 : (tip ? 0.024 : 0.004) * (w.stars ?? 1) * (5.3 - g.rating)))); if (!g.drop) g.hype = Math.min(100, g.hype + (c.vip ? 25 : mine ? 5 + Math.max(0, score) * 6 : 1.5 * (w.hype ?? 1)) * hypeTimes(g))
      if (g.night && (g.night.id === 'inauguracion' || g.night.id === 'vecinos')) g.night.count++; if (g.night?.id === 'alfombra' && c.vip) g.night.count++; if (g.night) g.night.noise += (mine ? 3 : 4) * Math.min(1, 3.4 / open.length)
      if (!mine) useUp(r, i)
      if (!mine && scares(i)) { g.rating = Math.max(1, g.rating - 0.12); leave(c, 'angry'); out.push({ type: 'angry', client: c }) } else leave(c, 'happy')
      out.push({ type: 'paid', client: c, place: i, amount: amountPaid, tip }); return extra
    }
    const work = (c: Client | undefined, amount: number, mine: boolean) => {
      if (!c || full) return
      if (!c.paid && !begin(c, !mine && !!trait.free && roll(g) < 1 / trait.free)) return
      c.progress += amount; if (c.progress >= 1) finish(c, mine)
    }
    // With the hands busy that client is only for the player, and the clock of that client stops.
    const act = g.act?.place === i && handed(g) ? g.act : null, held = act && here.find(c => c.id === act.client)
    if (act && held && !act.paid) {
      if (!held.paid) begin(held)
      if (act.play.score !== null) { act.paid = true; hands(i, act.play.score, () => finish(held, true, act.play.score!)) }
    }
    const mine = held ? undefined : on(i) ? here.find(c => c.vip) ?? here.find(c => c.paid) ?? here[0] : undefined
    if (on(i) && !held && mine && !full && (mine.paid || r.stock)) served = { client: mine, place: i }
    if (r.staff) work(here.find(c => !c.vip && c !== mine && c !== held && c.paid) ?? here.find(c => !c.vip && c !== mine && c !== held) ?? undefined, dt / staffTime(i, r.staff) * paceAt(g, i) * (tired(r) ? TIRED : 1), false)
    // Whoever the player looks after is theirs: nobody finishes that client first.
    if (mine?.state === 'wait' && g.keen <= 0) work(mine, dt / 2.1, true)
  }
  // Waiting tires, being served does not.
  for (const c of g.clients) {
    if (c.state === 'wait' && !learning && !(g.act?.client === c.id && handed(g))) {
      const r = g.rooms[c.place], sun = sunSide(g); c.patience -= dt / calm / (c.vip ? 32 : 48) * (c.paid ? 0.3 : 1) / (r.staff && !tired(r) ? traitAt(g, c.place).calm ?? 1 : 1) * (sun ? sun === PLACES[c.place].side ? 1.8 : 0.8 : 1)
    }
    if ((c.state === 'wait' || c.state === 'queue') && c.patience <= 0) { g.rating = Math.max(1, g.rating - (c.state === 'queue' ? 0.18 : 0.3)); g.done.lost++; leave(c, 'angry'); out.push({ type: 'angry', client: c }) }
  }
  g.clients = g.clients.filter(c => c.state !== 'leave' || c.path.length)

  // Boxes: they pile up in Envíos and somebody has to take them.
  const store = g.rooms[1]; g.nextBox -= dt; if (g.nextBox <= 0) { g.nextBox = boxTime(store.level) / city.boxes; if (g.boxes < boxRoom(store.level)) g.boxes++ }
  g.hand -= dt
  if (g.hand <= 0) {
    if (me.carry < carryOf(me) && g.boxes > 0 && Math.min(far(me, stackOf(1)), far(me, padOf(1))) < 0.95) { g.boxes--; me.carry++; g.hand = 0.16; g.done.picked++; out.push({ type: 'pick' }) }
    else if (me.carry) for (const i of open) if (g.rooms[i].stock < stockRoom(g.rooms[i].level) && Math.min(far(me, stackOf(i)), far(me, padOf(i))) < 0.95) { me.carry--; g.rooms[i].stock++; g.hand = 0.14; g.done.delivered++; out.push({ type: 'deliver', place: i }); break }
  }
  if (store.staff) {
    const c = g.courier, home = inside(1, -0.6, -0.5), pace = (1.5 + store.staff * 0.13) * paceAt(g, 1) * (tired(store) ? TIRED : 1)
    if (walk(c, pace, dt)) {
      if (c.to < 0 && far(c, home) < 0.1) { const need = open.filter(i => g.rooms[i].stock < stockRoom(g.rooms[i].level) - 1).sort((a, b) => g.rooms[a].stock - g.rooms[b].stock)[0]; if (need !== undefined && g.boxes > 0) { c.carry = Math.min(g.boxes, 1 + Math.floor(store.staff / 2)); g.boxes -= c.carry; c.to = need; c.path = route(c, stackOf(need)) } }
      else if (c.to >= 0) { const r = g.rooms[c.to]; r.stock = Math.min(stockRoom(r.level) + 2, r.stock + c.carry); c.carry = 0; c.to = -1; c.path = route(c, home); useUp(store, 1) } else c.path = route(c, home)
    }
  }

  // Walking over the money takes it; walking past a tired person wakes them up.
  for (const i of open) { const r = g.rooms[i]; if (r.cash > 0 && far(me, cashOf(i)) < reachOf(me)) { g.loops += r.cash; g.earned += r.cash; g.done.collected++; out.push({ type: 'cash', place: i, amount: r.cash }); r.cash = 0 } }
  g.rooms.forEach((r, i) => { if (tired(r) && (i === 1 ? Math.min(far(me, g.courier), far(me, padOf(1))) : far(me, padOf(i))) < 1.5) { r.energy = energyAt(g, i); g.done.woken++; out.push({ type: 'awake', place: i }) } })

  offer(); if (g.night) nightly(g.night); else { g.nightIn = Math.max(0, g.nightIn - dt); happen() }
  while (g.goal >= ORDERS_FROM && g.orders.length < ORDERS) g.orders.push(newOrder(g))

  /** Pays what the hands have done. */
  function hands(i: number, score: number, pay: () => number) {
    const good = score >= 0.6; g.done.tries++; if (good) { g.done.hands++; if (g.night?.id === 'manos') g.night.count++ }
    const amount = pay(); g.streak = good ? g.streak + 1 : 0; g.keen = 3; out.push({ type: 'hands', place: i, score, amount, streak: g.streak })
  }
  /** Standing on a mark with something to do puts the little game in front; walking away takes it off. */
  function offer() {
    const a = g.act, w = worth(g); g.sortIn = Math.max(0, g.sortIn - dt)
    if (a) {
      const p = a.play
      if (a.place < FIRST && p.score !== null && !a.paid) { a.paid = true; if (a.place === 1) { g.boxes = Math.min(boxRoom(g.rooms[1].level) + 4, g.boxes + Math.round(p.score * 5)); g.sortIn = 16 } hands(a.place, p.score, () => { const n = Math.round(w * p.score! * 0.6 * (1 + Math.min(5, g.streak) * 0.1)); earn(g, n); return n }) }
      const gone = me.walking || !on(a.place) || (p.score !== null && a.paid && p.ago > 0.75) || (a.client >= 0 && !a.paid && !g.clients.some(c => c.id === a.client && (a.place ? c.state === 'wait' : c.state === 'queue')))
      if (gone) { if (p.on) g.ignored = 0; else if (!me.walking && a.age >= LOOK_AT_IT * 0.9) g.ignored++; g.act = null } else return
    }
    if (g.keen > 0) g.keen = me.walking ? 0 : g.keen - dt
    if (g.rest < 0.15 || g.goal < HANDS_FROM || g.holding) return
    const at = served && g.clients.includes(served.client) && served.client.state === 'wait' ? { place: served.place, client: served.client.id } : on(0) && first?.state === 'queue' && !first.walking && places.length ? { place: 0, client: first.id } : on(1) && g.sortIn <= 0 && g.rest > 0.8 && (!g.boxes || me.carry >= carryOf(me)) ? { place: 1, client: -1 } : null
    if (at) g.act = { ...at, play: createPlay(PLACES[at.place].id, () => roll(g), hardAt(g.rooms[at.place].level)), paid: false, age: 0 }
  }
  /** Three minutes with their own rule. Nothing is lost if it does not work out. */
  function nightly(n: Night) {
    n.left -= dt; const over = (won: boolean, noisy = false) => { const first = won && !g.wins[n.id], amount = won ? nightPrize(g, n.id) * (n.day ? DAILY_TIMES : 1) : 0; let disc: string | null = null; if (won) { if (n.day) { g.today = n.day; g.dailies++; if (g.dailies % DAILY_DISC === 0) disc = newDisc(g) } earn(g, amount); g.wins[n.id]++; g.done.nights++ } g.night = null; g.event = null; g.nightIn = won ? NIGHT_WAIT : 30; g.eventIn = Math.max(g.eventIn, 25); g.vipIn = Math.max(g.vipIn, 40); out.push({ type: 'night', id: n.id, won, first, amount, noisy, disc }) }
    if (n.id === 'plomos') { if (!g.event) { g.eventIn = Math.min(g.eventIn, 2.5) - dt; if (g.eventIn <= 0) { g.eventIn = 2.5; out.push({ type: 'happen', kind: 'apagon', text: happenNow(g, 'apagon') }) } } else { g.event.hold = far(me, g.event) < 0.95 ? g.event.hold + dt : 0; if (g.event.hold > 1) { n.count++; out.push({ type: 'solved', kind: 'apagon', amount: 0, disc: null, at: { x: g.event.x, z: g.event.z } }); g.event = null; g.eventIn = 2.5 } } }
    if (n.id === 'vecinos') {
      n.noise = Math.max(0, n.noise + dt * (g.drop > 0 ? 5 : 1.1)); if (!g.event) { g.eventIn = Math.min(g.eventIn, 7) - dt; if (g.eventIn <= 0) { g.eventIn = 7; out.push({ type: 'happen', kind: 'vecino', text: happenNow(g, 'vecino') }) } } else if (far(me, g.event) < 0.95) { n.noise = Math.max(0, n.noise - 38); out.push({ type: 'solved', kind: 'vecino', amount: 0, disc: null, at: { x: g.event.x, z: g.event.z } }); g.event = null; g.eventIn = 7 }
      if (n.noise >= 100) { over(false, true); return }
    }
    if (n.count >= n.need) over(true); else if (n.left <= 0) over(false)
  }

  /** Things that happen: one at a time, and none of them solves itself. */
  function happen() {
    if (!g.event) {
      if (g.goal < ORDERS_FROM || g.drop > 0) return
      g.eventIn -= dt * (city.id === 'nuevayork' ? 2 : 1); if (g.eventIn > 0) return
      const kinds: Kind[] = ['rata', 'baul', 'paquete', 'alpi', ...(open.length > 1 ? ['apagon', 'leon', 'cola'] as const : [])], kind = kinds[Math.floor(roll(g) * kinds.length)]
      out.push({ type: 'happen', kind, text: happenNow(g, kind) }); return
    }
    const e = g.event, near = far(me, e) < 0.95, w = worth(g); e.left -= dt
    const end = (amount: number, disc: string | null = null) => { if (amount) earn(g, amount); g.done.solved++; g.event = null; g.eventIn = 42 + roll(g) * 34; out.push({ type: 'solved', kind: e.kind, amount, disc, at: { x: e.x, z: e.z } }) }
    if (e.kind === 'rata') {
      const prey = open.filter(i => g.rooms[i].stock > 0)
      if (walk(e, 2.5, dt)) { if (e.started && g.rooms[e.place].stock) g.rooms[e.place].stock--; e.started = true; e.place = prey.length ? prey[Math.floor(roll(g) * prey.length)] : open[0]; e.path = route(e, stackOf(e.place)) }
      if (near) { g.done.rats++; end(w * 5); return }
    } else if (e.kind === 'apagon') { e.hold = near ? e.hold + dt : 0; if (e.hold > 1.3) { g.hype = Math.min(100, g.hype + 15); end(w * 3); return } }
    else if (e.kind === 'baul') { if (near) { g.clients.forEach(c => { if (c.state === 'wait' || c.state === 'queue') c.patience = 1 }); wakeAll(g); g.hype = Math.min(100, g.hype + 20); end(0); return } }
    else if (e.kind === 'paquete') { if (near) { const disc = newDisc(g); end(disc ? 0 : w * 15, disc); return } }
    else if (e.kind === 'alpi') { e.hold = near && !me.walking ? e.hold + dt : 0; if (e.hold > 0.9) { if (spend(g, w * 2)) { open.forEach(i => { g.rooms[i].stock = stockRoom(g.rooms[i].level) }); g.boxes = boxRoom(g.rooms[1].level); end(0); return } e.hold = -2; out.push({ type: 'short' }) } }
    else if (e.kind === 'leon') {
      if (!e.started && near) { e.started = true; e.left = LEON.seconds; e.n = g.done.mine }
      if (e.started && g.done.mine - e.n >= LEON.clients) { g.done.feats++; end(w * 18); return }
    } else if (e.kind === 'cola') { g.arrival = Math.min(g.arrival, 0.7) }
    if (e.left <= 0) { g.event = null; g.eventIn = 40 + roll(g) * 30; if (e.kind !== 'cola') out.push({ type: 'missed', kind: e.kind, text: e.kind === 'leon' ? e.started ? 'León: «Ya sabía yo que era imposible»' : 'León se lo pide a otro' : e.kind === 'rata' ? 'La rata se ha ido con la tripa llena' : e.kind === 'paquete' ? 'El paquete vuelve con Luismi' : e.kind === 'alpi' ? 'Alpi ha visto a un policía' : 'Baul ya está en otro sitio' }) }
  }

  // Standing on the sign of the next room pays for it little by little.
  const next = nextPlace(g)
  if (next !== null && g.loops > 0 && !me.walking && far(me, openPadOf(next)) < 0.95) {
    const total = openCost(g, next), put = Math.min(g.loops, total - g.opening, Math.max(1, Math.ceil(total * dt / 1.6))); g.loops -= put; g.opening += put
    if (g.opening >= total) { g.opening = 0; g.rooms[next].level = 1; g.rooms[next].stock = 2; out.push({ type: 'open', place: next }) }
  }
  // What was already done counts at once: one sign with everything, not one after another.
  let reward = 0, met = 0; for (let goal = goalOf(g); goal && goal.share(g) >= 1; goal = goalOf(g)) { reward += goal.reward; met++; g.goal++ }
  if (met) { g.loops += reward; g.earned += reward; out.push({ type: 'goal', index: g.goal - 1, reward, met }) }
  return out
}

/* ---------- save ---------- */
/** Only what was bought and what is lying around: whoever was inside has gone home, and nothing is earned while away. */
export const serialize = (g: Local) => JSON.stringify({ v: 1, drop: g.drop, night: g.night, today: g.today, dailies: g.dailies, loops: g.loops, earned: g.earned, rating: g.rating, hype: g.hype, goal: g.goal, time: g.time, opening: g.opening, orders: g.orders, discs: g.discs, decor: g.decor, prizes: g.prizes, city: g.city, posts: g.posts, wins: g.wins, nightIn: g.nightIn, look: g.look, paint: g.paint, spots: g.spots, rooms: g.rooms, me: { legs: g.me.legs, arms: g.me.arms, magnet: g.me.magnet }, done: g.done })
export function parse(raw: string | null): Local | null {
  try {
    const d = JSON.parse(raw ?? '') as Record<string, unknown>; if (d.v !== 1 || !Array.isArray(d.rooms)) return null
    const num = (v: unknown, low: number, high: number, or: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : or, whole = (v: unknown, low: number, high: number, or: number) => Math.floor(num(v, low, high, or))
    const g = createLocal(Math.floor(num(d.time, 0, 1e9, 1) * 1000) + 1), rec = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, me = rec(d.me), done = rec(d.done)
    g.loops = num(d.loops, 0, 1e15, 0); g.earned = num(d.earned, 0, 1e15, 0); g.rating = num(d.rating, 1, 5, 3); g.hype = num(d.hype, 0, 100, 0); g.goal = whole(d.goal, 0, GOALS.length, 0); g.time = num(d.time, 0, 1e9, 0)
    g.drop = num(d.drop, 0, 20, 0); { const n = d.night as Night | null | undefined, info = NIGHTS.find(x => x.id === n?.id); if (n && info) g.night = { id: info.id, left: num(n.left, 1, NIGHT_SECONDS, 1), count: num(n.count, 0, 1e4, 0), need: num(n.need, 1, 1e4, 1), noise: num(n.noise, 0, 99, 20), twist: n.twist === 'prisa' || n.twist === 'gentio' || n.twist === 'resaca' ? n.twist : null, day: typeof n.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(n.day) ? n.day : null } } g.today = typeof d.today === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.today) ? d.today : ''; g.dailies = whole(d.dailies, 0, 1e5, 0)
    let shut = false
    g.rooms = PLACES.map((_, i) => { const r = rec((d.rooms as unknown[])[i]), level = shut ? 0 : whole(r.level, i <= FIRST ? 1 : 0, TOP_LEVEL, i <= FIRST ? 1 : 0); if (!level) { shut = true; return room() } const staff = whole(r.staff, 0, TOP_LEVEL, 0); return { level, staff, stock: whole(r.stock, 0, 20, 0), cash: i >= FIRST ? num(r.cash, 0, 1e13, 0) : 0, energy: staff ? whole(r.energy, 0, 60, 60) : 0, served: whole(r.served, 0, 1e9, 0) } })
    // Only people already working can be in the room of another.
    const posts = Array.isArray(d.posts) ? d.posts : []; if (posts.length === COUNT && new Set(posts).size === COUNT && posts.every((k, i) => Number.isInteger(k) && k >= 0 && k < COUNT && (k === i || (i >= FIRST && k >= FIRST && g.rooms[i].staff > 0 && g.rooms[k].staff > 0)))) g.posts = [...posts] as number[]
    g.rooms.forEach((r, i) => { if (r.staff) r.energy = Math.min(r.energy, energyAt(g, i)) })
    const next = nextPlace(g); g.opening = next === null ? 0 : num(d.opening, 0, Math.max(0, openCost(g, next) - 1), 0)
    for (const k of ['legs', 'arms', 'magnet'] as const) g.me[k] = whole(me[k], 0, GIFT_TOP, 0)
    for (const k of Object.keys(g.done) as (keyof Local['done'])[]) g.done[k] = whole(done[k], 0, 1e9, 0)
    const some = <T extends string>(v: unknown, ids: readonly T[]) => Array.isArray(v) ? ids.filter(id => v.includes(id)) : []
    g.discs = some(d.discs, DISCS.map(x => x.id)); g.decor = some(d.decor, DECOR.map(x => x.id)); g.prizes = some(d.prizes, PRIZES.map(x => x.id)); g.city = whole(d.city, 0, 999, 0)
    const wins = rec(d.wins), paint = Array.isArray(d.paint) ? d.paint : [], spots = rec(d.spots); for (const n of NIGHTS) g.wins[n.id] = whole(wins[n.id], 0, 1e6, 0); g.nightIn = num(d.nightIn, 0, NIGHT_WAIT, 0); g.look = cleanLook(rec(d.look)); g.paint = PLACES.map((_, i) => cleanPaint(rec(paint[i])))
    for (const id of g.decor) { const p = rec(spots[id]); if (typeof p.x === 'number' && typeof p.z === 'number' && decorOk(g, id, { x: p.x, z: p.z })) g.spots[id] = { x: p.x, z: p.z } }
    const kinds: OrderKind[] = ['serve', 'mine', 'boxes', 'tips', 'cash', 'vip', 'drop', 'hands']
    for (const raw of Array.isArray(d.orders) ? d.orders.slice(0, ORDERS) : []) { const o = rec(raw), place = whole(o.place, FIRST, COUNT - 1, FIRST); if (kinds.includes(o.kind as OrderKind) && g.rooms[place].level) g.orders.push({ kind: o.kind as OrderKind, place, need: whole(o.need, 1, 1e15, 1), from: num(o.from, 0, 1e15, 0), reward: whole(o.reward, 0, 1e15, 0), disc: o.disc === true }) }
    return g
  } catch { return null }
}
/** 950, 12,4K, 3,1M: short enough for a button. */
export function short(n: number): string { if (n < 1000) return String(Math.floor(n)); const units = ['K', 'M', 'B', 'T']; let k = -1; while (n >= 1000 && k < 3) { n /= 1000; k++ } return `${(n < 100 ? Math.floor(n * 10) / 10 : Math.floor(n)).toString().replace('.', ',')}${units[k]}` }
