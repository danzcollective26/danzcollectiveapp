import assert from "node:assert/strict"
import { test } from "node:test"
import { apunta, BOTS, CARACTER, sortea, type Rival } from "../src/arcade/hotel/bots.ts"
import { GUIA, GUIA_FICHAS, GUIADO, happen, newBolsillo, parseBolsillo, pasoGuia, retoHecho, sinGuia, wire, type Bolsillo } from "../src/arcade/hotel/bolsillo.ts"
import { CATALOG, objIndex } from "../src/arcade/hotel/casa.ts"
import { KINDS } from "../src/arcade/hotel/partida.ts"
import { dice, mejora, PREMIOS, resumen, RETO_FICHAS, retoDe } from "../src/arcade/hotel/retos.ts"

const dia = (n: number) => new Date(Date.parse("2027-01-01T00:00:00Z") + n * 864e5).toISOString().slice(0, 10)

test("the daily challenge is the same for everyone and goes through the nine games", () => {
  assert.deepEqual(retoDe("2027-01-01").text, retoDe("2027-01-01").text)
  const vistos = new Set<string>()
  for (let d = 0; d < 36; d++) {
    const r = retoDe(dia(d)); vistos.add(`${r.kind}${r.text}`)
    assert.ok(r.kind !== retoDe(dia(d + 1)).kind, "two days in a row ask for the same game")
    // siempre se puede: con una partida redonda se cumple, y jugando a otra cosa no
    assert.ok(r.ok({ kind: r.kind, won: true, limpio: true, marca: r.kind === "karts" ? 240 : 50 }))
    assert.ok(!r.ok({ kind: KINDS[(KINDS.indexOf(r.kind) + 1) % 9]!, won: true, limpio: true, marca: 50 }))
    assert.ok(!r.ok({ kind: r.kind, won: false }))
  }
  assert.equal(vistos.size, 18)
})

test("marks: shorter is better in races, higher in the rest", () => {
  assert.ok(mejora("karts", 260, 274)); assert.ok(!mejora("karts", 280, 274)); assert.ok(mejora("bolos", 30, 20)); assert.ok(!mejora("bolos", 0, undefined))
  assert.equal(dice("karts", 274), "27,4 s"); assert.equal(dice("futbol", 1), "1 gol")
  assert.equal(resumen({ kind: "karts", won: true, marca: 274 }, 269), "Tu carrera: 27,4 s. Tu mejor: 26,9 s.")
  assert.match(resumen({ kind: "karts", won: true, marca: 260 }, 269), /Tu mejor marca/)
})

test("one stamp a day, and stamps turn into objects without ever expiring", () => {
  let b: Bolsillo = { ...newBolsillo(dia(0)), guia: GUIADO }
  for (let n = 1; n <= 30; n++) {
    const day = dia(n * 3), r = retoDe(day) // viniendo un día de cada tres también se llega
    b = { ...b, day, daily: {}, claimed: [] }
    const e = { e: "game", kind: r.kind, won: true, bots: true, limpio: true, marca: r.kind === "karts" ? 240 : 50 } as const
    const antes = b.coins; b = happen(b, e).b
    assert.equal(b.sellos.length, n); assert.ok(retoHecho(b)); assert.ok(b.coins >= antes + RETO_FICHAS)
    assert.equal(happen(b, e).b.sellos.length, n, "the same day stamps twice")
    for (const p of PREMIOS) assert.equal(b.inv[p.id] ?? 0, n >= p.sellos ? 1 : 0)
  }
  assert.deepEqual(parseBolsillo(JSON.parse(JSON.stringify(wire(b))))!.sellos, b.sellos)
  for (const p of PREMIOS) assert.ok(CATALOG[objIndex(p.id)]!.won, "a prize is for sale")
})

test("bots press after three wins in a row and ease off after two losses", () => {
  let r: Rival = [0, 0]
  for (let i = 0; i < 2; i++) r = apunta(r, true)
  assert.equal(r[0], 0); r = apunta(r, true); assert.equal(r[0], 1)
  r = apunta(r, false); assert.equal(r[0], 1); r = apunta(r, false); assert.equal(r[0], 0)
  for (let i = 0; i < 20; i++) r = apunta(r, true)
  assert.equal(r[0], 2)
  for (let i = 0; i < 20; i++) r = apunta(r, false)
  assert.equal(r[0], 0)
  assert.equal(BOTS.length, Object.keys(CARACTER).length)
  const falta = new Set(Array.from({ length: 60 }, (_, s) => sortea(s * 7919).at(-1)!.id))
  assert.equal(falta.size, 4, "the same bot always stays out")
  assert.deepEqual(sortea(42), sortea(42))
})

test("only games with bots move the level of the bots", () => {
  let b = newBolsillo(dia(0))
  for (let i = 0; i < 3; i++) b = happen(b, { e: "game", kind: "bolos", won: true, bots: false, marca: 10 }).b
  assert.equal(b.rivales.bolos, undefined)
  for (let i = 0; i < 3; i++) b = happen(b, { e: "game", kind: "bolos", won: true, bots: true, marca: 10 }).b
  assert.deepEqual(b.rivales.bolos, [1, 0]); assert.equal(b.mejores.bolos, 10)
})

test("the first day: four steps in any order, skippable, and never for old pockets", () => {
  let b = newBolsillo(dia(0))
  assert.equal(pasoGuia(b), 0)
  b = happen(b, { e: "place", id: "planta" }).b; assert.equal(pasoGuia(b), 0)
  b = happen(b, { e: "game", kind: "silla", won: false, bots: true }).b; assert.equal(GUIA[pasoGuia(b)]!.id, "trabaja")
  b = happen(b, { e: "buy" }).b
  const turno = { e: "job", job: "discos", pay: 8, n: 4 } as const
  const antes = b.coins; b = happen(b, turno).b
  assert.equal(b.guia, GUIADO); assert.equal(b.inv.seta, 1); assert.ok(b.coins >= antes + GUIA_FICHAS)
  assert.equal(pasoGuia(sinGuia(newBolsillo(dia(0)))), -1)
  const { guia: _, ...viejo } = wire(newBolsillo(dia(0)))
  assert.equal(parseBolsillo(viejo)!.guia, GUIADO)
  assert.equal(parseBolsillo(JSON.parse(JSON.stringify(wire(newBolsillo(dia(0))))))!.guia, 0)
})
