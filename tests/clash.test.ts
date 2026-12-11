import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BEAT_FRAMES, HYPE, HYPE_MAX, INTRO_FRAMES, KO_FRAMES, NO_INPUT, clashSignature, createClash, stepClash, type ClashInput, type ClashState, type ClashEvent } from '../src/arcade/clash/engine.ts'
import { createCpu, cpuInput, dummyInput } from '../src/arcade/clash/ai.ts'
import { existsSync } from 'node:fs'
import { FIGHTERS, FIGHTER_IDS, moveLength } from '../src/arcade/clash/fighters.ts'

const N = NO_INPUT
const input = (partial: Partial<ClashInput>): ClashInput => ({ ...N, ...partial })

function ready(p1: 'chicharro' | 'roncero' = 'chicharro', p2: 'chicharro' | 'roncero' = 'roncero', gap = 120) {
  const s = createClash({ p1, p2 })
  for (let i = 0; i < INTRO_FRAMES; i++) stepClash(s, [N, N])
  assert.equal(s.phase, 'fight')
  s.fighters[0].x = 600; s.fighters[1].x = 600 + gap
  stepClash(s, [N, N])
  return s
}

/** Run frames, collecting every event; p1/p2 are per-frame input functions. */
function run(s: ClashState, frames: number, p1: (i: number) => ClashInput, p2: (i: number) => ClashInput = () => N) {
  const events: ClashEvent[] = []
  for (let i = 0; i < frames; i++) { stepClash(s, [p1(i), p2(i)]); events.push(...s.events) }
  return events
}
const tap = (button: Partial<ClashInput>) => (i: number) => i === 0 ? input(button) : N

test('the engine is deterministic for identical inputs', () => {
  const script = (seed: number) => {
    let x = seed
    return () => { x = (x * 1103515245 + 12345) >>> 0; const v = x >>> 16; return input({ x: ((v % 3) - 1) as -1 | 0 | 1, y: (((v >> 2) % 3) - 1) as -1 | 0 | 1, a: (v & 64) > 0, b: (v & 512) > 0 && (v & 1024) > 0, c: (v & 4096) > 0 }) }
  }
  const play = () => { const s = createClash({ p1: 'chicharro', p2: 'roncero' }); const a = script(7), b = script(99); for (let i = 0; i < 2400; i++) stepClash(s, [a(), b()]); return clashSignature(s) }
  assert.equal(play(), play())
})

test('a jab hits a standing opponent and grants HYPE', () => {
  const s = ready()
  const events = run(s, 20, tap({ a: true }))
  const hit = events.find(e => e.type === 'hit')
  assert.ok(hit, 'jab should connect')
  assert.equal(s.fighters[1].hp, FIGHTERS.roncero.health - FIGHTERS.chicharro.moves.jab.damage)
  assert.ok(s.fighters[0].hype >= HYPE.hit)
  assert.ok(s.fighters[1].hype >= HYPE.taken)
})

test('holding back blocks a mid attack', () => {
  const s = ready()
  const events = run(s, 20, tap({ a: true }), () => input({ x: 1 }))
  assert.ok(events.some(e => e.type === 'block'))
  assert.ok(!events.some(e => e.type === 'hit'))
  assert.equal(s.fighters[1].hp, FIGHTERS.roncero.health)
})

test('a low beats a standing block but not a crouching block', () => {
  const standing = ready()
  assert.ok(run(standing, 30, tap({ a: true, y: 1 }), () => input({ x: 1 })).some(e => e.type === 'hit'))
  const crouching = ready()
  const events = run(crouching, 30, tap({ a: true, y: 1 }), () => input({ x: 1, y: 1 }))
  assert.ok(events.some(e => e.type === 'block'))
  assert.ok(!events.some(e => e.type === 'hit'))
})

test('a jumping attack must be blocked standing', () => {
  const s = ready('chicharro', 'roncero', 220)
  // Jump forward, then attack on the way down; P2 crouch-blocks and gets hit.
  const events = run(s, 60, i => i === 0 ? input({ x: 1, y: -1 }) : i === 14 ? input({ a: true }) : N, () => input({ x: 1, y: 1 }))
  assert.ok(events.some(e => e.type === 'hit'), 'overhead air attack beats crouch block')
})

test('a throw beats a blocking opponent', () => {
  const s = ready('chicharro', 'roncero', 100)
  const events = run(s, 30, tap({ x: 1, a: true }), () => input({ x: 1 }))
  assert.ok(events.some(e => e.type === 'throw'))
  assert.equal(s.fighters[1].hp, FIGHTERS.roncero.health - FIGHTERS.chicharro.moves.throw.damage)
})

test('Roncero throws a projectile that travels and hits', () => {
  const s = ready('roncero', 'chicharro', 520)
  const events = run(s, 120, tap({ b: true }))
  assert.ok(events.some(e => e.type === 'projectile'))
  assert.ok(events.some(e => e.type === 'hit'))
  assert.equal(s.projectiles.length, 0)
})

test('Chicharro\'s armoured special absorbs one hit and keeps going', () => {
  const s = ready('chicharro', 'roncero', 140)
  // P1 starts Botón rojo; P2 jabs into the armour window.
  const events = run(s, 40, tap({ x: 1, b: true }), i => i === 4 ? input({ a: true }) : N)
  assert.ok(events.some(e => e.type === 'armor' && e.player === 0))
  assert.ok(events.some(e => e.type === 'hit' && e.player === 0), 'the armoured move still lands')
})

test('AL BEAT: an attack started on the beat grants extra HYPE but no extra damage', () => {
  const onBeat = ready(), offBeat = ready()
  while ((onBeat.frame + 1) % BEAT_FRAMES !== 0) stepClash(onBeat, [N, N])
  while ((offBeat.frame + 1) % BEAT_FRAMES !== BEAT_FRAMES / 2) stepClash(offBeat, [N, N])
  const before = [onBeat.fighters[0].hype, offBeat.fighters[0].hype]
  const a = run(onBeat, 20, tap({ a: true })).find(e => e.type === 'hit')
  const b = run(offBeat, 20, tap({ a: true })).find(e => e.type === 'hit')
  assert.equal(a?.onBeat, true); assert.equal(b?.onBeat, false)
  assert.equal(a?.value, b?.value, 'same damage')
  assert.equal(onBeat.fighters[0].hype - before[0], HYPE.beatHit)
  assert.equal(offBeat.fighters[0].hype - before[1], HYPE.hit)
})

test('DROP needs a full HYPE bar, spends it and lands a multi-hit super', () => {
  const s = ready()
  assert.ok(!run(s, 5, tap({ c: true })).some(e => e.type === 'super'))
  s.fighters[0].hype = HYPE_MAX
  const events = run(s, moveLength(FIGHTERS.chicharro.moves.super) + 10, tap({ c: true }))
  assert.ok(events.some(e => e.type === 'super'))
  assert.equal(s.fighters[0].hype < HYPE_MAX, true)
  assert.ok(events.filter(e => e.type === 'hit').length >= 3, 'super hits several times')
})

test('a KO wins the round and the match goes to the next round', () => {
  const s = ready()
  s.fighters[1].hp = 20
  const events = run(s, 20, tap({ a: true }))
  assert.ok(events.some(e => e.type === 'ko'))
  assert.equal(s.fighters[0].rounds, 1)
  run(s, KO_FRAMES + 2, () => N)
  assert.equal(s.round, 2)
  assert.equal(s.phase, 'intro')
  assert.equal(s.fighters[1].hp, FIGHTERS.roncero.health)
})

test('two round wins end the match', () => {
  const s = ready()
  for (let round = 0; round < 2; round++) {
    if (s.phase === 'intro') { run(s, INTRO_FRAMES, () => N); s.fighters[0].x = 600; s.fighters[1].x = 720 }
    s.fighters[1].hp = 10
    run(s, 20, tap({ a: true }))
    run(s, KO_FRAMES + 2, () => N)
  }
  assert.equal(s.phase, 'over')
  assert.equal(s.winner, 0)
})

test('time over awards the round to the fighter with more health', () => {
  const s = ready()
  s.timer = 2; s.fighters[0].hp = 500
  const events = run(s, 3, () => N)
  assert.ok(events.some(e => e.type === 'timeup'))
  assert.equal(s.roundWinner, 1)
})

test('training mode never KOs and refills HYPE and health', () => {
  const s = createClash({ p1: 'chicharro', p2: 'roncero', training: true })
  assert.equal(s.phase, 'fight')
  s.fighters[1].hp = 5; s.fighters[0].x = 600; s.fighters[1].x = 720
  run(s, 20, tap({ a: true }))
  assert.equal(s.fighters[1].hp, 1)
  run(s, 140, () => N)
  assert.equal(s.fighters[1].hp, FIGHTERS.roncero.health)
  assert.equal(s.phase, 'fight')
})

test('the CPU produces valid inputs and two CPUs finish a match deterministically', () => {
  const play = () => {
    const s = createClash({ p1: 'chicharro', p2: 'roncero' })
    const a = createCpu(0, 'dificil', 11), b = createCpu(1, 'normal', 23)
    let frames = 0
    while (s.phase !== 'over' && frames < 40000) {
      const ia = cpuInput(a, s), ib = cpuInput(b, s)
      for (const v of [ia, ib]) { assert.ok([-1, 0, 1].includes(v.x)); assert.ok([-1, 0, 1].includes(v.y)) }
      stepClash(s, [ia, ib]); frames++
    }
    return { phase: s.phase, sig: clashSignature(s), frames }
  }
  const first = play(), second = play()
  assert.equal(first.phase, 'over')
  assert.equal(first.sig, second.sig)
})

test('the blocking dummy blocks a low', () => {
  const s = ready()
  const events = run(s, 30, tap({ a: true, y: 1 }), () => dummyInput(s, 1, 'bloquea'))
  assert.ok(events.some(e => e.type === 'block'))
  assert.ok(!events.some(e => e.type === 'hit'))
})

test('every playable fighter has its art, face and engine-safe moves', () => {
  for (const id of FIGHTER_IDS) {
    for (const file of [`public/arcade/tekno-ko/${id}.webp`, `public/arcade/tekno-ko/${id}-cara.webp`]) assert.ok(existsSync(file), file)
    const f = FIGHTERS[id]
    assert.equal(f.id, id)
    // Projectile damage is read from the `special` slot, so only that slot may shoot.
    for (const slot of Object.keys(f.moves) as (keyof typeof f.moves)[]) if (slot !== 'special') assert.equal(f.moves[slot].projectile, undefined, `${id}.${slot}`)
    // Two hard CPUs fight a full match with every fighter: no crash, sane health.
    const s = createClash({ p1: id, p2: 'monolito' })
    const a = createCpu(0, 'dificil', 11), b = createCpu(1, 'dificil', 29)
    for (let i = 0; i < 6000 && !s.winner; i++) stepClash(s, [cpuInput(a, s), cpuInput(b, s)])
    for (const f of s.fighters) assert.ok(Number.isFinite(f.hp) && Number.isFinite(f.x) && f.x >= 0 && f.x <= 1400, `${id} ${f.def}`)
  }
})

test('balance: no playable fighter wins under 40% or over 60% of CPU-vs-CPU matches', () => {
  // Fixed seeds, so this is deterministic. Every ordered pairing, both sides, at two
  // CPU levels. It is a proxy for real play, but it catches a fighter that falls off.
  for (const difficulty of ['dificil', 'normal'] as const) {
    const points = new Map<string, number>(), games = new Map<string, number>()
    for (const p1 of FIGHTER_IDS) for (const p2 of FIGHTER_IDS) {
      if (p1 === p2) continue
      for (let seed = 1; seed <= 20; seed++) {
        const s = createClash({ p1, p2 })
        const a = createCpu(0, difficulty, seed * 7 + 1), b = createCpu(1, difficulty, seed * 13 + 5)
        for (let i = 0; i < 60000 && s.phase !== 'over'; i++) stepClash(s, [cpuInput(a, s), cpuInput(b, s)])
        assert.equal(s.phase, 'over', `${p1} vs ${p2} seed ${seed} did not finish`)
        for (const id of [p1, p2]) games.set(id, (games.get(id) ?? 0) + 1)
        if (s.winner === 0 || s.winner === 1) { const w = s.winner === 0 ? p1 : p2; points.set(w, (points.get(w) ?? 0) + 1) }
        else for (const id of [p1, p2]) points.set(id, (points.get(id) ?? 0) + 0.5)
      }
    }
    for (const id of FIGHTER_IDS) {
      const rate = (points.get(id) ?? 0) / games.get(id)!
      assert.ok(rate >= 0.4 && rate <= 0.6, `${id} wins ${(rate * 100).toFixed(0)}% on ${difficulty}`)
    }
  }
})

test('direct sweep works while retreating and selects an air kick once airborne', () => {
  const match = createClash({ p1: 'chicharro', p2: 'mesm', training: true })
  const f = match.fighters[0]
  stepClash(match, [{ ...NO_INPUT, x: -1, low: true }, NO_INPUT])
  assert.equal(f.move, 'low')
  const air = createClash({ p1: 'chicharro', p2: 'mesm', training: true })
  stepClash(air, [{ ...NO_INPUT, y: -1 }, NO_INPUT])
  stepClash(air, [{ ...NO_INPUT, low: true }, NO_INPUT])
  assert.equal(air.fighters[0].move, 'air')
})
