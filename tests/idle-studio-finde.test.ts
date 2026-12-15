import { test } from "node:test"
import assert from "node:assert/strict"
import { createMeta, findeBoost, findeExtra, isFinde, markVisit, parseMeta, streakDays, weekId } from "../src/arcade/idle/studio/meta.ts"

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

test("la racha semanal cuenta los días laborables y sube el Finde", () => {
  // lunes 7 a domingo 13 de diciembre de 2026
  assert.equal(weekId(at(7, 10)), "2026-12-07")
  assert.equal(weekId(at(13, 23)), "2026-12-07")
  let m = createMeta(0)
  m = markVisit(m, at(7, 9))
  m = markVisit(m, at(7, 20)) // mismo día: no suma
  m = markVisit(m, at(9, 12))
  m = markVisit(m, at(12, 12)) // sábado: no suma
  assert.equal(streakDays(m, at(12, 12)), 2)
  assert.equal(findeBoost(m, at(12, 12)), 0.7)
  assert.equal(findeExtra(100, at(12, 12), m), 70)
  for (const d of [8, 10, 11]) m = markVisit(m, at(d, 9))
  assert.equal(findeBoost(m, at(13, 9)), 1)
  // la semana siguiente empieza de cero
  assert.equal(streakDays(m, at(14, 9)), 0)
  assert.equal(markVisit(m, at(14, 9)).week.days.length, 1)
  // se guarda y se lee
  assert.deepEqual(parseMeta(JSON.parse(JSON.stringify(m)), 0).week, m.week)
  assert.deepEqual(parseMeta({ week: { id: "x", days: ["2026-12-07"] } }, 0).week, { id: "", days: [] })
})
