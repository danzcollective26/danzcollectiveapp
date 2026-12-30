import assert from 'node:assert/strict'
import test from 'node:test'
import { BOSS_TUNES, FORCE, loudness, tension } from '../src/arcade/groovenight/audio.ts'
import { advance, beginStroke, choose, createNight, dropping, endStroke, fieldSize, keySlash, medalOf, multiplier, place, recordNight, resize, strokeTo, TEMAS, TICK, trigger, UPGRADES, type Fx, type Night } from '../src/arcade/groovenight/engine.ts'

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

/** A human who dodges feedback: one gesture every 430 ms on average, aimed with an error of `slip` world units. */
const human = (seed: number, f: { w: number; h: number }, slip: number, exact = true) => {
  const g = createNight(seed, f.w, f.h, 120, exact); let next = 0, s = seed * 7 + 1
  const rnd = () => (s = s * 48271 % 2147483647) / 2147483647, off = () => (rnd() + rnd() + rnd() - 1.5) * 1.3 * slip
  run(g, g => g.phase === 'win' || g.phase === 'over', g => {
    if (g.phase === 'shop') choose(g, 0)
    g.discs = g.discs.filter(d => d.kind !== 'acople')
    if (g.flow >= 100) trigger(g)
    if (g.phase !== 'play' || g.time < next) return
    const d = g.discs.filter(d => d.kind !== 'acople' && g.flight - d.born > 500).sort((a, b) => a.born + a.life * 1000 - b.born - b.life * 1000)[0]
    if (g.boss?.open) slash(g, g.boss.x + off() / (g.w / 2), g.boss.y, g.boss.angle, g.boss.r)
    else if (d) { const p = place(d, g.flight); slash(g, p.x + off() / (g.w / 2), p.y + off() / g.h, d.dir ?? rnd() * 3) } else return
    next = g.time + 430 * (.7 + rnd() * .6)
  }, 200_000)
  return g
}
const median = (list: number[]) => list.sort((a, b) => a - b)[Math.floor(list.length / 2)]

test('upright and sideways phones play the same night, so one ranking is fair', () => {
  const seeds = Array.from({ length: 60 }, (_, i) => i * 31 + 1), up = seeds.map(s => human(s, phone, .8)), side = seeds.map(s => human(s, wide, .9))
  const ratio = median(up.map(g => g.score)) / median(side.map(g => g.score)); assert.ok(ratio > .75 && ratio < 1.33, `puntos ${ratio}`)
  const wins = [up, side].map(list => list.filter(g => g.phase === 'win').length / seeds.length); assert.ok(Math.abs(wins[0] - wins[1]) < .25, `victorias ${wins}`)
})

test('a DANZ song and the practice music give exactly the same points', () => {
  for (const seed of [3, 40, 91]) assert.equal(human(seed, phone, .5, true).score, human(seed, phone, .5, false).score)
})

test('mashing the arrows does not win nights; a wrong key costs the combo and a pause', () => {
  let wins = 0
  for (let seed = 1; seed <= 20; seed++) {
    const g = createNight(seed, wide.w, wide.h); let next = 0, turn = 0
    run(g, g => g.phase === 'win' || g.phase === 'over', g => { if (g.phase === 'shop') choose(g, 0); if (g.flow >= 100) trigger(g); if (g.time >= next) { keySlash(g, [0, Math.PI / 2, Math.PI, -Math.PI / 2][turn++ % 4]); next = g.time + 200 } }, 200_000)
    if (g.phase === 'win') wins++
  }
  assert.ok(wins <= 4, `${wins} de 20`)
  const g = createNight(5, wide.w, wide.h); run(g, g => g.phase === 'play' && g.discs.length > 0); g.combo = 12; keySlash(g, 0); assert.equal(g.combo, 0); assert.ok(g.fx.some(f => f.type === 'swish'))
})

test('the house plays harder with every multiplier, the climb starts at 60 % of the DROP and each boss has its own tune', () => {
  for (let i = 1; i < FORCE.length; i++) assert.ok(FORCE[i] > FORCE[i - 1])
  assert.equal(tension(60, false), 0); assert.equal(tension(80, false), .5); assert.equal(tension(100, false), 1); assert.equal(tension(100, true), 0)
  assert.equal(loudness(0), 0); assert.equal(loudness(100), 1); assert.ok(loudness(50) > .2 && loudness(50) < .5)
  assert.equal(BOSS_TUNES.length, 2); assert.notDeepEqual(BOSS_TUNES[0].lead, BOSS_TUNES[1].lead); for (const tune of BOSS_TUNES) { assert.equal(tune.bass.length, 16); assert.equal(tune.lead.length, 16); assert.equal(tune.chords.length, 4) }
})
