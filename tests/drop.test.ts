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
  assert.equal(shapes.size, 3, 'three different layouts')
  assert.equal(MAPS.lleno.lanes.length, 2, 'the full house opens two doors')
})

test('on the two-door night enemies alternate doors and a fallen multipasao splits on its own lane', () => {
  let s = callWave(startDrop(createDrop('lleno'), 'lleno'))
  for (let i = 0; i < 80 && s.enemies.length < 2; i++) s = stepDrop(s, 100)
  assert.deepEqual(new Set(s.enemies.map(e => e.lane)), new Set([0, 1]))
  const crash: DropState = { ...s, queue: [{ type: 'hippies', at: 999999 }], defenses: [{ pad: 11, type: 'altavoz', level: 3, cooldown: 0, shotAt: 0, target: null }], enemies: [{ id: 50, type: 'multipasao', lane: 1, distance: 700, hp: .5, maxHp: 11, slowUntil: 0, stunUntil: 0 }] }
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
  s = run(s, BUILD_MS + 100); assert.equal(s.phase, 'wave'); assert.equal(s.wave, 1)
  s = run(s, 60000)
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
  assert.equal(charged.mike, 0); assert.equal(charged.enemies[0].hp, 17)
  const frozen = stepDrop(charged, 100); assert.equal(frozen.enemies[0].distance, 100)
  const weak = { ...charged, mike: 3 }; assert.equal(useMike(weak), weak)
})

test('barriers slow enemies inside their range', () => {
  const base: DropState = { ...startDrop(createDrop()), phase: 'wave', wave: 1, queue: [], enemies: [{ id: 1, type: 'guysong', distance: 0, hp: 99, maxHp: 99, slowUntil: 0, stunUntil: 0 }] }
  const free = stepDrop(base, 100)
  const slowed = stepDrop({ ...base, defenses: [{ pad: 0, type: 'barrera', level: 1, cooldown: 0, shotAt: 0, target: null }], enemies: [{ ...base.enemies[0], distance: 290 }] }, 100)
  assert.ok(slowed.enemies[0].distance - 290 < free.enemies[0].distance)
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
  const { mikePower, MIKE_MAX_LEVEL } = await import('../src/arcade/drop/engine.ts')
  assert.deepEqual(mikePower(1), { stunMs: 2500, damage: 3 })
  assert.deepEqual(mikePower(3), { stunMs: 4000, damage: 9 })
  assert.deepEqual(mikePower(9), mikePower(MIKE_MAX_LEVEL))
  let s: DropState = callWave(startDrop(createDrop()))
  for (let i = 0; i < 40 && s.enemies.length === 0; i++) s = stepDrop(s, 100)
  assert.ok(s.enemies.length > 0)
  assert.equal(s.mikeLevel, 1)
  const levels: number[] = []
  for (let use = 0; use < 4; use++) { s = useMike({ ...s, mike: MIKE_FULL }); levels.push(s.mikeLevel) }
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

test('the same steady player saves the quiet night, scrapes through Saturday and loses the full house', async () => {
  const { upgradeDefense } = await import('../src/arcade/drop/engine.ts')
  const plan = [[1, 'altavoz'], [3, 'luz'], [5, 'altavoz'], [0, 'barrera'], [6, 'luz'], [2, 'altavoz'], [8, 'altavoz'], [9, 'barrera']] as const
  const night = (mode: 'tranquila' | 'normal' | 'lleno') => {
    let s = startDrop(createDrop(mode), mode)
    for (let t = 0; t < 30 * 60000 && (s.phase === 'build' || s.phase === 'wave'); t += 50) {
      const next = plan.find(([pad]) => !s.defenses.some(d => d.pad === pad)); if (next) s = buildDefense(s, next[0], next[1])
      for (const d of s.defenses) if (d.level < 2) s = upgradeDefense(s, d.pad, d.type === 'barrera' ? 'b' : 'a')
      s = stepDrop(s, 50)
    }
    return s
  }
  const easy = night('tranquila'), normal = night('normal'), hard = night('lleno')
  assert.equal(easy.phase, 'won'); assert.equal(normal.phase, 'won'); assert.equal(hard.phase, 'lost')
  assert.ok(easy.lives / 20 > normal.lives / 15, 'more aforo left on the quiet night')
})
