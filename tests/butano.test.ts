import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NO_INPUT, STEP, TUNING, beamAt, bouncerY, careerOpen, cleanRecords, createGame, daySeed, difficulty, doorShut, dueling, emptyRecords, heat, keysLeft, moverAt, multiplier, recordCareer, recordRun, step, surface, takeEvents, type Game, type GameEvent, type Hazard, type Input } from '../src/arcade/butano/engine.ts'
import { AZOTEA, FACHADA, PATIO, ROUTE, W } from '../src/arcade/butano/levels.ts'
import { CAREER, FRIENDS } from '../src/arcade/butano/career.ts'
import { challengeLink, packChallenge, packPath, unpackChallenge, unpackPath } from '../src/arcade/butano/challenge.ts'
import { HOODIES, earned } from '../src/arcade/butano/crew.ts'
import { RULES, dailyPlan } from '../src/arcade/butano/daily.ts'
import { createBot } from './butanoBot.ts'

const run = (g: Game, seconds: number, input: Partial<Input> | ((t: number) => Partial<Input>) = {}) => {
  const events: GameEvent[] = []
  for (let i = 0; i < Math.round(seconds / STEP); i++) { step(g, { ...NO_INPUT, ...(typeof input === 'function' ? input(i * STEP) : input) }); events.push(...takeEvents(g)) }
  return events
}
/** Past the title card, nobody throwing, nobody walking about. */
const quiet = (stage = 0, loop = 0) => { const g = createGame(7, stage, loop); run(g, 1.5); g.wait = 1e9; g.windup = false; g.hazards = []; g.pots.forEach(p => { p.state = 'rota'; p.clock = 1e9 }); return g }
const stand = (g: Game, floor: number, x: number) => { Object.assign(g.player, { floor, mover: null, ladder: null, x, y: surface(g.level.floors[floor], x), vx: 0, vy: 0, jumping: false, bouncing: false }) }
const cylinder = (g: Game, floor: number, x: number, dir: -1 | 1): Hazard => { const h: Hazard = { id: g.nextId++, kind: 'bombona', x, y: surface(g.level.floors[floor], x) - TUNING.bombona, vx: 0, vy: 0, r: TUNING.bombona, dir, floor, mode: 'roll', ladder: null, pending: null, seen: g.level.ladders.map(l => l.id), spin: 0, clock: 0, age: 0, jumped: 0, x0: 0, x1: W, sx: 0, sy: 0, dead: false }; g.hazards.push(h); return h }

test('every screen is well formed: ids are indexes, ladders and objects sit on their floors', () => {
  for (const l of [...ROUTE, ...CAREER]) {
    for (const list of [l.floors, l.ladders, l.bouncers, l.movers, l.pots, l.items, l.beams ?? []]) list.forEach((o, i) => assert.equal(o.id, i, l.id))
    for (const s of l.ladders) for (const f of [l.floors[s.lower], l.floors[s.upper]]) assert.ok(s.x >= f.x0 + 9 && s.x <= f.x1 - 9, `${l.id}: ladder ${s.id}`)
    for (const s of l.ladders) { const gap = surface(l.floors[s.lower], s.x) - surface(l.floors[s.upper], s.x); assert.ok(gap > 66 && gap < 96, `${l.id}: ladder ${s.id} climbs ${gap}`) }
    for (const o of [...l.items, ...l.walkers.map(w => ({ x: w.x0, floor: w.floor })), l.fountain, l.start, l.goal]) { const f = l.floors[o.floor]; assert.ok(o.x >= f.x0 + 4 && o.x <= f.x1 - 4, `${l.id}: ${JSON.stringify(o)}`) }
  }
})

test('standing still, a cylinder can be jumped over a wide range of moments', () => {
  let ok = 0
  for (let d = 14; d <= 50; d += 2) {
    const g = quiet(); stand(g, 0, 150); const c = cylinder(g, 0, 240, -1); let at = -1
    run(g, 2.2, t => { if (at < 0 && c.x - g.player.x < d) at = t; return { jump: at >= 0 && t - at < 0.25, jumpPressed: at === t } })
    if (g.hits === 0) ok++
  }
  assert.ok(ok >= 9, `${ok} of 19 distances are safe`)
  const g = quiet(); stand(g, 0, 150); cylinder(g, 0, 240, -1); run(g, 2)
  assert.equal(g.hearts, 2)
})

test('a jump pays on landing, charges the horns and builds the multiplier', () => {
  const g = quiet(); stand(g, 0, 150); const c = cylinder(g, 0, 240, -1); let at = -1
  run(g, 2.2, t => { if (at < 0 && c.x - g.player.x < 30) at = t; return { jump: at >= 0 && t - at < 0.25, jumpPressed: at === t } })
  assert.equal(g.score, 100); assert.equal(g.horns, 1)
  assert.deepEqual([0, 2, 3, 6, 12, 50].map(multiplier), [1, 1, 2, 3, 5, 5])
})

test('holding the button jumps clearly higher than tapping it', () => {
  const apex = (hold: number) => { const g = quiet(); stand(g, 0, 150); const y = g.player.y; let top = y; run(g, 0.9, t => { top = Math.min(top, g.player.y); return { jump: t < hold, jumpPressed: t === 0 } }); return y - top }
  const tap = apex(0.05), held = apex(0.5)
  assert.ok(tap > 2 * TUNING.bombona && held > tap + 12, `tap ${tap}, held ${held}`)
})

test('forgiveness: late jumps off an edge and early jumps before landing both count', () => {
  const g = quiet(1); stand(g, 1, 96); let off = -1
  const e = run(g, 0.6, t => { if (off < 0 && g.player.floor === null) off = t; const press = off >= 0 && t - off > 0.05 && t - off < 0.055; return { right: true, jump: press, jumpPressed: press } })
  assert.ok(off > 0 && e.some(v => v.type === 'jump'))
  const b = quiet(); stand(b, 0, 150); let sent = false
  run(b, 1.2, t => { const p = b.player, near = !sent && t > 0.1 && p.vy > 0 && surface(FACHADA.floors[0], p.x) - p.y < 12; if (near) sent = true; return { jumpPressed: t === 0 || near } })
  assert.equal(b.player.jumpId, 2)
})

test('ladders catch you from the ground and from the air, broken ones stop short', () => {
  const g = quiet(); stand(g, 0, 282); run(g, 1.6, { up: true }); assert.equal(g.player.floor, 1)
  const a = quiet(); stand(a, 0, 262); run(a, 2, t => ({ jumpPressed: t === 0, right: t < 0.25, up: t > 0.31 })); assert.equal(a.player.floor, 1)
  const b = quiet(); stand(b, 1, 196); run(b, 2, { up: true }); assert.equal(b.player.floor, null); assert.equal(b.player.ladder, 5)
  run(b, 1.5, { down: true }); assert.equal(b.player.floor, 1)
})

test('awnings and mattresses reach the floor above and tear after their uses', () => {
  for (const [stage, level] of ROUTE.entries()) for (const pad of level.bouncers) {
    const g = quiet(stage); let bounces = 0
    for (let n = 0; n < pad.uses + 1; n++) {
      Object.assign(g.player, { floor: null, mover: null, ladder: null, x: pad.x, y: bouncerY(level, pad.id) - 12, vx: 0, vy: 40, jumping: false, bouncing: false, stun: 0 })
      let top = 999; const e = run(g, 0.55, () => { top = Math.min(top, g.player.y); return {} })
      if (e.some(v => v.type === 'bounce')) { bounces++; const next = [...level.floors.map(f => surface(f, pad.x)), ...level.movers.map(m => m.y)].filter(y => y < bouncerY(level, pad.id) - 20).sort((p, q) => q - p)[0]; assert.ok(top < next, `${level.id}: pad ${pad.id} tops at ${top}, floor at ${next}`) }
    }
    assert.equal(bounces, pad.uses)
  }
})

test('moving lines carry you', () => {
  const g = quiet(1); const at = moverAt(PATIO, 0, g.levelTime); Object.assign(g.player, { floor: null, x: at.x, y: at.y - 6, vy: 10 })
  run(g, 0.2); assert.equal(g.player.mover, 0); const off = g.player.x - moverAt(PATIO, 0, g.levelTime).x
  run(g, 3); assert.equal(g.player.mover, 0); assert.ok(Math.abs(g.player.x - moverAt(PATIO, 0, g.levelTime).x - off) < 0.5)
})

test('a cylinder hisses before taking a ladder, and never one you are already on', () => {
  const g = createGame(3); const hissed = new Map<number, number>(); let seen = 0
  for (let i = 0; i < 120 * 120; i++) {
    step(g, NO_INPUT); g.phase = 'play'; g.hearts = 3; g.sleep = 1; g.player.invuln = 1; stand(g, 0, 330)
    for (const e of takeEvents(g)) if (e.type === 'hiss') hissed.set(e.id, g.time)
    for (const h of g.hazards) if (h.mode === 'ladder' && hissed.has(h.id)) { assert.ok(g.time - hissed.get(h.id)! > 0.35); hissed.delete(h.id); seen++ }
  }
  assert.ok(seen >= 4, `${seen} descents`)
  const b = quiet(); const l = FACHADA.ladders[0]; const c = cylinder(b, 1, l.x - 30, 1); c.pending = l.id
  Object.assign(b.player, { ladder: l.id, floor: null, x: l.x, y: surface(FACHADA.floors[0], l.x) - 30 }); run(b, 1)
  assert.notEqual(c.mode, 'ladder')
})

test('the slipper lands where the circle is and only hurts at the end', () => {
  const g = quiet(1); stand(g, 0, 180); g.wait = 0; g.windup = true; g.throws = 0
  let early = false; for (let i = 0; i < 120 * 3 && g.hits === 0; i++) { step(g, NO_INPUT); const h = g.hazards.find(o => o.kind === 'zapatilla'); if (g.hits && h && h.spin < 0.74) early = true }
  assert.equal(g.hits, 1); assert.equal(early, false)
  const m = quiet(1); stand(m, 0, 180); m.wait = 0; m.windup = true; let t0 = -1
  run(m, 2.2, t => { if (t0 < 0 && m.hazards.length) t0 = t; if (t0 >= 0) m.wait = 1e9; return { right: t0 >= 0 && t - t0 > 0.35 } }); assert.equal(m.hits, 0, 'half a second of reaction is enough')
})

test('pigeons can be stepped on, the cat cannot', () => {
  for (const [kind, hits] of [['paloma', 0], ['gato', 1]] as const) {
    const g = quiet(); const h = cylinder(g, 0, 230, 1); Object.assign(h, { kind, mode: 'walk', r: 8, x0: 229, x1: 231, y: surface(FACHADA.floors[0], 230) })
    Object.assign(g.player, { floor: null, x: 230, y: h.y - 40, vy: 60 }); run(g, 0.5); assert.equal(g.hits, hits, kind)
  }
})

test('water makes you unstoppable; horns clear what is near and need a full charge', () => {
  const g = quiet(); stand(g, 2, 330); run(g, 0.4, { right: true }); assert.ok(g.player.water > 0); assert.equal(g.fountain, false)
  stand(g, 0, 150); cylinder(g, 0, 200, -1); run(g, 1); assert.equal(g.hits, 0); assert.equal(g.hazards.length, 0)
  const h = quiet(); stand(h, 0, 150); cylinder(h, 0, 230, -1); cylinder(h, 4, 200, -1); run(h, STEP, { hornsPressed: true }); assert.equal(h.hazards.length, 2)
  h.horns = TUNING.hornsNeed; run(h, STEP, { hornsPressed: true }); assert.equal(h.hazards.length, 1); assert.equal(h.horns, 0)
})

test('no hit chains: after one you have two seconds to get away, and the third ends the run', () => {
  const g = quiet(); stand(g, 0, 150); for (let i = 0; i < 4; i++) cylinder(g, 0, 190 + i * 22, -1)
  run(g, 1.6); assert.equal(g.hearts, 2)
  g.hearts = 1; g.player.invuln = 0; stand(g, 0, 150); g.hazards = []; cylinder(g, 0, 180, -1); const e = run(g, 1)
  assert.equal(g.phase, 'over'); assert.equal(e.filter(v => v.type === 'over').length, 1)
})

test('sleep runs out: a heart and a jolt, not the end', () => {
  const g = quiet(); g.sleep = 0.001; const e = run(g, 0.5)
  assert.ok(e.some(v => v.type === 'yawn')); assert.equal(g.hearts, 2); assert.ok(g.sleep > 0.3)
})

test('the roof door only opens with the four keys', () => {
  const g = quiet(2); stand(g, AZOTEA.goal.floor, AZOTEA.goal.x); run(g, 0.3); assert.equal(g.phase, 'play'); assert.equal(keysLeft(g), 4)
  let e: GameEvent[] = []; for (const k of AZOTEA.items) { stand(g, k.floor, k.x); e = e.concat(run(g, 0.05)) }
  assert.equal(e.filter(v => v.type === 'unlock').length, 1)
  stand(g, AZOTEA.goal.floor, AZOTEA.goal.x); run(g, 0.1); assert.equal(g.phase, 'clear'); assert.equal(g.stars[2], 3)
  run(g, 3.6); assert.equal(g.loop, 1); assert.equal(g.level.id, 'fachada')
})

test('same seed, same delivery; each vuelta is faster', () => {
  const trace = (seed: number) => { const g = createGame(seed, 2); return run(g, 40, () => { g.hearts = 3; g.sleep = 1; return {} }).filter(e => e.type === 'throw' || e.type === 'smash').map(e => JSON.stringify(e)).join() }
  assert.equal(trace(daySeed(new Date(2026, 11, 24))), trace(20261224)); assert.notEqual(trace(1), trace(2))
  assert.ok(difficulty(2).bpm > difficulty(0).bpm && difficulty(2).speed > difficulty(0).speed)
})

test('records keep the best of each kind', () => {
  const g = createGame(1); g.score = 900; g.stars = [2]; const a = recordRun(emptyRecords(), g, null)
  assert.deepEqual([a.best, a.stars], [900, [2, 0, 0]])
  g.score = 400; g.stars = [1, 3]; const b = recordRun(a, g, 20261224)
  assert.deepEqual([b.best, b.stars, b.daily], [900, [2, 0, 0], { day: 20261224, best: 400 }], 'the day has its own maps: no stars for the classic screens')
})

test('a simple autopilot gets home on all three screens: they are fair', () => {
  for (let stage = 0; stage < 3; stage++) {
    let wins = 0
    for (let seed = 1; seed <= 12; seed++) { const g = createGame(seed, stage), bot = createBot(); for (let i = 0; i < 120 * 100 && g.phase !== 'clear' && g.phase !== 'over'; i++) { step(g, bot(g)); takeEvents(g) } if (g.phase === 'clear') wins++ }
    assert.ok(wins >= 9, `screen ${stage + 1}: ${wins} of 12`)
  }
})

test('the career: twelve levels, always harder, each with its own friend and something to say', () => {
  assert.equal(CAREER.length, 12); assert.equal(new Set(CAREER.map(l => l.id)).size, 12); assert.equal(new Set(CAREER.map(l => l.friend.id)).size, 12)
  CAREER.forEach((l, i) => { assert.equal(l.number, i + 1); assert.ok(FRIENDS[l.friend.id] && l.line.length > 20 && l.line.length < 110, l.id); if (i) assert.ok(l.heat! > CAREER[i - 1].heat!, `${l.id} is faster than the one before`) })
  assert.equal(heat(createGame(1, 11, 0, CAREER)), 3.8)
  for (const l of CAREER) for (const q of l.crowd ?? [l.bau!]) { const f = l.floors[q.floor]; assert.ok(q.x > f.x0 + 14 && q.x < f.x1 - 14, `Bau stands on something in ${l.id}`) }
  // Doors come in pairs of one colour, and none stands where a fountain would hide it.
  for (const l of CAREER) for (const d of l.doors ?? []) { const o = l.doors![d.to], f = l.floors[d.floor]; assert.equal(o.to, d.id); assert.equal(o.ink, d.ink); assert.ok(d.x > f.x0 + 14 && d.x < f.x1 - 14 && Math.abs(l.fountain.x - d.x) + Math.abs(l.fountain.floor - d.floor) * 99 > 26, `${l.id}: door ${d.id}`) }
  // Lasers never stand on a ladder: you would have nowhere to wait.
  for (const l of CAREER) for (const b of l.beams ?? []) for (const s of l.ladders) if (s.lower === b.floor || s.upper === b.floor) assert.ok(Math.abs(s.x - b.x) > 24, `${l.id}: laser ${b.id} and ladder ${s.id}`)
})

test('the career opens level by level and keeps the best of each', () => {
  let c = { stars: [] as number[], best: [] as number[], time: [] as number[] }; assert.equal(careerOpen(c, 12), 0)
  c = recordCareer(c, 0, 1, 500, 21, 12); assert.equal(careerOpen(c, 12), 1)
  c = recordCareer(c, 0, 3, 200, 18, 12); assert.deepEqual([c.stars[0], c.best[0], c.time[0]], [3, 500, 18]); assert.equal(recordCareer(c, 0, 1, 10, 30, 12).time[0], 18)
  for (let i = 1; i < 12; i++) c = recordCareer(c, i, 2, 10, 30, 12); assert.equal(careerOpen(c, 12), 11)
})

test('belts carry you, wet floors slide, lasers warn before they burn', () => {
  const at = (id: string) => { const g = createGame(3, CAREER.findIndex(l => l.id === id), 0, CAREER); run(g, 1.5); g.wait = 1e9; g.windup = false; g.hazards = []; return g }
  const belt = at('c5'); stand(belt, 0, 150); run(belt, 1); assert.ok(Math.abs(belt.player.x - 180) < 2, `${belt.player.x}`)
  const slide = (id: string, floor: number) => { const g = at(id); stand(g, floor, 180); g.player.vx = TUNING.run; run(g, 1); return g.player.x - 180 }
  assert.ok(slide('c6', 0) > slide('c12', 0) * 3)
  const club = at('c7'); const b = CAREER[6].beams![0]; stand(club, b.floor, b.x)
  let warned = false
  for (let i = 0; i < 120 * b.period * 2 && !club.hits; i++) { step(club, NO_INPUT); const s = beamAt(club.level, 0, club.levelTime).state; if (s === 'aviso') warned = true; if (club.hits) assert.equal(s, 'on') }
  assert.equal(club.hits, 1); assert.ok(warned || club.levelTime < b.period)
})

const career = (id: string) => { const g = createGame(3, CAREER.findIndex(l => l.id === id), 0, CAREER); run(g, 1.5); g.wait = 1e9; g.windup = false; g.hazards = []; return g }
test('a chute can be climbed the wrong way: slower than running, and it drags you back if you stop', () => {
  const g = career('c1'); stand(g, 0, 310); run(g, 1, { left: true }); assert.equal(g.player.floor, 1)
  run(g, 5, () => g.player.floor === 1 ? { left: true } : {}); assert.equal(g.player.floor, 2)
  stand(g, 1, 200); run(g, 0.6); assert.ok(g.player.x > 225); run(g, 3); assert.equal(g.player.floor, 0)
  // From the other side, or holding down, you walk past the foot.
  stand(g, 0, 270); run(g, 0.5, { right: true }); assert.equal(g.player.floor, 0); stand(g, 0, 310); run(g, 1, { left: true, down: true }); assert.equal(g.player.floor, 0)
  const c = cylinder(g, 2, 90, 1); run(g, 2.8); assert.equal(c.floor, 0, 'cylinders ride it down')
})

test('reels turn, slabs melt, planks give way and come back', () => {
  const reel = career('c4'), m = moverAt(reel.level, 0, reel.levelTime); Object.assign(reel.player, { floor: null, mover: 0, x: m.x, y: m.y }); const y = m.y
  run(reel, 5); assert.equal(reel.player.mover, 0); assert.ok(Math.abs(reel.player.y - y) > 100)
  const print = career('c5'); Object.assign(print.player, { floor: null, mover: 0, x: 66, y: 504 }); let off = false
  run(print, 5, () => { if (print.player.floor === 0) off = true; return {} }); assert.ok(off)
  const plank = career('c10'); Object.assign(plank.player, { floor: null, mover: 0, x: 136, y: 440 })
  run(plank, TUNING.plank - 0.1); assert.equal(plank.player.mover, 0); run(plank, 0.3); assert.equal(plank.player.mover, null); assert.ok(plank.planks[0] < 0); run(plank, TUNING.plankBack + 0.1); assert.equal(plank.planks[0], 0)
})

test('doors take you to their twin once per push, and nothing weighs much in the clouds', () => {
  const g = career('c8'), d = g.level.doors![0], o = g.level.doors![d.to]; stand(g, d.floor, d.x); run(g, 0.1, { up: true })
  assert.equal(g.player.floor, o.floor); assert.equal(g.player.x, o.x); run(g, 0.2, { up: true }); assert.equal(g.player.floor, o.floor)
  const apex = (id: string) => { const q = career(id); stand(q, 0, 180); let top = 540; run(q, 1, t => { top = Math.min(top, q.player.y); return { jump: true, jumpPressed: t === 0 } }); return 540 - top }
  assert.ok(apex('c3') > apex('c1') * 2)
})

test('the camera charges 500 and never hurts; the last round rocks the roof', () => {
  const g = career('c4'), b = g.level.beams![0]; g.score = 1200; stand(g, b.floor, b.x); run(g, b.period * 0.95, () => { stand(g, b.floor, b.x); return {} })
  assert.equal(g.hits, 0); assert.equal(g.bill, 500); assert.equal(g.score, 1200, 'he charges at the door, not on the way')
  stand(g, g.level.goal.floor, g.level.goal.x); const paid = run(g, 0.1).find(e => e.type === 'clear')!; assert.equal(paid.type === 'clear' && paid.bill, 500); assert.equal(g.score, 1200 + (paid.type === 'clear' ? paid.bonus : 0))
  const r = career('c11'); stand(r, 0, 180); let lo = 180, hi = 180; run(r, 5.6, () => { lo = Math.min(lo, r.player.x); hi = Math.max(hi, r.player.x); return {} }); assert.ok(hi - lo > 40)
})

test('the blackout lasts until the four cables are in', () => {
  const g = createGame(5, 7, 0, CAREER); run(g, 1.5); g.wait = 1e9; g.windup = false; g.hazards = []; assert.equal(keysLeft(g), 4)
  for (const k of g.level.items) { stand(g, k.floor, k.x); g.player.invuln = 1; run(g, 0.05) }
  assert.equal(keysLeft(g), 0); stand(g, g.level.goal.floor, g.level.goal.x); run(g, 0.1); assert.equal(g.phase, 'clear')
})

test('the same autopilot finishes the twelve career levels: hard, never unfair', () => {
  CAREER.forEach((l, stage) => {
    let wins = 0
    for (let seed = 1; seed <= 12; seed++) { const g = createGame(seed, stage, 0, CAREER), bot = createBot(); for (let i = 0; i < 120 * 100 && g.phase !== 'clear' && g.phase !== 'over'; i++) { step(g, bot(g)); takeEvents(g) } if (g.phase === 'clear') wins++ }
    assert.ok(wins >= 9, `level ${l.number}: ${wins} of 12`)
  })
})

test('the jump button always answers: on a ladder, in front of one and going up at the same time', () => {
  const g = quiet(), l = FACHADA.ladders[0]; stand(g, 0, l.x); run(g, 0.05, t => ({ up: true, right: true, jump: true, jumpPressed: t === 0 })); assert.equal(g.player.jumpId, 1); assert.ok(g.player.vy < 0)
  const h = quiet(); stand(h, 0, l.x); run(h, 0.4, { up: true }); assert.equal(h.player.ladder, l.id); run(h, 0.05, t => ({ up: true, right: true, jump: true, jumpPressed: t === 0 })); assert.equal(h.player.ladder, null)
  // Caught by a ladder while running past: keep pushing sideways and you walk off it.
  const w = quiet(); stand(w, 0, l.x); run(w, 0.05, { up: true }); run(w, 0.5, { right: true }); assert.equal(w.player.ladder, null); assert.ok(w.player.x > l.x + 15)
})

test('a door takes one push, however long; standing on the very edge does not rattle', () => {
  const g = career('c8'), d = g.level.doors![0]; stand(g, d.floor, d.x); const e = run(g, 4, { up: true }); assert.equal(e.filter(v => v.type === 'door' && !v.exit).length, 1)
  const q = quiet(1); stand(q, 1, PATIO.floors[1].x1 + 3.5); assert.ok(run(q, 1).filter(v => v.type === 'land').length <= 1)
})

test('nothing rolls for ever, and waiting below pays less and less', () => {
  for (const [i, l] of CAREER.entries()) { const g = createGame(1, i, 0, CAREER); let old = 0; run(g, 70, () => { g.phase = g.phase === 'over' ? 'play' : g.phase; g.hearts = 3; g.sleep = 1; g.player.invuln = 1; for (const h of g.hazards) if (h.mode !== 'walk') old = Math.max(old, h.age); return {} }); assert.ok(old < 20, `${l.id}: ${old}`) }
  const g = quiet(); stand(g, 0, 150)
  for (let i = 0; i < 6; i++) { g.player.cleared = 1; g.player.floor = null; g.player.y -= 5; run(g, 0.4) }
  assert.equal(g.paid[0], 6); const s = g.score; g.player.cleared = 1; g.player.floor = null; g.player.y -= 5; run(g, 0.4); assert.equal(g.score, s)
})

test('damaged records are read as empty ones', () => {
  for (const raw of [null, 7, 'x', { stars: null }, { best: null }, { stars: ['a'], daily: { day: 'x' } }]) assert.deepEqual(cleanRecords(raw), emptyRecords())
  assert.deepEqual(cleanRecords({ best: 9, loop: 1, stars: [3, 9], daily: { day: 5, best: 2 } }), { best: 9, loop: 1, stars: [3, 3, 0], daily: { day: 5, best: 2 } })
})

/** Plays a level with the autopilot, keeping the shadow the way the game does. */
const played = (route: Game['route'], stage: number, seed: number, loop = 0) => {
  const g = createGame(seed, stage, loop, route), bot = createBot(), path: number[] = []
  for (let i = 0; i < 120 * 100 && g.phase !== 'clear' && g.phase !== 'over'; i++) { step(g, bot(g)); takeEvents(g); if (g.phase === 'play' && g.levelTime * 10 >= path.length / 2) path.push(Math.round(g.player.x), Math.round(g.player.y)) }
  return { g, path }
}

test('a challenge fits in a link and comes out the same: level, deal, time and shadow', () => {
  for (const stage of [0, 7, 11]) {
    const { g, path } = played(CAREER, stage, 5), sent = { level: stage, round: 0 as const, seed: 5, time: g.levelTime, path }, code = packChallenge(sent, CAREER), back = unpackChallenge(code, CAREER)!
    assert.match(code, /^[0-9A-Za-z-]+$/); assert.ok(challengeLink(code, 'https://danzcollectiveapp.vercel.app').length < 1200, `${code.length}`)
    assert.deepEqual([back.level, back.round, back.seed], [stage, 0, 5]); assert.ok(Math.abs(back.time - g.levelTime) < 0.01)
    assert.ok(Math.abs(back.path.length - path.length) <= 8)
    // Doors jump across the board: skip those and the shadow stays within a few pixels.
    const cut = (i: number) => [0, 2, 4, 6].some(d => i - d >= 2 && Math.hypot(path[i - d] - path[i - d - 2], path[i - d + 1] - path[i - d - 1]) > 80)
    let near = 0; for (let i = 0; i < back.path.length; i += 2) if (cut(i) || Math.hypot(back.path[i] - path[i], back.path[i + 1] - path[i + 1]) < 14) near++
    assert.ok(near / (back.path.length / 2) > 0.93, `level ${stage + 1}: ${near} of ${back.path.length / 2}`)
  }
  assert.deepEqual(unpackPath(packPath([])), [])
})

test('a broken or made-up link is not a challenge, and a rebuilt level drops the old shadow', () => {
  const code = packChallenge({ level: 2, round: 1, seed: 9, time: 20, path: [10, 20, 14, 24, 18, 28] }, CAREER)
  for (const bad of [null, '', 'x', '1-0-0-1-zz-abc-', '1-13-0-1-zz-abc-', '1-1-0-zzzzzzz-zz-abc-', code.replace(/^2/, '3'), `${code}<script>`]) assert.equal(unpackChallenge(bad, CAREER), null, String(bad))
  const moved = CAREER.map(l => ({ ...l, start: { x: l.start.x + 1, floor: 0 } })), old = unpackChallenge(code, moved)!
  assert.equal(old.time, 20); assert.deepEqual(old.path, [])
})

test('the challenge of the day: three maps and a rule, never the ones from yesterday', () => {
  let last = dailyPlan(20261227); const maps = new Set<string>(), rules = new Set<string>()
  for (let d = 0; d < 120; d++) {
    const t = new Date(2026, 11, 28 + d), plan = dailyPlan(daySeed(t)); assert.deepEqual(plan.route.map(l => l.number), [1, 2, 3])
    assert.notEqual(plan.rule.id, last.rule.id); plan.route.forEach((l, i) => { assert.notEqual(l.id, last.route[i].id); maps.add(l.id) }); rules.add(plan.rule.id); last = plan
  }
  // A hundred and twenty-five trios, and all of them go by before the first one comes back.
  const trios = Array.from({ length: 125 }, (_, d) => dailyPlan(daySeed(new Date(2026, 11, 28 + d))).route.map(l => l.id).join()); assert.equal(new Set(trios).size, 125)
  assert.equal(maps.size, 15); assert.equal(rules.size, RULES.length)
  const two = RULES.find(r => r.id === 'corazon')!, g = createGame(1, 0, 0, [{ ...FACHADA, ...two.bend(FACHADA) }]); assert.equal(g.hearts, 2)
})

test('every map can be finished under every rule, and the whole career in its second round', () => {
  const seen = new Set<string>()
  for (let d = 0; d < 150; d++) { const plan = dailyPlan(daySeed(new Date(2026, 11, 28 + d))); plan.route.forEach((l, i) => { const key = `${plan.rule.id} ${l.id}`; if (seen.has(key)) return; seen.add(key); let wins = 0; for (let s = 1; s <= 6 && wins < 2; s++) if (played(plan.route, i, s).g.phase === 'clear') wins++; assert.ok(wins >= 2, key) }) }
  assert.ok(seen.size > 70, `${seen.size}`)
  CAREER.forEach((l, i) => { let wins = 0; for (let s = 1; s <= 8; s++) if (played(CAREER, i, s, 1).g.phase === 'clear') wins++; assert.ok(wins >= 4, `second round, level ${l.number}: ${wins} of 8`) })
})

test('hoodies come with levels first and with stars after', () => {
  const got = (levels: number, stars: number) => HOODIES.filter(h => earned(h, levels, stars)).length
  assert.deepEqual([got(0, 0), got(6, 6), got(12, 12), got(12, 18), got(12, 35), got(12, 36)], [1, 3, 5, 6, 7, 8])
})

test('on a ladder, going up, the jump button lets go too, and the ladder does not grab you straight back', () => {
  const g = quiet(), l = FACHADA.ladders[0]; stand(g, 0, l.x); run(g, 0.4, { up: true }); assert.equal(g.player.ladder, l.id)
  const e = run(g, 0.2, t => ({ up: true, jump: t < 0.05, jumpPressed: t === 0 })); assert.ok(e.some(v => v.type === 'jump')); assert.equal(g.player.ladder, null)
  run(g, 0.4, { up: true }); assert.equal(g.player.ladder, l.id, 'still pushing up, it catches you again')
})

test('what rolls down a chute does not hit whoever walks underneath, but does hit whoever is on it', () => {
  const under = career('c1'), slide = under.level.floors[1]; let near = 0
  for (let x = 170; x <= 250; x += 10) { const h = cylinder(under, 1, x, 1); stand(under, 0, x); run(under, STEP); if (under.player.y - 30 < h.y + h.r) near++; h.dead = true; run(under, STEP); assert.equal(under.hits, 0, `at ${x}, chute at ${surface(slide, x)}`) }
  assert.ok(near > 0, 'some of them do overlap')
  const on = career('c1'); stand(on, 1, 200); cylinder(on, 1, 185, 1); run(on, 0.5); assert.equal(on.hits, 1)
})

test('two people with the same deal get the same cylinders down the same ladders, whatever their pace', () => {
  const taken = (wait: number, stage: number) => {
    const g = createGame(77, stage, 0, CAREER), bot = createBot(), out = new Map<number, string>()
    run(g, 1.5)
    for (let i = 0; i < 120 * 30; i++) {
      step(g, g.levelTime > wait ? bot(g) : NO_INPUT); g.hearts = 3; g.sleep = 1; g.horns = 0; g.player.invuln = 1; if (g.phase !== 'play') break
      for (const e of takeEvents(g)) if (e.type === 'hiss') out.set(e.id, `${out.get(e.id) ?? ''}${g.hazards.find(h => h.id === e.id)!.pending} `)
    }
    return out
  }
  for (const stage of [0, 5]) { const a = taken(0, stage), b = taken(2.3, stage); let shared = 0; for (const [id, path] of a) { const other = b.get(id); if (other === undefined) continue; shared++; assert.ok(path.startsWith(other) || other.startsWith(path), `${id}: ${path}/ ${other}`) } assert.ok(shared || !a.size, `level ${stage + 1}`) }
})

test('the last roof: keys first, then three times on top of the pigeon, each time faster', () => {
  const g = career('c12'), said: string[] = [], speeds: number[] = [], hear = (e: GameEvent[]) => { for (const v of e) if (v.type === 'boss') said.push(v.state); else if (v.type === 'unlock') said.push('unlock') }
  const goal = g.level.goal; stand(g, goal.floor, goal.x); g.player.invuln = 9; hear(run(g, 0.2)); assert.equal(g.phase, 'play'); assert.deepEqual(said, [])
  for (const k of g.level.items) { stand(g, k.floor, k.x); g.player.invuln = 9; hear(run(g, 0.03)) }
  assert.equal(keysLeft(g), 0); assert.ok(doorShut(g))
  stand(g, 6, 200); hear(run(g, 0.05)); assert.ok(dueling(g)); stand(g, goal.floor, goal.x); run(g, 0.05); assert.equal(g.phase, 'play', 'the keys alone are not enough')
  for (let n = 0; n < 3; n++) {
    let last = 0
    for (let i = 0; i < 120 * 12 && g.duel!.mode !== 'mareo'; i++) { stand(g, 6, 200); g.player.invuln = 9; g.sleep = 1; const x = g.duel!.x; step(g, NO_INPUT); hear(takeEvents(g)); if (g.duel!.mode === 'carga') last = Math.max(last, Math.abs(g.duel!.x - x) / STEP) }
    speeds.push(last); assert.equal(g.duel!.mode, 'mareo')
    Object.assign(g.player, { floor: null, x: g.duel!.x, y: g.duel!.y - 60, vy: 40 }); hear(run(g, 0.3)); assert.equal(g.duel!.left, 2 - n)
  }
  assert.ok(speeds[0] < speeds[1] && speeds[1] < speeds[2], speeds.join()); assert.equal(said.filter(s => s === 'pisada').length, 3); assert.equal(said.at(-1), 'unlock')
  g.hazards = []; stand(g, goal.floor, goal.x); run(g, 0.1); assert.equal(g.phase, 'clear')
})

test('her charge hurts from the side, not from above, and she waits if you fall off the roof', () => {
  const fight = () => { const g = career('c12'); g.items = g.items.map(() => true); stand(g, 6, 200); run(g, 0.1); g.hazards = []; Object.assign(g.duel!, { mode: 'carga', x: 260, y: 120, dir: -1, eggs: 0 }); return g }
  const side = fight(); run(side, 0.8); assert.equal(side.hits, 1); assert.equal(side.hitBy, 'jefa')
  const top = fight(); let hop = -1; run(top, 0.8, t => { if (hop < 0 && top.duel!.x - top.player.x < 60) hop = t; return { jump: hop >= 0, jumpPressed: hop === t } }); assert.equal(top.hits, 0); assert.equal(top.duel!.left, 2)
  const away = fight(); stand(away, 0, 180); away.duel!.mode = 'anda'; run(away, 6, () => { away.sleep = 1; stand(away, 0, 180); away.hazards = []; return {} }); assert.equal(away.duel!.mode, 'anda'); assert.equal(away.hits, 0)
})
