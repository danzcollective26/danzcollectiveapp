import { test } from "node:test"
import assert from "node:assert/strict"
import { IDLE_CONFIG } from "../src/arcade/idle/idle-config.ts"
import { createInitialState } from "../src/arcade/idle/idle-engine.ts"
import { studioGoal, nextDoor } from "../src/arcade/idle/studio/goal.ts"

const good = { stationId: "music", tier: 1, name: "USB" }

test("al empezar el objetivo es grabar en Música", () => {
  const goal = studioGoal(createInitialState())
  assert.equal(goal.zoneId, "music")
  assert.match(goal.title, /primer USB/)
})

test("con cuatro en el estante toca cobrar en Envíos", () => {
  const state = { ...createInitialState(), goods: [good, good, good, good] }
  assert.equal(studioGoal(state).zoneId, "envios")
})

test("con Loops para mejorar, apunta al puesto que abre la siguiente puerta", () => {
  const state = { ...createInitialState(), currency: 500 }
  const door = nextDoor(state)
  assert.ok(door)
  const goal = studioGoal(state)
  assert.equal(goal.zoneId, door.host.id)
  assert.match(goal.detail, new RegExp(door.station.name))
})

test("un puesto roto va primero", () => {
  const state = { ...createInitialState(), currency: 500, smashed: ["music"] }
  assert.match(studioGoal(state).title, /Arregla/)
})

test("el estante lleno manda a Envíos", () => {
  const state = { ...createInitialState(), goods: Array.from({ length: 30 }, () => good) }
  assert.equal(studioGoal(state).zoneId, "envios")
})

test("con Música Nv 60 el objetivo es la gira y antes se apunta a ella", () => {
  const base = createInitialState()
  const all = Object.fromEntries(IDLE_CONFIG.stations.map((st) => [st.id, { ...base.stations[st.id]!, unlocked: st.playable, level: 40, jobsCompleted: 3 }]))
  const late = { ...base, currency: 0, stations: all }
  const before = studioGoal(late)
  assert.equal(before.kind, "grow")
  assert.equal(before.need, 60)
  const ready = { ...late, stations: { ...all, music: { ...all.music!, level: 60 } } }
  assert.equal(studioGoal(ready).kind, "tour")
})
