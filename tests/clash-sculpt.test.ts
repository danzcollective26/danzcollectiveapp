import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import * as THREE from 'three'
import { createClash } from '../src/arcade/clash/engine.ts'
import { FIGHTERS } from '../src/arcade/clash/fighters.ts'
import { RIGS, STYLE } from '../src/arcade/clash/rig3d.ts'
import { ACTS } from '../src/arcade/clash/acts3d.ts'
import { SCULPTED, SculptPose, faceCell, readSculpt, type Sculpt } from '../src/arcade/clash/sculpt3d.ts'

const open = async (id: string) => { const b = await readFile(`public/arcade/tekno-ko/cuerpos/${id}.bin`); return readSculpt(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer) }

test('every sculpted fighter has a complete body and faces', async () => {
  assert.deepEqual([...SCULPTED].sort(), Object.keys(FIGHTERS).sort())
  for (const id of SCULPTED) {
    const s = await open(id), g = s.geometry, n = g.attributes.position.count
    assert.ok(n > 5000 && n < 65536); assert.ok((await readFile(`public/arcade/tekno-ko/cuerpos/${id}-caras-12.webp`)).length > 1000)
    assert.ok(Array.from(g.index!.array).every(i => i < n)); assert.equal(s.far.open[0] + s.far.open[1], g.index!.count); assert.equal(s.open[0] + s.open[1], s.far.shut[0])
    // What makes a cheap phone warm: every image draws the near body once and the far one up to six times.
    assert.ok(s.shut[1] < 150_000 && s.far.shut[1] < 60_000, `${id}: ${s.shut[1] / 3} y ${s.far.shut[1] / 3} triángulos`)
    const bones = g.attributes.skinIndex.array, weights = g.attributes.skinWeight.array
    for (let i = 0; i < n; i++) {
      const sum = weights[i * 4] + weights[i * 4 + 1] + weights[i * 4 + 2] + weights[i * 4 + 3]
      assert.ok(Math.abs(sum - 255) <= 3, `weights of ${i}: ${sum}`); assert.ok(bones[i * 4] < s.bones.length)
    }
  }
})

test('a sculpted body holds together in every pose: no broken bone and no point far from the fighter', async () => {
  for (const id of SCULPTED) {
    const s = await open(id), found = new Map<number, THREE.Matrix4>(), pose = new SculptPose({ ...s, scale: 1, face: new THREE.Texture() } as Sculpt, (bone, m) => found.set(bone, m.clone()))
    const f = createClash({ p1: id, p2: id }).fighters[0], p = s.geometry.attributes.position, w = s.geometry.attributes.skinWeight.array, b = s.geometry.attributes.skinIndex.array, v = new THREE.Vector3(), sum = new THREE.Vector3()
    for (const rig of [...Object.values(RIGS), STYLE[id].guard, STYLE[id].cock, STYLE[id].heavy, ...[...ACTS[id].enter, ...ACTS[id].win, ...ACTS[id].loop, ACTS[id].lose].map(k => k.rig)]) {
      f.state = 'idle'; pose.write(rig, f, 'guard', 1, { ahead: 5, up: 0, time: 0, still: false, lying: false })
      assert.equal(found.size, s.bones.length)
      for (let i = 0; i < p.count; i += 37) {
        sum.set(0, 0, 0); for (let k = 0; k < 4; k++) if (w[i * 4 + k]) sum.addScaledVector(v.fromBufferAttribute(p, i).applyMatrix4(found.get(b[i * 4 + k])!), w[i * 4 + k] / 255)
        assert.ok(Number.isFinite(sum.length()) && Math.abs(sum.x) < 260 && sum.y > -40 && sum.y < (s.bones.includes('item') ? 470 : 390) && Math.abs(sum.z) < 150, `${sum.toArray()}`)
      }
    }
  }
})

test('the face follows the fight and the winner of CHICHA-BASS has his own', () => {
  const f = createClash({ p1: 'chicharro', p2: 'roncero' }).fighters[0]
  const at = (state: typeof f.state, move: typeof f.move = null) => { f.state = state; f.move = move; return faceCell(f, false) }
  assert.equal(new Set([at('idle'), at('attack', 'heavy'), at('attack', 'super'), at('hitstun'), at('win'), at('ko'), at('blockstun')]).size, 7)
})
