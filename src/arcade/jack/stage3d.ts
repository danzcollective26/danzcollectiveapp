import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Direction, Point } from '../../snake'
import { GATE_WARN, moveMs, type Device, type Fuga, type Fx, type ItemKind, type Robot, type Tech } from './engine'
import { ROOMS, type DeviceKind, type Place } from './rooms'
import { BPM } from './audio'
import { CABLES, JACKS, type Cable, type Jack } from './skins'

/**
 * LA FUGA in 3D: a dark stage in the style of the approved cover (blue cases, magenta rim, cream
 * sticker outlines). It only draws the state of engine.ts; the rules never read anything from here.
 * One cell is one unit; x goes right and z comes towards the camera.
 */
export const DEVICE_COLOR: Record<DeviceKind, string> = { subs: '#ff2fb0', caja: '#ffd23f', sinte: '#39e6a0', platos: '#2fd0ff', luces: '#a779ff' }
export const ITEM_COLOR: Record<ItemKind, string> = { cereza: '#ff3b5c', cinta: '#c9d2dc', birra: '#ffb62e', iman: '#ff5d73' }
const CREAM = 0xfff8e6, INK = 0x0b0716, LIME = 0xd9ff3d
const YAW: Record<Direction, number> = { right: 0, up: Math.PI / 2, left: Math.PI, down: -Math.PI / 2 }
const SOCKET_YAW: Record<Direction, number> = { down: 0, right: Math.PI / 2, up: Math.PI, left: -Math.PI / 2 }
const SIDES = 8, SPARKS = 320

/** Classic, Maze and daily drawn on this same stage: the 19 × 19 rules of src/snake.ts, seen in 3D. */
export type BoardView = {
  /** Changes when the walls or the theme do. */ key: string; stepMs: number
  /** Cells the drawn head still has to travel to reach the real one. */ lag: number
  /** Cells the tail has just left, newest first. */ trail: Point[]
  /** 0–1: how awake the dance floor is. */ energy: number
}
export type View = Fuga & { board?: BoardView }
export type Insets = { top: number; bottom: number; left: number; right: number }
export type Stage = {
  resize: (width: number, height: number, insets: Insets) => void
  render: (game: View, now: number, dt: number, moving: boolean, /** Where the music is, in beats. Without sound the lights keep their own time. */ beats?: number | null) => void
  effect: (fx: Fx, game: Fuga) => void
  project: (p: Point, height?: number) => { x: number; y: number }
  dispose: () => void
}

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, smooth = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  if (!smooth) { t.magFilter = THREE.NearestFilter }
  return t
}

const WALL_HEIGHT: Record<Place, number> = { prueba: .72, barra: .62, backstage: .72, pista: .5, terraza: .42, vip: .4, almacen: .5, cierre: .6 }
const NIGHT: Record<Place, number> = { prueba: 0x07040f, barra: 0x14060a, backstage: 0x040b12, pista: 0x10031a, terraza: 0x0b1f4a, vip: 0x16040c, almacen: 0x0e0b05, cierre: 0x07040f }

export function createStage(host: HTMLElement, options: { faces: readonly string[]; flower: string; reduced: boolean; skin?: { jack: Jack; cable: Cable }; onLost: () => void; /** Longest cable to draw, in cells. */ cells?: number }): Stage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }) } catch { return null }
  const skin = options.skin ?? { jack: JACKS[0], cable: CABLES[0] }
  const { reduced, cells = 60 } = options, long = cells > 60, RINGS = long ? cells * 3 : 150
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Without a GPU keep the game fluid. ?jack3d=full forces the full look for reference screenshots.
  let lite = software && new URLSearchParams(location.search).get('jack3d') !== 'full'
  let ratio = lite ? .6 : Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(ratio)
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFShadowMap
  const el = renderer.domElement; el.className = 'fuga-canvas'; el.setAttribute('aria-hidden', 'true'); host.prepend(el)
  const lost = (e: Event) => { e.preventDefault(); options.onLost() }
  el.addEventListener('webglcontextlost', lost)

  const trash: { dispose: () => void }[] = []
  const keep = <T extends { dispose: () => void }>(o: T): T => { trash.push(o); return o }
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x07040f)
  const camera = new THREE.PerspectiveCamera(17, 1, 1, 320)
  const hemi = new THREE.HemisphereLight(0xdfe4ff, 0x4a2a6a, 1.9), sun = new THREE.DirectionalLight(0xfff1dd, 2.3)
  sun.position.set(-6, 16, 7); sun.castShadow = !lite; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 2, far: 40 })
  const glow = new THREE.PointLight(0xeaffb0, 9, 7, 1.6)
  scene.add(hemi, sun, sun.target, glow)

  // --- Shared materials -------------------------------------------------
  const steps = keep(new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat)); steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true
  const toonCache = new Map<string, THREE.MeshToonMaterial>()
  const toon = (color: number | string, emissive: number | string = 0, power = 1) => {
    const key = `${color}|${emissive}|${power}`; let m = toonCache.get(key)
    if (!m) { m = keep(new THREE.MeshToonMaterial({ color, gradientMap: steps, emissive, emissiveIntensity: power })); toonCache.set(key, m) }
    return m
  }
  /** Inverted hull: the cream "sticker" edge every character has on the cover. */
  const hulls = new Map<string, THREE.MeshBasicMaterial>()
  const hull = (color: number, width: number) => {
    const key = `${color}|${width}`; let m = hulls.get(key)
    if (!m) {
      m = keep(new THREE.MeshBasicMaterial({ color, side: THREE.BackSide }))
      m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${width.toFixed(3)};`) }
      m.customProgramCacheKey = () => key; hulls.set(key, m)
    }
    return m
  }
  const additive = (color: THREE.ColorRepresentation, opacity: number, map?: THREE.Texture) => keep(new THREE.MeshBasicMaterial({ color, opacity, map: map ?? null, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))
  const geo = {
    box: keep(new RoundedBoxGeometry(1, 1, 1, 2, .08)), ball: keep(new THREE.SphereGeometry(1, 16, 12)), rod: keep(new THREE.CylinderGeometry(1, 1, 1, 18)),
    cone: keep(new THREE.CylinderGeometry(.12, 1, 1, 18)), plane: keep(new THREE.PlaneGeometry(1, 1)), ring: keep(new THREE.RingGeometry(.42, .5, 32)), torus: keep(new THREE.TorusGeometry(1, .16, 8, 22)), arc: keep(new THREE.TorusGeometry(1, .34, 10, 18, Math.PI)),
  }
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], sx: number, sy: number, sz: number, x = 0, y = 0, z = 0, parent?: THREE.Object3D, shadow = true) => {
    const o = new THREE.Mesh(g, m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = shadow; parent?.add(o); return o
  }
  /** A part with its outline; width is in world units whatever the part's scale. */
  const solid = (g: THREE.BufferGeometry, color: number | string, size: [number, number, number], at: [number, number, number], parent: THREE.Object3D, edge = .055, ink = CREAM) => {
    const o = mesh(g, toon(color), ...size, ...at, parent)
    if (edge) mesh(g, hull(ink, .001), size[0] + edge * 2, size[1] + edge * 2, size[2] + edge * 2, ...at, parent, false)
    return o
  }
  const loader = new THREE.TextureLoader()
  const image = (url: string) => { const t = keep(loader.load(url)); t.colorSpace = THREE.SRGBColorSpace; return t }
  const soft = keep(paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ffffff70'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) }))

  // --- Room (rebuilt on every change of room or orientation) ------------
  let room = new THREE.Group(), roomKey = '', roomTrash: { dispose: () => void }[] = [], w = 13, h = 21
  const own = <T extends { dispose: () => void }>(o: T): T => { roomTrash.push(o); return o }
  const X = (x: number) => x - w / 2 + .5, Z = (y: number) => y - h / 2 + .5
  type DeviceView = { group: THREE.Group; label: THREE.Sprite; labelKey: string; arrow: THREE.Mesh; ring: THREE.Mesh; lights: THREE.MeshToonMaterial[]; spin: THREE.Object3D[]; pump: THREE.Object3D[]; beams: THREE.Object3D[]; halo: THREE.Mesh; litAt: number; body: THREE.MeshToonMaterial }
  let devices: DeviceView[] = [], tiles: THREE.InstancedMesh | null = null, frame: THREE.MeshBasicMaterial | null = null, doors: THREE.Mesh[] = [], ambience: ((now: number, beat: number, share: number) => void)[] = []
  const tileColor = new THREE.Color(), baseColor = new THREE.Color(), ledColor = new THREE.Color(), deviceColors: THREE.Color[] = []

  function deviceView(d: Device): DeviceView {
    const color = DEVICE_COLOR[d.kind], group = new THREE.Group(); group.position.set(X(d.x) + (d.w - 1) / 2, 0, Z(d.y) + (d.h - 1) / 2); room.add(group)
    const inner = new THREE.Group(); inner.rotation.y = SOCKET_YAW[d.facing]; group.add(inner)
    const across = Math.max(d.w, d.h), deep = Math.min(d.w, d.h) // canonical: socket towards +z
    const body = own(new THREE.MeshToonMaterial({ color: 0x4d4478, gradientMap: steps }))
    const lights: THREE.MeshToonMaterial[] = [], spin: THREE.Object3D[] = [], pump: THREE.Object3D[] = [], beams: THREE.Object3D[] = []
    const lamp = (c: string) => { const m = own(new THREE.MeshToonMaterial({ color: 0x55506e, gradientMap: steps, emissive: c, emissiveIntensity: 0 })); lights.push(m); return m }
    const back = deep - 1.02, midZ = -.5
    mesh(geo.box, body, across - .1, .78, back + .1, 0, .39, midZ, inner); mesh(geo.box, hull(INK, .001), across + .02, .9, back + .22, 0, .39, midZ, inner, false)
    for (const side of [-1, 1]) { mesh(geo.box, body, 1, .6, .95, side * (across / 2 - .55), .3, .46, inner); mesh(geo.box, hull(INK, .001), 1.12, .72, 1.07, side * (across / 2 - .55), .3, .46, inner, false) }
    mesh(geo.box, toon(0x15101f), 1, .2, .95, 0, .1, .45, inner)
    const top = .8
    if (d.kind === 'subs') for (const x of [-.72, .72]) {
      mesh(geo.rod, toon(0x0e0a16), .56, .1, .56, x, top, midZ, inner); mesh(geo.rod, lamp(color), .47, .12, .47, x, top + .01, midZ, inner, false)
      const cone = mesh(geo.rod, toon(0x241d33), .37, .16, .37, x, top + .02, midZ, inner); pump.push(cone); mesh(geo.ball, toon(0xe9e2d2), .15, .1, .15, 0, .55, 0, cone).scale.set(.42, .8, .42)
    } else if (d.kind === 'caja') for (let i = 0; i < 8; i++) mesh(geo.box, lamp(i % 3 === 0 ? '#ff5d73' : i % 3 === 1 ? color : '#ff9b2f'), .5, .14, .34, -.99 + (i % 4) * .66, top + .03, midZ - .22 + Math.floor(i / 4) * .46, inner)
    else if (d.kind === 'sinte') {
      for (let i = 0; i < 9; i++) mesh(geo.box, i % 2 ? lamp(color) : toon(0xf4efe2), .26, .12, .5, -1.14 + i * .285, top + .02, midZ + .2, inner)
      for (let i = 0; i < 5; i++) mesh(geo.rod, lamp(color), .09, .16, .09, -1 + i * .5, top + .06, midZ - .3, inner)
    } else if (d.kind === 'platos') {
      for (const x of [-.86, .86]) { const plate = new THREE.Group(); plate.position.set(x, top + .06, midZ); inner.add(plate); mesh(geo.rod, toon(0x0d0a14), .45, .1, .45, 0, 0, 0, plate); mesh(geo.rod, lamp(color), .17, .12, .17, 0, .01, 0, plate, false); mesh(geo.box, toon(0xf4efe2), .3, .02, .05, .27, .055, 0, plate, false); spin.push(plate) }
      for (let i = 0; i < 3; i++) mesh(geo.box, lamp('#ff5d73'), .08, .12, .36, -.18 + i * .18, top + .04, midZ, inner)
    } else {
      mesh(geo.rod, toon(0x9b94b5), .06, 2.4, .06, 0, 1.25, midZ, inner).rotation.z = Math.PI / 2
      for (const x of [-1.1, 1.1]) mesh(geo.rod, toon(0x9b94b5), .06, .6, .06, x, 1, midZ, inner)
      for (const [i, x] of [-.8, 0, .8].entries()) {
        const head = new THREE.Group(); head.position.set(x, 1.25, midZ); inner.add(head); solid(geo.rod, 0x2b2440, [.2, .36, .2], [0, 0, 0], head, .04, INK)
        mesh(geo.ball, lamp([color, '#2fd0ff', '#ff2fb0'][i]), .17, .1, .17, 0, .2, 0, head, false)
        const beam = mesh(keepBeam(), own(new THREE.MeshBasicMaterial({ color: [color, '#2fd0ff', '#ff2fb0'][i], transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })), 1, 7, 1, 0, 3.6, 0, head, false); beam.userData.i = i; beams.push(head)
      }
    }
    // Socket: a gold ring in a dark notch, and an arrow on the floor in front of it.
    const ring = mesh(geo.torus, own(new THREE.MeshToonMaterial({ color: 0xffc93a, gradientMap: steps, emissive: color, emissiveIntensity: .3 })), .27, .27, .27, 0, .34, .62, inner, false); ring.rotation.x = -.5
    mesh(geo.ball, toon(0x05030a), .2, .2, .12, 0, .33, .58, inner, false)
    const arrow = mesh(arrowGeo, own(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, depthWrite: false })), 1, 1, 1, X(d.mouth.x), .05, Z(d.mouth.y), room, false)
    arrow.rotation.set(-Math.PI / 2, 0, SOCKET_YAW[d.facing]); arrow.renderOrder = 2
    const halo = mesh(geo.plane, own(additiveOwn(color)), 7, 7, 1, group.position.x, .06, group.position.z, room, false); halo.rotation.x = -Math.PI / 2; halo.renderOrder = 1
    const label = new THREE.Sprite(own(new THREE.SpriteMaterial({ transparent: true, depthTest: false }))); label.scale.set(2.1, .7, 1); label.position.set(0, 1.75, 0); label.renderOrder = 20; group.add(label)
    return { group, label, labelKey: '', arrow, ring, lights, spin, pump, beams, halo, litAt: -1, body }
  }
  const additiveOwn = (color: string) => new THREE.MeshBasicMaterial({ color, map: soft, opacity: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const beamGeo = keep(new THREE.CylinderGeometry(.75, .12, 1, 14, 1, true)); const keepBeam = () => beamGeo
  const arrowShape = new THREE.Shape(); arrowShape.moveTo(0, .4); arrowShape.lineTo(.36, 0); arrowShape.lineTo(.14, 0); arrowShape.lineTo(.14, -.36); arrowShape.lineTo(-.14, -.36); arrowShape.lineTo(-.14, 0); arrowShape.lineTo(-.36, 0)
  const arrowGeo = keep(new THREE.ShapeGeometry(arrowShape))

  // Around the board: LED wall and speaker stacks at the back, the crowd in front.
  const crowdTex = keep(paint(512, 128, c => {
    for (let i = 0; i < 13; i++) {
      const x = 20 + i * 39 + hash(i) * 12, y = 62 + hash(i + 9) * 20, r = 14 + hash(i + 4) * 3; c.fillStyle = '#fff'; c.strokeStyle = '#fff'; c.lineWidth = 9; c.lineCap = 'round'
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - 23, y + 13, 46, 90, 18); c.fill()
      if (hash(i + 20) > .35) { c.beginPath(); c.moveTo(x - 19, y + 26); c.lineTo(x - 25 + hash(i) * 8, y - 40); c.stroke() } if (hash(i + 40) > .55) { c.beginPath(); c.moveTo(x + 19, y + 26); c.lineTo(x + 22, y - 44); c.stroke() }
    }
  }))
  const screenCanvas = document.createElement('canvas'); screenCanvas.width = 256; screenCanvas.height = 48
  const screenTex = keep(new THREE.CanvasTexture(screenCanvas)); screenTex.colorSpace = THREE.SRGBColorSpace
  let crowd: THREE.Mesh[] = [], stacks: THREE.Object3D[] = [], screenAt = 0
  function surroundings(rim: string) {
    crowd = []; stacks = []
    const back = -h / 2 - 1.5, front = h / 2 + 1.5
    mesh(geo.box, toon(0x120a26), w + .4, 2.5, .3, 0, 1.1, back - .2, room, false); mesh(geo.plane, own(new THREE.MeshBasicMaterial({ map: screenTex })), w - 3.4, 2, 1, 0, 1.2, back, room, false)
    for (const side of [-1, 1]) for (const y of [.75, 2.05]) {
      const box = new THREE.Group(); box.position.set(side * (w / 2 - .6), y, back + .1); room.add(box); mesh(geo.box, toon(0x2b2440), 1.4, 1.25, .9, 0, 0, 0, box, false)
      const cone = mesh(geo.rod, toon(rim), .5, .1, .5, 0, 0, .46, box, false); cone.rotation.x = Math.PI / 2; mesh(geo.rod, toon(0x0d0a14), .4, .14, .4, 0, 0, .47, box, false).rotation.x = Math.PI / 2; stacks.push(cone)
    }
    for (let row = 0; row < 3; row++) {
      const map = own(crowdTex.clone()); map.wrapS = THREE.RepeatWrapping; map.repeat.x = (w + 6) / 19; map.offset.x = row * .31; map.needsUpdate = true
      const m = own(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, color: new THREE.Color(rim).multiplyScalar(.13 - row * .035).add(new THREE.Color(0x0d0620)) }))
      const o = mesh(geo.plane, m, w + 6, 4.4, 1, 0, .3, front + .9 + row * 1.2, room, false); o.rotation.x = -.9; o.renderOrder = 4 + row; crowd.push(o)
    }
  }
  function drawScreen(now: number, beat: number, share: number, dark: boolean) {
    if (now - screenAt < .06 && now >= screenAt) return
    screenAt = now; const c = screenCanvas.getContext('2d')!; c.fillStyle = '#0b0716'; c.fillRect(0, 0, 256, 48)
    if (!dark) for (let i = 0; i < 32; i++) { const v = (.12 + share * .8) * (.35 + .65 * Math.abs(Math.sin(i * 1.7 + (reduced ? 0 : now * 3.1)) * Math.cos(i * .6 - (reduced ? 0 : now * 2.3)))) * (.7 + beat * .3), n = Math.round(v * 9); c.fillStyle = deviceColors.length ? `#${deviceColors[i % deviceColors.length].getHexString()}` : '#fff'; for (let k = 0; k < n; k++) c.fillRect(i * 8 + 1, 43 - k * 5, 6, 3) }
    screenTex.needsUpdate = true
  }

  function drawLabel(v: DeviceView, d: Device) {
    const key = `${d.charge}/${d.need}`; if (v.labelKey === key) return
    v.labelKey = key; const m = v.label.material; m.map?.dispose()
    m.map = paint(256, 86, g => {
      const n = d.need, gap = Math.min(44, 220 / n), start = 128 - gap * (n - 1) / 2
      g.fillStyle = '#0b0716ea'; g.beginPath(); g.roundRect(128 - gap * n / 2 - 12, 10, gap * n + 24, 66, 33); g.fill(); g.lineWidth = 5; g.strokeStyle = DEVICE_COLOR[d.kind]; g.stroke()
      for (let i = 0; i < n; i++) { g.beginPath(); g.arc(start + i * gap, 43, gap * .33, 0, 7); g.fillStyle = i < d.charge ? '#d9ff3d' : '#3b3355'; g.fill() }
    }); m.needsUpdate = true
  }

  /** Many equal pieces in one draw. */
  const many = (g: THREE.BufferGeometry, color: number, list: readonly (readonly [number, number, number, number, number, number, number?])[], glowing = 0) => {
    if (!list.length) return null
    const o = own(new THREE.InstancedMesh(g, own(new THREE.MeshToonMaterial({ color, gradientMap: steps, emissive: color, emissiveIntensity: glowing })), list.length)), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
    list.forEach(([x, y, z, sx, sy, sz, turn = 0], i) => { m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, turn), new THREE.Vector3(sx, sy, sz)); o.setMatrixAt(i, m) })
    o.castShadow = !glowing; room.add(o); return o
  }
  let neon: THREE.Mesh | null = null
  /** The sign stands above the board: on a short screen it would end up under the score. */
  const neonFits = () => { if (!neon) return; const top = new THREE.Vector3(0, neon.position.y + .8, neon.position.z).project(camera); neon.visible = (1 - top.y) / 2 * H > insets.top }
  const sign = (text: string, color: string, wide: number, at: [number, number, number]) => {
    const t = own(paint(512, 128, c => { c.font = "400 92px 'Jack Anton',Impact,sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = color; c.shadowBlur = 26; c.lineWidth = 5; c.strokeStyle = color; c.strokeText(text, 256, 68, 480); c.fillStyle = '#fff'; c.fillText(text, 256, 68, 480) }))
    const o = mesh(geo.plane, own(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })), wide, wide / 4, 1, ...at, room, false); o.rotation.x = -.35; o.renderOrder = 6; neon = o; return o
  }
  /** Every room is somewhere else: what stands on the cases and what there is around the board. */
  function place(g: View) {
    const where = ROOMS[g.room].place, back = -h / 2 - 1.2, y = g.board ? .46 : WALL_HEIGHT[where], walls = g.board ? [] : g.walls, wide = Array.from({ length: w + 1 }, (_, i) => i - w / 2)
    neon = null; (scene.background as THREE.Color).setHex(NIGHT[where])
    const spots = walls.map((p, i) => ({ x: X(p.x), z: Z(p.y), a: hash(i + 1), b: hash(i + 77), i }))
    if (where === 'prueba') { many(geo.rod, 0x9b94b5, spots.filter(s => s.a > .5).map(s => [s.x, y + .42, s.z, .035, .84, .035])); many(geo.ball, 0x2b2440, spots.filter(s => s.a > .5).map(s => [s.x, y + .88, s.z, .13, .16, .13])) }
    else if (where === 'barra') {
      many(geo.box, 0xc98a4b, spots.map(s => [s.x, y + .05, s.z, 1, .12, 1]))
      many(geo.rod, 0xffb62e, spots.map(s => [s.x - .2, y + .24, s.z + .12, .13, .28, .13])); many(geo.rod, 0xfffaf0, spots.map(s => [s.x - .2, y + .4, s.z + .12, .14, .08, .14]))
      many(geo.rod, 0x2fae5a, spots.filter(s => s.a > .35).map(s => [s.x + .22, y + .32, s.z - .15, .1, .45, .1])); many(geo.rod, 0x2fae5a, spots.filter(s => s.a > .35).map(s => [s.x + .22, y + .64, s.z - .15, .045, .22, .045]))
      for (const [k, color] of [0xff5d73, 0x39e6a0, 0xffd23f].entries()) many(geo.rod, color, wide.filter((_, i) => i % 3 === k).map(x => [x + .25, 2.7, back, .14, .62, .14]), .35)
      sign('BARRA', '#ff7a2f', 5, [0, 3.7, back])
    } else if (where === 'backstage') {
      many(geo.torus, 0xff5a1f, spots.filter(s => s.a > .45).map(s => [s.x, y + .1, s.z, .26, .26, .26, s.b * 6])); many(geo.box, 0xc9d2dc, spots.flatMap(s => [-.44, .44].map(d => [s.x + d, y - .05, s.z, .1, .16, 1] as const)))
      sign('SALIDA', '#3dffb0', 4.4, [0, 3.2, back])
    } else if (where === 'pista') {
      many(geo.rod, 0xf5f0ff, spots.map(s => [s.x, y + .04, s.z, .36, .1, .36]), .7)
      const ball = new THREE.Group(); ball.position.set(0, 3.5, back + .4); room.add(ball); mesh(geo.ball, own(new THREE.MeshToonMaterial({ color: 0xe8ecff, gradientMap: steps })), .85, .85, .85, 0, 0, 0, ball, false)
      const bits = many(geo.box, 0x8fb4ff, Array.from({ length: 60 }, (_, i) => { const a = i * 2.4, v = Math.acos(1 - 2 * (i + .5) / 60); return [Math.cos(a) * Math.sin(v) * .84, Math.cos(v) * .84, Math.sin(a) * Math.sin(v) * .84, .16, .16, .16, -a] as const }), .5); if (bits) ball.add(bits)
      const dots = Array.from({ length: 12 }, (_, i) => { const o = mesh(geo.plane, own(additiveOwn(['#ff2fb0', '#2fd0ff', '#fff'][i % 3])), 1.2, 1.2, 1, 0, .07, 0, room, false); o.rotation.x = -Math.PI / 2; (o.material as THREE.MeshBasicMaterial).opacity = .34; return o })
      ambience.push(now => { const t = reduced ? 1 : now * .35; ball.rotation.y = t * 2; dots.forEach((o, i) => o.position.set(Math.cos(t + i * 1.9) * (w * .12 + i % 4 * w * .1), .07, Math.sin(t + i * 1.9) * (h * .12 + i % 5 * h * .08))) })
    } else if (where === 'terraza') {
      many(geo.box, 0x8a4b2a, spots.map(s => [s.x, y, s.z, .96, .2, .96])); many(geo.ball, 0x3fc26a, spots.map(s => [s.x - .16, y + .32, s.z, .32, .36, .32])); many(geo.ball, 0x7ff08a, spots.map(s => [s.x + .22, y + .26, s.z + .14, .22, .26, .22])); many(geo.ball, 0xff5fb8, spots.filter(s => s.a > .55).map(s => [s.x - .1, y + .66, s.z + .1, .1, .1, .1]), .3)
      const moon = mesh(geo.ball, own(new THREE.MeshBasicMaterial({ color: 0xfff4cf })), 1.1, 1.1, .2, w / 2 - 2.2, 4.1, back - 1.5, room, false); mesh(geo.plane, own(additiveOwn('#fff4cf')), 6, 6, 1, moon.position.x, moon.position.y, back - 1.8, room, false).renderOrder = 0
      many(geo.ball, 0xffffff, Array.from({ length: 26 }, (_, i) => [(hash(i + 5) - .5) * (w + 8), 3 + hash(i + 60) * 5, back - 3, .05, .05, .05]), 1)
      const bulbs = many(geo.ball, 0xffd98a, [...wide.map((x, i) => [x, 2.9 - Math.abs(Math.sin(i * .8)) * .5, back + .2, .13, .16, .13] as const), ...Array.from({ length: h }, (_, i) => [-w / 2 - .7, 1.1 - Math.abs(Math.sin(i * .8)) * .35, -h / 2 + i, .12, .14, .12] as const), ...Array.from({ length: h }, (_, i) => [w / 2 + .7, 1.1 - Math.abs(Math.sin(i * .8)) * .35, -h / 2 + i, .12, .14, .12] as const)], 1)
      if (bulbs) ambience.push((_, beat, share) => { (bulbs.material as THREE.MeshToonMaterial).emissiveIntensity = .6 + share * beat * .8 })
    } else if (where === 'vip') {
      many(geo.box, 0xd8213f, spots.map(s => [s.x, y, s.z, 1, .34, 1])); many(geo.box, 0x8d0f26, spots.map(s => [s.x, y + .24, s.z - .36, 1, .5, .26])); many(geo.box, 0xffcf4a, spots.filter(s => s.a > .6).map(s => [s.x, y + .3, s.z + .08, .4, .26, .16, .5]))
      many(geo.box, 0x7a0f24, wide.map(x => [x, 1.6, back - .1, .55, 3.4, .3])); many(geo.box, 0xa51632, wide.map(x => [x + .5, 1.6, back - .2, .55, 3.4, .3])); sign('V I P', '#ffcf4a', 4.4, [0, 3.5, back + .2])
    } else if (where === 'almacen') {
      const box = spots.map(s => [s.x, y + .3, s.z, .82, .6, .82, (s.a - .5) * .5] as const); many(geo.box, 0xc99355, box); many(geo.box, 0xf0d9a8, box.map(([x, v, z, , , , t]) => [x, v + .3, z, .2, .03, .84, t])); many(geo.box, 0xa8743b, spots.filter(s => s.b > .5).map(s => [s.x + .05, y + .8, s.z, .55, .42, .55, s.a]))
      for (const v of [.9, 2, 3.1]) mesh(geo.box, toon(0x8a5a12), w + .6, .1, .6, 0, v, back, room, false); many(geo.box, 0xb98549, wide.flatMap((x, i) => [1.3, 2.4, 3.5].map((v, k) => [x + .4, v + hash(i * 3 + k) * .1, back, .5 + hash(i + k * 9) * .35, .66, .5] as const)))
    } else {
      many(geo.rod, 0xb9793c, spots.map(s => [s.x, y + .2, s.z, .34, .08, .34])); many(geo.rod, 0x9b94b5, spots.flatMap(s => [0, 2.1, 4.2].map(a => [s.x + Math.cos(a) * .22, y + .5, s.z + Math.sin(a) * .22, .035, .56, .035] as const)))
      sign('CERRAMOS', '#d9ff3d', 6.4, [0, 3.4, back])
    }
  }
  /** Doors, cases on wheels, conveyor and wet floor. */
  let gates: { o: THREE.Group; warn: THREE.Mesh; up: number }[][] = [], carts: THREE.Group[] = [], beltTex: THREE.Texture | null = null
  const stripes = keep(paint(64, 64, c => { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#0b0716'; for (let i = -64; i < 64; i += 32) { c.beginPath(); c.moveTo(i, 64); c.lineTo(i + 64, 0); c.lineTo(i + 80, 0); c.lineTo(i + 16, 64); c.fill() } }))
  const gateMat = keep(new THREE.MeshToonMaterial({ map: stripes, gradientMap: steps })), gateFloor = keep(new THREE.MeshBasicMaterial({ map: stripes, transparent: true, opacity: .2, depthWrite: false }))
  const wetMat = keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .8, map: keep(paint(64, 64, c => { c.fillStyle = '#58d0ff88'; c.beginPath(); c.roundRect(3, 3, 58, 58, 16); c.fill(); c.fillStyle = '#ffffffcc'; c.fillRect(12, 14, 20, 4); c.fillRect(34, 40, 16, 4); c.fillRect(18, 26, 8, 3) })) }))
  const wets = Array.from({ length: 24 }, () => { const o = mesh(geo.plane, wetMat, .96, .96, 1, 0, .052, 0, scene, false); o.rotation.x = -Math.PI / 2; o.renderOrder = 1; o.visible = false; return o })
  function house(g: View) {
    gates = g.gates.map(q => q.cells.map(p => {
      const o = new THREE.Group(); o.position.set(X(p.x), -.9, Z(p.y)); room.add(o); mesh(geo.box, gateMat, .96, .8, .96, 0, .4, 0, o); mesh(geo.box, hull(INK, .001), 1.04, .88, 1.04, 0, .4, 0, o, false)
      const warn = mesh(geo.plane, own(gateFloor.clone()), .96, .96, 1, X(p.x), .05, Z(p.y), room, false); warn.rotation.x = -Math.PI / 2; warn.renderOrder = 2; return { o, warn, up: 0 }
    }))
    carts = g.carts.map(() => { const o = new THREE.Group(); room.add(o); solid(geo.box, 0xd8213f, [.94, .34, .94], [0, .36, 0], o, .05); solid(geo.box, 0x8d0f26, [.94, .44, .24], [0, .66, -.33], o, 0); for (const x of [-.3, .3]) for (const z of [-.3, .3]) mesh(geo.ball, toon(0x0d0a14), .12, .12, .12, x, .12, z, o, false); mesh(geo.box, toon(0xffcf4a), .4, .24, .14, 0, .66, -.12, o); return o })
    beltTex = null
    if (g.belts.length) {
      beltTex = own(paint(64, 64, c => { c.fillStyle = '#2a2416'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#ffd23f'; c.lineWidth = 9; c.beginPath(); c.moveTo(20, 10); c.lineTo(44, 32); c.lineTo(20, 54); c.stroke() })); beltTex.wrapS = THREE.RepeatWrapping
      const mat = own(new THREE.MeshBasicMaterial({ map: beltTex }))
      for (const b of g.belts) { const o = mesh(geo.plane, mat, 1, .92, 1, X(b.x), .03, Z(b.y), room, false); o.rotation.set(-Math.PI / 2, 0, YAW[b.dir]) }
    }
  }

  function buildRoom(g: View) {
    scene.remove(room); for (const v of devices) v.label.material.map?.dispose(); roomTrash.forEach(o => o.dispose()); roomTrash = []
    room = new THREE.Group(); scene.add(room); w = g.w; h = g.h; doors = []; ambience = []
    const theme = ROOMS[g.room].theme
    baseColor.set(theme.floor); ledColor.set(theme.led); deviceColors.length = 0; for (const d of g.devices) deviceColors.push(new THREE.Color(DEVICE_COLOR[d.kind])); if (g.board) deviceColors.push(new THREE.Color(theme.led), new THREE.Color(theme.edge))
    mesh(geo.plane, own(new THREE.MeshLambertMaterial({ color: new THREE.Color(theme.floor).multiplyScalar(.5) })), w + .4, h + .4, 1, 0, -.02, 0, room, false).rotation.x = -Math.PI / 2
    tiles = own(new THREE.InstancedMesh(own(new THREE.PlaneGeometry(.94, .94).rotateX(-Math.PI / 2)), own(new THREE.MeshLambertMaterial()), w * h)); tiles.receiveShadow = true
    const m = new THREE.Matrix4(); for (let i = 0; i < w * h; i++) { m.makeTranslation(X(i % w), 0, Z(Math.floor(i / w))); tiles.setMatrixAt(i, m); tiles.setColorAt(i, baseColor) } room.add(tiles)
    // Flight cases: pixel bevel on top and a hot rim at the foot, like the blocks on the cover.
    const wall = new THREE.Color(theme.wall), css = (c: THREE.Color, k: number, white = 0) => `#${c.clone().multiplyScalar(k).lerp(new THREE.Color('#fff'), white).getHexString()}`
    const topTex = own(paint(32, 32, c => { c.fillStyle = css(wall, 1); c.fillRect(0, 0, 32, 32); c.fillStyle = css(wall, 1, .45); c.fillRect(0, 0, 32, 4); c.fillRect(0, 0, 4, 32); c.fillStyle = css(wall, .45); c.fillRect(0, 28, 32, 4); c.fillRect(28, 0, 4, 32); c.fillStyle = css(wall, .8); c.fillRect(9, 9, 14, 14); c.fillStyle = css(wall, 1, .25); c.fillRect(9, 9, 14, 3) }, false))
    const sideTex = own(paint(16, 32, c => { c.fillStyle = css(wall, .55); c.fillRect(0, 0, 16, 32); c.fillStyle = css(wall, .38); c.fillRect(0, 0, 1, 32); c.fillRect(15, 0, 1, 32); c.fillStyle = theme.edge; c.fillRect(0, 26, 16, 6) }, false))
    const topMat = own(new THREE.MeshLambertMaterial({ map: topTex })), sideMat = own(new THREE.MeshLambertMaterial({ map: sideTex, emissive: 0xffffff, emissiveMap: sideTex, emissiveIntensity: .35 }))
    if (g.walls.length) {
      // Lower cases on the 19 × 19 boards: their corridors are one cell wide and must stay in sight.
      const tall = g.board ? .46 : WALL_HEIGHT[ROOMS[g.room].place], cases = own(new THREE.InstancedMesh(own(new THREE.BoxGeometry(.98, tall, .98)), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat], g.walls.length)); cases.castShadow = cases.receiveShadow = true
      g.walls.forEach((p, i) => { m.makeTranslation(X(p.x), tall / 2, Z(p.y)); cases.setMatrixAt(i, m) }); room.add(cases)
    }
    frame = own(new THREE.MeshBasicMaterial({ color: theme.edge }))
    for (const [sx, sz, x, z] of [[w + .9, .26, 0, -h / 2 - .32], [w + .9, .26, 0, h / 2 + .32], [.26, h + .9, -w / 2 - .32, 0], [.26, h + .9, w / 2 + .32, 0]]) {
      mesh(geo.box, frame, sx, .42, sz, x, .16, z, room, false); mesh(geo.box, toon(0x1a1030), sx + .5, .2, sz + .5, x, .02, z, room, false)
    }
    for (let i = 0; i < (g.board ? 0 : 4); i++) { const d = mesh(geo.ring, own(new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0, depthWrite: false })), 1.7, 1.7, 1, 0, .07, 0, room, false); d.rotation.x = -Math.PI / 2; d.renderOrder = 3; doors.push(d) }
    surroundings(theme.edge); place(g); house(g)
    devices = g.devices.map(deviceView)
    head.snap = true; if (!g.board) crewViews.clear(); fit()
  }

  // --- The cable ---------------------------------------------------------
  function tube(material: THREE.Material) {
    const g = keep(new THREE.BufferGeometry()), count = RINGS * SIDES
    const attribute = (n: number) => { const a = new THREE.BufferAttribute(new Float32Array(count * n), n); a.setUsage(THREE.DynamicDrawUsage); return a }
    g.setAttribute('position', attribute(3)); g.setAttribute('normal', attribute(3)); g.setAttribute('uv', attribute(2))
    const index: number[] = []; for (let r = 0; r < RINGS - 1; r++) for (let s = 0; s < SIDES; s++) { const a = r * SIDES + s, b = r * SIDES + (s + 1) % SIDES; index.push(a, a + SIDES, b, b, a + SIDES, b + SIDES) }
    g.setIndex(index); const o = new THREE.Mesh(g, material); o.frustumCulled = false; scene.add(o); return o
  }
  const jacketTex = keep(paint(64, 32, g => { g.fillStyle = skin.cable.jacket[0]; g.fillRect(0, 0, 64, 32); g.fillStyle = skin.cable.jacket[1]; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 8, j * 8, 6, 5) })); jacketTex.wrapS = jacketTex.wrapT = THREE.RepeatWrapping
  const pulseTex = keep(paint(128, 4, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 4); const r = g.createLinearGradient(0, 0, 60, 0); r.addColorStop(0, '#000'); r.addColorStop(.7, '#fff'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 60, 4) })); pulseTex.wrapS = pulseTex.wrapT = THREE.RepeatWrapping
  const cableMat = keep(new THREE.MeshToonMaterial({ map: jacketTex, gradientMap: steps, emissive: LIME, emissiveMap: pulseTex, emissiveIntensity: .5 })), cable = tube(cableMat); cable.castShadow = true
  const cableEdge = keep(new THREE.MeshBasicMaterial({ color: CREAM, side: THREE.BackSide })), edge = tube(cableEdge)
  const path: THREE.Vector3[] = Array.from({ length: cells + 4 }, () => new THREE.Vector3()); let pathCount = 0
  const at = (s: number, out: THREE.Vector3) => {
    const i = Math.max(0, Math.min(pathCount - 2, Math.floor(s))), t = Math.max(-.2, Math.min(1, s - i)), b = path[i], c = path[i + 1]
    const ax = i > 0 ? path[i - 1].x : 2 * b.x - c.x, az = i > 0 ? path[i - 1].z : 2 * b.z - c.z, dx = i + 2 < pathCount ? path[i + 2].x : 2 * c.x - b.x, dz = i + 2 < pathCount ? path[i + 2].z : 2 * c.z - b.z
    const cr = (p0: number, p1: number, p2: number, p3: number) => .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t)
    return out.set(cr(ax, b.x, c.x, dx), 0, cr(az, b.z, c.z, dz))
  }
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), tangent = new THREE.Vector3(), lastTangent = new THREE.Vector3(0, 0, 1)
  function layCable(from: number, to: number, travelled: number, now: number, overload: boolean) {
    const bodies = [cable, edge].map(o => o.geometry.attributes), length = Math.max(.05, to - from)
    const rings = long ? Math.min(RINGS, Math.max(24, Math.ceil(length * 6))) : RINGS; if (long) for (const o of [cable, edge]) o.geometry.setDrawRange(0, (rings - 1) * SIDES * 6)
    for (let r = 0; r < rings; r++) {
      const s = from + length * r / (rings - 1); at(s, p0); at(Math.min(to + .1, s + .06), p1); tangent.subVectors(p1, p0); if (tangent.lengthSq() < 1e-6) tangent.copy(lastTangent); else lastTangent.copy(tangent.normalize())
      const nx = -tangent.z, nz = tangent.x, wave = overload ? Math.sin(s * 9 - now * 30) * .05 : 0
      const swell = 1 + .16 * Math.max(0, Math.sin(s * 1.6 - now * 7)) ** 6
      for (let k = 0; k < SIDES; k++) {
        const a = k / SIDES * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), j = r * SIDES + k
        bodies.forEach((b, which) => {
          const radius = which ? .315 : .235 * swell
          b.position.setXYZ(j, p0.x + nx * (c * radius + wave), .27 + sn * radius, p0.z + nz * (c * radius + wave)); b.normal.setXYZ(j, nx * c, sn, nz * c)
          b.uv.setXY(j, (s + travelled) * .5, k / SIDES * 2)
        })
      }
    }
    plug.position.set(p0.x, 0, p0.z); plug.rotation.y = -Math.atan2(lastTangent.z, lastTangent.x)
    for (const b of bodies) b.position.needsUpdate = b.normal.needsUpdate = b.uv.needsUpdate = true
  }

  // --- The jack: gold tip, black barrel with the flower, eyes, tongue and trainers ----
  const jack = new THREE.Group(); scene.add(jack)
  const barrel = solid(geo.rod, skin.jack.barrel, [.37, .8, .37], [-.2, .42, 0], jack, .06); barrel.rotation.z = Math.PI / 2; jack.children.at(-1)!.rotation.z = Math.PI / 2
  for (const x of [-.52, .12]) { const band = mesh(geo.rod, toon(0x5a5180), .385, .07, .385, x, .42, 0, jack); band.rotation.z = Math.PI / 2 }
  const flower = mesh(geo.plane, keep(new THREE.MeshBasicMaterial({ map: image(options.flower), transparent: true, depthWrite: false })), .52, .52, 1, -.3, .81, 0, jack, false); flower.rotation.set(-Math.PI / 2, 0, -Math.PI / 2)
  const gold = skin.jack.tip
  const nose = (r: number, l: number, x: number, c: number, g: THREE.BufferGeometry = geo.rod) => { const o = solid(g, c, [r, l, r], [x, .42, 0], jack, .055); o.rotation.z = -Math.PI / 2; jack.children.at(-1)!.rotation.z = -Math.PI / 2; return o }
  nose(.27, .2, .3, gold); nose(.25, .07, .43, INK); nose(.25, .16, .54, gold); nose(.24, .07, .65, INK); nose(.24, .4, .87, gold, geo.cone)
  const eyes = [-1, 1].map(side => {
    const eye = new THREE.Group(); eye.position.set(.2, .84, side * .2); jack.add(eye); solid(geo.ball, 0xffffff, [.2, .23, .19], [0, 0, 0], eye, .035, INK)
    mesh(geo.ball, toon(INK), .1, .12, .1, .13, .06, 0, eye, false); mesh(geo.ball, toon(0xffffff), .035, .035, .035, .2, .13, -.03, eye, false); return eye
  })
  const tongue = mesh(geo.ball, toon(0xff3d55), .16, .05, .11, .4, .14, .2, jack, false)
  const feet = [-1, 1].map(side => { const f = new THREE.Group(); f.position.set(-.15, .12, side * .5); jack.add(f); solid(geo.box, 0xe3222e, [.42, .2, .22], [.04, 0, 0], f, .04); mesh(geo.box, toon(0xffffff), .46, .08, .24, .05, -.09, 0, f, false); return f })
  const aura = mesh(geo.plane, additive(LIME, .5, soft), 3.4, 3.4, 1, 0, .04, 0, scene, false); aura.rotation.x = -Math.PI / 2; aura.renderOrder = 1
  const bubble = mesh(geo.ball, additive(0xd9e6ff, .22), .95, .8, .95, 0, .45, 0, jack, false)
  const head = { x: 0, z: 0, yaw: Math.PI / 2, hop: 0, snap: true, length: 2, travelled: 0, fromX: 0, fromZ: 0 }

  // The other end of the cable, the one he pulls from.
  const plug = new THREE.Group(); scene.add(plug)
  for (const [radius, length, x, color] of [[.29, .42, .12, 0x3a3357], [.15, .3, .46, gold]] as const) { solid(geo.rod, color, [radius, length, radius], [x, .27, 0], plug, .05).rotation.z = Math.PI / 2; plug.children.at(-1)!.rotation.z = Math.PI / 2 }

  // --- People: the crew photos, on the floor and riding the cable ---------
  const sheets = options.faces.map(image)
  const faceMats = new Map<string, THREE.SpriteMaterial>()
  const faceMat = (face: number, expression: number) => {
    const n = ((face % sheets.length) + sheets.length) % sheets.length, key = `${n}:${expression}`; let m = faceMats.get(key)
    // Three expressions side by side: show one third of the sheet.
    if (!m) { m = keep(new THREE.SpriteMaterial({ map: sheets[n], alphaTest: .35, transparent: true })); const e = expression; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `diffuseColor *= texture2D( map, vec2( (clamp(vMapUv.x, .004, .996) + ${e}.0) / 3.0, vMapUv.y ) );`) }; m.customProgramCacheKey = () => `face${e}`; faceMats.set(key, m) }
    return m
  }
  /** The same face, only where something stands in front: nobody gets lost behind a case. */
  const ghosts = new Map<string, THREE.SpriteMaterial>()
  const ghostMat = (face: number, expression = 0) => {
    const base = faceMat(face, expression), key = `${face % sheets.length}:${expression}`; let m = ghosts.get(key)
    if (!m) { m = keep(base.clone()); m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey; m.depthFunc = THREE.GreaterDepth; m.depthWrite = false; m.opacity = .72; m.alphaTest = .25; ghosts.set(key, m) }
    return m
  }
  const floorPeople: { ghost: THREE.Sprite; sprite: THREE.Sprite; ring: THREE.Mesh; x: number; z: number; id: number; born: number }[] = Array.from({ length: 14 }, () => {
    const sprite = new THREE.Sprite(faceMat(0, 0)); sprite.center.set(.5, .08); scene.add(sprite)
    const ghost = new THREE.Sprite(ghostMat(0)); ghost.center.set(.5, .08); ghost.renderOrder = 8; scene.add(ghost)
    const ring = mesh(geo.ring, keep(new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: .8, depthWrite: false })), 1.1, 1.1, 1, 0, .05, 0, scene, false); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 2
    return { ghost, sprite, ring, x: 0, z: 0, id: -1, born: 0 }
  })
  // Longer cables show the people nearest to the head; the rest are still in the count.
  const riders = Array.from({ length: long ? 48 : 12 }, () => { const s = new THREE.Sprite(faceMat(0, 0)); s.center.set(.5, .1); s.visible = false; scene.add(s); return s })
  const crewViews = new Map<number, number>()
  const flights: { sprite: THREE.Sprite; from: THREE.Vector3; to: THREE.Vector3; born: number }[] = []
  let lastRider = new THREE.Vector3(), lastFace = 0

  // --- The technician from the cover ---------------------------------------
  const shirt = keep(paint(64, 64, g => { g.fillStyle = '#e3222e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fbf4ea'; for (const y of [10, 42]) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y); g.lineTo(64, y + 11); g.lineTo(0, y + 11); g.fill() } }))
  const shirtMat = keep(new THREE.MeshToonMaterial({ map: shirt, gradientMap: steps })), technicianFace = keep(new THREE.SpriteMaterial({ map: image('/arcade/jack/tecnico-head.webp'), alphaTest: .3, transparent: true }))
  const cousinShirt = keep(paint(64, 64, g => { g.fillStyle = '#1f6fe0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffe03a'; for (const y of [10, 42]) g.fillRect(0, y, 64, 11) })), cousinMat = keep(new THREE.MeshToonMaterial({ map: cousinShirt, gradientMap: steps }))
  const laneMat = keep(new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: .4, depthWrite: false }))
  function technician() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); scene.add(g)
    const torso = mesh(geo.rod, shirtMat, .36, .62, .3, 0, .72, 0, body); mesh(geo.rod, hull(CREAM, .001), .42, .7, .36, 0, .72, 0, body, false)
    const legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * .17, .45, 0); body.add(l); solid(geo.box, 0x2d4fb0, [.2, .42, .22], [0, -.18, 0], l, .045); solid(geo.box, 0xf4efe2, [.22, .13, .36], [0, -.38, .07], l, .04, INK); return l })
    const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .38, .92, 0); body.add(a); solid(geo.rod, 0xe3222e, [.12, .5, .12], [0, 0, .25], a, .045).rotation.x = Math.PI / 2; a.children.at(-1)!.rotation.x = Math.PI / 2; solid(geo.ball, 0xe8a274, [.19, .15, .2], [0, 0, .58], a, .045); return a })
    const face = new THREE.Sprite(technicianFace); face.center.set(.5, .1); face.scale.set(1.62, 1.62, 1); face.position.y = 1; body.add(face)
    const ropes = [.5, .72, .94].map((y, i) => { const r = mesh(geo.torus, toon(0x2b2540), .43, .43, .5, 0, y, 0, body); r.rotation.set(Math.PI / 2, (i - 1) * .22, 0); mesh(geo.torus, hull(CREAM, .06), 1, 1, 1, 0, 0, 0, r, false); return r })
    const stars = [0, 1, 2, 3].map(() => { const s = new THREE.Sprite(starMat); s.scale.set(.42, .42, 1); g.add(s); return s })
    const blob = mesh(geo.plane, blobMat, 1.6, 1.6, 1, 0, .045, 0, g, false); blob.rotation.x = -Math.PI / 2; blob.renderOrder = 1
    const lane = mesh(geo.plane, laneMat, 4, .8, 1, 0, .06, 0, scene, false); lane.renderOrder = 2; lane.visible = false
    return { torso, lane, g, body, legs, arms, face, ropes, stars, yaw: 0, koAt: 0, x: 0, z: 0 }
  }
  const starMat = keep(new THREE.SpriteMaterial({ depthTest: false, transparent: true, map: keep(paint(64, 64, g => { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 29, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r) } g.closePath(); g.fillStyle = '#ffe03a'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#0b0716'; g.stroke() })) }))
  const blobMat = keep(new THREE.MeshBasicMaterial({ map: soft, color: 0xff2030, transparent: true, opacity: .5, depthWrite: false }))
  const techs: ReturnType<typeof technician>[] = []

  // --- Floor robot, puddles and items ---------------------------------------
  function robotView() { const g = new THREE.Group(); scene.add(g); solid(geo.rod, 0xf1ece0, [.44, .22, .44], [0, .2, 0], g, .05, INK); mesh(geo.rod, toon(0x3a3357), .28, .26, .28, 0, .21, 0, g); const lamp = mesh(geo.ball, robotLamp, .1, .1, .1, 0, .4, 0, g, false); return { g, lamp } }
  const robotLamp = keep(new THREE.MeshBasicMaterial({ color: 0xff3030 })), robots: ReturnType<typeof robotView>[] = []
  const puddleMat = keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: keep(paint(128, 128, g => { g.fillStyle = '#ffae2a'; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = 50 + Math.sin(a * 3) * 6 + Math.sin(a * 5 + 1) * 5; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r) } g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff4cf'; g.stroke(); g.fillStyle = '#fff9'; g.fillRect(38, 40, 22, 9); g.fillRect(70, 74, 14, 7) })) }))
  const warnMat = keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: keep(paint(128, 128, g => { g.strokeStyle = '#ffae2a'; g.lineWidth = 9; g.setLineDash([20, 13]); g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = '#ffae2a'; g.fillRect(58, 34, 12, 38); g.fillRect(58, 82, 12, 12) })) }))
  const puddles = Array.from({ length: 12 }, () => { const o = mesh(geo.plane, puddleMat, 1, 1, 1, 0, .055, 0, scene, false); o.rotation.x = -Math.PI / 2; o.renderOrder = 2; return o })
  const items = Object.fromEntries((['cereza', 'cinta', 'birra', 'iman'] as const).map(kind => {
    const g = new THREE.Group(); g.visible = false; scene.add(g)
    if (kind === 'cereza') { solid(geo.ball, 0xff1f45, [.27, .27, .27], [-.24, .32, 0], g); solid(geo.ball, 0xff1f45, [.27, .27, .27], [.24, .26, .05], g); const a = mesh(geo.rod, toon(0x57d63a), .045, .62, .045, -.12, .8, 0, g), b = mesh(geo.rod, toon(0x57d63a), .045, .66, .045, .13, .76, .02, g); a.rotation.z = -.4; b.rotation.z = .4; solid(geo.ball, 0x57d63a, [.24, .07, .12], [.2, 1.08, 0], g, .035) }
    else if (kind === 'cinta') { const o = solid(geo.torus, 0xb9c3d0, [.36, .36, .9], [0, .5, 0], g, .04); o.scale.set(.36, .36, 1.1) }
    else if (kind === 'birra') { solid(geo.rod, 0xffb62e, [.26, .62, .26], [0, .42, 0], g); solid(geo.ball, 0xfffaf0, [.31, .17, .31], [0, .78, 0], g, .04); const o = mesh(geo.torus, toon(0xfff0c8), .17, .2, .3, .33, .44, 0, g); o.castShadow = false }
    else { const o = solid(geo.arc, 0xff2f4e, [.32, .32, .34], [0, .5, 0], g, 0); o.scale.setScalar(.34); for (const x of [-.34, .34]) { mesh(geo.rod, toon(0xff2f4e), .115, .2, .115, x, .42, 0, g); mesh(geo.rod, toon(0xf5f7ff), .12, .16, .12, x, .26, 0, g) } }
    return [kind, g]
  })) as Record<ItemKind, THREE.Group>
  const itemHalo = mesh(geo.plane, additive(0xffffff, .55, soft), 2.4, 2.4, 1, 0, .05, 0, scene, false); itemHalo.rotation.x = -Math.PI / 2; itemHalo.visible = false; itemHalo.renderOrder = 1

  // --- Sparks ------------------------------------------------------------------
  const sparkGeo = keep(new THREE.BufferGeometry()), sparkPos = new Float32Array(SPARKS * 3).fill(-99), sparkCol = new Float32Array(SPARKS * 3)
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3))
  const sparkMat = keep(new THREE.PointsMaterial({ size: .22, vertexColors: true, transparent: true, depthWrite: false, map: soft, blending: THREE.AdditiveBlending })), sparkPoints = new THREE.Points(sparkGeo, sparkMat); sparkPoints.frustumCulled = false; sparkPoints.renderOrder = 10; scene.add(sparkPoints)
  const sparks = Array.from({ length: SPARKS }, () => ({ life: 0, max: 1, vx: 0, vy: 0, vz: 0, color: new THREE.Color() })); let sparkNext = 0, seed = 1
  const burst = (x: number, y: number, z: number, count: number, colors: readonly string[], speed = 4, up = 4) => {
    for (let i = 0; i < (reduced ? Math.ceil(count / 4) : count); i++) {
      const n = sparkNext++ % SPARKS, s = sparks[n], a = hash(seed++) * Math.PI * 2, v = speed * (.35 + hash(seed++) * .65)
      Object.assign(s, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (.4 + hash(seed++) * .8), life: .5 + hash(seed++) * .5 }); s.max = s.life; s.color.set(colors[i % colors.length]); sparkPos.set([x, y, z], n * 3)
    }
  }
  const waves = Array.from({ length: 8 }, () => { const o = mesh(geo.ring, additive(0xffffff, 0), 1, 1, 1, 0, .08, 0, scene, false); o.rotation.x = -Math.PI / 2; o.renderOrder = 3; o.visible = false; return { o, born: 0, size: 1 } }); let waveNext = 0
  const wave = (x: number, z: number, color: string | number, size: number, now: number) => { const v = waves[waveNext++ % waves.length]; v.o.position.set(x, .08, z); (v.o.material as THREE.MeshBasicMaterial).color.set(color); v.born = now; v.size = size; v.o.visible = true }

  // --- Camera: always the largest board that fits between the HUD bars ----------
  let W = 1, H = 1, insets: Insets = { top: 0, bottom: 0, left: 0, right: 0 }, distance = 40, shake = 0, punch = 0, clock = 0
  const corner = new THREE.Vector3(), rest = new THREE.Vector3()
  function fit() {
    // Portrait looks more from above so the board fills the tall screen; landscape shows more volume.
    const tilt = (h > w ? 69 : h === w ? (H > W ? 66 : 60) : 57) * Math.PI / 180
    camera.aspect = W / H; camera.clearViewOffset()
    const freeW = Math.max(.1, (W - insets.left - insets.right) / W * 2), freeH = Math.max(.1, (H - insets.top - insets.bottom) / H * 2)
    let low = 5, high = 280, box = [0, 0, 0, 0]
    for (let i = 0; i < 26; i++) {
      distance = (low + high) / 2; camera.position.set(0, Math.sin(tilt) * distance, Math.cos(tilt) * distance); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
      box = [9, -9, 9, -9]
      for (const x of [-w / 2 - .55, w / 2 + .55]) for (const z of [-h / 2 - .55, h / 2 + .55]) for (const y of [0, z < 0 ? 1.1 : .3]) { corner.set(x, y, z).project(camera); box = [Math.min(box[0], corner.x), Math.max(box[1], corner.x), Math.min(box[2], corner.y), Math.max(box[3], corner.y)] }
      if (box[1] - box[0] > freeW || box[3] - box[2] > freeH) low = distance; else high = distance
    }
    const cx = (box[0] + box[1]) / 2, cy = (box[2] + box[3]) / 2, wantX = (insets.left - insets.right) / W, wantY = (insets.bottom - insets.top) / H
    camera.setViewOffset(W, H, (cx - wantX) * W / 2, -(cy - wantY) * H / 2, W, H); rest.copy(camera.position); camera.updateMatrixWorld(); neonFits()
  }

  function setTech(v: ReturnType<typeof technician>, t: Tech, now: number, dt: number, g: Fuga) {
    const p = t.state === 'walk' || t.state === 'lunge' ? Math.min(1, t.progress / t.stepMs) : 1, visible = t.state !== 'wait' && !(t.state === 'ko' && now - v.koAt > .9)
    v.g.visible = visible; v.lane.visible = visible && t.state === 'crouch'; if (!visible) return
    v.torso.material = t.helper === undefined ? shirtMat : cousinMat
    v.x = X(t.px) + (X(t.x) - X(t.px)) * p; v.z = Z(t.py) + (Z(t.y) - Z(t.py)) * p
    const want = { right: Math.PI / 2, left: -Math.PI / 2, up: Math.PI, down: 0 }[t.facing]; v.yaw += Math.atan2(Math.sin(want - v.yaw), Math.cos(want - v.yaw)) * ease(12, dt)
    v.g.position.set(v.x, 0, v.z); v.g.rotation.set(0, 0, 0); v.g.scale.setScalar(t.helper === undefined ? 1.12 : .96); v.body.rotation.set(0, v.yaw, 0)
    const run = Math.sin(now * 14), tied = t.state === 'tied', grab = t.state === 'grab', down = t.state === 'down', dive = t.state === 'lunge'
    v.legs[0].rotation.x = tied || grab ? 0 : run * .8; v.legs[1].rotation.x = tied || grab ? 0 : -run * .8
    v.body.position.y = grab ? Math.abs(Math.sin(now * 11)) * .35 : tied ? 0 : Math.abs(run) * .07
    for (const [i, a] of v.arms.entries()) { a.visible = !tied; a.rotation.x = grab ? -1.3 : g.overload > 0 ? -1.5 + Math.sin(now * 20 + i) * .3 : Math.sin(now * 7 + i * 2) * .25 - .1 }
    if (tied) v.body.rotation.z = Math.sin(now * (t.timer < 2000 ? 26 : 9)) * .13
    v.face.material.rotation = tied ? 0 : Math.sin(now * 7) * .05
    if (t.state === 'crouch') { v.g.scale.y *= .72; v.g.position.x += (reduced ? 0 : Math.sin(now * 60) * .05); const side = YAW[t.facing]; v.lane.rotation.set(-Math.PI / 2, 0, side); v.lane.position.set(v.x + Math.cos(side) * 2.4, .06, v.z - Math.sin(side) * 2.4); laneMat.opacity = .3 + Math.abs(Math.sin(now * 14)) * .3 }
    // Head first along the floor, and flat on it if he misses.
    if (dive || down) { v.body.rotation.order = 'YXZ'; v.body.rotation.x = 1.35; v.body.position.y = dive ? .5 : .28; for (const a of v.arms) a.rotation.x = -2.2; for (const l of v.legs) l.rotation.x = down ? Math.sin(now * 9) * .3 : .2 } else v.body.rotation.x = 0
    for (const r of v.ropes) r.visible = tied
    v.stars.forEach((s, i) => { s.visible = tied || down; const a = now * 3 + i * Math.PI / 2; s.position.set(Math.cos(a) * .85, 2.35 + Math.sin(a * 2) * .08, Math.sin(a) * .5) })
    if (t.state === 'ko') { const k = now - v.koAt; v.g.position.y = k * 9; v.g.position.x += Math.sign(v.x || 1) * k * 7; v.g.rotation.z = -k * 11; v.g.scale.setScalar(Math.max(.05, 1.12 - k)) }
  }

  let slow = 1 / 60, frames = 0
  const beatAt = (b: number) => {
    return Math.exp(-(b - Math.floor(b)) * 4) }

  return {
    resize(width, height, next) { W = Math.max(1, width); H = Math.max(1, height); insets = next; renderer.setSize(W, H, false); fit() },
    project(p, height = 1) { corner.set(X(p.x), height, Z(p.y)).project(camera); return { x: (corner.x + 1) / 2 * W, y: (1 - corner.y) / 2 * H } },
    effect(fx, g) {
      const now = clock, x = 'at' in fx ? X(fx.at.x) : 0, z = 'at' in fx ? Z(fx.at.y) : 0
      if (fx.type === 'pick') { burst(x, .6, z, 12, ['#d9ff3d', '#ffffff'], 3, 3); wave(x, z, LIME, 1.8, now) }
      else if (fx.type === 'plug') { burst(x, .5, z, 14, ['#ffe03a', '#ffffff'], 4, 3); shake = Math.max(shake, .12) }
      else if (fx.type === 'charge') { const s = new THREE.Sprite(faceMat(lastFace, 1)); s.scale.setScalar(1); scene.add(s); flights.push({ sprite: s, from: lastRider.clone(), to: new THREE.Vector3(x, .7, z), born: now }); burst(x, .7, z, 5, [DEVICE_COLOR[g.devices[fx.device].kind], '#fff'], 3, 4) }
      else if (fx.type === 'lit') { const c = DEVICE_COLOR[fx.kind]; burst(x, .8, z, 60, [c, '#ffffff', '#ffe03a'], 7, 7); for (const s of [6, 12, 20]) wave(x, z, c, s, now + (s - 6) * .012); shake = Math.max(shake, .25); punch = 1; devices[fx.device].litAt = now }
      else if (fx.type === 'crash') { burst(head.x, .6, head.z, 46, fx.cause === 'cubata' ? ['#ffae2a', '#fff4cf'] : ['#ffe03a', '#ff5d2f', '#ffffff'], 6, 6); shake = .5 }
      else if (fx.type === 'shield') { burst(head.x, .6, head.z, 24, ['#c9d2dc', '#ffffff'], 5, 4); shake = .2 }
      else if (fx.type === 'pull') { burst(x, .8, z, 18, ['#ff3b3b', '#ffffff'], 4, 4); shake = .25 }
      else if (fx.type === 'tied') { burst(x, 1, z, 50, ['#ffe03a', '#ff2fb0', '#2fd0ff', '#ffffff'], 6, 7); wave(x, z, '#ffe03a', 7, now); shake = .3; punch = 1 }
      else if (fx.type === 'ko') { burst(x, .8, z, 36, ['#ffe03a', '#ffffff'], 7, 6); shake = .35; g.techs.forEach((t, i) => { if (t.state === 'ko' && techs[i] && now - techs[i].koAt > 2) techs[i].koAt = now }) }
      else if (fx.type === 'item') { burst(x, .6, z, 24, [ITEM_COLOR[fx.kind], '#ffffff'], 4, 5); wave(x, z, ITEM_COLOR[fx.kind], 4, now) }
      else if (fx.type === 'miss') { burst(x, .3, z, 20, ['#ffe03a', '#ffffff'], 4, 3); shake = Math.max(shake, .2) }
      else if (fx.type === 'lunge') burst(x, .3, z, 12, ['#c9d2dc'], 3, 2)
      else if (fx.type === 'blackout') { shake = .45; for (const v of devices) burst(v.group.position.x, .9, v.group.position.z, 14, ['#ffe03a', '#ff5d2f'], 4, 5) }
      else if (fx.type === 'clear') { punch = 1.6; for (let i = 0; i < 7; i++) burst(X(hash(i + 3) * (g.w - 1)), 1, Z(hash(i + 31) * (g.h - 1)), 34, ['#ff2fb0', '#ffe03a', '#2fd0ff', '#d9ff3d', '#ffffff'], 6, 10) }
    },
    render(g, now, dt, moving, beats) {
      clock = now; const count = beats ?? now * BPM / 60
      const board = g.board, key = `${g.room}:${g.loop}:${g.w}:${board?.key ?? ''}`; if (key !== roomKey) { roomKey = key; buildRoom(g) }
      const beat = reduced ? .35 : beatAt(count), clear = g.phase === 'clear' || g.phase === 'win', litCount = g.devices.filter(d => d.lit).length, share = clear ? 1 : board ? board.energy : litCount / g.devices.length
      const dark = g.dark > 0 && !clear, overload = g.overload > 0
      const level = dark ? .1 : .62 + share * .38; hemi.intensity += (1.9 * level - hemi.intensity) * ease(5, dt); sun.intensity += (2.3 * level - sun.intensity) * ease(5, dt)
      const tint = dark ? .5 : 1.32; for (const m of faceMats.values()) m.color.setScalar(tint); for (const m of ghosts.values()) m.color.setScalar(tint); technicianFace.color.setScalar(dark ? .55 : 1)

      // Cable and jack. p is how far the head has travelled into its newest cell.
      const ms = board?.stepMs ?? moveMs(g), p = g.phase === 'plug' ? Math.min(1, g.phaseT / 130) : g.phase === 'crash' ? 1 : Math.min(1, g.moveT / ms)
      const line = board ? [...g.snake, ...board.trail] : g.tail ? [...g.snake, g.tail] : g.snake; pathCount = Math.min(path.length, line.length); line.slice(0, pathCount).forEach((c, i) => path[i].set(X(c.x), 0, Z(c.y)))
      const from = board ? board.lag : 1 - p, wanted = board ? g.snake.length - 1 : (g.tail ? g.snake.length - p : g.snake.length - 1) - from
      head.length = head.snap || Math.abs(wanted - head.length) > 12 ? wanted : Math.abs(wanted - head.length) < .12 ? wanted : head.length + (wanted - head.length) * ease(14, dt)
      const to = Math.min(pathCount - 1, from + Math.max(.3, head.length)); if (moving && g.phase === 'play') head.travelled += dt * 1000 / ms
      at(from, p0); const jump = Math.hypot(p0.x - head.x, p0.z - head.z)
      if (!head.snap && jump > .85) { head.hop = 1; head.fromX = head.x; head.fromZ = head.z } head.snap = false
      head.x = p0.x; head.z = p0.z
      layCable(from, to, -head.travelled, now, overload && !reduced)
      cableMat.emissive.set(overload ? 0xffe03a : skin.cable.glow); cableMat.emissiveIntensity = overload ? 1.1 : .22 + Math.min(.6, g.crew.length * .07); pulseTex.offset.x = now * (overload ? 2.4 : .9)
      cableEdge.color.set(overload ? (Math.sin(now * 16) > 0 || reduced ? 0xffe03a : 0x7df3ff) : g.crew.length >= 8 ? LIME : CREAM)
      if (g.invulnerable > 0 && g.phase === 'play' && !overload && (reduced || Math.floor(now * 6) % 2 === 0)) cableEdge.color.set(0x7df3ff)
      head.hop = Math.max(0, head.hop - dt * 5.5); const hop = head.hop, hx = head.x + (head.fromX - head.x) * hop, hz = head.z + (head.fromZ - head.z) * hop
      const yaw = YAW[g.dir]; head.yaw += Math.atan2(Math.sin(yaw - head.yaw), Math.cos(yaw - head.yaw)) * ease(24, dt)
      const speed = moving && g.phase === 'play' ? 1 : 0, stride = now * (overload ? 26 : 17)
      jack.position.set(hx, Math.sin(hop * Math.PI) * 1.2 + (g.phase === 'crash' ? Math.abs(Math.sin(now * 40)) * .12 : 0), hz); jack.rotation.set(Math.sin(stride) * .05 * speed, head.yaw, 0)
      const size = 1.12 * (overload ? 1.12 : 1); jack.scale.set(size * (1 + beat * .03), size * (1 - beat * .03), size)
      feet.forEach((f, i) => { const a = stride + i * Math.PI; f.position.x = -.12 + Math.cos(a) * .26 * speed; f.position.y = .12 + Math.max(0, Math.sin(a)) * .2 * speed; f.rotation.z = -Math.sin(a) * .5 * speed })
      eyes.forEach((e, i) => { const shut = now % 3.1 < .1 ? .15 : 1, scare = g.techs.some(t => t.state === 'walk' && Math.abs(t.x - g.snake[0].x) + Math.abs(t.y - g.snake[0].y) < 5); e.scale.set(1, shut * (scare ? 1.25 : 1), 1); e.rotation.x = g.phase === 'crash' ? now * 14 * (i ? 1 : -1) : 0 })
      tongue.scale.z = .11 + Math.sin(now * 13) * .02; bubble.visible = g.shield
      glow.position.set(hx, 1.7, hz); glow.color.set(overload ? 0xffe36a : 0xeaffb0); glow.intensity = dark ? 26 : overload ? 18 : 7
      aura.position.set(hx, .04, hz); (aura.material as THREE.MeshBasicMaterial).opacity = overload ? .8 : .32; (aura.material as THREE.MeshBasicMaterial).color.set(overload ? 0xffe03a : skin.cable.glow)

      // People riding the cable slide back to their place as it grows.
      const alive = new Set(g.crew.map(c => c.id)); for (const id of crewViews.keys()) if (!alive.has(id)) crewViews.delete(id)
      riders.forEach((s, i) => {
        const person = g.crew[i]; s.visible = Boolean(person); if (!person) return
        const place = board ? 1.3 + i : 1.25 + i * 1.9, offset = crewViews.get(person.id) ?? .1, next = offset + (place - offset) * ease(6, dt); crewViews.set(person.id, next)
        at(Math.min(to, from + next), p1); s.position.set(p1.x, .3 + Math.abs(Math.sin(now * 9 + i * .9)) * .16, p1.z); s.material = faceMat(person.face, g.phase === 'crash' ? 2 : i % 2 ? 1 : 0)
        s.scale.setScalar(board ? 1.12 : 1.28); if (i === g.crew.length - 1) { lastRider.copy(s.position); lastFace = person.face }
      })
      for (let i = flights.length - 1; i >= 0; i--) { const f = flights[i], k = (now - f.born) / .2; if (k >= 1) { scene.remove(f.sprite); flights.splice(i, 1); continue } f.sprite.position.lerpVectors(f.from, f.to, k); f.sprite.position.y += Math.sin(k * Math.PI) * 1.1; f.sprite.scale.setScalar(1.15 * (1 - k * .6)) }
      floorPeople.forEach((v, i) => {
        const f = g.foods[i]; v.sprite.visible = v.ring.visible = v.ghost.visible = Boolean(f); if (!f) return
        if (v.id !== f.id) { v.id = f.id; v.born = now; v.x = X(f.x); v.z = Z(f.y) } v.x += (X(f.x) - v.x) * ease(14, dt); v.z += (Z(f.y) - v.z) * ease(14, dt)
        const pop = Math.min(1, (now - v.born) * 4), bounce = Math.abs(Math.sin(count * Math.PI + f.id)) * .22; v.sprite.material = faceMat(f.face, 0)
        const tall = board ? 1.75 : 1.36; v.sprite.position.set(v.x, .12 + bounce, v.z); v.sprite.scale.set(tall * pop * (1 + (.11 - bounce) * .4), tall * pop * (1 - (.11 - bounce) * .4), 1); v.ghost.material = ghostMat(f.face); v.ghost.position.copy(v.sprite.position); v.ghost.scale.copy(v.sprite.scale); v.ring.position.set(v.x, .05, v.z); v.ring.scale.setScalar(1.15 + beat * .18)
      })

      while (techs.length < g.techs.length) techs.push(technician())
      techs.forEach((v, i) => { if (g.techs[i]) setTech(v, g.techs[i], now, dt, g); else v.g.visible = v.lane.visible = false })
      doors.forEach((d, i) => { const t = g.techs[i]; if (t) d.position.set(X(t.door.x), .07, Z(t.door.y)); const soon = t?.state === 'wait' && t.timer < 1400 && g.phase !== 'ready'; (d.material as THREE.MeshBasicMaterial).opacity = soon ? .55 + Math.sin(now * 12) * .35 : 0 })
      gates.forEach((cells, i) => { const q = g.gates[i]; if (!q) return; const soon = q.t < GATE_WARN; for (const c of cells) { c.up += ((q.shut ? 1 : 0) - c.up) * ease(14, dt); c.o.position.y = -.92 + c.up * .94 + (q.shut && soon && !reduced ? Math.sin(now * 40) * .02 : 0); c.o.visible = c.up > .02; (c.warn.material as THREE.MeshBasicMaterial).opacity = q.shut ? 0 : soon ? .45 + Math.sin(now * 16) * .4 : .16 } })
      carts.forEach((o, i) => { const c = g.carts[i]; if (!c) return; const k = Math.min(1, c.progress / 420); o.position.set(X(c.px) + (X(c.x) - X(c.px)) * k, 0, Z(c.py) + (Z(c.y) - Z(c.py)) * k) })
      if (beltTex && moving) beltTex.offset.x -= dt * 1.6
      wets.forEach((o, i) => { const d = g.wet[i]; o.visible = Boolean(d); if (d) { o.position.set(X(d.x), .052, Z(d.y)); o.scale.setScalar(.96 * Math.min(1, d.left / 700)) } })
      for (const run of ambience) run(now, beat, share)
      if (g.phase === 'win' && !reduced && Math.floor(now * 3) !== Math.floor((now - dt) * 3)) burst(X(hash(seed++) * (w - 1)), .8, Z(hash(seed++) * (h - 1)), 26, ['#ff2fb0', '#ffe03a', '#2fd0ff', '#d9ff3d', '#ffffff'], 5, 9)
      while (robots.length < g.robots.length) robots.push(robotView())
      robots.forEach((v, i) => { const r: Robot | undefined = g.robots[i]; v.g.visible = Boolean(r); if (!r) return; const k = r.stunned > 0 ? 1 : Math.min(1, r.progress / r.stepMs); v.g.position.set(X(r.px) + (X(r.x) - X(r.px)) * k, r.stunned > 0 ? .1 : 0, Z(r.py) + (Z(r.y) - Z(r.py)) * k); v.g.rotation.set(r.stunned > 0 ? Math.PI : 0, now * (r.stunned > 0 ? 0 : 3), 0); v.lamp.visible = Math.sin(now * 9) > -.2 })
      puddles.forEach((o, i) => { const d = g.puddles[i]; o.visible = Boolean(d); if (!d) return; o.material = d.warn > 0 ? warnMat : puddleMat; o.position.set(X(d.x), .055, Z(d.y)); o.scale.setScalar(d.warn > 0 ? .9 + Math.sin(now * 12) * .08 : Math.min(1.08, .3 + (10000 - d.left) / 200, d.left / 500 + .1)) })
      for (const o of Object.values(items)) o.visible = false
      const item = g.items[0]; itemHalo.visible = Boolean(item)
      if (item) { const o = items[item.kind]; o.visible = item.left > 2500 || Math.floor(now * 6) % 2 === 0; o.position.set(X(item.x), .1 + Math.sin(now * 4) * .1, Z(item.y)); o.rotation.y = now * 1.8; o.scale.setScalar(1.5); itemHalo.position.set(X(item.x), .05, Z(item.y)); (itemHalo.material as THREE.MeshBasicMaterial).color.set(ITEM_COLOR[item.kind]) }

      // The dance floor wakes up with every device: a ring of its colour on each beat.
      if (tiles) {
        const wide = count * 2.2
        for (let i = 0; i < w * h; i++) {
          const x = i % w, y = Math.floor(i / w), check = (x + y) % 2 ? 1 : .8
          tileColor.copy(baseColor).multiplyScalar(1.5 * check).lerp(ledColor, .1 + (check < 1 ? .035 : 0))
          // Only the strongest colour paints a tile: mixing them all turns the floor brown.
          let best = 0, which = 0
          for (const [k, d] of g.devices.entries()) if (d.lit || clear) {
            const far = Math.hypot(x - d.x - (d.w - 1) / 2, y - d.y - (d.h - 1) / 2), ring = reduced ? .4 : Math.max(0, Math.cos((far - wide) * .95)) ** 3
            const force = Math.min(.62, (clear ? .6 : .4) * ring * Math.max(.1, 1 - far / 14) + (far < 2.8 ? .2 : 0)); if (force > best) { best = force; which = k }
          }
          if (board) {
            const far = Math.hypot(x - g.snake[0].x, y - g.snake[0].y), ring = reduced ? .3 : Math.max(0, Math.cos((far - wide) * .8)) ** 3
            best = (clear ? .6 : .14 + board.energy * .3) * ring * Math.max(.15, 1 - far / 15); which = (Math.round(wide / 8) + i % 2) % 2
          }
          if (best) tileColor.lerp(deviceColors[which], best)
          tiles.setColorAt(i, tileColor)
        }
        tiles.instanceColor!.needsUpdate = true
      }
      drawScreen(now, beat, share, dark); crowd.forEach((o, i) => { o.position.y = .1 + (reduced ? 0 : Math.abs(Math.sin(count * Math.PI + i * 1.1)) * (.08 + share * .42)) }); stacks.forEach(o => { o.scale.setScalar(.5 + beat * share * .1); o.scale.y = .1 })
      frame?.color.set(ROOMS[g.room].theme.edge).multiplyScalar(dark ? .55 : .8 + beat * .2)
      devices.forEach((v, i) => {
        const d = g.devices[i], on = d.lit || clear, pumpUp = on ? beat : 0; if (!d.lit) drawLabel(v, d); v.label.visible = !d.lit; v.label.position.y = 1.7 + Math.sin(now * 2.4 + i) * .06
        v.body.color.set(on ? 0x6a5ab0 : 0x4d4478); for (const [k, m] of v.lights.entries()) { m.emissiveIntensity = on ? .75 + .5 * (d.kind === 'caja' || d.kind === 'sinte' ? Math.max(0, Math.sin(now * 13 + k * 1.7)) : beat) : .16 + (reduced ? .1 : .16 * Math.max(0, Math.sin(now * 2.4 + k * 1.3 + i * 2))) + d.charge / d.need * .4; m.color.set(on ? 0xffffff : 0x8f88b4) }
        v.pump.forEach(o => { o.position.y = .82 + (on ? pumpUp * .13 : Math.sin(now * 2 + i) * .012) }); v.spin.forEach(o => { if (on) o.rotation.y = -now * 3.4 }); (v.halo.material as THREE.MeshBasicMaterial).opacity = on ? .17 + beat * .13 : 0
        v.beams.forEach((o, k) => { o.rotation.set(reduced ? .5 : .75 + Math.sin(now * .9 + k) * .35, 0, reduced ? 0 : Math.sin(now * 1.1 + k * 2) * .6); const beam = o.children.at(-1) as THREE.Mesh; (beam.material as THREE.MeshBasicMaterial).opacity = on ? .13 : 0; beam.visible = on })
        const call = !d.lit && g.crew.length > 0, a = v.arrow.material as THREE.MeshBasicMaterial; v.arrow.visible = !d.lit; a.opacity = call ? .95 : .4
        const push = Math.sin(now * (call ? 9 : 3)) * .12, dir = d.facing; v.arrow.position.set(X(d.mouth.x) - (dir === 'right' ? 1 : dir === 'left' ? -1 : 0) * push, .05, Z(d.mouth.y) - (dir === 'down' ? 1 : dir === 'up' ? -1 : 0) * push)
        const since = v.litAt < 0 ? 9 : now - v.litAt; v.group.scale.set(1, 1 + (since < .5 ? Math.sin(since * Math.PI * 2) * .35 * (1 - since * 2) : 0) + pumpUp * .04, 1); (v.ring.material as THREE.MeshToonMaterial).emissiveIntensity = call ? .6 + Math.sin(now * 9) * .4 : .2
      })

      for (let i = 0; i < SPARKS; i++) { const s = sparks[i]; if (s.life <= 0) continue; s.life -= dt; const k = i * 3; if (s.life <= 0) { sparkPos[k + 1] = -99; continue } s.vy -= 14 * dt; sparkPos[k] += s.vx * dt; sparkPos[k + 1] = Math.max(.08, sparkPos[k + 1] + s.vy * dt); sparkPos[k + 2] += s.vz * dt; const f = s.life / s.max; sparkCol[k] = s.color.r * f; sparkCol[k + 1] = s.color.g * f; sparkCol[k + 2] = s.color.b * f }
      sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = true
      for (const v of waves) { if (!v.o.visible) continue; const k = (now - v.born) / .7; if (k >= 1) { v.o.visible = false; continue } const q = Math.max(0, k); v.o.scale.setScalar(.2 + q * v.size); (v.o.material as THREE.MeshBasicMaterial).opacity = k < 0 ? 0 : (1 - q) * .9 }

      shake = Math.max(0, shake - dt * 1.4); punch = Math.max(0, punch - dt * 2.6); const sh = reduced ? 0 : shake, zoom = reduced ? 0 : punch * .025
      camera.position.set(rest.x + (hash(now * 61) - .5) * sh, rest.y * (1 - zoom), rest.z * (1 - zoom) + (hash(now * 67) - .5) * sh)
      renderer.render(scene, camera); measure(dt)
    },
    dispose() {
      el.removeEventListener('webglcontextlost', lost); for (const v of devices) v.label.material.map?.dispose()
      roomTrash.forEach(o => o.dispose()); trash.forEach(o => o.dispose()); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove()
    },
  }

  /** Slow phone: first lower the resolution, then drop the shadows. */
  function measure(dt: number) {
    if (dt <= 0 || dt > .2) return
    slow = slow * .97 + dt * .03; frames++
    if (frames < 120 || slow < 1 / 42) return
    frames = 0
    if (ratio > 1) { ratio = Math.max(1, ratio - .5); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false) }
    else if (!lite) { lite = true; sun.castShadow = false }
  }
}
