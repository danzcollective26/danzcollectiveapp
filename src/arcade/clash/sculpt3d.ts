/**
 * TEKNO K.O. — sculpted bodies: one continuous skin with hands and a painted face, instead of
 * pieces. They are baked by scripts/tekno-sculpt and move with the same poses as the others.
 */
import * as THREE from 'three'
import type { FighterId } from './cast3d'
import type { Fighter } from './engine'
import { reach, type Rig, type RigName } from './rig3d.ts'

/** Who has a sculpted body; the rest keep the one of cast3d. */
export const SCULPTED: readonly FighterId[] = ['chicharro']
type V = [number, number, number]
type Side = 'L' | 'R'
type Joints = Record<Side, Record<'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle', V>> & { hips: V; chest: V; neck: V }
export interface Sculpt { geometry: THREE.BufferGeometry; face: THREE.Texture; bones: string[]; joints: Joints; scale: number; /** Triangles to draw with the hands closed and open. */ shut: readonly [number, number]; open: readonly [number, number] }
const SCALE: Partial<Record<FighterId, number>> = { chicharro: 1 }

const ready = new Map<FighterId, Sculpt>(), coming = new Map<FighterId, Promise<void>>()
/** Null until it has arrived: the plain body is used meanwhile. */
export const sculptOf = (id: FighterId): Sculpt | null => ready.get(id) ?? null
/** Fetches the bodies these fighters need. It never fails nor waits long: without them the plain bodies fight. */
export const loadSculpts = (ids: readonly FighterId[]): Promise<unknown> => Promise.race([new Promise(done => { setTimeout(done, 5000) }), Promise.all(ids.filter(id => SCULPTED.includes(id)).map(id => {
  const old = coming.get(id); if (old) return old
  const job = fetchSculpt(id).then(s => { ready.set(id, s) }).catch(() => { coming.delete(id) }); coming.set(id, job); return job
}))])

async function fetchSculpt(id: FighterId): Promise<Sculpt> {
  const at = `/arcade/tekno-ko/cuerpos/${id}`
  const [buffer, face] = await Promise.all([fetch(`${at}.bin`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() }), new THREE.TextureLoader().loadAsync(`${at}-caras.webp`)])
  face.colorSpace = THREE.NoColorSpace; face.anisotropy = 4
  return { ...readSculpt(buffer), face, scale: SCALE[id] ?? 1 }
}
/** The file: 1 KB of JSON, then positions, face coordinates, triangles, normals, colours, paint, bones and weights. */
export function readSculpt(buffer: ArrayBuffer) {
  const { count: n, index, fist, body, bones, joints } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 0, 1024))) as { count: number; index: number; fist: number; body: number; bones: string[]; joints: Joints }
  let at = 1024
  const cut = <T>(Kind: { new(b: ArrayBuffer, from: number, n: number): T; BYTES_PER_ELEMENT: number }, size: number) => { const a = new Kind(buffer, at, size); at += size * Kind.BYTES_PER_ELEMENT; return a }
  const position = Float32Array.from(cut(Int16Array, n * 3), v => v / 64), uv = cut(Uint16Array, n * 2), triangles = cut(Uint16Array, index), normal = Float32Array.from(cut(Int8Array, n * 3), v => v / 127)
  const srgb = cut(Uint8Array, n * 3), paint = cut(Uint8Array, n * 2), skinIndex = cut(Uint8Array, n * 4), skinWeight = cut(Uint8Array, n * 4)
  // The outline grows with this: thinner on fingers and faces.
  const thin = new Set(bones.flatMap((b, i) => /^(fist|open|head)/.test(b) ? [i] : [])), ink = Float32Array.from({ length: n }, (_, i) => thin.has(skinIndex[i * 4]) ? 0.45 : 0.68)
  const linear = Array.from({ length: 256 }, (_, v) => Math.round(new THREE.Color().setRGB(v / 255, 0, 0, THREE.SRGBColorSpace).r * 65535))
  const g = new THREE.BufferGeometry(), set = (name: string, a: THREE.TypedArray, size: number, normalized = false) => g.setAttribute(name, new THREE.BufferAttribute(a, size, normalized))
  set('position', position, 3); set('normal', normal, 3); set('uv', uv, 2, true); set('color', Uint16Array.from(srgb, v => linear[v]), 3, true); set('paint', paint, 2); set('ink', ink, 1); set('skinIndex', skinIndex, 4); set('skinWeight', skinWeight, 4, true)
  g.setIndex(new THREE.BufferAttribute(triangles, 1))
  return { geometry: g, bones, joints, shut: [0, body] as const, open: [fist, index - fist] as const }
}

/** The same arrays under another name, so each fighter on stage chooses which hands to draw. */
export const shareOf = (s: Sculpt) => { const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(s.geometry.attributes)) g.setAttribute(name, a); g.setIndex(s.geometry.index); return g }

/** Cells of the sheet of faces. */
const FACES = { calm: 0, blink: 1, effort: 2, shout: 3, hurt: 4, win: 5, dazed: 6, braced: 7 } as const
export function faceCell(f: Fighter, blink: boolean): number {
  switch (f.state) {
    case 'hitstun': case 'knockdown': return FACES.hurt
    case 'ko': case 'dizzy': return FACES.dazed
    case 'blockstun': return FACES.braced
    case 'win': return FACES.win
    case 'attack': return f.move === 'super' || f.move === 'special' || f.move === 'special2' ? FACES.shout : f.move === 'jab' ? FACES.braced : FACES.effort
  }
  return blink ? FACES.blink : FACES.calm
}

/** Light of a drawing: two clean steps, darker inside the folds, warm shadows on the skin and a shine on leather and hair. */
export function sculptMaterial(face: THREE.Texture, shared: { uLeft: { value: THREE.Color }; uRight: { value: THREE.Color }; uAdd: { value: THREE.Color }; uCell: { value: THREE.Vector2 } }) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, fog: false })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, { uFace: { value: face } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 paint; varying vec2 vPaint; varying vec2 vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = vec2(paint.x / 255., paint.y); vFace = uv;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLeft, uRight, uAdd; uniform vec2 uCell; uniform sampler2D uFace; varying vec2 vPaint, vFace;')
      .replace('#include <opaque_fragment>', `
vec3 base = pow(vColor.rgb, vec3(1. / 2.2)), n = normalize(normal), sun = directionalLights[0].direction;
bool cloth = vPaint.y < .5, skin = vPaint.y > .5 && vPaint.y < 1.5, hair = vPaint.y > 1.5 && vPaint.y < 2.5;
if (vFace.y > 0.) { vec4 drawn = texture2D(uFace, (uCell + clamp(vFace, .01, .99)) * vec2(.25, .5)); base = mix(base, drawn.rgb, drawn.a); }
float lit = (dot(n, sun) * .5 + .5) * mix(.58, 1.06, vPaint.x), soft = fwidth(lit) * .8 + .004;
float day = smoothstep(.52 - soft, .52 + soft, lit), deep = 1. - smoothstep(.3 - soft, .3 + soft, lit), high = smoothstep(.86 - soft, .86 + soft, lit);
vec3 dusk = skin ? vec3(.86, .6, .56) : vec3(.6, .53, .72);
vec3 tone = base * mix(dusk, vec3(1.), day) * mix(vec3(1.), vec3(.74, .68, .8), deep) * (1. + high * (skin ? .05 : .09));
// Shine: a clean spot on leather and metal, a band on the hair.
float shine = pow(max(dot(n, normalize(sun + vec3(0., 0., 1.))), 0.), hair ? 14. : 46.);
if (!cloth && !skin) tone += (hair ? .1 : .3) * smoothstep(.5, .56, shine);
float edge = smoothstep(.56, .66, 1. - abs(n.z));
tone += (uLeft * smoothstep(.3, .5, -n.x) + uRight * smoothstep(.3, .5, n.x)) * edge * .42 * mix(.4, 1., vPaint.x);
outgoingLight = pow(tone, vec3(2.2)) + uAdd;
#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'tekno-sculpt'
  return m
}

const RAD = Math.PI / 180, v = () => new THREE.Vector3(), q = () => new THREE.Quaternion()
const ax = v(), ay = v(), az = v(), m4 = new THREE.Matrix4(), moved = v(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1)
/** Turn of a limb from `a` to `b` that bends around `h`. */
const turned = (a: V, b: V, h: THREE.Vector3, out: THREE.Quaternion) => {
  ay.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize(); az.crossVectors(h, ay).normalize(); ax.crossVectors(ay, az)
  return out.setFromRotationMatrix(m4.makeBasis(ax, ay, az))
}
const bend = (a: V, b: V, c: V, way: number, out: THREE.Vector3) => out.set(c[0] - b[0], c[1] - b[1], c[2] - b[2]).cross(moved.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])).multiplyScalar(way).normalize()

/** Writes the bones of a sculpted body for a pose. Joints share the turn of both sides, so elbows and shoulders do not pinch. */
export class SculptPose {
  private index: Record<string, number>
  private rest: Record<Side, { arm: THREE.Quaternion; fore: THREE.Quaternion; thigh: THREE.Quaternion; shin: THREE.Quaternion }>
  private hips = q(); private chest = q(); private head = q(); private a = q(); private b = q(); private half = q(); private h = v()
  /** Hands open in this pose. */
  open = false
  /** Roll of each hand, eased. */
  private roll = { L: 0, R: 0 }
  private sculpt: Sculpt
  private put: (bone: number, m: THREE.Matrix4) => void
  constructor(sculpt: Sculpt, put: (bone: number, m: THREE.Matrix4) => void) {
    this.sculpt = sculpt; this.put = put
    this.index = Object.fromEntries(sculpt.bones.map((b, i) => [b, i]))
    const of = (s: Side) => {
      const j = sculpt.joints[s], elbow = bend(j.shoulder, j.elbow, j.wrist, 1, v()), knee = bend(j.hip, j.knee, j.ankle, -1, v())
      return { arm: turned(j.shoulder, j.elbow, elbow, q()).invert(), fore: turned(j.elbow, j.wrist, elbow, q()).invert(), thigh: turned(j.hip, j.knee, knee, q()).invert(), shin: turned(j.knee, j.ankle, knee, q()).invert() }
    }
    this.rest = { L: of('L'), R: of('R') }
  }
  private matrix = new THREE.Matrix4(); private one = new THREE.Vector3(1, 1, 1); private at = v(); private tiny = new THREE.Vector3(0.001, 0.001, 0.001)
  /** The bone turns by `turn` around `from`, which ends up at `to`. */
  private set(bone: string, turn: THREE.Quaternion, from: V, to: V, shown = true) {
    const size = shown ? this.one : this.tiny
    this.at.set(...from).multiply(size).applyQuaternion(turn); this.at.set(to[0] - this.at.x, to[1] - this.at.y, to[2] - this.at.z)
    this.put(this.index[bone], this.matrix.compose(this.at, turn, size))
  }
  private carried(turn: THREE.Quaternion, from: V, to: V, p: V): V { moved.set(p[0] - from[0], p[1] - from[1], p[2] - from[2]).applyQuaternion(turn); return [to[0] + moved.x, to[1] + moved.y, to[2] + moved.z] }

  write(r: Rig, f: Fighter, name: RigName, k: number) {
    const { joints: j } = this.sculpt, { hips, chest, head, a, b, half, h } = this, lean = -r.lean * RAD, turn = q()
    hips.setFromAxisAngle(Z, lean * 0.3).multiply(turn.setFromAxisAngle(Y, (r.yaw * 0.62 + 26) * RAD))
    chest.setFromAxisAngle(Z, lean).multiply(turn.setFromAxisAngle(Y, r.yaw * RAD))
    head.setFromAxisAngle(Z, lean * 0.45).multiply(turn.setFromAxisAngle(Y, r.look * RAD)).multiply(turn.setFromAxisAngle(X, r.nod * RAD))
    const hipsAt: V = [r.hx, r.hy, 0], chestAt: V = [r.hx, r.hy + 8, 0], belly: V = [0, 172, 0]
    this.set('hips', hips, j.hips, hipsAt); this.set('chest', chest, j.chest, chestAt)
    const low = this.carried(hips, j.hips, hipsAt, belly), up = this.carried(chest, j.chest, chestAt, belly)
    this.set('waist', half.slerpQuaternions(hips, chest, 0.5), belly, [(low[0] + up[0]) / 2, (low[1] + up[1]) / 2, (low[2] + up[2]) / 2])
    const neck = this.carried(chest, j.chest, chestAt, j.neck); this.set('head', head, j.neck, neck); this.set('neck', half.slerpQuaternions(chest, head, 0.5), j.neck, neck)

    const open = name === 'grab' || name === 'cast' || name === 'fly' || name === 'lie' || name === 'limp' || name === 'held' || name === 'lift' || name === 'hurl' || name === 'elbow' || name === 'knee'
    this.open = open
    const punch = f.state === 'attack' && !open
    for (const side of ['L', 'R'] as const) {
      const lead = side === 'L', s = j[side], rest = this.rest[side], hand: V = lead ? [r.px, r.py, r.pz] : [r.qx, r.qy, r.qz]
      // The shoulder goes after the hand: up with a raised arm, forward with a blow.
      const shoulder = this.carried(chest, j.chest, chestAt, s.shoulder), far = Math.hypot(hand[0] - shoulder[0], hand[1] - shoulder[1], hand[2] - shoulder[2]) || 1, give = Math.max(0, Math.min(1, (far - 55) / 40)) * 9
      for (const i of [0, 1, 2] as const) shoulder[i] += (hand[i] - shoulder[i]) / far * give
      const arm = reach(shoulder, hand, 47, 45, [-0.35, -1, lead ? -0.35 : 0.5])
      bend(shoulder, arm.joint, arm.end, 1, h)
      turned(shoulder, arm.joint, h, a).multiply(rest.arm); turned(arm.joint, arm.end, h, b).multiply(rest.fore)
      this.set(`arm${side}`, a, s.shoulder, shoulder); this.set(`clav${side}`, half.slerpQuaternions(chest, a, 0.5), s.shoulder, shoulder)
      this.set(`fore${side}`, b, s.elbow, arm.joint); this.set(`elbow${side}`, half.slerpQuaternions(a, b, 0.5), s.elbow, arm.joint)
      // A straight arm lands with the knuckles up; the guard keeps the thumbs up.
      const straight = Math.max(0, Math.min(1, (far - 62) / 26)), goal = (lead ? 1 : -1) * (open ? 0.5 : punch ? 1.25 * straight : 0.25)
      this.roll[side] += (goal - this.roll[side]) * Math.min(1, 0.5 * k)
      ay.set(arm.end[0] - arm.joint[0], arm.end[1] - arm.joint[1], arm.end[2] - arm.joint[2]).normalize()
      b.premultiply(turn.setFromAxisAngle(ay, this.roll[side]))
      this.set(`fist${side}`, b, s.wrist, arm.end, !open); this.set(`open${side}`, b, s.wrist, arm.end, open)

      const hip = this.carried(hips, j.hips, hipsAt, s.hip), foot: V = lead ? [r.ax, r.ay + 13, r.az] : [r.bx, r.by + 13, r.bz], toes = lead ? r.at : r.bt
      if (toes > 0) foot[1] += toes * 0.3
      const leg = reach(hip, foot, 72, 70, lead ? [1, 0.1, 0.25] : [0.8, 0.1, 0.7]); bend(hip, leg.joint, leg.end, -1, h)
      turned(hip, leg.joint, h, a).multiply(rest.thigh); turned(leg.joint, leg.end, h, b).multiply(rest.shin)
      this.set(`thigh${side}`, a, s.hip, hip); this.set(`glute${side}`, half.slerpQuaternions(hips, a, 0.5), s.hip, hip)
      this.set(`shin${side}`, b, s.knee, leg.joint); this.set(`knee${side}`, half.slerpQuaternions(a, b, 0.5), s.knee, leg.joint)
      this.set(`foot${side}`, a.setFromAxisAngle(Z, -toes * RAD).multiply(turn.setFromAxisAngle(Y, (lead ? 66 : 44) * RAD)), s.ankle, leg.end)
    }
  }
}
