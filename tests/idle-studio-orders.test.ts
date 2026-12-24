import { test } from "node:test"
import assert from "node:assert/strict"
import { IDLE_CONFIG } from "../src/arcade/idle/idle-config.ts"
import { createInitialState, settle, startJob, type IdleState } from "../src/arcade/idle/idle-engine.ts"
import { currentOrder, shipToOrder } from "../src/arcade/idle/orders.ts"
import { parseIdleState } from "../src/arcade/idle/idle-storage.ts"

const usb = { stationId: "music", tier: 1 as const, name: "USB" }
const tee = { stationId: "fashion", tier: 1 as const, name: "Tee" }

test("el encargo cuenta piezas del puesto aunque lleguen en cajas distintas", () => {
  const stations = createInitialState().stations
  let step = shipToOrder(stations, [], 0, 0, [usb, usb, tee, tee])
  assert.equal(step.have, 2)
  assert.equal(step.filled, null)
  step = shipToOrder(stations, [], 0, step.have, [usb, usb, usb, tee])
  assert.equal(step.filled?.id, "maqueta")
  assert.equal(step.have, 0)
})

test("el encargo muestra lo que hace ahora el puesto, no el producto de Nv 1", () => {
  const base = createInitialState().stations
  const stations = { ...base, music: { ...base.music!, level: 40 } }
  const order = currentOrder(stations, [])!
  assert.equal(order.stationId, "music")
  assert.notEqual(order.product, "USB")
  assert.ok(order.reward > 12)
})

test("sin encargos de historia a la vista llegan rondas que se repiten", () => {
  const base = createInitialState().stations
  const stations = { ...base, fashion: { ...base.fashion!, unlocked: true, level: 5 } }
  const first = currentOrder(stations, ["maqueta", "club"], 0)!
  assert.equal(first.id, "ronda-0")
  const later = currentOrder(stations, ["maqueta", "club"], 7)!
  assert.ok(later.count > first.count)
})

test("Envíos cobra el encargo al completarlo y lo guarda", () => {
  let state: IdleState = { ...createInitialState(), goods: [usb, usb, usb, usb] }
  state = { ...state, stations: { ...state.stations, envios: { ...state.stations.envios!, level: 1 } } }
  const started = startJob(state, IDLE_CONFIG, "envios", 0)
  const done = settle(started.state, IDLE_CONFIG, started.state.activeJob!.durationMs + 1)
  assert.deepEqual(done.filledOrders, ["maqueta"])
  assert.deepEqual(done.state.ordersDone, ["maqueta"])
  const back = parseIdleState(JSON.parse(JSON.stringify({ ...done.state, orderHave: 3, orderRound: 2 })))
  assert.equal(back?.orderHave, 3)
  assert.equal(back?.orderRound, 2)
})
