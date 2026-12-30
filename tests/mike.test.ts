import { cleanHeats, HEATS, heatRules, MAX_HEAT, opened } from '../src/arcade/mike/heat.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BOSS_INFO, CITIES, CITY_QUIPS, cityById, MAP, MIKE_LINES, QUIPS, ROAD_HALF, ROADS } from '../src/arcade/mike/cities.ts'
import { bosses, BURST_WARN, CARD_BREATH, choose, createGame, fireDrop, FUSION_LEVEL, gainsOf, MAX_LEVEL, MAX_PICKUPS, MAX_SLOTS, reroll, REROLLS, step, TAICHI_WARN, upgradeOptions, WEAPONS, type Game, type WeaponId } from '../src/arcade/mike/engine.ts'

const run = (g: Game, seconds: number, each?: (g: Game) => void) => {
  const end = g.time + seconds
  while (g.time < end && (g.phase === 'playing' || g.phase === 'levelup')) {
    if (g.phase === 'levelup') { choose(g, g.choices[0]); continue }
    each?.(g); step(g)
  }
}
const immortal = (g: Game) => { g.mike.hp = g.mike.maxHp = 1e9 }

/** A simple kiting bot: steps away from nearby zombis and shots, collects bills when safe, upgrades owned weapons first. */
function kite(g: Game) {
  let fx = 0, fy = 0
  for (const e of g.enemies) { const dx = g.mike.x - e.x, dy = g.mike.y - e.y, d2 = dx * dx + dy * dy + 1; if (d2 < 62500) { fx += dx / d2; fy += dy / d2 } }
  for (const s of g.shots) if (s.from === 'zombi') { const dx = g.mike.x - s.x, dy = g.mike.y - s.y, d2 = dx * dx + dy * dy + 1; if (d2 < 14400) { fx += dx / d2 * 2; fy += dy / d2 * 2 } }
  for (const w of g.warnings) { const dx = g.mike.x - w.x, dy = g.mike.y - w.y, d2 = dx * dx + dy * dy + 1; if (d2 < 8100) { fx += dx / d2 * 5; fy += dy / d2 * 5 } }
  if (Math.hypot(fx, fy) < 4e-5) { let best = null, bd = 1.6e5; for (const p of g.pickups) { const d = (p.x - g.mike.x) ** 2 + (p.y - g.mike.y) ** 2; if (d < bd) { bd = d; best = p } } if (best) { fx += (best.x - g.mike.x) * 1e-6; fy += (best.y - g.mike.y) * 1e-6 } }
  fx += (1200 - g.mike.x) * 1e-7; fy += (1200 - g.mike.y) * 1e-7
  const l = Math.hypot(fx, fy) || 1
  g.input = { x: fx / l - fy / l * 0.4, y: fy / l + fx / l * 0.4 }
  if (g.drop >= 100 && g.enemies.length > 60) fireDrop(g)
}
function botRun(cityId: 'madrid' | 'pekin', seed: number) {
  const g = createGame(cityId, seed)
  while ((g.phase === 'playing' || g.phase === 'levelup') && g.time < 600) {
    if (g.phase === 'levelup') { const owned = (id: string) => g.weapons.some(w => w.id === id); choose(g, g.choices.find(owned) ?? g.choices.find(c => c !== 'reloj' && c !== 'iman' && c !== 'zapatillas' && c !== 'inversion') ?? g.choices[0]); continue }
    kite(g); step(g)
  }
  return g
}

test('the prototype has Madrid then Beijing, and Beijing is harder', () => {
  assert.deepEqual(CITIES.map(c => c.id), ['madrid', 'pekin'])
  const m = cityById('madrid'), p = cityById('pekin')
  assert.ok(p.hp > m.hp && p.speed > m.speed && p.spawnBase > m.spawnBase && p.spawnRamp > m.spawnRamp)
  assert.ok(BOSS_INFO[p.boss].hp > BOSS_INFO[m.boss].hp)
  // Final bosses are tougher than the mid bosses of their city.
  for (const c of CITIES) assert.ok(BOSS_INFO[c.boss].hp > BOSS_INFO[c.miniboss.id].hp * 2)
})

test('every zombi and boss has funny lines', () => {
  for (const [kind, lines] of Object.entries(QUIPS)) assert.ok(lines.length >= 2, kind)
})

test('zombis arrive from every side, Mike shoots by himself and levels up', () => {
  const g = createGame('madrid', 7); immortal(g)
  const angles = new Set<number>()
  run(g, 70, x => { kite(x); for (const e of x.enemies) angles.add(Math.floor((Math.atan2(e.y - x.mike.y, e.x - x.mike.x) + Math.PI) / (Math.PI / 2))) })
  assert.ok(angles.size >= 4, 'zombis come from all four quarters')
  assert.ok(g.kills > 20, `kills ${g.kills}`)
  assert.ok(g.mike.level >= 3, `level ${g.mike.level}`)
  assert.ok(g.weapons.length + g.passives.length >= 2)
})

test('difficulty rises: later zombis have more health and the crowd grows', () => {
  const g = createGame('madrid', 3); immortal(g)
  run(g, 20); const early = g.enemies.filter(e => e.kind === 'pesado').map(e => e.maxHp)
  run(g, 200); const late = g.enemies.filter(e => e.kind === 'pesado').map(e => e.maxHp)
  assert.ok(Math.max(...late) > Math.max(...early))
  const a = createGame('madrid', 3), b = createGame('pekin', 3); immortal(a); immortal(b)
  run(a, 90); run(b, 90)
  assert.ok(b.kills + b.enemies.length > a.kills + a.enemies.length, 'Beijing sends more zombis')
})

test('a mid boss and the final boss arrive on schedule; winning needs the final boss', () => {
  for (const c of CITIES) {
    const g = createGame(c.id, 11); immortal(g)
    g.time = g.miniAt - 0.5; run(g, 1)
    assert.ok(bosses(g).some(b => b.boss === c.miniboss.id), `${c.id} mid boss`)
    g.time = c.duration - 0.5; run(g, 1)
    const boss = bosses(g).find(b => b.boss === c.boss)
    assert.ok(boss, `${c.id} final boss`)
    assert.equal(g.phase, 'playing')
    boss!.hp = 1; g.weapons[0].level = 5
    g.mike.x = boss!.x - 60; g.mike.y = boss!.y
    run(g, 20, x => { const b = bosses(x).find(e => e.boss === c.boss); if (b) { x.mike.x = b.x - 60; x.mike.y = b.y } })
    assert.equal(g.phase, 'won', `${c.id} can be won`)
    assert.ok(!g.enemies.some(e => e.state === 'segment' && e.hp > 0), 'the dragon body goes with its head')
  }
})

test('the dragon has a body that follows and hurts', () => {
  const g = createGame('pekin', 5); immortal(g)
  g.time = cityById('pekin').duration - 0.2; run(g, 3)
  assert.equal(g.enemies.filter(e => e.state === 'segment').length, 12)
})

test('Mike can lose, and the DROP clears the screen', () => {
  const g = createGame('madrid', 9)
  run(g, 600)
  assert.equal(g.phase, 'lost', 'standing still for 10 minutes is not enough')
  const d = createGame('madrid', 9); immortal(d)
  run(d, 120)
  const before = d.enemies.filter(e => e.kind !== 'boss').length
  assert.ok(before > 5)
  d.drop = 99
  assert.equal(fireDrop(d), false, 'needs a full bar')
  d.drop = 100
  assert.equal(fireDrop(d), true)
  // The wave takes about half a second to cross the screen, and Mike is safe meanwhile.
  assert.ok(d.wave && d.mike.invuln > 0.3)
  step(d)
  const kills = d.kills
  run(d, 1)
  assert.equal(d.wave, null)
  assert.ok(d.kills - kills > before / 2, 'the wave sweeps the screen')
})

test('the DROP hits a boss once, and wipes the zombi shots it passes', () => {
  const g = createGame('madrid', 3); immortal(g)
  while (!bosses(g).length && g.time < 400) run(g, 1)
  const b = bosses(g)[0]
  assert.ok(b)
  g.weapons = []; g.shots = []
  b.x = g.mike.x + 120; b.y = g.mike.y; b.hp = b.maxHp
  g.drop = 100; fireDrop(g)
  run(g, 1)
  assert.equal(g.wave, null)
  // Once is 12 %; the rest is whatever Mike's own weapons add in that second.
  assert.ok(b.hp / b.maxHp <= 0.881 && b.hp / b.maxHp > 0.8, `boss at ${b.hp / b.maxHp}`)
})

test('a boss left behind comes back to the fight', () => {
  const g = createGame('madrid', 3); immortal(g)
  while (!bosses(g).length && g.time < 400) run(g, 1)
  const b = bosses(g)[0]
  b.hp = b.maxHp = 1e9; b.state = 'chase'
  b.x = g.mike.x > MAP / 2 ? 60 : MAP - 60; b.y = g.mike.y > MAP / 2 ? 60 : MAP - 60
  const far = Math.hypot(b.x - g.mike.x, b.y - g.mike.y)
  let said = false
  run(g, 5, q => { said ||= q.events.some(e => e.text?.startsWith('¡VUELVE')) })
  assert.ok(said)
  assert.ok(Math.hypot(b.x - g.mike.x, b.y - g.mike.y) < far / 2)
})

test('too many bills pile up without losing money, safes or water', () => {
  const g = createGame('madrid', 4); immortal(g); g.weapons = []
  const far = g.mike.x > MAP / 2 ? 100 : MAP - 300
  const put = (kind: 'billete' | 'caja' | 'agua', value: number, i: number) => g.pickups.push({ id: 1e6 + i, kind, x: far + (i % 20) * 8, y: 100 + Math.floor(i / 20) * 8, value } as (typeof g.pickups)[number])
  put('caja', 25, 0); put('agua', 20, 1)
  for (let i = 2; i < MAX_PICKUPS + 100; i++) put('billete', 1, i)
  const mine = () => g.pickups.filter(p => p.id >= 1e6)
  const total = () => mine().filter(p => p.kind === 'billete').reduce((n, p) => n + p.value, 0), before = total()
  step(g)
  assert.ok(g.pickups.length <= MAX_PICKUPS)
  assert.equal(total(), before)
  assert.deepEqual(mine().filter(p => p.kind !== 'billete').map(p => p.kind), ['caja', 'agua'])
})

test('upgrades respect six slots and level five', () => {
  const g = createGame('madrid', 1)
  for (let i = 0; i < 80; i++) {
    const opts = upgradeOptions(g)
    if (!opts.length) break
    g.phase = 'levelup'; g.choices = opts.slice(0, 3); g.pendingLevels = 1
    choose(g, opts[i % opts.length])
  }
  assert.ok(g.weapons.length <= MAX_SLOTS && g.passives.length <= MAX_SLOTS)
  assert.ok([...g.weapons, ...g.passives].every(x => x.level <= 5))
})

test('the same seed plays the same game', () => {
  const a = createGame('pekin', 42), b = createGame('pekin', 42)
  run(a, 30, x => { x.input = { x: Math.sin(x.time), y: Math.cos(x.time) } })
  run(b, 30, x => { x.input = { x: Math.sin(x.time), y: Math.cos(x.time) } })
  assert.equal(a.kills, b.kills); assert.equal(a.mike.x, b.mike.x); assert.equal(a.enemies.length, b.enemies.length)
})

test('balance: a simple kiting bot reaches the Madrid boss, and Beijing is harder for it', () => {
  const madrid = [1, 2, 3].map(s => botRun('madrid', s)), pekin = [1, 2, 3].map(s => botRun('pekin', s))
  assert.ok(madrid.some(g => g.time >= cityById('madrid').duration), `Madrid times ${madrid.map(g => Math.round(g.time))}`)
  const avg = (l: Game[]) => l.reduce((s, g) => s + g.time / cityById(g.city.id).duration, 0) / l.length
  assert.ok(avg(pekin) < avg(madrid), 'Beijing lasts a smaller share of its run')
})

test('each city has its landmarks, situations and legends; walking up to a legend tells it and leaves its gift', () => {
  for (const city of CITIES) {
    const g = createGame(city.id, 7)
    const looks = new Set(g.obstacles.map(o => o.look))
    const landmarks = city.id === 'madrid' ? ['alcala', 'cibeles', 'chimeneas', 'ratonperez'] : ['cielo', 'dragones', 'leon']
    for (const l of landmarks) assert.ok(looks.has(l), `${city.id} has ${l}`)
    assert.ok(city.patterns.every(p => p.label), `${city.id} names every situation`)
    for (const lg of city.legends) assert.ok(looks.has(lg.look) && lg.lines.length > 0, `${city.id} legend ${lg.look} has a place and a story`)
    // No landmark or stall stands on the asphalt.
    const hits = (a0: number, a1: number) => ROADS.some(r => a0 < r + ROAD_HALF && a1 > r - ROAD_HALF)
    for (const o of g.obstacles) {
      const [x0, x1, y0, y1] = o.kind === 'rect' ? [o.x, o.x + o.w, o.y, o.y + o.h] : [o.x - o.r, o.x + o.r, o.y - o.r, o.y + o.r]
      assert.ok(!hits(x0, x1) && !hits(y0, y1), `${o.look} at ${x0},${y0} stays off the asphalt`)
    }
  }
  const g = createGame('madrid', 3); immortal(g)
  const house = g.obstacles.find(o => o.look === 'ratonperez')!
  assert.equal(house.kind, 'rect')
  if (house.kind !== 'rect') return
  g.enemies.length = 0
  g.mike.x = house.x + house.w / 2; g.mike.y = house.y + house.h + 40
  const bills = g.pickups.length
  g.input = { x: 0, y: 0 }; step(g)
  assert.ok(g.events.some(e => e.type === 'legend'), 'the legend is told')
  assert.ok(g.pickups.length >= bills + 5, 'the Ratoncito Pérez leaves bills')
  g.events.length = 0; step(g)
  assert.ok(!g.events.some(e => e.type === 'legend'), 'and then it rests')
})

test('street life: pigeons scatter from Mike, traffic keeps to its lane, brakes and honks when he stands in it', async () => {
  const { makeStreet, stepStreet, carXY, LANE } = await import('../src/arcade/mike/street.ts')
  const { seeded } = await import('../src/arcade/mike/engine.ts')
  const { ROADS, MAP } = await import('../src/arcade/mike/cities.ts')
  for (const city of ['madrid', 'pekin'] as const) {
    const s = makeStreet(city, seeded(5))
    assert.ok(s.pigeons.length >= 40 && s.cars.length === ROADS.length * 4 * Math.round(3 * MAP / 2400))
    for (const c of s.cars) assert.ok(ROADS.some(r => Math.abs(c.line - r) === LANE), 'every car drives on an avenue lane')
    // Walk up to a flock: the near birds take off and climb.
    const p = s.pigeons[0]
    stepStreet(s, 1 / 60, p.x + 30, p.y)
    assert.ok(p.fly)
    for (let i = 0; i < 60; i++) stepStreet(s, 1 / 60, p.hx + 30, p.hy)
    assert.ok(p.z > 50)
    // Stand on a lane in front of a car: it stops short of Mike and honks.
    const c = s.cars[0], { x, y } = carXY(c), ahead = 260
    const mx = c.axis === 'h' ? x + c.dir * ahead : x, my = c.axis === 'h' ? y : y + c.dir * ahead
    let honks = 0
    for (let i = 0; i < 180; i++) honks += stepStreet(s, 1 / 60, mx, my).length
    const d = Math.hypot(carXY(c).x - mx, carXY(c).y - my)
    assert.ok(d > 90, `car stopped ${d.toFixed(0)} from Mike`); assert.ok(honks >= 1)
    for (const k of s.cars) assert.ok(k.pos >= -160 && k.pos <= MAP + 160)
  }
})

test('an intermediate boss leaves a safe that grants one to three free upgrades without pausing the game', () => {
  const g = createGame('madrid', 3)
  const before = g.weapons.reduce((n, w) => n + w.level, 0) + g.passives.reduce((n, p) => n + p.level, 0)
  g.pickups.push({ id: 9999, kind: 'caja', x: g.mike.x + 5, y: g.mike.y, value: 1 })
  step(g)
  const chest = g.events.find(e => e.type === 'chest')
  assert.ok(chest && chest.items && chest.items.length >= 1 && chest.items.length <= 3)
  const after = g.weapons.reduce((n, w) => n + w.level, 0) + g.passives.reduce((n, p) => n + p.level, 0)
  assert.equal(after - before, chest!.items!.length)
  assert.equal(g.phase, 'playing')
  assert.ok(!g.pickups.some(p => p.kind === 'caja'))
})

test('situations keep the first one and move the rest: other order, other minute, same content', () => {
  for (const c of CITIES) {
    const plans = [1, 2, 3, 4, 5].map(s => createGame(c.id, s).plan), names = (p: typeof plans[number]) => p.map(x => x.label)
    for (const p of plans) {
      assert.equal(p[0].label, c.patterns[0].label); assert.equal(p[0].at, c.patterns[0].at)
      assert.deepEqual([...names(p)].sort(), [...names(c.patterns)].sort())
      for (let i = 1; i < p.length; i++) assert.ok(p[i].at >= p[i - 1].at)
      assert.ok(p.at(-1)!.at < c.duration, `${c.id} ends before the boss`)
    }
    assert.ok(new Set(plans.map(p => names(p).join('|'))).size > 1, `${c.id} changes order`)
    assert.deepEqual(createGame(c.id, 9).plan, createGame(c.id, 9).plan)
  }
})

test('other cards: twice per run, none of the ones already seen, and never outside the panel', () => {
  const g = createGame('madrid', 4); assert.equal(reroll(g), false)
  g.mike.xp = g.mike.xpNext; immortal(g)
  for (let i = 0; i < 600 && g.phase !== 'levelup'; i++) { g.pickups.push({ x: g.mike.x, y: g.mike.y, value: 5, kind: 'bill' } as never); step(g) }
  assert.equal(g.phase, 'levelup')
  for (let left = REROLLS; left > 0; left--) { const seen = [...g.choices]; assert.ok(reroll(g)); assert.equal(g.rerolls, left - 1); assert.equal(new Set(g.choices).size, 3); assert.ok(g.choices.every(c => !seen.includes(c))) }
  const last = [...g.choices]; assert.equal(reroll(g), false); assert.deepEqual(g.choices, last)
})

test('each weapon has a job: the chain breaks shots, bodyguards stop a blow, the printer lures', () => {
  const blow = (x: number, y: number) => ({ id: 1, from: 'zombi' as const, kind: 'claxon', x, y, vx: 0, vy: 0, r: 8, dmg: 10, life: 1, pierce: 0, bounces: 0, hit: [] })
  const shot = (weapon: 'cadena' | 'fajo') => { const g = createGame('madrid', 2); g.enemies.length = 0; g.weapons = [{ id: weapon, level: 6, cd: 99 }]
    const seen: number[] = []; for (let i = 0; i < 40; i++) { g.shots.push(blow(g.mike.x + 98, g.mike.y)); step(g); seen.push(g.shots.length) }
    return seen.at(-1)! }
  assert.ok(shot('cadena') < shot('fajo'), 'the chain clears shots')
  const g = createGame('madrid', 2); g.weapons = [{ id: 'guardas', level: 1, cd: 0 }]
  const hp = g.mike.hp, hit = () => { g.enemies.length = 0; g.mike.invuln = 0; g.shots.push(blow(g.mike.x, g.mike.y)); step(g) }
  hit(); assert.equal(g.mike.hp, hp, 'first blow stopped'); hit(); assert.ok(g.mike.hp < hp, 'the next one lands')
  // A heavy zombi walks to the printer next to it, not to Mike on the other side.
  const p = createGame('madrid', 2); immortal(p); p.enemies.length = 0; p.weapons = []; p.obstacles = []; p.spawnAcc = -999
  p.turrets.push({ x: p.mike.x + 340, y: p.mike.y, life: 5, cd: 99 })
  p.enemies.push({ id: 900, kind: 'pesado', x: p.mike.x + 240, y: p.mike.y, vx: 0, vy: 0, r: 13, hp: 999, maxHp: 999, speed: 60, dmg: 0, age: 0, cd: 9, state: 'go', timer: 0, hits: {}, value: 1, flash: 0 })
  run(p, .5); assert.ok(p.enemies[0].x > p.mike.x + 250, 'lured')
  p.turrets.length = 0; const x = p.enemies[0].x; run(p, .5); assert.ok(p.enemies[0].x < x, 'and back to Mike when it is gone')
})

test('JALEO: five levels that only add, open one by one, and survive a broken storage', () => {
  const rules = HEATS.map((_, i) => heatRules(i + 1))
  assert.deepEqual(rules[0], { crowd: 1, speed: 1, angry: false, bossHp: 1, blow: 1, pay: 1 })
  for (let i = 1; i < rules.length; i++) { assert.ok(rules[i].pay > rules[i - 1].pay); for (const k of ['crowd', 'speed', 'bossHp', 'blow'] as const) assert.ok(rules[i][k] >= rules[i - 1][k]) }
  assert.equal(cleanHeats(null, []).madrid.open, 1); assert.equal(cleanHeats({ madrid: { open: 99, pick: NaN } }, ['madrid']).madrid.open, MAX_HEAT)
  assert.deepEqual(cleanHeats({ madrid: { open: 4, pick: 9 } }, []).madrid, { open: 1, pick: 1 })
  let h = cleanHeats(null, ['madrid']); assert.equal(h.madrid.open, 2)
  h = opened(h, 'madrid', 2); assert.equal(h.madrid.open, 3); h = opened(h, 'madrid', 1); assert.equal(h.madrid.open, 3); assert.equal(opened(h, 'madrid', 5).madrid.open, MAX_HEAT)
  assert.equal(h.pekin.open, 1)
  // More money, always in whole euros.
  const paid = (heat: number) => { const g = createGame('madrid', 3, undefined, heat); immortal(g); run(g, 20); assert.ok(Number.isInteger(g.mike.money)); return g.mike.money / Math.max(1, g.mike.xp + g.kills) }
  assert.ok(paid(5) > paid(1))
})

test('city flavour: local zombie lines, Mike lines and time-ordered situations', () => {
  for (const c of CITIES) {
    assert.ok(CITY_QUIPS[c.id].length >= 6)
    for (let i = 1; i < c.patterns.length; i++) assert.ok(c.patterns[i].at >= c.patterns[i - 1].at, `${c.id} patterns in order`)
  }
  for (const k of ['level', 'money', 'hurt'] as const) assert.ok(MIKE_LINES[k].length >= 3)
  // Street stalls repeat around the map: one stall line, then a shared pause before the next.
  const g = createGame('madrid', 3); const stall = g.obstacles.findIndex(o => o.look === 'churreria')
  assert.ok(stall >= 0)
  const minor = new Set(g.city.legends.filter(l => l.minor).flatMap(l => l.lines)); let lines = 0
  for (const o of g.obstacles.filter(o => ['churreria', 'terraza', 'kiosco'].includes(o.look))) {
    g.mike.x = o.kind === 'circle' ? o.x : o.x + o.w / 2; g.mike.y = (o.kind === 'circle' ? o.y : o.y + o.h / 2) + 40
    g.events.length = 0; step(g); lines += g.events.filter(e => e.type === 'legend' && minor.has(e.text ?? '')).length
  }
  assert.ok(lines <= 2, `stall lines ${lines}`)
})

test('picking up a bill reports its positive value for the "+N €" text', () => {
  const g = createGame('madrid', 1)
  g.pickups.push({ id: 999, kind: 'billete', x: g.mike.x + 5, y: g.mike.y, value: 3 })
  step(g)
  assert.deepEqual(g.events.filter(e => e.type === 'pickup').map(e => e.r), [3])
  assert.equal(g.mike.money, 3)
})

test('a boss far away from Mike is never dropped, so the city stays winnable', () => {
  for (const c of CITIES) {
    const g = createGame(c.id, 5); immortal(g)
    g.time = c.duration - 0.5; run(g, 1)
    const boss = bosses(g).find(b => b.boss === c.boss)!
    // Opposite corners of the 3600-unit map: further than the 2600-unit straggler cull.
    boss.x = boss.y = 3500
    run(g, 0.2, x => { x.mike.x = x.mike.y = 100 })
    assert.ok(bosses(g).some(b => b.boss === c.boss), `${c.id} final boss survives being far away`)
  }
})

test('the 3D models of the diorama are complete and light enough for a phone', async () => {
  const { readFileSync } = await import('node:fs')
  const { parseModels, MAX_BONES } = await import('../src/arcade/mike/models3d.ts')
  const file = readFileSync(new URL('../public/arcade/mike-money/diorama-v3.bin', import.meta.url))
  assert.ok(file.length < 1.2e6, `${file.length} bytes`)
  const models = parseModels(new Uint8Array(file))
  for (const clip of ['idle', 'walk', 'throw', 'win', 'drop', 'fall']) assert.ok(models.get('mike')?.clips[clip], `Mike can ${clip}`)
  for (const [name, m] of models) {
    assert.ok(m.tris > 0 && m.height > 0 && m.height < 700, `${name} has a sane size`)
    assert.ok(m.bones <= MAX_BONES, `${name} fits in the bone texture`)
    for (const [clip, [first, frames]] of Object.entries(m.clips)) assert.ok((first + frames) * m.bones * 12 <= m.rows.length, `${name} ${clip}`)
  }
  // Everything a city can put on the street has a model.
  for (const c of CITIES) for (const o of createGame(c.id, 7).obstacles) assert.ok(models.has(o.look), `${c.id}: ${o.look}`)
})

test('every boss burst is announced before it leaves', () => {
  for (const [city, id] of [['madrid', 'turista'], ['pekin', 'banderin']] as const) {
    const g = createGame(city, 3); immortal(g)
    while (!bosses(g).length && g.time < 400) run(g, 1)
    const b = bosses(g)[0]
    assert.equal(b.boss, id)
    b.hp = b.maxHp = 1e9; g.shots = []
    let warned = -1, seen = 0
    run(g, 12, q => {
      if (q.events.some(e => e.type === 'windup')) warned = q.time
      q.events.length = 0
      const fresh = q.shots.filter(s => s.from === 'zombi' && s.kind === (id === 'turista' ? 'mapa' : 'banderin'))
      if (fresh.length && !seen) { seen = q.time - warned; assert.ok(warned >= 0, `${id} fired without a warning`) }
    })
    assert.ok(seen >= BURST_WARN - 0.05, `${id} warned ${seen} s before`)
  }
})

test('the taichi stops and points before stepping, and steps where he pointed', () => {
  const g = createGame('pekin', 5); immortal(g)
  let t: Game['enemies'][number] | undefined
  while (!t && g.time < 200) { run(g, 1); t = g.enemies.find(e => e.kind === 'taichi') }
  assert.ok(t)
  g.weapons = []; t.hp = 1e9; t.x = g.mike.x + 160; t.y = g.mike.y; t.state = 'go'; t.cd = 0
  step(g)
  assert.equal(t.state, 'aim')
  const from = g.time, target = [t.aimX, t.aimY]
  while (t.state === 'aim' && g.phase === 'playing') step(g)
  assert.ok(g.time - from >= TAICHI_WARN - 0.05)
  assert.deepEqual([t.aimX, t.aimY], target)
})

test('the cards favour what Mike already carries', () => {
  let owned = 0
  const rounds = 400
  for (let i = 0; i < rounds; i++) {
    const g = createGame('madrid', i + 1)
    g.mike.xp = g.mike.xpNext; step(g)
    assert.equal(new Set(g.choices).size, 3)
    if (g.choices.includes(g.weapons[0].id)) owned++
  }
  // Three plain cards out of the whole deck would show it about one time in four.
  assert.ok(owned / rounds > 0.33 && owned / rounds < 0.65, `${owned / rounds}`)
})

test('the cards say what really changes, with the numbers of the run', () => {
  const g = createGame('madrid', 3)
  g.weapons[0].level = 2
  assert.deepEqual(gainsOf(g, 'fajo'), [{ label: 'Billetes', from: '1', to: '2' }, { label: 'Daño', from: '14', to: '15' }])
  g.passives.push({ id: 'inversion', level: 1 })
  assert.deepEqual(gainsOf(g, 'fajo')[1], { label: 'Daño', from: '16', to: '17' }, 'what Mike carries counts')
  assert.deepEqual(gainsOf(g, 'inversion'), [{ label: 'Daño de todo', from: '+12 %', to: '+24 %' }])
  // The next shots are the ones that were promised.
  g.weapons[0].level = 3; g.enemies.length = 0; g.weapons[0].cd = 0
  g.enemies.push({ id: 900, kind: 'pesado', x: g.mike.x + 200, y: g.mike.y, vx: 0, vy: 0, r: 13, hp: 999, maxHp: 999, speed: 0, dmg: 0, age: 0, cd: 9, state: 'go', timer: 0, hits: {}, value: 1, flash: 0 })
  step(g)
  const bills = g.shots.filter(s => s.kind === 'billete'); assert.equal(bills.length, 2); assert.equal(Math.round(bills[0].dmg), 17)
  for (const id of Object.keys(WEAPONS) as WeaponId[]) for (let level = 0; level < FUSION_LEVEL; level++) {
    const x = createGame('madrid', 4); x.weapons = level ? [{ id, level, cd: 1 }] : []
    const gains = gainsOf(x, id); assert.ok(gains.length > 0 && gains.length <= 2, `${id} ${level}`)
    for (const n of gains) assert.notEqual(n.from, n.to, `${id} ${level} ${n.label}`)
    if (level === MAX_LEVEL) assert.ok(gains.every(n => n.from !== undefined))
  }
})

test('a blow says who fell and where it came from, and a briefcase counts its victims', () => {
  const g = createGame('madrid', 5); immortal(g); g.enemies.length = 0; g.spawnAcc = -999; g.weapons = []
  const x = g.mike.x + 200, y = g.mike.y
  for (let i = 0; i < 6; i++) g.enemies.push({ id: 900 + i, kind: i ? 'pesado' : 'mochila', x: x + i * 6, y, vx: 0, vy: 0, r: 13, hp: 1, maxHp: 1, speed: 0, dmg: 0, age: 0, cd: 9, state: 'go', timer: 0, hits: {}, value: 1, flash: 0 })
  g.shots.push({ id: 800, from: 'mike', kind: 'maletin', x, y, vx: 0, vy: 0, r: 10, dmg: 50, life: 1, pierce: 99, bounces: 0, hit: [], tx: x, ty: y, t: 0.64, total: 0.65, radius: 80 })
  g.events.length = 0; for (let i = 0; i < 3; i++) step(g)
  const kills = g.events.filter(e => e.type === 'kill')
  assert.equal(kills.length, 6); assert.ok(kills.every(k => k.blast && Math.hypot(k.fromX! - x, k.fromY! - y) < 2)); assert.equal(kills.find(k => k.id === 900)?.kind, 'mochila')
  assert.equal(g.events.find(e => e.type === 'boom')?.n, 6)
})

test('after a card Mike has a breath, and no card opens once the last boss is down', () => {
  const g = createGame('madrid', 6); g.mike.xp = g.mike.xpNext; step(g); assert.equal(g.phase, 'levelup')
  choose(g, g.choices[0]); assert.equal(g.phase, 'playing'); assert.ok(g.mike.invuln >= CARD_BREATH)
  g.winAt = g.time + 0.5; g.mike.xp = g.mike.xpNext; step(g); assert.equal(g.phase, 'playing')
  run(g, 1); assert.equal(g.phase, 'won')
})

test('between two steps everything is shown on the way, at any screen speed, and the game never notices', async () => {
  const { createTween } = await import('../src/arcade/mike/tween.ts'), { STEP } = await import('../src/arcade/mike/engine.ts')
  for (const [hz, pace] of [[60, 1], [90, 1], [90, .35], [60, .35]] as const) {
    const g = createGame('madrid', 5), t = createTween(); g.input = { x: 1, y: 0 }; g.enemies = []; g.obstacles = []; g.spawnAcc = -999
    let acc = 0, still = 0, back = 0, last = g.mike.x
    for (let i = 0; i < hz * 2; i++) {
      acc += pace / hz; while (acc >= STEP - 1e-9) { t.before(g); step(g); acc -= STEP }
      const real = g.mike.x; let shown = 0; t.show(g, Math.max(0, acc / STEP), () => { shown = g.mike.x })
      assert.equal(g.mike.x, real, 'the game keeps its own place'); if (i > 4) { if (shown === last) still++; if (shown < last) back++ } last = shown
    }
    assert.equal(still, 0, `${hz} Hz at ${pace}: repeated pictures`); assert.equal(back, 0, `${hz} Hz at ${pace}: it goes back`)
  }
  // A jump (a boss that comes back) is shown where it lands, and a picture that fails leaves the game as it was.
  const g = createGame('madrid', 5), t = createTween(), e = g.enemies[0]; t.before(g); const x = e.x += 500
  t.show(g, .5, () => assert.equal(e.x, x)); g.mike.x += 10; const mx = g.mike.x
  assert.throws(() => t.show(g, .5, () => { throw new Error('no picture') })); assert.equal(g.mike.x, mx)
})

test('the bell bikes of Beijing leave the screen before they go', () => {
  const g = createGame('pekin', 3); g.view = { w: 390, h: 844 }; g.obstacles = []; g.mike.hp = g.mike.maxHp = 1e9
  const bike = { ...g.enemies[0], id: 9001, kind: 'timbre' as const, x: g.mike.x + 120, y: g.mike.y, speed: 205, hp: 1e9, maxHp: 1e9, hits: {}, state: 'cw' as const, age: 0 }; g.enemies = [bike]
  let last = bike; for (let i = 0; i < 60 * 30 && g.enemies.some(e => e.id === 9001); i++) { g.patternsDone = 99; g.spawnAcc = -999; while (g.phase === 'levelup') choose(g, g.choices[0]); step(g); last = bike }
  assert.ok(!g.enemies.some(e => e.id === 9001), 'it leaves'); assert.ok(last.age > 10)
  assert.ok(Math.abs(last.x - g.mike.x) > g.view.w / 2 || Math.abs(last.y - g.mike.y) > g.view.h / 2, 'nobody sees it go')
})
