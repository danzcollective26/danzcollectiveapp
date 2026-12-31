import * as THREE from 'three'
import { BOARD, ENEMIES, MAPS, TUNE, isDark, reachOf, defenseStats, enemyPoint, jammedPads, pathLength, pointAt, type Defense, type DefenseType, type DropDifficulty, type DropEvent, type DropState, type EnemyType, type Point } from './engine'
import { BPM } from './audio'
import { BALLOON, BALLOONS, BRANCH_TONE, CROWD, FOOT, GOLD, LIME, MIKE, THEMES, build, buildTower, disposeLibrary, post, stickerMaterials, type Model, type TowerModel } from './models3d'

/**
 * DROP DEFENSE in 3D, in the style of Jack's LA FUGA: a lit club floor, cream sticker outlines and
 * the crowd in front. It only draws the state of engine.ts; the rules never read anything from here.
 * One unit is 40 board units. On a wide screen the whole board is laid on its side so it fills it.
 */
export type Insets = { top: number; bottom: number; left: number; right: number }
/** What the player is doing: pad with its range shown, first-tower hint, whether the chosen defense is affordable. */
export type StageView = { focus: number | null; hint: boolean; canPay: boolean; /** Empty pad being considered and the defense that would go there. */ plan: { pad: number; type: DefenseType } | null; /** Kinds with their three medals: they stand on gold. */ gold?: ReadonlySet<DefenseType> }
/** The rules move in fixed steps: `before` is where everybody was a step ago and `share` how much of the next one has gone by. */
export type Pace = { before: Map<number, number>; share: number; /** Beats of the music heard so far, when there is music. */ beats?: number }
export type DropStage = {
  resize: (width: number, height: number, insets: Insets) => void
  render: (game: DropState, view: StageView, now: number, dt: number, pace?: Pace) => void
  event: (e: DropEvent, game: DropState) => void
  /** Screen position of a board point, in CSS pixels of the host. */
  project: (p: Point, height?: number) => { x: number; y: number }
  dispose: () => void
}

const U = 40, SPARKS = 420, MAX = 130, TYPES = Object.keys(CROWD) as EnemyType[]
const HALF = .62, RIM = .13, TOWER = 1.24, CROWD_SIZE = 1.22
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
const turnTo = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k

export function createDropStage(host: HTMLElement, options: { reduced: boolean; onLost: () => void }): DropStage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }) } catch { return null }
  const { reduced } = options
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Without a GPU keep the game fluid. ?drop3d=full forces the full look for reference screenshots.
  let lite = software && new URLSearchParams(location.search).get('drop3d') !== 'full'
  let ratio = lite ? .6 : Math.min(window.devicePixelRatio || 1, 2)
  renderer.setPixelRatio(ratio)
  renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false
  const el = renderer.domElement; el.className = 'drop-canvas'; el.setAttribute('aria-hidden', 'true'); host.prepend(el)
  const lost = (e: Event) => { e.preventDefault(); options.onLost() }
  el.addEventListener('webglcontextlost', lost)

  /** The beat everything dances to: the music's when it can be heard, a clock of the same tempo when not. */
  let beats = 0, drift = 0
  const trash: { dispose: () => void }[] = []
  const keep = <T extends { dispose: () => void }>(o: T): T => { trash.push(o); return o }
  const scene = new THREE.Scene(), background = new THREE.Color(0x07040f); scene.background = background
  const camera = new THREE.PerspectiveCamera(17, 1, 1, 320)
  const hemi = new THREE.HemisphereLight(0xffffff, 0x8a6ab0, 1.9), sun = new THREE.DirectionalLight(0xfff1dd, 2.2)
  sun.position.set(-7, 16, 8); sun.castShadow = !lite; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 2, far: 44 })
  scene.add(hemi, sun, sun.target)

  const paint = keep(stickerMaterials())
  const canvasTexture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }
  const model = (m: Model) => { keep(m.body); keep(m.edge); return m }
  const flat = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), card = keep(new THREE.PlaneGeometry(1, 1))
  const soft = keep(canvasTexture(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.55, '#ffffffa0'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) }))
  const glass = (color: THREE.ColorRepresentation, opacity: number, map: THREE.Texture | null = null, add = false) => keep(new THREE.MeshBasicMaterial({ color, opacity, map, transparent: true, depthWrite: false, ...(add ? { blending: THREE.AdditiveBlending } : {}) }))
  const crowdMesh = (g: THREE.BufferGeometry, m: THREE.Material, n: number, order = 0) => { const o = keep(new THREE.InstancedMesh(g, m, n)); o.count = 0; o.frustumCulled = false; o.renderOrder = order; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(o); return o }

  // --- Board, laid upright on a phone and on its side on a wide screen ---------------
  let turned = false, W = 1, H = 1, insets: Insets = { top: 0, bottom: 0, left: 0, right: 0 }
  const X = (p: Point) => (turned ? p.y - BOARD.h / 2 : p.x - BOARD.w / 2) / U, Z = (p: Point) => (turned ? p.x - BOARD.w / 2 : p.y - BOARD.h / 2) / U
  const wide = () => (turned ? BOARD.h : BOARD.w) / U, deep = () => (turned ? BOARD.w : BOARD.h) / U
  let room = new THREE.Group(), roomKey = '', roomTrash: { dispose: () => void }[] = []
  const own = <T extends { dispose: () => void }>(o: T): T => { roomTrash.push(o); return o }
  const add = (g: THREE.BufferGeometry, m: THREE.Material, size: [number, number, number], at: [number, number, number], order = 0, parent: THREE.Object3D = room) => { const o = new THREE.Mesh(g, m); o.scale.set(...size); o.position.set(...at); o.renderOrder = order; parent.add(o); return o }
  const figure = (m: Model, parent: THREE.Object3D, shadow = true) => { const b = new THREE.Mesh(m.body, paint.body), e = new THREE.Mesh(m.edge, paint.edge); b.castShadow = shadow; parent.add(b, e); return { b, e } }

  let tiles: THREE.InstancedMesh | null = null, tileW = 16, tileH = 22, pathTex: THREE.Texture | null = null, frame: THREE.MeshBasicMaterial | null = null, crowdRows: THREE.Mesh[] = [], tilesAt = -1
  const floorA = new THREE.Color(), floorB = new THREE.Color(), tint = new THREE.Color(), pulses: THREE.Color[] = [], WHITE = new THREE.Color('#ffffff')
  const crowdTex = keep(canvasTexture(1024, 256, c => {
    c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 17; c.lineCap = 'round'
    for (let i = 0; i < 13; i++) {
      const x = 40 + i * 78 + hash(i) * 24, y = 124 + hash(i + 9) * 40, r = 28 + hash(i + 4) * 6
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - 46, y + 26, 92, 180, 36); c.fill()
      if (hash(i + 20) > .35) { c.beginPath(); c.moveTo(x - 38, y + 52); c.lineTo(x - 50 + hash(i) * 16, y - 80); c.stroke() }
      if (hash(i + 40) > .55) { c.beginPath(); c.moveTo(x + 38, y + 52); c.lineTo(x + 44, y - 88); c.stroke() }
    }
  }))

  /** A strip along the lane with u running in units of length, so the arrows can march towards the VIP. */
  function ribbon(lane: readonly Point[], half: number) {
    const g = own(new THREE.BufferGeometry()), pos: number[] = [], uv: number[] = [], index: number[] = []; let run = 0
    lane.forEach((p, i) => {
      const a = lane[Math.max(0, i - 1)], b = lane[Math.min(lane.length - 1, i + 1)], dx = X(b) - X(a), dz = Z(b) - Z(a), l = Math.hypot(dx, dz) || 1
      if (i) run += Math.hypot(X(p) - X(a), Z(p) - Z(a))
      for (const s of [-1, 1]) { pos.push(X(p) - dz / l * half * s, 0, Z(p) + dx / l * half * s); uv.push(run / 1.5, (s + 1) / 2) }
      if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k, k - 1, k + 1) }
    })
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(index); return g
  }
  function sign(text: string, tone: string, at: Point, height = 2.05) {
    const draw = (c: CanvasRenderingContext2D) => { c.clearRect(0, 0, 512, 160); c.fillStyle = '#0b0716'; c.beginPath(); c.roundRect(6, 6, 500, 148, 34); c.fill(); c.lineWidth = 12; c.strokeStyle = tone; c.stroke(); c.fillStyle = '#fff8e6'; c.font = "400 96px 'Drop Anton',Impact,'Arial Narrow',sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 256, 86, 450) }
    const map = own(canvasTexture(512, 160, draw)), o = new THREE.Sprite(own(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })))
    const half = wide() / 2 - 1.1
    o.scale.set(2.4, .75, 1); o.position.set(Math.max(-half, Math.min(half, X(at))), height, Z(at)); o.renderOrder = 6; room.add(o)
    void document.fonts?.load("96px 'Drop Anton'").then(() => { draw((map.image as HTMLCanvasElement).getContext('2d')!); map.needsUpdate = true }).catch(() => {})
  }
  const nearLane = (map: (typeof MAPS)[DropDifficulty], p: Point) => { let best = 1e9; for (const lane of map.lanes) for (let i = 1; i < lane.length; i++) { const a = lane[i - 1], b = lane[i], dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy)) } return best }

  // The big screen behind the floor: an equaliser, over a sunset on the terrace.
  const screenCanvas = document.createElement('canvas'); screenCanvas.width = 320; screenCanvas.height = 112
  const screenTex = keep(new THREE.CanvasTexture(screenCanvas)); screenTex.colorSpace = THREE.SRGBColorSpace; let screenAt = -1
  function drawScreen(g: DropState, now: number) {
    if (now - screenAt < .07 && now >= screenAt) return
    screenAt = now; const c = screenCanvas.getContext('2d')!, theme = THEMES[g.difficulty], beat = reduced ? .4 : Math.exp(-((beats) % 1) * 4), hot = g.phase === 'wave' ? 1 : .55
    if (g.difficulty === 'tranquila') {
      const sky = c.createLinearGradient(0, 0, 0, 112); sky.addColorStop(0, '#5b2bc4'); sky.addColorStop(.5, '#ff4f8b'); sky.addColorStop(1, '#ffb347'); c.fillStyle = sky; c.fillRect(0, 0, 320, 112)
      c.fillStyle = '#ffe36a'; c.beginPath(); c.arc(160, 74, 34 + beat * 4, 0, 7); c.fill(); c.fillStyle = '#ff4f8b'; for (let i = 0; i < 4; i++) c.fillRect(110, 70 + i * 9, 100, 2 + i)
    } else { c.fillStyle = '#0b0716'; c.fillRect(0, 0, 320, 112) }
    for (let i = 0; i < 32; i++) {
      const v = (.2 + hot * .75) * (.3 + .7 * Math.abs(Math.sin(i * 1.7 + (reduced ? 0 : now * 3.1)) * Math.cos(i * .6 - (reduced ? 0 : now * 2.3)))) * (.65 + beat * .35), n = Math.round(v * 13)
      c.fillStyle = theme.pulse[Math.floor(i / 32 * theme.pulse.length)]; for (let k = 0; k < n; k++) c.fillRect(i * 10 + 1, 104 - k * 8, 8, 5)
    }
    screenTex.needsUpdate = true
  }

  function buildRoom(night: DropDifficulty) {
    scene.remove(room); roomTrash.forEach(o => o.dispose()); roomTrash = []; room = new THREE.Group(); scene.add(room); crowdRows = []; tilesAt = -1
    const map = MAPS[night], theme = THEMES[night], w = wide(), d = deep(), m = new THREE.Matrix4()
    background.set(theme.void); floorA.set(theme.floor[0]); floorB.set(theme.floor[1]); pulses.length = 0; for (const c of theme.pulse) pulses.push(new THREE.Color(c))
    // Floor and path never write depth: they are painted in order and nothing goes under them.
    const ground = (material: THREE.MeshLambertMaterial | THREE.MeshBasicMaterial) => { material.depthWrite = false; return own(material) }
    add(flat, ground(new THREE.MeshBasicMaterial({ color: floorB.clone().multiplyScalar(.4) })), [w, 1, d], [0, 0, 0], -9)
    tileW = Math.round(w); tileH = Math.round(d); const cw = w / tileW, cd = d / tileH
    tiles = own(new THREE.InstancedMesh(own(new THREE.PlaneGeometry(cw * .95, cd * .95).rotateX(-Math.PI / 2)), ground(new THREE.MeshLambertMaterial()), tileW * tileH)); tiles.receiveShadow = true; tiles.renderOrder = -8
    for (let i = 0; i < tileW * tileH; i++) { m.makeTranslation((i % tileW + .5) * cw - w / 2, 0, (Math.floor(i / tileW) + .5) * cd - d / 2); tiles.setMatrixAt(i, m); tiles.setColorAt(i, floorA) } room.add(tiles)
    pathTex = own(canvasTexture(128, 96, c => { c.fillStyle = theme.path; c.fillRect(0, 0, 128, 96); c.strokeStyle = theme.lane; c.lineWidth = 17; c.lineJoin = 'round'; c.beginPath(); c.moveTo(44, 20); c.lineTo(78, 48); c.lineTo(44, 76); c.stroke() })); pathTex.wrapS = THREE.RepeatWrapping; pathTex.anisotropy = 4
    const dark = ground(new THREE.MeshBasicMaterial({ color: 0x0b0716, side: THREE.DoubleSide })), edge = ground(new THREE.MeshBasicMaterial({ color: theme.edge, side: THREE.DoubleSide })), top = ground(new THREE.MeshLambertMaterial({ map: pathTex, side: THREE.DoubleSide }))
    for (const [half, material, order] of [[HALF + RIM + .09, dark, -7], [HALF + RIM, edge, -6], [HALF, top, -5]] as const) for (const lane of map.lanes) { const o = add(ribbon(lane, half), material, [1, 1, 1], [0, 0, 0], order); o.receiveShadow = order === -5 }
    // Lit rim around the floor, open at the doors because the arches stand there.
    frame = own(new THREE.MeshBasicMaterial({ color: theme.rim })); const box = own(new THREE.BoxGeometry(1, 1, 1)), step = own(new THREE.MeshBasicMaterial({ color: 0x1a1030 }))
    for (const [sx, sz, x, z] of [[w + .7, .22, 0, -d / 2 - .24], [w + .7, .22, 0, d / 2 + .24], [.22, d + .7, -w / 2 - .24, 0], [.22, d + .7, w / 2 + .24, 0]]) { add(box, frame, [sx, .3, sz], [x, .05, z], -4); add(box, step, [sx + .4, .16, sz + .4], [x, -.1, z], -10) }
    // Doors and VIP: two posts beside the path and a sign that always faces the player.
    const gate = (at: Point, dir: Point, tone: string) => { const g = own2(build(post(tone))), l = Math.hypot(dir.x, dir.y) || 1; for (const s of [-1, 1]) { const o = new THREE.Group(), p = { x: at.x - dir.y / l * 36 * s, y: at.y + dir.x / l * 36 * s }; o.position.set(X(p), 0, Z(p)); figure(g, o); room.add(o) } }
    map.lanes.forEach((lane, i) => { const a = pointAt(34, lane), b = pointAt(44, lane); gate(a, { x: b.x - a.x, y: b.y - a.y }, '#ff2fb0'); sign(map.lanes.length > 1 ? `PUERTA ${i + 1}` : 'PUERTA', '#ff2fb0', a) })
    const lane = map.lanes[0], length = pathLength(lane), end = lane.at(-1)!, inside = end.y < BOARD.h, a = inside ? end : pointAt(length - 44, lane), b = pointAt(length - 60, lane)
    gate(a, { x: a.x - b.x, y: a.y - b.y }, GOLD); sign('ZONA VIP', GOLD, a)
    if (inside) for (const [k, r] of [[0, 1.5], [1, 1.05]] as const) add(flat, own(new THREE.MeshBasicMaterial({ map: soft, color: GOLD, transparent: true, opacity: .4 + k * .2, depthWrite: false })), [r * 2, 1, r * 2], [X(a), .03, Z(a)], 1)
    // Props go only where they cover neither the path nor a pad, seen from the camera.
    const up: Point = turned ? { x: -1, y: 0 } : { x: 0, y: -1 }, placed: Point[] = []
    const free = (p: Point, gap: number) => nearLane(map, p) > gap && map.pads.every(q => Math.hypot(q.x - p.x, q.y - p.y) > gap + 14)
    const spots: Point[] = []; for (let y = 24; y < BOARD.h - 10; y += 22) for (let x = 24; x < BOARD.w - 10; x += 22) spots.push({ x, y })
    spots.sort((p, q) => hash(p.x * 3.1 + p.y) - hash(q.x * 3.1 + q.y))
    const put = (kinds: Model[], count: number, gap: number, reach: number) => { let n = 0; for (const p of spots) { if (n >= count) break; if (!free(p, gap) || placed.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 84)) continue; if (reach && ![20, 40, 60].every(k => k > reach || free({ x: p.x + up.x * k, y: p.y + up.y * k }, 36))) continue; placed.push(p); const o = new THREE.Group(); o.position.set(X(p), 0, Z(p)); o.rotation.y = (hash(p.x + p.y) - .5) * .3; figure(kinds[n % kinds.length], o); room.add(o); n++ } }
    put(theme.tall.map(t => own2(build(t))), 6, 50, 60); put(theme.low.map(t => own2(build(t))), 5, 50, 20)
    // Around the floor: speaker stacks at the back, the crowd in front.
    const stackModel = own2(build([['box', '#2b2440', [1.5, 1.3, 1], [0, .65, 0]], ['rod', theme.rim, [.5, .1, .5], [0, .68, .5], [Math.PI / 2, 0, 0], .03], ['rod', '#0d0a14', [.38, .14, .38], [0, .68, .5], [Math.PI / 2, 0, 0], 0], ['ball', '#fff2d2', [.13, .13, .1], [0, .68, .58], [0, 0, 0], 0]]))
    const wall = Math.min(w - 5.2, 13)
    for (const s of [-1, 1]) for (let k = 0; k < (turned ? 6 : 2); k++) { const o = new THREE.Group(); o.position.set(s * (wall / 2 + 1 + Math.floor(k / 2) * 1.7), (k % 2) * 1.35, -d / 2 - 1.1); o.rotation.x = -.35; o.scale.setScalar(1.05); figure(stackModel, o, false); room.add(o) }
    const screen = new THREE.Group(); screen.position.set(0, .1, -d / 2 - .95); screen.rotation.x = -.75; room.add(screen)
    add(box, step, [wall + .3, 3.7, .2], [0, 1.8, -.14], -3, screen); add(box, frame, [wall + .14, 3.54, .2], [0, 1.8, -.1], -2, screen); add(card, own(new THREE.MeshBasicMaterial({ map: screenTex })), [wall, 3.4, 1], [0, 1.8, .03], -1, screen); screenAt = -1
    for (let row = 0; row < 4; row++) {
      const map = own(crowdTex.clone()); map.wrapS = THREE.RepeatWrapping; map.repeat.x = (w + 30) / 17; map.offset.x = row * .31; map.needsUpdate = true
      const o = add(card, own(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, color: new THREE.Color(theme.crowd).multiplyScalar(1 - row * .2) })), [w + 30, 4.4, 1], [0, .3, d / 2 + 1.7 + row * 1.35], 4 + row); o.rotation.x = -.9; crowdRows.push(o)
    }
    for (const v of towers.values()) scene.remove(v.group); towers.clear(); seen.clear(); flyers.length = 0
    renderer.shadowMap.needsUpdate = true; fit()
  }
  const own2 = (m: Model) => { own(m.body); own(m.edge); return m }

  // --- Pads and ranges -------------------------------------------------------------
  const padTex = keep(canvasTexture(128, 128, g => { g.fillStyle = '#120a26'; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff'; g.setLineDash([24, 11.4]); g.stroke(); g.setLineDash([]); g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(41, 64); g.lineTo(87, 64); g.moveTo(64, 41); g.lineTo(64, 87); g.stroke() }))
  const padMat = glass(LIME, 1, padTex), pads = Array.from({ length: 12 }, () => { const o = new THREE.Mesh(flat, padMat); o.renderOrder = 1; scene.add(o); return o })
  const circle = keep(new THREE.RingGeometry(.955, 1, 72).rotateX(-Math.PI / 2)), disc = keep(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2))
  const rangeRing = new THREE.Mesh(circle, glass(LIME, .95)), rangeDisc = new THREE.Mesh(disc, glass(LIME, .16)); rangeRing.renderOrder = 3; rangeDisc.renderOrder = 2; rangeRing.position.y = rangeDisc.position.y = .06; scene.add(rangeRing, rangeDisc)
  const lives = [0, 1, 2, 3, 4, 5].map(() => { const g = new THREE.Group(), a = new THREE.Mesh(circle, glass('#ff5fb2', .95)), b = new THREE.Mesh(disc, glass('#ff5fb2', .16)); a.renderOrder = 3; b.renderOrder = 2; g.add(a, b); g.visible = false; scene.add(g); return g })
  const jams = [0, 1, 2, 3, 4, 5].map(() => { const g = new THREE.Group(), r = new THREE.Mesh(circle, glass('#ff3b5c', .9)), c = new THREE.Mesh(disc, glass('#ff3b5c', .2)); r.renderOrder = 3; c.renderOrder = 2; g.add(r, c); g.position.y = .07; scene.add(g); return g })

  // --- Towers ------------------------------------------------------------------------
  type TowerView = { group: THREE.Group; key: string; base: THREE.Mesh; baseEdge: THREE.Mesh; head: THREE.Group; headBody: THREE.Mesh; headEdge: THREE.Mesh; kind: TowerModel['kind']; headY: number; yaw: number; shot: number; fired: number; born: number }
  const towers = new Map<number, TowerView>(), towerModels = new Map<string, TowerModel>()
  function towerView(d: Defense, at: Point, now: number, fresh: boolean): TowerView {
    const key = `${d.type}-${d.level}-${d.branch ?? ''}`; let m = towerModels.get(key)
    if (!m) { m = buildTower(d.type, d.level, d.branch); model(m.base); model(m.head); towerModels.set(key, m) }
    const group = new THREE.Group(), head = new THREE.Group(); group.position.set(X(at), 0, Z(at)); group.rotation.x = -.16; group.add(head); head.position.y = m.headY; scene.add(group)
    const base = figure(m.base, group), top = figure(m.head, head); renderer.shadowMap.needsUpdate = true
    return { group, key, base: base.b, baseEdge: base.e, head, headBody: top.b, headEdge: top.e, kind: m.kind, headY: m.headY, yaw: .5, shot: d.shotAt, fired: -9, born: fresh ? now : -9 }
  }

  // --- The crowd that wants in: one instanced mesh per character ------------------------
  const cast = Object.fromEntries(TYPES.map(t => { const m = model(build(CROWD[t].parts)); return [t, { body: crowdMesh(m.body, paint.body, MAX), edge: crowdMesh(m.edge, paint.edge, MAX), n: 0 }] })) as Record<EnemyType, { body: THREE.InstancedMesh; edge: THREE.InstancedMesh; n: number }>
  // The bouncer is never lost in his own crowd: he is painted last, over whoever stands in front.
  const chiefs = [cast.segurata, cast.vecino, cast.promotor]
  for (const [o, order] of chiefs.flatMap(c => [[c.body, 22], [c.edge, 23]] as const)) { const over = keep((o.material as THREE.Material).clone()); over.transparent = true; over.onBeforeCompile = (o.material as THREE.Material).onBeforeCompile; over.customProgramCacheKey = (o.material as THREE.Material).customProgramCacheKey; o.material = over; o.renderOrder = order }
  for (const c of chiefs) c.body.onBeforeRender = () => { if (!c.body.count) return; renderer.state.buffers.depth.setMask(true); renderer.clearDepth() }
  const marker = new THREE.Mesh(keep(new THREE.ConeGeometry(.42, .62, 4).rotateX(Math.PI)), keep(new THREE.MeshBasicMaterial({ color: '#ff2f4e', transparent: true, depthTest: false }))), markerEdge = new THREE.Mesh(marker.geometry, keep(new THREE.MeshBasicMaterial({ color: '#fff8e6', transparent: true, depthTest: false })))
  marker.renderOrder = 25; markerEdge.renderOrder = 24; markerEdge.scale.setScalar(1.35); const pointer = new THREE.Group(); pointer.add(markerEdge, marker); pointer.visible = false; scene.add(pointer)
  const bossRing = new THREE.Mesh(circle, glass('#ff2f4e', 1)); bossRing.renderOrder = 4; bossRing.matrixAutoUpdate = false; bossRing.visible = false; scene.add(bossRing); let crowding = 1
  const balloonModel = model(build(BALLOON)), balloons = crowdMesh(balloonModel.body, paint.body, 48), balloonEdges = crowdMesh(balloonModel.edge, paint.edge, 48), balloonTones = BALLOONS.map(b => new THREE.Color(b.tone))
  const footModel = model(build(FOOT)), feet = crowdMesh(footModel.body, paint.body, MAX * 2), feetEdge = crowdMesh(footModel.edge, paint.edge, MAX * 2)
  const blobs = crowdMesh(flat, glass(0x05030a, .55, soft), MAX * 2, 1), wires = crowdMesh(circle, glass('#7df3ff', .95), MAX, 2)
  const hpBack = crowdMesh(card, keep(new THREE.MeshBasicMaterial({ color: 0x0b0716, transparent: true, depthTest: false, depthWrite: false })), MAX, 20), hpFill = crowdMesh(card, keep(new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false })), MAX, 21)
  const shoes = Object.fromEntries(TYPES.map(t => [t, new THREE.Color(CROWD[t].shoe)])) as Record<EnemyType, THREE.Color>
  type Seen = { x: number; z: number; yaw: number; hp: number; hit: number; tick: number }
  const seen = new Map<number, Seen>(); let tick = 0
  const flyers: { type: EnemyType; x: number; z: number; vx: number; vz: number; born: number; spin: number }[] = []
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), LEAN = new THREE.Quaternion(), T = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ'), F = new THREE.Vector3()
  const HIT = new THREE.Color(2.2, 2.2, 2.2), COLD = new THREE.Color('#8fe6ff')
  // A stampede is many people, not one: each one gets a slightly different paint.
  const MOB = [WHITE, new THREE.Color(1.75, 1.15, .7), new THREE.Color(1.1, .75, 1.7), new THREE.Color(.75, .7, .8), new THREE.Color(1.8, .85, 1.1)]

  // --- Shots, rings, sparks -----------------------------------------------------------
  const hoop = keep(new THREE.TorusGeometry(1, .2, 6, 18)), notes = crowdMesh(hoop, keep(new THREE.MeshBasicMaterial()), 90, 5)
  type Shot = { from: THREE.Vector3; to: THREE.Vector3; born: number; tone: THREE.Color; size: number; done: boolean }
  const shots: Shot[] = []
  const beams = Array.from({ length: 24 }, () => { const o = new THREE.Mesh(keep(new THREE.BoxGeometry(1, 1, 1)), glass('#bff8ff', 1, null, true)); o.visible = false; o.renderOrder = 7; scene.add(o); return { o, born: -9 } }); let beamNext = 0
  const beam = (from: THREE.Vector3, to: THREE.Vector3, tone: THREE.ColorRepresentation, now: number) => { const b = beams[beamNext++ % beams.length]; b.born = now; b.o.position.lerpVectors(from, to, .5); b.o.lookAt(to); b.o.scale.set(.2, .2, from.distanceTo(to)); b.o.material.color.set(tone) }
  const waves = Array.from({ length: 26 }, () => { const o = new THREE.Mesh(keep(new THREE.RingGeometry(.82, 1, 48).rotateX(-Math.PI / 2)), glass('#ffffff', 0, null, true)); o.visible = false; o.renderOrder = 3; scene.add(o); return { o, born: 0, size: 1, life: .45 } }); let waveNext = 0
  const wave = (x: number, z: number, tone: THREE.ColorRepresentation, size: number, now: number, life = .45) => { const v = waves[waveNext++ % waves.length]; v.o.position.set(x, .09, z); v.o.material.color.set(tone); v.born = now; v.size = size; v.life = life; v.o.visible = true }
  const sparks = Array.from({ length: SPARKS }, () => ({ vx: 0, vy: 0, vz: 0, life: 0, max: 1, color: new THREE.Color() })); let sparkNext = 0
  const sparkPos = new Float32Array(SPARKS * 3).fill(-99), sparkCol = new Float32Array(SPARKS * 3), sparkGeo = keep(new THREE.BufferGeometry())
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3))
  const points = new THREE.Points(sparkGeo, keep(new THREE.PointsMaterial({ size: .2, vertexColors: true }))); points.frustumCulled = false; scene.add(points)
  const burst = (x: number, y: number, z: number, count: number, tones: readonly string[], speed: number, lift: number) => { for (let i = 0; i < (reduced ? count / 3 : count); i++) { const k = sparkNext++ % SPARKS, s = sparks[k], a = Math.random() * 6.283, v = speed * (.35 + Math.random() * .65); s.vx = Math.cos(a) * v; s.vz = Math.sin(a) * v; s.vy = lift * (.5 + Math.random() * .7); s.life = s.max = .4 + Math.random() * .45; s.color.set(tones[i % tones.length]); sparkPos.set([x, y, z], k * 3) } }
  const PARTY = ['#ff2fb0', '#ffe03a', '#2fd0ff', '#d9ff3d', '#ffffff']

  const mike = new THREE.Group(); figure(model(build(MIKE)), mike, false); mike.visible = false; scene.add(mike); let mikeAt = -9
  let gloom = 0, shake = 0, punch = 0, clock = 0, slow = 1 / 60, frames = 0

  // --- Camera: the largest board that fits between the bars ------------------------------
  let distance = 40; const corner = new THREE.Vector3(), rest = new THREE.Vector3()
  function fit() {
    const w = wide(), d = deep(), tilt = (turned ? 55 : 60) * Math.PI / 180
    camera.aspect = W / H; camera.clearViewOffset()
    const freeW = Math.max(.1, (W - insets.left - insets.right) / W * 2), freeH = Math.max(.1, (H - insets.top - insets.bottom) / H * 2)
    let low = 5, high = 280, box = [0, 0, 0, 0]
    for (let i = 0; i < 26; i++) {
      distance = (low + high) / 2; camera.position.set(0, Math.sin(tilt) * distance, Math.cos(tilt) * distance); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
      box = [9, -9, 9, -9]
      for (const x of [-w / 2 - .4, w / 2 + .4]) for (const z of [-d / 2 - .4, d / 2 + .4]) for (const y of [0, z < 0 ? 1.5 : .2]) { corner.set(x, y, z).project(camera); box = [Math.min(box[0], corner.x), Math.max(box[1], corner.x), Math.min(box[2], corner.y), Math.max(box[3], corner.y)] }
      if (box[1] - box[0] > freeW || box[3] - box[2] > freeH) low = distance; else high = distance
    }
    // Spare height goes to the big screen at the back more than to the crowd.
    const spare = Math.max(0, freeH - (box[3] - box[2])), cx = (box[0] + box[1]) / 2, cy = (box[2] + box[3]) / 2 + spare * .16, wantX = (insets.left - insets.right) / W, wantY = (insets.bottom - insets.top) / H
    camera.setViewOffset(W, H, (cx - wantX) * W / 2, -(cy - wantY) * H / 2, W, H); rest.copy(camera.position)
  }

  let golden: ReadonlySet<DefenseType> | undefined
  function drawTowers(g: DropState, now: number, dt: number) {
    const map = MAPS[g.difficulty], silent = g.phase === 'wave' || g.phase === 'paused' ? jammedPads(g) : new Set<number>(), standing = new Set(g.defenses.map(d => d.pad))
    for (const [pad, v] of towers) if (!standing.has(pad)) { scene.remove(v.group); towers.delete(pad); renderer.shadowMap.needsUpdate = true; burst(v.group.position.x, .5, v.group.position.z, 16, ['#fff8e6', GOLD], 3, 4) }
    for (const d of g.defenses) {
      const at = map.pads[d.pad], key = `${d.type}-${d.level}-${d.branch ?? ''}`; let v = towers.get(d.pad)
      if (!v || v.key !== key) {
        const old = v; if (old) scene.remove(old.group); v = towerView(d, at, now, clock > 0 && (Boolean(old) || g.elapsed > 0) && !restoring)
        if (old) v.yaw = old.yaw; towers.set(d.pad, v)
        if (v.born === now) { burst(X(at), .6, Z(at), d.level === 4 ? 70 : 24, d.level === 4 ? PARTY : ['#ffffff', d.branch ? BRANCH_TONE[d.branch] : LIME], d.level === 4 ? 6 : 4, 5); wave(X(at), Z(at), d.branch ? BRANCH_TONE[d.branch] : LIME, d.level === 4 ? 6 : 2.4, now); if (d.level === 4) punch = 1 }
      }
      const st = defenseStats(d), off = silent.has(d.pad) && !st.loud, x = v.group.position.x, z = v.group.position.z
      v.base.material = v.headBody.material = off ? paint.off : paint.body; v.headEdge.material = off ? paint.alarm : paint.edge; v.baseEdge.material = off ? paint.alarm : golden?.has(d.type) ? paint.gold : paint.edge
      if (d.shotAt !== v.shot) {
        v.shot = d.shotAt
        if (d.shotAt > 0) {
          v.fired = now
          if (d.type === 'altavoz' || d.type === 'laser') for (const id of d.targets ?? (d.target === null ? [] : [d.target])) {
            const e = seen.get(id); if (!e) continue
            const yaw = Math.atan2(e.x - x, e.z - z); v.yaw = yaw
            const from = new THREE.Vector3(x + Math.sin(yaw) * TOWER * .8, .95, z + Math.cos(yaw) * TOWER * .8), to = new THREE.Vector3(e.x, .7, e.z)
            if (d.type === 'laser') {
              // The beam runs past its target, to its reach or to the edge of the floor.
              const dx = Math.sin(yaw), dz = Math.cos(yaw), wall = Math.min(dx ? (wide() / 2 * Math.sign(dx) - x) / dx : 99, dz ? (deep() / 2 * Math.sign(dz) - z) / dz : 99), end = Math.max(1, Math.min(wall, st.beam / U)), tone = d.branch === 'a' ? LIME : d.branch === 'b' ? '#5ff0ff' : '#39e6a0'
              from.y = to.y = .85; to.x = x + dx * end; to.z = z + dz * end; beam(from, to, tone, now); burst(e.x, .8, e.z, 4, [tone, '#ffffff'], 3, 3)
            }
            else if (st.loud) { beam(from, to, '#bff8ff', now); burst(e.x, .7, e.z, 5, ['#bff8ff', '#ffffff'], 3, 3) }
            else if (shots.length < 30) shots.push({ from, to, born: now, tone: new THREE.Color(d.branch ? BRANCH_TONE[d.branch] : '#ffd23f'), size: .2 + d.level * .05, done: false })
          }
          else if (d.type === 'luz') { const tone = d.branch === 'b' ? '#ffd23f' : d.branch === 'a' ? '#d9ff3d' : '#ff5fc0'; wave(x, z, tone, st.range / U, now, .42); if (d.level > 2) wave(x, z, '#ffffff', st.range / U * .7, now, .34) }
          else if (d.type === 'taquilla') { wave(x, z, GOLD, 1.7, now, .35); burst(x, 1.6, z, 6, [GOLD, '#fff2a8'], 1.6, 5) }
          else { wave(x, z, '#5ff0ff', st.range / U, now, .3); let n = 0; for (const e of seen.values()) if (n < 4 && Math.hypot(e.x - x, e.z - z) < st.range / U) { n++; burst(e.x, .9, e.z, 3, ['#d9ff3d', '#ffffff'], 2, 2) } }
        }
      }
      const t = now - v.fired, kick = t < .18 ? 1 - t / .18 : 0, beat = reduced ? 0 : Math.exp(-((beats) % 1) * 5)
      if (v.kind === 'aim') {
        const aim = d.target === null ? undefined : seen.get(d.target); if (aim && !off) v.yaw = turnTo(v.yaw, Math.atan2(aim.x - x, aim.z - z), ease(16, dt)); else if (g.phase === 'build') v.yaw = turnTo(v.yaw, .5 + Math.sin(now * .7 + d.pad) * .5, ease(2, dt))
        v.head.rotation.y = v.yaw; v.head.position.set(-Math.sin(v.yaw) * kick * .2, v.headY, -Math.cos(v.yaw) * kick * .2); v.head.scale.setScalar(1 + kick * .1)
      } else if (v.kind === 'beat') { if (d.branch === 'b') v.head.rotation.x = reduced ? 0 : Math.sin(t * 30) * Math.max(0, .16 - t * .3); else v.head.position.y = off ? 0 : -.2 * Math.max(0, 1 - Math.abs(t - .05) / .12) + (t > .3 ? .06 * beat : 0) }
      else v.head.position.y = off ? 0 : Math.sin(now * 3 + d.pad) * .04
      const age = now - v.born, pop = age < .4 ? 1 + Math.sin(age / .4 * Math.PI) * .3 : 1, squash = off || reduced ? 0 : beat * .025 + (v.kind === 'beat' ? kick * .08 : 0)
      v.group.scale.set(TOWER * pop * (1 + squash), TOWER * pop * (1 - squash), TOWER * pop * (1 + squash))
    }
  }

  function drawCrowd(g: DropState, now: number, dt: number, pace?: Pace) {
    tick++; for (const t of TYPES) cast[t].n = 0
    pointer.visible = bossRing.visible = false; let foot = 0, blob = 0, wired = 0, bars = 0, jam = 0, live = 0, air = 0; const shown: { x: number; z: number }[] = []
    // A full path: everyone shrinks a little, so they are people in a queue and not one pile.
    const want = 1 - Math.min(.24, Math.max(0, g.enemies.length - 8) * .016); crowding = clock ? crowding + (want - crowding) * ease(3, dt) : want
    const put = (type: EnemyType, tone: THREE.Color) => { const c = cast[type]; if (c.n >= MAX) return; c.body.setMatrixAt(c.n, M); c.edge.setMatrixAt(c.n, M); c.body.setColorAt(c.n, tone); c.n++ }
    const shadow = (x: number, z: number, r: number) => { if (blob >= MAX * 2) return; M.makeScale(r * 2, 1, r * 2).setPosition(x, .03, z); blobs.setMatrixAt(blob++, M) }
    for (const v of towers.values()) shadow(v.group.position.x + .1, v.group.position.z + .12, 1.35)
    for (const real of g.enemies) {
      const was = pace?.before.get(real.id), e = was === undefined ? real : { ...real, distance: was + (real.distance - was) * pace!.share }
      const p = enemyPoint(g, e), ahead = enemyPoint(g, { lane: e.lane, distance: e.distance + 10 }), info = CROWD[e.type], boss = Boolean(ENEMIES[e.type].boss)
      const dx = X(ahead) - X(p), dz = Z(ahead) - Z(p), l = Math.hypot(dx, dz) || 1, side = boss ? 0 : ((e.id * .618034 % 1) * 2 - 1) * (e.cheap ? .66 : .5)
      const x = X(p) - dz / l * side, z = Z(p) + dx / l * side, stunned = e.stunUntil > g.elapsed, slowed = e.slowUntil > g.elapsed, want = Math.atan2(dx, dz)
      let s = seen.get(e.id); if (!s) { s = { x, z, yaw: want, hp: e.hp, hit: -9, tick }; seen.set(e.id, s) }
      if (e.hp < s.hp - .01) s.hit = now; s.hp = e.hp; s.x = x; s.z = z; s.tick = tick; s.yaw = turnTo(s.yaw, want, ease(10, dt))
      // Steps follow the distance walked, so slowed people really walk slower.
      const stride = e.distance / (boss ? 13 : 9) + e.id, moving = stunned || reduced ? 0 : 1, swing = Math.sin(stride) * moving, hurt = Math.max(0, 1 - (now - s.hit) / .12), k = info.scale * CROWD_SIZE * (boss ? 1 : crowding) * (e.cheap ? .8 : 1)
      const hop = info.step ? Math.abs(Math.cos(stride)) * .09 * moving * k : 0, tone = hurt > .3 ? HIT : stunned ? COLD : e.cheap ? MOB[e.id % MOB.length] : WHITE
      E.set(0, s.yaw, stunned ? Math.sin(now * 16 + e.id) * .12 : swing * .1); Q.setFromEuler(E).premultiply(LEAN)
      M.compose(T.set(x, hop + .02, z), Q, S.set(k * (1 + hurt * .1), k * (1 - hurt * .08), k * (1 + hurt * .1))); put(e.type, tone)
      if (info.step) for (const f of [-1, 1]) { if (foot >= MAX * 2) break; const a = stride + (f > 0 ? Math.PI : 0); F.set(f * .17 * k * (boss ? 1.2 : 1), Math.max(0, Math.sin(a)) * .12 * k * moving, Math.cos(a) * info.step * k * moving).applyAxisAngle(T.set(0, 1, 0), s.yaw); E.set(0, s.yaw, 0); M.compose(T.set(x + F.x, F.y, z + F.z), Q.setFromEuler(E), S.setScalar(k)); feet.setMatrixAt(foot, M); feetEdge.setMatrixAt(foot, M); feet.setColorAt(foot++, shoes[e.type]) }
      shadow(x, z, .55 * k)
      if ((slowed || stunned) && wired < MAX) { M.makeScale(.52 * k, 1, .52 * k).setPosition(x, .05, z); wires.setMatrixAt(wired++, M) }
      if (boss && !pointer.visible) { pointer.visible = true; pointer.position.set(x, 2.75 * k + (reduced ? 0 : Math.abs(Math.sin(now * 4)) * .25), z) }
      if (e.type === 'influencer' && live < lives.length) { const o = lives[live++]; o.visible = true; o.scale.set(TUNE.live / U, 1, TUNE.live / U); o.position.set(x, .07, z); o.children[0].scale.setScalar(reduced ? 1 : .94 + Math.sin(now * 7) * .06) }
      for (let i = 0; i < (e.guard ?? 0) && air < 48; i++) { const b = BALLOONS[i % BALLOONS.length], sway = reduced ? 0 : Math.sin(now * 2.4 + i * 1.7 + e.id) * .06; F.set((b.at[0] + sway) * k, (b.at[1] - .1) * k, b.at[2] * k); M.compose(T.set(x + F.x, F.y, z + F.z), LEAN, S.setScalar(k * 1.15)); balloons.setMatrixAt(air, M); balloonEdges.setMatrixAt(air, M); balloons.setColorAt(air++, balloonTones[i % BALLOONS.length]) }
      const walkie = ENEMIES[e.type].jam; if (walkie && jam < jams.length) { const j = jams[jam++]; j.visible = true; j.scale.set(walkie / U, 1, walkie / U); j.position.set(x, .07, z); j.children[1].scale.setScalar(reduced ? 1 : .5 + (now * .8 % 1) * .5) }
      if (boss) { M.makeScale(1.05 * k, 1, 1.05 * k).setPosition(x, .08, z); bossRing.matrix.copy(M); bossRing.visible = true }
      // One bar for each knot of people: the one in front, who is the one about to get in, speaks for the rest.
      if (!boss && e.hp < e.maxHp && !(e.cheap && e.hp > e.maxHp * .5) && bars < MAX && !shown.some(b => Math.abs(b.x - x) < .85 && Math.abs(b.z - z) < .5)) {
        shown.push({ x, z })
        const share = Math.max(0, e.hp / e.maxHp), w = .8 * k, y = 1.72 * k + .12
        M.compose(T.set(x, y, z), camera.quaternion, S.set(w + .08, .2, 1)); hpBack.setMatrixAt(bars, M); F.set(-(1 - share) * w / 2, 0, 0).applyQuaternion(camera.quaternion)
        M.compose(T.set(x + F.x, y + F.y, z + F.z), camera.quaternion, S.set(Math.max(.01, w * share), .12, 1)); hpFill.setMatrixAt(bars, M); hpFill.setColorAt(bars++, tint.set(share > .5 ? '#a8f03a' : share > .25 ? '#ffb627' : '#ff3b5c'))
      }
    }
    for (const [id, s] of seen) if (s.tick !== tick) seen.delete(id)
    for (let i = jam; i < jams.length; i++) jams[i].visible = false
    for (let i = live; i < lives.length; i++) lives[i].visible = false
    // Thrown out: they fly off the path spinning.
    for (let i = flyers.length - 1; i >= 0; i--) { const f = flyers[i], t = now - f.born; if (t > .7 || t < 0) { flyers.splice(i, 1); continue } const k = CROWD[f.type].scale * CROWD_SIZE * Math.min(1, (.7 - t) * 4); E.set(t * f.spin, f.spin, t * f.spin * .6); M.compose(T.set(f.x + f.vx * t, .3 + t * 8 - t * t * 10, f.z + f.vz * t), Q.setFromEuler(E), S.setScalar(k)); put(f.type, t < .06 ? HIT : WHITE) }
    const finish = (o: THREE.InstancedMesh, n: number) => { o.count = n; if (!n) return; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true }
    for (const t of TYPES) { finish(cast[t].body, cast[t].n); finish(cast[t].edge, cast[t].n) }
    finish(feet, foot); finish(feetEdge, foot); finish(blobs, blob); finish(balloons, air); finish(balloonEdges, air); finish(wires, wired); finish(hpBack, bars); finish(hpFill, bars)
  }

  function drawShots(now: number) {
    let n = 0
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i], t = (now - s.born) / .14
      if (t >= 1 && !s.done) { s.done = true; burst(s.to.x, s.to.y, s.to.z, 6, [`#${s.tone.getHexString()}`, '#ffffff'], 3, 3) }
      if (t > 1.5) { shots.splice(i, 1); continue }
      Q.setFromUnitVectors(F.set(0, 0, 1), T.subVectors(s.to, s.from).normalize())
      for (let k = 0; k < 3; k++) { const u = t - k * .2; if (u < 0 || u > 1 || n >= 90) continue; M.compose(T.lerpVectors(s.from, s.to, u), Q, S.setScalar(s.size * (.7 + u * 1.1 - k * .15))); notes.setMatrixAt(n, M); notes.setColorAt(n++, s.tone) }
    }
    notes.count = n; notes.instanceMatrix.needsUpdate = true; if (notes.instanceColor) notes.instanceColor.needsUpdate = true
    for (const b of beams) { const t = (now - b.born) / .16; b.o.visible = t >= 0 && t < 1; if (b.o.visible) { b.o.material.opacity = 1 - t; b.o.scale.x = b.o.scale.y = .24 * (1 - t * .7) } }
  }

  function drawFloor(g: DropState, now: number) {
    if (!tiles || (now - tilesAt < .05 && now >= tilesAt)) return
    tilesAt = now; const beat = reduced ? 0 : beats, step = Math.floor(beat), fall = 1 - (beat - step), night = g.difficulty, hot = g.phase === 'wave' ? 1 : .55
    for (let i = 0; i < tileW * tileH; i++) {
      const x = i % tileW, y = Math.floor(i / tileW); tint.copy((x + y) % 2 ? floorA : floorB); let force = 0, which = 0
      if (night === 'tranquila') { force = Math.max(0, Math.sin(x * .7 + y * .45 + now * 1.5) * Math.sin(x * .31 - y * .6 + now * .9) - .35) * .75 }
      else if (night === 'lleno') { const far = Math.abs(y - x * .5 + 4 - (now * 5) % 42); force = Math.max(0, 1 - far / 1.6) * .5; which = Math.floor(now * 5 / 42) }
      else { const r = hash(i * 1.37 + step * 5.1); if (r > .84) { force = (r - .5) * fall; which = Math.floor(r * 997) } }
      if (force > 0) tint.lerp(pulses[which % pulses.length], Math.min(.55, force * hot)); tiles.setColorAt(i, tint)
    }
    tiles.instanceColor!.needsUpdate = true
  }

  let restoring = false, lastNight = ''
  return {
    resize(width, height, next) {
      W = Math.max(1, width); H = Math.max(1, height); insets = next; renderer.setSize(W, H, false)
      const lie = (W - next.left - next.right) / Math.max(1, H - next.top - next.bottom) > 1.02
      if (lie !== turned) { turned = lie; if (roomKey) { roomKey = `${lastNight}:${turned}`; restoring = true; buildRoom(lastNight as DropDifficulty) } }
      if (roomKey) fit()
    },
    project(p, height = 0) { corner.set(X(p), height, Z(p)).project(camera); return { x: (corner.x + 1) / 2 * W, y: (1 - corner.y) / 2 * H } },
    event(e, g) {
      const now = clock, vip = MAPS[g.difficulty].vip
      if (e.kind === 'kill') {
        const x = X(e), z = Z(e), a = Math.random() * 6.283, boss = Boolean(ENEMIES[e.type].boss)
        if (flyers.length < 16 && !reduced) flyers.push({ type: e.type, x, z, vx: Math.cos(a) * 3.5, vz: Math.sin(a) * 3.5, born: now, spin: (Math.random() > .5 ? 1 : -1) * 11 })
        burst(x, .8, z, boss ? 90 : 10, PARTY, boss ? 8 : 3.5, boss ? 9 : 5); if (boss) { for (const s of [3, 6, 11]) wave(x, z, '#ffd23f', s, now + s * .02, .7); shake = .45; punch = 1.2 }
      } else if (e.kind === 'leak') { shake = Math.max(shake, .3); wave(X(vip), Z(vip), '#ff3b5c', 5, now, .7); burst(X(vip), .7, Z(vip), 20, ['#ff3b5c', '#ffffff'], 4, 4) }
      else if (e.kind === 'boss') { shake = .35; punch = .8 }
      else if (e.kind === 'mike') { mikeAt = now; shake = .5; punch = 1.2; for (const [i, s] of [5, 10, 16].entries()) wave(0, 0, i % 2 ? '#ffffff' : '#2fd0ff', s, now + .22 + i * .1, .8); burst(0, .5, 0, 70, PARTY, 8, 7) }
      else if (e.kind === 'clear' || e.kind === 'won') { for (let i = 0; i < (e.kind === 'won' ? 9 : 4); i++) burst((hash(i + 3) - .5) * wide(), 1, (hash(i + 31) - .5) * deep(), 34, PARTY, 5, 9); punch = Math.max(punch, .6) }
    },
    render(g, view, now, dt, pace) {
      golden = view.gold
      const key = `${g.difficulty}:${turned}`; if (key !== roomKey) { roomKey = key; lastNight = g.difficulty; restoring = true; buildRoom(g.difficulty) }
      if (pace?.beats !== undefined) drift = pace.beats - now * BPM / 60
      beats = now * BPM / 60 + drift
      clock = now; const map = MAPS[g.difficulty], beat = reduced ? .3 : Math.exp(-((beats) % 1) * 4), mikeOn = g.mikeUntil > g.elapsed && g.phase !== 'won' && g.phase !== 'lost'
      LEAN.setFromAxisAngle(T.set(1, 0, 0), -.42)
      // Blackout: the lights go down and stay down until the wave is over.
      gloom += ((isDark(g) ? 1 : 0) - gloom) * (dt ? ease(4, dt) : 1); hemi.intensity = 1.9 - gloom * 1.25; sun.intensity = 2.2 - gloom * 1.7
      drawFloor(g, now); drawScreen(g, now); drawTowers(g, now, dt); restoring = false; drawCrowd(g, now, dt, pace); drawShots(now)
      if (pathTex && !reduced) pathTex.offset.x = -(now * .45) % 1
      const theme = THEMES[g.difficulty]; frame?.color.set(theme.rim).multiplyScalar(.82 + beat * .18)
      crowdRows.forEach((o, i) => { o.position.y = .1 + (reduced ? 0 : Math.abs(Math.sin(beats * Math.PI + i * 1.1)) * .32) })
      const busy = new Set(g.defenses.map(d => d.pad))
      padMat.color.set(view.canPay ? LIME : '#9a8fc0')
      pads.forEach((o, i) => { const p = map.pads[i]; o.visible = Boolean(p) && !busy.has(i); if (!o.visible) return; o.position.set(X(p), .05, Z(p)); const s = 1.34 * (view.plan?.pad === i ? 1.3 : view.hint && !view.plan ? 1.12 + Math.sin(now * 6 + i * .5) * .1 : 1); o.scale.set(s, 1, s) })
      const plan = view.plan, focus = plan || view.focus === null ? undefined : g.defenses.find(d => d.pad === view.focus); rangeRing.visible = rangeDisc.visible = Boolean(focus || plan)
      const spot: Pick<Defense, 'pad' | 'type' | 'level' | 'branch'> | null = plan ? { ...plan, level: 1 } : focus ?? null
      if (spot) { const p = map.pads[spot.pad], r = reachOf(g, spot, defenseStats(spot).range) / U; for (const o of [rangeRing, rangeDisc]) { o.position.x = X(p); o.position.z = Z(p); o.scale.set(r, 1, r); o.material.color.set(plan && !view.canPay ? '#ff5d73' : spot.branch ? BRANCH_TONE[spot.branch] : LIME) } }
      mike.visible = mikeOn; if (mikeOn) { const t = now - mikeAt, land = Math.max(0, 1 - t / .22), left = (g.mikeUntil - g.elapsed) / 1000, k = 2.7 * Math.min(1, left * 5); mike.position.set(0, land * 9 + (reduced ? 0 : Math.abs(Math.sin(now * 9)) * .16), .6); mike.rotation.set(-.42, Math.sin(now * 5) * .22, 0); mike.scale.set(k, k * (t > .22 && t < .36 ? .82 : 1), k) }
      for (let i = 0; i < SPARKS; i++) { const s = sparks[i]; if (s.life <= 0) continue; s.life -= dt; const k = i * 3; if (s.life <= 0) { sparkPos[k + 1] = -99; continue } s.vy -= 14 * dt; sparkPos[k] += s.vx * dt; sparkPos[k + 1] = Math.max(.08, sparkPos[k + 1] + s.vy * dt); sparkPos[k + 2] += s.vz * dt; sparkCol[k] = s.color.r; sparkCol[k + 1] = s.color.g; sparkCol[k + 2] = s.color.b }
      sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = true
      for (const v of waves) { if (!v.o.visible) continue; const k = (now - v.born) / v.life; if (k >= 1) { v.o.visible = false; continue } const q = 1 - (1 - Math.max(0, k)) ** 2, s = .15 + q * (v.size - .15); v.o.scale.set(s, 1, s); v.o.material.opacity = k < 0 ? 0 : (1 - k) * .85 }
      shake = Math.max(0, shake - dt * 1.4); punch = Math.max(0, punch - dt * 2.6); const sh = reduced ? 0 : shake, zoom = reduced ? 0 : punch * .02
      camera.position.set(rest.x + (hash(now * 61) - .5) * sh, rest.y * (1 - zoom), rest.z * (1 - zoom) + (hash(now * 67) - .5) * sh)
      renderer.render(scene, camera); measure(dt)
    },
    dispose() {
      el.removeEventListener('webglcontextlost', lost); roomTrash.forEach(o => o.dispose()); trash.forEach(o => o.dispose()); disposeLibrary(); sun.shadow.map?.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove()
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
