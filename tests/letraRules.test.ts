import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

type Game = { P: { mano: string[]; cash: number; out: boolean; bus: boolean; preso: boolean }[]; S: { o: number; t: number }[]; over: number[]; turn: number }
type Ask = { p: number; o: number; i: number; tic?: boolean; solo?: boolean; L: number[] }
type Engine = {
  create: (who: string, seed: number, lesson: boolean, rounds: number) => Game
  run: (game: Game, io: unknown) => Promise<Game>
  puede: (game: Game, p: number, card: string, rival: number | null) => boolean
  total: (game: Game, p: number) => number
}
const world: { Motor?: Engine } = {}
vm.runInNewContext(readFileSync(new URL('../public/arcade/letra-pequena/motor.js', import.meta.url), 'utf8'), Object.assign(world, { globalThis: world }))
const M = world.Motor!

/** Plays one game where seat 0 follows a fixed recipe and the machine takes the other three. */
async function play(seed: number, rounds: number, roll: (g: Game, a: Ask) => unknown) {
  const g = M.create('juanfranela', seed * 7919, false, rounds)
  const answers: Record<string, (a: Ask) => unknown> = {
    roll: a => a.solo ? { k: 'limpio' } : roll(g, a), claim: a => g.S[a.i].t, doubt: a => a.tic, dudaCarta: a => a.tic,
    buy: () => g.P[0].cash >= 4, floor: () => g.P[0].cash >= 6, soborno: () => g.P[0].cash >= 8, chivato: a => a.L[0], fantasma: a => ({ k: 'susto', q: a.L[0] }),
  }
  const io = new Proxy({}, { get: (_t, k) => k === 'ask' ? async (q: string, a: Ask) => answers[q](a) : k === 'vigila' ? async () => -1 : async () => {
    for (const q of g.P) { assert.ok(q.cash >= 0); assert.ok(!(q.bus && q.preso), 'nobody is wanted and jailed at once') }
  } })
  return M.run(g, io)
}

for (const rounds of [6, 12]) test(`repeating one bluff is not a winning recipe (${rounds} rounds)`, async () => {
  for (const card of ['liar', 'mangar', 'cascara']) {
    let wins = 0; const games = 400
    for (let s = 1; s <= games; s++) {
      const g = await play(s, rounds, (g, a) => {
        const q = card === 'cascara' ? null : [1, 2, 3].filter(r => M.puede(g, a.p, card, r)).sort((x, y) => M.total(g, y) - M.total(g, x))[0]
        return q !== undefined && M.puede(g, a.p, card, q) ? { k: 'jugada', c: card, q } : { k: 'limpio' }
      })
      if (g.over[0] === 0) wins++
    }
    assert.ok(wins / games < .45, `${card} wins ${wins} of ${games}`)
  }
})

test('a trick that arrives without its victim is ignored instead of breaking the game', async () => {
  const g = await play(3, 6, () => ({ k: 'jugada', c: 'mangar', q: null }))
  assert.equal(g.over.length, 4)
})
