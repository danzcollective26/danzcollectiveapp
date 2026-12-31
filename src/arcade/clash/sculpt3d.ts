/**
 * TEKNO K.O. — sculpted bodies: one continuous skin with hands and a painted face, instead of
 * pieces. They are baked by scripts/tekno-sculpt and move with the same poses as the others.
 */
import * as THREE from 'three'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'
import type { FighterId } from './cast3d'
import type { ActFace, Key } from './acts3d.ts'
import { defOf, type Fighter } from './engine.ts'
import { dropTime, reach, type Rig, type RigName } from './rig3d.ts'

/** Who has a sculpted body; the rest keep the one of cast3d. */
export const SCULPTED: readonly FighterId[] = ['chicharro', 'juanfranela', 'jokannon', 'luismisil', 'mesm', 'roncero', 'cosanostra', 'leonidas', 'bauldozer', 'tomyhawk', 'monolito', 'alpixel']
type V = [number, number, number]
type Side = 'L' | 'R'
type Joints = Record<Side, Record<'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle', V>> & { hips: V; chest: V; neck: V; item: V; /** Where hanging cloth or hair bends. */ tail?: [V, V, V] }
export interface Sculpt { geometry: THREE.BufferGeometry; face: THREE.Texture; bones: string[]; joints: Joints; scale: number; /** Triangles to draw with the hands closed and open. */ shut: readonly [number, number]; open: readonly [number, number]; /** The same two in the far body: only the shape, for outlines, shadows and reflections. */ far: { shut: readonly [number, number]; open: readonly [number, number] } }
const SCALE: Record<FighterId, number> = { juanfranela: 1.03, chicharro: 1, jokannon: 0.98, luismisil: 0.97, mesm: 0.95, roncero: 1.07, cosanostra: 1.01, leonidas: 1.03, bauldozer: 1.02, tomyhawk: 0.94, monolito: 1.12, alpixel: 1.04 }

const ready = new Map<FighterId, Sculpt>(), coming = new Map<FighterId, Promise<void>>()
/** Null until it has arrived: the plain body is used meanwhile. */
export const sculptOf = (id: FighterId): Sculpt | null => ready.get(id) ?? null
/** The crowd of the stages, so it is already there when the fight starts. */
const picture = (name: string) => { const i = new Image(); i.src = `/arcade/tekno-ko/${name}.webp`; return i.decode().catch(() => {}) }
/** Fetches the bodies these fighters need, and says how much is there, from 0 to 1. It never fails nor waits for ever: without them the plain bodies fight. */
export const loadSculpts = (ids: readonly FighterId[], seen: (share: number) => void = () => {}): Promise<unknown> => Promise.race([new Promise(done => { setTimeout(done, 15000) }), whole(seen, [...['publico', 'dj'].map(picture), ...ids.filter(id => SCULPTED.includes(id)).map(id => {
  const old = coming.get(id); if (old) { coming.delete(id); coming.set(id, old); return old }
  const job = fetchSculpt(id).then(s => { ready.set(id, s) }).catch(() => { coming.delete(id) }); coming.set(id, job)
  // Six bodies at hand are enough; whoever is on stage keeps theirs.
  for (const far of coming.keys()) { if (coming.size <= 6) break; if (!ids.includes(far)) { coming.delete(far); ready.delete(far) } }
  return job
})])])
function whole(seen: (share: number) => void, jobs: Promise<unknown>[]) { let n = 0; return Promise.all(jobs.map(j => j.then(() => seen(++n / jobs.length)))) }

async function fetchSculpt(id: FighterId): Promise<Sculpt> {
  const at = `/arcade/tekno-ko/cuerpos/${id}`
  const [buffer, face] = await Promise.all([fetch(`${at}.bin`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() }), new THREE.TextureLoader().loadAsync(`${at}-caras-12.webp`)])
  face.colorSpace = THREE.NoColorSpace; face.anisotropy = 4
  return { ...readSculpt(buffer), face, scale: SCALE[id] }
}
/** The file, packed: 2 KB of JSON, then positions, face coordinates, triangles, normals, colours, paint, bones and weights, each column as steps from the value before. */
export function readSculpt(packed: ArrayBuffer) {
  const raw = unzlibSync(new Uint8Array(packed)), { count: n, index, fist, body, far, end, bones, joints } = JSON.parse(new TextDecoder().decode(raw.subarray(0, 2048))) as { count: number; index: number; fist: number; body: number; /** Where the far body starts, and its two cuts. */ far: [number, number, number]; end: number; bones: string[]; joints: Joints }
  let at = 2048
  const wide = (rows: number, size: number) => { const out = new Uint16Array(rows * size), all = rows * size; for (let c = 0; c < size; c++) { let v = 0; for (let r = 0; r < rows; r++) { const z = raw[at + c * rows + r] | raw[at + all + c * rows + r] << 8; v += z & 1 ? ~(z >> 1) : z >> 1; out[r * size + c] = v } } at += all * 2; return out }
  const byte = (rows: number, size: number) => { const out = new Uint8Array(rows * size); for (let c = 0; c < size; c++) { let v = 0; for (let r = 0; r < rows; r++) out[r * size + c] = v += raw[at + c * rows + r] } at += rows * size; return out }
  const position = Float32Array.from(new Int16Array(wide(n, 3).buffer), v => v / 64), uv = wide(n, 2), triangles = wide(index, 1), normal = Float32Array.from(new Int8Array(byte(n, 3).buffer), v => v / 127)
  const srgb = byte(n, 3), paint = byte(n, 2), skinIndex = byte(n, 4), skinWeight = byte(n, 4)
  // The outline grows with this: thinner on fingers and faces, and more on glasses and jewels.
  const thin = new Set(bones.flatMap((b, i) => /^(fist|open|grip|head)/.test(b) ? [i] : [])), ink = Float32Array.from({ length: n }, (_, i) => thin.has(skinIndex[i * 4]) ? paint[i * 2 + 1] > 2 ? 0.28 : 0.45 : 0.68)
  const linear = Array.from({ length: 256 }, (_, v) => Math.round(new THREE.Color().setRGB(v / 255, 0, 0, THREE.SRGBColorSpace).r * 65535))
  const g = new THREE.BufferGeometry(), set = (name: string, a: THREE.TypedArray, size: number, normalized = false) => g.setAttribute(name, new THREE.BufferAttribute(a, size, normalized))
  set('position', position, 3); set('normal', normal, 3); set('uv', uv, 2, true); set('color', Uint16Array.from(srgb, v => linear[v]), 3, true); set('paint', paint, 2); set('ink', ink, 1); set('skinIndex', skinIndex, 4); set('skinWeight', skinWeight, 4, true)
  g.setIndex(new THREE.BufferAttribute(triangles, 1))
  return { geometry: g, bones, joints, shut: [0, body] as const, open: [fist, end - fist] as const, far: { shut: [far[0], far[2] - far[0]] as const, open: [far[1], index - far[1]] as const } }
}

/** The same arrays under another name, so each fighter on stage chooses which hands to draw. */
export const shareOf = (s: Sculpt) => { const g = new THREE.BufferGeometry(); for (const [name, a] of Object.entries(s.geometry.attributes)) g.setAttribute(name, a); g.setIndex(s.geometry.index); return g }

/** Cells of the sheet of faces. */
const FACES = { calm: 0, blink: 1, effort: 2, shout: 3, hurt: 4, win: 5, dazed: 6, braced: 7, tired: 8, sure: 9, startled: 10, out: 11 } as const
const LOOK: Record<ActFace, keyof typeof FACES> = { sure: 'sure', win: 'win', shout: 'shout', tired: 'tired', startled: 'startled', effort: 'effort', braced: 'braced' }
/** `down`: frames on the floor. `held`: somebody has them in their hands. `act`: the face of an entrance, a win or a defeat. */
export function faceCell(f: Fighter, blink: boolean, { down = 0, held = false, act = null }: { down?: number; held?: boolean; act?: ActFace | null } = {}): number {
  if (act) return blink && (act === 'sure' || act === 'braced') ? FACES.blink : FACES[LOOK[act]]
  switch (f.state) {
    case 'hitstun': return held ? FACES.startled : FACES.hurt
    case 'knockdown': return FACES.hurt
    case 'ko': return down > 16 ? FACES.out : FACES.dazed
    case 'dizzy': return FACES.dazed
    case 'blockstun': return FACES.braced
    case 'win': return FACES.win
    case 'attack': return f.move === 'super' && dropTime(f) === 'enter' ? FACES.sure : f.move === 'super' || f.move === 'special' || f.move === 'special2' ? FACES.shout : f.move === 'jab' ? FACES.braced : FACES.effort
  }
  // Out of breath: the rival can see who is about to fall.
  return blink ? FACES.blink : f.hp > 0 && f.hp < defOf(f).health * 0.28 ? FACES.tired : FACES.calm
}

/** Light of a drawing: two clean steps, darker inside the folds, warm shadows on the skin and a shine on leather and hair. */
export function sculptMaterial(face: THREE.Texture, shared: { uLeft: { value: THREE.Color }; uRight: { value: THREE.Color }; uAdd: { value: THREE.Color }; uCell: { value: THREE.Vector2 }; uDye: { value: THREE.Vector4 }; uFloor: { value: THREE.Color }; uTop: { value: THREE.Color }; uLegs: { value: THREE.Color }; uSuit: { value: number } }) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, fog: false })
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared, { uFace: { value: face } })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 paint; varying vec2 vPaint; varying vec2 vFace; varying float vRest, vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = vec2(paint.x / 255., paint.y); vFace = uv; vRest = position.y;').replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * vec4(transformed, 1.)).y;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uLeft, uRight, uAdd, uFloor, uTop, uLegs; uniform vec4 uDye; uniform float uSuit; varying float vRest, vHigh; uniform vec2 uCell; uniform sampler2D uFace; varying vec2 vPaint, vFace;')
      .replace('#include <opaque_fragment>', `
vec3 base = pow(vColor.rgb, vec3(1. / 2.2)), n = normalize(normal), sun = directionalLights[0].direction;
bool cloth = vPaint.y < .5, skin = vPaint.y > .5 && vPaint.y < 1.5, hair = vPaint.y > 1.5 && vPaint.y < 2.5;
if (vFace.y > 0.) { vec4 drawn = texture2D(uFace, (uCell + clamp(vFace, .01, .99)) * vec2(.25, 1. / 3.)); base = mix(base, drawn.rgb, drawn.a); }
// Black cloth is a dark colour with light and folds in it, not a hole in the picture.
float ash = dot(base, vec3(.3, .59, .11)); if (cloth && uSuit > 0.) base = mix(base, mix(uLegs, uTop, step(142., vRest)) * (.3 + ash * 2.9), uSuit * (1. - smoothstep(.2, .3, ash)) * (1. - smoothstep(.05, .14, max(base.r, max(base.g, base.b)) - min(base.r, min(base.g, base.b)))));
if (cloth && uDye.a > 0.) base = mix(base, uDye.rgb * (.3 + dot(base, vec3(.3, .59, .11)) * 1.1), uDye.a);
float lit = (dot(n, sun) * .5 + .5) * mix(.58, 1.06, vPaint.x), soft = fwidth(lit) * .8 + .004;
float day = smoothstep(.52 - soft, .52 + soft, lit), deep = 1. - smoothstep(.3 - soft, .3 + soft, lit), high = smoothstep(.86 - soft, .86 + soft, lit);
vec3 dusk = skin ? vec3(.86, .6, .56) : vec3(.6, .53, .72);
vec3 tone = base * mix(dusk, vec3(1.), day) * mix(vec3(1.), vec3(.74, .68, .8), deep) * (1. + high * (skin ? .05 : .09));
// Shine: a clean spot on leather and metal, a band on the hair.
float shine = pow(max(dot(n, normalize(sun + vec3(0., 0., 1.))), 0.), hair ? 14. : 46.);
if (!cloth && !skin) tone += (hair ? .1 : .3) * smoothstep(.5, .56, shine);
float edge = smoothstep(.56, .66, 1. - abs(n.z));
tone += (uLeft * smoothstep(.3, .5, -n.x) + uRight * smoothstep(.3, .5, n.x)) * edge * .62 * mix(.4, 1., vPaint.x);
// The floor lights the legs from below.
tone += uFloor * (base * .7 + .12) * (1. - smoothstep(10., 175., vHigh)) * (.45 + .55 * edge) * (skin ? .3 : .5);
outgoingLight = pow(tone, vec3(2.2)) + uAdd;
#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'tekno-sculpt-2'
  return m
}

/** Who dresses in black, and the colour it has under the lights: jacket and legs. */
export const SUIT: Partial<Record<FighterId, readonly [top: number, legs: number]>> = { juanfranela: [0x34569c, 0x263a72], roncero: [0x7a3468, 0x46284f], monolito: [0x2a6a74, 0x2c3f52] }

const RAD = Math.PI / 180, v = () => new THREE.Vector3(), q = () => new THREE.Quaternion()
const ax = v(), ay = v(), az = v(), m4 = new THREE.Matrix4(), moved = v(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1)
/** Turn of a limb from `a` to `b` that bends around `h`. */
const turned = (a: V, b: V, h: THREE.Vector3, out: THREE.Quaternion) => {
  ay.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize(); az.crossVectors(h, ay).normalize(); ax.crossVectors(ay, az)
  return out.setFromRotationMatrix(m4.makeBasis(ax, ay, az))
}
const bend = (a: V, b: V, c: V, way: number, out: THREE.Vector3) => out.set(c[0] - b[0], c[1] - b[1], c[2] - b[2]).cross(moved.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])).multiplyScalar(way).normalize()

/** Where BAULDOZER takes his flight case by. */
const HANDLE: V = [-49, 153, -14]

/** What moves hanging cloth: how fast the body goes, forward and up, and whether it lies on the floor. */
export interface Wind { ahead: number; up: number; time: number; still: boolean; lying: boolean }

/** Writes the bones of a sculpted body for a pose. Joints share the turn of both sides, so elbows and shoulders do not pinch. */
export class SculptPose {
  private index: Record<string, number>
  private rest: Record<Side, { arm: THREE.Quaternion; fore: THREE.Quaternion; thigh: THREE.Quaternion; shin: THREE.Quaternion }>
  private hips = q(); private chest = q(); private head = q(); private a = q(); private b = q(); private half = q(); private h = v()
  /** Hands open in this pose. */
  open = false
  /** What the rear hand holds is flying around the stage. */
  bare = false
  /** Both hands are needed: it hangs on the back. */
  slung = false
  /** An entrance or a win says how the hands go and where the axe points. */
  act: Key | null = null
  /** Where it points, in degrees from straight ahead: it swings from one place to the next. */
  private aim = 121
  private tail = [0, 0, 0]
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
  /** Something heavy in the rear hand. */
  private get holds() { return 'item' in this.index }
  private matrix = new THREE.Matrix4(); private one = new THREE.Vector3(1, 1, 1); private at = v(); private tiny = new THREE.Vector3(0.001, 0.001, 0.001)
  /** The bone turns by `turn` around `from`, which ends up at `to`. */
  private set(bone: string, turn: THREE.Quaternion, from: V, to: V, shown: boolean | number = true) {
    const size = shown ? this.one.setScalar(+shown) : this.tiny
    this.at.set(...from).multiply(size).applyQuaternion(turn); this.at.set(to[0] - this.at.x, to[1] - this.at.y, to[2] - this.at.z)
    this.put(this.index[bone], this.matrix.compose(this.at, turn, size))
  }
  private carried(turn: THREE.Quaternion, from: V, to: V, p: V): V { moved.set(p[0] - from[0], p[1] - from[1], p[2] - from[2]).applyQuaternion(turn); return [to[0] + moved.x, to[1] + moved.y, to[2] + moved.z] }

  write(r: Rig, f: Fighter, name: RigName, k: number, wind: Wind) {
    const { joints: j } = this.sculpt, { hips, chest, head, a, b, half, h } = this, lean = -r.lean * RAD, turn = q()
    hips.setFromAxisAngle(Z, lean * 0.3).multiply(turn.setFromAxisAngle(Y, (r.yaw * 0.62 + 26) * RAD))
    chest.setFromAxisAngle(Z, lean).multiply(turn.setFromAxisAngle(Y, r.yaw * RAD))
    head.setFromAxisAngle(Z, lean * 0.45).multiply(turn.setFromAxisAngle(Y, r.look * RAD)).multiply(turn.setFromAxisAngle(X, r.nod * RAD))
    const hipsAt: V = [r.hx, r.hy, 0], chestAt: V = [r.hx, r.hy + 8, 0], belly: V = [0, 172, 0]
    this.set('hips', hips, j.hips, hipsAt); this.set('chest', chest, j.chest, chestAt)
    const low = this.carried(hips, j.hips, hipsAt, belly), up = this.carried(chest, j.chest, chestAt, belly)
    this.set('waist', half.slerpQuaternions(hips, chest, 0.5), belly, [(low[0] + up[0]) / 2, (low[1] + up[1]) / 2, (low[2] + up[2]) / 2])
    const neck = this.carried(chest, j.chest, chestAt, j.neck); this.set('head', head, j.neck, neck); this.set('neck', half.slerpQuaternions(chest, head, 0.5), j.neck, neck)

    const open = this.act ? this.act.open : name === 'grab' || name === 'cast' || name === 'fly' || name === 'lie' || name === 'limp' || name === 'held' || name === 'lift' || name === 'hurl' || name === 'elbow' || name === 'knee' || name === 'hurtHead' || name === 'hurtGut' || name === 'hurtSpin' || name === 'hurtShock' || name === 'flyUp' || name === 'flyFold' || name === 'crash' || name === 'slump'
    this.open = open
    const punch = f.state === 'attack' && !open, kit = this.holds && f.def === 'bauldozer'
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
      const held = !lead && this.holds && !this.slung && !kit, swung = !lead && kit && f.state === 'attack' && (f.move === 'heavy' || f.move === 'special' || f.move === 'antiair' || f.move === 'super')
      if (held) {
        // An axe rests over the shoulder, goes back in the wind-up and comes round in an arc; the hand closes round it.
        this.aim += (this.point(f, name) - this.aim) * (1 - 0.42 ** k)
        const way = az.set(Math.cos(this.aim * RAD), Math.sin(this.aim * RAD), 0.2).normalize().clone(), grip: V = [arm.end[0] + ay.x * 11, arm.end[1] + ay.y * 11, arm.end[2] + ay.z * 11]
        turned(arm.joint, arm.end, h.crossVectors(moved.copy(ay).negate(), way).normalize(), b).multiply(rest.fore)
        ax.crossVectors(moved.set(way.y, -way.x, 0), way).normalize()
        this.set('item', a.setFromRotationMatrix(m4.makeBasis(ax, moved.crossVectors(way, ax), way)), j.item, grip, !this.bare)
      } else b.premultiply(turn.setFromAxisAngle(ay, this.roll[side]))
      // The flight case: by its handle, following the arm, or thrown for good in a DROP.
      if (swung) {
        const up = v().copy(ay).negate(); az.set(0, 0, 1).addScaledVector(up, -up.z).normalize()
        a.setFromRotationMatrix(m4.makeBasis(az, up, moved.crossVectors(az, up)))
        this.set('item', a, HANDLE, [arm.end[0] + ay.x * 14, arm.end[1] + ay.y * 14, arm.end[2] + ay.z * 14], f.move !== 'super' || dropTime(f) === 'enter' ? 1.3 : false)
      } else if (kit && !lead) this.set('item', hips, j.hips, hipsAt)
      this.set(`grip${side}`, b, s.wrist, arm.end); this.set(`fist${side}`, b, s.wrist, arm.end, !open); this.set(`open${side}`, b, s.wrist, arm.end, open)

      const hip = this.carried(hips, j.hips, hipsAt, s.hip), foot: V = lead ? [r.ax, r.ay + 13, r.az] : [r.bx, r.by + 13, r.bz], toes = lead ? r.at : r.bt
      if (toes > 0) foot[1] += toes * 0.3
      const leg = reach(hip, foot, 72, 70, lead ? [1, 0.1, 0.25] : [0.8, 0.1, 0.7]); bend(hip, leg.joint, leg.end, -1, h)
      turned(hip, leg.joint, h, a).multiply(rest.thigh); turned(leg.joint, leg.end, h, b).multiply(rest.shin)
      this.set(`thigh${side}`, a, s.hip, hip); this.set(`glute${side}`, half.slerpQuaternions(hips, a, 0.5), s.hip, hip)
      this.set(`shin${side}`, b, s.knee, leg.joint); this.set(`knee${side}`, half.slerpQuaternions(a, b, 0.5), s.knee, leg.joint)
      this.set(`foot${side}`, a.setFromAxisAngle(Z, -toes * RAD).multiply(turn.setFromAxisAngle(Y, (lead ? 66 : 44) * RAD)), s.ankle, leg.end)
    }
    if (this.holds && this.slung && !kit) {
      const way = v().set(-0.62, 0.78, 0).applyQuaternion(chest); ax.set(0, 0, 1).applyQuaternion(chest)
      this.set('item', a.setFromRotationMatrix(m4.makeBasis(ax, moved.crossVectors(way, ax), way)), j.item, this.carried(chest, j.chest, chestAt, [4, 168, -34]), !this.bare)
    }
    if (j.tail) this.hang(j.tail, r, neck, chestAt, wind, k)
  }
  /** Degrees the axe should point at now. */
  private point(f: Fighter, name: RigName) {
    if (this.act?.aim !== undefined) return this.act.aim
    if (f.state !== 'attack') return f.state === 'hitstun' ? 152 : 121
    if (name === 'cock' || name === 'cockLow') return f.move === 'antiair' ? 215 : 178
    if (name === 'guard' || name === 'crouch' || f.move === 'jab' || f.move === 'low') return f.move === 'jab' ? 150 : 121
    if (f.move === 'super') { const time = dropTime(f); return time === 'enter' ? 92 : time === 'finish' ? -48 : f.moveHits % 2 ? -30 : 110 }
    return f.move === 'antiair' ? 62 : -26
  }
  /** A cape hangs from the shoulders and long hair from the head: by weight, and dragged behind the movement. */
  private hang(tail: [V, V, V], r: Rig, neck: V, chestAt: V, wind: Wind, k: number) {
    const j = this.sculpt.joints, { chest, head } = this, hair = tail[0][1] > 246, from = hair ? head : chest, back = v().set(0, 0, -1).applyQuaternion(from), turn = q()
    let at = hair ? this.carried(head, j.neck, neck, tail[0]) : this.carried(chest, j.chest, chestAt, tail[0])
    for (const i of [0, 1, 2] as const) {
      const long = Math.abs(tail[Math.max(1, i)][1] - tail[Math.max(1, i) - 1][1]), gust = wind.still ? 0 : Math.sin(wind.time / 13 - i * 0.9) * 0.07 * (i + 1)
      const want = Math.max(-0.5, Math.min(1.5, 0.12 + i * 0.07 + Math.max(0, r.lean) * 0.004 + wind.ahead * 0.075 * (1 + i * 0.35) - wind.up * 0.03)) + gust
      this.tail[i] += (want - this.tail[i]) * Math.min(1, k * (0.2 - i * 0.04))
      const a = wind.lying ? 0.05 : this.tail[i], x = back.x * 0.75 - 0.35, z = back.z * 0.75, size = Math.hypot(x, z) || 1
      const to: V = [at[0] + x / size * Math.sin(a) * long, at[1] - Math.cos(a) * long, at[2] + z / size * Math.sin(a) * long]
      ay.set(at[0] - to[0], at[1] - to[1], at[2] - to[2]).normalize(); az.set(-back.x, 0.01, -back.z).addScaledVector(ay, back.x * ay.x - 0.01 * ay.y + back.z * ay.z).normalize(); ax.crossVectors(ay, az)
      this.set(`tail${i}`, turn.setFromRotationMatrix(m4.makeBasis(ax, ay, az)), tail[i], at); at = to
    }
  }
}
