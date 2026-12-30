import * as THREE from 'three'
import { discPosition, GROOVE_COLORS, grooveDrop, grooveMedal, grooveStage, initialGroove, PAD_SPEED, SCRATCH_PATTERNS, scratchNextFirst, nextScratchPattern, scratchOffset, SWIPE_COLUMNS, SWIPE_DIRECTIONS, SWIPE_RECEPTOR_Y, type GrooveState, type SwipeDirection } from './groove'

/**
 * Vinyl Cut in real 3D (Three.js), drawn under the SVG board that keeps input, HUD, arrows and the blade trail.
 * Everything here is a pure picture of the game state: the rules in groove.ts never read from it.
 * Board coordinates (640×760, y down) map to world units 1:1 on the z = 0 plane.
 */
const W = 640, H = 760, FOV = 30
const DIST = H / 2 / Math.tan(FOV * Math.PI / 360)
const BOARD_Z = -80
const BOARD_SCALE = (DIST - BOARD_Z) / DIST
const R = 56, THICK = 1.6
/** Zigzag of the break line across the record (board px, ±6). */
const BREAK = [3, -5, 4, -2, 6, -4, 2, -6, 3]
/** Scratch arrows: warm enamel per direction, set in a brass edge like the markers (no pastel/neon). */
const ARROW_ENAMEL: Record<SwipeDirection, string> = { left: '#e39a2e', down: '#b5482f', up: '#efe2c0', right: '#8c9a3a' }
const CUT_LIFE = 1500, STAIN_LIFE = 4500, SHARDS = 24, MAX_SHARDS = 300, SHARD_LIFE = .9, HIT_STOP = .045
const GRAVITY = 900

/**
 * Portrait phones stretch the 640×760 board to fill the screen. `tall` is that stretch: positions follow it and the
 * camera sees a taller world, so records, arrows and medals stay round instead of growing into ovals.
 */
let tall = 1
const world = (x: number, y: number, z = 0) => new THREE.Vector3(x - W / 2, (H / 2 - y) * tall, z)
/** A cut angle in board coordinates, as it looks on the stretched board (radians, y up). */
const seenAngle = (degrees: number) => { const a = degrees * Math.PI / 180; return -Math.atan2(Math.sin(a) * tall, Math.cos(a)) }
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const chipColor = (layer: number, special?: string) => special === 'gold' ? '#f5b82a' : special === 'freeze' ? '#bff4ff' : special === 'bomb' ? '#ff3b2f' : GROOVE_COLORS[layer] ?? GROOVE_COLORS[0]

type Cut = { id: number; x: number; y: number; angle: number; vx: number; vy: number; size: number; layer: number; special?: string; born: number; burst?: boolean; color?: string }
type Skin = 'v0' | 'v1' | 'v2' | 'v3' | 'gold' | 'ice' | 'silver' | 'bronze'
// Metal records: the in-game gold disc and the end-of-session medals.
const METAL: Partial<Record<Skin, { base: string; label: string; gap: string; shine: string; lip: string; side: number; name: string }>> = {
  gold: { base: '#6b4a12', label: '#ffd76a', gap: '#3d2806', shine: '255,220,140', lip: '#a77a26', side: 0xd9a136, name: 'GOLD' },
  silver: { base: '#a3acb6', label: '#f4f7fa', gap: '#59606a', shine: '235,240,250', lip: '#a9b0b9', side: 0xc4ccd5, name: 'PLATA' },
  bronze: { base: '#5a2f16', label: '#f0b98a', gap: '#2e1608', shine: '250,190,140', lip: '#9a5a30', side: 0xb8703f, name: 'BRONCE' },
}

function canvas(size: number) { const c = document.createElement('canvas'); c.width = c.height = size; return c }

/** Record face: fine grooves, two track gaps, a coloured label with the DANZ flower. Plus a roughness map (grooves glossy, label paper). */
function recordTextures(skin: Skin, flower: HTMLImageElement | null) {
  const S = 512, c = canvas(S), g = c.getContext('2d')!, rough = canvas(S), r = rough.getContext('2d')!
  const metal = METAL[skin], ice = skin === 'ice'
  const base = metal ? metal.base : ice ? '#4fa6c4' : '#060607'
  const label = metal ? metal.label : ice ? '#eafcff' : GROOVE_COLORS[Number(skin.slice(1))]
  g.fillStyle = base; g.fillRect(0, 0, S, S)
  r.fillStyle = '#3a3a3a'; r.fillRect(0, 0, S, S)
  const cx = S / 2
  for (let ring = S * .49; ring > S * .175; ring -= 1.6) {
    const gap = Math.abs(ring - S * .38) < 3 || Math.abs(ring - S * .29) < 3
    g.strokeStyle = gap ? (metal ? metal.gap : ice ? '#7fc0d4' : '#050506') : (metal ? `rgba(${metal.shine},${.08 + hash(ring) * .12})` : ice ? `rgba(255,255,255,${.06 + hash(ring) * .1})` : `rgba(150,150,170,${.05 + hash(ring) * .09})`)
    g.lineWidth = gap ? 5 : .8
    g.beginPath(); g.arc(cx, cx, ring, 0, Math.PI * 2); g.stroke()
    r.strokeStyle = gap ? '#1a1a1a' : `rgb(0,${70 + hash(ring + 9) * 60},0)`; r.lineWidth = gap ? 5 : .8
    r.beginPath(); r.arc(cx, cx, ring, 0, Math.PI * 2); r.stroke()
  }
  // Outer lip slightly raised and smooth.
  g.strokeStyle = metal ? metal.lip : ice ? '#c7f1fb' : '#1c1c22'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cx, S * .49, 0, Math.PI * 2); g.stroke()
  // Label.
  const lr = S * .17
  // Flat printed paper: a white hotspot here read as a bulging dome, so the label stays one flat colour.
  g.fillStyle = label; g.beginPath(); g.arc(cx, cx, lr, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cx, lr - 6, 0, Math.PI * 2); g.stroke()
  if (flower) { g.globalAlpha = .9; g.drawImage(flower, cx - lr * .62, cx - lr * .62, lr * 1.24, lr * 1.24); g.globalAlpha = 1 }
  g.fillStyle = '#1a0d06'; g.font = `900 ${Math.round(S * .03)}px Arial, sans-serif`; g.textAlign = 'center'
  g.fillText('DANZ', cx, cx - lr * .68); g.fillText(metal ? metal.name : ice ? 'ICE' : `CUT 0${Number(skin.slice(1)) + 1}`, cx, cx + lr * .8)
  g.fillStyle = '#050505'; g.beginPath(); g.arc(cx, cx, S * .012, 0, Math.PI * 2); g.fill()
  r.fillStyle = '#d8d8d8'; r.beginPath(); r.arc(cx, cx, lr, 0, Math.PI * 2); r.fill()
  const map = new THREE.CanvasTexture(c), roughnessMap = new THREE.CanvasTexture(rough)
  map.colorSpace = THREE.SRGBColorSpace
  for (const t of [map, roughnessMap, anisotropyMap()]) { t.repeat.set(1 / (2 * R), 1 / (2 * R)); t.offset.set(.5, .5); t.anisotropy = 4 }
  return { map, roughnessMap }
}


/** Circular grooves: the highlight stretches along each ring (anisotropy direction = ring tangent). */
let sharedAniso: THREE.CanvasTexture | null = null
function anisotropyMap() {
  if (sharedAniso) return sharedAniso
  const S = 256, c = canvas(S), g = c.getContext('2d')!, img = g.createImageData(S, S)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x + .5 - S / 2, dy = S / 2 - (y + .5), len = Math.hypot(dx, dy) || 1, i = (y * S + x) * 4
    const onGrooves = len > S * .175 && len < S * .49
    img.data[i] = (-dy / len * .5 + .5) * 255; img.data[i + 1] = (dx / len * .5 + .5) * 255
    img.data[i + 2] = onGrooves ? 255 : 0; img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  sharedAniso = new THREE.CanvasTexture(c); sharedAniso.colorSpace = THREE.NoColorSpace
  return sharedAniso
}

/** What a broken record leaves on the board: black vinyl chips with glossy edges, a few label scraps and scuffs. */
function debrisTexture(seed: number, label: string) {
  const S = 256, c = canvas(S), g = c.getContext('2d')!, cx = S / 2
  g.lineCap = 'round'
  for (let i = 0; i < 7; i++) {
    const a = hash(seed * 5 + i) * Math.PI * 2, d = S * (.05 + hash(seed + i * 3) * .3), len = 14 + hash(seed - i) * 30
    const x = cx + Math.cos(a) * d, y = cx + Math.sin(a) * d
    g.strokeStyle = 'rgba(255,236,205,.22)'; g.lineWidth = 1.2
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke()
  }
  const chip = (x: number, y: number, size: number, rot: number, fill: string, edge: string, k: number) => {
    g.save(); g.translate(x, y); g.rotate(rot)
    g.beginPath()
    const n = 3 + Math.floor(hash(k) * 2)
    for (let j = 0; j < n; j++) { const aa = j / n * Math.PI * 2 + hash(k + j) * .9, rr = size * (.55 + hash(k * 7 + j) * .6); j ? g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr) : g.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr) }
    g.closePath(); g.fillStyle = 'rgba(0,0,0,.35)'; g.save(); g.translate(2, 3); g.fill(); g.restore()
    g.fillStyle = fill; g.fill(); g.strokeStyle = edge; g.lineWidth = 1.3; g.stroke()
    g.restore()
  }
  for (let i = 0; i < 18; i++) {
    const a = hash(seed * 11 + i) * Math.PI * 2, d = S * (.04 + Math.pow(hash(seed * 13 + i), .7) * .4)
    const colored = i % 6 === 5
    chip(cx + Math.cos(a) * d, cx + Math.sin(a) * d, colored ? 7 + hash(i) * 6 : 6 + hash(seed + i) * 14, hash(seed + i * 2) * 6, colored ? label : '#0b0b0e', colored ? 'rgba(255,255,255,.45)' : 'rgba(190,190,205,.55)', seed * 100 + i)
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

function glowTexture(color: string) {
  const S = 128, c = canvas(S), g = c.getContext('2d')!
  const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2)
  grad.addColorStop(0, color); grad.addColorStop(.45, color + '88'); grad.addColorStop(1, color + '00')
  g.fillStyle = grad; g.fillRect(0, 0, S, S)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

// A thin warm-white streak: the blade's glint along the cut line, like a sword flash.
function streakTexture() {
  const W2 = 256, H2 = 32, c = document.createElement('canvas'); c.width = W2; c.height = H2
  const g = c.getContext('2d')!
  const across = g.createLinearGradient(0, 0, 0, H2)
  across.addColorStop(0, 'rgba(255,240,210,0)'); across.addColorStop(.5, 'rgba(255,250,235,1)'); across.addColorStop(1, 'rgba(255,240,210,0)')
  g.fillStyle = across; g.fillRect(0, 0, W2, H2)
  g.globalCompositeOperation = 'destination-in'
  const along = g.createLinearGradient(0, 0, W2, 0)
  along.addColorStop(0, 'rgba(0,0,0,0)'); along.addColorStop(.25, 'rgba(0,0,0,1)'); along.addColorStop(.75, 'rgba(0,0,0,1)'); along.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = along; g.fillRect(0, 0, W2, H2)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

function discShape(half?: 'a' | 'b') {
  const s = new THREE.Shape()
  if (!half) s.absarc(0, 0, R, 0, Math.PI * 2, false)
  else {
    // A snapped record breaks along a jagged line, not a ruler cut: both halves share the same zigzag so they fit.
    const from = half === 'a' ? 0 : Math.PI
    s.moveTo(Math.cos(from) * R, Math.sin(from) * R); s.absarc(0, 0, R, from, from + Math.PI, false)
    const xs = BREAK.map((_, k) => -R + (k + 1) * 2 * R / (BREAK.length + 1))
    const pts = xs.map((x, k) => [x, BREAK[k]] as const)
    for (const [x, y] of half === 'a' ? pts : [...pts].reverse()) s.lineTo(x, y)
    s.closePath()
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: true, bevelThickness: .35, bevelSize: .5, bevelSegments: 1, curveSegments: half ? 40 : 72 })
  geo.translate(0, 0, -THICK / 2)
  return geo
}

const GLINT_MS = 200

/** What Destrucción hands the 3D layer each frame (its own state, read only). Angles in degrees, board coordinates. */
export type DestructionView = {
  elapsed: number
  targets: { id: number; x: number; y: number; radius: number; kind: 'vinyl' | 'gold' | 'shield' | 'bomb'; layer: number; spin: number }[]
  debris: { id: number; x: number; y: number; angle: number; born: number; side: 1 | -1; kind: 'vinyl' | 'gold' | 'shield' | 'bomb'; layer: number; radius: number }[]
}
export type GrooveScene = { render: (game: GrooveState, calm: boolean) => void; renderDestruction: (view: DestructionView, calm: boolean) => void; dispose: () => void }

export function createGrooveScene(host: HTMLElement, lite: boolean, onFailure: () => void, round = false): GrooveScene | null {
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch { return null }
  // Without a GPU (software WebGL), keep the 3D but drop shadows and resolution so the game stays fluid.
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Software WebGL (no GPU) is too slow for this scene: keep the SVG sprites unless forced with ?groove3d=1 for checks.
  const forced = new URLSearchParams(location.search).get('groove3d')
  if (software && forced === null) { renderer.dispose(); return null }
  // ?groove3d=full keeps the full GPU look on software WebGL, for reference screenshots only.
  const cheap = software && forced !== 'full'
  if (cheap) lite = true
  renderer.setPixelRatio(cheap ? .75 : Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = !lite
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.setClearColor(0x000000, 0)
  const el = renderer.domElement
  el.className = 'gn-3d'; el.setAttribute('aria-hidden', 'true')
  host.prepend(el)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 10, 4000)
  camera.position.set(0, 0, DIST)
  const pmrem = new THREE.PMREMGenerator(renderer)
  // A dark studio with a few soft light strips: black vinyl stays black and shows crisp highlights.
  const studio = new THREE.Scene(), stripGeo = new THREE.PlaneGeometry(1, 1)
  studio.background = new THREE.Color(0x0c0705)
  const strip = (color: number, intensity: number, x: number, y: number, z: number, w: number, h: number) => {
    const m = new THREE.Mesh(stripGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }))
    m.position.set(x, y, z); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); studio.add(m)
  }
  strip(0xffe6c4, 2.6, -4, 6, 7, 9, 2.2)
  strip(0xfff4e6, 1.6, 7, 2, 6, 1.4, 8)
  strip(0xffc890, .6, 3, -6, 5, 8, 1.2)
  strip(0xffb36b, .35, 0, 0, -8, 14, 14)
  const envTarget = pmrem.fromScene(studio, .02)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 1
  studio.traverse(o => { if (o instanceof THREE.Mesh) (o.material as THREE.Material).dispose() }); stripGeo.dispose()

  scene.add(new THREE.HemisphereLight(0xfff0d8, 0x3a1d0c, .6))
  const sun = new THREE.DirectionalLight(0xffe2b8, 2.4)
  sun.position.set(-260, 420, 900); sun.target.position.set(0, 0, BOARD_Z)
  sun.castShadow = !lite
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -520, right: 520, top: 560, bottom: -560, near: 200, far: 2200 })
  sun.shadow.radius = 6; sun.shadow.bias = -.0015
  scene.add(sun, sun.target)
  const rim = new THREE.DirectionalLight(0xffd2a0, .4); rim.position.set(380, -200, 300); scene.add(rim)

  // Shadows fall on the wooden board (drawn by CSS behind the canvas).
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, H * 4), new THREE.ShadowMaterial({ opacity: .42 }))
  shadowPlane.position.z = BOARD_Z; shadowPlane.receiveShadow = true; scene.add(shadowPlane)

  // Materials.
  const flower = new Image()
  const skins: Skin[] = ['v0', 'v1', 'v2', 'v3', 'gold', 'ice', 'silver', 'bronze']
  const faceMats = new Map<Skin, THREE.MeshPhysicalMaterial>()
  const paintFaces = (img: HTMLImageElement | null) => skins.forEach(skin => {
    const { map, roughnessMap } = recordTextures(skin, img)
    const old = faceMats.get(skin)
    if (old) { old.map?.dispose(); old.roughnessMap?.dispose(); old.map = map; old.roughnessMap = roughnessMap; old.needsUpdate = true; return }
    faceMats.set(skin, new THREE.MeshPhysicalMaterial({ map, roughnessMap, roughness: 1, anisotropy: skin === 'ice' ? 0 : .2, anisotropyMap: anisotropyMap(), metalness: METAL[skin] ? .85 : 0,
      clearcoat: METAL[skin] ? .4 : .08, clearcoatRoughness: .18, specularIntensity: METAL[skin] ? 1 : .12,
      // Black vinyl facing the key strip mirrored it whole and turned white: keep the studio as a sheen, not a mirror.
      envMapIntensity: METAL[skin] ? 1 : .4, transparent: skin === 'ice', opacity: skin === 'ice' ? .92 : 1 }))
  })
  paintFaces(null)
  flower.onload = () => { if (!disposed) paintFaces(flower) }
  flower.src = '/brand/danz-flower.svg'
  const sideMats: Record<'black' | 'gold' | 'ice' | 'silver' | 'bronze', THREE.MeshPhysicalMaterial> = {
    black: new THREE.MeshPhysicalMaterial({ color: 0x0b0b0e, roughness: .28, clearcoat: 1, clearcoatRoughness: .1 }),
    gold: new THREE.MeshPhysicalMaterial({ color: 0xd9a136, roughness: .25, metalness: .9 }),
    ice: new THREE.MeshPhysicalMaterial({ color: 0xbfeeff, roughness: .1, transparent: true, opacity: .9 }),
    silver: new THREE.MeshPhysicalMaterial({ color: METAL.silver!.side, roughness: .22, metalness: .95 }),
    bronze: new THREE.MeshPhysicalMaterial({ color: METAL.bronze!.side, roughness: .3, metalness: .9 }),
  }
  // Software WebGL: plain PBR (no clearcoat or anisotropy layers), much cheaper per pixel.
  if (cheap) [...faceMats.values(), ...Object.values(sideMats)].forEach(m => { m.clearcoat = 0; m.anisotropy = 0 })
  // A snapped record shows its raw core: a warm grey break so the halves read against the dark wood.
  const brokenMat = new THREE.MeshPhysicalMaterial({ color: 0x4a3c32, roughness: .55, clearcoat: cheap ? 0 : .3, clearcoatRoughness: .3 })
  const side = (skin: Skin) => skin === 'gold' || skin === 'ice' || skin === 'silver' || skin === 'bronze' ? sideMats[skin] : sideMats.black
  const discGeo = discShape(), halfGeo = { a: discShape('a'), b: discShape('b') }
  // Armoured records (Destrucción): a steel ring round the edge.
  const shieldGeo = new THREE.TorusGeometry(R + 4, 5, 12, 64)

  // Feedback speaker: a dark cabinet with a red-lit cone.
  const speakerGeo = { box: new THREE.BoxGeometry(92, 104, 44), cone: new THREE.CylinderGeometry(30, 18, 10, 40), dust: new THREE.CylinderGeometry(9, 9, 12, 24), ring: new THREE.TorusGeometry(32, 3.2, 10, 48) }
  const speakerMats = { box: new THREE.MeshStandardMaterial({ color: 0x241514, roughness: .55, metalness: .25 }), cone: new THREE.MeshStandardMaterial({ color: 0x1a1110, roughness: .8 }), dust: new THREE.MeshStandardMaterial({ color: 0xc8963d, roughness: .3, metalness: .8 }), ring: new THREE.MeshStandardMaterial({ color: 0xff3b2f, emissive: 0xff2a1a, emissiveIntensity: 1.6 }) }
  const makeSpeaker = () => {
    const g = new THREE.Group()
    const box = new THREE.Mesh(speakerGeo.box, speakerMats.box); box.castShadow = true
    const cone = new THREE.Mesh(speakerGeo.cone, speakerMats.cone); cone.rotation.x = Math.PI / 2; cone.position.set(0, -8, 22)
    const dust = new THREE.Mesh(speakerGeo.dust, speakerMats.dust); dust.rotation.x = Math.PI / 2; dust.position.set(0, -8, 26)
    const ring = new THREE.Mesh(speakerGeo.ring, speakerMats.ring); ring.position.set(0, -8, 24)
    const tweeter = new THREE.Mesh(speakerGeo.dust, speakerMats.ring); tweeter.rotation.x = Math.PI / 2; tweeter.position.set(0, 34, 22); tweeter.scale.setScalar(.7)
    g.add(box, cone, dust, ring, tweeter)
    return g
  }

  const glowTex = { gold: glowTexture('#ffd76a'), red: glowTexture('#ff3b2f') }
  const glowMats = { gold: new THREE.SpriteMaterial({ map: glowTex.gold, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }), red: new THREE.SpriteMaterial({ map: glowTex.red, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 }) }

  const makeDisc = (skin: Skin) => {
    const g = new THREE.Group()
    const mesh = new THREE.Mesh(discGeo, [faceMats.get(skin)!, side(skin)]); mesh.castShadow = true
    g.add(mesh)
    if (skin === 'gold') { const glow = new THREE.Sprite(glowMats.gold); glow.scale.setScalar(R * 3.4); glow.position.z = -20; g.add(glow) }
    return g
  }
  const skinOf = (layer: number, special?: string): Skin => special === 'gold' ? 'gold' : special === 'freeze' ? 'ice' : (`v${layer % 4}` as Skin)

  const live = new Map<number, { obj: THREE.Group; kind: string }>()
  // Contact shadow: a soft dark blot on the boards under each record, so it reads as floating just above the floor
  // (also on phones where the real shadow map is off).
  const blotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(.5, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })()
  const blotMat = new THREE.MeshBasicMaterial({ map: blotTex, transparent: true, depthWrite: false, opacity: .28 }), blotGeo = new THREE.PlaneGeometry(1, 1)
  const blots: THREE.Mesh[] = []
  const blot = (i: number) => { while (blots.length <= i) { const m = new THREE.Mesh(blotGeo, blotMat); m.renderOrder = -1; scene.add(m); blots.push(m) } return blots[i] }
  // Stage spotlights: warm beams from the top that sway with the beat, from stage 2 on and stronger in the DROP.
  const beamTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d')!
    const v = x.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(255,214,150,.9)'); v.addColorStop(1, 'rgba(255,190,110,0)')
    x.filter = 'blur(7px)'; x.fillStyle = v; x.beginPath(); x.moveTo(26, 0); x.lineTo(38, 0); x.lineTo(56, 256); x.lineTo(8, 256); x.closePath(); x.fill()
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t })()
  const beams = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }))
    m.scale.set(260, 620, 1); m.visible = false; m.userData.x = [140, 320, 500][i]; scene.add(m); return m })
  const halves = new Map<number, THREE.Group>()
  const cuts = new Map<number, Cut>()
  const evicted = new Set<number>()

  // Vinyl shards: little glossy black chips (and label scraps) that spin and fall.
  // Each chip is a curved sliver of the record (a piece of the groove ring with jagged ends), about 3:1.
  const shardShape = new THREE.Shape()
  shardShape.moveTo(Math.cos(-.42), Math.sin(-.42)); shardShape.absarc(0, 0, 1, -.42, .42, false)
  shardShape.lineTo(.8 * Math.cos(.47), .8 * Math.sin(.47)); shardShape.lineTo(.7 * Math.cos(.38), .7 * Math.sin(.38))
  shardShape.absarc(0, 0, .7, .38, -.36, true); shardShape.lineTo(.86 * Math.cos(-.5), .86 * Math.sin(-.5)); shardShape.closePath()
  const shardGeo = new THREE.ExtrudeGeometry(shardShape, { depth: .16, bevelEnabled: false, curveSegments: 6 }); shardGeo.translate(-.85, 0, -.08)
  const shardMat = new THREE.MeshPhysicalMaterial({ roughness: .22, clearcoat: cheap ? 0 : 1, clearcoatRoughness: .08 })
  const shards = new THREE.InstancedMesh(shardGeo, shardMat, MAX_SHARDS)
  shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage); shards.castShadow = !lite; shards.frustumCulled = false
  shards.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SHARDS * 3), 3)
  scene.add(shards)

  // Broken-record debris left on the board, fading slowly.
  const debrisTex = new Map<string, THREE.CanvasTexture>()
  const debrisGeo = new THREE.PlaneGeometry(1, 1)
  const debris = new Map<number, THREE.Mesh>()
  const makeDebris = (cut: Cut) => {
    const key = `${cut.id % 3}|${chipColor(cut.layer, cut.special)}`
    let tex = debrisTex.get(key)
    if (!tex) { tex = debrisTexture(3 + (cut.id % 3) * 14, chipColor(cut.layer, cut.special)); debrisTex.set(key, tex) }
    const mark = new THREE.Mesh(debrisGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
    const p = world(cut.x, cut.y); mark.position.set(p.x * BOARD_SCALE, p.y * BOARD_SCALE, BOARD_Z + 1); mark.rotation.z = hash(cut.id + 5) * Math.PI * 2
    mark.renderOrder = -1
    scene.add(mark)
    return mark
  }

  // Blade glint on every cut: a short warm-white flash along the cut line.
  const streakTex = streakTexture(), streakGeo = new THREE.PlaneGeometry(1, 1)
  const streakMat = new THREE.MeshBasicMaterial({ map: streakTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xfff1d6 })
  const glints = new Map<number, THREE.Mesh>()

  // Dust in the booth light: a few warm motes drifting slowly between board and records (GPU only).
  const MOTES = 70, moteGeo = new THREE.BufferGeometry(), motePos = new Float32Array(MOTES * 3)
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3))
  const moteCol = new Float32Array(MOTES * 3); moteGeo.setAttribute('color', new THREE.BufferAttribute(moteCol, 3))
  const moteMat = new THREE.PointsMaterial({ map: glowTexture('#ffd9a0'), size: 6 * renderer.getPixelRatio(), sizeAttenuation: false, transparent: true, opacity: .8, vertexColors: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const motes = new THREE.Points(moteGeo, moteMat); motes.frustumCulled = false; motes.visible = !lite
  scene.add(motes)

  // Scratch Session dance pad: chunky glossy arrows climbing to four carved receptor plates.
  const arrowShape = new THREE.Shape()
  ;[[0, 40], [36, 4], [16, 4], [16, -38], [-16, -38], [-16, 4], [-36, 4]].forEach(([x, y], i) => i ? arrowShape.lineTo(x, y) : arrowShape.moveTo(x, y))
  arrowShape.closePath()
  const arrowGeo = new THREE.ExtrudeGeometry(arrowShape, { depth: 12, bevelEnabled: true, bevelThickness: 3, bevelSize: 3, bevelSegments: 3 }); arrowGeo.translate(0, 0, -6)
  const arrowMats = new Map<SwipeDirection, THREE.MeshPhysicalMaterial>(SWIPE_DIRECTIONS.map(dir => [dir, new THREE.MeshPhysicalMaterial({ color: ARROW_ENAMEL[dir], roughness: .28, clearcoat: cheap ? 0 : 1, clearcoatRoughness: .1 })]))
  const plateGeo = new THREE.CylinderGeometry(50, 54, 10, 48); plateGeo.rotateX(Math.PI / 2)
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x3a1d0c, roughness: .55, metalness: .1 })
  const rimGeo = new THREE.TorusGeometry(51, 3.5, 10, 56)
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe0ad52, roughness: .28, metalness: .8, emissive: 0x6a3f12, emissiveIntensity: .55 })
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0x1a0c05, roughness: .7 })
  const hotMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb000, emissiveIntensity: .9, roughness: .3 })
  const missMat = new THREE.MeshStandardMaterial({ color: 0xe5342a, emissive: 0xb3121a, emissiveIntensity: .8, roughness: .35 })
  const ARROW_TURN: Record<SwipeDirection, number> = { up: 0, right: -Math.PI / 2, down: Math.PI, left: Math.PI / 2 }
  const receptors = new Map<SwipeDirection, { group: THREE.Group; ghost: THREE.Mesh; rim: THREE.Mesh }>()
  const padGroup = new THREE.Group(); padGroup.visible = false; scene.add(padGroup)

  // End of session: the medal is a big metal record that flies up spinning, then keeps turning like on a deck.
  const MEDAL_SKIN = { ORO: 'gold', PLATA: 'silver', BRONCE: 'bronze' } as const
  const medalTex = { gold: glowTexture('#ffd76a'), silver: glowTexture('#dfe8f2'), bronze: glowTexture('#f0a86a') }
  const medalGlowMat = new THREE.SpriteMaterial({ blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .85 })
  // The medal gets its own face that glows a little in its metal colour: under the dark studio a plain metal face read brown.
  const medalFaces = new Map<Skin, THREE.MeshPhysicalMaterial>()
  const medalFace = (skin: Skin) => { let m = medalFaces.get(skin); if (!m) { const base = faceMats.get(skin)!; m = base.clone(); m.emissive = new THREE.Color(METAL[skin]?.side ?? 0xffffff); m.emissiveMap = base.map; m.emissiveIntensity = 1.3; medalFaces.set(skin, m) } return m }
  const medalGroup = new THREE.Group(); medalGroup.visible = false; scene.add(medalGroup)
  const medalDisc = new THREE.Mesh(discGeo, [faceMats.get('gold')!, sideMats.gold]); medalDisc.castShadow = true
  const medalGlow = new THREE.Sprite(medalGlowMat); medalGlow.scale.setScalar(R * 4.2); medalGlow.position.z = -40
  medalGroup.add(medalGlow, medalDisc)
  // A warm key light just for the medal, so metal reads bright under the result text.
  const medalLight = new THREE.PointLight(0xfff0d8, 5, 0, 0); medalLight.position.set(-140, 260, 420); medalLight.visible = false; scene.add(medalLight)
  let endedAt: number | null = null
  for (const dir of SWIPE_DIRECTIONS) {
    const group = new THREE.Group()
    const plate = new THREE.Mesh(plateGeo, plateMat); plate.receiveShadow = true; plate.castShadow = true
    const rim = new THREE.Mesh(rimGeo, rimMat); rim.position.z = 5
    const ghost = new THREE.Mesh(arrowGeo, ghostMat); ghost.scale.set(.82, .82, .35); ghost.position.z = 6; ghost.rotation.z = ARROW_TURN[dir]
    group.add(plate, rim, ghost); group.position.copy(world(SWIPE_COLUMNS[dir], SWIPE_RECEPTOR_Y, -14))
    padGroup.add(group); receptors.set(dir, { group, ghost, rim })
  }
  const notes: THREE.Mesh[] = []
  const outlineMat = new THREE.MeshStandardMaterial({ color: 0xb07a30, metalness: cheap ? .3 : .75, roughness: .35 })
  // Each note has a dark backing a little larger than itself: a cartoon outline that keeps pastel arrows readable on wood.
  const noteMesh = (i: number) => { while (notes.length <= i) { const m = new THREE.Mesh(arrowGeo, arrowMats.get('up')!); m.castShadow = true; const back = new THREE.Mesh(arrowGeo, outlineMat); back.scale.set(1.2, 1.17, .6); back.position.set(0, -1, -7); m.add(back); padGroup.add(m); notes.push(m) } return notes[i] }

  let disposed = false, frame = 0, skipped = 0
  let latest: { game: GrooveState; calm: boolean; dest?: DestructionView } | null = null
  const destGame: GrooveState = { ...initialGroove(), status: 'playing' }
  let lastLives = 5, hurtAt: number | null = null, missAt: number | null = null, missDir: SwipeDirection = 'up', lastJudgement: string | undefined
  const resize = () => {
    const rect = host.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    renderer.setSize(rect.width, rect.height, false)
    tall = round ? rect.height * W / (rect.width * H) : 1
    camera.aspect = W / (H * tall); camera.fov = 2 * Math.atan(H * tall / 2 / DIST) * 180 / Math.PI; camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize); observer.observe(host); resize()
  const lost = (event: Event) => { event.preventDefault(); if (!disposed) onFailure() }
  el.addEventListener('webglcontextlost', lost)

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color()

  // Automatic quality: if most frames in two seconds of play take over 40 ms (below 25 fps; a 30 fps power-saving
  // cap is left alone), step down: no shadows and fewer chips, then lower resolution twice. Never steps back up
  // in a session, so the picture does not flicker between levels. The current level is in data-quality.
  let quality = lite ? 1 : 0, lastDraw = 0, slowFrames = 0, sampled = 0, windowStart = 0
  el.dataset.quality = String(quality)
  const degrade = () => {
    quality++
    el.dataset.quality = String(quality)
    if (quality === 1) {
      lite = true; renderer.shadowMap.enabled = false; sun.castShadow = false; motes.visible = false
      scene.traverse(o => { if (o instanceof THREE.Mesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true }) })
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 1 ? 1.25 : quality === 2 ? 1 : .8))
    resize()
  }
  const watch = (playing: boolean) => {
    const t = performance.now(), gap = t - lastDraw
    lastDraw = t
    if (!playing || cheap || quality >= 3 || gap > 1000) { slowFrames = sampled = 0; windowStart = t; return }
    sampled++; if (gap > 40) slowFrames++
    if (t - windowStart >= 2000) { if (sampled >= 20 && slowFrames > sampled * .6) degrade(); slowFrames = sampled = 0; windowStart = t }
  }


  function draw() {
    frame = 0
    if (disposed || !latest) return
    const { game, calm, dest } = latest
    // Result screen: everything else steps aside for the medal.
    const ended = game.status === 'over' || game.status === 'complete'
    const medal = ended ? grooveMedal(game) : null
    if (!ended) endedAt = null
    else if (endedAt === null) endedAt = performance.now()
    const now = game.elapsed, idle = performance.now() / 1000
    const seen = new Set<number>()

    // Flying objects.
    const items: { id: number; x: number; y: number; age: number; layer: number; special?: string; kind: string; spin: number; size: number; rot?: number }[] = []
    if (game.mode === 'cut') {
      for (const disc of game.discs) {
        const p = discPosition(disc, game.flightTime)
        items.push({ id: disc.id, x: p.x, y: p.y, age: (game.flightTime - disc.born) / 1000, layer: disc.layer, special: disc.special, kind: disc.kind === 'feedback' ? 'speaker' : skinOf(disc.layer, disc.special), spin: disc.spin, size: disc.size ?? 1 })
      }
      // Destrucción: its own discs, gold, armoured records and red speakers, at the size the game gives them.
      if (dest) for (const t of dest.targets) items.push({ id: t.id, x: t.x, y: t.y, age: dest.elapsed / 1000 + t.id, layer: t.layer, kind: t.kind === 'bomb' ? 'speaker' : t.kind === 'gold' ? 'gold' : t.kind === 'shield' ? `v${t.layer % 4}+shield` : `v${t.layer % 4}`, spin: t.spin, size: t.kind === 'bomb' ? t.radius / 56 : t.radius / (R * 1.12), rot: t.spin })
      if (game.status === 'ready') {
        items.push({ id: -1, x: 160, y: 330, age: idle, layer: 0, kind: 'v0', spin: 1, size: 1.3 }, { id: -2, x: 470, y: 420, age: idle + 2, layer: 1, kind: 'v1', spin: 3, size: 1.5 })
      }
    }
    for (const item of items) {
      seen.add(item.id)
      let entry = live.get(item.id)
      if (entry && entry.kind !== item.kind) { scene.remove(entry.obj); entry = undefined }
      if (!entry) { entry = { obj: item.kind === 'speaker' ? makeSpeaker() : makeDisc(item.kind.split('+')[0] as Skin), kind: item.kind }; if (item.kind.endsWith('+shield')) { const ring = new THREE.Mesh(shieldGeo, sideMats.silver); ring.castShadow = true; entry.obj.add(ring) }; if (item.kind === 'speaker') { const glow = new THREE.Sprite(glowMats.red); glow.scale.setScalar(200); glow.position.z = -30; entry.obj.add(glow) }; scene.add(entry.obj); live.set(item.id, entry) }
      const o = entry.obj
      o.position.copy(world(item.x, item.y, 0))
      o.scale.setScalar(item.size * (item.kind === 'speaker' ? 1 : 1.12))
      const a = calm ? item.age * .4 : item.age, k = item.spin
      if (item.kind === 'speaker') o.rotation.set(.25 * Math.sin(a * 2.1), .5 * Math.sin(a * 1.6 + 1), .18 * Math.sin(a * 3))
      // Records spin flat, facing the player with a slight fixed lean: a wobbling tilt made them read as domes.
      else if (item.rot !== undefined) o.rotation.set(-.1 + .04 * Math.sin(a * 1.7), .04 * Math.cos(a * 1.3), -item.rot * Math.PI / 180)
      else o.rotation.set(-.1 + .04 * Math.sin(a * 1.9 + k), .04 * Math.cos(a * 1.4 + k * 2), -(a * 2.3 + k * .7))
    }
    for (const [id, entry] of live) if (!seen.has(id)) { scene.remove(entry.obj); live.delete(id) }
    for (const entry of live.values()) entry.obj.visible = !ended
    let blots_ = 0
    if (!ended) for (const item of items) {
      if (item.kind === 'speaker') continue
      const b = blot(blots_++), p = world(item.x + 6, item.y + 10, BOARD_Z + 1)
      b.position.set(p.x * BOARD_SCALE, p.y * BOARD_SCALE, p.z); b.scale.set(R * 1.9 * item.size * BOARD_SCALE, R * 1.5 * item.size * BOARD_SCALE, 1); b.visible = true
    }
    for (let i = blots_; i < blots.length; i++) blots[i].visible = false
    const stageNow = game.status === 'ready' ? 1 : grooveStage(game.elapsed), drop = game.status === 'playing' && grooveDrop(game)
    const beamOn = !ended && game.status !== 'ready' && (stageNow >= 2 || drop)
    beams.forEach((m, i) => {
      m.visible = beamOn && (i !== 1 || drop || stageNow === 3)
      if (!m.visible) return
      const beat = calm ? .5 : Math.pow(1 - (game.elapsed % game.beatMs) / game.beatMs, 2)
      const sway = calm ? 0 : Math.sin(game.elapsed / 1400 + i * 2.1) * .22
      const top = world(m.userData.x as number, -40, BOARD_Z + 4)
      m.rotation.z = sway + (i - 1) * -.18; m.scale.y = tall
      m.position.set(top.x * BOARD_SCALE + Math.sin(m.rotation.z) * 310 * tall * BOARD_SCALE, top.y * BOARD_SCALE - Math.cos(m.rotation.z) * 310 * tall * BOARD_SCALE, top.z)
      ;(m.material as THREE.MeshBasicMaterial).opacity = (drop ? .12 : .07) + beat * (drop ? .08 : .04)
    })

    if (game.lives < lastLives && game.status !== 'ready') hurtAt = now
    lastLives = game.lives

    // Dance pad.
    const scratch = game.mode === 'scratch' ? game.scratch : null
    // The markers stay on the floor between phrases (a dance pad never vanishes); they just breathe with the beat.
    padGroup.visible = game.mode === 'scratch' && game.status !== 'ready' && !ended
    notes.forEach(n => { n.visible = false })
    if (!scratch && padGroup.visible) {
      const pulse = calm ? 0 : Math.pow(1 - (game.elapsed % game.beatMs) / game.beatMs, 3)
      for (const [dir, r] of receptors) { r.group.scale.setScalar(1 + pulse * .05); r.ghost.material = ghostMat; r.rim.material = rimMat; r.group.position.copy(world(SWIPE_COLUMNS[dir], SWIPE_RECEPTOR_Y, -14)) }
    }
    if (scratch) {
      const pattern = SCRATCH_PATTERNS[scratch.pattern], step = pattern.steps[scratch.turns]
      const judged = game.elapsed - game.latency
      const left = scratch.firstAt + scratchOffset(game, step.offset) - judged, live = Math.abs(left) <= scratch.window
      const pulse = calm ? 0 : Math.pow(1 - (game.elapsed % game.beatMs) / game.beatMs, 3)
      // A wrong arrow or a lost pulse: the expected plate flashes red and shakes, so the player sees which one it was.
      if (game.judgement !== lastJudgement && game.judgement.startsWith('FLECHA EQUIVOCADA')) { missAt = now; missDir = step.dir }
      if (hurtAt === now) { missAt = now; missDir = step.dir }
      const miss = missAt !== null && now >= missAt && now - missAt < 320 ? 1 - (now - missAt) / 320 : 0
      for (const [dir, r] of receptors) {
        const hot = live && dir === step.dir, wrong = miss > 0 && dir === missDir
        r.group.scale.setScalar(1 + pulse * .07)
        r.ghost.material = wrong ? missMat : hot ? hotMat : ghostMat
        r.rim.material = wrong ? missMat : rimMat
        r.group.position.copy(world(SWIPE_COLUMNS[dir] + (wrong && !calm ? Math.sin(now * .09) * 9 * miss : 0), SWIPE_RECEPTOR_Y, -14))
      }
      lastJudgement = game.judgement
      pattern.steps.forEach((note, i) => {
        if (i < scratch.turns) return
        const t = scratch.firstAt + scratchOffset(game, note.offset) - judged
        const y = SWIPE_RECEPTOR_Y + t * PAD_SPEED
        if (y > 800 || y < SWIPE_RECEPTOR_Y - 70) return
        const m = noteMesh(i), current = i === scratch.turns
        m.visible = true; m.material = arrowMats.get(note.dir)!
        m.position.copy(world(SWIPE_COLUMNS[note.dir], y, 8))
        const wob = calm ? 0 : Math.sin(game.elapsed / 180 + i) * .12
        m.rotation.set(.18 + wob * .5, wob, ARROW_TURN[note.dir])
        m.scale.setScalar(current ? 1.12 : 1)
      })
      // The next phrase is already climbing from the bottom: no silent gap between phrases.
      const nextFirst = scratchNextFirst(game, scratch.firstAt + scratchOffset(game, pattern.steps.at(-1)!.offset))
      SCRATCH_PATTERNS[nextScratchPattern(game, game.elapsed, 1)].steps.forEach((note, i) => {
        const y = SWIPE_RECEPTOR_Y + (nextFirst + scratchOffset(game, note.offset) - judged) * PAD_SPEED
        if (y > 800) return
        const m = noteMesh(pattern.steps.length + i)
        m.visible = true; m.material = arrowMats.get(note.dir)!
        m.position.copy(world(SWIPE_COLUMNS[note.dir], y, 8))
        m.rotation.set(.18, 0, ARROW_TURN[note.dir]); m.scale.setScalar(1)
      })
    }

    // Cut events, remembered past the spark's own lifetime so halves can fall off screen.
    // Scratch hits burst into chips of the arrow's colour (no halves, no debris on the board).
    if (game.mode === 'scratch') for (const spark of game.sparks) if ((spark.label === 'PERFECTO' || spark.label === 'BIEN') && !cuts.has(spark.id) && now - spark.born < CUT_LIFE)
      cuts.set(spark.id, { id: spark.id, x: spark.x, y: spark.y, angle: 0, vx: 0, vy: -200, size: spark.label === 'PERFECTO' ? 1.2 : .8, layer: GROOVE_COLORS.indexOf(spark.color as typeof GROOVE_COLORS[number]), born: spark.born, burst: true, color: spark.color })
    // Destrucción: each broken disc (one debris pair) splits like a cut record along the shot; speakers burst into red chips.
    if (dest) for (const d of dest.debris) if (d.side === 1 && !cuts.has(d.id) && now - d.born < CUT_LIFE)
      cuts.set(d.id, { id: d.id, x: d.x, y: d.y, angle: d.angle, vx: 0, vy: -90, size: d.radius / R, layer: d.layer, special: d.kind === 'gold' ? 'gold' : d.kind === 'bomb' ? 'bomb' : undefined, born: d.born, burst: d.kind === 'bomb' })
    for (const spark of game.sparks) if (spark.layer !== undefined && !cuts.has(spark.id) && now - spark.born < CUT_LIFE)
      cuts.set(spark.id, { id: spark.id, x: spark.x, y: spark.y, angle: spark.angle ?? 0, vx: spark.velocity?.x ?? 0, vy: spark.velocity?.y ?? -90, size: spark.size ?? 1, layer: spark.layer, special: spark.special, born: spark.born })
    for (const [id, cut] of cuts) {
      if (cut.born > now || now - cut.born > (cut.burst ? CUT_LIFE : STAIN_LIFE)) {
        cuts.delete(id); evicted.delete(id)
        const h = halves.get(id); if (h) { scene.remove(h); halves.delete(id) }
        const mark = debris.get(id); if (mark) { scene.remove(mark); (mark.material as THREE.Material).dispose(); debris.delete(id) }
      }
    }
    // Keep at most 12 marks on the board; an evicted cut is remembered so its mark is not rebuilt next frame.
    if (debris.size > 12) for (const id of [...debris.keys()].slice(0, debris.size - 12)) { const mark = debris.get(id)!; scene.remove(mark); (mark.material as THREE.Material).dispose(); debris.delete(id); evicted.add(id) }

    let d = 0
    for (const cut of cuts.values()) {
      // Hit-stop: the struck record holds still for ~45 ms while the glint flashes, then snaps apart.
      // Only the broken pieces wait; the game clock, music and the other records keep running.
      const t = Math.max(0, (now - cut.born) / 1000 - (calm || cut.burst ? 0 : HIT_STOP))
      const skin = skinOf(cut.layer, cut.special)
      // Halves: fly apart across the cut line, tumble about it to show their thickness, then fall.
      let h = halves.get(cut.id)
      if (t < CUT_LIFE / 1000 && !cut.burst) {
        if (!h) {
          h = new THREE.Group()
          for (const half of ['a', 'b'] as const) { const m = new THREE.Mesh(halfGeo[half], [faceMats.get(skin)!, side(skin) === sideMats.black ? brokenMat : side(skin)]); m.castShadow = true; m.name = half; h.add(m) }
          scene.add(h); halves.set(cut.id, h)
        }
        const x = cut.x + cut.vx * .6 * t, y = cut.y + (cut.vy * .4 - 140) * t + GRAVITY * .55 * t * t
        h.position.copy(world(x, y, 0)); h.rotation.set(0, 0, seenAngle(cut.angle)); h.scale.setScalar(cut.size)
        h.children.forEach(m => {
          const sign = m.name === 'a' ? 1 : -1
          // A snap: most of the gap opens in the first ~60 ms, then the halves keep drifting and tumbling.
          const snap = calm ? t * 4 : 1 - Math.exp(-t * 14)
          m.position.set(sign * (30 * t + 10 * snap), sign * (4 + 90 * snap + 150 * t), sign * (24 * t + 12 * snap))
          m.rotation.set(sign * (1.1 * snap + t * 3), sign * (.4 * snap + t * 1.2), sign * (.5 * snap + t * 1.6))
        })
      } else if (h) { scene.remove(h); halves.delete(cut.id) }

      // Debris on the board, fading slowly.
      if (!cut.burst && !evicted.has(cut.id)) {
        let mark = debris.get(cut.id)
        if (!mark) { mark = makeDebris(cut); debris.set(cut.id, mark) }
        const life = t / (STAIN_LIFE / 1000)
        mark.scale.setScalar(R * cut.size * 2.3 * BOARD_SCALE * Math.min(1, .35 + t * 4))
        ;(mark.material as THREE.MeshBasicMaterial).opacity = Math.max(0, .92 * (1 - life * life))
      }

      // Shards burst from the cut line, spin and fall.
      if (t < SHARD_LIFE) {
        const count = lite || calm ? SHARDS / 2 : SHARDS
        const along = -cut.angle * Math.PI / 180
        for (let i = 0; i < count && d < MAX_SHARDS; i++) {
          const seed = cut.id * 31 + i
          // Mostly thrown sideways from the cut line, like a snapped record.
          const side = i % 2 ? 1 : -1, spread = (hash(seed) - .5) * 1.6
          const ang = along + side * Math.PI / 2 + spread, speed = 140 + hash(seed + 1) * 360
          const dx = Math.cos(ang) * speed + cut.vx * .4, dy = -Math.sin(ang) * speed - 120
          const px = cut.x + dx * t, py = cut.y + dy * t + GRAVITY * .5 * t * t
          // Label scraps are paper: flatter, slower spin, a little flutter; vinyl slivers spin fast and catch the light.
          const paper = !cut.burst && i % 3 === 2
          const size = (10 + hash(seed + 2) * 20) * cut.size * Math.min(1, (SHARD_LIFE - t) / .25)
          v.copy(world(px + (paper ? Math.sin(t * 14 + i) * 10 : 0), py, 8 + hash(seed + 3) * 34))
          const spin = paper ? .4 : 1
          e.set(t * (4 + hash(seed + 4) * 10) * spin, t * (3 + hash(seed + 5) * 8) * spin, hash(seed + 6) * 6 + t * 5 * spin); q.setFromEuler(e)
          s.set(size, size * (paper ? 1.3 : 1), paper ? size * .25 : size)
          col.set(cut.burst && cut.color ? cut.color : cut.burst || i % 3 === 2 ? chipColor(cut.layer, cut.special) : cut.special === 'gold' ? '#c48a22' : cut.special === 'freeze' ? '#6fc0db' : '#0b0b0e')
          m4.compose(v, q, s); shards.setMatrixAt(d, m4); shards.setColorAt(d, col); d++
        }
      }
    }
    // Glints: a quick flash along each cut (records only), stretched out over 160 ms.
    for (const [id, g] of glints) if (!cuts.has(id) || now - cuts.get(id)!.born > GLINT_MS) { scene.remove(g); (g.material as THREE.Material).dispose(); glints.delete(id) }
    for (const cut of cuts.values()) {
      const t = now - cut.born
      if (cut.burst || t < 0 || t > GLINT_MS) continue
      let g = glints.get(cut.id)
      if (!g) { g = new THREE.Mesh(streakGeo, streakMat.clone()); g.renderOrder = 5; scene.add(g); glints.set(cut.id, g) }
      const f = t / GLINT_MS
      g.position.copy(world(cut.x, cut.y, 46)); g.rotation.set(0, 0, seenAngle(cut.angle))
      g.scale.set(R * cut.size * (3.6 + f * 2.4), (calm ? 8 : 14) * (1 - f * .6), 1)
      ;(g.material as THREE.MeshBasicMaterial).opacity = (calm ? .5 : 1) * (1 - f)
    }

    // Motes drift on the game clock, so they freeze in pause.
    motes.visible = !lite && !calm && (game.mode === 'cut' || Boolean(medal))
    if (motes.visible) {
      const tt = (game.status === 'ready' || ended ? idle * 1000 : now) / 1000
      for (let i = 0; i < MOTES; i++) {
        const x = (hash(i) * 700 + Math.sin(tt * .3 + i) * 30 + tt * 6 * (hash(i + 9) - .5)) % 700 - 30
        const y = ((hash(i + 3) * 820 - tt * (8 + hash(i + 7) * 14)) % 820 + 820) % 820 - 30
        const p = world(x, y, -60 + hash(i + 5) * 110); motePos[i * 3] = p.x; motePos[i * 3 + 1] = p.y; motePos[i * 3 + 2] = p.z
        // Brightest in the lamp's cone over the middle of the board, twinkling slowly.
        const lit = Math.max(0, 1 - Math.abs(x - 320) / (150 + y * .25)) * (.55 + .45 * Math.sin(tt * 1.3 + i * 2.1))
        moteCol[i * 3] = moteCol[i * 3 + 1] = moteCol[i * 3 + 2] = .08 + lit * .92
      }
      moteGeo.attributes.position.needsUpdate = true; moteGeo.attributes.color.needsUpdate = true
    }

    shards.count = ended ? 0 : d
    halves.forEach(h => { h.visible = !ended }); debris.forEach(m => { m.visible = !ended }); glints.forEach(g => { g.visible = !ended })

    medalGroup.visible = medalLight.visible = Boolean(medal)
    if (medal) {
      const skin = MEDAL_SKIN[medal]
      medalDisc.material = [medalFace(skin), sideMats[skin]]
      medalGlowMat.map = medalTex[skin]; medalGlowMat.needsUpdate = true
      const t = (performance.now() - (endedAt ?? 0)) / 1000
      // Short boards (phone in landscape): the result text takes more of the height, so the medal sits higher and smaller.
      const short = host.clientHeight > 0 && host.clientHeight < 480, my = short ? 175 : 250, ms = short ? 1.55 : 2.2
      if (calm) { medalGroup.position.copy(world(320, my, 60)); medalDisc.rotation.set(.35, -.25, 0); medalGroup.scale.setScalar(ms) }
      else {
        // Fly in from below with a fast spin that settles (ease-out-back), then turn at deck speed with a slow sway.
        const k = Math.min(1, t / .9), ease = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2)
        medalGroup.position.copy(world(320, 820 - (820 - my) * ease, 60))
        medalGroup.scale.setScalar(ms * (.5 + .5 * Math.min(1, k * 1.4)))
        const spin = k < 1 ? (1 - k) * (1 - k) * 14 : 0
        medalDisc.rotation.set(.35 + .12 * Math.sin(t * 1.1), -.25 + .2 * Math.sin(t * .7), -(t * .9 + spin))
      }
      medalGlowMat.opacity = .55 + (calm ? 0 : .3 * Math.sin(performance.now() / 500))
    }
    shards.instanceMatrix.needsUpdate = true
    if (shards.instanceColor) shards.instanceColor.needsUpdate = true

    // A small camera kick on multicuts.
    const kick = game.sparks.find(sp => sp.label.startsWith('MULTICORTE') && now - sp.born < 260)
    // Losing a life: a short sideways jolt (like a dropped record hitting the floor).
    const hurt = hurtAt !== null && now - hurtAt < 300 && now >= hurtAt ? 1 - (now - hurtAt) / 300 : 0
    if (hurt && !calm) camera.position.set(Math.sin(now * .12) * 9 * hurt, 0, DIST)
    else if (kick && !calm) { const f = 1 - (now - kick.born) / 260; camera.position.set(Math.sin(now * .09) * 7 * f, Math.cos(now * .11) * 6 * f, DIST) }
    else camera.position.set(0, 0, DIST)
    camera.lookAt(camera.position.x * .5, camera.position.y * .5, 0)

    watch(game.status === 'playing')
    renderer.render(scene, camera)
    // Idle menu records keep turning on a GPU; with software WebGL the menu stays a still picture.
    if (((game.status === 'ready' && game.mode === 'cut') || medal) && !cheap && !calm) frame = requestAnimationFrame(draw)
  }

  return {
    renderDestruction(view, calm) {
      destGame.elapsed = view.elapsed
      latest = { game: destGame, calm, dest: view }
      if (cheap && ++skipped % 3) return
      if (!frame) frame = requestAnimationFrame(draw)
    },
    render(game, calm) {
      latest = { game, calm }
      // Software WebGL: draw one game frame in three (about 20 fps) so the CPU keeps up with the game itself.
      if (cheap && game.status === 'playing' && ++skipped % 3) return
      if (!frame) frame = requestAnimationFrame(draw)
    },
    dispose() {
      if (disposed) return
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); el.removeEventListener('webglcontextlost', lost)
      scene.traverse(obj => { if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshBasicMaterial) obj.material.dispose() })
      ;[shieldGeo, arrowGeo, plateGeo, rimGeo, discGeo, halfGeo.a, halfGeo.b, debrisGeo, shardGeo, streakGeo, moteGeo, ...Object.values(speakerGeo), shadowPlane.geometry].forEach(g => g.dispose())
      faceMats.forEach(m => { m.map?.dispose(); m.roughnessMap?.dispose(); m.dispose() })
      ;[...Object.values(sideMats), ...Object.values(speakerMats), shardMat, streakMat, moteMat, ...[...glints.values()].map(g => g.material as THREE.Material), ...arrowMats.values(), outlineMat, brokenMat, plateMat, rimMat, ghostMat, hotMat, missMat, medalGlowMat, ...Object.values(glowMats), shadowPlane.material as THREE.Material].forEach(m => m.dispose())
      ;[...debrisTex.values(), glowTex.gold, glowTex.red, ...Object.values(medalTex), streakTex, moteMat.map!].forEach(t => t.dispose()); sharedAniso?.dispose(); sharedAniso = null
      envTarget.dispose(); pmrem.dispose(); renderer.dispose(); el.remove()
    },
  }
}
