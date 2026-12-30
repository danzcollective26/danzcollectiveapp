import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

type Game = { P: { mano: string[]; cash: number; out: boolean; bus: boolean; preso: boolean }[]; S: { o: number; t: number; f: number; h?: number; c: number }[]; rec: { seen: number; lied: number }[]; over: number[]; turn: number }
type Ask = { p: number; o: number; i: number; tic?: boolean; solo?: boolean; L: number[] }
type Engine = {
  create: (who: string, seed: number, lesson: boolean, rounds: number) => Game
  run: (game: Game, io: unknown) => Promise<Game>
  puede: (game: Game, p: number, card: string, rival: number | null) => boolean
  total: (game: Game, p: number) => number
  SOBRA: number
  PROPINA: number
}
const world: { Motor?: Engine } = {}
vm.runInNewContext(readFileSync(new URL('../public/arcade/letra-pequena/motor.js', import.meta.url), 'utf8'), Object.assign(world, { globalThis: world }))
const M = world.Motor!

/** Plays one game where seat 0 follows a fixed recipe and the machine takes the other three. */
async function play(seed: number, rounds: number, roll: (g: Game, a: Ask) => unknown, claim: (g: Game, a: Ask) => number = (g, a) => g.S[a.i].t) {
  const g = M.create('juanfranela', seed * 7919, false, rounds)
  const answers: Record<string, (a: Ask) => unknown> = {
    roll: a => a.solo ? { k: 'limpio' } : roll(g, a), claim: a => claim(g, a), doubt: a => a.tic, dudaCarta: a => a.tic,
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

test('choosing when to lie wins more often than always telling the truth', async () => {
  const games = 700; let honest = 0, sly = 0
  for (let s = 1; s <= games; s++) {
    if ((await play(s, 12, () => ({ k: 'limpio' }))).over[0] === 0) honest++
    // Lies while few of its lies are known, which is what the game teaches
    if ((await play(s, 12, () => ({ k: 'limpio' }), (g, a) => g.rec[0].lied / Math.max(3, g.rec[0].seen) < .4 ? 3 : g.S[a.i].t)).over[0] === 0) sly++
  }
  assert.ok(sly > honest + games * .03, `lying wins ${sly}, honesty ${honest}, of ${games}`)
})

/** One debt: seat 1 owes seat 0 a wrong accusation and pays with shops. */
test('a debt paid with shops takes only what is needed and gives the change back', async () => {
  const g = M.create('juanfranela', 5, false, 6); let before = 0, checked = 0
  const worth = () => g.P.reduce((a, _q, p) => a + M.total(g, p), 0)
  const io = new Proxy({}, { get: (_t, k) => async (...a: unknown[]) => {
    if (k === 'turn') { g.P.forEach(q => { q.cash = Math.min(q.cash, 1) }) }
    if (k === 'reveal' || k === 'believe') before = worth()
    if (k === 'give') { assert.ok((a[3] as number) >= 0 && (a[3] as number) < 3 + 3 * 2) }
    if (k === 'endDuel') { checked++; const extra = worth() - before; assert.ok(extra >= -4 && extra <= 1, `money appears or vanishes: ${extra}`) }
    if (k === 'ask') { const [q, d] = a as [string, Ask]; return ({ roll: { k: 'limpio' }, claim: g.S[d.i]?.t, doubt: true, chivato: d.L?.[0], fantasma: { k: 'susto', q: d.L?.[0] } } as Record<string, unknown>)[q] ?? false }
    return k === 'vigila' ? -1 : k === 'corrillo' ? [] : undefined
  } })
  await M.run(g, io); assert.ok(checked > 0)
})
