import { test } from "node:test"
import assert from "node:assert/strict"
import { IDLE_CONFIG } from "../src/arcade/idle/idle-config.ts"
import { createInitialState, settle, type IdleState } from "../src/arcade/idle/idle-engine.ts"
import { claimLogro, createMeta, kitchenBoost, logroViews, packBonus, parseMeta, progressDaily, ratWarnMs, salaTip } from "../src/arcade/idle/studio/meta.ts"

const good = { stationId: "music", tier: 1 as const, name: "USB" }
const withStation = (state: IdleState, id: string, level: number): IdleState => ({
  ...state,
  stations: { ...state.stations, [id]: { ...state.stations[id]!, unlocked: true, level } },
})

test("la Cocina sube las ventas un 4 % por nivel", () => {
  assert.equal(kitchenBoost(0), 0)
  assert.equal(Math.round(kitchenBoost(8) * 100), 32)
  const base = { ...createInitialState(), goods: [good, good, good, good] }
  const meta = createMeta(0)
  const goods = base.goods
  const plain = packBonus(goods, withStation(base, "music", 10), meta)
  const fed = packBonus(goods, withStation(withStation(base, "music", 10), "cocina", 8), meta)
  assert.ok(fed > plain)
})

test("la Sala da propina solo si está abierta y crece con el nivel", () => {
  const meta = createMeta(0)
  const state = createInitialState()
  assert.equal(salaTip(state, meta), 0)
  const one = salaTip(withStation(state, "sala", 1), meta)
  const five = salaTip(withStation(state, "sala", 5), meta)
  assert.ok(one > 0 && five > one)
})

test("la Seguridad da más tiempo para tocar la rata", () => {
  const state = createInitialState()
  assert.equal(ratWarnMs(state), 9_000)
  assert.equal(ratWarnMs(withStation(state, "seguridad", 4)), 15_000)
})

test("el Repartidor empaqueta solo desde Envíos Nv 25", () => {
  const base = { ...createInitialState(), goods: [good, good, good, good, good] }
  const low = settle(withStation(base, "envios", 24), IDLE_CONFIG, 1_000)
  assert.equal((low.state.operatorJobs ?? []).length, 0)
  const ready = withStation(base, "envios", 25)
  const started = settle(ready, IDLE_CONFIG, 1_000)
  const job = (started.state.operatorJobs ?? []).find((j) => j.stationId === "envios")
  assert.ok(job, "arranca una caja")
  const done = settle(started.state, IDLE_CONFIG, 1_000 + job!.durationMs + 1)
  assert.ok(done.state.currency > ready.currency)
  assert.equal(done.shipped?.length, 4)
  assert.equal(done.state.goods.length < 5, true)
})

test("los logros se cobran una vez y cuentan para siempre", () => {
  let meta = createMeta(0)
  const state = createInitialState()
  for (let i = 0; i < 10; i++) meta = progressDaily(meta, "make")
  assert.equal(meta.stats.make, 10)
  const view = logroViews(meta, state).find((l) => l.logro.id === "make-10")!
  assert.ok(view.done && !view.claimed)
  const first = claimLogro(meta, state, "make-10")
  assert.ok(first.reward > 0)
  const again = claimLogro(first.meta, state, "make-10")
  assert.equal(again.reward, 0)
  const back = parseMeta(JSON.parse(JSON.stringify(first.meta)), 0)
  assert.deepEqual(back.logros, ["make-10"])
  assert.equal(back.stats.make, 10)
})

test("los premios de logros crecen con la partida y nunca bajan del mínimo", () => {
  const meta = { ...createMeta(0), stats: { ...createMeta(0).stats, make: 20 } }
  const early = logroViews(meta, createInitialState()).find((v) => v.logro.id === "make-10")!
  assert.equal(early.reward, Math.max(early.logro.reward, early.reward))
  const late = logroViews(meta, withStation(createInitialState(), "music", 40)).find((v) => v.logro.id === "make-10")!
  assert.ok(late.reward > early.reward)
  assert.equal(claimLogro(meta, withStation(createInitialState(), "music", 40), "make-10").reward, late.reward)
})
