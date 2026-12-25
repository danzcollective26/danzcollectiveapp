import * as THREE from 'three'
import { ARENA_COLS, ARENA_ROWS, hash, onRing, type LayoutId } from '../arena/engine'
import { crowdModel } from './people'
import { canvasTexture, css, matrixAt, model, paintFlower, Sculpt, softDot, Stamp, type Materials } from './kit'

/** Everything around the playable floor: painted ground, crowd, stage wall, truss, beams and moving lights. */
export type Mood = { a: string; b: string; line: string; rim: number; beams: [number, number, number]; ambient: number; key: number; dark: string }
export const MOODS: Record<LayoutId, Mood> = {
  club: { a: '#1d6f7d', b: '#17536a', line: '#0b2a38', rim: 0x2ff0d0, beams: [0x2ff0d0, 0xff4fa0, 0xffc53a], ambient: 0x8fb4ff, key: 0xfff0d8, dark: '#071420' },
  almacen: { a: '#8a6a45', b: '#7a5b39', line: '#3d2b1b', rim: 0xffa53a, beams: [0xffb347, 0xff6a3a, 0xffe0a0], ambient: 0xffd9b0, key: 0xfff0d0, dark: '#1a110a' },
  cabina: { a: '#3a2272', b: '#2d1a5c', line: '#120a2b', rim: 0xb98cff, beams: [0xb98cff, 0xff5fa8, 0x4fd8ff], ambient: 0xb7a4ff, key: 0xffe8ff, dark: '#0d0720' },
  barra: { a: '#2a86b8', b: '#1f6c9c', line: '#0d3552', rim: 0x6fd3ff, beams: [0x4fd8ff, 0x59f0c8, 0xff789f], ambient: 0xa8dcff, key: 0xffffff, dark: '#061826' },
  taquillas: { a: '#d19a5a', b: '#c48c4d', line: '#fff6e0', rim: 0xb6f07a, beams: [0x9be36b, 0xffe066, 0x6fe0ff], ambient: 0xd0f0b0, key: 0xfffbe6, dark: '#0c1a0c' },
  backstage: { a: '#a5673d', b: '#935833', line: '#4a2716', rim: 0xff8a4a, beams: [0xff7a4a, 0xffc53a, 0xff4f7a], ambient: 0xffcfae, key: 0xfff0da, dark: '#1c0d08' },
  escenario: { a: '#4b2352', b: '#3d1b45', line: '#180a1c', rim: 0xff5fa8, beams: [0xff5fa8, 0xffc53a, 0x9a6bff], ambient: 0xf0b0ff, key: 0xfff0f6, dark: '#15061a' },
}
const PX = 128

function paintCell(c: CanvasRenderingContext2D, style: LayoutId, m: Mood, x: number, y: number, cx: number, cy: number) {
  const r = hash(77, cy * 31 + cx), odd = (cx + cy) % 2 === 0
  c.fillStyle = odd ? m.a : m.b; c.fillRect(x, y, PX, PX)
  if (style === 'club' || style === 'cabina') {
    // The lit tiles of the cover: some glow amber, pink or teal, all with worn edges.
    const lit = r % 7 === 0 ? (style === 'club' ? '#f0a23a' : '#ff5fa8') : r % 7 === 1 ? (style === 'club' ? '#3fc4b8' : '#4fb8ff') : r % 11 === 2 ? '#e0578f' : null
    if (lit) { c.globalAlpha = .62; c.fillStyle = lit; c.fillRect(x + 5, y + 5, PX - 10, PX - 10); c.globalAlpha = 1 }
    c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x + 7, y + 7, PX - 14, 5)
    c.strokeStyle = m.line; c.lineWidth = 6; c.strokeRect(x, y, PX, PX)
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 3
    if (r % 3 === 0) { c.beginPath(); c.moveTo(x + 20 + r % 40, y + 24); c.lineTo(x + 46 + r % 50, y + 40 + r % 30); c.stroke() }
  } else if (style === 'almacen') {
    c.fillStyle = 'rgba(40,22,8,.18)'; for (let n = 0; n < 3; n++) { c.beginPath(); c.arc(x + 14 + (r >> n * 4 & 95), y + 14 + (r >> n * 4 + 7 & 95), 3 + (r >> n & 7), 0, 7); c.fill() }
    c.strokeStyle = 'rgba(40,22,8,.35)'; c.lineWidth = 3; c.strokeRect(x, y, PX, PX)
    c.fillStyle = '#ffcf3a'; if (cy === 1 || cy === 7) c.fillRect(x, cy === 1 ? y + PX - 9 : y + 3, PX, 6); if (cx === 1 || cx === 9) c.fillRect(cx === 1 ? x + PX - 9 : x + 3, y, 6, PX)
  } else if (style === 'barra') {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j + cx + cy) % 2 ? '#3f9ccc' : '#e9f5fb'; c.globalAlpha = (i + j + cx + cy) % 2 ? .8 : .28; c.fillRect(x + i * 32 + 1.5, y + j * 32 + 1.5, 29, 29) } c.globalAlpha = 1
  } else if (style === 'taquillas') {
    c.strokeStyle = 'rgba(96,52,16,.4)'; c.lineWidth = 2; for (let n = 0; n < 4; n++) { c.beginPath(); c.moveTo(x, y + n * 32); c.lineTo(x + PX, y + n * 32); c.moveTo(x + (n * 53 + cx * 31) % PX, y + n * 32); c.lineTo(x + (n * 53 + cx * 31) % PX, y + n * 32 + 32); c.stroke() }
    c.fillStyle = m.line; if (cy === 4) c.fillRect(x, y + PX / 2 - 4, PX, 8); if (cx === 5) c.fillRect(x + PX / 2 - 4, y, 8, PX)
  } else if (style === 'backstage') {
    for (let n = 0; n < 4; n++) { c.fillStyle = ['#b5754a', '#a5673d', '#96592f', '#ad6e42'][(n + cx * 3 + cy) % 4]; c.fillRect(x, y + n * 32 + 1, PX, 30); c.strokeStyle = 'rgba(60,28,10,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 8, y + n * 32 + 11 + (r >> n & 7)); c.quadraticCurveTo(x + 60, y + n * 32 + 6, x + 120, y + n * 32 + 13); c.stroke(); c.fillStyle = m.line; c.fillRect(x + ((cx * 3 + n * 2) % 4) * 32, y + n * 32, 3, 32); c.fillRect(x, y + n * 32, PX, 2.5) }
  } else {
    for (let n = 0; n < 3; n++) { c.fillStyle = m.line; c.fillRect(x + n * 43, y, 3, PX); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x + n * 43 + 4, y, 12, PX) }
    if (r % 5 === 0) { c.strokeStyle = '#ff7ab8'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 46, y + 46); c.lineTo(x + 82, y + 82); c.moveTo(x + 82, y + 46); c.lineTo(x + 46, y + 82); c.stroke() }
  }
}
/** Pools of coloured club light painted into the ground: no extra real lights to pay for. */
function paintLight(c: CanvasRenderingContext2D, w: number, h: number, m: Mood, shade = .42) {
  c.globalCompositeOperation = 'lighter'
  m.beams.forEach((beam, i) => { const x = w * [.18, .82, .5][i], y = h * [.24, .72, .5][i], g = c.createRadialGradient(x, y, 0, x, y, w * .36); g.addColorStop(0, css(beam, .26)); g.addColorStop(1, css(beam, 0)); c.fillStyle = g; c.fillRect(0, 0, w, h) })
  c.globalCompositeOperation = 'source-over'
  const v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .38, w / 2, h / 2, Math.max(w, h) * .62); v.addColorStop(0, 'rgba(6,3,14,0)'); v.addColorStop(1, `rgba(6,3,14,${shade})`); c.fillStyle = v; c.fillRect(0, 0, w, h)
}
export const arenaGround = (style: LayoutId) => canvasTexture(ARENA_COLS * PX, ARENA_ROWS * PX, c => {
  const m = MOODS[style]
  for (let cy = 0; cy < ARENA_ROWS; cy++) for (let cx = 0; cx < ARENA_COLS; cx++) if (!onRing(cx, cy)) paintCell(c, style, m, cx * PX, cy * PX, cx, cy)
  if (style === 'club' || style === 'escenario') { c.globalAlpha = .2; paintFlower(c, 5.5 * PX, 4.5 * PX, 2.1 * PX, '#fff4dc', m.b); c.globalAlpha = 1 }
  paintLight(c, ARENA_COLS * PX, ARENA_ROWS * PX, m)
})
export type ChaseGround = 'club' | 'ropero' | 'cocina' | 'parking'
export const CHASE_MOODS: Record<ChaseGround, Mood> = {
  club: MOODS.club,
  ropero: { a: '#8c2440', b: '#7a1d36', line: '#e8b04a', rim: 0xffc35a, beams: [0xffb347, 0xff5f7f, 0xffe0a0], ambient: 0xffc0b0, key: 0xfff0d8, dark: '#1c060d' },
  cocina: { a: '#b9c9d2', b: '#4f7186', line: '#2c4552', rim: 0x9fe8ff, beams: [0x7fe3ff, 0xff7a5a, 0xffffff], ambient: 0xd8f0ff, key: 0xffffff, dark: '#0b161c' },
  parking: { a: '#565d70', b: '#4e5567', line: '#ffcf3a', rim: 0x8fd0ff, beams: [0x6fb8ff, 0xffcf3a, 0xff5fa8], ambient: 0xb8c8f0, key: 0xfff4e0, dark: '#0a0d16' },
}
/** Chase ground: 880 × 600 map units painted at 1.6 px each. */
export const chaseGround = (id: ChaseGround) => canvasTexture(1408, 960, c => {
  const m = CHASE_MOODS[id], U = 1.6
  c.scale(U, U)
  for (let ty = 0; ty < 10; ty++) for (let tx = 0; tx < 15; tx++) {
    const x = tx * 60 - 10, y = ty * 60, r = hash(41, ty * 17 + tx), odd = (tx + ty) % 2 === 0
    c.fillStyle = odd ? m.a : m.b; c.fillRect(x, y, 60, 60)
    if (id === 'club') { const lit = r % 6 === 0 ? '#f0a23a' : r % 6 === 1 ? '#3fc4b8' : r % 9 === 2 ? '#e0578f' : null; if (lit) { c.globalAlpha = .55; c.fillStyle = lit; c.fillRect(x + 2, y + 2, 56, 56); c.globalAlpha = 1 } c.strokeStyle = m.line; c.lineWidth = 3; c.strokeRect(x, y, 60, 60) }
    else if (id === 'ropero') { c.strokeStyle = css(0xe8b04a, .5); c.lineWidth = 2; c.beginPath(); c.moveTo(x + 30, y + 6); c.lineTo(x + 54, y + 30); c.lineTo(x + 30, y + 54); c.lineTo(x + 6, y + 30); c.closePath(); c.stroke(); c.globalAlpha = .55; paintFlower(c, x + 30, y + 30, 9, '#e8b04a', m.b); c.globalAlpha = 1 }
    else if (id === 'cocina') { c.strokeStyle = m.line; c.lineWidth = 1.5; c.strokeRect(x, y, 60, 60) }
    else if (r % 4 === 0) { c.fillStyle = 'rgba(10,12,20,.25)'; c.beginPath(); c.ellipse(x + 30, y + 34, 17, 9, r, 0, 7); c.fill() }
  }
  if (id === 'club') { c.globalAlpha = .22; paintFlower(c, 440, 300, 190, '#fff4dc', m.b); c.globalAlpha = 1 }
  if (id === 'ropero') { c.fillStyle = css(0xe8b04a, .2); c.fillRect(0, 258, 880, 84); c.fillStyle = '#e8b04a'; c.fillRect(0, 258, 880, 4); c.fillRect(0, 338, 880, 4) }
  if (id === 'cocina') { c.strokeStyle = '#ff5f3a'; c.lineWidth = 5; c.setLineDash([26, 14]); c.strokeRect(22, 22, 836, 556); c.setLineDash([]) }
  if (id === 'parking') {
    c.strokeStyle = m.line; c.lineWidth = 5
    for (let x = 200; x <= 680; x += 80) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 110); c.moveTo(x, 490); c.lineTo(x, 600); c.stroke() }
    c.fillStyle = 'rgba(255,255,255,.75)'
    for (const [x, d] of [[290, 1], [590, -1]]) { c.beginPath(); c.moveTo(x + d * 34, 300); c.lineTo(x - d * 4, 274); c.lineTo(x - d * 4, 290); c.lineTo(x - d * 44, 290); c.lineTo(x - d * 44, 310); c.lineTo(x - d * 4, 310); c.lineTo(x - d * 4, 326); c.fill() }
    for (const x of [0, 856]) { c.fillStyle = '#ffcf3a'; c.fillRect(x, 250, 24, 100); c.fillStyle = '#1a1620'; for (let n = 0; n < 4; n++) c.fillRect(x, 256 + n * 25, 24, 12) }
  }
  paintLight(c, 880, 600, m, .3)
})

const DYES = [0xff5fa8, 0x2ff0d0, 0xffc53a, 0x9a6bff, 0xff7a4a, 0x4fb8ff, 0xf4ead2, 0x59d36a]
export type Venue = { root: THREE.Group; tick: (time: number, energy: number) => void }
/**
 * The room. `w` and `d` are the floor size as the camera sees it (already swapped when the board is
 * turned), and the group is rotated so its back wall is always at the top of the screen.
 */
export function buildVenue(scene: THREE.Scene, materials: Materials, mood: Mood, w: number, d: number, yaw: number, title: string, reduced: boolean): Venue {
  const root = new THREE.Group(); root.rotation.y = yaw; scene.add(root)
  const dot = softDot(), W = w / 2, D = d / 2
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: canvasTexture(512, 512, c => {
    c.fillStyle = mood.dark; c.fillRect(0, 0, 512, 512)
    for (const [i, [x, y]] of ([[200, 170], [320, 200], [256, 330], [190, 310]] as const).entries()) { const g = c.createRadialGradient(x, y, 0, x, y, 130); g.addColorStop(0, css(mood.beams[i % 3], .3)); g.addColorStop(1, css(mood.beams[i % 3], 0)); c.fillStyle = g; c.fillRect(0, 0, 512, 512) }
  }) }))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -.06; root.add(ground)

  // Crowd behind the barriers: three rows on every side, hopping to the beat on the GPU.
  const spots: THREE.Matrix4[] = []
  const stand = (x: number, z: number, face: number, n: number) => { const j = (hash(9, n) % 100 / 100 - .5) * .24; spots.push(matrixAt(x + j, 0, z - j, face + j, .92 + (hash(3, n) % 20) / 100)) }
  let n = 0
  for (let row = 0; row < 5; row++) {
    for (let x = -W - 1.4; x <= W + 1.4; x += .74) { stand(x + row % 2 * .37, D + 1 + row * .72, Math.PI, n++); if (Math.abs(x) > 3.1 && row < 3) stand(x + row % 2 * .37, -D - 1 - row * .72, 0, n++) }
    if (row < 3) for (let z = -D - .3; z <= D + .3; z += .74) { stand(-W - 1 - row * .72, z + row % 2 * .37, Math.PI / 2, n++); stand(W + 1 + row * .72, z + row % 2 * .37, -Math.PI / 2, n++) }
  }
  const crowd = new Stamp(root, crowdModel(), materials, spots.length, materials.crowd), dye = new THREE.Color()
  crowd.place(spots); crowd.body.castShadow = false; crowd.line.visible = false
  spots.forEach((_, i) => crowd.body.setColorAt(i, dye.set(DYES[hash(5, i) % DYES.length]).multiplyScalar(.62)))
  materials.uniforms.uBounce.value = reduced ? 0 : .1

  // Back wall: LED screen with the daisy, speaker towers with gold rings and a DJ behind the desk.
  const back = new Sculpt().box('#1c1730', 5.6, .5, 2, 0, .25, -D - 1.7, .06).box('#2b2346', 5.7, .08, 2.1, 0, .52, -D - 1.7, .04)
  for (const x of [-3.6, 3.6]) for (const y of [.65, 1.95]) {
    back.box('#262238', 1.3, 1.25, 1, x, y, -D - 2, .08)
    for (const [yy, r] of [[y - .22, .36], [y + .36, .19]]) back.tube('#120f1a', r, .06, x, yy, -D - 1.49, Math.PI / 2, 0, 20).ring('#ffb52e', r, .045, x, yy, -D - 1.46).ball('#ffb52e', r * .28, x, yy, -D - 1.46)
  }
  back.box('#3d2f66', 2.6, .6, .7, 0, .86, -D - 1.25, .06).box('#ff5fa8', 2.62, .07, .03, 0, 1, -D - .89, .01).box('#4fd8ff', 2.62, .07, .03, 0, .72, -D - .89, .01)
  for (const y of [3.35, 3.6]) back.box('#c9d1dc', 9.4, .07, .07, 0, y, -D - 1.9, .02)
  for (let x = -4.6; x < 4.6; x += .5) back.box('#8d97a8', .05, .36, .05, x + .25, 3.47, -D - 1.9, .01, 0, 0, Math.floor(x * 2) % 2 ? .8 : -.8)
  const wall = model(back, .03), wallMesh = new THREE.Mesh(wall.geometry, materials.toon)
  root.add(wallMesh, new THREE.Mesh(wall.hull, materials.ink))
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.1), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTexture(896, 336, c => {
    const g = c.createLinearGradient(0, 0, 896, 336); g.addColorStop(0, css(mood.beams[1])); g.addColorStop(1, css(mood.beams[0])); c.fillStyle = g; c.fillRect(0, 0, 896, 336)
    c.fillStyle = 'rgba(11,8,18,.35)'; for (let y = 0; y < 336; y += 8) c.fillRect(0, y, 896, 2); for (let x = 0; x < 896; x += 8) c.fillRect(x, 0, 2, 336)
    for (const x of [90, 806]) paintFlower(c, x, 110, 74, '#fff4dc', css(mood.beams[1]))
    c.font = 'italic 900 92px Impact, "Arial Narrow", sans-serif'; c.textAlign = 'center'; c.lineWidth = 16; c.lineJoin = 'round'; c.strokeStyle = '#0b0812'; c.fillStyle = '#fff4dc'
    const size = Math.min(92, 92 * 580 / c.measureText(title).width); c.font = `italic 900 ${size}px Impact, "Arial Narrow", sans-serif`; c.strokeText(title, 448, 142); c.fillText(title, 448, 142)
  }) }))
  screen.position.set(0, 2.15, -D - 2.72); root.add(screen)

  // Beams and spinning daisy gobos sweep the floor (additive, unlit, no depth writes).
  const light = (color: number, opacity: number, map: THREE.Texture | null = null) => new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
  const beamShape = new THREE.PlaneGeometry(1, 1, 1, 1).translate(0, -.5, 0), p = beamShape.attributes.position
  for (let i = 0; i < p.count; i++) if (p.getY(i) > -.5) p.setX(i, p.getX(i) * .08)
  const fade = canvasTexture(4, 128, c => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 4, 128) })
  const beams = [-3.9, -1.9, 0, 1.9, 3.9].map((x, i) => { const b = new THREE.Mesh(beamShape, light(mood.beams[i % 3], .3, fade)); b.position.set(x, 3.3, -D - 1.6); b.scale.set(2.2, 6.4, 1); b.rotation.order = 'ZXY'; b.rotation.x = -.5; root.add(b); return b })
  const gobo = canvasTexture(256, 256, c => { c.filter = 'blur(3px)'; paintFlower(c, 128, 128, 104, '#fff', '#000') })
  const gobos = mood.beams.map((color, i) => { const g = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), light(color, .26, gobo)); g.rotation.x = -Math.PI / 2; g.position.y = .022 + i * .002; g.renderOrder = 2; root.add(g); return g })
  const lamps = beams.map((b, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: mood.beams[i % 3], blending: THREE.AdditiveBlending, depthWrite: false })); s.position.copy(b.position); s.scale.setScalar(1.3); root.add(s); return s })
  return { root, tick(time, energy) {
    const t = reduced ? 0 : time / 1000
    materials.uniforms.uTime.value = t
    beams.forEach((b, i) => { b.rotation.z = Math.sin(t * (.7 + i * .11) + i * 1.7) * .5; (b.material as THREE.MeshBasicMaterial).opacity = .2 + energy * .14 })
    gobos.forEach((g, i) => { g.position.x = Math.sin(t * .42 + i * 2.1) * W * .72; g.position.z = Math.cos(t * .33 + i * 2.6) * D * .7; g.rotation.z = t * (.35 + i * .1) })
    lamps.forEach((s, i) => s.scale.setScalar(1.1 + (reduced ? 0 : Math.abs(Math.sin(t * 3.4 + i)) * .5)))
  } }
}
