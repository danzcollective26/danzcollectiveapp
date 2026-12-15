import { test } from "node:test"
import assert from "node:assert/strict"
import { specForName } from "../src/arcade/idle/studio/avatar.ts"
import { DECO_ITEMS } from "../src/arcade/idle/studio/deco.ts"
import { seatAt, ZONES, zoneById } from "../src/arcade/idle/studio/layout.ts"
import { CREW } from "../src/arcade/idle/crew.ts"

test("el reparto del estudio es Amanda, Taro y Bamba", () => {
  const hosts = ZONES.flatMap((zone) => (zone.hosts ?? []).map((host) => host.name))
  for (const name of ["Amanda", "Taro", "Bamba"]) assert.ok(hosts.includes(name), name)
  for (const name of ["Vero", "Lux", "Pepe"]) assert.ok(!hosts.includes(name), name)
  const quips = Object.values(CREW).flat().map((mate) => mate.name)
  for (const name of ["Amanda", "Taro", "Bamba"]) assert.ok(quips.includes(name), name)
})

test("Taro y Bamba se dibujan como perros; Amanda como persona", () => {
  assert.equal(specForName("Taro").dog, "taro")
  assert.equal(specForName("Bamba").dog, "bamba")
  assert.equal(specForName("Amanda").dog, undefined)
})

test("Bamba se sienta en el suelo de la cocina y Taro en el sofá", () => {
  const cocina = zoneById("cocina")!
  const bamba = cocina.hosts!.find((host) => host.name === "Bamba")!
  assert.equal(seatAt(cocina.x + bamba.spot.x, cocina.y + bamba.spot.y), false)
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
