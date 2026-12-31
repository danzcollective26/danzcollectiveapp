import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dummyInput } from '../src/arcade/clash/ai.ts'
import { ARCADE_STEPS, arcadeLadder, arcadeResult, bossFor, climbOf, easeRung, parseArcade, rungLevel, type ArcadeSave } from '../src/arcade/clash/arcade.ts'
import { NO_INPUT, createClash, moveOf, stepClash, type ClashInput } from '../src/arcade/clash/engine.ts'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'
import { BEAT_TRIES, FIRST_LESSON, TRIALS, trackTrial, wantsAttack, type Trial, type TrialRun } from '../src/arcade/clash/trials.ts'

test('the arcade ladder meets the other 11 once and ends at the door with the boss', () => {
  for (const id of FIGHTER_IDS) {
    const ladder = arcadeLadder(id)
    assert.equal(ladder.length, ARCADE_STEPS)
    assert.deepEqual([id, ...ladder.map(r => r.rival)].sort(), [...FIGHTER_IDS].sort())
    assert.deepEqual(ladder.filter(r => r.boss), [{ rival: bossFor(id), boss: true, level: 0.9, difficulty: 'duro', stage: 'puerta' }])
    assert.ok(ladder.at(-1)!.boss)
    assert.equal(ladder[0].level, 0)
    // Always up, never a jump.
    ladder.forEach((r, i) => assert.ok(i === 0 || (r.level > ladder[i - 1].level && r.level - ladder[i - 1].level <= 0.2001)))
  }
})

test('losing keeps the rung, winning the last one crowns the fighter and keeps the best run', () => {
  let save: ArcadeSave = { climbs: {}, cleared: {} }
  save = arcadeResult(save, 'mesm', false)
  assert.deepEqual(climbOf(save, 'mesm'), { step: 0, continues: 1, losses: 1 })
  for (let i = 0; i < ARCADE_STEPS; i++) save = arcadeResult(save, 'mesm', true)
  assert.deepEqual(save, { climbs: {}, cleared: { mesm: 1 } })
  for (let i = 0; i < 3; i++) save = arcadeResult(save, 'mesm', false)
  for (let i = 0; i < ARCADE_STEPS; i++) save = arcadeResult(save, 'mesm', true)
  assert.equal(save.cleared.mesm, 1)
  assert.deepEqual(climbOf(save, 'alpixel'), { step: 0, continues: 0 })
})

test('a softer rival is only for this rung', () => {
  let save: ArcadeSave = { climbs: { mesm: { step: 5, continues: 0 } }, cleared: {} }
  save = arcadeResult(arcadeResult(save, 'mesm', false), 'mesm', false); assert.equal(climbOf(save, 'mesm').losses, 2)
  save = easeRung(save, 'mesm'); assert.deepEqual(climbOf(save, 'mesm'), { step: 5, continues: 2, ease: 1 })
  const rung = arcadeLadder('mesm')[5]
  assert.ok(Math.abs(rungLevel(rung, climbOf(save, 'mesm')) - (rung.level - 0.3)) < 1e-9)
  assert.ok(Math.abs(rungLevel(rung, { step: 5, continues: 1, losses: 1 }) - (rung.level - 0.1)) < 1e-9, 'every loss in a row already gives a little')
  save = arcadeResult(save, 'mesm', false); assert.deepEqual(climbOf(save, 'mesm'), { step: 5, continues: 3, losses: 1, ease: 1 }); assert.deepEqual(parseArcade(JSON.stringify(save)), save)
  save = arcadeResult(save, 'mesm', true); assert.deepEqual(climbOf(save, 'mesm'), { step: 6, continues: 3 })
  assert.equal(rungLevel(rung, { step: 5, continues: 9, ease: 9 }), 0)
})

test('a saved climb survives a reload and a broken one starts from zero', () => {
  const save: ArcadeSave = { climbs: { leonidas: { step: 7, continues: 2 } }, cleared: { monolito: 0 } }
  assert.deepEqual(parseArcade(JSON.stringify(save)), save)
  for (const raw of [null, '{', '[]', '7', '{"climbs":{"leonidas":{"step":99}},"cleared":{"nadie":1,"mesm":-2}}']) assert.deepEqual(parseArcade(raw), { climbs: {}, cleared: {} }, String(raw))
})

const PRESS: Record<string, Partial<ClashInput>> = { jab: { a: true }, beat: { a: true }, heavy: { x: 1, a: true }, low: { y: 1, a: true }, throw: { x: 1, a: true }, encore: { a: true }, super: { c: true }, special: { b: true } }

for (const [name, list] of [['every lesson, one after another', TRIALS], ['the first fight lesson', FIRST_LESSON]] as [string, Trial[]][]) test(`all 12 fighters can finish ${name}`, () => {
  for (const p1 of FIGHTER_IDS) {
    const s = createClash({ p1, p2: 'roncero', training: true })
    let run: TrialRun = { index: 0, lit: 0 }
    const reached: number[] = []
    for (let i = 0; i < 60 * 240 && run.index < list.length; i++) {
      const [me, rival] = s.fighters, want = list[run.index].steps[run.lit].slot, dist = Math.abs(rival.x - me.x)
      let input: ClashInput = { ...NO_INPUT }
      if (want === 'cut') {
        const hit = moveOf(rival)
        if (hit && rival.frame >= hit.startup - 4 && me.state !== 'blockstun') input = { ...input, x: -me.facing as -1 | 1 }
      } else if (want === 'block') input = { ...input, x: -me.facing as -1 | 1 }
      else {
        const cornered = me.x < 140 || me.x > 1260
        const range = want === 'throw' ? 125 : want === 'special' ? 150 : want === 'heavy' ? 170 : 130
        const chain = run.lit > 0 && me.contact === 'hit' && (want !== 'encore' || s.frame % 30 === 0), free = me.state === 'idle' || me.state === 'walk'
        if (chain || (free && run.lit === 0 && rival.state === 'idle' && s.frame % 30 === 0 && dist <= range && (want !== 'heavy' || dist > (cornered ? 130 : 145)))) input = { ...input, ...PRESS[want], x: ((PRESS[want].x ?? 0) * me.facing) as -1 | 0 | 1 }
        else if (free && want === 'heavy' && run.lit === 0 && dist <= 145 && !cornered) input = { ...input, x: -me.facing as -1 | 1 }
        else if (free && dist > range) input = { ...input, x: me.facing }
        else if (free && cornered && want === 'heavy' && run.lit === 0 && dist <= 130) input = { ...input, x: me.facing, y: -1 }
        // A button counts when it goes down, so let it up between tries.
        if (me.prev.a) input.a = false
        if (me.prev.b) input.b = false
      }
      stepClash(s, [input, dummyInput(s, 1, wantsAttack(list[run.index]) ? 'ataca' : 'quieto')])
      const next = trackTrial(run, s, list)
      if (next.index !== run.index) reached.push(i)
      run = next
    }
    assert.equal(run.index, list.length, `${p1} se queda en «${list[run.index]?.name}» (${reached})`)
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

test('the lesson about rhythm passes with two blows on the beat, and lets anybody go on after a while', () => {
  const s = createClash({ p1: 'chicharro', p2: 'roncero', training: true }), at = FIRST_LESSON.findIndex(t => t.name === 'AL RITMO')
  const hit = (onBeat: boolean, run: TrialRun) => { s.events = [{ type: 'hit', player: 0, x: 0, y: 0, onBeat }]; return trackTrial(run, s, FIRST_LESSON) }
  assert.deepEqual(hit(true, { index: at, lit: 0 }), { index: at + 1, lit: 0 })
  let run: TrialRun = { index: at, lit: 0 }
  for (let i = 1; i < BEAT_TRIES; i++) { run = hit(false, run); assert.equal(run.index, at) }
  assert.equal(hit(false, run).index, at + 1)
})
