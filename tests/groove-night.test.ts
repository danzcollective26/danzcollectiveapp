import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, beginStroke, choose, createNight, dropping, endStroke, fieldSize, medalOf, multiplier, place, recordNight, resize, strokeTo, TEMAS, TICK, trigger, UPGRADES, type Fx, type Night } from '../src/arcade/groovenight/engine.ts'

const phone = fieldSize(390, 844), wide = fieldSize(844, 390)
const run = (g: Night, until: (g: Night) => boolean, each: (g: Night) => void = () => {}, limit = 90_000) => { const seen: Fx[] = []; for (let i = 0; i < limit && !until(g); i++) { advance(g); seen.push(...g.fx.splice(0)); each(g) } return seen }
const slash = (g: Night, x: number, y: number, angle: number, half = 1.4) => { const dx = Math.cos(angle) * half / (g.w / 2), dy = Math.sin(angle) * half / g.h; beginStroke(g, x - dx, y - dy); strokeTo(g, x + dx, y + dy); endStroke(g) }
/** Cuts every reachable record except feedback, and always follows the boss line. */
const player = (g: Night) => {
  if (g.phase === 'shop') choose(g, 0)
  if (g.phase !== 'play' || g.time % 200) return
  if (g.boss?.open) { slash(g, g.boss.x, g.boss.y, g.boss.angle, g.boss.r); return }
  const d = g.discs.find(d => d.kind !== 'acople' && g.flight - d.born > 550); if (!d) return
  const p = place(d, g.flight); slash(g, p.x, p.y, d.dir ?? 1)
}

test('the same seed always throws the same night', () => {
  const a = createNight(77, phone.w, phone.h), b = createNight(77, phone.w, phone.h)
  for (let i = 0; i < 3000; i++) { advance(a); advance(b); player(a); player(b) }
  assert.deepEqual(a, b); assert.equal(a.time, 3000 * TICK)
})

test('a stroke through a record cuts it once and scores; standing still never does', () => {
  const g = createNight(5, phone.w, phone.h); run(g, g => g.phase === 'play' && g.discs.some(d => g.flight - d.born > 600))
  const d = g.discs.find(d => g.flight - d.born > 600)!, p = place(d, g.flight), before = g.stats.cuts
  beginStroke(g, p.x, p.y); endStroke(g); assert.equal(g.stats.cuts, before)
  slash(g, p.x, p.y, 0); assert.ok(g.stats.cuts > before); assert.ok(g.score > 0)
  const cuts = g.stats.cuts; slash(g, p.x, p.y, 0, .3); assert.equal(g.stats.cuts, cuts)
})

test('doing nothing empties the floor and ends the night', () => {
  for (const f of [phone, wide]) { const g = createNight(9, f.w, f.h), fx = run(g, g => g.phase === 'over'); assert.equal(g.phase, 'over'); assert.equal(g.score, 0); assert.ok(fx.some(f => f.type === 'miss')) }
})

test('cutting a feedback box costs people, unless you wear headphones', () => {
  for (const shield of [0, 1]) {
    const g = createNight(3, phone.w, phone.h); run(g, g => g.discs.some(d => d.kind === 'acople' && g.flight - d.born > 600), g => { g.energy = 90; player(g) })
    g.shield = shield; g.energy = 90; g.discs = g.discs.filter(d => d.kind === 'acople'); const p = place(g.discs[0], g.flight); g.fx = []; slash(g, p.x, p.y, 0)
    assert.ok(g.fx.some(f => f.type === 'acople' && f.shield === Boolean(shield))); assert.equal(g.energy < 90, !shield); assert.equal(g.shield, 0)
  }
})

test('the DROP only fires when charged', () => {
  const g = createNight(4, phone.w, phone.h); run(g, g => g.phase === 'play'); g.flow = 99; trigger(g); assert.equal(dropping(g), false)
  g.flow = 100; trigger(g); assert.equal(dropping(g), true)
})

test('a full night goes through six tracks, five upgrades and two bosses in both orientations', () => {
  for (const f of [phone, wide]) {
    const g = createNight(21, f.w, f.h), fx = run(g, g => g.phase === 'win' || g.phase === 'over', g => { g.energy = 100; player(g) }, 200_000)
    assert.equal(g.phase, 'win'); assert.equal(fx.filter(f => f.type === 'bossDown').length, 2)
    assert.equal(Object.values(g.upgrades).reduce((a, n) => a + (n ?? 0), 0), TEMAS.length - 1)
    for (const id in g.upgrades) assert.ok(g.upgrades[id as keyof typeof UPGRADES]! <= UPGRADES[id as keyof typeof UPGRADES].max)
    const minutes = g.time / 60_000; assert.ok(minutes > 2.5 && minutes < 8, `${minutes} min`)
  }
})

test('turning the phone keeps the night and every record on screen', () => {
  const g = createNight(8, phone.w, phone.h); run(g, g => g.time > 9000, g => { g.energy = 100; player(g) }); const { score, energy } = g
  resize(g, wide.w, wide.h); assert.equal(g.score, score); assert.equal(g.energy, energy)
  for (const d of g.discs) assert.ok(Math.abs(place(d, g.flight).x) <= 1.6)
})

test('multiplier, medals and the local record', () => {
  const g = createNight(1, phone.w, phone.h); g.combo = 0; assert.equal(multiplier(g), 1); g.combo = 400; assert.equal(multiplier(g), 5)
  assert.equal(medalOf(0), null); assert.equal(medalOf(2_000_000), 'oro')
  g.score = 500; const first = recordNight(g, { best: 900, tema: 2, wins: 0, seen: [] }); assert.equal(first.best, 900); assert.equal(first.tema, 2)
  g.score = 1200; assert.equal(recordNight(g, first).best, 1200)
})
