/** The three cities behind the building, painted in two layers that move at different speed. */
import { dice, mix } from './sculpt.ts'

export type SkyLook = { haze: string; top: string; low: string }
export const SKIES: readonly SkyLook[] = [
  { haze: '#2c1f55', top: '#0d0a26', low: '#7a3f86' },
  { haze: '#8a3f5f', top: '#2f2a6b', low: '#ff9a56' },
  { haze: '#3a4a6e', top: '#141c36', low: '#8fa4c4' },
]
type C = CanvasRenderingContext2D
export const SKY_W = 1400, SKY_H = 1800
const canvas = () => { const el = document.createElement('canvas'); el.width = SKY_W; el.height = SKY_H; return el }

function towers(c: C, roll: () => number, base: number, low: number, high: number, wide: number, dark: string, tip: string, lights: string[], share: number) {
  for (let x = -40; x < SKY_W;) {
    const w = wide * (0.6 + roll() * 0.9), h = low + (high - low) * roll() ** 1.6, y = base - h, g = c.createLinearGradient(0, y, 0, base)
    g.addColorStop(0, tip); g.addColorStop(1, dark); c.fillStyle = g; c.fillRect(x, y, w, SKY_H - y)
    if (roll() < 0.35) c.fillRect(x + w * 0.3, y - 26, w * 0.34, 28); if (roll() < 0.25) c.fillRect(x + w * 0.5, y - 80, 4, 80)
    for (let wy = y + 16; wy < Math.min(SKY_H, base + 380); wy += 24) for (let wx = x + 10; wx < x + w - 14; wx += 20) if (roll() < share) { c.globalAlpha = 0.35 + roll() * 0.65; c.fillStyle = lights[Math.floor(roll() * lights.length)]; c.fillRect(wx, wy, 9, 13) }
    c.globalAlpha = 1; x += w + roll() * 16
  }
}
const cloud = (c: C, x: number, y: number, w: number, color: string) => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + '00'); c.save(); c.translate(x, y); c.scale(w, w * 0.16); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore() }

export function paintSky(city: number): { far: HTMLCanvasElement; near: HTMLCanvasElement } {
  const far = canvas(), near = canvas(), f = far.getContext('2d')!, n = near.getContext('2d')!, look = SKIES[city], roll = dice(40 + city)
  const g = f.createLinearGradient(0, 0, 0, SKY_H * 0.72); g.addColorStop(0, look.top); g.addColorStop(0.55, look.haze); g.addColorStop(1, look.low); f.fillStyle = g; f.fillRect(0, 0, SKY_W, SKY_H)
  const disc = (x: number, y: number, r: number, color: string, glow: string) => { const h = f.createRadialGradient(x, y, r * 0.6, x, y, r * 5); h.addColorStop(0, glow); h.addColorStop(1, glow.slice(0, 7) + '00'); f.fillStyle = h; f.fillRect(0, 0, SKY_W, SKY_H); f.fillStyle = color; f.beginPath(); f.arc(x, y, r, 0, 7); f.fill() }
  if (city !== 1) for (let i = 0; i < 260; i++) { f.globalAlpha = 0.2 + roll() * 0.7; f.fillStyle = '#fff'; const r = roll() < 0.1 ? 2.6 : 1.4; f.fillRect(roll() * SKY_W, roll() * SKY_H * 0.45, r, r) }
  f.globalAlpha = 1
  if (city === 0) {
    disc(1010, 330, 62, '#fff1d6', '#ffcf9a55'); f.fillStyle = '#e9d3b4'; for (const [x, y, r] of [[990, 315, 13], [1030, 345, 9], [1012, 372, 6]]) { f.beginPath(); f.arc(x, y, r, 0, 7); f.fill() }
    for (let i = 0; i < 9; i++) cloud(f, roll() * SKY_W, 300 + roll() * 700, 200 + roll() * 260, '#b05a9a40')
    // The four towers of the Castellana, far away.
    for (const [x, w, h] of [[250, 58, 560], [335, 66, 600], [430, 54, 575], [512, 60, 540]]) { const t = f.createLinearGradient(0, 1250 - h, 0, 1250); t.addColorStop(0, '#5a3f8a'); t.addColorStop(1, '#8a4a86'); f.fillStyle = t; f.fillRect(x, 1250 - h, w, h); f.fillStyle = '#ffd9a055'; for (let y = 1270 - h; y < 1240; y += 17) if (roll() < 0.7) f.fillRect(x + 6, y, w - 12, 3); f.fillStyle = '#ff5f6a'; f.fillRect(x + w / 2 - 3, 1236 - h, 6, 6) }
    towers(f, roll, 1220, 90, 320, 90, '#6a3a7c', '#523578', ['#ffd08a', '#ffb56b'], 0.16)
    towers(n, roll, 1290, 120, 430, 130, '#1d1440', '#34235f', ['#ffcf86', '#ffe2b0', '#ff9f6a', '#8fd0ff'], 0.3)
    // A Gran Vía corner with its dome.
    n.fillStyle = '#2a1c50'; n.fillRect(60, 880, 210, 920); n.fillRect(105, 800, 120, 90); n.beginPath(); n.arc(165, 802, 56, Math.PI, 0); n.fill(); n.fillRect(161, 690, 8, 70); n.fillStyle = '#ffcf86'; for (let y = 915; y < 1500; y += 40) for (let x = 82; x < 250; x += 34) if (roll() < 0.6) { n.beginPath(); n.roundRect(x, y, 14, 24, [7, 7, 0, 0]); n.fill() }
  } else if (city === 1) {
    disc(930, 930, 105, '#fff0bd', '#ffb45a99')
    for (let i = 0; i < 14; i++) cloud(f, roll() * SKY_W, 380 + roll() * 520, 220 + roll() * 300, i % 2 ? '#ff7a6a55' : '#ffc27a50')
    const sea = f.createLinearGradient(0, 1080, 0, SKY_H); sea.addColorStop(0, '#ff9f6a'); sea.addColorStop(0.18, '#b8557a'); sea.addColorStop(1, '#2f2f72'); f.fillStyle = sea; f.fillRect(0, 1080, SKY_W, SKY_H)
    f.fillStyle = '#ffe6a8'; for (let i = 0; i < 70; i++) { const y = 1088 + i * i * 0.11, w = 34 + roll() * (60 + i * 2); f.globalAlpha = 0.75 * (1 - i / 75); f.fillRect(930 - w / 2 + (roll() - 0.5) * (30 + i * 2), y, w, 3 + i * 0.06) } f.globalAlpha = 1
    f.fillStyle = '#7a3f70'; f.beginPath(); f.moveTo(0, 1082); f.quadraticCurveTo(120, 960, 260, 1010); f.quadraticCurveTo(330, 1040, 420, 1082); f.fill()
    // White houses climbing to the old town.
    n.fillStyle = '#5a2f66'; n.beginPath(); n.moveTo(0, 1180); n.quadraticCurveTo(300, 1000, 620, 1230); n.lineTo(1000, 1400); n.lineTo(SKY_W, 1330); n.lineTo(SKY_W, SKY_H); n.lineTo(0, SKY_H); n.fill()
    for (let i = 0; i < 130; i++) { const x = roll() * SKY_W, top = x < 620 ? 1110 + Math.abs(x - 300) * 0.35 : 1340 - Math.abs(x - 1000) * 0.03, y = top + roll() * 420, w = 46 + roll() * 62, h = 38 + roll() * 54, tone = mix('#ffd6b8', '#8a5a94', Math.min(1, (y - 1080) / 560)); n.fillStyle = tone; n.fillRect(x, y, w, h); n.fillStyle = mix(tone, '#4a2a5a', 0.35); n.fillRect(x + w * 0.72, y, w * 0.28, h); n.fillStyle = roll() < 0.5 ? '#ffd27a' : '#5a3560'; n.fillRect(x + 10, y + 13, 9, 15); n.fillRect(x + 28, y + 13, 9, 15) }
    const palm = (x: number, y: number, h: number) => { n.strokeStyle = '#33204a'; n.lineCap = 'round'; n.lineWidth = 13; n.beginPath(); n.moveTo(x, y); n.quadraticCurveTo(x + 24, y - h / 2, x + 8, y - h); n.stroke(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; n.lineWidth = 9; n.beginPath(); n.moveTo(x + 8, y - h); n.quadraticCurveTo(x + 8 + Math.cos(a) * 58, y - h - 34 + Math.sin(a) * 26, x + 8 + Math.cos(a) * 105, y - h + 34 + Math.sin(a) * 42); n.stroke() } }
    palm(130, 1500, 420); palm(1270, 1560, 470); palm(1150, 1620, 330)
  } else {
    disc(330, 300, 50, '#eef4ff', '#b8ccf055')
    for (let i = 0; i < 12; i++) cloud(f, roll() * SKY_W, 250 + roll() * 800, 260 + roll() * 300, '#a8bbdc38')
    // The television tower.
    f.fillStyle = '#5d7196'; f.beginPath(); f.moveTo(985, 1250); f.lineTo(996, 620); f.lineTo(1010, 620); f.lineTo(1021, 1250); f.fill(); f.beginPath(); f.arc(1003, 600, 48, 0, 7); f.fill(); f.fillRect(999, 330, 8, 240); f.fillStyle = '#ffdca0'; f.fillRect(957, 596, 92, 9); f.fillStyle = '#ff5f6a'; f.beginPath(); f.arc(1003, 330, 7, 0, 7); f.fill()
    towers(f, roll, 1230, 80, 250, 130, '#5a6c92', '#4a5c84', ['#ffe2b0'], 0.12)
    towers(n, roll, 1320, 160, 360, 210, '#18213c', '#2b3a5e', ['#ffd9a0', '#ffe9c8', '#a8d4ff'], 0.34)
    n.globalCompositeOperation = 'source-atop'; n.globalCompositeOperation = 'source-over'
  }
  // Mist at the feet of the city, so the model stands out.
  const mist = n.createLinearGradient(0, 1050, 0, SKY_H); mist.addColorStop(0, look.haze + '00'); mist.addColorStop(0.6, look.haze + 'd0'); mist.addColorStop(1, look.haze); n.fillStyle = mist; n.fillRect(0, 1050, SKY_W, SKY_H)
  return { far, near }
}
