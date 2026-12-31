import { test } from "node:test"
import assert from "node:assert/strict"
import { AMBIENTES } from "../src/arcade/hotel/ambiente.ts"
import { avisoDe, nivelDe, TIC_MS } from "../src/arcade/hotel/avisos.ts"
import { enPaso, ESTILOS, estiloDe, largoPieza, segundosPieza, type Musica } from "../src/arcade/hotel/musica.ts"
import { alive, joinPartida, createPartida, KINDS, openPartida, startPartida, tickPartida, type Kind, type Partida } from "../src/arcade/hotel/partida.ts"
import { ROOMS } from "../src/arcade/hotel/salas.ts"
import { silabas } from "../src/arcade/hotel/voces.ts"

const MUSICAS = Object.keys(ESTILOS) as Musica[]
const BOTS = ["Paco", "Loli", "Manolo", "Puri"].map((n) => ({ id: `bot:${n}`, name: `Bot ${n}` }))

test("cada pieza tarda más de minuto y medio en repetirse y ningún bloque seguido suena igual", () => {
  for (const z of MUSICAS) {
    const e = estiloDe(z), pasos = e.pasos ?? 16, bloque = pasos * (e.bloque ?? 8), n = largoPieza(z) / bloque
    assert.ok(segundosPieza(z) > 90, `${z} dura ${segundosPieza(z)}`)
    const suena = Array.from({ length: n }, (_, b) => JSON.stringify(Array.from({ length: bloque }, (_, i) => enPaso(z, b * bloque + i))))
    assert.equal(new Set(suena).size, n, z)
  }
})
test("el bajo empieza cada compás en una nota del acorde", () => {
  for (const z of MUSICAS) for (const parte of [0, 1] as const) {
    const e = estiloDe(z), P = e.pasos ?? 16, bajo = e.bajo[parte], rueda = e.acordes[parte]
    // con un bajo más corto que la rueda, manda una nota pedal: la de la casa
    if (bajo.length < rueda.length * P) { assert.ok(rueda.length === 1 || bajo.length <= 2 * P, `${z} ${parte}`); continue }
    for (let bar = 0; bar < bajo.length / P; bar++) {
      const nota = bajo.slice(bar * P, bar * P + P).find((v) => v !== null)!, clase = (v: number) => ((v % 12) + 12) % 12
      assert.ok(rueda[bar % rueda.length]!.some((v) => clase(v) === clase(nota)), `${z}, parte ${parte}, compás ${bar}: bajo ${nota} con ${rueda[bar % rueda.length]}`)
    }
  }
})
test("esperando no hay bombo y jugando no se va nunca", () => {
  for (const z of MUSICAS) {
    const e = estiloDe(z), P = e.pasos ?? 16, all = largoPieza(z)
    const compas = (bar: number, nivel: "espera" | "partida" | "final" | "libre") => Array.from({ length: P }, (_, i) => enPaso(z, bar * P + i, nivel)).flat().some((s) => s.que === "bombo")
    for (let bar = 0; bar < all / P; bar++) { assert.ok(!compas(bar, "espera")); assert.ok(compas(bar, "partida"), `${z} ${bar}`); assert.ok(compas(bar, "final")) }
    assert.ok(Array.from({ length: all / P }, (_, b) => compas(b, "libre")).includes(false), `${z}: a su aire hay bajada`)
  }
})
test("no más de dos salas con la misma música, y todas las públicas con su fondo", () => {
  const cuenta = new Map<string, number>()
  for (const r of ROOMS) { if (r.music) { assert.ok(r.music in ESTILOS, r.id); cuenta.set(r.music, (cuenta.get(r.music) ?? 0) + 1) } if (r.id !== "casa") assert.ok(AMBIENTES[r.id], r.id) }
  for (const [z, n] of cuenta) assert.ok(n <= 2, z)
})

const empieza = (kind: Kind): Partida => startPartida(joinPartida(openPartida(createPartida(), kind, 3, true), "yo", "Yo"), BOTS)
/** Juega y apunta lo que se avisa. */
const oye = (s: Partida, ms: number, dt = 50) => { const out: Array<[string, number]> = []; for (let t = 0; t < ms; t += dt) { const n = tickPartida(s, dt, { rnd: () => 0.5, house: BOTS }), a = avisoDe(s, n, "yo"); if (a) out.push([a, t]); s = n } return { out: out.map(([a]) => a), at: out, s } }
test("todos los juegos cuentan tres, dos, uno", () => {
  for (const kind of KINDS) {
    const { out } = oye(empieza(kind), 3_250)
    assert.deepEqual(out.slice(0, 3), ["cuenta", "cuenta", "cuenta"], kind)
    // en La Silla, el «ya» es la música
    assert.equal(out[3], kind === "silla" ? undefined : "ya", kind)
  }
})
test("La Bomba hace tictac siempre al mismo ritmo, más grave si la llevas", () => {
  const { at } = oye(empieza("bomba"), 9_000), tics = at.filter(([a]) => a === "tic" || a === "tac").map(([, t]) => t)
  assert.ok(tics.length > 5)
  for (let i = 1; i < tics.length; i++) assert.equal(tics[i]! - tics[i - 1]!, TIC_MS)
  const s = { ...empieza("bomba"), phase: "music" as const, t: 100, ends: 9_000 }, yo = s.seats.findIndex((p) => p.id === "yo")
  const pasa = (lleva: number) => avisoDe({ ...s, chairs: [lleva] }, { ...s, chairs: [lleva], t: 510 }, "yo")
  assert.equal(pasa(yo), "tac"); assert.equal(pasa((yo + 1) % s.seats.length), "tic")
})
test("los últimos cinco segundos de Pintura pitan, y quien mira no oye nada", () => {
  const s = { ...empieza("pintura"), phase: "music" as const, t: 0, ends: 30_000 }
  let prev: Partida = s; const mia: string[] = [], ajena: string[] = []
  for (let t = 100; t < 30_000; t += 100) { const n = { ...s, t }; const a = avisoDe(prev, n, "yo"), b = avisoDe(prev, n, "otra"); if (a) mia.push(a); if (b) ajena.push(b); prev = n }
  assert.deepEqual(mia, Array(5).fill("prisa")); assert.deepEqual(ajena, [])
  // si la hora se corrige hacia atrás, no se repite
  assert.equal(avisoDe({ ...s, t: 25_500 }, { ...s, t: 24_000 }, "yo"), null)
})
test("la música espera, acompaña y aprieta al final", () => {
  assert.equal(nivelDe(createPartida(), "yo"), "libre")
  const s = empieza("bomba")
  assert.equal(nivelDe(s, "yo"), "espera"); assert.equal(nivelDe(s, "otra"), "libre")
  const m = { ...s, phase: "music" as const }
  assert.equal(nivelDe(m, "yo"), "partida")
  const dos = { ...m, seats: m.seats.map((p, i) => ({ ...p, alive: i < 2 })) }
  assert.equal(alive(dos).length, 2); assert.equal(nivelDe(dos, "yo"), "final")
  assert.equal(nivelDe({ ...s, phase: "win" }, "yo"), "libre")
})
test("cada cual murmura con su tono, corto y siempre igual", () => {
  const de = (id: string) => silabas(id, "¿Echamos una partida o qué?")
  assert.deepEqual(de("casa:Mono"), de("casa:Mono"))
  assert.ok(de("casa:Mono")[0]!.hz < 130 && de("casa:Bau")[0]!.hz > 170)
  assert.ok(de("bot:Paco").every((s) => s.tipo === "square"))
  for (const id of ["casa:Mono", "casa:Bau", "bot:Loli", "una-persona"]) for (const t of ["Ja.", "x".repeat(200)]) { const l = silabas(id, t); assert.ok(l.length >= 2 && l.length <= 5); assert.ok(l.at(-1)!.cuando + l.at(-1)!.len < 1.3) }
})
