import test from 'node:test'
import assert from 'node:assert/strict'
import { ARENA_COLS, cellAt, createArena, doorClosed, placeBomb, startArena, stepArena, type Arena } from '../src/arcade/arena/engine.ts'
import { aimTrick, BOSSES, TRICK_FIRST, TRICK_WARN, withBoss, type BossId } from '../src/arcade/arena/boss.ts'
import { CAMPAIGN, campaignSetup, setPendingSetup, takeSetup } from '../src/arcade/arena/collectaSession.ts'
import { createArenaBot, thinkArenaBotAs } from '../src/arcade/arena/bot.ts'
import { bodyOf, DEFAULT_LOOK, lookWithBoss } from '../src/arcade/arena/crew.ts'

const night = (id: BossId, round = 1) => { const setup = campaignSetup(CAMPAIGN.find(l => l.boss === id)!); return withBoss(startArena(createArena(setup.seed, round, [], setup.rules)), id) }
const run = (state: Arena, until: number) => { while (state.phase === 'playing' && state.elapsed < until) state = stepArena(state, [null, null], 50); return state }
const ids = Object.keys(BOSSES) as BossId[]

test('cada local tiene su jefe y cada jefe llega a la partida con su cuerpo', () => {
  assert.deepEqual(CAMPAIGN.filter(l => l.boss).map(l => l.boss), ids)
  for (const id of ids) { const look = lookWithBoss(DEFAULT_LOOK, id); assert.equal(bodyOf(look, 1), `jefe-${id}`); assert.equal(bodyOf(look, 0), 'security') }
  assert.equal(lookWithBoss(DEFAULT_LOOK), DEFAULT_LOOK)
})
test('todo truco avisa el mismo tiempo y no mueve las casillas marcadas', () => {
  for (const id of ids) {
    let state = night(id), seen = 0, cells = ''
    while (state.phase === 'playing' && state.elapsed < 40_000 && seen < 3) {
      const before = state.boss!.trick
      // P1 wanders so the target keeps changing.
      state = stepArena(state, [(['right', 'down', 'left', 'up'] as const)[Math.floor(state.elapsed / 900) % 4], null], 50)
      const now = state.boss!.trick
      if (now && !before) { seen++; cells = now.cells.join(); assert.ok(state.elapsed >= TRICK_FIRST); assert.equal(now.strikeAt - now.from, TRICK_WARN); assert.equal(now.struck, false) }
      if (now) { assert.equal(now.cells.join(), cells); assert.equal(now.struck, state.elapsed >= now.strikeAt) }
    }
    assert.ok(seen > 0, id)
  }
})
test('la carretilla barre la fila marcada y solo esa', () => {
  let state = run(night('carretillera'), TRICK_FIRST + 100)
  const trick = state.boss!.trick!, row = Math.floor(trick.cells[0] / ARENA_COLS)
  assert.ok(trick.cells.every(c => Math.floor(c / ARENA_COLS) === row)); assert.equal(state.players[0].alive, true)
  state = run(state, trick.strikeAt + 50)
  assert.equal(state.players[0].alive, row !== state.players[0].y)
})
test('la catenaria deja siempre una salida y se retira', () => {
  for (let seed = 1; seed < 60; seed++) for (const [x, y] of [[1, 1], [5, 3], [9, 7], [3, 5]]) {
    const state = night('paco'), at = { ...state, seed, players: [{ ...state.players[0], x, y }, state.players[1]] }, ropes = aimTrick(at, 'cuerda', seed) ?? []
    const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => at.tiles[cellAt(x + dx, y + dy)] === 0)
    if (ways.length) assert.ok(ropes.length < ways.length || ways.some(([dx, dy]) => !ropes.includes(cellAt(x + dx * 2, y + dy * 2))))
  }
  let state = run(night('paco'), TRICK_FIRST + 100); const trick = state.boss!.trick!
  assert.equal(doorClosed(state, trick.cells[0]), false); state = run(state, trick.strikeAt + 100); assert.equal(doorClosed(state, trick.cells[0]), true)
  state = run(state, trick.until + 100); assert.equal(doorClosed(state, trick.cells[0]), false)
})
test('las copas marean solo a quien las pisa y los monitores no gastan los discos de la jefa', () => {
  let state = run(night('barman'), TRICK_FIRST + TRICK_WARN + 150)
  assert.equal(state.players[0].curse?.kind, 'invert'); assert.ok(!state.players[1].curse)
  state = run(night('road'), TRICK_FIRST + TRICK_WARN + 150)
  assert.equal(state.bombs.length, 2); assert.ok(state.bombs.every(b => b.thrown && b.owner === 1 && b.due > state.elapsed + 1000))
})
test('sin jefe no hay trucos, y el setup de la noche aguanta un primer dibujo descartado', () => {
  const plain = run(startArena(createArena(7)), 20_000); assert.equal(plain.boss, undefined); assert.ok(!(plain.events ?? []).some(e => e.kind === 'trick'))
  const memory = new Map<string, string>(), fake = { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => { memory.set(k, v) }, removeItem: (k: string) => { memory.delete(k) } }
  Object.defineProperty(globalThis, 'sessionStorage', { value: fake, configurable: true })
  setPendingSetup(campaignSetup(CAMPAIGN.find(l => l.boss === 'road')!))
  assert.equal(takeSetup(true).boss, 'road'); assert.equal(takeSetup(true).boss, 'road')
  setPendingSetup(null); assert.equal(takeSetup(true).kind, 'free')
})
test('en Almacén el rival difícil ya no se deja encerrar siempre en la primera jugada', () => {
  let survived = 0
  for (let g = 0; g < 6; g++) {
    const setup = campaignSetup(CAMPAIGN.find(l => l.boss === 'carretillera')!)
    let state = startArena(createArena(100 + g * 17, 1 + g % 3, [], { ...setup.rules, revenge: false })); const brains = [createArenaBot('normal'), createArenaBot('hard')]
    while (state.phase === 'playing' && state.elapsed < 8000) {
      const input = [0, 1].map(id => { const d = thinkArenaBotAs(state, brains[id], 50, id); brains[id] = d.brain; if (d.drop) state = placeBomb(state, id as 0 | 1); return d.direction })
      state = stepArena(state, input, 50)
    }
    if (state.players[1].alive) survived++
  }
  assert.ok(survived >= 3, `${survived}/6`)
})
