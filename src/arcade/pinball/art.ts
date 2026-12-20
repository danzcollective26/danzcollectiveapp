import Phaser from 'phaser'
import { sideLanes, type TableDef } from './tables'

/**
 * Painted playfields, drawn with vector graphics so they stay sharp on phones and weigh nothing to download.
 * Static art is drawn once; `drawLights` runs every frame on an additive layer (lasers, beat, waterfall, eyes).
 */
export type TableView = { letters: boolean[]; drops: boolean[]; mode: boolean; superLit: boolean; miniLit: boolean; multiplier: number; extraBalls: number; level: number; topLanes?: boolean[] }

type G = Phaser.GameObjects.Graphics
const TAU = Math.PI * 2

const label = (scene: Phaser.Scene, x: number, y: number, text: string, color: string, size = 9, angle = 0) =>
  scene.add.text(x, y, text, { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: `${size}px`, color, fontStyle: 'bold' }).setOrigin(0.5).setResolution(3).setAngle(angle)

function neon(scene: Phaser.Scene, x: number, y: number, text: string, color: string, size: number, angle = 0) {
  const t = scene.add.text(x, y, text, { fontFamily: 'Impact, Arial Black, Arial, sans-serif', fontSize: `${size}px`, color: '#fff7fb', stroke: color, strokeThickness: 3 })
    .setOrigin(0.5).setResolution(3).setAngle(angle)
  t.setShadow(0, 0, color, 10, true, true)
  return t
}

/** A leaf as a rotated pointed ellipse with a vein. */
function leaf(g: G, x: number, y: number, len: number, w: number, angle: number, color: number, alpha = 1) {
  const pts: Phaser.Math.Vector2[] = []
  for (let i = 0; i <= 20; i++) {
    const t = i / 20 * TAU, lx = Math.cos(t) * len / 2, ly = Math.sin(t) * w / 2 * Math.pow(Math.abs(Math.cos(t / 2)) * 0.6 + 0.4, 0.5)
    pts.push(new Phaser.Math.Vector2(x + lx * Math.cos(angle) - ly * Math.sin(angle), y + lx * Math.sin(angle) + ly * Math.cos(angle)))
  }
  g.fillStyle(color, alpha).fillPoints(pts, true)
  g.lineStyle(1, 0x000000, 0.25 * alpha).lineBetween(x - Math.cos(angle) * len / 2, y - Math.sin(angle) * len / 2, x + Math.cos(angle) * len / 2, y + Math.sin(angle) * len / 2)
}

function playfield(g: G, def: TableDef) {
  const p = def.palette
  g.fillStyle(p.base).fillRect(0, 0, 360, 640)
  g.fillStyle(p.floor).fillEllipse(180, 124, 340, 232).fillRect(10, 124, 340, 516)
}

function crowd(g: G, color: number, rim: number, seed: number) {
  for (let i = 0; i < 17; i++) {
    const x = 14 + i * 18 + ((i * seed) % 7), h = 8 + ((i * 7 + seed) % 6)
    g.fillStyle(color).fillCircle(x, 612 - h, 6).fillRoundedRect(x - 9, 618 - h, 18, 30, 6)
    g.lineStyle(1, rim, 0.55).beginPath().arc(x, 612 - h, 6, Math.PI * 1.1, Math.PI * 1.9).strokePath()
  }
}

function speaker(g: G, x: number, y: number, w: number, h: number, rim: number) {
  g.fillStyle(0x0a0a0d).fillRoundedRect(x, y, w, h, 3).lineStyle(1, rim, 0.6).strokeRoundedRect(x, y, w, h, 3)
  const r = w * 0.32
  g.fillStyle(0x1c1c22).fillCircle(x + w / 2, y + h * 0.3, r * 0.7).fillCircle(x + w / 2, y + h * 0.68, r)
  g.fillStyle(0x050506).fillCircle(x + w / 2, y + h * 0.68, r * 0.4)
}

export function drawTableArt(scene: Phaser.Scene, g: G, def: TableDef) {
  playfield(g, def)
  const p = def.palette
  if (def.id === 'antro') {
    // Brick wall at the back, under the arch.
    g.lineStyle(1, 0x2a1830, 0.9)
    for (let y = 30; y < 140; y += 10) { g.lineBetween(20, y, 340, y); for (let x = (y / 10) % 2 ? 20 : 34; x < 340; x += 28) g.lineBetween(x, y, x, y + 10) }
    // DJ booth with decks and mixer.
    g.fillStyle(0x07060a).fillRoundedRect(112, 74, 104, 40, 5).lineStyle(2, p.accent2, 0.9).strokeRoundedRect(112, 74, 104, 40, 5)
    ;[136, 192].forEach(x => { g.fillStyle(0x1b1b22).fillCircle(x, 92, 13); g.fillStyle(0x050506).fillCircle(x, 92, 10); g.lineStyle(1, 0x3a3a46).strokeCircle(x, 92, 6); g.fillStyle(p.accent).fillCircle(x, 92, 2) })
    g.fillStyle(0x24242c).fillRect(156, 82, 16, 22); for (let i = 0; i < 3; i++) g.fillStyle(p.accent3).fillRect(159 + i * 4, 86 + i * 3, 2, 6)
    speaker(g, 72, 66, 30, 52, p.accent2); speaker(g, 226, 66, 30, 52, p.accent2)
    // Disco ball hanging over the pops.
    g.lineStyle(1, 0x77707f).lineBetween(164, 120, 164, 186)
    g.fillStyle(0xb9b4c4).fillCircle(164, 198, 13)
    g.lineStyle(1, 0x6d6878, 0.9)
    for (let i = -2; i <= 2; i++) { g.lineBetween(151, 198 + i * 5, 177, 198 + i * 5); g.lineBetween(164 + i * 5, 185, 164 + i * 5, 211) }
    // Dance floor tiles (lit by drawLights).
    g.fillStyle(0x140c1a)
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) g.fillRect(111 + c * 18, 378 + r * 18, 16, 16)
    // Bar along the drop targets, with bottles.
    g.fillStyle(0x24140c).fillRect(12, 304, 22, 110).lineStyle(1, 0x5a3a20).strokeRect(12, 304, 22, 110)
    for (let i = 0; i < 6; i++) { const y = 312 + i * 17; g.fillStyle([0x3fae5a, 0xc98a2c, 0x7ab8d9][i % 3], 0.8).fillRect(17, y, 5, 10).fillRect(18.5, y - 4, 2, 4) }
    label(scene, 34, 196, 'BAÑOS', '#ff3d8b')
    label(scene, 291, 196, 'CABINA', '#ffc94a')
    label(scene, 23, 428, 'BARRA', '#c98a2c', 7, -90)
    neon(scene, 164, 482, 'EL ANTRO', '#ff3d8b', 26, -6)
    label(scene, 164, 506, 'ABIERTO HASTA QUE CIERRE', '#9b5cff', 6)
    crowd(g, 0x08060b, p.accent, 3)
  } else if (def.id === 'nave') {
    // Provisional third venue: a warehouse rave. Polished concrete, expansion joints, hazard stripes, shipping
    // containers along the drop bank, a light truss with strobes and a pixel LED wall behind the letters.
    g.fillStyle(0x1d1f23).fillRect(12, 130, 306, 480)
    for (let i = 0; i < 420; i++) { const x = 12 + ((i * 97) % 306), y = 130 + ((i * 61) % 480); g.fillStyle(i % 3 ? 0x2a2d33 : 0x141518, 0.7).fillRect(x, y, 1.4, 1.4) }
    g.lineStyle(1, 0x0d0e10, 0.9)
    for (let y = 160; y < 610; y += 64) g.lineBetween(12, y, 318, y)
    for (let x = 76; x < 318; x += 80) g.lineBetween(x, 130, x, 610)
    // Back wall: corrugated steel under the arch.
    for (let x = 24; x < 336; x += 6) g.fillStyle(x % 12 ? 0x23262c : 0x191b20).fillRect(x, 30, 6, 100)
    // Truss with strobes.
    g.lineStyle(2, 0x55585f).lineBetween(60, 40, 300, 40).lineBetween(60, 47, 300, 47)
    for (let x = 60; x < 300; x += 10) g.lineBetween(x, 40, x + 10, 47)
    ;[84, 132, 196, 244].forEach(x => { g.fillStyle(0x0b0b0d).fillRoundedRect(x - 7, 48, 14, 8, 2); g.fillStyle(0xdfe7ff, 0.6).fillRect(x - 5, 51, 10, 3) })
    // LED wall (lit by drawLights) and the booth on scaffolding.
    g.fillStyle(0x050608).fillRect(108, 60, 112, 50).lineStyle(2, 0x2d3036).strokeRect(108, 60, 112, 50)
    g.fillStyle(0x101114).fillRect(120, 112, 88, 18).lineStyle(1, p.accent, 0.8).strokeRect(120, 112, 88, 18)
    for (let x = 122; x < 208; x += 12) g.lineStyle(1, 0x3a3d44).lineBetween(x, 130, x + 6, 136)
    speaker(g, 76, 72, 26, 48, p.accent); speaker(g, 226, 72, 26, 48, p.accent)
    // Shipping containers stacked behind the drop targets.
    const container = (x: number, y: number, w: number, h: number, c: number) => {
      g.fillStyle(c).fillRect(x, y, w, h).lineStyle(1, 0x000000, 0.5).strokeRect(x, y, w, h)
      for (let k = y + 4; k < y + h - 2; k += 5) g.lineStyle(1, 0x000000, 0.22).lineBetween(x + 2, k, x + w - 2, k)
    }
    container(12, 318, 26, 52, 0x8a2a1e); container(12, 372, 26, 52, 0x1e5a8a); container(12, 426, 22, 10, 0x3c3f45)
    // Hazard stripes along the lower lanes and the apron.
    const hazard = (x: number, y: number, w: number) => { g.fillStyle(0x111111).fillRect(x, y, w, 6); for (let k = 0; k < w; k += 8) g.fillStyle(p.accent3, 0.85).fillTriangle(x + k, y + 6, x + k + 4, y, x + k + 8, y + 6) }
    hazard(96, 548, 40); hazard(196, 548, 40); hazard(110, 590, 110)
    // Pallets and a forklift outline near the pops.
    g.fillStyle(0x6b4a2b).fillRect(262, 330, 22, 14).fillRect(262, 350, 22, 14)
    g.lineStyle(1, 0x3d2a17).strokeRect(262, 330, 22, 14).strokeRect(262, 350, 22, 14)
    // Painted shadow of the raised ramp, so it reads on the 2D view too.
    if (def.layout.ramp) { g.lineStyle(22, 0x000000, 0.22).beginPath(); def.layout.ramp.path.forEach(([x, y], i) => i ? g.lineTo(x + 3, y + 4) : g.moveTo(x + 3, y + 4)); g.strokePath() }
    // Ramp mouth marking.
    g.fillStyle(p.accent, 0.25).fillTriangle(104, 352, 132, 352, 118, 334)
    label(scene, 118, 396, 'RAMPA', '#00e5ff', 7)
    label(scene, 25, 302, 'MUELLE 3', '#f5ff3a', 6)
    label(scene, 273, 322, 'CARGA', '#f5ff3a', 6)
    neon(scene, 164, 480, 'LA NAVE', '#00e5ff', 28, -5)
    label(scene, 164, 505, 'POLÍGONO · HASTA EL AMANECER', '#ff2d55', 6)
    crowd(g, 0x07080a, p.accent, 5)
  } else if (def.id === 'amazonia') {
    // Based on the owner's photos of Amazonia Club (10/12): graffiti murals of magenta and green leaves on dark walls,
    // columns painted in neon blobs, orange spiked balls on black poles, disco balls, parquet floor,
    // green carved relief walls and a DJ booth with an AMAZONIA LED screen between two plants under a light truss.
    const mural = [0xe0218a, 0xff5fb8, 0x1f9d55, 0x37c26b, 0x8a1f6b, 0x14653a]
    for (let i = 0; i < 30; i++) {
      const a = Math.PI + (i / 29) * Math.PI, x = 180 + Math.cos(a) * 156, y = 124 + Math.sin(a) * 100
      leaf(g, x, y, 30 + (i % 3) * 9, 14, a + Math.PI / 2 + ((i % 2) ? 0.6 : -0.5), mural[i % 6], 0.9)
    }
    for (let y = 150; y < 450; y += 24) { leaf(g, 16, y, 26, 12, 0.5 + (y % 5) * 0.2, mural[(y / 24) % 6 | 0], 0.75); leaf(g, 314, y + 12, 26, 12, Math.PI - 0.6, mural[(y / 12) % 6 | 0], 0.75) }
    // Parquet floor on the lower playfield.
    g.fillStyle(0x3a281a).fillRect(12, 300, 306, 300)
    for (let y = 300; y < 600; y += 8) {
      const off = ((y / 8) % 3) * 22
      for (let x = 12 - off; x < 318; x += 66) {
        g.fillStyle([0x412d1d, 0x37261a, 0x3d2a1b][((x + y) / 8) % 3 | 0]).fillRect(Math.max(12, x), y, Math.min(65, 318 - Math.max(12, x)), 7.4)
        g.lineStyle(0.6, 0x24170e, 0.7).lineBetween(Math.max(12, x), y, Math.max(12, x), y + 7.4)
      }
      g.lineStyle(0.6, 0x24170e, 0.6).lineBetween(12, y + 7.7, 318, y + 7.7)
    }
    // Green carved relief in both lanes, with faint faces.
    for (const [x0, w] of [[12, 48], [266, 50]] as const) {
      g.fillStyle(0x6f9a3c).fillRect(x0, 160, w, 145)
      g.lineStyle(2, 0x3f6420, 0.9)
      for (let k = 0; k < 6; k++) { g.beginPath(); for (let t = 0; t <= 12; t++) { const yy = 168 + k * 24 + Math.sin(t * 0.9 + k) * 5, xx = x0 + t * w / 12; if (t) g.lineTo(xx, yy); else g.moveTo(xx, yy) } g.strokePath() }
      g.fillStyle(0x3f6420, 0.8).fillCircle(x0 + w * 0.35, 236, 2.5).fillCircle(x0 + w * 0.65, 236, 2.5).fillRect(x0 + w * 0.35, 246, w * 0.3, 2)
    }
    // Light truss with moving heads (their beams are in drawLights).
    g.lineStyle(2, 0x55555c).lineBetween(70, 40, 290, 40).lineBetween(70, 46, 290, 46)
    for (let x = 70; x < 290; x += 10) g.lineBetween(x, 40, x + 10, 46)
    for (const x of [90, 140, 220, 270]) g.fillStyle(0x16161a).fillRoundedRect(x - 6, 46, 12, 10, 2)
    // DJ booth with the LED screen, between two plants.
    g.fillStyle(0x6f9a3c).fillRoundedRect(114, 96, 100, 22, 3).lineStyle(1, 0x3f6420).strokeRoundedRect(114, 96, 100, 22, 3)
    g.fillStyle(0x1a0820).fillRect(122, 62, 84, 30).lineStyle(2, 0x2c2c33).strokeRect(122, 62, 84, 30)
    for (const x of [104, 224]) { g.fillStyle(0x2a2a30).fillRect(x - 6, 104, 12, 14); for (let k = 0; k < 7; k++) leaf(g, x + Math.cos(-Math.PI / 2 + (k - 3) * 0.35) * 10, 96 + Math.sin(-Math.PI / 2 + (k - 3) * 0.35) * 12, 24, 5, -Math.PI / 2 + (k - 3) * 0.35, k % 2 ? 0x2f8f3a : 0x3fae4a) }
    // Bar with bottles behind the drop targets.
    g.fillStyle(0x1b1b20).fillRect(292, 312, 24, 112).lineStyle(1, 0x44444c).strokeRect(292, 312, 24, 112)
    for (let i = 0; i < 6; i++) { const y = 320 + i * 17; g.fillStyle([0x3fae5a, 0xc98a2c, 0x7ab8d9][i % 3], 0.85).fillRect(302, y, 5, 10).fillRect(303.5, y - 4, 2, 4) }
    // Columns painted in neon blobs around the rubber posts.
    for (const p of def.layout.posts) {
      const blobs = [0xff3fae, 0xb6ff2e, 0xff7a1a, 0x3d8bff, 0xffe14a]
      for (let k = 0; k < 9; k++) { const a = k * 2.4, rr = 5 + (k % 3) * 2; g.fillStyle(blobs[k % 5]).fillCircle(p.x + Math.cos(a) * 6, p.y + Math.sin(a) * 6, rr) }
      g.lineStyle(1, 0x000000, 0.35).strokeCircle(p.x, p.y, 13)
    }
    // Disco balls.
    for (const [x, y] of [[92, 330], [238, 300]] as const) {
      g.fillStyle(0xb9b4c4).fillCircle(x, y, 7); g.lineStyle(1, 0x6d6878, 0.9)
      for (let i = -1; i <= 1; i++) { g.lineBetween(x - 7, y + i * 3.5, x + 7, y + i * 3.5); g.lineBetween(x + i * 3.5, y - 7, x + i * 3.5, y + 7) }
    }
    // Carved face around the kick-out hole: the jaguar of the relief walls.
    const sx = def.layout.saucer?.x ?? 40, sy = def.layout.saucer?.y ?? 380
    g.fillStyle(0x6f9a3c).fillEllipse(sx, sy - 6, 42, 50).lineStyle(2, 0x3f6420).strokeEllipse(sx, sy - 6, 42, 50)
    g.lineStyle(2, 0x3f6420, 0.9).beginPath().arc(sx, sy - 18, 14, Math.PI * 1.15, Math.PI * 1.85).strokePath()
    g.fillStyle(0x0b0f08).fillCircle(sx, sy, 11)
    label(scene, 34, 150, 'MURAL', '#ff3fae')
    label(scene, 291, 150, 'RELIEVE', '#b6ff2e')
    label(scene, sx, sy + 26, 'JAGUAR', '#ff7a1a', 7)
    label(scene, 164, 77, 'AMAZONIA', '#ff5fb8', 12)
    neon(scene, 160, 440, 'AMAZONIA', '#ff3fae', 24, -4)
    label(scene, 160, 462, 'CLUB · ALCALÁ', '#b6ff2e', 7)
    crowd(g, 0x050407, p.accent, 5)
  } else {
    // TWO HANDS JOKANO: the original prototype look.
    g.lineStyle(2, 0x2a2a30)
    for (let y = 140; y < 640; y += 40) g.lineBetween(70, y, 256, y)
    label(scene, 34, 196, 'LOOP', '#2fd3e0')
    label(scene, 291, 196, 'RAMPA', '#d9ff6b')
    scene.add.text(164, 420, 'TWO HANDS\nJOKANO', { fontFamily: 'Impact, Arial Black, Arial', fontSize: '22px', color: '#26262c', align: 'center' }).setOrigin(0.5).setResolution(3)
  }
  // Letter captions above their targets.
  def.layout.letters.xs.forEach((x, i) => label(scene, x, def.layout.letters.y - 16, def.text.letters[i], '#f3f0e8', 14))
}

/** Pop bumper in the table's style: club light or stone totem. */
export function drawPop(g: G, def: TableDef, x: number, y: number, r: number, lit: boolean, beat: number) {
  const p = def.palette
  if (def.id === 'amazonia') {
    // Orange spiked ball on a black pole, as in the club.
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * TAU + (lit ? 0.15 : 0), c = Math.cos(a), sn = Math.sin(a)
      g.fillStyle(0x3a3a40).fillTriangle(x + c * r * 1.55, y + sn * r * 1.55, x + Math.cos(a - 0.28) * r * 0.85, y + Math.sin(a - 0.28) * r * 0.85, x + Math.cos(a + 0.28) * r * 0.85, y + Math.sin(a + 0.28) * r * 0.85)
    }
    g.fillStyle(lit ? 0xffe14a : p.accent2).fillCircle(x, y, r)
    g.fillStyle(0xffffff, 0.35 + beat * 0.2).fillCircle(x - r * 0.35, y - r * 0.35, r * 0.3)
    g.fillStyle(0x101012).fillCircle(x, y, r * 0.22)
  } else {
    g.fillStyle(lit ? 0xffffff : p.accent, 1).fillCircle(x, y, r)
    g.fillStyle(def.id === 'antro' ? p.accent2 : 0x101011, 1).fillCircle(x, y, r * 0.62)
    g.fillStyle(lit ? p.accent3 : 0x101011).fillCircle(x, y, r * 0.38)
    g.lineStyle(2, 0xffffff, 0.25 + beat * 0.3).strokeCircle(x, y, r)
  }
}

export function drawLights(g: G, def: TableDef, now: number, view: TableView, reduced: boolean) {
  const p = def.palette, bpm = def.bpm
  const phase = (now / 60000 * bpm) % 1, beat = Math.pow(1 - phase, 3)
  g.clear()
  if (def.id === 'antro') {
    // Lasers from the booth.
    if (!reduced) {
      const sweep = Math.sin(now / 900) * 0.6
      for (let i = 0; i < 5; i++) {
        const a = Math.PI / 2 + sweep + (i - 2) * 0.22
        g.lineStyle(view.mode ? 2 : 1, i % 2 ? p.accent : p.accent2, view.mode ? 0.4 : 0.1).lineBetween(164, 100, 164 + Math.cos(a) * 420, 100 + Math.sin(a) * 420)
      }
      // Disco ball sparkles.
      for (let i = 0; i < 6; i++) { const t = now / 400 + i * 1.7, x = 164 + Math.cos(t) * 10, y = 198 + Math.sin(t * 1.3) * 10; g.fillStyle(0xffffff, 0.5 + 0.5 * Math.sin(t * 3)).fillCircle(x, y, 1.6) }
    }
    // Dance floor follows the beat.
    const step = Math.floor(now / 60000 * bpm)
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      // Every tile glows a little (so it reads as a lit dance floor); a wave of brighter tiles runs on the beat.
      const on = ((r * 7 + c * 3 + step) % 5) === 0 || (view.mode && (r + c + step) % 2 === 0)
      const col = [p.accent, p.accent2, p.accent3][(r + c + step) % 3]
      g.fillStyle(col, on ? 0.45 + beat * 0.3 : 0.12 + 0.06 * Math.sin((c - r + step) * 1.3)).fillRect(111 + c * 18, 378 + r * 18, 16, 16)
    }
  } else if (def.id === 'nave') {
    // LED wall: a pixel equaliser that follows the beat; strobes flash on the beat in the mode.
    const step = Math.floor(now / 60000 * bpm * 2)
    for (let c = 0; c < 14; c++) {
      const lvl = Math.floor(2 + 4 * Math.abs(Math.sin(c * 0.9 + step * 0.7)) * (0.5 + beat * 0.5))
      for (let r = 0; r < lvl; r++) g.fillStyle(r > 4 ? p.accent2 : r > 2 ? p.accent3 : p.accent, 0.55).fillRect(110 + c * 8, 104 - r * 7, 6, 5)
    }
    if (!reduced) {
      ;[84, 132, 196, 244].forEach((x, i) => {
        const a = Math.PI / 2 + Math.sin(now / (800 + i * 170) + i * 2) * 0.55
        g.fillStyle(i % 2 ? p.accent : 0xdfe7ff, view.mode ? 0.14 : 0.06).fillTriangle(x, 56, x + Math.cos(a - 0.06) * 400, 56 + Math.sin(a - 0.06) * 400, x + Math.cos(a + 0.06) * 400, 56 + Math.sin(a + 0.06) * 400)
      })
      if (view.mode && beat > 0.8) g.fillStyle(0xffffff, 0.1).fillRect(10, 0, 340, 640)
    }
    // Ramp mouth chaser.
    for (let k = 0; k < 3; k++) { const on = (Math.floor(now / 160) % 3) === k; g.fillStyle(p.accent, on ? 0.7 : 0.15).fillTriangle(110 + k * 0, 374 - k * 10 + 10, 126, 374 - k * 10 + 10, 118, 366 - k * 10 + 10) }
  } else if (def.id === 'amazonia') {
    // Moving-head beams from the truss.
    if (!reduced) {
      const colors = [p.accent, p.accent3, 0x3d8bff, p.accent2]
      ;[90, 140, 220, 270].forEach((x, i) => {
        const a = Math.PI / 2 + Math.sin(now / (700 + i * 130) + i) * 0.7
        g.fillStyle(colors[(i + Math.floor(now / 4000)) % 4], view.mode ? 0.16 : 0.08)
        g.fillTriangle(x, 56, x + Math.cos(a - 0.08) * 380, 56 + Math.sin(a - 0.08) * 380, x + Math.cos(a + 0.08) * 380, 56 + Math.sin(a + 0.08) * 380)
      })
      for (const [x, y] of [[92, 330], [238, 300]] as const) for (let i = 0; i < 3; i++) { const t = now / 380 + i * 2 + x; g.fillStyle(0xffffff, 0.4 + 0.5 * Math.sin(t * 3)).fillCircle(x + Math.cos(t) * 5, y + Math.sin(t * 1.3) * 5, 1.3) }
    }
    // LED screen pulses on the beat.
    g.fillStyle(p.accent, 0.15 + beat * 0.25).fillRect(123, 63, 82, 28)
    // Jaguar eyes blink.
    const sx = def.layout.saucer?.x ?? 40, sy = def.layout.saucer?.y ?? 380, blink = (now % 4200) < 160
    if (!blink) g.fillStyle(p.accent2, 0.9).fillEllipse(sx - 6, sy - 16, 6, 3).fillEllipse(sx + 6, sy - 16, 6, 3)
    if (view.mode && !reduced && beat > 0.85) g.fillStyle(0xffffff, 0.08).fillRect(10, 0, 340, 640)
  }
  // Inserts: letters, drops, jackpots, multiplier.
  def.layout.letters.xs.forEach((x, i) => g.fillStyle(view.letters[i] ? p.accent3 : p.rail, view.letters[i] ? 0.55 + beat * 0.3 : 0.3).fillCircle(x, def.layout.letters.y + 18, 4))
  const d = def.layout.drops
  view.drops.forEach((down, i) => { if (down) g.fillStyle(p.accent3, 0.45).fillCircle(d.x + i * d.dx + (d.dx ? 0 : 14) * (d.x > 180 ? -1 : 1), d.y + i * d.dy, 3) })
  // Mini jackpot arrow at the ramp (the right lane, or the raised ramp's mouth); Super at the loop.
  const SL = sideLanes(def.layout), mini = SL.right ? { x: SL.right.cx, y: SL.right.top + 82 } : def.layout.ramp ? { x: def.layout.ramp.path[0][0], y: def.layout.ramp.path[0][1] + 22 } : null
  if (mini) g.fillStyle(view.miniLit ? p.accent : p.rail, view.miniLit ? 0.5 + beat * 0.5 : 0.25).fillTriangle(mini.x, mini.y, mini.x - 8, mini.y + 14, mini.x + 8, mini.y + 14)
  if (SL.left) { const x = SL.left.cx, y = SL.left.top + 82; g.fillStyle(view.superLit ? p.accent2 : p.rail, view.superLit ? 0.5 + beat * 0.5 : 0.25).fillTriangle(x, y, x - 8, y + 14, x + 8, y + 14) }
  for (let i = 0; i < 4; i++) g.fillStyle(view.multiplier >= i + 2 ? p.accent3 : p.rail, view.multiplier >= i + 2 ? 0.8 : 0.3).fillCircle(146 + i * 12, 536, 3.2)
  return beat
}
