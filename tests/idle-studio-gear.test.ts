import { test } from "node:test"
import assert from "node:assert/strict"
import { buyGear, createInitialState, gearCost } from "../src/arcade/idle/idle-engine.ts"
import { IDLE_CONFIG } from "../src/arcade/idle/idle-config.ts"
import { SECURITY_GEAR } from "../src/arcade/idle/security-gear.ts"

test("el equipo de Mono sube de precio con el estudio y se cobra a ese precio", () => {
  const fresh = createInitialState(IDLE_CONFIG)
  const vest = SECURITY_GEAR.find((item) => item.id === "vest")!
  assert.equal(gearCost(fresh, vest), vest.cost)
  const late = { ...fresh, currency: 1e9, stations: { ...fresh.stations, music: { ...fresh.stations.music!, level: 40 }, seguridad: { ...fresh.stations.seguridad!, unlocked: true, level: 1 } } }
  const cost = gearCost(late, vest)
  assert.ok(cost > vest.cost * 20, String(cost))
  const after = buyGear(late, "vest")
  assert.equal(after.error, null)
  assert.equal(late.currency - after.state.currency, cost)
})
