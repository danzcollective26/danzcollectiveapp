import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ROOM_H, ROOM_W, ROOMS } from '../src/arcade/jack/rooms.ts'
import { advance, bankFuga, BASE_LENGTH, createFuga, dailyNight, dropValue, graceMs, keepGoing, lengthFor, LOOP_AREA, MAIN_NEED, MODS, moveMs, multiplier, readDaily, recordRoom, saveDaily, OPPOSITE, readFuga, recordFuga, saveFuga, steer, TICK, transpose, type Fuga, type Fx } from '../src/arcade/jack/engine.ts'
import type { Direction, Point } from '../src/snake.ts'

const DIRS: Direction[] = ['up', 'right', 'down', 'left']
const V = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const
const add = (p: Point, d: Direction) => ({ x: p.x + V[d][0], y: p.y + V[d][1] })
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y
const solid = (g: Fuga, p: Point) => p.x < 0 || p.y < 0 || p.x >= g.w || p.y >= g.h || g.solid[p.y * g.w + p.x]
const run = (g: Fuga, ms: number) => { const fx: Fx[] = []; for (let t = 0; t < ms; t += TICK) { advance(g); fx.push(...g.fx.splice(0)) } return fx }
const playing = (room = 0) => { const g = createFuga(7, room); while (g.phase === 'ready') advance(g); g.fx = []; g.techs = []; g.robots = []; g.nextEvent = g.nextItem = 1e9; g.invulnerable = 0; return g }
/** Puts the cable where a test needs it, tail last. */
const lay = (g: Fuga, cells: [number, number][], dir: Direction, crew = 0) => { g.snake = cells.map(([x, y]) => ({ x, y })); g.dir = dir; g.queue = []; g.moveT = 0; g.tail = null; g.crew = Array.from({ length: crew }, (_, i) => ({ id: 900 + i, face: i })) }

/** Plays with plain path finding: fetch people, plug them in, avoid whatever is solid. */
export function bot(g: Fuga, carry = 3) {
  if (g.phase !== 'play' || g.queue.length) return
  const head = g.snake[0], blocked = (p: Point) => solid(g, p) || g.snake.slice(0, -1).some(s => same(s, p)) || g.puddles.some(q => same(q, p)) || g.robots.some(r => same(r, p) || same({ x: r.px, y: r.py }, p)) || (g.overload <= 0 && g.techs.some(t => ['walk', 'grab', 'crouch', 'lunge'].includes(t.state) && Math.abs(t.x - p.x) + Math.abs(t.y - p.y) < 2))
  const pending = g.devices.filter(d => !d.lit)
  const plugIn = g.crew.length >= Math.min(carry, ...pending.map(d => d.need - d.charge))
  const goals = plugIn ? pending.map(d => d.socket) : g.foods.map(f => ({ x: f.x, y: f.y }))
  const first = new Map<string, Direction | null>([[`${head.x},${head.y}`, null]]), queue: Point[] = [head]
  let choice: Direction | null = null
  for (let i = 0; i < queue.length && !choice; i++) for (const d of DIRS) {
    const from = queue[i], p = add(from, d), key = `${p.x},${p.y}`
    if (first.has(key) || (i === 0 && d === OPPOSITE[g.dir])) continue
    const goal = goals.some(q => same(q, p)), socket = goal && plugIn && pending.some(v => same(v.socket, p) && same(v.mouth, from))
    if (blocked(p) && !socket) continue
    first.set(key, first.get(`${from.x},${from.y}`) ?? d)
    if (goal) { choice = first.get(key)!; break }
    queue.push(p)
  }
  if (!choice) {
    // No way through: head for the neighbour with the most open floor.
    const room = (start: Point) => { const seen = new Set([`${start.x},${start.y}`]), q = [start]; for (let i = 0; i < q.length && i < 80; i++) for (const d of DIRS) { const p = add(q[i], d), k = `${p.x},${p.y}`; if (!seen.has(k) && !blocked(p)) { seen.add(k); q.push(p) } } return q.length }
    choice = DIRS.filter(d => d !== OPPOSITE[g.dir] && !blocked(add(head, d))).sort((a, b) => room(add(head, b)) - room(add(head, a)))[0] ?? null
  }
  if (choice && choice !== g.dir) steer(g, choice)
}

test('every room is well formed: one open socket per device and all floor connected', () => {
  assert.equal(ROOMS.length, 8)
  ROOMS.forEach((room, i) => {
    assert.equal(room.map.length, ROOM_H, room.name); for (const row of room.map) assert.equal(row.length, ROOM_W, room.name)
    const g = createFuga(1, i)
    assert.equal(g.devices.length, room.devices.length)
    for (const d of g.devices) assert.equal(DIRS.filter(k => !solid(g, add(d.socket, k))).length, 1, `${room.name}: socket ${d.id}`)
    for (const s of g.snake) assert.equal(solid(g, s), false, room.name)
    const seen = new Set<string>(), queue = [g.snake[0]]
    while (queue.length) { const p = queue.pop()!, k = `${p.x},${p.y}`; if (solid(g, p) || seen.has(k)) continue; seen.add(k); for (const d of DIRS) queue.push(add(p, d)) }
    assert.equal(seen.size, g.solid.filter(v => !v).length, `${room.name}: isolated floor`)
    assert.ok(g.techs.length >= 1)
  })
})

test('the same seed and inputs repeat the same night', () => {
  const play = () => { const g = createFuga(4242); for (let i = 0; i < 6000; i++) { bot(g); advance(g); g.fx = [] } return JSON.stringify(g) }
  assert.equal(play(), play())
})

test('people join behind the plug, lengthen the cable and pay more when plugged together', () => {
  const g = playing(); lay(g, [[6, 12], [6, 13], [6, 14]], 'up')
  g.foods = [{ x: 6, y: 11, id: 50, face: 2 }]
  run(g, 1200)
  assert.equal(g.crew[0].face, 2); assert.equal(g.snake.length, lengthFor(1)); assert.ok(g.foods.length >= 3)
  assert.equal(dropValue(4), 100); assert.ok(dropValue(6) > dropValue(3) * 2)
})

test('plugging in unloads everyone, lights the device, shortens the cable and leaves the socket', () => {
  const g = playing(), d = g.devices[0]
  lay(g, [[d.mouth.x, d.mouth.y], [d.mouth.x, d.mouth.y + 1], [d.mouth.x, d.mouth.y + 2], [d.mouth.x, d.mouth.y + 3], [d.mouth.x, d.mouth.y + 4], [d.mouth.x, d.mouth.y + 5], [d.mouth.x, d.mouth.y + 6]], 'up', 2)
  const before = g.score, fx = run(g, 1100)
  assert.equal(d.lit, true); assert.equal(g.crew.length, 0); assert.equal(g.snake.length, BASE_LENGTH)
  assert.equal(g.score - before, dropValue(2) + 250); assert.equal(multiplier(g), 2)
  assert.deepEqual(fx.filter(f => f.type === 'charge').length, 2); assert.ok(fx.some(f => f.type === 'lit'))
  assert.equal(g.phase, 'play'); assert.equal(g.dir, 'down')
})

test('a short delivery is kept, and hitting any other side of the device is a crash', () => {
  const g = playing(), d = g.devices[2] // sinte, needs 3
  lay(g, [[d.mouth.x, d.mouth.y], [d.mouth.x, d.mouth.y - 1], [d.mouth.x, d.mouth.y - 2]], 'down', 1); run(g, 900)
  assert.equal(d.charge, 1); assert.equal(d.lit, false)
  lay(g, [[d.x, d.y - 1], [d.x, d.y - 2], [d.x, d.y - 3]], 'down'); g.invulnerable = 0
  const fx = run(g, 900)
  assert.ok(fx.some(f => f.type === 'crash' && f.cause === 'muro')); assert.equal(g.fuses, 2)
})

test('a last-moment turn is forgiven, an early turn waits for the corner', () => {
  const g = playing(); lay(g, [[6, 0], [6, 1], [6, 2]], 'up'); g.foods = []
  run(g, 260); assert.equal(g.fuses, 3); steer(g, 'left'); run(g, 60)
  assert.equal(g.phase, 'play'); assert.deepEqual(g.snake[0], { x: 5, y: 0 })
  const h = playing(); lay(h, [[3, 8], [3, 9], [3, 10]], 'up'); h.foods = []; steer(h, 'right') // wall at x=4, y=5..7; open at y=8
  run(h, 200); assert.equal(h.snake[0].x, 4)
  const e = playing(); lay(e, [[3, 6], [3, 7], [3, 8]], 'up'); e.foods = []; steer(e, 'right')
  run(e, 420); assert.equal(e.fuses, 3); assert.ok(e.snake.some(p => same(p, { x: 4, y: 4 })))
})

test('three crashes end the night; people fall to the floor and the tape absorbs one hit', () => {
  const g = playing(); g.shield = true
  lay(g, [[6, 0], [6, 1], [6, 2]], 'up', 0); run(g, 700)
  assert.equal(g.fuses, 3); assert.equal(g.shield, false)
  for (let i = 3; i > 0; i--) {
    while (g.phase !== 'play') advance(g)
    lay(g, [[6, 0], [6, 1], [6, 2]], 'up', i === 3 ? 2 : 0); g.invulnerable = 0; g.foods = []; run(g, 1600)
    assert.equal(g.fuses, i - 1)
    if (i === 3) assert.ok([900, 901].every(id => g.foods.some(f => f.id === id)))
  }
  assert.equal(g.phase, 'over'); assert.equal(steer(g, 'left'), false)
})

test('closing the cable around the technician ties him up, and then he can be kicked out', () => {
  const g = playing(3); g.foods = []
  g.techs = [{ id: 0, x: 6, y: 9, px: 6, py: 9, door: { x: 0, y: 10 }, state: 'walk', timer: 0, progress: 0, stepMs: 99999, immune: 0, facing: 'up' }]
  // A ring of twelve cells around 6,9 with the head about to close it.
  lay(g, [[5, 8], [5, 9], [5, 10], [6, 10], [7, 10], [7, 9], [7, 8], [8, 8], [9, 8], [10, 8], [11, 8]], 'up', 4)
  g.dir = 'up'; steer(g, 'right')
  const fx: Fx[] = []; for (let i = 0; i < 12 && g.techs[0].state === 'walk'; i++) fx.push(...run(g, TICK * 2))
  assert.equal(g.techs[0].state, 'tied'); assert.equal(g.stats.ties, 1); assert.ok(fx.some(f => f.type === 'tied')); assert.ok(LOOP_AREA > 9)
  lay(g, [[6, 11], [6, 12], [6, 13]], 'up'); run(g, 450)
  assert.equal(g.techs[0].state, 'ko'); assert.equal(g.fuses, 3)
})

test('an open floor never counts as a tangle', () => {
  const g = playing(); g.techs = [{ id: 0, x: 6, y: 9, px: 6, py: 9, door: { x: 6, y: 0 }, state: 'walk', timer: 0, progress: 0, stepMs: 99999, immune: 0, facing: 'up' }]
  lay(g, [[2, 12], [3, 12], [4, 12], [5, 12], [6, 12], [7, 12], [8, 12]], 'up', 2); run(g, 1000)
  assert.equal(g.stats.ties, 0)
})

test('he pulls people off the tail, catches the jack, and runs from an overloaded cable', () => {
  const tech = (x: number, y: number) => ({ id: 0, x, y, px: x, py: y, door: { x: 6, y: 0 }, state: 'walk' as const, timer: 0, progress: 0, stepMs: 20, immune: 9999, facing: 'up' as const })
  const g = playing(); lay(g, [[6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14], [6, 15]], 'up', 2); g.techs = [tech(6, 16)]
  assert.ok(run(g, 60).some(f => f.type === 'pull' && f.lost === 2)); assert.equal(g.crew.length, 0); assert.equal(g.techs[0].state, 'grab')
  const h = playing(); lay(h, [[6, 9], [6, 10], [6, 11]], 'up'); h.techs = [tech(6, 8)]
  assert.ok(run(h, 60).some(f => f.type === 'crash' && f.cause === 'tecnico'))
  const o = playing(); lay(o, [[6, 9], [6, 10], [6, 11]], 'up'); o.foods = []; o.techs = [{ ...tech(6, 7), stepMs: 99999 }]; o.overload = 5000
  assert.ok(run(o, 500).some(f => f.type === 'ko')); assert.equal(o.fuses, 3)
})

test('turning the phone swaps the live room and back without losing anything', () => {
  const g = createFuga(9, 4); for (let i = 0; i < 1500; i++) { bot(g); advance(g) } g.fx = []
  const before = JSON.stringify(g); transpose(g); assert.equal(g.w, ROOM_H); assert.equal(g.h, ROOM_W)
  for (const d of g.devices) { assert.equal(solid(g, d.socket), true); assert.equal(solid(g, d.mouth), false) }
  transpose(g); assert.equal(JSON.stringify(g), before)
  assert.equal(createFuga(9, 0, true).w, ROOM_H)
})

test('a simple player can finish every room, and he gets faster', t => {
  ROOMS.forEach((room, i) => {
    let cleared = 0, time = 0, ties = 0, crashes = 0
    for (let seed = 1; seed <= 12; seed++) {
      const g = createFuga(seed * 991, i); let guard = 0
      while (g.stats.rooms === 0 && g.phase !== 'over' && guard++ < 15000) { bot(g); advance(g); for (const f of g.fx.splice(0)) if (f.type === 'crash') crashes++ }
      if (g.stats.rooms) { cleared++; time += g.roomClock } ties += g.stats.ties
    }
    t.diagnostic(`${room.name}: ${cleared}/12, ${cleared ? Math.round(time / cleared / 1000) : '-'} s, crashes ${crashes}, ties ${ties}`)
    assert.ok(cleared >= 4, `${room.name}: ${cleared}/12`)
  })
})

test('damaged saved progress is ignored and only a full night sets the record', () => {
  const store = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } })
  store.set('danz-jack-fuga-v1', '{"best":-4,"room":99,"ties":"x"}')
  assert.deepEqual(readFuga(), { best: 0, room: 0, nights: 0, ties: 0, learned: false, rooms: [0, 0, 0, 0, 0, 0, 0, 0] })
  const g = createFuga(1, 3); g.score = 5000; assert.equal(recordFuga(g, readFuga()).best, 0); assert.equal(recordFuga(g, readFuga()).room, 3)
  const n = createFuga(1); n.score = 800; saveFuga(recordFuga(n, readFuga())); assert.equal(readFuga().best, 800)
})

test('a swipe made while plugging in waits for the cable instead of being lost', () => {
  const g = playing(), d = g.devices[0]
  lay(g, [[d.mouth.x, d.mouth.y], [d.mouth.x, d.mouth.y + 1], [d.mouth.x, d.mouth.y + 2]], 'up'); g.foods = []
  while (g.phase !== 'plug') advance(g)
  assert.equal(steer(g, 'right'), true); assert.equal(steer(g, 'left'), true)
  while (g.phase === 'plug') advance(g)
  assert.equal(g.dir, 'down'); assert.deepEqual(g.queue, ['left']); assert.equal(g.wish, null)
  run(g, moveMs(g) * 2); assert.equal(g.dir, 'left')
})

test('the first rooms and the calm mode forgive more, and calm is slower and without tricks', () => {
  assert.ok(graceMs(createFuga(1)) > graceMs(createFuga(1, 5))); const calm = createFuga(1, 3, false, { calm: true })
  assert.ok(graceMs(calm) > graceMs(createFuga(1))); assert.ok(moveMs(calm) > moveMs(createFuga(1, 3)))
  for (let i = 0; i < 6000; i++) { bot(calm); advance(calm); assert.ok(!calm.fx.splice(0).some(f => f.type === 'crouch' || f.type === 'hide' || f.type === 'helper')) }
})

test('he is in the room from the first second', () => { ROOMS.forEach((_, i) => assert.equal(createFuga(3, i).techs[0].state, 'walk')) })

test('he crouches before diving for the cable, and a miss leaves him on the floor', () => {
  const g = playing(3); g.foods = []; const tech = { id: 1, x: 6, y: 17, px: 6, py: 17, door: { x: 0, y: 10 }, state: 'walk' as const, timer: 0, progress: 0, stepMs: 20, immune: 9999, facing: 'up' as const, rest: 0, walked: 0 }
  lay(g, [[6, 9], [6, 10], [6, 11], [6, 12], [6, 13]], 'up', 1); g.techs = [tech]
  const fx = run(g, 60); assert.ok(fx.some(f => f.type === 'crouch')); assert.equal(g.techs[0].state, 'crouch')
  assert.ok(run(g, 1300).some(f => f.type === 'miss' || f.type === 'pull'))
  const h = playing(3); h.foods = []; h.techs = [{ ...tech, x: 6, y: 8, state: 'down' as never, timer: 5000 }]; lay(h, [[6, 10], [6, 11], [6, 12]], 'up')
  assert.ok(run(h, 600).some(f => f.type === 'ko')); assert.equal(h.fuses, 3)
})

test('doors warn, never shut on the cable and always leave a way through', () => {
  const g = playing(2); g.foods = []; const q = g.gates[0]; assert.ok(g.gates.length >= 3)
  lay(g, q.cells.slice(0, 3).map(c => [c.x, c.y] as [number, number]), 'left'); q.t = 20; for (const o of g.gates.slice(1)) o.t = 1e9
  advance(g); assert.equal(q.shut, false); lay(g, [[6, 19], [5, 19], [4, 19]], 'right'); q.t = 20; run(g, 20)
  assert.equal(q.shut, true); for (const c of q.cells) assert.equal(solid(g, c), true)
  for (const o of g.gates) { o.shut = true; for (const c of o.cells) g.solid[c.y * g.w + c.x] = true }
  const seen = new Set<number>(), list = [g.snake[0]]; while (list.length) { const p = list.pop()!, k = p.y * g.w + p.x; if (solid(g, p) || seen.has(k)) continue; seen.add(k); for (const d of DIRS) list.push(add(p, d)) }
  assert.equal(seen.size, g.solid.filter(v => !v).length)
})

test('wet floor delays the turn one cell and the conveyor changes the pace', () => {
  const g = playing(4); g.foods = []; lay(g, [[6, 8], [6, 9], [6, 10]], 'up'); g.wet = [{ x: 6, y: 8, left: 5000 }]; steer(g, 'left'); g.moveT = 0
  while (g.snake[0].y === 8) advance(g); assert.deepEqual(g.snake[0], { x: 6, y: 7 }); run(g, moveMs(g)); assert.deepEqual(g.snake[0], { x: 5, y: 7 })
  const h = playing(6); lay(h, [[5, 6], [4, 6], [3, 6]], 'right'); const along = moveMs(h); h.dir = 'left'; const against = moveMs(h); h.dir = 'up'; assert.ok(along < moveMs(h) && moveMs(h) < against)
})

test('the last room ends with the main switch, then the night can go on harder', () => {
  const g = playing(7); g.devices.forEach(d => { d.lit = d.id !== 0 }); const d = g.devices[0]; d.charge = d.need
  const plug = () => { const x = g.devices.find(v => !v.lit)!, dx = x.mouth.x - x.socket.x, dy = x.mouth.y - x.socket.y; lay(g, [0, 1, 2].map(i => [x.mouth.x + dx * i, x.mouth.y + dy * i] as [number, number]), dy > 0 ? 'up' : 'down') }
  plug(); assert.ok(run(g, 1500).some(f => f.type === 'blackout')); assert.equal(g.finale, true); assert.equal(g.phase, 'play'); assert.equal(g.devices.at(-1)!.need, MAIN_NEED)
  g.devices.at(-1)!.charge = MAIN_NEED; plug(); const fx = run(g, 9000)
  assert.ok(fx.some(f => f.type === 'clear') && fx.some(f => f.type === 'win')); assert.equal(g.phase, 'win'); assert.equal(g.stats.wins, 1)
  keepGoing(g); assert.deepEqual([g.room, g.loop, g.phase, g.finale], [0, 1, 'ready', false])
})

test('leaving, ending or carrying on never loses a record nor counts a night twice', () => {
  localStorage.setItem('danz-jack-fuga-v1', 'null')
  const g = createFuga(1); g.score = 9999; g.stats.ties = 2; g.stats.wins = 1; bankFuga(g); bankFuga(g)
  assert.deepEqual([readFuga().best, readFuga().ties, readFuga().nights], [9999, 2, 1])
  const calm = createFuga(1, 0, false, { calm: true }); calm.score = 50000; assert.equal(bankFuga(calm).after.best, 9999)
  assert.deepEqual(recordRoom(2, 700).rooms, [0, 0, 700, 0, 0, 0, 0, 0]); assert.equal(recordRoom(2, 300).rooms[2], 700); assert.equal(readFuga().room, 3)
})

test('tonight is the same night for everyone, with a rule that changes tomorrow', () => {
  const a = dailyNight(new Date(2026, 11, 30, 9)), b = dailyNight(new Date(2026, 11, 30, 23)), c = dailyNight(new Date(2026, 11, 31)); assert.deepEqual(a, b); assert.notEqual(a.seed, c.seed); assert.notEqual(a.mod.id, c.mod.id)
  saveDaily(a.day, 500); saveDaily(a.day, 200); assert.equal(readDaily(a.day), 500); assert.equal(readDaily(c.day), 0)
  for (const m of MODS) { const g = createFuga(a.seed, 0, false, { mod: m.id }); for (let i = 0; i < 4000; i++) { bot(g); advance(g); g.fx = [] } assert.ok(g.stats.crew > 0, m.id) }
})
