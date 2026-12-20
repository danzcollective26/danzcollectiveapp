import { test } from "node:test"
import assert from "node:assert/strict"
import { IDLE_CONFIG } from "../src/arcade/idle/idle-config.ts"
import { createInitialState, recomputeUnlocks } from "../src/arcade/idle/idle-engine.ts"
import { createMeta, saleMultiplier, stationRate } from "../src/arcade/idle/studio/meta.ts"

test("cada nivel de un puesto que fabrica sube lo que da al minuto", () => {
  const state = createInitialState(IDLE_CONFIG)
  const meta = createMeta(0)
  for (let lv = 1; lv < 60; lv++) {
    assert.ok(saleMultiplier(lv + 1) > saleMultiplier(lv), `ventas Nv ${lv}`)
    assert.ok(stationRate(state, meta, "music", lv + 1) > stationRate(state, meta, "music", lv), `ritmo Nv ${lv}`)
  }
})

test("un puesto nuevo nace al 40 % del mejor puesto que ya tienes", () => {
  const base = createInitialState(IDLE_CONFIG)
  const state = { ...base, stations: { ...base.stations, music: { ...base.stations.music!, level: 25 } } }
  const opened = recomputeUnlocks(state)
  assert.equal(opened.stations.fashion?.unlocked, true)
  assert.equal(opened.stations.fashion?.level, 10)
  // uno que ya estaba abierto no cambia
  assert.equal(recomputeUnlocks(opened).stations.fashion?.level, 10)
})
