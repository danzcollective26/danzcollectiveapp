/** EL LOCAL in real 3D, seen from above: rooms, people, boxes and money. It only draws what the rules say. */
import * as THREE from 'three'
import { softwareGl } from '../edificio/software.ts'
import type { Baked, Mood } from '../edificio/bake.ts'
import { DOG_JOINT, sculptTaro, type DogPiece } from '../edificio/cast.ts'
import type { CastId } from '../edificio/floors.ts'
import { looseGeometry, roomUniforms, setMood, shared, type RoomUniforms } from '../edificio/materials.ts'
import { createPeople, type Person } from '../edificio/people.ts'
import { paintAtlas, type Atlas } from '../edificio/signs.ts'
import { SCENERY, SOUVENIRS } from './cities.ts'
import { cityOf, decorAt, decorOk, dropSpot, goalOf, isTired, nextPlace, payAt, rowsOf, sunSide, type Client, type Local } from './engine.ts'
import { edge, inkUniforms, printed, setInks, sticker, type InkUniforms } from './ink.ts'
import { cashOf, CENTER, COUNT, FIRST, inside, openPadOf, padOf, PLACES, ROW, stackOf, stageAt, type Point } from './local.ts'
import type { Look } from './looks.ts'
import { sculptMe } from './me.ts'
import { DECOR, NIGHTS, type CityId, type DecorId } from './more.ts'
import { DECOR_SHAPE, mark, petals, rat, tape, token, TROPHY } from './props.ts'
import { paintStencils } from './stencil.ts'
import { CREW, makePart, SIGNS, WIDE, type LocalPart } from './parts.ts'

/** Where those things go, from the middle of a room: on the floor at the back and on the wall. */
const SPOTS = [[2.28, 0, -1.55], [1.75, 1.0, -3.1]] as const
const PLAIN = { wall: 0, floor: 0 }
const NEON = ['#ff3f8e', '#4fd0ff', '#d2ff4a', '#a46bff', '#ffb83f'].map(c => new THREE.Color(c))
const FOV = 26, TILT = 0.97
const GUESTS: CastId[] = ['crowd0', 'crowd1', 'crowd2', 'crowd3', 'crowd4', 'crowd5', 'crowd6']
type Part = { group: THREE.Group; uniforms: RoomUniforms & InkUniforms; loose: THREE.ShaderMaterial; baked: THREE.ShaderMaterial; id: LocalPart; stage: number; wanted: string; ticket: number; meshes: THREE.Mesh[]; crew: (Person | undefined)[]; cast: CastId[]; flash: number; ready: boolean; place: number }
type Bundle = { from: THREE.Vector3; t: number; place: number }

export type Scene = {
  ready: Promise<void>
  render(g: Local, dt: number): void
  /** From the floor of the place to the screen, in CSS pixels. */
  spot(x: number, y: number, z: number): { x: number; y: number }
  cheer(place: number): void
  party(at?: Point, count?: number): void
  fly(place: number, amount: number): void
  /** Looks closely at the player or at a room while something is being chosen; null goes back. */
  focus(on: 'me' | number | null): void
  /** What is on the screen now, as a picture. */
  shot(): HTMLCanvasElement
  resize(): void
  dispose(): void
}

export function createScene(host: HTMLElement, reduced: boolean, onLost: () => void = () => {}): Scene | null {
  const software = softwareGl()
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: !software, powerPreference: 'high-performance' }) } catch { return null }
  const best = software ? 0.5 : Math.min(2.25, window.devicePixelRatio || 1); let fine = 0, tries = 0, ratio = best, slow = 0.016, frames = 0
  if (new URLSearchParams(location.search).has('nitido')) ratio = window.devicePixelRatio || 1
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(new THREE.Color().setStyle('#121214', THREE.LinearSRGBColorSpace))
  Object.assign(renderer.domElement.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block' }); host.append(renderer.domElement)
  const lost = (e: Event) => { e.preventDefault(); onLost() }; renderer.domElement.addEventListener('webglcontextlost', lost)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 4, 80), trash = new Set<{ dispose(): void }>(), keep = <T extends { dispose(): void }>(o: T) => { trash.add(o); return o }
  const { person, dress: clothe, move, shape, boxShape, blob, disc } = createPeople(keep, true)

  /* ---------- pieces of the place ---------- */
  let atlas: Atlas | null = null
  const posters = keep(new THREE.MeshBasicMaterial({ transparent: true, color: '#efe6e6' })), tubes = keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }))
  const parts = new Map<string, Part>(); let paper = '#f3f0e8', town: CityId = 'madrid'
  const partAt = (key: string, x: number, z: number, place: number) => {
    let p = parts.get(key); if (p) return p
    const uniforms = { ...roomUniforms(), ...inkUniforms() }, group = new THREE.Group(); group.position.set(x, 0, z); group.visible = false; if (place < 0) uniforms.uReal.value = 1; scene.add(group); uniforms.uOrigin.value.copy(group.position)
    p = { group, uniforms, loose: keep(sticker(uniforms)), baked: keep(printed(uniforms)), id: 'suelo', stage: 0, wanted: '', ticket: 0, meshes: [], crew: [], cast: [], flash: 0, ready: false, place }; parts.set(key, p); return p
  }
  const strip = (p: Part) => { p.meshes.splice(0).forEach(m => { m.removeFromParent(); m.geometry.dispose() }) }
  function dress(p: Part, id: LocalPart, stage: number, { position, normal, albedo, finish, light, party, index }: Baked, mood: Mood) {
    const grown = p.ready && p.id === id && stage > p.stage, opened = p.ready && p.id === 'obra' && id !== 'obra'; strip(p); p.id = id; p.stage = stage
    const g = new THREE.BufferGeometry(), put = (name: string, a: THREE.TypedArray) => g.setAttribute(name, new THREE.BufferAttribute(a, 4, true))
    g.setAttribute('position', new THREE.BufferAttribute(position, 3)); put('normal', normal); put('albedo', albedo); put('finish', finish); put('light', light); put('party', party); g.setIndex(new THREE.BufferAttribute(index, 1)); setMood(p.uniforms, mood)
    setInks(p.uniforms, { ink: '#121214', tone: id === 'obra' ? '#3c3b40' : PLACES[p.place]?.color ?? '#57555a', paper }); p.meshes.push(new THREE.Mesh(g, p.baked)); p.group.add(...p.meshes)
    const place = PLACES[p.place]
    if (place && id !== 'obra') {
      for (const d of SIGNS[place.id] ?? []) if (atlas && (d.from ?? 0) <= stage) {
        const [u, v, w, h] = atlas.at[d.art], q = new THREE.PlaneGeometry(d.w, d.h), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * w, v + uv.getY(i) * h)
        const m = new THREE.Mesh(q, d.neon ? tubes : posters); m.position.set(d.x * place.side, d.y, d.z); m.rotation.y = (d.ry ?? 0) * place.side; m.renderOrder = d.neon ? 4 : 2; p.group.add(m); p.meshes.push(m)
      }
    }
    if (grown || opened) { p.flash = 1; if (place) burst(padOf(p.place), 46) }
    p.ready = true; p.group.visible = true
  }
  let tickets = 0, done = () => {}
  const jobs = new Map<number, { p: Part; id: LocalPart; stage: number; mirror: boolean; paint: typeof PLAIN }>(), workers: Worker[] = []
  const finish = (ticket: number, baked: Baked, mood: Mood) => { const j = jobs.get(ticket); if (!j) return; jobs.delete(ticket); if (j.p.ticket === ticket) dress(j.p, j.id, j.stage, baked, mood); if (![...parts.values()].some(p => !p.ready)) done() }
  const local = (ticket: number) => { const j = jobs.get(ticket); if (j) { const { baked, mood } = makePart(j.id, j.stage, j.mirror, town, j.paint); finish(ticket, baked, mood) } }
  const giveUp = () => { workers.splice(0).forEach(w => w.terminate()); for (const t of [...jobs.keys()]) local(t) }
  try { for (let i = 0; i < 2; i++) { const w = new Worker(new URL('./bake.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = e => finish(e.data.ticket, e.data.baked, e.data.mood); w.onerror = giveUp; workers.push(w) } } catch { workers.length = 0 }
  function ask(p: Part, id: LocalPart, stage: number, mirror: boolean, paint = PLAIN) {
    const wanted = `${id}${stage}${p.place < 0 ? town : `${paint.wall}/${paint.floor}`}`; if (p.wanted === wanted) return
    p.wanted = wanted; p.ticket = ++tickets; jobs.set(p.ticket, { p, id, stage, mirror, paint })
    if (workers.length) workers[p.ticket % workers.length].postMessage({ id, stage, mirror, city: town, paint, ticket: p.ticket }); else { const t = p.ticket; setTimeout(() => local(t), 0) }
  }

  /* ---------- whoever walks ---------- */
  const cut = { crew: keep(edge('#f3f0e8')), me: keep(edge('#d9ff6b', 0.05)), vip: keep(edge('#ffd24a', 0.045)) }
  const air = { ...roomUniforms(), ...inkUniforms() }; setMood(air, { lamps: [{ p: [-3, 3.4, 1.5], color: '#ffd9a8', power: 6.5 }, { p: [3, 3.4, 1], color: '#ffd0a0', power: 6.5 }, { p: [0, 3.6, -4], color: '#ffc8e8', power: 5 }, { p: [0, 3.2, 4], color: '#ffe0b8', power: 5 }], sky: '#e6dcff', ground: '#a87a86', fill: 0.55 })
  const skin = keep(sticker(air)), world = new THREE.Group(); scene.add(world)
  const me = person(world, skin, 'jefe', { x: 0, z: 0, act: 'stand' }, cut.me), courier = person(world, skin, 'baul', { x: 0, z: 0, act: 'stand' }, cut.crew); me.root.scale.multiplyScalar(1.06)
  let worn = '{}'; const wear = (look: Look) => { const now = JSON.stringify(look); if (now !== worn) { worn = now; clothe(me, sculptMe(look)) } }
  const guests = new Map<number, Person>()
  const taro = new THREE.Group(), bone = {} as Record<DogPiece, THREE.Mesh>, dog = sculptTaro(); world.add(taro)
  for (const k of Object.keys(dog) as DogPiece[]) { const m = new THREE.Mesh(keep(looseGeometry(dog[k])), skin); m.position.set(...DOG_JOINT[k]); m.add(new THREE.Mesh(m.geometry, cut.crew)); taro.add(m); bone[k] = m }
  const shadow = new THREE.Mesh(disc, blob); shadow.scale.set(0.6, 1, 0.85); shadow.position.y = 0.02; taro.add(shadow); taro.position.set(0.6, 0, 1.6)

  /* ---------- boxes, money, marks and arrow ---------- */
  const many = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, skin, n); m.frustumCulled = false; m.count = 0; world.add(m); return m }
  const boxes = many(boxShape, 200), rims = new THREE.InstancedMesh(boxShape, keep(edge('#121214', 0.03)), 200), bills = many(shape(token), 300)
  // Every box with its own line round it, or a pile seen from above is a single strip.
  rims.instanceMatrix = boxes.instanceMatrix; rims.frustumCulled = false; world.add(rims)
  const flying: Bundle[] = []
  const ringShape = shape(mark)
  const padMaterial = (color: string) => keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false }))
  const pads = PLACES.map((_, i) => { const m = new THREE.Mesh(ringShape, padMaterial('#d9ff6b')), at = padOf(i); m.position.set(at.x, 0.01, at.z); m.renderOrder = 1; world.add(m); return m })
  const openPad = new THREE.Mesh(ringShape, padMaterial('#d9ff6b')); openPad.renderOrder = 1; world.add(openPad)
  const plate = keep(new THREE.PlaneGeometry(1.24, 1.24)), floors = pads.map((_, i) => { const m = new THREE.Mesh(plate, padMaterial('#121214')); m.rotation.x = -Math.PI / 2; m.renderOrder = 1; m.position.set(padOf(i).x, 0.008, padOf(i).z); world.add(m); return m })
  const openFill = new THREE.Mesh(plate, padMaterial('#d9ff6b')); openFill.rotation.x = -Math.PI / 2; openFill.renderOrder = 1; world.add(openFill)
  const needle = new THREE.Mesh(shape(s => { for (const k of [-1, 1]) s.box('#d9ff6b', 0.09, 0.02, 0.32, k * 0.085, 0.02, 0, { glow: 1, r: 0, ry: k * -0.75 }) }), skin); world.add(needle)
  const barrier = new THREE.Mesh(shape(tape), skin); world.add(barrier)

  /* ---------- floor paint, scenery and things that happen ---------- */
  let stencils: ReturnType<typeof paintStencils> | null = null
  const painted = keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: '#f3f0e8', opacity: 0.82 })), marks: { m: THREE.Mesh; row: number; place: number }[] = []
  const paintFloor = () => {
    stencils = paintStencils(); painted.map = keep(stencils.texture); painted.needsUpdate = true
    const put = (art: string, x: number, z: number, w: number, h: number, row: number, place = -1, turn = 0) => { const [u, v, uw, vh] = stencils!.at[art], q = keep(new THREE.PlaneGeometry(w, h)), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * uw, v + uv.getY(i) * vh); const m = new THREE.Mesh(q, painted); m.rotation.set(-Math.PI / 2, 0, turn); m.position.set(x, 0.006, z); world.add(m); marks.push({ m, row, place }) }
    PLACES.forEach((p, i) => { put(p.id, -p.side * 2.35, -p.row * ROW + 1.66, 2.3, 0.67, p.row, i) }); put('danz', 0, -3.1, 3.4, 1.24, 0, -1, Math.PI / 2)
    for (let r = 1; r < Math.ceil(COUNT / 2); r++) put(r % 2 ? 'flor' : 'danz', 0, -r * ROW - 2.6, r % 2 ? 1.25 : 3.4, r % 2 ? 1.25 : 1.24, r, -1, Math.PI / 2)
  }
  const scenery = new Map<DecorId, THREE.Mesh>()
  const vermin = new THREE.Mesh(shape(rat), skin); vermin.add(new THREE.Mesh(vermin.geometry, cut.me)); vermin.visible = false; world.add(vermin)
  const parcel = new THREE.Mesh(shape(s => { s.box('#ff789f', 0.55, 0.42, 0.55, 0, 0, 0, { r: 0.02 }).box('#f3f0e8', 0.12, 0.43, 0.56, 0, 0, 0, { r: 0 }).box('#f3f0e8', 0.56, 0.43, 0.12, 0, 0, 0, { r: 0 }); s.group(0, 0.43, 0, 0, () => petals(s, '#d9ff6b', '#121214', 0.17, 0.05)) }), skin); parcel.add(new THREE.Mesh(parcel.geometry, cut.me)); parcel.visible = false; world.add(parcel)
  const trophies = NIGHTS.map((n, i) => { const m = new THREE.Mesh(shape(TROPHY[n.id]), skin), k = i % 2 ? 1 : -1; m.add(new THREE.Mesh(m.geometry, cut.vip)); m.position.set(k * (1.95 + Math.floor(i / 2) * 1.15), 0.52, 2.45); m.scale.setScalar(1.25); m.visible = false; world.add(m); return m })
  const spotMark = new THREE.Mesh(ringShape, padMaterial('#d9ff6b')); spotMark.renderOrder = 1; spotMark.visible = false; world.add(spotMark)
  // Snow of New York: it falls in front of the camera and never touches the rules.
  const FLAKES = 90, snow = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(0.05, 0.05)), keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false })), FLAKES); snow.frustumCulled = false; snow.visible = false; scene.add(snow)
  const visitors = new Map<string, Person>(), visitor = (id: CastId) => { let p = visitors.get(id); if (!p) { p = person(world, skin, id, { x: 0, z: 0, act: 'stand' }, cut.me); visitors.set(id, p) } return p }

  // Beams of the DROP: five cones of light that sweep the place, one draw call.
  const BEAMS = 5, beamShape = keep(new THREE.ConeGeometry(1, 1, 20, 1, true)); beamShape.translate(0, -0.5, 0)
  const beams = new THREE.InstancedMesh(beamShape, keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })), BEAMS); beams.frustumCulled = false; beams.visible = false; beams.renderOrder = 6; scene.add(beams); for (let i = 0; i < BEAMS; i++) beams.setColorAt(i, NEON[i])
  // Something of each city inside the rooms, all of it in two draw calls.
  const gifts = [0, 1].map(() => { const m = new THREE.InstancedMesh(shape(SOUVENIRS.madrid[0]), skin, COUNT); m.frustumCulled = false; m.count = 0; world.add(m); return m }); let given = ''

  /* ---------- paper ---------- */
  const BITS = 220, bits = new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(0.09, 0.14)), keep(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), BITS); bits.frustumCulled = false; scene.add(bits)
  const bit = Array.from({ length: BITS }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), spin: 0 })), hidden = new THREE.Matrix4().makeScale(0, 0, 0); let nextBit = 0
  for (let i = 0; i < BITS; i++) { bits.setMatrixAt(i, hidden); bits.setColorAt(i, NEON[i % 5]) }
  const burst = (at: Point, count: number) => { if (reduced) return; for (let i = 0; i < count; i++) { const b = bit[nextBit = (nextBit + 1) % BITS]; b.life = 1.6 + Math.random(); b.p.set(at.x + (Math.random() - 0.5) * 1.6, 0.8 + Math.random(), at.z - 0.6 + (Math.random() - 0.5)); b.v.set((Math.random() - 0.5) * 3.4, 2.4 + Math.random() * 2.4, (Math.random() - 0.5) * 3); b.spin = Math.random() * 9 } }

  /* ---------- camera ---------- */
  let aim: 'me' | number | null = null, zoom = 1, lift = 0, aside = 0, width = 1, height = 1, clock = 0, near = 0, placed = false, mine: Point = { x: 0, z: 1 }
  let was = false, punch = 0
  const eye = new THREE.Vector3(0, 0, 0), probe = new THREE.Vector3(), m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), euler = new THREE.Euler()
  const resize = () => { const r = host.getBoundingClientRect(); width = Math.max(1, r.width); height = Math.max(1, r.height); renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); const tan = Math.tan(FOV * Math.PI / 360); near = Math.max((height < 480 ? 6.6 : 9.2) / 2 / tan, 7.6 / 2 / tan / camera.aspect) }
  resize()
  const stack = (m: THREE.InstancedMesh, x: number, y: number, z: number, ry = 0, size = 1) => { if (m.count >= m.instanceMatrix.count) return; m.setMatrixAt(m.count++, m4.compose(probe.set(x, y, z), quat.setFromEuler(euler.set(0, ry, 0)), one.setScalar(size))) }
  const tower = (p: Person, n: number) => { const s = p.root.scale.x, a = p.root.rotation.y; for (let i = 0; i < n; i++) stack(boxes, p.root.position.x + Math.sin(a) * 0.36 * s, 0.62 * s + p.hip.position.y + i * 0.235 * 0.86 + (p.act === 'haul' ? Math.sin(clock * 11 + i * 0.5) * 0.006 * i : 0), p.root.position.z + Math.cos(a) * 0.36 * s, a + ((i * 5) % 3 - 1) * 0.08, 0.86) }

  const ready = new Promise<void>(resolve => { done = resolve })
  const paint = paintAtlas().then(a => { atlas = a; paintFloor(); posters.map = tubes.map = keep(a.texture); posters.needsUpdate = tubes.needsUpdate = true })

  return {
    ready: paint.then(() => ready), resize,
    shot() { const c = document.createElement('canvas'), from = renderer.domElement; c.width = from.width; c.height = from.height; renderer.render(scene, camera); c.getContext('2d')?.drawImage(from, 0, 0); return c },
    party: (at, count = 60) => burst(at ?? mine, count),
    cheer(place) { const p = parts.get(`p${place}`); if (p) { p.flash = Math.max(p.flash, 0.4); p.crew.forEach(c => { if (c && c.hop < 0.3) c.hop = 1 }) } },
    focus(on) { aim = on },
    fly(place, amount) { const at = cashOf(place), n = Math.min(14, 2 + Math.ceil(amount)); for (let i = 0; i < n; i++) flying.push({ from: new THREE.Vector3(at.x + (Math.random() - 0.5) * 0.7, 0.1 + i * 0.05, at.z + (Math.random() - 0.5) * 0.5), t: -i * 0.035, place }) },
    spot(x, y, z) { probe.set(x, y, z).project(camera); return { x: (probe.x + 1) / 2 * width, y: (1 - probe.y) / 2 * height } },
    render(g, dt) {
      if (!atlas) return
      clock += dt; const city = cityOf(g), look = SCENERY[city.id]
      if (town !== city.id || !placed) {
        town = city.id; paper = city.paper; for (const p of parts.values()) (p.uniforms.uPaper.value as THREE.Color).setStyle(paper, THREE.LinearSRGBColorSpace)
        painted.color.setStyle(look.stencil, THREE.LinearSRGBColorSpace); renderer.setClearColor(new THREE.Color().setStyle(look.back, THREE.LinearSRGBColorSpace)); air.uTint.value.set(...look.tint.map(v => 1 + (v - 1) * 0.35))
      }
      wear(g.look); const sun = sunSide(g)
      const rows = rowsOf(g), wild = g.drop > 0, beatAt = clock * 124 / 60, beat = (1 - beatAt % 1) ** 2.4; shared.uBeat.value = beat; mine = g.me

      /* camera first: what is near gets lit first */
      const tan = Math.tan(FOV * Math.PI / 360), seen = near * tan * 2 * camera.aspect, side = Math.max(0, WIDE + 0.5 - seen / 2); let tx = Math.max(-side, Math.min(side, g.me.x)), tz = Math.max(-(rows - 1) * ROW - 0.9, Math.min(-0.9, g.me.z - 1.7)), ease = placed ? Math.min(1, dt * 6) : 1; placed = true
      // Choosing clothes or paint: closer, and higher on the screen, because the sheet covers the lower half (on a wide screen, the right side).
      const room = typeof aim === 'number' ? PLACES[aim] : null, wide = camera.aspect > 1.1; zoom += ((aim === 'me' ? 0.4 : room ? wide ? 0.62 : 0.86 : 1) - zoom) * ease; lift += ((aim === null ? 0 : wide ? aim === 'me' ? -0.35 : 0.2 : aim === 'me' ? 1.15 : 1.9) - lift) * ease; aside += ((aim !== null && wide ? seen * zoom * 0.2 : 0) - aside) * ease
      if (aim === 'me') { tx = g.me.x; tz = g.me.z } else if (room) { tx = -room.side * CENTER; tz = -room.row * ROW - 1.3 }
      eye.x += (tx - eye.x) * ease; eye.z += (tz - eye.z) * ease
      { if (wild && !was) punch = 1; was = wild; punch = Math.max(0, punch - dt * 1.8); const kick = reduced ? 1 : 1 - punch * punch * 0.13 - (wild ? beat * 0.012 : 0), d = near * zoom * kick, x = eye.x + aside + (reduced ? 0 : Math.sin(clock * 53) * punch * 0.06), z = eye.z + lift; camera.position.set(x, Math.sin(TILT) * d + 0.4, z + Math.cos(TILT) * d); camera.lookAt(x, 0.4, z) } camera.updateMatrixWorld(); air.uOrigin.value.set(eye.x, 0, eye.z)

      for (let r = 0; r < rows; r++) ask(partAt(`r${r}`, 0, -r * ROW, -1), r ? 'suelo' : 'entrada', 0, false)
      PLACES.forEach((place, i) => {
        const key = `p${i}`; if (place.row >= rows) return
        const p = partAt(key, -place.side * CENTER, -place.row * ROW, i), level = g.rooms[i].level; ask(p, level ? place.id : 'obra', level ? stageAt(level) : 0, place.side < 0, level ? g.paint[i] : PLAIN)
        if (p.id === 'obra' || !p.ready) return
        const staff = g.rooms[i].staff
        CREW[place.id].forEach((s, k) => {
          // The first of the list is whoever works here today.
          const here = staff > 0 && s.from <= p.stage, id = k || i === 1 ? s.id : PLACES[g.posts[i]].cast
          if (p.crew[k] && p.cast[k] !== id) { p.crew[k]!.root.removeFromParent(); p.crew[k] = undefined }
          if (here && !p.crew[k]) { p.cast[k] = id; p.crew[k] = person(p.group, p.loose, id, { ...s, x: s.x * place.side, ry: (s.ry ?? 0) * place.side }, cut.crew); p.crew[k]!.hop = 1 } else if (!here && p.crew[k]) { p.crew[k]!.root.removeFromParent(); p.crew[k] = undefined }
        })
      })
      // A new game after a long one: the rooms that no longer exist go away.
      for (const [key, p] of parts) if ((p.place >= 0 ? PLACES[p.place].row : Number(key.slice(1))) >= rows) { strip(p); p.crew.forEach(c => c?.root.removeFromParent()); p.group.removeFromParent(); parts.delete(key) }
      for (const p of parts.values()) {
        p.flash = Math.max(0, p.flash - dt * 1.4); p.uniforms.uFlash.value = p.flash * p.flash * 0.7; const dim = p.uniforms.uDim; dim.value += ((wild ? 0.2 : g.event?.kind === 'apagon' && g.event.place === p.place ? 0.1 : p.id === 'obra' ? 0.85 : 1) - dim.value) * Math.min(1, dt * 7)
        { const side = p.place >= 0 ? PLACES[p.place].side : 0, warm = sun && side ? side === sun ? 1.24 : 0.84 : 1, t = p.uniforms.uTint.value as THREE.Vector3, soft = p.place < 0 ? 1 : 0.55, k = Math.min(1, dt * 3); t.x += (1 + (look.tint[0] - 1) * soft + (warm - 1) - t.x) * k; t.y += (1 + (look.tint[1] - 1) * soft + (warm - 1) * 0.85 - t.y) * k; t.z += (1 + (look.tint[2] - 1) * soft + (warm - 1) * 0.35 - t.z) * k }
        const lights = p.uniforms.uParty.value as THREE.Color[]; lights.forEach((c, i) => { if (wild) c.copy(NEON[(Math.floor(beatAt) + i * 2 + Math.max(0, p.place)) % 5]).multiplyScalar(0.9 + beat * 3); else c.multiplyScalar(Math.max(0, 1 - dt * 6)) })
        const i = p.place; if (i < 0 || p.id === 'obra') continue
        const out = g.event?.kind === 'apagon' && g.event.place === i, busy = out ? false : i === 0 ? g.desk > 0 : g.clients.some(c => c.place === i && c.state === 'wait' && c.paid), asleep = isTired(g, i)
        p.crew.forEach((c, k) => { if (!c) return; const post = CREW[PLACES[i].id][k]; c.act = asleep && !wild ? 'sleep' : busy || k ? post.act : 'stand'; move(c, clock, beat, wild, dt, busy) })
      }

      boxes.count = bills.count = 0
      // The player, with the boxes in their arms and Taro behind.
      const walker = (p: Person, at: Point & { ry: number; walking: boolean }, carry: number) => { p.x = at.x; p.z = at.z; const turn = Math.atan2(Math.sin(at.ry - p.ry), Math.cos(at.ry - p.ry)); p.ry += turn; p.act = at.walking ? carry ? 'haul' : 'walk' : carry ? 'hold' : 'stand'; move(p, clock, beat, false, dt, true) }
      walker(me, aim === 'me' ? { ...g.me, ry: Math.sin(clock * 0.8) * 0.9, walking: false } : g.me, g.me.carry || (g.holding ? 1 : 0)); if (!g.holding) tower(me, g.me.carry)
      courier.root.visible = g.rooms[1].staff > 0
      if (courier.root.visible) { walker(courier, g.courier, g.courier.carry); if (isTired(g, 1) && !g.courier.walking) { courier.act = 'sleep'; move(courier, clock, beat, false, 0, true) } tower(courier, g.courier.carry) }
      const back = { x: g.me.x - Math.sin(me.ry) * 0.95, z: g.me.z - Math.cos(me.ry) * 0.95 }, dx = back.x - taro.position.x, dz = back.z - taro.position.z, away = Math.hypot(dx, dz), trot = away > 0.35
      if (trot) { const v = Math.min(away, dt * Math.max(2.2, away * 3.4)); taro.position.x += dx / away * v; taro.position.z += dz / away * v }
      const face = trot ? Math.atan2(dx, dz) : Math.atan2(g.me.x - taro.position.x, g.me.z - taro.position.z); taro.rotation.y += Math.atan2(Math.sin(face - taro.rotation.y), Math.cos(face - taro.rotation.y)) * Math.min(1, dt * 9); bone.tail.rotation.y = Math.sin(clock * 14) * 0.6; bone.legA.rotation.x = trot ? Math.sin(clock * 17) * 0.55 : 0; bone.legB.rotation.x = -bone.legA.rotation.x
      // Clients.
      const alive = new Set<number>()
      for (const c of g.clients) {
        alive.add(c.id); let p = guests.get(c.id)
        if (!p) { p = person(world, skin, c.vip ? 'vip' : GUESTS[c.look % GUESTS.length], { x: c.x, z: c.z, ry: c.ry, act: 'walk' }, c.vip ? cut.vip : cut.crew); p.root.rotation.y = c.ry; guests.set(c.id, p) }
        const moving = c.state === 'queue' ? c.walking : c.state !== 'wait', turn = Math.atan2(Math.sin(c.ry - p.ry), Math.cos(c.ry - p.ry)); p.x = c.x; p.z = c.z; p.ry += turn; p.act = moving ? 'walk' : actOf(c); move(p, clock, beat, wild && !moving, dt, true)
        const edge = Math.max(0.01, Math.min(1, (4.6 - c.z) / 0.5 + 0.01)); p.root.scale.setScalar(edge * (c.vip ? 1.16 : 1.05))
      }
      // Alone in front of the mirror.
      if (aim === 'me') courier.root.visible = false; for (const p of guests.values()) p.root.visible = aim !== 'me'; taro.visible = aim !== 'me'
      for (const [id, p] of guests) if (!alive.has(id)) { p.root.removeFromParent(); guests.delete(id) }

      // Boxes in Envíos and in each station; money on the floor.
      const pile = (i: number, n: number, wide: number) => { const at = stackOf(i); for (let k = 0; k < Math.min(24, n); k++) { const layer = Math.floor(k / wide), c = k % wide; stack(boxes, at.x + (wide > 2 ? c % 3 - 1 : -c) * 0.35 * PLACES[i].side, layer * 0.236, at.z - Math.floor(c / 3) * 0.33, 0) } }
      pile(1, g.boxes, 6)
      const next = nextPlace(g), goal = goalOf(g)?.at(g) ?? null
      PLACES.forEach((_, i) => {
        const r = g.rooms[i], ring = pads[i], plate = floors[i]; ring.visible = plate.visible = r.level > 0; if (!r.level) return
        if (i >= FIRST) {
          pile(i, r.stock, r.stock > 5 ? 2 : 1); const at = cashOf(i), n = r.cash > 0 ? Math.min(30, Math.max(1, Math.round(r.cash / payAt(g, i) * 2))) : 0
          for (let k = 0; k < n; k++) { const q = k % 6, layer = Math.floor(k / 6); stack(bills, at.x + (q % 3 - 1) * 0.42 + Math.sin(k * 7) * 0.03, 0.004 + layer * 0.056, at.z + (q < 3 ? -0.2 : 0.2) + Math.cos(k * 5) * 0.03, k * 0.7) }
        }
        const calls = i === 0 ? g.clients.some(c => c.state === 'queue' && !c.walking) && !r.staff : i > 1 && g.clients.some(c => c.state === 'wait' && c.place === i && (r.stock > 0 || c.paid) && (!r.staff || c.vip)), m = ring.material as THREE.MeshBasicMaterial
        const on = Math.hypot(g.me.x - ring.position.x, g.me.z - ring.position.z) < 0.95; m.opacity += ((on || calls ? 1 : 0.7) - m.opacity) * Math.min(1, dt * 12); ring.scale.setScalar(on ? 1.12 : calls ? 1.1 + Math.sin(clock * 6) * 0.05 : 1); { const q = plate.material as THREE.MeshBasicMaterial; q.color.set(on ? '#d9ff6b' : '#121214'); q.opacity = on ? 0.6 : 0.72 }
      })
      openPad.visible = openFill.visible = next !== null
      if (next !== null) { const at = openPadOf(next), share = g.opening / PLACES[next].open, rich = g.loops + g.opening >= PLACES[next].open; openPad.position.set(at.x, 0.01, at.z); openPad.scale.setScalar(1.25 + (rich ? Math.sin(clock * 6) * 0.07 : 0)); (openPad.material as THREE.MeshBasicMaterial).opacity = rich ? 1 : 0.45; openFill.position.set(at.x, 0.012, at.z); openFill.scale.set(1.2, Math.max(0.001, share * 1.2), 1); openFill.position.z += (1 - share) * 0.74; (openFill.material as THREE.MeshBasicMaterial).opacity = 0.6 }
      for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t += dt * 2.6; if (f.t >= 1) { flying.splice(i, 1); continue } const t = Math.max(0, f.t), k = t * t; stack(bills, f.from.x + (g.me.x - f.from.x) * k, f.from.y + (0.8 - f.from.y) * k + Math.sin(t * Math.PI) * 0.7, f.from.z + (g.me.z - f.from.z) * k, clock * 6 + i, 1 - k * 0.4) }
      rims.count = boxes.count; boxes.instanceMatrix.needsUpdate = bills.instanceMatrix.needsUpdate = true

      needle.visible = false
      if (goal) { const d = Math.hypot(goal.x - g.me.x, goal.z - g.me.z); if (d > 2.2) { needle.visible = true; const way = heading(g.me, goal); needle.rotation.y = way + Math.PI; needle.position.set(g.me.x + Math.sin(way) * 0.95, 0.03, g.me.z + Math.cos(way) * 0.95) } }
      barrier.position.set(0, 0, -(rows - 1) * ROW - 1.05)

      for (const { m, row, place } of marks) m.visible = row < rows && (place < 0 ? row < rows - 1 || row === 0 && rows > 1 : g.rooms[place].level > 0)
      for (const d of DECOR) {
        let m = scenery.get(d.id); const at = decorAt(g, d.id), held = g.holding === d.id, here = g.decor.includes(d.id) && (held || Math.round((1.3 - at.z) / ROW) < rows)
        if (here && !m) { m = new THREE.Mesh(shape(DECOR_SHAPE[d.id]), skin); m.add(new THREE.Mesh(m.geometry, cut.crew)); world.add(m); scenery.set(d.id, m) }
        if (m) { m.visible = here; if (held) m.position.set(g.me.x, 1.45, g.me.z); else m.position.set(at.x, 0, at.z); if (d.id === 'bola') m.rotation.y = clock * 0.5; m.scale.setScalar(1 + (d.id === 'bafles' || wild ? beat * 0.05 : 0)) }
      }
      spotMark.visible = g.holding !== null; if (g.holding) { const at = dropSpot(g); spotMark.position.set(at.x, 0.015, at.z); (spotMark.material as THREE.MeshBasicMaterial).color.set(decorOk(g, g.holding, at) ? '#d9ff6b' : '#ff4a5e') }
      trophies.forEach((m, i) => { m.visible = g.wins[NIGHTS[i].id] > 0 })
      snow.visible = city.id === 'nuevayork' && !reduced
      if (snow.visible) { for (let i = 0; i < FLAKES; i++) { const t = (clock * (0.16 + (i % 7) * 0.02) + i * 0.618) % 1; snow.setMatrixAt(i, m4.compose(probe.set(eye.x + ((i * 0.377) % 1 - 0.5) * 12 + Math.sin(clock + i) * 0.3, 4.2 * (1 - t), eye.z + ((i * 0.731) % 1 - 0.5) * 12), camera.quaternion, one.setScalar(0.7 + (i % 3) * 0.4))) } snow.instanceMatrix.needsUpdate = true }
      const e = g.event; vermin.visible = e?.kind === 'rata'; parcel.visible = e?.kind === 'paquete'
      if (e?.kind === 'rata') { vermin.position.set(e.x, Math.abs(Math.sin(clock * 16)) * 0.07, e.z); vermin.rotation.set(0, e.ry, Math.sin(clock * 16) * 0.1); vermin.scale.setScalar(1.35) }
      if (e?.kind === 'paquete') { parcel.position.set(e.x, Math.abs(Math.sin(clock * 3)) * 0.18, e.z); parcel.rotation.y = clock * 0.8 }
      const guest: CastId | null = !e ? null : e.kind === 'vecino' ? 'crowd5' : (['baul', 'leon', 'alpi'] as const).find(k => k === e.kind) ?? null; if (guest) visitor(guest)
      for (const [id, p] of visitors) { p.root.visible = id === guest; if (p.root.visible && e) { p.x = e.x; p.z = e.z; p.ry = e.ry; p.act = guest === 'baul' ? 'drink' : guest === 'crowd5' ? 'sing' : 'stand'; move(p, clock, beat, wild, dt, true) } }

      const light = beams.material as THREE.MeshBasicMaterial; light.opacity += ((wild ? 0.1 + (reduced ? 0.02 : beat * 0.12) : 0) - light.opacity) * Math.min(1, dt * 9); beams.visible = light.opacity > 0.004
      if (beams.visible) { const sway = reduced ? 0.3 : clock; for (let i = 0; i < BEAMS; i++) beams.setMatrixAt(i, m4.compose(probe.set(eye.x + (i - 2) * 1.9, 5.4, eye.z - 1.5 + (i % 2) * 1.6), quat.setFromEuler(euler.set(Math.sin(sway * 1.3 + i * 1.9) * 0.45, 0, Math.sin(sway * 1.7 + i * 1.3) * 0.5)), one.set(1.15, 6.6, 1.15))); beams.instanceMatrix.needsUpdate = true }
      const now = `${city.id}${g.rooms.map(r => r.level ? 1 : 0).join('')}`
      if (now !== given) { given = now; gifts.forEach((m, k) => { m.geometry = shape(SOUVENIRS[city.id][k]); m.count = 0; g.rooms.forEach((r, i) => { if (!r.level) return; const at = inside(i, SPOTS[k][0], SPOTS[k][2]); m.setMatrixAt(m.count++, m4.compose(probe.set(at.x, SPOTS[k][1], at.z), quat.identity(), one.setScalar(1))) }); m.instanceMatrix.needsUpdate = true }) }

      let any = false; for (let i = 0; i < BITS; i++) { const q = bit[i]; if (q.life <= 0) continue; any = true; q.life -= dt; if (q.life <= 0 || q.p.y < 0) { q.life = 0; bits.setMatrixAt(i, hidden); continue } q.v.y -= 5 * dt; q.v.multiplyScalar(1 - dt * 1.3); q.p.addScaledVector(q.v, dt); bits.setMatrixAt(i, m4.compose(q.p, quat.setFromEuler(euler.set(clock * 5 + q.spin, q.spin, clock * 4)), one.setScalar(Math.min(1, q.life * 2.5)))) } if (any) bits.instanceMatrix.needsUpdate = true

      renderer.render(scene, camera)
      // Give up sharpness before smoothness.
      if (!software && ++frames > 40 && dt < 0.2) { slow = slow * 0.96 + dt * 0.04; if (slow > 0.026 && ratio > 1.1) { ratio = Math.max(1, ratio * 0.82); slow = 0.016; frames = 0; fine = 0; resize() }
        // Two smooth minutes give one step back, twice at most: it does not go up and down for ever.
        else if (ratio < best && tries < 2 && (fine = slow < 0.0185 ? fine + dt : 0) > 120) { tries++; fine = 0; frames = 0; ratio = Math.min(best, ratio / 0.82); resize() } }
    },
    dispose() { renderer.domElement.removeEventListener('webglcontextlost', lost); workers.forEach(w => w.terminate()); jobs.clear(); for (const p of parts.values()) strip(p); for (const m of [boxes, rims, bills, bits, snow, beams, ...gifts]) m.dispose(); trash.forEach(o => o.dispose()); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove() },
  }
}
/** Towards a place of another row one goes through the aisle first. */
function heading(from: Point, to: Point) { const same = Math.abs(from.z - to.z) < 2.6 || Math.abs(from.x) < 0.8, x = same ? to.x : 0, z = same ? to.z : from.z; const near = Math.abs(from.x) < 0.8 && Math.abs(from.z - to.z) > 1.6; return near ? Math.atan2(0, to.z - from.z) : Math.atan2(x - from.x, z - from.z) }
/** What a client does while being served. */
const actOf = (c: Client) => c.state !== 'wait' || !c.paid ? 'stand' as const : (['sing', 'stand', 'dance', 'stand', 'stand', 'dance'] as const)[(c.place - FIRST) % (COUNT - FIRST)]
