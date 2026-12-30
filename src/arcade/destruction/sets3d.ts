import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ROOF, type Prop } from './engine'
import { CREAM, INK, paint, type Kit, type V3 } from './kit3d'
import type { EventId, Room } from './rooms'

/**
 * The eight places of LA NOCHE. Each one builds its own walls, floor and furniture; stage3d.ts only knows
 * where the crowd stands and which things break. Whatever never moves goes into `still`, which is melted
 * into a few meshes once the room is finished, so a room full of objects costs a handful of draw calls.
 */
export const DEPTH = 27
/** What the room is going through, for the parts that move. */
export type Mood = { event: EventId | null; boss: boolean; dark: number; joy: number }
export type Move = (now: number, beat: number, mood: Mood) => void
/** Where people stand, and whether they look at you. */
export type Spot = { x: number; z: number; facing: boolean }
export type SetInfo = { crowd: Spot[]; tiles: boolean }
type Loose = { o: THREE.Object3D; size: V3 }
export type Ctx = {
  kit: Kit; room: THREE.Group; still: THREE.Group; theme: Room; reduced: boolean
  /** Half width of the widest room, and of this one. */
  half: number; w: number
  mine: <T extends { dispose: () => void }>(o: T) => T
  flat: (color: THREE.ColorRepresentation) => THREE.MeshBasicMaterial
  picture: (map: THREE.Texture, clear?: boolean) => THREE.MeshBasicMaterial
  glow: (color: THREE.ColorRepresentation, opacity: number, map?: THREE.Texture | null) => THREE.MeshBasicMaterial
  moving: Move[]; flower: THREE.Texture
}
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
const tint = (color: string, m: number) => `#${new THREE.Color(color).multiplyScalar(m).getHexString()}`
const DISPLAY = "'Groove Anton', Impact, sans-serif"

/** One mesh per material instead of one per object. */
export function melt(group: THREE.Group, mine: Ctx['mine']) {
  group.updateMatrixWorld(true); const inverse = group.matrixWorld.clone().invert(), byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>(), m = new THREE.Matrix4()
  group.traverse(o => {
    if (!(o instanceof THREE.Mesh) || Array.isArray(o.material)) return
    const source = o.geometry as THREE.BufferGeometry, g = source.index ? source.toNonIndexed() : source.clone(); for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name)
    m.multiplyMatrices(inverse, o.matrixWorld); g.applyMatrix4(m); if (m.determinant() < 0) { const p = g.attributes.position; for (const a of Object.values(g.attributes)) for (let i = 0; i < p.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const v = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, v) } }
    const list = byMaterial.get(o.material) ?? []; list.push(g); byMaterial.set(o.material, list)
  })
  group.clear()
  for (const [material, list] of byMaterial) { const g = mergeGeometries(list); list.forEach(o => o.dispose()); if (g) group.add(new THREE.Mesh(mine(g), material)) }
}

// --- People drawn as real figures: the ones who work here -----------------------------------------------
type Look = { shirt: string | number; skin?: string | number; hair?: string | number; face?: 'risa' | 'serio' | 'gafas'; tall?: number; wide?: number }
export function figure(c: Ctx, parent: THREE.Object3D, at: V3, look: Look) {
  const { solid, mesh, geo, toon, sticker } = c.kit, g = new THREE.Group(); g.position.set(...at); parent.add(g); const s = look.tall ?? 1, b = look.wide ?? 1; g.scale.setScalar(s)
  solid(geo.box, look.shirt, [1.15 * b, 1.6, .7], [0, 1.75, 0], g, .07); for (const x of [-.28, .28]) solid(geo.box, INK, [.42, 1.05, .5], [x * b, .5, 0], g, 0)
  const head = new THREE.Group(); head.position.set(0, 3.05, 0); g.add(head); solid(geo.head, look.skin ?? '#e8a878', [.52, .58, .5], [0, 0, 0], head, .07); mesh(geo.head, toon(look.hair ?? '#2a1a2e'), [.56, .45, .54], [0, .24, -.1], head)
  mesh(geo.plane, sticker(faceTexture(c, look.face ?? 'risa')), [.86, .86, 1], [0, -.05, .56], head)
  const arms = [-1, 1].map(side => { const a = new THREE.Group(); a.position.set(side * .68 * b, 2.35, 0); g.add(a); solid(geo.box, look.shirt, [.34, 1.3, .38], [0, -.55, 0], a, .06); solid(geo.head, look.skin ?? '#e8a878', [.23, .23, .23], [0, -1.25, 0], a, .05); return a })
  return { g, head, arms }
}
const faces = new WeakMap<Kit, Map<string, THREE.Texture>>()
export function faceTexture(c: { kit: Kit }, kind: 'risa' | 'serio' | 'gafas') {
  let own = faces.get(c.kit); if (!own) faces.set(c.kit, own = new Map()); let t = own.get(kind); if (t) return t
  t = c.kit.keep(paint(128, 128, g => {
    g.fillStyle = g.strokeStyle = '#120a1e'; g.lineWidth = 7; g.lineCap = 'round'
    if (kind === 'gafas') { g.beginPath(); g.roundRect(22, 42, 38, 25, 8); g.roundRect(68, 42, 38, 25, 8); g.fill(); g.fillRect(54, 46, 20, 7); g.fillStyle = '#ffffff90'; g.fillRect(30, 47, 6, 12); g.fillRect(76, 47, 6, 12) }
    else for (const x of [44, 84]) { g.beginPath(); g.ellipse(x, 56, 7, 10, 0, 0, 7); g.fill(); if (kind === 'serio') { g.beginPath(); g.moveTo(x - 14, 38 + (x < 64 ? 0 : 6)); g.lineTo(x + 14, 38 + (x < 64 ? 6 : 0)); g.stroke() } }
    g.beginPath(); if (kind === 'risa') { g.fillStyle = '#fff'; g.arc(64, 78, 18, 0, Math.PI); g.closePath(); g.fill(); g.stroke() } else { g.moveTo(48, 90); g.lineTo(80, 90); g.stroke() }
  })); own.set(kind, t); return t
}

// --- Pieces shared by several places --------------------------------------------------------------------
type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void
const wallTexture = (c: Ctx, w: number, h: number, draw: Paint, repeat?: [number, number]) => { const t = c.mine(paint(w, h, g => draw(g, w, h))); if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat) } return t }
/** Back wall, side walls and roof of a closed room, all with the same skin. */
function box(c: Ctx, back: THREE.Texture, side: THREE.Texture | string, roof: string | null = tint(c.theme.wall, .3), top = ROOF) {
  const { mesh, geo, toon } = c.kit
  mesh(geo.plane, c.picture(back), [c.w * 2, top, 1], [0, top / 2, -DEPTH], c.still)
  for (const s of [-1, 1]) { const m = typeof side === 'string' ? toon(side) : c.picture(side); mesh(geo.plane, m, [DEPTH + 8, top, 1], [s * c.w, top / 2, -DEPTH / 2 + 4], c.still).rotation.y = -s * Math.PI / 2 }
  if (roof) { mesh(geo.plane, toon(roof), [c.w * 2, DEPTH + 8, 1], [0, top, -DEPTH / 2 + 4], c.still).rotation.x = Math.PI / 2; for (let i = 0; i < 7; i++) c.kit.solid(geo.box, tint(c.theme.wall, .62), [c.w * 2, .55, .8], [0, top - .3, 1.5 - i * 4.2], c.still, .07) }
}
function ground(c: Ctx, w: number, h: number, draw: Paint, repeat: [number, number]) {
  const t = wallTexture(c, w, h, draw, repeat); c.kit.mesh(c.kit.geo.plane, c.picture(t), [c.half * 2 + 10, DEPTH + 10, 1], [0, 0, -DEPTH / 2 + 5], c.still).rotation.x = -Math.PI / 2
}
/** Halftone dots, stronger towards the corners: the print of the cover. */
const dots: (color: string) => Paint = color => (g, w, h) => { g.fillStyle = color; for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 8; x < w; x += 16) { const r = Math.max(0, Math.hypot(x - w / 2, (y - h * .6) * 1.4) / (w * .6) - .35) * 8; if (r > .7) { g.beginPath(); g.arc(x, y, Math.min(7, r), 0, 7); g.fill() } } }
const word = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, edge = '#120a1e', line = 14) => { g.font = `400 ${size}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = line; g.strokeStyle = edge; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y) }
const spread = (n: number, from: number, step: number, w: number, aisle: number, facing: boolean): Spot[] => Array.from({ length: n }, (_, i) => { const s = i % 2 ? 1 : -1; return { x: s * (aisle + hash(i + 3) * (w - aisle - .8)), z: from + Math.floor(i / 8) * step + hash(i + 50) * 1.2, facing } })

/** Everything about each place that is not a target. */
export function buildSet(c: Ctx): SetInfo {
  const { solid, mesh, geo, toon, tex, sticker } = c.kit, { still, room, w, half, theme, moving, flat, reduced } = c, dark = tint(theme.wall, .45)
  const each = (n: number, draw: (s: number, i: number) => void) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) draw(s, i) }

  if (theme.name === 'LA PUERTA') {
    // The street: bricks, the door of the club with its queue and its doorman, and the city behind.
    const brick: Paint = (g, W, H) => { g.fillStyle = tint(theme.wall, .75); g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 32) for (let x = -(y / 32 % 2) * 32; x < W; x += 64) { g.fillStyle = tint(theme.wall, .85 + hash(x + y * 3) * .45); g.fillRect(x + 3, y + 3, 58, 26) } }
    mesh(geo.plane, c.picture(wallTexture(c, 1024, 512, (g, W, H) => { const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#160b33'); sky.addColorStop(1, '#5b2a72'); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.fillStyle = '#ffe9b0'; for (let i = 0; i < 70; i++) g.fillRect(hash(i) * W, hash(i + 9) * H * .6, 3, 3); g.beginPath(); g.arc(170, 110, 46, 0, 7); g.fill(); for (let i = 0; i < 16; i++) { const h = 120 + hash(i + 70) * 190; g.fillStyle = i % 2 ? '#120a2b' : '#1d1140'; g.fillRect(i * 64, H - h, 66, h); g.fillStyle = '#ffd21f'; for (let j = 0; j < 14; j++) if (hash(i * 20 + j) > .55) g.fillRect(i * 64 + 10 + j % 3 * 18, H - h + 14 + Math.floor(j / 3) * 26, 9, 13) } })), [half * 5, 30, 1], [0, 14, -DEPTH - 6], still)
    mesh(geo.plane, c.picture(wallTexture(c, 512, 256, brick, [2, 1.6])), [half * 2.2, 12.6, 1], [0, 6.3, -DEPTH], still); solid(geo.box, theme.accent, [half * 2.2, .5, .8], [0, 12.7, -DEPTH + .1], still, .08, CREAM)
    each(1, s => { const side = mesh(geo.plane, c.picture(wallTexture(c, 512, 256, brick, [3, 1.2])), [16, 9, 1], [s * half * 1.02, 4.5, -DEPTH + 8], still); side.rotation.y = -s * Math.PI / 2 })
    // Double door: ajar, with the light of the party; the queue event throws it open.
    solid(geo.box, INK, [7.2, 7.2, .5], [0, 3.6, -DEPTH + .3], still, .16, theme.neon); const inside = mesh(geo.plane, c.picture(wallTexture(c, 256, 256, g => { for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#ff3dbb' : '#ffd21f'; g.beginPath(); g.moveTo(128, 150); g.lineTo(128 + Math.cos(i * .349) * 300, 150 + Math.sin(i * .349) * 300); g.lineTo(128 + Math.cos(i * .349 + .35) * 300, 150 + Math.sin(i * .349 + .35) * 300); g.fill() } })), [6.4, 6.6, 1], [0, 3.4, -DEPTH + .62], room)
    const doors = [-1, 1].map(s => { const d = new THREE.Group(); d.position.set(s * 3.25, 3.35, -DEPTH + .8); room.add(d); solid(geo.box, 0xc4362f, [3.2, 6.6, .22], [-s * 1.6, 0, 0], d, .08); solid(geo.disc, 0x9df6ff, [.62, .62, .1], [-s * 1.6, 1.4, .14], d, .1, 0xffd21f); solid(geo.box, 0xffd21f, [.16, 1.5, .2], [-s * 2.8, -.5, .2], d, .05); return d }); let open = .25
    moving.push((now, beat, m) => { open += ((m.event === 'cola' ? 1.9 : m.joy > .9 ? 1.2 : .25 + beat * .08) - open) * .12; doors.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * open }); inside.rotation.z = reduced ? 0 : Math.sin(now) * .06 })
    solid(geo.box, theme.accent, [8.6, .4, 2.6], [0, 7.5, -DEPTH + 1.4], still, .1, CREAM); for (let i = 0; i < 9; i++) { const bulb = flat(0xffe45c); mesh(geo.ball, bulb, [.2, .2, .2], [-3.9 + i * .98, 7.4, -DEPTH + 2.75], room); moving.push(now => bulb.color.set((Math.floor(now * 6) + i) % 3 ? 0xffe45c : 0xff8a2b)) }
    mesh(geo.plane, toon(0xc4362f), [5, 20, 1], [0, .04, -DEPTH + 12], still).rotation.x = -Math.PI / 2
    each(5, (s, i) => { const z = -7.5 - i * 3.4; solid(geo.rod, 0xffd21f, [.12, 1.9, .12], [s * 3, .95, z], still, .05); solid(geo.head, 0xffd21f, [.23, .23, .23], [s * 3, 2, z], still, .05); if (i < 4) { const rope = mesh(geo.rod, toon(0xff3d33), [.1, 3.4, .1], [s * 3, 1.5, z - 1.7], still); rope.rotation.x = Math.PI / 2 } })
    // The doorman does not smile.
    const doorman = figure(c, room, [-4.5, 0, -DEPTH + 5.5], { shirt: 0x1c1530, face: 'gafas', hair: '#1c1530', tall: 1.55, wide: 1.35 }), fan = figure(c, room, [4.6, 0, -DEPTH + 5], { shirt: 0xff5fa8, tall: 1.2, hair: '#f0b93a' })
    moving.push((now, _, m) => { doorman.arms[0].rotation.set(-1.25, 0, .75); doorman.arms[1].rotation.set(-1.25, 0, -.75); doorman.head.rotation.y = m.event === 'cola' ? Math.sin(now * 14) * .7 : Math.sin(now * .7) * .4; fan.arms[1].rotation.x = -2.6 + Math.sin(now * 8) * .3; fan.g.position.y = reduced ? 0 : Math.abs(Math.sin(now * 5)) * .2 })
    ground(c, 256, 256, (g, W, H) => { g.fillStyle = theme.floor; g.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#ffffff12' : '#00000026'; g.fillRect(hash(i) * W, hash(i + 5) * H, 5, 5) } g.fillStyle = '#ffffff1f'; g.fillRect(0, 0, W, 5) }, [5, 6])
    each(3, (s, i) => solid(geo.box, i % 2 ? 0x2c2145 : 0x19a86b, [1.5, 2, 1.4], [s * (half - 1.4), 1, -13 - i * 4], still, .08))
    return { crowd: Array.from({ length: 30 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (4.2 + hash(i) * 2.6), z: 9 + Math.floor(i / 2) * 1.05, facing: i % 5 === 0 })), tiles: false }
  }

  if (theme.name === 'EL GUARDARROPA') {
    const paper: Paint = (g, W, H) => { g.fillStyle = tint(theme.wall, .9); g.fillRect(0, 0, W, H); g.fillStyle = tint(theme.wall, .7); for (let i = 0; i < 8; i++) g.fillRect(i * 64, 0, 32, H); g.fillStyle = '#ffd21f55'; for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 64 + 48, y * 64 + 32, 8, 0, 7); g.fill() } }
    box(c, wallTexture(c, 512, 256, paper), wallTexture(c, 512, 256, paper, [2, 1])); solid(geo.box, 0x7a1a24, [w * 2, .5, .4], [0, 7.6, -DEPTH + .3], still, .06)
    // The counter, its bell, the pigeonholes with tickets and who looks after them.
    solid(geo.box, 0x8a2a20, [w * 1.7, 2.6, 1.5], [0, 1.3, -DEPTH + 5], still, .1); solid(geo.box, 0xffd21f, [w * 1.76, .26, 1.8], [0, 2.7, -DEPTH + 5], still, .07); solid(geo.ball, 0xffe45c, [.42, .32, .42], [2.6, 3, -DEPTH + 5.3], still, .05)
    for (let i = 0; i < 24; i++) { const x = (i % 8 - 3.5) * 1.02, y = 8.5 + Math.floor(i / 8) * .95; solid(geo.box, tint(theme.wall, .4), [.9, .82, .3], [x, y, -DEPTH + .3], still, 0); if (hash(i) > .3) mesh(geo.box, flat(['#fff3d6', '#ffd21f', '#38e0d0'][i % 3]), [.36, .5, .06], [x, y, -DEPTH + .5], still) }
    const clerk = figure(c, room, [-2.4, .6, -DEPTH + 3.4], { shirt: 0x38e0d0, hair: '#ff5fa8', tall: 1.25 }); moving.push((now, _, m) => { const panic = m.event === 'percheros' || m.boss; clerk.arms.forEach((a, i) => { a.rotation.x = panic ? -2.7 + Math.sin(now * 18 + i) * .4 : -.6 + Math.sin(now * 3 + i * 2) * .3 }); clerk.head.rotation.z = Math.sin(now * 2) * .12 })
    // Coats hang from two rails that never stop.
    const COLORS = ['#38e0d0', '#ffd21f', '#ff8a2b', '#7a35d8', '#fff3d6', '#ff5fa8', '#19a86b']
    each(1, s => {
      const rail = mesh(geo.rod, toon(0xd8d4ee), [.1, 22, .1], [s * (w - 1.7), 6.9, -15], still); rail.rotation.x = Math.PI / 2
      const coats = Array.from({ length: 11 }, (_, i) => { const g = new THREE.Group(); room.add(g); coat(c, g, COLORS[(i * 3 + (s > 0 ? 2 : 0)) % 7], i % 3); room.updateMatrixWorld(true); melt(g, c.mine); return g }); let run = 0
      moving.push((now, _, m) => { run += (m.event === 'percheros' ? .16 : .014) * (reduced ? .3 : 1); coats.forEach((o, i) => { const q = ((i / 11 + run * .06 * s) % 1 + 1) % 1; o.position.set(s * (w - 1.7), 6.85, -5 - q * 20.5); o.rotation.set(0, s * .35, Math.sin(now * 2 + i) * (m.event === 'percheros' ? .22 : .05)) }) })
    })
    each(3, (s, i) => { solid(geo.box, 0x5a1430, [.3, 9, .3], [s * (w - .5), 4.5, -7 - i * 7], still, .05); solid(geo.box, ['#ff8a2b', '#7a35d8', '#38e0d0'][i], [1.5, .9, 1.1], [s * (w - 1.4), .45, -9 - i * 6], still, .07) })
    ground(c, 256, 256, (g, W) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? theme.floor : tint(theme.floor, 1.45); g.fillRect(x * W / 4, y * W / 4, W / 4, W / 4) } }, [4, 5])
    return { crowd: spread(14, 12, 4.5, w, 3.6, false), tiles: false }
  }

  if (theme.name === 'LA BARRA') {
    const wood: Paint = (g, W, H) => { g.fillStyle = tint(theme.wall, .62); g.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) { g.fillStyle = tint(theme.wall, .5 + hash(i) * .35); g.fillRect(i * W / 16 + 2, 0, W / 16 - 4, H) } }
    box(c, wallTexture(c, 512, 256, (g, W, H) => { wood(g, W, H); dots(tint(theme.wall, .35))(g, W, H) }), wallTexture(c, 512, 256, wood, [2, 1]))
    // The shelves of bottles, lit from behind, and the bar in front.
    const BOTTLES = ['#19c3c0', '#ff3d6e', '#6fe04a', '#ffd21f', '#7a35d8', '#fff3d6']
    solid(geo.box, 0x3a1608, [w * 1.72, 7, .5], [0, 7.4, -DEPTH + .5], still, .14, 0xffd21f); mesh(geo.plane, flat(tint(theme.neon, .9)), [w * 1.62, 6.5, 1], [0, 7.4, -DEPTH + .8], still)
    for (const [n, y] of [5.3, 7.5, 9.7].entries()) { solid(geo.box, 0x7a3a18, [w * 1.66, .26, 1.1], [0, y, -DEPTH + 1.2], still, .06); for (let i = 0; i < 16; i++) { const x = (i - 7.5) * w * .103, h = .8 + hash(i + n * 20) * .7, color = BOTTLES[(i * 5 + n) % 6]; solid(geo.rod, color, [.24, h, .24], [x, y + .14 + h / 2, -DEPTH + 1.2], still, .05); mesh(geo.rod, toon(color), [.1, .5, .1], [x, y + h + .3, -DEPTH + 1.2], still) } }
    solid(geo.box, 0x7a3a18, [w * 1.8, 3.1, 1.7], [0, 1.55, -DEPTH + 6], still, .12); solid(geo.box, 0xfff3d6, [w * 1.86, .3, 2.2], [0, 3.2, -DEPTH + 6], still, .08); mesh(geo.box, flat(theme.accent), [w * 1.8, .16, .1], [0, .5, -DEPTH + 6.95], still)
    for (let i = 0; i < 7; i++) { const x = (i - 3) * w * .27; solid(geo.rod, 0xc9d2dc, [.12, 1.7, .12], [x, .85, -DEPTH + 8.2], still, .04); solid(geo.rod, 0xff3d6e, [.62, .34, .62], [x, 1.85, -DEPTH + 8.2], still, .07) }
    for (const x of [-4.4, 4.2]) { solid(geo.box, 0xffd21f, [.9, 1.5, .7], [x, 4.1, -DEPTH + 6], still, .08); each(1, s => solid(geo.rod, INK, [.1, .7, .1], [x + s * .24, 5, -DEPTH + 6.3], still, 0)) }
    const barman = figure(c, room, [1.7, 1.1, -DEPTH + 4], { shirt: 0xfff3d6, hair: '#6b3a1e', tall: 1.4 }), shaker = solid(geo.rod, 0xe6ecff, [.26, .8, .26], [0, -1.6, 0], barman.arms[1], .06)
    moving.push((now, _, m) => { const wild = m.event === 'chupitos'; barman.arms[1].rotation.x = -2.2 + Math.sin(now * (wild ? 26 : 13)) * .35; barman.arms[0].rotation.x = wild ? -2.6 : -.5; shaker.rotation.z = Math.sin(now * 13) * .3; barman.g.position.x = 1.7 + (reduced ? 0 : Math.sin(now * (wild ? 2.4 : .6)) * 2.2) })
    // Spouts of light when the house pays.
    each(2, (s, i) => { const jet = mesh(geo.beam, c.glow(['#19c3c0', '#ff3d6e'][i], .55), [1.1, 6, 1.1], [s * (1.8 + i * 3), 3.4, -DEPTH + 6], room); jet.rotation.x = Math.PI; moving.push((now, _, m) => { jet.visible = m.event === 'chupitos'; jet.scale.y = 5 + Math.sin(now * 12 + i) * 1.4 }) })
    each(3, (s, i) => { const x = s * (w - 2), z = -8.5 - i * 4; solid(geo.rod, 0x3a1608, [.16, 2.4, .16], [x, 1.2, z], still, .05); solid(geo.rod, 0xfff3d6, [1.1, .2, 1.1], [x, 2.4, z], still, .07); solid(geo.rod, BOTTLES[i + 1], [.2, .6, .2], [x + .3, 2.8, z], still, .05); solid(geo.cone, BOTTLES[i], [.26, .5, .26], [x - .4, 2.75, z], still, .05) })
    each(1, s => solid(geo.box, tint(theme.wall, .9), [.6, ROOF, 1.2], [s * (w - .3), ROOF / 2, -DEPTH + 9], still, .08))
    ground(c, 256, 256, (g, W, H) => { for (let i = 0; i < 8; i++) { g.fillStyle = tint(theme.floor, .8 + hash(i + 2) * .8); g.fillRect(i * W / 8, 0, W / 8 - 3, H); g.fillStyle = '#0003'; g.fillRect(i * W / 8, hash(i) * H, W / 8 - 3, 4) } }, [5, 3])
    return { crowd: [...Array.from({ length: 10 }, (_, i) => ({ x: (i - 4.5) * w * .19 + hash(i) * .3, z: DEPTH - 8.9, facing: i % 3 === 0 })), ...spread(14, 9.5, 4, w, 4.6, true)], tiles: false }
  }

  if (theme.name === 'LOS BAÑOS') {
    const tile: Paint = (g, W, H) => { g.fillStyle = '#e8fffb'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) { g.fillStyle = y > H * .52 ? tint(theme.wall, .8 + hash(x + y) * .35) : hash(x * 3 + y) > .93 ? theme.accent : tint(theme.wall, 1.25 + hash(x + y) * .2); g.fillRect(x + 2, y + 2, 28, 28) } }
    box(c, wallTexture(c, 1024, 512, tile), wallTexture(c, 1024, 512, tile, [1.6, 1]), tint(theme.wall, .55))
    // Graffiti over the cubicles.
    mesh(geo.plane, c.picture(wallTexture(c, 512, 128, g => { word(g, 'AQUÍ SE LIGA', 140, 46, 40, theme.accent); word(g, 'DANZ ♥', 330, 84, 54, theme.neon); word(g, 'TOÑI 4EVER', 440, 36, 30, '#fff3d6') }), true), [12.4, 3.1, 1], [0, 8.4, -DEPTH + .3], still)
    each(1, s => {
      for (let i = 0; i < 4; i++) { const z = -8 - i * 4.6; solid(geo.ball, 0xffffff, [1.1, .5, 1.2], [s * (w - 1), 3, z], still, .07); solid(geo.box, 0xffffff, [.7, 2.8, .7], [s * (w - .6), 1.4, z], still, .06); mesh(geo.rod, toon(0xc9d2dc), [.1, .8, .1], [s * (w - .7), 3.8, z], still); solid(geo.box, 0xffffff, [.8, 1, .9], [s * (w - .4), 5, z + 2.2], still, .07) }
    })
    // Water: only when it floods.
    const water = mesh(geo.plane, c.mine(new THREE.MeshBasicMaterial({ color: 0x6fe8ff, transparent: true, opacity: .55, depthWrite: false })), [w * 2, DEPTH + 6, 1], [0, -.3, -DEPTH / 2 + 3], room); water.rotation.x = -Math.PI / 2; let level = 0
    const drops = Array.from({ length: 5 }, (_, i) => mesh(geo.ring, c.glow(0xffffff, .5), [1, 1, 1], [(hash(i) - .5) * w * 1.6, .1, -7 - i * 3.6], room)); drops.forEach(o => { o.rotation.x = -Math.PI / 2 })
    moving.push((now, _, m) => { level += ((m.event === 'inundacion' ? 1 : 0) - level) * .03; water.visible = level > .02; water.position.y = level * .75 + Math.sin(now * 2) * .06 * level; drops.forEach((o, i) => { const q = (now * .7 + i * .37) % 1; o.scale.setScalar(.2 + q * (1 + level * 1.6)); o.position.y = water.position.y + .06; (o.material as THREE.MeshBasicMaterial).opacity = (1 - q) * (.2 + level * .5) }) })
    const queue = figure(c, room, [w - 2.6, 0, -DEPTH + 4.4], { shirt: 0xff5fa8, face: 'serio', hair: '#ffd21f', tall: 1.2 }); moving.push(now => { queue.g.rotation.z = Math.sin(now * 9) * .06; queue.g.position.y = reduced ? 0 : Math.abs(Math.sin(now * 9)) * .1; queue.arms.forEach((a, i) => { a.rotation.set(-.5, 0, i ? -.5 : .5) }) })
    ground(c, 256, 256, (g, W) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#dff7f4' : theme.floor; g.fillRect(x * W / 8 + 1, y * W / 8 + 1, W / 8 - 2, W / 8 - 2) } }, [4, 5])
    return { crowd: spread(12, 11, 5, w, 4.4, true), tiles: false }
  }

  if (theme.name === 'LA TERRAZA') {
    // Dawn over the sea, with the city on both sides and nobody willing to leave.
    mesh(geo.plane, c.picture(wallTexture(c, 1024, 512, (g, W, H) => {
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#5a2aa0'); sky.addColorStop(.45, '#ff5f8a'); sky.addColorStop(.72, '#ffb13d'); g.fillStyle = sky; g.fillRect(0, 0, W, H)
      g.fillStyle = '#ffffff24'; for (let i = 0; i < 22; i += 2) { const a = i / 22 * Math.PI * 2; g.beginPath(); g.moveTo(512, 300); g.lineTo(512 + Math.cos(a) * 900, 300 + Math.sin(a) * 900); g.lineTo(512 + Math.cos(a + .28) * 900, 300 + Math.sin(a + .28) * 900); g.fill() }
      g.fillStyle = '#fff3d6'; for (const [x, y, s] of [[180, 130, 1], [820, 90, 1.3], [660, 190, .7], [340, 220, .6]]) for (const [dx, dy, r] of [[0, 0, 30], [32, 6, 24], [-32, 8, 22], [8, -16, 24]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill() }
      g.fillStyle = '#17b8c4'; g.fillRect(0, 372, W, 140); g.fillStyle = '#ffffff70'; for (let i = 0; i < 40; i++) g.fillRect(400 + hash(i) * 224 - 40, 378 + i * 3.2, 30 + hash(i + 3) * 60, 3)
      for (let i = 0; i < 14; i++) { const side = i < 7 ? 0 : W - 330, h = 40 + hash(i + 40) * 110; g.fillStyle = i % 2 ? '#4a1a5e' : '#6a2672'; g.fillRect(side + i % 7 * 48, 390 - h, 50, h) }
    })), [half * 2 + 26, 32, 1], [0, 10, -DEPTH - 3], still)
    const sun = new THREE.Group(); sun.position.set(0, 9.4, -DEPTH - 1); room.add(sun); mesh(geo.disc, flat(0xffe45c), [3.8, 3.8, .1], [0, 0, 0], sun); mesh(geo.disc, flat(0xfff3d6), [4.2, 4.2, .08], [0, 0, -.1], sun); moving.push((_, beat, m) => { sun.scale.setScalar(1 + beat * .05); sun.position.y += ((m.boss ? -8 : 9.4) - sun.position.y) * .06 })
    each(5, (s, i) => { solid(geo.box, 0xfff3d6, [.22, 2.4, .22], [s * (1.4 + i * 2.2), 1.2, -DEPTH + 2], still, .05) }); solid(geo.box, 0xfff3d6, [half * 2.2, .26, .3], [0, 2.4, -DEPTH + 2], still, .06); solid(geo.box, 0xfff3d6, [half * 2.2, .16, .2], [0, 1.4, -DEPTH + 2], still, .05)
    each(3, (s, i) => { const palm = new THREE.Group(); palm.position.set(s * (half - 2.4 + i * .5), 0, -9.5 - i * 6); room.add(palm); solid(geo.rod, 0xb5622c, [.28, 6.4, .28], [0, 3.2, 0], palm, .07); const top = new THREE.Group(); palm.add(top); for (let j = 0; j < 7; j++) { const leaf = solid(geo.ball, j % 2 ? 0x19a86b : 0x2fd07f, [1.7, .16, .42], [0, 6.5, 0], top, .07); leaf.rotation.set(0, j * .9, -.35); leaf.translateX(1.4) } melt(top, c.mine); moving.push((now, _, m) => { palm.rotation.z = Math.sin(now * (m.event === 'lluvia' ? 4 : 1.1) + i + s) * (m.event === 'lluvia' ? .1 : .035) }) })
    // The pool, with its duck, and a chiringuito.
    solid(geo.box, 0xfff3d6, [8.4, .5, 5.2], [0, .2, -DEPTH + 7], still, .1); mesh(geo.box, flat(0x38d8f0), [7.6, .1, 4.4], [0, .48, -DEPTH + 7], still); const duck = new THREE.Group(); room.add(duck); solid(geo.torus, 0xffd21f, [.95, .95, 2.4], [0, .3, 0], duck, .08).rotation.x = Math.PI / 2; solid(geo.ball, 0xffd21f, [.45, .45, .45], [0, 1.2, .7], duck, .07); solid(geo.cone, 0xff8a2b, [.2, .4, .2], [0, 1.15, 1.2], duck, .05).rotation.x = Math.PI / 2; for (const x of [-.18, .18]) mesh(geo.ball, toon(INK), [.07, .09, .05], [x, 1.35, 1.1], duck)
    moving.push(now => { duck.position.set(Math.sin(now * .5) * 2.4, .5 + Math.sin(now * 2) * .08, -DEPTH + 7); duck.rotation.y = Math.cos(now * .5) * .8 })
    each(1, s => { for (let i = 0; i < 12; i++) { const q = i / 11, bulb = mesh(geo.head, flat(['#ffe45c', '#38e0d0', '#ff5fa8'][i % 3]), [.16, .2, .16], [s * (half - .8 - q * (half - 1)), 9.8 - Math.sin(q * Math.PI) * 1.5, -12 - q * 6], still); void bulb } })
    // Rain, as comic strokes.
    const rain = Array.from({ length: 34 }, (_, i) => { const o = mesh(geo.plane, c.kit.light(0xbfefff, .65), [.05, 1.7, 1], [0, -50, 0], room); o.userData.at = [(hash(i) - .5) * half * 1.7, hash(i + 40), -5 - hash(i + 80) * 16]; o.rotation.z = .12; return o })
    moving.push((now, _, m) => rain.forEach(o => { o.visible = m.event === 'lluvia'; const [x, q, z] = o.userData.at as number[]; o.position.set(x, 13 - ((now * 1.7 + q) % 1) * 13, z) }))
    ground(c, 256, 256, (g, W, H) => { for (let i = 0; i < 8; i++) { g.fillStyle = tint('#d9743c', .72 + hash(i + 4) * .35); g.fillRect(i * W / 8, 0, W / 8 - 4, H); g.fillStyle = '#7a1f58'; g.fillRect((i + 1) * W / 8 - 4, 0, 4, H) } }, [5, 2])
    return { crowd: spread(24, 9.5, 4.2, half, 4.2, true), tiles: false }
  }

  if (theme.name === 'EL BACKSTAGE') {
    const block: Paint = (g, W, H) => { g.fillStyle = tint(theme.wall, .5); g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 42) for (let x = -(y / 42 % 2) * 42; x < W; x += 85) { g.fillStyle = tint(theme.wall, .6 + hash(x + y * 2) * .22); g.fillRect(x + 2, y + 2, 81, 38) } g.fillStyle = '#ffd21f'; g.fillRect(0, H * .72, W, 10) }
    box(c, wallTexture(c, 512, 256, block), wallTexture(c, 512, 256, block, [2, 1]), '#0c1f22')
    // The dressing-room door, the poster wall and the pipes.
    solid(geo.box, 0xff3d6e, [3.4, 6, .4], [0, 3, -DEPTH + .3], still, .16, CREAM); mesh(geo.plane, c.picture(wallTexture(c, 256, 256, g => { g.fillStyle = '#ffd21f'; g.strokeStyle = '#120a1e'; g.lineWidth = 9; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 42 : 92, a = i * .628 - 1.571; g.lineTo(128 + Math.cos(a) * r, 104 + Math.sin(a) * r) } g.closePath(); g.fill(); g.stroke(); word(g, 'CAMERINO', 128, 222, 50, '#fff3d6') }), true), [2.7, 2.7, 1], [0, 3.8, -DEPTH + .56], still)
    each(1, s => { for (let i = 0; i < 3; i++) mesh(geo.plane, c.picture(wallTexture(c, 128, 192, (g, W, H) => { g.fillStyle = ['#ffd21f', '#38e0d0', '#ff5fa8'][(i + (s > 0 ? 1 : 0)) % 3]; g.fillRect(0, 0, W, H); word(g, ['BOOM', 'DANZ', 'HOY'][i], 64, 52, 48, '#fff3d6', '#120a1e', 9); g.fillStyle = '#120a1e'; g.beginPath(); g.arc(64, 124, 38, 0, 7); g.fill(); g.fillStyle = '#ff3d33'; g.beginPath(); g.arc(64, 124, 14, 0, 7); g.fill() })), [1.8, 2.7, 1], [s * (2.9 + i * 1.95), 7.6 + (i % 2) * .5, -DEPTH + .1], still).rotation.z = (hash(i + s) - .5) * .16 })
    for (const [y, r, color] of [[11.2, .34, 0xc9d2dc], [10.5, .2, 0xff9a1f]] as const) each(1, s => { const p = solid(geo.rod, color, [r, DEPTH, r], [s * w * (r > .3 ? .8 : .62), y, -DEPTH / 2], still, .05); p.rotation.x = Math.PI / 2 })
    const CASES = ['#2b7fff', '#ff9a1f', '#ff3d6e', '#7a35d8']
    each(4, (s, i) => { const x = s * (w - 1.35), z = -7 - i * 4.7; for (let j = 0; j < 3 - i % 2; j++) { solid(geo.box, CASES[(i + j + (s > 0 ? 1 : 0)) % 4], [2.2, 1.6, 2.9], [x, .85 + j * 1.75, z], still, .08, CREAM); mesh(geo.box, toon(0xc9d2dc), [2.26, .16, 2.96], [x, .85 + j * 1.75, z], still); mesh(geo.box, toon(INK), [.5, .3, .1], [x, .85 + j * 1.75, z + 1.5], still) } })
    each(2, (s, i) => { const lead = solid(geo.torus, [0xff3d33, 0xffd21f][i], [.75, .75, 1.3], [s * (2 + i * 1.4), .14, -9 - i * 5], still, .04); lead.rotation.x = Math.PI / 2 })
    const crew = figure(c, room, [-w + 3.4, 0, -DEPTH + 6], { shirt: 0x2c2145, hair: '#ff8a2b', face: 'serio', tall: 1.3 }), torch = mesh(geo.beam, c.glow(0xfff3d6, .5), [1.6, 9, 1.6], [0, -1.4, 0], crew.arms[1]); moving.push((now, _, m) => { crew.arms[1].rotation.set(m.event === 'apagon' ? -1.4 : -.8, 0, m.event === 'apagon' ? Math.sin(now * 3) * .7 : 0); torch.visible = m.event === 'apagon'; crew.arms[0].rotation.x = -1.9; crew.head.rotation.z = Math.sin(now * 3) * .08 })
    // Emergency lamp: the only thing that stays on in a blackout.
    const alarm = mesh(geo.plane, c.kit.light(0xff2a2a, 0, tex.soft), [9, 9, 1], [0, 7.2, -DEPTH + 1], room); solid(geo.ball, 0xff3d33, [.4, .34, .4], [0, 7.1, -DEPTH + .6], still, .06); moving.push((now, _, m) => { (alarm.material as THREE.MeshBasicMaterial).opacity = m.event === 'apagon' ? .35 + (reduced ? 0 : Math.sin(now * 7) * .3) : 0 })
    ground(c, 256, 256, (g, W, H) => { g.fillStyle = theme.floor; g.fillRect(0, 0, W, H); for (let i = 0; i < 160; i++) { g.fillStyle = i % 2 ? '#ffffff0f' : '#0002'; g.fillRect(hash(i) * W, hash(i + 5) * H, 9, 5) } g.save(); g.fillStyle = '#ffd21f'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 30, 0); g.lineTo(i * 30 + 15, 0); g.lineTo(i * 30 + 3, 16); g.lineTo(i * 30 - 12, 16); g.fill() } g.restore() }, [4, 4])
    return { crowd: spread(6, 13, 5, w, 3.8, true), tiles: false }
  }

  // --- The two rooms with a stage ------------------------------------------------------------------------------
  const cabin = theme.name === 'LA CABINA'
  const back = wallTexture(c, 1024, 512, (g, W, H) => {
    g.fillStyle = tint(theme.wall, .8); g.fillRect(0, 0, W, H); g.fillStyle = tint(theme.wall, 1.25)
    if (cabin) for (let r = 620; r > 40; r -= 58) { g.beginPath(); g.arc(512, 270, r, 0, 7); g.fillStyle = tint(theme.wall, Math.round(r / 58) % 2 ? .62 : 1.2); g.fill() }
    else for (let i = 0; i < 22; i += 2) { const a = i / 22 * Math.PI * 2; g.beginPath(); g.moveTo(512, 300); g.lineTo(512 + Math.cos(a) * 900, 300 + Math.sin(a) * 900); g.lineTo(512 + Math.cos(a + .286) * 900, 300 + Math.sin(a + .286) * 900); g.fill() }
    dots(tint(theme.wall, .42))(g, W, H)
  })
  box(c, back, dark, tint(theme.wall, .3), ROOF)
  each(6, (s, i) => solid(geo.box, tint(theme.wall, .95), [.55, ROOF, .7], [s * (w - .2), ROOF / 2, -3 - i * 4.6], still, .07)); for (const y of [2.6, 9.4]) each(1, s => mesh(geo.box, flat(theme.neon), [.14, .16, DEPTH], [s * (w - .55), y, -DEPTH / 2], still))
  for (let i = 0; i < 6; i++) solid(geo.box, tint(theme.wall, .8), [w * 2, .6, .7], [0, ROOF - .3, -1.5 - i * 4], still, .08)
  for (let i = 0; i < 5; i++) for (const x of [-.27, .27]) { const at: V3 = [x * w, ROOF - 1, -3.5 - i * 4], bulb = flat(theme.neon), on = new THREE.Color(theme.neon); solid(geo.cone, 0x2c2145, [.62, .55, .62], at, still, .08, CREAM); mesh(geo.ball, bulb, [.42, .3, .42], [at[0], at[1] - .3, at[2]], room); moving.push((now, beat, m) => { bulb.color.copy(on).multiplyScalar((reduced ? .8 : (Math.floor(now * 2.13) + i) % 3 ? .5 : .75 + beat * .5) * (1 - m.dark)) }) }
  for (const y of [10.6, 11.3]) solid(geo.box, 0x8d86b8, [half * 1.8, .16, .16], [0, y, -23], still, .05); for (let i = 0; i < 13; i++) mesh(geo.box, toon(0x8d86b8), [.09, .95, .09], [(-.9 + i * .15) * half, 10.95, -23], still).rotation.z = i % 2 ? .75 : -.75
  solid(geo.box, tint(theme.floor, .9), [half * 1.95, 1.1, 5], [0, .55, -DEPTH + 2.6], still, .1); mesh(geo.box, flat(theme.accent), [half * 1.95, .14, .1], [0, 1.02, -DEPTH + 5.2], still)
  solid(geo.box, 0x2c2145, [5.4, 1.5, 1.3], [0, 1.9, -DEPTH + 4], still, .1, CREAM); mesh(geo.plane, sticker(c.flower), [1.2, 1.2, 1], [0, 1.9, -DEPTH + 4.75], still)
  each(1, s => { const o = mesh(geo.rod, toon(INK), [.75, .12, .75], [s * 1.5, 2.72, -DEPTH + 4], room), l = mesh(geo.rod, toon(theme.accent), [.26, .16, .26], [s * 1.5, 2.74, -DEPTH + 4], room); moving.push(now => { o.rotation.y = l.rotation.y = now * 3 }) })
  if (cabin) {
    // You are up on the decks: a wall of loudspeakers and two giant records turning on both sides.
    each(4, (s, i) => { for (const y of [1.6, 4.5, 7.4]) { const z = -7.5 - i * 4.6; solid(geo.box, 0x2c2145, [2, 2.7, 2.7], [s * (w - 1.2), y, z], still, .09, CREAM); mesh(geo.ball, toon(0xff3d33), [.34, .95, .95], [s * (w - 2.2), y, z], still); mesh(geo.ball, toon(0xffd21f), [.42, .4, .4], [s * (w - 2.25), y, z], still) } })
    each(1, s => { const deck = new THREE.Group(); deck.position.set(s * 4.4, .5, -11.5); room.add(deck); solid(geo.rod, 0x2c2145, [2.5, .6, 2.5], [0, 0, 0], deck, .12, CREAM); const disc = mesh(geo.plane, sticker(tex.grooves), [4.5, 4.5, 1], [0, .34, 0], deck); disc.rotation.x = -Math.PI / 2; mesh(geo.rod, toon(theme.accent), [.7, .1, .7], [0, .36, 0], deck); moving.push((now, _, m) => { disc.rotation.z = now * (m.event === 'bucle' ? -9 : 2) }) })
    each(2, (s, i) => { const ray = mesh(geo.beam, c.glow(i ? theme.neon : theme.accent, .3), [.5, 22, .5], [s * (3 + i * 4), 1.2, -DEPTH + 4], room); moving.push((now, beat) => { ray.rotation.set(Math.PI - .5, 0, s * (.3 + i * .3) + (reduced ? 0 : Math.sin(now * 1.4 + i) * .4)); (ray.material as THREE.MeshBasicMaterial).opacity = .14 + beat * .2 }) })
    return { crowd: spread(30, 14, 2.4, w, 3.4, false), tiles: true }
  }
  // The dance floor: podiums with dancers in the middle of the crowd.
  each(1, s => {
    const x = s * Math.min(5.2, half * .5), z = -15.5; solid(geo.rod, 0x2c2145, [1.5, 2.2, 1.5], [x, 1.1, z], still, .1, CREAM); mesh(geo.rod, flat(theme.accent), [1.56, .16, 1.56], [x, 1.9, z], still)
    const d = figure(c, room, [x, 2.2, z], { shirt: s < 0 ? 0x38e0d0 : 0xffd21f, hair: s < 0 ? '#ff5fa8' : '#2a1a2e' }); moving.push(now => { const q = now * 6.7; d.g.rotation.y = Math.sin(q / 4) * .6; d.g.position.y = 2.2 + (reduced ? 0 : Math.abs(Math.sin(q)) * .25); d.arms.forEach((a, i) => { a.rotation.set(-2.4 + Math.sin(q + i * 2) * .6, 0, i ? -.3 : .3) }) })
  })
  const mist = Array.from({ length: 6 }, (_, i) => mesh(geo.plane, c.mine(new THREE.MeshBasicMaterial({ color: 0xd9c8ff, map: tex.soft, transparent: true, opacity: 0, depthWrite: false, fog: false })), [15, 7, 1], [(i % 3 - 1) * 6, 2.2, -8 - i * 2.6], room)); moving.push((now, _, m) => mist.forEach((o, i) => { const mat = o.material as THREE.MeshBasicMaterial; mat.opacity += ((m.event === 'humo' ? .55 : 0) - mat.opacity) * .04; o.visible = mat.opacity > .01; o.position.x = (i % 3 - 1) * 6 + Math.sin(now * .5 + i) * 2 }))
  return { crowd: Array.from({ length: 64 }, (_, i) => ({ x: (hash(i + 1) * 2 - 1) * (half - 1.6), z: 10.5 + (i % 4) * 2.5 + hash(i + 50) * 1.2, facing: false })), tiles: true }
}

function coat(c: Ctx, g: THREE.Object3D, color: string, cut: number) {
  const { solid, mesh, geo, toon } = c.kit; mesh(geo.torus, toon(0xd8d4ee), [.2, .2, .6], [0, .1, 0], g); solid(geo.box, color, [1.5, 2.3 + cut * .5, .55], [0, -1.5 - cut * .25, 0], g, .07); for (const s of [-1, 1]) { const arm = solid(geo.box, color, [.42, 1.8, .45], [s * .85, -1.4, 0], g, .06); arm.rotation.z = s * .14 } mesh(geo.box, toon(INK), [.08, 1.9, .58], [0, -1.6, 0], g); mesh(geo.box, toon(CREAM), [.5, .3, .6], [0, -.42, 0], g)
}

// --- Things that break and what hangs over everyone ------------------------------------------------------------
export type Piece = { whole: THREE.Group; broken: THREE.Group; loose: Loose[]; tick?: (now: number, beat: number) => void }
export function buildThing(c: Ctx, p: Prop, parent: THREE.Group): Piece {
  const { solid, mesh, geo, toon, tex } = c.kit, { theme, flat, reduced } = c, whole = new THREE.Group(), broken = new THREE.Group(); parent.add(whole, broken); const out: Piece = { whole, broken, loose: [] }
  /** What falls: a copy of itself, darker, with the box around it. */
  const drop = (size: V3, draw: (to: THREE.Group) => void) => { const o = new THREE.Group(); broken.add(o); draw(o); out.loose.push({ o, size }) }
  const cable = (to: THREE.Object3D, up: number, x = 0) => mesh(geo.rod, toon(INK), [.05, up, .05], [x, up / 2, 0], to)
  switch (p.look) {
    case 'farola': { mesh(geo.rod, toon(0x2c2145), [.16, p.y, .16], [0, -p.y / 2, 0], parent); const lamp = (to: THREE.Group, on: boolean) => { solid(geo.box, INK, [1, .25, 1], [0, .75, 0], to, .06); solid(geo.box, on ? flat(0xffe45c) : 0x4a4360, [.75, 1.1, .75], [0, .1, 0], to, .08) }; lamp(whole, true); const halo = mesh(geo.plane, c.glow(0xffd76a, .5, tex.soft), [6, 6, 1], [0, 0, 0], whole); out.tick = (_, beat) => { (halo.material as THREE.MeshBasicMaterial).opacity = .35 + beat * .15 }; drop([1, 1.5, 1], o => lamp(o, false)); break }
    case 'ventana': { solid(geo.box, INK, [2, 2.4, .3], [0, 0, 0], parent, .1, CREAM); mesh(geo.box, flat(p.id % 3 ? 0xffe45c : 0xff5fa8), [1.7, 2.1, .34], [0, 0, .02], whole); const head = new THREE.Group(); whole.add(head); if (p.id % 2) { solid(geo.head, '#c98a5e', [.42, .48, .3], [0, -.45, .35], head, .06); mesh(geo.head, toon('#2a1a2e'), [.46, .3, .32], [0, -.2, .33], head) } mesh(geo.box, toon(INK), [.1, 2.1, .4], [0, 0, .04], whole); out.tick = now => { head.position.x = Math.sin(now * 2 + p.id) * .3 }; mesh(geo.box, toon(0x120a1e), [1.7, 2.1, .34], [0, 0, .02], broken); drop([.8, 1.1, .1], o => solid(geo.box, 0x9df6ff, [.8, 1.1, .1], [0, 0, .4], o, .05, CREAM)); break }
    case 'abrigo': { const colors = ['#ff5fa8', '#38e0d0', '#ffd21f', '#7a35d8'], color = colors[p.id % 4]; whole.position.y = 1.4; coat(c, whole, color, 0); cable(whole, 3); cable(broken, 3); drop([1.6, 2.4, .6], o => { o.position.y = 1.4; coat(c, o, color, 0) }); out.tick = now => { whole.rotation.z = Math.sin(now * 1.4 + p.id) * .08 }; break }
    case 'lampara': { const shade = (to: THREE.Group, on: boolean) => { solid(geo.cone, on ? theme.accent : 0x4a4360, [1, .8, 1], [0, .1, 0], to, .08, CREAM); mesh(geo.ball, on ? flat(0xfff3a0) : toon(INK), [.4, .4, .4], [0, -.4, 0], to) }; cable(parent, ROOF - p.y); shade(whole, true); mesh(geo.plane, c.glow(0xffe08a, .55, tex.soft), [4.4, 4.4, 1], [0, -.5, .5], whole); out.tick = now => { whole.rotation.z = reduced ? 0 : Math.sin(now * 1.3 + p.id) * .16 }; drop([1.8, 1, 1.8], o => shade(o, false)); break }
    case 'botella': { const color = ['#19c3c0', '#6fe04a', '#ffd21f', '#ff3d6e'][p.id % 4]; solid(geo.rod, color, [.5, 1.4, .5], [0, 0, .3], whole, .08, CREAM); solid(geo.rod, color, [.2, .8, .2], [0, 1, .3], whole, .06, CREAM); solid(geo.box, CREAM, [.6, .5, .1], [0, 0, .8], whole, .04); mesh(geo.plane, c.kit.sticker(tex.splat, { color }), [2.2, 2.2, 1], [0, -.4, .4], broken); drop([.4, .9, .4], o => solid(geo.rod, color, [.2, .8, .2], [0, .8, .5], o, .06, CREAM)); break }
    case 'retrete': { solid(geo.box, INK, [3.1, 6, .3], [0, 0, -.6], parent, .1, 0xc9ff3d); solid(geo.box, 0xffffff, [1.1, 1.3, .8], [0, -1.6, -.1], broken, .07); solid(geo.ball, 0xffffff, [.7, .4, .8], [0, -1.4, .4], broken, .06); const door = (to: THREE.Group) => { solid(geo.box, theme.accent, [2.7, 5.2, .25], [0, 0, 0], to, .09); solid(geo.box, CREAM, [.9, .5, .1], [0, 1.4, .18], to, .05); solid(geo.head, 0xffd21f, [.17, .17, .17], [1, -.2, .25], to, .04) }; const hinge = new THREE.Group(); whole.add(hinge); door(hinge); const eyes = [-.3, .3].map(x => mesh(geo.ball, flat(0xffffff), [.16, .22, .05], [x, .6, -.35], whole)); out.tick = now => { const q = reduced ? 0 : Math.max(0, Math.sin(now * .9 + p.id * 1.7) - .55) * 1.6; hinge.rotation.y = -q; hinge.position.x = -q * 1.1; eyes.forEach(e => { e.visible = q > .25 }) }; drop([2.7, 5.2, .3], door); break }
    case 'tubo': { const tube = flat(0xf4ffff); cable(parent, ROOF - p.y, -.9); cable(parent, ROOF - p.y, .9); solid(geo.box, 0xc9d2dc, [2.6, .22, .5], [0, .1, 0], whole, .06); mesh(geo.box, tube, [2.3, .2, .3], [0, -.1, .05], whole); mesh(geo.plane, c.glow(0xcffcff, .4, tex.soft), [6, 3, 1], [0, -.2, .3], whole); out.tick = now => tube.color.set(!reduced && hash(Math.floor(now * 12) + p.id) > .93 ? 0x3a6a70 : 0xf4ffff); drop([2.6, .3, .5], o => solid(geo.box, 0x4a4360, [2.6, .25, .5], [0, 0, 0], o, .06)); break }
    case 'espejo': { parent.rotation.y = p.fx < 0 ? .9 : -.9; solid(geo.box, 0xffd21f, [2.4, 3.2, .2], [0, 0, 0], parent, .1); mesh(geo.box, toon(0x9df6ff, 0x38bfe0, .5), [2, 2.8, .26], [0, 0, 0], whole); for (const x of [-.4, .1]) mesh(geo.box, flat(0xffffff), [.14, 2, .28], [x, 0, .01], whole).rotation.z = -.5; mesh(geo.box, toon(0x2a4a58), [2, 2.8, .26], [0, 0, 0], broken); for (let i = 0; i < 3; i++) drop([.8, 1, .1], o => { o.position.set((i - 1) * .6, i % 2 ? .6 : -.5, .3); solid(geo.box, 0x9df6ff, [.7, .9, .08], [0, 0, 0], o, .04, CREAM) }); break }
    case 'sombrilla': { mesh(geo.rod, toon(CREAM), [.09, p.y, .09], [0, -p.y / 2, 0], parent); const top = (to: THREE.Group) => { for (let i = 0; i < 8; i++) { const o = mesh(geo.box, toon(i % 2 ? CREAM : p.fx < 0 ? '#ff3d6e' : '#17b8c4'), [1.1, .12, 1.9], [Math.sin(i * .785) * 1, .1, Math.cos(i * .785) * 1], to); o.rotation.set(.28, i * .785, 0, 'YXZ') } solid(geo.head, 0xffd21f, [.2, .2, .2], [0, .5, 0], to, .05) }; top(whole); out.tick = now => { whole.rotation.y = now * .3; whole.rotation.z = Math.sin(now * 1.2 + p.id) * .06 }; drop([3, .5, 3], top); break }
    case 'farolillo': { const color = ['#ffe45c', '#ff5fa8', '#38e0d0'][p.id % 3]; cable(parent, 3); const ball = (to: THREE.Group, c1: string | number) => { solid(geo.ball, c1, [.75, .9, .75], [0, 0, 0], to, .08, CREAM); for (const y of [-.4, 0, .4]) mesh(geo.torus, toon(INK), [.72 - Math.abs(y) * .3, .72 - Math.abs(y) * .3, .3], [0, y, 0], to).rotation.x = Math.PI / 2 }; ball(whole, color); mesh(geo.plane, c.glow(color, .45, tex.soft), [4, 4, 1], [0, 0, .4], whole); out.tick = now => { whole.rotation.z = Math.sin(now * 1.6 + p.id) * .14 }; drop([1.4, 1.7, 1.4], o => ball(o, 0x5a5074)); break }
    case 'tumbona': { const bed = (to: THREE.Group) => { solid(geo.box, 0xffd21f, [1.4, .2, 3], [0, -.6, 0], to, .06); solid(geo.box, 0xff3d6e, [1.4, .2, 1.4], [0, 0, -1.6], to, .06).rotation.x = -.9; for (const x of [-.6, .6]) solid(geo.box, CREAM, [.14, .9, .14], [x, -1.1, .9], to, .04) }; bed(whole); drop([1.4, .6, 3], bed); break }
    case 'caja': { const color = p.id % 2 ? '#2b7fff' : '#ff9a1f', crate = (to: THREE.Group) => { solid(geo.box, color, [2.6, 2.6, 2.2], [0, 0, 0], to, .1, CREAM); mesh(geo.box, toon(0xc9d2dc), [2.68, .2, 2.28], [0, 0, 0], to); mesh(geo.box, toon(0xc9d2dc), [.2, 2.68, 2.28], [0, 0, 0], to) }; if (p.y > 4) solid(geo.box, 0x5a5074, [3, .25, 2.4], [0, -1.45, 0], parent, .06); crate(whole); drop([2.6, 2.6, 2.2], crate); break }
    // --- The eight traps ---
    case 'cartel': { const sign = c.picture(c.mine(paint(512, 192, g => { g.fillStyle = '#ff3d33'; g.beginPath(); g.roundRect(8, 8, 496, 176, 30); g.fill(); g.lineWidth = 12; g.strokeStyle = '#ffd21f'; g.stroke(); word(g, 'CLUB DANZ', 256, 102, 116, '#fff3d6') })), true), hang = (to: THREE.Group) => { solid(geo.box, INK, [5.6, 2.1, .5], [0, 0, 0], to, .12, CREAM); mesh(geo.plane, sign, [5.4, 2, 1], [0, 0, .3], to) }; for (const x of [-2.2, 2.2]) cable(whole, 6, x); hang(whole); drop([5.6, 2.1, .5], hang); break }
    case 'burra': { const rail = (to: THREE.Group) => { const bar = solid(geo.rod, 0xd8d4ee, [.12, 5.4, .12], [0, 1.3, 0], to, .05); bar.rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(-2 + i * 1.34, 1.3, 0); to.add(g); coat(c, g, ['#ff8a2b', '#7a35d8', '#38e0d0', '#ff5fa8'][i], 0) } }; for (const x of [-2.4, 2.4]) cable(whole, 4, x); rail(whole); drop([5.4, 2.6, .8], rail); break }
    case 'barril': { const keg = (to: THREE.Group) => { solid(geo.disc, 0xb5622c, [1.35, 1.35, 2.4], [0, 0, 0], to, .12, CREAM); for (const z of [-.7, .7]) mesh(geo.disc, toon(0xffd21f), [1.42, 1.42, .3], [0, 0, z], to); mesh(geo.plane, c.kit.sticker(c.flower), [1.6, 1.6, 1], [0, 0, 1.25], to) }; for (const x of [-1, 1]) cable(whole, 4, x); keg(whole); drop([2.6, 2.6, 2.4], keg); break }
    case 'cisterna': { const tank = (to: THREE.Group) => { solid(geo.box, 0xffffff, [3.4, 1.9, 1.7], [0, 0, 0], to, .12, 0xff5fa8); mesh(geo.rod, toon(0xc9d2dc), [.14, 1.6, .14], [1.3, -1.5, .5], to); solid(geo.box, 0xffd21f, [.24, .5, .24], [1.3, -2.4, .5], to, .05) }; for (const x of [-1.4, 1.4]) cable(whole, 4, x); tank(whole); drop([3.4, 2, 1.7], tank); break }
    case 'bolaza': { const mirror = c.mine(new THREE.MeshPhongMaterial({ color: 0xe6ecff, flatShading: true, specular: 0xffffff, shininess: 70, emissive: 0x55488f, fog: false })), ball = (to: THREE.Group) => { mesh(geo.facet, mirror, [1.55, 1.55, 1.55], [0, 0, 0], to); mesh(geo.ball, c.kit.shell(CREAM), [1.68, 1.68, 1.68], [0, 0, 0], to) }; cable(whole, 4); const spin = new THREE.Group(); whole.add(spin); ball(spin); out.tick = now => { spin.rotation.y = now }; drop([3, 3, 3], ball); break }
    case 'pinata': { const star = (to: THREE.Group) => { solid(geo.ball, 0xff5fa8, [1, 1, 1], [0, 0, 0], to, .09, CREAM); for (let i = 0; i < 7; i++) { const a = i * .898, o = solid(geo.cone, ['#ffd21f', '#38e0d0', '#6fe04a'][i % 3], [.45, 1.2, .45], [Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0], to, .07, CREAM); o.rotation.z = a - Math.PI / 2; mesh(geo.box, toon(0xff3d6e), [.08, .7, .04], [Math.cos(a) * 2.2, Math.sin(a) * 2.2 - .3, 0], to) } }; cable(whole, 5); const spin = new THREE.Group(); whole.add(spin); star(spin); out.tick = now => { spin.rotation.z = Math.sin(now * 1.8) * .3; spin.rotation.y = Math.sin(now) * .4 }; drop([2.6, 2.6, 1.6], star); break }
    case 'carga': { const load = (to: THREE.Group) => { solid(geo.box, 0xb5622c, [4.4, .3, 2.2], [0, -1.1, 0], to, .07); for (const [x, y, color] of [[-1.1, 0, '#ff3d6e'], [1.1, 0, '#2b7fff'], [0, 1.7, '#ffd21f']] as const) solid(geo.box, color, [2, 1.6, 1.9], [x, y, 0], to, .08, CREAM) }; for (const x of [-2, 2]) cable(whole, 4, x); load(whole); drop([4.4, 3, 2.2], load); break }
    default: { const bridge = (to: THREE.Group) => { for (const y of [-.5, .5]) solid(geo.box, 0x8d86b8, [6.4, .18, .3], [0, y, 0], to, .06); for (let i = 0; i < 8; i++) mesh(geo.box, toon(0x8d86b8), [.1, 1.2, .1], [-2.9 + i * .83, 0, 0], to).rotation.z = i % 2 ? .7 : -.7; for (const x of [-2.2, 0, 2.2]) { solid(geo.rod, 0x2c2145, [.44, .8, .44], [x, -1, 0], to, .06, CREAM); mesh(geo.ball, flat(x ? theme.neon : theme.accent), [.4, .24, .4], [x, -1.45, 0], to) } }; for (const x of [-2.6, 2.6]) cable(whole, 4, x); bridge(whole); drop([6.4, 1.8, .9], bridge) }
  }
  if (p.kind === 'trampa') {
    // A blinking ring says «shoot me».
    const ring = mesh(geo.ring, c.glow(0xffe45c, .9), [1, 1, 1], [0, -.25, 1.4], whole), sway = out.tick; ring.renderOrder = 5
    out.tick = (now, beat) => { sway?.(now, beat); ring.scale.setScalar(2.05 + (reduced ? 0 : Math.sin(now * 6) * .15)); (ring.material as THREE.MeshBasicMaterial).opacity = p.hp > 0 ? .5 + Math.sin(now * 6) * .3 : 0; whole.rotation.z = reduced ? 0 : Math.sin(now * .9) * .05 }
  }
  return out
}
