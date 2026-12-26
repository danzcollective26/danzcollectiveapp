/** The building in real 3D: rooms, people, lift, street and city. It only draws what the rules say. */
import * as THREE from 'three'
import { FLOORS, stageOf, TOP, type CastId } from './floors.ts'
import type { Baked, Mood } from './bake.ts'
import { capacityOf, rateOf, topFloor, type Building } from './engine.ts'
import { DOG_JOINT, JOINT, sculptFigure, sculptTaro, sizeOf, type DogPiece, type Piece } from './cast.ts'
import { haloGeometry, haloMaterial, looseGeometry, roomUniforms, setMood, shared, surface, type RoomUniforms } from './materials.ts'
import { DECALS, LIFT_X, makeRoom, PITCH, STAFF, type Act, type PartId } from './rooms.ts'
import { crate } from './rooms.ts'
import { paintAtlas, type Atlas } from './signs.ts'
import { dice, Sculpt } from './sculpt.ts'
import { paintSky, SKIES, SKY_H, SKY_W } from './skyline.ts'

const NEON = ['#ff3f8e', '#4fd0ff', '#d2ff4a', '#a46bff', '#ffb83f'].map(c => new THREE.Color(c))
const FOV = 20, PITCH_ANGLE = 0.235, MID_X = 0.5
type Bone = 'body' | 'head' | 'armL' | 'armR' | 'legL' | 'legR'
type Person = { root: THREE.Group; hip: THREE.Group; bone: Record<Bone, THREE.Object3D>; act: Act; x: number; z: number; y: number; ry: number; seed: number; hop: number; load?: THREE.Object3D; meshes: THREE.Mesh[] }
type Floor = { id: PartId; index: number; group: THREE.Group; uniforms: RoomUniforms; loose: THREE.ShaderMaterial; stage: number; wanted: number; ticket: number; room: THREE.Mesh | null; halos: THREE.Mesh | null; decals: THREE.Mesh[]; people: Person[]; crates: THREE.InstancedMesh | null; shown: number; fall: number; flash: number; ready: boolean }

export type Stage = {
  render(b: Building, dt: number, now: number): void
  /** Which floor is under the finger; the golden record wins. */
  pick(x: number, y: number): { floor: number } | { disc: true } | null
  drag(dx: number, dy: number): void
  fling(vy: number): void
  zoom(times: number): void
  focus(floor: number | null): void
  /** Up to the roof, where the next floor is bought. */
  climb(): void
  place(floor: number, side: 'left' | 'right' | 'roof'): { x: number; y: number; seen: boolean }
  cheer(floor: number): void
  land(floor: number): void
  party(floor?: number): void
  setCity(city: number): void
  resize(): void
  /** Share of the height covered by the sheet at the bottom. */
  setInset(top: number, bottom: number): void
  ready: Promise<void>
  dispose(): void
}

export function createStage(host: HTMLElement, first: Building, reduced: boolean): Stage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }) } catch { return null }
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
  let ratio = software ? 1 : Math.min(2.25, window.devicePixelRatio || 1), slow = 0, frames = 0
  if (new URLSearchParams(location.search).has('nitido')) ratio = window.devicePixelRatio || 1
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false
  Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' }); host.append(renderer.domElement)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 6, 90), trash = new Set<{ dispose(): void }>(), keep = <T extends { dispose(): void }>(o: T) => { trash.add(o); return o }
  const haloPower = { value: 0.62 }

  /* ---------- the city behind ---------- */
  const back = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10), layers = [0, 1].map(i => { const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ transparent: i > 0, depthTest: false, depthWrite: false }))); m.renderOrder = i; back.add(m); return m })
  let city = -1
  const setCity = (next: number) => {
    if (next === city) return; city = next
    const { far, near } = paintSky(next);
    [far, near].forEach((c, i) => { const m = layers[i].material as THREE.MeshBasicMaterial; m.map?.dispose(); m.map = new THREE.CanvasTexture(c); m.map.colorSpace = THREE.NoColorSpace; m.needsUpdate = true })
    shared.uHaze.value.set(SKIES[next].haze); snow.visible = next === 2
  }

  /* ---------- small shared shapes ---------- */
  const figures = new Map<CastId, Record<Piece, THREE.BufferGeometry>>()
  const figureOf = (id: CastId) => { let g = figures.get(id); if (!g) { g = Object.fromEntries(Object.entries(sculptFigure(id)).map(([k, s]) => [k, keep(looseGeometry(s))])) as Record<Piece, THREE.BufferGeometry>; figures.set(id, g) } return g }
  const shape = (make: (s: Sculpt) => void) => { const s = new Sculpt(); make(s); return keep(looseGeometry(s)) }
  const boxShape = shape(s => crate(s, 0, 0, 0, 0.3))
  const blobTexture = keep((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#000000c0'); g.addColorStop(0.45, '#00000078'); g.addColorStop(1, '#00000000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })())
  const blob = keep(new THREE.MeshBasicMaterial({ map: blobTexture, transparent: true, depthWrite: false })), disc = keep(new THREE.PlaneGeometry(1, 1)); disc.rotateX(-Math.PI / 2)
  const roll = dice(77)

  function person(parent: THREE.Object3D, material: THREE.Material, id: CastId, at: { x: number; y?: number; z: number; ry?: number; act: Act }): Person {
    const g = figureOf(id), root = new THREE.Group(), hip = new THREE.Group(), bone = {} as Record<Bone, THREE.Object3D>, meshes: THREE.Mesh[] = []
    for (const k of Object.keys(g) as Piece[]) { const m = new THREE.Mesh(g[k], material); m.position.set(...JOINT[k]); (k.startsWith('leg') ? root : hip).add(m); bone[k] = m; meshes.push(m) }
    const shadow = new THREE.Mesh(disc, blob); shadow.scale.set(0.72, 1, 0.6); shadow.position.y = 0.024; shadow.renderOrder = 1
    root.add(hip, shadow); root.scale.setScalar(sizeOf(id) * 1.12); root.position.set(at.x, at.y ?? 0, at.z); root.rotation.y = at.ry ?? 0; parent.add(root)
    const p: Person = { root, hip, bone, act: at.act, x: at.x, z: at.z, y: at.y ?? 0, ry: at.ry ?? 0, seed: roll() * 9, hop: 0, meshes }
    if (at.act === 'carry') { p.load = new THREE.Mesh(boxShape, material); p.load.position.set(0, 0.36, 0.3); hip.add(p.load) }
    return p
  }

  /* ---------- floors ---------- */
  let atlas: Atlas | null = null
  const posters = keep(new THREE.MeshBasicMaterial({ transparent: true, color: '#efe6e6' })), tubes = keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  const floors = new Map<PartId, Floor>()
  const makeFloor = (id: PartId, index: number): Floor => {
    const uniforms = roomUniforms(), group = new THREE.Group(); group.position.y = index * PITCH; scene.add(group)
    const f: Floor = { id, index, group, uniforms, loose: keep(surface(uniforms, false)), stage: -1, wanted: -1, ticket: 0, room: null, halos: null, decals: [], people: [], crates: null, shown: 0, fall: 0, flash: 0, ready: false }
    group.visible = false
    if (index > 0 && id !== 'tejado') { const m = new THREE.InstancedMesh(boxShape, f.loose, 12); m.frustumCulled = false; m.count = 0; group.add(m); f.crates = m }
    floors.set(id, f); return f
  }
  const dropMesh = (m: THREE.Mesh | null) => { if (m) { m.parent?.remove(m); m.geometry.dispose() } }
  function dress(f: Floor, baked: Baked, mood: Mood, stage: number) {
    dropMesh(f.room); dropMesh(f.halos); f.decals.forEach(dropMesh); f.decals = []
    const g = new THREE.BufferGeometry(), put = (name: string, a: THREE.TypedArray) => g.setAttribute(name, new THREE.BufferAttribute(a, 4, true))
    g.setAttribute('position', new THREE.BufferAttribute(baked.position, 3)); put('normal', baked.normal); put('albedo', baked.albedo); put('finish', baked.finish); put('light', baked.light); put('party', baked.party); g.setIndex(new THREE.BufferAttribute(baked.index, 1))
    setMood(f.uniforms, mood)
    f.room = new THREE.Mesh(g, bakedMaterial(f)); f.halos = new THREE.Mesh(haloGeometry(baked.halos), glowMaterial(f)); f.halos.renderOrder = 5; f.halos.frustumCulled = false; f.group.add(f.room, f.halos)
    if (atlas) for (const d of DECALS[f.id] ?? []) if ((d.from ?? 0) <= stage) {
      const [u, v, w, h] = atlas.at[d.art], q = new THREE.PlaneGeometry(d.w, d.h), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * w, v + uv.getY(i) * h)
      const m = new THREE.Mesh(q, d.neon ? tubes : posters); m.position.set(d.x, d.y, d.z); m.rotation.y = d.ry ?? 0; m.renderOrder = d.neon ? 4 : 2; f.group.add(m); f.decals.push(m)
    }
    if (f.stage >= 0 && stage > f.stage) { f.flash = 1; confetti(f.index, 50) }
    f.stage = stage
    // Whoever is new comes in; a new building starts again with the first ones.
    f.people.forEach((p, i) => { if (p && f.id !== 'calle' && f.id !== 'tejado' && STAFF[f.id][i].from > stage) { f.group.remove(p.root); delete f.people[i] } })
    if (f.id !== 'calle' && f.id !== 'tejado') STAFF[f.id].forEach((s, i) => { if (s.from <= stage && !f.people[i]) { const p = person(f.group, f.loose, s.id, s); f.people[i] = p; if (f.ready) p.hop = 1 } })
    f.ready = true; f.group.visible = true
  }
  const bakedCache = new Map<Floor, THREE.ShaderMaterial>(), glowCache = new Map<Floor, THREE.ShaderMaterial>()
  const bakedMaterial = (f: Floor) => { let m = bakedCache.get(f); if (!m) { m = keep(surface(f.uniforms, true)); bakedCache.set(f, m) } return m }
  const glowMaterial = (f: Floor) => { let m = glowCache.get(f); if (!m) { m = keep(haloMaterial(f.uniforms, haloPower)); glowCache.set(f, m) } return m }

  let tickets = 0, done = () => {}
  const workers: Worker[] = []
  const jobs = new Map<number, { f: Floor; id: PartId; stage: number }>()
  const finish = (ticket: number, baked: Baked, mood: Mood) => { const job = jobs.get(ticket); if (!job) return; jobs.delete(ticket); if (job.f.ticket === ticket) dress(job.f, baked, mood, job.stage); if (inSight()) done() }
  const local = (ticket: number) => { const job = jobs.get(ticket); if (job) { const { baked, mood } = makeRoom(job.id, job.stage); finish(ticket, baked, mood) } }
  // Two at once: with the whole building finished there are nine parts to light.
  const giveUp = () => { workers.splice(0).forEach(w => w.terminate()); for (const t of [...jobs.keys()]) local(t) }
  try { for (let i = 0; i < 2; i++) { const w = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = e => finish(e.data.ticket, e.data.baked, e.data.mood); w.onerror = giveUp; workers.push(w) } } catch { workers.length = 0 }
  /** The doors open when what the camera sees is ready; the rest keeps arriving. */
  const inSight = () => [...floors.values()].every(f => f.ready || f.wanted < 0 || Math.abs(f.index * PITCH + 1.2 - eye) > PITCH * 1.9)
  function ask(f: Floor, stage: number) {
    if (f.wanted === stage) return
    f.wanted = stage; f.ticket = ++tickets; jobs.set(f.ticket, { f, id: f.id, stage })
    if (workers.length) workers[f.ticket % workers.length].postMessage({ id: f.id, stage, ticket: f.ticket }); else { const t = f.ticket; setTimeout(() => local(t), 0) }
  }
  const street = makeFloor('calle', 0), roof = makeFloor('tejado', 2); street.uniforms.uOrigin.value.y = 0
  const floorOf = (i: number) => floors.get(FLOORS[i].id) ?? makeFloor(FLOORS[i].id, i)

  /* ---------- lift, van, passers-by, Taro ---------- */
  const cabinLight = roomUniforms(); setMood(cabinLight, { lamps: [{ p: [0, 1.7, -0.6], color: '#ffd9a0', power: 1.6 }, { p: [0, 1, 1.6], color: '#ffc58a', power: 0.7 }], sky: '#b8a8e8', ground: '#6b5a78', fill: 0.5 })
  const cabinMaterial = keep(surface(cabinLight, false)), cabin = new THREE.Group(); scene.add(cabin)
  cabin.add(new THREE.Mesh(shape(s => {
    s.box('#e8b62f', 0.84, 0.1, 0.95, 0, -0.02, -0.55, { gloss: 0.5, cell: 0.2 }).box('#e8b62f', 0.84, 0.09, 0.95, 0, 1.72, -0.55, { gloss: 0.5, cell: 0.2 }).box('#4a4558', 0.8, 1.66, 0.04, 0, 0.07, -1.0, { gloss: 0.4, cell: 0.2 })
    for (const x of [-0.39, 0.39]) for (const z of [-0.12, -0.98]) s.box('#e8b62f', 0.06, 1.66, 0.06, x, 0.07, z, { gloss: 0.5 })
    for (let i = 0; i < 4; i++) for (const x of [-0.39, 0.39]) s.rod('#cfd3dd', 0.012, [x, 0.3 + i * 0.12, -0.12], [x, 0.3 + i * 0.12, -0.98], { gloss: 0.8 })
    s.box('#fff0d0', 0.5, 0.03, 0.1, 0, 1.69, -0.5, { glow: 1 }).box('#17151c', 0.1, 0.14, 0.12, 0, 1.8, -0.55).rod('#17151c', 0.014, [-0.05, 1.9, -0.55], [-0.05, 24, -0.55]).rod('#17151c', 0.014, [0.05, 1.9, -0.55], [0.05, 24, -0.55])
  }), cabinMaterial))
  const cargo = new THREE.InstancedMesh(boxShape, cabinMaterial, 8); cargo.frustumCulled = false; cabin.add(cargo)
  const streetPeople = [person(street.group, street.loose, 'crowd1', { x: -4, y: -0.3, z: 0.95, act: 'stand' }), person(street.group, street.loose, 'crowd2', { x: 5, y: -0.3, z: 0.55, act: 'stand' }), person(street.group, street.loose, 'crowd0', { x: -2.5, y: -0.3, z: 0.5, ry: 2.6, act: 'stand' })]
  const van = new THREE.Group(); street.group.add(van)
  const vanMesh = new THREE.Mesh(shape(s => {
    s.box('#f4efe3', 1.75, 1.02, 0.98, -0.18, 0.24, 0, { gloss: 0.7, r: 0.1, cell: 0.25 }).box('#f4efe3', 0.62, 0.56, 0.94, 0.9, 0.24, 0, { gloss: 0.7, r: 0.12, cell: 0.2 }).box('#ff6a3c', 2.36, 0.15, 1.0, 0.02, 0.42, 0, { gloss: 0.7, r: 0.04, cell: 0.25 }).box('#ff6a3c', 2.38, 0.05, 1.0, 0.02, 0.62, 0, { gloss: 0.7, r: 0.02, cell: 0.25 })
    s.box('#1f2a3e', 0.09, 0.4, 0.8, 0.79, 0.78, 0, { gloss: 1, r: 0.03, rz: 0.42 }).box('#1f2a3e', 0.36, 0.3, 0.99, 0.5, 0.82, 0, { gloss: 1, r: 0.05 })
    for (const x of [-0.72, 0.82]) for (const z of [-0.42, 0.42]) s.tube('#17151c', 0.22, 0.17, x, 0.135, z, { rx: Math.PI / 2, gloss: 0.2 }).tube('#cfd3dd', 0.11, 0.19, x, 0.125, z, { rx: Math.PI / 2, gloss: 0.9 })
    for (const z of [-0.34, 0.34]) s.ball('#fff3c8', 0.075, 1.19, 0.52, z, { glow: 1 }).box('#ff3b4c', 0.03, 0.15, 0.08, -1.06, 0.48, z, { glow: 0.9 })
    s.box('#23202b', 2.3, 0.1, 0.9, 0, 0.18, 0, { gloss: 0.4 })
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s.ring('#1f1b28', 0.1, 0.018, -0.35 + Math.sin(a) * 0.17, 0.93 + Math.cos(a) * 0.17, 0.49, { rx: Math.PI / 2, sides: 16 }) } s.tube('#1f1b28', 0.1, 0.02, -0.35, 0.92, 0.49, { rx: Math.PI / 2 })
  }), street.loose); van.add(vanMesh); const vanShadow = new THREE.Mesh(disc, blob); vanShadow.scale.set(2.9, 1, 1.5); vanShadow.position.y = 0.02; van.add(vanShadow)
  let vanAt = 2.75, vanWay: 'in' | 'park' | 'out' = 'park', vanTime = 0
  const taro = new THREE.Group(), taroBone = {} as Record<DogPiece, THREE.Mesh>, dog = sculptTaro(); street.group.add(taro)
  for (const k of Object.keys(dog) as DogPiece[]) { const m = new THREE.Mesh(keep(looseGeometry(dog[k])), street.loose); m.position.set(...DOG_JOINT[k]); taro.add(m); taroBone[k] = m }
  const taroShadow = new THREE.Mesh(disc, blob); taroShadow.scale.set(0.6, 1, 0.85); taroShadow.position.y = 0.02; taro.add(taroShadow); taro.position.set(-0.6, -0.3, 1.0); let taroTo = -0.6, taroWait = 3
  const golden = new THREE.Group(), goldLight = roomUniforms(); setMood(goldLight, { lamps: [{ p: [1, 2, 3], color: '#fff0c0', power: 9 }, { p: [-2, 1, 2], color: '#ffb0d0', power: 5 }], sky: '#ffe9b0', ground: '#b07a20', fill: 1.3 })
  golden.add(new THREE.Mesh(shape(s => { s.tube('#ffc62e', 0.46, 0.05, 0, -0.025, 0, { gloss: 1, sides: 36 }); for (const r of [0.38, 0.31, 0.24]) s.ring('#d99a10', r, 0.012, 0, 0.022, 0, { sides: 32, gloss: 1 }).ring('#d99a10', r, 0.012, 0, -0.022, 0, { sides: 32, gloss: 1 }); s.tube('#ff4f86', 0.17, 0.07, 0, -0.035, 0).tube('#ffffff', 0.04, 0.08, 0, -0.04, 0) }), keep(surface(goldLight, false))))
  const goldGlow = new THREE.Mesh(keep(haloGeometry([{ p: [0, 0, 0], size: 3, color: '#ffc040', pulse: 0.3 }])), keep(haloMaterial(goldLight, { value: 0.9 }))); golden.add(goldGlow); golden.visible = false; scene.add(golden)

  /* ---------- paper, dust, snow and party cones ---------- */
  const BITS = 260, bits = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(0.075, 0.12)), keep(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), BITS); bits.frustumCulled = false; bits.count = BITS; scene.add(bits)
  const bit = Array.from({ length: BITS }, () => ({ life: 0, p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), spin: 0, dust: false })), hidden = new THREE.Matrix4().makeScale(0, 0, 0); let nextBit = 0
  for (let i = 0; i < BITS; i++) { bits.setMatrixAt(i, hidden); bits.setColorAt(i, NEON[i % 5]) }
  const emit = (x: number, y: number, z: number, vx: number, vy: number, vz: number, dust = false) => { const i = nextBit = (nextBit + 1) % BITS, b = bit[i]; b.life = dust ? 0.9 : 2.4 + Math.random(); b.p.set(x, y, z); b.v.set(vx, vy, vz); b.spin = Math.random() * 9; b.dust = dust; bits.setColorAt(i, dust ? new THREE.Color('#d8cbe0') : NEON[i % 5]); bits.instanceColor!.needsUpdate = true }
  const confetti = (floor: number, count: number) => { if (reduced) return; for (let i = 0; i < count; i++) emit((Math.random() - 0.5) * 4.4, floor * PITCH + 2.4, -0.2 + Math.random() * 0.7, (Math.random() - 0.5) * 2.4, 1 + Math.random() * 1.6, 0.4 + Math.random()) }
  const snow = new THREE.Points(keep((() => { const g = new THREE.BufferGeometry(), a = new Float32Array(500 * 3); for (let i = 0; i < 500; i++) a.set([(Math.random() - 0.5) * 16, Math.random() * 30, (Math.random() - 0.3) * 6], i * 3); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g })()), keep(new THREE.PointsMaterial({ color: '#ffffff', size: 0.075, transparent: true, opacity: 0.85 }))); snow.frustumCulled = false; snow.visible = false; scene.add(snow)
  const coneMaterials = [0, 1, 2].map(() => keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uColor: { value: new THREE.Color() } }, vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float vY; varying vec3 vN; varying vec3 vV; uniform vec3 uColor; void main(){ float e = abs(dot(vN, vV)); gl_FragColor = vec4(uColor * pow(vY, 1.6) * e * e * .55, 1.); }' })))
  const coneShape = keep(new THREE.CylinderGeometry(0.05, 0.62, 2.5, 20, 1, true)); coneShape.translate(0, -1.25, 0)
  const cones = new THREE.Group(); cones.visible = false; scene.add(cones); const coneSets = Array.from({ length: TOP + 1 }, (_, f) => [0, 1, 2].map(i => { const m = new THREE.Mesh(coneShape, coneMaterials[i]); m.position.set([-1.55, 0.1, 1.7][i], f * PITCH + (f === TOP ? 2.4 : 2.6), [-0.9, -1.9, -0.9][i]); m.renderOrder = 6; cones.add(m); return m }))

  /* ---------- camera ---------- */
  let width = 1, height = 1, insetTop = 0, insetBottom = 0, aim = topFloor(first) * 0.5 * PITCH + 1.2, eye = aim, speed = 0, focused: number | null = null, near = 1, nearNow = 1, yaw = -0.1, yawNow = yaw, shake = 0, focusNow = 0, limit = 1
  const spread = () => { const tan = Math.tan(FOV * Math.PI / 360), tall = width / height < 0.8; return tall ? Math.max(5.4 / tan, 6.95 / 2 / tan / (width / height)) : Math.max((height < 480 ? 3.9 : 5.4) / tan, 7 / 2 / tan / (width / height)) }
  const resize = () => { const r = host.getBoundingClientRect(); width = Math.max(1, r.width); height = Math.max(1, r.height); renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix() }
  resize()
  const target = new THREE.Vector3(), probe = new THREE.Vector3(), ray = new THREE.Raycaster()
  const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), euler = new THREE.Euler()

  /* ---------- how people move ---------- */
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
    } else { armL = Math.sin(s * 1.2) * 0.06; armR = -armL; turn = Math.sin(s * 0.5) * 0.35; bob = Math.sin(s * 2) * 0.006 }
    if (act !== 'carry' && p.load) p.load.visible = false
    const h = p.hop > 0 ? Math.sin((1 - p.hop) * Math.PI) : 0; if (h > 0) { bob += h * 0.42; armL = -2.7; armR = -2.7; outL = 0.25; outR = -0.25 }
    p.root.position.set(x, p.y + (h > 0 ? h * 0.42 : 0), p.z); if (h > 0) bob -= h * 0.42
    p.root.rotation.y += (ry - p.root.rotation.y) * Math.min(1, dt * 9)
    p.hip.position.y = bob; p.hip.rotation.set(lean, 0, tilt); b.head.rotation.set(nod, turn, tilt * 0.5); b.body.rotation.y = turn * 0.25
    b.armL.rotation.set(armL, 0, outL); b.armR.rotation.set(armR, 0, outR); b.legL.rotation.x = leg; b.legR.rotation.x = -leg
  }

  let roofPlaced = false, clock = 0, falling: { f: Floor; at: number } | null = null
  const ready = new Promise<void>(resolve => { done = resolve })
  const placeRoof = (b: Building) => { roof.group.visible = roof.ready && b.levels[TOP] < 1; roof.index = topFloor(b) + 1; limit = b.levels[TOP] > 0 ? TOP : topFloor(b) + 0.45 }
  const start = (async () => { atlas = await paintAtlas(); posters.map = tubes.map = atlas.texture; keep(atlas.texture); posters.needsUpdate = tubes.needsUpdate = true })()

  const stage: Stage = {
    ready: start.then(() => ready), resize, setCity(next) { setCity(next); aim = 0.5 * PITCH + 1.2; speed = 0 },
    render(b, dt, now) {
      if (!atlas) return
      clock += dt
      // Ask for whatever the levels say: every step at 10, 25 and 50 is a new room.
      // On tour, or starting again: the old floors go away and are made anew when their turn comes.
      FLOORS.forEach((floor, i) => { const f = b.levels[i] < 1 ? floors.get(floor.id) : undefined; if (f && f.wanted >= 0) { f.group.visible = f.ready = false; f.stage = f.wanted = -1; f.ticket = 0; f.shown = 0 } })
      const order = b.levels.flatMap((level, i) => level > 0 ? [i] : []).sort((i, j) => Math.abs(i * PITCH + 1.2 - eye) - Math.abs(j * PITCH + 1.2 - eye))
      for (const i of order) ask(floorOf(i), stageOf(b.levels[i]))
      ask(street, 0); if (b.levels[TOP] < 1) ask(roof, 0)
      placeRoof(b)
      const wild = b.drop > 0, beatAt = clock * 124 / 60, beat = (1 - beatAt % 1) ** 2.4; shared.uBeat.value = beat
      haloPower.value = wild ? 0.8 : 0.62
      cones.visible = wild && !reduced
      if (wild) coneMaterials.forEach((m, i) => m.uniforms.uColor.value.copy(NEON[(Math.floor(beatAt) + i * 2) % 5]).multiplyScalar(0.35 + beat * 0.8))
      if (wild) coneSets.forEach((set, f) => set.forEach((m, i) => { m.visible = b.levels[f] > 0; m.rotation.set(Math.sin(clock * 2.1 + i * 2 + f) * 0.35, 0, Math.sin(clock * 1.7 + i * 1.3 + f) * 0.55) }))
      if (wild && !reduced && Math.random() < 0.55) confetti(Math.floor(Math.random() * (topFloor(b) + 1)), 2)
      const eyeFloor = eye / PITCH
      for (const f of floors.values()) {
        if (!f.ready) continue
        // New floors come down from the sky and settle.
        const rest = f.index * PITCH; let y = rest
        if (falling?.f === f) { falling.at += dt; const t = Math.min(1, falling.at / 0.75); y = rest + 7 * (1 - t * t); if (t >= 1) { falling = null; shake = 1; f.flash = 0.8; if (!reduced) for (let i = 0; i < 46; i++) emit(-2.5 + Math.random() * 6, rest - 0.1, 0.1 + Math.random() * 0.3, (Math.random() - 0.5) * 4, Math.random() * 1.2, 0.6 + Math.random() * 1.6, true); f.people.forEach(p => { p.hop = 1 }); confetti(f.index, 60) } }
        else if (f === roof) { const now = roof.group.position.y; y = falling ? falling.f.group.position.y + PITCH : roofPlaced ? now + (rest - now) * Math.min(1, dt * 8) : rest; roofPlaced = true }
        f.group.position.y = y; f.uniforms.uOrigin.value.set(0, y, 0)
        f.flash = Math.max(0, f.flash - dt * 1.4); f.uniforms.uFlash.value = f.flash * f.flash * 0.9
        const dim = f.uniforms.uDim; dim.value += ((wild && f !== street ? 0.3 : 1) - dim.value) * Math.min(1, dt * 7)
        const party = f.uniforms.uParty.value as THREE.Color[]; party.forEach((c, i) => { if (wild) c.copy(NEON[(Math.floor(beatAt) + i * 2 + f.index) % 5]).multiplyScalar((0.7 + beat * 2.6) * (f === street ? 1.4 : 1)); else c.multiplyScalar(Math.max(0, 1 - dt * 6)) })
        if (Math.abs(f.index - eyeFloor) > 5) continue
        const busy = b.levels[f.index] > 0
        for (const p of f.people) if (p) move(p, clock, beat, wild, dt, busy)
        if (f.crates) {
          // Crates by the lift: how much of a full trip is waiting here.
          const want = Math.min(12, Math.ceil(b.stock[f.index] / Math.max(1e-9, rateOf(b, f.index) * 2.2))); f.shown += (want - f.shown) * Math.min(1, dt * 9); const n = Math.min(12, Math.ceil(f.shown - 0.02)); f.crates.count = n
          for (let i = 0; i < n; i++) { const s = Math.min(1, f.shown - i), layer = Math.floor(i / 4), k = i % 4; m4.compose(probe.set(1.72 + (k % 2) * 0.33 + layer * 0.02, layer * 0.236, -0.28 - Math.floor(k / 2) * 0.3), quat.setFromEuler(euler.set(0, ((i * 7) % 5 - 2) * 0.05, 0)), one.clone().multiplyScalar(Math.max(0.01, s))); f.crates.setMatrixAt(i, m4) } f.crates.instanceMatrix.needsUpdate = true
        }
      }
      // Lift.
      cabin.position.set(LIFT_X + 0.02, b.lift.at * PITCH + 0.02, -0.25); cabinLight.uOrigin.value.copy(cabin.position)
      const boxes = b.lift.load > 0 ? Math.max(1, Math.min(8, Math.ceil(b.lift.load / capacityOf(b) * 8))) : 0; cargo.count = boxes
      for (let i = 0; i < boxes; i++) cargo.setMatrixAt(i, m4.makeTranslation(-0.17 + (i % 2) * 0.33, 0.09 + Math.floor(i / 4) * 0.236, -0.36 - Math.floor(i % 4 / 2) * 0.3)); cargo.instanceMatrix.needsUpdate = true
      // Van: parks, waits, leaves with the boxes and another one arrives.
      vanTime += dt; if (vanWay === 'park' && vanTime > 9) { vanWay = 'out'; vanTime = 0 }
      if (vanWay === 'out') { vanAt = 2.75 + vanTime * vanTime * 2.4; if (vanAt > 5.2) { vanWay = 'in'; vanTime = 0 } } else if (vanWay === 'in') { const t = Math.min(1, vanTime / 1.9); vanAt = -3.7 + 6.45 * (1 - (1 - t) ** 3); if (t >= 1) { vanWay = 'park'; vanTime = 0 } }
      const edge = Math.min(1, Math.max(0.001, Math.min((vanAt + 4.0) / 0.7, (5.3 - vanAt) / 0.7))); van.position.set(vanAt, -0.3, 1.95); van.scale.setScalar(edge); vanMesh.position.y = vanWay === 'park' ? Math.abs(Math.sin(clock * 5)) * 0.012 : Math.abs(Math.sin(clock * 21)) * 0.022
      // Street life.
      streetPeople.forEach((p, i) => { if (i < 2) { const span = 9.2, k = (clock * (0.45 + i * 0.12) + i * 5) % (span * 2), right = k < span; p.x = -4.2 + (right ? k : span * 2 - k); p.ry = right ? 1.57 : -1.57 } move(p, clock, beat, wild, dt, true); if (i < 2 && !wild) { const w = Math.sin(clock * 7 + i); p.bone.legL.rotation.x = w * 0.6; p.bone.legR.rotation.x = -w * 0.6; p.bone.armL.rotation.x = -w * 0.5; p.bone.armR.rotation.x = w * 0.5; p.bone.head.rotation.y = 0 } })
      taroWait -= dt; const way = taroTo - taro.position.x, trot = Math.abs(way) > 0.05; if (trot) taro.position.x += Math.sign(way) * Math.min(Math.abs(way), dt * 0.9); else if (taroWait < 0) { taroTo = -2.6 + Math.random() * 5; taroWait = 4 + Math.random() * 5 }
      const face = trot ? Math.sign(way) * 1.4 : 0.25; taro.rotation.y += (face - taro.rotation.y) * Math.min(1, dt * 6); taroBone.tail.rotation.y = Math.sin(clock * 14) * 0.6; taroBone.legA.rotation.x = trot ? Math.sin(clock * 15) * 0.5 : 0; taroBone.legB.rotation.x = -taroBone.legA.rotation.x; taroBone.head.rotation.x = wild ? beat * 0.4 : Math.sin(clock * 1.4) * 0.06
      // Golden record.
      golden.visible = b.discOn > 0; if (golden.visible) { const t = 1 - b.discOn / 11; golden.position.set(MID_X - 4 + t * 8, eye + 1.1 + Math.sin(t * 13) * 0.7, 1.7); golden.children[0].rotation.set(1.15 + Math.sin(clock * 3) * 0.3, clock * 2.2, 0); goldLight.uOrigin.value.copy(golden.position) }
      // Paper and dust.
      let any = false; for (let i = 0; i < BITS; i++) { const q = bit[i]; if (q.life <= 0) continue; any = true; q.life -= dt; if (q.life <= 0) { bits.setMatrixAt(i, hidden); continue } q.v.y -= (q.dust ? 0.6 : 3) * dt; q.v.multiplyScalar(1 - dt * (q.dust ? 2 : 1.5)); q.p.addScaledVector(q.v, dt); quat.setFromEuler(euler.set(clock * 5 + q.spin, q.spin, clock * 4)); const s = Math.min(1, q.life * 2.5) * (q.dust ? 1.6 : 1); m4.compose(q.p, quat, probe.set(s, s, s)); bits.setMatrixAt(i, m4) } if (any) bits.instanceMatrix.needsUpdate = true
      if (snow.visible) { const a = snow.geometry.attributes.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (0.5 + (i % 7) * 0.09); if (y < -0.3) y += 30; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(clock + i) * dt * 0.12) } a.needsUpdate = true }

      /* camera */
      const max = (limit + 0.35) * PITCH, min = 0.75
      if (focused !== null) { aim = Math.min(max, focused * PITCH + 1.05); speed = 0 } else { aim += speed * dt; speed *= Math.max(0, 1 - dt * 4.2) }
      if (aim > max) aim += (max - aim) * Math.min(1, dt * 12); if (aim < min) aim += (min - aim) * Math.min(1, dt * 12)
      eye += (aim - eye) * Math.min(1, dt * (falling ? 5 : 11)); yawNow += (yaw - yawNow) * Math.min(1, dt * 9); nearNow += (near - nearNow) * Math.min(1, dt * 7); focusNow += ((focused !== null ? 1 : 0) - focusNow) * Math.min(1, dt * 7)
      shake = Math.max(0, shake - dt * 2.6)
      const tall = width / height < 0.8, dist = spread() * nearNow * (1 - focusNow * (tall ? 0.2 : 0.3)), turn = yawNow + (reduced ? 0 : Math.sin(clock * 0.23) * 0.035), seen = 2 * dist * Math.tan(FOV * Math.PI / 360)
      target.set(MID_X + focusNow * (tall ? -0.42 : 1.5), eye - (insetBottom - insetTop) / 2 * seen + (reduced ? 0 : Math.sin(clock * 60) * shake * 0.07), -1.1)
      camera.position.set(target.x + Math.sin(turn) * Math.cos(PITCH_ANGLE) * dist, target.y + Math.sin(PITCH_ANGLE) * dist, target.z + Math.cos(turn) * Math.cos(PITCH_ANGLE) * dist); camera.lookAt(target); camera.updateMatrixWorld()

      const cover = Math.max(2.5 / SKY_W * SKY_H / 2 / (height / width) * 0.5, 1), aspect = width / height, tallBy = SKY_H / SKY_W * aspect
      layers.forEach((m, i) => { const h = Math.max(2.5, 2.3 * tallBy) * (i ? 1.06 : 1) * (cover > 0 ? 1 : 1), w = h / tallBy; m.scale.set(w, h, 1); m.position.set(-yawNow * (i ? 0.55 : 0.3), (h - 2) / 2 - (h - 2) * (1 - Math.min(1, Math.max(0, eye / (7 * PITCH)))) * (i ? 1 : 0.9) + (i ? -(eye / (7 * PITCH)) * 0.16 : 0), -1 - 0 * i) })
      renderer.clear(); renderer.render(back, flat); renderer.clearDepth(); renderer.render(scene, camera)
      // Give up sharpness before smoothness.
      void now; if (!software && ++frames > 40 && dt < 0.2) { slow = slow * 0.96 + dt * 0.04; if (slow > 0.026 && ratio > 1.1) { ratio = Math.max(1, ratio * 0.82); slow = 0.016; frames = 0; resize() } } else if (frames < 40) slow = 0.016
    },
    pick(x, y) {
      const px = x / width * 2 - 1, py = 1 - y / height * 2
      if (golden.visible) { probe.copy(golden.position).project(camera); if (Math.hypot((probe.x - px) * width / 2, (probe.y - py) * height / 2) < 54) return { disc: true } }
      ray.setFromCamera(new THREE.Vector2(px, py), camera); const t = (-0.7 - ray.ray.origin.z) / ray.ray.direction.z; ray.ray.at(t, probe)
      if (probe.x < -2.9 || probe.x > 3.9 || probe.y < -0.4) return null
      const floor = Math.max(0, Math.floor((probe.y + 0.1) / PITCH)); return floor <= Math.floor(limit) + 1 ? { floor } : null
    },
    drag(dx, dy) { if (focused === null) aim += dy / height * 2 * spread() * near * Math.tan(FOV * Math.PI / 360); yaw = Math.max(-0.62, Math.min(0.42, yaw - dx / width * 1.5)); speed = 0 },
    fling(vy) { if (focused === null) speed = Math.max(-26, Math.min(26, vy / height * 2 * spread() * Math.tan(FOV * Math.PI / 360))) },
    zoom(times) { near = Math.max(0.55, Math.min(1.7, near / times)) },
    focus(floor) { focused = floor },
    climb() { focused = null; aim = limit * PITCH; speed = 0 },
    place(floor, side) {
      probe.set(side === 'left' ? -2.3 : side === 'right' ? 2.2 : 0.1, side === 'roof' ? roof.group.position.y - 0.13 : (floors.get(FLOORS[floor]?.id)?.group.position.y ?? floor * PITCH) - 0.16, 0.1).project(camera)
      return { x: (probe.x + 1) / 2 * width, y: (1 - probe.y) / 2 * height, seen: probe.y > -1.1 && probe.y < 1.1 }
    },
    cheer(floor) { const f = floors.get(FLOORS[floor].id); if (!f) return; f.flash = Math.max(f.flash, 0.35); f.people.forEach(p => { if (p && p.hop < 0.3) p.hop = 1 }) },
    land(floor) { const f = floorOf(floor); f.group.position.y = floor * PITCH + 7; falling = { f, at: f.ready ? 0 : -0.3 }; focused = null; aim = floor * PITCH - 0.3; speed = 0 },
    party(floor) { if (floor === undefined) for (let i = 0; i <= limit; i++) confetti(i, 34); else confetti(floor, 40) },
    setInset(top, bottom) { insetTop = top; insetBottom = bottom },
    dispose() {
      workers.forEach(w => w.terminate()); jobs.clear(); for (const f of floors.values()) { dropMesh(f.room); dropMesh(f.halos); f.decals.forEach(dropMesh); f.crates?.dispose() }
      cargo.dispose(); bits.dispose(); layers.forEach(l => (l.material as THREE.MeshBasicMaterial).map?.dispose()); trash.forEach(o => o.dispose()); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
  setCity(first.tour % 3)
  return stage
}
