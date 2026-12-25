import test from 'node:test'
import assert from 'node:assert/strict'
import { CHASE_DURATION, CHASE_MAPS, chaseBlocked, createChase, dashChase, startChase, stepChase, type Chase, type ChaseConfig, type Vector } from '../src/arcade/chase/engine.ts'
import { CHASE_SKILLS, createChaseBot, thinkChase, type ChaseSkill } from '../src/arcade/chase/bot.ts'

const idle: Vector = { x: 0, y: 0 }
/** Stand-in for a person: full speed, late reactions, imperfect aim. */
const PERSON: ChaseSkill = { think: 280, pace: 1, wobble: .3, lead: .1, rest: 300, dash: .5, items: 120 }
function play(config: ChaseConfig, match: number, person: ChaseSkill | null) {
  let s: Chase = startChase(createChase(match, config)), a = createChaseBot(), b = createChaseBot()
  while (s.phase === 'playing') {
    const rival = thinkChase(s, 1, b, CHASE_SKILLS[config.cpu!]), me = person ? thinkChase(s, 0, a, person) : null
    b = rival.brain; if (me) a = me.brain
    if (me?.dash) s = dashChase(s, 0)
    if (rival.dash) s = dashChase(s, 1)
    s = stepChase(s, [me?.move ?? idle, rival.move], 32)
  }
  return s
}

test('the rival reaches a player who stands still on every map, whatever the level', () => {
  for (const map of CHASE_MAPS) for (const cpu of ['easy', 'normal', 'hard'] as const) {
    let s: Chase = { ...startChase(createChase(2, { map: map.id, mode: 'tag', items: false, cpu })) }, b = createChaseBot()
    while (s.tags === 0 && s.elapsed < 20_000) { const d = thinkChase(s, 1, b, CHASE_SKILLS[cpu]); b = d.brain; if (d.dash) s = dashChase(s, 1); s = stepChase(s, [idle, d.move], 16) }
    assert.equal(s.tags, 1, `${map.id} ${cpu}`)
  }
})
test('a decision never mutates the match, keeps to walking speed and repeats for the same moment', () => {
  const s = startChase(createChase(2, { map: 'cocina', mode: 'hot', items: true, cpu: 'hard' })), frozen = JSON.stringify(s)
  const one = thinkChase(s, 1, createChaseBot(), CHASE_SKILLS.hard), two = thinkChase(s, 1, createChaseBot(), CHASE_SKILLS.hard)
  assert.equal(JSON.stringify(s), frozen); assert.deepEqual(one, two); assert.ok(Math.hypot(one.move.x, one.move.y) <= 1.0001)
})
test('a hidden player is chased where they were last seen', () => {
  const s = startChase(createChase(2, { map: 'club', mode: 'tag', items: true, cpu: 'hard' })), brain = { ...createChaseBot(), seen: { x: 770, y: 60 } }
  s.players[0] = { ...s.players[0], x: 770, y: 540, hiddenUntil: 2500 }
  assert.ok(thinkChase(s, 1, brain, CHASE_SKILLS.hard).move.y < 0)
  s.players[0] = { ...s.players[0], hiddenUntil: 0 }
  assert.ok(thinkChase(s, 1, brain, CHASE_SKILLS.hard).move.y > 0)
})
test('after a capture the rival gives the player a moment to get away', () => {
  const s: Chase = { ...startChase(createChase(1, { map: 'club', mode: 'tag', items: false, cpu: 'normal' })), hunter: 1, tags: 1, lastTagAt: 0, elapsed: 100 }
  assert.deepEqual(thinkChase(s, 1, createChaseBot(), CHASE_SKILLS.normal).move, idle)
})
test('the winner of plain tag is whoever held the invoice for less time', () => {
  const s = play({ map: 'club', mode: 'tag', items: true, cpu: 'normal' }, 3, PERSON)
  assert.ok(Math.abs(s.held![0] + s.held![1] - CHASE_DURATION) < 1)
  assert.equal(s.winner, s.held![0] < s.held![1] ? 0 : 1)
  // The duel follows the same rule: idle players leave the opening hunter with the bill all match.
  let duel = startChase(createChase(1, { map: 'club', mode: 'tag', items: false }))
  while (duel.phase === 'playing') duel = stepChase(duel, [idle, idle], 1000)
  assert.deepEqual(duel.held, [CHASE_DURATION, 0]); assert.equal(duel.winner, 1)
  assert.equal(createChase(1, { map: 'club', mode: 'hot', items: true, cpu: 'easy' }).held, undefined)
})
test('the three levels are really different and nobody ends inside the scenery', () => {
  const held = (cpu: 'easy' | 'normal' | 'hard') => [1, 2, 3, 4].reduce((sum, match) => {
    const s = play({ map: CHASE_MAPS[match - 1].id, mode: 'tag', items: true, cpu }, match, PERSON)
    for (const p of s.players) assert.equal(chaseBlocked(p, CHASE_MAPS[match - 1].obstacles.filter(o => o.kind !== 'door')), false)
    return sum + s.held![1]
  }, 0)
  const easy = held('easy'), normal = held('normal'), hard = held('hard')
  assert.ok(easy > normal && normal > hard, `${easy} ${normal} ${hard}`)
})
