import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createArena, stageFor, DEFAULT_RULES, ROTATION, type ArenaRules } from '../src/arcade/arena/engine.ts'
import { CAMPAIGN, campaignSetup, recordCampaignTry, totalStars, parseRules, ASSIST, COACH_STEPS } from '../src/arcade/arena/collectaSession.ts'
import { SKINS, LOOK_COLORS, DANCES, unlocked } from '../src/arcade/arena/crew.ts'
import { createChase, startChase, stepChase, dashChase, DASH_COOLDOWN, COMEBACK_COOLDOWN, CHASE_DURATION, type Chase } from '../src/arcade/chase/engine.ts'

test('looks with a star price open only with enough campaign stars, the rest stay free', () => {
  const all = [...SKINS, ...LOOK_COLORS, ...DANCES]
  assert.ok(all.filter(i => !i.stars).every(i => unlocked(i, 0)))
  assert.ok(all.some(i => i.stars) && all.filter(i => i.stars).every(i => !unlocked(i, i.stars! - 1) && unlocked(i, i.stars!)))
  assert.ok(all.every(i => (i.stars ?? 0) <= CAMPAIGN.length * 3), 'every unlock is reachable')
  assert.equal(totalStars({ '1-1': 3, '1-2': 2 }), 5)
})

test('help from the house is opt-in and only touches P1; the tutorial night is flagged', () => {
  const level = CAMPAIGN[3]
  assert.equal(campaignSetup(level).assist, undefined)
  assert.deepEqual(campaignSetup(level, true).assist, { ...ASSIST })
  assert.deepEqual(campaignSetup(level, true).boost, level.boost)
  assert.equal(recordCampaignTry('x-test', false)['x-test'], 1)
  assert.equal(campaignSetup(CAMPAIGN[0]).tutorial, true)
  assert.equal(campaignSetup(CAMPAIGN[0]).rules.roundMs, 120_000)
  assert.equal(COACH_STEPS.length, 5)
})

test('vetoed stages never come up in the rotation, and a full veto falls back to all stages', () => {
  const rules: ArenaRules = { ...DEFAULT_RULES, stage: 'rotation', banned: ['barra', 'cabina'] }
  for (let seed = 0; seed < 20; seed++) for (let round = 1; round <= 7; round++) assert.ok(!['barra', 'cabina'].includes(stageFor(rules, seed, round).id))
  assert.equal(createArena(1, 1, [0, 0], rules).stage!.id === 'barra', false)
  assert.deepEqual(parseRules({ ...rules, banned: ['nope', 'almacen'] }).banned, [null, 'almacen'])
  assert.equal(parseRules({ ...rules, banned: [null, null] }).banned, undefined)
  assert.ok(ROTATION.includes(stageFor({ ...rules, banned: ['club', 'club'] }, 3, 1).id))
})

function finish(s: Chase, leader: 0 | 1): Chase {
  // Give the leader a point and let the clock run out.
  s = { ...s, players: s.players.map((p, i) => i === leader ? { ...p, score: p.score + 1 } : p) as Chase['players'] }
  while (s.phase === 'playing') s = stepChase(s, [{ x: 0, y: 0 }, { x: 0, y: 0 }], 1000)
  return s
}
test('chase best of 3 keeps the series, gives the round loser a faster sprint and ends at two wins', () => {
  let s = startChase(createChase(1, { map: 'club', mode: 'tag', items: false, bestOf: 3 }))
  assert.deepEqual(s.series, [0, 0])
  s = finish(s, 0)
  assert.equal(s.elapsed, CHASE_DURATION); assert.deepEqual(s.series, [1, 0]); assert.equal(s.seriesOver, false)
  s = startChase(s)
  assert.equal(s.phase, 'playing'); assert.deepEqual(s.series, [1, 0]); assert.equal(s.comeback, 1); assert.equal(s.seriesRound, 2)
  assert.equal(dashChase(s, 1).players[1].dashReadyAt, COMEBACK_COOLDOWN)
  assert.equal(dashChase(s, 0).players[0].dashReadyAt, DASH_COOLDOWN)
  s = finish(s, 0)
  assert.deepEqual(s.series, [2, 0]); assert.equal(s.seriesOver, true)
  s = startChase(s)
  assert.deepEqual(s.series, [0, 0]); assert.equal(s.comeback, undefined)
  // Single matches keep the old behaviour.
  assert.equal(startChase(createChase(1, { map: 'club', mode: 'tag', items: false })).series, undefined)
})
