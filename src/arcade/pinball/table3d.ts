import { CHEERS, WAVE_GAP, WAVE_SPEED, swell, wave, type CheerKind } from './cues'
import { CORNERS, paintCorners, paintPlayfield } from './paint'
import { fontsFor } from './fonts'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ShotLights } from './scoring'
import { INLANE_GUIDES, LANE_STUBS, MOVER, RETURN_GUIDES, dropSpots, inFront, rampGeometry, rampsOf, shotSpots, SHOT_COLORS, sideLanes, topLaneGuides, type TableDef } from './tables'

/**
 * DANZ PINBALL in 3D (owner's choice, 11/12/2026). The Matter physics and the painted playfield stay as they are:
 * the 2D canvas is used as the playfield texture, and three.js draws the cabinet, rails, toys, flippers and the
 * chrome ball on top, seen from an inclined camera like a console pinball. 1 unit = 10 px of the physics world.
 */
export type Sync3D = {
  balls: { x: number; y: number; h: number }[]
  flippers: { px: number; py: number; cx: number; cy: number; len: number }[]
  dropsDown: boolean[]
  /** Letter lanes lit so far (B-P-M, A-M-Z…). */
  letters: boolean[]
  flash: (key: string) => boolean
  mode: boolean
  beat: number
  /** Return guides still closed (level 1 keeps both; they sink into the table as the level goes up). */
  guidesUp: boolean[]
  /** Moving target of levels 3 and 4, or null. */
  mover: { x: number; y: number } | null
  /** The table's boss and the hits it has left, or null while it is away. */
  boss?: { x: number; y: number; left: number } | null
  /** Seconds since the last level-up (drives the burst animation). */
  levelAge: number
  /** Celebration running, its age in milliseconds and where it started. */
  cheer?: { kind: CheerKind; age: number; x: number; y: number } | null
  /** Multiball running (the room dims for a moment when it starts). */
  multiball?: boolean
  multiplier: number
  /** What each aimed shot is worth, and whether lit arrows are on in this blink. */
  shots?: ShotLights
  blink: boolean
}
export type Host3D = { saver: boolean; onReady: () => void; onLost: () => void; onBack: () => void }

const QUALITY = 'danz-pinball-calidad-v1', WEEK = 7 * 86_400_000
/** How far this phone had to come down last time; forgotten after a week, in case it was just a bad day. */
const readQuality = () => { try { const v = JSON.parse(localStorage.getItem(QUALITY) ?? 'null') as { level?: unknown; at?: unknown } | null; return v && typeof v.at === 'number' && Date.now() - v.at < WEEK && Number.isInteger(v.level) ? Math.max(0, Math.min(4, v.level as number)) : 0 } catch { return 0 } }
const saveQuality = (level: number) => { try { localStorage.setItem(QUALITY, JSON.stringify({ level, at: Date.now() })) } catch { /* Private mode. */ } }

type Mat = THREE.Material
/** Triangles of a mesh by material, as separate geometries in the space of its parent. */
function pieces(m: THREE.Mesh): [Mat, THREE.BufferGeometry][] {
  const g = m.geometry, index = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i)
  const cutOut = (list: number[]) => {
    const seen = new Map<number, number>(), idx = list.map(i => { let n = seen.get(i); if (n === undefined) { n = seen.size; seen.set(i, n) } return n }), out = new THREE.BufferGeometry()
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
      const a = g.attributes[name], data = new Float32Array(seen.size * size)
      if (a) for (const [from, to] of seen) for (let k = 0; k < size; k++) data[to * size + k] = a.getComponent(from, k)
      out.setAttribute(name, new THREE.BufferAttribute(data, size))
    }
    out.setIndex(idx); m.updateMatrix(); out.applyMatrix4(m.matrix)
    if (m.matrix.determinant() < 0) { const q = out.index!.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t } }
    return out
  }
  if (!Array.isArray(m.material)) return [[m.material, cutOut(index)]]
  const lists = new Map<Mat, number[]>()
  for (const gr of g.groups) { const mat = m.material[gr.materialIndex ?? 0], l = lists.get(mat) ?? []; for (let i = gr.start; i < Math.min(index.length, gr.start + gr.count); i++) l.push(index[i]); lists.set(mat, l) }
  return [...lists].map(([mat, l]) => [mat, cutOut(l)])
}
/** Joins the still pieces inside `parent` that share a material, so the phone draws them in one go. Pieces in `moving` stay apart. */
function joinStill(parent: THREE.Object3D, moving: Set<THREE.Object3D>, keep: (g: THREE.BufferGeometry) => void) {
  const bins = new Map<string, { mat: Mat; cast: boolean; receive: boolean; parts: THREE.BufferGeometry[]; from: THREE.Mesh[] }>()
  for (const o of [...parent.children]) {
    if (!(o instanceof THREE.Mesh)) { if (o instanceof THREE.Group) joinStill(o, moving, keep); continue }
    if (moving.has(o) || o.children.length || !o.visible) continue
    for (const [mat, geo] of pieces(o as THREE.Mesh)) {
      const key = `${mat.uuid}${o.castShadow}${o.receiveShadow}`, bin = bins.get(key) ?? { mat, cast: o.castShadow, receive: o.receiveShadow, parts: [], from: [] }
      bin.parts.push(geo); bin.from.push(o as THREE.Mesh); bins.set(key, bin)
    }
    parent.remove(o)
  }
  for (const b of bins.values()) {
    const g = b.parts.length > 1 ? mergeGeometries(b.parts, false)! : b.parts[0]; if (b.parts.length > 1) b.parts.forEach(p => p.dispose())
    keep(g); const m = new THREE.Mesh(g, b.mat); m.castShadow = b.cast; m.receiveShadow = b.receive; m.matrixAutoUpdate = false; parent.add(m)
  }
}
/** A moving piece printed with several materials: one draw per material instead of one per face. */
function joinFaces(m: THREE.Mesh, keep: (g: THREE.BufferGeometry) => void) {
  if (!Array.isArray(m.material) || new Set(m.material).size === m.material.length) return
  const p = m.position.clone(), q = m.quaternion.clone(), s = m.scale.clone(); m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1)
  const parts = pieces(m); m.position.copy(p); m.quaternion.copy(q); m.scale.copy(s)
  const g = mergeGeometries(parts.map(x => x[1]), true)!; parts.forEach(x => x[1].dispose()); keep(g); m.geometry = g; m.material = parts.map(x => x[0])
}

const W = (x: number) => (x - 180) / 10, Z = (y: number) => (y - 320) / 10
/** Height of the glass over the playfield: toys stay below it. */
const GLASS_Y = 5.8

export function createTable3D(host: HTMLElement, def: TableDef, lights: HTMLCanvasElement, reduced: boolean, events: Host3D) {
  const L = def.layout, P = def.palette
  /** Extra height of the table (its top is at y = -E) and the same in 3D units. */
  const E = L.extra ?? 0, U = E / 10
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false })
  let dpr = Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(dpr)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.setClearColor(0x050507)
  renderer.domElement.className = 'pinball-3d'
  host.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  // Reflections: a dark club room with soft boxes in the table colours, so chrome and the ball reflect the venue.
  let env: THREE.WebGLRenderTarget | null = null
  const reflect = () => {
    const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment()
    const panel = (w: number, h: number, color: number, k: number, x: number, y: number, z: number, ry = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; room.add(m)
    }
    panel(20, 1.6, P.accent, 6, 0, 9, -13.5)                     // venue colour strips on the room walls
    panel(1.6, 12, P.accent2, 5, -13.5, 7, 0, Math.PI / 2)
    panel(1.6, 12, P.accent3, 3, 13.5, 7, 0, -Math.PI / 2)
    env?.dispose(); env = pmrem.fromScene(room, 0.04); scene.environment = env.texture; scene.environmentIntensity = 0.5
    room.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose() } }); pmrem.dispose()
  }
  reflect()

  const disposables: { dispose(): void }[] = [{ dispose: () => env?.dispose() }]
  let disposed = false
  const keep = <T extends { dispose(): void }>(x: T) => { disposables.push(x); return x }

  // Each venue is its own machine: El Antro is a black club cabinet in chrome and neon, Amazonia a green jungle
  // cabinet in brass with vines and leaves.
  const jungle = def.id === 'amazonia', club = def.id === 'antro', fire = def.id === 'shango', FT = fontsFor(def.id)
  // Materials.
  const chrome = keep(new THREE.MeshStandardMaterial({ color: jungle ? 0xe6b65c : 0xdfe2ea, metalness: 1, roughness: jungle ? 0.3 : 0.27 }))
  const blackMetal = keep(new THREE.MeshStandardMaterial({ color: 0x15151a, metalness: 0.6, roughness: 0.4 }))
  // Cabinet wood: dark stained grain painted into a small canvas (no image files).
  const woodTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512
    const g = c.getContext('2d')!; g.fillStyle = jungle ? '#0f3a22' : club ? '#120d16' : fire ? '#140805' : '#2a1a14'; g.fillRect(0, 0, 256, 512)
    let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    if (jungle) for (let i = 0; i < 40; i++) { g.save(); g.translate(rnd() * 256, rnd() * 512); g.rotate(rnd() * 6.3); const l = 40 + rnd() * 40; g.fillStyle = ['#1f9d55', '#14653a', '#ff3fae', '#37c26b'][i % 4]; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l / 2, -l / 4, l, 0); g.quadraticCurveTo(l / 2, l / 4, 0, 0); g.fill(); g.restore() }
    if (fire) for (let i = 0; i < 18; i++) { const x = i * 15 + rnd() * 6, h = 120 + rnd() * 220; const gr = g.createLinearGradient(0, 512, 0, 512 - h); gr.addColorStop(0, 'rgba(255,90,20,0.75)'); gr.addColorStop(0.6, 'rgba(255,150,40,0.35)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 9, 512); g.quadraticCurveTo(x - 10, 512 - h * 0.5, x + (rnd() - 0.5) * 14, 512 - h); g.quadraticCurveTo(x + 10, 512 - h * 0.5, x + 9, 512); g.fill() }
    if (club) { g.globalAlpha = 0.5; for (let y = 0; y < 512; y += 32) { g.fillStyle = y % 64 ? '#ff3d8b' : '#9b5cff'; g.fillRect(0, y, 256, 1.5) } g.globalAlpha = 1 }
    for (let i = 0; i < (jungle || club || fire ? 0 : 260); i++) { const x = rnd() * 256; g.strokeStyle = rnd() > 0.5 ? 'rgba(10,5,3,0.45)' : 'rgba(120,80,55,0.18)'; g.lineWidth = 0.6 + rnd() * 2; g.beginPath(); for (let y = 0; y <= 512; y += 16) g.lineTo(x + Math.sin(y / 60 + i) * 3, y); g.stroke() }
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3); return t
  })()
  const wood = keep(new THREE.MeshPhysicalMaterial({ map: woodTex, color: jungle || club || fire ? 0xffffff : 0xb08a78, metalness: club ? 0.3 : 0, roughness: club ? 0.2 : 0.38, clearcoat: jungle || club || fire ? 1 : 0, clearcoatRoughness: 0.1 }))
  const plastic = keep(new THREE.MeshPhysicalMaterial({ color: 0xf6f2ea, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.3, sheenColor: 0xffffff }))
  const rubber = keep(new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.8 }))
  const whiteRubber = keep(new THREE.MeshStandardMaterial({ color: 0xc9c5bd, roughness: 0.75 }))
  const accent = keep(new THREE.MeshStandardMaterial({ color: P.accent, emissive: P.accent, emissiveIntensity: 0.35, roughness: 0.35 }))
  const accent3 = keep(new THREE.MeshStandardMaterial({ color: P.accent3, emissive: P.accent3, emissiveIntensity: 0.3, roughness: 0.3 }))

  // Playfield: the painted 2D table. Matte on purpose: a glossy floor mirrored the key light as a grey veil over the
  // lower half and washed out the art. The shine comes from the glass streaks and the objects.
  const tex = keep(new THREE.CanvasTexture(paintPlayfield(def, 3)))
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const field = new THREE.Mesh(keep(new THREE.PlaneGeometry(36, 64 + U)), keep(new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.7 })))
  field.rotation.x = -Math.PI / 2; field.position.z = -U / 2; field.receiveShadow = true; scene.add(field)
  // Moving lights (lasers, dance floor, LED wall, lit inserts), added on top of the print. Only this small canvas is
  // sent to the GPU again; the print is uploaded once, so it can be sharper.
  const lightTex = keep(new THREE.CanvasTexture(lights)); lightTex.colorSpace = THREE.SRGBColorSpace; lightTex.generateMipmaps = false; lightTex.minFilter = THREE.LinearFilter
  const lightPlane = new THREE.Mesh(keep(new THREE.PlaneGeometry(34, 64 + U)), keep(new THREE.MeshBasicMaterial({ map: lightTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })))
  lightTex.repeat.set(34 / 36, 1); lightTex.offset.set(1 / 36, 0)
  lightPlane.rotation.x = -Math.PI / 2; lightPlane.position.set(0, 0.012, -U / 2); scene.add(lightPlane)

  const box = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, rotY = 0) => {
    const m = new THREE.Mesh(keep(new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.42)), mat); m.position.set(x, y, z); m.rotation.y = rotY; m.castShadow = true; m.receiveShadow = true; scene.add(m); return m
  }
  /** A wall or rail between two physics points. */
  const rail = (x1: number, y1: number, x2: number, y2: number, mat: THREE.Material, h = 1.3, t = 0.55) => {
    const ax = W(x1), az = Z(y1), bx = W(x2), bz = Z(y2), len = Math.hypot(bx - ax, bz - az)
    return box(len + t * 0.6, h, t, mat, (ax + bx) / 2, h / 2, (az + bz) / 2, -Math.atan2(bz - az, bx - ax))
  }

  // Cabinet: wooden sides, arch and apron.
  box(1.2, 3.2, 70 + U, wood, -18.6, 1.6, 2 - U / 2); box(1.2, 3.2, 70 + U, wood, 18.6, 1.6, 2 - U / 2)
  // Top arch: one smooth chrome band (it used to be 14 straight segments).
  {
    const band = new THREE.Shape(), N = 96, pt = (a: number, k: number) => new THREE.Vector2(W(180 + Math.cos(a) * (174 + k)), -Z(124 - E + Math.sin(a) * (116 + k)))
    for (let i = 0; i <= N; i++) { const v = pt(Math.PI + i / N * Math.PI, 3.5); if (i) band.lineTo(v.x, v.y); else band.moveTo(v.x, v.y) }
    for (let i = N; i >= 0; i--) { const v = pt(Math.PI + i / N * Math.PI, -3.5); band.lineTo(v.x, v.y) }
    const g = keep(new THREE.ExtrudeGeometry(band, { depth: 1.5, steps: 1, curveSegments: 4, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.22, bevelSegments: 2 }))
    const m = new THREE.Mesh(g, chrome); m.rotation.x = -Math.PI / 2; m.castShadow = true; scene.add(m)
  }
  box(37.2, 1.6, 3, wood, 0, 0.8, 33.5)
  // Printed plate that fills the corners behind the arch.
  {
    const s = new THREE.Shape(), y0 = CORNERS.y, y1 = 126
    s.moveTo(-18, -Z(y1)); s.lineTo(-18, -Z(y0)); s.lineTo(18, -Z(y0)); s.lineTo(18, -Z(y1))
    for (let i = 0; i <= 64; i++) { const a = -i / 64 * Math.PI; s.lineTo(W(180 + Math.cos(a) * 176), -Z(124 + Math.sin(a) * 118)) }
    const t = keep(new THREE.CanvasTexture(paintCorners(def))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    t.repeat.set(1 / 36, 10 / CORNERS.h); t.offset.set(0.5, (y1 / 10 - 32) * 10 / CORNERS.h)
    const m = new THREE.Mesh(keep(new THREE.ShapeGeometry(s)), keep(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.5 })))
    m.rotation.x = -Math.PI / 2; m.position.set(0, 1.3, -U); m.receiveShadow = true; scene.add(m)
  }
  // LED strips along the top of the side walls, in the table's colours.
  const led = keep(new THREE.MeshBasicMaterial({ color: P.accent }))
  const led2 = keep(new THREE.MeshBasicMaterial({ color: P.accent3 }))
  box(0.25, 0.18, 68 + U, led, -18.05, 3.25, 2 - U / 2); box(0.25, 0.18, 68 + U, led2, 18.05, 3.25, 2 - U / 2)
  // Side armour and lockdown bar in brushed steel, with bolts, like a real cabinet.
  const steel = keep(new THREE.MeshStandardMaterial({ color: jungle ? 0xb8893e : club ? 0x2a2a30 : fire ? 0x2c2420 : 0xc9ccd4, metalness: 1, roughness: jungle ? 0.3 : 0.22 }))
  box(1.5, 0.45, 70 + U, steel, -18.6, 3.42, 2 - U / 2); box(1.5, 0.45, 70 + U, steel, 18.6, 3.42, 2 - U / 2)
  box(38.6, 1.1, 1.6, steel, 0, 2.1, 35.3)
  const boltGeo = keep(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12))
  for (const x of [-18.6, 18.6]) for (let z = 34; z >= -30 - U; z -= 8) { const b = new THREE.Mesh(boltGeo, chrome); b.position.set(x, 3.68, z); scene.add(b) }
  // Arch dressing: a neon tube along the inside of the arch in El Antro, a leafy vine in Amazonia.
  const archNeon: THREE.MeshBasicMaterial[] = []
  if (club || jungle || fire) {
    const N = 80, pts: THREE.Vector3[] = []
    for (let i = 0; i <= N; i++) { const a = Math.PI + 0.06 + i / N * (Math.PI - 0.12), wob = jungle ? Math.sin(i * 0.9) * 0.35 : 0; pts.push(new THREE.Vector3(W(180 + Math.cos(a) * 168), (jungle ? 1.6 : 1.75) + wob * 0.6, Z(124 - E + Math.sin(a) * 110) + wob)) }
    const curve = new THREE.CatmullRomCurve3(pts)
    if (club || fire) {
      const glow = keep(new THREE.MeshBasicMaterial({ color: P.accent })); archNeon.push(glow)
      const tube = new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 80, 0.18, 6)), glow); scene.add(tube)
      const clipGeo = keep(new THREE.BoxGeometry(0.2, 0.5, 0.5))
      for (let i = 4; i < N; i += 8) { const cl = new THREE.Mesh(clipGeo, blackMetal); cl.position.copy(pts[i]); cl.position.y -= 0.2; scene.add(cl) }
    } else {
      const vineMat = keep(new THREE.MeshStandardMaterial({ color: 0x2f7a32, roughness: 0.7 }))
      const vine = new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 80, 0.22, 6)), vineMat); vine.castShadow = true; scene.add(vine)
      const leafShape = new THREE.Shape(); leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.6, 0.5, 1.6, 0); leafShape.quadraticCurveTo(0.6, -0.5, 0, 0)
      const leafGeo = keep(new THREE.ShapeGeometry(leafShape, 6))
      const leafMats = [0x37c26b, 0x1f9d55, P.accent].map(c => keep(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.15, roughness: 0.5, side: THREE.DoubleSide })))
      for (let i = 2; i < N; i += 3) { const lf = new THREE.Mesh(leafGeo, leafMats[i % 3]); lf.position.copy(pts[i]); lf.rotation.set(-Math.PI / 2 + 0.5, (i * 2.4) % 6.3, 0.3); lf.castShadow = true; scene.add(lf) }
    }
  }
  // Rails and guides.
  rail(320, 200 - E, 320, 640, chrome); for (const g of INLANE_GUIDES) rail(...g, chrome)
  rail(40, 456, 40, 516, chrome, 1.1, 0.4); rail(286, 456, 286, 516, chrome, 1.1, 0.4)
  const SL = sideLanes(L)
  for (const l of [SL.left, SL.right]) if (l) rail(l.x, l.top, l.x, l.bottom, chrome)
  // Top lane guides: short chrome rails with a rubber cap at each end.
  for (const [x, y1, , y2] of topLaneGuides(L)) {
    rail(x, y1, x, y2, chrome, 1.1, 0.35)
    for (const y of [y1, y2]) { const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(0.32, 0.14, 8, 16)), whiteRubber); ring.rotation.x = Math.PI / 2; ring.position.set(W(x), 0.55, Z(y)); scene.add(ring) }
  }
  for (const [x1, y1, x2, y2] of L.guides) rail(x1, y1, x2, y2, chrome)
  for (const [x1, y1, x2, y2] of LANE_STUBS) rail(x1, y1, x2, y2, chrome, 1.3, 0.8)
  const guideMeshes = RETURN_GUIDES.map(([x1, y1, x2, y2]) => rail(x1, y1, x2, y2, chrome, 1.3, 0.7))
  // Raised wire ramp (habitrail): four chrome wires around the ball's path, ribs, posts down to the playfield
  // and a lit arch over the mouth. The physics moves a riding ball along the same path and height.
  const rampArches: THREE.MeshStandardMaterial[] = []
  const wire2 = keep(new THREE.MeshStandardMaterial({ color: 0xffb070, metalness: 1, roughness: 0.2 }))
  rampsOf(L).forEach((ramp, ri) => {
    const RG = rampGeometry(ramp), N = 140, wireMat = ri ? wire2 : chrome, lit = ri ? P.accent2 : P.accent, center: THREE.Vector3[] = [], side: THREE.Vector3[] = [], tang: THREE.Vector3[] = []
    for (let i = 0; i <= N; i++) {
      const d = RG.total * i / N, p = RG.at(d), a = RG.at(Math.max(0, d - 3)), b = RG.at(Math.min(RG.total, d + 3))
      const tx = b.x - a.x, ty = b.y - a.y, tl = Math.hypot(tx, ty) || 1
      center.push(new THREE.Vector3(W(p.x), 0.9 + RG.height(d) / 10, Z(p.y)))
      side.push(new THREE.Vector3(-ty / tl, 0, tx / tl))
      const nh = 0.9 + RG.height(Math.min(RG.total, d + 3)) / 10, ph = 0.9 + RG.height(Math.max(0, d - 3)) / 10
      tang.push(new THREE.Vector3(tx / 10, nh - ph, ty / 10).normalize())
    }
    for (const [lat, up] of [[-0.62, -0.74], [0.62, -0.74], [-1.02, 0.08], [1.02, 0.08]]) {
      const pts = center.map((c, i) => c.clone().addScaledVector(side[i], lat).add(new THREE.Vector3(0, up, 0)))
      const wire = new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.12, 6)), wireMat); wire.castShadow = true; scene.add(wire)
    }
    const ribGeo = keep(new THREE.TorusGeometry(1.04, 0.08, 6, 14, Math.PI)), postGeo = keep(new THREE.CylinderGeometry(0.09, 0.12, 1, 8))
    for (let i = 4; i < N - 2; i += 7) {
      const rib = new THREE.Mesh(ribGeo, wireMat); rib.position.copy(center[i]); rib.lookAt(center[i].clone().add(tang[i])); rib.rotateZ(Math.PI); scene.add(rib)
      const top = center[i].y - 0.8
      if (top > 0.9 && i % 14 === 4) { const post = new THREE.Mesh(postGeo, chrome); post.scale.y = top; post.position.set(center[i].x, top / 2, center[i].z); post.castShadow = true; scene.add(post) }
    }
    const archMat = keep(new THREE.MeshStandardMaterial({ color: lit, emissive: lit, emissiveIntensity: 0.6, roughness: 0.3 })); rampArches.push(archMat)
    const arch = new THREE.Mesh(keep(new THREE.TorusGeometry(1.45, 0.16, 10, 24, Math.PI)), archMat)
    arch.position.set(center[0].x, 0, center[0].z); arch.lookAt(center[0].x + tang[0].x, 0, center[0].z + tang[0].z); scene.add(arch)
    const flap = new THREE.Mesh(keep(new THREE.BoxGeometry(2.4, 0.06, 1.6)), keep(new THREE.MeshPhysicalMaterial({ color: lit, transparent: true, opacity: 0.55, roughness: 0.15, clearcoat: 1 })))
    flap.position.set(center[0].x, 0.3, center[0].z - 0.6); flap.rotation.x = 0.32; scene.add(flap)
    // Amazonia's ramp is the liana: a green vine coils round the wires and leaves hang from it.
    if (jungle) {
      const coil = center.map((c, i) => { const a = i * 0.55, up = new THREE.Vector3(0, 1, 0); return c.clone().addScaledVector(side[i], Math.cos(a) * 1.15).addScaledVector(up, Math.sin(a) * 0.9 - 0.2) })
      const vine = new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 200, 0.13, 5)), keep(new THREE.MeshStandardMaterial({ color: 0x2f7a32, roughness: 0.7 }))); scene.add(vine)
      const ls = new THREE.Shape(); ls.moveTo(0, 0); ls.quadraticCurveTo(0.5, 0.42, 1.3, 0); ls.quadraticCurveTo(0.5, -0.42, 0, 0)
      const lg = keep(new THREE.ShapeGeometry(ls, 5)), lm = [0x37c26b, 0x1f9d55, P.accent].map(c => keep(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.2, roughness: 0.5, side: THREE.DoubleSide })))
      for (let i = 3; i < N; i += 5) { const lf = new THREE.Mesh(lg, lm[i % 3]); lf.position.copy(coil[i]); lf.rotation.set(-0.9 + (i % 4) * 0.3, i * 1.7, 0.4); lf.castShadow = true; scene.add(lf) }
    }
  })

  // Slingshots: white plastic with a rubber band on the kicking face.
  const sling = (pts: [number, number][], color: number) => {
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(W(x), -Z(y))))
    const g = keep(new THREE.ExtrudeGeometry(shape, { depth: 1.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 2 }))
    const m = new THREE.Mesh(g, keep(new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.2, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.86, sheen: 0.4, sheenColor: 0xffffff })))
    m.rotation.x = -Math.PI / 2; m.castShadow = true; scene.add(m); return m
  }
  const slings = [sling([[69, 453], [95, 505], [69, 505]], P.accent), sling([[258, 453], [258, 505], [232, 505]], P.accent)]
  // Each sling has three chrome posts with a white rubber ring stretched around them, like a real table.
  for (const tri of [[[69, 453], [95, 505], [69, 505]], [[258, 453], [258, 505], [232, 505]]] as [number, number][][]) {
    const cx = tri.reduce((a, q) => a + q[0], 0) / 3, cy = tri.reduce((a, q) => a + q[1], 0) / 3
    const corners = tri.map(([x, y]) => { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy); return [x + dx / l * 2.5, y + dy / l * 2.5] as [number, number] })
    for (const [x, y] of corners) { const post = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 14)), chrome); post.position.set(W(x), 0.8, Z(y)); post.castShadow = true; scene.add(post) }
    const ring: THREE.Vector3[] = []
    corners.forEach(([x, y], i) => { for (let k = 0; k < 10; k++) { const [nx, ny] = corners[(i + 1) % 3], t = k / 10; ring.push(new THREE.Vector3(W(x + (nx - x) * t), 0.7, Z(y + (ny - y) * t))) } })
    const tube = new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true, 'centripetal', 0.2), 90, 0.24, 8, true)), whiteRubber); tube.castShadow = true; scene.add(tube)
  }

  // Raised printed plastics on chrome standoffs, the signature of a real table: one over each sling and a strip
  // on top of each upper lane guide. Translucent, with the venue art, a black keyline and screw heads.
  const flashers: { mat: THREE.MeshPhysicalMaterial; keys: string[]; x: number; y: number }[] = []
  const hex = (n: number) => '#' + n.toString(16).padStart(6, '0')
  const plasticPiece = (pts: [number, number][], y: number, label: string, tilt = 0) => {
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0
    const S = 8, c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S)
    const g = c.getContext('2d')!; g.scale(S, S); g.translate(-x0, -y0)
    const path = () => { g.beginPath(); pts.forEach(([x, yy], i) => i ? g.lineTo(x, yy) : g.moveTo(x, yy)); g.closePath() }
    const gr = g.createLinearGradient(x0, y0, x0 + w, y0 + h); gr.addColorStop(0, hex(jungle ? 0x37c26b : fire ? P.accent3 : P.accent2)); gr.addColorStop(0.55, hex(jungle ? 0x14653a : P.accent)); gr.addColorStop(1, hex(jungle ? P.accent : fire ? 0xa01404 : P.base)); path(); g.fillStyle = gr; g.fill()
    g.save(); path(); g.clip()
    // Halftone and diagonal stripes printed on the plastic.
    g.fillStyle = 'rgba(255,255,255,0.22)'; for (let yy = y0; yy < y0 + h; yy += 3) for (let x = x0 + ((yy - y0) / 3 % 2) * 1.5; x < x0 + w; x += 3) { g.beginPath(); g.arc(x, yy, 0.35 + (yy - y0) / h * 0.6, 0, Math.PI * 2); g.fill() }
    if (jungle) { for (let k = 0; k < 9; k++) { const lx = x0 + ((k * 37) % 10) / 10 * w, ly = y0 + k / 9 * h, a = k * 1.9, l = Math.min(w, h) * 0.7; g.save(); g.translate(lx, ly); g.rotate(a); g.fillStyle = k % 3 ? 'rgba(10,60,30,0.55)' : hex(P.accent2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l / 2, -l / 4, l, 0); g.quadraticCurveTo(l / 2, l / 4, 0, 0); g.fill(); g.restore() } }
    else { g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1.6; for (let k = -h; k < w + h; k += 6) { g.beginPath(); g.moveTo(x0 + k, y0); g.lineTo(x0 + k - h, y0 + h); g.stroke() } }
    const hl = g.createLinearGradient(x0, y0, x0, y0 + h); hl.addColorStop(0, 'rgba(255,255,255,0.45)'); hl.addColorStop(0.25, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.fillRect(x0, y0, w, h)
    if (label) {
      g.save(); const cx = xs.reduce((a, v) => a + v, 0) / xs.length, cy = ys.reduce((a, v) => a + v, 0) / ys.length; g.translate(cx + (tilt && Math.abs(tilt) < 1.5 ? Math.sign(tilt) * -2.5 : 0), cy + (tilt && Math.abs(tilt) < 1.5 ? (fire ? 17 : 9) : 0)); g.rotate(tilt)
      let fs = Math.min(w, h) * 0.5; do { g.font = `${FT.labelWeight} ${fs}px ${FT.label}`; fs -= 0.5 } while (g.measureText(label).width > Math.max(w, h) * (tilt && Math.abs(tilt) < 1.5 ? (fire ? 0.4 : 0.44) : 0.72) && fs > 3); g.textAlign = 'center'; g.textBaseline = 'middle'
      g.lineWidth = fs * 0.22; g.strokeStyle = '#000'; g.strokeText(label, 0, 0); g.fillStyle = '#fff'; g.fillText(label, 0, 0); g.restore()
    }
    g.restore()
    path(); g.lineWidth = 1.6; g.strokeStyle = '#050307'; g.stroke(); path(); g.lineWidth = 0.5; g.strokeStyle = 'rgba(255,255,255,0.8)'; g.stroke()
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    t.repeat.set(1 / (w / 10), 1 / (h / 10)); t.offset.set(-W(x0) / (w / 10), 1 + Z(y0) / (h / 10))
    const mat = keep(new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.03, envMapIntensity: 0.35, transparent: true, opacity: 0.94, side: THREE.DoubleSide }))
    const shape = new THREE.Shape(pts.map(([x, yy]) => new THREE.Vector2(W(x), -Z(yy))))
    const m = new THREE.Mesh(keep(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 1 })), mat)
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.castShadow = true; scene.add(m)
    return mat
  }
  const standoffGeo = keep(new THREE.CylinderGeometry(0.17, 0.17, 1, 6)), screwGeo = keep(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2))
  const standoff = (x: number, y: number, top: number) => {
    const s = new THREE.Mesh(standoffGeo, chrome); s.scale.y = top; s.position.set(W(x), top / 2, Z(y)); s.castShadow = true; scene.add(s)
    const h = new THREE.Mesh(screwGeo, chrome); h.position.set(W(x), top + 0.18, Z(y)); scene.add(h)
  }
  const flasher = (x: number, y: number, base: number, color: number, keys: string[]) => {
    const cup = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.78, 0.86, 0.25, 20)), blackMetal); cup.position.set(W(x), base + 0.12, Z(y)); scene.add(cup)
    const mat = keep(new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.4, roughness: 0.1, clearcoat: 1, transmission: 0, transparent: true, opacity: 0.88 }))
    const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(0.74, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2)), mat); dome.scale.y = 1.3; dome.position.set(W(x), base + 0.24, Z(y)); scene.add(dome)
    flashers.push({ mat, keys, x, y })
  }
  if (def.id === 'antro' || def.id === 'amazonia' || fire) {
    const PY = 1.95, mx = (x: number) => 327 - x
    const left: [number, number][] = jungle ? [[63, 438], [72, 441], [84, 456], [94, 474], [101, 494], [104, 516], [90, 512], [76, 513], [63, 508]]
      : fire ? [[63, 432], [73, 452], [77, 448], [85, 472], [90, 468], [103, 512], [63, 512]] : [[63, 443], [73, 443], [103, 501], [100, 513], [63, 513]]
    const word = def.id === 'antro' ? 'DANZ' : fire ? 'FUEGO' : 'SELVA'
    plasticPiece(left, PY, word, -1.1); plasticPiece(left.map(([x, y]) => [mx(x), y] as [number, number]).reverse(), PY, word, 1.1)
    for (const [x, y] of [[66, 447], [66, 509], [96, 509]] as [number, number][]) { standoff(x, y, PY); standoff(mx(x), y, PY) }
    flasher(70, 470, PY + 0.16, P.accent2, ['sling-0', 'pop-0', 'kickback']); flasher(mx(70), 470, PY + 0.16, P.accent2, ['sling-1', 'pop-1', 'kickback'])
    // Lane guide toppers.
    const strip = (l: { x: number; top: number; bottom: number }): [number, number][] => [[l.x - 6, l.top + 8], [l.x + 6, l.top + 8], [l.x + 6, l.bottom - 8], [l.x, l.bottom], [l.x - 6, l.bottom - 8]]
    const lab = def.text.sideNames ?? ['', '']
    if (SL.left && lab[0]) { plasticPiece(strip(SL.left), PY, lab[0], -Math.PI / 2); standoff(SL.left.x, SL.left.top + 14, PY); standoff(SL.left.x, SL.left.bottom - 8, PY) }
    if (SL.right) { plasticPiece(strip(SL.right), PY, lab[1], Math.PI / 2); standoff(SL.right.x, SL.right.top + 14, PY); standoff(SL.right.x, SL.right.bottom - 8, PY) }
  }

  // Pop bumpers.
  const pops: { cap: THREE.Mesh; mat: THREE.MeshStandardMaterial; y: number; glow: number }[] = []
  const spikedGeo = (() => {
    if (def.id !== 'amazonia') return null
    const parts: THREE.BufferGeometry[] = [new THREE.SphereGeometry(1, 24, 16)]
    const n = 22
    for (let i = 0; i < n; i++) {
      const yv = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - yv * yv), th = i * 2.399963
      const dir = new THREE.Vector3(Math.cos(th) * r, yv, Math.sin(th) * r)
      const cone = new THREE.ConeGeometry(0.2, 0.95, 8)
      cone.translate(0, 1.25, 0)
      cone.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir))
      parts.push(cone)
    }
    const merged = mergeGeometries(parts.map(p => p.toNonIndexed()), false)!; parts.forEach(p => p.dispose()); return keep(merged)
  })()
  // Pop bumper cap: a printed star over the table colour under clear plastic.
  const capTop = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128
    const g = c.getContext('2d')!, col = '#' + P.accent.toString(16).padStart(6, '0'), col2 = '#' + P.accent2.toString(16).padStart(6, '0')
    const grad = g.createRadialGradient(54, 50, 6, 64, 64, 64); grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.3, col); grad.addColorStop(1, '#1a0a14'); g.fillStyle = grad; g.fillRect(0, 0, 128, 128)
    g.fillStyle = col2; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 18 : 42; g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr) } g.closePath(); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3; g.stroke()
    g.font = `${FT.labelWeight} 20px ${FT.label}`; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.fillText('DANZ', 64, 71)
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace
    return keep(new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.3, roughness: 0.15, clearcoat: 1 }))
  })()
  const skirtMat = keep(new THREE.MeshPhysicalMaterial({ color: P.accent2, emissive: P.accent2, emissiveIntensity: 0.25, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.75 }))
  const lanternTop = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#ffe9a8'); gr.addColorStop(0.45, '#ff8a1e'); gr.addColorStop(1, '#8e1f02'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256)
    g.strokeStyle = 'rgba(70,14,0,0.55)'; g.lineWidth = 3; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 62, 128 + Math.sin(a) * 62); g.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); g.stroke() }
    g.beginPath(); for (const [px, py] of [[146, 40], [78, 142], [122, 142], [100, 216], [180, 108], [136, 108], [166, 40]]) g.lineTo(px, py); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#2a0800'; g.stroke(); g.fillStyle = '#fff3cf'; g.fill()
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    return keep(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.8 }))
  })()
  const lanternRib = keep(new THREE.MeshStandardMaterial({ color: 0x7a2a06, roughness: 0.8 }))
  const spikeMat = keep(new THREE.MeshStandardMaterial({ color: 0x8a8c96, metalness: 0.85, roughness: 0.3 }))
  L.pops.forEach(p => {
    const r = p.r / 10, x = W(p.x), z = Z(p.y)
    const mat = keep(new THREE.MeshStandardMaterial({ color: def.id === 'amazonia' ? P.accent2 : P.accent, emissive: def.id === 'amazonia' ? P.accent2 : P.accent, emissiveIntensity: 0.25, roughness: 0.35, metalness: 0.1 }))
    let cap: THREE.Mesh, capY: number
    if (fire) {
      // Paper lantern on a short black stand, as hung in the club: glowing orange paper, ribs and black caps.
      mat.color.setHex(0xe85a08); mat.emissive.setHex(0xff5200); mat.roughness = 0.85
      const stand = new THREE.Mesh(keep(new THREE.CylinderGeometry(r * 0.85, r * 0.95, 0.4, 24)), blackMetal); stand.position.set(x, 0.2, z); scene.add(stand)
      cap = new THREE.Mesh(keep(new THREE.CylinderGeometry(r * 0.82, r * 0.82, 2.2, 24, 1)), mat); capY = 1.6
      for (const dy of [-1.1, 1.1]) { const lid = new THREE.Mesh(keep(new THREE.TorusGeometry(r * 0.84, 0.1, 8, 32)), blackMetal); lid.rotation.x = Math.PI / 2; lid.position.set(x, capY + dy, z); scene.add(lid) }
      // From above you see the lid: pleated paper lit from inside with the table's bolt.
      const lidTop = new THREE.Mesh(keep(new THREE.CircleGeometry(r * 0.8, 40)), lanternTop); lidTop.rotation.x = -Math.PI / 2; lidTop.position.set(x, capY + 1.13, z); scene.add(lidTop)
      for (let k = -2; k <= 2; k++) { const rib = new THREE.Mesh(keep(new THREE.TorusGeometry(r * 0.83, 0.035, 6, 32)), lanternRib); rib.rotation.x = Math.PI / 2; rib.position.set(x, capY + k * 0.38, z); scene.add(rib) }
    } else if (spikedGeo) {
      // Orange spiked ball on a black pole, as in the club: dark spikes, orange shell.
      box(0.35, 1.6, 0.35, blackMetal, x, 0.8, z)
      const base = new THREE.Mesh(keep(new THREE.CylinderGeometry(r * 0.9, r * 1.0, 0.5, 24)), blackMetal); base.position.set(x, 0.25, z); base.castShadow = true; scene.add(base)
      const spikes = new THREE.Mesh(spikedGeo, spikeMat); spikes.scale.setScalar(r * 0.9); spikes.position.set(x, 2.1, z); spikes.castShadow = true; scene.add(spikes)
      cap = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 28, 20)), mat); cap.scale.setScalar(r * 0.92); capY = 2.1
    } else {
      const skirt = new THREE.Mesh(keep(new THREE.CylinderGeometry(r * 1.15, r * 1.2, 0.3, 32)), skirtMat); skirt.position.set(x, 0.15, z); scene.add(skirt)
      const body = new THREE.Mesh(keep(new THREE.CylinderGeometry(r * 0.75, r * 0.8, 1.3, 32)), chrome); body.position.set(x, 0.9, z); body.castShadow = true; scene.add(body)
      const lip = new THREE.Mesh(keep(new THREE.TorusGeometry(r * 0.98, 0.07, 8, 40)), chrome); lip.rotation.x = Math.PI / 2; lip.position.set(x, 2.1, z); scene.add(lip)
      cap = new THREE.Mesh(keep(new THREE.CylinderGeometry(r, r * 0.95, 0.6, 40)), [mat, capTop, mat]); capY = 1.8
    }
    cap.position.set(x, capY, z); cap.castShadow = true; scene.add(cap)
    pops.push({ cap, mat, y: capY, glow: fire ? 0.9 : 0.25 })
  })

  // Rubber posts: neon-painted columns on Amazonia, rubber-ringed posts elsewhere.
  const blobTexture = (() => {
    if (def.id !== 'amazonia') return null
    const c = document.createElement('canvas'); c.width = 128; c.height = 256
    const g = c.getContext('2d')!; const cols = ['#ff3fae', '#b6ff2e', '#ff7a1a', '#3d8bff', '#ffe14a', '#ff5fb8']
    g.fillStyle = '#ff3fae'; g.fillRect(0, 0, 128, 256)
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 70; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(rnd() * 128, rnd() * 256, 10 + rnd() * 18, 8 + rnd() * 16, rnd() * 3, 0, Math.PI * 2); g.fill() }
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t
  })()
  const columnMat = blobTexture ? keep(new THREE.MeshStandardMaterial({ map: blobTexture, emissiveMap: blobTexture, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.6 })) : null
  for (const p of L.posts) {
    if (columnMat) {
      const col = new THREE.Mesh(keep(new THREE.CylinderGeometry(1.15, 1.35, 2.4, 20)), columnMat); col.position.set(W(p.x), 1.2, Z(p.y)); col.castShadow = true; scene.add(col)
    } else {
      // Chrome post, white rubber ring and a lit star cap on top, so it reads as a post and not as a hole.
      const post = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.3, 0.3, 1.4, 12)), chrome); post.position.set(W(p.x), 0.7, Z(p.y)); post.castShadow = true; scene.add(post)
      const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(0.5, 0.2, 10, 24)), whiteRubber); ring.rotation.x = Math.PI / 2; ring.position.set(W(p.x), 0.6, Z(p.y)); ring.castShadow = true; scene.add(ring)
      const cap = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.42, 0.36, 0.3, 16)), accent3); cap.position.set(W(p.x), 1.5, Z(p.y)); scene.add(cap)
    }
  }

  // Drop targets and letter targets.
  const dropFace = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128
    const g = c.getContext('2d')!, col = '#' + P.accent3.toString(16).padStart(6, '0')
    const gr = g.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, '#000'); gr.addColorStop(0.15, col); gr.addColorStop(0.85, col); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 64, 128)
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(8, 20, 48, 10); g.fillStyle = '#111'; g.beginPath(); g.moveTo(32, 50); g.lineTo(50, 86); g.lineTo(14, 86); g.closePath(); g.fill()
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace
    return keep(new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.3, clearcoat: 1 }))
  })()
  // The camera looks down on them, so the top edge is printed too: colour with a white line and a dark border.
  const dropGeo = keep(new RoundedBoxGeometry(1.86, 1.5, 0.8, 2, 0.1))
  const dropSide = keep(new THREE.MeshPhysicalMaterial({ color: P.accent3, roughness: 0.3, clearcoat: 1 }))
  const dropTop = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 56; const g = c.getContext('2d')!
    g.fillStyle = '#0a0608'; g.fillRect(0, 0, 128, 56); g.fillStyle = hex(P.accent3); g.fillRect(7, 7, 114, 42); g.fillStyle = hex(P.accent); g.fillRect(7, 34, 114, 15); g.fillStyle = '#fff'; g.fillRect(7, 30, 114, 4)
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace
    return keep(new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.25, clearcoat: 1 }))
  })()
  const drops = dropSpots(L).map(t => {
    const m = new THREE.Mesh(dropGeo, [dropSide, dropSide, dropTop, dropSide, dropFace, dropSide]); m.position.set(W(t.x), 0.75, Z(t.y)); m.rotation.y = -t.a * Math.PI / 180; m.castShadow = true; m.receiveShadow = true; scene.add(m)
    return m
  })
  const letters = L.letters.at.map((spot, i) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128
    const g = c.getContext('2d')!, col = '#' + P.accent.toString(16).padStart(6, '0')
    // The letter fills the plate that crowns the target, tilted to the player so it reads from the flippers.
    g.fillStyle = '#0a0709'; g.fillRect(0, 0, 128, 128); g.lineWidth = 9; g.strokeStyle = col; g.strokeRect(6, 6, 116, 116)
    let fs = 104; do { g.font = `${FT.labelWeight} ${fs}px ${FT.label}`; fs -= 4 } while (g.measureText(def.text.letters[i]).width > 92 && fs > 40)
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(def.text.letters[i], 64, 68)
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    const face = keep(new THREE.MeshStandardMaterial({ map: t, color: 0x8c8c8c, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 1, envMapIntensity: 0 }))
    const m = new THREE.Group(); m.position.set(W(spot.x), 0, Z(spot.y)); scene.add(m)
    const post = new THREE.Mesh(keep(new RoundedBoxGeometry(2.2, 1.5, 0.7, 2, 0.15)), accent); post.position.y = 0.75; post.rotation.y = -spot.a * Math.PI / 180; post.castShadow = true; m.add(post)
    const plate = new THREE.Mesh(keep(new RoundedBoxGeometry(2.1, 2.1, 0.18, 2, 0.08)), [accent, accent, accent, accent, face, accent]); plate.position.y = 2.1; plate.rotation.x = -0.95; plate.castShadow = true; m.add(plate)
    return { m, face }
  })

  // Amazonia: the jaguar of the relief guards the saucer. Its eyes light up and it lunges when it swallows the ball.
  const jaguar = new THREE.Group(), jaguarEyes = keep(new THREE.MeshStandardMaterial({ color: 0xffe14a, emissive: 0xffc21a, emissiveIntensity: 0.6, roughness: 0.2 }))
  if (def.id === 'amazonia' && L.saucer) {
    // Head rises behind the saucer and the open jaws ring the hole, facing the player.
    const furTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d')!, gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#2f9a4a'); gr.addColorStop(0.5, '#1c6b3a'); gr.addColorStop(1, '#0b3f26'); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t })()
    const fur = keep(new THREE.MeshStandardMaterial({ map: furTex, roughness: 0.65 })), spot = keep(new THREE.MeshStandardMaterial({ color: 0x173d12, roughness: 0.8 }))
    const pale = keep(new THREE.MeshStandardMaterial({ color: 0xd8f0a8, roughness: 0.7 })), dark = keep(new THREE.MeshStandardMaterial({ color: 0x0b0b0d, roughness: 0.3 }))
    const jaw = new THREE.Mesh(keep(new THREE.TorusGeometry(1.7, 0.62, 16, 36)), fur); jaw.rotation.x = Math.PI / 2; jaw.scale.z = 0.75; jaw.position.y = 0.45; jaw.castShadow = true; jaguar.add(jaw)
    const lip = new THREE.Mesh(keep(new THREE.TorusGeometry(1.2, 0.16, 10, 36)), keep(new THREE.MeshStandardMaterial({ color: 0x8a1f3a, roughness: 0.5 }))); lip.rotation.x = Math.PI / 2; lip.position.y = 0.62; jaguar.add(lip)
    const dome = new THREE.Mesh(keep(new THREE.SphereGeometry(1.7, 28, 20)), fur); dome.scale.set(1.05, 0.8, 0.75); dome.position.set(0, 1.25, -2.2); dome.castShadow = true; jaguar.add(dome)
    const muzzle = new THREE.Mesh(keep(new THREE.SphereGeometry(0.8, 20, 14)), pale); muzzle.scale.set(1.15, 0.6, 0.7); muzzle.position.set(0, 1.1, -1.25); jaguar.add(muzzle)
    const nose = new THREE.Mesh(keep(new THREE.SphereGeometry(0.26, 12, 8)), dark); nose.scale.set(1.3, 0.6, 0.8); nose.position.set(0, 1.42, -0.95); jaguar.add(nose)
    const whiskerGeo = keep(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 4))
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(keep(new THREE.ConeGeometry(0.55, 1.1, 14)), fur); ear.position.set(sx * 1.15, 2.35, -2.6); ear.rotation.set(-0.25, 0, sx * -0.45); ear.castShadow = true; jaguar.add(ear)
      const inner = new THREE.Mesh(keep(new THREE.ConeGeometry(0.3, 0.7, 10)), pale); inner.position.set(sx * 1.12, 2.3, -2.38); inner.rotation.set(-0.25, 0, sx * -0.45); jaguar.add(inner)
      const eye = new THREE.Mesh(keep(new THREE.SphereGeometry(0.36, 18, 12)), jaguarEyes); eye.scale.set(1.15, 0.75, 0.6); eye.position.set(sx * 0.72, 1.85, -1.3); jaguar.add(eye)
      const pupil = new THREE.Mesh(keep(new THREE.BoxGeometry(0.09, 0.4, 0.05)), dark); pupil.position.set(sx * 0.72, 1.85, -1.08); jaguar.add(pupil)
      for (const k of [-1, 0, 1]) { const w = new THREE.Mesh(whiskerGeo, pale); w.rotation.z = Math.PI / 2 + k * 0.18 * sx; w.position.set(sx * 1.3, 1.15 + k * 0.12, -1.05); jaguar.add(w) }
      const fang = new THREE.Mesh(keep(new THREE.ConeGeometry(0.16, 0.6, 8)), whiteRubber); fang.position.set(sx * 0.5, 0.75, -0.95); fang.rotation.x = Math.PI; jaguar.add(fang)
    }
    // Rosettes: dark rings with a centre spot over jaws and head.
    const ros = keep(new THREE.TorusGeometry(0.2, 0.06, 6, 14)), dot = keep(new THREE.SphereGeometry(0.08, 6, 4))
    const rosettes: [number, number, number][] = [[-1.9, 0.95, 0.3], [1.9, 0.95, 0.2], [-1.4, 0.95, 1.1], [1.3, 0.95, 1.15], [0, 0.95, 1.55], [-0.9, 2.15, -2.3], [0.9, 2.2, -2.4], [0, 2.3, -2.7], [-1.55, 1.7, -1.9], [1.55, 1.7, -1.95]]
    for (const [x, y, z] of rosettes) { const r = new THREE.Mesh(ros, spot); r.position.set(x, y, z); r.rotation.x = Math.PI / 2; jaguar.add(r); const d = new THREE.Mesh(dot, spot); d.position.set(x, y + 0.02, z); d.scale.y = 0.4; jaguar.add(d) }
    const toothGeo = keep(new THREE.ConeGeometry(0.12, 0.38, 6))
    for (let i = 0; i < 10; i++) { const a = Math.PI * 0.12 + i / 9 * Math.PI * 0.76, t = new THREE.Mesh(toothGeo, whiteRubber); t.position.set(Math.cos(a) * 1.18, 0.72, Math.sin(a) * 1.18); t.rotation.x = Math.PI; jaguar.add(t) }
    jaguar.position.set(W(L.saucer.x), 0, Z(L.saucer.y)); scene.add(jaguar)
  }
  // Inserts: clear domed plastic over the painted lenses, lit from below when their feature is lit.
  const inserts: { mat: THREE.MeshPhysicalMaterial; kind: 'letter' | 'drop' | 'beat'; i: number; x: number; y: number }[] = []
  {
    const domeGeo = keep(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2)), bezelGeo = keep(new THREE.TorusGeometry(1, 0.08, 6, 24))
    const add = (x: number, y: number, r: number, color: number, kind: 'letter' | 'drop' | 'beat', i: number) => {
      const mat = keep(new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.15, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.88 }))
      const d = new THREE.Mesh(domeGeo, mat); d.scale.set(r / 10, r / 30, r / 10); d.position.set(W(x), 0.02, Z(y)); scene.add(d)
      const b = new THREE.Mesh(bezelGeo, chrome); b.scale.set(r / 10, r / 10, 1); b.rotation.x = Math.PI / 2; b.position.set(W(x), 0.03, Z(y)); scene.add(b)
      inserts.push({ mat, kind, i, x, y })
    }
    L.letters.at.forEach((t, i) => { const q = inFront(t, 18); add(q.x, q.y, 4.2, P.accent3, 'letter', i) })
    dropSpots(L).forEach((t, i) => { const q = inFront(t, 14); add(q.x, q.y, 3.2, P.accent3, 'drop', i) })
    for (let i = 0; i < 4; i++) add(146 + i * 12, 536, 3.6, P.accent3, 'beat', i)
  }
  // El Antro dance floor: thick glass tiles over the lit squares, so the colours glow from inside.
  if (def.id === 'antro') {
    const tileMat = keep(new THREE.MeshPhysicalMaterial({ color: 0x140d1c, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.12, envMapIntensity: 0.35, depthWrite: false }))
    const tileGeo = keep(new RoundedBoxGeometry(1.6, 0.16, 1.6, 2, 0.05))
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const t = new THREE.Mesh(tileGeo, tileMat); t.position.set(W(119 + c * 18), 0.08, Z(386 + r * 18)); scene.add(t) }
  }
  // Saucer: a dark cup with a chrome ring.
  if (L.saucer) { const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(1.15, 0.15, 10, 28)), chrome); ring.rotation.x = Math.PI / 2; ring.position.set(W(L.saucer.x), 0.1, Z(L.saucer.y)); scene.add(ring) }
  // Shangó's lock is a drum: wooden shell around the hole, hide rim and rope tension, lit when it holds the ball.
  let drumMat: THREE.MeshStandardMaterial | null = null
  if (fire && L.saucer) {
    const x = W(L.saucer.x), z = Z(L.saucer.y)
    const shellMat = keep(new THREE.MeshStandardMaterial({ map: woodTex, color: 0xb0703a, roughness: 0.5, side: THREE.DoubleSide }))
    const shell = new THREE.Mesh(keep(new THREE.CylinderGeometry(2.3, 2.1, 0.9, 40, 1, true)), shellMat); shell.position.set(x, 0.45, z); shell.castShadow = true; scene.add(shell)
    drumMat = keep(new THREE.MeshStandardMaterial({ color: 0xe9d3a8, emissive: P.accent, emissiveIntensity: 0.2, roughness: 0.7 }))
    const hide = new THREE.Mesh(keep(new THREE.TorusGeometry(2.25, 0.16, 8, 40)), drumMat); hide.rotation.x = Math.PI / 2; hide.position.set(x, 0.92, z); scene.add(hide)
    const base = new THREE.Mesh(keep(new THREE.TorusGeometry(2.12, 0.12, 8, 40)), blackMetal); base.rotation.x = Math.PI / 2; base.position.set(x, 0.06, z); scene.add(base)
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, rope = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.04, 0.04, 1, 4)), whiteRubber); rope.position.set(x + Math.cos(a) * 2.3, 0.48, z + Math.sin(a) * 2.3); rope.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); scene.add(rope) }
  }
  // El Antro's scoop is the DJ booth: a lit hood behind the hole with a small CABINA sign that flashes when it holds the ball.
  let boothMat: THREE.MeshStandardMaterial | null = null
  if (club && L.saucer) {
    const x = W(L.saucer.x), z = Z(L.saucer.y)
    box(3.6, 1.3, 0.7, blackMetal, x, 0.65, z - 1.5); box(3.6, 0.14, 0.75, accent, x, 1.35, z - 1.5)
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d')!
    g.fillStyle = '#0a0610'; g.fillRect(0, 0, 256, 96); g.strokeStyle = hex(P.accent); g.lineWidth = 6; g.strokeRect(4, 4, 248, 88)
    g.font = `${FT.labelWeight} 76px ${FT.label}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.shadowColor = hex(P.accent); g.shadowBlur = 16; g.fillText('CABINA', 128, 52)
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace
    boothMat = keep(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.6, roughness: 0.4 }))
    const sign = new THREE.Mesh(keep(new THREE.PlaneGeometry(4, 1.5)), boothMat); sign.position.set(x, 2.5, z - 1.6); sign.rotation.x = -0.85; scene.add(sign)
    for (const dx of [-1.3, 1.3]) { const leg = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 6)), chrome); leg.position.set(x + dx, 1.9, z - 1.75); scene.add(leg) }
  }
  // Spinner across the left orbit lane: a printed flag on a wire that spins when the ball goes through.
  const spinner = new THREE.Group()
  {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d')!
    const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, hex(jungle ? 0x1f9d55 : P.accent2)); gr.addColorStop(1, hex(P.accent)); g.fillStyle = gr; g.fillRect(0, 0, 256, 64)
    g.font = `${FT.labelWeight} 40px ${FT.label}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('SPIN', 128, 34)
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace
    const flag = new THREE.Mesh(keep(new THREE.BoxGeometry(4.2, 1.5, 0.06)), [chrome, chrome, chrome, chrome, keep(new THREE.MeshStandardMaterial({ map: t, metalness: 0.3, roughness: 0.35 })), keep(new THREE.MeshStandardMaterial({ map: t, metalness: 0.3, roughness: 0.35 }))])
    flag.position.y = -0.8; spinner.add(flag)
    const axle = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.06, 0.06, 4.8, 6)), chrome); axle.rotation.z = Math.PI / 2; spinner.add(axle)
    for (const dx of [-2.4, 2.4]) { const post = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.1, 0.1, 1.8, 6)), chrome); post.position.set(dx, -0.9, 0); spinner.add(post) }
    spinner.position.set(W(SL.left?.cx ?? 34), 1.9, Z((SL.left?.top ?? 170) + 100)); spinner.rotation.x = -0.7; spinner.visible = Boolean(SL.left); scene.add(spinner)
  }
  let spin = 0

  // Flippers: tapered plastic bat with a coloured rubber, built along +x from the pivot.
  const flipperGeo = (len: number) => {
    const l = len / 10, r0 = 0.62, r1 = 0.34, s = new THREE.Shape()
    s.absarc(0, 0, r0, Math.PI / 2, Math.PI * 1.5, false); s.lineTo(l, -r1); s.absarc(l, 0, r1, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, r0)
    const g = keep(new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }))
    g.rotateX(-Math.PI / 2); return g
  }
  // Printed flipper top: white plastic with the venue stripe and three lenses (symmetric, so it reads on both sides).
  const flipperTops = new Map<number, THREE.Material>()
  const flipperTop = (len: number) => {
    const have = flipperTops.get(len); if (have) return have
    const l = len / 10, c = document.createElement('canvas'); c.width = 256; c.height = 64
    const g = c.getContext('2d')!, col = '#' + P.accent.toString(16).padStart(6, '0'), col2 = '#' + P.accent2.toString(16).padStart(6, '0')
    g.fillStyle = jungle ? '#ff8a2a' : '#f6f2ea'; g.fillRect(0, 0, 256, 64)
    const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, col2); gr.addColorStop(1, col); g.fillStyle = gr; g.fillRect(0, 17, 256, 30)
    g.fillStyle = '#fff'; for (const x of [96, 128, 160]) { g.beginPath(); g.arc(x, 32, 7, 0, Math.PI * 2); g.fill() }
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
    // Cap UVs are the shape coordinates: x from about -0.62 to l + 0.34, y from -0.62 to 0.62.
    t.repeat.set(1 / (l + 1), 1 / 1.24); t.offset.set(0.62 / (l + 1), 0.5)
    const m = keep(new THREE.MeshPhysicalMaterial({ map: t, color: 0xd8d8d8, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.3 })); flipperTops.set(len, m); return m
  }
  const flipperMeshes: THREE.Group[] = []
  const ensureFlippers = (n: number, lens: number[]) => {
    while (flipperMeshes.length < n) {
      const i = flipperMeshes.length, grp = new THREE.Group()
      const bat = new THREE.Mesh(flipperGeo(lens[i]), [flipperTop(lens[i]), plastic]); bat.castShadow = true; grp.add(bat)
      const band = new THREE.Mesh(flipperGeo(lens[i]), jungle ? accent3 : accent); band.scale.set(1.04, 0.45, 1.12); band.position.y = 0.15; grp.add(band)
      const pin = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.25, 0.25, 1.2, 12)), chrome); pin.position.y = 0.6; grp.add(pin)
      const capNut = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.4, 0.4, 0.16, 6)), chrome); capNut.position.y = 1.08; grp.add(capNut)
      joinStill(grp, new Set(), keep); scene.add(grp); flipperMeshes.push(grp)
    }
  }

  // Balls: chrome spheres.
  const ballGeo = keep(new THREE.SphereGeometry(0.9, 32, 24))
  const ballMat = keep(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06, envMapIntensity: 1.6 }))
  const balls: THREE.Mesh[] = [], halos: THREE.Mesh[] = [], ghosts: THREE.Mesh[] = []
  // A dark halo on the wood keeps the ball apart from the art, and a pale ghost shows it while a toy or a ramp covers it.
  const haloMat = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 10, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
    return keep(new THREE.MeshBasicMaterial({ map: keep(new THREE.CanvasTexture(c)), transparent: true, opacity: 0.55, depthWrite: false }))
  })()
  const haloGeo = keep(new THREE.PlaneGeometry(3.4, 3.4)), ghostMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false, depthFunc: THREE.GreaterDepth }))
  // Arrows in front of the aimed shots.
  const arrowShape = new THREE.Shape(); arrowShape.moveTo(0, 1.05); arrowShape.lineTo(-0.95, -0.1); arrowShape.lineTo(-0.38, -0.1); arrowShape.lineTo(-0.38, -0.85); arrowShape.lineTo(0.38, -0.85); arrowShape.lineTo(0.38, -0.1); arrowShape.lineTo(0.95, -0.1); arrowShape.closePath()
  const arrowGeo = keep(new THREE.ShapeGeometry(arrowShape)), arrowEdge = keep(new THREE.MeshBasicMaterial({ color: 0x08060a }))
  const arrows = shotSpots(L).map(q => {
    const mat = keep(new THREE.MeshBasicMaterial({ color: 0x3a3540 })), m = new THREE.Mesh(arrowGeo, mat), edge = new THREE.Mesh(arrowGeo, arrowEdge)
    for (const [o, y, k] of [[edge, 0.03, 1.28], [m, 0.05, 1]] as const) { o.rotation.set(-Math.PI / 2, 0, -q.a * Math.PI / 180); o.position.set(W(q.x), y, Z(q.y)); o.scale.setScalar(k); scene.add(o) }
    return { m, mat, shot: q.shot, x: q.x, y: q.y }
  })

  // El Antro's mirror ball, spinning over the playfield. Tinted violet, so nobody takes it for the steel ball.
  // Placed a little lower than the painted ones so that, seen from the inclined camera, they hang right above them.
  const mirrorSpots: [number, number][] = club ? [[164, 220]] : []
  const mirrorMat = keep(new THREE.MeshStandardMaterial({ color: 0x9b6cff, metalness: 1, roughness: 0.2, flatShading: true }))
  const mirrors = mirrorSpots.map(([x, y]) => {
    const m = new THREE.Mesh(keep(new THREE.IcosahedronGeometry(1.5, 2)), mirrorMat)
    m.position.set(W(x), 3.8, Z(y)); m.castShadow = true; scene.add(m)
    // The ball hangs from a short wire that ends at the glass, like a toy fixed under it.
    const wl = GLASS_Y - m.position.y; const wire = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.03, 0.03, wl, 4)), blackMetal); wire.position.set(W(x), m.position.y + wl / 2, Z(y)); scene.add(wire)
    return m
  })
  // Light dots thrown by each mirror ball, turning slowly over the playfield.
  const rgb3 = (n: number) => `${n >> 16},${(n >> 8) & 255},${n & 255}`
  const dotTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d')!
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 160; i++) {
      const a = rnd() * Math.PI * 2, r = 30 + Math.sqrt(rnd()) * 220, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, s = 1.4 + rnd() * 2.2, tone = ['255,255,255', rgb3(P.accent), rgb3(P.accent2)][i % 3]
      const gr = g.createRadialGradient(x, y, 0, x, y, s * 2); gr.addColorStop(0, `rgba(${tone},0.95)`); gr.addColorStop(0.45, `rgba(${tone},0.8)`); gr.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = gr; g.fillRect(x - s * 2, y - s * 2, s * 4, s * 4)
    }
    return keep(new THREE.CanvasTexture(c))
  })()
  const dotMat = keep(new THREE.MeshBasicMaterial({ map: dotTex, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }))
  const dotPlanes = mirrorSpots.map(([x, y]) => {
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(30, 30)), dotMat)
    m.rotation.x = -Math.PI / 2; m.position.set(W(x), 0.04, Z(y + 30)); scene.add(m); return m
  })

  // General illumination: warm bulbs along both side walls, as in a real cabinet.
  const bulbMat = keep(new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb45c, emissiveIntensity: 1.4, roughness: 0.2 }))
  const bulbGeo = keep(new THREE.SphereGeometry(0.28, 12, 8))
  for (const x of [12, 312]) for (let y = 564; y >= 180 - E; y -= 64) { const b = new THREE.Mesh(bulbGeo, bulbMat); b.position.set(W(x) + (x < 100 ? -1.3 : 1.3), 0.45, Z(y)); scene.add(b) }
  const giColor = jungle ? 0xffd27a : club ? 0xff9ad0 : fire ? 0xff9a50 : 0xffb36b
  const gi = [-1, 1].map(side => { const l = new THREE.PointLight(giColor, 14, 34, 1.4); l.position.set(side * 15.5, 2.6, 2); scene.add(l); return l })

  // El Antro toys: a DJ booth with spinning records, pumping speakers and lasers sweeping the floor.
  /** Sinks the booth into the wood, almost level with it: the ball rolls over that zone on its way to the top lanes. */
  const flush = (from: number) => scene.children.slice(from).forEach(o => { o.position.y *= 0.3; o.scale.y *= 0.3 })
  const spinners: THREE.Object3D[] = [], pumpers: THREE.Mesh[] = [], beams: THREE.Mesh[] = [], meters: THREE.MeshStandardMaterial[] = []
  const boothFrom = scene.children.length
  if (def.id === 'antro') {
    box(W(216) - W(112), 0.45, (114 - 74) / 10, blackMetal, (W(112) + W(216)) / 2, 0.22, Z(94))
    const vinyl = (() => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!
      g.fillStyle = '#08080a'; g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill()
      for (let r = 40; r < 124; r += 3) { g.strokeStyle = r % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)'; g.lineWidth = 1.2; g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke() }
      g.fillStyle = '#' + P.accent.toString(16).padStart(6, '0'); g.beginPath(); g.arc(128, 128, 36, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#fff'; g.font = `${FT.labelWeight} 24px ${FT.label}`; g.textAlign = 'center'; g.fillText('DANZ', 128, 120); g.font = '700 13px Arial, sans-serif'; g.fillText('2 HANDS', 128, 142)
      g.fillStyle = '#ddd'; g.beginPath(); g.arc(128, 128, 4, 0, Math.PI * 2); g.fill()
      const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; return t
    })()
    const vinylTop = keep(new THREE.MeshPhysicalMaterial({ map: vinyl, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }))
    for (const x of [136, 192]) {
      const plate = new THREE.Mesh(keep(new THREE.CylinderGeometry(1.35, 1.35, 0.12, 40)), chrome); plate.position.set(W(x), 0.5, Z(92)); scene.add(plate)
      const rec = new THREE.Mesh(keep(new THREE.CylinderGeometry(1.25, 1.25, 0.06, 40)), [blackMetal, vinylTop, blackMetal]); rec.position.set(W(x), 0.6, Z(92)); scene.add(rec); spinners.push(rec)
      const arm = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 6)), chrome); arm.rotation.z = Math.PI / 2; arm.rotation.y = 0.5; arm.position.set(W(x) + 0.9, 0.75, Z(92) - 0.4); scene.add(arm)
    }
    for (let i = 0; i < 3; i++) {
      const m = keep(new THREE.MeshStandardMaterial({ color: P.accent3, emissive: P.accent3, emissiveIntensity: 1, roughness: 0.4 })); meters.push(m)
      const bar = new THREE.Mesh(keep(new THREE.BoxGeometry(0.22, 0.2, 0.7)), m); bar.position.set(W(159 + i * 4.5), 0.5, Z(92)); scene.add(bar)
    }
    for (const x of [87, 241]) {
      box(3, 0.7, 5.2, blackMetal, W(x), 0.35, Z(92))
      for (const [dy, r] of [[-12, 0.9], [12, 1.15]] as [number, number][]) {
        const cone = new THREE.Mesh(keep(new THREE.CylinderGeometry(r, r * 0.55, 0.25, 24)), rubber); cone.position.set(W(x), 0.78, Z(92 + dy)); scene.add(cone); pumpers.push(cone)
        const cap = new THREE.Mesh(keep(new THREE.SphereGeometry(r * 0.3, 12, 8)), chrome); cap.scale.y = 0.4; cap.position.set(W(x), 0.9, Z(92 + dy)); scene.add(cap); pumpers.push(cap)
      }
    }
    flush(boothFrom)
    if (!reduced) for (let i = 0; i < 6; i++) {
      const mat = keep(new THREE.MeshBasicMaterial({ color: i % 2 ? P.accent2 : P.accent, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }))
      const geo = keep(new THREE.BoxGeometry(0.07, 0.07, 36)); geo.translate(0, 0, 18)
      const beam = new THREE.Mesh(geo, mat); beam.position.set(W(164), 1.2, Z(104)); scene.add(beam); beams.push(beam)
    }
  }

  // Shangó toys: the DJ booth with two decks (teal screens, spinning platters) and a mixer, and orange moving-head beams.
  if (fire) {
    box(W(226) - W(102), 0.5, 3.2, blackMetal, (W(102) + W(226)) / 2, 0.25, Z(78))
    const screen = keep(new THREE.MeshStandardMaterial({ color: 0x0a3a3a, emissive: P.accent2, emissiveIntensity: 0.9, roughness: 0.3 })); meters.push(screen)
    const platterTop = keep(new THREE.MeshStandardMaterial({ color: 0x1a1c22, metalness: 0.6, roughness: 0.35 }))
    for (const x of [124, 204]) {
      box(2.6, 0.25, 2.8, blackMetal, W(x), 0.62, Z(78))
      const plat = new THREE.Mesh(keep(new THREE.CylinderGeometry(1.0, 1.0, 0.12, 36)), [chrome, platterTop, chrome]); plat.position.set(W(x), 0.8, Z(80)); scene.add(plat); spinners.push(plat)
      const ring = new THREE.Mesh(keep(new THREE.TorusGeometry(1.02, 0.05, 6, 36)), screen); ring.rotation.x = Math.PI / 2; ring.position.set(W(x), 1.05, Z(80)); scene.add(ring)
      const disp = new THREE.Mesh(keep(new THREE.BoxGeometry(1.4, 0.06, 0.6)), screen); disp.position.set(W(x), 0.8, Z(68)); scene.add(disp)
    }
    box(3.4, 0.35, 2.4, blackMetal, W(164), 0.65, Z(78))
    const mixScreen = new THREE.Mesh(keep(new THREE.BoxGeometry(2.6, 0.06, 0.7)), screen); mixScreen.position.set(W(164), 0.86, Z(70)); scene.add(mixScreen)
    flush(boothFrom)
    scene.children.slice(boothFrom).forEach(o => { o.position.z -= U })
    if (!reduced) for (let i = 0; i < 4; i++) {
      const mat = keep(new THREE.MeshBasicMaterial({ color: i % 2 ? P.accent : 0xffb070, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }))
      const geo = keep(new THREE.CylinderGeometry(0.08, 0.9, 40, 12, 1, true)); geo.translate(0, -20, 0); geo.rotateX(-Math.PI / 2 + 0.03)
      const beam = new THREE.Mesh(geo, mat); beam.position.set(W([70, 120, 240, 290][i]), 1.4, Z(44 - E)); scene.add(beam); beams.push(beam)
    }
  }
  // Glass over the playfield: only soft printed-looking streaks. A real glossy sheet mirrored the key light into the
  // bloom and burned the lower half of the table white on fast phones.
  const streakTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d')!
    for (const [a, w, o] of [[0.3, 40, 0.035], [0.45, 14, 0.05], [0.72, 70, 0.02]]) {
      const y = a * 512; const gr = g.createLinearGradient(0, y - w, 0, y + w); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${o})`); gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.save(); g.translate(128, y); g.rotate(-0.35); g.translate(-128, -y); g.fillStyle = gr; g.fillRect(-200, y - w, 656, w * 2); g.restore()
    }
    return keep(new THREE.CanvasTexture(c))
  })()
  const streak = new THREE.Mesh(keep(new THREE.PlaneGeometry(37, 67 + U)), keep(new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })))
  streak.rotation.x = -Math.PI / 2; streak.position.set(0, GLASS_Y + 0.01, 1.5 - U / 2); scene.add(streak)

  let apronStripe: THREE.MeshBasicMaterial | null = null
  // Apron under the flippers, like a real cabinet: printed rule cards and the crowd, and the drain goes beneath it.
  {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 240
    const g = c.getContext('2d')!; g.scale(2, 2); const col = (n: number) => '#' + n.toString(16).padStart(6, '0')
    const bg = g.createLinearGradient(0, 0, 0, 120); bg.addColorStop(0, '#2a2a31'); bg.addColorStop(0.2, '#141418'); bg.addColorStop(1, '#060607'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 120)
    for (let i = 0; i < 26; i++) { const x = 330 + i * 14 + (i % 3) * 3, h = 18 + (i * 7) % 14; g.fillStyle = '#000'; g.beginPath(); g.arc(x, 120 - h - 10, 9, 0, Math.PI * 2); g.fill(); g.fillRect(x - 12, 120 - h, 24, h); g.strokeStyle = col(P.accent); g.globalAlpha = 0.7; g.lineWidth = 2; g.beginPath(); g.arc(x, 120 - h - 10, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.globalAlpha = 1 }
    const card = (x: number, title: string, lines: string[]) => {
      g.fillStyle = '#f1ece0'; g.beginPath(); g.roundRect(x, 14, 270, 92, 8); g.fill()
      g.fillStyle = col(P.accent); g.fillRect(x, 14, 270, 24)
      g.fillStyle = '#fff'; g.font = `${FT.labelWeight} 19px ${FT.label}`; g.textAlign = 'center'; g.fillText(title, x + 135, 32)
      g.fillStyle = '#1a1a1e'; g.font = 'bold 19px Arial, sans-serif'; lines.slice(0, 2).forEach((l, i) => { let fs = 19; do { g.font = `bold ${fs}px Arial, sans-serif`; fs-- } while (g.measureText(l).width > 252 && fs > 9); g.fillText(l, x + 135, 64 + i * 26) })
    }
    // Centre plate: the game logo in neon on a dark printed panel, between the two rule cards.
    {
      const pg = g.createLinearGradient(0, 18, 0, 104); pg.addColorStop(0, col(P.accent2)); pg.addColorStop(1, '#120a18')
      g.fillStyle = pg; g.beginPath(); g.roundRect(322, 18, 380, 86, 14); g.fill(); g.lineWidth = 4; g.strokeStyle = '#050307'; g.stroke(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.stroke()
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${FT.displayWeight} ${club ? 30 : fire ? 28 : 40}px ${FT.display}`
      g.shadowColor = col(P.accent); g.shadowBlur = 18; g.lineWidth = 6; g.strokeStyle = col(P.accent); g.strokeText('TWOHANDSJOKANO', 512, 56); g.fillStyle = '#fff6fb'; g.fillText('TWOHANDSJOKANO', 512, 56); g.shadowBlur = 0
      g.font = `${FT.labelWeight} 17px ${FT.label}`; g.fillStyle = col(P.accent3); g.fillText(`${def.name} · DANZ COLLECTIVE`, 512, 88)
    }
    card(24, 'TWOHANDSJOKANO', [`${def.text.letters.join('-')} ENCIENDE EL LOCK`, def.text.saucer ? `2 LOCKS = MULTIBALL` : 'MULTIBALL CADA 2 SERIES']); card(730, def.name, [`MODO: ${def.text.mode}`, def.text.wizard ? `FINAL: ${def.text.wizard}` : 'KICKBACK EN PASILLOS'])
    const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    const top = keep(new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.35, clearcoat: 0.6 }))
    const aw = W(318) - W(8), ax = (W(318) + W(8)) / 2
    const apronSide = keep(new THREE.MeshPhysicalMaterial({ color: P.accent2, emissive: P.accent2, emissiveIntensity: 0.25, roughness: 0.3, clearcoat: 1 }))
    const apron = new THREE.Mesh(keep(new THREE.BoxGeometry(aw, 1.1, (640 - 606) / 10)), [blackMetal, blackMetal, top, blackMetal, apronSide, blackMetal])
    apron.position.set(ax, 0.55, Z(623)); apron.receiveShadow = true; apron.castShadow = true; scene.add(apron)
    const lip = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.16, aw, 12)), chrome); lip.rotation.z = Math.PI / 2; lip.position.set(ax, 1.1, Z(606)); scene.add(lip)
    // Lit stripe along the front face of the apron and chrome screws on its top.
    const stripe = new THREE.Mesh(keep(new THREE.BoxGeometry(aw - 1, 0.12, 0.06)), keep(new THREE.MeshBasicMaterial({ color: P.accent }))); stripe.position.set(ax, 0.85, Z(606) - 0.02); scene.add(stripe); apronStripe = stripe.material as THREE.MeshBasicMaterial
    for (const x of [14, 163, 312]) for (const y of [610, 636]) { const h = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 10)), chrome); h.position.set(W(x), 1.12, Z(y)); scene.add(h) }
  }
  // Plunger.
  const plunger = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.45, 0.45, 3, 16)), chrome); plunger.rotation.x = Math.PI / 2; plunger.position.set(W(337), 0.9, Z(632)); scene.add(plunger)

  // Lights: a soft key light with shadows from above the players, cool fill and the table's colour wash.
  const hemi = new THREE.HemisphereLight(0xbfc6ff, 0x20141a, 0.45); scene.add(hemi)
  const key = new THREE.DirectionalLight(0xffffff, 1.0)
  key.position.set(-8, 40, 26); key.target.position.set(0, 0, -2); key.castShadow = true
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008
  Object.assign(key.shadow.camera, { left: -22, right: 22, top: 38, bottom: -38, near: 5, far: 90 }); key.shadow.camera.updateProjectionMatrix()
  scene.add(key, key.target)
  const wash = new THREE.PointLight(P.accent, 0, 60, 1.2); wash.position.set(0, 14, -20); scene.add(wash)
  // Moving target (levels 3-4): a chrome post with a glowing cap and a spinning ring.
  const mover = new THREE.Group()
  const moverBase = new THREE.Mesh(keep(new THREE.CylinderGeometry(MOVER.r / 10, MOVER.r / 10 * 1.1, 1.2, 24)), chrome); moverBase.position.y = 0.6; moverBase.castShadow = true; mover.add(moverBase)
  const moverMat = keep(new THREE.MeshStandardMaterial({ color: P.accent2, emissive: P.accent2, emissiveIntensity: 0.8, roughness: 0.3 }))
  const moverCap = new THREE.Mesh(keep(new THREE.SphereGeometry(MOVER.r / 10 * 0.95, 20, 12)), moverMat); moverCap.position.y = 1.3; mover.add(moverCap)
  const moverRing = new THREE.Mesh(keep(new THREE.TorusGeometry(MOVER.r / 10 * 1.5, 0.08, 8, 32)), accent3); moverRing.position.y = 1.0; moverRing.rotation.x = Math.PI / 2; mover.add(moverRing)
  // Each venue dresses its moving target: the bouncer at El Antro, the crazy monkey at Amazonia.
  if (def.id === 'antro' || def.id === 'amazonia') {
    moverCap.visible = false
    const r = MOVER.r / 10, figure = new THREE.Group(); figure.position.y = 1.1; figure.scale.setScalar(2.1); figure.rotation.x = -0.6 // leans back so the face reads from the player's camera
    if (def.id === 'antro') {
      const suit = keep(new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.5 })), skin = keep(new THREE.MeshStandardMaterial({ color: 0xc98a62, roughness: 0.6 }))
      const body = new THREE.Mesh(keep(new THREE.CapsuleGeometry(r * 0.75, r * 0.9, 6, 14)), suit); body.position.y = r * 0.6; figure.add(body)
      const head = new THREE.Mesh(keep(new THREE.SphereGeometry(r * 0.62, 16, 12)), skin); head.position.y = r * 1.8; figure.add(head)
      const shades = new THREE.Mesh(keep(new THREE.BoxGeometry(r * 1.05, r * 0.22, r * 0.2)), blackMetal); shades.position.set(0, r * 1.88, r * 0.52); figure.add(shades)
      const badge = new THREE.Mesh(keep(new THREE.BoxGeometry(r * 0.4, r * 0.18, 0.05)), moverMat); badge.position.set(-r * 0.3, r * 0.9, r * 0.74); figure.add(badge)
      // Crossed arms, white collar and an earpiece: the classic door face.
      const arms = new THREE.Mesh(keep(new THREE.CapsuleGeometry(r * 0.22, r * 1.1, 4, 10)), suit); arms.rotation.z = Math.PI / 2; arms.position.set(0, r * 0.75, r * 0.62); figure.add(arms)
      const collar = new THREE.Mesh(keep(new THREE.ConeGeometry(r * 0.28, r * 0.35, 3)), whiteRubber); collar.rotation.x = Math.PI; collar.position.set(0, r * 1.25, r * 0.6); figure.add(collar)
      const ear = new THREE.Mesh(keep(new THREE.TorusGeometry(r * 0.12, r * 0.03, 6, 12, Math.PI * 1.3)), whiteRubber); ear.position.set(r * 0.5, r * 1.7, 0); ear.rotation.y = Math.PI / 2; figure.add(ear)
    } else {
      const fur = keep(new THREE.MeshStandardMaterial({ color: 0x6b3f1f, roughness: 0.8 })), face = keep(new THREE.MeshStandardMaterial({ color: 0xe0b48a, roughness: 0.7 }))
      const head = new THREE.Mesh(keep(new THREE.SphereGeometry(r * 0.85, 18, 14)), fur); head.position.y = r * 0.9; figure.add(head)
      const muzzle = new THREE.Mesh(keep(new THREE.SphereGeometry(r * 0.55, 14, 10)), face); muzzle.scale.set(1, 0.75, 0.6); muzzle.position.set(0, r * 0.75, r * 0.55); figure.add(muzzle)
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(keep(new THREE.SphereGeometry(r * 0.32, 12, 8)), face); ear.scale.z = 0.4; ear.position.set(sx * r * 0.88, r * 1.05, 0); figure.add(ear)
        const eye = new THREE.Mesh(keep(new THREE.SphereGeometry(r * 0.16, 10, 8)), whiteRubber); eye.position.set(sx * r * 0.28, r * 1.18, r * 0.7); figure.add(eye)
        const pupil = new THREE.Mesh(keep(new THREE.SphereGeometry(r * 0.08, 8, 6)), blackMetal); pupil.position.set(sx * r * 0.3, r * 1.2, r * 0.83); figure.add(pupil)
        // Arms thrown up, like it is dancing on the floor.
        const arm = new THREE.Mesh(keep(new THREE.CapsuleGeometry(r * 0.13, r * 0.8, 4, 8)), fur); arm.position.set(sx * r * 0.95, r * 1.45, 0); arm.rotation.z = sx * -0.6; figure.add(arm)
        const hand = new THREE.Mesh(keep(new THREE.SphereGeometry(r * 0.17, 10, 8)), face); hand.position.set(sx * r * 1.25, r * 1.9, 0); figure.add(hand)
      }
      const grin = new THREE.Mesh(keep(new THREE.TorusGeometry(r * 0.22, r * 0.04, 6, 14, Math.PI)), blackMetal); grin.rotation.z = Math.PI; grin.position.set(0, r * 0.75, r * 0.88); figure.add(grin)
      const tail = new THREE.Mesh(keep(new THREE.TorusGeometry(r * 0.5, r * 0.07, 6, 18, Math.PI * 1.4)), fur); tail.position.set(r * 0.6, r * 0.3, -r * 0.6); tail.rotation.y = 0.8; figure.add(tail)
    }
    figure.traverse(o => { o.castShadow = true }); mover.add(figure)
  } else if (fire) {
    // EL RAYO: a lightning bolt standing on the post.
    moverCap.visible = false
    const sh = new THREE.Shape(); sh.moveTo(0.2, 1); sh.lineTo(-0.5, -0.1); sh.lineTo(0, -0.1); sh.lineTo(-0.3, -1); sh.lineTo(0.6, 0.2); sh.lineTo(0.1, 0.2); sh.lineTo(0.4, 1); sh.closePath()
    const bolt = new THREE.Mesh(keep(new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1 })), keep(new THREE.MeshStandardMaterial({ color: P.accent3, emissive: P.accent3, emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.3 })))
    bolt.scale.setScalar(1.6); bolt.position.set(0, 2.5, 0); bolt.rotation.x = -0.96; bolt.castShadow = true; mover.add(bolt)
  }
  mover.visible = false; mover.scale.setScalar(0.01); scene.add(mover)
  // The boss: a caiman swimming along Amazonia's river, a fireball guarding Shangó's stage. Its pips are the hits left.
  const boss = new THREE.Group(), bossPips: THREE.Mesh[] = [], bossParts: THREE.Object3D[] = []
  const bossMat = keep(new THREE.MeshStandardMaterial({ color: jungle ? 0x3fae3a : 0xfff0b0, emissive: jungle ? 0x1c5a14 : 0xffb030, emissiveIntensity: jungle ? 0.5 : 0.6, roughness: 0.45 }))
  let bossFlip = 1, bossLastX = 0
  if (L.boss) {
    const R = L.boss.r / 10, add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, to: THREE.Object3D = boss) => { const m = new THREE.Mesh(keep(geo), mat); m.position.set(x, y, z); m.castShadow = true; to.add(m); return m }
    const white = keep(new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.35 })), dark = keep(new THREE.MeshStandardMaterial({ color: 0x120806, roughness: 0.4 }))
    if (jungle) {
      const yellow = keep(new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffa000, emissiveIntensity: 0.6, roughness: 0.3 }))
      // Seen from above: long snout with teeth, bulging eyes, ridged back and a tail that swings.
      const belly = keep(new THREE.MeshStandardMaterial({ color: 0x8fd64a, emissive: 0x2c5a10, emissiveIntensity: 0.4, roughness: 0.5 }))
      const body = add(new THREE.SphereGeometry(1, 24, 16), bossMat, 0, 0.9, 0); body.scale.set(R * 1.25, 0.85, R * 0.82)
      const jaw = add(new THREE.SphereGeometry(1, 20, 12), belly, R * 1.55, 0.6, 0); jaw.scale.set(R * 1.15, 0.3, R * 0.5)
      const snout = new THREE.Group(); snout.position.set(R * 0.75, 1.05, 0); boss.add(snout); bossParts.push(snout)
      const top = add(new THREE.SphereGeometry(1, 20, 12), bossMat, R * 0.85, 0.05, 0, snout); top.scale.set(R * 1.15, 0.34, R * 0.52)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) { const t = add(new THREE.ConeGeometry(0.11, 0.34, 6), white, R * (0.45 + i * 0.27), -0.12, s * R * (0.5 - i * 0.045), snout); t.rotation.x = Math.PI }
        add(new THREE.SphereGeometry(0.42, 16, 12), bossMat, R * 0.05, 0.42, s * R * 0.36, snout)
        add(new THREE.SphereGeometry(0.3, 14, 10), yellow, R * 0.16, 0.6, s * R * 0.38, snout)
        add(new THREE.SphereGeometry(0.14, 10, 8), dark, R * 0.28, 0.76, s * R * 0.4, snout)
        add(new THREE.SphereGeometry(0.09, 8, 6), dark, R * 1.75, 0.3, s * R * 0.16, snout)
      }
      for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(0.24, 0.5, 4), belly, R * (0.6 - i * 0.38), 1.72 - Math.abs(i - 1.5) * 0.08, 0)
      let link: THREE.Object3D = boss
      for (let i = 0; i < 4; i++) {
        const joint = new THREE.Group(); joint.position.set(i ? -R * 0.55 : -R * 0.95, i ? 0 : 0.8, 0); link.add(joint); bossParts.push(joint); link = joint
        const seg = add(new THREE.SphereGeometry(1, 14, 10), bossMat, -R * 0.3, 0, 0, joint); seg.scale.set(R * 0.5, 0.55 - i * 0.1, R * (0.5 - i * 0.1))
        add(new THREE.ConeGeometry(0.18, 0.4, 4), belly, -R * 0.3, 0.62 - i * 0.1, 0, joint)
      }
    } else {
      // A ball of fire with a scowl: a molten core, two crowns of flames that turn against each other.
      const flame = keep(new THREE.MeshStandardMaterial({ color: 0xff3a0a, emissive: 0xff3a0a, emissiveIntensity: 0.7, roughness: 0.6 })), ember = keep(new THREE.MeshStandardMaterial({ color: 0x7a1604, emissive: 0x7a1604, emissiveIntensity: 0.8, roughness: 0.7 }))
      add(new THREE.IcosahedronGeometry(R * 0.95, 2), bossMat, 0, 1.6, 0)
      for (const [n, rad, len, mat] of [[11, 0.95, 1.5, flame], [8, 0.85, 1.9, ember]] as const) {
        const crown = new THREE.Group(); crown.position.y = mat === flame ? 1.3 : 1.0; boss.add(crown); bossParts.push(crown)
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, f = add(new THREE.ConeGeometry(R * 0.3, len, 8), mat, Math.cos(a) * R * rad * 1.25, 0, Math.sin(a) * R * rad * 1.25, crown); f.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0.12, Math.sin(a)).normalize()) }
      }
      const face = new THREE.Group(); face.position.set(0, 1.6, 0); face.rotation.x = -0.95; boss.add(face)
      for (const s of [-1, 1]) {
        const eye = add(new THREE.SphereGeometry(R * 0.24, 14, 10), white, s * R * 0.38, R * 0.18, R * 0.82, face); eye.scale.z = 0.5
        add(new THREE.SphereGeometry(R * 0.1, 10, 8), dark, s * R * 0.32, R * 0.14, R * 0.95, face)
        const brow = add(new THREE.BoxGeometry(R * 0.56, R * 0.13, R * 0.2), dark, s * R * 0.38, R * 0.42, R * 0.88, face); brow.rotation.z = s * 0.45
      }
      const mouth = add(new THREE.TorusGeometry(R * 0.26, R * 0.07, 8, 16, Math.PI), dark, 0, -R * 0.4, R * 0.86, face); mouth.scale.y = 0.8
    }
    for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(keep(new THREE.SphereGeometry(0.24, 12, 8)), accent3); p.visible = false; scene.add(p); bossPips.push(p) }
    boss.visible = false; boss.scale.setScalar(0.01); scene.add(boss)
  }
  /** Milliseconds since the last frame, the same in sixtieths of a second, and a smoothing factor that does not depend on the frame rate. */
  let dt = 16.7, k60 = 1
  const ease = (k: number) => 1 - (1 - k) ** k60
  const moveBoss = (s: Sync3D) => {
    if (!L.boss) return
    const t = performance.now() / 1000, hurt = s.flash('boss'), size = boss.scale.y
    if (s.boss) {
      const dx = s.boss.x - bossLastX; bossLastX = s.boss.x
      if (jungle && Math.abs(dx) > 0.02 && Math.abs(dx) < 20) bossFlip += (Math.sign(dx) - bossFlip) * ease(0.12)
      boss.visible = true; boss.position.set(W(s.boss.x), 0, Z(s.boss.y)); boss.scale.setScalar(Math.min(jungle ? 1.45 : 1.2, size + 0.03 * k60))
    } else { boss.scale.setScalar(Math.max(0.01, size - 0.05 * k60)); boss.rotation.y += 0.3; if (size <= 0.02) boss.visible = false }
    bossPips.forEach((p, i) => { const n = s.boss?.left ?? 0; p.visible = i < n; if (s.boss && i < n) p.position.set(W(s.boss.x) + (i - (n - 1) / 2) * 0.75, 3.4, Z(s.boss.y) - L.boss!.r / 10 - 1.7) })
    if (!boss.visible) return
    bossMat.emissiveIntensity = hurt ? 4 : jungle ? 0.5 : 0.6 + s.beat * 0.5
    if (jungle) {
      if (s.boss) boss.rotation.y = Math.acos(Math.max(-1, Math.min(1, bossFlip))) - 0.3 * bossFlip
      bossParts[0].rotation.z = hurt ? 0.55 : reduced ? 0.12 : 0.12 + Math.max(0, Math.sin(t * 3)) * 0.22
      if (!reduced) for (let i = 1; i < bossParts.length; i++) bossParts[i].rotation.y = Math.sin(t * 5 - i * 0.8) * 0.28
    } else if (!reduced) { bossParts[0].rotation.y = t * 1.6; bossParts[1].rotation.y = -t * 1.1; bossParts[0].scale.setScalar(1 + Math.sin(t * 9) * 0.07) }
  }
  // Level-up burst: a neon ring that sweeps out from the middle of the table.
  const burstMat = keep(new THREE.MeshBasicMaterial({ color: P.accent3, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
  const burst = new THREE.Mesh(keep(new THREE.RingGeometry(0.9, 1.2, 64)), burstMat); burst.rotation.x = -Math.PI / 2; burst.position.set(0, 0.2, Z(400)); scene.add(burst)
  // Celebrations: a thin line of light on the floor that goes along with the wave through the lamps.
  const ringMat = keep(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
  const ring = new THREE.Mesh(keep(new THREE.RingGeometry(0.965, 1, 96)), ringMat); ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring)

  // Post-processing: a soft bloom on the lit parts, then tone mapping. Dropped first if the phone runs slow.
  const camera = new THREE.PerspectiveCamera(36, 1, 1, 400)
  // Four samples per pixel: without them the composer draws every rail and edge jagged.
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, samples: 4 }))
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.3, 1.25); composer.addPass(bloom)
  const output = new OutputPass(); output.needsSwap = false; composer.addPass(output)
  // Every pass works on one buffer, so only that one needs the samples.
  composer.renderTarget1.samples = 0
  let useBloom = true
  // Camera: inclined behind the flippers, distance fitted so the whole table is visible on any screen shape.
  // Pitch in radians below horizontal: as low as 0.96 so the toys read in 3D, steeper on tall screens so the
  // table fills the height instead of leaving empty bands above and below.
  let pitch = 0.96; const target = new THREE.Vector3(0, 0, 0)
  // The playfield and the inner edge of the cabinet must fit; the outer steel rails may be cut by the screen edge.
  const corners = [new THREE.Vector3(-18.4, 0, -33), new THREE.Vector3(18.4, 0, -33), new THREE.Vector3(-18.4, 1.6, 35), new THREE.Vector3(18.4, 1.6, 35), new THREE.Vector3(-18.4, 3.2, -33), new THREE.Vector3(18.4, 3.2, -33)]
  const camBase = new THREE.Vector3()
  let restY = 0, restZ = 0
  const place = (dist: number) => { camera.position.set(0, Math.sin(pitch) * dist, target.z + Math.cos(pitch) * dist); camBase.copy(camera.position); restY = camera.position.y; restZ = camera.position.z; camera.lookAt(target); camera.updateProjectionMatrix(); camera.updateMatrixWorld() }
  const bounds = () => corners.reduce((b, c) => { const v = c.clone().project(camera); return { x: Math.max(b.x, Math.abs(v.x)), top: Math.max(b.top, v.y), bottom: Math.min(b.bottom, v.y) } }, { x: 0, top: -9, bottom: 9 })
  const fit = () => {
    const w = host.clientWidth || 360, h = host.clientHeight || 640
    renderer.setSize(w, h, false); camera.aspect = w / h
    composer.setPixelRatio(dpr); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2)
    // Closest distance that fits, re-centring the table vertically each time.
    const fitDist = () => {
      target.z = 0
      for (let dist = 30; dist < 220; dist += 0.5) {
        for (let k = 0; k < 4; k++) { place(dist); const b = bounds(); target.z -= (b.top + b.bottom) / 2 * 6 }
        place(dist); const b = bounds()
        if (b.x <= 0.985 && b.top <= 0.985 && b.bottom >= -0.985) return b.top - b.bottom
      }
      return 2
    }
    for (pitch = 0.96; pitch < 1.42; pitch += 0.03) if (fitDist() >= 1.95) break
  }
  fit()
  // A new size empties the canvas. While the table is asleep (pause, end of the session) nothing else would paint it again.
  const paint = () => { if (useBloom) composer.render(); else renderer.render(scene, camera) }
  let painted = false
  const ro = new ResizeObserver(() => { fit(); if (painted && !lost && !disposed) paint() }); ro.observe(host)
  // Tall tables: the camera, the key light with its shadows and the side lights travel up the table with the ball.
  // `rise` is how far up, in table pixels; at 0 the view rests on the flippers. A new session opens at the top and
  // comes down, so the size of the table is the first thing you see.
  let rise = E, lastY = 608, moved = false
  const openedAt = performance.now()
  const follow = (s: Sync3D) => {
    if (!E) return
    const live = s.balls.filter(b => b.x < 322), lead = (live.length ? live : s.balls).reduce((a, b) => b.y > a.y ? b : a, (live.length ? live : s.balls)[0])
    if (!lead) return
    const vy = Math.max(-25, Math.min(25, lead.y - lastY)); lastY = lead.y
    if (lead.y < 560) moved = true
    const t = (performance.now() - openedAt) / 1000
    const want = !moved && !reduced && t < 2.6 ? E * (t < 0.7 ? 1 : 1 - (t - 0.7) / 1.9) : Math.max(0, Math.min(E, 330 - (lead.y + vy * 8)))
    rise += (want - rise) * (1 - Math.exp(-dt / (want < rise ? 75 : 110)))
    const dz = -rise / 10
    camBase.set(0, restY, restZ + dz); if (!shake) camera.position.copy(camBase)
    key.position.z = 26 + dz; key.target.position.z = -2 + dz; gi.forEach(l => { l.position.z = 2 + dz }); wash.position.z = -20 + dz
  }
  let shake = 0, wasHit = false, modeMix = 0, wasMulti = false, mbAt = -1e9, cheerWash = 0

  // Adaptive quality, all the time: each three seconds under 40 fps takes one step down, and the phone remembers it for a
  // week. Resolution goes last, because it is what makes the art look cheap.
  const locked = new URLSearchParams(location.search).get('calidad') === 'alta', fullDpr = dpr
  let quality = 0, frames = 0, since = performance.now() + 1500, texFrame = 0, last = 0, ready = false, lost = false
  const setQuality = (level: number) => {
    quality = level; useBloom = level < 1
    const shadows = level < 2; if (renderer.shadowMap.enabled !== shadows) { renderer.shadowMap.enabled = shadows; key.castShadow = shadows; scene.traverse(o => { if (o instanceof THREE.Mesh) for (const m of [o.material].flat() as Mat[]) m.needsUpdate = true }) }
    gi.forEach(l => { l.visible = shadows })
    const next = Math.min(fullDpr, level < 3 ? 2 : level < 4 ? 1.5 : 1); if (next !== dpr) { dpr = next; renderer.setPixelRatio(dpr); fit() }
  }

  // Everything that never moves is joined by material: a few dozen draws instead of several hundred.
  const still = (g: THREE.BufferGeometry) => { keep(g) }
  const moving = new Set<THREE.Object3D>([field, lightPlane, streak, plunger, burst, ring, moverRing, ...slings, ...drops, ...guideMeshes, ...pops.map(p => p.cap), ...spinners, ...pumpers, ...beams, ...mirrors, ...dotPlanes, ...bossPips, ...arrows.map(a => a.m)])
  joinStill(scene, moving, still)
  for (const m of moving) if (m instanceof THREE.Mesh) joinFaces(m, still)
  if (!locked) setQuality(Math.max(readQuality(), events.saver ? 2 : 0))
  // Shaders are prepared before the first picture, so the table does not stutter as it appears.
  let compiled = false; const go = () => { compiled = true }
  void renderer.compileAsync(scene, camera).then(go, go); const compileLimit = window.setTimeout(go, 4000)
  const onLost = (e: Event) => { e.preventDefault(); if (disposed) return; lost = true; events.onLost() }
  const onBack = () => { if (disposed) return; lost = false; reflect(); renderer.shadowMap.needsUpdate = true; last = 0; events.onBack() }
  renderer.domElement.addEventListener('webglcontextlost', onLost); renderer.domElement.addEventListener('webglcontextrestored', onBack)

  return {
    frame(s: Sync3D) {
      if (lost || !compiled) return
      const nowMs = performance.now(), gap = last ? nowMs - last : 16.7
      // Screens over 60 Hz do not need every frame; saving battery, one in two is enough.
      if (last && gap < (events.saver ? 28 : 10)) return
      last = nowMs; dt = Math.min(gap, 100); k60 = dt / 16.7
      // The light layer follows the 2D canvas at 30 Hz.
      if ((texFrame++ & 1) === 0) lightTex.needsUpdate = true
      while (balls.length < s.balls.length) { const b = new THREE.Mesh(ballGeo, ballMat); b.castShadow = true; const h = new THREE.Mesh(haloGeo, haloMat), x = new THREE.Mesh(ballGeo, ghostMat); h.rotation.x = -Math.PI / 2; h.renderOrder = 2; x.renderOrder = 9; scene.add(b, h, x); balls.push(b); halos.push(h); ghosts.push(x) }
      balls.forEach((b, i) => {
        const p = s.balls[i]; b.visible = halos[i].visible = ghosts[i].visible = Boolean(p); if (!p) return
        b.position.set(W(p.x), 0.9 + p.h / 10, Z(p.y)); ghosts[i].position.copy(b.position); halos[i].position.set(W(p.x), 0.07, Z(p.y))
      })
      // A big moment runs through the lamps from where it happened; with soft effects only the room light swells.
      const cheer = s.cheer ?? null, lamp = (x: number, y: number) => cheer && !reduced ? wave(cheer.kind, cheer.age, Math.hypot(x - cheer.x, y - cheer.y)) : 0
      arrows.forEach(a => { const kind = s.shots?.[a.shot] ?? null, w = lamp(a.x, a.y); if (w > 0.05) { a.mat.color.setHex(CHEERS[cheer!.kind].color).multiplyScalar(0.4 + w * 1.6); return } a.mat.color.setHex(kind ? SHOT_COLORS[kind] : 0x3a3540).multiplyScalar(kind ? s.blink ? 1.5 : 0.45 : 1) })
      ensureFlippers(s.flippers.length, s.flippers.map(f => f.len))
      s.flippers.forEach((f, i) => { const g = flipperMeshes[i]; g.position.set(W(f.px), 0.05, Z(f.py)); g.rotation.y = -Math.atan2(f.cy - f.py, f.cx - f.px) })
      drops.forEach((m, i) => { const target = s.dropsDown[i] ? -0.8 : 0.75; m.position.y += (target - m.position.y) * ease(0.35) })
      pops.forEach((p, i) => {
        const lit = s.flash(`pop-${i}`)
        p.mat.emissiveIntensity = lit ? 2.6 : p.glow + s.beat * 0.25
        p.cap.position.y = p.y - (lit && !fire ? 0.25 : 0)
      })
      rampArches.forEach((m, i) => { m.emissiveIntensity = s.flash(`skyramp-${i}`) || s.flash('skyramp-out') ? 3 : 0.6 + s.beat * 0.8 })
      slings.forEach((m, i) => { (m.material as THREE.MeshPhysicalMaterial).emissiveIntensity = s.flash(`sling-${i}`) ? 1.6 : 0.2 })
      letters.forEach((t, i) => { const hit = s.flash(`jko-${i}`); t.m.scale.y = hit ? 0.7 : 1; t.face.emissiveIntensity = hit ? 3 : s.letters[i] ? 1.5 : 0.35 })
      archNeon.forEach(n => n.color.setHex(modeMix > 0.5 && s.beat > 0.5 ? 0xffffff : s.beat > 0.6 ? P.accent2 : P.accent))
      if (apronStripe) apronStripe.color.setHex(s.mode && s.beat > 0.5 ? 0xffffff : P.accent)
      if (s.flash('spinner')) spin = Math.max(spin, 0.6)
      if (spin > 0.003) { spinner.rotation.x += spin * k60; spin *= 0.97 ** k60 } else { spinner.rotation.x += (Math.round((spinner.rotation.x + 0.7) / Math.PI) * Math.PI - 0.7 - spinner.rotation.x) * 0.1; spin = 0 }
      if (drumMat) drumMat.emissiveIntensity = s.flash('saucer') ? 2.4 : 0.15 + s.beat * 0.35
      if (boothMat) boothMat.emissiveIntensity = s.flash('saucer') ? 2.5 : 0.6 + s.beat * 0.5
      flashers.forEach(f => { f.mat.emissiveIntensity = f.keys.some(k => s.flash(k)) ? 6 : s.mode ? (s.beat > 0.5 ? 3.5 : 0.4) : 0.9 + s.beat * 0.5; f.mat.emissiveIntensity = Math.max(f.mat.emissiveIntensity, lamp(f.x, f.y) * 6) })
      if (!reduced) mirrors.forEach(m => { m.rotation.y += 0.01 * k60 })
      const tt = performance.now() / 1000
      if (!reduced) {
        dotPlanes.forEach(m => { m.rotation.z += 0.004 * k60 })
        spinners.forEach(m => { m.rotation.y -= 0.09 * k60 })
        beams.forEach((b, i) => { const a = Math.sin(tt * (0.7 + i * 0.13) + i * 1.7) * 0.38; b.rotation.set(0.026 + (i % 3) * 0.006, a, 0); (b.material as THREE.MeshBasicMaterial).opacity = 0.07 + s.beat * 0.18 + (s.mode ? 0.25 : 0) })
      }
      dotMat.opacity = 0.22 + s.beat * 0.2 + (s.mode ? 0.25 : 0)
      pumpers.forEach(m => { m.scale.y = (m.geometry.type === 'SphereGeometry' ? 0.12 : 0.3) * (1 + s.beat * 0.9) })
      meters.forEach((m, i) => { m.emissiveIntensity = 0.4 + Math.max(0, s.beat - i * 0.25) * 3 })
      // Modes take over the room: white light drops, the venue colours pump on the beat, LED strips flash.
      const m = modeMix += ((s.mode ? 1 : 0) - modeMix) * ease(0.06)
      gi.forEach(l => { l.intensity = 7 * (1 - m) + m * s.beat * 14; l.color.setHex(m > 0.5 ? P.accent : giColor) })
      key.intensity = 1 - m * 0.5; hemi.intensity = 0.45 - m * 0.25
      bulbMat.emissiveIntensity = 1.4 * (1 - m) + m * (s.beat > 0.5 ? 2.2 : 0.1)
      field.material.emissiveIntensity = 0.62 + m * (0.1 + s.beat * 0.25)
      led.color.setHex(m > 0.5 && s.beat > 0.5 ? 0xffffff : P.accent); led2.color.setHex(m > 0.5 && s.beat > 0.5 ? P.accent : P.accent3)
      guideMeshes.forEach((m, i) => { const target = s.guidesUp[i] ? 0.65 : -0.9; m.position.y += (target - m.position.y) * 0.08; m.visible = m.position.y > -0.85 })
      moveBoss(s)
      if (s.mover) { mover.visible = true; mover.position.set(W(s.mover.x), 0, Z(s.mover.y)); mover.scale.setScalar(Math.min(1, mover.scale.x + 0.04 * k60)) }
      else { mover.scale.setScalar(Math.max(0.01, mover.scale.x - 0.08 * k60)); if (mover.scale.x <= 0.02) mover.visible = false }
      if (mover.visible) { moverRing.rotation.z += reduced ? 0 : 0.08 * k60; moverRing.position.y = 1.0 + (reduced ? 0 : Math.sin(performance.now() / 180) * 0.25); moverMat.emissiveIntensity = s.flash('mover') ? 3 : 0.8 + s.beat * 0.6; if (!reduced) mover.rotation.y = Math.sin(performance.now() / 300) * 0.45 }
      inserts.forEach(n => {
        const on = n.kind === 'letter' ? s.letters[n.i] : n.kind === 'drop' ? s.dropsDown[n.i] : s.multiplier >= n.i + 2
        n.mat.emissiveIntensity = Math.max(on ? 2.4 + s.beat * 0.8 : 0.12, lamp(n.x, n.y) * 4)
      })
      if (jaguar.children.length) {
        const ate = s.flash('saucer')
        jaguarEyes.emissiveIntensity = ate ? 4 : 0.5 + s.beat * 0.6
        const k = ate && !reduced ? 1 + Math.sin(performance.now() / 60) * 0.06 : 1; jaguar.scale.set(k, k, k)
      }
      // A small kick of the camera on strong hits, like the cabinet shaking.
      let hitNow = false
      for (let i = 0; i < pops.length; i++) if (s.flash(`pop-${i}`)) hitNow = true
      if (s.flash('sling-0') || s.flash('sling-1') || s.flash('kickback')) hitNow = true
      if (hitNow && !wasHit && !reduced) shake = Math.max(shake, s.flash('kickback') ? 0.35 : 0.14)
      wasHit = hitNow
      follow(s)
      if (shake > 0.002) { camera.position.copy(camBase).add(new THREE.Vector3((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake * 0.5, (Math.random() - 0.5) * shake)); shake *= 0.82 ** k60 }
      else if (shake) { shake = 0; camera.position.copy(camBase) }
      const age = s.levelAge
      if (age >= 0 && age < 1.6 && !reduced) { const k = age / 1.6; burst.scale.setScalar(1 + k * 22); burstMat.opacity = (1 - k) * 0.9 } else burstMat.opacity = 0
      if (cheer) {
        const c = CHEERS[cheer.kind], up = swell(cheer.kind, cheer.age)
        // One ring on the floor at a time, following the last wave that left.
        const from = cheer.age - Math.min(c.waves - 1, Math.floor(cheer.age / WAVE_GAP)) * WAVE_GAP, r = from * WAVE_SPEED / 10
        ring.visible = !reduced && r < 26
        if (ring.visible) { ring.position.set(W(cheer.x), 0.2, Z(cheer.y)); ringMat.color.setHex(c.color); ring.scale.setScalar(1 + r); ringMat.opacity = 0.9 * (1 - r / 26) }
        // The print of the table lights up with it.
        field.material.emissiveIntensity += up * (cheer.kind === 'jackpot' ? 0.25 : 0.5)
        cheerWash = up * (cheer.kind === 'jackpot' ? 90 : 190); wash.color.setHex(c.color)
      } else { cheerWash = 0; wash.color.setHex(P.accent); ring.visible = false }
      wash.intensity = s.mode ? 40 + s.beat * 60 : (age >= 0 && age < 1.2 ? (1.2 - age) * 120 : 0)
      wash.intensity = Math.max(wash.intensity, cheerWash)
      // Multiball start: the room dims once for a moment and comes back in the table colour. No strobe.
      if (s.multiball && !wasMulti) mbAt = performance.now()
      wasMulti = Boolean(s.multiball)
      const mbAge = performance.now() - mbAt
      if (mbAge < 400) { key.intensity *= 0.15; hemi.intensity *= 0.25 } else if (mbAge < 1400) wash.intensity = Math.max(wash.intensity, 130 * (1 - (mbAge - 400) / 1000))
      paint(); painted = true
      if (!ready) { ready = true; since = performance.now() + 1500; events.onReady() }
      // A pause (menu, app in the background) is not a slow phone: start measuring again.
      if (gap > 600) { frames = 0; since = nowMs + 500 }
      const t = nowMs - since
      if (t > 0) frames++
      if (t > 3000) { if (!locked && !events.saver && quality < 4 && frames / (t / 1000) < 40) { setQuality(quality + 1); saveQuality(quality); since = nowMs + 300 } else since = nowMs; frames = 0 }
    },
    destroy() {
      disposed = true; window.clearTimeout(compileLimit)
      renderer.domElement.removeEventListener('webglcontextlost', onLost); renderer.domElement.removeEventListener('webglcontextrestored', onBack)
      ro.disconnect()
      scene.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose() })
      disposables.forEach(x => x.dispose())
      composer.dispose(); bloom.dispose()
      renderer.dispose(); if (!lost) renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
