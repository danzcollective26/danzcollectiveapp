import Phaser from 'phaser'
import { LED, ledBolt } from './paint'
import { dropSpots, inFront, rampsOf, sideLanes, type TableDef } from './tables'

/**
 * Painted playfields, drawn with vector graphics so they stay sharp on phones and weigh nothing to download.
 * Static art is drawn once; `drawLights` runs every frame on an additive layer (lasers, beat, waterfall, eyes).
 */
export type TableView = { letters: boolean[]; drops: boolean[]; mode: boolean; superLit: boolean; miniLit: boolean; multiplier: number; extraBalls: number; level: number; topLanes?: boolean[]; boss?: number; bossMax?: number }

type G = Phaser.GameObjects.Graphics
const TAU = Math.PI * 2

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
  const E = def.layout.extra ?? 0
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
  } else if (def.id === 'shango') {
    // LED blinders pop on the beat; moving heads sweep orange beams; the deck screens flicker teal.
    for (const [x, y] of [[40, 54 - E], [298, 54 - E]] as const) {
      const on = beat > 0.7 || (view.mode && Math.floor(now / 90) % 2 === 0)
      g.fillStyle(0xffd9a0, on ? 0.55 : 0.08).fillRect(x, y, 22, 22)
    }
    if (!reduced) {
      ;[70, 120, 240, 290].forEach((x, i) => {
        const a = Math.PI / 2 + Math.sin(now / (900 + i * 150) + i * 1.7) * 0.6
        g.fillStyle(i % 2 ? p.accent : 0xffb070, view.mode ? 0.16 : 0.07).fillTriangle(x, 44 - E, x + Math.cos(a - 0.07) * 420, 44 - E + Math.sin(a - 0.07) * 420, x + Math.cos(a + 0.07) * 420, 44 - E + Math.sin(a + 0.07) * 420)
      })
      if (view.mode && beat > 0.85) g.fillStyle(0xfff0d0, 0.12).fillRect(10, -E, 340, 640 + E)
    }
    g.fillStyle(p.accent2, 0.15 + beat * 0.3).fillRect(146, 66 - E, 36, 9)
    // LED wall: the bolt pumps on the beat and a scan of brighter rows runs down it; the whole wall fires in the mode.
    const row = Math.floor(now / 70) % (LED.rows + 6)
    for (let r = 0; r < LED.rows; r++) for (let k = 0; k < LED.cols; k++) {
      const bolt = ledBolt(k, r), a = bolt ? 0.2 + beat * 0.35 + (Math.abs(r - row) < 2 ? 0.35 : 0) : view.mode ? ((k + r + Math.floor(now / 90)) % 3 ? 0.1 : 0.55) : 0
      if (a) g.fillStyle(bolt ? 0xffe6a8 : p.accent, a).fillRect(LED.x + k * LED.step, LED.y + r * LED.step, 6, 6)
    }
    // RAYO chaser at the ramp mouth.
    for (const R of rampsOf(def.layout)) for (let k = 0; k < 3; k++) { const on = (Math.floor(now / 140) % 3) === k, [mx, my] = R.path[0]; g.fillStyle(p.accent3, on ? 0.6 : 0.08).fillCircle(mx, my + 52 - k * 13, 5) }
  } else if (def.id === 'amazonia') {
    // Moving-head beams from the truss.
    if (!reduced) {
      const colors = [p.accent, p.accent3, 0x3d8bff, p.accent2]
      ;[90, 140, 220, 270].forEach((x, i) => {
        const a = Math.PI / 2 + Math.sin(now / (700 + i * 130) + i) * 0.7
        g.fillStyle(colors[(i + Math.floor(now / 4000)) % 4], view.mode ? 0.16 : 0.08)
        g.fillTriangle(x, 56 - E, x + Math.cos(a - 0.08) * 380, 56 - E + Math.sin(a - 0.08) * 380, x + Math.cos(a + 0.08) * 380, 56 - E + Math.sin(a + 0.08) * 380)
      })
      for (const [x, y] of [[92, 330], [238, 300]] as const) for (let i = 0; i < 3; i++) { const t = now / 380 + i * 2 + x; g.fillStyle(0xffffff, 0.4 + 0.5 * Math.sin(t * 3)).fillCircle(x + Math.cos(t) * 5, y + Math.sin(t * 1.3) * 5, 1.3) }
    }
    // LED screen pulses on the beat.
    g.fillStyle(p.accent, 0.15 + beat * 0.25).fillRect(123, 63 - E, 82, 28)
    // Jaguar eyes blink.
    const sx = def.layout.saucer?.x ?? 40, sy = def.layout.saucer?.y ?? 380, blink = (now % 4200) < 160
    if (!blink) g.fillStyle(p.accent2, 0.9).fillEllipse(sx - 6, sy - 16, 6, 3).fillEllipse(sx + 6, sy - 16, 6, 3)
    if (view.mode && !reduced && beat > 0.85) g.fillStyle(0xffffff, 0.08).fillRect(10, -E, 340, 640 + E)
  }
  // Inserts: letters, drops, jackpots, multiplier.
  def.layout.letters.at.forEach((t, i) => { const q = inFront(t, 18); g.fillStyle(view.letters[i] ? p.accent3 : p.rail, view.letters[i] ? 0.55 + beat * 0.3 : 0.3).fillCircle(q.x, q.y, 4) })
  const spots = dropSpots(def.layout)
  view.drops.forEach((down, i) => { if (down) { const q = inFront(spots[i], 14); g.fillStyle(p.accent3, 0.45).fillCircle(q.x, q.y, 3) } })
  // Mini jackpot arrow at the ramp (the right lane, or the raised ramp's mouth); Super at the loop.
  const SL = sideLanes(def.layout), mini = SL.right ? { x: SL.right.cx, y: SL.right.top + 82 } : def.layout.ramp ? { x: def.layout.ramp.path[0][0], y: def.layout.ramp.path[0][1] + 22 } : null
  if (mini) g.fillStyle(view.miniLit ? p.accent : p.rail, view.miniLit ? 0.5 + beat * 0.5 : 0.25).fillTriangle(mini.x, mini.y, mini.x - 8, mini.y + 14, mini.x + 8, mini.y + 14)
  if (SL.left) { const x = SL.left.cx, y = SL.left.top + 82; g.fillStyle(view.superLit ? p.accent2 : p.rail, view.superLit ? 0.5 + beat * 0.5 : 0.25).fillTriangle(x, y, x - 8, y + 14, x + 8, y + 14) }
  for (let i = 0; i < 4; i++) g.fillStyle(view.multiplier >= i + 2 ? p.accent3 : p.rail, view.multiplier >= i + 2 ? 0.8 : 0.3).fillCircle(146 + i * 12, 536, 3.2)
  return beat
}
