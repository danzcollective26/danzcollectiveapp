import { PREMIOS } from "../src/arcade/hotel/retos.ts"
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { alive, ARENA, boardOf, canStart, CHAIR_TILES, claimChair, createPartida, dangerTime, GOALS, goalFor, freeChairs, holderOf, joinPartida, KINDS, leavePartida, MATCH_TIME, MAX_ROUND, nextPartida, openPartida, passBomb, PATO_LEN, raceWin, RING, ringAt, safeTiles, spotOf, startPartida, teamOf, tickPartida, TIMES, tiroBolos, HECHO, BOLOS, wonBy, type Kind, type Partida } from "../src/arcade/hotel/partida.ts"
import { centre, MOUTH, PITCH, kickFrom, rollBall, shootAt } from "../src/arcade/hotel/balon.ts"
import { CIRCUIT, driveKart, houseFoot, KART, KART_GOAL, kartAt, MAZE_WALLS, PRIZE, type Kart } from "../src/arcade/hotel/parque.ts"
import { rideAt, RIDES } from "../src/arcade/hotel/toboganes.ts"
import { COLS, findPath, inside, isWalk, ROWS, type XY } from "../src/arcade/hotel/plano.ts"
import { cleanChat, cleanName, hostOf, parseAbroad, parseLook, parseMember, parsePartida, NADIE, parseCenso, parseWire, randomLook, specOf, THINGS, Throttle, type Member } from "../src/arcade/hotel/wire.ts"
import { BARS, chairAt, CLIENT_SEATS, GRID, HOUSE, isWater, ITEMS, MACHINES, PANELS, PLACES, sceneOf, seatDir, TAPS } from "../src/arcade/hotel/room.ts"
import { hops, liftIn, LIFT_STOPS, METRO_STOPS, PORTALS, PUBLIC_ROOMS, roomAt, roomDef, roomOfKind, ROOMS } from "../src/arcade/hotel/salas.ts"
import { CATALOG, DOOR_AT, firstCasa, fits, MAX_ITEMS, objAt, objIndex, packCasa, parseCasa, SIZES, type Casa } from "../src/arcade/hotel/casa.ts"
import { BOT_PAID, buy, buyStyle, DAILY, dealOf, FOREVER, GIFT, grow, happen, loadBolsillo, newBolsillo, newDay, openCaja, parseBolsillo, priceOf, put, saveBolsillo, quiero, START, store, todays, TURNOS, wire, type Bolsillo, type Event } from "../src/arcade/hotel/bolsillo.ts"
import { BAGS, LITTER, serveOne, startShift } from "../src/arcade/hotel/trabajos.ts"
import { DICE_BAU, escondite, frase, GRACIAS, NOTAS, OFICIO, punteria, TOPE, veredicto } from "../src/arcade/hotel/gracias.ts"
import { paceOf, parseSeat, ROOM_MAX } from "../src/arcade/hotel/net.ts"
import { elige, Guardado, packFicha, parseFicha, type Ficha } from "../src/arcade/hotel/cuenta.ts"
import { NOTAS_207, RASTROS } from "../src/arcade/hotel/llave.ts"
import { largoDe } from "../src/arcade/hotel/pared.ts"
import { DURACION, INSTRUMENTOS, PRUEBAS } from "../src/arcade/hotel/primerplano.ts"
import { thingsOf } from "../src/arcade/hotel/tocar.ts"
import { alCanal, enPie, tirar, TODOS } from "../src/arcade/hotel/bolos.ts"
import { calendarioHora, horaDanz } from "../src/arcade/hotel/hora.ts"
import { averia, cubetaDe, FAENAS, largoLuces, tratoDe } from "../src/arcade/hotel/faenas.ts"
import { JOBS, type Job } from "../src/arcade/hotel/trabajos.ts"
import { BREAK, FILMS, showing, subtitle } from "../src/arcade/hotel/cine.ts"

const HOUSE_LIST = [{ id: "bot:Paco", name: "Bot Paco" }, { id: "bot:Loli", name: "Bot Loli" }, { id: "bot:Puri", name: "Bot Puri" }]
const half = () => 0.5
const until = (s: Partida, phase: Partida["phase"]) => { for (let i = 0; i < 2000 && s.phase !== phase; i++) s = tickPartida(s, 50, { rnd: half, house: HOUSE_LIST }); assert.equal(s.phase, phase); return s }
const lobby = (...ids: string[]) => ids.reduce((s, id) => joinPartida(s, id, id), openPartida(createPartida(), "silla", 0, true))

test("con bots se completa hasta cuatro y siempre hay una silla menos que gente", () => {
  const s = startPartida(lobby("ana"), HOUSE_LIST)
  assert.equal(s.phase, "ready"); assert.equal(s.seats.length, 4); assert.equal(s.chairs.length, 3)
  const full = startPartida(lobby(..."abcdefgh"), HOUSE_LIST)
  assert.equal(full.seats.filter((p) => p.bot).length, 0); assert.equal(full.chairs.length, 6)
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
  assert.equal(s.phase, "win"); assert.match(s.champ!, /^bot:/)
  assert.equal(tickPartida(leavePartida(lobby("ana"), "ana"), TIMES.lobby, { rnd: half }).phase, "idle")
})

test("con seis o más sobran dos sillas, y al final queda una sola corona", () => {
  let s = startPartida(lobby(..."abcdefgh"), []); const quedan = [8]
  while (s.phase !== "win") { s = until(s, "stop"); for (const p of alive(s)) if (freeChairs(s).length) s = claimChair(s, p.id, freeChairs(s)[0]!); quedan.push(alive(s).length); for (let i = 0; i < 400 && !["win", "music"].includes(s.phase); i++) s = tickPartida(s, 50, { rnd: half }) }
  assert.deepEqual(quedan, [8, 6, 4, 3, 2, 1])
})

test("la siguiente: se apunta quien mira o quien repite, y al acabar la lista ya está hecha", () => {
  const de = (s: Partida, ...ids: string[]) => ids.reduce((q, id) => nextPartida(q, id, id, true), s)
  let s = until(startPartida(lobby("ana"), HOUSE_LIST), "music")
  assert.equal(nextPartida(lobby("ana"), "beto", "beto", true).next.length, 0)
  s = de(s, "beto", "beto"); assert.deepEqual(s.next.map((p) => p.id), ["beto"])
  assert.deepEqual(parsePartida(JSON.parse(JSON.stringify(s))), s)
  const { next: _, ...vieja } = s; assert.deepEqual(parsePartida(JSON.parse(JSON.stringify(vieja)))!.next, [])
  assert.equal(nextPartida(s, "beto", "beto", false).next.length, 0); assert.equal(leavePartida(s, "beto").next.length, 0)
  // con dos personas ya no hacen falta bots
  let w = until(leavePartida(s, "nadie"), "stop"); w = until(leavePartida(w, "ana"), "win"); w = until(de(w, "ana"), "lobby")
  assert.deepEqual(w.seats.map((p) => p.id), ["beto", "ana"]); assert.equal(w.bots, false); assert.equal(w.ends, TIMES.otra); assert.equal(w.next.length, 0)
  // quien juega con bots y repite, sigue con ellos y casi sin espera
  const solo = until(leavePartida(until(startPartida(lobby("ana"), HOUSE_LIST), "music"), "ana"), "win"), again = de(solo, "ana")
  assert.ok(again.ends - again.t <= 900); const l = until(again, "lobby"); assert.equal(l.bots, true); assert.equal(l.ends, TIMES.otraBots)
  // con la lista llena se pasa a la siguiente
  const llena = lobby(..."abcdefgh"); assert.deepEqual(de(llena, "a", "i").next.map((p) => p.id), ["i"])
})

test("lo que se promete se puede cumplir: Luismi, decorar y quién lleva la sala", () => {
  for (const k of RASTROS) assert.ok(GRACIAS[k]?.dice?.some((d) => d.includes("Luismi")), k)
  // doce objetos distintos: mover el mismo no cuenta, y lo ya hecho con la cuenta antigua se respeta
  let b: Bolsillo = { ...newBolsillo("2026-01-01"), ever: { decorar: 10 } as never }
  for (const id of ["silla", "silla", "silla"]) b = happen(b, { e: "place", id }).b
  assert.equal(b.done.includes("decorar"), false); b = happen(b, { e: "place", id: "mesa" }).b; assert.equal(b.done.includes("decorar"), true)
  const m = (id: string, at: number, nuevo?: boolean): Member => ({ id, name: id, look: [0, 0, 0, 0, 0, 0, 0], at, away: false, ...(nuevo ? { nuevo } : {}) })
  assert.equal(hostOf([m("a", 9), m("b", 1, true)]), "a"); assert.equal(hostOf([m("a", 9, true), m("b", 10, true)]), "a"); assert.equal(hostOf([m("a", 9), m("b", 1)]), "b")
})

test("La Hora DANZ: jueves a las 21:00 de Madrid, en verano y en invierno, y cada semana otro juego", () => {
  const de = (iso: string) => horaDanz(Date.parse(iso)), sale = (iso: string) => new Date(de(iso).empieza).toISOString()
  // en Nochevieja y demás noches de casa no hay cita: pasa a la semana siguiente
  assert.equal(sale("2026-12-28T18:00:00Z"), "2027-01-07T20:00:00.000Z"); assert.equal(sale("2026-12-22T18:00:00Z"), "2027-01-07T20:00:00.000Z"); assert.equal(sale("2027-01-11T18:00:00Z"), "2027-01-14T20:00:00.000Z"); assert.equal(sale("2027-07-05T10:00:00Z"), "2027-07-08T19:00:00.000Z")
  // la semana del cambio de hora
  assert.equal(sale("2027-03-26T12:00:00Z"), "2027-04-01T19:00:00.000Z"); assert.equal(sale("2027-10-30T12:00:00Z"), "2027-11-04T20:00:00.000Z")
  assert.equal(de("2027-01-07T20:10:00Z").ya, true); assert.equal(de("2027-01-07T19:59:00Z").ya, false); assert.equal(de("2027-01-07T19:59:00Z").hoy, true); assert.equal(de("2026-12-31T20:10:00Z").ya, false)
  assert.equal(sale("2027-01-07T20:30:00Z"), "2027-01-14T20:00:00.000Z")
  assert.equal(new Set(Array.from({ length: KINDS.length }, (_, i) => horaDanz(Date.parse("2027-01-11T18:00:00Z") + i * 7 * 864e5).kind)).size, KINDS.length)
  const h = de("2026-12-28T18:00:00Z"), ics = calendarioHora(h, "La Silla", "El Club", "https://ejemplo.test", 0)
  assert.match(ics, /DTSTART:20270107T200000Z\r\nDTEND:20270107T203000Z/); assert.match(ics, /LOCATION:HOTEL DANZ\\, El Club/)
})

test("el corro es un camino cerrado y reparte a la gente sin pisarse", () => {
  RING.forEach((a, i) => { const b = RING[(i + 1) % RING.length]!; assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1); assert.ok(isWalk(GRID, a.x, a.y)); assert.equal(chairAt(a.x, a.y), -1) })
  const s = startPartida(lobby(..."abcdefgh"), [])
  const spots = s.seats.map((p) => ringAt(s, p.id, 1234)!)
  for (let i = 0; i < 8; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(spots[i]!.x - spots[j]!.x, spots[i]!.y - spots[j]!.y) > 1)
})

test("en cada sala se llega andando a todo lo que se puede tocar", () => {
  for (const def of ROOMS) {
    const { grid, portals } = sceneOf(def.id, def.id === "casa" ? firstCasa() : null), { rect } = sceneOf(def.id, firstCasa()).def
    assert.ok(isWalk(grid, def.spawn.x, def.spawn.y), def.id)
    const reach = (t: XY, what: string) => { assert.ok(isWalk(grid, t.x, t.y), `${def.id} ${what} ${t.x},${t.y}`); assert.ok((t.x === def.spawn.x && t.y === def.spawn.y) || findPath(grid, def.spawn, t).length > 0, `${def.id} ${what} ${t.x},${t.y}`) }
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (isWalk(grid, x, y)) { assert.ok(inside(rect, x, y), `${def.id} deja salir por ${x},${y}`); reach({ x, y }, "baldosa") }
    for (const p of portals) reach(p, p.name)
    if (def.id === "casa") continue
    for (const t of [...BARS.flatMap((b) => b.front), ...TAPS.map((q) => ({ x: q.x, y: 61 })), ...CLIENT_SEATS, ...PANELS.map((p) => p.from), ...MACHINES.map((m) => ({ x: m.x, y: 1 })), ...PLACES, PRIZE, ...RIDES.flatMap((q) => [q.ladder, q.exit]), ...CHAIR_TILES]) if (inside(def.rect, t.x, t.y)) reach(t, "sitio")
    for (const k of def.kinds) assert.ok(inside(def.rect, ARENA[k].x, ARENA[k].y) && inside(def.rect, ARENA[k].x + ARENA[k].w - 1, ARENA[k].y + ARENA[k].d - 1), k)
  }
  for (const c of CHAIR_TILES) assert.ok(seatDir(c.x, c.y))
  for (const it of ITEMS) assert.ok(it.x + (it.w ?? 1) <= COLS && it.y + (it.d ?? 1) <= ROWS, it.kind)
  for (const h of HOUSE) assert.ok(roomAt(h.x, h.y), h.name)
})

test("las salas no se tocan y todas están conectadas por puertas, ascensor, barras o tubos", () => {
  for (const a of ROOMS) for (const b of ROOMS) if (a.id < b.id) assert.ok(a.rect.x + a.rect.w <= b.rect.x || b.rect.x + b.rect.w <= a.rect.x || a.rect.y + a.rect.d <= b.rect.y || b.rect.y + b.rect.d <= a.rect.y, `${a.id} pisa ${b.id}`)
  for (const p of PORTALS) {
    assert.equal(roomAt(p.x, p.y)?.id, p.room, p.name)
    if (!p.out) { assert.ok(["ascensor", "metro"].includes(p.way), p.name); continue }
    assert.equal(roomAt(p.out.x, p.out.y)?.id, p.out.room, p.name); assert.ok(isWalk(GRID, p.out.x, p.out.y), p.name)
    // por una puerta se vuelve por la misma puerta
    if (p.way === "puerta" || p.way === "senal") assert.ok(PORTALS.some((q) => q.room === p.out!.room && q.x === p.out!.x && q.y === p.out!.y && q.out?.room === p.room), p.name)
    if (p.out.land === "agua") assert.ok(isWater(p.out.x, p.out.y))
    if (["barra", "trampilla"].includes(p.way)) assert.ok(roomDef(p.out.room).floor! < roomDef(p.room).floor!, `${p.name} baja`)
  }
  for (const a of ROOMS) for (const b of ROOMS) assert.ok(hops(a.id, b.id) <= 5, `${a.id} a ${b.id}`)
  assert.equal(LIFT_STOPS.length, 5); assert.ok(liftIn("casa")); assert.equal(liftIn("playa"), undefined)
  for (const k of KINDS) assert.ok(roomOfKind(k), k)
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
  assert.equal(parseWire({ t: "st", dance: 1, drink: 0 }), null); assert.equal(parseWire({ t: "in", k: "otro", b: true }), null); assert.equal(parseWire({ t: "in", k: "silla" }), null); assert.equal(parseWire({ t: "dep", p: PORTALS.length }), null); assert.deepEqual(parseWire({ t: "arr", p: 0, z: 1 }), { t: "arr", p: 0 }); assert.equal(parseWire({ t: "casa", c: { z: 8, f: 0, w: 0, i: [[0, 7, 0, 0]] } }), null); assert.equal(parseWire({ t: "ride", r: 9 }), null); assert.equal(parseWire({ t: "kick", b: { x: 1, y: 1, vx: 0, vy: 0 } }), null); assert.equal(parseWire({ t: "kick", b: { ...centre(), vx: 99 } }), null); assert.equal(parseWire({ t: "run", on: true, p: 999, v: 0 }), null); assert.equal(parseWire({ t: "run", on: true, p: 9, v: 99 }), null); assert.equal(parseWire({ t: "sit", c: 8 }), null); assert.equal(parseWire({ t: "ph", i: -1 }), null); assert.equal(parseWire({ t: "borrar" }), null)
  const s = startPartida(lobby("ana-1", "beto"), HOUSE_LIST)
  assert.deepEqual(parsePartida(JSON.parse(JSON.stringify(s))), s)
  assert.equal(parsePartida({ ...s, seats: Array(9).fill(s.seats[0]) }), null); assert.equal(parsePartida({ ...s, chairs: [12] }), null); assert.equal(parsePartida({ ...s, phase: "x" }), null)
  assert.equal(parseLook([0, 0, 0, 99, 0, 0, 0]), null)
  for (let i = 0; i < 50; i++) { const look = randomLook(); assert.deepEqual(parseLook(look), look); assert.ok(specOf(look).shirt) }
  const m = { n: "Ana", l: [0, 0, 0, 0, 0, 0, 0], at: 1, v: false }
  for (const id of ["casa:Amanda", "bot:Paco", "cliente:1"]) { assert.equal(parseMember(id, m), null); assert.equal(parseAbroad(id, { n: "Ana", r: "club" }), null) }
  assert.equal(parseAbroad("abc", { n: "Ana", r: "sotano" }), null); assert.deepEqual(parseAbroad("abc", { n: "Ana", r: "club", o: 1, k: "x" }), { id: "abc", name: "Ana", room: "club", open: false, kind: null }); assert.equal(parseMember("abc", { ...m, n: "" }), null); assert.equal(parseMember("abc", m)?.name, "Ana"); assert.equal(parseWire({ t: "say", m: "hola" }), null)
})

test("manda quien lleva más tiempo mirando la sala, y el freno corta las ráfagas", () => {
  const m = (id: string, at: number, away = false): Member => ({ id, at, away, name: id, look: [0, 0, 0, 0, 0, 0, 0] })
  assert.equal(hostOf([m("b", 2), m("a", 1)]), "a"); assert.equal(hostOf([m("b", 2), m("a", 1, true)]), "b"); assert.equal(hostOf([m("b", 1), m("a", 1)]), "a"); assert.equal(hostOf([]), null)
  const t = new Throttle(3, 1)
  assert.deepEqual([0, 1, 2, 3].map(() => t.ok("x", 0)), [true, true, true, false]); assert.equal(t.ok("y", 0), true); assert.equal(t.ok("x", 1100), true)
})

const danger = (kind: Kind) => startPartida(["ana", "beto"].reduce((s, id) => joinPartida(s, id, id), openPartida(createPartida(), kind, 1234, true)), HOUSE_LIST)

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

test("si ya está todo el mundo a salvo no se espera al reloj", () => {
  let s = until(danger("tiburon"), "stop"); const good = safeTiles(s)[0]!, m = { rnd: half, tile: () => good }
  for (let i = 0; i < 6; i++) s = tickPartida(s, 100, { ...m, quieto: () => true }); assert.equal(s.phase, "stop")
  assert.equal(tickPartida(tickPartida(s, 150, { ...m, quieto: () => false }), 50, { ...m, quieto: () => false }).phase, "stop")
  s = tickPartida(s, 150, { ...m, quieto: () => true }); assert.equal(s.phase, "out"); assert.equal(alive(s).length, 4)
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
  for (const side of [0, 1] as const) { const c = shootAt(centre(), side); let hit = null; for (let i = 0; i < 300 && hit === null; i++) hit = rollBall(c, 0.02); assert.equal(hit, side) }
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

test("sin bots hacen falta dos personas; con ellos basta una y no se mezclan", () => {
  const open = (bots: boolean, ...ids: string[]) => ids.reduce((s, id) => joinPartida(s, id, id), openPartida(createPartida(), "futbol", 1, bots))
  assert.equal(canStart(open(false, "ana")), false); assert.equal(startPartida(open(false, "ana"), HOUSE_LIST).phase, "idle")
  const two = startPartida(open(false, "ana", "beto"), HOUSE_LIST); assert.equal(two.phase, "ready"); assert.equal(two.seats.some((p) => p.bot), false)
  assert.equal(startPartida(open(true, "ana"), HOUSE_LIST).seats.filter((p) => p.bot).length, 3)
  assert.equal(leavePartida(open(true, "ana"), "ana").phase, "idle")
})

test("fútbol: dos equipos, cinco goles o el tiempo, y gana el equipo entero", () => {
  const match = () => until(startPartida(["a", "b", "c", "d"].map((c) => `p-${c}`).reduce((s, id) => joinPartida(s, id, id), openPartida(createPartida(), "futbol", 1)), []), "music")
  let s = match()
  assert.deepEqual(s.seats.map((p) => teamOf(s, p.id)), [0, 1, 0, 1]); assert.equal(s.ends, MATCH_TIME)
  for (let i = 0; i < GOALS; i++) { assert.equal(s.phase, "music"); s = goalFor(s, 1) }
  assert.equal(s.phase, "win"); assert.deepEqual(s.seats.map((p) => wonBy(s, p.id)), [false, true, false, true]); assert.equal(goalFor(s, 0), s)
  assert.deepEqual(parsePartida(JSON.parse(JSON.stringify(s))), s)
  const draw = until(match(), "win"); assert.equal(draw.champ, null); assert.ok(draw.seats.every((p) => !wonBy(draw, p.id)))
  const short = until(goalFor(match(), 0), "win"); assert.equal(teamOf(short, short.champ!), 0)
  const gone = tickPartida(leavePartida(leavePartida(match(), "p-a"), "p-c"), 50, { rnd: half }); assert.equal(gone.phase, "win"); assert.equal(teamOf(gone, gone.champ!), 1)
})

test("la habitación: nada se pisa, nada tapa la puerta y viaja sin perder nada", () => {
  const first = firstCasa(); assert.deepEqual(parseCasa(JSON.parse(JSON.stringify(packCasa(first)))), first)
  const c: Casa = { size: 8, floor: 0, wall: 0, items: [{ o: objIndex("cama"), x: 5, y: 0, r: 0 }, { o: objIndex("puf-verde"), x: 3, y: 5, r: 0 }, { o: objIndex("lampara"), x: 4, y: 0, r: 0 }, { o: objIndex("ventana"), x: 2, y: -1, r: 0 }] }
  const sofa = objIndex("sofa"), rug = objIndex("alfombra"), pic = objIndex("cartel-rojo")
  assert.deepEqual(parseCasa(JSON.parse(JSON.stringify(packCasa(c)))), c)
  assert.equal(new Set(CATALOG.map((o) => o.id)).size, CATALOG.length)
  for (const t of DOOR_AT) { assert.equal(fits(c, { o: sofa, x: t.x, y: t.y, r: 0 }), false); assert.equal(fits(c, { o: rug, x: t.x, y: t.y, r: 0 }), true) }
  assert.equal(fits(c, { o: sofa, x: 6, y: 6, r: 0 }), false); assert.equal(fits(c, { o: sofa, x: 7, y: 5, r: 1 }), true)
  assert.equal(fits(c, { o: objIndex("puf-rosa"), x: 5, y: 0, r: 0 }), false); assert.equal(fits(c, c.items[0]!, 0), true)
  assert.equal(fits(c, { o: pic, x: -1, y: 3, r: 0 }), false); assert.equal(fits(c, { o: pic, x: -1, y: 5, r: 0 }), true); assert.equal(fits(c, { o: pic, x: 2, y: 2, r: 0 }), false); assert.equal(fits(c, { o: pic, x: 2, y: -1, r: 0 }), false)
  const both: Casa = { ...c, items: [...c.items, { o: rug, x: 3, y: 4, r: 0 }] }
  assert.equal(objAt(both, 3, 5), 1); assert.equal(objAt(both, 4, 5), 4); assert.equal(objAt(both, 0, 7), -1); assert.equal(objAt(both, 3, -1), 3)
  for (const bad of [null, {}, { ...packCasa(c), z: 9 }, { ...packCasa(c), f: 99 }, { ...packCasa(c), i: Array(MAX_ITEMS + 1).fill([0, 0, 0, 0]) }, { ...packCasa(c), i: [[999, 0, 0, 0]] }, { ...packCasa(c), i: [[1, 0.5, 0, 0]] }]) assert.equal(parseCasa(bad), null)
})

test("el bolsillo: comprar, colocar, guardar y ampliar cuadran al céntimo", () => {
  const day = "2026-12-27"
  let b: Bolsillo = newBolsillo(day)
  const sofa = objIndex("sofa")
  assert.equal(b.coins, START)
  b = buy(b, sofa)!; assert.equal(b.coins, START - 60); assert.equal(b.inv.sofa, 1)
  assert.equal(buy(b, objIndex("fuente")), null); assert.equal(buy({ ...b, coins: 1e6 }, objIndex("patito")), null)
  const inside_ = put(b, { o: sofa, x: 2, y: 7, r: 0 })!; assert.equal(inside_.inv.sofa, undefined); assert.equal(put(inside_, { o: sofa, x: 2, y: 6, r: 0 }), null)
  assert.deepEqual(store(inside_, inside_.casa.items.length - 1), b)
  assert.equal(grow(b), null); const big = grow({ ...b, coins: 200 })!; assert.equal(big.coins, 20); assert.equal(big.casa.size, SIZES[1]); assert.equal(grow({ ...big, coins: 1e6, casa: { ...big.casa, size: 12 } }), null)
  const blue = buyStyle(b, "papers", 3)!; assert.equal(blue.coins, b.coins - 30); assert.equal(buyStyle(blue, "papers", 3)!.coins, blue.coins)
  const deal = dealOf(day); assert.equal(priceOf(b, deal, true), Math.ceil(CATALOG[deal]!.price / 2)); assert.equal(priceOf(b, deal, false), CATALOG[deal]!.price)
  const box = new Map<string, string>(), ls = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) }
  saveBolsillo(ls, b); assert.deepEqual(loadBolsillo(ls), b)
  assert.equal(parseBolsillo({ ...b, coins: -1 }), null); assert.equal(parseBolsillo("x"), null)
})

test("desafíos: pagan una vez, dan su objeto y los bots no son una mina", () => {
  const day = "2026-12-27", list = todays(day)
  assert.equal(new Set(list.map((c) => c.id)).size, 3); assert.deepEqual(todays(day), list)
  assert.equal(new Set(Array.from({ length: 40 }, (_, i) => todays(`2027-01-${i}`)).flat().map((c) => c.id)).size, DAILY.length)
  for (const c of FOREVER) if (c.prize) assert.ok(CATALOG[objIndex(c.prize)]!.won, c.id)
  for (const o of CATALOG) if (o.won) assert.ok([...FOREVER.map((c) => c.prize), ...PREMIOS.map((p) => p.id), "seta"].includes(o.id), o.id)
  let b = newBolsillo(day)
  const run = (e: Event) => { const r = happen(b, e); b = r.b; return r.news }
  for (const r of PUBLIC_ROOMS) run({ e: "room", id: r.id })
  assert.equal(b.inv.hoguera, 1); assert.equal(b.done.filter((d) => d === "salas").length, 1)
  for (const r of PUBLIC_ROOMS) assert.deepEqual(run({ e: "room", id: r.id }), [])
  run({ e: "game", kind: "pato", won: true, bots: true }); assert.equal(b.inv.patito, 1)
  for (let i = 0; i < 30; i++) run({ e: "game", kind: "pato", won: false, bots: true })
  const flat = b.coins; run({ e: "game", kind: "pato", won: false, bots: true }); assert.equal(b.coins, flat); assert.ok(b.bots > BOT_PAID)
  run({ e: "game", kind: "pato", won: false, bots: false }); assert.ok(b.coins >= flat + 30)
  const next = newDay(b, "2026-12-28"); assert.equal(next.gift, GIFT); assert.equal(next.b.coins, b.coins + GIFT); assert.equal(next.b.bots, 0); assert.equal(newDay(next.b, "2026-12-28").gift, 0)
})

test("a partir del sexto turno se cobra la mitad, y atrasar el reloj no regala nada", () => {
  let b = newBolsillo("2026-12-27")
  const turno = (n: number) => { const r = happen(b, { e: "job", pay: 24, job: "discos", n }); b = r.b; return r.news }
  for (let i = 0; i < TURNOS; i++) assert.ok(turno(12).includes("+24 fichas"))
  assert.ok(turno(15).some((t) => t.startsWith("+12 fichas"))); assert.equal(b.marcas.discos, 15); assert.equal(b.turnos, TURNOS + 1)
  assert.equal(parseBolsillo(JSON.parse(JSON.stringify(wire(b))))!.marcas.discos, 15)
  assert.deepEqual(newDay(b, "2026-12-26"), { b, gift: 0 }); assert.equal(newDay(b, "2026-12-28").b.turnos, 0)
  // ahorrar para algo se apunta, y al comprarlo se borra
  b = quiero({ ...b, coins: 5_000 }, "coche"); assert.equal(b.meta, "coche"); assert.equal(buy(b, objIndex("coche"))!.meta, null); assert.equal(quiero(b, "coche").meta, null)
})

test("la llave de la 207: cada nota está en un objeto que existe en su sala, y al final hay premio una vez", () => {
  for (const n of NOTAS_207) assert.ok(thingsOf(sceneOf(n.room).items, roomDef(n.room).deco, roomDef(n.room).rect).some((t) => t.kind === n.kind), n.kind)
  let b = newBolsillo()
  NOTAS_207.forEach((_, n) => { for (let k = 0; k < 2; k++) b = happen(b, { e: "pista", n }).b })
  assert.ok(b.done.includes("llave")); assert.equal(b.inv.casillero, 1); const c = b.coins
  assert.equal(happen(b, { e: "pista", n: 0 }).b.coins, c)
  for (const k of RASTROS) assert.ok(GRACIAS[k], k)
})

test("los turnos se pueden acabar y pagan por lo hecho", () => {
  let s = startShift("botones", "vestibulo", half)
  for (let i = 0; i < BAGS; i++) { assert.ok(s.to && s.to !== "vestibulo" && s.left >= 39); s = serveOne(s, s.to!, half) }
  assert.equal(s.left, 0); assert.ok(s.pay > 30)
  let c = startShift("limpieza", "feria"); for (let i = 0; i < LITTER; i++) c = serveOne(c, "feria"); assert.equal(c.left, 0); assert.equal(c.pay, LITTER + 8)
  let w = startShift("camarero", "cafeteria"); w = serveOne(w, "cafeteria"); assert.equal(w.pay, 3); assert.ok(w.left > 0)
})

test("el cine proyecta lo mismo para toda la sala, con descanso entre cortos", () => {
  const seen = new Set<string>(), total = FILMS.reduce((n, f) => n + f.time + BREAK, 0)
  for (let t = 0; t < total; t += 0.5) { const s = showing(t * 1000); seen.add(s.film.title); assert.ok(s.t >= -BREAK && s.t <= s.film.time); if (s.t < 0) assert.equal(subtitle(t * 1000), "") }
  assert.equal(seen.size, FILMS.length); assert.equal(showing(total * 1000).film, FILMS[0]); assert.notEqual(showing(total * 1000).id, showing(0).id)
})

test("todo lo que hay en el hotel hace algo, y nada se sale de su sala", () => {
  for (const r of ROOMS) {
    const items = ITEMS.filter((it) => inside(r.rect, it.x, it.y)), things = thingsOf(items, r.deco, r.rect)
    assert.ok(things.length <= THINGS, r.id)
    if (r.id !== "casa") assert.ok(things.length >= 18, `${r.id}: ${things.length}`)
    for (const it of items) {
      assert.ok(GRACIAS[it.kind] || OFICIO.has(it.kind), it.kind)
      assert.ok(it.x + (it.w ?? 1) <= r.rect.x + r.rect.w && it.y + (it.d ?? 1) <= r.rect.y + r.rect.d, `${r.id} ${it.kind}`)
    }
    for (const d of r.deco) { assert.ok(GRACIAS[d.kind], d.kind); assert.ok(d.along >= 0 && d.along + largoDe(d) <= (d.side === "left" ? r.rect.d : r.rect.w), `${r.id} ${d.kind}`) }
  }
  for (const o of CATALOG) assert.ok(GRACIAS[o.kind], o.id)
  for (const [kind, gr] of Object.entries(GRACIAS)) for (let n = 0; n < (gr.estados ?? 12); n++) { const says = frase(kind, gr, n); assert.ok(says === null || says.length > 0, kind) }
})

test("Bau cambia de escondite cada día, y las pruebas de puntería dan de cero a diez", () => {
  for (const r of PUBLIC_ROOMS) {
    const kinds = thingsOf(ITEMS.filter((it) => inside(r.rect, it.x, it.y)), r.deco, r.rect).map((t) => t.kind), at = escondite("2026-12-27", r.id, kinds)
    assert.equal(escondite("2026-12-27", r.id, kinds), at)
    if (at >= 0) assert.ok(GRACIAS[kinds[at]!]!.cabe)
  }
  assert.equal(escondite("2026-12-27", "club", ["mesa"]), -1); assert.ok(DICE_BAU.length)
  assert.equal(punteria(0.5), 10); assert.equal(punteria(0), 0); assert.equal(punteria(1), 0)
  for (let n = 0; n <= 10; n++) assert.ok(veredicto("martillo", n))
})

test("los objetos usados viajan comprobados", () => {
  assert.deepEqual(parseWire({ t: "obj", i: 3, n: 1 }), { t: "obj", i: 3, n: 1 })
  for (const bad of [{ i: -1, n: 0 }, { i: THINGS, n: 0 }, { i: 1, n: TOPE }, { i: 1.5, n: 0 }, { i: "1", n: 0 }, { i: 1 }]) assert.equal(parseWire({ t: "obj", ...bad }), null)
  assert.ok(NOTAS <= TOPE)
})

test("probar objetos paga una sola vez por tipo, y quien ya jugaba recibe su regalo una vez", () => {
  const day = "2026-12-27", b = newBolsillo(day), one = happen(b, { e: "find", id: "sofa" }).b
  assert.ok(one.coins >= b.coins + 2); assert.deepEqual(happen(one, { e: "find", id: "sofa" }).b, one)
  const { vistos, caja, ...before } = b, old = parseBolsillo({ ...before, casa: packCasa(b.casa) })!; assert.deepEqual(vistos, []); assert.equal(caja, 1)
  assert.ok(old); const got = openCaja(old); assert.ok(got.news); assert.equal(got.b.inv.gata, 1); assert.equal(openCaja(got.b).news, null); assert.equal(openCaja(b).news, null)
})

test("todo lo que se juega de cerca tiene su dibujo y cada sonido se toca donde se ve", () => {
  for (const [kind, gr] of Object.entries(GRACIAS)) { if (gr.abre === "notas") assert.ok(INSTRUMENTOS[kind], kind); if (gr.abre === "pulso") assert.ok(PRUEBAS[kind], kind) }
  for (const [kind, it] of Object.entries(INSTRUMENTOS)) {
    assert.equal(it.at.length, NOTAS)
    it.at.forEach(([x, y], n) => { const got = it.hit(x, y); assert.ok(kind === "bombo" ? got >= 0 : got === n, `${kind} ${n}: ${got}`) })
    assert.equal(it.hit(-40, -40), -1)
  }
  for (const p of Object.values(PRUEBAS)) assert.ok(p.golpe < DURACION)
})

test("el metro para en los cinco sitios del barrio y se llega andando desde el vestíbulo", () => {
  assert.deepEqual(METRO_STOPS.map((p) => p.room), ["calle", "discos", "bolera", "nave", "mercadillo"])
  assert.equal(hops("vestibulo", "calle"), 1); assert.equal(hops("vestibulo", "nave"), 2)
})

test("los bolos: misma bola, mismo resultado; hay plenos, hay canal y lo caído no vuelve", () => {
  assert.deepEqual(tirar({ x: 0.1, a: 0.05 }, TODOS), tirar({ x: 0.1, a: 0.05 }, TODOS))
  assert.ok(alCanal({ x: 0, a: 1 })); assert.equal(tirar({ x: 0, a: 1 }, TODOS).caen, 0)
  let plenos = 0, peor = 10
  for (let i = -30; i <= 30; i++) { const r = tirar({ x: 0, a: i / 100 }, TODOS); if (r.caen === 10) plenos++; peor = Math.min(peor, r.caen); assert.equal(r.caen + enPie(r.queda), 10) }
  assert.ok(plenos >= 3 && plenos <= 25, `${plenos} de 61`); assert.ok(peor >= 3)
  const primera = tirar({ x: 0, a: 0.3 }, TODOS), segunda = tirar({ x: 0, a: -0.3 }, primera.queda)
  assert.equal(segunda.queda & ~primera.queda, 0)
})

test("partida de bolos: dos bolas por turno, pleno 15, semipleno 13, y nadie tira de más", () => {
  let s = startPartida(["ana", "beto"].reduce((q, id) => joinPartida(q, id, id), openPartida(createPartida(), "bolos", 1)), [])
  const hasta = (phase: string) => { for (let i = 0; i < 900 && s.phase !== phase; i++) s = tickPartida(s, 50, { rnd: () => 0.5 }) }
  hasta("music")
  s = tiroBolos(s, "ana", 10); assert.equal(s.chairs[0], 15); assert.equal(s.seats[0]!.chair, HECHO); assert.equal(tiroBolos(s, "ana", 5), s)
  s = tiroBolos(s, "beto", 6); assert.equal(tiroBolos(s, "beto", 5), s); s = tiroBolos(s, "beto", 4); assert.equal(s.chairs[1], 13)
  for (let r = 2; r <= BOLOS.rondas; r++) { hasta("out"); hasta("music"); assert.equal(s.round, r); s = tiroBolos(s, "beto", 10); s = tiroBolos(s, "ana", 10) }
  hasta("win"); assert.equal(s.champ, "ana")
  assert.ok(parsePartida(JSON.parse(JSON.stringify(s))))
})

test("los trabajos del barrio se pueden cumplir siempre y pagan cada encargo", () => {
  let k = 0; const rnd = () => (k = (k * 16807 + 11) % 2147483647) / 2147483647
  for (let i = 0; i < 400; i++) {
    const c = cubetaDe(rnd); assert.equal(new Set(c.lista.map((p) => `${p.tinta}${p.motivo}`)).size, 6); assert.ok(c.buena >= 0)
    const t = tratoDe(rnd); assert.ok(t.tope > t.costo + 3 && t.sale < t.costo)
  }
  assert.ok(averia(20).ms < averia(0).ms && averia(99).caen < 10 && largoLuces(99) <= 7)
  // un lienzo que no pinta nada: solo interesan las reglas
  const c = new Proxy({}, { get: (_, p) => (p === "createLinearGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true }) as unknown as CanvasRenderingContext2D
  const serie = () => { let i = 0; return () => [0.05, 0.3, 0.6, 0.9][i++ % 4]! }
  for (const job of ["discos", "luces", "bolera", "puesto"] as Job[]) {
    assert.ok(JOBS[job].mano)
    const g = FAENAS[job]!(serie()), base = performance.now(); let done = 0
    for (let t = 0; t < 14_000 && !done; t += 50) {
      const now = base + t; g.pinta(c, now)
      if (job === "luces") { if (g.grito === "¡Ahora tú!") for (const n of [0, 1]) g.toca(g.botones()[n]!.x, 41, now) }
      else if (job === "bolera") for (const b of g.botones()) g.toca(b.x, b.y, now)
      else if (job === "puesto") { if (t > 5_000) g.toca(156, 108, now) }
      else { const b = g.botones()[Math.floor(t / 400) % 6]!; g.toca(b.x, b.y, now) }
      done += g.cobra()
    }
    assert.equal(done, 1, job)
    assert.equal(serveOne(startShift(job, JOBS[job].where[0]!), JOBS[job].where[0]!).pay, JOBS[job].paga)
  }
})

test("la portería: qué gente hay, a qué ritmo se manda y con qué partida se empieza", () => {
  assert.deepEqual(parseCenso(null), NADIE)
  const c = parseCenso({ total: 3, load: 5, rooms: { club: 2, sotano: 9, casa: 1 }, list: [{ i: "abc", n: "Ana", r: "casa", o: true, k: null }, { i: "bot:x", n: "X", r: "club" }, 7] })
  assert.deepEqual(c, { total: 3, load: 5, rooms: { club: 2, casa: 1 }, list: [{ id: "abc", name: "Ana", room: "casa", open: true, kind: null }] })
  assert.deepEqual(parseSeat({ state: "in", room: 2 }), { state: "in", room: 2 }); assert.deepEqual(parseSeat({ state: "in", room: 99 }), { state: "offline" }); assert.deepEqual(parseSeat({ state: "shut" }), { state: "shut" })
  // con poca gente, al momento; con el hotel lleno, los toques se agrupan y nunca pasan de dos segundos y medio
  assert.equal(paceOf(4), 300); assert.equal(paceOf(100), 1200); assert.equal(paceOf(1200), 2500)
})

test("la cuenta manda, salvo lo que este dispositivo no había subido; lo jugado sin cuenta no se pierde", () => {
  const look = [0, 0, 0, 0, 0, 0, 0] as [number, number, number, number, number, number, number]
  const f = (coins: number, done: string[] = []): Ficha => ({ b: { ...newBolsillo("2026-01-01"), coins, done }, name: "Ana", look, wins: 1 })
  assert.deepEqual(parseFicha(JSON.parse(JSON.stringify(packFicha(f(77, ["pato"]))))), f(77, ["pato"])); assert.equal(parseFicha({ b: {} }), null)
  const nueva = elige({ rev: 0, ficha: null }, null, f(300)); assert.equal(nueva.copia.b.coins, 300); assert.ok(nueva.sube && nueva.gasta && nueva.copia.dirty)
  assert.equal(elige({ rev: 0, ficha: null }, { ...f(9), rev: 0, dirty: false }, f(300)).copia.b.coins, 9)
  const otro = elige({ rev: 4, ficha: f(50) }, { ...f(9), rev: 3, dirty: true }, f(300, ["pato"])); assert.equal(otro.copia.b.coins, 50)
  // lo jugado aquí sin conexión no se tira: se pregunta con cuál seguir
  assert.deepEqual(otro.otra, f(9)); assert.equal(elige({ rev: 4, ficha: f(9) }, { ...f(9), rev: 3, dirty: true }, f(300)).otra, null); assert.equal(elige({ rev: 4, ficha: f(50) }, { ...f(9), rev: 3, dirty: false }, f(300)).otra, null)
  assert.equal(elige({ rev: 4, ficha: f(50) }, { ...f(9), rev: 4, dirty: true }, f(300)).copia.b.coins, 9)
  assert.equal(elige({ rev: 4, ficha: f(50) }, null, f(300, ["pato"])).otra?.b.coins, 300); assert.equal(elige({ rev: 4, ficha: f(50) }, null, f(150)).otra, null)
})

test("un mueble que esta versión no conoce no borra la partida ni se pierde", () => {
  const b = { ...newBolsillo("2026-01-01"), coins: 670 }, guardada = JSON.parse(JSON.stringify(packFicha({ b, name: "Ana", look: null, wins: 0 })))
  guardada.b.casa.i.push([9999, 3, 3, 0]); guardada.b.inv["mueble-del-futuro"] = 2
  const f = parseFicha(guardada)!
  assert.equal(f.b.coins, 670); assert.deepEqual(f.b.casa, b.casa); assert.deepEqual(JSON.parse(JSON.stringify(packFicha(f))), guardada)
  // uno conocido que ya no cabe vuelve al armario
  const torcida = JSON.parse(JSON.stringify(packFicha({ b, name: "Ana", look: null, wins: 0 }))), [o] = torcida.b.casa.i[0]
  torcida.b.casa.i.push([o, -5, -5, 0])
  const g = parseFicha(torcida)!, id = CATALOG[o]!.id
  assert.equal(g.b.inv[id], (b.inv[id] ?? 0) + 1); assert.equal(g.b.casa.items.length, b.casa.items.length)
})

test("una respuesta perdida al guardar no devuelve a una versión vieja", async () => {
  const box = new Map<string, string>()
  Object.assign(globalThis, { window: globalThis, localStorage: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) } })
  const server = { rev: 1, data: null as unknown }
  let pierde = true, viejo = 0
  const client = { rpc: (_: string, { p_data, p_rev }: { p_data: object; p_rev: number }) => ({ abortSignal: async () => {
    if (p_rev !== server.rev) return { data: { state: "old", rev: server.rev, data: server.data }, error: null }
    server.rev++; server.data = Object.fromEntries(Object.entries(JSON.parse(JSON.stringify(p_data))).reverse())
    if (pierde) { pierde = false; throw new Error("sin red") }
    return { data: { state: "saved", rev: server.rev }, error: null }
  } }) }
  const f = (coins: number): Ficha => ({ b: { ...newBolsillo("2026-01-01"), coins }, name: "Ana", look: null, wins: 0 })
  const caja = new Guardado(client as never, "u", { ...f(150), rev: 1, dirty: false })
  caja.onOld = () => { viejo++ }
  caja.put(f(200)); await caja.flush()
  caja.put(f(260)); await caja.flush()
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(viejo, 0); assert.equal(caja.ficha.b.coins, 260); assert.equal(parseFicha(server.data)!.b.coins, 260)
})

test("el desafío de probar objetos se puede cumplir con los ya conocidos, sin volver a cobrar", () => {
  const day = Array.from({ length: 60 }, (_, i) => `2026-03-${i}`).find((d) => todays(d).some((c) => c.id === "d-curioso"))!
  const ids = Object.keys(GRACIAS).slice(0, 6); let b: Bolsillo = { ...newBolsillo(day), vistos: ids, done: FOREVER.map((c) => c.id) }
  for (const id of ids) b = happen(b, { e: "find", id }).b
  assert.equal(b.coins, 150 + 15); assert.equal(b.vistos.length, 6)
})

test("el servidor acepta todas las salas y todos los juegos", async () => {
  const sql = await readFile(new URL("../supabase/migrations/20261228090000_danz_hotel_live.sql", import.meta.url), "utf8")
  // el mismo patrón que valida danz_private.hotel_pulse
  assert.ok(sql.includes("'^([a-z]{3,16}|casa-[0-9a-f]{12})$'")); assert.ok(sql.includes("'hotel-danz:7:'")); assert.ok(sql.includes(`and s.room = g) < ${ROOM_MAX} order`))
  for (const id of [...PUBLIC_ROOMS.map((r) => r.id), ...KINDS]) assert.match(id, /^[a-z]{3,16}$/)
})
