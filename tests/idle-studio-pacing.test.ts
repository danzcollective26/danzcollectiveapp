import { test } from "node:test"
import assert from "node:assert/strict"
import { simulate } from "../scripts/sim-idle-studio.ts"

test("el ritmo de Idle Studio: puertas rápidas al principio y gira hacia la hora y media", () => {
  const { marks } = simulate(300)
  assert.ok((marks["abre Moda"] ?? Infinity) <= 12, `Moda abre a los ${marks["abre Moda"]} min`)
  assert.ok((marks["abre Sello"] ?? Infinity) <= 35, `Sello abre a los ${marks["abre Sello"]} min`)
  const tour = marks["GIRA"] ?? Infinity
  assert.ok(tour >= 60 && tour <= 180, `la primera gira llega a los ${tour} min`)
})
