import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BOARD, BUILD_MS, DEFENSES, MIKE_FULL, PADS, PATH, PATH_LENGTH, START_LIVES, START_MONEY, WAVES, buildDefense, callWave, createDrop, pauseDrop, pointAt, startDrop, stepDrop, useMike, waveQueue, type DropState } from '../src/arcade/drop/engine.ts'

const run = (s: DropState, ms: number) => { for (let t = 0; t < ms; t += 50) s = stepDrop(s, 50); return s }
function distanceToPath(x: number, y: number) {
  let min = Infinity
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i], b = PATH[i + 1], dx = b.x - a.x, dy = b.y - a.y
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)))
    min = Math.min(min, Math.hypot(x - a.x - t * dx, y - a.y - t * dy))
  }
  return min
}

test('every night has its own venue: pads beside every lane, apart from each other, inside the board', async () => {
  const { MAPS, pathLength } = await import('../src/arcade/drop/engine.ts')
  const near = (x: number, y: number, path: typeof PATH) => { let min = Infinity; for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy))); min = Math.min(min, Math.hypot(x - a.x - t * dx, y - a.y - t * dy)) } return min }
  const shapes = new Set<string>()
  for (const map of Object.values(MAPS)) {
    assert.ok(map.pads.length >= 12, `${map.name} has enough pads`)
    for (const p of map.pads) {
      for (const lane of map.lanes) assert.ok(near(p.x, p.y, lane) > 30, `${map.name}: pad ${p.x},${p.y} too close to the path`)
      assert.ok(p.x > 0 && p.x < BOARD.w && p.y > 0 && p.y < BOARD.h)
      for (const q of map.pads) if (q !== p) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 80, `${map.name}: pads overlap`)
    }
    for (const lane of map.lanes) assert.ok(pathLength(lane) > 1800, `${map.name}: lane long enough to defend`)
    shapes.add(JSON.stringify(map.lanes))
  }
  assert.equal(shapes.size, 5, 'five different layouts')
  assert.equal(MAPS.lleno.lanes.length, 2, 'the full house opens two doors')
})

test('on the two-door night enemies alternate doors and a fallen multipasao splits on its own lane', async () => {
  let s = callWave(startDrop(createDrop('lleno'), 'lleno'))
  for (let i = 0; i < 80 && s.enemies.length < 2; i++) s = stepDrop(s, 100)
  assert.deepEqual(new Set(s.enemies.map(e => e.lane)), new Set([0, 1]))
  const { MAPS, enemyPoint } = await import('../src/arcade/drop/engine.ts')
  // Somewhere on the second door's lane within reach of a pad.
  const pads = MAPS.lleno.pads
  let distance = 300, pad = -1
  for (; distance < 1500 && pad < 0; distance += 20) { const at = enemyPoint(s, { lane: 1, distance }); pad = pads.findIndex(p => Math.hypot(p.x - at.x, p.y - at.y) < 100) }
  const crash: DropState = { ...s, queue: [{ type: 'hippies', at: 999999 }], defenses: [{ pad, type: 'altavoz', level: 3, cooldown: 0, shotAt: 0, target: null }], enemies: [{ id: 50, type: 'multipasao', lane: 1, distance, hp: .5, maxHp: 11, slowUntil: 0, stunUntil: 0 }] }
  const after = stepDrop(crash, 50)
  assert.ok(after.enemies.length === 2 && after.enemies.every(e => e.lane === 1))
})

test('build pads sit beside the path and inside the board', () => {
  for (const p of PADS) {
    assert.ok(distanceToPath(p.x, p.y) > 30, `pad ${p.x},${p.y} too close to the path`)
    assert.ok(p.x > 0 && p.x < BOARD.w && p.y > 0 && p.y < BOARD.h)
  }
  assert.deepEqual(pointAt(0), PATH[0]); assert.deepEqual(pointAt(PATH_LENGTH + 50), PATH[PATH.length - 1])
})

test('start, build, upgrade and money rules', () => {
  let s = startDrop(createDrop())
  assert.equal(s.phase, 'build'); assert.equal(s.money, START_MONEY); assert.equal(s.lives, START_LIVES)
  s = buildDefense(s, 0, 'altavoz'); assert.equal(s.money, START_MONEY - DEFENSES.altavoz.cost); assert.equal(s.defenses.length, 1)
  const upgraded = buildDefense(s, 0, 'luz')
  assert.equal(upgraded.defenses[0].type, 'altavoz'); assert.equal(upgraded.defenses[0].level, 2)
  const broke = buildDefense({ ...s, money: 10 }, 1, 'luz')
  assert.equal(broke.defenses.length, 1); assert.match(broke.message, /Faltan/)
  assert.equal(buildDefense(createDrop(), 0, 'altavoz').defenses.length, 0)
})

test('waves are deterministic, mixed and grow harder', () => {
  assert.deepEqual(waveQueue(5), waveQueue(5))
  assert.ok(waveQueue(10).length > waveQueue(1).length)
  const w = waveQueue(6).map(q => q.type)
  assert.ok(new Set(w.slice(0, 4)).size > 1, 'first enemies of a wave are mixed')
})

test('build phase ends into a wave; undefended enemies leak and cost lives', () => {
  let s = startDrop(createDrop())
  s = run(s, BUILD_MS + 100); assert.equal(s.phase, 'build', 'the first build waits for the first defense')
  s = buildDefense(s, 0, 'barrera')
  s = run(s, BUILD_MS + 100); assert.equal(s.phase, 'wave'); assert.equal(s.wave, 1)
  s = run(s, 120000)
  assert.ok(s.leaked > 0); assert.equal(s.lives, START_LIVES - s.leaked)
})

test('defenses kill enemies, earn money and charge Mike; Mike stuns and damages', () => {
  let s = startDrop(createDrop())
  for (const [pad, type] of [[0, 'altavoz'], [1, 'luz']] as const) s = buildDefense(s, pad, type)
  s = callWave(s); assert.equal(s.phase, 'wave')
  const moneyAfterBuild = s.money
  s = run(s, 20000)
  assert.ok(s.kills > 0); assert.ok(s.money > moneyAfterBuild || s.phase === 'build')
  let charged: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 1, mike: MIKE_FULL, enemies: [{ id: 1, type: 'tentacion', distance: 100, hp: 20, maxHp: 20, slowUntil: 0, stunUntil: 0 }] }
  charged = useMike(charged)
  assert.equal(charged.mike, 0); assert.equal(charged.enemies[0].hp, 20 - 3 - 20 * .1, 'flat hit plus a share of max health')
  assert.equal(charged.enemies[0].distance, 50, 'knocked back towards the door')
  const frozen = stepDrop(charged, 100); assert.equal(frozen.enemies[0].distance, 50)
  assert.equal(useMike({ ...charged, mike: 99 }).mike, 99, 'Mike comes once per wave')
  const weak = { ...charged, mike: 3 }; assert.equal(useMike(weak), weak)
})

test('barriers slow enemies inside their range', () => {
  const base: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 1, queue: [], enemies: [{ id: 1, type: 'guysong', distance: 0, hp: 99, maxHp: 99, slowUntil: 0, stunUntil: 0 }] }
  const free = stepDrop(base, 100)
  const slowed = stepDrop({ ...base, defenses: [{ pad: 0, type: 'barrera', level: 1, cooldown: 0, shotAt: 0, target: null }], enemies: [{ ...base.enemies[0], distance: 260 }] }, 100)
  assert.ok(slowed.enemies[0].distance - 260 < free.enemies[0].distance)
})

test('a multipasao splits into two hippies; pause freezes; ten cleared waves win', () => {
  const s: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 4, queue: [{ type: 'hippies', at: 999999 }], defenses: [{ pad: 0, type: 'altavoz', level: 3, cooldown: 0, shotAt: 0, target: null }], enemies: [{ id: 7, type: 'multipasao', distance: 100, hp: .5, maxHp: 11, slowUntil: 0, stunUntil: 0 }] }
  const after = stepDrop(s, 50)
  assert.equal(after.enemies.filter(e => e.type === 'hippies').length, 2)
  const paused = pauseDrop(after); assert.equal(stepDrop(paused, 100), paused); assert.equal(startDrop(paused).phase, 'wave')
  const last = stepDrop({ ...startDrop(createDrop()), phase: 'wave', wave: WAVES, queue: [], enemies: [] }, 50)
  assert.equal(last.phase, 'won')
})

test('Mike levels up as a hero: longer stun and more damage, capped at level 3', async () => {
  const { mikePower, mikeNeed, MIKE_MAX_LEVEL } = await import('../src/arcade/drop/engine.ts')
  assert.equal(mikePower(1).stunMs, 2500); assert.equal(mikePower(3).stunMs, 3500)
  assert.ok(mikePower(3).share > mikePower(1).share && mikePower(3).push > mikePower(1).push)
  assert.deepEqual([1, 2, 3].map(mikeNeed), [15, 30, 50])
  assert.deepEqual(mikePower(9), mikePower(MIKE_MAX_LEVEL))
  let s: DropState = callWave(startDrop(createDrop()))
  for (let i = 0; i < 40 && s.enemies.length === 0; i++) s = stepDrop(s, 100)
  assert.ok(s.enemies.length > 0)
  assert.equal(s.mikeLevel, 1)
  const levels: number[] = []
  for (let use = 0; use < 4; use++) { s = useMike({ ...s, mikeWave: undefined, mike: mikeNeed(s.mikeLevel) }); levels.push(s.mikeLevel) }
  assert.equal(useMike({ ...s, mikeWave: undefined, mike: MIKE_FULL }).mike, MIKE_FULL, 'a level 3 Mike needs more than the first charge')
  assert.deepEqual(levels, [2, 3, 3, 3])
})

test('upgrade branches: the first upgrade picks a path, later ones keep it, and each path pays off differently', async () => {
  const { upgradeDefense, defenseStats, BRANCHES } = await import('../src/arcade/drop/engine.ts')
  const built = (type: 'altavoz' | 'luz' | 'barrera') => buildDefense({ ...startDrop(createDrop()), money: 10_000 }, 0, type)
  let a = upgradeDefense(built('altavoz'), 0, 'a'), b = upgradeDefense(built('altavoz'), 0, 'b')
  assert.equal(a.defenses[0].branch, 'a'); assert.equal(b.defenses[0].branch, 'b'); assert.equal(a.defenses[0].level, 2)
  a = upgradeDefense(a, 0, 'b'); assert.equal(a.defenses[0].branch, 'a', 'later upgrades keep the first branch'); assert.equal(a.defenses[0].level, 3)
  b = upgradeDefense(b, 0, 'b')
  const sa = defenseStats(a.defenses[0]), sb = defenseStats(b.defenses[0])
  assert.ok(sa.damage > sb.damage, 'SUBWOOFER hits harder'); assert.ok(sb.range > sa.range && sb.cooldown < sa.cooldown, 'LINE ARRAY reaches further and fires faster')
  const wa = defenseStats(upgradeDefense(upgradeDefense(built('barrera'), 0, 'a'), 0, 'a').defenses[0]), wb = defenseStats(upgradeDefense(upgradeDefense(built('barrera'), 0, 'b'), 0, 'b').defenses[0])
  assert.ok(wa.slow < wb.slow && wb.range > wa.range)
  assert.equal(BRANCHES.luz.b.name, 'GONG DE ASEDIO')
  // Tapping again without choosing (old behaviour) still upgrades along branch a.
  assert.equal(buildDefense(built('luz'), 0, 'luz').defenses[0].branch, 'a')
})

test('lobby modes: normal keeps the original tuning, the quiet night is softer and the full house is harder', async () => {
  const { DIFFICULTIES } = await import('../src/arcade/drop/engine.ts')
  const normal = startDrop(createDrop())
  assert.equal(normal.difficulty, 'normal'); assert.equal(normal.lives, START_LIVES); assert.equal(normal.money, START_MONEY); assert.equal(normal.buildEndsAt, BUILD_MS)
  const easy = startDrop(createDrop(), 'tranquila'), hard = startDrop(createDrop(), 'lleno')
  assert.equal(easy.lives, DIFFICULTIES.tranquila.lives); assert.equal(hard.lives, DIFFICULTIES.lleno.lives)
  assert.ok(easy.lives > normal.lives && normal.lives > hard.lives)
  assert.ok(easy.money > normal.money && easy.buildEndsAt > hard.buildEndsAt)
  const hpOf = (s: DropState) => { s = callWave(s); for (let i = 0; i < 40 && !s.enemies.length; i++) s = stepDrop(s, 100); return s.enemies[0].maxHp }
  assert.ok(hpOf(easy) < hpOf(normal) && hpOf(normal) < hpOf(hard))
  // Replaying from a finished night keeps its mode; a paused night resumes as it was.
  assert.equal(startDrop({ ...hard, phase: 'lost' }).difficulty, 'lleno')
  assert.equal(startDrop(pauseDrop(hard), 'tranquila').lives, hard.lives)
})

test('balance: spamming one tower is not enough on the full house, a varied defense wins every night, a lazy one loses', async () => {
  const { MAPS, STEP, mikeNeed, upgradeDefense, pathLength } = await import('../src/arcade/drop/engine.ts')
  type T = 'altavoz' | 'luz' | 'barrera'
  const mixed: T[] = ['altavoz', 'luz', 'barrera', 'altavoz', 'luz', 'altavoz', 'altavoz', 'luz', 'barrera', 'altavoz', 'luz', 'altavoz']
  const night = (mode: 'tranquila' | 'normal' | 'lleno', pick: (i: number) => T, max: number, level: number, mike = true) => {
    const map = MAPS[mode]
    // Like a player: the pads that see the most path first.
    const seen = (p: { x: number; y: number }) => map.lanes.reduce((n, lane) => { let c = 0; for (let d = 0; d < pathLength(lane); d += 10) { const q = pointAt(d, lane); if (Math.hypot(q.x - p.x, q.y - p.y) < 110) c++ } return n + c }, 0)
    const order = map.pads.map((p, i) => [seen(p), i]).sort((a, b) => b[0] - a[0]).map(x => x[1])
    let s = startDrop(createDrop(mode), mode)
    for (let t = 0; t < 40 * 60000 && (s.phase === 'build' || s.phase === 'wave'); t += STEP) {
      if (s.defenses.length < max) s = buildDefense(s, order.find(p => !s.defenses.some(d => d.pad === p))!, pick(s.defenses.length))
      for (const d of s.defenses) if (d.level < level) s = upgradeDefense(s, d.pad, d.type === 'barrera' ? 'b' : 'a')
      if (mike && s.mike >= mikeNeed(s.mikeLevel) && s.enemies.length > 5) s = useMike(s)
      s = stepDrop(s, STEP)
    }
    return s
  }
  for (const mode of ['tranquila', 'normal', 'lleno'] as const) {
    assert.equal(night(mode, i => mixed[i], 12, 3).phase, 'won', `varied defense wins ${mode}`)
    assert.equal(night(mode, i => mixed[i], 5, 1).phase, 'lost', `lazy defense loses ${mode}`)
  }
  assert.equal(night('lleno', () => 'altavoz', 12, 3).phase, 'lost', 'cannon spam loses the full house')
  assert.equal(night('tranquila', i => mixed[i], 8, 2).phase, 'won', 'an average player saves the quiet night')
  // Expert review 3: a tiny maxed build plus Mike must not carry the harder nights.
  assert.equal(night('normal', i => (['luz', 'altavoz'] as T[])[i], 2, 3).phase, 'lost', 'two towers lose Saturday')
  assert.equal(night('lleno', i => (['luz', 'altavoz', 'altavoz', 'luz'] as T[])[i], 4, 3, false).phase, 'lost', 'four towers cannot hold the full house without Mike')
  assert.equal(night('normal', i => (['luz', 'altavoz', 'altavoz', 'luz'] as T[])[i], 4, 3, false).phase, 'lost')
  assert.equal(night('lleno', i => (['luz', 'altavoz'] as T[])[i], 2, 3).phase, 'lost')
  // Exam of 30/12: two cannons and two bombos with Mike used to carry the three nights.
  assert.equal(night('normal', i => (['luz', 'altavoz', 'altavoz', 'luz'] as T[])[i], 4, 3).phase, 'lost', 'four towers lose Saturday, Mike or not')
  assert.equal(night('lleno', i => (['luz', 'altavoz', 'altavoz', 'luz'] as T[])[i], 4, 3).phase, 'lost', 'and the full house')
})

test('selling refunds 70% of everything spent; calling a wave early pays the skipped seconds', async () => {
  const { sellDefense, sellValue, upgradeDefense, earlyBonus } = await import('../src/arcade/drop/engine.ts')
  let s = buildDefense({ ...startDrop(createDrop()), money: 1000 }, 0, 'altavoz')
  s = upgradeDefense(s, 0, 'a')
  const spent = 1000 - s.money
  assert.equal(sellValue(s.defenses[0]), Math.floor(spent * .7))
  const sold = sellDefense(s, 0)
  assert.equal(sold.defenses.length, 0); assert.equal(sold.money, s.money + Math.floor(spent * .7))
  const early = { ...s, elapsed: 1000, buildEndsAt: 7000 }
  assert.equal(earlyBonus(early), 6)
  assert.equal(callWave(early).money, s.money + 6)
})

test('each enemy asks for a different answer: sequins shrug off the bombo, afros soak the cannon', async () => {
  const { ENEMIES } = await import('../src/arcade/drop/engine.ts')
  const hit = (type: 'altavoz' | 'luz', enemy: 'tentacion' | 'hippies') => {
    const s: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 1, queue: [{ type: 'hippies', at: 1e9 }], defenses: [{ pad: 0, type, level: 1, cooldown: 0, shotAt: 0, target: null }], enemies: [{ id: 1, type: enemy, distance: 120, hp: 100, maxHp: 100, slowUntil: 0, stunUntil: 0 }] }
    return 100 - stepDrop(s, 50).enemies[0].hp
  }
  assert.ok(Math.abs(hit('altavoz', 'tentacion') - DEFENSES.altavoz.damage) < 1e-9, 'the cannon goes straight through sequins')
  assert.ok(Math.abs(hit('luz', 'tentacion') - DEFENSES.luz.damage * ENEMIES.tentacion.area) < 1e-9, 'the bombo barely scratches them')
  assert.ok(hit('luz', 'hippies') > hit('luz', 'tentacion') && hit('altavoz', 'hippies') < hit('altavoz', 'tentacion'))
})

test('amplis mark who they slow, the patinetero ignores them, and the stampede pays 1 each', () => {
  const base: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 5, queue: [{ type: 'hippies', at: 1e9 }], defenses: [{ pad: 0, type: 'barrera', level: 1, cooldown: 0, shotAt: 0, target: null }],
    enemies: [{ id: 1, type: 'guysong', distance: 260, hp: 99, maxHp: 99, slowUntil: 0, stunUntil: 0 }, { id: 2, type: 'patinetero', distance: 260, hp: 99, maxHp: 99, slowUntil: 0, stunUntil: 0 }] }
  const after = stepDrop(base, 100)
  assert.ok(after.enemies[0].slowUntil > after.elapsed, 'the slowed guy shows it')
  assert.equal(after.enemies[1].slowUntil, 0, 'the patinetero rides straight through')
  const stampede = waveQueue(6).filter(q => q.cheap)
  assert.ok(stampede.length >= 18 && stampede.every(q => q.type === 'hippies'))
  const dying: DropState = { ...base, money: 0, mike: 0, defenses: [], enemies: [{ id: 3, type: 'hippies', cheap: true, distance: 10, hp: -1, maxHp: 3, slowUntil: 0, stunUntil: 0 }] }
  const paid = stepDrop(dying, 50)
  assert.equal(paid.money, 1); assert.equal(paid.mike, .5, 'a hippie charges Mike by half')
})

test('the last wave brings the segurata: he silences nearby defenses, shrugs off Mike and costs 5 aforo', async () => {
  const { jammed, MAPS, ENEMIES, hpFor } = await import('../src/arcade/drop/engine.ts')
  assert.ok(waveQueue(10).some(q => q.type === 'segurata')); assert.ok(!waveQueue(9).some(q => q.type === 'segurata'))
  assert.equal(hpFor('segurata', 10), hpFor('segurata', 3), 'boss health does not grow per wave')
  const pad = MAPS.normal.pads[0]
  // Put him right by pad 0 on the club path.
  let d = 0; for (; d < 3000; d += 5) { const p = pointAt(d); if (Math.hypot(p.x - pad.x, p.y - pad.y) < 70) break }
  const s: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 10, queue: [{ type: 'hippies', at: 1e9 }], defenses: [{ pad: 0, type: 'altavoz', level: 1, cooldown: 0, shotAt: 0, target: null }], enemies: [{ id: 1, type: 'segurata', distance: d, hp: 300, maxHp: 300, slowUntil: 0, stunUntil: 0 }] }
  assert.ok(jammed(s, s.defenses[0]))
  assert.equal(stepDrop(s, 50).enemies[0].hp, 300, 'a jammed cannon stays silent')
  const thrown = useMike({ ...s, mike: 99 })
  assert.equal(thrown.enemies[0].distance, d, 'too big to knock back')
  const leak = stepDrop({ ...s, defenses: [], enemies: [{ ...s.enemies[0], distance: PATH_LENGTH - 1 }] }, 100)
  assert.equal(leak.lives, START_LIVES - ENEMIES.segurata.bite)
})

test('top-tier branches do different things: double cone, stunning gong, shocking wire', async () => {
  const { defenseStats } = await import('../src/arcade/drop/engine.ts')
  const top = (type: 'altavoz' | 'luz' | 'barrera', branch: 'a' | 'b') => defenseStats({ pad: 0, type, level: 3, branch, cooldown: 0, shotAt: 0, target: null })
  assert.equal(top('altavoz', 'a').shots, 2); assert.equal(top('altavoz', 'b').shots, 1)
  assert.ok(top('luz', 'b').stun > 0 && top('luz', 'a').stun === 0)
  assert.ok(top('barrera', 'a').zap > 0 && top('barrera', 'b').zap === 0)
  const s: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 1, queue: [{ type: 'hippies', at: 1e9 }], defenses: [{ pad: 0, type: 'altavoz', level: 3, branch: 'a', cooldown: 0, shotAt: 0, target: null }],
    enemies: [{ id: 1, type: 'waterparty', distance: 140, hp: 100, maxHp: 100, slowUntil: 0, stunUntil: 0 }, { id: 2, type: 'waterparty', distance: 120, hp: 100, maxHp: 100, slowUntil: 0, stunUntil: 0 }] }
  const after = stepDrop(s, 50)
  assert.ok(after.enemies.every(e => e.hp < 100), 'both cones fire'); assert.ok((after.defenses[0].dealt ?? 0) > 0, 'damage is tracked for the MVP')
})

test('once a wave has walked in, the next one can be called on top of it for the clear bonus plus the build time', async () => {
  const { canRush, rushBonus } = await import('../src/arcade/drop/engine.ts')
  const s: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 3, money: 0, queue: [], enemies: [{ id: 1, type: 'waterparty', distance: 10, hp: 9, maxHp: 9, slowUntil: 0, stunUntil: 0 }] }
  assert.ok(canRush(s)); assert.ok(!canRush({ ...s, queue: [{ type: 'hippies', at: 5 }] })); assert.ok(!canRush({ ...s, wave: WAVES }))
  const next = callWave(s)
  assert.equal(next.wave, 4); assert.equal(next.money, rushBonus(s)); assert.equal(next.enemies.length, 1, 'the old crowd is still there')
})

test('stars: win, keep half the aforo, and beat the night challenge', async () => {
  const { starsOf, CHALLENGES, mvpOf } = await import('../src/arcade/drop/engine.ts')
  const won = (difficulty: 'tranquila' | 'normal' | 'lleno', extra: Partial<DropState>) => starsOf({ ...createDrop(difficulty), phase: 'won', leaked: 0, mikeUses: 0, peakDefenses: 6, ...extra })
  assert.equal(won('normal', {}), 3); assert.equal(won('normal', { mikeUses: 1 }), 2); assert.equal(won('normal', { mikeUses: 1, lives: 10 }), 1, 'the second star needs three quarters of the aforo')
  assert.equal(won('tranquila', { leaked: 1 }), 2); assert.equal(won('lleno', { peakDefenses: 9 }), 2)
  assert.equal(starsOf({ ...createDrop(), phase: 'lost', leaked: 0 }), 0)
  assert.ok(Object.values(CHALLENGES).every(c => c.label.length > 5))
  assert.equal(mvpOf({ defenses: [{ pad: 1, type: 'luz', level: 1, cooldown: 0, shotAt: 0, target: null, dealt: 5 }, { pad: 2, type: 'altavoz', level: 1, cooldown: 0, shotAt: 0, target: null, dealt: 9 }] })?.pad, 2)
})

test('level 4 is a headliner: expensive, asks for six defenses standing, and each branch changes a rule', async () => {
  const { upgradeDefense, upgradeCost, starLocked, defenseStats, towerName, HEADLINERS, TUNE, jammed, MAPS } = await import('../src/arcade/drop/engine.ts')
  let s: DropState = { ...startDrop(createDrop()), money: 10_000 }
  for (let pad = 0; pad < TUNE.starCrew - 1; pad++) s = buildDefense(s, pad, 'altavoz')
  s = upgradeDefense(upgradeDefense(s, 0, 'b'), 0, 'b')
  assert.equal(s.defenses[0].level, 3); assert.ok(starLocked(s, s.defenses[0]))
  const refused = upgradeDefense(s, 0, 'b'); assert.equal(refused.defenses[0].level, 3); assert.equal(refused.money, s.money, 'a refused upgrade costs nothing')
  s = buildDefense(s, TUNE.starCrew - 1, 'luz'); const cost = upgradeCost(s.defenses[0]), before = s.money
  s = upgradeDefense(s, 0, 'b'); assert.equal(s.defenses[0].level, 4); assert.equal(before - s.money, cost); assert.ok(cost > DEFENSES.altavoz.cost * 4)
  assert.equal(towerName(s.defenses[0]), HEADLINERS.altavoz.b.name)
  assert.equal(upgradeDefense(s, 0, 'b').money, s.money, 'level 4 is the top')
  const star = (type: 'altavoz' | 'luz' | 'barrera', branch: 'a' | 'b') => defenseStats({ type, level: 4, branch })
  assert.equal(star('altavoz', 'a').shots, 3); assert.ok(star('altavoz', 'b').loud); assert.ok(star('luz', 'a').pierce > .8); assert.ok(star('luz', 'b').stun > TUNE.stunMs); assert.ok(star('barrera', 'a').zap > TUNE.zapDamage); assert.ok(star('barrera', 'b').grip)
  // The stadium laser keeps firing next to the bouncer, a level 3 line array does not.
  const pad = MAPS.normal.pads[0]; let d = 0; for (; d < 3000; d += 5) { const p = pointAt(d); if (Math.hypot(p.x - pad.x, p.y - pad.y) < 70) break }
  const night = (level: 3 | 4): DropState => ({ ...startDrop(createDrop()), phase: 'wave', wave: 10, queue: [{ type: 'hippies', at: 1e9 }], defenses: [{ pad: 0, type: 'altavoz', level, branch: 'b', cooldown: 0, shotAt: 0, target: null }], enemies: [{ id: 1, type: 'segurata', distance: d, hp: 300, maxHp: 300, slowUntil: 0, stunUntil: 0 }] })
  assert.ok(jammed(night(3), night(3).defenses[0])); assert.ok(!jammed(night(4), night(4).defenses[0])); assert.ok(stepDrop(night(4), 50).enemies[0].hp < 300)
  // The total wall slows the patinetero.
  const ride: DropState = { ...night(3), wave: 5, defenses: [{ pad: 0, type: 'barrera', level: 4, branch: 'b', cooldown: 0, shotAt: 0, target: null }], enemies: [{ id: 2, type: 'patinetero', distance: 260, hp: 99, maxHp: 99, slowUntil: 0, stunUntil: 0 }] }
  assert.ok(stepDrop(ride, 100).enemies[0].slowUntil > 0)
})

test('AFTER HOURS: a saved night goes on with everything standing, gets harder and never wins', async () => {
  const { startAfter, bossCount, hpFor, canRush, waveSummary } = await import('../src/arcade/drop/engine.ts')
  const won: DropState = { ...startDrop(createDrop()), phase: 'won', wave: WAVES, lives: 9, money: 321, elapsed: 5000, defenses: [{ pad: 0, type: 'altavoz', level: 3, branch: 'a', cooldown: 0, shotAt: 0, target: null }] }
  let s = startAfter(won)
  assert.equal(s.phase, 'build'); assert.ok(s.after); assert.equal(s.money, 321); assert.equal(s.lives, 9); assert.equal(s.defenses.length, 1)
  assert.equal(startAfter(s), s, 'only a saved night can go on')
  s = callWave(s); assert.equal(s.wave, 11)
  assert.equal(stepDrop({ ...s, queue: [], enemies: [] }, 50).phase, 'build', 'clearing a wave never ends the after')
  assert.ok(canRush({ ...s, queue: [], enemies: [{ id: 1, type: 'hippies', distance: 5, hp: 1, maxHp: 1, slowUntil: 0, stunUntil: 0 }] }))
  assert.deepEqual([10, 11, 15, 16, 20, 30].map(bossCount), [1, 0, 1, 0, 2, 3]); assert.equal(waveQueue(20).filter(q => ['segurata', 'vecino', 'promotor'].includes(q.type)).length, 2); assert.ok(!waveSummary(12).boss)
  for (let w = 11; w < 30; w++) assert.ok(hpFor('waterparty', w + 1) > hpFor('waterparty', w))
  assert.ok(hpFor('segurata', 15) > hpFor('segurata', 10)); assert.ok(waveQueue(40).length < 220, 'the crowd stays drawable')
  assert.equal(createDrop().after, undefined, 'a new night starts clean')
})

test('aiming: a cannon shoots who it is told to, and the laser burns everybody in line once', async () => {
  const { aimDefense, defenseStats, BEAM } = await import('../src/arcade/drop/engine.ts')
  const crowd = [[1, 40, 30], [2, 90, 100], [3, 120, 50]].map(([id, distance, hp]) => ({ id, type: 'waterparty' as const, distance, hp, maxHp: 100, slowUntil: 0, stunUntil: 0 }))
  const night = (type: 'altavoz' | 'laser'): DropState => ({ ...startDrop(createDrop()), phase: 'wave', wave: 1, queue: [{ type: 'hippies', at: 1e9 }], enemies: crowd, defenses: [{ pad: 0, type, level: 1, cooldown: 0, shotAt: 0, target: null }] })
  const s = night('altavoz')
  assert.equal(stepDrop(s, 10).defenses[0].target, 3); assert.equal(stepDrop(aimDefense(s, 0, 'ultimo'), 10).defenses[0].target, 1); assert.equal(stepDrop(aimDefense(s, 0, 'duro'), 10).defenses[0].target, 2)
  assert.equal(aimDefense(s, 5, 'duro'), s, 'nothing standing there'); assert.equal(aimDefense(s, 0, 'primero'), s)
  // Two people on the same radius from the pad, one behind the other, and one well off the line.
  const pad = PADS[0], spot = (d: number) => pointAt(d), line = night('laser'), near = { ...crowd[0], id: 7, distance: 118 }, behind = { ...crowd[0], id: 8, distance: 112 }, away = { ...crowd[0], id: 9, distance: 20 }
  const off = (d: number) => { const a = spot(118), p = spot(d), l = Math.hypot(a.x - pad.x, a.y - pad.y); return Math.abs((p.x - pad.x) * (a.y - pad.y) / l - (p.y - pad.y) * (a.x - pad.x) / l) }
  assert.ok(off(112) < BEAM && off(20) > BEAM)
  const after = stepDrop({ ...line, enemies: [near, behind, away] }, 1).enemies, hit = defenseStats({ type: 'laser', level: 1 }).damage
  assert.ok(Math.abs(after[0].hp - (30 - hit)) < 1e-9); assert.ok(Math.abs(after[1].hp - (30 - hit)) < 1e-9); assert.equal(after[2].hp, 30)
})

test('the ticket booth pays for knock-downs in its zone, never for the stampede, and its black list hurts', async () => {
  const { defenseStats, unlocked, UNLOCKS } = await import('../src/arcade/drop/engine.ts')
  const fallen = (cheap: boolean, distance: number): DropState => ({ ...startDrop(createDrop()), phase: 'wave', wave: 1, money: 0, queue: [{ type: 'hippies', at: 1e9 }], enemies: [{ id: 1, type: 'waterparty', distance, hp: 0, maxHp: 6, slowUntil: 0, stunUntil: 0, ...(cheap ? { cheap: true } : {}) }], defenses: [{ pad: 0, type: 'taquilla', level: 1, cooldown: 0, shotAt: 0, target: null }] })
  const paid = stepDrop(fallen(false, 100), 10)
  assert.equal(paid.money, 9); assert.equal(paid.defenses[0].earned, 3)
  assert.equal(stepDrop(fallen(true, 100), 10).money, 1); assert.equal(stepDrop(fallen(false, 900), 10).money, 6)
  const hurt = (list: boolean) => { const s = fallen(false, 100); return stepDrop({ ...s, enemies: [{ ...s.enemies[0], distance: 285, hp: 50, maxHp: 50 }], defenses: [{ pad: 1, type: 'altavoz', level: 1, cooldown: 0, shotAt: 0, target: null }, ...(list ? [{ ...s.defenses[0], level: 3 as const, branch: 'b' as const }] : [])] }, 10).enemies[0].hp }
  assert.ok(hurt(true) < hurt(false) && hurt(false) < 50)
  assert.ok(defenseStats({ type: 'taquilla', level: 3, branch: 'b' }).mark > 0); assert.ok(defenseStats({ type: 'taquilla', level: 4, branch: 'a' }).gate > 0)
  assert.ok(!unlocked('laser', 1) && unlocked('laser', UNLOCKS.laser!) && unlocked('altavoz', 0))
})

test('AFTER HOURS counts the waves dealt with, not the ones called, and stopping keeps the mark', async () => {
  const { clearedWaves, leaveAfter, startAfter } = await import('../src/arcade/drop/engine.ts')
  const won: DropState = { ...startDrop(createDrop()), phase: 'won', wave: WAVES, lives: 1 }
  const guy = (id: number, wave: number, distance = 5) => ({ id, type: 'hippies' as const, wave, distance, hp: 9, maxHp: 9, slowUntil: 0, stunUntil: 0 })
  let s = callWave(startAfter(won)); assert.equal(clearedWaves(s), WAVES, 'wave 11 is still inside')
  // Two more called on top of a wave that is still walking.
  s = callWave(callWave({ ...s, queue: [], enemies: [guy(1, 11)] })); assert.equal(s.wave, 12, 'the next one waits until everybody is in')
  s = callWave({ ...s, queue: [], enemies: [guy(1, 11), guy(2, 12)] }); assert.equal(s.wave, 13); assert.equal(clearedWaves(s), 10)
  assert.equal(clearedWaves({ ...s, enemies: [guy(2, 12)] }), 11)
  const lost = stepDrop({ ...s, enemies: [guy(1, 11, PATH_LENGTH - .1), guy(2, 12)] }, 50)
  assert.equal(lost.phase, 'lost'); assert.equal(clearedWaves(lost), 10, 'the one who sinks the night belongs to a wave that was not cleared')
  const stop = leaveAfter(pauseDrop({ ...s, enemies: [guy(3, 13)] }))
  assert.equal(stop.phase, 'lost'); assert.ok(stop.retired); assert.equal(clearedWaves(stop), 12)
  const night = startDrop(createDrop()); assert.equal(leaveAfter(night), night, 'only the after can be left with a mark')
  assert.equal(startDrop(stop).cleared, undefined, 'the next night starts clean')
})

test('waves 7, 8 and 9 have a moment of their own, back every ten in AFTER HOURS', async () => {
  const { momentOf, waveSummary, isDark, reachOf, defenseStats } = await import('../src/arcade/drop/engine.ts')
  assert.deepEqual([1, 6, 7, 8, 9, 10, 17, 18, 19].map(momentOf), [null, null, 'prisa', 'apagon', 'practicas', null, 'prisa', 'apagon', 'practicas'])
  assert.ok(waveQueue(7).slice(0, 8).every(q => q.type === 'patinetero' || q.type === 'guysong'), 'rush hour opens with a sprint')
  assert.equal(waveQueue(9).filter(q => q.type === 'becario').length, 3); assert.ok(!waveQueue(8).some(q => q.type === 'becario')); assert.equal(waveSummary(9).moment, 'practicas')
  for (let w = 1; w < 40; w++) { const at = waveQueue(w).map(q => q.at); assert.deepEqual(at, [...at].sort((a, b) => a - b), `wave ${w} walks in in order`); assert.ok(at.every(t => t >= 0)) }
  const night = (wave: number, type: 'altavoz' | 'luz'): DropState => ({ ...startDrop(createDrop()), phase: 'wave', wave, queue: [{ type: 'hippies', at: 1e9 }], defenses: [{ pad: 0, type, level: 1, cooldown: 0, shotAt: 0, target: null }] })
  assert.ok(isDark(night(8, 'altavoz')) && !isDark(night(7, 'altavoz')) && !isDark({ ...night(8, 'altavoz'), phase: 'build' })); assert.ok(isDark(pauseDrop(night(8, 'altavoz'))))
  assert.ok(reachOf(night(8, 'altavoz'), { type: 'altavoz' }, 100) < 100); assert.equal(reachOf(night(8, 'luz'), { type: 'luz' }, 100), 100, 'the bombo does not need to see')
  // Somebody just inside the cannon's usual reach is out of it in the dark.
  const far = defenseStats({ type: 'altavoz', level: 1 }).range * .9; let d = 0; while (Math.hypot(pointAt(d).x - PADS[0].x, pointAt(d).y - PADS[0].y) > far) d++
  const hp = (wave: number) => stepDrop({ ...night(wave, 'altavoz'), enemies: [{ id: 1, type: 'waterparty', distance: d, hp: 50, maxHp: 50, slowUntil: 0, stunUntil: 0 }] }, 10).enemies[0].hp
  assert.ok(hp(7) < 50); assert.equal(hp(8), 50)
})

test('calling waves on top of each other has a price: they come harder and faster until the floor is empty', async () => {
  const { hpFor, TUNE, ENEMIES } = await import('../src/arcade/drop/engine.ts')
  const guy = { id: 99, type: 'waterparty' as const, distance: 10, hp: 9, maxHp: 9, slowUntil: 0, stunUntil: 0 }
  let s: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 2, queue: [], enemies: [guy] }
  s = callWave(s); assert.equal(s.heat, 1); assert.match(s.message, /con prisa/)
  s = stepDrop(s, 10); const fresh = s.enemies.find(e => e.id !== 99)!
  assert.ok(Math.abs(fresh.maxHp - hpFor(fresh.type, 3) * (1 + TUNE.heatHp)) < 1e-9); assert.equal(fresh.hot, 1)
  const before = fresh.distance; s = stepDrop(s, 100); assert.ok(Math.abs(s.enemies.find(e => e.id === fresh.id)!.distance - before - ENEMIES[fresh.type].speed * .1 * (1 + TUNE.heatSpeed)) < 1e-9)
  for (let i = 0; i < 6; i++) s = callWave({ ...s, queue: [], enemies: [guy] })
  assert.equal(s.heat, TUNE.heatMax, 'it has a ceiling')
  const calm = stepDrop({ ...s, queue: [], enemies: [] }, 10); assert.equal(calm.phase, 'build'); assert.equal(calm.heat, 0)
  assert.equal(callWave({ ...calm, defenses: [{ pad: 0, type: 'luz', level: 1, cooldown: 0, shotAt: 0, target: null }] }).heat, 0, 'skipping the build time is not a rush')
})

test('a varied bill hits harder, pairs help each other, and the booth takes the door money', async () => {
  const { varietyOf, comboOf, TUNE } = await import('../src/arcade/drop/engine.ts')
  const tower = (pad: number, type: 'altavoz' | 'luz' | 'barrera' | 'laser' | 'taquilla') => ({ pad, type, level: 1 as const, cooldown: 0, shotAt: 0, target: null })
  assert.equal(varietyOf({ defenses: [tower(0, 'altavoz'), tower(1, 'altavoz'), tower(2, 'luz')] }), 0); assert.ok(Math.abs(varietyOf({ defenses: [tower(0, 'altavoz'), tower(1, 'barrera'), tower(2, 'luz'), tower(3, 'laser')] }) - TUNE.variety * 2) < 1e-9)
  const base: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 1, queue: [{ type: 'hippies', at: 1e9 }], enemies: [{ id: 1, type: 'waterparty', distance: 120, hp: 100, maxHp: 100, slowUntil: 0, stunUntil: 0 }] }
  const hurt = (defenses: DropState['defenses']) => 100 - stepDrop({ ...base, defenses }, 10).enemies[0].hp
  assert.ok(Math.abs(hurt([tower(0, 'luz'), { ...tower(0, 'barrera') }]) - hurt([tower(0, 'luz')]) * TUNE.combo) < 1e-9, 'the bombo hits slowed people harder')
  assert.ok(Math.abs(hurt([tower(0, 'laser'), { ...tower(0, 'taquilla') }]) - hurt([tower(0, 'laser')]) * TUNE.combo) < 1e-9, 'the laser hits harder by a booth')
  assert.match(comboOf({ ...base, defenses: [tower(0, 'luz'), tower(1, 'barrera')] }, tower(0, 'luz'))!, /25 %/); assert.equal(comboOf({ ...base, defenses: [tower(0, 'luz'), tower(10, 'barrera')] }, tower(0, 'luz')), null, 'too far apart')
  const cleared = (defenses: DropState['defenses']) => stepDrop({ ...base, money: 0, queue: [], enemies: [], defenses }, 10)
  const plain = cleared([]), door = cleared([tower(0, 'taquilla')]); assert.ok(door.money > plain.money); assert.equal(door.defenses[0].earned, door.money - plain.money)
  assert.equal(cleared([tower(0, 'taquilla'), tower(1, 'taquilla')]).money, door.money, 'there is only one door')
})

test('the night remembers who got in, by kind, for the results', () => {
  const s = startDrop(createDrop()), who = (id: number, type: 'hippies' | 'tentacion') => ({ id, type, distance: PATH_LENGTH + 200, hp: 1, maxHp: 1, slowUntil: 0, stunUntil: 0 })
  const after = stepDrop({ ...s, phase: 'wave', wave: 2, queue: [], enemies: [who(1, 'hippies'), who(2, 'hippies'), who(3, 'tentacion')] }, 50)
  assert.deepEqual(after.leaks, { hippies: 2, tentacion: 1 }); assert.equal(after.leaked, 3)
  assert.equal(startDrop({ ...after, phase: 'lost' }).leaks, undefined, 'a new night starts clean')
})

/** A night in the middle of a wave, with these defenses standing and these people inside. */
const scene = (make: Partial<DropState>, enemies: Partial<DropState['enemies'][number]>[] = []): DropState => ({ ...callWave(startDrop(createDrop(make.difficulty, make.day))), queue: [], ...make,
  enemies: enemies.map((e, i) => ({ id: i + 1, type: 'waterparty', lane: 0, distance: 200, hp: 500, maxHp: 500, slowUntil: 0, stunUntil: 0, ...e } as DropState['enemies'][number])) })
const tower = (pad: number, type: 'altavoz' | 'luz' | 'barrera' | 'laser' | 'taquilla', more: object = {}) => ({ pad, type, level: 1 as const, cooldown: 0, shotAt: 0, target: null, ...more })

test('each new room brings its own boss and its own face, and AFTER HOURS takes turns with the three', async () => {
  const { bossOf } = await import('../src/arcade/drop/engine.ts'), types = (w: number, room?: 'azotea' | 'parking') => new Set(waveQueue(w, room).map(q => q.type))
  assert.ok(types(10).has('segurata')); assert.ok(types(10, 'azotea').has('vecino')); assert.ok(types(10, 'parking').has('promotor'))
  for (let w = 1; w <= WAVES; w++) assert.ok(!types(w).has('globero') && !types(w).has('influencer'), 'the three old rooms keep their ten waves')
  assert.ok(types(6, 'azotea').has('globero')); assert.ok(types(6, 'parking').has('influencer'))
  assert.ok(types(12).has('globero') && types(12).has('influencer'))
  assert.equal(new Set([10, 15, 20].map(w => bossOf('normal', w))).size, 3)
})

test('the neighbour shuts up the dearest defense for a while, and the promoter lets three more in', async () => {
  const { TUNE, jammedPads } = await import('../src/arcade/drop/engine.ts')
  let s = scene({ difficulty: 'azotea', wave: 10, defenses: [tower(0, 'altavoz', { spent: 50 }), tower(5, 'luz', { spent: 300 })] }, [{ type: 'vecino', hp: 9000, maxHp: 9000 }])
  s = run(s, TUNE.hushEvery / 2 + 100); assert.deepEqual([...jammedPads(s)], [5])
  s = run(s, TUNE.hushMs + 100); assert.equal(jammedPads(s).size, 0, 'and then it plays again')
  let p = scene({ difficulty: 'parking', wave: 10 }, [{ type: 'promotor', hp: 9000, maxHp: 9000 }])
  p = run(p, TUNE.listEvery / 2 + 100); assert.equal(p.enemies.length, 1 + TUNE.listSize)
  assert.ok(p.enemies.slice(1).every(e => e.cheap), 'his guests pay almost nothing')
})

test('balloons take whole hits, and whoever is near someone live walks faster', async () => {
  const { MAPS, TUNE } = await import('../src/arcade/drop/engine.ts'), pad = MAPS.normal.pads.findIndex(p => Math.hypot(p.x - pointAt(200).x, p.y - pointAt(200).y) < 100)
  let s = scene({ defenses: [tower(pad, 'altavoz')] }, [{ type: 'globero', guard: TUNE.guard }])
  s = stepDrop(s, 50); assert.equal(s.enemies[0].hp, 500); assert.equal(s.enemies[0].guard, TUNE.guard - 1)
  const walked = (friend: string) => { const n = run(scene({}, [{}, { type: friend as 'hippies', distance: 210 }]), 500); return n.enemies[0].distance - 200 }
  assert.ok(Math.abs(walked('influencer') / walked('hippies') - TUNE.liveSpeed) < .02)
})

test('the night of the day: the same for everybody, a new one every date, and each rule changes the night', async () => {
  const { DAY_RULES, nightOfDay, priceOf, upgradeCost, startAfter, isDark, START_MONEY: base } = await import('../src/arcade/drop/engine.ts')
  assert.deepEqual(nightOfDay('2026-12-31'), nightOfDay('2026-12-31'))
  const nights = Array.from({ length: 35 }, (_, i) => { const n = nightOfDay(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)); return `${n.rule} ${n.room}` })
  assert.equal(new Set(nights).size, 35, 'thirty-five nights before one repeats')
  const on = (rule: keyof typeof DAY_RULES) => startDrop(createDrop('normal', { key: '2027-01-01', rule })), plain = startDrop(createDrop())
  assert.equal(buildDefense(on('singraves'), 0, 'altavoz').defenses.length, 0); assert.equal(buildDefense(on('singraves'), 0, 'luz').defenses.length, 1); assert.ok(on('singraves').money > base)
  assert.ok(isDark(on('aoscuras'))); assert.ok(!isDark(plain))
  assert.ok(priceOf(on('rebajas'), 'luz') < priceOf(plain, 'luz')); assert.ok(upgradeCost(tower(0, 'luz'), on('rebajas').day) > upgradeCost(tower(0, 'luz')))
  assert.ok(waveQueue(3, 'normal', 'hippies').length > waveQueue(3).length)
  assert.equal(on('fiesta').lives, Math.ceil(plain.lives / 2)); assert.ok(on('resaca').money > plain.money)
  const loaded = scene({ mike: 99 }, [{}]); assert.notEqual(useMike(loaded), loaded); const hungover = { ...loaded, day: on('resaca').day }; assert.equal(useMike(hungover), hungover)
  const saved: DropState = { ...on('fiesta'), phase: 'won', wave: WAVES }; assert.equal(startAfter(saved), saved, 'it ends when it ends')
})

test('medals: only saved nights count, three per defense, and what each night and streak keeps', async () => {
  const { medalsOf } = await import('../src/arcade/drop/engine.ts')
  const box = new Map<string, string>(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v) }
  const { saveMedals, readMedals, goldOf, saveDay, readDays, streakOf } = await import('../src/arcade/drop/keep.ts')
  const night: DropState = { ...startDrop(createDrop()), phase: 'won', defenses: [tower(0, 'altavoz', { level: 4, branch: 'a', dealt: 900 }), tower(1, 'luz', { dealt: 100 })] }
  assert.deepEqual(medalsOf({ ...night, phase: 'lost' }), [])
  assert.deepEqual(medalsOf(night).map(m => m.type + m.medal), ['altavoz1', 'altavoz2', 'altavoz3', 'luz1'])
  assert.equal(saveMedals(night).length, 4); assert.equal(saveMedals(night).length, 0, 'each one is won once'); assert.deepEqual([...goldOf(readMedals())], ['altavoz'])
  const won = { won: true, lives: 5, wave: 10 }
  for (const key of ['2026-12-30', '2026-12-31', '2027-01-01']) assert.ok(saveDay(key, won))
  assert.ok(!saveDay('2027-01-01', { won: false, lives: 0, wave: 4 }), 'a worse try does not erase the good one')
  assert.equal(streakOf(readDays(), '2027-01-01'), 3); assert.equal(streakOf(readDays(), '2027-01-02'), 3, 'today is still to be played'); assert.equal(streakOf(readDays(), '2027-01-03'), 0)
  box.set('danz-drop-medals-v1', '"roto"'); assert.deepEqual(readMedals(), {})
})

test('balance of the new rooms: a varied defense saves them and four towers do not', async () => {
  const { MAPS, mikeNeed, pathLength, upgradeDefense } = await import('../src/arcade/drop/engine.ts')
  const night = (mode: 'azotea' | 'parking', pick: ('altavoz' | 'luz' | 'barrera')[]) => {
    const map = MAPS[mode], seen = (p: { x: number; y: number }) => map.lanes.reduce((n, lane) => { let c = 0; for (let d = 0; d < pathLength(lane); d += 10) { const q = pointAt(d, lane); if (Math.hypot(q.x - p.x, q.y - p.y) < 110) c++ } return n + c }, 0)
    const order = map.pads.map((p, i) => [seen(p), i]).sort((a, b) => b[0] - a[0]).map(x => x[1]); let s = startDrop(createDrop(mode))
    for (let t = 0; t < 40 * 60000 && (s.phase === 'build' || s.phase === 'wave'); t += 50) {
      if (s.defenses.length < pick.length) s = buildDefense(s, order[s.defenses.length], pick[s.defenses.length])
      else for (const d of s.defenses) if (d.level < 4) s = upgradeDefense(s, d.pad, d.type === 'barrera' ? 'b' : 'a')
      if (s.mike >= mikeNeed(s.mikeLevel) && s.enemies.length > 5) s = useMike(s)
      s = stepDrop(s, 50)
    }
    return s.phase
  }
  for (const mode of ['azotea', 'parking'] as const) {
    assert.equal(night(mode, ['altavoz', 'luz', 'barrera', 'altavoz', 'luz', 'altavoz', 'altavoz', 'luz']), 'won', mode)
    assert.equal(night(mode, ['luz', 'altavoz', 'altavoz', 'luz']), 'lost', mode)
  }
})

test('picking on a friend: the night and the mark travel in the link, and whatever is not one is refused', async () => {
  const { compareMarks, dayOf, markOf, packDare, unpackDare } = await import('../src/arcade/drop/dare.ts')
  const end: DropState = { ...startDrop(createDrop('parking', { key: '2027-01-01', rule: 'rebajas' })), phase: 'won', wave: WAVES, lives: 7, elapsed: 605_000, defenses: [tower(0, 'altavoz'), tower(1, 'altavoz'), tower(2, 'taquilla')] }
  const mark = markOf(end)!; assert.deepEqual(mark, { room: 'parking', rule: 'rebajas', kind: 'won', main: 7, tie: 605, bill: { altavoz: 2, taquilla: 1 } })
  assert.match(packDare(mark), /^[a-z0-9-]+$/); assert.deepEqual(unpackDare(packDare(mark)), mark)
  const after = markOf({ ...end, day: undefined, phase: 'lost', after: true, wave: 17, cleared: 16, kills: 412 })!; assert.equal(after.kind, 'after'); assert.deepEqual(unpackDare(packDare(after)), after)
  assert.equal(markOf({ ...end, phase: 'paused' }), null); assert.equal(markOf({ ...end, phase: 'lost', wave: 1, cleared: 0 }), null, 'nothing to brag about')
  for (const bad of [null, '', 'd1', 'd1-90w-7-gt-20001', 'd1-40w-zz-gt-20001', 'd1-40w-7-gt-zzzzz', 'd2-40w-7-gt-20001', 'd1-41a-g-gt-20001', '<script>']) assert.equal(unpackDare(bad), null, String(bad))
  assert.ok(compareMarks(mark, { ...mark, main: 6 }) > 0); assert.ok(compareMarks(mark, { ...mark, tie: 700 }) > 0, 'the quicker one wins a tie'); assert.equal(compareMarks(mark, mark), 0)
  assert.ok(compareMarks({ ...mark, kind: 'lost', main: 9 }, mark) < 0)
  assert.equal(dayOf(mark, { key: 'hoy', rule: 'rebajas', room: 'parking' })?.key, 'hoy'); assert.equal(dayOf(mark, { key: 'hoy', rule: 'fiesta', room: 'parking' })?.key, '')
  assert.deepEqual(startDrop({ ...end, dare: mark }).dare, mark, 'the rematch is against the same mark')
})
