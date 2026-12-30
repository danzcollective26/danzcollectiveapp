import test from 'node:test'
import assert from 'node:assert/strict'
import { createClash, stepClash, GUARD_MAX, HYPE_MAX, NO_INPUT } from '../src/arcade/clash/engine.ts'
import { FIGHTERS, FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'
import { RULES, dailyFor, dailyResult, dailyStars, dailyView, dayKey, holdDailyRule, parseDaily, shareDaily, startDailyRound, type DailyRule } from '../src/arcade/clash/daily.ts'
import { ENDINGS } from '../src/arcade/clash/endings.ts'
import { RIGS, reach, rigFor, rigName, settle } from '../src/arcade/clash/rig3d.ts'
import { fighterMotion } from '../src/arcade/clash/motion.ts'

const day = (n: number) => new Date(Date.UTC(2026, 11, 25) + n * 86_400_000).toISOString().slice(0, 10)
const withRule = (rule: DailyRule) => ({ ...dailyFor('2026-12-25'), rule })
const fight = (rule: DailyRule) => { const d = withRule(rule), s = createClash({ p1: d.fighters[0], p2: d.fighters[1] }); startDailyRound(s, d); return { d, s } }

test('the same day gives everybody the same challenge, and the year is varied', () => {
  assert.deepEqual(dailyFor('2026-12-25'), dailyFor('2026-12-25'))
  assert.equal(dayKey(new Date(2027, 0, 5, 23, 59)), '2027-01-05')
  const year = Array.from({ length: 366 }, (_, i) => dailyFor(day(i)))
  for (const d of year) assert.notEqual(d.fighters[0], d.fighters[1])
  for (let i = 1; i < year.length; i++) { assert.notEqual(year[i].fighters[0], year[i - 1].fighters[0]); assert.notEqual(year[i].rule, year[i - 1].rule) }
  assert.equal(new Set(year.map(d => d.fighters[0])).size, FIGHTER_IDS.length)
  assert.equal(new Set(year.map(d => d.fighters[1])).size, FIGHTER_IDS.length)
  assert.equal(new Set(year.map(d => d.stage)).size, 3)
  // A fighter meets several rules, not always the same one.
  for (const id of FIGHTER_IDS) assert.ok(new Set(year.filter(d => d.fighters[0] === id).map(d => d.rule)).size >= 4, id)
  assert.equal(dailyFor('2026-12-26').difficulty, 'normal') // Saturday
  assert.equal(dailyFor('2026-12-25').difficulty, 'facil')
})

test('each rule does what its text says', () => {
  const half = fight('mitad'); assert.equal(half.s.fighters[0].hp, Math.round(FIGHTERS[half.s.fighters[0].def].health / 2)); assert.equal(half.s.fighters[1].hp, Math.round(FIGHTERS[half.s.fighters[1].def].health / 2))
  const drop = fight('drop'); assert.deepEqual(drop.s.fighters.map(f => f.hype), [HYPE_MAX, HYPE_MAX])
  assert.equal(fight('crono').s.timer, 25 * 60)
  const under = fight('debajo'); assert.deepEqual(under.s.fighters.map(f => f.rounds), [0, 1])
  const glass = fight('cristal'); holdDailyRule(glass.s, glass.d, NO_INPUT); for (const f of glass.s.fighters) assert.ok(f.guard <= GUARD_MAX * 0.4)
  const only = fight('golpes'); assert.equal(holdDailyRule(only.s, only.d, { ...NO_INPUT, a: true, b: true }).b, false)
  assert.equal(Object.keys(RULES).length, 6)
  // The rule comes back in the second round.
  half.s.phase = 'fight'; half.s.timer = 1
  let again = false
  for (let i = 0; i < 400 && !again; i++) { stepClash(half.s, [NO_INPUT, NO_INPUT]); if (half.s.events.some(e => e.type === 'round')) { startDailyRound(half.s, half.d); again = true } }
  assert.ok(again); assert.equal(half.s.fighters[0].hp, Math.round(FIGHTERS[half.s.fighters[0].def].health / 2))
})

test('stars, tries and streak', () => {
  const { d, s } = fight('debajo')
  s.winner = 1; assert.equal(dailyStars(s, d), 0)
  s.winner = 0; assert.equal(dailyStars(s, d), 3) // the round given to the rival does not count as lost
  s.fighters[0].hp = 1; assert.equal(dailyStars(s, d), 2)
  s.fighters[1].rounds = 2; assert.equal(dailyStars(s, d), 1)
  let save = parseDaily(null)
  save = dailyResult(save, day(0), 0); assert.deepEqual(dailyView(save, day(0)), { stars: 0, tries: 1, streak: 1 }, 'losing also counts')
  save = dailyResult(save, day(0), 2); save = dailyResult(save, day(0), 1); assert.deepEqual(dailyView(save, day(0)), { stars: 2, tries: 3, streak: 1 })
  save = dailyResult(save, day(1), 1); assert.deepEqual(dailyView(save, day(1)), { stars: 1, tries: 1, streak: 2 })
  assert.equal(dailyView(save, day(2)).streak, 2); assert.equal(dailyView(save, day(3)).streak, 2, 'one missed day is forgiven'); assert.equal(dailyView(save, day(4)).streak, 0)
  const forgiven = dailyResult(save, day(3), 0); assert.equal(forgiven.streak, 3); assert.equal(forgiven.pardon, day(3))
  assert.equal(dailyResult(forgiven, day(5), 1).streak, 1, 'only one a week')
  let week = forgiven; for (let n = 4; n <= 9; n++) week = dailyResult(week, day(n), 1)
  assert.equal(dailyResult(week, day(11), 1).streak, 10, 'a week later there is another')
  assert.equal(dailyResult(save, day(4), 1).streak, 1)
  const quit = dailyResult(save, day(2), 0, false); assert.deepEqual(dailyView(quit, day(2)), { stars: 0, tries: 1, streak: 2 }, 'giving up spends the try and nothing else')
  assert.equal(dailyResult(quit, day(2), 0).streak, 3)
  assert.equal(parseDaily('{"day":"2026-12-24","streak":4,"won":"2026-12-24"}').last, '2026-12-24', 'older saves keep their streak')
  assert.deepEqual(parseDaily(JSON.stringify(save)), save)
  assert.equal(parseDaily('{"stars":99,"day":"x"}').stars, 3); assert.equal(parseDaily('nope').tries, 0)
  assert.match(shareDaily(d, { stars: 2, tries: 1, streak: 3 }), /25\/12[\s\S]*★★☆ en 1 intento · racha de 3 días/)
})

test('every fighter has an ending of their own', () => {
  assert.equal(new Set(FIGHTER_IDS.map(id => ENDINGS[id].title)).size, FIGHTER_IDS.length)
  for (const id of FIGHTER_IDS) { assert.equal(ENDINGS[id].lines.length, 3); assert.ok(ENDINGS[id].lines.join(' ').includes(FIGHTERS[id].name), id) }
})

test('3D bodies: limbs keep their length and every state has a pose', () => {
  for (const to of [[10, 0, 0], [500, 20, 3], [0, 0, 0], [0, -80, 40]] as [number, number, number][]) {
    const { joint, end } = reach([0, 0, 0], to, 72, 70, [1, 0.1, 0]), d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    if (to[0] || to[1]) { assert.ok(Math.abs(d([0, 0, 0], joint) - 72) < 0.01); assert.ok(Math.abs(d(joint, end) - 70) < 0.01) }
    assert.ok([...joint, ...end].every(Number.isFinite))
  }
  for (const id of FIGHTER_IDS) {
    const f = createClash({ p1: id, p2: id, training: true }).fighters[0]
    for (const state of ['idle', 'walk', 'crouch', 'jump', 'hitstun', 'blockstun', 'knockdown', 'ko', 'win', 'dash', 'backdash', 'dizzy', 'land'] as const) for (const frame of [0, 5, 40]) {
      Object.assign(f, { state, frame }); const m = fighterMotion(f, frame, false), name = rigName(f, m)
      assert.ok(RIGS[name], `${id} ${state}`); assert.ok(Object.values(settle(rigFor(f, m), m, f)).every(Number.isFinite))
    }
    f.state = 'attack'
    for (const move of Object.keys(FIGHTERS[id].moves) as (keyof typeof FIGHTERS[typeof id]['moves'])[]) for (let frame = 0; frame < 60; frame += 3) { Object.assign(f, { move, frame }); assert.ok(RIGS[rigName(f, fighterMotion(f, frame, false))], `${id} ${move}`) }
  }
})
