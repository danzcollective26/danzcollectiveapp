import { test } from "node:test"
import assert from "node:assert/strict"
import { createInitialState } from "../src/arcade/idle/idle-engine.ts"
import {
  allPieces, claimTask, collect, createMeta, dailyTasks, freshDaily, offlineEarnings, packBonus, parseMeta, saleMultiplier,
  progressDaily, raidDelay, stationMultiplier, tourMultiplier,
} from "../src/arcade/idle/studio/meta.ts"

test("los hitos 10, 25 y 50 duplican las ventas", () => {
  assert.equal(stationMultiplier(9), 1)
  assert.equal(stationMultiplier(10), 2)
  assert.equal(stationMultiplier(25), 4)
  assert.equal(stationMultiplier(60), 8)
})

test("fuera se gana algo y con tope de horas", () => {
  const state = createInitialState()
  const meta = { ...createMeta(0), lastSeen: 0 }
  const hour = offlineEarnings(state, meta, 3_600_000)
  assert.ok(hour.loops > 0)
  const week = offlineEarnings(state, meta, 7 * 24 * 3_600_000)
  assert.ok(week.capped)
  assert.ok(week.loops < hour.loops * 5)
  assert.equal(offlineEarnings(state, meta, 30_000).loops, 0)
})

test("vender en Envíos suma el ×2, el +2 % por nivel y la gira", () => {
  const state = createInitialState()
  state.stations.music!.level = 10
  const goods = [{ stationId: "music", tier: 1 as const, name: "USB" }]
  // USB vale 5: ×2 del hito 10 y +18 % por los 9 niveles → 11,8, es decir 7 de extra
  assert.equal(saleMultiplier(10), 2 * 1.18)
  assert.equal(packBonus(goods, state, createMeta(0)), 7)
  assert.equal(packBonus(goods, state, { ...createMeta(0), tours: 2 }), 13)
  assert.equal(tourMultiplier(2), 1.5)
})

test("tareas del día: tres, se avanzan y se cobran una vez", () => {
  const state = createInitialState()
  let meta = freshDaily(createMeta(0), state, Date.UTC(2026, 11, 13, 12))
  assert.equal(meta.daily.tasks.length, 3)
  const task = meta.daily.tasks[0]!
  for (let i = 0; i < task.target; i++) meta = progressDaily(meta, task.kind)
  const first = claimTask(meta, task.id)
  assert.ok(first.reward > 0)
  assert.equal(claimTask(first.meta, task.id).reward, 0)
  assert.deepEqual(dailyTasks("2026-12-13", state).map((t) => t.id), dailyTasks("2026-12-13", state).map((t) => t.id))
})

test("la colección no repite y lista piezas de cada puesto", () => {
  const pieces = allPieces()
  assert.ok(pieces.length >= 10)
  let meta = collect(createMeta(0), "USB")
  meta = collect(meta, "USB")
  assert.equal(meta.collection.length, 1)
})

test("un guardado roto vuelve a valores seguros", () => {
  const meta = parseMeta({ tours: -3, wall: "x", collection: [1, "USB"], daily: { tasks: [{}] } }, 5)
  assert.equal(meta.tours, 0)
  assert.equal(meta.wall, 0)
  assert.deepEqual(meta.collection, ["USB"])
  assert.equal(meta.daily.tasks.length, 0)
})

test("la rata tarda más al principio", () => {
  const state = createInitialState()
  assert.ok(raidDelay(state, 0) >= 150_000)
  state.stations.music!.level = 20
  assert.ok(raidDelay(state, 1) <= 90_000)
})

test("la hora guardada de hoy se respeta al cargar", () => {
  const now = Date.UTC(2026, 11, 13)
  assert.equal(parseMeta({ lastSeen: now - 1000 }, now).lastSeen, now - 1000)
})

test("la primera partida guiada: grabar, cobrar, mejorar, abrir Moda y luego desaparece", async () => {
  const { guideStep, createMeta } = await import("../src/arcade/idle/studio/meta.ts")
  const { createInitialState } = await import("../src/arcade/idle/idle-engine.ts")
  const meta = createMeta(0)
  const fresh = createInitialState()
  assert.equal(guideStep(fresh, meta, "music")?.step, 1)
  const four = { ...fresh, goods: Array.from({ length: 4 }, () => ({ stationId: "music", tier: 1 as const, name: "USB" })) }
  assert.equal(guideStep(four, meta, "music")?.target, "goal")
  assert.equal(guideStep(four, meta, "envios")?.target, "work")
  const paid = { ...fresh, currency: 20, stations: { ...fresh.stations, envios: { ...fresh.stations.envios!, jobsCompleted: 1 } } }
  assert.equal(guideStep(paid, meta, "music")?.target, "buy")
  assert.equal(guideStep(paid, meta, "envios")?.target, "goal")
  const grown = { ...paid, stations: { ...paid.stations, music: { ...paid.stations.music!, level: 2 } } }
  assert.equal(guideStep(grown, meta, "music")?.step, 4)
  const moda = { ...grown, stations: { ...grown.stations, music: { ...grown.stations.music!, level: 6 }, fashion: { ...grown.stations.fashion!, unlocked: true, level: 3 } } }
  assert.equal(guideStep(moda, meta, "music"), null)
  assert.equal(guideStep(fresh, { ...meta, guided: true }, "music"), null)
})

test("pedido del día: se acepta, cuenta lo enviado del puesto y caduca", async () => {
  const { acceptAsk, claimAsk, createMeta, dailyAsk, freshAsk, parseMeta, progressAsk, ASK_MINUTES } = await import("../src/arcade/idle/studio/meta.ts")
  const { createInitialState } = await import("../src/arcade/idle/idle-engine.ts")
  const state = createInitialState()
  const t0 = new Date(2026, 11, 16, 10).getTime()
  const day = "2026-12-16"
  const ask = dailyAsk(day, state)!
  assert.ok(ask, "con Música abierta siempre hay pedido")
  assert.equal(ask.stationId, "music")
  assert.equal(ask.state, "offer")
  let m = freshAsk(createMeta(t0), state, t0)
  assert.deepEqual(m.ask, ask)
  m = acceptAsk(m, t0)
  assert.equal(m.ask!.state, "active")
  assert.equal(m.ask!.until, t0 + ASK_MINUTES * 60_000)
  const good = (stationId: string) => ({ stationId, tier: 1 as const, name: "x" })
  m = progressAsk(m, [good("fashion"), good("music")], t0 + 1000)
  assert.equal(m.ask!.done, 1)
  assert.equal(claimAsk(m).reward, 0, "no se cobra a medias")
  m = progressAsk(m, Array.from({ length: 40 }, () => good("music")), t0 + 2000)
  assert.equal(m.ask!.state, "done")
  const paid = claimAsk(m)
  assert.equal(paid.reward, ask.reward)
  assert.equal(paid.meta.ask!.state, "claimed")
  // se guarda y se lee
  assert.deepEqual(parseMeta(JSON.parse(JSON.stringify(paid.meta)), 0).ask, paid.meta.ask)
  // caduca si pasa el plazo
  let late = acceptAsk(freshAsk(createMeta(t0), state, t0), t0)
  late = freshAsk(late, state, t0 + (ASK_MINUTES + 1) * 60_000)
  assert.equal(late.ask!.state, "failed")
  // al día siguiente hay otro
  assert.equal(freshAsk(late, state, t0 + 24 * 3600_000).ask!.state, "offer")
})

test("recuerdos de gira: uno por local y por hito, sin repetir", async () => {
  const { allSouvenirs, createMeta, earnSouvenir, parseMeta } = await import("../src/arcade/idle/studio/meta.ts")
  assert.equal(allSouvenirs().length, 12)
  let m = createMeta(0)
  const a = earnSouvenir(m, 10)
  assert.equal(a.souvenir!.id, "estudio:0")
  m = a.meta
  assert.equal(earnSouvenir(m, 10).souvenir, null, "no se repite")
  assert.equal(earnSouvenir(m, 11).souvenir, null, "solo en los hitos")
  m = { ...m, tours: 1 }
  assert.equal(earnSouvenir(m, 50).souvenir!.id, "ibiza:2")
  assert.deepEqual(parseMeta({ souvenirs: ["estudio:0", "mal", "estudio:0"] }, 0).souvenirs, ["estudio:0"])
})
