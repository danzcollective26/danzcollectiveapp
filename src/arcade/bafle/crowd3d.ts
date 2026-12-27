/**
 * OPERACIÓN BAFLE · people. The crew are the 3D fighters of TEKNO K.O. in adult
 * proportions; the neighbours are built with the same pieces. Units inside a body are the
 * ones of cast3d.ts; everything is scaled to the street at the end.
 */
import * as THREE from 'three'
import { BONES, Body, SIZE, base, buildCast, type Bone, type FighterId, type Look, type Tail } from '../clash/cast3d'
import { inkMaterial } from '../clash/figure3d'
import { reach } from '../clash/rig3d'

export type Who = FighterId | 'costalero' | 'vecino' | 'escoba' | 'senora' | 'presidente'
type V = [number, number, number]
const WOOD = '#6b4a30', SACK = '#d8cbb0', SASH = '#d8202c'
const NEIGHBOURS: Record<Exclude<Who, FighterId>, { look: Look; dress: (s: Body) => void }> = {
  // The hero carries the sound system the way the bearers of a procession carry theirs: sackcloth on the head,
  // red sash round the waist and the whole weight on the neck. Nobody else in the street has that outline.
  costalero: {
    look: { skin: '#d2a684', top: '#e6e0d2', topDark: '#b8b1a2', legs: '#23222b', shoe: '#e6e0d2', sole: '#8a6a44', sleeve: 0, scale: 1, broad: 1.12, arm: 16.5, brow: '#17110f', eyes: 'none' },
    dress: s => {
      s.on('hips').tube(SASH, 32, 32, 34, 0, 12, 0, 0, 0, 16).box(SASH, 15, 62, 6, -27, -24, 14, 2, 0, 0, -.12).on('hips', 0); for (const y of [4, 12, 20]) s.add(new THREE.TorusGeometry(32.4, 1.1, 5, 18), '#8f1019', 0, y, 0, Math.PI / 2)
      // Sackcloth: a thick roll on the brow and the cloth down the neck.
      s.on('head').ball(SACK, 34, 0, 47, -5, 1, .82, 1).add(new THREE.TorusGeometry(29, 9.5, 8, 18), SACK, 0, 47, 0, Math.PI / 2 - .12).box(SACK, 56, 46, 12, 0, 22, -29, 5, .16)
      s.on('head', 0).add(new THREE.TorusGeometry(31, 2, 5, 18), SASH, 0, 53, 0, Math.PI / 2 - .12)
      // Hard face: broken nose, sunken eyes, moustache and jaw in shadow.
      s.box('#7a5a48', 48, 15, 44, 0, 4.5, 5, 6).box('#d2a684', 12, 17, 15, 1, 28, 31, 3, 0, 0, .12).box('#17110f', 32, 9, 7, 0, 18.5, 30, 3).box('#17110f', 9, 13, 6, -16, 13, 28, 2).box('#17110f', 9, 13, 6, 16, 13, 28, 2)
      for (const x of [-13, 13]) s.box('#5e3a28', 17, 9, 4, x, 38, 27, 2).box('#f4efe4', 9, 3.4, 4, x, 37, 28.6, 1).box('#17110f', 3.6, 3.8, 4, x + 1, 37, 29.6, 1)
      // The bafle, on the back: its cones look at whoever is watching.
      s.on('chest').box(WOOD, 78, 148, 74, 0, 70, -64, 3).box('#3a271a', 82, 7, 78, 0, 141, -64, 1).box('#3a271a', 82, 7, 78, 0, -1, -64, 1)
      s.box('#16141b', 5, 128, 62, -39, 70, -64, 1)
      for (const [y, r] of [[42, 27], [102, 20]]) s.add(new THREE.TorusGeometry(r, 3.4, 7, 22), '#b9b2a4', -42, y, -64, 0, Math.PI / 2).add(new THREE.CylinderGeometry(r * .92, r * .4, 9, 20), SASH, -41, y, -64, 0, 0, Math.PI / 2).ball('#16141b', r * .36, -46, y, -64, .6, 1, 1)
      for (const x of [-25, 25]) s.box('#a8895a', 9, 84, 6, x, 44, 24, 2, 0, 0, x * .004).box('#a8895a', 9, 8, 66, x, 84, -6, 2)
      for (const side of ['L', 'R'] as const) s.on(`fore${side}`).tube(SASH, 13.5, 13, 16, 0, -30).on(`shin${side}`).tube(SACK, 15.5, 15, 26, 0, -46)
    },
  },
  vecino: {
    look: { skin: '#f0c19a', top: '#5d6f86', topDark: '#465569', legs: '#5d6f86', shoe: '#4a3428', sole: '#8a7a64', sleeve: 2, cuff: '#aab4c0', scale: 1, broad: .98, arm: 13, brow: '#4a3024' },
    dress: s => {
      s.on('chest', 0); for (const x of [-27, -13, 13, 27]) s.box('#8fa0b4', 4, 74, 3, x, 42, 21.5, 1); for (const y of [30, 48, 66]) s.ball('#c4ccd6', 2.4, 0, y, 24)
      for (const side of ['L', 'R'] as const) s.on(`thigh${side}`, 0).box('#8fa0b4', 4, 62, 4, 0, -34, 18, 1).on(`shin${side}`, 0).box('#8fa0b4', 4, 48, 4, 0, -30, 14, 1)
      // Slept badly: thinning hair, stubble and a sleep mask pushed up.
      s.on('head').hair('#3a2c26', 31.5, 44, -7, .82).box('#22242e', 61, 13, 16, 0, 57, 22, 5)
      s.on('head', 0).box('#6d5546', 44, 13, 40, 0, 4.5, 6, 6).box('#4a3024', 26, 7, 6, 0, 19, 29, 3).box('#8a5f58', 11, 3, 3, -12.5, 29, 27.5, 1).box('#8a5f58', 11, 3, 3, 12.5, 29, 27.5, 1)
      s.on('chest').box('#33303c', 24, 74, 48, -28, 40, 0, 8).box('#33303c', 24, 74, 48, 28, 40, 0, 8).box('#33303c', 78, 72, 14, 0, 42, -19, 5).on('hips').box('#33303c', 68, 60, 50, 0, -22, -4, 10)
    },
  },
  escoba: {
    look: { skin: '#e6ad82', top: '#b9b3a6', topDark: '#8d877a', legs: '#5a2a32', shoe: '#23222a', sole: '#77727a', sleeve: 0, shorts: true, scale: 1, broad: 1.06, arm: 14, brow: '#2a1a14', mouth: 'grin' },
    dress: s => {
      s.on('chest').ball('#b9b3a6', 27, 0, 26, 10, 1.1, .9, .8).on('chest', 0).box('#7a7264', 22, 16, 3, 9, 38, 28, 3)
      s.on('hips', 0); s.box('#3c1c22', 56, 5, 42, 0, -10, 0, 2)
      s.on('head').hair('#1f1a1c', 31, 43, -6, .8).on('head', 0).box('#1f1a1c', 46, 16, 40, 0, 5, 7, 7).box('#1f1a1c', 24, 6, 5, 0, 20, 28, 2)
    },
  },
  senora: {
    look: { skin: '#f3c7a6', top: '#8a4a5e', topDark: '#64323f', legs: '#8a4a5e', shoe: '#5a2f3e', sole: '#a08a8e', sleeve: 2, cuff: '#b9a4a4', scale: .97, broad: 1.02, arm: 14, brow: '#7a4a3a' },
    dress: s => {
      s.on('chest').box('#8a4a5e', 72, 34, 54, 0, 4, 0, 14).on('chest', 0).box('#b9a4a4', 9, 76, 4, -8, 48, 23, 2, 0, 0, .16).box('#54262f', 74, 8, 56, 0, 12, 0, 3)
      s.on('hips').box('#8a4a5e', 78, 42, 60, 0, -14, 0, 14)
      s.on('head').hair('#8f8a90', 33, 46, -3, .9); const c = ['#6f7f8e', '#94805a', '#7a6a80']
      for (let i = 0; i < 9; i++) { const a = -1.2 + (i % 3) * 1.2, z = 16 - Math.floor(i / 3) * 20; s.add(new THREE.CylinderGeometry(9, 9, 22, 10), c[i % 3], Math.sin(a) * 27, 58 + Math.cos(a) * 20, z, Math.PI / 2, 0, 0) }
      s.on('head', 0); for (const x of [-13, 13]) s.ring('#2a2430', 11, 2.4, x, 37, 31)
    },
  },
  presidente: {
    look: { skin: '#eab894', top: '#2c313e', topDark: '#1e222c', legs: '#2c313e', shoe: '#1b1a21', sleeve: 2, cuff: '#ffffff', scale: 1.05, broad: 1.12, arm: 14.5, brow: '#8d8d96' },
    dress: s => {
      s.on('chest').ball('#2c313e', 32, 0, 26, 8, 1.1, .9, .8).on('chest', 0).box('#ffffff', 22, 40, 4, 0, 66, 22, 2).box('#c8283c', 9, 44, 5, 0, 60, 25, 2)
      s.on('head').box('#b9b9c2', 64, 18, 40, 0, 30, -13, 8).on('head', 0).box('#b9b9c2', 30, 9, 7, 0, 19, 29, 3)
      for (const x of [-13.5, 13.5]) s.box('#22212a', 24, 3, 3, x, 46, 31, 1).box('#22212a', 24, 3, 3, x, 30, 31, 1)
    },
  },
}

export interface PoseIn {
  x: number; y: number; z: number; face: number; /** Distance walked, for the stride. */ stride: number; /** 0 still, 1 running. */ pace: number; ground: boolean; vy: number; crouch: number
  act: 'gun' | 'throw' | 'broom' | 'shield' | 'dance' | 'tied' | 'cheer' | 'panic' | 'down' | 'walk'; /** 0–1 through a blow or a throw. */ swing: number; aim: number; recoil: number; time: number; style: number; flash: number; spin?: number
}
const INDEX = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<Bone, number>
const I = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), out = new THREE.Matrix4()
const LEG = .92, ARM = 1, HEAD = 1.04, HIP = 131, TALL = .0063, RAD = Math.PI / 180
const casts = new Map<Who, { geometry: THREE.BufferGeometry; tail: Tail; broad: number }>()
const castOf = (who: Who) => {
  let c = casts.get(who)
  if (!c) { if (who in NEIGHBOURS) { const n = NEIGHBOURS[who as keyof typeof NEIGHBOURS], s = new Body(); base(s, n.look); n.dress(s); c = { geometry: s.build(), tail: 'none', broad: n.look.broad } } else c = buildCast(who as FighterId); casts.set(who, c) }
  return c
}
/** Bodies are shared between games; the page lets go of them when it closes. */
export function forgetCasts() { for (const c of casts.values()) c.geometry.dispose(); casts.clear() }

export class Person {
  readonly group = new THREE.Group()
  private skeleton: THREE.Skeleton
  private root = new THREE.Matrix4()
  private toon: THREE.MeshToonMaterial
  private meshes: THREE.SkinnedMesh[]
  private cast: ReturnType<typeof castOf>
  private blend = { crouch: 0, lean: 0, air: 0 }
  constructor(readonly who: Who, private steps: THREE.Texture, private ink: THREE.Material, shadow: boolean) {
    this.cast = castOf(who); this.skeleton = new THREE.Skeleton(BONES.map(() => new THREE.Bone())); this.skeleton.update = () => {}; this.skeleton.computeBoneTexture()
    this.toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: this.steps })
    // Rim of street light: sodium on one side, cold sky on the other. It lifts dark clothes off a dark street.
    this.toon.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float edge = smoothstep(.42, .7, 1. - abs(normal.z));
outgoingLight += (vec3(.32, .5, .8) * smoothstep(.1, .6, -normal.x) + vec3(1., .5, .2) * smoothstep(.1, .6, normal.x) + vec3(.3, .32, .42) * smoothstep(.3, .8, normal.y)) * edge * .75;
#include <opaque_fragment>`) }; this.toon.customProgramCacheKey = () => 'bafle-person'
    this.meshes = [this.ink, this.toon].map(m => { const mesh = new THREE.SkinnedMesh(this.cast.geometry, m); mesh.bind(this.skeleton, I); mesh.frustumCulled = false; this.group.add(mesh); return mesh })
    this.meshes[1].castShadow = shadow
  }
  private set(bone: Bone, m: THREE.Matrix4) { out.multiplyMatrices(this.root, m).toArray(this.skeleton.boneMatrices!, INDEX[bone] * 16) }
  private limb(bone: Bone, from: V, to: V, front: V, wide: number, long: number) {
    v2.set(from[0] - to[0], from[1] - to[1], from[2] - to[2]).normalize(); v3.set(...front).addScaledVector(v2, -v2.dot(v1.set(...front))).normalize(); v1.crossVectors(v2, v3)
    this.set(bone, new THREE.Matrix4().makeBasis(v1, v2, v3).scale(new THREE.Vector3(wide, long, wide)).setPosition(...from))
  }
  /** Poses the body and returns where a held object goes (hands), as a matrix in the street. */
  pose(p: PoseIn, dt: number): THREE.Matrix4 {
    const b = this.blend, k = 1 - Math.exp(-18 * dt), air = p.ground ? 0 : 1, dance = p.act === 'dance' && p.ground
    b.crouch += (p.crouch - b.crouch) * k; b.air += (air - b.air) * k; b.lean += ((p.pace > .1 && p.act !== 'dance' ? 13 : 3) - b.lean) * k
    const s = p.stride * 2, run = Math.min(1, p.pace) * (1 - b.air), beat = p.time * Math.PI * 2 * 1.05 + p.style, bop = Math.abs(Math.sin(beat))
    const sit = p.act === 'tied', idle = Math.sin(p.time * 3.2 + p.style) * 1.6 * (1 - run)
    let hy = HIP - b.crouch * 86 + idle + Math.abs(Math.cos(s)) * 9 * run - (dance ? (1 - bop) * 16 : 0) - (sit ? 60 : 0) + b.air * 5, hx = -b.crouch * 14
    if (dance) hx += Math.sin(beat) * 9
    // Feet: run cycle on the ground, tucked in the air, one knee down when crouching.
    const foot = (o: number): V => {
      const a = s + o * Math.PI, rest: V = [o ? -21 : 21, 0, o ? 17 : -17], go: V = [Math.cos(a) * 68, Math.max(0, -Math.sin(a)) * 52, o ? 13 : -13]
      const f: V = [0, 1, 2].map(i => rest[i] + (go[i] - rest[i]) * run) as V, up = p.vy > 0 ? 1 : .55
      f[0] += (o ? -26 : 34) * b.air * up; f[1] += (o ? 34 : 76) * b.air * up; f[0] += (o ? -34 : 30) * b.crouch
      if (dance) { f[0] = o ? -26 : 26; f[1] = Math.max(0, Math.sin(beat + o * Math.PI)) * 22 } if (sit) return [64, 0, o ? 15 : -15]
      return f
    }
    if (p.act === 'down') hy = 26
    const spin = p.spin ?? 0
    this.root.makeScale(p.face * TALL, TALL, TALL).setPosition(p.x, p.y, p.z)
    if (spin) this.root.multiply(new THREE.Matrix4().makeTranslation(0, 130, 0)).multiply(new THREE.Matrix4().makeRotationZ(spin)).multiply(new THREE.Matrix4().makeTranslation(0, -130, 0))
    if (p.act === 'down') this.root.multiply(new THREE.Matrix4().makeRotationZ(1.35)).multiply(new THREE.Matrix4().makeTranslation(20, 0, 0))
    for (const m of this.meshes) m.scale.x = p.face
    const yaw = (dance || p.act === 'cheer' ? 12 + Math.sin(beat / 2) * 26 : sit ? 34 : p.act === 'walk' ? 44 : 56) * RAD, lean = -(b.lean * (dance ? 0 : 1) + b.crouch * 22) * RAD
    const chest = new THREE.Matrix4().makeRotationZ(lean + (dance ? Math.sin(beat) * .13 : 0)).multiply(new THREE.Matrix4().makeRotationY(yaw)).scale(new THREE.Vector3(.96, .95, .96)).setPosition(hx, hy + 8, 0)
    this.set('chest', chest); this.set('hips', new THREE.Matrix4().makeRotationZ(lean * .3).multiply(new THREE.Matrix4().makeRotationY(yaw * .8)).scale(new THREE.Vector3(.97, 1, .97)).setPosition(hx, hy, 0))
    const neck = new THREE.Vector3(0, SIZE.neck, 0).applyMatrix4(chest), look = p.act === 'gun' ? p.aim : 0
    const head = new THREE.Matrix4().makeRotationZ(lean * .3 + look * .32 + (dance ? Math.sin(beat) * -.18 : 0)).multiply(new THREE.Matrix4().makeRotationY(yaw * (dance ? .6 : .86))).scale(new THREE.Vector3(HEAD, HEAD * (1 + p.recoil * .03), HEAD)).setPosition(neck.x + 2, neck.y - 3, 0)
    this.set('head', head)
    const blink = (p.time + p.style) % 3.1 < .12 || dance || p.flash > 0 ? .2 : 1, shout = p.act === 'panic' || p.act === 'cheer' || dance ? 2.4 : p.recoil > .5 ? 1.7 : 1
    this.set('eyes', new THREE.Matrix4().multiplyMatrices(head, new THREE.Matrix4().makeScale(1, blink, 1).setPosition(0, 36.5, 27))); this.set('mouth', new THREE.Matrix4().multiplyMatrices(head, new THREE.Matrix4().makeScale(1, shout, 1).setPosition(0, 12.5, 28.6)))

    // Hands: on the weapon, or doing whatever the act says.
    const sy = hy + 60, ca = Math.cos(p.aim), sa = Math.sin(p.aim), grip: V = [hx + 14 + ca * (26 - p.recoil * 11), sy + sa * (28 - p.recoil * 9) - 6 * ca, 24]
    let a: V = [grip[0] + ca * 24, grip[1] + sa * 24 - 4, 10], c: V = [grip[0] - ca * 6, grip[1] - sa * 6 - 8, 34]
    const w = Math.sin(s) * 34 * run
    if (p.act === 'walk' || p.act === 'throw') { a = [18 + w, hy + 8 + Math.abs(w) * .3, -26]; c = [14 - w, hy + 8 + Math.abs(w) * .3, 34]; if (p.swing > 0) { const t = p.swing; c = t < .75 ? [-34, hy + 108 + t * 12, 42] : [66, hy + 70, 30] } }
    else if (p.act === 'broom') { const t = p.swing, up = t > 0 ? (t < .7 ? 1 : -1) : 0; a = [34, hy + 34 + up * 42, 4]; c = [8, hy + 14 + up * 62, 34] }
    else if (p.act === 'shield') { const push = p.swing > .7 ? 26 : p.swing > 0 ? -10 : 0; a = [44 + push, hy + 40, 0]; c = [40 + push, hy + 18, 30] }
    else if (dance) { const st = Math.floor(p.style * 3) % 3, q = Math.sin(beat); a = st === 0 ? [30, hy + 128 + q * 16, -34] : st === 1 ? [52, hy + 60 + q * 40, -20] : [30 + q * 26, hy + 96, -30]; c = st === 0 ? [-20, hy + 128 - q * 16, 44] : st === 1 ? [-46, hy + 60 - q * 40, 40] : [-14 + q * 26, hy + 34, 44] }
    else if (p.act === 'panic') { a = [30, hy + 132 + w * .3, -34]; c = [-10, hy + 132 - w * .3, 44] }
    else if (p.act === 'cheer') { const q = bop * 14; a = [34, hy + 118 + q, -36]; c = [-22, hy + 126 + q, 44] }
    else if (sit) { a = [-18, hy + 10, -16]; c = [-20, hy + 10, 18] }
    else if (p.act === 'down') { a = [30, 120, -40]; c = [-30, 110, 40] }
    if (p.act === 'gun' && p.swing > 0) c = p.swing > .5 ? [-20, hy + 116, 40] : [60, hy + 66, 34]
    for (const side of ['L', 'R'] as const) {
      const lead = side === 'L', from = new THREE.Vector3((lead ? 1 : -1) * SIZE.shoulderX * this.cast.broad, SIZE.shoulderY - 4, 0).applyMatrix4(chest).toArray() as V, arm = reach(from, lead ? a : c, SIZE.arm * ARM, SIZE.fore * ARM, [-.4, -1, lead ? -.4 : .6])
      this.limb(`arm${side}`, from, arm.joint, [.6, .2, .8], 1, ARM); this.limb(`fore${side}`, arm.joint, arm.end, [.35, .5, .8], 1.12, ARM)
      const hip: V = [hx + (lead ? 5 : -5), hy - 6, lead ? -15 : 15], f = foot(lead ? 0 : 1); f[1] += SIZE.ankle
      const leg = reach(hip, f, SIZE.thigh * LEG, SIZE.shin * LEG, [1, .1, lead ? .1 : .4]), toes = run * Math.max(0, Math.sin(s + (lead ? 0 : Math.PI))) * .7 + b.air * .5
      this.limb(`thigh${side}`, hip, leg.joint, [1, .2, .35], .96, LEG); this.limb(`shin${side}`, leg.joint, leg.end, [1, .2, .35], .96, LEG)
      this.set(`foot${side}`, new THREE.Matrix4().makeRotationZ(-toes).multiply(new THREE.Matrix4().makeRotationY(68 * RAD)).scale(new THREE.Vector3(1.05, 1, 1.05)).setPosition(...leg.end))
    }
    if (this.cast.tail !== 'none') {
      const cape = this.cast.tail === 'cape', size = SIZE.tail * .9; let from = new THREE.Vector3(0, cape ? 78 : 50, cape ? -25 : -30).applyMatrix4(cape ? chest : head).toArray() as V
      for (let i = 0; i < 3; i++) { const t = Math.max(-.4, Math.min(1.5, .22 + run * .75 + i * .06 - p.vy * .05 + Math.sin(p.time * 5 - i) * .07)), to: V = [from[0] - Math.sin(t) * size, from[1] - Math.cos(t) * size, from[2] - Math.sin(t) * 7]; this.limb(`tail${i as 0 | 1 | 2}`, from, to, [1, .01, .45], .9, .9); from = to }
    }
    this.skeleton.boneTexture!.needsUpdate = true
    this.toon.emissive.setScalar(p.flash > 0 ? .75 : 0)
    // Where the prop goes: the gun turns with the aim, the broom with the blow.
    const held = new THREE.Matrix4()
    if (p.act === 'broom') held.makeRotationZ(p.swing > .7 ? -1.5 : p.swing > 0 ? .75 : .1).setPosition((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, 24)
    else if (p.act === 'shield') held.makeRotationY(.5).setPosition(a[0] + 12, a[1] - 6, 14)
    else held.makeRotationZ(p.aim).setPosition(...grip)
    return held.premultiply(this.root)
  }
  dispose() { this.group.removeFromParent(); this.skeleton.dispose(); this.toon.dispose() }
}
export const crowdInk = (size: number) => { const m = inkMaterial(size); m.transparent = false; return m }
