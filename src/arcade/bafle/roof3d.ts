/** OPERACIÓN BAFLE · mission 4: the rooftops, from clean morning blue to the sunset over the helipad. */
import * as THREE from 'three'
import { Body } from '../clash/cast3d'
import { floors, pane, sceneKit } from './kit3d'
import { ROOF_PARTS as P, type Level } from './level'
import { CLUB, type Lamps } from './paint3d'
import { drawPlatform, type Scenery } from './street3d'

type Part = { to: number; floor: string; joint: string; wall: string; trim: string; low: string }
const PARTS: readonly Part[] = [
  { to: P.flats, floor: '#c0694a', joint: '#a0523a', wall: '#e4c89a', trim: '#f8ecd0', low: '#d8a878' },
  { to: P.lines, floor: '#7f93a0', joint: '#667a87', wall: '#c8d4d4', trim: '#f4f8f4', low: '#8fb0b8' },
  { to: P.pool, floor: '#d8c8a4', joint: '#b8a682', wall: '#3f9aa8', trim: '#f4f4e0', low: '#2f7a88' },
  { to: P.aerials, floor: '#8a6a7a', joint: '#6f5262', wall: '#b86a5a', trim: '#f0cca4', low: '#8e4a4a' },
  { to: 999, floor: '#4f5266', joint: '#3e4052', wall: '#6a4a86', trim: '#f0b890', low: '#4c3468' },
]
/** The sky tells the time: whoever got here has been at it all day. */
const HOURS = [
  { x: 0, top: '#2f8fc8', mid: '#7cc4d8', low: '#f4e4bc', sky: '#e8f4fa', ground: '#a0806a', sun: '#fff0c8', fog: '#b4d4d4' },
  { x: 62, top: '#2f7fd0', mid: '#8cc8ec', low: '#e4f0ec', sky: '#f0f6fa', ground: '#909098', sun: '#fff8dc', fog: '#b8d8e4' },
  { x: 108, top: '#3f6ab0', mid: '#e8a070', low: '#ffd890', sky: '#f4dcc8', ground: '#8a6458', sun: '#ffd090', fog: '#e0a880' },
  { x: 156, top: '#2c2468', mid: '#b8407c', low: '#ff9a4c', sky: '#dcb4e4', ground: '#6a4468', sun: '#ffa87a', fog: '#9a4a7c' },
] as const
const hash = (n: number) => { const s = Math.sin(n * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s) }
const CLOTH = ['#e8447a', '#f4f0e8', '#3f8fd0', '#f0b030', '#7a5ab0', '#f4f0e8', '#3fae8a']

function aerial(s: Body, x: number, z: number, h: number, n: number) { s.tube('#5a6070', 5, 4, h, x, h / 2, z, 0, 0, 6); for (let i = 0; i < 5; i++) s.box('#8a90a0', 90 - i * 12, 4, 4, x, h - 12 - i * 20, z, 0, 0, .5 + n); s.box('#8a90a0', 4, 4, 90, x, h - 40, z, 0) }
function dish(s: Body, x: number, z: number, r: number) { s.tube('#5a6070', 6, 6, 70, x, 35, z).add(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, .9), '#e8ecf0', x - 12, 74 + r * .3, z, 0, 0, 2.2).box('#d8402f', 8, 8, 8, x - r * .7, 92 + r * .7, z, 1) }
/** Washing hung out: the committee's whole wardrobe. */
function line(s: Body, a: number, b: number, z: number, n: number) {
  for (const x of [a, b]) s.box('#8a8f9a', 9, 250, 9, x, 125, z, 1).box('#8a8f9a', 9, 9, 70, x, 246, z, 1); s.box('#f4f0e8', b - a, 2.5, 2.5, (a + b) / 2, 240, z, 0)
  let x = a + 30, i = n; while (x < b - 40) { const k = hash(i), w = k < .4 ? 86 : 44, h = k < .4 ? 116 : k < .7 ? 74 : 92, c = CLOTH[i++ % CLOTH.length]; if (k >= .7) s.box(c, w * .8, 26, 4, x + w / 2, 226, z, 1).box(c, 15, h, 4, x + w * .28, 226 - h / 2, z, 1, 0, 0, -.05).box(c, 15, h, 4, x + w * .72, 226 - h / 2, z, 1, 0, 0, .05); else { s.box(c, w, h, 4, x + w / 2, 238 - h / 2, z, 1, 0, Math.sin(i) * .16); if (k > .4) s.box(c, w * 1.7, 22, 4, x + w / 2, 222, z, 1) } for (const d of [6, w - 6]) s.box('#e0a860', 4, 12, 7, x + d, 240, z, 0); x += w + 26 }
}
function stack(s: Body, x: number, z: number, c: string, h: number) { s.box(c, 90, h, 70, x, h / 2, z, 2).box('#f4ead0', 104, 14, 84, x, h, z, 1); for (const d of [-22, 22]) s.tube('#b8603a', 13, 15, 34, x + d, h + 22, z).tube('#2a2028', 11, 11, 4, x + d, h + 40, z) }

function details(s: Body, glow: Body, level: Level) {
  const z = -210
  for (const [x, h, c] of [[420, 190, '#8d93a6'], [2560, 230, '#8d93a6'], [3650, 170, '#9298a4'], [6480, 180, '#a8bcc4'], [10150, 200, '#3f9aa8'], [11650, 210, '#6f6a86'], [13280, 180, '#6f6a86']] as const) stack(s, x, z, c, h)
  for (const [x, h] of [[1500, 330], [3480, 420], [5480, 300], [10920, 460], [11300, 360], [12250, 520], [12620, 400], [13220, 460], [14150, 380]] as const) aerial(s, x, z - 20, h, hash(x))
  for (const [x, r] of [[680, 44], [1960, 36], [6750, 40], [11050, 60], [12980, 52], [14600, 46]] as const) dish(s, x, z, r)
  line(s, 4050, 4560, z + 30, 3); line(s, 5000, 5520, z + 10, 8); line(s, 5900, 6420, z + 30, 14); line(s, 1010, 1420, z + 10, 20); line(s, 10980, 11480, z + 30, 27)
  // The pool: full, blue, empty of people and with a list of rules longer than the pool.
  s.box('#f4f4e0', 1040, 16, 190, 7980, 6, z + 20, 4); glow.box('#38c8dc', 1000, 10, 160, 7980, 12, z + 20, 2); for (let i = 0; i < 9; i++) glow.box('#a8f0f4', 70, 3, 7, 7560 + i * 104, 18, z - 30 + (i * 53) % 100, 1)
  for (const x of [7420, 7480]) s.tube('#c9ced8', 4, 4, 70, x, 44, z + 104); for (const x of [8700, 8900, 9560]) { s.box('#f4f0e8', 150, 12, 56, x, 34, z + 40, 4).box('#e8447a', 144, 8, 50, x, 42, z + 40, 3).box('#e8447a', 60, 8, 50, x + 84, 66, z + 40, 3, 0, 0, .9); s.tube('#8a5a34', 5, 5, 250, x - 40, 125, z).add(new THREE.ConeGeometry(120, 52, 8), x === 8900 ? '#f0b030' : '#3f8fd0', x - 40, 262, z) }
  s.box('#f4f0e8', 190, 200, 10, 10020, 170, z - 10, 2).box('#c8283c', 160, 24, 14, 10020, 244, z - 10, 1); for (let i = 0; i < 7; i++) s.box('#5a6070', 150 - (i * 37) % 50, 7, 14, 10020, 214 - i * 18, z - 10, 0)
  // Solar panels that look at the sunset, and the helipad.
  for (let i = 0; i < 4; i++) { const x = 12500 + i * 130; s.box('#24406a', 112, 6, 90, x, 60, z, 1, .7).box('#8a90a0', 6, 60, 6, x, 30, z, 0); for (let k = -1; k < 2; k++) s.box('#5a80b0', 3, 7, 88, x + k * 28, 60.5, z, 0, .7) }
  const pad = 16150; s.add(new THREE.CylinderGeometry(560, 560, 3, 44), '#5f6278', pad, 1, -100, 0, 0, 0, 1, 1, .37).add(new THREE.TorusGeometry(510, 13, 4, 50), '#f0b52c', pad, 3, -100, Math.PI / 2, 0, 0, 1, .37); for (const d of [-90, 90]) s.box('#f4f0e8', 36, 3, 230, pad + d, 3, -100, 0); s.box('#f4f0e8', 180, 3, 44, pad, 3, -100, 0)
  for (let x = 14500; x < 17400; x += 240) { s.tube('#2a2c38', 12, 10, 24, x, 12, z + 6); glow.ball(x / 240 % 2 < 1 ? '#ff5a4a' : '#ffd070', 10, x, 30, z + 6) }
  // The bafles, all of them, stacked behind the helipad: what this was about.
  for (let i = 0; i < 12; i++) { const x = 15000 + (i % 6) * 420 + (i > 5 ? 90 : 0), y = i > 5 ? 226 : 0; if (i > 5 && i % 2) continue; s.box('#5a3a28', 160, 224, 110, x, y + 112, z - 60, 5).box('#3a251a', 166, 10, 116, x, y + 220, z - 60, 1); for (const [q, r] of [[74, 56], [170, 30]] as const) s.add(new THREE.CylinderGeometry(r, r, 8, 22), '#17131a', x, y + q, z - 4, Math.PI / 2).add(new THREE.TorusGeometry(r, 5, 6, 24), '#d8d2c4', x, y + q, z).ball('#6a3a52', r * .7, x, y + q, z - 2, 1, 1, .3).ball('#17131a', r * .26, x, y + q, z + 10) }
  for (const v of level.vents) s.box('#5a6070', 90, 26, 90, v.x * 100, 0, 0, 3).box('#2a2c38', 70, 28, 70, v.x * 100, 0, 0, 1)
}
/** Buildings around, further and lower: their windows are the equaliser. */
function around(s: Body, panes: Body, from: number) {
  for (let i = 0; i < 4; i++) {
    const n = from * 3 + i, x = from * 100 + i * 460 + hash(n) * 90, w = 330 + hash(n + 2) * 90, top = -40 + hash(n + 4) * 560, z = -900 - (i % 2) * 260, c = ['#d8a47c', '#b8c4c0', '#e0c49a', '#a87a86', '#8fa8b8'][Math.floor(hash(n + 6) * 5)]
    s.box(c, w, 1700, 200, x, top - 850, z, 0).box('#f4ead0', w + 16, 16, 216, x, top, z, 0); if (hash(n + 8) < .5) stack(s, x, z, c, 0); if (hash(n + 9) < .6) { s.tube('#5a6070', 4, 4, 190, x + 60, top + 95, z, 0, 0, 6).box('#5a6070', 80, 4, 4, x + 60, top + 170, z, 0).box('#5a6070', 56, 4, 4, x + 60, top + 150, z, 0) }
    for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) panes.box(pane(n * 7 + k * 9, 4 - r), w / 4 - 28, 74, 6, x - w / 2 + w / 4 * (k + .5), top - 74 - r * 118, z + 102, 0)
  }
}

export function buildRoof(level: Level, steps: THREE.Texture, ink: THREE.Material, shadows: boolean): Scenery {
  const lamps: Lamps = { every: 10, first: 5, high: 4.4, color: '#ffb070', power: { value: 0 } }, kit = sceneKit(steps, ink, shadows, lamps, 'vec3(.16, .26, .36)', .85)
  floors(level.length, level.holes, PARTS, (part, from, to) => kit.solid(s => {
    const w = (to - from) * 100, x = (from + to) * 50
    s.box(part.floor, w, 60, 470, x, -30, -105, 0).box(part.trim, w, 22, 22, x, -8, 126, 0).box(part.wall, w, 1300, 440, x, -700, -108, 0).box(part.trim, w, 14, 456, x, -330, -104, 0).box(part.low, w - 4, 20, 450, x, -74, -106, 0)
    for (let t = from * 100 + 90; t < to * 100 - 60; t += 190) { s.box(part.trim, 96, 150, 6, t, -190, 114, 0).box('#24384e', 74, 128, 8, t, -190, 115, 0).box(part.low, 74, 46, 10, t, -148, 115, 0) }
    for (let t = Math.ceil(from * 2) * 50; t < to * 100; t += 50) s.box(part.joint, 2.5, 3, 430, t, .3, -110, 0); for (const z of [-240, -140, -40, 60]) s.box(part.joint, w, 3, 2.5, x, .3, z, 0)
    // Parapet at the back.
    s.box(part.wall, w, 66, 26, x, 33, -318, 0).box(part.trim, w, 12, 36, x, 70, -318, 0)
  }))
  kit.solid(s => {
    for (const h of level.holes) for (const e of h) { const d = e === h[0] ? -13 : 13; s.box('#d8402f', 24, 22, 30, e * 100 + d, 8, 112, 2).box('#f4f0e8', 24, 22, 30, e * 100 + d, 8, 82, 2) }
    for (const [a, b] of level.slicks ?? []) for (let q = a; q < b - .4; q += 1.2) s.add(new THREE.CylinderGeometry(76, 80, 2, 18), '#6ab8cc', (q + .6) * 100, 1.2, -20 + Math.sin(q * 7) * 26, 0, 0, 0, 1, 1, .7).add(new THREE.TorusGeometry(50, 3, 4, 20), '#d8f4f8', (q + .6) * 100, 2.2, -20 + Math.sin(q * 7) * 26, Math.PI / 2, 0, 0, 1, .6)
    // Wind socks tell where it blows before it does.
    for (const w of level.winds ?? []) for (let x = w.from + 2; x < w.to; x += 7) { s.tube('#c9ced8', 5, 5, 300, x * 100, 150, -230); for (let i = 0; i < 4; i++) s.tube(i % 2 ? '#f4f0e8' : '#ff6a2a', 15 - i * 2.6, 17 - i * 2.6, 34, x * 100 - 22 - i * 32, 290 - i * 4, -230, 0, Math.PI / 2) }
  })
  for (let c = -24; c < level.length + 24; c += 18) { const panes = kit.body(); kit.solid(s => around(s, panes, c)); kit.glow(panes, kit.eq.material) }
  { const glow = kit.body(); kit.solid(s => details(s, glow, level)); kit.glow(glow) }
  for (const p of level.platforms) kit.solid(s => drawPlatform(s, p), true)
  kit.signs([
    [4.5, 3.1, 3.2, .8, 'PROHIBIDO SUBIR', '#f4ead0', '#a8281f'], [18.6, 2.9, 3, .8, 'Y BAILAR TAMBIÉN', '#f4ead0', '#a8281f'], [53.6, 3.3, 3.2, .8, 'MI TENDEDERO', '#f4ead0', '#1f4a8a'], [82.6, 3.1, 4.4, 1, 'PISCINA CERRADA', '#17131f', '#5ae0ff', true],
    [102.6, 3.6, 3.2, .8, 'MIKE DEBE 20 €', '#f4ead0', '#1f4a8a'], [117, 4.1, 3.4, .8, 'NO MOVER LA ANTENA', '#f4ead0', '#8e4a4a'], [148.4, 3.7, 3.6, .9, 'HELIPUERTO', '#17131f', '#ffb04a', true],
  ], -2.7)
  // Clouds, skyline and sky follow the camera.
  const puffs = kit.body(); for (let i = 0; i < 9; i++) { const x = (i - 4) * 900 + hash(i) * 400, y = 900 + hash(i + 3) * 1300; for (let k = 0; k < 4; k++) puffs.ball('#ffffff', 90 + hash(i + k) * 70, x + k * 110 - 160, y + hash(i * k + 1) * 40, 0, 1.3, .62, .4) }
  const clouds = kit.glow(puffs, kit.keep(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: .8 }))); clouds.position.z = -44
  const far = kit.solid(s => { for (let i = 0; i < 46; i++) { const w = 180 + hash(i) * 240, h = 300 + hash(i + 70) * 620; s.box(i % 3 ? '#a4a0bc' : '#b8b0c4', w, h, 60, (i - 23) * 330, h / 2 - 700, hash(i + 5) * 400, 0) } s.box('#a4a0bc', 130, 1500, 130, 1500, 200, 200, 0) }); far.position.z = -30; far.receiveShadow = false
  const skyG = kit.keep(new THREE.PlaneGeometry(190, 60, 1, 3)), paint = new THREE.BufferAttribute(new Float32Array(skyG.attributes.position.count * 3), 3); skyG.setAttribute('color', paint)
  const dome = new THREE.Mesh(skyG, kit.keep(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false }))); dome.position.set(0, 14, -52); dome.renderOrder = -2; kit.group.add(dome)
  const disc = kit.keep(new THREE.MeshBasicMaterial({ color: '#fff6d8', fog: false })), sun = new THREE.Mesh(kit.keep(new THREE.CircleGeometry(2.6, 34)), disc); kit.group.add(sun)
  // Up here there is no wall to light: the club's lamps cut the sky from behind the skyline, more of them the later it gets.
  const power = { value: 0 }, beamsG = kit.keep(new THREE.InstancedBufferGeometry()); { const p = new THREE.PlaneGeometry(1, 1); beamsG.index = p.index; beamsG.setAttribute('position', p.attributes.position); beamsG.setAttribute('uv', p.attributes.uv); beamsG.instanceCount = 5; beamsG.setAttribute('seat', new THREE.InstancedBufferAttribute(new Float32Array([-13, 0, -6.5, 1, 0, 2, 6.5, 3, 13, 4]), 2)) }
  const beams = new THREE.Mesh(beamsG, kit.keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { club: CLUB, power }, vertexShader: `attribute vec2 seat; uniform vec3 club; varying vec2 u; varying float n;
void main(){ u = uv; n = seat.y; float a = sin(club.y * .3927 + seat.y * 1.9) * .34 - seat.x * .012, l = uv.y * 34.; vec2 p = vec2(position.x * mix(.7, 7., uv.y), l); p = vec2(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p + vec2(seat.x, -3.), 0., 1.); }`, fragmentShader: `uniform vec3 club; uniform float power; varying vec2 u; varying float n;
void main(){ vec3 c = n < .5 || n > 2.5 && n < 3.5 ? vec3(1., .16, .5) : n < 1.5 || n > 3.5 ? vec3(.12, .72, 1.) : vec3(1., .62, .12); float edge = smoothstep(0., .16, u.x) * smoothstep(1., .84, u.x), hit = 1. - .35 * club.z * fract(club.y);
gl_FragColor = vec4(c, edge * (1. - u.y) * power * hit * step(n, power * 9.)); 
#include <colorspace_fragment>
}` }))); beams.frustumCulled = false; beams.renderOrder = -1; beams.position.z = -34; kit.group.add(beams)
  const now = { sky: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color() }, band = new THREE.Color(), other = new THREE.Color(), noon = new THREE.Color('#fff6d8'), red = new THREE.Color('#ff6a3c')
  return {
    group: kit.group, listen: kit.eq.listen, dispose: kit.dispose,
    follow(cam) {
      const i = HOURS.findIndex(h => cam < h.x), b = HOURS[i < 0 ? HOURS.length - 1 : i], a = HOURS[i < 0 ? HOURS.length - 1 : Math.max(0, i - 1)], t = a === b ? 0 : (cam - a.x) / (b.x - a.x), late = Math.max(0, Math.min(1, (cam - 80) / 76))
      for (const k of ['sky', 'ground', 'sun', 'fog'] as const) now[k].set(a[k]).lerp(other.set(b[k]), t)
      ;(['top', 'mid', 'low', 'low'] as const).forEach((k, row) => { band.set(a[k]).lerp(other.set(b[k]), t); for (const c of [0, 1]) paint.setXYZ(row * 2 + c, band.r, band.g, band.b) }); paint.needsUpdate = true
      far.position.x = cam * .86; clouds.position.x = cam * .93; dome.position.x = beams.position.x = cam; power.value = .3 + late * .35; sun.position.set(cam + 11 - late * 8, 15 - late * 11.5, -47); sun.scale.setScalar(1 + late * .9); disc.color.copy(noon).lerp(red, late); lamps.power.value = late * .8
      return now
    },
  }
}
