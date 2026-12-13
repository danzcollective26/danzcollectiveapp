import { test } from "node:test"
import assert from "node:assert/strict"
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
