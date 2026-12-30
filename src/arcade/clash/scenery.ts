/**
 * TEKNO K.O. — painted scenery. Every layer is drawn once with Canvas 2D when the fight loads
 * (no downloads) and then only moved, so depth, haze and light cost one textured quad each.
 * World units match the engine: 1 px of stage, y up from the fighters' floor line.
 */
export type ClashStageName = 'pista' | 'estudio' | 'puerta'
export interface Layer {
  key: string
  /** 1 moves with the fighters, 0 stays with the camera. */
  depth: number
  /** World rectangle the canvas covers; `bottom` is height over the floor line. */
  left: number; bottom: number; width: number; height: number
  /** Canvas pixels per world unit. */
  scale: number
  paint(c: CanvasRenderingContext2D): void
}
type Ctx = CanvasRenderingContext2D
/** Where the floor meets the back of the room. */
export const HORIZON = 74

/** Fixed sequence: scenery is the same every time without touching Math.random. */
function sequence(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 } }
const fill = (c: Ctx, color: string | CanvasGradient, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h) }
const vertical = (c: Ctx, y0: number, y1: number, ...stops: [number, string][]) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g }
const glow = (c: Ctx, x: number, y: number, r: number, color: string, alpha = 1) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'transparent')
  c.save(); c.globalAlpha = alpha; c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore()
}
/** Tube lettering: wide soft halo, coloured tube and a white core. */
const neon = (c: Ctx, text: string, x: number, y: number, size: number, color: string) => {
  c.save(); c.font = `${size}px "Clash Anton", Impact, 'Arial Black', Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
  c.shadowColor = color; c.shadowBlur = size * 0.5; c.strokeStyle = color; c.lineWidth = size * 0.09; c.strokeText(text, x, y)
  c.shadowBlur = size * 0.14; c.strokeStyle = '#fff6ea'; c.lineWidth = size * 0.03; c.strokeText(text, x, y); c.restore()
}

/** A person of the crowd seen from behind: head, shoulders and, sometimes, arms up. */
export function paintDancer(c: Ctx, w: number, h: number, arms: 0 | 1 | 2, rim: string) {
  const x = w / 2, head = h * 0.42
  c.lineCap = 'round'; c.lineJoin = 'round'
  const body = () => {
    c.beginPath(); c.ellipse(x, head, w * 0.13, w * 0.16, 0, 0, 7); c.fill()
    c.beginPath(); c.moveTo(x - w * 0.31, h); c.quadraticCurveTo(x - w * 0.33, head + w * 0.27, x - w * 0.09, head + w * 0.19)
    c.lineTo(x + w * 0.09, head + w * 0.19); c.quadraticCurveTo(x + w * 0.33, head + w * 0.27, x + w * 0.31, h); c.fill()
    c.lineWidth = w * 0.105
    if (arms > 0) { c.beginPath(); c.moveTo(x + w * 0.24, head + w * 0.36); c.lineTo(x + w * 0.35, head); c.lineTo(x + w * 0.24, head - w * 0.42); c.stroke() }
    if (arms > 1) { c.beginPath(); c.moveTo(x - w * 0.24, head + w * 0.36); c.lineTo(x - w * 0.36, head + w * 0.02); c.lineTo(x - w * 0.29, head - w * 0.36); c.stroke() }
  }
  c.fillStyle = rim; c.strokeStyle = rim; body()
  c.save(); c.translate(0, 3); c.fillStyle = '#0b0812'; c.strokeStyle = '#0b0812'; body(); c.restore()
}

const club: Layer[] = [
  {
    key: 'far', depth: 0.3, left: -250, bottom: 40, width: 1900, height: 620, scale: 0.7,
    paint(c) {
      fill(c, vertical(c, 0, 620, [0, '#07060d'], [0.55, '#1b1030'], [1, '#3b1440']), 0, 0, 1900, 620)
      // Industrial hall: columns and roof trusses fading into the haze.
      for (let i = 0; i < 12; i++) { const x = i * 170 + 10; fill(c, vertical(c, 0, 620, [0, '#0c0a15'], [1, '#2a1638']), x, 0, 44, 620); fill(c, 'rgba(255,120,190,.07)', x + 40, 0, 4, 620) }
      c.strokeStyle = '#150f22'; c.lineWidth = 9
      for (let i = 0; i < 24; i++) { c.beginPath(); c.moveTo(i * 85, 60); c.lineTo(i * 85 + 42, 130); c.lineTo(i * 85 + 85, 60); c.stroke() }
      fill(c, '#150f22', 0, 52, 1900, 12); fill(c, '#150f22', 0, 126, 1900, 10)
      // LED wall behind the booth.
      const sx = 560, sy = 196, sw = 780, sh = 270
      fill(c, '#05040a', sx - 14, sy - 14, sw + 28, sh + 28)
      const g = c.createLinearGradient(sx, sy, sx + sw, sy + sh); g.addColorStop(0, '#1d0b38'); g.addColorStop(0.5, '#561039'); g.addColorStop(1, '#0d2747')
      fill(c, g, sx, sy, sw, sh)
      c.save(); c.beginPath(); c.rect(sx, sy, sw, sh); c.clip()
      for (let r = 40; r < 620; r += 36) { c.strokeStyle = `rgba(255,190,120,${0.2 - r / 4200})`; c.lineWidth = 9; c.beginPath(); c.arc(sx + sw / 2, sy + sh * 0.6, r, 0, 7); c.stroke() }
      neon(c, 'DANZ', sx + sw / 2, sy + sh * 0.44, 190, '#ff4f8f')
      c.fillStyle = 'rgba(5,4,10,.3)'; for (let y = sy; y < sy + sh; y += 6) c.fillRect(sx, y, sw, 2); for (let x = sx; x < sx + sw; x += 6) c.fillRect(x, sy, 1.5, sh)
      // The wall stays behind the fighters: it is a light source, not the subject.
      fill(c, 'rgba(9,5,18,.42)', sx, sy, sw, sh)
      c.restore()
      glow(c, sx + sw / 2, sy + sh, 620, '#ff3d7f', 0.3); glow(c, 200, 470, 380, '#2f7bff', 0.25); glow(c, 1700, 470, 380, '#2f7bff', 0.25)
      fill(c, vertical(c, 380, 620, [0, 'rgba(255,120,150,0)'], [1, 'rgba(255,120,150,.2)']), 0, 380, 1900, 240)
    },
  },
  {
    key: 'mid', depth: 0.55, left: -150, bottom: 60, width: 1700, height: 560, scale: 1,
    paint(c) {
      // Rig with moving heads.
      const rig = (y: number) => { fill(c, vertical(c, y, y + 40, [0, '#6b6180'], [0.2, '#2c2638'], [1, '#17131f']), 0, y, 1700, 7); fill(c, '#241f30', 0, y + 32, 1700, 6); c.strokeStyle = '#322b41'; c.lineWidth = 4; for (let x = 0; x < 1700; x += 38) { c.beginPath(); c.moveTo(x, y + 6); c.lineTo(x + 19, y + 34); c.lineTo(x + 38, y + 6); c.stroke() } }
      rig(18)
      for (let i = 0; i < 8; i++) { const x = 130 + i * 205; fill(c, '#0c0a12', x - 15, 54, 30, 16); c.fillStyle = '#0c0a12'; c.beginPath(); c.ellipse(x, 84, 16, 21, 0, 0, 7); c.fill(); c.fillStyle = '#ffe9c4'; c.beginPath(); c.ellipse(x, 98, 11, 6, 0, 0, 7); c.fill(); glow(c, x, 98, 46, '#ffb469', 0.75) }
      // Flown line arrays and sub stacks.
      for (const x of [250, 1330]) {
        for (let k = 0; k < 6; k++) { const y = 82 + k * 31, o = (x < 800 ? 1 : -1) * k * k * 0.9; fill(c, vertical(c, y, y + 29, [0, '#3a3348'], [0.12, '#14111b'], [1, '#0a080e']), x + o, y, 120, 28); c.fillStyle = '#26202f'; for (let d = 0; d < 9; d++) c.fillRect(x + o + 8 + d * 12, y + 7, 7, 15) }
        for (let k = 0; k < 2; k++) for (let q = 0; q < 2; q++) {
          const bx = x - 34 + q * 96, y = 368 + k * 96
          fill(c, vertical(c, y, y + 94, [0, '#453c55'], [0.04, '#1b1723'], [1, '#0b0910']), bx, y, 93, 93)
          const g = c.createRadialGradient(bx + 40, y + 40, 4, bx + 46, y + 46, 40); g.addColorStop(0, '#5a5168'); g.addColorStop(0.3, '#1c1824'); g.addColorStop(0.85, '#2d2738'); g.addColorStop(1, '#08070b')
          c.fillStyle = g; c.beginPath(); c.arc(bx + 46, y + 47, 39, 0, 7); c.fill()
        }
      }
      // Booth, decks and the DJ of the night.
      const bx = 620, by = 372
      c.fillStyle = '#0a0810'
      c.beginPath(); c.ellipse(850, 262, 24, 29, 0, 0, 7); c.fill()
      c.beginPath(); c.moveTo(786, 376); c.quadraticCurveTo(792, 300, 838, 294); c.lineTo(862, 294); c.quadraticCurveTo(908, 300, 914, 376); c.fill()
      c.strokeStyle = '#0a0810'; c.lineCap = 'round'; c.lineWidth = 21; c.beginPath(); c.moveTo(902, 322); c.lineTo(942, 296); c.lineTo(936, 238); c.stroke()
      c.beginPath(); c.moveTo(800, 324); c.lineTo(768, 362); c.stroke()
      c.strokeStyle = '#ffcf8f'; c.lineWidth = 5; c.beginPath(); c.arc(850, 258, 29, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); fill(c, '#ffcf8f', 818, 254, 9, 20); fill(c, '#ffcf8f', 873, 254, 9, 20)
      fill(c, '#1f1a28', bx + 26, by - 20, 408, 26)
      for (const x of [bx + 100, bx + 360]) { c.fillStyle = '#07060a'; c.beginPath(); c.ellipse(x, by - 20, 58, 12, 0, 0, 7); c.fill(); c.strokeStyle = '#8f86a3'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#ff9b3d'; c.beginPath(); c.ellipse(x, by - 21, 15, 4, 0, 0, 7); c.fill() }
      c.fillStyle = '#5fe0ff'; for (let i = 0; i < 7; i++) c.fillRect(bx + 196 + i * 10, by - 26, 6, 8)
      fill(c, vertical(c, by, 560, [0, '#3a3047'], [0.05, '#17131f'], [1, '#0a080e']), bx, by, 460, 188)
      for (let i = 0; i < 9; i++) fill(c, vertical(c, by + 14, by + 110, [0, '#ffb35c'], [1, '#ff2f6d']), bx + 22 + i * 47, by + 18, 38, 5)
      glow(c, bx + 230, by + 22, 270, '#ff7a4a', 0.4)
    },
  },
  {
    key: 'floor', depth: 1, left: -700, bottom: -110, width: 2800, height: 110 + HORIZON, scale: 0.75,
    paint(c) {
      const H = 110 + HORIZON
      fill(c, vertical(c, 0, H, [0, '#4c2346'], [0.16, '#2d1a35'], [0.6, '#1a1222'], [1, '#0b0810']), 0, 0, 2800, H)
      // Dance-floor tiles drawn towards one vanishing point.
      const vx = 1400, line = (x: number) => { c.beginPath(); c.moveTo(vx + (x - vx) * 0.72, 0); c.lineTo(vx + (x - vx) * 1.5, H); c.stroke() }
      c.strokeStyle = 'rgba(255,170,200,.13)'; c.lineWidth = 2; for (let x = -400; x < 3300; x += 105) line(x)
      for (let i = 1; i < 7; i++) { const y = H * (i / 7) ** 1.7; c.beginPath(); c.moveTo(0, y); c.lineTo(2800, y); c.stroke() }
      // Wet reflections of the rig.
      for (let i = 0; i < 11; i++) { const x = 300 + i * 220; c.save(); c.translate(x, 34); c.scale(1, 0.3); glow(c, 0, 0, 190, i % 2 ? '#ff5f8f' : '#ffab5e', 0.4); c.restore() }
      fill(c, 'rgba(0,0,0,.55)', 0, 0, 700 + 30, H); fill(c, 'rgba(0,0,0,.55)', 2100 - 30, 0, 730, H)
      fill(c, vertical(c, 0, 9, [0, 'rgba(0,0,0,.7)'], [1, 'transparent']), 0, 0, 2800, 9)
    },
  },
  {
    key: 'rail', depth: 0.88, left: -500, bottom: HORIZON - 12, width: 2400, height: 66, scale: 1,
    paint(c) {
      fill(c, vertical(c, 0, 10, [0, '#a698bd'], [1, '#3b334a']), 0, 0, 2400, 8)
      for (let x = 0; x < 2400; x += 150) {
        fill(c, vertical(c, 8, 66, [0, '#262031'], [1, '#100d16']), x + 5, 10, 140, 52)
        c.strokeStyle = '#4b425c'; c.lineWidth = 2; c.strokeRect(x + 6, 11, 138, 50)
        c.save(); c.globalAlpha = 0.45; c.fillStyle = x % 300 ? '#ff9b3d' : '#f4e9da'; c.font = "25px 'Clash Anton', Impact, 'Arial Black', Arial, sans-serif"; c.textAlign = 'center'; c.fillText(x % 300 ? 'TEKNO K.O.' : 'DANZ', x + 75, 45); c.restore()
      }
    },
  },
]

const studio: Layer[] = [
  {
    key: 'far', depth: 0.35, left: -250, bottom: 40, width: 1900, height: 620, scale: 0.7,
    paint(c) {
      const rnd = sequence(77)
      fill(c, vertical(c, 0, 620, [0, '#2a1d20'], [0.6, '#5b3a30'], [1, '#77493a']), 0, 0, 1900, 620)
      for (let row = 0; row < 26; row++) for (let i = -1; i < 32; i++) { const v = rnd(); c.fillStyle = v > 0.5 ? `rgba(255,190,140,${(v - 0.5) * 0.13})` : `rgba(20,5,10,${v * 0.3})`; c.fillRect(i * 62 + (row % 2) * 31, row * 24, 59, 21) }
      // Loft windows over the city at night.
      for (const x of [110, 760, 1410]) {
        fill(c, '#1a1216', x - 14, 120, 408, 312)
        fill(c, vertical(c, 132, 420, [0, '#0b1433'], [0.6, '#3a2a66'], [1, '#e0705a']), x, 134, 380, 284)
        for (let b = 0; b < 13; b++) { const h = 60 + rnd() * 120, bx = x + b * 29; fill(c, '#0e0d20', bx, 418 - h, 27, h); c.fillStyle = '#ffd58a'; for (let k = 0; k < 9; k++) if (rnd() > 0.45) c.fillRect(bx + 4 + (k % 3) * 7, 426 - h + Math.floor(k / 3) * 14, 4, 6) }
        c.fillStyle = '#1a1216'; for (let k = 1; k < 4; k++) c.fillRect(x + k * 95 - 4, 134, 8, 284); c.fillRect(x, 270, 380, 8)
        glow(c, x + 190, 420, 300, '#ff9a6a', 0.22)
      }
      fill(c, vertical(c, 380, 620, [0, 'transparent'], [1, 'rgba(20,8,14,.45)']), 0, 380, 1900, 240)
    },
  },
  {
    key: 'mid', depth: 0.65, left: -150, bottom: 58, width: 1700, height: 560, scale: 1,
    paint(c) {
      const wood = (y: number, h: number) => vertical(c, y, y + h, [0, '#c98d58'], [0.15, '#8a5735'], [1, '#4f301f'])
      // Music corner: desk, two monitors, screens with a session and a keyboard.
      fill(c, wood(400, 18), 150, 402, 430, 18); for (const x of [168, 545]) fill(c, '#2c1c18', x, 420, 16, 140)
      for (const x of [176, 494]) { fill(c, vertical(c, 300, 402, [0, '#4a4550'], [1, '#17151c']), x, 300, 66, 102); for (const [y, r] of [[332, 12], [372, 22]]) { c.fillStyle = '#0b0a0e'; c.beginPath(); c.arc(x + 33, y, r, 0, 7); c.fill(); c.strokeStyle = '#f0a64c'; c.lineWidth = 2; c.stroke() } }
      for (const x of [252, 372]) {
        fill(c, '#121016', x, 290, 112, 82); fill(c, vertical(c, 296, 366, [0, '#123044'], [1, '#0a1620']), x + 6, 296, 100, 70); fill(c, '#121016', x + 50, 372, 12, 30)
        const rnd = sequence(x); for (let r = 0; r < 6; r++) { c.fillStyle = ['#ff5f7f', '#ffb24d', '#58d6ff'][r % 3]; for (let k = 0; k < 4; k++) if (rnd() > 0.3) c.fillRect(x + 10 + k * 24, 301 + r * 11, 8 + rnd() * 14, 7) }
      }
      glow(c, 365, 330, 210, '#58b6ff', 0.22)
      fill(c, '#e9e2d6', 262, 391, 214, 9); c.fillStyle = '#17151c'; for (let k = 0; k < 24; k++) if (k % 7 !== 2 && k % 7 !== 6) c.fillRect(268 + k * 9, 391, 4, 5)
      // Flower neon.
      c.save(); c.translate(850, 236); c.shadowColor = '#ff5f8f'; c.shadowBlur = 34; for (const [w, s] of [[11, '#ff5f8f'], [4, '#fff2ea']] as const) { c.lineWidth = w; c.strokeStyle = s; for (let k = 0; k < 5; k++) { c.save(); c.rotate(k * Math.PI * 0.4); c.beginPath(); c.ellipse(0, -46, 25, 36, 0, 0, 7); c.stroke(); c.restore() } c.beginPath(); c.arc(0, 0, 14, 0, 7); c.stroke() } c.restore()
      glow(c, 850, 236, 270, '#ff5f8f', 0.25)
      // 3D printing bench.
      fill(c, wood(420, 16), 700, 420, 300, 16); for (const x of [716, 968]) fill(c, '#2c1c18', x, 436, 14, 124)
      for (const x of [724, 866]) { c.strokeStyle = '#d9d2de'; c.lineWidth = 7; c.strokeRect(x, 318, 108, 100); fill(c, '#2a2630', x + 4, 356, 100, 9); fill(c, '#ff8a2a', x + 44, 350, 20, 24); fill(c, '#16141a', x + 12, 404, 84, 8); c.fillStyle = '#ff8a2a'; for (let k = 0; k < 7; k++) c.fillRect(x + 34 + k * 1.6, 401 - k * 4, 40 - k * 3.2, 3.4) }
      // Fashion corner: rail with garments and dress form.
      c.strokeStyle = '#d8d0dc'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(1220, 556); c.lineTo(1220, 268); c.lineTo(1530, 268); c.lineTo(1530, 556); c.stroke()
      ;['#e8433f', '#f2e7d6', '#2d5fd0', '#1b1a22', '#f0b43a', '#3a8f63'].forEach((color, i) => { const x = 1244 + i * 46; c.strokeStyle = '#d8d0dc'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 20, 270); c.lineTo(x + 20, 286); c.stroke(); c.fillStyle = color; c.beginPath(); c.moveTo(x + 12, 286); c.lineTo(x + 28, 286); c.lineTo(x + 46, 312); c.lineTo(x + 40, 440 + (i % 3) * 22); c.lineTo(x, 440 + (i % 3) * 22); c.lineTo(x - 6, 312); c.fill(); fill(c, 'rgba(0,0,0,.22)', x + 26, 312, 14, 128) })
      c.fillStyle = vertical(c, 270, 460, [0, '#ecd8bd'], [1, '#a88263']); c.beginPath(); c.moveTo(1108, 262); c.lineTo(1132, 262); c.quadraticCurveTo(1136, 290, 1164, 298); c.quadraticCurveTo(1152, 360, 1144, 380); c.quadraticCurveTo(1168, 420, 1162, 456); c.lineTo(1078, 456); c.quadraticCurveTo(1072, 420, 1096, 380); c.quadraticCurveTo(1088, 360, 1076, 298); c.quadraticCurveTo(1104, 290, 1108, 262); c.fill()
      fill(c, '#3a2a26', 1115, 456, 10, 92); fill(c, '#3a2a26', 1080, 546, 80, 10); c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.beginPath(); c.moveTo(1104, 288); c.quadraticCurveTo(1112, 370, 1100, 420); c.stroke()
    },
  },
  {
    key: 'floor', depth: 1, left: -700, bottom: -110, width: 2800, height: 110 + HORIZON, scale: 0.75,
    paint(c) {
      const H = 110 + HORIZON, rnd = sequence(31)
      fill(c, vertical(c, 0, H, [0, '#5b3a2a'], [0.2, '#8a5a3a'], [0.65, '#6b432c'], [1, '#2f1c16']), 0, 0, 2800, H)
      for (let x = -600; x < 3500; x += 62) { const a = 1400 + (x - 1400) * 0.72, b = 1400 + (x - 1400) * 1.5, w = 62; c.fillStyle = `rgba(${rnd() > 0.5 ? '255,200,140' : '30,10,5'},${0.04 + rnd() * 0.09})`; c.beginPath(); c.moveTo(a, 0); c.lineTo(a + w * 0.72, 0); c.lineTo(b + w * 1.5, H); c.lineTo(b, H); c.fill(); c.strokeStyle = 'rgba(30,12,8,.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(a, 0); c.lineTo(b, H); c.stroke() }
      for (const x of [860, 1400, 1940]) { c.save(); c.translate(x, 40); c.scale(1, 0.26); glow(c, 0, 0, 330, '#ffc27a', 0.4); c.restore() }
      fill(c, 'rgba(0,0,0,.45)', 0, 0, 730, H); fill(c, 'rgba(0,0,0,.45)', 2070, 0, 730, H)
      fill(c, vertical(c, 0, 14, [0, 'rgba(10,4,4,.75)'], [1, 'transparent']), 0, 0, 2800, 14)
    },
  },
]
/** The street outside: brick front, the neon over the door, the queue behind the rope and wet asphalt. */
const door: Layer[] = [
  {
    key: 'far', depth: 0.35, left: -250, bottom: 40, width: 1900, height: 620, scale: 0.7,
    paint(c) {
      const rnd = sequence(53)
      fill(c, vertical(c, 0, 620, [0, '#070a18'], [0.5, '#141433'], [1, '#2b1c40']), 0, 0, 1900, 620)
      // City behind, then the brick front of the club.
      for (let b = 0; b < 22; b++) { const h = 330 + rnd() * 250, x = b * 90 - 20; fill(c, '#0b0b1c', x, 620 - h, 84, h); c.fillStyle = '#ffcf7a'; for (let k = 0; k < 26; k++) if (rnd() > 0.66) c.fillRect(x + 10 + (k % 4) * 18, 634 - h + Math.floor(k / 4) * 24, 8, 12) }
      fill(c, vertical(c, 120, 620, [0, '#2a1a26'], [1, '#4c2a33']), 330, 120, 1240, 500); fill(c, '#17101a', 318, 104, 1264, 20)
      for (let row = 0; row < 21; row++) for (let q = 0; q < 21; q++) { const v = rnd(); c.fillStyle = v > 0.6 ? `rgba(255,150,130,${(v - 0.6) * 0.22})` : `rgba(8,3,10,${v * 0.45})`; c.fillRect(330 + q * 60 + (row % 2) * 30, 124 + row * 24, 56, 21) }
      fill(c, 'rgba(8,10,24,.35)', 0, 0, 330, 620); fill(c, 'rgba(8,10,24,.35)', 1570, 0, 330, 620)
      glow(c, 950, 230, 520, '#ff3d7f', 0.42)
    },
  },
  {
    key: 'mid', depth: 0.65, left: -150, bottom: 58, width: 1700, height: 560, scale: 1,
    paint(c) {
      // The door, open a hand's breadth, with the light of the club behind.
      fill(c, '#0c0912', 668, 214, 364, 346); fill(c, vertical(c, 230, 560, [0, '#ffb56b'], [0.5, '#ff4f8f'], [1, '#6b1c55']), 690, 232, 320, 328)
      for (const [x, w] of [[690, 128], [846, 164]]) { fill(c, vertical(c, 232, 560, [0, '#262230'], [1, '#100d17']), x, 232, w, 328); c.strokeStyle = '#4b4359'; c.lineWidth = 4; c.strokeRect(x + 12, 252, w - 24, 120); c.strokeRect(x + 12, 392, w - 24, 148) }
      fill(c, '#d9b04a', 804, 380, 8, 50); fill(c, '#d9b04a', 852, 380, 8, 50)
      // Awning and sign.
      c.fillStyle = '#15111c'; c.beginPath(); c.moveTo(610, 196); c.lineTo(1090, 196); c.lineTo(1066, 232); c.lineTo(634, 232); c.fill()
      for (let k = 0; k < 14; k++) { c.fillStyle = '#ffe2a0'; c.beginPath(); c.arc(640 + k * 32.4, 226, 5, 0, 7); c.fill() } glow(c, 850, 236, 300, '#ffb46a', 0.4)
      neon(c, 'DANZ', 850, 116, 132, '#ff4f8f'); neon(c, 'SOLO CON LISTA', 850, 208, 24, '#55d6ff')
      // Street lamps.
      for (const x of [250, 1420]) { fill(c, '#14121c', x - 6, 150, 12, 410); fill(c, '#14121c', x - 40, 142, 80, 14); fill(c, '#ffe7b0', x - 30, 154, 60, 7); glow(c, x, 170, 240, '#ffcf7a', 0.45) }
      // The queue, with umbrellas, behind the rope.
      const queue = (from: number, count: number, step: number) => { for (let k = 0; k < count; k++) { const x = from + k * step, tall = 180 + (k * 37) % 28; c.save(); c.translate(x - 75, 560 - tall * 1.02); c.scale(1, tall / 220); paintDancer(c, 150, 220, 0, k % 2 ? '#7b3d8f' : '#2f6f9f'); c.restore(); if (k % 3 === 1) { c.fillStyle = ['#b32050', '#2456a8', '#c98a1c'][k % 3 === 1 ? (k >> 1) % 3 : 0]; c.beginPath(); c.arc(x, 560 - tall * 0.72, 62, Math.PI, 0); c.fill(); fill(c, '#0b0812', x - 2, 560 - tall * 0.72, 4, 60) } } }
      queue(70, 8, 66); queue(1130, 7, 72)
      for (const [a, b] of [[40, 620], [1080, 1640]]) for (let x = a; x <= b; x += 145) { fill(c, vertical(c, 470, 560, [0, '#f0cd74'], [1, '#8a6420']), x - 5, 470, 10, 90); c.fillStyle = '#f0cd74'; c.beginPath(); c.arc(x, 466, 9, 0, 7); c.fill(); if (x + 145 <= b) { c.strokeStyle = '#c8203f'; c.lineWidth = 9; c.beginPath(); c.moveTo(x, 480); c.quadraticCurveTo(x + 72, 526, x + 145, 480); c.stroke() } }
    },
  },
  {
    key: 'floor', depth: 1, left: -700, bottom: -110, width: 2800, height: 110 + HORIZON, scale: 0.75,
    paint(c) {
      const H = 110 + HORIZON, rnd = sequence(19)
      fill(c, vertical(c, 0, H, [0, '#3a3350'], [0.2, '#25223a'], [0.65, '#171628'], [1, '#0a0a14']), 0, 0, 2800, H)
      fill(c, '#5a5470', 0, 0, 2800, 7); fill(c, 'rgba(0,0,0,.5)', 0, 7, 2800, 5)
      // Puddles giving back the neon and the lamps.
      for (const [x, color] of [[1400, '#ff4f8f'], [1100, '#ffb46a'], [1700, '#ffb46a'], [760, '#ffcf7a'], [2040, '#ffcf7a'], [1400, '#55d6ff']] as const) { c.save(); c.translate(x, 60); c.scale(1, 0.32); glow(c, 0, 0, 290, color, 0.42); c.restore() }
      for (let k = 0; k < 70; k++) { c.fillStyle = `rgba(190,210,255,${0.05 + rnd() * 0.12})`; c.beginPath(); c.ellipse(rnd() * 2800, 24 + rnd() * (H - 30), 14 + rnd() * 34, 2 + rnd() * 3, 0, 0, 7); c.fill() }
      fill(c, 'rgba(0,0,0,.45)', 0, 0, 730, H); fill(c, 'rgba(0,0,0,.45)', 2070, 0, 730, H)
    },
  },
]
export const LAYERS: Record<ClashStageName, Layer[]> = { pista: club, estudio: studio, puerta: door }
