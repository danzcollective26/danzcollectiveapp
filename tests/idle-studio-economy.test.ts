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

test("8 h fuera valen al menos 25 minutos de juego en cualquier punto de la gira", async () => {
  const { simulate } = await import("../scripts/sim-idle-studio.ts")
  const { offlineRate, offlineCapHours } = await import("../src/arcade/idle/studio/meta.ts")
  const { PRODUCERS, unlockedOperators } = await import("../src/arcade/idle/products.ts")
  const meta = createMeta(0)
  const checks: number[] = []
  simulate(300, {
    onMinute: (s, minute) => {
      if (minute % 10) return
      const crew = new Set(unlockedOperators(s.stations).map((op) => op.stationId))
      let best = 0
      let crewSum = 0
      for (const id of PRODUCERS) {
        const p = s.stations[id]
        if (!p?.unlocked) continue
        const r = stationRate(s, meta, id, p.level)
        best = Math.max(best, r)
        if (crew.has(id)) crewSum += r
      }
      const awayLoops = offlineRate(s, meta) * Math.min(8, offlineCapHours(s)) * 60
      checks.push(awayLoops / (best + crewSum))
    },
  })
  assert.ok(checks.length > 3)
  for (const minutes of checks) assert.ok(minutes >= 25, `8 h fuera = ${minutes.toFixed(1)} min de juego`)
})

test("cada local cambia una regla y las giras siguen un ritmo razonable", async () => {
  const { simulate } = await import("../scripts/sim-idle-studio.ts")
  const { venueRule, ratReward, salaTip } = await import("../src/arcade/idle/studio/meta.ts")
  assert.equal(venueRule(1).pack, 1.5)
  assert.equal(venueRule(1).kitchen, false)
  const state = createInitialState(IDLE_CONFIG)
  assert.equal(ratReward(state, 2), ratReward(state, 0) * 5)
  const sala = { ...state, stations: { ...state.stations, sala: { ...state.stations.sala!, unlocked: true, level: 2 } } }
  assert.ok(salaTip(sala, { ...createMeta(0), tours: 3 }) > salaTip(sala, { ...createMeta(0), tours: 2 }) * 2)
  const first = simulate(300).marks.GIRA ?? Infinity
  const second = simulate(300, { tours: 1 }).marks.GIRA ?? Infinity
  const fourth = simulate(300, { tours: 3 }).marks.GIRA ?? Infinity
  assert.ok(first >= 60 && first <= 85, `gira 1: ${first} min`)
  assert.ok(second >= 45 && second <= 60, `gira 2: ${second} min`)
  assert.ok(fourth >= 25, `gira 4: ${fourth} min`)
  const run = simulate(300)
  assert.ok(run.longestGap <= 5, "ningún hueco de más de 5 min sin nada nuevo")
  assert.ok((run.marks["abre Moda"] ?? Infinity) <= 5, `Moda abre a los ${run.marks["abre Moda"]} min`)
})

test("ruta de giras: 4 locales sellados y 12 recuerdos dan la pared de oro", async () => {
  const { tourRoute, allSouvenirs } = await import("../src/arcade/idle/studio/meta.ts")
  const meta = createMeta(0)
  assert.equal(tourRoute(meta).stops.filter((s) => s.stamped).length, 1)
  assert.equal(tourRoute(meta).done, false)
  const all = { ...meta, tours: 3, souvenirs: allSouvenirs().map((s) => s.id) }
  assert.equal(tourRoute(all).done, true)
  assert.equal(tourRoute({ ...all, tours: 2 }).done, false)
})
