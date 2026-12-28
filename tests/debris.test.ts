import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import test from 'node:test'
import init from 'jolt-physics/wasm'
import { createDebris, type Jolt, type Pose } from '../src/arcade/physics/debris.ts'

const file = createRequire(import.meta.url).resolve('jolt-physics/jolt-physics.wasm.wasm')
const jolt = init({ wasmBinary: await readFile(file) }) as Promise<Jolt>
const pose = (): Pose => ({ x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 })
const floor = [{ size: [30, 1, 30], at: [0, -.5, 0] }] as const
const run = (d: ReturnType<typeof createDebris>, seconds: number) => { for (let i = 0; i < seconds * 60; i++) d.step(1 / 60) }

test('pieces fall, rest on each other and go to sleep', async () => {
  const d = createDebris(await jolt, { max: 20, gravity: 15 }), out = pose(); d.walls(floor)
  const low = d.add({ size: [2, 1, 2], at: [0, 3, 0], velocity: [0, 0, 0], spin: [0, 0, 0], bounce: 0 }), high = d.add({ size: [1, 1, 1], at: [0, 6, 0], velocity: [0, 0, 0], spin: [0, 0, 0], bounce: 0 })
  run(d, 5); d.pose(low, out); assert.ok(Math.abs(out.y - .5) < .05, `low at ${out.y}`); d.pose(high, out); assert.ok(Math.abs(out.y - 1.5) < .08, `high at ${out.y}`)
  assert.deepEqual(d.count(), { pieces: 2, awake: 0 }); d.dispose()
})
test('a blast wakes and throws what is near and leaves the rest alone', async () => {
  const d = createDebris(await jolt, { max: 20, gravity: 15 }), out = pose(); d.walls(floor)
  const near = d.add({ size: [1, 1, 1], at: [1, .5, 0], velocity: [0, 0, 0], spin: [0, 0, 0] }), far = d.add({ size: [1, 1, 1], at: [9, .5, 0], velocity: [0, 0, 0], spin: [0, 0, 0] })
  run(d, 2); d.push([0, .5, 0], 4, 10); run(d, .4); d.pose(near, out); assert.ok(out.x > 1.8, `near at ${out.x}`); d.pose(far, out); assert.ok(Math.abs(out.x - 9) < .05); d.dispose()
})
test('there is a ceiling of pieces and a slow frame never asks for more than three steps', async () => {
  const d = createDebris(await jolt, { max: 5, gravity: 15 }), out = pose(); d.walls(floor)
  for (let i = 0; i < 12; i++) d.add({ size: [.5, .5, .5], at: [i, 20, 0], velocity: [0, 0, 0], spin: [0, 0, 0] })
  assert.equal(d.count().pieces, 5); const last = d.add({ size: [.5, .5, .5], at: [0, 20, 0], velocity: [0, 0, 0], spin: [0, 0, 0] })
  d.step(4); d.pose(last, out); assert.ok(out.y > 19.9); d.clear(); assert.equal(d.count().pieces, 0); d.dispose()
})
test('many rounds in a row do not eat the memory', async () => {
  const J = await jolt, free: number[] = []
  for (let round = 0; round < 40; round++) {
    const d = createDebris(J, { max: 60, gravity: 15 }); d.walls(floor)
    for (let i = 0; i < 90; i++) d.add({ size: [.4, .3, .2], at: [i % 9, 1 + i / 9, 0], velocity: [0, 2, 0], spin: [1, 0, 0] })
    run(d, .3); d.dispose(); const probe = new J.JoltSettings(); free.push(J.HEAP8.length); J.destroy(probe)
  }
  assert.equal(free.at(-1), free[5])
})
