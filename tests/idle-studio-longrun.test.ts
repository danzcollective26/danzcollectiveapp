import { test } from "node:test"
import assert from "node:assert/strict"
import { simulate } from "../scripts/sim-idle-studio.ts"
import { parseIdleState } from "../src/arcade/idle/idle-storage.ts"
import { fmt } from "../src/arcade/idle/studio/ui-data.ts"

test("varias giras seguidas: la partida siempre se guarda y se vuelve a leer igual", () => {
  let previous = Infinity
  for (const tours of [0, 1, 3]) {
    const out = simulate(200, {
      tours,
      onMinute: (state, minute) => {
        assert.ok(Number.isFinite(state.currency) && state.currency >= 0, `Loops válidos en el minuto ${minute}`)
        const back = parseIdleState(JSON.parse(JSON.stringify(state)))
        assert.ok(back, `la partida del minuto ${minute} (gira ${tours}) se puede leer`)
        assert.equal(back!.currency, state.currency)
      },
    })
    const gira = out.marks.GIRA
    assert.ok(gira !== undefined, `llega a la gira con ${tours} giras previas`)
    assert.ok(gira <= previous, "cada gira se hace igual o más rápido")
    previous = gira
  }
})

test("una partida con muchísimos Loops no se pierde al cargar", () => {
  const state = simulate(5).state
  const rich = { ...state, currency: 5_000_000_000_000 }
  const back = parseIdleState(JSON.parse(JSON.stringify(rich)))
  assert.ok(back)
  assert.equal(back!.currency, 5_000_000_000_000)
  assert.equal(fmt(5_000_000_000_000), "5B")
  assert.equal(fmt(2_500_000_000), "2,5MM")
})
