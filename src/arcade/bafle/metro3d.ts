/** OPERACIÓN BAFLE · the metro on the first train of the day: hall, platform, line, a train that runs and the depot. */
import * as THREE from 'three'
import { METRO_PARTS as P, type Level } from './level'
import { drawPlatform, equaliser, sign, type Scenery } from './street3d'
import { thing } from './things3d'
import { Body } from '../clash/cast3d'
import { posters, shafts, worn, type Lamps } from './paint3d'

type Part = { to: number; wall: string; base: string; band: string; trim: string; floor: string; joint: string; tile: string; sky: string; ground: string; sun: string; fog: string }
/** Each stretch is a line with a colour of its own; the lower wall is always lighter than whoever stands in front. */
const PARTS: readonly Part[] = [
  { to: P.hall, wall: '#c9503a', base: '#dcc49c', band: '#8e2f2a', trim: '#f6ecd4', floor: '#8f7f78', joint: '#74665f', tile: '#6e2a2c', sky: '#ffe6c8', ground: '#8a6458', sun: '#ffd9a0', fog: '#7a3a34' },
  { to: P.platform, wall: '#1f7f8c', base: '#a9d6cf', band: '#125560', trim: '#e8f2ea', floor: '#6f7f88', joint: '#586870', tile: '#12424e', sky: '#d4f0f0', ground: '#4f6a70', sun: '#ffeccc', fog: '#1f5560' },
  { to: P.line, wall: '#5c5672', base: '#a49ab0', band: '#3a3450', trim: '#f0b52c', floor: '#5c5866', joint: '#4a4654', tile: '#2c2840', sky: '#dcd4f0', ground: '#5a5068', sun: '#ffd9a0', fog: '#4a4460' },
  { to: P.train, wall: '#35427e', base: '#5a6ab0', band: '#232c5c', trim: '#8a98d8', floor: '#8c93a6', joint: '#6c7388', tile: '#1c2450', sky: '#b8c4ff', ground: '#40487a', sun: '#ffd0a8', fog: '#2a3468' },
  { to: 999, wall: '#5f9c86', base: '#b4cfb6', band: '#3a6a5c', trim: '#f0f0d8', floor: '#8a8a80', joint: '#70706a', tile: '#2c5448', sky: '#fff0d8', ground: '#7a7a68', sun: '#ffe0a8', fog: '#6a9a88' },
]
const partAt = (x: number) => PARTS.find(p => x < p.to)!
const BACK = -330
/** x, y, width, height, text, background, ink. */
const SIGNS: [number, number, number, number, string, string, string, boolean?][] = [
  [4.5, 5.2, 4.4, 1.1, 'LÍNEA 7 A.M.', '#17131f', '#ffb04a', true], [21.5, 4.9, 3.6, .9, 'PROHIBIDO BAILAR', '#f4ead0', '#a8281f'], [29, 4.9, 3, .9, 'NO CORRER', '#f4ead0', '#1f4a8a'],
  [38, 5.4, 4.6, 1.1, 'SILENCIO', '#123f8a', '#ffffff'], [49.5, 5.4, 4.6, 1.1, 'SILENCIO', '#123f8a', '#ffffff'], [53.5, 3.6, 3.4, .8, 'PRÓXIMO TREN: NUNCA', '#17131f', '#ff9a3c', true],
  [70, 5.9, 3.8, .9, 'CUIDADO: OBRAS', '#f0b52c', '#17151d'], [137, 5.4, 4, 1, 'COCHERAS', '#17131f', '#7affc4', true], [149, 6.3, 5, 1.1, 'MIKE DEBE 10 €', '#f0ead0', '#a8281f'],
]

function arch(s: Body, glow: Body, X: number, own: Part) {
  const y = 960, r = 250, z = BACK - 4
  s.add(new THREE.CylinderGeometry(r + 34, r + 34, 14, 28, 1, false, Math.PI / 2, Math.PI), own.trim, X, y, z, Math.PI / 2, 0, 0).box(own.trim, r * 2 + 68, 22, 40, X, y - 8, z + 8, 0)
  for (const [k, c] of [[1, '#7fa4d8'], [.78, '#e8a08a'], [.5, '#ffc070']] as const) glow.add(new THREE.CylinderGeometry(r * k, r * k, 4, 28, 1, false, Math.PI / 2, Math.PI), c, X, y, z + 10 + (1 - k) * 8, Math.PI / 2, 0, 0)
  for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI; s.box(own.band, 12, r + 10, 10, X + Math.cos(a) * r / 2, y + Math.sin(a) * r / 2, z + 20, 0, 0, 0, a - Math.PI / 2) }
  s.add(new THREE.TorusGeometry(r * .5, 6, 6, 24, Math.PI), own.band, X, y, z + 20).add(new THREE.TorusGeometry(r + 6, 14, 6, 30, Math.PI), own.band, X, y, z + 14)
}
function wall(s: Body, panes: Body, glow: Body, x: number, n: number) {
  const own = partAt(x + .1), X = x * 100, W = 400, train = x >= P.line && x < P.train
  s.box(own.base, W, 340, 40, X + W / 2, 170, BACK - 20, 0).box(own.wall, W, 1800, 40, X + W / 2, 1240, BACK - 26, 0).box(own.band, W, 26, 52, X + W / 2, 346, BACK - 20, 0).box(own.trim, W, 10, 56, X + W / 2, 366, BACK - 20, 0).box(own.band, W, 34, 50, X + W / 2, 17, BACK - 18, 0)
  if (train) return
  // Tiles below, in two rows of courses; above, the big ones that light up.
  for (let i = 1; i < 4; i++) s.box(own.trim, W, 2.5, 42, X + W / 2, 34 + i * 76, BACK - 18, 0)
  for (let c = 0; c < 4; c++) { s.box(own.trim, 2.5, 300, 42, X + c * 100, 180, BACK - 18, 0); for (let r = 0; r < 3; r++) panes.box(new THREE.Color().setRGB(((x * 7 + c * 13) % 64 + 64) % 64 / 64, r / 8, 0, THREE.LinearSRGBColorSpace), 86, 116, 6, X + 50 + c * 100, 460 + r * 132, BACK - 2, 1) }
  // Over the tiles, a cornice and the great arches: seven in the morning comes in through them.
  s.box(own.band, W, 44, 70, X + W / 2, 872, BACK, 0).box(own.trim, W, 10, 80, X + W / 2, 898, BACK, 0)
  if (n % 2 === 0) arch(s, glow, X + W, own)
  // Pillars and the ribs of the vault.
  if (n % 2 === 0) { s.box(own.wall, 66, 1500, 60, X, 750, BACK + 34, 6).box(own.trim, 78, 22, 72, X, 350, BACK + 34, 3).box(own.band, 78, 40, 72, X, 20, BACK + 34, 3); s.box(own.trim, 70, 26, 320, X, 1530, BACK + 150, 0) }
  s.box(own.band, W, 60, 360, X + W / 2, 1580, BACK + 160, 0)
}
function hang(s: Body, glow: Body, x: number) { const X = x * 100; s.box('#2a2c38', 6, 900, 6, X - 70, 1030, -230, 0).box('#2a2c38', 6, 900, 6, X + 70, 1030, -230, 0).box('#2a2c38', 200, 16, 34, X, 584, -230, 3); glow.box('#fff2cc', 188, 8, 28, X, 573, -230, 2) }

function hall(s: Body, glow: Body) {
  const z = BACK + 12
  // Ticket machines, all of them out of order but one.
  for (const [i, q] of [250, 360, 470, 1920, 2030].entries()) { s.box('#d8402f', 92, 220, 50, q, 110, z + 20, 5).box('#8e2f2a', 98, 16, 56, q, 222, z + 20, 3).box('#2a2c38', 60, 26, 6, q, 70, z + 46, 2); glow.box(i === 2 ? '#8affb0' : '#ffb04a', 62, 54, 4, q, 156, z + 46, 2) }
  // The map of the line, with seven stops and all at the same time.
  s.box('#f8f2e0', 330, 130, 8, 850, 190, z + 4, 2).box('#d8402f', 280, 9, 10, 850, 190, z + 6, 0); for (let i = 0; i < 7; i++) s.ball('#1c1a24', 10, 710 + i * 46, 190, z + 9, 1, 1, .4)
  s.box('#3a2c30', 260, 270, 12, 2850, 135, z, 0).box('#241a1e', 220, 250, 14, 2850, 125, z + 3, 0); for (let i = 0; i < 6; i++) s.box('#5a4648', 220 - i * 12, 14, 12, 2850, 14 + i * 34, z + 12 - i, 0)
}
function platformArea(s: Body, glow: Body) {
  const z = BACK + 12
  for (const q of [3370, 4740, 5330]) { s.box('#f0b52c', 220, 14, 60, q, 62, z + 30, 5).box('#f0b52c', 220, 60, 10, q, 108, z + 6, 5); for (const d of [-80, 80]) s.box('#2a2c38', 10, 60, 50, q + d, 30, z + 30, 2) }
  s.box('#e8447a', 110, 230, 56, 5080, 115, z + 24, 5); glow.box('#ffe0ea', 74, 130, 4, 5064, 140, z + 53, 2); for (let i = 0; i < 9; i++) s.box(['#3fc0b0', '#f0b030', '#e8447a'][i % 3], 17, 30, 5, 5040 + (i % 3) * 24, 100 + Math.floor(i / 3) * 40, z + 56, 1)
}
function line(s: Body, glow: Body) {
  for (let i = 0; i < 5; i++) { s.box('#2c2840', 2300, 7, 10, 6780, 400 + i * 22, BACK + 14 + i * 3, 0) }
  for (const q of [5850, 6450, 7050, 7650]) { s.box('#2a2c38', 16, 120, 16, q, 300, BACK + 20, 2).ball('#2a2c38', 34, q, 250, BACK + 34, 1, .8, .8); glow.ball('#ffd070', 25, q, 240, BACK + 48, 1, .8, .8) }
  for (const q of [6150, 7400]) { s.box('#7a7488', 180, 200, 12, q, 100, BACK + 10, 0).box('#2c1c16', 150, 180, 14, q, 90, BACK + 13, 0).box('#f0b52c', 150, 12, 8, q, 110, BACK + 24, 1, 0, 0, .2) }
}
function depot(s: Body, glow: Body) {
  // Dawn behind the skylights, and yesterday's trains asleep.
  for (let i = 0; i < 5; i++) { const q = 13350 + i * 760; s.box('#f0f0d8', 430, 370, 14, q + 200, 770, BACK + 10, 0); for (let k = 0; k < 4; k++) for (let r = 0; r < 3; r++) glow.box(r === 0 ? '#ffb070' : r === 1 ? '#ffd090' : '#a8d4e0', 92, 104, 6, q + 48 + k * 101, 656 + r * 114, BACK + 18, 0) }
  for (const [q, c] of [[13480, '#d83a3a'], [15900, '#2f7fc0']] as const) { s.box(c, 760, 230, 40, q, 165, BACK + 26, 14).box('#f4ead0', 764, 34, 42, q, 96, BACK + 27, 3).box('#2a2c38', 740, 40, 40, q, 30, BACK + 22, 3); for (let i = 0; i < 6; i++) glow.box('#ffe2a0', 82, 76, 4, q - 300 + i * 120, 198, BACK + 47, 6) }
  s.box('#f0b52c', 2600, 40, 60, 14900, 1240, BACK + 90, 0).box('#2a2c38', 6, 420, 6, 15150, 1020, BACK + 90, 0).box('#f0b52c', 60, 60, 40, 15150, 800, BACK + 90, 6)
}
/** One carriage: the roof is the floor, and its windows light the tunnel. */
function carriage(s: Body, glow: Body, a: number, b: number) {
  const w = (b - a) * 100, x = (a + b) * 50
  s.box('#aeb6c8', w, 14, 300, x, -7, -20, 0).box('#8c94a8', w - 40, 6, 90, x, 1, -30, 2).box('#d83a3a', w, 300, 280, x, -160, -20, 22).box('#f4ead0', w + 2, 22, 284, x, -36, -20, 0)
  for (let i = 0; i < Math.floor(w / 190); i++) { const q = a * 100 + 95 + i * 190; s.box('#2a2c38', 142, 84, 4, q, -106, 121, 10); glow.box('#ffe2a0', 126, 70, 4, q, -106, 123, 8) }
  for (let q = a * 100 + 220; q < b * 100 - 100; q += 460) s.box('#6c7388', 150, 26, 110, q, 10, -110, 5).box('#4c5468', 120, 5, 90, q, 24, -110, 0)
}

export function buildMetro(level: Level, steps: THREE.Texture, ink: THREE.Material, shadows: boolean): Scenery {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o }
  const lamps: Lamps = { every: 8, first: 6, high: 5.7, color: '#ffd9a0', power: { value: .42 } }, toon = keep(worn(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps }), lamps)), light = keep(new THREE.MeshBasicMaterial({ vertexColors: true })), eq = equaliser('vec3(.09, .1, .16)', .62); keep(eq.material)
  const put = (g: THREE.BufferGeometry, m: THREE.Material, line = false) => { keep(g); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = shadows && m === toon; group.add(mesh); if (line) { group.add(new THREE.Mesh(g, ink)); mesh.castShadow = shadows } return mesh }
  const plain = (b: Body, m: THREE.Material) => { const g = b.build(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.scale(.01, .01, .01); return put(g, m) }
  const body = () => { const b = new Body(); b.on('hips'); return b }

  // Floor, cut at the gaps. The train is its own floor.
  const cuts = [-20, ...level.holes.flat(), level.length + 14]
  for (let i = 0; i < cuts.length; i += 2) {
    const a = cuts[i], b = cuts[i + 1], own = partAt((a + b) / 2), glow = body()
    if (a >= P.line && b <= P.train) { put(thing(s => carriage(s, glow, a, b)), toon, true); plain(glow, light); continue }
    // A piece of floor can cross two stretches: each one brings its own tiles.
    for (const part of PARTS) {
      const from = Math.max(a, PARTS[PARTS.indexOf(part) - 1]?.to ?? -99), to = Math.min(b, part.to); if (to <= from) continue
      const w = (to - from) * 100, x = (from + to) * 50
      put(thing(s => {
        s.box(part.floor, w, 300, 470, x, -150, -105, 0).box(part.trim, w, 9, 22, x, -2, 128, 0).box(part.band, w, 300, 6, x, -172, 129, 0).box(part.wall, w, 26, 8, x, -52, 130, 0); for (let t = Math.ceil(from / 4) * 400; t < to * 100 - 60; t += 400) s.box(part.wall, 22, 260, 9, t + 40, -190, 130, 0); if (part !== PARTS[2]) s.box('#f0b52c', w, 3, 12, x, 1, 100, 0)
        for (let t = Math.ceil(from) * 100; t < to * 100; t += 100) s.box(part.joint, 3, 3, 430, t, .4, -110, 0)
        for (const z of [-230, -120, -10]) s.box(part.joint, w, 3, 3, x, .4, z, 0)
        // Out on the line you walk between the rails.
        if (part === PARTS[2]) { for (let t = from * 100 + 30; t < to * 100; t += 70) s.box('#3f2d22', 26, 5, 250, t, 2, -10, 0); for (const z of [-95, 75]) s.box('#c4ccd8', w, 9, 9, x, 8, z, 0) }
      }), toon)
    }
    if (own) for (const e of [a, b]) if (level.holes.some(h => h.includes(e))) put(thing(s => { for (let k = 0; k < 4; k++) s.box(k % 2 ? '#17151d' : '#f0b52c', 12, 14, 100, e * 100 + (e === a ? 12 : -12), 6, -120 + k * 50 - 40, 0) }), toon)
  }
  // The other track, in front of everything, and what is under the gaps.
  put(thing(s => {
    const w = (level.length + 60) * 100, x = w / 2 - 2000
    s.box('#1c1a24', w, 30, 900, x, -230, 580, 0).box('#141018', w, 20, 470, x, -320, -105, 0); for (let i = -20; i < level.length + 20; i += 1.4) s.box('#33291f', 34, 8, 330, i * 100, -208, 420, 0); for (const z of [310, 530]) s.box('#8f98a8', w, 14, 12, x, -196, z, 0)
  }), toon)

  // Walls in chunks, so what is off screen costs nothing.
  for (let c = -16, n = 0; c < level.length + 14; c += 16) {
    const panes = body(), glow = body(); let lit = false, shone = false
    put(thing(s => { for (let k = 0; k < 4; k++, n++) { const x = c + k * 4; wall(s, panes, glow, x, n); if (x < P.line - 1 || x > P.train) { lit = true; if (k % 2 && !(x > P.platform && x < P.line)) { hang(s, glow, x + 2); shone = true } if (n % 2 === 0) shone = true } } }), toon)
    if (lit) plain(panes, eq.material); if (shone) plain(glow, light)
  }
  { const glow = body(); put(thing(s => { hall(s, glow); platformArea(s, glow); line(s, glow); depot(s, glow) }), toon); plain(glow, light) }
  for (const p of level.platforms) put(thing(s => drawPlatform(s, p)), toon, true)
  put(thing(s => { for (const v of level.vents) { s.box('#2a2c38', 84, 6, 90, v.x * 100, 1, 0, 2); for (let i = 0; i < 5; i++) s.box('#7a8292', 8, 5, 80, v.x * 100 - 30 + i * 15, 4, 0, 1) } }), toon)
  for (const [sx, sy, w, h, text, back, front, neon] of SIGNS) { const m = sign(text, w, h, back, front, { neon }); keep(m.geometry); keep(m.material as THREE.Material); keep((m.material as THREE.MeshBasicMaterial).map!); m.position.set(sx, sy, -2.45); group.add(m) }

  const cones = shafts(lamps, -8, level.length + 10, 5.4, -1.9, x => x > P.platform - 1 && x < P.train); keep(cones.geometry); keep(cones.material as THREE.Material); group.add(cones)
  const pasted = posters([[1.2, 1.9, 4, .02], [12.6, 1.85, 0, -.03], [13.75, 1.9, 1, .03], [17.3, 1.85, 3, .02], [25.4, 1.9, 2, -.03], [35.4, 1.85, 2, .03], [41.6, 1.9, 0, -.02], [42.7, 1.84, 4, .04], [54.6, 1.9, 1, .02], [66.2, 1.85, 3, -.04], [73, 1.9, 0, .03], [140, 1.85, 4, -.03], [147.2, 1.9, 2, .03], [153.4, 1.85, 1, -.02]], -3.02); keep(pasted.geometry); keep(pasted.material as THREE.MeshBasicMaterial); keep((pasted.material as THREE.MeshBasicMaterial).map!); group.add(pasted)

  // The tunnel that runs past the train: what moves is the wall, never the hero's floor.
  const rib = keep(thing(s => { s.box('#232c5c', 90, 1900, 60, 0, 950, 0, 0).box('#8a98d8', 14, 1900, 64, -38, 950, 0, 0).box('#1a2148', 420, 26, 16, 0, 470, 4, 0).box('#1a2148', 420, 14, 16, 0, 510, 4, 0).box('#4a5aa8', 300, 300, 10, 262, 800, 4, 6).box('#232c5c', 270, 270, 12, 262, 800, 5, 4).box('#8a98d8', 420, 16, 30, 250, 1060, 4, 0).box('#1a2148', 420, 40, 24, 250, 1240, 4, 0) })), bulb = keep((() => { const b = body(); b.box('#ffb86a', 130, 22, 12, 250, 420, 8, 4).box('#5fd0e0', 220, 26, 12, 262, 850, 12, 4).box('#ff7a9a', 150, 26, 12, 227, 800, 12, 4).box('#ffc060', 190, 26, 12, 247, 750, 12, 4).box('#8aa0ff', 26, 120, 12, 250, 1150, 8, 4).box('#ff5a4a', 20, 20, 12, 90, 250, 8, 4); const g = b.build(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.scale(.01, .01, .01); return g })())
  const SPAN = P.train - P.line, runners = Array.from({ length: 10 }, (_, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(rib, toon), new THREE.Mesh(bulb, light)); g.userData.at = i * SPAN / 10; g.position.z = -3.05; group.add(g); return g })
  // Every so often the train goes through a station without stopping, with people who only wanted to sleep on the way to work.
  const station = new THREE.Group(), shine = body(); station.position.z = -2.96
  put(thing(s => { s.box('#e8dcc0', 2600, 330, 12, 0, 165, 0, 0).box('#c9503a', 2600, 40, 16, 0, 330, 0, 0).box('#c9503a', 2600, 24, 16, 0, 40, 0, 0); for (let i = 0; i < 9; i++) { const x = -1140 + i * 285; s.box('#6d7d9a', 54, 96, 14, x, 120, 6, 10).ball(['#e3ae8b', '#c9814f', '#f0c19a'][i % 3], 21, x, 194, 8, 1, 1.1, .5).box(['#3a2c26', '#8f8a90', '#e8c25a'][i % 3], 42, 14, 12, x, 212, 10, 5) } }), toon).removeFromParent()
  { const g = trash.at(-1) as THREE.BufferGeometry; station.add(new THREE.Mesh(g, toon)); for (let i = 0; i < 13; i++) shine.box('#fff2cc', 120, 12, 10, -1200 + i * 200, 366, 8, 2); const l = plain(shine, light); l.removeFromParent(); station.add(l) }
  for (const [x, text] of [[-7, 'SILENCIO'], [0, 'ESTE TREN NO PARA'], [7, 'SILENCIO']] as const) { const m = sign(text, 4, .8, '#123f8a', '#ffffff', { tilt: 0 }), look = m.material as THREE.MeshBasicMaterial; keep(m.geometry); keep(look); keep(look.map!); m.position.set(x, 2.75, .14); station.add(m) }
  group.add(station)
  let ran = 0
  const now = { sky: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color() }, other = new THREE.Color()
  return {
    group, listen: eq.listen,
    follow(cam, dt = 0) {
      // It pulls out when you climb on and brakes before the depot.
      const pull = Math.max(0, Math.min(1, (cam - 80) / 5)) * Math.max(0, Math.min(1, (130 - cam) / 5)); ran += dt * 21 * pull; lamps.power.value = cam > P.line - 4 && cam < P.train ? .25 : .42
      const near = cam > P.line - 14 && cam < P.train + 14; for (const r of runners) { r.visible = near; r.position.x = P.line + 1 + (((r.userData.at - ran) % (SPAN - 3)) + SPAN - 3) % (SPAN - 3) }
      station.position.x = cam + 120 - ran % 290; station.visible = near && cam > P.line + 10 && cam < P.train - 8 && Math.abs(station.position.x - cam) < 32
      const i = PARTS.findIndex(p => cam < p.to), a = PARTS[i], b = PARTS[Math.min(PARTS.length - 1, i + 1)], t = Math.max(0, 1 - (a.to - cam) / 5) * .5, prev = PARTS[Math.max(0, i - 1)], u = i ? Math.max(0, 1 - (cam - prev.to) / 5) * .5 : 0
      for (const k of ['sky', 'ground', 'sun', 'fog'] as const) now[k].set(a[k]).lerp(other.set(t ? b[k] : prev[k]), t || u)
      return now
    },
    dispose() { for (const t of trash) t.dispose() },
  }
}
