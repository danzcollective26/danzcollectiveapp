import { test } from "node:test"
import assert from "node:assert/strict"
import { fmt, ICONS, noteFrom, PAL, secs } from "../src/arcade/idle/studio/ui-data.ts"

test("los números se leen de un vistazo", () => {
  assert.equal(fmt(0), "0")
  assert.equal(fmt(3712), "3.712")
  assert.equal(fmt(12_450), "12,4K")
  assert.equal(fmt(250_000), "250K")
  assert.equal(fmt(1_234_567), "1,2M")
  assert.equal(secs(4200), "4,2 s")
})

test("los iconos pixel son rejillas regulares y usan colores conocidos", () => {
  for (const [name, rows] of Object.entries(ICONS)) {
    assert.ok(rows.length >= 9, name)
    for (const row of rows) {
      assert.equal(row.length, rows[0]!.length, `${name}: ${row}`)
      for (const ch of row) assert.ok(ch === "." || ch in PAL, `${name}: ${ch}`)
    }
  }
})

test("los avisos del motor salen cortos y con tipo", () => {
  assert.deepEqual(noteFrom("No hay producto para empaquetar."), { kind: "bad", icon: "box", title: "Estante vacío", sub: "Fabrica algo y vuelve aquí" })
  assert.equal(noteFrom("Se abre cuando Los Primos llegue al nivel 8.").sub, "Se abre con Los Primos Nv 8")
  assert.equal(noteFrom("El estante está lleno. Cobra en Envíos.").kind, "bad")
  assert.equal(noteFrom("Algo nuevo.").title, "Algo nuevo")
})
