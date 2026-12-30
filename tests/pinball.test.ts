import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BALL_SAVE_MS, COMBO_MS, COMBO_POINTS, SUPER, ballBonus, createPinball, drain, hit, laneChange, launch, multiplierFor, displayLines, modeShots, nudge, readyBall, shotLights, skillPoints } from '../src/arcade/pinball/scoring.ts'

const playing = (now = 0) => launch(readyBall(createPinball()), now)

test('base points follow the design table and pop bumpers grow to 1.000', () => {
  let s = playing()
  s = hit(s, 'sling', 10); assert.equal(s.score, 110)
  for (let i = 0; i < 100; i++) s = hit(s, 'pop', 20)
  const before = s.score; s = hit(s, 'pop', 30); assert.equal(s.score - before, 1000)
})

test('major shots within 4 s build the chain into the multiplier', () => {
  assert.deepEqual([1, 3, 5, 8, 12].map(multiplierFor), [1, 2, 3, 4, 5])
  let s = playing()
  for (let i = 0; i < 5; i++) s = hit(s, 'ramp', i * 3000)
  assert.equal(s.chain, 5); assert.equal(s.multiplier, 3)
  s = hit(s, 'loop', 5 * 3000 + 4100); assert.equal(s.chain, 1, 'a gap over 4 s breaks the chain'); assert.equal(s.multiplier, 3, 'the multiplier is kept until the drain')
})

test('drop bank and J-K-O light the jackpots; a bank starts the mode', () => {
  let s = playing()
  for (let bank = 0; bank < 2; bank++) for (let i = 0; i < 4; i++) s = hit(s, 'drop', bank * 1000 + i, i)
  assert.equal(s.banks, 2); assert.equal(s.miniLit, true); assert.ok(s.rage)
  const before = s.score; s = hit(s, 'ramp', 3000)
  assert.ok(s.score - before >= 7500 * 2 + 50_000, 'Mini Jackpot paid on top of the shot'); assert.equal(s.minis, 1)
  for (const i of [0, 1, 2]) s = hit(s, 'jko', 4000 + i, i)
  assert.equal(s.superLit, true)
})

test('ball save, bonus, tilt and three balls', () => {
  let s = playing(0)
  s = drain(s, BALL_SAVE_MS - 1); assert.equal(s.phase, 'launch'); assert.equal(s.ball, 1, 'ball save keeps the ball')
  s = launch(s, 10_000); s = hit(s, 'ramp', 10_500); s = hit(s, 'loop', 11_000)
  const bonus = ballBonus(s); assert.ok(bonus > 0)
  const scored = s.score; s = drain(s, 30_000); assert.equal(s.ball, 2); assert.equal(s.score, scored + bonus)
  s = launch(s, 31_000); for (let i = 0; i < 4; i++) s = nudge(s)
  assert.equal(s.phase, 'tilt'); assert.equal(hit(s, 'ramp', 32_000).score, s.score, 'no points while tilted')
  const tilted = s.score; s = drain(s, 40_000); assert.equal(s.score, tilted, 'tilt loses the bonus'); assert.equal(s.ball, 3)
  s = drain(launch(s, 50_000), 60_000); assert.equal(s.phase, 'over')
})

test('each venue table brings its own words, drop bank and unlock rule', async () => {
  const { TABLES, tableById, isUnlocked, rankFor } = await import('../src/arcade/pinball/tables.ts')
  const antro = tableById('antro'), amazonia = tableById('amazonia')
  assert.deepEqual(TABLES.slice(0, 2).map(t => t.id), ['antro', 'amazonia'], 'table 1 is the antro, table 2 Amazonia')
  assert.ok(amazonia.layout.pops.length > antro.layout.pops.length && amazonia.layout.drops.count > antro.layout.drops.count, 'Amazonia is bigger')
  assert.equal(isUnlocked(amazonia, () => 0), false)
  assert.equal(isUnlocked(amazonia, id => id === 'antro' ? antro.ranks[1] : 0), true, 'PLATA on the antro opens Amazonia')
  assert.equal(isUnlocked(amazonia, () => 0, true), true, 'the test route opens every table')
  assert.equal(rankFor(antro, antro.ranks[0] - 1), -1); assert.equal(rankFor(antro, antro.ranks[2]), 2)

  let s = launch(readyBall(createPinball(0, amazonia.text, amazonia.layout.drops.count)), 0)
  assert.equal(s.drops.length, 5)
  for (let i = 0; i < 5; i++) s = hit(s, 'drop', 100 + i, i)
  assert.equal(s.banks, 1, 'five targets complete the Amazonia bank')
  s = hit(s, 'saucer', 1000); assert.deepEqual(s.jko, [true, false, false], 'the jaguar cave spots a letter')
  s = hit(s, 'saucer', 3000); s = hit(s, 'saucer', 5000)
  assert.equal(s.lockLit, true); assert.equal(s.superLit, false, 'letters light one thing at a time'); assert.match(s.message, /A-M-Z/)
})

test('missions pay 100.000 once per session', async () => {
  const { tableById } = await import('../src/arcade/pinball/tables.ts')
  const antro = tableById('antro')
  let s = launch(readyBall(createPinball(0, antro.text, antro.layout.drops.count, antro.missions)), 0)
  for (const i of [0, 1, 2]) s = hit(s, 'jko', i * 10, i)
  assert.equal(s.missionsDone[0], true); assert.ok(s.events.some(e => /MISIÓN CUMPLIDA/.test(e.text)))
  const after = s.score
  for (const i of [0, 1, 2]) s = hit(s, 'jko', 1000 + i * 10, i)
  // The second set also starts multiball and reaches level 2 (flat 25.000 × level), but no second mission bonus.
  assert.ok(s.score - after - 25_000 * s.level < 100_000, 'the bonus is paid once')
})

test('the second set of letters starts a three-ball multiball with double points', async () => {
  const { drainExtra } = await import('../src/arcade/pinball/scoring.ts')
  let s = playing()
  for (let set = 0; set < 2; set++) for (const i of [0, 1, 2]) s = hit(s, 'jko', set * 100 + i, i)
  assert.equal(s.extraBalls, 2); assert.match(s.message, /MULTIBALL/)
  const before = s.score; s = hit(s, 'sling', 1000); assert.equal(s.score - before, 110 * 2 * 1.25, 'double points (the two sets also reached level 2: +25 %)')
  s = drainExtra(s, 60_000); s = drainExtra(s, 60_000); assert.equal(s.extraBalls, 0); assert.equal(s.ball, 1, 'extra drains never cost a ball')
  assert.equal(drainExtra(s, 60_000), s)
})

test('levels rise with progress: faster game, shorter ball save, side lanes open, more points', async () => {
  const { LEVELS, levelFor, levelInfo } = await import('../src/arcade/pinball/scoring.ts')
  const base = { letterSets: 0, banks: 0, saucers: 0, bestChain: 0, rages: 0, ragesDone: 0, supers: 0, minis: 0, multiballs: 0 }
  assert.equal(levelFor(base), 1)
  assert.equal(levelFor({ ...base, letterSets: 1, banks: 1 }), 2)
  assert.equal(levelFor({ ...base, letterSets: 2, banks: 1, ragesDone: 1 }), 3)
  assert.equal(levelFor({ ...base, letterSets: 5, banks: 4, ragesDone: 3 }), 4)
  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(LEVELS[i].speed > LEVELS[i - 1].speed && LEVELS[i].saveMs <= LEVELS[i - 1].saveMs, 'each level is harder')
  }
  assert.equal(levelInfo(1).leftOpen || levelInfo(1).rightOpen, false, 'level 1 keeps both side lanes closed')
  assert.ok(levelInfo(3).mover > 0 && levelInfo(2).mover === 0, 'the moving target comes out at level 3')

  let s = launch(readyBall(createPinball()), 0)
  for (let set = 0; set < 2; set++) for (const i of [0, 1, 2]) s = hit(s, 'jko', set * 1000 + i * 10, i)
  assert.equal(s.level, 2, 'two letter sets reach level 2')
  const before = s.score
  s = hit(s, 'sling', 5000)
  assert.equal(s.score - before, Math.round(110 * 1.25 * 2), 'level 2 pays 25 % more (×2 while multiball runs)')
  s = drain(s, 99_999)
  assert.equal(s.level, 2, 'the level stays for the rest of the session')
  s = launch(s, 100_000); assert.equal(s.ballSaveUntil, 100_000 + LEVELS[1].saveMs)
})

test('Shangó: the raised ramp climbs, stays up, lands at its exit and scores as a ramp shot', async () => {
  const { tableById, rampGeometry, isUnlocked } = await import('../src/arcade/pinball/tables.ts')
  const nave = tableById('shango'), amazonia = tableById('amazonia')
  assert.equal(nave.id, 'shango'); assert.ok(nave.layout.ramp, 'table 3 has the raised ramp')
  assert.equal(isUnlocked(nave, id => id === 'amazonia' ? amazonia.ranks[1] : 0), true, 'PLATA on Amazonia opens Shangó')
  assert.equal(isUnlocked(nave, () => 0), false)
  const g = rampGeometry(nave.layout.ramp!), path = nave.layout.ramp!.path
  assert.equal(g.height(0), 0); assert.equal(g.height(g.total), 0); assert.equal(g.height(g.total / 2), nave.layout.ramp!.height)
  assert.deepEqual(g.at(0), { x: path[0][0], y: path[0][1] }); assert.deepEqual(g.at(g.total), { x: path.at(-1)![0], y: path.at(-1)![1] })
  let s = launch(readyBall(createPinball(0, nave.text, nave.layout.drops.count, nave.missions)), 0)
  for (let i = 0; i < 3; i++) s = hit(s, 'skyramp', 10_000 * (i + 1))
  assert.equal(s.counts.skyramps, 3); assert.equal(s.stats.ramps, 3, 'it counts for the end-of-ball bonus')
  assert.equal(s.missionsDone[0], true, 'three ramps complete the first mission')
})

test('deeper rules: skill shot, ball lock to multiball with jackpots, extra ball and the wizard mode', async () => {
  const { tableById } = await import('../src/arcade/pinball/tables.ts')
  const { cycleSkill, JACKPOT, WIZARD_MS } = await import('../src/arcade/pinball/scoring.ts')
  const antro = tableById('antro')
  // Skill shot: the letter lit when the ball is launched pays if it is hit within 5 s.
  let s = readyBall(createPinball(0, antro.text, antro.layout.drops.count, antro.missions))
  s = cycleSkill(s); assert.equal(s.skill, 1)
  s = launch(s, 0)
  let before = s.score; s = hit(s, 'jko', 1000, 1)
  assert.ok(s.score - before >= skillPoints(0), 'skill shot paid'); assert.match(s.message, /SKILL SHOT/)
  // Lock: a letter set lights it, two saucer visits lock two balls and start multiball.
  for (const i of [0, 2]) s = hit(s, 'jko', 2000 + i, i)
  assert.equal(s.lockLit, true); assert.equal(s.extraBalls, 0, 'tables with a saucer do not start multiball from letters alone')
  s = hit(s, 'saucer', 4000); assert.equal(s.locks, 1); assert.match(s.message, /BLOQUEADA/)
  for (const i of [0, 1, 2]) s = hit(s, 'jko', 5000 + i, i)
  s = hit(s, 'saucer', 9000); assert.equal(s.extraBalls, 2); assert.match(s.message, /MULTIBALL/)
  before = s.score; s = hit(s, 'loop', 10_000)
  assert.ok(s.score - before >= JACKPOT, 'major shots pay jackpots during multiball'); assert.match(s.message, /JACKPOT/)
  // Ball save gives the ball back once, with a short save after the automatic relaunch.
  let b = launch(readyBall(createPinball(0, antro.text)), 0)
  b = drain(b, 1000); assert.equal(b.phase, 'launch'); assert.equal(b.shootAgain, true); assert.match(b.message, /BOLA SALVADA/)
  b = launch(b, 2000); assert.equal(b.ballSaveUntil, 0, 'each ball is saved once')
  b = drain(b, 2500); assert.equal(b.ball, 2)
  // Wizard: two multiballs, one completed mode and four letter sets.
  const early = hit({ ...s, counts: { ...s.counts, ragesDone: 1, letterSets: 4 } }, 'sling', 20_000); assert.equal(early.wizard, null, 'one multiball is not enough')
  let w = { ...s, counts: { ...s.counts, multiballs: 2, ragesDone: 1, letterSets: 4 } }
  w = hit(w, 'sling', 20_000); assert.ok(w.wizard && w.wizard.until === 20_000 + WIZARD_MS); assert.match(w.message, /AFTER HASTA EL AMANECER/)
  // Extra ball after three missions, once.
  let e = launch(readyBall(createPinball(0, antro.text, 4, antro.missions)), 0)
  e = { ...e, missionsDone: [true, true, false, false], counts: { ...e.counts, rages: 1 } }
  e = hit(e, 'sling', 100); assert.equal(e.balls, 4); assert.equal(e.extraGiven, true)
})

test('top lanes: lane change moves the lit lanes and completing them raises the bonus multiplier', () => {
  let s = playing()
  s = hit(s, 'toplane', 10, 0)
  assert.deepEqual(s.topLanes, [true, false, false])
  s = laneChange(s, 1)
  assert.deepEqual(s.topLanes, [false, true, false])
  s = laneChange(s, -1); s = laneChange(s, -1)
  assert.deepEqual(s.topLanes, [false, false, true])
  s = hit(s, 'toplane', 20, 0); s = hit(s, 'toplane', 30, 1)
  assert.deepEqual(s.topLanes, [false, false, false])
  assert.equal(s.bonusX, 2)
  s = hit(s, 'loop', 40)
  const bonus = ballBonus(s)
  assert.equal(bonus, ballBonus({ ...s, bonusX: 1 }) * 2)
  const next = drain({ ...s, ballSaveUntil: 0 }, 50)
  assert.equal(next.bonusX, 1)
})

test('Shangó: RAYO then TRUENO in a row pays the lightning combo once', async () => {
  const { tableById } = await import('../src/arcade/pinball/tables.ts')
  const start = () => launch(readyBall(createPinball(0, tableById('shango').text)), 0)
  let s = hit(start(), 'skyramp', 10_000, 0)
  const same = hit(s, 'skyramp', 12_000, 0), cross = hit(s, 'skyramp', 12_000, 1), late = hit(s, 'skyramp', 10_000 + COMBO_MS + 1, 1)
  assert.match(cross.message ?? '', /RELÁMPAGO/)
  assert.ok(cross.score - same.score >= COMBO_POINTS, 'the other ramp pays the combo')
  assert.doesNotMatch(late.message ?? '', /RELÁMPAGO/, 'too late')
})

test('the skill shot also counts on the blinking top lane, once', () => {
  const s = launch({ ...readyBall(createPinball()), skill: 1 }, 0)
  const first = hit(s, 'toplane', 500, s.skill)
  assert.match(first.message ?? '', /SKILL SHOT/); assert.ok(first.score >= skillPoints(0))
  assert.ok(hit(first, 'toplane', 600, s.skill).score - first.score < skillPoints(0), 'only once')
})

test('each venue is bigger and harder than the one before', async () => {
  const { TABLES, LANE_STUBS } = await import('../src/arcade/pinball/tables.ts')
  const { levelInfo } = await import('../src/arcade/pinball/scoring.ts')
  const venues = TABLES.filter(t => t.order < 9).sort((a, b) => a.order - b.order)
  assert.ok(venues.length >= 3)
  for (let i = 1; i < venues.length; i++) {
    const a = venues[i - 1], b = venues[i]
    assert.ok((b.layout.extra ?? 0) > (a.layout.extra ?? 0), `${b.id} is taller than ${a.id}`)
    assert.ok(b.layout.pops.length > a.layout.pops.length || (b.layout.upperFlippers?.length ?? 0) > (a.layout.upperFlippers?.length ?? 0), `${b.id} has more to hit`)
    assert.ok((b.layout.flipperLen ?? 56) < (a.layout.flipperLen ?? 56), `${b.id} has a wider drain`)
    for (let level = 1; level <= 4; level++) {
      const x = levelInfo(level, a.tier), y = levelInfo(level, b.tier)
      assert.ok(y.speed > x.speed && y.saveMs <= x.saveMs, `${b.id} level ${level} is faster, with less ball save`)
    }
    assert.ok(Number(levelInfo(1, b.tier).leftOpen) + Number(levelInfo(1, b.tier).rightOpen) > Number(levelInfo(1, a.tier).leftOpen) + Number(levelInfo(1, a.tier).rightOpen))
  }
  // The ball (18 px wide) must fit between a lane deflector and the inner rail, or it would get stuck there.
  for (const [[, , x, y], rail] of [[LANE_STUBS[0], 40], [LANE_STUBS[1], 286]] as const) assert.ok(Math.hypot(x - rail, y - 456) - 8 > 18)
  // Every element stays inside its table.
  for (const { layout: L } of venues) for (const q of [...L.pops, ...(L.upperFlippers ?? [])]) assert.ok(q.y > -(L.extra ?? 0) + 60 && q.x > 20 && q.x < 310)
})

test('bosses: only the bigger venues have one, each takes more hits, pays, rests and comes back tougher', async () => {
  const { tableById } = await import('../src/arcade/pinball/tables.ts')
  const { BOSS_BONUS, BOSS_REST_MS, bossLeft } = await import('../src/arcade/pinball/scoring.ts')
  assert.equal(tableById('antro').layout.boss, undefined)
  const am = tableById('amazonia'), sh = tableById('shango')
  assert.ok(sh.layout.boss!.hits > am.layout.boss!.hits && sh.layout.boss!.speed > am.layout.boss!.speed)
  const hits = am.layout.boss!.hits
  let s = launch(readyBall(createPinball(0, am.text, am.layout.drops.count, am.missions, am.tier, hits)), 0)
  for (let i = 1; i < hits; i++) { s = hit(s, 'boss', i * 1000); assert.equal(bossLeft(s, i * 1000), hits - i) }
  const before = s.score
  s = hit(s, 'boss', 10_000)
  assert.ok(s.score - before >= BOSS_BONUS * hits); assert.match(s.message, /EL CAIMÁN DERROTADO/); assert.equal(s.counts.bosses, 1); assert.equal(s.superLit, true)
  assert.equal(bossLeft(s, 11_000), 0); assert.equal(hit(s, 'boss', 11_000), s, 'nothing to hit while it is away')
  assert.equal(bossLeft(s, 10_000 + BOSS_REST_MS), hits + 1, 'it comes back with one more hit')
  s = hit(s, 'boss', 10_000 + BOSS_REST_MS); assert.equal(s.bossHp, hits)
  assert.equal(bossLeft(createPinball(), 1e9), 0, 'a table without a boss never shows one')
})

test('a jackpot pays whatever the last call-out said, and the saucer needs a ramp in between', async () => {
  const { tableById } = await import('../src/arcade/pinball/tables.ts')
  const antro = tableById('antro')
  let s = launch(readyBall(createPinball(0, antro.text, antro.layout.drops.count)), 0)
  s = { ...s, locks: 1, lockLit: true }
  s = hit(s, 'saucer', 10); assert.equal(s.extraBalls, 2); assert.equal(s.jackpots, 0, 'the lock that starts it pays none')
  for (let i = 0; i < 3; i++) s = hit(s, 'ramp', 1000 * (i + 1))
  assert.equal(s.jackpots, 3)
  s = hit(s, 'saucer', 5000); assert.equal(s.jackpots, 4)
  s = hit(s, 'saucer', 7000); assert.equal(s.jackpots, 4); assert.equal(shotLights(s, 7000).saucer, null)
  s = hit(s, 'loop', 8000); s = hit(s, 'saucer', 9000); assert.equal(s.jackpots, 6)
})

test('the bonus and the tilt are told before the next ball', () => {
  let s = playing(); s = hit(s, 'ramp', 20_000); s = drain(s, 30_000)
  assert.deepEqual(s.events.map(e => e.event), ['bonus', 'ball']); assert.match(s.message, /BONUS/)
  s = launch(s, 31_000); for (let i = 0; i < 4; i++) s = nudge(s, 31_000)
  s = drain(s, 60_000); assert.deepEqual(s.events.map(e => e.event), ['lostBall', 'ball'])
})

test('the tilt meter cools down: spaced nudges never tilt', () => {
  let s = playing(); for (let i = 0; i < 12; i++) s = nudge(s, i * 5000)
  assert.equal(s.phase, 'playing')
  for (let i = 0; i < 4; i++) s = nudge(s, 100_000 + i * 100)
  assert.equal(s.phase, 'tilt')
})

test('one bank opens the mode; it asks for four, five and then six shots, and the saucer counts', () => {
  assert.deepEqual([0, 1, 2, 5].map(modeShots), [4, 5, 6, 6])
  let s = playing(); for (let i = 0; i < 4; i++) s = hit(s, 'drop', i, i)
  assert.ok(s.rage); assert.equal(s.rage!.hits, 0); assert.equal(shotLights(s, 10).ramp, 'mode')
  s = hit(s, 'ramp', 10_000); s = hit(s, 'saucer', 12_000); s = hit(s, 'ramp', 20_000); assert.ok(s.rage)
  s = hit(s, 'ramp', 30_000); assert.equal(s.rage, null); assert.equal(s.counts.ragesDone, 1); assert.ok(s.events.some(e => e.event === 'modeDone'))
  const before = s.score; s = hit(s, 'loop', 40_000); assert.ok(s.score - before >= SUPER)
})

test('every text of the display fits in its 128 dots, on every table', async () => {
  const { TABLES, tableById } = await import('../src/arcade/pinball/tables.ts')
  const { dmdWidth } = await import('../src/arcade/pinball/dmdFont.ts')
  const { drainExtra } = await import('../src/arcade/pinball/scoring.ts')
  const kinds = ['drop', 'ramp', 'loop', 'jko', 'saucer', 'boss', 'skyramp', 'toplane', 'kickback', 'pop'] as const
  let seed = 5; const rnd = (n: number) => (seed = (seed * 16807) % 2147483647) % n
  const seen = new Set<string>()
  for (const { id } of TABLES) for (let g = 0; g < 25; g++) {
    const t = tableById(id); let now = 0, s = readyBall(createPinball(0, t.text, t.layout.drops.count, t.missions, t.tier, t.layout.boss?.hits))
    for (let i = 0; i < 900 && s.phase !== 'over'; i++) {
      now += 400; const was = s.events
      s = s.phase === 'launch' ? launch(s, now) : rnd(150) === 0 ? (s.extraBalls ? drainExtra(s, now) : drain(s, now)) : rnd(200) === 0 ? nudge(nudge(nudge(nudge(s, now), now), now), now) : hit(s, kinds[rnd(kinds.length)], now, rnd(3))
      if (s.events !== was) for (const e of s.events) { seen.add(e.event); assert.ok(dmdWidth(e.big, 2) <= 128, `${id}: ${e.big}`); assert.ok(dmdWidth(e.line) <= 128, `${id}: ${e.line}`) }
      const d = displayLines(s, now); assert.ok(dmdWidth(d.top) <= 128 && dmdWidth(d.bottom) <= 128, `${id}: ${d.top} / ${d.bottom}`)
    }
  }
  for (const e of ['multiball', 'wizard', 'super', 'modeDone', 'jackpot', 'bossDown', 'extraBall', 'combo', 'tilt', 'saved', 'over']) assert.ok(seen.has(e), `${e} was tried`)
})

test('settings, progress and challenges read only what makes sense', async () => {
  const { cleanProgress, cleanSettings, markProgress, parseChallenge, tableOpen } = await import('../src/arcade/pinball/settings.ts')
  assert.deepEqual(cleanSettings({ sound: 'x', vibration: 0 }, true, true), { effects: 'soft', vibration: true, saver: false, sound: 'off' })
  for (const bad of [null, '', '0', '-5', '1e9', '12.5', '9999999999', '12a']) assert.equal(parseChallenge(bad), null)
  assert.equal(parseChallenge('412000'), 412_000)
  let p = cleanProgress({ opened: ['nope'], tables: { antro: { missions: [0, 0, 99, 'x'], games: -1 } } })
  assert.deepEqual(p, { opened: [], tables: { antro: { missions: [0], games: 0 } } })
  const none = () => 0
  assert.equal(tableOpen(p, 'amazonia', none), false)
  p = markProgress(p, 'antro', [false, true, true, false], none, true)
  assert.equal(tableOpen(p, 'amazonia', none), true, 'three missions in any number of games open the next table'); assert.deepEqual(p.opened, ['amazonia'])
  assert.equal(tableOpen({ opened: ['amazonia'], tables: {} }, 'amazonia', none), true, 'an open table stays open')
})

test('hits stop at ten times their value and a prize never piles up', async () => {
  const { JACKPOT, MAX_HITS_X } = await import('../src/arcade/pinball/scoring.ts')
  const wild = { ...playing(), multiplier: 5, extraBalls: 2, rage: { until: 1e9, hits: 0, multiplier: 3 }, wizard: { until: 1e9 }, saucerJackpot: false }
  assert.equal(hit(wild, 'sling', 100).score, 110 * MAX_HITS_X)
  const multi = { ...playing(), multiplier: 5, extraBalls: 2 }
  assert.equal(hit(multi, 'loop', 100).score, 6000 * 10 + JACKPOT, 'the jackpot is worth the same with any chain')
})

test('the Super Jackpot waits on the ramps of the tables that have them', async () => {
  const { superName } = await import('../src/arcade/pinball/scoring.ts')
  const { tableById } = await import('../src/arcade/pinball/tables.ts')
  const on = (id: 'antro' | 'amazonia' | 'shango') => ({ ...launch(readyBall(createPinball(0, tableById(id).text)), 0), superLit: true })
  let s = on('amazonia'); assert.equal(superName(s), 'LA LIANA'); assert.equal(shotLights(s, 1).loop, null); assert.equal(shotLights(s, 1).ramp, 'jackpot')
  assert.equal(hit(s, 'loop', 10).counts.supers, 0); assert.equal(hit(s, 'skyramp', 10).counts.supers, 1)
  assert.equal(hit(on('antro'), 'loop', 10).counts.supers, 1); assert.equal(hit(on('antro'), 'ramp', 10).counts.supers, 0)
  s = on('shango'); assert.equal(superName(s), 'LAS RAMPAS'); assert.equal(hit(s, 'skyramp', 10, 1).counts.supers, 1)
  s = { ...s, lastRamp: 0 }; assert.equal(superName(s), 'TRUENO'); assert.deepEqual([shotLights(s, 1).ramp, shotLights(s, 1).ramp2], [null, 'jackpot'])
  assert.equal(hit(s, 'skyramp', 10, 0).counts.supers, 0); assert.equal(hit(s, 'skyramp', 10, 1).counts.supers, 1)
})

test('a ball lost in the first ten seconds of a multiball comes back', async () => {
  const { MULTI_SAVE_MS, drainExtra } = await import('../src/arcade/pinball/scoring.ts')
  let s = playing(); for (let set = 0; set < 2; set++) for (const i of [0, 1, 2]) s = hit(s, 'jko', 1000 + i, i)
  assert.equal(s.extraBalls, 2)
  const saved = drainExtra(s, 1000 + MULTI_SAVE_MS - 10); assert.equal(saved.extraBalls, 2); assert.equal(saved.events[0].event, 'saved')
  assert.equal(drainExtra(s, 1010 + MULTI_SAVE_MS).extraBalls, 1)
})
