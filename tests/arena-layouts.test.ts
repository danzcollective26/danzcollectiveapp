import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createArena, startArena, cellAt, closingAt, LAYOUTS, LAYOUT_IDS, STAGES, DEFAULT_RULES, ARENA_COLS, ARENA_ROWS, SUDDEN_MS, type ArenaRules, type StageDef } from '../src/arcade/arena/engine.ts'
import { parseStageCode, stageCode } from '../src/arcade/arena/collectaSession.ts'

const rules = (stage: StageDef['id'], custom?: StageDef): ArenaRules => ({ ...DEFAULT_RULES, stage, ...(custom ? { custom } : {}), suddenDeath: true, revenge: false })
const solids = (tiles: number[]) => tiles.map((t, i) => t === 1 ? i : -1).filter(i => i >= 0).join(',')

test('every floor plan is 11×9, point-symmetric and keeps the spawn corners and outer lanes open', () => {
  for (const id of LAYOUT_IDS) {
    const plan = LAYOUTS[id]
    assert.equal(plan.length, ARENA_ROWS, id)
    plan.forEach(row => assert.equal(row.length, ARENA_COLS, id))
    for (let y = 0; y < ARENA_ROWS; y++) for (let x = 0; x < ARENA_COLS; x++) {
      assert.equal(plan[y][x], plan[ARENA_ROWS - 1 - y][ARENA_COLS - 1 - x], `${id} ${x},${y}`)
      if (x === 1 || x === 9 || y === 1 || y === 7) if (x > 0 && y > 0 && x < 10 && y < 8) assert.equal(plan[y][x], '.', `${id} lane ${x},${y}`)
    }
  }
})

test('the stages no longer share one layout, and the club keeps the original pillar grid', () => {
  const seen = new Set(STAGES.map(s => solids(createArena(1, 1, [0, 0], rules(s.id)).tiles)))
  assert.equal(seen.size, STAGES.length)
  const club = createArena(1, 1, [0, 0], rules('club')).tiles
  for (let y = 0; y < ARENA_ROWS; y++) for (let x = 0; x < ARENA_COLS; x++) {
    const pillar = x === 0 || y === 0 || x === 10 || y === 8 || (x % 2 === 0 && y % 2 === 0)
    assert.equal(club[cellAt(x, y)] === 1, pillar, `${x},${y}`)
  }
})

test('every open cell of every stage and custom plan is reachable from both spawns', () => {
  const customs = LAYOUT_IDS.flatMap(layout => [[], ['belts', 'ring', 'tele', 'doors', 'ice', 'lights']].map(mechanics => ({ id: 'custom', name: 'X', tagline: '', crates: 3, mechanics, layout }) as StageDef))
  for (const stage of [...STAGES, ...customs]) {
    const s = createArena(7, 1, [0, 0], rules(stage.id, stage.id === 'custom' ? stage : undefined))
    const open = (c: number) => s.tiles[c] !== 1
    const seen = new Set([cellAt(1, 1)]), queue = [cellAt(1, 1)]
    while (queue.length) { const c = queue.pop()!; for (const n of [c - 1, c + 1, c - ARENA_COLS, c + ARENA_COLS]) if (open(n) && !seen.has(n)) { seen.add(n); queue.push(n) } }
    const all = s.tiles.map((_, i) => i).filter(open)
    assert.equal(seen.size, all.length, `${stage.id}/${stage.layout ?? ''}`)
    assert.ok(seen.has(cellAt(9, 7)))
    s.features!.forEach((f, cell) => { if (f) assert.notEqual(s.tiles[cell], 1, `${stage.id} feature on a wall at ${cell}`) })
  }
})

test('sudden death closes every open cell of each plan within its window', () => {
  for (const stage of STAGES) {
    const s = startArena(createArena(3, 1, [0, 0], rules(stage.id)))
    const at = s.tiles.map((t, i) => t === 1 ? null : closingAt(s, i)).filter((v): v is number => v !== null)
    assert.ok(at.every(v => Number.isFinite(v) && v <= DEFAULT_RULES.roundMs), stage.id)
    assert.ok(Math.min(...at) >= DEFAULT_RULES.roundMs - SUDDEN_MS, stage.id)
  }
})

test('stage codes carry the floor plan and old codes still load the club plan', () => {
  const code = stageCode({ crates: 3, mechanics: ['belts', 'lights'], layout: 'barra' })
  assert.equal(code, 'DZ-3-CF-4')
  assert.equal(parseStageCode(code)?.layout, 'barra')
  assert.equal(parseStageCode('DZ-3-CF')?.layout, 'club')
  assert.equal(stageCode({ crates: 2, mechanics: [], layout: 'club' }), 'DZ-2-X')
  assert.equal(parseStageCode('DZ-3-CF-9'), null)
})
