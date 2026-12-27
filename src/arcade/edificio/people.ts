/** The figures and how they move, shared by EL EDIFICIO and EL LOCAL. */
import * as THREE from 'three'
import { JOINT, sculptFigure, sizeOf, type Piece } from './cast.ts'
import type { CastId } from './floors.ts'
import { looseGeometry } from './materials.ts'
import { crate, type Act } from './rooms.ts'
import { dice, Sculpt } from './sculpt.ts'

type Bone = 'body' | 'head' | 'armL' | 'armR' | 'legL' | 'legR'
export type Person = { root: THREE.Group; hip: THREE.Group; bone: Record<Bone, THREE.Object3D>; act: Act; x: number; z: number; y: number; ry: number; seed: number; hop: number; load?: THREE.Object3D; meshes: THREE.Mesh[] }

/** Proportions of a grown-up instead of a toy: smaller head, longer legs. Used by EL LOCAL. */
const TALL: Record<Piece, { at: readonly [number, number, number]; size: readonly [number, number, number] }> = {
  body: { at: [0, 0.5, 0], size: [0.98, 1.16, 0.92] }, head: { at: [0, 0.965, 0], size: [0.74, 0.76, 0.74] }, armL: { at: [0.2, 0.9, 0], size: [0.9, 1.26, 0.9] }, armR: { at: [-0.2, 0.9, 0], size: [0.9, 1.26, 0.9] }, legL: { at: [0.092, 0.53, 0], size: [0.95, 1.66, 0.95] }, legR: { at: [-0.092, 0.53, 0], size: [0.95, 1.66, 0.95] },
}
export function createPeople(keep: <T extends { dispose(): void }>(o: T) => T, tall = false) {
  const figures = new Map<CastId, Record<Piece, THREE.BufferGeometry>>()
  const figureOf = (id: CastId) => { let g = figures.get(id); if (!g) { g = Object.fromEntries(Object.entries(sculptFigure(id)).map(([k, s]) => [k, keep(looseGeometry(s))])) as Record<Piece, THREE.BufferGeometry>; figures.set(id, g) } return g }
  const shape = (make: (s: Sculpt) => void) => { const s = new Sculpt(); make(s); return keep(looseGeometry(s)) }
  const boxShape = shape(s => crate(s, 0, 0, 0, 0.3))
  const blobTexture = keep((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#000000c0'); g.addColorStop(0.45, '#00000078'); g.addColorStop(1, '#00000000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })())
  const blob = keep(new THREE.MeshBasicMaterial({ map: blobTexture, transparent: true, depthWrite: false })), disc = keep(new THREE.PlaneGeometry(1, 1)); disc.rotateX(-Math.PI / 2)
  const roll = dice(77)

  function person(parent: THREE.Object3D, material: THREE.Material, id: CastId, at: { x: number; y?: number; z: number; ry?: number; act: Act }, edge?: THREE.Material): Person {
    const g = figureOf(id), root = new THREE.Group(), hip = new THREE.Group(), bone = {} as Record<Bone, THREE.Object3D>, meshes: THREE.Mesh[] = []
    for (const k of Object.keys(g) as Piece[]) { const m = new THREE.Mesh(g[k], material); if (tall) { m.position.set(...TALL[k].at); m.scale.set(...TALL[k].size) } else m.position.set(...JOINT[k]); if (edge) m.add(new THREE.Mesh(g[k], edge)); (k.startsWith('leg') ? root : hip).add(m); bone[k] = m; meshes.push(m) }
    const shadow = new THREE.Mesh(disc, blob); shadow.scale.set(0.72, 1, 0.6); shadow.position.y = 0.024; shadow.renderOrder = 1
    root.add(hip, shadow); root.scale.setScalar(sizeOf(id) * (tall ? 1 : 1.12)); root.position.set(at.x, at.y ?? 0, at.z); root.rotation.y = at.ry ?? 0; parent.add(root)
    const p: Person = { root, hip, bone, act: at.act, x: at.x, z: at.z, y: at.y ?? 0, ry: at.ry ?? 0, seed: roll() * 9, hop: 0, meshes }
    if (at.act === 'carry') { p.load = new THREE.Mesh(boxShape, material); p.load.position.set(0, 0.36, 0.3); hip.add(p.load) }
    return p
  }

  function move(p: Person, t: number, beat: number, wild: boolean, dt: number, busy: boolean) {
    const b = p.bone, s = t + p.seed; p.hop = Math.max(0, p.hop - dt * 1.7)
    let armL = 0, armR = 0, outL = 0.14, outR = -0.14, bob = 0, lean = 0, turn = 0, tilt = 0, nod = 0, leg = 0, x = p.x, ry = p.ry
    const act: Act = wild ? 'dance' : p.act
    if (act === 'dance') { const k = Math.sin(s * 6.5), h = Math.abs(k), kind = Math.floor(p.seed) % 3; bob = h * 0.11; tilt = k * 0.11; nod = h * 0.2; if (kind === 0) { armL = -2.5 - h * 0.4; armR = -2.5 - h * 0.4; outL = 0.3 + k * 0.2; outR = -0.3 + k * 0.2 } else if (kind === 1) { armL = -1.4 + k * 0.9; armR = -1.4 - k * 0.9; turn = k * 0.35 } else { armR = -2.8 + h * 0.5; armL = -0.4; turn = Math.sin(s * 3.2) * 0.5 } leg = k * 0.35 }
    else if (act === 'desk') { armL = -1.15 + Math.sin(s * 9) * (busy ? 0.16 : 0.04); armR = -1.15 + Math.cos(s * 8.1) * (busy ? 0.16 : 0.04); outL = -0.12; outR = 0.12; nod = 0.1 + Math.sin(s * 1.3) * 0.06; turn = Math.sin(s * 0.6) * 0.14; lean = 0.05 }
    else if (act === 'decks') { armL = -1.2 + Math.sin(s * 5) * 0.14; armR = -1.2 + Math.max(0, Math.sin(s * 2.2)) * Math.sin(s * 16) * 0.22; outL = 0.1; outR = -0.1; nod = beat * 0.22; bob = beat * 0.02; turn = Math.sin(s * 0.8) * 0.2 }
    else if (act === 'sing') { armR = -2.1; outR = 0.42; armL = -0.5 + Math.sin(s * 2) * 0.35; outL = 0.4; nod = -0.12 + Math.sin(s * 3) * 0.12; tilt = Math.sin(s * 1.6) * 0.07; bob = beat * 0.025 }
    else if (act === 'film') { armL = armR = -1.45; outL = -0.32; outR = 0.32; lean = 0.08; turn = Math.sin(s * 0.7) * 0.16; nod = 0.05 }
    else if (act === 'drink') { armR = -1.3 - Math.max(0, Math.sin(s * 1.1)) * 0.8; outR = 0.15; armL = -0.9; turn = Math.sin(s * 0.7) * 0.25; bob = beat * 0.02 }
    else if (act === 'carry') {
      // From the shelves to the lift with a crate, and back empty-handed.
      const loop = (s * 0.19) % 2, going = loop < 1, k = going ? loop : 2 - loop, soft = k * k * (3 - 2 * k), moving = k > 0.06 && k < 0.94
      x = p.x - 0.55 + soft * 2.4; ry = moving ? (going ? 1.35 : -1.35) : going === k > 0.5 ? 0.5 : -0.5; if (p.load) p.load.visible = going
      if (going) { armL = armR = -1.25; outL = -0.1; outR = 0.1 } if (moving) { leg = Math.sin(s * 9) * 0.7; bob = Math.abs(Math.cos(s * 9)) * 0.03; if (!going) { armL = -leg * 0.8; armR = leg * 0.8 } }
    } else if (act === 'walk' || act === 'haul') { leg = Math.sin(s * 11) * 0.75; bob = Math.abs(Math.cos(s * 11)) * 0.045; lean = 0.07; armL = -leg * 0.85; armR = leg * 0.85; if (act === 'haul') { armL = armR = -1.3; outL = -0.1; outR = 0.1; lean = -0.04 } }
    else if (act === 'hold') { armL = armR = -1.3; outL = -0.1; outR = 0.1; bob = Math.sin(s * 2) * 0.008 }
    else if (act === 'sleep') { nod = 0.42 + Math.sin(s * 1.6) * 0.06; tilt = 0.09 + Math.sin(s * 0.8) * 0.04; armL = armR = -0.1; lean = 0.12 }
    else { armL = Math.sin(s * 1.2) * 0.06; armR = -armL; turn = Math.sin(s * 0.5) * 0.35; bob = Math.sin(s * 2) * 0.006 }
    if (act !== 'carry' && p.load) p.load.visible = false
    const h = p.hop > 0 ? Math.sin((1 - p.hop) * Math.PI) : 0; if (h > 0) { bob += h * 0.42; armL = -2.7; armR = -2.7; outL = 0.25; outR = -0.25 }
    p.root.position.set(x, p.y + (h > 0 ? h * 0.42 : 0), p.z); if (h > 0) bob -= h * 0.42
    p.root.rotation.y += (ry - p.root.rotation.y) * Math.min(1, dt * 9)
    p.hip.position.y = bob; p.hip.rotation.set(lean, 0, tilt); b.head.rotation.set(nod, turn, tilt * 0.5); b.body.rotation.y = turn * 0.25
    b.armL.rotation.set(armL, 0, outL); b.armR.rotation.set(armR, 0, outR); b.legL.rotation.x = leg; b.legR.rotation.x = -leg
  }
  /** Changes the clothes of somebody who is already there. */
  const old = new Map<Person, THREE.BufferGeometry[]>()
  function dress(p: Person, parts: Record<Piece, Sculpt>) {
    const made = Object.entries(parts).map(([k, s]) => { const g = keep(looseGeometry(s)), m = p.bone[k as Piece] as THREE.Mesh; m.geometry = g; m.children.forEach(c => { if (c instanceof THREE.Mesh) c.geometry = g }); return g })
    old.get(p)?.forEach(g => g.dispose()); old.set(p, made)
  }
  return { person, dress, move, shape, boxShape, blob, disc }
}
