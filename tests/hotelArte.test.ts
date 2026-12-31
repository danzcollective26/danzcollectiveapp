import assert from "node:assert/strict"
import test from "node:test"
import { readFileSync } from "node:fs"
import { blocks, largoDe, LETRAS } from "../src/arcade/hotel/letras.ts"
import { COREO, pasoDe } from "../src/arcade/hotel/pasos.ts"
import { PUBLICO } from "../src/arcade/hotel/estadio.ts"
import { roomDef, ROOMS } from "../src/arcade/hotel/salas.ts"
import { BAILES, DEFAULT_LOOK, packLook, parseLook, parseMember, randomLook, specOf, type Look } from "../src/arcade/hotel/wire.ts"

const dibujo = (s: string) => { const c: string[] = []; blocks(s, (u, v) => c.push(`${u.toFixed(2)},${v.toFixed(2)}`)); return c.sort().join(" ") }

test("cada letra de los rótulos es distinta y cabe en su hueco", () => {
  assert.equal(new Set(LETRAS.map(dibujo)).size, LETRAS.length)
  for (const l of LETRAS) blocks(l, (u, v) => { assert.ok(u >= 0 && u < 3.34, l); assert.ok(v >= 0 && v < 5, l) })
  assert.ok(largoDe("DANZ") < 16)
  // todo lo que se escribe en una pared, una fachada o el suelo tiene su letra
  const textos = ROOMS.flatMap((r) => r.neon.map((n) => n.text))
  for (const f of ["room", "calle"]) for (const m of readFileSync(new URL(`../src/arcade/hotel/${f}.ts`, import.meta.url), "utf8").matchAll(/(?:write|rotulo)\("([^"]+)"/g)) textos.push(m[1]!)
  assert.ok(textos.length > 15)
  for (const t of textos) for (const ch of t) assert.ok(ch === " " || LETRAS.includes(ch), `${t}: ${ch}`)
})

test("los tres bailes duran ocho tiempos y no se parecen", () => {
  assert.equal(COREO.length, BAILES.length)
  for (const c of COREO) assert.equal(c.length, 8)
  assert.equal(new Set(COREO.map((c) => JSON.stringify(c))).size, 3)
  assert.equal(pasoDe(0, 9), COREO[0]![1]); assert.equal(pasoDe(9, -1), COREO[0]![7]); assert.equal(pasoDe(2, 5, true), pasoDe(2, 0, true))
})

test("la ropa nueva viaja sin romper a quien no ha actualizado", () => {
  // lo guardado antes sigue valiendo, con las prendas de siempre
  assert.deepEqual(parseLook([2, 1, 2, 3, 1, 2, 1]), [2, 1, 2, 3, 1, 2, 1, 0, 0, 0])
  for (const mal of [[1, 0, 0, 0, 0, 0, 0, 0], [1, 0, 7, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 4, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]) assert.equal(parseLook(mal), null)
  for (let i = 0; i < 80; i++) {
    const look = randomLook(), m = JSON.parse(JSON.stringify({ n: "Ana", ...packLook(look), at: 1, v: false })) as { l: number[]; x: unknown }
    // la versión anterior pide siete números y un corte de tres
    assert.equal(m.l.length, 7); assert.ok(m.l[2]! < 3)
    assert.deepEqual(parseMember("abc", m)?.look, look)
    const { x: _, ...viejo } = m
    assert.deepEqual(parseMember("abc", viejo)?.look, [...m.l, 0, 0, 0])
    assert.deepEqual(parseMember("abc", { ...m, x: [99, 0, 0, 0] })?.look, [...m.l, 0, 0, 0])
  }
  const con = (i: number, n: number) => specOf(DEFAULT_LOOK.map((v, j) => (j === i ? n : v)) as Look)
  assert.equal(con(7, 1).prenda, "sudadera"); assert.equal(con(8, 2).abajo, "falda"); assert.equal(con(2, 6).cut, 6); assert.notEqual(con(9, 2).shoes, con(9, 0).shoes)
})

test("la grada tiene público y nadie tapa las puertas", () => {
  const r = roomDef("estadio").rect, g = PUBLICO(r)
  assert.ok(g.length >= 12)
  for (const q of g) { assert.ok(q.x < r.x || q.y < r.y); if (q.y < r.y) assert.ok(q.x < r.x + 14 || q.x > r.x + 15.2); else assert.ok(q.y < r.y + 14 || q.y > r.y + 15.2) }
})
