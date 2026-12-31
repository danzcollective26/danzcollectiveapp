/** TEKNO K.O. — one 3D fighter on stage: skinned body, ink, player outline, reflection and afterimages. */
import * as THREE from 'three'
import { BONES, SIZE, castOf, type Bone, type Cast, type FighterId } from './cast3d'
import type { Fighter } from './engine'
import { sceneKey, type Scene } from './acts3d'
import type { Motion } from './motion'
import { DYES, type Wear } from './club'
import { FACE, STYLE, WIN2, type Memory, type Rig, Steps, GRAB, GRABS, blend, caught, copyRig, faceOf, grabbing, hurtOf, reach, react, rigFor, rigName, settle, speed } from './rig3d'
import { SculptPose, faceCell, SUIT, sculptMaterial, sculptOf, shareOf, type Sculpt } from './sculpt3d'
import { RIM, hex } from './show'

type V = [number, number, number]
/** Heads are drawn a little big so the face reads on a phone, but not a mask. */
const SKULL = 0.86
const RAD = Math.PI / 180, INDEX = Object.fromEntries(BONES.map((b, i) => [b, i])) as Record<Bone, number>
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), local = new THREE.Matrix4(), scaled = new THREE.Matrix4(), IDENTITY = new THREE.Matrix4()

/** Never culled, so nobody has to measure the body in the middle of a fight. */
const EVERYWHERE = new THREE.Sphere(new THREE.Vector3(), 1e4)

/** No graphics card: every pixel is painted by the processor. */
export const softwareGl = (r: THREE.WebGLRenderer) => {
  const gl = r.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  // window.tekno3dFull keeps the full look for screenshots.
  return /swiftshader|llvmpipe|software|basic render/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '')) && !('tekno3dFull' in window)
}
/** Four flat steps of light. */
export const toonSteps = () => { const t = new THREE.DataTexture(new Uint8Array([120, 176, 226, 255]), 4, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t }

/** Skeleton whose matrices are written by hand each frame. */
const freeSkeleton = (bones: number) => { const s = new THREE.Skeleton(Array.from({ length: bones }, () => new THREE.Bone())); s.update = () => {}; s.computeBoneTexture(); return s }
/** The fighters always draw over the place, but hide each other and themselves by depth. */
export const slice = (mesh: THREE.Mesh, near: number, far: number) => {
  mesh.onBeforeRender = r => r.getContext().depthRange(near, far)
  mesh.onAfterRender = r => r.getContext().depthRange(0, 1)
}
/** Grows the body along its normals, for outlines. */
const swell = (material: THREE.Material, size: number, everything: boolean) => {
  material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ink;').replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${size.toFixed(2)}${everything ? '' : ' * ink'};`) }
  material.customProgramCacheKey = () => `tekno-swell-${size}-${everything}`
}

/** Black line around a body; its geometry carries `ink`. */
export const inkMaterial = (size: number) => { const m = new THREE.MeshBasicMaterial({ color: 0x100b16, side: THREE.BackSide, transparent: true, fog: false }); swell(m, size, false); return m }

export interface FigureLight { left: number; right: number; steps: THREE.Texture }
export class Figure {
  private group = new THREE.Group()
  private cast: Cast | null = null
  /** A sculpted body, when this fighter has one and it has arrived. */
  private sculpt: Sculpt | null
  private body: SculptPose | null = null
  /** What outlines, shadow, reflection and afterimages draw. */
  private shape: THREE.BufferGeometry
  private cell = { value: new THREE.Vector2() }
  private size: { scale: number; broad: number }
  private bones: number
  private skeleton: THREE.Skeleton
  private still: { skeleton: THREE.Skeleton; mesh: THREE.SkinnedMesh; material: THREE.MeshBasicMaterial }[] = []
  private meshes: THREE.SkinnedMesh[] = []
  private trash: { dispose(): void }[] = []
  private base: Rig
  private face = { ...FACE.calm }
  private tail = [0, 0, 0]
  private lastX = 0
  private trail: Float32Array[] = []
  private memory: Memory = { hurt: 'light', down: 0 }
  private combo = 0
  private steps = new Steps()
  /** Held by the rival: how far the hands have taken the body from its place. */
  private held = { x: 0, y: 0 }
  private root = new THREE.Matrix4()
  private left = { value: new THREE.Color() }
  private right = { value: new THREE.Color() }
  private floor = { value: new THREE.Color(0) }
  private add = { value: new THREE.Color(0) }
  constructor(scene: THREE.Object3D, id: FighterId, player: 0 | 1, light: FigureLight, color: number, shadow: boolean, /** Without a graphics card: the body made of pieces, ten times lighter. */ lite = false, /** Colour and pose earned on the club card. */ wear: Wear | null = null) {
    const sculpt = this.sculpt = lite ? null : sculptOf(id), cast = this.cast = sculpt ? null : castOf(id), geometry = sculpt ? shareOf(sculpt) : cast!.geometry; this.base = copyRig(STYLE[id].guard)
    this.size = sculpt ? { scale: sculpt.scale, broad: 1 } : cast!; this.bones = sculpt?.bones.length ?? BONES.length; this.skeleton = freeSkeleton(this.bones)
    if (sculpt) this.body = new SculptPose(sculpt, (bone, matrix) => { scaled.multiplyMatrices(this.root, matrix).toArray(this.skeleton.boneMatrices!, bone * 16) })
    const keep = <T extends { dispose(): void }>(o: T) => { this.trash.push(o); return o }
    if (wear?.pose) this.memory.win = WIN2[id]
    const tint = wear && DYES[wear.dye].color, rgb = tint ? hex(tint) : 0, dye = { value: new THREE.Vector4((rgb >> 16) / 255, (rgb >> 8 & 255) / 255, (rgb & 255) / 255, tint ? 0.86 : 0) }
    keep(geometry); keep(this.skeleton); const shape = this.shape = sculpt ? keep(shareOf(sculpt)) : geometry; if (sculpt) keep(sculpt.face)
    const { left, right } = this; left.value.set(light.left); right.value.set(light.right)
    const suit = SUIT[id], raw = (n: number) => { const c = new THREE.Color(); return c.setRGB((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255) }
    const plain = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: light.steps, transparent: true, fog: false })
    plain.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHead;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHead = step(1.5, skinIndex.x) * step(skinIndex.x, 6.5);')
      Object.assign(s.uniforms, { uLeft: left, uRight: right, uAdd: this.add, uDye: dye })
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLeft; uniform vec3 uRight; uniform vec3 uAdd; uniform vec4 uDye; varying float vHead;')
        // This body does not say what is cloth: the head, and what has the warm colours of skin and wood, are left alone.
        .replace('#include <color_fragment>', `#include <color_fragment>
if (uDye.a > 0.) { vec3 own = pow(diffuseColor.rgb, vec3(1. / 2.2)); float warm = step(own.g, own.r) * step(own.b, own.g) * step(.14, own.r - own.b) * step(own.r - own.b, .56) * step(.3, own.r);
  diffuseColor.rgb = mix(diffuseColor.rgb, pow(uDye.rgb * (.3 + dot(own, vec3(.3, .59, .11)) * 1.1), vec3(2.2)), uDye.a * (1. - warm) * (1. - vHead)); }`)
        .replace('#include <opaque_fragment>', `float edge = smoothstep(.45, .62, 1. - abs(normal.z));
outgoingLight += (uLeft * smoothstep(.35, .6, -normal.x) + uRight * smoothstep(.35, .6, normal.x)) * edge * .36 + uAdd;
#include <opaque_fragment>`)
    }
    plain.customProgramCacheKey = () => 'tekno-figure'
    const toon = keep(sculpt ? sculptMaterial(sculpt.face, { uLeft: left, uRight: right, uAdd: this.add, uCell: this.cell, uDye: dye, uFloor: this.floor, uSuit: { value: suit ? 1 : 0 }, uTop: { value: raw(suit?.[0] ?? 0) }, uLegs: { value: raw(suit?.[1] ?? 0) } }) : plain)
    const ink = keep(inkMaterial(2.1))
    const rim = keep(new THREE.MeshBasicMaterial({ color: RIM[player], side: THREE.BackSide, transparent: true, depthWrite: false, fog: false })); swell(rim, 5.2, true)
    for (const material of [rim, ink, toon]) {
      const m = new THREE.SkinnedMesh(material === toon ? geometry : shape, material); m.bind(this.skeleton, IDENTITY); m.frustumCulled = false; m.boundingSphere = EVERYWHERE; slice(m, 0, 0.1); this.group.add(m); this.meshes.push(m)
    }
    this.meshes[1].castShadow = shadow
    // Reflection on the floor first, then two afterimages; the stencil paints each pixel of those once.
    for (let i = 0; i < 3; i++) {
      const material = keep(new THREE.MeshBasicMaterial(i ? { color, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, stencilWrite: true, stencilRef: 1 + player * 2 + i, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp } : { vertexColors: true, transparent: true, opacity: 0.2, fog: false, side: THREE.DoubleSide, forceSinglePass: true }))
      const skeleton = keep(freeSkeleton(this.bones)), mesh = new THREE.SkinnedMesh(shape, material); mesh.bind(skeleton, IDENTITY); mesh.frustumCulled = false; mesh.boundingSphere = EVERYWHERE; slice(mesh, i ? 0.1 : 0.2, i ? 0.2 : 0.3); mesh.visible = !i; this.group.add(mesh); this.still.push({ skeleton, mesh, material })
    }
    scene.add(this.group)
  }
  /** For a device that struggles: no reflection and no afterimages. */
  plain = false
  /** The rival: grabs, falls and hits taken depend on what they are doing. */
  foe: Fighter | null = null
  /** Lost on time: still standing, but it is over. */
  beaten = false
  /** What the rear hand holds is flying around the stage. */
  bare = false
  /** The light of the place on the body: from each side, and from the floor. */
  lit(left: THREE.Color, right: THREE.Color, floor: THREE.Color) { this.left.value.copy(left); this.right.value.copy(right); this.floor.value.copy(floor) }
  /** The moment before the bell, and how far it is: set by whoever runs the show. */
  scene: { name: Scene; time: number } | null = null
  private won = 0
  /** Colour poured over the whole body this frame. */
  get glow() { return this.add.value }

  private set(bone: Bone, matrix: THREE.Matrix4) { scaled.multiplyMatrices(this.root, matrix).toArray(this.skeleton.boneMatrices!, INDEX[bone] * 16) }
  /** Bone hanging from `from` to `to`, its front turned towards `front`. */
  private limb(bone: Bone, from: V, to: V, front: V, size = 1) {
    v2.set(from[0] - to[0], from[1] - to[1], from[2] - to[2]).normalize()
    v3.set(...front).addScaledVector(v2, -v2.dot(v1.set(...front))).normalize(); v1.crossVectors(v2, v3)
    this.set(bone, local.makeBasis(v1, v2, v3).scale(v1.set(size, size, size)).setPosition(from[0], from[1], from[2]))
  }

  /** `k` is how many 60 Hz frames have passed; 0 while the fight is frozen. `gap` is the distance to the rival. */
  pose(f: Fighter, raw: Motion, x: number, y: number, k: number, order: number, fast: boolean, reduced: boolean, time: number, gap = Infinity) {
    const hurting = f.state === 'hitstun' || f.state === 'ko', { memory, foe, held } = this
    if (hurting && f.combo !== this.combo) memory.hurt = hurtOf(f, foe)
    this.combo = f.combo
    const dead = f.state === 'ko' || f.state === 'knockdown'; memory.down = dead && f.y <= 0 ? memory.down + k : 0
    memory.threw = Boolean(foe && foe.y > 0 && (grabbing(f) || memory.threw && f.state === 'idle'))
    memory.beaten = this.beaten
    const m = react(f, raw, foe, memory)
    // Walking in, winning and losing on time are acted; the card's own pose, when it was earned, goes first.
    this.won = f.state === 'win' ? this.won + k : 0
    const standing = f.y <= 0 && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch')
    const act = f.state === 'win' && f.y <= 0 ? memory.win && this.won >= 8 ? null : sceneKey(f.def, 'win', this.won, reduced) : standing && this.beaten ? sceneKey(f.def, 'lose', 0) : standing && this.scene ? sceneKey(f.def, this.scene.name, this.scene.time, reduced) : null
    const target = act?.rig ?? rigFor(f, m, foe, memory)
    // Whoever is grabbed hangs from the hands, at arm's length, and goes back to their own flight when let go.
    const hung = Boolean(foe && hurting && caught(foe))
    if (foe && hung) { const t = 1 - 0.74 ** k, [ahead, high] = GRAB[GRABS[foe.def]].at; held.x += ((foe.x + foe.facing * ahead - f.x) - held.x) * t; held.y += (Math.max(0, high - f.y) - held.y) * t }
    // The last blow of a DROP carries the body clear of whoever gave it.
    else if (hurting && f.y > 0 && memory.hurt === 'blast' && gap < 260) { const t = 1 - 0.7 ** k; held.x += (-f.facing * Math.min(96, 260 - gap) - held.x) * t; held.y *= 0.86 ** k }
    else { const t = (hurting && f.y > 0 ? 0.76 : 0.86) ** k; held.x *= t; held.y *= t }
    x += held.x; y += held.y
    blend(this.base, target, k ? 1 - (1 - speed(f)) ** k : 0)
    const r = settle(this.base, m, f), { scale, broad } = this.size
    // Fists and feet stop on the rival's body instead of going through it.
    if (f.state === 'attack' && gap < 400) { const skin = gap / scale - 24; r.px = Math.min(r.px, Math.max(52, skin)); r.qx = Math.min(r.qx, Math.max(52, skin)); if (r.ax > 100) r.ax = Math.max(66, Math.min(r.ax, skin + 12)) }
    const rooted = f.y <= 0 && (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'blockstun')
    if (rooted && !reduced) {
      const own = f.state === 'walk' ? this.base : r, from = x + m.dx * 1.2 * f.facing, to = f.facing * scale
      const { at, up } = this.steps.move([from + own.ax * to, from + own.bx * to], f.state === 'walk' ? f.vx : 0, k), high = 15 * STYLE[f.def].lift
      r.ax = (at[0] - from) / to; r.bx = (at[1] - from) / to; r.ay = this.base.ay + up[0] * high - m.dy * 1.2 / scale; r.by = this.base.by + up[1] * high - m.dy * 1.2 / scale
    } else this.steps.release()
    // Whole body: falls turn around the hips and end lying on the floor.
    const turn = -m.rot * RAD, lie = Math.abs(Math.sin(turn)) * (hurting && f.y > 0 && memory.hurt === 'thrown' ? Math.max(0, 1 - f.y / 45) : 1), pivot = r.hy * (1 - lie * 0.8)
    // Knocked off their feet next to the rival: the legs go back too, not through them.
    if (gap < 230 && f.state !== 'attack' && !hung) x -= f.facing * (230 - gap) * 0.62 * lie
    this.root.makeScale(f.facing * scale, scale, scale).setPosition(x + m.dx * 1.2 * f.facing, y + m.dy * 1.2, 0)
    if (m.rot) this.root.multiply(local.makeTranslation(0, pivot, 0)).multiply(local.makeRotationZ(turn)).multiply(local.makeTranslation(0, -r.hy, 0))
    for (const mesh of [...this.meshes, ...this.still.map(s => s.mesh)]) mesh.scale.x = f.facing

    const slung = f.state === 'attack' && f.move === 'throw' || Boolean(memory.threw)
    if (this.body) {
      const cell = faceCell(f, !reduced && time % 190 < 6, { down: memory.down, held: hung, act: act?.face }); this.cell.value.set(cell % 4, 2 - Math.floor(cell / 4))
      this.body.act = act; this.body.bare = this.bare; this.body.slung = slung
      this.body.write(r, f, rigName(f, m, memory), k, { ahead: k ? (x - this.lastX) / k * f.facing : 0, up: f.vy, time, still: reduced, lying: dead && m.rot < -60 }); if (k) this.lastX = x
      const { sculpt } = this, hands = this.body.open ? 'open' : 'shut'; this.meshes[2].geometry.setDrawRange(...sculpt![hands]); this.shape.setDrawRange(...sculpt!.far[hands])
      this.finish(k, order, fast); return
    }
    const lean = -r.lean * RAD, chest = new THREE.Matrix4().makeRotationZ(lean).multiply(local.makeRotationY(r.yaw * RAD)).setPosition(r.hx, r.hy + 8, 0)
    this.set('chest', chest)
    this.set('hips', new THREE.Matrix4().makeRotationZ(lean * 0.3).multiply(local.makeRotationY((r.yaw * 0.7 + 10) * RAD)).setPosition(r.hx, r.hy, 0))
    const neck = v1.set(0, SIZE.neck, 0).applyMatrix4(chest), head = new THREE.Matrix4().makeRotationZ(lean * 0.45).multiply(local.makeRotationY(r.look * RAD)).multiply(local.makeRotationX(r.nod * RAD)).scale(v2.setScalar(SKULL)).setPosition(neck)
    this.set('head', head)
    // Four faces, one flowing into the next; only the blink is instant.
    const goal = FACE[faceOf(f)], ease = k ? 1 - 0.55 ** k : 0
    for (const key of ['eyes', 'mouth', 'wide', 'brow', 'tilt'] as const) this.face[key] += (goal[key] - this.face[key]) * ease
    const { eyes, mouth, wide, brow, tilt } = this.face, blink = !reduced && time % 190 < 6 ? 0.12 : 1
    this.set('eyes', new THREE.Matrix4().multiplyMatrices(head, local.makeScale(1, eyes * blink, 1).setPosition(0, 36.5, 27)))
    this.set('mouth', new THREE.Matrix4().multiplyMatrices(head, local.makeScale(wide, mouth, 1).setPosition(0, 12.5, 28.6)))
    for (const side of [-1, 1]) this.set(side < 0 ? 'browL' : 'browR', new THREE.Matrix4().multiplyMatrices(head, local.makeRotationZ(side * tilt).setPosition(side * 13, 47.5 + brow, 27.5)))

    const fists = f.state === 'attack' && ['jab', 'cross', 'upper'].includes(m.pose)
    for (const side of ['L', 'R'] as const) {
      const lead = side === 'L', shoulder = v1.set((lead ? 1 : -1) * SIZE.shoulderX * broad, SIZE.shoulderY, 0).applyMatrix4(chest).toArray() as V
      const hand: V = lead ? [r.px, r.py, r.pz] : [r.qx, r.qy, r.qz], arm = reach(shoulder, hand, SIZE.arm, SIZE.fore, [-0.35, -1, lead ? -0.35 : 0.5])
      this.limb(`arm${side}`, shoulder, arm.joint, [0.6, 0.2, 0.8])
      // The striking fist swells a little, like a drawn smear.
      this.limb(`fore${side}`, arm.joint, arm.end, [0.35, 0.5, 0.8], fists && (m.pose === 'jab') === lead ? 1.16 : 1)
      if (!lead) {
        // An axe rests over the shoulder and points ahead when it falls.
        const swing = f.state === 'attack' && !this.bare, reach = SIZE.fore + 6, l = SIZE.fore
        v2.set(...(swing ? [0.92, 0.34, 0.12] : [-0.5, 0.82, 0.3]) as V).normalize(); v1.set(...(swing ? [-0.2, 1, 0] : [1, 0.5, 0]) as V)
        v3.crossVectors(v1, v2).normalize(); v1.crossVectors(v2, v3)
        const at = (i: number) => arm.joint[i] + (arm.end[i] - arm.joint[i]) * reach / l
        this.set('item', local.makeBasis(v3, v1, v2).scale(v1.setScalar(this.bare || slung ? 0.001 : 1)).setPosition(at(0), at(1), at(2)))
      }
      const hip: V = [r.hx + (lead ? 6 : -6), r.hy - 6, lead ? -SIZE.hip : SIZE.hip], foot: V = lead ? [r.ax, r.ay + SIZE.ankle, r.az] : [r.bx, r.by + SIZE.ankle, r.bz], toes = lead ? r.at : r.bt
      if (toes > 0) foot[1] += toes * 0.3
      const leg = reach(hip, foot, SIZE.thigh, SIZE.shin, [1, 0.1, lead ? 0.1 : 0.45])
      this.limb(`thigh${side}`, hip, leg.joint, [1, 0.2, 0.35]); this.limb(`shin${side}`, leg.joint, leg.end, [1, 0.2, 0.35])
      this.set(`foot${side}`, new THREE.Matrix4().makeRotationZ(-toes * RAD).multiply(local.makeRotationY((lead ? 66 : 48) * RAD)).setPosition(...leg.end))
    }

    // Cloth and hair hang by weight and drag behind the movement.
    if (this.cast && this.cast.tail !== 'none') {
      const speedX = k ? (x - this.lastX) / k * f.facing : 0, cape = this.cast.tail === 'cape', back = v1.set(0, 0, -1).transformDirection(cape ? chest : head).toArray() as V
      let from = v1.set(0, cape ? 78 : 50, cape ? -25 : -30).applyMatrix4(cape ? chest : head).toArray() as V
      for (let i = 0; i < 3; i++) {
        const wind = reduced ? 0 : Math.sin(time / 13 - i * 0.9) * 0.07 * (i + 1), want = Math.max(-0.5, Math.min(1.5, 0.2 + i * 0.07 + speedX * 0.075 * (1 + i * 0.35) + f.vy * -0.03)) + wind
        this.tail[i] += (want - this.tail[i]) * Math.min(1, k * (0.2 - i * 0.04))
        const a = dead && m.rot < -60 ? 0.05 : this.tail[i], out: V = [back[0] * 0.75 - 0.35, 0, back[2] * 0.75], size = Math.hypot(...out) || 1
        const to: V = [from[0] + out[0] / size * Math.sin(a) * SIZE.tail, from[1] - Math.cos(a) * SIZE.tail, from[2] + out[2] / size * Math.sin(a) * SIZE.tail]
        this.limb(`tail${i as 0 | 1 | 2}`, from, to, [-back[0], 0.01, -back[2]]); from = to
      }
    }
    if (k) this.lastX = x
    this.finish(k, order, fast)
  }
  /** Reflection and afterimages follow the bones just written. */
  private finish(k: number, order: number, fast: boolean) {
    this.skeleton.boneTexture!.needsUpdate = true

    const now = this.skeleton.boneMatrices!
    this.meshes.forEach((mesh, i) => { mesh.renderOrder = order + (i - 2) * 0.1 })
    if (k) { this.trail.push(Float32Array.from(now)); if (this.trail.length > 7) this.trail.shift() }
    this.still.forEach((s, i) => {
      const old = i ? this.trail[(i - 1) * 3] : null; s.mesh.visible = this.plain ? false : i ? fast && this.trail.length > 6 && Boolean(old) : true
      if (!s.mesh.visible) return
      s.mesh.renderOrder = i ? order - 1 : 3; if (i) s.material.opacity = 0.1 + i * 0.1
      if (i) s.skeleton.boneMatrices!.set(old!)
      else for (let b = 0; b < this.bones; b++) { local.fromArray(now, b * 16); scaled.makeScale(1, -0.6, 1).setPosition(0, -3, 0).multiply(local).toArray(s.skeleton.boneMatrices!, b * 16) }
      s.skeleton.boneTexture!.needsUpdate = true
    })
  }
  dispose() { this.group.removeFromParent(); for (const t of this.trash) t.dispose() }
}
