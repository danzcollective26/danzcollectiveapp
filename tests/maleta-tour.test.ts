import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aim, CASE, createGame, drop, HAND_Y, kindAt, left, PIECES, queueAt, radius, shake, step, takeEvents, win, type Game, type Kind, type Level, type Rules } from '../src/arcade/maleta/engine.ts'
import { complete, done, GIGS, nextGig, parseTour, say, starsFor, tell, type Gig, type Goal } from '../src/arcade/maleta/tour.ts'
import { ALL_GIGS } from '../src/arcade/maleta/weeks.ts'
import { play } from '../scripts/maleta/ajuste.ts'
import { parseSkin, SKINS } from '../src/arcade/maleta/skins.ts'

const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 120 && g.phase === 'playing'; i++) step(g) }
const put = (g: Game, level: Level, x: number, y = PIECES[level].r, kind: Kind = 'plain') => { g.pieces.push({ id: g.ids++, kind, level, x, y, vx: 0, vy: 0, a: 0, w: 0, age: 1, over: 0, squash: 0, from: PIECES[level].r }); return g.pieces.at(-1)! }
const rules = (o: Partial<Rules> = {}): Rules => ({ seed: 1, pieces: 10, ...o })
/** A decent player with an unsteady hand, the same one the gigs were tuned with. */
const game = (gig: Gig, seed: number, i: number) => { const g = play(gig, seed, i, gig.pieces); for (const p of g.pieces) assert.ok(p.x >= g.pad + radius(p) - .01 && p.x <= CASE.w - g.pad - radius(p) + .01); return complete(gig, g) ? starsFor(gig, left(g)) : 0 }
/** The fewest pieces that can add up to what a gig asks for: two of a size make one of the next, so nothing cleverer exists. */
function fewest(gig: Gig) {
  const worth = (o: Goal) => o.type === 'make' || o.type === 'both' ? o.n * 2 ** o.level : o.type === 'double' ? 2 * 2 ** 6 : 0, ask = gig.goals.reduce((n, o) => n + worth(o), 0)
  let got = (gig.start ?? []).reduce((n, o) => n + (o.kind === 'junk' ? 0 : 2 ** o.level), 0), n = 0; while (got < ask) { if (kindAt(gig, n) !== 'junk') got += 2 ** queueAt(gig.seed, n); n++ } return n
}

test('LA GIRA has fifteen gigs, every fifth one is big, and three stars ask for more than two', () => {
  assert.equal(GIGS.length, 15); assert.equal(new Set(GIGS.map(g => g.name)).size, 15)
  GIGS.forEach((g, i) => { assert.equal(Boolean(g.big), i % 5 === 4, g.name); assert.ok(g.stars[0] > g.stars[1] && g.stars[1] > 0 && g.stars[0] < g.pieces, g.name); for (const goal of g.goals) assert.ok(say(goal).length > 5) })
  assert.deepEqual([starsFor(GIGS[0], 12), starsFor(GIGS[0], GIGS[0].stars[1]), starsFor(GIGS[0], 0)], [3, 2, 1])
})

test('every gig can be passed, and its three stars can be reached, also in the ones of the week', () => {
  ALL_GIGS.forEach((gig, i) => {
    let passed = 0, best = 0; const own = i < GIGS.length ? i : i - GIGS.length
    for (let seed = 1; seed <= 60 && !(passed >= 2 && best === 3); seed++) { const n = game(gig, seed, own); if (n) { passed++; best = Math.max(best, n) } }
    assert.ok(passed >= 2, `${gig.name} was passed ${passed} times`); assert.equal(best, 3, `${gig.name} three stars`)
  })
})
test('the leftovers of three stars fit in the pieces each gig gives', () => {
  for (const gig of ALL_GIGS) assert.ok(gig.pieces - fewest(gig) >= gig.stars[0], `${gig.name}: ${gig.pieces} pieces, ${fewest(gig)} at least and ${gig.stars[0]} to spare`)
})
test('the tour climbs: the last five gigs close less often than the first five', () => {
  const closes = (list: readonly number[]) => { let n = 0; for (const i of list) for (let seed = 1; seed <= 12; seed++) if (game(GIGS[i], seed, i)) n++; return n / list.length / 12 }
  const first = closes([0, 1, 2, 3, 4]), last = closes([10, 11, 12, 13, 14]); assert.ok(first > last + .05 && last > .5, `${first} and ${last}`)
})
test('several at once must stay apart, few pieces means few, and the fragile one must reach the end', () => {
  const both: Goal = { type: 'both', level: 3, n: 2 }, g = createGame(1, rules()); put(g, 3, 1.4); put(g, 3, 8.6); assert.equal(done(both, g), 2); put(g, 3, 3.9); run(g, .4); assert.equal(done(both, g), 1); assert.equal(g.made[4], 1)
  const clear: Goal = { type: 'clear', n: 1 }; assert.equal(done(clear, g), 0); assert.equal(tell(clear, g), '2→1'); g.pieces.pop(); assert.equal(done(clear, g), 1)
  const keep: Goal = { type: 'keep', level: 4 }, start = [{ kind: 'glass', level: 4, x: 5, keep: true }] as const, h = createGame(1, rules({ start })); assert.equal(done(keep, h), 1)
  put(h, 3, 5, HAND_Y).age = 0; run(h, 1.5); assert.equal(h.phase, 'short'); assert.equal(done(keep, h), 0); assert.ok(!complete({ goals: [keep] }, h))
  const k = createGame(1, rules({ start })); put(k, 4, 5, HAND_Y).age = 0; run(k, 1.5); assert.equal(k.phase, 'playing'); assert.equal(done(keep, k), 1, 'joined with its equal it is safe')
})
test('a low roof loses sooner, a cheap MENEO loads sooner and what happens halfway comes at its piece', () => {
  const low = createGame(1, rules({ top: 6 })); put(low, 4, 5); put(low, 4, 5, 5.2); put(low, 3, 5, 8); run(low, .5); assert.ok(low.danger > 0)
  const quick = createGame(1, rules({ need: 1 })); put(quick, 1, 4); put(quick, 1, 5.4); run(quick, .3); assert.ok(takeEvents(quick).some(e => e.type === 'ready')); assert.ok(shake(quick))
  const twist = { belt: { speed: 5, every: 8 } }, g = createGame(1, rules({ turns: [{ at: 1, name: 'A', text: 'B', twist }] })); step(g); assert.equal(g.twist, null); run(g, .5); drop(g); step(g); assert.equal(g.twist, twist); assert.ok(takeEvents(g).some(e => e.type === 'twist' && e.index === 0))
})

test('the pieces of a gig are always the same and they run out', () => {
  const g = createGame(1, rules({ pieces: 2 })); aim(g, 2); assert.ok(drop(g)); run(g, .6); aim(g, 8); assert.ok(drop(g)); run(g, .6)
  assert.equal(left(g), 0); assert.equal(drop(g), false)
  run(g, 6); assert.equal(g.phase, 'short'); assert.ok(takeEvents(g).some(e => e.type === 'short'))
  assert.equal(left(createGame(1)), Infinity)
  const a = Array.from({ length: 30 }, (_, i) => kindAt(GIGS[12], i)); assert.deepEqual(a, Array.from({ length: 30 }, (_, i) => kindAt(GIGS[12], i))); assert.ok(a.includes('glass') && a.includes('junk'))
})

test('junk never fuses and a fusion beside it throws it out', () => {
  const g = createGame(1, rules()); put(g, 2, 2, undefined, 'junk'); put(g, 2, 2 + PIECES[2].r * 2, undefined, 'junk'); put(g, 2, 2 + PIECES[2].r * 4)
  run(g, .3); assert.equal(g.pieces.length, 3)
  put(g, 2, 2 + PIECES[2].r * 6); run(g, .3)
  assert.equal(g.made[3], 1); assert.equal(g.thrown, 1); assert.equal(g.pieces.filter(p => p.kind === 'junk').length, 1); assert.ok(takeEvents(g).some(e => e.type === 'out'))
})

test('a fragile piece survives its own fall and its equal, and breaks under something else', () => {
  const fall = put(createGame(1, rules()), 1, 5, HAND_Y, 'glass'); fall.age = 0
  const g = createGame(1, rules()); g.pieces.push(fall); run(g, 1.5); assert.equal(g.pieces.length, 1)
  const h = createGame(1, rules()); put(h, 1, 5, undefined, 'glass'); put(h, 1, 5, HAND_Y).age = 0; run(h, 1.5); assert.deepEqual(h.pieces.map(p => [p.level, p.kind]), [[2, 'plain']])
  const k = createGame(1, rules()); put(k, 1, 5, undefined, 'glass'); put(k, 3, 5, HAND_Y).age = 0; run(k, 1.5); assert.deepEqual(k.pieces.map(p => p.level), [3]); assert.ok(takeEvents(k).some(e => e.type === 'break'))
})

test('foam makes the case narrower and a won case no longer loses', () => {
  const g = createGame(1, rules({ pad: 1.4 })); aim(g, 0); assert.ok(Math.abs(g.handX - 1.4 - PIECES[g.current].r) < 1e-9)
  put(g, 4, 5, CASE.h + 2).over = 1.7; win(g); assert.equal(g.phase, 'won'); for (let i = 0; i < 400; i++) step(g); assert.equal(g.phase, 'won')
})

test('goals count what they say and the stars survive broken storage', () => {
  const state = { made: [0, 0, 0, 1, 0, 0, 0], chain: 2, thrown: 5, doubles: 0 }
  assert.equal(done({ type: 'make', level: 3, n: 2 }, state), 1); assert.equal(done({ type: 'throw', n: 2 }, state), 2); assert.equal(complete({ goals: [{ type: 'chain', n: 3 }] }, state), false)
  assert.deepEqual(parseTour('{no'), GIGS.map(() => 0)); assert.equal(nextGig(parseTour(null)), 0)
  const saved = parseTour('[3,9,0,2]'); assert.deepEqual(saved.slice(0, 5), [3, 3, 0, 0, 0]); assert.equal(nextGig(saved), 2); assert.equal(nextGig(GIGS.map(() => 1)), 14)
})

test('each big gig gives one case, and a case not won cannot be worn', () => {
  assert.deepEqual(GIGS.flatMap((gig, i) => gig.big ? [i] : []), SKINS.flatMap(skin => skin.gig ?? []))
  const none = GIGS.map(() => 0), five = GIGS.map((_, i) => i < 5 ? 1 : 0)
  assert.equal(parseSkin('acida', none).id, 'serie'); assert.equal(parseSkin('acida', five).id, 'acida'); assert.equal(parseSkin('oro', five).id, 'serie'); assert.equal(parseSkin('nada', five).id, 'serie'); assert.equal(parseSkin(null, five).id, 'serie')
})
