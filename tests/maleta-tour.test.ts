import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aim, CASE, createGame, drop, HAND_Y, kindAt, left, PIECES, radius, shake, step, takeEvents, win, type Game, type Kind, type Level, type Rules } from '../src/arcade/maleta/engine.ts'
import { complete, done, GIGS, nextGig, parseTour, say, starsFor } from '../src/arcade/maleta/tour.ts'
import { parseSkin, SKINS } from '../src/arcade/maleta/skins.ts'

const run = (g: Game, seconds: number) => { for (let i = 0; i < seconds * 120 && g.phase === 'playing'; i++) step(g) }
const put = (g: Game, level: Level, x: number, y = PIECES[level].r, kind: Kind = 'plain') => { g.pieces.push({ id: g.ids++, kind, level, x, y, vx: 0, vy: 0, a: 0, w: 0, age: 1, over: 0, squash: 0, from: PIECES[level].r }); return g.pieces.at(-1)! }
const rules = (o: Partial<Rules> = {}): Rules => ({ seed: 1, pieces: 10, ...o })
/** A decent player: joins equals when the way is clear, otherwise drops where the pile is lowest. */
function play(index: number, seed: number) {
  const gig = GIGS[index], g = createGame(gig.seed, gig); let s = seed * 7919 + index + 1
  const random = () => (s = s * 16807 % 2147483647) / 2147483647
  while (g.phase === 'playing') {
    if (complete(gig, g)) { win(g); break }
    if (g.cooldown <= 0 && left(g) > 0) {
      const r = PIECES[g.current].r, same = g.currentKind === 'junk' ? undefined : g.pieces.filter(p => p.level === g.current && p.kind !== 'junk').sort((a, b) => b.y - a.y)[0]
      let x = 5, low = Infinity
      if (same && !g.pieces.some(q => q !== same && q.y > same.y && Math.abs(q.x - same.x) < PIECES[q.level].r + r * .6)) x = same.x + (random() - .5) * .5
      else for (let k = 0; k < 11; k++) {
        const at = g.pad + r + (CASE.w - 2 * (g.pad + r)) * k / 10; let y = r
        for (const p of g.pieces) { const rr = r + PIECES[p.level].r, d = Math.abs(p.x - at); if (d < rr) y = Math.max(y, p.y + Math.sqrt(rr * rr - d * d)) }
        y += random() * 1.6; if (y < low) { low = y; x = at }
      }
      aim(g, x); drop(g)
    }
    if (left(g) === 0 || g.danger > .3) shake(g)
    for (let n = 0; n < 110; n++) step(g)
    for (const p of g.pieces) assert.ok(p.x >= g.pad + radius(p) - .01 && p.x <= CASE.w - g.pad - radius(p) + .01)
  }
  return g
}

test('LA GIRA has fifteen gigs, every fifth one is big, and three stars ask for more than two', () => {
  assert.equal(GIGS.length, 15); assert.equal(new Set(GIGS.map(g => g.name)).size, 15)
  GIGS.forEach((g, i) => { assert.equal(Boolean(g.big), i % 5 === 4, g.name); assert.ok(g.stars[0] > g.stars[1] && g.stars[1] > 0 && g.stars[0] < g.pieces, g.name); for (const goal of g.goals) assert.ok(say(goal).length > 5) })
  assert.deepEqual([starsFor(GIGS[0], 12), starsFor(GIGS[0], GIGS[0].stars[1]), starsFor(GIGS[0], 0)], [3, 2, 1])
})

test('every gig can be passed, and its three stars can be reached', () => {
  GIGS.forEach((gig, i) => {
    let passed = 0, best = 0
    for (let seed = 1; seed <= 80 && !(passed >= 2 && best === 3); seed++) { const g = play(i, seed); if (g.phase === 'won') { passed++; best = Math.max(best, starsFor(gig, left(g))) } }
    assert.ok(passed >= 2, `${gig.name} was passed ${passed} times`); assert.equal(best, 3, `${gig.name} three stars`)
  })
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
