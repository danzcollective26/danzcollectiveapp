import { test } from "node:test"
import assert from "node:assert/strict"
import { blockDeco, DECO_ITEMS, decoItem, decoSpots } from "../src/arcade/idle/studio/deco.ts"
import { buildGrid, COLS, ROWS, SPAWN_TILE, ZONES, zoneAt } from "../src/arcade/idle/studio/layout.ts"
import { createMeta, parseMeta } from "../src/arcade/idle/studio/meta.ts"

function reach(walk: Uint8Array): number {
  const seen = new Uint8Array(COLS * ROWS)
  const queue = [SPAWN_TILE.y * COLS + SPAWN_TILE.x]
  seen[queue[0]!] = 1
  let n = 0
  while (queue.length) {
    const k = queue.pop()!
    n++
    const x = k % COLS, y = Math.floor(k / COLS)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx!, ny = y + dy!
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
      const nk = ny * COLS + nx
      if (!seen[nk] && walk[nk]) { seen[nk] = 1; queue.push(nk) }
    }
  }
  return n
}

const full = () => Object.fromEntries(ZONES.map((z) => [z.id, 999]))

test("cada sala tiene dos rincones de adorno propios", () => {
  const spots = decoSpots()
  assert.equal(spots.length, ZONES.length * 2)
  assert.equal(new Set(spots.map((s) => s.id)).size, spots.length)
  for (const spot of spots) assert.equal(zoneAt(spot.x, spot.y)?.id, spot.zoneId)
})

test("con todo decorado nadie se queda sin camino", () => {
  const walk = buildGrid(full())
  const before = reach(walk)
  const placed = Object.fromEntries(decoSpots().map((s) => [s.id, "plant"]))
  blockDeco(walk, placed)
  assert.equal(reach(walk), before - decoSpots().length)
})

test("los adornos guardados sobreviven a la recarga y se filtra basura", () => {
  const meta = { ...createMeta(0), deco: { "music:0": "gold", "sala:1": "plant" } }
  const back = parseMeta(JSON.parse(JSON.stringify(meta)), 0)
  assert.deepEqual(back.deco, meta.deco)
  const dirty = parseMeta({ ...meta, deco: { "../x": "gold", "music:0": 5, "sala:1": "plant" } }, 0)
  assert.deepEqual(dirty.deco, { "sala:1": "plant" })
  assert.equal(decoItem("nada"), null)
  assert.ok(DECO_ITEMS.every((item, i) => i === 0 || item.cost >= DECO_ITEMS[i - 1]!.cost))
})
