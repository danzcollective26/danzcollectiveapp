import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dummyInput } from '../src/arcade/clash/ai.ts'
import { ARCADE_STEPS, arcadeLadder, arcadeResult, bossFor, climbOf, parseArcade, type ArcadeSave } from '../src/arcade/clash/arcade.ts'
import { NO_INPUT, createClash, moveOf, stepClash, type ClashInput } from '../src/arcade/clash/engine.ts'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'
import { TRIALS, trackTrial, type TrialRun } from '../src/arcade/clash/trials.ts'

test('the arcade ladder meets the other 11 once and ends at the door with the boss', () => {
  for (const id of FIGHTER_IDS) {
    const ladder = arcadeLadder(id)
    assert.equal(ladder.length, ARCADE_STEPS)
    assert.deepEqual([id, ...ladder.map(r => r.rival)].sort(), [...FIGHTER_IDS].sort())
    assert.deepEqual(ladder.filter(r => r.boss), [{ rival: bossFor(id), boss: true, difficulty: 'dificil', stage: 'puerta' }])
    assert.ok(ladder.at(-1)!.boss)
    const level = { facil: 0, normal: 1, dificil: 2 }
    ladder.forEach((r, i) => assert.ok(i === 0 || level[r.difficulty] >= level[ladder[i - 1].difficulty]))
  }
})

test('losing keeps the rung, winning the last one crowns the fighter and keeps the best run', () => {
  let save: ArcadeSave = { climbs: {}, cleared: {} }
  save = arcadeResult(save, 'mesm', false)
  assert.deepEqual(climbOf(save, 'mesm'), { step: 0, continues: 1 })
  for (let i = 0; i < ARCADE_STEPS; i++) save = arcadeResult(save, 'mesm', true)
  assert.deepEqual(save, { climbs: {}, cleared: { mesm: 1 } })
  for (let i = 0; i < 3; i++) save = arcadeResult(save, 'mesm', false)
  for (let i = 0; i < ARCADE_STEPS; i++) save = arcadeResult(save, 'mesm', true)
  assert.equal(save.cleared.mesm, 1)
  assert.deepEqual(climbOf(save, 'alpixel'), { step: 0, continues: 0 })
})

test('a saved climb survives a reload and a broken one starts from zero', () => {
  const save: ArcadeSave = { climbs: { leonidas: { step: 7, continues: 2 } }, cleared: { monolito: 0 } }
  assert.deepEqual(parseArcade(JSON.stringify(save)), save)
  for (const raw of [null, '{', '[]', '7', '{"climbs":{"leonidas":{"step":99}},"cleared":{"nadie":1,"mesm":-2}}']) assert.deepEqual(parseArcade(raw), { climbs: {}, cleared: {} }, String(raw))
})

const PRESS: Record<string, Partial<ClashInput>> = { jab: { a: true }, heavy: { x: 1, a: true }, low: { y: 1, a: true }, throw: { x: 1, a: true }, super: { c: true } }

test('all 12 fighters can finish every lesson, one after another', () => {
  for (const p1 of FIGHTER_IDS) {
    const s = createClash({ p1, p2: 'roncero', training: true })
    let run: TrialRun = { index: 0, lit: 0 }
    const reached: number[] = []
    for (let i = 0; i < 60 * 240 && run.index < TRIALS.length; i++) {
      const [me, rival] = s.fighters, want = TRIALS[run.index].steps[run.lit].slot, dist = Math.abs(rival.x - me.x)
      let input: ClashInput = { ...NO_INPUT }
      if (want === 'cut') {
        const hit = moveOf(rival)
        if (hit && rival.frame >= hit.startup - 4 && me.state !== 'blockstun') input = { ...input, x: -me.facing as -1 | 1 }
      } else {
        const range = want === 'throw' ? 125 : want === 'heavy' ? 170 : 130
        const chain = run.lit > 0 && me.contact === 'hit', free = me.state === 'idle' || me.state === 'walk'
        if (chain || (free && run.lit === 0 && rival.state === 'idle' && s.frame % 30 === 0 && dist <= range && (want !== 'heavy' || dist > 145))) input = { ...input, ...PRESS[want], x: ((PRESS[want].x ?? 0) * me.facing) as -1 | 0 | 1 }
        else if (free && want === 'heavy' && run.lit === 0 && dist <= 145) input = { ...input, x: -me.facing as -1 | 1 }
        else if (free && dist > range) input = { ...input, x: me.facing }
        // A button counts when it goes down, so let it up between tries.
        if (me.prev.a) input.a = false
      }
      stepClash(s, [input, dummyInput(s, 1, want === 'cut' ? 'ataca' : 'quieto')])
      const next = trackTrial(run, s)
      if (next.index !== run.index) reached.push(i)
      run = next
    }
    assert.equal(run.index, TRIALS.length, `${p1} se queda en «${TRIALS[run.index]?.name}» (${reached})`)
  }
})

test('a dropped combo does not count as finished', () => {
  const s = createClash({ p1: 'chicharro', p2: 'roncero', training: true })
  const at = TRIALS.findIndex(t => t.name === 'PRIMER COMBO')
  s.fighters[0].lastSlot = 'jab'; s.fighters[1].combo = 1
  s.events = [{ type: 'hit', player: 0, x: 0, y: 0 }]
  const half = trackTrial({ index: at, lit: 0 }, s)
  assert.deepEqual(half, { index: at, lit: 1 })
  s.events = []; s.fighters[1].combo = 0
  assert.deepEqual(trackTrial(half, s), { index: at, lit: 0 })
})
