import { test } from "node:test"
import assert from "node:assert/strict"
import { findeExtra, isFinde } from "../src/arcade/idle/studio/meta.ts"

// 2026-12-11 es viernes
const at = (day: number, hour: number) => new Date(2026, 11, day, hour, 0, 0)

test("el Finde DANZ va del viernes a las 18:00 al domingo por la noche", () => {
  assert.equal(isFinde(at(10, 22)), false) // jueves
  assert.equal(isFinde(at(11, 17)), false) // viernes por la tarde
  assert.equal(isFinde(at(11, 18)), true)
  assert.equal(isFinde(at(12, 3)), true) // sábado
  assert.equal(isFinde(at(13, 23)), true) // domingo
  assert.equal(isFinde(at(14, 0)), false) // lunes
})

test("en Finde se cobra un 50 % más y entre semana nada", () => {
  assert.equal(findeExtra(100, at(12, 12)), 50)
  assert.equal(findeExtra(100, at(14, 12)), 0)
})
