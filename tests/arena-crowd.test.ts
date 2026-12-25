import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createArena, startArena, stepArena, placeBomb, actArena, cellAt, DEFAULT_RULES, STAGES, type Arena, type ArenaRules, type PlayerId } from '../src/arcade/arena/engine.ts'
import { createArenaBot, thinkArenaBotAs } from '../src/arcade/arena/bot.ts'

const crowd = (players: 3 | 4, extra: Partial<ArenaRules> = {}): ArenaRules => ({ ...DEFAULT_RULES, stage: 'club', players, ...extra })

test('a crowd of 3 or 4 starts in separate corners with its own scores and stats; the duel is unchanged', () => {
  const duel = createArena(1, 1, [0, 0], { ...DEFAULT_RULES, stage: 'club' })
  assert.equal(duel.players.length, 2); assert.deepEqual(duel.scores, [0, 0])
  const four = createArena(1, 1, [0, 0], crowd(4))
  assert.deepEqual(four.players.map(p => [p.x, p.y]), [[1, 1], [9, 7], [9, 1], [1, 7]])
  assert.equal(four.scores.length, 4); assert.equal(four.stats!.length, 4)
  assert.equal(createArena(1, 1, [0, 0], crowd(3)).players.length, 3)
  for (const st of STAGES) { const s = createArena(3, 1, [], crowd(4, { stage: st.id })); for (const p of s.players) assert.equal(s.tiles[cellAt(p.x, p.y)], 0, st.id) }
})

test('the last player standing wins the round; revenge is off in a crowd', () => {
  let s: Arena = startArena(createArena(2, 1, [], crowd(4)))
  s = { ...s, tiles: s.tiles.map(t => t === 2 ? 0 : t) }
  // Seats 1, 2 and 3 fall to their own discs; seat 0 hides.
  s = { ...s, players: s.players.map((p, i) => i === 0 ? p : { ...p, x: 5, y: 3 + (i === 1 ? 0 : i === 2 ? 2 : 4) }) }
  for (const id of [1, 2, 3] as PlayerId[]) s = placeBomb(s, id)
  for (let t = 0; t < 3000 && s.phase === 'playing'; t += 50) s = stepArena(s, [null, null, null, null], 50)
  assert.equal(s.phase, 'round-over'); assert.equal(s.winner, 0); assert.deepEqual(s.scores, [1, 0, 0, 0])
  assert.ok(s.players.every(p => !p.ghost))
  const next = startArena(s)
  assert.equal(next.players.length, 4); assert.deepEqual(next.scores, [1, 0, 0, 0]); assert.equal(next.round, 2)
})

test('crew bots can fill seats 1 to 3 for a whole match without errors, on every stage', () => {
  for (const st of STAGES) {
    let s: Arena = startArena(createArena(5, 1, [], crowd(4, { stage: st.id })))
    const brains = [0, 1, 2, 3].map(() => createArenaBot('normal'))
    for (let t = 0; t < 60_000 && s.phase === 'playing'; t += 50) {
      const input: (null | 'up' | 'down' | 'left' | 'right')[] = [null, null, null, null]
      for (const seat of [1, 2, 3]) {
        const d = thinkArenaBotAs(s, brains[seat], 50, seat); brains[seat] = d.brain
        if (d.drop) s = placeBomb(s, seat as PlayerId); else if (d.act) s = actArena(s, seat as PlayerId)
        input[seat] = d.direction
      }
      s = stepArena(s, input, 50)
    }
    assert.notEqual(s.phase, 'playing', st.id)
    assert.ok(s.stats!.slice(1).some(x => x.discs > 0), st.id)
  }
})
