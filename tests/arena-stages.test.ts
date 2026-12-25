import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  createArena, startArena, stepArena, placeBomb, actArena, cellAt, mirrorCell, closingAt, lightWarnings, doorClosed, beltDirection,
  STAGES, ROTATION, DEFAULT_RULES, CLASSIC_RULES, FUSE_MS, GHOST_MS, SUDDEN_MS, DOOR_MS, REMOTE_MS,
  type Arena, type ArenaInput, type ArenaRules, type StageId,
} from '../src/arcade/arena/engine.ts'

const idle: ArenaInput = [null, null]
function time(s: Arena, ms: number, input = idle) { for (let t = 0; t < ms && s.phase === 'playing'; t += 50) s = stepArena(s, input, Math.min(50, ms - t)); return s }
const rules = (stage: StageId, extra: Partial<ArenaRules> = {}): ArenaRules => ({ ...DEFAULT_RULES, stage, suddenDeath: false, revenge: false, ...extra })
function open(stage: StageId = 'club', extra: Partial<ArenaRules> = {}): Arena {
  const s = startArena(createArena(426, 1, [0, 0], rules(stage, extra))); s.tiles = s.tiles.map(t => t === 2 ? 0 : t); return s
}

test('every stage is point-symmetric in tiles and features and keeps spawn lanes clear', () => {
  for (const stage of STAGES) for (const seed of [1, 42, 426]) {
    const s = createArena(seed, 1, [0, 0], rules(stage.id))
    assert.deepEqual(s.tiles, [...s.tiles].reverse(), stage.id)
    s.features!.forEach((f, cell) => {
      const m = s.features![mirrorCell(cell)]
      assert.equal(f?.kind ?? null, m?.kind ?? null, `${stage.id} feature at ${cell}`)
    })
    for (const p of s.players) { assert.equal(s.tiles[cellAt(p.x, p.y)], 0); assert.equal(s.features![cellAt(p.x, p.y)], null) }
  }
})
test('rotation plays a different stage each round and the original rules stay the default', () => {
  const seen = new Set<string>()
  let s = startArena(createArena(7, 1, [0, 0], { ...DEFAULT_RULES, suddenDeath: false }))
  for (let r = 0; r < ROTATION.length; r++) { seen.add(s.stage!.id); s = { ...s, phase: 'round-over' }; s = startArena(s) }
  assert.equal(seen.size, ROTATION.length)
  assert.deepEqual(createArena(426).rules, CLASSIC_RULES); assert.equal(createArena(426).stage!.id, 'club')
})
test('belts carry discs and idle players along the warehouse rows', () => {
  let s = open('almacen')
  s.players[0] = { ...s.players[0], x: 3, y: 3 }
  s = placeBomb(s, 0)
  s.players[0] = { ...s.players[0], x: 1, y: 7 }
  s = time(s, 1050)
  assert.ok(s.bombs[0].x > 3, 'disc moved right'); assert.equal(s.bombs[0].y, 3)
  let t = open('almacen'); t.players[1] = { ...t.players[1], x: 7, y: 5 }
  t = time(t, 600); assert.ok(t.players[1].x < 7, 'idle player carried left')
})
test('the DJ ring turns clockwise and reverses every six seconds', () => {
  const s = open('cabina')
  assert.equal(s.tiles[cellAt(5, 4)], 1)
  assert.equal(beltDirection(s, cellAt(4, 3), 0), 'right'); assert.equal(beltDirection(s, cellAt(4, 3), 6500), 'left')
  assert.equal(beltDirection(s, cellAt(7, 4), 0), 'down')
})
test('a player who steps on the wet bar keeps sliding until something stops them', () => {
  let s = open('barra'); s.players[0] = { ...s.players[0], x: 2, y: 3 }
  s = stepArena(s, ['right', null], 50)
  assert.equal(s.players[0].x, 3)
  s = time(s, 600)
  assert.equal(s.players[0].x, 8, 'slid across the bar to the far side')
  assert.equal(s.players[0].slide, null)
})
test('lockers teleport to the opposite locker and then cool down', () => {
  let s = open('taquillas'); s.players[0] = { ...s.players[0], x: 1, y: 3 }
  s = stepArena(s, ['down', null], 50)
  assert.deepEqual([s.players[0].x, s.players[0].y], [9, 4])
})
test('backstage doors alternate, block walking and blasts, and never shut on someone', () => {
  const s = open('backstage'), door = cellAt(3, 2)
  assert.equal(doorClosed(s, door, 100), true); assert.equal(doorClosed(s, door, DOOR_MS + 100), false)
  let t = { ...s, players: [{ ...s.players[0], x: 3, y: 1 }, s.players[1]] as Arena['players'] }
  t = stepArena(t, ['down', null], 50); assert.equal(t.players[0].y, 1, 'closed door blocks')
  t = { ...t, elapsed: DOOR_MS }; t = stepArena(t, ['down', null], 50); assert.equal(t.players[0].y, 2, 'open door lets through')
  assert.equal(doorClosed(t, door, 2 * DOOR_MS + 10), false, 'occupied door stays open')
})
test('stage lights warn first, then strike a symmetric cross', () => {
  let s = open('escenario')
  s = time(s, 5100)
  const warning = lightWarnings(s)
  assert.equal(warning.length, 1); assert.ok(warning[0].cells.length >= 2)
  for (const cell of warning[0].cells) assert.ok(warning[0].cells.includes(mirrorCell(cell)))
  s = time(s, 1500)
  assert.ok(s.events!.some(e => e.kind === 'light'))
})
test('sudden death closes symmetric cells and settles the round', () => {
  const s = open('club', { suddenDeath: true })
  assert.equal(closingAt(s, cellAt(1, 1)), 60_000 - SUDDEN_MS)
  assert.equal(closingAt(s, cellAt(1, 1)), closingAt(s, cellAt(9, 7)))
  const inner = { ...s, players: [{ ...s.players[0], x: 5, y: 3 }, s.players[1]] as Arena['players'] }
  const end = time(inner, 60_000)
  assert.equal(end.winner, 0, 'the player nearer the centre outlasts the closing walls')
  assert.ok(end.elapsed < 60_000)
  const both = time(s, 60_000); assert.equal(both.winner, 'draw')
})
test('kick, glove and remote change what the action button does', () => {
  let s = open('club', { powerups: 'all' })
  s.players[0] = { ...s.players[0], x: 3, y: 1, kick: true }
  s.bombs = [{ id: 1, x: 4, y: 1, owner: 1, range: 1, due: 5000 }]
  s = stepArena(s, ['right', null], 50); s = time(s, 400)
  assert.ok(s.bombs[0].x >= 7, 'kicked disc slides until blocked')

  let g = open('club'); g.players[0] = { ...g.players[0], x: 1, y: 1, glove: true, facing: 'right' }
  g = placeBomb(g, 0); g = actArena(g, 0)
  assert.equal(g.bombs[0].x, 4); assert.ok(g.bombs[0].flight)

  let r = open('club'); r.players[0] = { ...r.players[0], x: 1, y: 1, remote: true }
  r = actArena(r, 0); assert.equal(r.bombs[0].due, REMOTE_MS)
  r.players[0] = { ...r.players[0], x: 1, y: 5 }
  r = time(r, 500); assert.equal(r.bombs.length, 1, 'remote disc waits')
  r = actArena(r, 0); r = stepArena(r, idle, 50); assert.equal(r.bombs.length, 0, 'detonated on demand')
})
test('speed and the hangover curse change movement; the curse jumps to the rival', () => {
  let s = open(); s.players[0] = { ...s.players[0], speed: 2 }
  assert.equal(time(s, 500, ['right', null]).players[0].x, 5)
  let c = open(); c.players[0] = { ...c.players[0], curse: { kind: 'invert', until: 9000, passAt: 0 } }
  c = stepArena(c, ['right', null], 50); assert.equal(c.players[0].x, 1, 'inverted: right walks into the wall')
  let p = open(); p.players[0] = { ...p.players[0], x: 4, y: 1, curse: { kind: 'slow', until: 9000, passAt: 0 } }; p.players[1] = { ...p.players[1], x: 5, y: 1 }
  p = stepArena(p, idle, 50); assert.equal(p.players[0].curse, null); assert.equal(p.players[1].curse?.kind, 'slow')
})
test('revenge: the eliminated player haunts the border, and a hit brings them back', () => {
  let s = open('club', { revenge: true })
  s = time(placeBomb(s, 0), FUSE_MS)
  assert.equal(s.phase, 'playing'); assert.equal(s.players[0].ghost, true); assert.equal(s.players[0].x === 0 || s.players[0].y === 0, true)
  // Place the survivor where the ghost's throw lands, then let it explode.
  s.players[0] = { ...s.players[0], x: 0, y: 3 }
  s.players[1] = { ...s.players[1], x: 2, y: 3, nextMove: 1e9 }
  s = actArena(s, 0); assert.deepEqual([s.bombs[0].x, s.bombs[0].y], [3, 3], 'skips the occupied cell')
  assert.equal(actArena(s, 0), s, 'one disc at a time from the stands')
  s = time(s, FUSE_MS)
  assert.equal(s.players[0].alive, true, 'ghost revived'); assert.equal(s.players[1].ghost, true, 'survivor now haunts')
  s = time(s, GHOST_MS + 100)
  assert.equal(s.phase, 'round-over'); assert.equal(s.winner, 0)
})
test('stats count discs, crates and chains across rounds', () => {
  let s = open('club')
  s.players[0] = { ...s.players[0], x: 3, y: 3 }; s.tiles[cellAt(4, 3)] = 2
  s = placeBomb(s, 0); s.players[0] = { ...s.players[0], x: 1, y: 1 }
  s = time(s, FUSE_MS)
  assert.equal(s.stats![0].discs, 1); assert.equal(s.stats![0].crates, 1); assert.equal(s.stats![0].chain, 1)
})
test('a ghost never throws into flames that are still burning', () => {
  let s = open('club', { revenge: true })
  s = time(placeBomb(s, 0), FUSE_MS)
  assert.equal(s.players[0].ghost, true)
  const thrown = actArena(s, 0)
  assert.ok(thrown.bombs.length === 1)
  assert.ok(!s.blasts.some(b => b.cell === cellAt(thrown.bombs[0].x, thrown.bombs[0].y) && b.until > s.elapsed))
})
