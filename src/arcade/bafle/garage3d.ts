/** OPERACIÓN BAFLE · mission 3: the car park under the building. Three floors by colour, the storerooms and the residents' meeting. */
import * as THREE from 'three'
import { Body } from '../clash/cast3d'
import { floors, lightOf, pane, sceneKit } from './kit3d'
import { GARAGE_PARTS as P, type Level } from './level'
import type { Lamps } from './paint3d'
import { shafts } from './paint3d'
import { drawPlatform, type Scenery } from './street3d'

type Part = { to: number; tag: string; wall: string; base: string; band: string; trim: string; floor: string; joint: string; sky: string; ground: string; sun: string; fog: string }
const PARTS: readonly Part[] = [
  { to: P.one, tag: '-1', wall: '#c98f2c', base: '#e6d3a4', band: '#8a5a14', trim: '#fbf0cf', floor: '#8b8478', joint: '#716a5e', sky: '#fff0cc', ground: '#8a7450', sun: '#ffe0a0', fog: '#6a4c1e' },
  { to: P.two, tag: '-2', wall: '#2a6f9c', base: '#a9cfdf', band: '#174766', trim: '#e6f4f8', floor: '#74828c', joint: '#5c6972', sky: '#d4ecf8', ground: '#4f6878', sun: '#f4ecd8', fog: '#1c4460' },
  { to: P.store, tag: 'T', wall: '#8c3c4e', base: '#d8aea4', band: '#5c2232', trim: '#f4dcd0', floor: '#87787a', joint: '#6c5e61', sky: '#ffdcd4', ground: '#75505a', sun: '#ffd0a0', fog: '#54222f' },
  { to: P.three, tag: '-3', wall: '#4d7a45', base: '#b9d0a0', band: '#2c4e2a', trim: '#eaf4d4', floor: '#747f74', joint: '#5c665c', sky: '#e0f4d0', ground: '#53684c', sun: '#f0f4b8', fog: '#2a4a2c' },
  { to: 999, tag: '', wall: '#6c4a86', base: '#d9c6b0', band: '#412a58', trim: '#f4e8d4', floor: '#8c6f5c', joint: '#6e5444', sky: '#f4e4f0', ground: '#7a5c60', sun: '#ffdca4', fog: '#432c56' },
]
const partAt = (x: number) => PARTS.find(p => x < p.to)!, BACK = -330
const PAINT = ['#a8322c', '#2f6f8a', '#d0a030', '#5a6a72', '#7a4a86', '#e4e0d4', '#3f6a4a']

/** Parked for years, some under a cover. */
function parked(s: Body, glow: Body, x: number, n: number, z = -215) {
  const c = PAINT[n * 5 % PAINT.length], X = x * 100
  if (n % 5 === 3) { s.box('#b9b4a6', 330, 70, 150, X, 52, z, 22).box('#b9b4a6', 196, 62, 134, X - 6, 104, z, 28).box('#8f8a7c', 334, 8, 154, X, 14, z, 3); return }
  s.box(c, 330, 58, 146, X, 60, z, 13).box(c, 192, 54, 130, X - 8, 110, z, 18).box('#1a2230', 180, 36, 134, X - 8, 110, z, 8).box('#17151d', 336, 14, 148, X, 34, z, 5)
  for (const d of [-102, 102]) s.add(new THREE.CylinderGeometry(28, 28, 150, 14), '#17151d', X + d, 28, z, Math.PI / 2).add(new THREE.CylinderGeometry(14, 14, 153, 10), '#c9ced8', X + d, 28, z, Math.PI / 2)
  if (n % 4 === 1) for (const d of [-1, 1]) glow.box('#ffb040', 12, 14, 8, X + d * 158, 70, z + 72, 2)
}
function wall(s: Body, panes: Body, glow: Body, x: number, n: number) {
  const own = partAt(x + .1), X = x * 100, W = 400, mid = X + W / 2
  s.box(own.base, W, 300, 40, mid, 150, BACK - 20, 0).box(own.wall, W, 420, 40, mid, 510, BACK - 24, 0).box(own.band, W, 22, 50, mid, 304, BACK - 20, 0).box(own.trim, W, 9, 54, mid, 320, BACK - 20, 0).box(own.band, W, 40, 48, mid, 20, BACK - 18, 0)
  // Glass bricks, the only window there is down here: they beat with the music.
  for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) panes.box(pane(x * 5 + c * 9, r), 84, 62, 6, X + 50 + c * 100, 400 + r * 76, BACK - 1, 3)
  s.box(own.band, W, 10, 46, mid, 600, BACK - 8, 0)
  // Slabs above, with more floors full of cars nobody moves.
  for (const [i, y] of [700, 1180].entries()) {
    s.box(own.band, W, 60, 420, mid, y, BACK + 150, 0).box(own.trim, W, 10, 424, mid, y - 34, BACK + 150, 0).box(own.wall, W, 420, 30, mid, y + 240, BACK - 260, 0)
    if ((n + i) % 3 === 0) parked(s, glow, x + 2, n + i * 3, BACK - 40); else s.box(own.band, W, 12, 14, mid, y + 96, BACK + 60, 0).box(own.band, W, 12, 14, mid, y + 66, BACK + 60, 0)
    for (let q = 0; q < 2; q++) glow.box('#fff0c4', 120, 9, 16, X + 100 + q * 200, y - 44, BACK + 190, 2)
  }
  if (n % 2 === 0) {
    s.box(own.trim, 84, 700, 84, X, 350, BACK + 46, 5).box(own.wall, 88, 150, 88, X, 236, BACK + 46, 5)
    for (let i = 0; i < 5; i++) s.box(i % 2 ? '#17151d' : '#f0b52c', 89, 18, 89, X, 14 + i * 18, BACK + 46, 0)
    s.box(own.trim, 84, 480, 84, X, 940, BACK + 46, 5)
  }
  // Pipes: hot, cold and the one nobody knows.
  for (const [y, r, c] of [[640, 15, '#b8322a'], [612, 10, '#c9ced8']] as const) s.tube(c, r, r, W, mid, y, BACK + 60, 0, Math.PI / 2, 10); s.tube(own.trim, 20, 20, 16, X + 120, 640, BACK + 60, 0, Math.PI / 2, 10)
}
function details(s: Body, glow: Body) {
  const z = BACK + 10
  // Lift with the out-of-order notice, and the bicycles.
  for (const x of [600, 7000]) { s.box('#aab0ba', 220, 260, 20, x, 130, z, 2).box('#6d7380', 92, 236, 24, x - 47, 120, z, 1).box('#6d7380', 92, 236, 24, x + 47, 120, z, 1).box('#f4ead0', 60, 44, 4, x - 6, 150, z + 14, 1, 0, 0, .08); glow.box('#ff5a4a', 54, 18, 6, x, 276, z + 6, 2) }
  for (const x of [2300, 5150]) for (let i = 0; i < 3; i++) { const q = x + i * 74, c = PAINT[(i * 3 + 1) % 7]; for (const d of [-34, 34]) s.add(new THREE.TorusGeometry(29, 3.4, 6, 20), '#17151d', q + d, 32, z + 50 - i * 6); s.box(c, 62, 6, 6, q, 62, z + 50 - i * 6, 1).box(c, 6, 44, 6, q - 18, 48, z + 50 - i * 6, 1, 0, 0, .4).box('#17151d', 26, 6, 10, q - 22, 78, z + 50 - i * 6, 2).box('#c9ced8', 6, 40, 6, q + 30, 66, z + 50 - i * 6, 1, 0, 0, .3) }
  // Storerooms: mesh doors with what everyone keeps and never goes back for.
  for (let i = 0; i < 9; i++) {
    const x = 7480 + i * 330; s.box('#2a1c22', 270, 250, 14, x, 128, z, 0); for (let k = 0; k < 4; k++) s.box(PAINT[(i * 2 + k) % 7], 60 + (i * k) % 30, 40 + ((i + k) * 17) % 50, 10, x - 96 + k * 64, 30 + ((i + k) % 3) * 34, z + 10, 2)
    if (i % 3 === 0) s.box('#e4e0d4', 34, 200, 12, x + 70, 110, z + 11, 8, 0, 0, .16); if (i % 3 === 1) s.ball('#d8402f', 30, x - 60, 170, z + 12, 1, 1, .4)
    for (let k = 0; k <= 9; k++) s.box('#8a8f9a', 3, 240, 4, x - 126 + k * 28, 124, z + 22, 0); for (let k = 0; k < 4; k++) s.box('#8a8f9a', 256, 3, 4, x, 36 + k * 62, z + 22, 0); s.box('#5c2232', 280, 16, 26, x, 256, z + 10, 0).box('#f0b52c', 18, 22, 8, x + 100, 126, z + 26, 2)
  }
  // Floor -3: water up to the ankle, pumps and a warning lamp.
  for (const x of [10600, 11900, 12850]) { s.box('#d8402f', 110, 74, 60, x, 40, z + 40, 8).tube('#2a2c38', 16, 16, 60, x + 34, 96, z + 40).tube('#f0b52c', 13, 13, 260, x + 34, 250, z + 22).box('#c9ced8', 46, 30, 8, x - 20, 50, z + 72, 2); glow.ball('#ffb040', 11, x - 40, 92, z + 50) }
  // The meeting: the table on its platform, folding chairs, the banner and the coffee that keeps them going.
  for (let i = 0; i < 13; i++) { const x = 14650 + i * 170; s.box('#b8323a', 60, 8, 50, x, 48, z + 60, 2).box('#b8323a', 60, 54, 8, x, 88, z + 36, 3); for (const d of [-24, 24]) s.box('#8a8f9a', 5, 50, 5, x + d, 24, z + 60, 0) }
  s.box('#6a3a20', 420, 14, 60, 15960, 176, z + 8, 0); for (let i = 0; i < 4; i++) s.tube('#f4ead0', 12, 14, 26, 15800 + i * 46, 196, z + 12); s.tube('#c9ced8', 24, 24, 60, 16080, 214, z + 12)
  for (const x of [15180, 16700]) { s.box('#f4ead0', 260, 170, 10, x, 210, z, 2).box('#2a2c38', 268, 8, 14, x, 298, z, 0); for (let i = 0; i < 5; i++) s.box(i === 2 ? '#c8283c' : '#5a6070', 180 - i * 22, 7, 12, x - 20, 260 - i * 26, z + 1, 0) }
}

export function buildGarage(level: Level, steps: THREE.Texture, ink: THREE.Material, shadows: boolean): Scenery {
  const lamps: Lamps = { every: 6, first: 3, high: 5.6, color: '#fff0c8', power: { value: .7 } }, kit = sceneKit(steps, ink, shadows, lamps, 'vec3(.05, .07, .1)', .8)
  floors(level.length, level.holes, PARTS, (part, from, to) => kit.solid(s => {
    const w = (to - from) * 100, x = (from + to) * 50
    s.box(part.floor, w, 300, 470, x, -150, -105, 0).box(part.trim, w, 9, 20, x, -2, 128, 0).box(part.band, w, 300, 6, x, -172, 129, 0).box(part.wall, w, 40, 8, x, -40, 130, 0)
    for (let t = Math.ceil(from / 3.6) * 360; t < to * 100 - 20; t += 360) if (part.tag && part.tag !== 'T') s.box('#f4f0e0', 9, 3, 250, t, .6, -205, 0); for (let t = Math.ceil(from / 2) * 200; t < to * 100 - 40; t += 200) s.box(part.joint, 3, 3, 430, t, .3, -110, 0)
    if (part.tag && part.tag !== 'T') for (let t = Math.ceil(from / 9) * 900 + 200; t < to * 100 - 160; t += 900) s.box('#f0b52c', 90, 3, 14, t, .8, 40, 0).add(new THREE.ConeGeometry(26, 44, 3), '#f0b52c', t - 62, .8, 40, 0, 0, Math.PI / 2, 1, 1, .1)
  }))
  kit.solid(s => {
    const w = (level.length + 60) * 100, x = w / 2 - 2000
    s.box('#1a1a22', w, 30, 900, x, -260, 580, 0).box('#100e14', w, 20, 470, x, -330, -105, 0); for (let i = -20; i < level.length + 20; i += 5) s.box('#f0b52c', 200, 4, 12, i * 100, -243, 400, 0)
    for (const h of level.holes) for (const e of h) for (let k = 0; k < 4; k++) s.box(k % 2 ? '#17151d' : '#f0b52c', 12, 14, 100, e * 100 + (e === h[0] ? -12 : 12), 6, -120 + k * 50 - 40, 0)
    // Oil: dark, with the rainbow on top.
    for (const [a, b] of level.slicks ?? []) for (let q = a; q < b - .4; q += 1.1) { const c = (q + .6) * 100, z = -30 + Math.sin(q * 9) * 26; s.add(new THREE.CylinderGeometry(74, 78, 2, 18), '#15131c', c, 1.4, z, 0, 0, 0, 1, 1, .8).add(new THREE.TorusGeometry(48, 5, 4, 22), '#8a5ac0', c, 2.4, z, Math.PI / 2, 0, 0, 1, .7).add(new THREE.TorusGeometry(36, 4, 4, 20), '#3fb0b0', c, 2.6, z, Math.PI / 2, 0, 0, 1, .7) }
    for (const v of level.vents) { s.box('#2a2c38', 84, 6, 90, v.x * 100, 1, 0, 2); for (let i = 0; i < 5; i++) s.box('#7a8292', 8, 5, 80, v.x * 100 - 30 + i * 15, 4, 0, 1) }
  })
  for (let c = -16, n = 0; c < level.length + 14; c += 16) {
    const panes = kit.body(), glow = kit.body()
    kit.solid(s => { for (let k = 0; k < 4; k++, n++) { const x = c + k * 4; wall(s, panes, glow, x, n); const own = partAt(x + 2); if (own.tag && own.tag !== 'T' && n % 3 !== 1 && !level.holes.some(([a, b]) => b > x && a < x + 4) && !level.platforms.some(p => p.look === 'furgon' && p.x + p.w > x && p.x < x + 4)) parked(s, glow, x + 2, n); s.box('#2a2c38', 170, 14, 30, x * 100 + 100, 592, -200, 3); glow.box('#fff6dc', 158, 8, 24, x * 100 + 100, 582, -200, 2) } })
    kit.glow(panes, kit.eq.material); kit.glow(glow)
  }
  { const glow = kit.body(); kit.solid(s => details(s, glow)); kit.glow(glow) }
  for (const p of level.platforms) kit.solid(s => drawPlatform(s, p), true)
  kit.signs([
    [3.4, 5.1, 3.6, 1, 'GARAJE -1', '#17131f', '#ffc44a', true], [11.6, 4.7, 3.4, .8, 'PLAZA DE MIKE. DEBE 15 €', '#f4ead0', '#a8281f'], [22, 5, 3.4, .9, 'NO TOCAR EL CLAXON', '#f4ead0', '#1f4a8a'],
    [42, 5.1, 3.6, 1, 'GARAJE -2', '#17131f', '#5ad0ff', true], [57, 4.7, 3.6, .8, 'SONRÍA, LE GRABA COSA', '#f4ead0', '#174766'], [79, 5, 3.6, 1, 'TRASTEROS', '#17131f', '#ff8a9a', true], [93, 4.8, 3.4, .8, 'AQUÍ NO HAY NADA', '#f4ead0', '#5c2232'],
    [108.4, 5.1, 3.6, 1, 'GARAJE -3', '#17131f', '#a8ff7a', true], [120, 4.7, 3.4, .8, 'HUMEDAD: ES NORMAL', '#f4ead0', '#2c4e2a'], [147.6, 5.1, 3.6, 1, 'SALA DE JUNTAS', '#17131f', '#ffb0ff', true], [159, 5.2, 5.2, .9, 'JUNTA EXTRAORDINARIA', '#f4ead0', '#412a58'],
  ], -2.2)
  // The floor above is only seen with the phone upright: lettering on the bare wall, with columns every six units.
  kit.signs(['DANZ', 'NO HAY SALIDA', 'OCUPADO', 'RESERVADO', 'SILENCIO', 'HAY SALIDA', 'BAFLES NO', 'VADO PERMANENTE'].flatMap((text, i, all) => [0, 1, 2, 3].map((k): [number, number, number, number, string, string, string] => { const x = 4 + (i + k * all.length) * 8; return [x, 8.9, 5.4, 2.2, text, '', '#f4ead0'] })).filter(([x]) => x < level.length), -5.7)
  // The floor number, as big as a car, on the pillars' wall.
  kit.signs(PARTS.flatMap((p, i): [number, number, number, number, string, string, string][] => p.tag && p.tag !== 'T' ? [[(i ? PARTS[i - 1].to : 0) + 14.6, 1.72, 2.6, 2.1, p.tag, '', p.wall], [p.to - 9.4, 1.72, 2.6, 2.1, p.tag, '', p.wall]] : []), -3.08)
  kit.paste([[9, 1.8, 2, .03], [19.6, 1.9, 0, -.03], [36.8, 1.85, 4, .02], [62, 1.9, 1, -.03], [101.4, 1.9, 3, .03], [117.4, 1.85, 0, -.02], [140.6, 1.9, 2, .04], [146, 1.85, 4, -.03]], -3.05)
  const cones = shafts(lamps, -8, level.length + 10, 4.4, -1.9); kit.keep(cones.geometry); kit.keep(cones.material as THREE.Material); kit.group.add(cones)
  return { group: kit.group, listen: kit.eq.listen, follow: lightOf(PARTS), dispose: kit.dispose }
}
