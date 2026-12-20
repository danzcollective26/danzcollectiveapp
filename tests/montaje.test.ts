import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ANDAMIO, CABINA, NIGHT, NO_INPUT, STEP, TUNING, createGame, daySeed, difficulty, multiplier, recordRun, emptyRecords, step, surfaceY, takeEvents, type Game, type Hazard, type Input } from '../src/arcade/montaje/engine.ts'

const run = (g: Game, seconds: number, input: Partial<Input> | ((t: number) => Partial<Input>) = {}) => {
  const n = Math.round(seconds / STEP)
  for (let i = 0; i < n; i++) step(g, { ...NO_INPUT, ...(typeof input === 'function' ? input(i * STEP) : input) })
  return g
}
/** A game with BAULDOZER resting forever, so tests place their own hazards. */
const quiet = (seed = 7) => { const g = createGame(seed); g.restBeats = 1e9; return g }
const placeCase = (g: Game, girder: number, x: number, dir: -1 | 1): Hazard => {
  const gd = ANDAMIO.girders[girder], r = TUNING.caseRadius
  const h: Hazard = { id: g.nextId++, kind: 'case', x, y: surfaceY(gd, x) - r, vx: 0, vy: 0, r, girder, mode: 'roll', ladder: null, pending: null, warnedAt: 0, considered: ANDAMIO.ladders.map(l => l.id), dir, spin: 0, hop: 0, jumpedBy: 0, born: 0 }
  g.hazards.push(h); return h
}

test('the scaffold is climbable: girders spaced for a jump, ladders inside both girders, a whole route to the booth', () => {
  for (let i = 1; i < 6; i++) {
    const a = ANDAMIO.girders[i - 1], b = ANDAMIO.girders[i]
    for (const x of [Math.max(a.x0, b.x0) + 2, 120, Math.min(a.x1, b.x1) - 2]) {
      const gap = surfaceY(a, x) - surfaceY(b, x)
      assert.ok(gap > 44 && gap < 64, `gap between ${i - 1} and ${i} at ${x}: ${gap}`)
    }
  }
  for (const l of ANDAMIO.ladders) {
    const low = ANDAMIO.girders[l.lower], up = ANDAMIO.girders[l.upper]
    assert.ok(l.x > low.x0 + 4 && l.x < low.x1 - 4 && l.x > up.x0 + 4 && l.x < up.x1 - 4, `ladder ${l.id} sits on both girders`)
  }
  for (let i = 0; i < 6; i++) assert.ok(ANDAMIO.ladders.some(l => l.lower === i && l.upper === i + 1 && !l.broken), `a whole ladder from ${i}`)
  // Each floor is crossed: the way up from a floor is not where you arrived.
  for (let i = 1; i < 5; i++) {
    const inL = ANDAMIO.ladders.find(l => l.upper === i && !l.broken)!, outL = ANDAMIO.ladders.find(l => l.lower === i && !l.broken)!
    assert.ok(Math.abs(inL.x - outL.x) > 120, `floor ${i} has to be crossed`)
  }
})

test('a tapped jump clears a rolling case and scores; walking into it costs a life', () => {
  const g = quiet()
  g.player.x = 120; g.player.y = surfaceY(ANDAMIO.girders[0], 120)
  const c = placeCase(g, 0, 170, -1)
  let jumped = false
  run(g, 1.6, () => {
    const close = !jumped && c.x - g.player.x < 16
    if (close) jumped = true
    return { jump: close, jumpPressed: close }
  })
  assert.equal(g.phase, 'play')
  assert.ok(g.score >= 100, `scored ${g.score}`)
  const g2 = quiet()
  g2.player.x = 120; g2.player.y = surfaceY(ANDAMIO.girders[0], 120)
  placeCase(g2, 0, 170, -1)
  run(g2, 1.2)
  assert.equal(g2.phase, 'dying')
})

test('jumping is forgiving at a range of timings, not on one frame', () => {
  let ok = 0
  for (let d = 10; d <= 34; d += 2) {
    const g = quiet()
    g.player.x = 120; g.player.y = surfaceY(ANDAMIO.girders[0], 120)
    const c = placeCase(g, 0, 170, -1)
    let jumped = false
    run(g, 1.6, () => { const go = !jumped && c.x - g.player.x < d; if (go) jumped = true; return { jump: go, jumpPressed: go } })
    if (g.phase === 'play') ok++
  }
  assert.ok(ok >= 6, `safe jump window too narrow: ${ok} of 13 distances`)
})

test('coyote time: a press just after walking off an edge still jumps', () => {
  const g = quiet()
  const gd = ANDAMIO.girders[1]
  g.player.girder = 1; g.player.x = 210; g.player.y = surfaceY(gd, 210)
  let off = -1
  run(g, 0.5, t => {
    if (off < 0 && g.player.girder === null && !g.player.jumping) off = t
    const press = off >= 0 && t - off > 0.05 && t - off < 0.06
    return { right: true, jump: press, jumpPressed: press }
  })
  assert.ok(off >= 0, 'walked off')
  assert.ok(g.events.some(e => e.type === 'jump') || g.player.jumpId > 0, 'the late press jumped')
})

test('jump buffer: a press shortly before landing jumps again on touchdown', () => {
  const g = quiet()
  g.player.x = 120; g.player.y = surfaceY(ANDAMIO.girders[0], 120)
  run(g, 0.02, { jump: true, jumpPressed: true })
  let pressed = false
  run(g, 0.8, () => {
    const p = g.player
    const fire = !pressed && p.vy > 0 && surfaceY(ANDAMIO.girders[0], p.x) - p.y < 4
    if (fire) pressed = true
    return { jumpPressed: fire }
  })
  assert.equal(g.player.jumpId, 2)
})

test('holding jump goes higher than a tap', () => {
  const apex = (hold: boolean) => {
    const g = quiet(); g.player.x = 120; g.player.y = surfaceY(ANDAMIO.girders[0], 120)
    const base = g.player.y; let top = base
    run(g, 0.6, t => ({ jump: hold || t < STEP, jumpPressed: t < STEP }));
    const g2 = quiet(); g2.player.x = 120; g2.player.y = base
    run(g2, 0.6, t => { const r = { jump: hold || t < STEP, jumpPressed: t < STEP }; top = Math.min(top, g2.player.y); return r })
    return base - top
  }
  const tap = apex(false), held = apex(true)
  assert.ok(tap > 16 && tap < 21, `tap apex ${tap}`)
  assert.ok(held > tap + 3, `held ${held} vs tap ${tap}`)
})

test('ladders: up climbs a whole ladder, a broken one stops halfway, down comes back', () => {
  const g = quiet()
  g.player.x = 186; g.player.y = surfaceY(ANDAMIO.girders[0], 186)
  run(g, 3, { up: true })
  assert.equal(g.player.girder, 1)
  assert.equal(g.player.x, 190)
  const b = quiet()
  b.player.x = 72; b.player.y = surfaceY(ANDAMIO.girders[0], 72)
  run(b, 3, { up: true })
  assert.notEqual(b.player.ladder, null)
  assert.ok(b.player.y > surfaceY(ANDAMIO.girders[1], 70) + 15, 'stuck on the broken rungs')
  run(b, 3, { down: true })
  assert.equal(b.player.girder, 0)
})

test('walking off a girder end onto the floor below is a lost life', () => {
  const g = quiet()
  g.player.girder = 1; g.player.x = 205; g.player.y = surfaceY(ANDAMIO.girders[1], 205)
  run(g, 1.5, { right: true })
  assert.ok(g.deaths === 1)
})

test('a case only takes a ladder after glowing for long enough to react', () => {
  const g = createGame(3)
  const warnings = new Map<number, number>()
  let checked = 0
  for (let i = 0; i < 120 * 90; i++) {
    step(g, NO_INPUT)
    g.player.x = 230; g.player.y = surfaceY(ANDAMIO.girders[2], 230); g.player.girder = 2; g.phase = 'play'
    for (const e of takeEvents(g)) if (e.type === 'telegraph') warnings.set(e.id, g.time)
    for (const h of g.hazards) if (h.mode === 'ladder' && warnings.has(h.id)) { assert.ok(g.time - warnings.get(h.id)! >= 0.3, 'warned at least 0.3 s ahead'); warnings.delete(h.id); checked++ }
  }
  assert.ok(checked >= 3, `only ${checked} ladder descents seen`)
})

test('same seed, same night: throws and ladder choices repeat', () => {
  const trace = (seed: number) => { const g = createGame(seed); const out: string[] = []; for (let i = 0; i < 120 * 40; i++) { step(g, NO_INPUT); g.phase = 'play'; for (const e of takeEvents(g)) if (e.type === 'throw' || e.type === 'telegraph') out.push(`${e.type}@${g.time.toFixed(2)}`) } return out.join() }
  assert.equal(trace(daySeed(new Date(2026, 11, 20))), trace(20261220))
  assert.notEqual(trace(1), trace(2))
})

test('throws fall on the beat and a wind-up beat comes first', () => {
  const g = createGame(5)
  let last: string | null = null, seen = 0
  for (let i = 0; i < 120 * 30; i++) {
    step(g, NO_INPUT); g.phase = 'play'
    for (const e of takeEvents(g)) {
      if (e.type === 'throw') { assert.equal(last, 'windup'); seen++ }
      if (e.type === 'windup' || e.type === 'throw') last = e.type
    }
  }
  assert.ok(seen >= 8, `${seen} throws in 30 s`)
})

test('the wrench: no jumping or ladders while held, and it smashes what rolls into it', () => {
  const g = quiet()
  g.player.girder = 1; g.player.x = 40; g.player.y = surfaceY(ANDAMIO.girders[1], 40)
  run(g, 0.4, { left: true })
  assert.ok(g.player.wrench > 0, 'picked up')
  g.player.facing = 1
  placeCase(g, 1, 90, -1)
  const before = g.score
  run(g, 1, { jump: true, jumpPressed: true, up: true })
  assert.equal(g.player.jumpId, 0)
  assert.equal(g.player.ladder, null)
  assert.equal(g.phase, 'play')
  assert.ok(g.score >= before + 300)
})

test('reaching the booth pays the doors bonus and opens the next screen; the last screen starts a faster vuelta', () => {
  const n = quiet()
  n.player.girder = 5; n.player.x = 116; n.player.y = surfaceY(ANDAMIO.girders[5], 116)
  run(n, 2, { up: true, right: true })
  assert.equal(n.phase, 'clear')
  run(n, 3)
  assert.equal(n.level.id, 'cabina')
  assert.equal(n.loop, 0)
  const g = createGame(7, ANDAMIO, 0, [ANDAMIO]); g.restBeats = 1e9
  g.player.girder = 5; g.player.x = 116; g.player.y = surfaceY(ANDAMIO.girders[5], 116)
  run(g, 2, { up: true, right: true })
  assert.equal(g.phase, 'clear')
  assert.ok(g.score >= 4900)
  run(g, 3)
  assert.equal(g.loop, 1)
  assert.equal(g.player.girder, 0)
  assert.ok(difficulty(1).bpm > difficulty(0).bpm && difficulty(1).speed > 1)
})

test('when the doors clock runs out the life is lost; the last life ends the night', () => {
  const g = quiet()
  g.lives = 1
  run(g, TUNING.doorsEvery * (TUNING.doorsStart / TUNING.doorsStep) + 2)
  assert.equal(g.phase, 'over')
})

test('streak multiplier and records', () => {
  assert.deepEqual([0, 1, 2, 3, 5, 6, 9, 30].map(multiplier), [1, 1, 1, 2, 2, 3, 4, 4])
  const g = createGame(1); g.score = 1234; g.loop = 2
  const r = recordRun(emptyRecords(), g, 20261220)
  assert.deepEqual([r.best, r.loop, r.daily?.best], [1234, 2, 1234])
  g.score = 900
  assert.equal(recordRun(r, g, 20261220).daily?.best, 1234)
  assert.equal(recordRun(r, g, 20261221).daily?.best, 900)
})

test('PICADO clears the girder and its neighbours and needs a full meter', () => {
  const g = quiet()
  placeCase(g, 0, 150, -1); placeCase(g, 1, 100, 1); placeCase(g, 4, 100, -1)
  run(g, STEP, { dropPressed: true })
  assert.equal(g.hazards.length, 3)
  g.drop = TUNING.dropNeed
  run(g, STEP, { dropPressed: true })
  assert.equal(g.hazards.length, 1)
  assert.equal(g.drop, 0)
})

test('an autopilot that waits for gaps can clear the first screen', () => {
  // Proof that the screen is fair at vuelta 1: a simple bot (jump what comes, climb whole ladders) wins some seeds.
  let wins = 0
  for (let seed = 1; seed <= 12; seed++) {
    const g = createGame(seed)
    for (let i = 0; i < 120 * 150 && g.phase !== 'clear' && g.phase !== 'over'; i++) {
      const p = g.player, here = p.girder ?? (p.ladder !== null ? ANDAMIO.ladders[p.ladder].lower : 0)
      const up = ANDAMIO.ladders.find(l => l.lower === here && !l.broken)!
      const onLadder = p.ladder !== null
      const threat = g.hazards.some(h => h.girder === here && h.kind !== 'spark' && (h.x - p.x) * h.dir < 0 && Math.abs(h.x - p.x) < 20 && Math.abs(h.x - p.x) > 8)
      const above = g.hazards.some(h => (h.mode === 'ladder' || h.pending !== null) && Math.abs(h.x - up.x) < 30)
      const atLadder = Math.abs(p.x - up.x) < 2
      const input: Partial<Input> = onLadder ? { up: true } : atLadder ? (above ? {} : { up: true }) : { left: up.x < p.x, right: up.x > p.x }
      if (!onLadder && threat && p.girder !== null) { input.jump = true; input.jumpPressed = true }
      step(g, { ...NO_INPUT, ...input })
      takeEvents(g)
    }
    if (g.phase === 'clear') wins++
  }
  console.log(`bot cleared ${wins} of 12`); assert.ok(wins >= 3, `bot cleared ${wins} of 12`)
})

test('every screen of the night is climbable and fair to read', () => {
  for (const level of NIGHT) {
    for (const l of level.ladders) {
      const low = level.girders[l.lower], up = level.girders[l.upper]
      assert.ok(l.x > low.x0 + 4 && l.x < low.x1 - 4 && l.x > up.x0 + 4 && l.x < up.x1 - 4, `${level.id}: ladder ${l.id} sits on both girders`)
      const gap = surfaceY(low, l.x) - surfaceY(up, l.x)
      assert.ok(gap > 40 && gap < 64, `${level.id}: ladder ${l.id} spans ${gap}`)
    }
    const top = level.goal >= 0 ? level.goal : level.girders.length - 1
    for (let i = 0; i < top; i++) assert.ok(level.ladders.some(l => l.lower === i && l.upper === i + 1 && !l.broken), `${level.id}: a whole ladder from ${i}`)
    for (const sock of level.sockets) { const gd = level.girders[sock.girder]; assert.ok(sock.x > gd.x0 + 8 && sock.x < gd.x1 - 8, `${level.id}: socket on its girder`) }
    assert.equal(new Set(level.ladders.map(l => l.id)).size, level.ladders.length)
    level.ladders.forEach((l, i) => assert.equal(l.id, i, 'ladder ids are their index'))
    level.girders.forEach((gd, i) => assert.equal(gd.id, i, 'girder ids are their index'))
  }
  assert.equal(CABINA.sockets.length, 5)
})

test('LA CABINA: plugging the five sockets switches the stage on and clears the screen', () => {
  const g = createGame(4, CABINA); g.restBeats = 1e9; g.sparkClock = -1e9
  const plugs: number[] = []
  for (const [i, sock] of CABINA.sockets.entries()) {
    const gd = CABINA.girders[sock.girder]
    g.player.girder = sock.girder; g.player.ladder = null; g.player.x = sock.x - 10; g.player.y = surfaceY(gd, g.player.x)
    run(g, 0.5, { right: true })
    for (const e of takeEvents(g)) if (e.type === 'plug') plugs.push(e.done)
    if (i < 4) assert.equal(g.phase, 'play')
  }
  assert.deepEqual(plugs, [1, 2, 3, 4, 5])
  assert.equal(g.phase, 'clear')
  run(g, 3)
  assert.equal(g.level.id, 'andamio')
  assert.equal(g.loop, 1)
})

test('LA CABINA: a loose work light shows its shadow first and only hurts once it falls', () => {
  const g = createGame(9, CABINA); g.sparkClock = -1e9
  const seen = new Map<number, number>()
  let warned = 0, fell = 0
  for (let i = 0; i < 120 * 40; i++) {
    step(g, NO_INPUT); g.phase = 'play'
    g.player.girder = 2; g.player.ladder = null; g.player.x = 120; g.player.y = surfaceY(CABINA.girders[2], 120)
    for (const h of g.hazards) if (h.kind === 'light') { if (!seen.has(h.id)) seen.set(h.id, g.time); assert.equal(h.land, 2); if (h.hop > 0) assert.ok(h.vy === 0, 'hanging while it warns') }
    for (const e of takeEvents(g)) {
      if (e.type === 'stomp') warned++
      if (e.type === 'crash') { fell++; const first = Math.min(...[...seen.entries()].filter(([id]) => !g.hazards.some(h => h.id === id)).map(([, t]) => t)); assert.ok(g.time - first >= 0.55, `fell ${(g.time - first).toFixed(2)} s after showing`); for (const [id] of seen) if (!g.hazards.some(h => h.id === id)) seen.delete(id) }
    }
  }
  assert.ok(warned >= 5 && fell >= 5, `stomps ${warned}, crashes ${fell}`)
})

test('LA CABINA: sparks come out of the box on their own and climb after the player', () => {
  const g = createGame(2, CABINA); g.restBeats = 1e9
  let climbed = false
  for (let i = 0; i < 120 * 30; i++) {
    step(g, NO_INPUT); g.phase = 'play'
    g.player.girder = 3; g.player.ladder = null; g.player.x = 120; g.player.y = surfaceY(CABINA.girders[3], 120)
    takeEvents(g)
    if (g.hazards.some(h => h.kind === 'spark' && (h.girder ?? 0) >= 2)) climbed = true
  }
  assert.ok(g.hazards.filter(h => h.kind === 'spark').length >= 2)
  assert.ok(climbed, 'a spark reached the player\'s floors')
})
