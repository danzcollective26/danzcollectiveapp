import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createClash, stepClash, NO_INPUT, type Fighter } from '../src/arcade/clash/engine.ts'
import { createCpu, cpuInput } from '../src/arcade/clash/ai.ts'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'
import { DROP, GRAB, GRABS, RIGS, STYLE, Steps, hurtOf, react, rigFor, rigName } from '../src/arcade/clash/rig3d.ts'
import { FIGHTERS } from '../src/arcade/clash/fighters.ts'
import { POSES, TILE, bend, fighterMotion, motionArt } from '../src/arcade/clash/motion.ts'

const fighter = (patch: Partial<Fighter>): Fighter => ({ ...createClash({ p1: 'chicharro', p2: 'roncero' }).fighters[0], ...patch })

test('every fighter has a pose sheet of the expected size', () => {
  for (const id of FIGHTER_IDS) {
    const file = readFileSync(`public${motionArt(id)}`)
    assert.equal(file.toString('ascii', 8, 12), 'WEBP')
    assert.equal(file.toString('ascii', 12, 16), 'VP8X')
    assert.equal(file.readUIntLE(24, 3) + 1, TILE.width * TILE.columns, id)
    assert.equal(file.readUIntLE(27, 3) + 1, TILE.height * 2, id)
  }
})

test('each kind of attack uses its own drawing at contact', () => {
  const at = (move: Fighter['move'], frame: number, more: Partial<Fighter> = {}) => fighterMotion(fighter({ state: 'attack', move, frame, ...more }), 0).pose
  assert.equal(at('jab', 6), 'jab'); assert.equal(at('heavy', 11), 'cross'); assert.equal(at('low', 9), 'sweep'); assert.equal(at('antiair', 5), 'upper')
  assert.equal(at('air', 9, { y: 90 }), 'sweep')
  assert.equal(fighterMotion(fighter({ state: 'crouch', frame: 10 }), 0).pose, 'crouch')
})

test('a hit bends the body instead of repeating one picture, and a K.O. lies on the floor', () => {
  const hit = (combo: number) => fighterMotion(fighter({ state: 'hitstun', frame: 3, stun: 12, combo }), 0)
  assert.ok(hit(1).lean < -10 && hit(2).lean > 10)
  const down = fighterMotion(fighter({ state: 'ko', frame: 40 }), 0), [, head] = bend(0, 230, down), [, feet] = bend(0, 5, down)
  assert.ok(Math.abs(head - feet) < 60 && head < 90)
})

test('the bend stays finite and close to the drawing through a whole match', () => {
  const s = createClash({ p1: 'luismisil', p2: 'jokannon' }), a = createCpu(0, 'dificil', 3), b = createCpu(1, 'normal', 9)
  for (let i = 0; i < 6000 && s.phase !== 'over'; i++) {
    stepClash(s, s.phase === 'fight' ? [cpuInput(a, s), cpuInput(b, s)] : [NO_INPUT, NO_INPUT])
    for (const f of s.fighters) {
      const m = fighterMotion(f, s.frame)
      assert.ok(POSES.includes(m.pose))
      for (const [u, v] of [[0, 0], [150, 200], [-80, 10], [0, 248]]) { const [x, y] = bend(u, v, m); assert.ok(Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) < 420 && y > -130 && y < 420, `${f.state} ${f.move} ${x} ${y}`) }
    }
  }
})

test('the foot on the floor stays where it is while walking, whatever the speed', () => {
  for (const id of FIGHTER_IDS) for (const speed of [FIGHTERS[id].walk, -FIGHTERS[id].backWalk]) {
    const steps = new Steps(), { ax, bx } = STYLE[id].guard; let x = 0, before: number[] | null = null, was = [0, 0], dragged = 0, wide = 0, lifted = [0, 0]
    for (let i = 0; i < 300; i++) {
      x += speed; const { at, up } = steps.move([x + ax, x + bx], speed, 1)
      if (before) for (const n of [0, 1]) if (up[n] < 0.01 && was[n] < 0.01) dragged += Math.abs(at[n] - before[n]); else lifted[n]++
      before = [...at]; was = up; wide = Math.max(wide, Math.abs(at[0] - at[1]))
    }
    assert.ok(dragged < Math.abs(x) * 0.02, `${id} ${speed} drags ${dragged.toFixed(0)} of ${x.toFixed(0)}`)
    assert.ok(lifted[0] > 60 && lifted[1] > 60, `${id} uses both feet`); assert.ok(wide < ax - bx + 70, `${id} ${speed} opens ${wide.toFixed(0)}`)
  }
})

test('every kind of blow is taken in its own way, and a throw ends flat on the back', () => {
  const foe = (move: Fighter['move'], def: Fighter['def'] = 'chicharro') => fighter({ def, state: 'attack', move, frame: 12, contact: 'hit', contactAge: 20 }), hit = (more: Partial<Fighter> = {}) => fighter({ state: 'hitstun', stun: 12, frame: 3, combo: 1, ...more })
  const poses = [foe('jab'), foe('low'), foe('heavy', 'leonidas'), foe('heavy', 'cosanostra'), foe('special', 'leonidas')].map(f => JSON.stringify(rigFor(hit(), fighterMotion(hit(), 0), f)))
  assert.equal(new Set(poses).size, 5); assert.equal(hurtOf(hit(), null), 'shock')
  const falling = hit({ y: 4, vy: -11 }), end = react(falling, fighterMotion(falling, 0), foe('throw')).rot
  assert.equal(Math.round(((end % 360) + 360) % 360), 272)
  // The four ways of throwing, also when the throw is the K.O.: in the hands first, and flat on the back at the end.
  assert.deepEqual(Object.keys(GRAB).map(way => FIGHTER_IDS.filter(id => GRABS[id] === way).length), [3, 3, 3, 3])
  for (const id of FIGHTER_IDS) for (const state of ['hitstun', 'ko'] as const) {
    const up = hit({ state, y: 20, vy: 8 }), holding = { ...foe('throw', id), contactAge: GRAB[GRABS[id]].hold }, down = hit({ state, y: 2, vy: -11 }), rot = react(down, fighterMotion(down, 0), foe('throw', id)).rot
    assert.ok([RIGS.held, RIGS.flyFold].includes(rigFor(up, fighterMotion(up, 0), holding)), `${id} holds a rival in ${state}`)
    assert.equal(rigFor(holding, fighterMotion(holding, 0), up), RIGS[GRAB[GRABS[id]].take])
    assert.equal(Math.round(((rot % 360) + 360) % 360), 272, `${id} ${state}`)
  }
  const lie = (down: number) => { const f = fighter({ state: 'knockdown', frame: down }); return rigName(f, fighterMotion(f, 0), { hurt: 'head', down }) }
  assert.deepEqual([lie(2), lie(12), lie(20)], ['crash', 'slump', 'lie'])
})

test('each fighter opens and closes a DROP in their own way', () => {
  const at = (def: Fighter['def'], frame: number) => { const f = fighter({ def, state: 'attack', move: 'super', frame }); return rigFor(f, fighterMotion(f, 0)) }
  const all = FIGHTER_IDS.flatMap(id => { const { startup, active } = FIGHTERS[id].moves.super; return [at(id, 1), at(id, startup + active)] })
  assert.equal(new Set(all.map(r => JSON.stringify(r))).size, 24)
  for (const id of FIGHTER_IDS) { assert.equal(at(id, 1), DROP[id].enter); assert.notEqual(DROP[id].finish, RIGS.cross) }
})
