/** OPERACIÓN BAFLE · the street at seven in the morning: façades, awnings, roadworks and the committee's banners. */
import * as THREE from 'three'
import type { Level, Platform } from './level'
import { thing } from './things3d'
import { Body } from '../clash/cast3d'
import { posters, shafts, worn, type Lamps } from './paint3d'

const hash = (n: number) => { const s = Math.sin(n * 91.7 + 4.3) * 43758.5453; return s - Math.floor(s) }
const IRON = '#15141c'
const WIDE = 18

export function sign(text: string, w: number, h: number, back: string, front: string, o: { neon?: boolean; tilt?: number; font?: string } = {}) {
  const c = document.createElement('canvas'), k = 128; c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d')!
  if (back) { x.fillStyle = back; x.fillRect(0, 0, c.width, c.height) }
  const lines = text.split('\n'); let size = c.height / lines.length * .78; x.font = `${size}px ${o.font ?? "'Clash Anton', Impact, 'Arial Black', sans-serif"}`
  const wide = Math.max(...lines.map(l => x.measureText(l).width)); if (wide > c.width * .9) { size *= c.width * .9 / wide; x.font = `${size}px ${o.font ?? "'Clash Anton', Impact, 'Arial Black', sans-serif"}` }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = front; if (o.neon) { x.shadowColor = front; x.shadowBlur = 13 }
  lines.forEach((l, i) => { const y = c.height * (i + .5) / lines.length + size * .04; x.fillText(l, c.width / 2, y); if (o.neon) { x.save(); x.shadowBlur = 0; x.fillStyle = '#fff3e4'; x.globalAlpha = .72; x.fillText(l, c.width / 2, y); x.restore() } })
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: !back, fog: !o.neon })); m.rotation.z = o.tilt ?? 0; return m
}
/** The street changes every few doors: walls, blinds and the bands that split the storeys. x is where the stretch ends. */
const STRETCHES: { to: number; /** Street level: lighter than the walls, so whoever stands in front is read at once. */ base: string; walls: string[]; trim: string; shut: string[] }[] = [
  { to: 29, base: '#75689a', walls: ['#3d3560', '#4a3a6e', '#33406a'], trim: '#8d86ac', shut: ['#7a2f56', '#2b5c78'] },
  { to: 55, base: '#b58a72', walls: ['#b0623a', '#c08a3e', '#a04e3c'], trim: '#dcc49a', shut: ['#2c6a5e', '#365a86'] },
  { to: 75, base: '#8f9a86', walls: ['#66705f', '#7a7f78', '#5a6660'], trim: '#a9ac9c', shut: ['#4a4f48', '#8a6a2a'] },
  { to: 101, base: '#6fa39a', walls: ['#2f7072', '#3f8478', '#2b5c70'], trim: '#c9c0a0', shut: ['#a83e34', '#d09a3c'] },
  { to: 117, base: '#b98088', walls: ['#8e3f56', '#a65a5e', '#74365c'], trim: '#e0bfa4', shut: ['#3c4478', '#2f6a66'] },
  { to: 999, base: '#c9b49a', walls: ['#c8a886', '#d4b692', '#b89a86'], trim: '#f0e0c4', shut: ['#5c7f8e', '#8a5a54'] },
]
const stretch = (x: number) => STRETCHES.find(s => x < s.to)!
/** It is almost seven when the mission starts and broad day at the square: the sky says how far you have gone. */
const HOURS: { x: number; top: string; mid: string; low: string; sky: string; ground: string; sun: string; fog: string }[] = [
  { x: 0, top: '#080b22', mid: '#1c1b46', low: '#4a2c6a', sky: '#a4a8e8', ground: '#4a3560', sun: '#ffb0d0', fog: '#33285a' },
  { x: 48, top: '#141a4a', mid: '#4a3474', low: '#c05a6c', sky: '#c4b4e0', ground: '#5a3c50', sun: '#ffb48a', fog: '#6a4668' },
  { x: 86, top: '#2c3f80', mid: '#a45a86', low: '#ff9458', sky: '#dcc8dc', ground: '#6a4c50', sun: '#ffc084', fog: '#a8687a' },
  { x: 130, top: '#4f8cc8', mid: '#a8c0d0', low: '#ffd894', sky: '#e8ecf6', ground: '#8a7468', sun: '#ffe4b0', fog: '#d0b0a0' },
]
/** What the neighbours hang from the balconies, and the shops. x, y, width, height, text, background, ink. */
const SIGNS: [number, number, number, number, string, string, string, boolean?][] = [
  [3.4, 3.55, 3.3, 1.1, 'DANZ', '#17131f', '#ff2f4a', true], [10.5, 5.1, 3.6, .95, 'QUEREMOS DORMIR', '#b8b2a2', '#7a1c22'], [19, 2.7, 2.6, .5, 'ULTRAMARINOS PACO', '#1f3a30', '#c4b894'], [24.4, 5.3, 3, .9, 'SON LAS SIETE', '#b8b2a2', '#1f2c4a'],
  [38.6, 5.1, 3.4, .9, '¿OTRA VEZ TECHNO?', '#b8b2a2', '#7a1c22'], [50, 2.9, 2.5, .6, 'CHURROS', '#5c1a20', '#d8c49a'], [66.8, 6.4, 3.4, .9, 'OBRA SIN PERMISO', '#a8812c', '#17151d'],
  [79.5, 5, 3.4, .9, 'EL ACTA ES LEY', '#b8b2a2', '#1f2c4a'], [90, 2.8, 2.6, .6, 'BAR EL ÚLTIMO', '#101016', '#ff9a3c', true], [98, 5.3, 3.4, .9, 'MIS TAPONES, MI TESORO', '#b8b2a2', '#7a1c22'], [112, 5, 3.2, .9, 'MIKE DEBE 5 €', '#b8b2a2', '#23483a'],
  [126.5, 5.6, 5.4, 1.2, 'PLAZA DEL SILENCIO', '#1f2c4a', '#c4c8d0'], [139, 4.6, 3.4, .9, 'AFTER NO', '#b8b2a2', '#7a1c22'],
]

/** Fat letters nobody can read, like on every shutter. */
function graffiti(s: Body, x: number, z: number, w: number, n: number) {
  const ink = ['#c05a80', '#4f9a94', '#c09a54', '#7a70b4', '#b86a50'][Math.floor(hash(n) * 5)], q = w / 4
  for (let i = 0; i < 4; i++) { const cx = x - w / 2 + q * (i + .5), y = 104 + (hash(n + i) - .5) * 22, t = (hash(n + i * 7) - .5) * .5; s.box('#4a4458', q * 1.12, 92, 2, cx + 3, y - 4, z, 1, 0, 0, t).box(ink, q * .98, 82, 3, cx, y, z + 1, 1, 0, 0, t).box('#4a4458', q * .3, 22 + hash(n + i * 3) * 18, 4, cx + (hash(n + i * 2) - .5) * 14, y + (i % 2 ? 14 : -14), z + 1.4, 1, 0, 0, t) }
}
/** Places with a face of their own, so every stretch is recognised at a glance. */
function landmarks(s: Body, glow: Body) {
  const z = -322, front = (color: string, x: number, w: number, h = 290) => s.box(color, w, h, 24, x, h / 2, z, 0)
  // Launderette: three drums turning at seven in the morning.
  front('#d8dfe6', 3050, 420); s.box('#2f8fd0', 424, 54, 34, 3050, 292, z, 0); glow.box('#9fe4f4', 380, 180, 4, 3050, 130, z + 13, 0)
  for (const q of [-125, 0, 125]) s.box('#eef2f4', 112, 128, 10, 3050 + q, 86, z + 18, 3).add(new THREE.TorusGeometry(36, 7, 8, 24), '#5a6470', 3050 + q, 80, z + 26).add(new THREE.CylinderGeometry(33, 33, 4, 22), '#1f5f8a', 3050 + q, 80, z + 24, Math.PI / 2).box('#e8447a', 34, 14, 5, 3050 + q - 4, 70, z + 27, 3, 0, 0, .5).box('#f0b030', 26, 12, 5, 3050 + q + 8, 88, z + 27, 3, 0, 0, -.7)
  // Chemist's: the green cross that can be seen from everywhere.
  front('#e4e8e0', 4650, 300); glow.box('#c4f4d4', 200, 170, 4, 4650, 130, z + 13, 0); s.box('#1f8a4e', 304, 40, 32, 4650, 284, z, 0).box('#1a2a22', 10, 10, 60, 4650, 400, z + 30, 0); glow.box('#3cff8a', 116, 38, 16, 4650, 400, z + 60, 0).box('#3cff8a', 38, 116, 17, 4650, 400, z + 60, 0)
  // Site: green netting over a building with no windows.
  for (const [x, w] of [[5870, 480], [6980, 400]]) { s.box('#2f7a58', w, 760, 8, x, 690, z + 8, 0); for (let i = 0; i <= 5; i++) s.tube('#c8a040', 5, 5, 780, x - w / 2 + w * i / 5, 690, z + 18, 0, 0, 6); for (let i = 0; i < 4; i++) s.box('#c8a040', w, 8, 30, x, 330 + i * 230, z + 24, 0) }
  // Kebab: the spit in the window, and its sign.
  front('#b8322a', 8150, 380); glow.box('#ffd080', 300, 160, 4, 8150, 140, z + 13, 0); s.tube('#8a4a24', 22, 38, 120, 8080, 140, z + 24).tube('#d8d8dc', 3, 3, 160, 8080, 140, z + 24).box('#f0c040', 384, 46, 34, 8150, 290, z, 0)
  // Amusement arcade: a row of screens.
  front('#1f1838', 10600, 440); for (let i = 0; i < 4; i++) { const x = 10600 - 150 + i * 100; s.box(['#e8447a', '#3f8fe0', '#f0b030', '#3fc0a0'][i], 74, 170, 40, x, 85, z + 20, 3); glow.box(['#7affe0', '#ffe070', '#ff90c0', '#a0c8ff'][i], 54, 44, 4, x, 124, z + 41, 0) } glow.box('#ff4f9a', 400, 7, 6, 10600, 256, z + 16, 0).box('#50e0ff', 400, 7, 6, 10600, 236, z + 16, 0)
  // Town hall of the square: arches and a clock that says seven. It stands forward, over the balconies behind.
  const h = z + 62
  s.box('#6f8fb0', 1500, 980, 40, 13300, 490, h - 6, 0).box('#a9c0d2', 1540, 30, 70, 13300, 330, h, 0).box('#a9c0d2', 1540, 36, 80, 13300, 980, h, 0).box('#7f9dbb', 340, 300, 60, 13300, 1120, h - 6, 0)
  for (let i = 0; i < 6; i++) { const x = 12700 + i * 240; s.box('#3f5570', 140, 170, 8, x, 85, h + 18, 0).add(new THREE.CylinderGeometry(70, 70, 8, 24), '#3f5570', x, 170, h + 18, Math.PI / 2).box('#38506c', 100, 210, 8, x, 560, h + 18, 0).box('#a9c0d2', 130, 14, 26, x, 676, h + 20, 0).box('#a9c0d2', 130, 14, 40, x, 448, h + 24, 0) }
  s.add(new THREE.CylinderGeometry(92, 92, 10, 30), '#fff6e0', 13300, 1120, h + 30, Math.PI / 2).add(new THREE.TorusGeometry(92, 9, 8, 30), '#7a4a3a', 13300, 1120, h + 34).box('#2a1c22', 9, 70, 6, 13300, 1150, h + 38, 1).box('#2a1c22', 11, 48, 6, 13288, 1100, h + 38, 1, 0, 0, -.52)
}

const mix = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`
/** Side streets: the sky comes down to the ground and every stretch ends in one. */
const GAPS: readonly (readonly [number, number])[] = [[13.5, 17], [73.5, 77.5], [92, 96], [117, 122]]
function facade(s: Body, glow: Body, panes: Body, x0: number, w: number, n: number) {
  const own = stretch(x0 / 100 + w / 200), TRIM = own.trim, wall = own.walls[Math.floor(hash(n) * own.walls.length)], floors = 3 + Math.floor(hash(n + 9) * 3), h = 330 + floors * 290, z = -330, cx = x0 + w / 2, shut = own.shut[Math.floor(hash(n + 3) * own.shut.length)]
  s.box(wall, w - 4, h, 200, cx, h / 2, z - 100, 0).box(TRIM, w, 22, 224, cx, h, z - 100, 0).box(TRIM, w, 16, 216, cx, 318, z - 100, 0).box(own.base, w - 2, 316, 206, cx, 158, z - 100, 0).box(TRIM, w, 26, 214, cx, 13, z - 100, 0)
  // Ground floor: a shop with its shutter down, or a doorway.
  const bays = Math.max(2, Math.round(w / 260)), bay = w / bays
  for (let b = 0; b < bays; b++) {
    const x = x0 + bay * (b + .5), k = hash(n * 7 + b)
    if (k < .55) { s.box(mix(own.base, '#7c8090', .55), bay * .72, 220, 8, x, 118, z + 4, 0); for (let i = 0; i < 9; i++) s.box(mix(own.base, '#4c5060', .6), bay * .72, 5, 12, x, 24 + i * 24, z + 5, 0); s.box(TRIM, bay * .8, 14, 20, x, 236, z + 4, 0); if (k < .16) graffiti(s, x, z + 11, bay * .6, n * 5 + b) }
    else if (k < .8) { s.box('#33221c', bay * .44, 236, 12, x, 118, z + 2, 0).box('#432d25', bay * .16, 84, 16, x - bay * .1, 168, z + 3, 0).box('#432d25', bay * .16, 84, 16, x + bay * .1, 168, z + 3, 0).box('#432d25', bay * .16, 74, 16, x - bay * .1, 66, z + 3, 0).box('#432d25', bay * .16, 74, 16, x + bay * .1, 66, z + 3, 0).box(TRIM, bay * .54, 16, 22, x, 244, z + 4, 0) }
    else { glow.box('#8a5a34', bay * .7, 150, 6, x, 150, z + 2, 0); for (const y of [112, 158]) { s.box('#4a2f26', bay * .62, 5, 8, x, y, z + 5, 0); for (let i = 0; i < 6; i++) s.box(['#5f7a6a', '#7a4a4a', '#8a7a4a'][Math.floor(hash(n + b + i + y) * 3)], 11, 16 + hash(n * i + y) * 16, 7, x - bay * .26 + i * bay * .104, y + 14, z + 5, 1) } s.box(IRON, bay * .74, 10, 12, x, 72, z + 4, 0).box(IRON, 8, 150, 12, x, 150, z + 5, 0).box(IRON, bay * .74, 10, 12, x, 228, z + 4, 0) }
    for (let f = 0; f < floors; f++) {
      const y = 330 + f * 290 + 128, lit = hash(n * 13 + b * 5 + f) < .16, open = hash(n + b * 3 + f * 11)
      s.box(TRIM, 118, 196, 8, x, y, z + 1, 0); if (lit) glow.box('#e8ab58', 88, 168, 6, x, y, z + 5, 0); else panes.box(new THREE.Color().setRGB(Math.floor(hash(Math.round(x / 130)) * 64) / 64, f / 8, 0, THREE.LinearSRGBColorSpace), 88, 168, 6, x, y, z + 5, 0)
      if (open < .4 && !lit) s.box(shut, 88, 168 * (.4 + open), 6, x, y + 84 - 84 * (.4 + open), z + 8, 0)
      else for (const d of [-1, 1]) s.box(shut, 34, 176, 6, x + d * 68, y, z + 7, 0)
      if (hash(n + b + f * 2) < .68) {
        s.box(TRIM, 172, 12, 62, x, y - 100, z + 30, 0).box(IRON, 172, 6, 5, x, y - 34, z + 58, 0); for (let i = 0; i < 9; i++) s.box(IRON, 4, 62, 4, x - 82 + i * 20.5, y - 64, z + 58, 0)
        const p = hash(n * 3 + b + f); if (p < .4) { s.box('#5a3424', 60, 18, 18, x - 30, y - 40, z + 62, 0); for (let i = 0; i < 4; i++) s.ball(i % 2 ? '#8a3a50' : '#31503a', 13, x - 52 + i * 15, y - 24, z + 64) }
        else if (p < .6) for (let i = 0; i < 3; i++) s.box(['#9a968c', '#4a6070', '#6a3a3a'][i], 30, 44 + i * 6, 3, x - 40 + i * 40, y - 62, z + 63, 0)
      }
    }
  }
}
function lamp(s: Body, glow: Body, x: number) { s.tube(IRON, 9, 6, 430, x, 215, -190, 0, 0, 8).tube(IRON, 16, 12, 40, x, 20, -190, 0, 0, 8).box(IRON, 90, 7, 7, x + 40, 426, -190, 0).box(IRON, 40, 9, 34, x + 80, 420, -190, 0); glow.box('#ffd08a', 32, 12, 28, x + 80, 410, -190, 0) }
function tree(s: Body, x: number, n: number) { s.box('#2c2622', 90, 8, 80, x, 4, -210, 0).tube('#3a2c24', 14, 9, 190, x, 95, -210, 0, 0, 7); for (let i = 0; i < 5; i++) s.ball(i % 2 ? '#2a4636' : '#1f362c', 62 + hash(n + i) * 26, x + (hash(n + i * 3) - .5) * 110, 236 + i * 30, -215 + (hash(n + i * 5) - .5) * 60) }
function car(s: Body, x: number, color: string, z: number) {
  s.box(color, 330, 62, 140, x, 62, z, 11).box(color, 190, 54, 126, x - 10, 112, z, 18).box('#141a26', 176, 38, 130, x - 10, 112, z, 8).box('#17151d', 338, 14, 144, x, 36, z, 5).box('#fff6d8', 12, 18, 128, x + 160, 66, z, 3).box('#c8283c', 12, 16, 128, x - 162, 66, z, 3)
  for (const d of [-100, 100]) s.add(new THREE.CylinderGeometry(28, 28, 146, 14), '#17151d', x + d, 28, z, Math.PI / 2).add(new THREE.CylinderGeometry(15, 15, 149, 10), '#c9ced8', x + d, 28, z, Math.PI / 2)
}

export interface Scenery { group: THREE.Group; /** `front`: how far the music has got; `beat`: beats played; `all`: 0–1, everything at once. */ listen(front: number, beat: number, all: number): void; follow(cam: number, dt?: number): { sky: THREE.Color; ground: THREE.Color; sun: THREE.Color; fog: THREE.Color }; dispose(): void }
/**
 * The scenery is the equaliser: behind the hero, each column of panes lights up to its own height with the music.
 * The colour of a pane is data: r its column, g its row. Levels glide from beat to beat, nothing flashes.
 */
export function equaliser(dark = 'vec3(.012, .016, .032)', power = .9) {
  const eq = { uFront: { value: 0 }, uBeat: { value: 0 }, uAll: { value: 0 } }, material = new THREE.MeshBasicMaterial({ vertexColors: true })
  material.onBeforeCompile = s => {
    Object.assign(s.uniforms, eq); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vX;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvX = position.x;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vX; uniform float uFront, uBeat, uAll;
float lift(float c, float b){ return fract(sin(c * 91.7 + b * 17.3) * 4375.5); }`).replace('#include <color_fragment>', `// Rounded, or the tiny differences of interpolation would show as streaks.
float col = floor(vColor.r * 64. + .5) / 64., row = floor(vColor.g * 8. + .5);
float turn = uBeat * .5, high = mix(lift(col, floor(turn)), lift(col, floor(turn) + 1.), smoothstep(0., 1., fract(turn))) * 5.2 + .3;
float awake = max(uAll, smoothstep(0., 2.5, uFront - vX) * smoothstep(-.6, .5, high - row));
vec3 lamp = col < .34 ? vec3(1., .62, .2) : col < .67 ? vec3(1., .3, .36) : vec3(.36, .82, .86);
diffuseColor.rgb = mix(${dark}, lamp, awake * ${power.toFixed(2)});`)
  }
  material.customProgramCacheKey = () => `bafle-eq-${dark}-${power}`
  return { material, listen(front: number, beat: number, all: number) { eq.uFront.value = front; eq.uBeat.value = beat; eq.uAll.value = all } }
}

export function drawPlatform(s: Body, p: Platform) {
    const w = p.w * 100, cx = (p.x + p.w / 2) * 100, y = p.y * 100
    if (p.look === 'toldo') { const m = Math.round(w / 50), q = w / m; for (let i = 0; i < m; i++) s.box(i % 2 ? '#a89e8a' : '#9a2024', q, 12, 300, p.x * 100 + q * (i + .5), y - 6, -160, 0).box(i % 2 ? '#a89e8a' : '#9a2024', q, 30, 8, p.x * 100 + q * (i + .5), y - 24, -10, 0); for (const e of [20, w - 20]) s.tube('#c9ced8', 5, 5, y - 12, p.x * 100 + e, y / 2 - 6, -20) }
    else if (p.look === 'kiosco') {
      // A newspaper stand: its roof is the platform and its papers all carry the same headline.
      s.box('#2f6fb0', w, 16, 300, cx, y - 8, -160, 0).box('#f4ead0', w, 10, 306, cx, y - 20, -160, 0).box('#24507e', w - 50, y - 30, 130, cx, (y - 30) / 2, -240, 0).box('#17131f', w - 90, 92, 8, cx, 138, -172, 0).box('#f4ead0', w - 70, 14, 60, cx, 86, -150, 2)
      for (let i = 0; i < Math.floor((w - 100) / 44); i++) s.box(['#e8447a', '#f0b030', '#3fc0b0', '#f4ead0'][i % 4], 34, 46, 4, cx - w / 2 + 74 + i * 44, 134 + (i % 2) * 12, -165, 1)
    }
    else if (p.look === 'pasarela') {
      s.box('#7a8496', w, 12, 170, cx, y - 6, -30, 0); const m = Math.round(w / 40); for (let i = 0; i < m; i++) s.box(i % 2 ? '#17151d' : '#f0b52c', w / m, 12, 6, p.x * 100 + w / m * (i + .5), y - 8, 57, 0)
      for (const e of [14, w - 14]) s.box('#4c5468', 12, y, 12, p.x * 100 + e, y / 2, -106, 0).box('#4c5468', 8, 74, 8, p.x * 100 + e, y + 37, -108, 0); s.box('#f0b52c', w - 20, 7, 7, cx, y + 74, -108, 0).box('#4c5468', w - 20, 5, 5, cx, y + 40, -108, 0)
    }
    else if (p.look === 'furgon') {
      // A delivery van nobody has moved since Tuesday: its roof is the platform.
      const c = ['#a9a79f', '#a5822f', '#2c6670', '#8a3a32'][Math.round(p.x) % 4]
      s.box(c, w - 10, y - 44, 172, cx, (y - 44) / 2 + 40, -114, 10).box('#c9ced8', w, 9, 150, cx, y - 5, -114, 2).box('#1a2230', 70, 58, 176, cx - w / 2 + 52, y - 62, -114, 8).box('#17151d', w, 20, 176, cx, 40, -114, 5).box('#17151d', 4, y - 80, 175, cx + 10, y / 2 + 24, -114, 0).box('#c8283c', w - 150, 13, 175, cx + 50, y * .5, -114, 0).ball('#fff6d8', 14, cx - w / 2 + 6, 78, -54, .5)
      for (const d of [-w / 2 + 92, w / 2 - 92]) s.add(new THREE.CylinderGeometry(34, 34, 180, 18), '#1b1922', cx + d, 34, -114, Math.PI / 2).add(new THREE.CylinderGeometry(17, 17, 183, 12), '#c9ced8', cx + d, 34, -114, Math.PI / 2)
    }
    else if (p.look === 'conducto') { s.box('#b4bcc4', w, 46, 130, cx, y - 23, -30, 4).box('#d8dee4', w, 7, 134, cx, y - 3, -30, 1); for (let i = 0; i <= w / 130; i++) s.box('#7a838e', 9, 52, 138, p.x * 100 + 6 + i * 130, y - 23, -30, 1); for (const e of [50, w - 50]) s.box('#4c5468', 5, 170, 5, p.x * 100 + e, y + 85, -70, 0); s.box('#2a2c38', 90, 24, 4, cx, y - 24, 36, 1); for (let i = 0; i < 5; i++) s.box('#7a838e', 86, 3, 5, cx, y - 32 + i * 5, 37, 0) }
    else if (p.look === 'estante') { for (const h of [y, y * .52]) s.box('#d86a24', w, 11, 150, cx, h - 6, -40, 1); for (const e of [6, w - 6]) for (const z of [28, -108]) s.box('#2f5f8a', 11, y, 11, p.x * 100 + e, y / 2, z, 0); for (let i = 0; i < Math.floor((w - 40) / 74); i++) { const q = p.x * 100 + 56 + i * 76; s.box(['#a07a4c', '#8a3f48', '#b3a98f', '#3f7a6a'][i % 4], 62, 40 + (i * 29) % 34, 70, q, y * .52 + 20 + ((i * 29) % 34) / 2, -70, 2).box(['#8a5a34', '#b88a54', '#5a6a8a'][i % 3], 60, 58, 80, q + 8, 30, -72, 3) } }
    else if (p.look === 'mesa') { s.box('#8a4a28', w, 16, 160, cx, y - 8, -112, 2).box('#2f5a4a', w - 8, y * .55, 6, cx, y - 16 - y * .275, -33, 0).box('#e8c25a', w - 8, 8, 8, cx, y - 26, -33, 0); for (const e of [20, w - 20]) s.box('#5a2f1a', 16, y, 120, p.x * 100 + e, y / 2, -114, 1) }
    else if (p.look === 'caseta') { s.box('#e4d4b4', w - 24, y - 12, 190, cx, (y - 12) / 2, -110, 0).box('#b8603a', w, 14, 260, cx, y - 7, -80, 1).box('#f8ecd0', w - 10, 10, 250, cx, y - 19, -80, 0).box('#3f6a7a', 92, y - 50, 8, cx - w * .2, (y - 50) / 2, -13, 1).ball('#e8c25a', 5, cx - w * .2 + 34, y * .4, -6).box('#24384e', 88, 60, 8, cx + w * .2, y * .56, -13, 1).box('#f8ecd0', 4, 60, 11, cx + w * .2, y * .56, -13, 0) }
    else if (p.look === 'deposito') { s.box('#6a7078', w, 11, 170, cx, y - 6, -40, 0); for (let i = 0; i < Math.round(w / 45); i++) s.box('#8a90a0', 5, 13, 168, p.x * 100 + 22 + i * 45, y - 6, -40, 0); for (const e of [12, w - 12]) for (const z of [-110]) s.box('#5a6070', 12, y, 12, p.x * 100 + e, y / 2, z, 0); s.tube('#c8d4dc', 74, 74, 150, cx, y - 100, -130, 0, 0, 20).tube('#8fa0ac', 77, 77, 9, cx, y - 60, -130, 0, 0, 20).tube('#8fa0ac', 77, 77, 9, cx, y - 140, -130, 0, 0, 20) }
    else if (p.look === 'tendedero') { s.box('#8a5a34', w, 12, 130, cx, y - 6, -20, 1); for (let i = 0; i < Math.round(w / 34); i++) s.box('#b8804c', 26, 5, 134, p.x * 100 + 17 + i * 34, y - 1.5, -20, 0); for (const e of [14, w - 14]) s.box('#8a8f9a', 10, y, 10, p.x * 100 + e, y / 2, -80, 0); for (let i = 0; i < Math.floor((w - 60) / 78); i++) { const h = 60 + (i * 37) % 50; s.box(['#e8447a', '#f4f0e8', '#3f8fd0', '#f0b030', '#3fae8a'][i % 5], 58, h, 5, p.x * 100 + 68 + i * 78, y - 20 - h / 2, -44, 1, 0, Math.sin(i * 2) * .2) } }
    else if (p.look === 'colchon') { s.box('#f4f0e8', w, 34, 150, cx, y - 17, -20, 12).box('#7ab0e0', w + 3, 9, 152, cx, y - 17, -20, 4).box('#5a4a3a', w - 30, y - 34, 110, cx, (y - 34) / 2, -20, 2); for (let i = 0; i < 3; i++) s.ball('#c8d4e4', 6, cx - w / 3 + i * w / 3, y, -10, 1, .4, 1) }
    else if (p.look === 'andamio') { s.box('#5e4a36', w, 12, 150, cx, y - 6, -30, 0).box('#a8812c', w, 12, 6, cx, y - 8, 46, 0); const m = Math.max(1, Math.round(w / 200)); for (let i = 0; i <= m; i++) for (const z of [-96]) s.tube('#6a7078', 5, 5, y, p.x * 100 + 8 + (w - 16) * i / m, y / 2, z, 0, 0, 7); for (let i = 0; i < m; i++) { const q = (w - 16) / m, l = Math.hypot(q, 200); s.add(new THREE.CylinderGeometry(3.4, 3.4, l, 6), '#6a7078', p.x * 100 + 8 + q * (i + .5), y - 110, -98, 0, 0, Math.atan2(q, 200) * (i % 2 ? 1 : -1)) } }
    else { s.box('#8a7e6c', w, 16, 340, cx, y - 8, -160, 0).box('#6a6052', w - 20, 14, 320, cx, y - 22, -160, 0); for (let i = 0; i <= w / 26; i++) s.box(IRON, 4, 74, 4, p.x * 100 + i * 26, y + 37, -120, 0); s.box(IRON, w, 7, 7, cx, y + 76, -120, 0); for (const e of [40, w - 40]) s.box('#6a6052', 22, 40, 120, p.x * 100 + e, y - 46, -260, 0) }
}

export function buildStreet(level: Level, steps: THREE.Texture, ink: THREE.Material, shadows: boolean): Scenery {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(o: T) => { trash.push(o); return o }
  const lamps: Lamps = { every: 9, first: 3.8, high: 4.1, color: '#ffab5a', power: { value: 1 } }, toon = keep(worn(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps }), lamps)), light = keep(new THREE.MeshBasicMaterial({ vertexColors: true }))
  const eq = equaliser(), windows = keep(eq.material)
  const put = (g: THREE.BufferGeometry, m: THREE.Material, line = false) => { keep(g); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = shadows && m === toon; mesh.castShadow = false; group.add(mesh); if (line) { const o = new THREE.Mesh(g, ink); group.add(o); mesh.castShadow = shadows } return mesh }
  const end = Math.ceil((level.length + 14) / WIDE) * WIDE, solid = (x: number) => !level.holes.some(([a, b]) => x > a && x < b)

  // Ground, cut at the trenches.
  const cuts = [-20, ...level.holes.flat(), end + 10]
  for (let i = 0; i < cuts.length; i += 2) {
    const a = cuts[i] * 100, b = cuts[i + 1] * 100, w = b - a, x = (a + b) / 2
    put(thing(s => {
      s.box('#57555f', w, 300, 470, x, -150, -105, 0).box('#77747c', w, 9, 26, x, -2, 128, 0).box('#5f5d68', w, 4, 440, x, -1, -108, 0)
      for (let t = Math.ceil(a / 120) * 120; t < b; t += 120) s.box('#44424c', 3, 3, 440, t, .4, -108, 0)
      for (const z of [-250, -110, 30]) s.box('#44424c', w, 3, 3, x, .4, z, 0)
    }), toon)
  }
  put(thing(s => {
    const w = (end + 40) * 100, x = w / 2 - 2000; s.box('#1d1d26', w, 40, 900, x, -40, 580, 0).box('#1a1418', w, 60, 6, x, -52, 128, 0); for (let i = -20; i < end; i += 4) s.box('#8f8a78', 170, 2, 14, i * 100, -19, 420, 0)
    for (let i = 0; i < 9; i++) s.box('#8f8a78', 60, 2, 260, 11650 + i * 110, -18.6, 300, 0)
    for (const [p, q] of level.holes) { s.box('#2a1c1e', (q - p) * 100, 20, 470, (p + q) * 50, -75, -105, 0); for (const e of [p, q]) for (let k = 0; k < 4; k++) s.box(k % 2 ? '#ffffff' : '#e8492f', 10, 14, 100, e * 100 + (e === p ? -12 : 12), 6, -60 + k * 50 - 60, 0) }
  }), toon)

  for (const [a, b] of GAPS) put(thing(s => {
    const w = (b - a) * 100, x = (a + b) * 50, own = stretch(a - 1), z = -330
    s.box('#6a6672', w + 60, 20, 2300, x, -12, z - 1160, 0).box('#8a8690', 60, 14, 2300, x - w / 2 + 30, 0, z - 1160, 0).box('#8a8690', 60, 14, 2300, x + w / 2 - 30, 0, z - 1160, 0)
    // The houses down the side street, lower the further they are.
    for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const h = 760 - i * 150, at = z - 210 - i * 430; s.box(mix(own.walls[i % 3], own.base, .35), 60, h, 424, x + d * (w / 2 + 34), h / 2, at, 0).box(own.trim, 74, 18, 428, x + d * (w / 2 + 32), h, at, 0); for (let f = 0; f < 2; f++) s.box('#e8ab58', 6, 110, 70, x + d * (w / 2 + 2), 200 + f * 230, at + 60, 0) }
  }), toon)

  // Buildings by stretches, so what is off screen costs nothing.
  let x = -14, n = 0; const blocks: [number, number, number][] = []; while (x < end) { const gap = GAPS.find(([a, b]) => x >= a - .1 && x < b); if (gap) { x = gap[1]; continue } const next = GAPS.find(([a]) => a > x)?.[0] ?? 1e9; let w = 6 + Math.floor(hash(n + 50) * 4) * 1.3; if (x + w > next - 3) w = next - x > 12 ? (next - x) / 2 : next - x; blocks.push([x, w, n++]); x += w }
  for (let c = -WIDE; c < end; c += WIDE) {
    const lights = new Body(), panes = new Body(); lights.on('hips'); panes.on('hips'); let any = false
    put(thing(s => {
      for (const [bx, bw, bn] of blocks) if (bx >= c && bx < c + WIDE) { any = true; facade(s, lights, panes, bx * 100, bw * 100, bn) }
      for (let k = 0; k < 2; k++) { const lx = c + 3 + k * 9; if (solid(lx)) { lamp(s, lights, lx * 100); any = true } const tx = lx + 4.6; if (k && solid(tx - .6) && solid(tx + .6) && !level.platforms.some(p => tx > p.x - 1 && tx < p.x + p.w + 1)) tree(s, tx * 100, c + k) }
    }), toon)
    if (any) for (const [b, m] of [[lights, light], [panes, windows]] as const) { const g = b.build(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.scale(.01, .01, .01); put(g, m) }
  }
  // Shop windows shine less than whoever passes in front.
  const windowLight = keep(new THREE.MeshBasicMaterial({ vertexColors: true, color: '#8a8a94' }))
  { const lights = new Body(); lights.on('hips'); put(thing(s => landmarks(s, lights)), toon); const g = lights.build(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.scale(.01, .01, .01); put(g, windowLight) }
  // Parked cars, always behind the action.
  put(thing(s => { [['#5c2229', 15], ['#2e463e', 97.5]].forEach(([color, at]) => car(s, Number(at) * 100, String(color), -178)) }), toon)

  // Platforms.
  for (const p of level.platforms) put(thing(s => drawPlatform(s, p)), toon, true)

  // Street furniture: club door with its rope, terrace tables, cones and the square's fountain.
  put(thing(s => {
    s.box('#17131f', 300, 280, 30, 340, 140, -320, 0).box('#8a1f2c', 316, 8, 34, 340, 286, -318, 0).box('#ff3d8b', 12, 280, 34, 184, 140, -318, 0).box('#ff3d8b', 12, 280, 34, 496, 140, -318, 0)
    for (const q of [150, 240]) s.tube('#ffd23f', 12, 4, 90, q, 45, -120).ball('#ffd23f', 8, q, 94, -120); s.add(new THREE.TorusGeometry(45, 5, 6, 14, Math.PI), '#c8283c', 195, 86, -120, 0, 0, Math.PI)
    for (const q of [33]) { const u = q * 100; s.tube('#c9ced8', 5, 5, 72, u, 36, -225).add(new THREE.CylinderGeometry(42, 42, 5, 16), '#8f8c84', u, 74, -225).tube('#ffd23f', 6, 5, 18, u - 12, 86, -225).tube('#8fd0ff', 5, 6, 16, u + 14, 85, -215).tube('#3c3c44', 4, 4, 230, u, 190, -233).add(new THREE.ConeGeometry(110, 50, 8), '#3a1a20', u, 318, -233) }
    for (const q of [60.4, 63.5, 67.9, 71.4]) s.add(new THREE.ConeGeometry(17, 52, 10), '#a8481c', q * 100, 28, 70).box('#a8481c', 44, 6, 44, q * 100, 3, 70, 0).tube('#ffffff', 13, 10, 12, q * 100, 28, 70)
    s.add(new THREE.CylinderGeometry(190, 200, 60, 24), '#66646e', 13900, 30, -240).add(new THREE.CylinderGeometry(172, 172, 6, 24), '#2c4a5c', 13900, 58, -240).tube('#66646e', 26, 18, 150, 13900, 130, -240).add(new THREE.CylinderGeometry(80, 26, 30, 18), '#66646e', 13900, 214, -240)
  }), toon, true)
  for (const [sx, sy, w, h, text, back, front, neon] of SIGNS) { const m = sign(text, w, h, back, front, { neon, tilt: neon ? 0 : (hash(sx) - .5) * .06 }); keep(m.geometry); keep(m.material as THREE.Material); keep((m.material as THREE.MeshBasicMaterial).map!); m.position.set(sx, sy, sx > 124 ? -2.05 : neon ? -2.5 : -2.55); group.add(m) }

  const cones = shafts(lamps, -14, end, 4.6, -1.9, x => !solid(x - .8)); keep(cones.geometry); keep(cones.material as THREE.Material); group.add(cones)
  const pasted = posters([[8.1, 1.7, 0, .03], [9.2, 1.62, 4, -.04], [21.6, 1.7, 1, -.03], [35.2, 1.7, 3, .02], [36.3, 1.78, 0, .05], [43.4, 1.66, 2, -.03], [56, 1.75, 4, .03], [64.6, 1.7, 1, -.05], [65.7, 1.62, 3, .02], [84.6, 1.7, 2, .03], [88, 1.72, 0, -.04], [100, 1.66, 4, .02], [110.4, 1.7, 1, .04], [115.4, 1.72, 2, -.02]], -3.06); keep(pasted.geometry); keep(pasted.material as THREE.MeshBasicMaterial); keep((pasted.material as THREE.MeshBasicMaterial).map!); group.add(pasted)
  // Skyline and sky, following the camera.
  const far = put(thing(s => { for (let i = 0; i < 46; i++) { const w = 180 + hash(i) * 260, h = 260 + hash(i + 70) * 560; s.box(i % 3 ? '#6a6488' : '#5a5478', w, h, 60, (i - 23) * 330, h / 2 - 200, hash(i + 5) * 400, 0) } s.box('#5a5478', 130, 1300, 130, 1500, 500, 200, 0).add(new THREE.ConeGeometry(80, 300, 4), '#5a5478', 1500, 1300, 200) }), light); far.position.z = -26
  const skyG = keep(new THREE.PlaneGeometry(170, 46, 1, 3)), paint = new THREE.BufferAttribute(new Float32Array(skyG.attributes.position.count * 3), 3); skyG.setAttribute('color', paint)
  const dome = new THREE.Mesh(skyG, keep(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false }))); dome.position.set(0, 13, -50); dome.renderOrder = -2; group.add(dome)
  const now = { sky: new THREE.Color(), ground: new THREE.Color(), sun: new THREE.Color(), fog: new THREE.Color() }, band = new THREE.Color(), other = new THREE.Color()
  const setHour = (x: number) => {
    const i = Math.max(1, HOURS.findIndex(h => x < h.x)), a = HOURS[x >= HOURS[HOURS.length - 1].x ? HOURS.length - 1 : i - 1], b = HOURS[x >= HOURS[HOURS.length - 1].x ? HOURS.length - 1 : i], t = a === b ? 0 : Math.max(0, (x - a.x) / (b.x - a.x))
    for (const k of ['sky', 'ground', 'sun', 'fog'] as const) now[k].set(a[k]).lerp(other.set(b[k]), t)
    ;(['top', 'mid', 'low', 'low'] as const).forEach((k, row) => { band.set(a[k]).lerp(other.set(b[k]), t); for (const c of [0, 1]) paint.setXYZ(row * 2 + c, band.r, band.g, band.b) }); paint.needsUpdate = true
    return now
  }
  const sun = new THREE.Mesh(keep(new THREE.CircleGeometry(1.5, 30)), keep(new THREE.MeshBasicMaterial({ color: '#d8dcec', fog: false }))); sun.position.set(12, 17, -46); group.add(sun)
  const dawn = new THREE.Color('#ff8a4a'), moon = new THREE.Color('#d8dcec'), noon = new THREE.Color('#fff0c0'), disc = sun.material
  // The moon goes down over the first half; the sun comes up at the end of the side streets.
  const orb = (x: number) => { const day = x > 55, t = Math.max(0, Math.min(1, (x - 60) / 70)); sun.position.set(x + (day ? 5 - t * 11 : 9), day ? 3 + t * 9 : 13 - x * .12, -46); disc.color.copy(day ? dawn : moon); if (day) disc.color.lerp(noon, t); sun.scale.setScalar(day ? 2 : 1) }
  return { group, listen: eq.listen, follow(cam: number) { far.position.x = cam * .86; dome.position.x = cam; orb(cam); lamps.power.value = 1 - .85 * Math.max(0, Math.min(1, (cam - 60) / 50)); return setHour(cam) }, dispose() { for (const t of trash) t.dispose() } }
}
