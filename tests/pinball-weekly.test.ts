import assert from 'node:assert/strict'
import test from 'node:test'
import { addsUp, cleanWeekly, daysLeft, markWeekly, weekOf, weeklyGoal, weeklyProgress } from '../src/arcade/pinball/weekly.ts'
import { TABLES } from '../src/arcade/pinball/tables.ts'
import { createPinball } from '../src/arcade/pinball/scoring.ts'

test('the week changes on Monday at midnight in Madrid, in winter and in summer', () => {
  const at = (iso: string) => Date.parse(iso)
  assert.equal(weekOf(at('2026-12-27T22:59:00Z')) + 1, weekOf(at('2026-12-27T23:00:00Z')))
  assert.equal(weekOf(at('2026-07-05T21:59:00Z')) + 1, weekOf(at('2026-07-05T22:00:00Z')))
  assert.equal(daysLeft(at('2026-12-27T12:00:00Z')), 1); assert.equal(daysLeft(at('2026-12-28T12:00:00Z')), 7)
})

test('every table has a goal each week, never the same two weeks running, and harder than its session mission', () => {
  for (const def of TABLES.filter(t => !t.draft)) for (let week = 2970; week < 2990; week++) {
    const goal = weeklyGoal(def.id, week), mission = def.missions.find(m => m.key === goal.key)
    assert.ok(goal.target > 0 && goal.label.length > 8); assert.notEqual(goal.label, weeklyGoal(def.id, week + 1).label)
    assert.equal(addsUp(goal), goal.key !== 'score')
    if (mission) assert.ok(goal.target >= mission.target, `${def.id}: ${goal.label}`)
    assert.equal(weeklyProgress(goal, createPinball()), 0)
  }
})

test('progress keeps the best session, counts a finished goal once and starts again the next week', () => {
  const week = 2971, goal = weeklyGoal('antro', week); let r = cleanWeekly(null, week)
  r = markWeekly(r, 'antro', goal.target - 1); assert.deepEqual(r.tables.antro, { best: goal.target - 1, done: false }); assert.equal(r.total, 0)
  assert.equal(markWeekly(r, 'antro', 0), r, 'a worse session changes nothing')
  r = markWeekly(r, 'antro', goal.target); assert.ok(r.tables.antro!.done); assert.equal(r.total, 1)
  assert.equal(markWeekly(r, 'antro', goal.target + 5).total, 1)
  const next = cleanWeekly(JSON.parse(JSON.stringify(r)), week + 1); assert.deepEqual(next.tables, {}); assert.equal(next.total, 1)
  assert.deepEqual(cleanWeekly({ week, tables: { antro: { best: 'x', done: 1 } }, total: -4 }, week), { week, tables: { antro: { best: 0, done: false } }, total: 0 })
})
