/** OPERACIÓN BAFLE · the street at seven in the morning: façades, awnings, roadworks and the committee's banners. */
import * as THREE from 'three'
import type { Level } from './level'
import { thing } from './things3d'
import { Body } from '../clash/cast3d'

const hash = (n: number) => { const s = Math.sin(n * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s) }
const WALLS = ['#d9785a', '#e8b46a', '#c95f6e', '#e9cfa6', '#b9647e', '#d98f4e', '#8f7bc4'], TRIM = '#f6e6cc', IRON = '#2a2540', SHUT = ['#3f8f7a', '#4a6fb8', '#8a4a5e', '#5a7d4a']
const WIDE = 18

export function sign(text: string, w: number, h: number, back: string, front: string, o: { neon?: boolean; tilt?: number; font?: string } = {}) {
  const c = document.createElement('canvas'), k = 128; c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d')!
  if (back) { x.fillStyle = back; x.fillRect(0, 0, c.width, c.height) }
  const lines = text.split('\n'); let size = c.height / lines.length * .78; x.font = `${size}px ${o.font ?? "'Clash Anton', Impact, 'Arial Black', sans-serif"}`
  const wide = Math.max(...lines.map(l => x.measureText(l).width)); if (wide > c.width * .9) { size *= c.width * .9 / wide; x.font = `${size}px ${o.font ?? "'Clash Anton', Impact, 'Arial Black', sans-serif"}` }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = front; if (o.neon) { x.shadowColor = front; x.shadowBlur = 22 }
  lines.forEach((l, i) => { const y = c.height * (i + .5) / lines.length + size * .04; x.fillText(l, c.width / 2, y); if (o.neon) x.fillText(l, c.width / 2, y) })
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: !back, fog: !o.neon })); m.rotation.z = o.tilt ?? 0; return m
}
/** What the neighbours hang from the balconies, and the shops. x, y, width, height, text, background, ink. */
const SIGNS: [number, number, number, number, string, string, string, boolean?][] = [
  [3.4, 3.55, 3.3, 1.1, 'DANZ', '#17131f', '#ff4fa8', true], [10.5, 5.1, 3.6, .95, 'QUEREMOS DORMIR', '#f6f1e4', '#c8283c'], [19, 2.7, 2.6, .5, 'ULTRAMARINOS PACO', '#26805a', '#fff6d8'], [30.6, 5.3, 3, .9, 'SON LAS SIETE', '#f6f1e4', '#24408f'],
  [38.6, 5.1, 3.4, .9, '¿OTRA VEZ TECHNO?', '#f6f1e4', '#c8283c'], [50, 2.9, 2.5, .6, 'CHURROS', '#c8283c', '#fff6d8'], [53.4, 1.7, 1.3, .9, 'VUELVO\nEL LUNES', '#ffe14a', '#17151d'], [66.8, 6.4, 3.4, .9, 'OBRA SIN PERMISO', '#ffd23f', '#17151d'],
  [79.5, 5, 3.4, .9, 'EL ACTA ES LEY', '#f6f1e4', '#24408f'], [90, 2.8, 2.6, .6, 'BAR EL ÚLTIMO', '#17151d', '#ffd23f'], [98, 5.3, 3.4, .9, 'MIS TAPONES, MI TESORO', '#f6f1e4', '#c8283c'], [112, 5, 3.2, .9, 'MIKE DEBE 5 €', '#f6f1e4', '#26805a'],
  [126.5, 5.6, 5.4, 1.2, 'PLAZA DEL SILENCIO', '#24408f', '#ffffff'], [139, 4.6, 3.4, .9, 'AFTER NO', '#f6f1e4', '#c8283c'],
]

function facade(s: Body, glow: Body, x0: number, w: number, n: number) {
  const wall = WALLS[Math.floor(hash(n) * WALLS.length)], floors = 3 + Math.floor(hash(n + 9) * 3), h = 330 + floors * 290, z = -330, cx = x0 + w / 2, shut = SHUT[Math.floor(hash(n + 3) * SHUT.length)]
  s.box(wall, w - 4, h, 200, cx, h / 2, z - 100, 0).box(TRIM, w, 22, 224, cx, h, z - 100, 0).box(TRIM, w, 16, 216, cx, 318, z - 100, 0).box('#6b5a72', w - 2, 70, 206, cx, 35, z - 100, 0)
  // Ground floor: a shop with its shutter down, or a doorway.
  const bays = Math.max(2, Math.round(w / 260)), bay = w / bays
  for (let b = 0; b < bays; b++) {
    const x = x0 + bay * (b + .5), k = hash(n * 7 + b)
    if (k < .55) { s.box('#5d6478', bay * .72, 220, 8, x, 118, z + 2, 0); for (let i = 0; i < 9; i++) s.box('#4a5064', bay * .72, 5, 12, x, 24 + i * 24, z + 3, 0); s.box(TRIM, bay * .8, 14, 20, x, 236, z + 4, 0) }
    else if (k < .8) { s.box('#5a3426', bay * .44, 236, 12, x, 118, z + 2, 0).box('#74483a', bay * .16, 84, 16, x - bay * .1, 168, z + 3, 0).box('#74483a', bay * .16, 84, 16, x + bay * .1, 168, z + 3, 0).box('#74483a', bay * .16, 74, 16, x - bay * .1, 66, z + 3, 0).box('#74483a', bay * .16, 74, 16, x + bay * .1, 66, z + 3, 0).box(TRIM, bay * .54, 16, 22, x, 244, z + 4, 0) }
    else { glow.box('#ffcf7a', bay * .7, 150, 6, x, 150, z + 2, 0); s.box(IRON, bay * .74, 10, 12, x, 72, z + 4, 0).box(IRON, 8, 150, 12, x, 150, z + 5, 0).box(IRON, bay * .74, 10, 12, x, 228, z + 4, 0) }
    for (let f = 0; f < floors; f++) {
      const y = 330 + f * 290 + 128, lit = hash(n * 13 + b * 5 + f) < .34, open = hash(n + b * 3 + f * 11)
      s.box(TRIM, 118, 196, 8, x, y, z + 1, 0); (lit ? glow : s).box(lit ? '#ffdf8c' : '#2c3352', 88, 168, 6, x, y, z + 5, 0)
      if (open < .4 && !lit) s.box(shut, 88, 168 * (.4 + open), 6, x, y + 84 - 84 * (.4 + open), z + 8, 0)
      else for (const d of [-1, 1]) s.box(shut, 34, 176, 6, x + d * 68, y, z + 7, 0)
      if (hash(n + b + f * 2) < .68) {
        s.box(TRIM, 172, 12, 62, x, y - 100, z + 30, 0).box(IRON, 172, 6, 5, x, y - 34, z + 58, 0); for (let i = 0; i < 9; i++) s.box(IRON, 4, 62, 4, x - 82 + i * 20.5, y - 64, z + 58, 0)
        const p = hash(n * 3 + b + f); if (p < .4) { s.box('#b4552a', 60, 18, 18, x - 30, y - 40, z + 62, 0); for (let i = 0; i < 4; i++) s.ball(i % 2 ? '#ff5fa0' : '#4fae5a', 13, x - 52 + i * 15, y - 24, z + 64) }
        else if (p < .6) for (let i = 0; i < 3; i++) s.box(['#f4f1ea', '#5fb0e8', '#ffd23f'][i], 30, 44 + i * 6, 3, x - 40 + i * 40, y - 62, z + 63, 0)
      }
    }
  }
}
function lamp(s: Body, glow: Body, x: number) { s.tube(IRON, 9, 6, 430, x, 215, -190, 0, 0, 8).tube(IRON, 16, 12, 40, x, 20, -190, 0, 0, 8).box(IRON, 90, 7, 7, x + 40, 426, -190, 0).box(IRON, 40, 9, 34, x + 80, 420, -190, 0); glow.box('#fff1b8', 32, 12, 28, x + 80, 410, -190, 0) }
function tree(s: Body, x: number, n: number) { s.box('#6d5a4a', 90, 8, 80, x, 4, -210, 0).tube('#7a5236', 14, 9, 190, x, 95, -210, 0, 0, 7); for (let i = 0; i < 5; i++) s.ball(i % 2 ? '#3f9a5c' : '#2f7f55', 62 + hash(n + i) * 26, x + (hash(n + i * 3) - .5) * 110, 236 + i * 30, -215 + (hash(n + i * 5) - .5) * 60) }
function car(s: Body, x: number, color: string, z: number) {
  s.box(color, 330, 62, 140, x, 62, z, 18).box(color, 190, 54, 126, x - 10, 112, z, 18).box('#26324a', 176, 38, 130, x - 10, 112, z, 8).box('#17151d', 338, 14, 144, x, 36, z, 5).box('#fff6d8', 12, 18, 128, x + 160, 66, z, 3).box('#c8283c', 12, 16, 128, x - 162, 66, z, 3)
  for (const d of [-100, 100]) s.add(new THREE.CylinderGeometry(28, 28, 146, 14), '#17151d', x + d, 28, z, Math.PI / 2).add(new THREE.CylinderGeometry(15, 15, 149, 10), '#c9ced8', x + d, 28, z, Math.PI / 2)
}

export function buildStreet(level: Level, steps: THREE.Texture, ink: THREE.Material, shadows: boolean) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o }
  const toon = keep(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps })), light = keep(new THREE.MeshBasicMaterial({ vertexColors: true }))
  const put = (g: THREE.BufferGeometry, m: THREE.Material, line = false) => { keep(g); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = shadows && m === toon; mesh.castShadow = false; group.add(mesh); if (line) { const o = new THREE.Mesh(g, ink); group.add(o); mesh.castShadow = shadows } return mesh }
  const end = Math.ceil((level.length + 14) / WIDE) * WIDE, solid = (x: number) => !level.holes.some(([a, b]) => x > a && x < b)

  // Ground, cut at the trenches.
  const cuts = [-20, ...level.holes.flat(), end + 10]
  for (let i = 0; i < cuts.length; i += 2) {
    const a = cuts[i] * 100, b = cuts[i + 1] * 100, w = b - a, x = (a + b) / 2
    put(thing(s => {
      s.box('#a79bb8', w, 300, 470, x, -150, -105, 0).box('#d8cde0', w, 9, 26, x, -2, 128, 0).box('#c4b8d2', w, 4, 440, x, -1, -108, 0)
      for (let t = Math.ceil(a / 120) * 120; t < b; t += 120) s.box('#a598b8', 3, 3, 440, t, .4, -108, 0)
      for (const z of [-250, -110, 30]) s.box('#a598b8', w, 3, 3, x, .4, z, 0)
    }), toon)
  }
  put(thing(s => {
    const w = (end + 40) * 100, x = w / 2 - 2000; s.box('#57506e', w, 40, 900, x, -40, 580, 0).box('#3a2a30', w, 60, 6, x, -52, 128, 0); for (let i = -20; i < end; i += 4) s.box('#efe6c8', 170, 2, 14, i * 100, -19, 420, 0)
    for (let i = 0; i < 9; i++) s.box('#efe6c8', 60, 2, 260, 11650 + i * 110, -18.6, 300, 0)
    for (const [p, q] of level.holes) { s.box('#2a1c1e', (q - p) * 100, 20, 470, (p + q) * 50, -75, -105, 0); for (const e of [p, q]) for (let k = 0; k < 4; k++) s.box(k % 2 ? '#ffffff' : '#e8492f', 10, 14, 100, e * 100 + (e === p ? -12 : 12), 6, -60 + k * 50 - 60, 0) }
  }), toon)

  // Buildings by stretches, so what is off screen costs nothing.
  let x = -14, n = 0; const blocks: [number, number, number][] = []; while (x < end) { const w = 6 + Math.floor(hash(n + 50) * 4) * 1.3; blocks.push([x, w, n++]); x += w }
  for (let c = -WIDE; c < end; c += WIDE) {
    const lights = new Body(); lights.on('hips'); let any = false
    put(thing(s => {
      for (const [bx, bw, bn] of blocks) if (bx >= c && bx < c + WIDE) { any = true; facade(s, lights, bx * 100, bw * 100, bn) }
      for (let k = 0; k < 2; k++) { const lx = c + 3 + k * 9; if (solid(lx)) { lamp(s, lights, lx * 100); any = true } const tx = lx + 4.6; if (solid(tx - .6) && solid(tx + .6) && !level.platforms.some(p => tx > p.x - 1 && tx < p.x + p.w + 1)) tree(s, tx * 100, c + k) }
    }), toon)
    if (any) { const g = lights.build(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.scale(.01, .01, .01); put(g, light) }
  }
  // Parked cars, always behind the action.
  put(thing(s => { [['#e8506a', 12.5], ['#3f8fd8', 30.5], ['#7d5ac4', 80], ['#3fae8a', 96.5], ['#f2b53a', 113]].forEach(([color, at]) => car(s, Number(at) * 100, String(color), -178)) }), toon)

  // Platforms.
  for (const p of level.platforms) put(thing(s => {
    const w = p.w * 100, cx = (p.x + p.w / 2) * 100, y = p.y * 100
    if (p.look === 'toldo') { const m = Math.round(w / 50), q = w / m; for (let i = 0; i < m; i++) s.box(i % 2 ? '#fff6e4' : '#e8492f', q, 12, 300, p.x * 100 + q * (i + .5), y - 6, -160, 0).box(i % 2 ? '#fff6e4' : '#e8492f', q, 30, 8, p.x * 100 + q * (i + .5), y - 24, -10, 0); for (const e of [20, w - 20]) s.tube('#c9ced8', 5, 5, y - 12, p.x * 100 + e, y / 2 - 6, -20) }
    else if (p.look === 'andamio') { s.box('#c98a4a', w, 12, 150, cx, y - 6, -30, 0).box('#ffd23f', w, 12, 6, cx, y - 8, 46, 0); const m = Math.max(1, Math.round(w / 200)); for (let i = 0; i <= m; i++) for (const z of [-96]) s.tube('#5f8fd0', 5, 5, y, p.x * 100 + 8 + (w - 16) * i / m, y / 2, z, 0, 0, 7); for (let i = 0; i < m; i++) { const q = (w - 16) / m, l = Math.hypot(q, 200); s.add(new THREE.CylinderGeometry(3.4, 3.4, l, 6), '#5f8fd0', p.x * 100 + 8 + q * (i + .5), y - 110, -98, 0, 0, Math.atan2(q, 200) * (i % 2 ? 1 : -1)) } }
    else { s.box('#f6e6cc', w, 16, 340, cx, y - 8, -160, 0).box('#d9c4a4', w - 20, 14, 320, cx, y - 22, -160, 0); for (let i = 0; i <= w / 26; i++) s.box(IRON, 4, 74, 4, p.x * 100 + i * 26, y + 37, -120, 0); s.box(IRON, w, 7, 7, cx, y + 76, -120, 0); for (const e of [40, w - 40]) s.box('#d9c4a4', 22, 40, 120, p.x * 100 + e, y - 46, -260, 0) }
  }), toon, true)

  // Street furniture: club door with its rope, terrace tables, cones and the square's fountain.
  put(thing(s => {
    s.box('#17131f', 300, 280, 30, 340, 140, -320, 0).box('#ff3d8b', 316, 12, 34, 340, 286, -318, 0).box('#ff3d8b', 12, 280, 34, 184, 140, -318, 0).box('#ff3d8b', 12, 280, 34, 496, 140, -318, 0)
    for (const q of [150, 240]) s.tube('#ffd23f', 12, 4, 90, q, 45, -120).ball('#ffd23f', 8, q, 94, -120); s.add(new THREE.TorusGeometry(45, 5, 6, 14, Math.PI), '#c8283c', 195, 86, -120, 0, 0, Math.PI)
    for (const q of [31, 34, 47.5, 51]) { const u = q * 100; s.tube('#c9ced8', 5, 5, 72, u, 36, -170).add(new THREE.CylinderGeometry(42, 42, 5, 16), '#f4f1ea', u, 74, -170).tube('#ffd23f', 6, 5, 18, u - 12, 86, -170).tube('#8fd0ff', 5, 6, 16, u + 14, 85, -160).tube('#c8283c', 4, 4, 230, u, 190, -178).add(new THREE.ConeGeometry(110, 50, 8), '#c8283c', u, 318, -178) }
    for (const q of [56.4, 60.4, 63.5, 67.9, 71.4]) s.add(new THREE.ConeGeometry(17, 52, 10), '#ff7a1a', q * 100, 28, 70).box('#ff7a1a', 44, 6, 44, q * 100, 3, 70, 0).tube('#ffffff', 13, 10, 12, q * 100, 28, 70)
    s.add(new THREE.CylinderGeometry(190, 200, 60, 24), '#cfc6dc', 13900, 30, -240).add(new THREE.CylinderGeometry(172, 172, 6, 24), '#6fd0ff', 13900, 58, -240).tube('#cfc6dc', 26, 18, 150, 13900, 130, -240).add(new THREE.CylinderGeometry(80, 26, 30, 18), '#cfc6dc', 13900, 214, -240)
  }), toon, true)
  for (const [sx, sy, w, h, text, back, front, neon] of SIGNS) { const m = sign(text, w, h, back, front, { neon, tilt: neon ? 0 : (hash(sx) - .5) * .06 }); keep(m.geometry); keep(m.material as THREE.Material); keep((m.material as THREE.MeshBasicMaterial).map!); m.position.set(sx, sy, neon ? -2.5 : -2.55); group.add(m) }

  // Skyline and sky, following the camera.
  const far = put(thing(s => { for (let i = 0; i < 46; i++) { const w = 180 + hash(i) * 260, h = 500 + hash(i + 70) * 900; s.box(i % 3 ? '#8c5f9e' : '#7a5494', w, h, 60, (i - 23) * 330, h / 2 - 200, hash(i + 5) * 400, 0) } s.box('#6d4a8c', 160, 2300, 160, 1500, 900, 200, 0).add(new THREE.ConeGeometry(90, 500, 4), '#6d4a8c', 1500, 2280, 200) }), light); far.position.z = -26
  const sky = document.createElement('canvas'); sky.width = 4; sky.height = 256; const q = sky.getContext('2d')!, grad = q.createLinearGradient(0, 0, 0, 256); [['0', '#3a2a78'], ['.35', '#8a4a9c'], ['.6', '#f07a7a'], ['.78', '#ffb56a'], ['1', '#ffe0a0']].forEach(([a, c]) => grad.addColorStop(Number(a), c)); q.fillStyle = grad; q.fillRect(0, 0, 4, 256)
  const skyMap = keep(new THREE.CanvasTexture(sky)); skyMap.colorSpace = THREE.SRGBColorSpace
  const dome = new THREE.Mesh(keep(new THREE.PlaneGeometry(170, 46)), keep(new THREE.MeshBasicMaterial({ map: skyMap, fog: false, depthWrite: false }))); dome.position.set(0, 13, -50); dome.renderOrder = -2; group.add(dome)
  const sun = new THREE.Mesh(keep(new THREE.CircleGeometry(4.4, 36)), keep(new THREE.MeshBasicMaterial({ color: '#fff2c0', fog: false }))); sun.position.set(12, 8, -46); group.add(sun)
  return { group, follow(cam: number) { far.position.x = cam * .86; dome.position.x = cam; sun.position.x = cam * .97 + 9 }, dispose() { for (const t of trash) t.dispose() } }
}
