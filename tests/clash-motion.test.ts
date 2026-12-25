import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createClash, stepClash, NO_INPUT, type Fighter } from '../src/arcade/clash/engine.ts'
import { createCpu, cpuInput } from '../src/arcade/clash/ai.ts'
import { FIGHTER_IDS } from '../src/arcade/clash/fighters.ts'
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
