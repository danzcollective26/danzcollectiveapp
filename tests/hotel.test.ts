import { test } from "node:test"
import assert from "node:assert/strict"
import { alive, ARENA, boardOf, CHAIR_TILES, claimChair, createPartida, dangerTime, freeChairs, holderOf, joinPartida, KINDS, leavePartida, MAX_ROUND, openPartida, passBomb, PATO_LEN, raceWin, RING, ringAt, safeTiles, spotOf, startPartida, tickPartida, TIMES, type Kind, type Partida } from "../src/arcade/hotel/partida.ts"
import { centre, MOUTH, PITCH, kickFrom, rollBall } from "../src/arcade/hotel/balon.ts"
import { CIRCUIT, driveKart, houseFoot, KART, KART_GOAL, kartAt, MAZE_WALLS, PRIZE, type Kart } from "../src/arcade/hotel/parque.ts"
import { rideAt, RIDES } from "../src/arcade/hotel/toboganes.ts"
import { COLS, findPath, inside, isWalk, ROWS, type XY } from "../src/arcade/hotel/plano.ts"
import { cleanChat, cleanName, hostOf, parseLook, parseMember, parsePartida, parseWire, randomLook, specOf, Throttle, type Member } from "../src/arcade/hotel/wire.ts"
import { BARS, chairAt, DOOR, GRID, HOUSE, isWater, ITEMS, MACHINES, PLACES, seatDir, SPAWNS } from "../src/arcade/hotel/room.ts"

const HOUSE_LIST = [{ id: "casa:Roncero", name: "Roncero" }, { id: "casa:Cosa", name: "Cosa" }, { id: "casa:Alpi", name: "Alpi" }]
const half = () => 0.5
const until = (s: Partida, phase: Partida["phase"]) => { for (let i = 0; i < 2000 && s.phase !== phase; i++) s = tickPartida(s, 50, { rnd: half, house: HOUSE_LIST }); assert.equal(s.phase, phase); return s }
const lobby = (...ids: string[]) => ids.reduce((s, id) => joinPartida(s, id, id), openPartida(createPartida()))

test("la casa completa hasta cuatro y siempre hay una silla menos que gente", () => {
  const s = startPartida(lobby("ana"), HOUSE_LIST)
  assert.equal(s.phase, "ready"); assert.equal(s.seats.length, 4); assert.equal(s.chairs.length, 3)
  const full = startPartida(lobby(..."abcdefgh"), HOUSE_LIST)
  assert.equal(full.seats.filter((p) => p.bot).length, 0); assert.equal(full.chairs.length, 7)
  assert.equal(joinPartida(lobby(..."abcdefgh"), "i", "i").seats.length, 8)
})

test("una partida entera: se elimina de uno en uno y queda una corona", () => {
  let s = startPartida(lobby("ana", "beto"), HOUSE_LIST)
  for (let round = 1; round <= 3; round++) {
    s = until(s, "stop"); assert.equal(s.round, round)
    for (const p of alive(s)) if (freeChairs(s).length) s = claimChair(s, p.id, freeChairs(s)[0]!)
    assert.equal(s.phase, "out"); assert.equal(alive(s).length, 4 - round)
  }
  s = until(s, "win"); assert.equal(s.champ, "ana")
  s = until(s, "idle"); assert.equal(s.champ, "ana"); assert.equal(s.seats.length, 0)
})

test("una silla no se ocupa dos veces, ni con música, ni por quien ya está fuera", () => {
  let s = startPartida(lobby("ana", "beto"), HOUSE_LIST)
  assert.equal(claimChair(s, "ana", s.chairs[0]!), s)
  s = until(s, "stop")
  const c = s.chairs[0]!
  s = claimChair(s, "ana", c)
  assert.equal(claimChair(s, "beto", c), s); assert.equal(claimChair(s, "ana", s.chairs[1]!), s); assert.equal(claimChair(s, "nadie", s.chairs[1]!), s)
  const missing = [0, 1, 2, 3, 4, 5, 6, 7].find((n) => !s.chairs.includes(n))!
  assert.equal(claimChair(s, "beto", missing), s)
})

test("si nadie se sienta, la ronda se repite; si todos se van, se acaba", () => {
  let s = until(startPartida(lobby("ana"), HOUSE_LIST), "stop")
  s = tickPartida(s, TIMES.stop, { rnd: half }); assert.equal(s.phase, "out"); assert.equal(alive(s).length, 4)
  s = until(s, "ready"); assert.equal(s.chairs.length, 3)
  s = until(startPartida(lobby("ana", "beto"), []), "music")
  s = tickPartida(leavePartida(s, "ana"), 50, { rnd: half }); assert.equal(s.phase, "win"); assert.equal(s.champ, "beto")
  s = tickPartida(leavePartida(until(startPartida(lobby("ana"), HOUSE_LIST), "music"), "ana"), 50, { rnd: half })
  assert.equal(s.phase, "win"); assert.match(s.champ!, /^casa:/)
  assert.equal(tickPartida(leavePartida(lobby("ana"), "ana"), TIMES.lobby, { rnd: half }).phase, "idle")
})

test("el corro es un camino cerrado y reparte a la gente sin pisarse", () => {
  RING.forEach((a, i) => { const b = RING[(i + 1) % RING.length]!; assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1); assert.ok(isWalk(GRID, a.x, a.y)); assert.equal(chairAt(a.x, a.y), -1) })
  const s = startPartida(lobby(..."abcdefgh"), [])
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
  for (const t of [...BARS.flatMap((b) => b.front), ...MACHINES.map((m) => ({ x: m.x, y: 1 })), ...PLACES, PRIZE, ...RIDES.flatMap((r) => [r.ladder, r.exit]), ...CHAIR_TILES]) assert.ok(isWalk(GRID, t.x, t.y))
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
  assert.equal(parseWire({ t: "st", dance: 1, drink: 0 }), null); assert.equal(parseWire({ t: "in", k: "otro" }), null); assert.equal(parseWire({ t: "ride", r: 9 }), null); assert.equal(parseWire({ t: "kick", b: { x: 1, y: 1, vx: 0, vy: 0 } }), null); assert.equal(parseWire({ t: "kick", b: { ...centre(), vx: 99 } }), null); assert.equal(parseWire({ t: "run", on: true, p: 999, v: 0 }), null); assert.equal(parseWire({ t: "run", on: true, p: 9, v: 99 }), null); assert.equal(parseWire({ t: "sit", c: 8 }), null); assert.equal(parseWire({ t: "ph", i: -1 }), null); assert.equal(parseWire({ t: "borrar" }), null)
  const s = startPartida(lobby("ana-1", "beto"), HOUSE_LIST)
  assert.deepEqual(parsePartida(JSON.parse(JSON.stringify(s))), s)
  assert.equal(parsePartida({ ...s, seats: Array(9).fill(s.seats[0]) }), null); assert.equal(parsePartida({ ...s, chairs: [12] }), null); assert.equal(parsePartida({ ...s, phase: "x" }), null)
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

const danger = (kind: Kind) => startPartida(["ana", "beto"].reduce((s, id) => joinPartida(s, id, id), openPartida(createPartida(), kind, 1234)), HOUSE_LIST)

test("colores y tiburones: siempre hay sitio bueno y cada vez es más difícil", () => {
  for (const kind of ["colores", "tiburon"] as const) {
    const s = danger(kind)
    for (let seed = 0; seed < 60; seed++) for (let round = 1; round < MAX_ROUND; round++) {
      const good = safeTiles({ ...s, seed, round })
      assert.ok(good.length >= 2 && good.length < 64, `${kind} ${seed} ${round}`)
      for (const t of good) assert.ok(isWalk(GRID, t.x, t.y))
    }
    assert.ok(safeTiles({ ...s, round: 9 }).length < safeTiles({ ...s, round: 1 }).length); assert.ok(dangerTime(9) < dangerTime(1))
    const copy = JSON.parse(JSON.stringify(s)) as Partida
    assert.deepEqual([...boardOf(copy).tiles], [...boardOf(s).tiles])
  }
})

test("quien no llega a la baldosa buena cae; si no llega nadie, no cae nadie", () => {
  let s = danger("colores")
  const run = (phase: Partida["phase"], where: Record<string, { x: number; y: number }>) => { for (let i = 0; i < 2000 && s.phase !== phase; i++) s = tickPartida(s, 50, { rnd: half, tile: (id) => where[id] ?? null }) }
  run("stop", {}); run("out", {}); assert.equal(alive(s).length, 4)
  run("stop", {}); assert.equal(s.round, 2)
  const good = safeTiles(s)[0]!
  run("out", { ana: good, beto: good }); assert.deepEqual(alive(s).map((p) => p.id), ["ana", "beto"])
  run("stop", {}); const next = safeTiles(s)[0]!
  run("out", { beto: next }); run("win", {}); assert.equal(s.champ, "beto")
})

test("el pato: gira sin echar a nadie y gana quien llega", () => {
  let s = danger("pato")
  const seen = new Set<string>()
  for (let i = 0; i < 400; i++) { s = tickPartida(s, 50, { rnd: half }); seen.add(s.phase) }
  assert.ok(seen.has("music") && seen.has("stop")); assert.equal(alive(s).length, 4)
  assert.equal(raceWin(s, "nadie"), s)
  const won = raceWin(s, "beto"); assert.equal(won.phase, "win"); assert.equal(won.champ, "beto")
  for (let i = 0; i < 9000 && s.phase !== "win"; i++) s = tickPartida(s, 50, { rnd: half, progress: (id) => (id === "ana" ? PATO_LEN - 1 : 0) })
  assert.equal(s.champ, "ana")
})

test("en todos los juegos caben ocho y cada cual tiene su sitio", () => {
  for (const kind of KINDS) {
    const s = startPartida([..."abcdefgh"].reduce((q, id) => joinPartida(q, id, id), openPartida(createPartida(), kind, 1)), [])
    const spots = s.seats.map((p) => spotOf(s, p.id)!)
    assert.equal(new Set(spots.map((p) => `${Math.floor(p.x)},${Math.floor(p.y)}`)).size, 8, kind)
    for (const p of spots) assert.ok(inside(ARENA[kind], p.x, p.y) && isWalk(GRID, Math.round(p.x), Math.round(p.y)), kind)
  }
})

test("el balón rebota en la valla, entra por la portería y no se escapa", () => {
  const b = { ...centre(), vx: 12, vy: 0 }
  let side = null; for (let i = 0; i < 300 && side === null; i++) side = rollBall(b, 0.05)
  assert.equal(side, 0)
  for (let k = 0; k < 200; k++) {
    const c = { ...centre(), vx: Math.cos(k) * 12, vy: Math.sin(k) * 12 }
    for (let i = 0; i < 200; i++) { if (rollBall(c, 0.016) !== null) { assert.ok(c.y > MOUTH.from && c.y < MOUTH.to); break } assert.ok(c.y >= PITCH.y && c.y <= PITCH.y + PITCH.d && c.x > PITCH.x - 1 && c.x < PITCH.x + PITCH.w + 1) }
  }
  const k = kickFrom(centre(), centre().x - 0.5, centre().y, 1, 0); assert.ok(k.vx > 7 && Math.abs(k.vy) < 0.01)
})

test("toboganes y atracciones van sin saltos y dejan a cada cual en su salida", () => {
  for (const r of RIDES) {
    const wet = !["noria", "tiovivo", "rusa"].includes(r.kind ?? "")
    assert.equal(isWater(r.exit.x, r.exit.y), wet, r.name)
    let last = rideAt(r, 0), t = 0
    for (; t < 40 && !last.done; t += 1 / 60) { const at = rideAt(r, t); assert.ok(Math.hypot(at.x - last.x, at.y - last.y) < 0.35 && Math.abs(at.z - last.z) < 9, `${r.name} ${t.toFixed(2)} ${JSON.stringify(last)} ${JSON.stringify(at)}`); last = at }
    assert.ok(last.done && t < (r.kind ? 22 : 8), `${r.name} ${t}`); assert.deepEqual([last.x, last.y], [r.exit.x, r.exit.y])
  }
})

test("karts: soltar en las curvas gana a ir siempre a fondo, y nadie sale del asfalto", () => {
  const race = (foot: (k: Kart) => boolean) => { const k: Kart = { p: 0, v: 0, on: false, spin: 0 }; let t = 0, spins = 0; for (; k.p < KART_GOAL && t < 90; t += 1 / 60) { k.on = foot(k); if (driveKart(k, 1 / 60)) spins++ } return { t, spins } }
  const good = race((k) => houseFoot(k, 0.6)), wild = race(() => true), idle = race(() => false)
  assert.equal(good.spins, 0); assert.ok(good.t > 18 && good.t < 32, `${good.t}`); assert.ok(wild.spins > 6 && wild.t > good.t * 1.5); assert.ok(idle.t >= 90)
  for (let p = 0; p < KART.lap; p += 0.5) for (const lane of [0, 7]) { const q = kartAt(p, lane); assert.ok(CIRCUIT.some((c) => Math.hypot(c.x - q.x, c.y - q.y) < KART.half)); assert.ok(inside(ARENA.karts, q.x, q.y)); assert.ok(isWalk(GRID, Math.round(q.x), Math.round(q.y)) || Math.abs(q.x - 59) < 1, `${q.x},${q.y}`) }
})

test("la bomba: se pasa al tocar, explota a quien la lleva y no se pierde si se va", () => {
  let s = until(danger("bomba"), "music")
  const h = holderOf(s)!, other = alive(s).find((p) => p.id !== h.id)!
  assert.equal(passBomb(s, other.id, h.id), s); assert.equal(passBomb(s, h.id, h.id), s); assert.equal(passBomb(s, h.id, "nadie"), s)
  assert.deepEqual(parsePartida(JSON.parse(JSON.stringify({ ...s, chairs: [7] })))?.chairs, [7])
  s = passBomb(s, h.id, other.id); assert.equal(holderOf(s)!.id, other.id)
  const gone = tickPartida(leavePartida(s, other.id), 50, { rnd: half }); assert.ok(holderOf(gone)!.alive); assert.equal(gone.round, s.round)
  s = until(s, "out"); assert.equal(s.seats.find((p) => p.id === other.id)!.alive, false); assert.equal(alive(s).length, 3)
  s = until(s, "win"); assert.ok(alive(s).some((p) => p.id === s.champ))
})

test("karts y pintura: gana quien llega o quien más lleva al acabar el tiempo", () => {
  for (const kind of ["karts", "pintura"] as const) {
    let s = until(danger(kind), "music")
    if (kind === "karts") assert.equal(raceWin(s, "beto").champ, "beto"); else assert.equal(raceWin(s, "beto"), s)
    for (let i = 0; i < 2000 && s.phase !== "win"; i++) s = tickPartida(s, 50, { rnd: half, progress: (id) => (id === "beto" ? 12 : 3) })
    assert.equal(s.champ, "beto")
  }
})

test("el laberinto se cruza por dentro y tiene dos entradas", () => {
  const wall = new Set(MAZE_WALLS.map((q) => `${q.x},${q.y}`))
  const inner = findPath(GRID, { x: 23, y: 49 }, PRIZE)
  assert.ok(inner.length > 8); assert.ok(inner.every((q: XY) => !wall.has(`${q.x},${q.y}`)))
  assert.ok(findPath(GRID, { x: 10, y: 41 }, PRIZE).length > 6)
})
