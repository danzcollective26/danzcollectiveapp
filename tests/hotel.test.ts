import { test } from "node:test"
import assert from "node:assert/strict"
import { alive, CHAIR_TILES, claimChair, createSilla, freeChairs, joinSilla, leaveSilla, openSilla, RING, ringAt, startSilla, tickSilla, TIMES, type Silla } from "../src/arcade/hotel/silla.ts"
import { cleanChat, cleanName, hostOf, parseLook, parseMember, parseSilla, parseWire, randomLook, specOf, Throttle, type Member } from "../src/arcade/hotel/wire.ts"
import { BAR_FRONT, chairAt, COLS, DOOR, GRID, HOUSE, ITEMS, ROWS, seatDir, SPAWNS } from "../src/arcade/hotel/room.ts"
import { findPath, isWalk } from "../src/arcade/idle/studio/layout.ts"

const HOUSE_LIST = [{ id: "casa:Roncero", name: "Roncero" }, { id: "casa:Cosa", name: "Cosa" }, { id: "casa:Alpi", name: "Alpi" }]
const half = () => 0.5
const until = (s: Silla, phase: Silla["phase"]) => { for (let i = 0; i < 2000 && s.phase !== phase; i++) s = tickSilla(s, 50, half, HOUSE_LIST); assert.equal(s.phase, phase); return s }
const lobby = (...ids: string[]) => ids.reduce((s, id) => joinSilla(s, id, id), openSilla(createSilla()))

test("la casa completa hasta cuatro y siempre hay una silla menos que gente", () => {
  const s = startSilla(lobby("ana"), HOUSE_LIST)
  assert.equal(s.phase, "ready"); assert.equal(s.seats.length, 4); assert.equal(s.chairs.length, 3)
  const full = startSilla(lobby(..."abcdefgh"), HOUSE_LIST)
  assert.equal(full.seats.filter((p) => p.bot).length, 0); assert.equal(full.chairs.length, 7)
  assert.equal(joinSilla(lobby(..."abcdefgh"), "i", "i").seats.length, 8)
})

test("una partida entera: se elimina de uno en uno y queda una corona", () => {
  let s = startSilla(lobby("ana", "beto"), HOUSE_LIST)
  for (let round = 1; round <= 3; round++) {
    s = until(s, "stop"); assert.equal(s.round, round)
    for (const p of alive(s)) if (freeChairs(s).length) s = claimChair(s, p.id, freeChairs(s)[0]!)
    assert.equal(s.phase, "out"); assert.equal(alive(s).length, 4 - round)
  }
  s = until(s, "win"); assert.equal(s.champ, "ana")
  s = until(s, "idle"); assert.equal(s.champ, "ana"); assert.equal(s.seats.length, 0)
})

test("una silla no se ocupa dos veces, ni con música, ni por quien ya está fuera", () => {
  let s = startSilla(lobby("ana", "beto"), HOUSE_LIST)
  assert.equal(claimChair(s, "ana", s.chairs[0]!), s)
  s = until(s, "stop")
  const c = s.chairs[0]!
  s = claimChair(s, "ana", c)
  assert.equal(claimChair(s, "beto", c), s); assert.equal(claimChair(s, "ana", s.chairs[1]!), s); assert.equal(claimChair(s, "nadie", s.chairs[1]!), s)
  const missing = [0, 1, 2, 3, 4, 5, 6, 7].find((n) => !s.chairs.includes(n))!
  assert.equal(claimChair(s, "beto", missing), s)
})

test("si nadie se sienta, la ronda se repite; si todos se van, se acaba", () => {
  let s = until(startSilla(lobby("ana"), HOUSE_LIST), "stop")
  s = tickSilla(s, TIMES.stop, half); assert.equal(s.phase, "out"); assert.equal(alive(s).length, 4)
  s = until(s, "ready"); assert.equal(s.chairs.length, 3)
  s = until(startSilla(lobby("ana", "beto"), []), "music")
  s = tickSilla(leaveSilla(s, "ana"), 50, half); assert.equal(s.phase, "win"); assert.equal(s.champ, "beto")
  s = tickSilla(leaveSilla(until(startSilla(lobby("ana"), HOUSE_LIST), "music"), "ana"), 50, half)
  assert.equal(s.phase, "win"); assert.match(s.champ!, /^casa:/)
  assert.equal(tickSilla(leaveSilla(lobby("ana"), "ana"), TIMES.lobby, half).phase, "idle")
})

test("el corro es un camino cerrado y reparte a la gente sin pisarse", () => {
  RING.forEach((a, i) => { const b = RING[(i + 1) % RING.length]!; assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1); assert.ok(isWalk(GRID, a.x, a.y)); assert.equal(chairAt(a.x, a.y), -1) })
  const s = startSilla(lobby(..."abcdefgh"), [])
  const spots = s.seats.map((p) => ringAt(s, p.id, 1234)!)
  for (let i = 0; i < 8; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.y - spots[j]!.y) > 1)
})

test("desde la entrada se llega a todas las baldosas libres, los asientos, la barra y las sillas", () => {
  for (const s of SPAWNS) assert.ok(isWalk(GRID, s.x, s.y))
  assert.ok(isWalk(GRID, DOOR.x, DOOR.y))
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (!isWalk(GRID, x, y) || (x === SPAWNS[0]!.x && y === SPAWNS[0]!.y)) continue
    assert.deepEqual(findPath(GRID, SPAWNS[0]!, { x, y }).at(-1), { x, y }, `${x},${y}`)
  }
  for (const t of [...BAR_FRONT, ...CHAIR_TILES]) assert.ok(isWalk(GRID, t.x, t.y))
  for (const c of CHAIR_TILES) assert.ok(seatDir(c.x, c.y))
  for (const it of ITEMS) assert.ok(it.x + (it.w ?? 1) <= COLS && it.y + (it.d ?? 1) <= ROWS, it.kind)
  for (const h of HOUSE) if (h.plays) assert.ok(isWalk(GRID, h.x, h.y), h.name)
})

test("el chat quita enlaces, correos y teléfonos y respeta tildes", () => {
  assert.equal(cleanChat("  ¡Qué   temazo, señor!  "), "¡Qué temazo, señor!")
  for (const bad of ["mira https://x.com/a", "www.cosa.es", "entra en cosa.com ya", "ana@correo.es", "llámame 612 345 678", "+34 612-345-678"]) assert.match(cleanChat(bad), /···/, bad)
  assert.doesNotMatch(cleanChat("a las 23:30 en la 2"), /···/)
  assert.equal(cleanChat("a\u202Eb\u0000c"), "abc"); assert.equal([...cleanChat("🔥".repeat(500))].length, 90); assert.equal(cleanChat(7), "")
  assert.equal(cleanName("  <b>Ana</b> "), "bAnab"); assert.equal(cleanName("a"), ""); assert.equal(cleanName("Mike&Money"), "Mike&Money")
})

test("lo que llega de fuera se comprueba: nada raro entra en la sala", () => {
  assert.equal(parseWire(null), null); assert.equal(parseWire({ t: "mv", fx: 1, fy: 1, x: 99, y: 1 }), null); assert.equal(parseWire({ t: "mv", fx: NaN, fy: 1, x: 1, y: 1 }), null)
  assert.equal(parseWire({ t: "st", dance: 1, drink: 0 }), null); assert.equal(parseWire({ t: "sit", c: 8 }), null); assert.equal(parseWire({ t: "ph", i: -1 }), null); assert.equal(parseWire({ t: "borrar" }), null)
  const s = startSilla(lobby("ana-1", "beto"), HOUSE_LIST)
  assert.deepEqual(parseSilla(JSON.parse(JSON.stringify(s))), s)
  assert.equal(parseSilla({ ...s, seats: Array(9).fill(s.seats[0]) }), null); assert.equal(parseSilla({ ...s, chairs: [12] }), null); assert.equal(parseSilla({ ...s, phase: "x" }), null)
  assert.equal(parseLook([0, 0, 0, 99, 0, 0, 0]), null)
  for (let i = 0; i < 50; i++) { const look = randomLook(); assert.deepEqual(parseLook(look), look); assert.ok(specOf(look).shirt) }
  const m = { n: "Ana", l: [0, 0, 0, 0, 0, 0, 0], at: 1, v: false, g: true }
  assert.equal(parseMember("casa:Amanda", m), null); assert.equal(parseMember("abc", { ...m, n: "" }), null); assert.equal(parseMember("abc", m)?.guest, true)
  assert.equal(parseMember("abc", { ...m, g: undefined })?.guest, true)
})

test("manda quien lleva más tiempo mirando la sala, y el freno corta las ráfagas", () => {
  const m = (id: string, at: number, away = false): Member => ({ id, at, away, name: id, look: [0, 0, 0, 0, 0, 0, 0], guest: true })
  assert.equal(hostOf([m("b", 2), m("a", 1)]), "a"); assert.equal(hostOf([m("b", 2), m("a", 1, true)]), "b"); assert.equal(hostOf([m("b", 1), m("a", 1)]), "a"); assert.equal(hostOf([]), null)
  const t = new Throttle(3, 1)
  assert.deepEqual([0, 1, 2, 3].map(() => t.ok("x", 0)), [true, true, true, false]); assert.equal(t.ok("y", 0), true); assert.equal(t.ok("x", 1100), true)
})
