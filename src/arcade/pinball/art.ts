import Phaser from 'phaser'
import type { TableDef } from './tables'

/**
 * Painted playfields, drawn with vector graphics so they stay sharp on phones and weigh nothing to download.
 * Static art is drawn once; `drawLights` runs every frame on an additive layer (lasers, beat, waterfall, eyes).
 */
export type TableView = { letters: boolean[]; drops: boolean[]; mode: boolean; superLit: boolean; miniLit: boolean; multiplier: number }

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
  } else if (def.id === 'amazonia') {
    // Jungle canopy around the arch and the walls.
    const greens = [0x0f3b2a, 0x14513a, 0x1b6a4b, 0x0c2e21]
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + (i / 25) * Math.PI, x = 180 + Math.cos(a) * 160, y = 124 + Math.sin(a) * 104
      leaf(g, x, y, 34 + (i % 3) * 8, 13, a + Math.PI / 2 + ((i % 2) ? 0.5 : -0.4), greens[i % 4])
    }
    for (let y = 150; y < 560; y += 26) { leaf(g, 14, y, 30, 11, 0.4 + (y % 3) * 0.2, greens[(y / 26) % 4 | 0], 0.85); leaf(g, 316, y + 13, 28, 10, Math.PI - 0.5, greens[(y / 13) % 4 | 0], 0.85) }
    // Lianas.
    g.lineStyle(2, 0x2b5d2a, 0.9)
    for (const [x0, x1, sag] of [[70, 150, 60], [190, 290, 70], [110, 240, 110]] as const) {
      g.beginPath(); for (let i = 0; i <= 20; i++) { const t = i / 20, x = x0 + (x1 - x0) * t, y = 70 + Math.sin(t * Math.PI) * sag; if (i) g.lineTo(x, y); else g.moveTo(x, y) } g.strokePath()
      for (let i = 2; i < 20; i += 4) { const t = i / 20; leaf(g, x0 + (x1 - x0) * t, 72 + Math.sin(t * Math.PI) * sag, 10, 5, t * 3, 0x3d8b45) }
    }
    // Waterfall channel on the ramp lane.
    g.fillStyle(0x0b2d3a).fillRect(268, 130, 46, 170)
    g.fillStyle(0x1d4e5c).fillEllipse(291, 302, 54, 14)
    // Stone temple steps behind the letters.
    for (let i = 0; i < 4; i++) g.fillStyle(0x1f2a24 + i * 0x020202).fillRect(96 + i * 8, 120 + i * 9, 136 - i * 16, 9)
    // Jaguar cave around the saucer.
    const sx = def.layout.saucer?.x ?? 40, sy = def.layout.saucer?.y ?? 380
    g.fillStyle(0x03070a).fillEllipse(sx, sy - 6, 40, 46).lineStyle(2, 0x3a4a3e).strokeEllipse(sx, sy - 6, 40, 46)
    g.fillStyle(0x120d06).fillCircle(sx, sy, 11)
    // Dance floor shaped like a river.
    g.fillStyle(0x0d2a30, 0.9)
    g.beginPath(); g.moveTo(96, 470); for (let i = 0; i <= 10; i++) g.lineTo(96 + i * 14, 470 - Math.sin(i * 0.8) * 8); for (let i = 10; i >= 0; i--) g.lineTo(96 + i * 14, 500 - Math.sin(i * 0.8 + 1) * 6); g.closePath(); g.fillPath()
    label(scene, 34, 196, 'LIANA', '#3dffb0')
    label(scene, 291, 196, 'CASCADA', '#2fd3e0')
    label(scene, sx, sy + 26, 'JAGUAR', '#ff9d2e', 7)
    neon(scene, 160, 440, 'AMAZONIA', '#3dffb0', 24, -4)
    label(scene, 160, 462, 'CLUB · ALCALÁ', '#ff9d2e', 7)
    crowd(g, 0x030806, p.accent, 5)
    for (let i = 0; i < 8; i++) leaf(g, 20 + i * 42, 632, 30, 12, -0.6 + (i % 2) * 1.2, greens[i % 4])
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
    g.fillStyle(lit ? 0xfff2c4 : 0x5c5a46).fillRoundedRect(x - r, y - r, r * 2, r * 2, 5)
    g.lineStyle(2, lit ? p.accent2 : p.accent, 0.9).strokeRoundedRect(x - r, y - r, r * 2, r * 2, 5)
    g.fillStyle(0x1a1a12).fillRect(x - r * 0.6, y - r * 0.35, r * 0.45, r * 0.3).fillRect(x + r * 0.15, y - r * 0.35, r * 0.45, r * 0.3).fillRect(x - r * 0.45, y + r * 0.3, r * 0.9, r * 0.22)
    if (lit || beat > 0.7) g.fillStyle(p.accent2, 0.9).fillRect(x - r * 0.5, y - r * 0.3, r * 0.25, r * 0.15).fillRect(x + r * 0.25, y - r * 0.3, r * 0.25, r * 0.15)
  } else {
    g.fillStyle(lit ? 0xffffff : p.accent, 1).fillCircle(x, y, r)
    g.fillStyle(def.id === 'antro' ? p.accent2 : 0x101011, 1).fillCircle(x, y, r * 0.62)
    g.fillStyle(lit ? p.accent3 : 0x101011).fillCircle(x, y, r * 0.38)
    g.lineStyle(2, 0xffffff, 0.25 + beat * 0.3).strokeCircle(x, y, r)
  }
}

export function drawLights(g: G, def: TableDef, now: number, view: TableView, reduced: boolean) {
  const p = def.palette, bpm = def.id === 'amazonia' ? 132 : 126
  const phase = (now / 60000 * bpm) % 1, beat = Math.pow(1 - phase, 3)
  g.clear()
  if (def.id === 'antro') {
    // Lasers from the booth.
    if (!reduced) {
      const sweep = Math.sin(now / 900) * 0.6
      for (let i = 0; i < 5; i++) {
        const a = Math.PI / 2 + sweep + (i - 2) * 0.22
        g.lineStyle(view.mode ? 2 : 1, i % 2 ? p.accent : p.accent2, view.mode ? 0.5 : 0.22).lineBetween(164, 100, 164 + Math.cos(a) * 420, 100 + Math.sin(a) * 420)
      }
      // Disco ball sparkles.
      for (let i = 0; i < 6; i++) { const t = now / 400 + i * 1.7, x = 164 + Math.cos(t) * 10, y = 198 + Math.sin(t * 1.3) * 10; g.fillStyle(0xffffff, 0.5 + 0.5 * Math.sin(t * 3)).fillCircle(x, y, 1.6) }
    }
    // Dance floor follows the beat.
    const step = Math.floor(now / 60000 * bpm)
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const on = ((r * 7 + c * 3 + step) % 5) === 0 || (view.mode && (r + c + step) % 2 === 0)
      if (on) g.fillStyle([p.accent, p.accent2, p.accent3][(r + c + step) % 3], 0.35 + beat * 0.3).fillRect(111 + c * 18, 378 + r * 18, 16, 16)
    }
  } else if (def.id === 'amazonia') {
    // Waterfall stripes.
    const speed = reduced ? 0 : now / 12
    for (let i = 0; i < 7; i++) { const x = 272 + i * 6.3; for (let k = 0; k < 4; k++) { const y = 130 + ((speed * (1 + (i % 3) * 0.2) + k * 46 + i * 13) % 170); g.fillStyle(p.accent3, 0.35).fillRect(x, y, 2, 16) } }
    // Fireflies.
    if (!reduced) for (let i = 0; i < 14; i++) { const t = now / 2400 + i * 2.1, x = 60 + ((i * 53) % 220) + Math.sin(t * 1.7) * 14, y = 160 + ((i * 97) % 300) + Math.cos(t) * 12; g.fillStyle(0xd9ff6b, 0.3 + 0.4 * Math.max(0, Math.sin(t * 4))).fillCircle(x, y, 1.5) }
    // Jaguar eyes blink.
    const sx = def.layout.saucer?.x ?? 40, sy = def.layout.saucer?.y ?? 380, blink = (now % 4200) < 160
    if (!blink) g.fillStyle(p.accent2, 0.9).fillEllipse(sx - 6, sy - 16, 6, 3).fillEllipse(sx + 6, sy - 16, 6, 3)
    if (view.mode && !reduced && beat > 0.85) g.fillStyle(0xffffff, 0.08).fillRect(10, 0, 340, 640)
  }
  // Inserts: letters, drops, jackpots, multiplier.
  def.layout.letters.xs.forEach((x, i) => g.fillStyle(view.letters[i] ? p.accent3 : p.rail, view.letters[i] ? 0.55 + beat * 0.3 : 0.3).fillCircle(x, def.layout.letters.y + 18, 4))
  const d = def.layout.drops
  view.drops.forEach((down, i) => { if (down) g.fillStyle(p.accent3, 0.45).fillCircle(d.x + i * d.dx + (d.dx ? 0 : 14) * (d.x > 180 ? -1 : 1), d.y + i * d.dy, 3) })
  g.fillStyle(view.miniLit ? p.accent : p.rail, view.miniLit ? 0.5 + beat * 0.5 : 0.25).fillTriangle(291, 252, 283, 266, 299, 266)
  g.fillStyle(view.superLit ? p.accent2 : p.rail, view.superLit ? 0.5 + beat * 0.5 : 0.25).fillTriangle(34, 252, 26, 266, 42, 266)
  for (let i = 0; i < 4; i++) g.fillStyle(view.multiplier >= i + 2 ? p.accent3 : p.rail, view.multiplier >= i + 2 ? 0.8 : 0.3).fillCircle(146 + i * 12, 536, 3.2)
  return beat
}
