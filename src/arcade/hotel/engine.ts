/**
 * Rules of EL LOCAL, without drawing anything. Nothing is earned by waiting: money stays on the floor
 * until the player walks over it, stations need boxes and tired people need a visit.
 */
import { CITIES, DECOR, DISC_BONUS, DISCS, HAPPENS, LEON, LUISMI, PRIZES, TOUR_BONUS, type Count, type DecorId, type Kind } from './more.ts'
import { cashOf, COUNT, DOOR, FIRST, inside, openPadOf, padOf, PLACES, QUEUE, queueSpot, ROW, SLOTS, slotsAt, stackOf, TOP_LEVEL, walkable, type Point } from './local.ts'

export const SAVE_KEY = 'danz-idle-local-v1', DROP_SECONDS = 12, DROP_TIMES = 3, VIP_TIMES = 8, LOOKS = 7
export type ClientState = 'queue' | 'go' | 'wait' | 'leave'
export type Client = { id: number; look: number; vip: boolean; state: ClientState; place: number; slot: number; x: number; z: number; ry: number; walking: boolean; path: Point[]; patience: number; progress: number; paid: boolean; mood: 'ok' | 'happy' | 'angry' }
export type Room = { level: number; staff: number; stock: number; cash: number; /** Jobs left before the person gets tired. */ energy: number; /** Clients served, for the orders. */ served: number }
export type Me = Point & { ry: number; walking: boolean; carry: number; legs: number; arms: number; magnet: number }
export type Courier = Point & { ry: number; walking: boolean; carry: number; to: number; path: Point[] }
/** Something that happens and waits for the player. `n` is what León asked for and `hold` how long one has stood there. */
export type Happening = Point & { kind: Kind; left: number; place: number; hold: number; n: number; started: boolean; ry: number; walking: boolean; path: Point[]; text: string }
export type OrderKind = 'serve' | 'mine' | 'boxes' | 'tips' | 'cash' | 'vip' | 'drop'
export type Order = { kind: OrderKind; place: number; need: number; from: number; reward: number; disc: boolean }
export type Local = {
  time: number; loops: number; earned: number; rating: number; hype: number; drop: number; goal: number; seed: number
  rooms: Room[]; me: Me; courier: Courier; clients: Client[]; opening: number; arrival: number; vipIn: number; desk: number; boxes: number; nextBox: number; nextId: number; hand: number
  event: Happening | null; eventIn: number; orders: Order[]; discs: string[]; decor: DecorId[]; prizes: string[]; city: number
  done: Record<Count, number>
}
export type Event =
  | { type: 'checkin' | 'start' | 'vip' | 'angry'; client: Client } | { type: 'paid'; client: Client; place: number; amount: number; tip: boolean }
  | { type: 'cash'; place: number; amount: number } | { type: 'pick' } | { type: 'deliver' | 'open' | 'tired' | 'awake'; place: number } | { type: 'goal'; index: number; reward: number } | { type: 'drop-end' }
  | { type: 'happen' | 'missed'; kind: Kind; text: string } | { type: 'solved'; kind: Kind; amount: number; disc: string | null; at: Point } | { type: 'short' }
export type Input = { x: number; z: number }

const room = (level = 0): Room => ({ level, staff: 0, stock: 0, cash: 0, energy: 0, served: 0 })
export function createLocal(seed = 1): Local {
  return {
    time: 0, loops: 0, earned: 0, rating: 3, hype: 0, drop: 0, goal: 0, seed, rooms: PLACES.map((_, i) => room(i <= FIRST ? 1 : 0)), me: { x: -0.4, z: 1.2, ry: 0, walking: false, carry: 0, legs: 0, arms: 0, magnet: 0 }, courier: { ...inside(1, -0.6, -0.5), ry: 0, walking: false, carry: 0, to: -1, path: [] },
    clients: [], opening: 0, arrival: 0.4, vipIn: 70, desk: 0, boxes: 4, nextBox: 0, nextId: 1, hand: 0, done: { checkins: 0, picked: 0, delivered: 0, mine: 0, served: 0, collected: 0, vips: 0, drops: 0, lost: 0, woken: 0, tips: 0, solved: 0, rats: 0, orders: 0, feats: 0, tours: 0 },
    event: null, eventIn: 55, orders: [], discs: [], decor: [], prizes: [], city: 0,
  }
}
const roll = (g: Local) => { g.seed = (g.seed * 1664525 + 1013904223) >>> 0; return g.seed / 4294967296 }
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

/* ---------- numbers ---------- */
export const priceAt = (i: number, level: number) => Math.round(PLACES[i].price * 1.24 ** (level - 1))
export const stationCost = (g: Local, i: number) => Math.round(PLACES[i].cost * 1.62 ** (g.rooms[i].level - 1))
export const staffCost = (g: Local, i: number) => Math.round(PLACES[i].hire * (g.rooms[i].staff ? 0.9 * 1.62 ** g.rooms[i].staff : 1))
/** Seconds a person needs for one job, and jobs before a rest. */
export const staffTime = (i: number, staff: number) => (i === 0 ? 3 : 6.2) / (1 + 0.13 * (staff - 1))
export const staffEnergy = (staff: number) => 5 + staff * 2
export const TIRED = 0.3
export const boxTime = (level: number) => 3 / (1 + 0.22 * (level - 1))
export const boxRoom = (level: number) => 6 + level * 2
export const stockRoom = (level: number) => 3 + level
const has = (g: Local, does: string) => DECOR.filter(d => d.does === does && g.decor.includes(d.id)).length
export const cityOf = (g: Local) => CITIES[g.city % CITIES.length]
/** Records, scenery and cities make everything pay more. */
export const payTimes = (g: Local) => (1 + g.discs.length * DISC_BONUS) * (1 + (g.decor.includes('flor') ? 0.05 : 0) + (g.decor.includes('laser') ? 0.1 : 0)) * (1 + g.city * TOUR_BONUS)
export const calmTimes = (g: Local) => 1 + has(g, 'calm') * 0.12
export const hypeTimes = (g: Local) => (1 + has(g, 'hype') * 0.2) * cityOf(g).hype
/** What a client pays today. */
export const payAt = (g: Local, i: number, level = g.rooms[i].level) => Math.round(priceAt(i, level) * payTimes(g))
export const cashRoom = (g: Local, i: number) => payAt(g, i) * 16
export const arrivalTime = (g: Local) => { const open = g.rooms.slice(FIRST).filter(r => r.level > 0).length; return 7.4 / (0.75 + 0.42 * open) / (1 + 0.07 * (g.rooms[0].level - 1)) / (0.55 + g.rating * 0.15) / cityOf(g).crowd }
export type Gift = 'legs' | 'arms' | 'magnet'
export const GIFT_TOP = 5
export const giftCost = (g: Local, k: Gift) => Math.round(({ legs: 60, arms: 90, magnet: 75 })[k] * 3.6 ** g.me[k])
export const speedOf = (me: Me) => 3.4 + me.legs * 0.36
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
export function upgradeStaff(g: Local, i: number) { const r = g.rooms[i]; if (r.level < 1 || r.staff >= TOP_LEVEL || !spend(g, staffCost(g, i))) return false; r.staff++; r.energy = staffEnergy(r.staff); return true }
export function upgradeMe(g: Local, k: Gift) { if (g.me[k] >= GIFT_TOP || !spend(g, giftCost(g, k))) return false; g.me[k]++; return true }
export function startDrop(g: Local) { if (g.hype < 100 || g.drop > 0) return false; g.hype = 0; g.drop = DROP_SECONDS; g.done.drops++; g.rooms.forEach(r => { if (r.staff) r.energy = staffEnergy(r.staff) }); return true }

/* ---------- board: orders, records, scenery, prizes and tour ---------- */
/** Best paid client right now: rewards grow with the place. */
export const worth = (g: Local) => Math.max(...g.rooms.map((r, i) => i >= FIRST && r.level ? payAt(g, i) : 0))
export const ORDERS = 3, ORDERS_FROM = 8
const countOf = (g: Local, o: Pick<Order, 'kind' | 'place'>) => o.kind === 'serve' ? g.rooms[o.place].served : o.kind === 'mine' ? g.done.mine : o.kind === 'boxes' ? g.done.delivered : o.kind === 'tips' ? g.done.tips : o.kind === 'cash' ? g.earned : o.kind === 'vip' ? g.done.vips : g.done.drops
export const orderShare = (g: Local, o: Order) => Math.max(0, Math.min(1, (countOf(g, o) - o.from) / o.need))
export const orderDone = (g: Local, o: Order) => Math.min(o.need, Math.max(0, countOf(g, o) - o.from))
export function orderText(o: Order): string {
  switch (o.kind) { case 'serve': return `${o.need} clientes contentos en ${PLACES[o.place].name}`; case 'mine': return `Atiende tú a ${o.need} clientes`; case 'boxes': return `Reparte tú ${o.need} cajas`; case 'tips': return `Consigue ${o.need} propinas`; case 'cash': return `Gana ${short(o.need)} Loops`; case 'vip': return `Atiende a ${o.need === 1 ? 'un VIP' : `${o.need} VIP`}`; case 'drop': return `Suelta ${o.need === 1 ? 'un DROP' : `${o.need} DROP`}` }
}
function newOrder(g: Local): Order {
  const open = g.rooms.flatMap((r, i) => i >= FIRST && r.level ? [i] : []), kinds = (['serve', 'serve', 'mine', 'boxes', 'tips', 'cash', 'vip', 'drop'] as OrderKind[]).filter(k => !g.orders.some(o => o.kind === k)), kind = kinds[Math.floor(roll(g) * kinds.length)], place = open[Math.floor(roll(g) * open.length)], w = worth(g), hard = 1 + Math.min(1, g.done.orders / 20)
  const need = kind === 'serve' ? Math.round((8 + roll(g) * 6) * hard) : kind === 'mine' ? Math.round(8 * hard) : kind === 'boxes' ? Math.round(10 * hard) : kind === 'tips' ? Math.round(7 * hard) : kind === 'cash' ? Math.round(w * 22 * hard) : 1
  return { kind, place, need, from: countOf(g, { kind, place }), reward: Math.round(w * (kind === 'serve' ? 6 + place / 2 : 8) * hard), disc: (g.done.orders + g.orders.length) % 4 === 3 }
}
/** Next record that is missing, or null with the whole collection. */
function newDisc(g: Local): string | null { const left = DISCS.filter(d => !g.discs.includes(d.id)); if (!left.length) return null; const d = left[Math.floor(roll(g) * left.length)]; g.discs.push(d.id); return d.id }
const earn = (g: Local, n: number) => { g.loops += n; g.earned += n }
export function handOrder(g: Local, k: number): { reward: number; disc: string | null } | null { const o = g.orders[k]; if (!o || orderShare(g, o) < 1) return null; g.orders.splice(k, 1); earn(g, o.reward); g.done.orders++; const disc = o.disc ? newDisc(g) : null; g.orders.splice(k, 0, newOrder(g)); return { reward: o.reward, disc } }
export function buyDecor(g: Local, id: DecorId) { const d = DECOR.find(d => d.id === id); if (!d || g.decor.includes(id) || !decorFits(g, id) || !spend(g, d.cost)) return false; g.decor.push(id); return true }
/** Scenery goes in front of rooms that can be seen already. */
export const decorFits = (g: Local, id: DecorId) => { const d = DECOR.find(d => d.id === id)!; return -Math.round((d.at.z - 1.3) / ROW) < rowsOf(g) }
export const prizeCount = (g: Local, k: number) => { const { of } = PRIZES[k]; return of === 'discs' ? g.discs.length : of === 'decor' ? g.decor.length : of === 'rooms' ? g.done.tours ? COUNT : g.rooms.filter(r => r.level).length : g.done[of] }
export const prizeReward = (g: Local, k: number) => Math.round(PRIZES[k].pays * worth(g))
export const prizeReady = (g: Local, k: number) => !g.prizes.includes(PRIZES[k].id) && prizeCount(g, k) >= PRIZES[k].need
export function takePrize(g: Local, k: number) { if (!prizeReady(g, k)) return 0; const n = prizeReward(g, k); g.prizes.push(PRIZES[k].id); earn(g, n); return n }
export const canTour = (g: Local) => nextPlace(g) === null
/** The place closes and opens in the next city. Records, prizes and what was learnt go along. */
export function goOnTour(g: Local) { if (!canTour(g)) return false; const { discs, prizes, done, seed, time } = g, city = g.city + 1; Object.assign(g, createLocal(seed), { discs, prizes, done, time, city, goal: TOUR_GOAL, loops: 60 }); done.tours++; return true }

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
const buyRoom = (i: number, reward: number): Goal => ({ text: `Abre ${PLACES[i].name}`, share: g => g.rooms[i].level ? 1 : Math.min(0.99, (g.opening + g.loops) / PLACES[i].open), at: g => g.loops + g.opening >= PLACES[i].open ? openPadOf(i) : null, reward })
const hire = (i: number, reward: number): Goal => ({ text: `Toca ${PLACES[i].name} y contrata a ${PLACES[i].worker}`, share: g => g.rooms[i].staff ? 1 : Math.min(0.99, g.loops / PLACES[i].hire), at: () => null, reward })
const raise = (i: number, level: number, reward: number): Goal => ({ text: `Toca ${PLACES[i].name} y sube el puesto al ${level}`, share: g => Math.min(1, g.rooms[i].level / level), at: () => null, reward })
/** After a tour the first lessons are skipped. */
const TOUR_GOAL = 5
export const GOALS: readonly Goal[] = [
  { text: 'Ponte en la marca de la Puerta', share: g => Math.min(1, g.done.checkins), at: () => padOf(0), reward: 0 },
  { text: 'Coge cajas en Envíos', share: g => Math.min(1, g.done.picked), at: () => padOf(1), reward: 0 },
  { text: 'Lleva las cajas a Música', share: g => Math.min(1, g.done.delivered), at: g => g.me.carry ? padOf(2) : padOf(1), reward: 0 },
  { text: 'Graba con el cliente desde la marca', share: g => Math.min(1, g.done.mine), at: g => g.clients.some(c => c.state !== 'queue' && c.state !== 'leave') ? g.rooms[2].stock || g.clients.some(c => c.paid) ? padOf(2) : g.me.carry ? padOf(2) : padOf(1) : padOf(0), reward: 0 },
  { text: 'Pisa el dinero para cobrar', share: g => Math.min(1, g.done.collected), at: () => cashOf(2), reward: 15 },
  raise(2, 2, 15), hire(2, 25), buyRoom(3, 40),
  { text: 'Atiende tú a 5 clientes en Moda o Música', share: g => Math.min(1, g.done.mine / 6), at: () => null, reward: 60 },
  raise(2, 3, 60), hire(0, 80), hire(3, 120),
  { text: 'Llena el DROP y suéltalo', share: g => g.done.drops ? 1 : Math.min(0.99, g.hype / 100), at: () => null, reward: 150 },
  hire(1, 200), buyRoom(4, 300),
  { text: 'Atiende tú a un VIP', share: g => Math.min(1, g.done.vips), at: g => { const c = g.clients.find(c => c.vip && c.state === 'wait'); return c ? padOf(c.place) : null }, reward: 400 },
  hire(4, 400), raise(3, 6, 700), buyRoom(5, 1200), hire(5, 1500), raise(4, 6, 2500), buyRoom(6, 5000), hire(6, 6000),
  { text: 'Llega a 5 estrellas', share: g => Math.min(1, g.rating / 4.95), at: () => null, reward: 8000 },
  { text: 'Entrega un encargo del Tablón', share: g => Math.min(1, g.done.orders), at: () => null, reward: 9000 },
  buyRoom(7, 20000), hire(7, 25000), raise(2, 10, 30000), buyRoom(8, 60000), hire(8, 80000), buyRoom(9, 200000), hire(9, 250000),
  { text: 'Consigue 8 discos', share: g => Math.min(1, g.discs.length / 8), at: () => null, reward: 300000 },
  buyRoom(10, 700000), hire(10, 800000), buyRoom(11, 2000000), hire(11, 2500000),
  { text: 'Todas las salas al nivel 10', share: g => g.rooms.reduce((n, r) => n + r.level, 0) / (COUNT * TOP_LEVEL), at: () => null, reward: 1_000_000 },
]
export const goalOf = (g: Local) => GOALS[g.goal] ?? null

/* ---------- things that happen ---------- */
/** Starts one of them somewhere that can be reached, and returns what the sign says. */
export function happenNow(g: Local, kind: Kind): string {
  const open = g.rooms.flatMap((r, i) => i >= FIRST && r.level ? [i] : []), rows = rowsOf(g), place = open[Math.floor(roll(g) * open.length)], spot = (row: number) => -row * ROW + (row ? 1.15 : 1.5),
    // Never on top of the player: one has to go and find them.
    away = Array.from({ length: rows }, (_, row) => row).filter(row => Math.abs(spot(row) - g.me.z) > 2.5), row = away[Math.floor(roll(g) * away.length)] ?? 0, side = roll(g) < 0.5 ? -1 : 1
  const at = kind === 'apagon' ? padOf(place) : kind === 'paquete' ? { x: 0.45, z: 2.5 } : kind === 'cola' ? DOOR : kind === 'rata' ? { x: 0, z: -(rows - 1) * ROW - 0.4 } : { x: side * 0.5, z: spot(row) }
  const text = kind === 'paquete' ? `Está en ${LUISMI[Math.floor(roll(g) * LUISMI.length)]}. Recógelo en la entrada` : kind === 'apagon' ? `${PLACES[place].name} a oscuras: sube el diferencial` : HAPPENS[kind].line
  g.event = { kind, ...at, left: HAPPENS[kind].seconds, place, hold: 0, n: 0, started: false, ry: side < 0 ? 0.6 : -0.6, walking: false, path: [], text }; return text
}

/* ---------- one step ---------- */
export function step(g: Local, input: Input, dt: number): Event[] {
  const out: Event[] = [], times = g.drop > 0 ? DROP_TIMES : 1, me = g.me, rows = rowsOf(g); g.time += dt
  if (g.drop > 0) { g.drop = Math.max(0, g.drop - dt); if (!g.drop) out.push({ type: 'drop-end' }) }

  // The player: slides along the walls instead of stopping.
  const push = Math.hypot(input.x, input.z); me.walking = push > 0.12
  if (me.walking) {
    const v = speedOf(me) * Math.min(1, push) * dt, dx = input.x / push * v, dz = input.z / push * v; me.ry = Math.atan2(dx, dz)
    if (walkable(me.x + dx, me.z + dz, rows)) { me.x += dx; me.z += dz } else if (walkable(me.x + dx, me.z, rows)) me.x += dx; else if (walkable(me.x, me.z + dz, rows)) me.z += dz
  }
  const on = (i: number) => far(me, padOf(i)) < 0.95, calm = calmTimes(g), city = cityOf(g), dark = g.event?.kind === 'apagon' ? g.event.place : -1

  // People arrive while there is room in the queue.
  // Until the first client is served nobody gets tired: the player is still learning where things are.
  const learning = !g.done.mine
  const queue = g.clients.filter(c => c.state === 'queue'), open = g.rooms.flatMap((r, i) => i >= FIRST && r.level ? [i] : [])
  g.arrival -= dt
  if (g.arrival <= 0 && queue.length < QUEUE) { g.arrival = arrivalTime(g) * (0.75 + roll(g) * 0.5); g.clients.push({ id: g.nextId++, look: g.nextId * 3 % LOOKS, vip: false, state: 'queue', place: 0, slot: -1, ...DOOR, x: DOOR.x + (roll(g) - 0.5) * 0.6, ry: Math.PI, walking: true, path: [], patience: 1, progress: 0, paid: false, mood: 'ok' }) }
  const free = (i: number) => { for (let s = 0; s < slotsAt(g.rooms[i].level); s++) if (!g.clients.some(c => c.place === i && c.slot === s && (c.state === 'go' || c.state === 'wait'))) return s; return -1 }
  const send = (c: Client, i: number, slot: number) => { c.state = 'go'; c.place = i; c.slot = slot; c.patience = 1; c.path = route(c, inside(i, ...SLOTS[slot] as [number, number])) }
  // Now and then somebody important, who only trusts the player.
  if (open.length > 1) g.vipIn -= dt * city.vips
  if (g.vipIn <= 0) { const spots = open.filter(i => free(i) >= 0), i = spots[Math.floor(roll(g) * spots.length)]; if (i !== undefined) { g.vipIn = 60 + roll(g) * 30; const c: Client = { id: g.nextId++, look: 0, vip: true, state: 'go', place: i, slot: free(i), ...DOOR, ry: Math.PI, walking: true, path: [], patience: 1, progress: 0, paid: false, mood: 'ok' }; g.clients.push(c); send(c, i, c.slot); out.push({ type: 'vip', client: c }) } }

  // Reception: the first of the queue goes to a free place.
  queue.forEach((c, k) => { const spot = queueSpot(k); if (far(c, spot) > 0.05 && (!c.path.length || far(c.path[c.path.length - 1], spot) > 0.05)) c.path = c.z > 2.1 ? [{ x: 0, z: 2 }, spot] : [spot]; if (walk(c, 2.3, dt)) c.ry = k < 3 ? Math.PI : -Math.PI / 2; if (!c.walking && !learning) c.patience -= dt / calm / 75 })
  const first = queue[0], desk = g.rooms[0], places = open.filter(i => free(i) >= 0)
  if (first && !first.walking && first.patience > 0 && places.length) {
    g.desk += on(0) ? dt / 0.9 : 0; if (desk.staff) g.desk += dt / staffTime(0, desk.staff) * (tired(desk) ? TIRED : 1)
    if (g.desk >= 1) {
      g.desk = 0; g.done.checkins++; if (desk.staff && !on(0)) useUp(desk, 0)
      // Dearer rooms are asked for more often.
      let ticket = roll(g) * places.reduce((n, i) => n + i, 0), to = places[0]; for (const i of places) { ticket -= i; if (ticket <= 0) { to = i; break } }
      send(first, to, free(to)); out.push({ type: 'checkin', client: first })
    }
  } else if (!first) g.desk = 0
  function useUp(r: Room, i: number) { if (r.energy > 0 && --r.energy <= 0) out.push({ type: 'tired', place: i }) }

  // Stations.
  const leave = (c: Client, mood: 'happy' | 'angry') => { c.state = 'leave'; c.mood = mood; c.path = route(c, { x: DOOR.x - 0.4, z: DOOR.z }) }
  for (const c of g.clients) {
    if (c.state === 'go') { if (walk(c, 2.4, dt)) { c.state = 'wait'; c.ry = Math.PI + PLACES[c.place].side * (0.35 - c.slot * 0.35) } }
    else if (c.state === 'leave') walk(c, c.mood === 'angry' ? 3 : 2.3, dt)
  }
  for (const i of open) {
    const r = g.rooms[i], here = g.clients.filter(c => c.state === 'wait' && c.place === i).sort((a, b) => a.patience - b.patience), full = r.cash >= cashRoom(g, i) || i === dark
    const work = (c: Client | undefined, amount: number, mine: boolean) => {
      if (!c || full) return
      if (!c.paid) { if (!r.stock) return; r.stock--; c.paid = true; out.push({ type: 'start', client: c }) }
      c.progress += amount
      if (c.progress < 1) return
      const tip = c.patience > 0.6, amountPaid = Math.round(payAt(g, i) * (c.vip ? VIP_TIMES : 1) * times * (tip ? 1.25 : 1))
      r.cash += amountPaid; g.done.served++; r.served++; if (tip) g.done.tips++; if (mine) g.done.mine++; if (c.vip) g.done.vips++; g.rating = Math.min(5, g.rating + (tip ? 0.05 : 0.02) * (5.4 - g.rating)); if (!g.drop) g.hype = Math.min(100, g.hype + (c.vip ? 25 : mine ? 5 : 1.5) * hypeTimes(g))
      if (!mine) useUp(r, i)
      leave(c, 'happy'); out.push({ type: 'paid', client: c, place: i, amount: amountPaid, tip })
    }
    const mine = on(i) ? here.find(c => c.vip) ?? here.find(c => c.paid) ?? here[0] : undefined
    if (r.staff) work(here.find(c => !c.vip && c !== mine && c.paid) ?? here.find(c => !c.vip && c !== mine) ?? (mine?.vip ? undefined : mine), dt / staffTime(i, r.staff) * (tired(r) ? TIRED : 1), false)
    if (mine?.state === 'wait') work(mine, dt / 2.1, true)
  }
  // Waiting tires, being served does not.
  for (const c of g.clients) {
    if (c.state === 'wait' && !learning) c.patience -= dt / calm / (c.vip ? 32 : 48) * (c.paid ? 0.3 : 1)
    if ((c.state === 'wait' || c.state === 'queue') && c.patience <= 0) { g.rating = Math.max(1, g.rating - (c.state === 'queue' ? 0.12 : 0.22)); g.done.lost++; leave(c, 'angry'); out.push({ type: 'angry', client: c }) }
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
    const c = g.courier, home = inside(1, -0.6, -0.5), pace = (1.5 + store.staff * 0.13) * (tired(store) ? TIRED : 1)
    if (walk(c, pace, dt)) {
      if (c.to < 0 && far(c, home) < 0.1) { const need = open.filter(i => g.rooms[i].stock < stockRoom(g.rooms[i].level) - 1).sort((a, b) => g.rooms[a].stock - g.rooms[b].stock)[0]; if (need !== undefined && g.boxes > 0) { c.carry = Math.min(g.boxes, 1 + Math.floor(store.staff / 2)); g.boxes -= c.carry; c.to = need; c.path = route(c, stackOf(need)) } }
      else if (c.to >= 0) { const r = g.rooms[c.to]; r.stock = Math.min(stockRoom(r.level) + 2, r.stock + c.carry); c.carry = 0; c.to = -1; c.path = route(c, home); useUp(store, 1) } else c.path = route(c, home)
    }
  }

  // Walking over the money takes it; walking past a tired person wakes them up.
  for (const i of open) { const r = g.rooms[i]; if (r.cash > 0 && far(me, cashOf(i)) < reachOf(me)) { g.loops += r.cash; g.earned += r.cash; g.done.collected++; out.push({ type: 'cash', place: i, amount: r.cash }); r.cash = 0 } }
  g.rooms.forEach((r, i) => { if (tired(r) && (i === 1 ? Math.min(far(me, g.courier), far(me, padOf(1))) : far(me, padOf(i))) < 1.5) { r.energy = staffEnergy(r.staff); g.done.woken++; out.push({ type: 'awake', place: i }) } })

  happen()
  while (g.goal >= ORDERS_FROM && g.orders.length < ORDERS) g.orders.push(newOrder(g))

  /** Things that happen: one at a time, and none of them solves itself. */
  function happen() {
    if (!g.event) {
      if (g.goal < ORDERS_FROM || g.drop > 0) return
      g.eventIn -= dt; if (g.eventIn > 0) return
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
    else if (e.kind === 'baul') { if (near) { g.clients.forEach(c => { if (c.state === 'wait' || c.state === 'queue') c.patience = 1 }); g.rooms.forEach(r => { if (r.staff) r.energy = staffEnergy(r.staff) }); g.hype = Math.min(100, g.hype + 20); end(0); return } }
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
    const total = PLACES[next].open, put = Math.min(g.loops, total - g.opening, Math.max(1, Math.ceil(total * dt / 1.6))); g.loops -= put; g.opening += put
    if (g.opening >= total) { g.opening = 0; g.rooms[next].level = 1; g.rooms[next].stock = 2; out.push({ type: 'open', place: next }) }
  }
  const goal = goalOf(g); if (goal && goal.share(g) >= 1) { g.loops += goal.reward; g.earned += goal.reward; out.push({ type: 'goal', index: g.goal, reward: goal.reward }); g.goal++ }
  return out
}

/* ---------- save ---------- */
/** Only what was bought and what is lying around: whoever was inside has gone home, and nothing is earned while away. */
export const serialize = (g: Local) => JSON.stringify({ v: 1, loops: g.loops, earned: g.earned, rating: g.rating, hype: g.hype, goal: g.goal, time: g.time, opening: g.opening, orders: g.orders, discs: g.discs, decor: g.decor, prizes: g.prizes, city: g.city, rooms: g.rooms, me: { legs: g.me.legs, arms: g.me.arms, magnet: g.me.magnet }, done: g.done })
export function parse(raw: string | null): Local | null {
  try {
    const d = JSON.parse(raw ?? '') as Record<string, unknown>; if (d.v !== 1 || !Array.isArray(d.rooms)) return null
    const num = (v: unknown, low: number, high: number, or: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : or, whole = (v: unknown, low: number, high: number, or: number) => Math.floor(num(v, low, high, or))
    const g = createLocal(Math.floor(num(d.time, 0, 1e9, 1) * 1000) + 1), rec = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, me = rec(d.me), done = rec(d.done)
    g.loops = num(d.loops, 0, 1e15, 0); g.earned = num(d.earned, 0, 1e15, 0); g.rating = num(d.rating, 1, 5, 3); g.hype = num(d.hype, 0, 100, 0); g.goal = whole(d.goal, 0, GOALS.length, 0); g.time = num(d.time, 0, 1e9, 0)
    let shut = false
    g.rooms = PLACES.map((_, i) => { const r = rec((d.rooms as unknown[])[i]), level = shut ? 0 : whole(r.level, i <= FIRST ? 1 : 0, TOP_LEVEL, i <= FIRST ? 1 : 0); if (!level) { shut = true; return room() } const staff = whole(r.staff, 0, TOP_LEVEL, 0); return { level, staff, stock: whole(r.stock, 0, 20, 0), cash: i >= FIRST ? num(r.cash, 0, 1e13, 0) : 0, energy: staff ? whole(r.energy, 0, staffEnergy(staff), staffEnergy(staff)) : 0, served: whole(r.served, 0, 1e9, 0) } })
    const next = nextPlace(g); g.opening = next === null ? 0 : num(d.opening, 0, Math.max(0, PLACES[next].open - 1), 0)
    for (const k of ['legs', 'arms', 'magnet'] as const) g.me[k] = whole(me[k], 0, GIFT_TOP, 0)
    for (const k of Object.keys(g.done) as (keyof Local['done'])[]) g.done[k] = whole(done[k], 0, 1e9, 0)
    const some = <T extends string>(v: unknown, ids: readonly T[]) => Array.isArray(v) ? ids.filter(id => v.includes(id)) : []
    g.discs = some(d.discs, DISCS.map(x => x.id)); g.decor = some(d.decor, DECOR.map(x => x.id)); g.prizes = some(d.prizes, PRIZES.map(x => x.id)); g.city = whole(d.city, 0, 999, 0)
    const kinds: OrderKind[] = ['serve', 'mine', 'boxes', 'tips', 'cash', 'vip', 'drop']
    for (const raw of Array.isArray(d.orders) ? d.orders.slice(0, ORDERS) : []) { const o = rec(raw), place = whole(o.place, FIRST, COUNT - 1, FIRST); if (kinds.includes(o.kind as OrderKind) && g.rooms[place].level) g.orders.push({ kind: o.kind as OrderKind, place, need: whole(o.need, 1, 1e15, 1), from: num(o.from, 0, 1e15, 0), reward: whole(o.reward, 0, 1e15, 0), disc: o.disc === true }) }
    return g
  } catch { return null }
}
/** 950, 12,4K, 3,1M: short enough for a button. */
export function short(n: number): string { if (n < 1000) return String(Math.floor(n)); const units = ['K', 'M', 'B', 'T']; let k = -1; while (n >= 1000 && k < 3) { n /= 1000; k++ } return `${(n < 100 ? Math.floor(n * 10) / 10 : Math.floor(n)).toString().replace('.', ',')}${units[k]}` }
