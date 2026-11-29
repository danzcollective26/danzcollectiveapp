import { test } from 'node:test'
import assert from 'node:assert/strict'
import { starsFor, isNewRecord, shouldShowGuide } from '../src/arcade/arcadeProgress.ts'
import { jackResultLine, JACK_GUIDE, GROOVE_GUIDE, COLLECTA_GUIDE, DANZPORTER_GUIDE } from '../src/arcade/arcadeGuides.ts'

test('stars follow ascending thresholds', () => {
  assert.equal(starsFor(0, [50, 150, 300]), 0)
  assert.equal(starsFor(50, [50, 150, 300]), 1)
  assert.equal(starsFor(299, [50, 150, 300]), 2)
  assert.equal(starsFor(900, [50, 150, 300]), 3)
})

test('a record needs a positive score above the previous best', () => {
  assert.equal(isNewRecord(0, 0), false)
  assert.equal(isNewRecord(10, 0), true)
  assert.equal(isNewRecord(10, 10), false)
})

test('the guide opens once per game unless forced', () => {
  const seen = { getItem: (k: string) => (k === 'danz-guide-jack-v1' ? '1' : null) }
  assert.equal(shouldShowGuide('jack', seen, ''), false)
  assert.equal(shouldShowGuide('groove', seen, ''), true)
  assert.equal(shouldShowGuide('jack', seen, '?guia=1'), true)
  assert.equal(shouldShowGuide('jack', { getItem: () => { throw new Error('blocked') } }, ''), false)
})

test('every guide has 1–3 short steps and Jack always has a line', () => {
  for (const guide of [JACK_GUIDE, GROOVE_GUIDE, COLLECTA_GUIDE, DANZPORTER_GUIDE]) {
    assert.ok(guide.length >= 1 && guide.length <= 3)
    for (const step of guide) assert.ok(step.text.length <= 140, step.title)
  }
  for (const [score, best] of [[0, 0], [5, 100], [80, 100], [120, 100]]) assert.ok(jackResultLine(score, best).length > 0)
})
