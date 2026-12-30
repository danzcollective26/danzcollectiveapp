import * as THREE from 'three'
import { createDebris, type Debris, type Pose, type Vec } from '../physics/debris'
import { loadJolt } from '../physics/load'
import { CREAM, type Kit } from './kit3d'

/**
 * What is left of LA NOCHE: pieces of records that stay on the floor and pieces of the set that fall from
 * their place. Moved by Jolt. Until it has loaded, or where it cannot, `ready` is false and the stage keeps
 * its simple pieces. The rules in engine.ts never see any of this.
 */
const CHIPS = 90, SETS = 40, STAY = 4
type Wall = { size: Vec; at: Vec }
export type Rubble = {
  ready: () => boolean
  /** A new room: nothing on the floor and other walls. */
  room: (walls: readonly Wall[]) => void
  walls: (walls: readonly Wall[]) => void
  chips: (at: THREE.Vector3, n: number, colors: readonly (string | number)[], size: number, speed: number) => void
  /** Lets go of a part of the set. It must hang from the group of the room; `size` is the box around it. */
  loosen: (o: THREE.Object3D, size: Vec, velocity: Vec, spin: Vec) => void
  push: (at: THREE.Vector3, radius: number, speed: number) => void
  update: (dt: number) => void
  dispose: () => void
}

export function createRubble(kit: Kit, scene: THREE.Scene, piece: THREE.BufferGeometry): Rubble {
  let debris: Debris | null = null, gone = false, standing: readonly Wall[] = []
  loadJolt().then(J => { if (gone) return; debris = createDebris(J, { max: CHIPS + SETS, gravity: 22 }); debris.walls(standing) }).catch(() => { /* The simple pieces are enough. */ })
  const pool = (m: THREE.Material) => { const o = kit.keep(new THREE.InstancedMesh(piece, m, CHIPS)); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.count = 0; scene.add(o); return o }
  const body = pool(kit.keep(new THREE.MeshToonMaterial({ color: 0xffffff, side: THREE.DoubleSide }))), rim = pool(kit.shell(CREAM))
  let chips: { id: number; left: number; size: number; color: THREE.Color }[] = [], sets: { id: number; o: THREE.Object3D }[] = []
  const pose: Pose = { x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1 }, m = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), r = (a = 1) => (Math.random() * 2 - 1) * a
  const empty = () => { debris?.clear(); chips = []; sets = [] }
  return {
    ready: () => debris !== null,
    room(walls) { empty(); standing = walls; debris?.walls(walls) },
    walls(walls) { standing = walls; debris?.walls(walls) },
    chips(at, n, colors, size, speed) {
      if (!debris) return
      for (let i = 0; i < n; i++) {
        if (chips.length >= CHIPS) debris.remove(chips.shift()!.id)
        const a = i / n * Math.PI * 2 + r(.4), v = speed * (.45 + Math.random() * .7), big = size * (.65 + Math.random() * .6)
        q.setFromEuler(new THREE.Euler(r(3), r(3), a))
        const id = debris.add({ size: [big * .9, big * .8, Math.max(.09, big * .16)], at: [at.x + Math.cos(a) * size * .5, Math.max(.3, at.y + Math.sin(a) * size * .5), Math.min(-5.6, at.z + r(.2))], velocity: [Math.cos(a) * v, Math.sin(a) * v * .7 + speed * .2, -Math.abs(r(v)) - 1], spin: [r(9), r(9), r(9)], turn: [q.x, q.y, q.z, q.w], bounce: .35 })
        chips.push({ id, left: STAY + Math.random() * 2, size: big, color: new THREE.Color(colors[i % colors.length]) })
      }
    },
    loosen(o, size, velocity, spin) {
      if (!debris || sets.length >= SETS) return
      o.updateWorldMatrix(true, false); o.matrixWorld.decompose(p, q, s)
      sets.push({ o, id: debris.add({ size, at: [p.x, p.y, p.z], turn: [q.x, q.y, q.z, q.w], velocity, spin, bounce: .22, heavy: 1.25 }) })
    },
    push(at, radius, speed) { debris?.push([at.x, at.y, at.z], radius, speed) },
    update(dt) {
      if (!debris) return
      debris.step(dt)
      chips = chips.filter(c => { c.left -= dt; if (c.left > 0) return true; debris!.remove(c.id); return false })
      chips.forEach((c, i) => {
        debris!.pose(c.id, pose); p.set(pose.x, pose.y, pose.z); q.set(pose.qx, pose.qy, pose.qz, pose.qw); const z = c.size * Math.min(1, c.left * 2.5)
        body.setMatrixAt(i, m.compose(p, q, s.setScalar(z))); body.setColorAt(i, c.color); rim.setMatrixAt(i, m.compose(p, q, s.set(z * 1.22, z * 1.22, z * 1.6)))
      })
      body.count = rim.count = chips.length; body.instanceMatrix.needsUpdate = rim.instanceMatrix.needsUpdate = true; if (body.instanceColor) body.instanceColor.needsUpdate = true
      for (const { o, id } of sets) { debris.pose(id, pose); o.position.set(pose.x, pose.y, pose.z); o.quaternion.set(pose.qx, pose.qy, pose.qz, pose.qw) }
    },
    dispose() { gone = true; empty(); debris?.dispose(); debris = null },
  }
}
