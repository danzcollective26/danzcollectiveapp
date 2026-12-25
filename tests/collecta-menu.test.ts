import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { DEFAULT_RULES, STAGES } from '../src/arcade/arena/engine.ts'
import { MODES_FOR, PRESET_RULES, presetOf, rulesNote, whoPlays } from '../src/arcade/arena/presets.ts'
import { CHASE_MAPS } from '../src/arcade/chase/engine.ts'

test('the rules nobody touched are the normal ones, and quick only shortens the match', () => {
  assert.equal(presetOf(DEFAULT_RULES), 'normal')
  assert.equal(presetOf({ ...DEFAULT_RULES, golden: undefined }), 'normal')
  assert.equal(presetOf({ ...DEFAULT_RULES, ...PRESET_RULES.quick, stage: 'barra' }), 'quick')
  assert.equal(presetOf({ ...DEFAULT_RULES, roundMs: 90_000 }), 'mine')
  assert.equal(presetOf({ ...DEFAULT_RULES, players: 3 }), 'mine')
  assert.deepEqual({ ...PRESET_RULES.quick, wins: 3 }, PRESET_RULES.normal)
})
test('the note says what changes from the normal rules', () => {
  assert.match(rulesNote(DEFAULT_RULES), /3 rondas de 60 s, con todas las mejoras/)
  assert.match(rulesNote({ ...DEFAULT_RULES, wins: 1, revenge: false, players: 4 }), /una ronda de 60 s, sin revancha, 4 en pista/)
})
test('every mode has its place and goes back to the right question', () => {
  assert.deepEqual([...new Set([...MODES_FOR.one, ...MODES_FOR.two])].sort(), ['arena', 'campaign', 'chase', 'daily', 'solo'])
  for (const [mode, cpu, who] of [['arena', false, 'two'], ['chase', false, 'two'], ['chase', true, 'one'], ['solo', false, 'one'], ['campaign', true, 'one']] as const) assert.equal(whoPlays(mode, cpu), who)
})
test('every track and map has its picture', () => {
  for (const s of STAGES) assert.ok(existsSync(`public/arcade/collecta/track-arena-${s.id}.webp`), s.id)
  for (const m of CHASE_MAPS) assert.ok(existsSync(`public/arcade/collecta/track-chase-${m.id}.webp`), m.id)
})
