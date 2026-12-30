/**
 * OPERACIÓN BAFLE · the picture. Draws the state of engine.ts and never changes it. The same scene has two
 * looks: full 3D, and `pixel`, painted small with few colours and a dither, like the arcade boards of the 90s.
 */
import * as THREE from 'three'
import { scan } from './bosses'
import { guarding, BOSS_BOX, GROOVE, GUST, SWEEP, VENT, barrier, blowing, dark, drill, wading, gust, jet, live, stuck, windAt, windup, type EnemyKind, type Foe, type Fx, type Game, type HeroId, type WeaponId } from './engine'
import { Person, castReady, crowdInk, releaseCasts, type Who, type PoseIn } from './crowd3d'
import { buildGarage } from './garage3d'
import type { LevelId, SweepKind } from './level'
import { buildMetro } from './metro3d'
import { buildRoof } from './roof3d'
import { buildStreet, sign } from './street3d'
import * as T from './things3d'
import { AIR, CLUB, createGlow, puffMaterial } from './paint3d'
import { createSparks, type Sparks } from '../effekseer'

export type LookId = '3d' | 'pixel'
export interface Stage { /** Units of street that fit across. */ view: number; resize(w: number, h: number): void; /** `beats`: music played, in beats; without it the stage keeps its own time. */ render(g: Game, dt: number, beats?: number): void; effect(fx: Fx): void; /** Builds one of the bodies this mission needs and says how many are left; the last step compiles what has not been drawn yet. */ warm(g: Game): number; project(x: number, y: number): { x: number; y: number }; setLook(look: LookId): void; /** Less movement: no shaking, no sweeping, nothing in time. */ calm(on: boolean): void; dispose(): void }
const SCENERY: Record<LevelId, typeof buildStreet> = { calle: buildStreet, metro: buildMetro, garaje: buildGarage, azotea: buildRoof }
const SWEEPS: Record<SweepKind, () => THREE.BufferGeometry> = { vagoneta: T.trolleyGeometry, senal: T.signalGeometry, tubo: T.pipeGeometry, coche: T.carGeometry, carrito: T.cartGeometry, sabana: T.sheetGeometry, ola: T.waveGeometry }
/** Drawn as objects, not as people. */
type ThingKind = 'dron' | 'megafono' | 'robot'
const THINGS: ReadonlySet<EnemyKind> = new Set<EnemyKind>(['dron', 'megafono', 'robot'])
/** Who carries something in the hand. */
const armed = (f: Foe) => f.kind === 'escoba' || f.kind === 'obrero' || f.kind === 'paraguas' || f.kind === 'presidente' && f.shield > 0
const FOV = 22, TAN = Math.tan(FOV / 2 * Math.PI / 180), PIXEL_ROWS = 208, PUFFS = 90, BITS = 160, NOTES = 40
/** How hard each weapon pushes back whoever fires it. */
const FORCE: Record<WeaponId, number> = { plato: .3, casete: .3, laser: .2, vinilo: .6, confeti: .9, humo: .15, graves: 1, cohete: 1 }
/** What leaves the mouth of each weapon: its own colour, never the red of what hurts. */
const MUZZLE: Record<WeaponId | 'bajo', string[]> = { plato: ['#fff3b0', '#ffd23f'], casete: ['#ffffff', '#ff8ad0'], laser: ['#ffffff', '#5fd8ff'], vinilo: ['#fff3d8', '#b98aff'], confeti: ['#d9fa69', '#ff8ad0', '#5fd8ff', '#ffd23f'], humo: ['#ffffff', '#cfc6ee'], graves: ['#ffd08a', '#ff7a2a'], cohete: ['#ffffff', '#ff9a3c'], bajo: ['#ffd08a', '#ff9a3a'] }
/** What each neighbour lets go of when the beat hits them; whoever carries something big lets go of that. */
const DROPS: Partial<Record<EnemyKind, string>> = { vecino: 'zapatilla', senora: 'maceta', portero: 'llaves', abogada: 'burofax', socorrista: 'flotador', revisor: 'multa' }
/** Seconds folded by the blow, and gathering strength to leave. */
const FOLD = .13, GATHER = .13
const FLOAT_COLORS = ['#ffb04a', '#ff5a4a', '#e8e0d0']

export function createStage(host: HTMLElement, o: { game: Game; hero: HeroId; look: LookId; reduced: boolean; onLost: () => void }): Stage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }) } catch { return null }
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Without a graphics card, fewer pixels and no shadows. ?bafle=full forces everything for screenshots.
  const lite = software && new URLSearchParams(location.search).get('bafle') !== 'full'
  // A phone starts in the middle: it earns the full sharpness if it holds, and gives it back if it does not.
  const best = lite ? .5 : Math.min(2, window.devicePixelRatio || 1); let ratio = window.matchMedia?.('(pointer: coarse)').matches ? Math.min(1.5, best) : best, climbs = ratio < best, look = o.look, slow = 0, good = 0, leaving = false, frames = 0, spent = 0, refit = false, capped = false, tried: { ratio: number; each: number; held: boolean; wait: number } | null = null
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFShadowMap
  const el = renderer.domElement; el.className = 'bafle-canvas'; el.setAttribute('aria-hidden', 'true'); host.prepend(el)
  const lost = (e: Event) => { e.preventDefault(); o.onLost() }; el.addEventListener('webglcontextlost', lost)

  const trash: { dispose(): void }[] = [], keep = <D extends { dispose(): void }>(d: D) => { trash.push(d); return d }
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#4a3444', 26, 70); scene.background = new THREE.Color('#14152a')
  const camera = new THREE.PerspectiveCamera(FOV, 1, 4, 150)
  const hemi = new THREE.HemisphereLight('#aab4d8', '#4a3a48', 1.7), sun = new THREE.DirectionalLight('#ffc890', 2.6); sun.castShadow = !lite; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -8, near: 1, far: 50 }); scene.add(hemi, sun, sun.target)
  const steps = keep(new THREE.DataTexture(new Uint8Array([92, 150, 212, 255]), 4, 1, THREE.RedFormat)); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true
  const toon = keep(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps })), hot = keep(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, emissive: '#ff9a50', emissiveIntensity: .1 }))
  const inkBody = keep(crowdInk(3.4)), inkThing = keep(crowdInk(.028)), inkProp = keep(crowdInk(3.2))
  const chief = o.game.level.boss.kind, street = SCENERY[o.game.level.id](o.game.level, steps, inkThing, !lite); scene.add(street.group)

  // --- Things that move ---------------------------------------------------
  const solid = (g: THREE.BufferGeometry, ink: THREE.Material = inkThing) => { keep(g); const group = new THREE.Group(), body = new THREE.Mesh(g, toon), line = new THREE.Mesh(g, ink); body.castShadow = !lite; group.add(line, body); return group }
  const paint = (g: THREE.Object3D, flash: boolean) => g.traverse(m => { const mesh = m as THREE.Mesh; if (mesh.isMesh && (mesh.material === toon || mesh.material === hot)) mesh.material = flash ? hot : toon })
  const people = new Map<string, Person>(), used = new Set<string>()
  const person = (key: string, who: Person['who']) => { let p = people.get(key); if (!p) { p = new Person(who, steps, inkBody, !lite); people.set(key, p); scene.add(p.group) } p.group.visible = true; used.add(key); return p }
  const gun = solid(T.gunGeometry(), inkProp); const club = solid(T.batGeometry(), inkProp); gun.matrixAutoUpdate = club.matrixAutoUpdate = false; scene.add(gun, club)
  const props = { escoba: keep(T.broomGeometry()), presidente: keep(T.folderGeometry()), obrero: keep(T.hammerGeometry()), paraguas: keep(T.umbrellaGeometry()) }, held = new Map<number, THREE.Group>()
  const prop = (f: Foe) => { let p = held.get(f.id); if (!p) { p = solid(props[f.kind as 'escoba'], inkProp); p.matrixAutoUpdate = false; held.set(f.id, p); scene.add(p) } return p }
  const van = solid(T.vanGeometry()), cannon = solid(T.cannonGeometry()); cannon.position.set(-.2, 2.38, 0); van.add(cannon); scene.add(van)
  const boss = new THREE.Group(), nozzle = solid(T.nozzleGeometry()), brushes = [0, 1].map(() => solid(T.brushGeometry())), beacons = [0, 1].map(() => new THREE.Mesh(keep(T.beaconGeometry()), hot))
  boss.add(solid(T.bossGeometry()), nozzle, ...brushes, ...beacons); nozzle.position.set(-1.1, 3.05, 0); brushes[0].position.set(-2.25, .05, .75); brushes[1].position.set(-2.25, .05, -.75); beacons[0].position.set(-1.5, 2.72, .6); beacons[1].position.set(-.7, 2.72, .6); boss.visible = false; scene.add(boss)
  const plate = sign('LIMPIEZA 3000', 1.6, .5, '#d0cfc8', '#1f2c4a', { tilt: 0 }); plate.position.set(.84, 1.7, .92); keep(plate.geometry); keep(plate.material as THREE.MeshBasicMaterial); keep((plate.material as THREE.MeshBasicMaterial).map!); boss.add(plate)
  const water = new THREE.Mesh(keep(new THREE.CylinderGeometry(.3, .34, 1, 14, 1, true)), keep(new THREE.MeshBasicMaterial({ color: '#8fe4ff', transparent: true, opacity: .5, depthWrite: false }))), foam = new THREE.Mesh(keep(new THREE.CylinderGeometry(.13, .16, 1, 10, 1, true)), keep(new THREE.MeshBasicMaterial({ color: '#ffffff' })))
  water.rotation.z = foam.rotation.z = Math.PI / 2; scene.add(water, foam)
  // The strip of danger: hazard stripes that breathe slowly. It never flashes, and it is told apart by shape and not only by colour.
  const stripes = keep((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#ff2f4a'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#ffd23f'; for (const d of [-64, 0, 64]) { x.beginPath(); x.moveTo(d, 64); x.lineTo(d + 20, 64); x.lineTo(d + 84, 0); x.lineTo(d + 64, 0); x.fill() } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t })())
  const aim = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ map: stripes, transparent: true, opacity: .3, depthWrite: false }))); scene.add(aim)
  const pailG = keep(T.bucketGeometry()), pails = o.game.level.buckets.map(() => { const p = solid(pailG); p.scale.setScalar(1.05); scene.add(p); return p })
  // What crosses, and the bosses of the other missions.
  const sweeps = new Map([...new Set<SweepKind>([...o.game.level.sweeps.flatMap(z => z.kinds), ...o.game.level.ambushes.flatMap(a => a.rule === 'coches' ? ['coche' as const] : a.rule === 'olas' ? ['ola' as const] : [])])].map(k => { const t = solid(SWEEPS[k]()); t.visible = false; scene.add(t); return [k, t] as const }))
  const digger = new THREE.Group(), cutter = new THREE.Group(), bit = new THREE.Group(), copier = new THREE.Group(), copter = new THREE.Group(), blades = new THREE.Group(); digger.visible = bit.visible = copier.visible = copter.visible = false
  if (chief === 'tuneladora') { const mill = solid(T.cutterGeometry()); cutter.add(mill); cutter.position.set(-1.05, 2.15, 0); digger.add(solid(T.diggerGeometry()), cutter); digger.rotation.y = .5; bit.add(solid(T.drillGeometry())); scene.add(digger, bit) }
  else if (chief === 'fotocopiadora') { copier.add(solid(T.copierGeometry())); scene.add(copier) }
  else if (chief === 'helicoptero') { blades.add(solid(T.bladeGeometry())); blades.position.set(-.3, 2.24, 0); copter.add(solid(T.helicopterGeometry()), blades); scene.add(copter) }
  // Bosses come apart: a hole at two thirds, another at one third, and plates that fly each time.
  const paintwork = ({ barredora: ['#f2eee0', '#ff5a1f'], tuneladora: ['#d8402f', '#f0b52c'], fotocopiadora: ['#dcdcd2', '#3f6f9e'], helicoptero: ['#eef2f0', '#12a3a0'] } as const)[chief], hull = ({ barredora: boss, tuneladora: digger, fotocopiadora: copier, helicoptero: copter } as const)[chief]
  const plates = paintwork.map(c => keep(T.panelGeometry(c))), holes = ({ barredora: [[1.72, 2.5, .88], [-1.15, 1.5, .84]], tuneladora: [[2.2, 1.5, 1.02], [.2, 2.7, 1.72]], fotocopiadora: [[1.3, 1.55, .97], [-.45, 1.75, .97]], helicoptero: [[-.1, 1.1, .8], [1.5, 1.4, .24]] } as const)[chief].map(([x, y, z], i) => { const w = solid(T.woundGeometry(paintwork[i])); w.position.set(x, y, z); w.rotation.z = i * 1.9; w.visible = false; hull.add(w); return w })
  /** The light of the copier, and the searchlight of the helicopter. */
  const ray = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ color: '#fff3b8', transparent: true, opacity: .34, depthWrite: false }))); ray.visible = false; scene.add(ray)
  const wings = keep(T.wingGeometry()), pigeonG = keep(T.pigeonGeometry()), birds = new Map<number, THREE.Group>()
  const objects = new Map<number, THREE.Group>(), rotorG = keep(T.rotorGeometry()), objectG: Record<ThingKind, THREE.BufferGeometry> = { dron: keep(T.droneGeometry()), megafono: keep(T.megaphoneGeometry()), robot: keep(T.robotGeometry()) }
  const crateG = { caja: keep(T.boxGeometry()), contenedor: keep(T.binGeometry()), torno: keep(T.gateGeometry()) }, crates = new Map<number, THREE.Group>(), giftG = Object.fromEntries(Object.entries(T.GIFTS).map(([k, f]) => [k, keep(f())])), gifts = new Map<number, THREE.Group>()
  // Gold records, loud and turning, and the loudspeakers on the wall that hide some of them.
  const goldG = keep(T.goldGeometry()), nookG = keep(T.nookGeometry()), golds = o.game.secrets.map(s => { const disc = solid(goldG), nook = s.shut ? solid(nookG) : null; scene.add(disc); if (nook) { nook.position.set(s.x, s.y, -1.5); scene.add(nook) } return { disc, nook } })
  // What each floor of the car park has of its own: the height bar and the water. In the tunnel, the train the other way.
  const barG = o.game.level.gates ? keep(T.barGeometry()) : null, bars = (o.game.level.gates ?? []).map(v => { const b = solid(barG!), t = sign('ALTURA MÁX. 1 M', 1.5, .42, '#f4ead0', '#17131f', { tilt: 0 }); t.position.set(0, .56, .3); keep(t.geometry); keep(t.material as THREE.MeshBasicMaterial); keep((t.material as THREE.MeshBasicMaterial).map!); b.add(t); b.position.set(v.x, 3.4, 0); scene.add(b); return b })
  const pool = keep(new THREE.MeshBasicMaterial({ color: '#7fd0b0', transparent: true, opacity: .34, depthWrite: false }))
  if (o.game.level.flood) { const [a, b] = o.game.level.flood, cuts = [a, ...o.game.level.holes.filter(h => h[0] > a && h[1] < b).flat(), b]; for (let i = 0; i < cuts.length; i += 2) { const w = cuts[i + 1] - cuts[i], m = new THREE.Mesh(keep(new THREE.BoxGeometry(w, .16, 4.6)), pool); m.position.set(cuts[i] + w / 2, .08, -1.05); scene.add(m) } }
  const other = o.game.level.winds?.some(w => w.train) ? solid(T.passingGeometry()) : null; if (other) { other.visible = false; scene.add(other) }
  const guests = [...new Set([...o.game.level.spawns.map(s => s.kind), ...o.game.level.ambushes.flatMap(a => a.waves.flat().map(e => e.kind))])].filter(k => !THINGS.has(k) && k !== 'paloma' && k !== 'yogui') as Who[]
  const chairG = keep(T.chairGeometry()), ropeG = keep(T.ropeGeometry()), cardG = keep(T.postcardGeometry())
  const seats = o.game.captives.map(c => { const s = solid(chairG), rope = solid(ropeG), card = c.away ? solid(cardG) : null; if (card) s.add(card); else s.add(rope); s.position.set(c.x, c.y, -.55); scene.add(s); return { s, rope } })

  // --- Shots, puffs and notes: instanced ------------------------------------
  const at = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), size = new THREE.Vector3(), tint = new THREE.Color()
  const many = (g: THREE.BufferGeometry, m: THREE.Material, n: number, z = 0) => { const i = new THREE.InstancedMesh(g, m, n); i.count = 0; i.frustumCulled = false; i.renderOrder = z; scene.add(i); trash.push(i); return i }
  const shotG = Object.fromEntries(Object.entries(T.SHOTS).map(([k, f]) => { const g = keep(f()); return [k, [many(g, inkThing, 60), many(g, toon, 60)]] })) as unknown as Record<string, THREE.InstancedMesh[]>
  const glow = keep(new THREE.MeshBasicMaterial({ color: '#ffffff' })), beam = many(keep(new THREE.BoxGeometry(1.5, .09, .09)), glow, 60), wave = many(keep(new THREE.TorusGeometry(1, .11, 8, 26, Math.PI * 1.1)), glow, 40), hush = many(keep(new THREE.TorusGeometry(1, .065, 6, 40)), glow, 96)
  // The cones of the loudspeaker she carries on the back light up with the noise she swallows.
  const lit = many(keep(new THREE.CylinderGeometry(1, .5, .3, 20).rotateZ(Math.PI / 2)), keep(new THREE.MeshBasicMaterial({ color: '#ffffff' })), 4)
  const puffG = keep(new THREE.PlaneGeometry(2.9, 2.9)), puffs = many(puffG, keep(puffMaterial()), PUFFS, 5), puffAt = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 3), 3), bits = many(keep(new THREE.BoxGeometry(1, 1, 1)), glow, BITS)
  const noteMap = keep((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.font = '900 60px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = '#17121f'; x.strokeText('♪', 32, 34); x.fillStyle = '#fff'; x.fillText('♪', 32, 34); return new THREE.CanvasTexture(c) })())
  const notes = many(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ map: noteMap, transparent: true, alphaTest: .4, fog: false })), NOTES, 6)
  const blobMap = keep((() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, r = x.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, '#07070ccc'); r.addColorStop(.6, '#07070c88'); r.addColorStop(1, '#07070c00'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })())
  const blobs = many(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false })), 60, 1)
  puffG.setAttribute('puff', puffAt)
  type Puff = { /** 1 burns, 0 is only smoke. */ heat?: number; seed?: number; x: number; y: number; z: number; vx: number; vy: number; r: number; age: number; life: number; color: string }
  type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; age: number; life: number; color: string; note?: boolean }
  let marks: { x: number; age: number }[] = []
  /** Brooms, folders and slippers that fly off when their owner is hit. */
  type Loose = { shape?: string; body?: THREE.Group; x: number; y: number; z: number; vx: number; vy: number; turn: number; spin: number; age: number }
  let loose: Loose[] = []; /** Who has been hit, and whether they stayed to dance. */ const struck = new Map<number, boolean>()
  type Ring = { x: number; y: number; z: number; from: number; to: number; age: number; life: number; color: string }
  /** Everything that bursts here is a loudspeaker: rings of pressure, not fire. */
  const ring = (x: number, y: number, from: number, to: number, life: number, color: string, late = 0, z = -.6) => { rings.push({ x, y, z, from, to, age: -late, life, color }); if (rings.length > 14) rings.shift() }
  let smoke: Puff[] = [], dust: Bit[] = [], shake = 0, time = 0, noteAt = 0, kick = 0, blast = 0, wide = 0, framed = 0, near = 0, closing = 0, rings: Ring[] = []
  const rnd = (a = 1) => (Math.random() - .5) * 2 * a
  const place = (m: THREE.InstancedMesh, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy = sx, sz = sx, color?: string) => { if (m.count >= m.instanceMatrix.count) return; at.compose(pos.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), size.set(sx, sy, sz)); m.setMatrixAt(m.count, at); if (color) m.setColorAt(m.count, tint.set(color)); m.count++ }
  const pop = (x: number, y: number, n: number, colors: string[], speed: number, note = false) => { for (let i = 0; i < n; i++) dust.push({ x, y, z: rnd(.3) + .3, vx: rnd(speed), vy: Math.random() * speed, vz: rnd(1.4), s: note ? .5 : .07 + Math.random() * .1, age: 0, life: note ? 1.1 + Math.random() * .6 : .35 + Math.random() * .3, color: colors[i % colors.length], note }) }

  // --- Pixel look: small picture, few colours, ordered dither -----------------
  const small = keep(new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); small.texture.colorSpace = THREE.NoColorSpace
  const post = keep(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: small.texture }, size: { value: new THREE.Vector2(1, 1) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
    uniform sampler2D map; uniform vec2 size; varying vec2 u;
    float bayer(vec2 p){ vec2 a = mod(floor(p), 4.); float m = mod(a.x, 2.) * 2. + mod(a.y, 2.) * 3. - mod(a.x, 2.) * mod(a.y, 2.) * 4.; vec2 b = floor(a / 2.); float n = b.x * 2. + b.y * 3. - b.x * b.y * 4.; return (m * 4. + n + .5) / 16. - .5; }
    vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(vec3(.0031308), c)); }
    void main(){ vec2 p = (floor(u * size) + .5) / size; vec3 c = srgb(texture2D(map, p).rgb); float g = dot(c, vec3(.3, .59, .11)); c = mix(vec3(g), c, 1.22); c = (c - .5) * 1.08 + .5;
      gl_FragColor = vec4(floor(clamp(c, 0., 1.) * 9. + .5 + bayer(u * size) * .3) / 9., 1.); }` }))
  const screen = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); screen.add(new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), post))

  // Effekseer only for the two star moves, the home run and the DROP: bullets must stay readable the rest of the time.
  // The arcade-board look keeps its own bursts (these would not be pixels) and never downloads it.
  let sparks: Sparks | null = null
  const light = () => { if (look === '3d' && !lite && !o.reduced) sparks ??= createSparks(renderer, 'toon-hit/ToonHit.efkefc', 40) }, flare = (x: number, y: number, radius: number) => { if (look === '3d') sparks?.play({ x, y, z: .6 }, radius / 4.6, { skip: 13, speed: 1.4, turn: Math.random() * 6 }) }
  light()
  const after = lite ? null : createGlow(renderer); let glowing = Boolean(after), dim = false
  // Shadows go by fading them, which needs no shader to be built again. What the phone could not do last time it does not try again today.
  // The map is still drawn once: without one, a phone that starts without shadows paints nothing that takes light.
  const shadeless = () => { dim = true; sun.shadow.intensity = 0; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true }, remember = () => { try { sessionStorage.setItem('danz-bafle-quality', JSON.stringify([ratio, dim, glowing])) } catch { /* Optional. */ } }
  if (!lite) try { const kept = JSON.parse(sessionStorage.getItem('danz-bafle-quality') ?? 'null') as [number, boolean, boolean] | null; if (kept) { ratio = Math.min(best, kept[0]); climbs = false; if (kept[1]) shadeless(); glowing &&= kept[2] } } catch { /* Optional. */ }
  let ready = false, wanted: Who[] | null = null
  let W = 1, H = 1, tall = 8, base = -1.5, lift = 0
  const api: Stage = {
    view: 16,
    resize(w, h) {
      W = Math.max(1, w); H = Math.max(1, h); const aspect = W / H
      camera.aspect = aspect; camera.updateProjectionMatrix(); frame(); fit()
    },
    calm(on) { o.reduced = on },
    setLook(next) { look = next; light(); fit() },
    effect(fx) {
      switch (fx.type) {
        case 'shot': kick = 1; smoke.push({ x: fx.x, y: fx.y, z: .25, vx: 0, vy: 0, r: fx.weapon === 'graves' || fx.weapon === 'bajo' ? .5 : .24, age: 0, life: .07, color: '#ffffff', heat: 1 }); pop(fx.x, fx.y, fx.weapon === 'graves' || fx.weapon === 'bajo' ? 4 : 2, MUZZLE[fx.weapon], 3.4); break
        case 'spark': pop(fx.x, fx.y, fx.block ? 2 : 3, fx.block ? ['#ffffff', '#8fb2ff'] : ['#ffffff', '#ffc04a', '#ff7a2a'], 4); break
        case 'melee': pop(fx.x, fx.y, 9, ['#ffffff', '#ff7a2a', '#ffc04a'], 6); shake = Math.max(shake, .1); break
        case 'dance': pop(fx.x, fx.y, 2, FLOAT_COLORS, 2.4, true); break
        case 'boom': {
          const n = fx.size < 1.25 ? 1 : 3; shake = Math.max(shake, .12 + fx.size * .07); { const s = Math.min(1.9, fx.size); ring(fx.x, fx.y, .2, s * 1.15, .16, '#f4ead0') }
          smoke.push({ x: fx.x, y: fx.y, z: .3, vx: 0, vy: 0, r: fx.size * .42, age: 0, life: .11, color: '#ffffff', heat: 1 })
          for (let i = 0; i < n * 2 + 2; i++) { const a = Math.random() * 6.28, r = fx.size * Math.random() * .45; smoke.push({ x: fx.x + Math.cos(a) * r, y: fx.y + Math.sin(a) * r * .8, z: -.35 + i * .02, vx: Math.cos(a) * fx.size * 1.5, vy: Math.sin(a) * fx.size + 1.3, r: Math.min(.95, fx.size * (.26 + Math.random() * .2)), age: -i * .025, life: .34 + Math.random() * .2, color: '#8a6a78', heat: 1 }) }
          for (let i = 0; i < n; i++) { const a = i / n * 6.28, r = fx.size * (.25 + Math.random() * .5); smoke.push({ x: fx.x + Math.cos(a) * r * .5, y: fx.y + Math.sin(a) * r * .5, z: -.6, vx: Math.cos(a) * fx.size * 2.6, vy: Math.sin(a) * fx.size * 2.2 + 1, r: Math.min(.34, fx.size * .16), age: 0, life: .24 + Math.random() * .12, color: '#8a6a78' }) }
          pop(fx.x, fx.y, 11, ['#17151d', '#ff9a3c', '#ffd08a', '#6b4a30'], 9); break
        }
        case 'land': case 'jump': for (const d of [-1, 1]) smoke.push({ x: fx.x, y: fx.y + .1, z: .3, vx: d * 1.6, vy: .5, r: .14, age: 0, life: .3, color: '#8a8590' }); break
        case 'hurt': case 'vanhurt': shake = Math.max(shake, .24); pop(fx.x, fx.y, 8, ['#ff3b4c', '#ffffff'], 5); break
        case 'rescue': case 'win': case 'checkpoint': pop(fx.x, fx.y, fx.type === 'win' ? 26 : 9, FLOAT_COLORS, fx.type === 'win' ? 7 : 3.4, true); break
        case 'absorb': ring(fx.x, fx.y, 1.5, .25, .22, '#ffc04a', 0, .9); pop(fx.x, fx.y, 3, ['#ffc04a', '#ffffff'], 2.6, true); break
        case 'drop': blast = 1; flare(fx.x, fx.y, 5.5); shake = .5; for (let i = 0; i < 4; i++) ring(fx.x, fx.y, .4, 8.4 - i * .9, .5, i % 2 ? '#fff3d8' : '#ffa53c', i * .07, .9 - i * .1); pop(fx.x, fx.y, 14, FLOAT_COLORS, 9, true); break
        case 'homer': flare(fx.x, fx.y, 1.7); shake = Math.max(shake, .26); ring(fx.x, fx.y, .1, 1.7, .26, '#ffffff', 0, .9); pop(fx.x, fx.y, 9, ['#ffffff', '#ffd23f'], 8); break
        case 'spring': ring(fx.x, fx.y + .1, .3, 1.3, .25, '#7ae0ff'); pop(fx.x, fx.y + .2, 3, FLOAT_COLORS, 3, true); break
        case 'secret': ring(fx.x, fx.y, .2, 2.2, .4, '#ffd23f'); ring(fx.x, fx.y, .1, 1.4, .34, '#fff3b0', .08); pop(fx.x, fx.y, 16, ['#ffd23f', '#fff3b0', '#ffffff'], 5, true); break
        case 'open': shake = Math.max(shake, .14); pop(fx.x, fx.y, 9, ['#6b4a30', '#ffd08a', '#17151d'], 5); for (const d of [-1, 1]) smoke.push({ x: fx.x, y: fx.y, z: -.8, vx: d * 2, vy: .6, r: .4, age: 0, life: .4, color: '#8a8590' }); break
        case 'gate': case 'dark': case 'windup': case 'drip': case 'steam': case 'sweep': case 'swing': case 'wind': break
        case 'mark': marks.push({ x: fx.x, age: 0 }); break
        case 'quake': shake = Math.max(shake, .22); ring(fx.x, fx.y + .1, .3, 1.5, .25, '#ff7a2a'); pop(fx.x, fx.y + .2, 6, ['#c4b09a', '#8a7a6a'], 4); break
        case 'shock': shake = Math.max(shake, .2); break
        case 'pickup': pop(fx.x, fx.y, 10, ['#ffffff', '#d9fa69'], 4); break
        case 'bossin': shake = .35; break
      }
    },
    project(x, y) { const v = new THREE.Vector3(x, y, 0).project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H } },
    warm(g) {
      if (ready) return 0
      wanted ??= [...new Set<Who>([o.hero, ...g.captives.filter(c => !c.away).map(c => c.who), ...[...g.level.spawns.map(s => s.kind), ...g.level.ambushes.flatMap(a => a.waves.flat().map(e => e.kind))].filter(k => !THINGS.has(k) && k !== 'paloma') as Who[]])].filter(w => !castReady(w))
      const who = wanted.shift(); if (who) { new Person(who, steps, inkBody, false).dispose(); return wanted.length + 1 }
      // One picture with a bit of everything, far to the left, so that every shader is built before it is needed.
      ready = true; const extras = [water, foam, ray, aim, boss, digger, bit, copier, copter, van, club, gun], shown = extras.map(x => x.visible); extras.forEach(x => { x.visible = true })
      for (const m of [beam, wave, hush, lit, puffs, bits, notes, blobs, ...Object.values(shotG).flat()]) { m.count = 0; place(m, -900, 0, 0, 0, 0, 0, 1, 1, 1, '#ffffff'); m.visible = true }
      if (glowing && look === '3d') after!.compile(scene, camera); else renderer.compile(scene, camera); extras.forEach((x, i) => { x.visible = shown[i] })
      return 0
    },
    render(g, dt, beats) {
      if (refit) { refit = false; fit() }
      time += dt; dt_ = dt; blast = Math.max(0, blast - dt * .8); wide += ((g.boss ? 1 : 0) - wide) * Math.min(1, dt * 2.5); if (Math.abs(wide - framed) > .004 || (g.boss ? wide > .99 && framed !== 1 : false)) { if (g.boss && wide > .99) wide = 1; framed = wide; frame() }
      // The last party is seen from closer.
      closing += ((g.phase === 'win' && g.level.id === 'azotea' && g.since > 1 ? 1 : 0) - closing) * Math.min(1, dt * 1.8); if (Math.abs(closing - near) > .003) { near = closing; frame() }
      const count = o.reduced ? 0 : beats ?? time * 2.3, beat = o.reduced ? 0 : Math.exp(-4 * (count - Math.floor(count)))
      street.listen(g.boss ? g.phase === 'win' ? 999 : g.level.boss.from - 1 + 26 * (1 - g.boss.hp / g.boss.max) : g.hero.x, count, Math.max(blast, g.phase === 'win' ? 1 : 0)); kick = Math.max(0, kick - dt * 9); shake = Math.max(0, shake - dt * .9)
      const amount = o.reduced ? 0 : shake, dist = tall / 2 / TAN, high = Math.max(0, g.hero.y + 3.1 - (base + tall)); lift += (high - lift) * Math.min(1, dt * 5)
      const cy = base + tall / 2 + lift, cx = g.cam + (g.hero.x - g.cam) * near + rnd(amount) * .5
      camera.position.set(cx, cy + 1.5 + rnd(amount) * .5, dist); camera.lookAt(cx, cy, 0); camera.updateMatrixWorld()
      const fog = scene.fog as THREE.Fog; fog.near = dist + 5; fog.far = dist + 58; sun.position.set(g.cam + 7, 13, 11); sun.target.position.set(g.cam, 1, 0); const hour = street.follow(g.cam, dt); hemi.color.copy(hour.sky); hemi.groundColor.copy(hour.ground); sun.color.copy(hour.sun); fog.color.copy(hour.fog); AIR.value.copy(hour.fog); CLUB.value.set(g.boss ? (g.phase === 'win' ? 999 : g.level.boss.from - 1 + 26 * (1 - g.boss.hp / g.boss.max)) : g.hero.x, count, o.reduced ? 0 : 1)
      for (const m of [beam, wave, hush, lit, puffs, bits, notes, blobs, ...Object.values(shotG).flat()]) m.count = 0
      used.clear()
      // Hero
      const h = g.hero, blink = h.safe > 0 && g.phase === 'play' && Math.floor(time * 10) % 3 === 0, me = person('hero', o.hero), dead = g.phase === 'dead', won = g.phase === 'win' && !h.inVan, party = g.phase === 'win' && g.level.id === 'azotea' && g.since > 1, batting = h.melee > 0 && !dead && !won && !h.inVan
      const hero: PoseIn = { x: h.x, y: h.y, z: party ? .7 : 0, face: h.face, stride: h.stride, pace: Math.abs(h.vx) / 5.8, ground: h.ground, vy: h.vy, crouch: h.crouch ? 1 : 0, act: dead ? 'down' : won ? party ? 'dance' : 'cheer' : batting ? 'bat' : 'gun', swing: batting ? 1 - h.melee / .25 : h.throwing > 0 ? h.throwing / .25 : 0, aim: h.aim, recoil: h.recoil, time, style: 0, flash: h.hurt > .1 ? 2 : 0, beat, load: h.load, force: FORCE[h.weapon], ouch: Math.max(0, Math.min(1, (h.hurt - .1) * 5)) }
      if (h.inVan) { me.group.visible = false; gun.visible = club.visible = false }
      else { const hand = me.pose(hero, dt); gun.matrix.copy(hand); club.matrix.copy(hand); club.visible = batting; if (batting && h.melee < .2) { const k = 1 - h.melee / .25; place(wave, h.x + h.face * .5, h.y + (h.crouch ? .7 : 1.2), .5, 0, h.face < 0 ? Math.PI : 0, 1.2 - k * 2.2, 1.1 + k * .3, 1.1 + k * .3, .5, h.homer > 0 ? '#ffd23f' : '#ffffff') } me.group.visible = !blink || o.reduced; for (const [i, cone] of me.cones.entries()) { const k = Math.min(1, h.load / 4), full = h.load >= 4; if (k > .2 && lit.count < 4) { lit.setMatrixAt(lit.count, cone); lit.setColorAt(lit.count++, tint.set(full ? '#ffb347' : '#ff6a1e').multiplyScalar(k * (full ? 1.5 + beat * 1.3 : .6 + beat * .3) * (i ? .9 : 1))) } } gun.visible = !dead && !won && !batting && me.group.visible; shade(h.x, Math.max(0, floorOf(g, h.x, h.y)), 0, 1.1) }

      // Neighbours: awake at the front, dancing at the back.
      for (const f of g.foes) {
        if (Math.abs(f.x - g.cam) > api.view / 2 + 2.5) continue
        if (f.kind === 'paloma') { bird(f); shade(f.x, 0, 0, .7); continue }
        if (THINGS.has(f.kind)) { thingFoe(f, f.kind as ThingKind); shade(f.x, 0, 0, f.kind === 'megafono' ? 1.5 : .9); continue }
        const dancing = f.state === 'dance', p = person(`f${f.id}`, f.kind as Person['who']), wind = windup(f.kind)
        const swing = f.state === 'windup' ? .65 * (1 - Math.max(0, f.act) / wind) + .05 : f.state === 'recover' && f.kind !== 'escoba' && f.kind !== 'paraguas' || f.state === 'lunge' ? .85 : 0
        // The blow folds them, they dance on the spot, gather strength and leave through the front, never through the balconies.
        const spot = f.groove ?? 0, since = spot > 0 ? GROOVE - spot : struck.get(f.id) ? 9 : f.act, away = f.vx < 0 ? -1 : 1, folded = dancing && since < FOLD, off = dancing && !folded && spot <= 0, ready = spot > 0 && spot < GATHER ? 1 - spot / GATHER : 0
        if (dancing && !struck.has(f.id)) { struck.set(f.id, spot > 0); letGo(f, away) }
        const z = !dancing ? f.kind === 'senora' ? -.3 : 0 : off ? Math.min(1.5, f.act * 5) - .35 : -.35
        const act: PoseIn['act'] = folded ? 'struck' : off ? 'star' : dancing ? 'dance' : f.state === 'scared' ? 'panic' : f.kind === 'yogui' ? 'lotus' : f.kind === 'paraguas' ? f.ground ? 'broom' : 'umbrella' : f.kind === 'escoba' ? 'broom' : f.kind === 'obrero' ? 'drill' : f.kind === 'presidente' && f.shield > 0 || f.state === 'walk' && guarding(g, f) ? 'shield' : 'walk'
        const m = p.pose({ x: f.x + (folded ? away * .12 : 0), y: f.y, z, face: dancing ? -away : f.face, stride: f.stride, pace: dancing ? 0 : Math.abs(f.vx) / 3.4, ground: f.ground, vy: dancing ? 0 : f.vy, crouch: 0, act, swing, aim: 0, recoil: 0, time, count: o.reduced ? 0 : count, style: f.id % 7, flash: folded ? 1.9 * (1 - since / FOLD) : f.hurt > 0 && !dancing ? 1 : 0, ouch: dancing ? 0 : Math.max(0, Math.min(1, f.hurt / .12)), spin: off && !o.reduced ? Math.max(0, f.act - .12) * 7.5 : 0, squash: o.reduced ? 1 : ready ? 1 - ready * .3 : off ? 1 + .3 * Math.max(0, 1 - f.act * 4) : folded ? .92 : 1 }, dt)
        // What is about to fly is seen in the hand first.
        const hand = f.state === 'windup' ? ({ vecino: 'zapatilla', senora: 'maceta', portero: 'llaves', abogada: 'burofax', socorrista: 'flotador' } as Partial<Record<EnemyKind, string>>)[f.kind] : undefined; if (hand) for (const i of shotG[hand]) place(i, m.elements[12], m.elements[13] + .12, m.elements[14], 0, 0, f.kind === 'vecino' ? .6 : 0, 1.15)
        if (!off) shade(f.x, f.y > .1 && f.ground ? f.y : Math.max(0, floorOf(g, f.x, f.y)), z, 1)
        if (!dancing && armed(f)) { const t = prop(f); t.matrix.copy(m); t.visible = true; paint(t, f.hurt > 0) }
      }
      for (const [id, t] of held) if (!g.foes.some(f => f.id === id && armed(f))) { t.removeFromParent(); held.delete(id) }
      for (const map of [objects, birds]) for (const [id, t] of map) if (!g.foes.some(f => f.id === id)) { t.removeFromParent(); map.delete(id) }

      flying(dt)

      // The crew: tied to a chair until you get there, then a dance.
      g.captives.forEach((c, i) => {
        const near = Math.abs(c.x - g.cam) < api.view / 2 + 2; seats[i].s.visible = near; seats[i].rope.visible = !c.free; seats[i].s.position.z = c.free ? -1 : -.45
        // On the roof, whoever you set free comes to dance round the hero: in from the sides, one after the other.
        if (party && c.free && !c.away) {
          const side = i % 2 ? 1 : -1, to = h.x + side * (1.75 + Math.floor(i / 2) * 1.5), k = Math.min(1, Math.max(0, (g.since - 1 - i * .3) / 1.1)), x = to + side * (1 - k) * 9
          const p = person(`c${i}`, c.who); p.pose({ x, y: h.y, z: .4 + (i % 3) * .08, face: k < 1 ? -side : i % 2 ? -1 : 1, stride: x * 1.6, pace: k < 1 ? 1 : 0, ground: true, vy: 0, crouch: 0, act: k < 1 ? 'walk' : 'dance', swing: 0, aim: 0, recoil: 0, time, count, style: i, flash: 0 }, dt); shade(x, h.y, .4, 1.2); return
        }
        if (!near || c.away) return
        const p = person(`c${i}`, c.who); p.pose({ x: c.x + (c.free ? Math.min(1.7, c.age * 4) : 0), y: c.y, z: c.free ? -.85 : -.4, face: h.x < c.x && !c.free ? -1 : 1, stride: 0, pace: 0, ground: true, vy: 0, crouch: 0, act: c.free ? (c.age < 1.2 ? 'cheer' : 'dance') : 'tied', swing: 0, aim: 0, recoil: 0, time, count, style: i, flash: 0 }, dt); shade(c.x + (c.free ? Math.min(1.7, c.age * 4) : 0), c.y, c.free ? -.85 : -.4, 1.2)
      })
      // And the neighbours, behind: they came to complain and stay to dance.
      if (party && !lite) for (let i = 0; i < Math.min(guests.length, dim ? 4 : 8); i++) {
        const side = i % 2 ? 1 : -1, to = h.x + side * (.95 + Math.floor(i / 2) * 1.5), k = Math.min(1, Math.max(0, (g.since - 1.7 - i * .16) / 1.2)); if (!k) continue
        const x = to + side * (1 - k) * 8, z = .06 + (i % 3) * .06, p = person(`n${i}`, guests[i % guests.length]); p.pose({ x, y: h.y, z, face: k < 1 ? -side : side, stride: x, pace: k < 1 ? 1 : 0, ground: true, vy: 0, crouch: 0, act: k < 1 ? 'walk' : 'dance', swing: 0, aim: 0, recoil: 0, time, count, style: i + 1, flash: 0 }, dt); shade(x, h.y, z, 1)
      }
      // Bodies are heavy: whoever is out of the picture goes.
      for (const [key, p] of people) if (!used.has(key)) { p.dispose(); people.delete(key) }

      crossing(g, dt); drawWind(g, dt)
      g.secrets.forEach((s, i) => {
        const { disc, nook } = golds[i], near = Math.abs(s.x - g.cam) < api.view / 2 + 1; disc.visible = near && !s.shut && !s.found; if (nook) nook.visible = near && s.shut
        if (disc.visible) { disc.position.set(s.x, s.y + Math.sin(time * 3) * .08, .1); disc.rotation.y = time * 2.6; const p = o.reduced ? .5 : (time * .8 + i * .3) % 1; place(hush, s.x, s.y, -.1, 0, 0, 0, .45 + p * .5, .45 + p * .5, .3, '#ffd23f') }
        else if (nook?.visible) nook.scale.setScalar(1 + beat * .07)
      })
      ;(g.level.gates ?? []).forEach((v, i) => { const b = bars[i], k = barrier(g, v), t = (g.time + v.phase) % 3.6; b.visible = Math.abs(v.x - g.cam) < api.view / 2 + 1.5; b.position.y = 3.3 - 2.25 * k; b.rotation.z = t < .9 && !o.reduced ? Math.sin(time * 40) * .02 : 0; paint(b, t < .9 && Math.floor(t * 5) % 2 === 0) })
      if (wading(g) && Math.abs(h.vx) > 1 && dt > 0 && Math.random() < .5) dust.push({ x: h.x, y: .15, z: .3, vx: -h.vx * .3 + rnd(1), vy: 2.4 + Math.random(), vz: rnd(1), s: .1, age: 0, life: .35, color: '#c8f4e0' })
      if (other) { const w = windAt(g), t = w ? w.t - GUST.warn : -1; other.visible = Boolean(w?.z.train) && !g.boss && t > -.35 && t < GUST.blow + .4; other.position.set(g.cam + api.view / 2 + 26 - (t + .35) * 36, 0, -2.5) }
      const night = dark(g); hemi.intensity = 1.7 * (1 - night * .74); sun.intensity = 2.6 * (1 - night * .82); (scene.fog as THREE.Fog).color.multiplyScalar(1 - night * .7)
      const v = g.van; van.visible = !v.gone && Math.abs(v.x - g.cam) < api.view / 2 + 3
      if (van.visible) { const drive = h.inVan ? 1 : 0, bump = Math.sin(time * 26) * .018 * drive + Math.abs(Math.sin(time * 6.6)) * .05; van.position.set(v.x, v.y + bump, -.1); van.rotation.z = -v.vx * .006 + (v.ground ? 0 : v.vy * .012); van.scale.set(1, 1 + Math.abs(Math.sin(time * 6.6)) * .018, 1); cannon.rotation.set(0, h.face < 0 && drive ? Math.PI : 0, drive ? v.aim : .25); cannon.scale.setScalar(1 + v.recoil * .13); paint(van, v.hurt > 0); shade(v.x, 0, 0, 3.8) }
      drawBoss(g); wounds(g)
      o.game.level.buckets.forEach((b, i) => { const t = (g.time + b.phase) % 2.6, pail = pails[i]; pail.visible = Math.abs(b.x - g.cam) < api.view / 2 + 1; if (!pail.visible) return; pail.position.set(b.x - .3, 4.75, -1.45); pail.rotation.z = t < .87 ? -t * .9 : Math.min(0, -2.1 + (t - .87) * 2); if (t < .87 && !g.boss) { if (Math.random() < .5) dust.push({ x: b.x + rnd(.12), y: 4.5, z: 0, vx: 0, vy: -1, vz: 0, s: .1, age: 0, life: .6, color: '#8fe4ff' }); place(blobs, b.x, .04, 0, -Math.PI / 2, 0, 0, 1.2, .6, 1) } })
      sync(g.crates, crates, c => crateG[c.kind], (t, c) => { t.position.set(c.x, c.y, -.15); t.rotation.z = c.hurt > 0 ? .05 : 0; paint(t, c.hurt > 0) }, g.cam)
      sync(g.pickups, gifts, p => giftG[p.gift], (t, p) => { t.position.set(p.x, p.y + .12 + Math.sin(time * 4) * .07, .25); t.rotation.y = Math.sin(time * 2.4) * .7; t.scale.setScalar(1.15) }, g.cam)

      for (const s of g.shots) {
        const turn = Math.atan2(s.vy, s.vx)
        if (s.kind === 'laser') place(beam, s.x, s.y, 0, 0, 0, turn, 1, 1, 1, Math.floor(s.age * 30) % 2 ? '#5fd8ff' : '#ffffff')
        else if (s.kind === 'graves') { for (let i = 0; i < 3; i++) place(wave, s.x - Math.cos(turn) * i * .3, s.y - Math.sin(turn) * i * .3, 0, 0, 0, turn - Math.PI * .55, s.size * (1 - i * .24), s.size * (1 - i * .24), 1, ['#ffd08a', '#ff7a2a', '#a8321c'][i]) }
        else if (s.kind === 'temblor') { for (let i = 0; i < 2; i++) place(wave, s.x - Math.sign(s.vx) * i * .3, s.y - .3, .1, 0, 0, -.15, .55 - i * .2, .75 - i * .3, 1, i ? '#ffd08a' : '#ff7a2a'); if (Math.random() < .4) dust.push({ x: s.x, y: .1, z: .3, vx: rnd(1), vy: 2.5, vz: 0, s: .1, age: 0, life: .3, color: '#c4b09a' }) }
        else if (s.kind === 'chist') { for (let i = 0; i < 2; i++) place(hush, s.x - Math.sign(s.vx) * i * .22, s.y, 0, 0, 1.15, 0, s.size * (1 - i * .3), s.size * (1 - i * .3), 1, i ? '#ffffff' : '#ff3b4c') }
        // The smoke gun has no bullets: only puffs that grow and slow down.
        else if (s.kind === 'humo') { if (puffs.count < PUFFS - 20) { puffAt.setXYZ(puffs.count, s.id % 17 / 17, Math.min(.9, .15 + s.age * 1.1), 0); place(puffs, s.x, s.y, .2, 0, 0, 0, s.size * .8, undefined, undefined, s.id % 2 ? '#ffffff' : '#d8d2f0') } }
        else {
          const shape = (s.kind === 'bateada' ? s.was ?? 'zapatilla' : s.kind) as keyof typeof T.SHOTS, [spin, tilt, big] = attitude(s, turn); for (const m of shotG[shape]) place(m, s.x, s.y, 0, 0, tilt, spin, big)
          if (s.kind === 'bateada') place(beam, s.x - Math.cos(turn) * .9, s.y - Math.sin(turn) * .9, -.05, 0, 0, turn, 1.1, 1.6, 1, '#ffd23f')
          const tail = { bajo: '#ff9a3a', bola: '#9aa4b8', cohete: Math.random() < .5 ? '#ffd23f' : '#ff7a2a', vinilo: '#ffd98a' }[s.kind as 'bajo']; if (tail) dust.push({ x: s.x - Math.cos(turn) * .3, y: s.y - Math.sin(turn) * .3, z: 0, vx: 0, vy: 0, vz: 0, s: .1, age: 0, life: .22, color: tail })
        }
        // Red belongs to whatever hurts: a thin halo on everything they throw.
        if (!s.mine && s.kind !== 'chist' && s.kind !== 'temblor') { shade(s.x, 0, 0, .5); const r = s.size + .1; place(hush, s.x, s.y, -.12, 0, 0, 0, r, r, .3, '#ff2f4a') }
      }

      // Notes rise from the party; everything loose falls and fades by shrinking.
      noteAt -= dt; if (noteAt <= 0) { noteAt = .4; const party = g.foes.filter(f => f.state === 'dance' && Math.abs(f.x - g.cam) < api.view / 2), f = party[Math.floor(Math.random() * party.length)]; if (f) dust.push({ x: f.x + rnd(.4), y: f.y + 1.9, z: -1, vx: rnd(.5), vy: 1.3, vz: 0, s: .42, age: 0, life: 1.3, color: FLOAT_COLORS[Math.floor(Math.random() * 4)], note: true }) }
      if (smoke.length > PUFFS) smoke = smoke.slice(-PUFFS); if (dust.length > BITS) dust = dust.slice(-BITS)
      smoke = smoke.filter(p => { p.age += dt; if (p.age < 0) return true; const k = p.age / p.life; if (k >= 1) return false; p.vx *= .93; p.vy *= .94; p.x += p.vx * dt; p.y += (p.vy + .8) * dt; p.seed ??= Math.random(); if (puffs.count < PUFFS) puffAt.setXYZ(puffs.count, p.seed, k, p.heat ?? 0); place(puffs, p.x, p.y, p.z, 0, 0, 0, p.r * (k < .25 ? .6 + k * 2.4 : 1.2 * (1 - (k - .25) / .75)), undefined, undefined, p.color); return true })
      rings = rings.filter(r => { r.age += dt; if (r.age < 0) return true; const k = r.age / r.life; if (k >= 1) return false; const s = r.from + (r.to - r.from) * (1 - (1 - k) ** 2); place(hush, r.x, r.y, r.z, 0, 0, 0, s, s, .5 * (1 - k * .8), r.color); return true })
      dust = dust.filter(b => { b.age += dt; const k = b.age / b.life; if (k >= 1) return false; if (!b.note) b.vy -= 15 * dt; else { b.vy *= .97; b.vx = b.vx * .96 + Math.sin(b.age * 6 + b.s * 40) * .06 } b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.note) place(notes, b.x, b.y, Math.max(b.z, -1), 0, 0, Math.sin(b.age * 5) * .3, b.s * Math.min(1, k * 6) * Math.min(1, (1 - k) * 3), undefined, 1, b.color); else { const fast = Math.hypot(b.vx, b.vy), s = b.s * (1 - k * .7); if (fast > 1.5) place(bits, b.x, b.y, b.z, 0, 0, Math.atan2(b.vy, b.vx), s * (1 + Math.min(3, fast * .34)), s * .6, s * .6, b.color); else place(bits, b.x, b.y, b.z, b.age * 9, 0, b.age * 7, s, undefined, undefined, b.color) }; return true })
      if (aim.visible) { aim.position.z = -.75; for (const d of [-1, 1]) place(beam, aim.position.x, aim.position.y + d * aim.scale.y / 2, -.72, 0, 0, 0, aim.scale.x / 1.5, .5, .2, '#ff2f4a') }
      for (const m of [beam, wave, hush, lit, puffs, bits, notes, blobs, ...Object.values(shotG).flat()]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = m.count > 0 }
      puffAt.needsUpdate = true

      if (aim.visible) { stripes.repeat.set(aim.scale.x / .8, aim.scale.y / .8); stripes.offset.x = o.reduced ? 0 : -time * .6; aim.material.opacity = o.reduced ? .32 : .3 + Math.sin(time * 6) * .05 }
      if (look === 'pixel') { renderer.setRenderTarget(small); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(screen, flat) } else if (glowing) after!.draw(scene, camera); else renderer.render(scene, camera)
      if (look === '3d') sparks?.draw(camera, dt)
      // A phone that cannot keep up gets fewer pixels first and no shadows later. The new size waits for the next picture:
      // changing it now would wipe the one just painted. If fewer pixels change nothing, it is a phone held at 30: it gets them back.
      if (!lite && dt > 0) { frames++; spent += dt; if (frames >= 60) {
        const each = spent / frames, held30 = each > 1 / 34 && each < 1 / 27; if (tried && --tried.wait <= 0) { if (held30 && tried.held && each > tried.each * .94) { capped = true; ratio = tried.ratio; refit = true; remember() } tried = null }
        slow = each > 1 / 46 && !tried && !(capped && held30) ? slow + 1 : 0; good = each < 1 / 57 ? good + 1 : 0; frames = 0; spent = 0
        if (climbs && good >= 4 && look === '3d' && glowing && !dim) { climbs = false; ratio = best; refit = true; remember() }
        else if (slow >= 2 && !leaving) {
          slow = 0; climbs = false
          if (look === '3d' && ratio > 1) { tried = { ratio, each, held: held30, wait: 2 }; ratio = Math.max(1, ratio - .5); refit = true } else if (!dim) shadeless()
          // Painting straight to the screen needs its own shaders: they are built on the side first, and nothing stops.
          else if (glowing && look === '3d') { leaving = true; void renderer.compileAsync(scene, camera).catch(() => {}).then(() => { leaving = false; glowing = false; remember() }) }
          remember()
        }
      } }
    },
    dispose() { sparks?.dispose(); el.removeEventListener('webglcontextlost', lost); for (const p of people.values()) p.dispose(); street.dispose(); for (const t of trash) t.dispose(); after?.dispose(); releaseCasts(); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove() },
  }
  /** How much street fits; against the machine an upright phone steps back until both are in the picture. */
  const frame = () => {
    const aspect = W / H, least = 9.6 + 5.4 * framed * (1 - near); tall = aspect > 1.2 ? 8.5 + (chief === 'helicoptero' ? 1.2 * framed : 0) : 9.4; if (tall * aspect < least) tall = least / aspect; { const most = 18.5 + (chief === 'helicoptero' ? 2 * framed : 0); if (tall * aspect > most) tall = most / aspect } tall *= 1 - .26 * near
    base = (aspect > 1.2 ? -2.1 + (chief === 'helicoptero' ? .7 : -.2) * framed : -1.5) + .75 * near; api.view = tall * aspect
  }
  const fit = () => {
    if (look === 'pixel') { const rows = Math.round(PIXEL_ROWS * Math.max(1, tall / 8)), cols = Math.round(rows * W / H); small.setSize(cols, rows); post.uniforms.size.value.set(cols, rows); renderer.setPixelRatio(lite ? .5 : Math.min(2, window.devicePixelRatio || 1)) } else renderer.setPixelRatio(ratio)
    renderer.setSize(W, H, false); if (glowing) after!.size(el.width, el.height)
  }
  const shade = (x: number, y: number, z: number, w: number) => place(blobs, x, y + .025, z, -Math.PI / 2, 0, 0, w, w * .5, 1)
  const floorOf = (g: Game, x: number, y: number) => { let best = 0; for (const p of g.level.platforms) if (x > p.x && x < p.x + p.w && y >= p.y - .05 && p.y > best) best = p.y; return best }
  /** Turn, tilt and size of whatever flies as an object. */
  const attitude = (s: Game['shots'][number], turn: number): [number, number, number] => {
    switch (s.kind) {
      case 'cohete': case 'burofax': case 'bajo': return [turn, 0, 1.1]
      case 'plato': return [s.age * 24, .9, 1]
      case 'vinilo': return [s.age * 22, .7, 1]
      case 'casete': case 'multa': case 'llaves': return [s.age * 13, 0, 1]
      case 'flotador': return [-s.x / .34, 0, 1]
      case 'papel': return [Math.sin(s.age * 9) * .3, 0, 1]
      case 'sello': return [0, 0, 1.15]
      case 'bateada': return [s.age * 32, 0, 1.25]
      case 'om': return [0, Math.sin(s.age * 6) * .5, 1]
      default: return [s.age * 9 * Math.sign(-s.vx || 1), 0, 1]
    }
  }
  const thingFoe = (f: Foe, kind: ThingKind) => {
    let t = objects.get(f.id)
    if (!t) { t = solid(objectG[kind]); if (kind === 'dron') t.add(new THREE.Mesh(rotorG, toon)); objects.set(f.id, t); scene.add(t) }
    t.position.set(f.x, f.y, 0); t.scale.set(1, 1, 1); t.rotation.y = f.face < 0 ? Math.PI : 0
    if (kind === 'dron') { t.rotation.z = -f.vx * .06 * f.face; t.children[2].position.y = Math.sin(time * 60) * .012 }
    else if (kind === 'robot') { t.scale.setScalar(1.12); t.position.x += f.state === 'windup' ? rnd(.05) : 0; t.rotation.z = f.state === 'lunge' ? .12 * f.face : 0; if (f.state === 'lunge' && Math.random() < .6) smoke.push({ x: f.x - f.face * .5, y: .12, z: .2, vx: -f.face * 2, vy: .6, r: .14, age: 0, life: .3, color: '#a8a29a' }) }
    else t.scale.setScalar(1 + (f.state === 'windup' ? Math.sin(time * 50) * .05 : 0))
    paint(t, f.hurt > 0 || kind === 'robot' && f.state === 'windup' && Math.floor(time * 14) % 2 === 0)
  }
  const letGo = (f: Foe, away: number) => {
    if (o.reduced) return
    const body = held.get(f.id), shape = DROPS[f.kind], fly = { vx: away * (2.5 + Math.random() * 2), vy: 9 + Math.random() * 2, spin: away * -(9 + Math.random() * 5), age: 0 }
    if (body) { held.delete(f.id); body.matrixAutoUpdate = true; body.matrix.decompose(body.position, body.quaternion, body.scale); paint(body, false); loose.push({ body, x: body.position.x, y: body.position.y, z: .5, turn: body.rotation.z, ...fly }) } else if (shape) loose.push({ shape, x: f.x, y: f.y + 1.2, z: .5, turn: 0, ...fly })
    ring(f.x, f.y + .9, .2, 1.15, .16, '#fff3d8', 0, .4)
  }
  /** Plates off the machine. */
  const burst = (x: number, y: number, n: number) => { if (!o.reduced) for (let i = 0; i < n; i++) { const body = solid(plates[i % plates.length]); scene.add(body); loose.push({ body, x: x + rnd(1.2), y: y + rnd(.7), z: .8, vx: rnd(7), vy: 7 + Math.random() * 6, turn: rnd(3), spin: rnd(13), age: 0 }) } }
  let torn = 0, fallen = 0
  /** Two wounds while it fights; three blows, each one lower, when it gives up. */
  const wounds = (g: Game) => {
    const b = g.boss; if (!b) { torn = fallen = 0; holes.forEach(h => { h.visible = false }); return }
    const now = b.hp <= b.max / 3 ? 2 : b.hp <= b.max * 2 / 3 ? 1 : 0, y = b.y + 2
    if (now > torn && b.move !== 'enter') { burst(b.x, y, 4); shake = Math.max(shake, .4); ring(b.x, y, .5, 3.4, .3, '#fff3d8', 0, 1); flare(b.x, y, 2.6) } torn = now; holes.forEach((h, i) => { h.visible = i < now })
    if (b.move !== 'fuera') { fallen = 0; return }
    const blow = b.t > 2.2 ? 3 : b.t > 1.2 ? 2 : b.t > .2 ? 1 : 0; if (blow > fallen) { fallen = blow; burst(b.x, y, 3 + blow); shake = Math.max(shake, .3 + blow * .12); for (let i = 0; i < blow; i++) ring(b.x, y - blow * .3, .5, 1.8 + blow * .5, .36, i % 2 ? '#ffa53c' : '#fff3d8', i * .08, 1); if (blow > 1) flare(b.x, y, 1.2 + blow * .6) }
    if (!o.reduced) { hull.rotation.z -= fallen * .055; hull.position.y -= fallen * .1 }
  }
  /** Up, over and off the bottom of the picture. */
  const flying = (dt: number) => { loose = loose.filter(l => {
    l.age += dt; if (l.age > 1.1) { l.body?.removeFromParent(); return false } l.vy -= 24 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.z += dt * 1.6; l.turn += l.spin * dt
    if (l.body) { l.body.position.set(l.x, l.y, l.z); l.body.rotation.z = l.turn } else for (const m of shotG[l.shape!]) place(m, l.x, l.y, l.z, 0, .4, l.turn, 1.1)
    return true
  }) }
  const bird = (f: Foe) => {
    let t = birds.get(f.id); if (!t) { t = solid(pigeonG); for (const d of [1, -1]) { const w = new THREE.Mesh(wings, toon); w.position.set(0, .34, d * .12); w.scale.z = d; t.add(w) } birds.set(f.id, t); scene.add(t) }
    t.position.set(f.x, f.y, 0); t.rotation.set(0, f.face < 0 ? Math.PI : 0, f.state === 'lunge' ? -.45 + (1 - f.act / 1.15) * .9 : 0); t.scale.setScalar(.85)
    const flap = Math.sin(time * (f.state === 'windup' ? 44 : 22) + f.id) * (f.state === 'lunge' ? .15 : .8); t.children[2].rotation.x = -flap; t.children[3].rotation.x = flap; paint(t, f.hurt > 0 || f.state === 'windup' && Math.floor(time * 14) % 2 === 0)
  }
  /** Steam, things that cross, marks where something is about to fall. */
  const crossing = (g: Game, dt: number) => {
    for (const v of g.level.vents) if (Math.abs(v.x - g.cam) < api.view / 2 + 1 && dt > 0) { const t = (g.time + v.phase) % VENT.every; if (blowing(g, v)) smoke.push({ x: v.x + rnd(.14), y: .15, z: rnd(.2), vx: rnd(.4), vy: 7.5, r: .3, age: 0, life: .42, color: Math.random() < .5 ? '#ffffff' : '#dfe8ee' }); else if (t < VENT.warn && Math.random() < .35) smoke.push({ x: v.x + rnd(.2), y: .1, z: .1, vx: rnd(.3), vy: 1.4, r: .11, age: 0, life: .4, color: '#ffffff' }) }
    for (const t of sweeps.values()) t.visible = false
    for (const s of g.sweeps) { const t = sweeps.get(s.kind); if (!t || s.wait > 0) continue; t.visible = true; t.rotation.y = s.dir === 1 ? Math.PI : 0; t.position.set(s.x, s.kind === 'vagoneta' || s.kind === 'coche' ? Math.abs(Math.sin(time * 30)) * .02 : 0, 0); if (s.kind === 'sabana') t.rotation.z = Math.sin(time * 9) * .1; else if (s.kind === 'ola') { t.scale.y = 1 + Math.sin(time * 11) * .07; place(blobs, s.x, .03, 0, -Math.PI / 2, 0, 0, 2, 1.7, 1); if (dt > 0 && Math.random() < .7) dust.push({ x: s.x, y: .7, z: rnd(.7), vx: (s.dir ?? -1) * 5, vy: 3 + Math.random() * 2, vz: 0, s: .11, age: 0, life: .4, color: Math.random() < .5 ? '#ffffff' : '#8fe4ff' }) } else if (s.kind === 'carrito') { t.rotation.z = Math.sin(time * 40) * .03; shade(s.x, 0, 0, 1.2) } else if (s.kind === 'vagoneta' || s.kind === 'coche') { place(blobs, s.x, .03, 0, -Math.PI / 2, 0, 0, 3.4, 1.6, 1); if (Math.random() < .6) dust.push({ x: s.x - (s.dir ?? -1), y: .1, z: .7, vx: (s.dir ?? -1) * -4, vy: 2, vz: 0, s: .08, age: 0, life: .3, color: s.kind === 'coche' ? '#8a8590' : '#ffd23f' }) } }
    const warned = g.sweeps.find(s => s.wait > 0); if (warned) { const S = SWEEP[warned.kind]; aim.visible = true; aim.position.set(g.cam, (S.y0 + S.y1) / 2, .3); aim.scale.set(api.view, S.y1 - S.y0, 1) } else if (!g.boss) aim.visible = false
    marks = marks.filter(m => { m.age += dt; if (m.age > 1.05) return false; place(blobs, m.x, .05, 0, -Math.PI / 2, 0, 0, .7 + m.age, .5 + m.age * .5, 1); place(hush, m.x, .08, 0, -Math.PI / 2, 0, 0, .75, .5, .4, Math.floor(m.age * 10) % 2 ? '#ff3b4c' : '#ffd08a'); return true })
  }
  /** Gusts: loose papers first, then lines that cross the picture while it pushes. */
  const drawWind = (g: Game, dt: number) => {
    const w = windAt(g), push = gust(g), warn = Boolean(w && !g.boss && w.t < GUST.warn) || g.boss?.move === 'rafaga' && g.boss.t < .8; if (!push && !warn) return
    // From the right, or from the left when the train brakes the other way.
    const d = push > 0 || !push && w && w.z.push > 0 ? -1 : 1, right = g.cam + d * api.view / 2
    if (dt > 0 && Math.random() < (push ? .7 : .3)) dust.push({ x: right, y: .6 + Math.random() * 5, z: rnd(.8), vx: (push ? -13 : -8) * d, vy: 2 + Math.random() * 3, vz: 0, s: .15, age: 0, life: 1, color: ['#f4ead0', '#8fbf6a', '#ffffff'][Math.floor(Math.random() * 3)] })
    if (push) for (let i = 0; i < 9; i++) place(beam, right - d * (time * 17 + i * 4.3) % api.view, .5 + (i * 2.7) % 5.4, .9, 0, 0, 0, 1 + (i % 3) * .5, .32, .3, '#ffffff')
  }
  const drawCopier = (g: Game) => {
    const b = g.boss; copier.visible = Boolean(b); if (!b) return
    const from = b.x - BOSS_BOX.half, jam = b.move === 'atasco', out = b.move === 'fuera'
    copier.position.set(b.x + (jam || out ? rnd(.05) : 0), Math.abs(Math.sin(time * (b.move === 'papel' ? 26 : 9))) * .03, -.3); copier.rotation.z = out ? sway() : jam ? .03 : 0; copier.scale.y = squash(b.move === 'escaner' && b.t < .9 || b.move === 'papel' && b.t < .75, b.move === 'escaner' && b.t < 1.2 || b.move === 'sellos' && b.t < .7); paint(copier, b.hurt > .05); place(blobs, b.x, .03, 0, -Math.PI / 2, 0, 0, 5.4, 2.4, 1)
    if (b.move === 'escaner' && b.t < .9) { aim.visible = true; aim.position.set((from + g.level.boss.from) / 2, b.roof ? 2.6 : .5, .3); aim.scale.set(from - g.level.boss.from, b.roof ? 1.6 : 1, 1) }
    const x = scan(g, b); if (x !== null) { ray.visible = true; const y = b.roof ? 2.6 : .55, tallRay = b.roof ? 1.7 : 1.15; ray.position.set(x, y, .5); ray.rotation.z = 0; ray.scale.set(.85, tallRay, 1); for (const d of [-.14, 0, .14]) place(beam, x + d, y, .5, 0, 0, Math.PI / 2, tallRay * .63, d ? 1 : 2.4, 2, d ? '#7affd8' : '#ffffff') }
    if (b.move === 'papel' && b.t < .75 || b.move === 'copias') place(hush, from - .2, 1.4, .6, 0, .9, 0, .7 + Math.sin(time * 20) * .1, undefined, 1, '#ff3b4c')
    if (dt_ > 0 && (stuck(b) || out) && Math.random() < .5) dust.push({ x: from + rnd(.4), y: 1.6 + Math.random() * 2, z: .6, vx: rnd(3) - 1, vy: 4, vz: 0, s: .2, age: 0, life: .7, color: '#ffffff' })
    if (dt_ > 0 && (stuck(b) ? Math.random() < .5 : b.hp < b.max * .66 && Math.random() < .1)) smoke.push({ x: b.x + .6, y: 3.4, z: 0, vx: .4, vy: 1.4, r: .3, age: .25, life: .9, color: '#5a525e' })
  }
  let was = 0
  const drawCopter = (g: Game) => {
    const b = g.boss; copter.visible = Boolean(b); if (!b) return
    const from = g.level.boss.from, to = g.level.boss.to, tilt = dt_ > 0 ? Math.max(-.3, Math.min(.3, (b.x - was) / dt_ * -.02)) : copter.rotation.z; was = b.x
    copter.position.set(b.x + (stuck(b) || b.move === 'fuera' ? rnd(.05) : 0), b.y, 0); copter.rotation.z += (tilt + (stuck(b) ? Math.sin(time * 7) * .1 : 0) - copter.rotation.z) * .2; blades.rotation.y = time * (stuck(b) ? 5 : 27); paint(copter, b.hurt > .05); shade(b.x, 0, 0, 4.4)
    if (b.move === 'pasada' && b.t < 1.25) { aim.visible = true; aim.position.set((from + to) / 2, 2.35, .3); aim.scale.set(to - from, 1.9, 1) }
    if (b.move === 'foco') { const h = g.hero, x0 = b.x - 1.1, y0 = b.y + .35, dx = h.x - x0, dy = h.y + .8 - y0, d = Math.hypot(dx, dy); ray.visible = true; ray.position.set(x0 + dx / 2, y0 + dy / 2, .35); ray.rotation.z = Math.atan2(dy, dx); ray.scale.set(d, .7 + (b.t < 1.2 ? .5 : 0), 1); if (b.t < 1.2) place(hush, h.x, h.y + .8, .6, 0, 0, 0, 1.3 - b.t * .5, undefined, .5, Math.floor(time * 10) % 2 ? '#ff3b4c' : '#fff3b8') }
    if (stuck(b)) for (let i = 0; i < 2; i++) place(beam, b.x + 1 + rnd(.8), b.y + 2 + rnd(.3), .5, 0, 0, rnd(3), .5, 1.4, 1, i ? '#ffffff' : '#7ae0ff')
    if (dt_ > 0 && (stuck(b) || b.move === 'fuera' ? Math.random() < .5 : b.hp < b.max * .66 && Math.random() < .14)) smoke.push({ x: b.x + 1, y: b.y + 1.7, z: 0, vx: 1.4, vy: 1, r: .32, age: .25, life: .9, color: '#5a525e' })
  }
  const drawDigger = (g: Game) => {
    const b = g.boss; digger.visible = bit.visible = Boolean(b); if (!b) return
    const out = drill(b), busy = b.move === 'taladro', tremble = busy && b.t < 1 || b.move === 'fuera' ? rnd(.07) : 0, from = b.x - BOSS_BOX.half
    digger.position.set(b.x + .5 + tremble, Math.abs(Math.sin(time * 12)) * .02, -.5); digger.rotation.z = b.move === 'fuera' ? sway() : 0; digger.scale.y = squash(b.move === 'taladro' && b.t < 1 || b.move === 'corriente' && b.t < 1, b.move === 'taladro' && b.t < 1.3); cutter.rotation.x = b.move === 'fuera' || stuck(b) ? cutter.rotation.x : time * (busy ? 14 : 3); paint(digger, b.hurt > .05)
    // Drill: the whole floor of the arena while it is out.
    bit.position.set(b.x - 1.2 + tremble, .95, 0); bit.scale.set(1.2 + out * (from - g.level.boss.from + .9), 1.08, 1.08); bit.rotation.x = busy && !stuck(b) ? time * 30 : bit.rotation.x; paint(bit, b.hurt > .05)
    if (busy && b.t < 1) { aim.visible = true; aim.position.set((from + g.level.boss.from) / 2, .9, .3); aim.scale.set(from - g.level.boss.from + 2, 1.75, 1) }
    else if (b.move === 'corriente') {
      const y = b.roof ? 2.5 : .14, spans = b.roof ? g.level.platforms.filter(p => p.x > g.level.boss.from).map(p => [p.x, p.x + p.w]) : [[g.level.boss.from - 1, from]]
      if (b.t < 1) { aim.visible = !b.roof; aim.position.set((spans[0][0] + spans[0][1]) / 2, .17, .3); aim.scale.set(spans[0][1] - spans[0][0], .34, 1); if (b.roof) for (const [p, q] of spans) for (let x = p + .4; x < q; x += .8) if (Math.random() < .3) dust.push({ x, y, z: .4, vx: rnd(1), vy: 2, vz: 0, s: .1, age: 0, life: .25, color: '#8fe4ff' }) }
      else if (live(b)) for (const [p, q] of spans) for (let x = p + .5; x < q; x += 1) for (const d of [0, 1]) place(beam, x + d * .5, y + .16 + rnd(.12), .5, 0, 0, (d ? -1 : 1) * (.45 + rnd(.2)), .5, 1.5, 1, d ? '#ffffff' : '#7ae0ff')
    } else if (b.move === 'anuncio' && Math.floor(time * 6) % 2) place(hush, from - .3, 2.1, .6, 0, .9, 0, .9, .9, 1, '#ff3b4c')
    if (dt_ > 0 && (stuck(b) ? Math.random() < .5 : b.hp < b.max * .66 && Math.random() < .12)) smoke.push({ x: b.x + 1.4, y: 4.1, z: 0, vx: .4, vy: 1.4, r: .32, age: .25, life: .9, color: '#5a525e' })
    place(blobs, b.x + .8, .03, 0, -Math.PI / 2, 0, 0, 6, 3, 1)
  }
  let dt_ = 0, squashed = 1
  /** Even the machines leave dancing. */
  const sway = () => Math.sin(time * 7.2) * .1
  /** Down while it gathers strength, up when it lets go. */
  const squash = (gather: boolean, release: boolean) => { squashed += ((gather ? .92 : release ? 1.06 : 1) - squashed) * Math.min(1, dt_ * (gather ? 7 : 22)); return squashed }
  const drawBoss = (g: Game) => {
    ray.visible = false
    if (chief !== 'barredora') { water.visible = foam.visible = boss.visible = false; if (g.boss) aim.visible = false; if (chief === 'tuneladora') drawDigger(g); else if (chief === 'fotocopiadora') drawCopier(g); else drawCopter(g); return }
    const b = g.boss; boss.visible = Boolean(b); water.visible = foam.visible = aim.visible = false; if (!b) return
    const shakeIt = b.move === 'carga' && b.t < 1 ? rnd(.06) : b.move === 'fuera' ? rnd(.09) : 0; boss.position.set(b.x + shakeIt, Math.abs(Math.sin(time * 14)) * .03, -.2); boss.rotation.z = b.move === 'fuera' ? sway() : 0; boss.scale.y = squash(b.move === 'carga' && b.t < 1 || b.move === 'agua' && b.t < .95 || b.move === 'basura' && b.t < .55, b.move === 'carga' && b.t < 2 || b.move === 'agua' && b.t < 1.2)
    brushes.forEach((t, i) => { t.rotation.y = time * (b.move === 'carga' ? 22 : 7) * (i ? -1 : 1) }); beacons.forEach((t, i) => t.scale.setScalar(Math.floor(time * 6 + i) % 2 ? 1.35 : .8)); paint(boss, b.hurt > .05)
    place(blobs, b.x, .03, 0, -Math.PI / 2, 0, 0, 5.6, 2.4, 1)
    const j = jet(b), y = b.roof ? 3.1 : b.low ? .4 : 1.5, from = b.x - BOSS_BOX.half, to = g.level.boss.from - 2; nozzle.rotation.z = b.move === 'agua' ? (b.roof ? -.05 : b.low ? .75 : .5) : b.move === 'basura' ? -.7 : .1
    if (b.move === 'agua' && !j && b.t <= .95) { aim.visible = true; aim.position.set((from + to) / 2, y, .3); aim.scale.set(from - to, b.low ? .7 : .85, 1) }
    if (j) { water.visible = foam.visible = true; for (const w of [water, foam]) { w.position.set((from + to) / 2, y, -.55); w.scale.set(1 + Math.sin(time * 50) * .1, from - to, 1 + Math.sin(time * 40) * .1) } foam.position.y += Math.sin(time * 30) * .08; for (let i = 0; i < 2; i++) dust.push({ x: to + Math.random() * (from - to), y: y + rnd(.3), z: .3, vx: -5, vy: 1 + Math.random() * 2, vz: rnd(1), s: .13, age: 0, life: .35, color: i ? '#ffffff' : '#8fe4ff' }) }
    if (stuck(b) && b.move === 'carga') { boss.rotation.z = .035; beacons.forEach(t => t.scale.setScalar(.5)) }
    if ((stuck(b) ? Math.random() < .5 : b.hp < b.max * .66 && b.move !== 'fuera' && Math.random() < (b.hp < b.max * .33 ? .2 : .08))) smoke.push({ x: b.x + 1.2, y: 3.6, z: 0, vx: .4, vy: 1.4, r: .32, age: .25, life: .9, color: '#5a525e' })
  }
  function sync<I extends { id: number; x: number }>(items: I[], map: Map<number, THREE.Group>, shape: (i: I) => THREE.BufferGeometry, set: (t: THREE.Group, i: I) => void, cam: number) {
    const live = new Set(items.map(i => i.id)); for (const [id, t] of map) if (!live.has(id)) { t.removeFromParent(); map.delete(id) }
    for (const i of items) { let t = map.get(i.id); if (!t) { t = solid(shape(i)); map.set(i.id, t); scene.add(t) } t.visible = Math.abs(i.x - cam) < api.view / 2 + 2; if (t.visible) set(t, i) }
  }
  return api
}
