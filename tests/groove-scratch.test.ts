import assert from 'node:assert/strict'
import test from 'node:test'
import { advance, createScratch, dropping, grab, medalOf, multiplier, press, readScratch, release, saveScratch, trigger, turn, TEMAS, type Dir, type Scratch } from '../src/arcade/scratchnight/engine.ts'

type Bot = (g: Scratch, random: () => number) => void
const ended = (g: Scratch) => g.phase === 'over' || g.phase === 'win'
function play(seed: number, bot: Bot, drop = true) {
  const g = createScratch(seed); let s = seed * 7 + 1; const random = () => (s = s * 48271 % 2147483647) / 2147483647
  for (let i = 0; i < 40_000 && !ended(g); i++) { advance(g); g.fx.length = 0; bot(g, random); if (drop) trigger(g) }
  assert.ok(ended(g), 'the session has to end'); return g
}
/** Aims at every mark with a human timing error. */
function human(sd: number, slips = .02): Bot {
  const plan = new Map<number, number>(); let until = 0, way: Dir = 1, free = 0
  return (g, random) => {
    if (until > g.time) turn(g, .03 * way)
    if (dropping(g)) { if (g.time >= free) { press(g, random() < .5 ? 1 : -1); free = g.time + 260 } return }
    for (const m of [...g.marks]) {
      if (m.hit) continue
      if (!plan.has(m.id)) plan.set(m.id, random() < slips ? Infinity : m.at + (random() + random() + random() + random() - 2) / .577 * sd)
      if (g.time >= plan.get(m.id)!) { plan.set(m.id, Infinity); way = random() < slips ? (m.dir === 1 ? -1 : 1) : m.dir; press(g, way); if (m.len) until = m.at + m.len }
    }
  }
}
/** Advances to the start of the first track and gives back its marks. */
function opening(seed: number) { const g = createScratch(seed); while (!g.marks.length) advance(g); return g }
const until = (g: Scratch, time: number) => { while (g.time < time) advance(g) }
const phrases = (seed: number) => { const g = createScratch(seed), seen = new Map<number, string>(); for (let i = 0; i < 40_000 && !ended(g); i++) { advance(g); g.energy = 100; for (const m of g.marks) seen.set(m.id, `${m.at}:${m.dir}:${m.len}`) } return [...seen.values()].join() }

test('the same seed is the same session, another seed is another one', () => {
  assert.equal(phrases(7), phrases(7)); assert.notEqual(phrases(7), phrases(8)); assert.notEqual(phrases(8), phrases(9))
})
test('a normal player gets to the end; doing nothing or waving about does not', () => {
  for (const seed of [1, 32, 63, 94, 125, 156]) {
    assert.equal(play(seed, human(45)).phase, 'win', `normal ${seed}`)
    assert.equal(play(seed, () => {}).phase, 'over', `nothing ${seed}`)
    assert.equal(play(seed, g => { if (!g.hand.down) grab(g); turn(g, .03) }).phase, 'over', `turning round ${seed}`)
    for (const every of [100, 150, 200, 250, 500]) assert.equal(play(seed, g => { if (g.time % every === 0) press(g, Math.floor(g.time / every) % 2 ? 1 : -1) }).phase, 'over', `waving every ${every} ms, ${seed}`)
  }
})
test('precision decides the medal', () => {
  const middle = (sd: number, slips: number) => [1, 32, 63, 94, 125].map(seed => play(seed, human(sd, slips)).score).sort((a, b) => a - b)[2]
  assert.equal(medalOf(middle(5, 0)), 'oro'); assert.equal(medalOf(middle(50, .02)), 'plata'); assert.notEqual(medalOf(middle(95, .08)), 'oro')
})
test('a stroke counts by when the hand STARTED, and only in the direction of the arrow', () => {
  const good = opening(3), mark = good.marks[0]; until(good, mark.at); press(good, mark.dir)
  assert.equal(good.stats.perfects, 1); assert.equal(good.combo, 1); assert.ok(good.score > 0)
  const bad = opening(3), first = bad.marks[0]; until(bad, first.at); press(bad, first.dir === 1 ? -1 : 1)
  assert.equal(bad.stats.misses, 1); assert.equal(bad.combo, 0); assert.equal(bad.score, 0)
  const slow = opening(3), m = slow.marks[0]; until(slow, m.at - 10); grab(slow)
  for (let i = 0; i < 4; i++) { turn(slow, .02 * m.dir); advance(slow) }
  assert.equal(slow.stats.perfects, 1)
})
test('one long turn is one stroke; stopping or coming back allows another', () => {
  const g = opening(5); until(g, g.marks[0].at); grab(g); const dir = g.marks[0].dir
  for (let i = 0; i < 30; i++) { turn(g, .05 * dir); advance(g) }
  assert.equal(g.stats.hits, 1); assert.equal(g.stats.noises, 0)
})
test('mistakes cost people after the first phrase, not during it', () => {
  const g = opening(11), first = g.energy; until(g, g.from + 6 * g.beatMs); assert.ok(g.stats.misses > 1); assert.equal(g.energy, first)
  until(g, g.from + 14 * g.beatMs); assert.ok(g.energy < first)
})
test('a long mark wants the plate moving until it ends', () => {
  const run = (hold: boolean) => {
    const g = createScratch(1); for (let i = 0; i < 40_000 && !g.long; i++) { advance(g); g.energy = 100; for (const m of [...g.marks]) if (!m.hit && g.time === m.at) press(g, m.dir) }
    const long = g.long!; assert.ok(long); const before = g.stats.misses; if (!hold) release(g)
    while (g.long) { if (hold) turn(g, .02 * long.dir); advance(g) }
    return { longs: g.stats.longs, misses: g.stats.misses - before }
  }
  assert.deepEqual(run(true), { longs: 1, misses: 0 }); assert.deepEqual(run(false), { longs: 0, misses: 1 })
})
test('the DROP needs the meter full, clears the lane and lets you play free', () => {
  const g = opening(2); until(g, g.from + 100); assert.equal(trigger(g), false); g.flow = 100; assert.equal(trigger(g), true); assert.ok(dropping(g)); assert.equal(g.flow, 0)
  const before = g.score, energy = g.energy; press(g, 1); assert.ok(g.score > before); press(g, -1); assert.equal(g.energy, energy)
})
test('the multiplier has a ceiling and each music keeps its own best', () => {
  assert.equal(multiplier({ combo: 0 }), 1); assert.equal(multiplier({ combo: 8 }), 2); assert.equal(multiplier({ combo: 500 }), 5)
  const data = new Map<string, string>(), had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v) } } })
  try {
    const g = createScratch(1); g.score = 5000; g.phase = 'win'; g.tema = TEMAS.length - 1; saveScratch(g, readScratch())
    assert.deepEqual(readScratch(), { best: 5000, tema: TEMAS.length, wins: 1 }); assert.equal(readScratch('wthimh').best, 0)
    g.score = 10; saveScratch(g, readScratch()); assert.equal(readScratch().best, 5000)
    data.set('danz-groove-plate-v1-practice', '{"best":-4,"tema":"x"}'); assert.deepEqual(readScratch(), { best: 0, tema: 0, wins: 0 })
  } finally { if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete (globalThis as { localStorage?: unknown }).localStorage }
})
