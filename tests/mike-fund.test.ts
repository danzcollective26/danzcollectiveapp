import assert from 'node:assert/strict'
import { test } from 'node:test'
import { choose, createGame, FUSION_LEVEL, FUSIONS, fusionReady, MAX_LEVEL, orbiters, step, upgradeOptions, WEAPONS, type Game, type WeaponId } from '../src/arcade/mike/engine.ts'
import { buy, canBuy, cleanFund, costOf, earn, holdRun, nextUpgrade, NO_PERKS, openFund, PERK_IDS, PERKS, readFund, takeHeld, type Fund } from '../src/arcade/mike/taller.ts'

test('the fund buys levels in order, never goes negative and stops at the maximum', () => {
  let fund = earn(cleanFund(null), 130)
  assert.equal(canBuy(fund, 'fajos'), false)
  assert.equal(buy(fund, 'fajos'), fund)
  fund = buy(fund, 'chaleco')
  assert.deepEqual([fund.money, fund.perks.chaleco], [10, 1])
  fund = earn(fund, 1e6)
  for (const id of PERK_IDS) { while (costOf(fund, id) !== null) fund = buy(fund, id); assert.equal(fund.perks[id], PERKS[id].costs.length) }
  assert.ok(fund.money > 0)
})

test('damaged or edited storage becomes a valid fund', () => {
  assert.deepEqual(cleanFund('x'), { money: 0, perks: NO_PERKS })
  assert.deepEqual(cleanFund({ money: -5, perks: { chaleco: 99, fajos: '3', otra: 4 } }), { money: 0, perks: { ...NO_PERKS, chaleco: PERKS.chaleco.costs.length } })
  assert.equal(earn(cleanFund(null), NaN).money, 0)
})

test('without upgrades a run is the original one; with them Mike starts stronger', () => {
  const plain = createGame('madrid', 5), bought = createGame('madrid', 5, { ...NO_PERKS, chaleco: 5, suelas: 3 })
  assert.deepEqual([plain.mike.maxHp, plain.mike.speed], [100, 178])
  assert.equal(bought.mike.maxHp, 140)
  assert.ok(bought.mike.speed > plain.mike.speed)
})

test('la fianza saves Mike once and only once', () => {
  const g = createGame('madrid', 5, { ...NO_PERKS, fianza: 1 })
  const hit = () => { g.mike.hp = 1; g.mike.invuln = 0; g.shots.push({ id: g.nextId++, from: 'zombi', kind: 'flash', x: g.mike.x, y: g.mike.y, vx: 0, vy: 0, r: 9, dmg: 50, life: 1, pierce: 0, bounces: 0, hit: [] }); step(g) }
  hit(); assert.equal(g.phase, 'playing'); assert.ok(g.mike.hp >= 49)
  hit(); assert.equal(g.phase, 'lost')
})

function maxed(id: WeaponId, extra: boolean): Game {
  const g = createGame('madrid', 9)
  g.weapons = [{ id, level: MAX_LEVEL, cd: 0 }]
  if (extra) g.passives = [{ id: FUSIONS[id].with, level: 1 }]
  return g
}
test('every weapon fuses only at level five with its extra, once, and still works', () => {
  for (const id of Object.keys(WEAPONS) as WeaponId[]) {
    assert.equal(fusionReady(maxed(id, false), id), false)
    assert.ok(!upgradeOptions(maxed(id, false)).includes(id))
    const g = maxed(id, true)
    assert.ok(upgradeOptions(g).includes(id))
    g.mike.xp = g.mike.xpNext; step(g)
    assert.ok(g.choices.includes(id), `${id} is offered as soon as it is ready`)
    choose(g, id)
    assert.equal(g.weapons[0].level, FUSION_LEVEL)
    assert.ok(!upgradeOptions(g).includes(id))
    g.mike.invuln = 99
    for (let i = 0; i < 240 && g.phase === 'playing'; i++) { step(g); for (const s of g.shots) assert.ok(Number.isFinite(s.dmg) && Number.isFinite(s.life)); for (const o of orbiters(g)) assert.ok(Number.isFinite(o.dmg) && Number.isFinite(o.x)) }
    for (const w of g.weapons) assert.ok(Number.isFinite(w.cd))
  }
})

test('the money of a run cut short waits for the next visit, once', () => {
  const box = new Map<string, string>(), real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => { box.set(k, v) }, removeItem: (k: string) => { box.delete(k) } } })
  try {
    holdRun(120.7); holdRun(150)
    assert.equal(openFund().money, 150)
    assert.equal(readFund().money, 150)
    assert.equal(openFund().money, 150, 'not paid twice')
    holdRun(NaN); assert.equal(takeHeld(), 0)
  } finally { if (real) Object.defineProperty(globalThis, 'localStorage', real); else delete (globalThis as { localStorage?: unknown }).localStorage }
})

test('the result knows the next upgrade and what is missing for it', () => {
  assert.deepEqual(nextUpgrade({ money: 62, perks: { ...NO_PERKS } }), { id: 'cartera', cost: 100, missing: 38 })
  assert.equal(nextUpgrade({ money: 500, perks: { ...NO_PERKS } })?.missing, 0)
  assert.equal(nextUpgrade({ money: 0, perks: Object.fromEntries(PERK_IDS.map(id => [id, PERKS[id].costs.length])) as Fund['perks'] }), null)
})
