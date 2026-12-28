import * as THREE from 'three'
import { createActor, createBoss, type Actor, type BossView } from './actors3d'
import { createHeld, type Held } from './arsenal3d'
import { EYE, ROOF, type Fx, type Night, type Prop, type View } from './engine'
import { createKit, CREAM, INK, paint } from './kit3d'
import { ENEMIES, ROOMS, WEAPONS, type EnemyKind, type WeaponId } from './rooms'
import { BPM } from './audio'
import { createRubble, type Rubble } from './rubble3d'

/**
 * LA NOCHE in first person: a club stage you take apart. The camera never turns, so a point of the
 * screen is always the same tangent for the rules (engine.ts) and for the picture.
 */
export type Insets = { top: number; bottom: number }
export type Stage = {
  view: View
  resize: (width: number, height: number, insets: Insets) => void
  render: (g: Night, now: number, dt: number) => void
  /** Draw calls and triangles of the last picture. */
  cost: () => { calls: number; triangles: number }
  effect: (fx: Fx, g: Night) => void
  /** Screen point to tangents, and back. */
  aim: (px: number, py: number) => { x: number; y: number }
  project: (x: number, y: number) => { x: number; y: number }
  point: (x: number, y: number) => void
  dispose: () => void
}
const DEPTH = 27, SHARDS = 220, SPARKS = 260
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
const beatAt = (now: number) => { const b = now * BPM / 60; return Math.exp(-(b - Math.floor(b)) * 4) }

export function createStage(host: HTMLElement, options: { reduced: boolean; lite: boolean; onLost: () => void }): Stage | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }) } catch { return null }
  const { reduced } = options, gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = /swiftshader|llvmpipe|software|softpipe/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''))
  // Without a GPU keep the game fluid. ?noche3d=full forces the full look for reference screenshots.
  const full = new URLSearchParams(location.search).get('noche3d') === 'full'
  let ratio = software && !full ? .5 : Math.min(window.devicePixelRatio || 1, options.lite ? 1 : 2)
  const crowdSize = options.lite || software && !full ? 26 : 64
  renderer.setPixelRatio(ratio); renderer.autoClear = false; renderer.info.autoReset = false
  const el = renderer.domElement; el.className = 'noche-canvas'; el.setAttribute('aria-hidden', 'true'); host.prepend(el)
  const lost = (e: Event) => { e.preventDefault(); options.onLost() }; el.addEventListener('webglcontextlost', lost)

  const kit = createKit(), { keep, toon, light, geo, mesh, solid, tex, sticker } = kit
  const scene = new THREE.Scene(), hands = new THREE.Scene(), fog = new THREE.Fog(0x000000, 16, 46); scene.fog = fog; scene.background = new THREE.Color(0)
  const camera = new THREE.PerspectiveCamera(80, 1, .1, 90); camera.position.set(0, EYE, 0)
  const lights = (to: THREE.Scene) => { const hemi = new THREE.HemisphereLight(0xffffff, 0x7a4a9a, 2.1), sun = new THREE.DirectionalLight(0xfff1dd, 2.1); sun.position.set(-5, 9, 8); to.add(hemi, sun, sun.target); return { hemi, sun } }
  const lamp = lights(scene); lights(hands)
  const view: View = { x: .44, low: -.5, high: .6, half: 10.5 }
  let W = 1, H = 1, k = 400, horizon = 1, gunY = -1, landscape = false, clock = 0, shake = 0, roomKey = ''

  // --- The room: rebuilt for each room and each screen shape ---------------------
  type PropView = { prop: Prop; group: THREE.Group; whole: THREE.Object3D; broken: THREE.Object3D; hitAt: number; /** Parts that fall from their place once broken, with the box around them. */ loose: { o: THREE.Object3D; size: [number, number, number] }[]; tick?: (now: number, beat: number, alive: boolean) => void }
  let room = new THREE.Group(), own: { dispose: () => void }[] = [], props: PropView[] = [], tiles: THREE.InstancedMesh | null = null, columns = 0, moving: ((now: number, beat: number) => void)[] = []
  const mine = <T extends { dispose: () => void }>(o: T): T => { own.push(o); return o }
  const wallC = new THREE.Color(), floorC = new THREE.Color(), neonC = new THREE.Color(), accentC = new THREE.Color(), c1 = new THREE.Color(), c2 = new THREE.Color()
  const glow = (color: THREE.ColorRepresentation, opacity: number, map: THREE.Texture | null = null) => { const m = mine(new THREE.MeshBasicMaterial({ color, opacity, map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); return m }
  const flat = (color: THREE.ColorRepresentation) => mine(new THREE.MeshBasicMaterial({ color }))

  function buildRoom(g: Night) {
    scene.remove(room); own.forEach(o => o.dispose()); own = []; props = []; moving = []
    room = new THREE.Group(); scene.add(room); const theme = ROOMS[g.room], half = view.half, open = theme.name === 'LA TERRAZA'
    wallC.set(theme.wall); floorC.set(theme.floor); neonC.set(theme.neon); accentC.set(theme.accent)
    const deep = c1.copy(wallC).multiplyScalar(.32).clone(); fog.color.copy(deep); (scene.background as THREE.Color).copy(deep)
    const css = (c: THREE.Color, m = 1) => `#${c2.copy(c).multiplyScalar(m).getHexString()}`
    // Back wall: the comic burst of the cover, with its halftone dots.
    const back = mine(paint(1024, 512, c => {
      c.fillStyle = css(wallC, .8); c.fillRect(0, 0, 1024, 512); c.fillStyle = css(wallC, 1.25)
      for (let i = 0; i < 22; i += 2) { const a = i / 22 * Math.PI * 2, b = (i + 1) / 22 * Math.PI * 2; c.beginPath(); c.moveTo(512, 300); c.lineTo(512 + Math.cos(a) * 900, 300 + Math.sin(a) * 900); c.lineTo(512 + Math.cos(b) * 900, 300 + Math.sin(b) * 900); c.fill() }
      c.fillStyle = css(wallC, .42); for (let y = 0; y < 512; y += 16) for (let x = (y / 16 % 2) * 8; x < 1024; x += 16) { const far = Math.hypot(x - 512, (y - 300) * 1.4) / 620, r = Math.max(0, far - .35) * 8; if (r > .7) { c.beginPath(); c.arc(x, y, Math.min(7, r), 0, 7); c.fill() } }
    }))
    mesh(geo.plane, mine(new THREE.MeshBasicMaterial({ map: back, fog: false })), [half * 2 + 8, open ? 46 : ROOF + 3, 1], [0, open ? 12 : ROOF / 2 - .5, -DEPTH], room)
    // Side walls with ribs and neon; their lines run towards the stage.
    if (!open) for (const s of [-1, 1]) {
      const wall = mesh(geo.plane, toon(css(wallC, .62)), [DEPTH + 6, ROOF, 1], [s * half, ROOF / 2, -DEPTH / 2 + 3], room); wall.rotation.y = -s * Math.PI / 2
      for (let i = 0; i < 6; i++) solid(geo.box, css(wallC, .95), [.55, ROOF, .7], [s * (half - .2), ROOF / 2, -3 - i * 4.6], room, .07)
      for (const y of [2.6, 9.4]) mesh(geo.box, flat(theme.neon), [.14, .16, DEPTH], [s * (half - .55), y, -DEPTH / 2], room)
    } else for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const palm = new THREE.Group(); palm.position.set(s * (half - .4 + i * .3), 0, -7 - i * 5.5); room.add(palm); solid(geo.rod, 0xb5622c, [.28, 6.4, .28], [0, 3.2, 0], palm, .07); for (let j = 0; j < 7; j++) { const leaf = solid(geo.ball, j % 2 ? 0x19a86b : 0x2fd07f, [1.7, .16, .42], [0, 6.5, 0], palm, .07); leaf.rotation.set(0, j * .9, -.35); leaf.translateX(1.4) }
      moving.push(now => { palm.rotation.z = Math.sin(now * 1.1 + i + s) * .035 })
    }
    if (open) { const sun = mesh(geo.disc, flat(0xffe45c), [4.6, 4.6, .1], [0, 9.6, -DEPTH + .4], room); mesh(geo.disc, kit.shell(0xfff3d6), [4.9, 4.9, .1], [0, 9.6, -DEPTH + .5], room); moving.push((_, b) => sun.scale.setScalar(4.6 + b * .2)) }
    else {
      mesh(geo.plane, toon(css(wallC, .3)), [half * 2, DEPTH + 6, 1], [0, ROOF, -DEPTH / 2 + 3], room).rotation.x = Math.PI / 2
      // The ceiling points at the stage: beams across, neon along, and lamps that chase the beat.
      for (let i = 0; i < 6; i++) solid(geo.box, css(wallC, .8), [half * 2, .6, .7], [0, ROOF - .3, -1.5 - i * 4], room, .08)
      for (const x of [-.62, .62]) mesh(geo.box, flat(theme.accent), [.2, .1, DEPTH], [x * half * .8, ROOF - .75, -DEPTH / 2], room)
      for (let i = 0; i < 5; i++) for (const x of [-.27, .27]) {
        const lampAt: [number, number, number] = [x * half, ROOF - 1, -3.5 - i * 4], bulb = flat(theme.neon); solid(geo.cone, 0x2c2145, [.62, .55, .62], lampAt, room, .08, CREAM); mesh(geo.ball, bulb, [.42, .3, .42], [lampAt[0], lampAt[1] - .3, lampAt[2]], room)
        const on = new THREE.Color(theme.neon); moving.push((now, beat) => { bulb.color.copy(on).multiplyScalar(reduced ? .8 : (Math.floor(now * BPM / 60) + i) % 3 ? .5 : .75 + beat * .5) })
      }
    }
    // Truss for the spotlights.
    for (const y of [10.6, 11.3]) solid(geo.box, 0x8d86b8, [half * 1.8, .16, .16], [0, y, -23], room, .05); for (let i = 0; i < 13; i++) { const b = mesh(geo.box, toon(0x8d86b8), [.09, .95, .09], [(-.9 + i * .15) * half, 10.95, -23], room); b.rotation.z = i % 2 ? .75 : -.75 }
    // Stage, booth and lights at the foot.
    solid(geo.box, css(floorC, .9), [half * 1.95, 1.1, 5], [0, .55, -DEPTH + 2.6], room, .1); mesh(geo.box, flat(theme.accent), [half * 1.95, .14, .1], [0, 1.02, -DEPTH + 5.2], room)
    solid(geo.box, 0x2c2145, [5.4, 1.5, 1.3], [0, 1.9, -DEPTH + 4], room, .1, CREAM); mesh(geo.plane, sticker(flower), [1.2, 1.2, 1], [0, 1.9, -DEPTH + 4.75], room)
    for (const s of [-1, 1]) { const o = mesh(geo.rod, toon(INK), [.75, .12, .75], [s * 1.5, 2.72, -DEPTH + 4], room), l = mesh(geo.rod, toon(theme.accent), [.26, .16, .26], [s * 1.5, 2.74, -DEPTH + 4], room); moving.push(now => { o.rotation.y = l.rotation.y = now * 3 }) }
    dress(theme.name, half)
    // Dance floor.
    const size = 1.9; columns = Math.ceil(half * 2 / size); const rows = Math.ceil((DEPTH - 4.5) / size)
    tiles = mine(new THREE.InstancedMesh(mine(new THREE.PlaneGeometry(size * .93, size * .93).rotateX(-Math.PI / 2)), mine(new THREE.MeshBasicMaterial()), columns * rows)); const m = new THREE.Matrix4()
    for (let i = 0; i < columns * rows; i++) { m.makeTranslation((i % columns - (columns - 1) / 2) * size, .02, -1 - Math.floor(i / columns) * size); tiles.setMatrixAt(i, m); tiles.setColorAt(i, floorC) } room.add(tiles)
    mesh(geo.plane, flat(css(floorC, .45)), [half * 2 + 6, DEPTH + 8, 1], [0, -.02, -DEPTH / 2 + 4], room).rotation.x = -Math.PI / 2
    props = g.props.map(p => propView(p, half, theme.neon, theme.accent)); rubble?.room(walls())
    crowdColors()
  }
  /** What makes each room itself. */
  function dress(name: string, half: number) {
    const side = (draw: (s: number, i: number) => void, n = 4) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) draw(s, i) }
    if (name === 'LA PUERTA') side((s, i) => { solid(geo.rod, 0xffd21f, [.13, 2, .13], [s * (half - 2.2), 1, -6 - i * 4], room, .05); solid(geo.ball, 0xffd21f, [.24, .24, .24], [s * (half - 2.2), 2.1, -6 - i * 4], room, .05); if (i < 3) { const rope = mesh(geo.rod, toon(0xff3d33), [.11, 4, .11], [s * (half - 2.2), 1.6, -8 - i * 4], room); rope.rotation.x = Math.PI / 2 } })
    else if (name === 'EL GUARDARROPA') side((s, i) => { const x = s * (half - 1.5), z = -6 - i * 4.4; const rail = mesh(geo.rod, toon(0xd8d4ee), [.08, 3.6, .08], [x, 4.4, z], room); rail.rotation.x = Math.PI / 2; for (let j = 0; j < 4; j++) solid(geo.box, ['#38e0d0', '#ffd21f', '#ff8a2b', '#7a35d8', '#fff3d6'][(i * 3 + j) % 5], [1, 2.1, .5], [x, 3.2, z - 1.3 + j * .85], room, .06) })
    else if (name === 'LA BARRA') side((s, i) => { const x = s * (half - 1), z = -6 - i * 4.4; for (const y of [2.6, 4.6]) { solid(geo.box, 0x7a3a18, [1.3, .18, 3.9], [x, y, z], room, .05); for (let j = 0; j < 5; j++) { const c = ['#19c3c0', '#ff3d6e', '#6fe04a', '#ffd21f', '#7a35d8'][(i + j + (y > 3 ? 2 : 0)) % 5]; solid(geo.rod, c, [.24, .85, .24], [x, y + .52, z - 1.5 + j * .75], room, .05); mesh(geo.rod, toon(c), [.09, .5, .09], [x, y + 1.15, z - 1.5 + j * .75], room) } } })
    else if (name === 'LOS BAÑOS') side((s, i) => { const x = s * (half - .7), z = -6 - i * 4.4; const frame = solid(geo.box, 0xfff3d6, [.2, 2.6, 2.8], [x, 5.4, z], room, .06); mesh(geo.box, toon(0x9df6ff, 0x38bfe0, .4), [.24, 2.1, 2.3], [0, 0, 0], frame); solid(geo.ball, 0xffffff, [1, .5, 1.1], [x - s * .3, 2.6, z], room, .07); mesh(geo.rod, toon(0xc9d2dc), [.09, .7, .09], [x, 3.4, z], room) })
    else if (name === 'LA PISTA') { const mirror = mine(new THREE.MeshPhongMaterial({ color: 0xe6ecff, flatShading: true, specular: 0xffffff, shininess: 70, emissive: 0x55488f, fog: false })); for (const x of [-.5, .5]) { const b = mesh(geo.facet, mirror, [1.15, 1.15, 1.15], [x * half, 9.4, -12], room); mesh(geo.ball, kit.shell(CREAM), [1.25, 1.25, 1.25], [x * half, 9.4, -12], room); mesh(geo.rod, toon(INK), [.05, 2, .05], [x * half, 11.4, -12], room); moving.push(now => { b.rotation.y = now }) } }
    else if (name === 'EL BACKSTAGE') side((s, i) => { const x = s * (half - 1.5), z = -6 - i * 4.4; for (let j = 0; j < 3 - i % 2; j++) { solid(geo.box, ['#2b7fff', '#ff9a1f', '#ff3d6e'][(i + j) % 3], [2, 1.5, 2.6], [x, .8 + j * 1.62, z], room, .08, CREAM); mesh(geo.box, toon(0xc9d2dc), [2.06, .14, 2.66], [x, .8 + j * 1.62, z], room) } })
    else if (name === 'LA CABINA') side((s, i) => { for (const y of [1.6, 4.5]) { const b = solid(geo.box, 0x2c2145, [2.2, 2.7, 2.7], [s * (half - 1.3), y, -7 - i * 4.6], room, .09, CREAM); const o = mesh(geo.ball, toon(0xff3d33), [.35, .95, .95], [-s * 1.1, 0, 0], b); mesh(geo.ball, toon(0xffd21f), [.42, .4, .4], [-s * 1.15, 0, 0], b); moving.push((_, beat) => { o.scale.set(.35 + beat * .15, .95, .95) }) } })
  }
  const loader = new THREE.TextureLoader(), flower = keep(loader.load('/brand/danz-flower.svg')); flower.colorSpace = THREE.SRGBColorSpace

  const beamTex = keep(paint(4, 64, g => { const r = g.createLinearGradient(0, 0, 0, 64); r.addColorStop(0, '#fff'); r.addColorStop(.75, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 4, 64) }))
  function propView(p: Prop, half: number, neon: string, accent: string): PropView {
    const group = new THREE.Group(), whole = new THREE.Group(), broken = new THREE.Group(); group.position.set(p.fx * half, p.y, -p.d); group.add(whole, broken); room.add(group); broken.visible = false
    const v: PropView = { prop: p, group, whole, broken, hitAt: -9, loose: [] }
    if (p.kind === 'foco') {
      const color = p.id % 2 ? neon : accent; mesh(geo.box, toon(INK), [.12, .9, .12], [0, .7, 0], group)
      const head = new THREE.Group(); whole.add(head); solid(geo.rod, 0x2c2145, [.44, .8, .44], [0, 0, 0], head, .06, CREAM); mesh(geo.ball, flat(color), [.4, .2, .4], [0, -.42, 0], head); const cone = mesh(geo.beam, glow(color, .2, beamTex), [2.9, 13, 2.9], [0, -.4, 0], head); mesh(geo.plane, glow(color, .8, tex.soft), [2.2, 2.2, 1], [0, -.4, .5], whole)
      const dead = solid(geo.rod, 0x4a4360, [.44, .8, .44], [.2, -.35, 0], broken, .06); dead.rotation.z = 1.1; v.loose.push({ o: dead, size: [.9, .84, .9] }); mesh(geo.ball, toon(INK), [.3, .3, .3], [-.12, -.55, 0], broken)
      v.tick = (now, beat) => { head.rotation.set(reduced ? -.35 : -.45 + Math.sin(now * .8 + p.id) * .28, 0, reduced ? 0 : Math.sin(now * 1.1 + p.id * 2) * .4); (cone.material as THREE.MeshBasicMaterial).opacity = .24 + beat * .2 }
    } else if (p.kind === 'altavoz') {
      const cone = (to: THREE.Object3D, c: string | number) => { const o = solid(geo.disc, c, [1.02, 1.02, .3], [0, -.18, 1], to, .07); mesh(geo.disc, toon(INK), [.74, .74, .32], [0, 0, .02], o); mesh(geo.ball, toon(c), [.34, .34, .25], [0, 0, .15], o); return o }
      solid(geo.box, 0x2c2145, [2.9, 2.85, 2], [0, 0, 0], whole, .11, CREAM); const c = cone(whole, accent); solid(geo.box, neon, [1.7, .3, .1], [0, 1.1, 1], whole, .04)
      const crate = new THREE.Group(); broken.add(crate); const box = solid(geo.box, 0x1a1428, [2.9, 2.85, 2], [0, -.1, 0], crate, .11, 0x5a5074); box.rotation.z = p.fx > 0 ? -.1 : .1; const hang = cone(broken, 0x5a5074); hang.position.set(.5, -.9, 1.5); hang.rotation.set(.8, .4, 0); mesh(geo.plane, sticker(tex.splat, { color: INK }), [2.6, 2.6, 1], [0, 0, 1.06], crate)
      v.loose.push({ o: hang, size: [2.04, 2.04, .34] }, { o: crate, size: [2.95, 2.9, 2.05] })
      v.tick = (_, beat) => { const q = 1 + beat * .14; c.scale.set(q, q, 1 + beat * .8) }
    } else if (p.kind === 'pantalla') {
      const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 160; const map = mine(new THREE.CanvasTexture(canvas)); map.colorSpace = THREE.SRGBColorSpace; const g = canvas.getContext('2d')!; let drawn = -1
      solid(geo.box, 0x2c2145, [9.6, 6.4, .5], [0, 0, 0], group, .13, CREAM); mesh(geo.plane, mine(new THREE.MeshBasicMaterial({ map, fog: false })), [9, 5.8, 1], [0, 0, .3], whole)
      v.tick = now => { const frame = Math.floor(now * (reduced ? 1 : 14)); if (frame === drawn) return; drawn = frame; screen(g, now, neon, accent, 1 - p.hp / 6); map.needsUpdate = true }
      const dead = mine(paint(256, 160, c => { c.fillStyle = '#0d0818'; c.fillRect(0, 0, 256, 160); c.lineWidth = 3; for (let i = 0; i < 16; i++) { const a = i * .41; c.strokeStyle = i % 3 ? '#4b4370' : '#fff3d6'; c.beginPath(); c.moveTo(120, 84); let x = 120, y = 84; for (let j = 1; j < 6; j++) { x += Math.cos(a + (hash(i * 9 + j) - .5)) * 34; y += Math.sin(a + (hash(i * 7 + j) - .5)) * 26; c.lineTo(x, y) } c.stroke() } c.fillStyle = '#000'; c.beginPath(); for (let i = 0; i < 14; i++) { const r = i % 2 ? 14 : 34; c.lineTo(120 + Math.cos(i * .449) * r, 84 + Math.sin(i * .449) * r) } c.fill() })); const ruin = mine(new THREE.MeshBasicMaterial({ map: dead, fog: false })); mesh(geo.plane, flat(0x05030a), [9, 5.8, 1], [0, 0, .28], broken)
      // The screen comes down in eight panels, each with its part of the crack.
      for (let i = 0; i < 8; i++) {
        const panel = new THREE.Group(), x = i % 4, y = Math.floor(i / 4), part = mine(new THREE.PlaneGeometry(2.25, 2.9)), uv = part.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, (x + uv.getX(j)) / 4, (y + uv.getY(j)) / 2)
        panel.position.set((x - 1.5) * 2.25, (y - .5) * 2.9, .42); broken.add(panel); mesh(geo.box, toon(0x4b4370), [2.25, 2.9, .2], [0, 0, 0], panel); mesh(part, ruin, [1, 1, 1], [0, 0, .11], panel); v.loose.push({ o: panel, size: [2.2, 2.85, .22] })
      }
    } else {
      const text = p.fx < 0 ? 'BOOM' : 'DANZ', sign = (on: boolean) => mine(paint(256, 128, c => { c.font = "400 88px 'Groove Anton', Impact, sans-serif"; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#120a1e'; c.strokeText(text, 128, 98); c.lineWidth = 7; c.strokeStyle = on ? neon : '#4b4370'; c.strokeText(text, 128, 98); c.fillStyle = on ? '#fffbe8' : '#2c2145'; c.fillText(text, 128, 98) }))
      const lit = mesh(geo.plane, mine(new THREE.MeshBasicMaterial({ map: sign(true), transparent: true, fog: false })), [3, 1.5, 1], [0, 0, .1], whole), halo = mesh(geo.plane, glow(neon, .5, tex.soft), [5, 3.4, 1], [0, 0, 0], whole); const off = mesh(geo.plane, mine(new THREE.MeshBasicMaterial({ map: sign(false), transparent: true })), [3, 1.5, 1], [.1, -.5, .1], broken); off.rotation.z = -.5; v.loose.push({ o: off, size: [2.6, 1.1, .16] })
      group.rotation.y = p.fx < 0 ? .5 : -.5; v.tick = (now, beat) => { lit.visible = p.hp > 1 || Math.sin(now * 31) > -.3; (halo.material as THREE.MeshBasicMaterial).opacity = .3 + beat * .3 }
    }
    return v
  }
  /** The screen dances: rays, bars and, as it cracks, noise. */
  function screen(g: CanvasRenderingContext2D, now: number, neon: string, accent: string, harm: number) {
    const turn = reduced ? 0 : now * .35, beat = reduced ? .3 : beatAt(now); g.fillStyle = '#120a1e'; g.fillRect(0, 0, 256, 160)
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + turn; g.fillStyle = i % 2 ? accent : neon; g.beginPath(); g.moveTo(128, 80); g.lineTo(128 + Math.cos(a) * 190, 80 + Math.sin(a) * 190); g.lineTo(128 + Math.cos(a + .39) * 190, 80 + Math.sin(a + .39) * 190); g.fill() }
    const r = 44 + beat * 9; g.fillStyle = '#120a1e'; g.beginPath(); g.arc(128, 80, r + 8, 0, 7); g.fill(); g.fillStyle = '#fff3d6'; for (let i = 0; i < 6; i++) { const a = i * 1.047 - turn; g.beginPath(); g.arc(128 + Math.cos(a) * r * .56, 80 + Math.sin(a) * r * .56, r * .3, 0, 7); g.fill() } g.fillStyle = accent; g.beginPath(); g.arc(128, 80, r * .3, 0, 7); g.fill()
    if (harm > 0) for (let i = 0; i < harm * 26; i++) { g.fillStyle = hash(i + Math.floor(now * 14)) > .5 ? '#120a1e' : '#fff3d6'; g.fillRect(hash(i * 3 + now) * 256, hash(i * 5 + now) * 160, 60, 5) }
  }

  // --- The crowd: real volumes with their sticker edge, jumping on the beat ----------
  const people = Array.from({ length: crowdSize }, (_, i) => ({ x: hash(i + 1) * 2 - 1, z: 10.5 + (i % 4) * 2.5 + hash(i + 50) * 1.2, up: hash(i + 90), tall: .85 + hash(i + 130) * .35 }))
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const o = keep(new THREE.InstancedMesh(g, m, n)); o.frustumCulled = false; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(o); return o }
  const crowdMat = keep(new THREE.MeshToonMaterial({ color: 0xffffff })), bodies = inst(geo.box, crowdMat, crowdSize), heads = inst(geo.head, crowdMat, crowdSize), arms = inst(geo.box, crowdMat, crowdSize * 2), rims = [inst(geo.box, kit.shell(INK), crowdSize), inst(geo.head, kit.shell(INK), crowdSize)]
  function crowdColors() {
    people.forEach((p, i) => { c1.copy([wallC, neonC, accentC, floorC][i % 4]).multiplyScalar(.55 + p.up * .3); bodies.setColorAt(i, c1); for (const a of [0, 1]) arms.setColorAt(i * 2 + a, c1); heads.setColorAt(i, c1.set(['#2a1a2e', '#6b3a1e', '#f0b93a', '#ff5fa8', '#3a2147', '#19a3b0'][i * 7 % 6])) })
    for (const o of [bodies, heads, arms]) o.instanceColor!.needsUpdate = true
  }
  const dummy = new THREE.Object3D()
  const put = (o: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rz = 0) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix) }
  function moveCrowd(now: number, joy: number) {
    people.forEach((p, i) => {
      const b = reduced ? 0 : Math.abs(Math.sin(now * BPM / 60 * Math.PI + (i % 3) * .5)) * (.25 + joy * .5), x = p.x * (view.half - 1.6), h = p.tall, y = b, z = -p.z, lean = Math.sin(now * 2 + i) * .08
      put(bodies, i, x, y + .8 * h, z, .85, 1.5 * h, .55, lean); put(rims[0], i, x, y + .8 * h, z, 1, 1.65 * h, .7, lean); put(heads, i, x, y + 1.95 * h, z, .4, .46, .4); put(rims[1], i, x, y + 1.95 * h, z, .48, .54, .48)
      for (const s of [0, 1]) { const raised = p.up > (s ? .35 : .55), side = s ? 1 : -1; put(arms, i * 2 + s, x + side * .52, y + (raised ? 2 : 1) * h, z, .24, 1.15 * h, .24, side * (raised ? -.3 + Math.sin(now * 5 + i) * .2 : .25)) }
    })
    for (const o of [bodies, heads, arms, ...rims]) o.instanceMatrix.needsUpdate = true
  }

  // --- Pieces, sparks and comic bursts ------------------------------------------------
  const wedge = new THREE.Shape(); wedge.moveTo(.18, 0); wedge.lineTo(1, -.42); wedge.lineTo(1.1, .05); wedge.lineTo(.92, .44); wedge.closePath()
  const shardGeo = keep(new THREE.ExtrudeGeometry(wedge, { depth: .16, bevelEnabled: false }).translate(-.62, 0, -.08)), shardMesh = inst(shardGeo, keep(new THREE.MeshToonMaterial({ color: 0xffffff, side: THREE.DoubleSide })), SHARDS), shardRim = inst(shardGeo, kit.shell(CREAM), SHARDS)
  // Real physics for what breaks. The light look skips it: fewer things on screen and nothing to download.
  const rubble: Rubble | null = options.lite ? null : createRubble(kit, scene, shardGeo)
  const shards = Array.from({ length: SHARDS }, () => ({ life: 0, p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), r: new THREE.Euler(), spin: 0, size: 1 })); let shardNext = 0, seed = 1
  for (let i = 0; i < SHARDS; i++) shardMesh.setColorAt(i, c1.set(0xffffff))
  const sparkGeo = keep(new THREE.BufferGeometry()), sparkPos = new Float32Array(SPARKS * 3).fill(-99), sparkCol = new Float32Array(SPARKS * 3); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3)); sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3))
  const sparkPoints = new THREE.Points(sparkGeo, keep(new THREE.PointsMaterial({ size: .55, vertexColors: true, transparent: true, depthWrite: false, map: tex.soft, blending: THREE.AdditiveBlending, fog: false }))); sparkPoints.frustumCulled = false; scene.add(sparkPoints)
  const sparks = Array.from({ length: SPARKS }, () => ({ life: 0, max: 1, v: new THREE.Vector3(), color: new THREE.Color() })); let sparkNext = 0
  const at = (x: number, y: number, d: number) => new THREE.Vector3(x * d, EYE + y * d, -d)
  function scatter(p: THREE.Vector3, n: number, colors: readonly (string | number)[], size: number, speed: number, simple = false) {
    if (!simple && rubble?.ready()) { rubble.chips(p, reduced ? Math.ceil(n / 3) : n, colors, size, speed); return }
    for (let i = 0; i < (reduced ? Math.ceil(n / 3) : n); i++) {
      const j = shardNext++ % SHARDS, s = shards[j], a = i / n * Math.PI * 2 + hash(seed++) * .7, v = speed * (.5 + hash(seed++) * .8)
      s.life = 1.1 + hash(seed++) * .5; s.p.copy(p); s.v.set(Math.cos(a) * v, Math.sin(a) * v + speed * .45, (hash(seed++) - .2) * v); s.r.set(hash(seed++) * 6, hash(seed++) * 6, a); s.spin = (hash(seed++) - .5) * 18; s.size = size * (.6 + hash(seed++) * .6); shardMesh.setColorAt(j, c1.set(colors[i % colors.length]))
    } shardMesh.instanceColor!.needsUpdate = true
  }
  function burst(p: THREE.Vector3, n: number, colors: readonly (string | number)[], speed: number) {
    for (let i = 0; i < (reduced ? Math.ceil(n / 4) : n); i++) { const j = sparkNext++ % SPARKS, s = sparks[j], a = hash(seed++) * 6.283, b = hash(seed++) * 2 - 1, v = speed * (.4 + hash(seed++) * .6); s.v.set(Math.cos(a) * v, b * v + 2, Math.sin(a) * v); s.life = s.max = .35 + hash(seed++) * .45; s.color.set(colors[i % colors.length]); sparkPos.set([p.x, p.y, p.z], j * 3) }
  }
  const pool = <T,>(n: number, make: () => T) => ({ list: Array.from({ length: n }, make), next: 0 }), take = <T,>(p: { list: T[]; next: number }) => p.list[p.next++ % p.list.length]
  const booms = pool(9, () => { const o = mesh(geo.plane, keep(new THREE.MeshBasicMaterial({ map: tex.boom, transparent: true, depthWrite: false, fog: false })), [1, 1, 1], [0, 0, 0], scene); o.visible = false; o.renderOrder = 11; return { o, born: 0, size: 1 } })
  const boom = (p: THREE.Vector3, size: number) => { const b = take(booms); b.o.position.copy(p); b.o.position.z += .6; b.o.rotation.z = hash(seed++) * 6; b.born = clock; b.size = size; b.o.visible = true }
  const waves = pool(12, () => { const o = mesh(geo.ring, light(0xffffff, 0), [1, 1, 1], [0, 0, 0], scene); o.visible = false; o.renderOrder = 10; return { o, born: 0, size: 1, time: .5 } })
  const wave = (p: THREE.Vector3, color: string | number, size: number, delay = 0, time = .45) => { const w = take(waves); w.o.position.copy(p); (w.o.material as THREE.MeshBasicMaterial).color.set(color); w.born = clock + delay; w.size = size; w.time = time; w.o.visible = true }

  /** What the pieces hit: floor, stage, booth, sides, and the loudspeakers still in their place. */
  function walls() {
    const h = view.half, list: { size: [number, number, number]; at: [number, number, number] }[] = [
      { size: [h * 2 + 6, 1, DEPTH + 14], at: [0, -.5, -DEPTH / 2 + 4] }, { size: [h * 1.95, 1.1, 5], at: [0, .55, -DEPTH + 2.6] }, { size: [5.4, 1.5, 1.3], at: [0, 1.9, -DEPTH + 4] },
      { size: [h * 2 + 6, 30, 1], at: [0, 14, -DEPTH - .5] }, { size: [1, 30, DEPTH + 14], at: [-h - .5, 14, -DEPTH / 2 + 4] }, { size: [1, 30, DEPTH + 14], at: [h + .5, 14, -DEPTH / 2 + 4] },
      // In front of you: nothing may land so close that it hides a target.
      { size: [h * 2 + 6, 30, 1], at: [0, 14, -4.5] },
    ]
    for (const v of props) if (v.prop.kind === 'altavoz' && v.loose.length === 2) list.push({ size: [2.9, 2.85, 2], at: [v.prop.fx * h, v.prop.y, -v.prop.d] })
    return list
  }
  /** The broken part leaves its place. A loudspeaker with another one on top only loses its cone. */
  function fall(v: PropView) {
    if (!rubble?.ready() || !v.loose.length) return
    const p = v.prop, above = p.kind === 'altavoz' && props.some(o => o !== v && o.prop.kind === 'altavoz' && o.prop.fx === p.fx && o.prop.y > p.y && o.loose.length === 2), go = above ? v.loose.splice(0, 1) : v.loose.splice(0), r = (a: number) => (hash(seed++) * 2 - 1) * a
    v.group.position.x = p.fx * view.half; if (p.kind === 'altavoz') rubble.walls(walls())
    for (const { o, size } of go) { room.attach(o); if (p.kind === 'altavoz') o.position.y = Math.max(o.position.y, 1.2 + size[1] / 2); rubble.loosen(o, size, p.kind === 'altavoz' ? [-p.fx * 3 + r(1), 3.5, 2.6] : p.kind === 'pantalla' ? [r(2.5), r(2) + 1, 1.5 + hash(seed++) * 3] : [r(2), 1.5, 1 + hash(seed++) * 2], p.kind === 'altavoz' ? [1.6, r(1.2), p.fx * 1.5] : [r(4), r(3), r(4)]) }
  }

  // --- Shots in flight -------------------------------------------------------------------
  type Flight = { o: THREE.Object3D; path: THREE.Vector3[]; born: number; time: number; spin: number; size: number; arc: number }
  const flights: Flight[] = [], spare = new Map<string, THREE.Object3D[]>()
  const bullets: Record<string, () => THREE.Object3D> = {
    blaster: () => { const o = new THREE.Group(); mesh(geo.ball, toon(0xffffff, 0xffb13d, 1), [.17, .17, .9], [0, 0, 0], o); mesh(geo.ball, light(0xff8a1f, .45), [.24, .24, 1.2], [0, 0, 0], o); return o },
    scatter: () => { const o = new THREE.Group(); solid(geo.facet, 0xf2f5ff, [.24, .24, .24], [0, 0, 0], o, .05, INK); mesh(geo.plane, light(0xffe45c, .6, tex.soft), [1.4, 1.4, 1], [0, 0, 0], o); return o },
    paint: () => { const o = new THREE.Group(); solid(geo.ball, 0x6fe04a, [.5, .5, .7], [0, 0, 0], o, .08); return o },
    cannon: () => { const o = new THREE.Group(); for (const i of [0, 1, 2]) mesh(geo.torus, light(0xff8f6b, .9), [.8 - i * .2, .8 - i * .2, 1], [0, 0, i * .6], o); return o },
    boomerang: () => { const o = new THREE.Group(); solid(geo.disc, 0x2c2145, [.75, .75, .12], [0, 0, 0], o, .07, CREAM); mesh(geo.disc, toon(0xffd21f), [.3, .3, .16], [0, 0, 0], o); mesh(geo.box, toon(INK), [.1, .4, .18], [0, 0, 0], o); return o },
    flower: () => { const o = new THREE.Group(); for (let i = 0; i < 6; i++) mesh(geo.ball, toon(0xffffff), [.24, .24, .12], [Math.cos(i * 1.047) * .3, Math.sin(i * 1.047) * .3, 0], o); mesh(geo.ball, toon(0xffd21f), [.2, .2, .18], [0, 0, 0], o); return o },
    yeppo: () => { const o = new THREE.Group(); solid(geo.ball, 0xb9f23c, [.95, .85, .9], [0, 0, 0], o, .1, CREAM); for (let i = 0; i < 4; i++) solid(geo.ball, 0xb9f23c, [.27, .33, .35], [-.57 + i * .38, .1, -.7], o, .06); return o },
  }
  const fly = (id: string, path: THREE.Vector3[], time: number, spin = 0, size = 1, arc = 0) => { const o = spare.get(id)?.pop() ?? bullets[id](); o.userData.id = id; o.visible = true; scene.add(o); o.position.copy(path[0]); flights.push({ o, path, born: clock, time, spin, size, arc }) }
  const pillar = mesh(geo.plane, light(0xff4b3e, 0, null), [1, 1, 1], [0, 0, 0], scene), pillarCore = mesh(geo.plane, light(0xffffff, 0, null), [1, 1, 1], [0, 0, 0], scene); pillar.renderOrder = pillarCore.renderOrder = 9; let pillarAt = -9
  const gardens = pool(3, () => { const o = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = i * .698, r = i % 3 === 0 ? .25 : .72; const f = new THREE.Group(); f.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); f.userData.r = i; o.add(f); for (let j = 0; j < 6; j++) solid(geo.ball, i % 2 ? 0xffffff : 0xffb3d6, [.085, .085, .04], [Math.cos(j * 1.047) * .11, Math.sin(j * 1.047) * .11, 0], f, .02); mesh(geo.ball, toon(0xffd21f), [.075, .075, .06], [0, 0, .02], f) } mesh(geo.ring, light(0xfff2b9, .8), [1, 1, 1], [0, 0, 0], o); mesh(geo.plane, light(0xffe9a0, .3, tex.soft), [2.3, 2.3, 1], [0, 0, -.1], o); o.visible = false; scene.add(o); return o })

  // --- Enemies, bosses, twins' cable and shadows --------------------------------------------
  const live = new Map<number, Actor>(), idle = new Map<EnemyKind, Actor[]>(), bosses = new Map<string, BossView>(); let bossShown: BossView | null = null, bossHurt = 0
  const cords = Array.from({ length: 5 }, () => { const o = mesh(geo.rod, toon(0xc79bff, 0x7a35d8, .7), [.09, 1, .09], [0, 0, 0], scene); o.visible = false; return o })
  const shadows = inst(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), keep(new THREE.MeshBasicMaterial({ map: tex.shade, transparent: true, depthWrite: false })), 40)
  const up = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3()
  function drawTargets(g: Night, now: number, beat: number) {
    const seen = new Set<number>(); let shade = 0, cord = 0; const fists = new Map<string, THREE.Vector3>()
    for (const t of g.targets) {
      seen.add(t.id); let a = live.get(t.id)
      if (!a) { a = idle.get(t.kind)?.pop() ?? createActor(kit, t.kind, t.id); live.set(t.id, a); scene.add(a.group) }
      a.group.position.set(t.x * t.d, EYE + t.y * t.d, -t.d); a.update(t, now, beat)
      if (t.kind === 'puno') fists.set(t.ox < 0 ? 'left' : 'right', a.group.position)
      else if (t.kind !== 'nucleo' && t.kind !== 'plato' && shade < 40) put(shadows, shade++, t.x * t.d, .05, -t.d, t.radius * 2.4, 1, t.radius * 1.8)
      if (t.kind === 'gemelo' && t.twin > t.id && cord < cords.length) { const o = g.targets.find(q => q.id === t.twin); if (o) { const c = cords[cord++]; v1.copy(a.group.position); v2.set(o.x * o.d, EYE + o.y * o.d, -o.d); c.position.addVectors(v1, v2).multiplyScalar(.5); v2.sub(v1); c.scale.y = v2.length(); c.quaternion.setFromUnitVectors(up, v2.normalize()); c.visible = true } }
    }
    for (let i = cord; i < cords.length; i++) cords[i].visible = false
    for (let i = shade; i < 40; i++) put(shadows, i, 0, -60, 0, .01, .01, .01); shadows.instanceMatrix.needsUpdate = true
    for (const [id, a] of live) if (!seen.has(id)) { scene.remove(a.group); live.delete(id); const l = idle.get(a.kind) ?? []; l.push(a); idle.set(a.kind, l) }
    const b = g.boss, shown = b ? bosses.get(b.id) ?? createBoss(kit, b.id) : null; if (b && shown) bosses.set(b.id, shown)
    if (bossShown && bossShown !== shown) scene.remove(bossShown.group); if (shown && bossShown !== shown) scene.add(shown.group); bossShown = shown
    if (b && shown) {
      const x = b.sway * Math.max(0, view.x - 6 / 17) * 17; shown.group.position.set(x, EYE + 1.6, -17.4); for (const f of fists.values()) f.sub(shown.group.position)
      shown.update(now, beat, { enter: b.phase === 'enter' ? b.t / 1500 : 1, dead: b.phase === 'dead' ? b.t / 2600 : 0, hurt: bossHurt, stage: b.stage, parts: fists }); for (const f of fists.values()) f.add(shown.group.position)
      if (b.phase === 'dead' && Math.floor(b.t / 160) !== Math.floor((b.t - 20) / 160)) { const p = v1.set(x + (hash(seed++) - .5) * 7, EYE + 1 + (hash(seed++) - .4) * 7, -15.5).clone(); boom(p, 4); burst(p, 14, ['#ffd21f', '#ff5a2a', '#ffffff'], 8); scatter(p, 6, ['#4a2a9e', '#ff3d33', '#ffd21f'], 1, 8) }
    }
  }

  // --- The weapon in your hand ------------------------------------------------------------------
  const held = new Map<WeaponId, Held>(), rig = new THREE.Group(); hands.add(rig); let current: WeaponId | null = null, firedAt = -9, swapAt = -9; const target = { x: 0, y: .05 }, look = { x: 0, y: .05 }
  const flash = mesh(geo.plane, keep(new THREE.MeshBasicMaterial({ map: tex.boom, transparent: true, depthWrite: false, depthTest: false })), [1, 1, 1], [0, 0, 0], hands); flash.visible = false; flash.renderOrder = 20
  const gunPos = new THREE.Vector3(), muzzleAt = new THREE.Vector3()
  function drawGun(g: Night, now: number, dt: number) {
    if (current !== g.weapon) { if (current) rig.remove(held.get(current)!.group); current = g.weapon; let h = held.get(current); if (!h) { h = createHeld(kit, current); held.set(current, h) } rig.add(h.group); swapAt = now }
    const h = held.get(current)!, since = now - firedAt, d = landscape ? 2.6 : 2.5
    look.x += (target.x - look.x) * ease(26, dt); look.y += (target.y - look.y) * ease(26, dt)
    const raise = Math.min(1, (now - swapAt) / .16), kick = Math.max(0, 1 - since / .16) * h.kick, bob = reduced ? 0 : Math.sin(now * 3.2) * .012, away = g.phase === 'intro' ? Math.max(0, 1 - g.phaseT / 700) : 0
    gunPos.set((landscape ? .62 : .4) + look.x * .55, EYE + gunY * d + (landscape ? .18 : .42) + bob - (1 - raise) * .7 - away * 1.2, -d + .62 + kick); rig.position.copy(gunPos); rig.scale.setScalar(landscape ? .62 : .86)
    rig.lookAt(gunPos.x * 2 - look.x * 14, gunPos.y * 2 - (EYE + look.y * 14), gunPos.z * 2 + 14); rig.rotateX(kick * .5)
    if (g.jam > 0) rig.rotateZ(Math.sin(now * 50) * .07); h.update(now, since)
    rig.updateMatrixWorld(true); muzzleAt.copy(h.muzzle).applyMatrix4(h.group.matrixWorld)
    flash.visible = since < .07 && current !== 'yeppo'; flash.position.copy(muzzleAt); flash.scale.setScalar(.75 + since * 6); flash.rotation.z = firedAt * 50
  }

  function shoot(fx: Extract<Fx, { type: 'shot' }>) {
    firedAt = clock; target.x = look.x = fx.x; target.y = look.y = fx.y; const from = muzzleAt.clone(), to = at(fx.x, fx.y, fx.d), far = Math.min(.16, .05 + fx.d * .004), color = WEAPONS[fx.weapon].color
    if (fx.weapon === 'laser') { const d = 21; pillar.position.set(fx.x * d, 6, -d); pillar.scale.set(2 * WEAPONS.laser.reach * d, 30, 1); pillarCore.position.copy(pillar.position); pillarCore.position.z += .1; pillarCore.scale.set(.5, 30, 1); pillarAt = clock; for (let i = -2; i < 4; i++) burst(at(fx.x, i * .15, Math.max(6, fx.d)), 5, [color, '#ffffff'], 6) }
    else if (fx.weapon === 'scatter') for (let i = 0; i < 8; i++) { const a = i * .785, r = (i ? WEAPONS.scatter.reach * .75 : 0) * (i % 2 ? 1 : .55); fly('scatter', [from, at(fx.x + Math.cos(a) * r, fx.y + Math.sin(a) * r, Math.max(8, fx.d))], far, 9) }
    else if (fx.weapon === 'boomerang') fly('boomerang', [from, to, ...fx.chain.map(c => at(c.x, c.y, c.d)), from], .22 + (fx.chain.length + 1) * .1, 26)
    else if (fx.weapon === 'cannon') { rubble?.push(to, 9, 11); fly('cannon', [from, to], far + .04, 0, 1.8); for (let i = 0; i < 3; i++) wave(to, i ? color : '#ffffff', WEAPONS.cannon.reach * fx.d * (.6 + i * .25), far + i * .06) }
    else if (fx.weapon === 'paint') { fly('paint', [from, to], far + .04, 6, 1.2, .8); burst(to, 22, ['#6fe04a', '#b8ff9a', '#ffe45c'], 9); wave(to, '#6fe04a', WEAPONS.paint.reach * fx.d, far) }
    else fly(fx.weapon, [from, fx.weapon === 'flower' ? at(fx.x, fx.y, 10) : to], fx.weapon === 'yeppo' ? .13 : far, fx.weapon === 'flower' ? 12 : 0, fx.weapon === 'yeppo' ? 1.3 : 1)
    if (fx.weapon === 'yeppo') { shake = Math.max(shake, .35); rubble?.push(to, 6, 9) } if (fx.weapon === 'cannon') shake = Math.max(shake, .3)
  }
  const COLORS: Partial<Record<EnemyKind, readonly (string | number)[]>> = { single: ['#ff5fa8', '#38e0d0', '#ffd21f'], blindado: ['#c4d2de', '#8fa2b5', '#2c2145'], fantasma: ['#9df6ff', '#ffffff', '#38bfe0'], maxi: ['#3b1f6e', '#ff5a3c', '#ffd21f'], gemelo: ['#7a35d8', '#c79bff', '#2c2145'], casete: ['#ff7b2e', '#fff3d6', '#2c2145'], bola: ['#e6ecff', '#aab8ff', '#ffffff'], dorado: ['#ffc21f', '#ffe45c', '#ffffff'], acople: ['#d3182c', '#2a0810', '#ffd21f'], puno: ['#2c2145', '#ff3d33', '#ffd21f'], plato: ['#fff3d6', '#2c2145', '#ff3d33'], nucleo: ['#ffd21f', '#ff5a2a', '#ffffff'] }

  // --- One picture ---------------------------------------------------------------------------------
  // Judged by time, not by frame count, so the slowest devices are helped first. Two slow stretches in a row: loading hiccups do not count.
  const least = software ? .3 : .75; let spent = 0, frames = 0, bad = 0
  function measure(dt: number) {
    if (dt <= 0 || full) return; spent += dt; frames++; if (spent < 1.6) return
    const mean = spent / frames; spent = frames = 0; bad = mean > 1 / 42 ? bad + (mean > .08 ? 2 : 1) : 0
    if (bad >= 2 && ratio > least) { bad = 0; ratio = Math.max(least, ratio - (software ? .2 : .35)); renderer.setPixelRatio(ratio); renderer.setSize(W, H, false) }
  }
  return {
    view,
    resize(width, height, insets) {
      W = Math.max(1, width); H = Math.max(1, height); landscape = W > H
      k = landscape ? H / .98 : W / .94; const top = insets.top, bottom = H - insets.bottom, free = bottom - top
      horizon = top + free * (landscape ? .56 : .5); view.x = Math.min(1.15, (W / 2 - 14) / k); view.low = -(bottom - horizon) / k * (landscape ? .55 : .62); view.high = (horizon - top - 8) / k
      const half = Math.round(Math.min(19, Math.max(10.5, view.x * 19))); if (half !== view.half) { view.half = half; roomKey = '' }
      gunY = -(bottom - horizon) / k
      camera.fov = 2 * Math.atan(H / 2 / k) * 180 / Math.PI; camera.aspect = W / H; camera.setViewOffset(W, H, 0, H / 2 - horizon, W, H); camera.updateProjectionMatrix(); renderer.setSize(W, H, false)
    },
    aim: (px, py) => ({ x: (px - W / 2) / k, y: (horizon - py) / k }), project: (x, y) => ({ x: W / 2 + x * k, y: horizon - y * k }), point(x, y) { target.x = x; target.y = y },
    effect(fx, g) {
      if (fx.type === 'shot') shoot(fx)
      else if (fx.type === 'break') { const t = fx.target, p = at(t.x, t.y, t.d), colors = COLORS[t.kind] ?? ['#2c2145', '#2c2145', LABEL[t.id % 4]], big = t.kind === 'maxi' || t.kind === 'bola' || ENEMIES[t.kind].speed === 0 && t.kind !== 'dorado'; boom(p, t.radius * (fx.weak || big ? 4.6 : 3.4)); scatter(p, t.kind === 'single' || t.kind === 'aguja' ? 5 : big ? 22 : 11, colors, t.radius * .62, 5 + t.radius * 2); burst(p, big ? 34 : 12, ['#ffffff', '#ffd21f', ...colors.map(String)], 7); if (big) { rubble?.push(p, 7, 8); shake = Math.max(shake, .5); wave(p, '#fff3d6', t.radius * 4) } }
      else if (fx.type === 'hit') { const p = at(fx.target.x, fx.target.y, fx.target.d - fx.target.radius * .5); burst(p, fx.weak ? 14 : 6, fx.weak ? ['#ffffff', '#ffd21f'] : ['#ffd21f', '#ff8a2b'], 6); if (fx.target.kind === 'puno' || fx.target.kind === 'plato' || fx.target.kind === 'nucleo') bossHurt = .15 }
      else if (fx.type === 'clank') burst(at(fx.target.x, fx.target.y, fx.target.d - 1), 8, ['#ffffff', '#c4d2de'], 8)
      else if (fx.type === 'prop') { const p = new THREE.Vector3(fx.prop.fx * view.half, fx.prop.y, -fx.prop.d + 1.2), v = props.find(q => q.prop.id === fx.prop.id); if (v) v.hitAt = clock; if (v && fx.points) fall(v); burst(p, 10, ['#ffffff', ROOMS[g.room].neon], 7); if (fx.points) { boom(p, fx.prop.radius * 3.4); scatter(p, 14, ['#2c2145', ROOMS[g.room].accent, ROOMS[g.room].neon], .8, 7); burst(p, 26, ['#ffffff', '#ffd21f', ROOMS[g.room].neon], 9); shake = Math.max(shake, .35) } }
      else if (fx.type === 'jam') { const p = at(fx.target.x, fx.target.y, fx.target.d); boom(p, 5); for (let i = 0; i < 4; i++) wave(p, '#ff2f3e', 5 + i * 4, i * .07, .6); scatter(p, 12, COLORS.acople!, .7, 8); shake = .5 }
      else if (fx.type === 'hurt') { shake = 1; scatter(at(fx.target.x, fx.target.y, 4), 10, ['#2c2145', '#ff3d33'], .3, 4, true) }
      else if (fx.type === 'life') { const p = at(fx.target.x, fx.target.y, fx.target.d); burst(p, 40, ['#9dff6a', '#ffffff'], 8); wave(p, '#9dff6a', 5) }
      else if (fx.type === 'counter') { const p = at(fx.target.x, fx.target.y, fx.target.d - 2); boom(p, 7); burst(p, 30, ['#ffffff', '#38e0ff'], 10); wave(p, '#38e0ff', 7); shake = .5 }
      else if (fx.type === 'drop') { const p = new THREE.Vector3(0, EYE, -4); rubble?.push(new THREE.Vector3(0, 0, -13), 16, 13); for (let i = 0; i < 6; i++) wave(p, ['#ffd21f', '#ff3dbb', '#38e0ff'][i % 3], 14 + i * 5, i * .07, .8); shake = 1 }
      else if (fx.type === 'boss' || fx.type === 'bossdead' || fx.type === 'stage') shake = .9
      else if (fx.type === 'clear') for (let i = 0; i < 6; i++) { const p = new THREE.Vector3((hash(seed++) - .5) * view.half * 1.4, 4 + hash(seed++) * 5, -8 - hash(seed++) * 9); burst(p, 26, ['#ffd21f', '#ff3dbb', '#38e0ff', '#ffffff'], 10); scatter(p, 8, ['#ffd21f', '#ff3dbb', '#38e0ff', '#6fe04a'], .4, 9) }
    },
    render(g, now, dt) {
      clock = now; const key = `${g.room}:${view.half}:${g.startRoom}:${g.props[0]?.id}`; if (key !== roomKey) { roomKey = key; buildRoom(g) }
      const beat = reduced ? .3 : beatAt(now), drop = g.dropT > 0, joy = g.phase === 'clear' || g.phase === 'win' || drop ? 1 : Math.min(1, g.combo / 32)
      bossHurt = Math.max(0, bossHurt - dt); lamp.hemi.intensity = (g.jam > 0 ? 1.1 : 1.9) + beat * .25 + (drop ? .5 : 0)
      for (const m of moving) m(now, beat)
      for (const v of props) { const alive = v.prop.hp > 0; v.whole.visible = alive; v.broken.visible = !alive; v.group.position.x = v.prop.fx * view.half + (now - v.hitAt < .2 ? Math.sin(now * 90) * .12 : 0); if (alive) v.tick?.(now, beat, alive); else if (!reduced && hash(Math.floor(now * 6) + v.prop.id) > .985) burst(v.group.position, 3, ['#ffffff', '#ffd21f'], 5) }
      if (tiles) { const wide = now * BPM / 60 * 2; for (let i = 0; i < tiles.count; i++) { const x = i % columns - (columns - 1) / 2, y = Math.floor(i / columns), ring = reduced ? .3 : Math.max(0, Math.cos((Math.hypot(x, y - 11) - wide) * .8)) ** 3; c1.copy(floorC).multiplyScalar((x + y + 40) % 2 >= 1 ? 1.15 : .85).lerp(drop ? c2.setHSL((now * .4 + (x + y) * .06) % 1, .95, .55) : (Math.floor(x) + y) % 3 ? neonC : accentC, ring * (.22 + joy * .5)); tiles.setColorAt(i, c1) } tiles.instanceColor!.needsUpdate = true }
      moveCrowd(now, joy); drawTargets(g, now, beat); drawGun(g, now, dt)
      gardens.list.forEach((o, i) => { const z = g.zones[i]; o.visible = Boolean(z); if (!z) return; const d = 9, s = WEAPONS.flower.reach * d * Math.min(1, (2600 - z.left) / 160, z.left / 200); o.position.copy(at(z.x, z.y, d)); o.scale.setScalar(Math.max(.01, s)); o.rotation.z = now * 1.4; for (const f of o.children) if (f.userData.r !== undefined) f.scale.setScalar(1.5 + Math.sin(now * 9 + f.userData.r) * .3) })
      for (let i = flights.length - 1; i >= 0; i--) { const f = flights[i], q = (now - f.born) / f.time; if (q >= 1 || q < 0) { scene.remove(f.o); const id = f.o.userData.id as string, l = spare.get(id) ?? []; l.push(f.o); spare.set(id, l); flights.splice(i, 1); continue } const n = f.path.length - 1, s = Math.min(n - 1, Math.floor(q * n)), e = q * n - s; f.o.position.lerpVectors(f.path[s], f.path[s + 1], e); f.o.position.y += Math.sin(q * Math.PI) * f.arc; f.o.lookAt(f.path[s + 1]); if (f.spin) f.o.rotateZ(now * f.spin); f.o.scale.setScalar(f.size) }
      const p = 1 - (now - pillarAt) / .26; pillar.visible = pillarCore.visible = p > 0 && p <= 1; (pillar.material as THREE.MeshBasicMaterial).opacity = p * .75; (pillarCore.material as THREE.MeshBasicMaterial).opacity = p
      for (const b of booms.list) { if (!b.o.visible) continue; const q = (now - b.born) / .26; if (q >= 1) { b.o.visible = false; continue } b.o.scale.setScalar(b.size * (q < .35 ? .4 + q / .35 * .6 : 1 - (q - .35) * .35)); (b.o.material as THREE.MeshBasicMaterial).opacity = q < .6 ? 1 : (1 - q) / .4 }
      for (const w of waves.list) { if (!w.o.visible) continue; const q = (now - w.born) / w.time; if (q >= 1) { w.o.visible = false; continue } w.o.scale.setScalar(Math.max(.01, Math.max(0, q) ** .6 * w.size)); (w.o.material as THREE.MeshBasicMaterial).opacity = q < 0 ? 0 : 1 - q }
      rubble?.update(dt)
      shards.forEach((s, i) => { if (s.life <= 0) { put(shardMesh, i, 0, -60, 0, .01, .01, .01); put(shardRim, i, 0, -60, 0, .01, .01, .01); return } s.life -= dt; s.v.y -= 15 * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < .15) { s.p.y = .15; s.v.y *= -.35; s.v.x *= .7; s.v.z *= .7 } s.r.x += s.spin * dt; s.r.y += s.spin * .7 * dt; const z = s.size * Math.min(1, s.life * 3); dummy.position.copy(s.p); dummy.rotation.copy(s.r); dummy.scale.setScalar(Math.max(.01, z)); dummy.updateMatrix(); shardMesh.setMatrixAt(i, dummy.matrix); dummy.scale.set(z * 1.22, z * 1.22, z * 1.6); dummy.updateMatrix(); shardRim.setMatrixAt(i, dummy.matrix) }); shardMesh.instanceMatrix.needsUpdate = shardRim.instanceMatrix.needsUpdate = true
      for (let i = 0; i < SPARKS; i++) { const s = sparks[i]; if (s.life <= 0) continue; s.life -= dt; const j = i * 3; if (s.life <= 0) { sparkPos[j + 1] = -99; continue } s.v.y -= 9 * dt; sparkPos[j] += s.v.x * dt; sparkPos[j + 1] += s.v.y * dt; sparkPos[j + 2] += s.v.z * dt; const f = s.life / s.max; sparkCol[j] = s.color.r * f; sparkCol[j + 1] = s.color.g * f; sparkCol[j + 2] = s.color.b * f } sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = true
      shake = Math.max(0, shake - dt * 2.6); const j = reduced ? 0 : shake * shake * .22; camera.position.set((hash(now * 61) - .5) * j, EYE + (hash(now * 67) - .5) * j, 0)
      renderer.info.reset(); renderer.clear(); renderer.render(scene, camera); renderer.clearDepth(); renderer.render(hands, camera); measure(dt)
    },
    cost: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }),
    dispose() { el.removeEventListener('webglcontextlost', lost); rubble?.dispose(); own.forEach(o => o.dispose()); kit.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove() },
  }
}
const LABEL = ['#ffd21f', '#ff4b3e', '#19c3c0', '#ff8a2b']
