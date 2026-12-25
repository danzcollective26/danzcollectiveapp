import { test } from "node:test"
import assert from "node:assert/strict"
import { buildGrid, findPath, isWalk, SPAWN_TILE, DOOR_TILE, ZONES, nextFurni } from "../src/arcade/idle/studio/layout.ts"
import { IDLE_CONFIG } from "../src/arcade/idle/idle-config.ts"

const all = (level: number) => Object.fromEntries(ZONES.map((zone) => [zone.id, level]))

test("cada puesto del juego tiene su espacio en la nave", () => {
  for (const station of IDLE_CONFIG.stations) assert.ok(ZONES.some((zone) => zone.id === station.id), station.id)
})

test("los muebles caben dentro de su espacio", () => {
  for (const zone of ZONES) {
    for (const item of zone.furni) {
      assert.ok(item.x >= 0 && item.y >= 0, `${zone.id} ${item.kind}`)
      assert.ok(item.x + (item.w ?? 1) <= zone.w && item.y + (item.d ?? 1) <= zone.d, `${zone.id} ${item.kind}`)
    }
  }
})

for (const level of [1, 5, 30, 60]) {
  test(`al nivel ${level} se llega a todos los puestos desde la entrada`, () => {
    const grid = buildGrid(all(level))
    assert.ok(isWalk(grid, SPAWN_TILE.x, SPAWN_TILE.y))
    assert.ok(isWalk(grid, DOOR_TILE.x, DOOR_TILE.y))
    for (const zone of ZONES) {
      const spot = { x: zone.x + zone.work.x, y: zone.y + zone.work.y }
      assert.ok(isWalk(grid, spot.x, spot.y), `${zone.id} puesto pisable`)
      const path = findPath(grid, SPAWN_TILE, spot)
      assert.deepEqual(path.at(-1), spot, `${zone.id} alcanzable`)
    }
  })
}

test("al empezar solo están abiertos Música y Envíos y se llega a los dos", () => {
  const grid = buildGrid({ music: 1, envios: 1 })
  for (const id of ["music", "envios"]) {
    const zone = ZONES.find((item) => item.id === id)!
    const spot = { x: zone.x + zone.work.x, y: zone.y + zone.work.y }
    assert.deepEqual(findPath(grid, SPAWN_TILE, spot).at(-1), spot)
  }
  const sala = ZONES.find((item) => item.id === "sala")!
  assert.equal(isWalk(grid, sala.x + 1, sala.y + 1), false)
})

test("subir de nivel anuncia el siguiente mueble", () => {
  const music = ZONES.find((zone) => zone.id === "music")
  assert.equal(nextFurni(music, 1)?.label, "la lámpara")
  assert.equal(nextFurni(music, 60), null)
})
