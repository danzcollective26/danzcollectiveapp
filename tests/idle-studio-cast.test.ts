import { test } from "node:test"
import assert from "node:assert/strict"
import { specForName } from "../src/arcade/idle/studio/avatar.ts"
import { DECO_ITEMS } from "../src/arcade/idle/studio/deco.ts"
import { seatAt, ZONES, zoneById } from "../src/arcade/idle/studio/layout.ts"
import { CREW } from "../src/arcade/idle/crew.ts"

test("el reparto del estudio es Amanda y Taro, sin Bhanba", () => {
  const hosts = ZONES.flatMap((zone) => (zone.hosts ?? []).map((host) => host.name))
  for (const name of ["Amanda", "Taro"]) assert.ok(hosts.includes(name), name)
  for (const name of ["Vero", "Lux", "Pepe", "Bhanba"]) assert.ok(!hosts.includes(name), name)
  const quips = Object.values(CREW).flat().map((mate) => mate.name)
  for (const name of ["Amanda", "Taro"]) assert.ok(quips.includes(name), name)
  assert.ok(!quips.includes("Bhanba"))
})

test("Taro se dibuja como perro; Amanda como persona", () => {
  assert.equal(specForName("Taro").dog, "taro")
  assert.equal(specForName("Amanda").dog, undefined)
})

test("Taro se sienta en el sofá", () => {
  const sala = zoneById("sala")!
  const taro = sala.hosts!.find((host) => host.name === "Taro")!
  assert.equal(seatAt(sala.x + taro.spot.x, sala.y + taro.spot.y), true)
})

test("la Yepo Bag y el bañador Yepo están en la tienda de adornos como merch real", () => {
  for (const id of ["yepo-bag", "yepo-short"]) {
    const item = DECO_ITEMS.find((entry) => entry.id === id)
    assert.ok(item?.merch, id)
  }
})

test("los logros nuevos cuentan mimos a los perros y piezas de merch puestas", async () => {
  const { LOGROS, createMeta, parseMeta } = await import("../src/arcade/idle/studio/meta.ts")
  const meta = { ...createMeta(0), stats: { ...createMeta(0).stats, pet: 4 }, deco: { "sala:0": "yepo-bag", "music:0": "tee-tc", "music:1": "plant" } }
  const state = { stations: {} } as never
  assert.equal(LOGROS.find((l) => l.id === "pet-10")!.value(meta, state), 4)
  assert.equal(LOGROS.find((l) => l.id === "merch-3")!.value(meta, state), 2)
  const back = parseMeta(JSON.parse(JSON.stringify(meta)), 0)
  assert.equal(back.stats.pet, 4)
})
