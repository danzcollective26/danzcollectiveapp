import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BEAT_FRAMES, BEAT_POWER, FREEZE, GUARD_MAX, HYPE, HYPE_MAX, NO_INPUT, STALE_FRAMES, clashSignature, createClash, stepClash, type ClashInput, type ClashState, type ClashEvent } from '../src/arcade/clash/engine.ts'
import { createCpu, cpuInput, dummyInput } from '../src/arcade/clash/ai.ts'
import { existsSync } from 'node:fs'
import { FIGHTERS, FIGHTER_IDS, moveLength, type FighterDef } from '../src/arcade/clash/fighters.ts'

const N = NO_INPUT
const input = (partial: Partial<ClashInput>): ClashInput => ({ ...N, ...partial })

/** Nobody touches anything until the fight reaches that phase. */
function until(s: ClashState, ...phases: ClashState['phase'][]) { for (let i = 0; i < 600 && !phases.includes(s.phase); i++) stepClash(s, [N, N]) }

function ready(p1: FighterDef['id'] = 'chicharro', p2: FighterDef['id'] = 'roncero', gap = 120) {
  const s = createClash({ p1, p2 })
  until(s, 'fight')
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

test('AL BEAT: from the second attack in a row on the beat there is extra HYPE and a harder blow', () => {
  // Two jabs one beat apart; `late` moves both off the beat.
  const pair = (late: number) => {
    const s = ready('mesm'), got: ClashEvent[] = []
    while ((s.frame + 1 - late) % BEAT_FRAMES !== 0) stepClash(s, [N, N])
    const from = s.frame, press = new Set([0, 60])
    let start = s.fighters[0].hype
    const gains: number[] = []
    for (let i = 0; i < 100; i++) {
      s.fighters[1].x = s.fighters[0].x + 120
      stepClash(s, [press.has(s.frame - from) ? input({ a: true }) : N, N])
      const hit = s.events.find(e => e.type === 'hit'); if (hit) { got.push(hit); gains.push(s.fighters[0].hype - start); start = s.fighters[0].hype }
    }
    return { got, gains }
  }
  const on = pair(0), off = pair(BEAT_FRAMES / 2)
  assert.deepEqual(on.got.map(e => e.onBeat), [false, true]); assert.deepEqual(off.got.map(e => e.onBeat), [false, false])
  assert.equal(on.got[0].value, off.got[0].value, 'one lucky blow is not rhythm')
  assert.ok(Math.abs(on.got[1].value! / off.got[1].value! - BEAT_POWER) < 0.03)
  assert.deepEqual(on.gains, [HYPE.hit, HYPE.beatHit]); assert.deepEqual(off.gains, [HYPE.hit, HYPE.hit])
})

test('DROP needs a full HYPE bar, spends it and lands a multi-hit super', () => {
  const s = ready()
  assert.ok(!run(s, 5, tap({ c: true })).some(e => e.type === 'super'))
  s.fighters[0].hype = HYPE_MAX
  const events = run(s, moveLength(FIGHTERS.chicharro.moves.super) + FREEZE.super + 40, tap({ c: true }))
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
  until(s, 'intro')
  assert.equal(s.round, 2)
  assert.equal(s.phase, 'intro')
  assert.equal(s.fighters[1].hp, FIGHTERS.roncero.health)
})

test('two round wins end the match', () => {
  const s = ready()
  for (let round = 0; round < 2; round++) {
    if (s.phase === 'intro') { until(s, 'fight'); s.fighters[0].x = 600; s.fighters[1].x = 720 }
    s.fighters[1].hp = 10
    run(s, 20, tap({ a: true }))
    until(s, 'intro', 'over')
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

test('repeating a move makes it slower and weaker, and mixing moves resets it', () => {
  const s = ready('mesm', 'roncero', 120)
  const sweep = () => { s.fighters[1].x = s.fighters[0].x + 120; return run(s, 70, tap({ a: true, y: 1 })).find(e => e.type === 'hit')! }
  const first = sweep(), second = sweep(), third = sweep()
  assert.ok(first.value! > second.value! && second.value! > third.value!, 'each repetition hurts less')
  assert.equal(second.stale, true)
  assert.equal(s.fighters[0].extra, 6, 'and recovers later')
  run(s, 40, tap({ a: true }))
  assert.equal(sweep().value, first.value, 'another move in between refreshes it')
})

test('CORTE: pressing back right before contact leaves the attacker open; holding back does not', () => {
  const late = ready()
  // The jab touches on its sixth frame.
  const cut = run(late, 9, tap({ a: true }), i => i >= 3 ? input({ x: 1 }) : N)
  assert.ok(cut.some(e => e.type === 'cut' && e.player === 1))
  assert.equal(late.fighters[1].guard, GUARD_MAX, 'a CORTE costs no guard')
  assert.ok(late.fighters[0].extra > 0)
  const held = ready()
  run(held, 12, () => N, () => input({ x: 1 }))
  held.fighters[1].x = held.fighters[0].x + 120
  const block = run(held, 12, tap({ a: true }), () => input({ x: 1 }))
  assert.ok(block.some(e => e.type === 'block') && !block.some(e => e.type === 'cut'))
  assert.ok(held.fighters[1].guard < GUARD_MAX)
})

test('an empty guard breaks into a dizzy state and refills', () => {
  const s = ready()
  run(s, 12, () => N, () => input({ x: 1 }))
  s.fighters[1].x = s.fighters[0].x + 120; s.fighters[1].guard = 3
  const events = run(s, 14, tap({ a: true }), () => input({ x: 1 }))
  assert.ok(events.some(e => e.type === 'break'))
  assert.equal(s.fighters[1].state, 'dizzy')
  run(s, 90, () => N)
  assert.equal(s.fighters[1].state, 'idle')
})

test('a jab that lands cancels into a heavy; a whiffed one does not', () => {
  const press = (i: number) => i === 0 ? input({ a: true }) : i === 9 ? input({ x: 1, a: true }) : N
  const near = ready()
  assert.equal(run(near, 34, press).filter(e => e.type === 'hit').length, 2)
  assert.equal(near.fighters[1].combo, 2)
  const far = ready('chicharro', 'roncero', 400)
  run(far, 11, press)
  assert.equal(far.fighters[0].move, 'jab')
})

test('double tap dashes forward, and GOLPE at the same time escapes a throw', () => {
  const s = ready('chicharro', 'roncero', 500)
  const before = s.fighters[0].x
  const events = run(s, 20, i => i === 0 || i === 3 ? input({ x: 1 }) : N)
  assert.ok(events.some(e => e.type === 'dash' && e.player === 0))
  assert.ok(s.fighters[0].x - before > 120)
  const grab = ready('chicharro', 'roncero', 115)
  const tech = run(grab, 20, tap({ x: 1, a: true }), i => i === 2 ? input({ a: true }) : N)
  assert.ok(tech.some(e => e.type === 'tech') && !tech.some(e => e.type === 'throw'))
  assert.equal(grab.fighters[1].hp, FIGHTERS.roncero.health)
})

test('mashing one button loses against the hard CPU', () => {
  // Walk into range and repeat one thing. Every fighter tries every button, fixed seeds.
  const plans: Record<string, { x: 0 | 1; y: 0 | 1; button: 'a' | 'b'; range: number }> = {
    golpe: { x: 0, y: 0, button: 'a', range: 150 }, barrido: { x: 0, y: 1, button: 'a', range: 170 }, fuerte: { x: 1, y: 0, button: 'a', range: 185 },
    agarre: { x: 1, y: 0, button: 'a', range: 130 }, especial: { x: 0, y: 0, button: 'b', range: 200 }, segundo: { x: 1, y: 0, button: 'b', range: 190 }, antiaereo: { x: 0, y: 1, button: 'b', range: 140 },
  }
  for (const [name, plan] of Object.entries(plans)) {
    let wins = 0, games = 0
    for (const [i, p1] of FIGHTER_IDS.entries()) for (let seed = 0; seed < 3; seed++) {
      const s = createClash({ p1, p2: FIGHTER_IDS[(i + 1 + seed * 4) % FIGHTER_IDS.length] }), cpu = createCpu(1, 'dificil', seed * 31 + 7)
      for (let frame = 0; frame < 40000 && s.phase !== 'over'; frame++) {
        const [me, rival] = s.fighters, toward = rival.x > me.x ? 1 : -1, close = Math.abs(rival.x - me.x) <= plan.range
        stepClash(s, [close ? input({ x: (plan.x * toward) as -1 | 0 | 1, y: plan.y, [plan.button]: frame % 6 < 3 }) : input({ x: toward }), cpuInput(cpu, s)])
      }
      games++; if (s.winner === 0) wins++
    }
    assert.ok(wins / games <= 0.2, `${name} wins ${wins} of ${games}`)
  }
})

test('the same loop tires the arm even when no move is repeated in a row, and a change of plan rests it', () => {
  const s = ready('chicharro', 'roncero', 500)
  const throwOne = (keys: Partial<ClashInput>) => { run(s, 40, tap(keys)); return s.fighters[0].rep }
  const reps = [1, 2, 3, 4].flatMap(() => [throwOne({ y: 1, a: true }), throwOne({ y: 1, b: true })])
  assert.equal(reps[0], 0); assert.ok(reps.at(-1)! > 0, String(reps))
  run(s, STALE_FRAMES + 10, () => N)
  assert.equal(throwOne({ y: 1, a: true }), 0)
})

test('the CPU ends a blow on the beat, more often the better it is', () => {
  const encores = [0, 0.6, 2].map(level => {
    let n = 0
    for (const [i, p1] of FIGHTER_IDS.entries()) for (const k of [1, 5]) {
      const s = createClash({ p1, p2: FIGHTER_IDS[(i + k) % FIGHTER_IDS.length] }), a = createCpu(0, level, 5 + k), b = createCpu(1, level, 9 + k)
      while (s.phase !== 'over') { stepClash(s, [cpuInput(a, s), cpuInput(b, s)]); n += s.events.filter(e => e.type === 'encore').length }
    }
    return n
  })
  assert.ok(encores[0] < encores[1] && encores[1] < encores[2], String(encores)); assert.ok(encores[2] >= 24)
})

test('each of the twelve has a common move of their own', () => {
  for (const id of FIGHTER_IDS) {
    const own = (['jab', 'low', 'air', 'throw'] as const).filter(slot => FIGHTERS[id].moves[slot].name !== ({ jab: 'Corte rápido', low: 'Barrido', air: 'Caída', throw: 'Al guardarropa' })[slot])
    assert.equal(own.length, 1, id)
  }
})

test('backing away and mashing one special from afar loses against the hard CPU', () => {
  // A charge arrives from far beyond a punch: BAULDOZER won nine out of ten like this.
  for (const p1 of FIGHTER_IDS) for (const x of [0, 1]) {
    let wins = 0, games = 0
    for (const p2 of FIGHTER_IDS) for (const seed of [977, 1954]) {
      if (p1 === p2) continue
      const s = createClash({ p1, p2 }), cpu = createCpu(1, 'dificil', seed)
      for (let frame = 0; frame < 20000 && s.phase !== 'over'; frame++) {
        const [me, rival] = s.fighters, toward = rival.x > me.x ? 1 : -1, near = Math.abs(rival.x - me.x) < 330
        stepClash(s, [near ? input({ x: -toward as -1 | 1 }) : input({ x: (x * toward) as -1 | 0 | 1, b: frame % 12 < 3 }), cpuInput(cpu, s)])
      }
      games++; if (s.winner === 0) wins++
    }
    assert.ok(wins / games <= 0.35, `${p1} ${x} wins ${wins} of ${games}`)
  }
})

test('hiding in a low guard and grabbing every half second loses against the hard CPU', () => {
  let wins = 0, games = 0
  for (const [i, p1] of FIGHTER_IDS.entries()) for (let seed = 0; seed < 8; seed++) {
    const s = createClash({ p1, p2: FIGHTER_IDS[(i + 1 + seed) % FIGHTER_IDS.length] }), cpu = createCpu(1, 'dificil', seed * 31 + 7)
    for (let frame = 0; frame < 30000 && s.phase !== 'over'; frame++) {
      const [me, rival] = s.fighters, toward = rival.x > me.x ? 1 : -1, near = Math.abs(rival.x - me.x) <= 190, beat = (frame + seed * 5) % 31
      stepClash(s, [!near ? input({ x: toward }) : beat < 3 ? input({ x: toward, a: true }) : input({ x: -toward as -1 | 1, y: 1 }), cpuInput(cpu, s)])
    }
    games++; if (s.winner === 0) wins++
  }
  assert.ok(wins / games <= 0.25, `wins ${wins} of ${games}`)
})

test('both seats are equal: trades hurt the same, two grabs let go and a strike beats a grab', () => {
  const trade = (one: Partial<ClashInput>, two: Partial<ClashInput>) => {
    const s = createClash({ p1: 'monolito', p2: 'monolito' }); until(s, 'fight')
    s.fighters[0].x = 640; s.fighters[1].x = 760
    const events = run(s, 40, tap(one), tap(two))
    return { lost: s.fighters.map(f => FIGHTERS.monolito.health - f.hp), events }
  }
  const jabs = trade({ a: true }, { a: true })
  assert.ok(jabs.lost[0] > 0); assert.equal(jabs.lost[0], jabs.lost[1])
  const grabs = trade({ a: true, x: 1 }, { a: true, x: -1 })
  assert.deepEqual(grabs.lost, [0, 0]); assert.ok(grabs.events.some(e => e.type === 'tech'))
})

test('a direction pressed just after the button still counts', () => {
  const s = ready('chicharro', 'roncero', 220)
  run(s, 3, i => i === 0 ? input({ a: true }) : input({ x: 1, a: true }))
  assert.equal(s.fighters[0].move, 'heavy')
  const late = ready('chicharro', 'roncero', 220)
  run(late, 6, i => i < 5 ? input({ a: true }) : input({ x: 1, a: true }))
  assert.equal(late.fighters[0].move, 'jab', 'too late: the jab goes on')
})

test('a DROP freezes the fight, saves half of its damage for the last hit and sends the rival flying', () => {
  const s = ready('monolito', 'roncero'); s.fighters[0].hype = HYPE_MAX
  const hits = run(s, 160, tap({ c: true })).filter(e => e.type === 'hit')
  assert.equal(hits.length, 5)
  assert.deepEqual(hits.map(e => Boolean(e.final)), [false, false, false, false, true])
  const total = hits.reduce((n, e) => n + e.value!, 0)
  assert.ok(Math.abs(hits[4].value! / total - 0.5) < 0.02)
  assert.ok(Math.abs(total - FIGHTERS.monolito.moves.super.damage * 4) <= 3, 'same total as five equal hits')
})

test('every round shows its sign, the first one after the presentation', () => {
  const s = createClash({ p1: 'chicharro', p2: 'roncero' }), seen: number[] = []
  for (let i = 0; i < 400; i++) { stepClash(s, [N, N]); for (const e of s.events) if (e.type === 'round') seen.push(e.value!) }
  assert.deepEqual(seen, [1])
})

test('no projectile is left hanging once the round is over', () => {
  const s = ready('roncero', 'chicharro', 520)
  run(s, 2, tap({ b: true }))
  s.timer = 1
  run(s, 60, () => N)
  assert.equal(s.phase, 'ko'); assert.equal(s.projectiles.length, 0)
})

test('blocking a heavy leaves time to answer; a kick that touches nobody leaves you open on landing', () => {
  const s = ready('chicharro', 'roncero', 150)
  let me = 0, rival = 0
  for (let i = 0; i < 80; i++) { stepClash(s, [i === 0 ? input({ x: 1, a: true }) : N, input({ x: 1 })]); if (s.fighters[0].state === 'attack') me = i; if (s.fighters[1].state === 'blockstun') rival = i }
  assert.ok(rival > 0 && me - rival >= 6, `the blocker is free ${me - rival} frames before`)
  const land = (kick: boolean) => {
    const j = ready('chicharro', 'roncero', 500); let open = 0
    for (let i = 0; i < 90; i++) { stepClash(j, [i === 0 ? input({ y: -1 }) : kick && i === 12 ? input({ a: true }) : N, N]); if (j.fighters[0].state === 'land') open++ }
    return open
  }
  assert.equal(land(false), 4); assert.equal(land(true), 8)
})

test('three ways of getting up: straight away, rolling back or a little later', () => {
  const up = (press: Partial<ClashInput> | null) => {
    const s = ready('chicharro', 'roncero', 115); s.fighters[1].hp = 5000
    let down = -1, at = 0, frames = 0
    for (let i = 0; i < 260; i++) {
      const r = s.fighters[1]
      if (r.state === 'knockdown' && down < 0) { down = i; at = r.x }
      stepClash(s, [i === 0 ? input({ x: 1, a: true }) : N, down >= 0 && i === down + 14 && press ? input(press) : N])
      if (down >= 0 && r.state === 'knockdown') frames++
      else if (down >= 0 && i > down) return { frames, moved: r.x - at }
    }
    throw new Error('never got up')
  }
  const plain = up(null), roll = up({ x: 1 }), wait = up({ y: 1 })
  assert.ok(Math.abs(roll.moved - plain.moved - 120) < 8, `rolls ${roll.moved - plain.moved}`); assert.equal(roll.frames, plain.frames); assert.equal(wait.frames, plain.frames + 12)
})

test('the CPU does not get stuck behind someone who only shoots', () => {
  let near = 0
  for (let seed = 0; seed < 8; seed++) {
    const s = createClash({ p1: 'roncero', p2: 'chicharro' }), cpu = createCpu(1, 1, seed * 31 + 7)
    until(s, 'fight'); s.fighters[0].x = 200; s.fighters[1].x = 1000
    for (let i = 0; i < 60 * 12 && s.phase === 'fight'; i++) { stepClash(s, [input({ b: i % 50 === 0 }), cpuInput(cpu, s)]); if (Math.abs(s.fighters[1].x - s.fighters[0].x) < 175) { near++; break } }
  }
  assert.ok(near >= 7, `arrives ${near} of 8 times`)
})
