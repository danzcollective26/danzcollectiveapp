import * as THREE from 'three'
import { discPosition, GROOVE_COLORS, type GrooveState } from './groove'

/**
 * Vinyl Cut in real 3D (Three.js), drawn under the SVG board that keeps input, HUD, arrows and the blade trail.
 * Everything here is a pure picture of the game state: the rules in groove.ts never read from it.
 * Board coordinates (640×760, y down) map to world units 1:1 on the z = 0 plane.
 */
const W = 640, H = 760, FOV = 30
const DIST = H / 2 / Math.tan(FOV * Math.PI / 360)
const BOARD_Z = -80
const BOARD_SCALE = (DIST - BOARD_Z) / DIST
const R = 56, THICK = 4.2
const CUT_LIFE = 1500, STAIN_LIFE = 4500, DROPS = 24, MAX_DROPS = 360
const GRAVITY = 900

const world = (x: number, y: number, z = 0) => new THREE.Vector3(x - W / 2, H / 2 - y, z)
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
const juice = (layer: number, special?: string) => special === 'gold' ? '#f5b82a' : special === 'freeze' ? '#bff4ff' : GROOVE_COLORS[layer] ?? GROOVE_COLORS[0]

type Cut = { id: number; x: number; y: number; angle: number; vx: number; vy: number; size: number; layer: number; special?: string; born: number }
type Skin = 'v0' | 'v1' | 'v2' | 'v3' | 'gold' | 'ice'

function canvas(size: number) { const c = document.createElement('canvas'); c.width = c.height = size; return c }

/** Record face: fine grooves, two track gaps, a coloured label with the DANZ flower. Plus a roughness map (grooves glossy, label paper). */
function recordTextures(skin: Skin, flower: HTMLImageElement | null) {
  const S = 512, c = canvas(S), g = c.getContext('2d')!, rough = canvas(S), r = rough.getContext('2d')!
  const gold = skin === 'gold', ice = skin === 'ice'
  const base = gold ? '#6b4a12' : ice ? '#4fa6c4' : '#060607'
  const label = gold ? '#ffd76a' : ice ? '#eafcff' : GROOVE_COLORS[Number(skin.slice(1))]
  g.fillStyle = base; g.fillRect(0, 0, S, S)
  r.fillStyle = '#3a3a3a'; r.fillRect(0, 0, S, S)
  const cx = S / 2
  for (let ring = S * .49; ring > S * .175; ring -= 1.6) {
    const gap = Math.abs(ring - S * .38) < 3 || Math.abs(ring - S * .29) < 3
    g.strokeStyle = gap ? (gold ? '#3d2806' : ice ? '#7fc0d4' : '#050506') : (gold ? `rgba(255,220,140,${.08 + hash(ring) * .12})` : ice ? `rgba(255,255,255,${.06 + hash(ring) * .1})` : `rgba(150,150,170,${.05 + hash(ring) * .09})`)
    g.lineWidth = gap ? 5 : .8
    g.beginPath(); g.arc(cx, cx, ring, 0, Math.PI * 2); g.stroke()
    r.strokeStyle = gap ? '#1a1a1a' : `rgb(0,${70 + hash(ring + 9) * 60},0)`; r.lineWidth = gap ? 5 : .8
    r.beginPath(); r.arc(cx, cx, ring, 0, Math.PI * 2); r.stroke()
  }
  // Outer lip slightly raised and smooth.
  g.strokeStyle = gold ? '#a77a26' : ice ? '#c7f1fb' : '#1c1c22'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cx, S * .49, 0, Math.PI * 2); g.stroke()
  // Label.
  const lr = S * .17
  const grad = g.createRadialGradient(cx - lr * .3, cx - lr * .4, lr * .1, cx, cx, lr)
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(.18, label); grad.addColorStop(1, label)
  g.fillStyle = grad; g.beginPath(); g.arc(cx, cx, lr, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cx, lr - 6, 0, Math.PI * 2); g.stroke()
  if (flower) { g.globalAlpha = .9; g.drawImage(flower, cx - lr * .62, cx - lr * .62, lr * 1.24, lr * 1.24); g.globalAlpha = 1 }
  g.fillStyle = '#1a0d06'; g.font = `900 ${Math.round(S * .03)}px Arial, sans-serif`; g.textAlign = 'center'
  g.fillText('DANZ', cx, cx - lr * .68); g.fillText(gold ? 'GOLD' : ice ? 'ICE' : `CUT 0${Number(skin.slice(1)) + 1}`, cx, cx + lr * .8)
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

/** A white paint splat (blob, streaks and droplets) tinted per material. */
function splatTexture(seed: number) {
  const S = 256, c = canvas(S), g = c.getContext('2d')!, cx = S / 2
  g.fillStyle = '#fff'
  g.beginPath()
  for (let i = 0; i <= 28; i++) {
    const a = i / 28 * Math.PI * 2, rr = S * (.2 + hash(seed + i) * .07)
    const x = cx + Math.cos(a) * rr, y = cx + Math.sin(a) * rr
    i ? g.lineTo(x, y) : g.moveTo(x, y)
  }
  g.fill()
  for (let i = 0; i < 11; i++) {
    const a = hash(seed * 3 + i) * Math.PI * 2, len = S * (.2 + hash(seed + i * 7) * .24), w = 5 + hash(seed + i * 5) * 9
    g.save(); g.translate(cx, cx); g.rotate(a)
    g.beginPath(); g.moveTo(S * .15, -w); g.quadraticCurveTo(S * .15 + len * .6, -w * .4, S * .15 + len, 0); g.quadraticCurveTo(S * .15 + len * .6, w * .4, S * .15, w); g.fill()
    g.beginPath(); g.arc(S * .15 + len + 6 + hash(i + seed) * 10, 0, 2 + hash(seed - i) * 5, 0, Math.PI * 2); g.fill()
    g.restore()
  }
  for (let i = 0; i < 14; i++) {
    const a = hash(seed * 11 + i) * Math.PI * 2, d = S * (.25 + hash(seed * 13 + i) * .2)
    g.beginPath(); g.arc(cx + Math.cos(a) * d, cx + Math.sin(a) * d, 1.5 + hash(seed + i * 17) * 4, 0, Math.PI * 2); g.fill()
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

function discShape(half?: 'a' | 'b') {
  const s = new THREE.Shape()
  if (!half) s.absarc(0, 0, R, 0, Math.PI * 2, false)
  else { const from = half === 'a' ? 0 : Math.PI; s.moveTo(Math.cos(from) * R, Math.sin(from) * R); s.absarc(0, 0, R, from, from + Math.PI, false); s.closePath() }
  const geo = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: true, bevelThickness: 1, bevelSize: 1.1, bevelSegments: 2, curveSegments: half ? 40 : 72 })
  geo.translate(0, 0, -THICK / 2)
  return geo
}

export type GrooveScene = { render: (game: GrooveState, calm: boolean) => void; dispose: () => void }

export function createGrooveScene(host: HTMLElement, lite: boolean, onFailure: () => void): GrooveScene | null {
  let renderer: THREE.WebGLRenderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch { return null }
  // Without a GPU (software WebGL), keep the 3D but drop shadows and resolution so the game stays fluid.
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Software WebGL (no GPU) is too slow for this scene: keep the SVG sprites unless forced with ?groove3d=1 for checks.
  if (software && !new URLSearchParams(location.search).has('groove3d')) { renderer.dispose(); return null }
  if (software) lite = true
  renderer.setPixelRatio(software ? .75 : Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 2))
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
  strip(0x9fd4ff, 1.2, 3, -6, 5, 8, 1.2)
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
  const rim = new THREE.DirectionalLight(0xa8d8ff, .9); rim.position.set(380, -200, 300); scene.add(rim)

  // Shadows fall on the wooden board (drawn by CSS behind the canvas).
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, H * 2), new THREE.ShadowMaterial({ opacity: .42 }))
  shadowPlane.position.z = BOARD_Z; shadowPlane.receiveShadow = true; scene.add(shadowPlane)

  // Materials.
  const flower = new Image()
  const skins: Skin[] = ['v0', 'v1', 'v2', 'v3', 'gold', 'ice']
  const faceMats = new Map<Skin, THREE.MeshPhysicalMaterial>()
  const paintFaces = (img: HTMLImageElement | null) => skins.forEach(skin => {
    const { map, roughnessMap } = recordTextures(skin, img)
    const old = faceMats.get(skin)
    if (old) { old.map?.dispose(); old.roughnessMap?.dispose(); old.map = map; old.roughnessMap = roughnessMap; old.needsUpdate = true; return }
    faceMats.set(skin, new THREE.MeshPhysicalMaterial({ map, roughnessMap, roughness: 1, anisotropy: skin === 'ice' ? 0 : .5, anisotropyMap: anisotropyMap(), metalness: skin === 'gold' ? .85 : 0,
      clearcoat: skin === 'gold' ? .4 : .75, clearcoatRoughness: .18, transparent: skin === 'ice', opacity: skin === 'ice' ? .92 : 1 }))
  })
  paintFaces(null)
  flower.onload = () => { if (!disposed) paintFaces(flower) }
  flower.src = '/brand/danz-flower.svg'
  const sideMats: Record<'black' | 'gold' | 'ice', THREE.MeshPhysicalMaterial> = {
    black: new THREE.MeshPhysicalMaterial({ color: 0x0b0b0e, roughness: .28, clearcoat: 1, clearcoatRoughness: .1 }),
    gold: new THREE.MeshPhysicalMaterial({ color: 0xd9a136, roughness: .25, metalness: .9 }),
    ice: new THREE.MeshPhysicalMaterial({ color: 0xbfeeff, roughness: .1, transparent: true, opacity: .9 }),
  }
  // Software WebGL: plain PBR (no clearcoat or anisotropy layers), much cheaper per pixel.
  if (software) [...faceMats.values(), ...Object.values(sideMats)].forEach(m => { m.clearcoat = 0; m.anisotropy = 0 })
  const side = (skin: Skin) => skin === 'gold' ? sideMats.gold : skin === 'ice' ? sideMats.ice : sideMats.black
  const discGeo = discShape(), halfGeo = { a: discShape('a'), b: discShape('b') }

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
  const halves = new Map<number, THREE.Group>()
  const cuts = new Map<number, Cut>()

  // Juice: instanced glossy droplets.
  const dropMat = new THREE.MeshPhysicalMaterial({ roughness: .12, clearcoat: 1, clearcoatRoughness: .05, transmission: 0 })
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), dropMat, MAX_DROPS)
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage); drops.castShadow = !lite; drops.frustumCulled = false
  drops.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DROPS * 3), 3)
  scene.add(drops)

  // Splashes at the cut and stains left on the board.
  const splatTex = [splatTexture(3), splatTexture(17), splatTexture(41)]
  const splatGeo = new THREE.PlaneGeometry(1, 1)
  const splashes = new Map<number, { splash: THREE.Mesh; stain: THREE.Mesh }>()
  const makeSplat = (cut: Cut) => {
    const color = new THREE.Color(juice(cut.layer, cut.special))
    const tex = splatTex[cut.id % splatTex.length]
    const splash = new THREE.Mesh(splatGeo, new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, depthWrite: false }))
    const stain = new THREE.Mesh(splatGeo, new THREE.MeshBasicMaterial({ map: tex, color: color.clone().multiplyScalar(.82), transparent: true, depthWrite: false }))
    splash.position.copy(world(cut.x, cut.y, 6)); splash.rotation.z = hash(cut.id) * Math.PI * 2
    const p = world(cut.x, cut.y); stain.position.set(p.x * BOARD_SCALE, p.y * BOARD_SCALE, BOARD_Z + 1); stain.rotation.z = hash(cut.id + 5) * Math.PI * 2
    stain.renderOrder = -1
    scene.add(splash, stain)
    return { splash, stain }
  }

  let disposed = false, frame = 0, skipped = 0
  let latest: { game: GrooveState; calm: boolean } | null = null
  const resize = () => {
    const rect = host.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    renderer.setSize(rect.width, rect.height, false)
  }
  const observer = new ResizeObserver(resize); observer.observe(host); resize()
  const lost = (event: Event) => { event.preventDefault(); if (!disposed) onFailure() }
  el.addEventListener('webglcontextlost', lost)

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color()

  function draw() {
    frame = 0
    if (disposed || !latest) return
    const { game, calm } = latest
    const now = game.elapsed, idle = performance.now() / 1000
    const seen = new Set<number>()

    // Flying objects.
    const items: { id: number; x: number; y: number; age: number; layer: number; special?: string; kind: string; spin: number; size: number }[] = []
    if (game.mode === 'cut') {
      for (const disc of game.discs) {
        const p = discPosition(disc, game.flightTime)
        items.push({ id: disc.id, x: p.x, y: p.y, age: (game.flightTime - disc.born) / 1000, layer: disc.layer, special: disc.special, kind: disc.kind === 'feedback' ? 'speaker' : skinOf(disc.layer, disc.special), spin: disc.spin, size: disc.size ?? 1 })
      }
      if (game.status === 'ready') {
        items.push({ id: -1, x: 160, y: 330, age: idle, layer: 0, kind: 'v0', spin: 1, size: 1.3 }, { id: -2, x: 470, y: 420, age: idle + 2, layer: 1, kind: 'v1', spin: 3, size: 1.5 })
      }
    }
    for (const item of items) {
      seen.add(item.id)
      let entry = live.get(item.id)
      if (entry && entry.kind !== item.kind) { scene.remove(entry.obj); entry = undefined }
      if (!entry) { entry = { obj: item.kind === 'speaker' ? makeSpeaker() : makeDisc(item.kind as Skin), kind: item.kind }; if (item.kind === 'speaker') { const glow = new THREE.Sprite(glowMats.red); glow.scale.setScalar(200); glow.position.z = -30; entry.obj.add(glow) }; scene.add(entry.obj); live.set(item.id, entry) }
      const o = entry.obj
      o.position.copy(world(item.x, item.y, 0))
      o.scale.setScalar(item.size * (item.kind === 'speaker' ? 1 : 1.12))
      const a = calm ? item.age * .4 : item.age, k = item.spin
      if (item.kind === 'speaker') o.rotation.set(.25 * Math.sin(a * 2.1), .5 * Math.sin(a * 1.6 + 1), .18 * Math.sin(a * 3))
      // Records tumble like thrown fruit: always readable, never edge-on.
      else o.rotation.set(.42 * Math.sin(a * 1.9 + k), .38 * Math.cos(a * 1.4 + k * 2), -(a * 2.3 + k * .7))
    }
    for (const [id, entry] of live) if (!seen.has(id)) { scene.remove(entry.obj); live.delete(id) }

    // Cut events, remembered past the spark's own lifetime so halves can fall off screen.
    for (const spark of game.sparks) if (spark.layer !== undefined && !cuts.has(spark.id) && now - spark.born < CUT_LIFE)
      cuts.set(spark.id, { id: spark.id, x: spark.x, y: spark.y, angle: spark.angle ?? 0, vx: spark.velocity?.x ?? 0, vy: spark.velocity?.y ?? -90, size: spark.size ?? 1, layer: spark.layer, special: spark.special, born: spark.born })
    for (const [id, cut] of cuts) {
      if (cut.born > now || now - cut.born > STAIN_LIFE || game.mode !== 'cut') {
        cuts.delete(id)
        const h = halves.get(id); if (h) { scene.remove(h); halves.delete(id) }
        const sp = splashes.get(id); if (sp) { scene.remove(sp.splash, sp.stain); (sp.splash.material as THREE.Material).dispose(); (sp.stain.material as THREE.Material).dispose(); splashes.delete(id) }
      }
    }
    if (splashes.size > 12) for (const id of [...splashes.keys()].slice(0, splashes.size - 12)) { const sp = splashes.get(id)!; scene.remove(sp.splash, sp.stain); (sp.splash.material as THREE.Material).dispose(); (sp.stain.material as THREE.Material).dispose(); splashes.delete(id) }

    let d = 0
    for (const cut of cuts.values()) {
      const t = (now - cut.born) / 1000
      const skin = skinOf(cut.layer, cut.special)
      // Halves: fly apart across the cut line, tumble about it to show their thickness, then fall.
      let h = halves.get(cut.id)
      if (t < CUT_LIFE / 1000) {
        if (!h) {
          h = new THREE.Group()
          for (const half of ['a', 'b'] as const) { const m = new THREE.Mesh(halfGeo[half], [faceMats.get(skin)!, side(skin)]); m.castShadow = true; m.name = half; h.add(m) }
          scene.add(h); halves.set(cut.id, h)
        }
        const x = cut.x + cut.vx * .6 * t, y = cut.y + (cut.vy * .4 - 140) * t + GRAVITY * .55 * t * t
        h.position.copy(world(x, y, 0)); h.rotation.set(0, 0, -cut.angle * Math.PI / 180); h.scale.setScalar(cut.size)
        h.children.forEach(m => {
          const sign = m.name === 'a' ? 1 : -1
          m.position.set(sign * 30 * t, sign * (4 + t * 210), sign * 24 * t)
          m.rotation.set(sign * t * 3.4, sign * t * 1.2, sign * t * 1.6)
        })
      } else if (h) { scene.remove(h); halves.delete(cut.id) }

      // Splash on impact, stain that slowly fades on the board.
      let sp = splashes.get(cut.id)
      if (!sp) { sp = makeSplat(cut); splashes.set(cut.id, sp) }
      const burst = Math.min(1, t / .12)
      sp.splash.scale.setScalar(R * cut.size * (1.4 + burst * 2.2))
      ;(sp.splash.material as THREE.MeshBasicMaterial).opacity = Math.max(0, .95 * (1 - t / .45))
      sp.splash.visible = t < .45
      const life = t / (STAIN_LIFE / 1000)
      sp.stain.scale.setScalar(R * cut.size * 2.5 * BOARD_SCALE * Math.min(1, .5 + t * 6))
      ;(sp.stain.material as THREE.MeshBasicMaterial).opacity = Math.max(0, .78 * (1 - life * life))

      // Droplets with gravity.
      if (t < 1.1) {
        col.set(juice(cut.layer, cut.special))
        const count = lite || calm ? DROPS / 2 : DROPS
        for (let i = 0; i < count && d < MAX_DROPS; i++) {
          const seed = cut.id * 31 + i
          const ang = hash(seed) * Math.PI * 2, speed = 120 + hash(seed + 1) * 460
          const dx = Math.cos(ang) * speed + cut.vx * .4, dy = Math.sin(ang) * speed - 160
          const px = cut.x + dx * t, py = cut.y + dy * t + GRAVITY * .5 * t * t
          const r = (3.5 + hash(seed + 2) * 7.5) * Math.max(0, 1 - t / 1.1) * cut.size
          v.copy(world(px, py, 10 + hash(seed + 3) * 30))
          const stretch = 1 + Math.min(2, Math.hypot(dx, dy + GRAVITY * t) / 320)
          e.set(0, 0, Math.atan2(-(dy + GRAVITY * t), dx)); q.setFromEuler(e)
          s.set(r * stretch, r, r)
          m4.compose(v, q, s); drops.setMatrixAt(d, m4); drops.setColorAt(d, col); d++
        }
      }
    }
    drops.count = d
    drops.instanceMatrix.needsUpdate = true
    if (drops.instanceColor) drops.instanceColor.needsUpdate = true

    // A small camera kick on multicuts.
    const kick = game.sparks.find(sp => sp.label.startsWith('MULTICORTE') && now - sp.born < 260)
    if (kick && !calm) { const f = 1 - (now - kick.born) / 260; camera.position.set(Math.sin(now * .09) * 7 * f, Math.cos(now * .11) * 6 * f, DIST) }
    else camera.position.set(0, 0, DIST)
    camera.lookAt(camera.position.x * .5, camera.position.y * .5, 0)

    renderer.render(scene, camera)
    // Idle menu records keep turning on a GPU; with software WebGL the menu stays a still picture.
    if (game.status === 'ready' && game.mode === 'cut' && !software && !calm) frame = requestAnimationFrame(draw)
  }

  return {
    render(game, calm) {
      latest = { game, calm }
      // Software WebGL: draw one game frame in three (about 20 fps) so the CPU keeps up with the game itself.
      if (software && game.status === 'playing' && ++skipped % 3) return
      if (!frame) frame = requestAnimationFrame(draw)
    },
    dispose() {
      if (disposed) return
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); el.removeEventListener('webglcontextlost', lost)
      scene.traverse(obj => { if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshBasicMaterial) obj.material.dispose() })
      ;[discGeo, halfGeo.a, halfGeo.b, splatGeo, drops.geometry, ...Object.values(speakerGeo), shadowPlane.geometry].forEach(g => g.dispose())
      faceMats.forEach(m => { m.map?.dispose(); m.roughnessMap?.dispose(); m.dispose() })
      ;[...Object.values(sideMats), ...Object.values(speakerMats), dropMat, ...Object.values(glowMats), shadowPlane.material as THREE.Material].forEach(m => m.dispose())
      ;[...splatTex, glowTex.gold, glowTex.red].forEach(t => t.dispose()); sharedAniso?.dispose(); sharedAniso = null
      envTarget.dispose(); pmrem.dispose(); renderer.dispose(); el.remove()
    },
  }
}
