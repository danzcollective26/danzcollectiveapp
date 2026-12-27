/** Flat artwork of the building, painted once on a single canvas: neon words, posters and real shirts. */
import * as THREE from 'three'

type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void
export const DISPLAY = "'Edificio Anton'"
const petals = (c: CanvasRenderingContext2D, x: number, y: number, r: number, draw: () => void) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.36, 0, Math.PI * 2); draw() } }
function flower(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, line = r * 0.09) { c.strokeStyle = color; c.lineWidth = line; petals(c, x, y, r, () => c.stroke()); c.fillStyle = color; c.beginPath(); c.arc(x, y, r * 0.38, 0, Math.PI * 2); c.fill() }
/** Glass tube: a wide glow, the colour and a white heart. */
function tube(c: CanvasRenderingContext2D, color: string, draw: (style: string, line: number) => void) {
  c.save(); c.lineJoin = c.lineCap = 'round'; c.shadowColor = color; c.shadowBlur = 26; draw(color, 9); c.shadowBlur = 12; draw(color, 7); c.shadowBlur = 0; draw('#ffffff', 2.6); c.restore()
}
const word = (text: string, color: string, frame = false): Paint => (c, w, h) => {
  c.textAlign = 'center'; c.textBaseline = 'middle'
  let size = h * 0.66; const set = () => { c.font = `400 ${size}px ${DISPLAY}, Impact, sans-serif` }; set(); while (c.measureText(text).width > w * 0.84) { size *= 0.95; set() }
  tube(c, color, (style, line) => { c.strokeStyle = style; c.lineWidth = line; c.strokeText(text, w / 2, h / 2 + size * 0.04); if (frame) { c.beginPath(); c.roundRect(16, 16, w - 32, h - 32, 20); c.stroke() } })
}
const poster = (back: string, ink: string, lines: string[], art: Paint): Paint => (c, w, h) => {
  c.fillStyle = '#17151c'; c.fillRect(0, 0, w, h); c.fillStyle = back; c.fillRect(7, 7, w - 14, h - 14); art(c, w, h)
  c.fillStyle = ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'
  lines.forEach((line, i) => { let size = 78; c.font = `400 ${size}px ${DISPLAY}, Impact, sans-serif`; size *= Math.min(1.25, (w - 44) / c.measureText(line).width); c.font = `400 ${size}px ${DISPLAY}, Impact, sans-serif`; c.fillText(line, 22, h - 24 - (lines.length - 1 - i) * 82) })
}
const ART: Record<string, { w: number; h: number; paint: Paint; image?: string }> = {
  onair: { w: 380, h: 156, paint: word('ON AIR', '#ff3b57', true) },
  moda: { w: 440, h: 156, paint: word('MODA', '#ff5f9a') },
  rec: { w: 340, h: 156, paint: (c, w, h) => { word('  REC', '#ff3b57')(c, w, h); c.fillStyle = '#ff3b57'; c.shadowColor = '#ff3b57'; c.shadowBlur = 20; c.beginPath(); c.arc(w * 0.2, h / 2, 22, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.arc(w * 0.2, h / 2, 8, 0, Math.PI * 2); c.fill() } },
  primos: { w: 540, h: 156, paint: word('LOS PRIMOS', '#ff8a2c') },
  sello: { w: 440, h: 156, paint: word('EL SELLO', '#ffcf3f') },
  danz: { w: 900, h: 300, paint: (c, w, h) => { tube(c, '#c8ff3d', (style, line) => { c.strokeStyle = c.fillStyle = style; c.lineWidth = line * 1.1; petals(c, h * 0.5, h / 2, h * 0.36, () => c.stroke()); c.beginPath(); c.arc(h * 0.5, h / 2, h * 0.12, 0, Math.PI * 2); c.fill(); c.font = `400 ${h * 0.74}px ${DISPLAY}, Impact, sans-serif`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.strokeText('DANZ', h * 1.02, h / 2 + h * 0.03) }); void w } },
  flor: { w: 320, h: 320, paint: (c, w) => tube(c, '#c8ff3d', (style, line) => { c.strokeStyle = c.fillStyle = style; c.lineWidth = line; petals(c, w / 2, w / 2, w * 0.38, () => c.stroke()); c.beginPath(); c.arc(w / 2, w / 2, w * 0.12, 0, Math.PI * 2); c.fill() }) },
  lista: { w: 200, h: 264, paint: (c, w, h) => { c.fillStyle = '#f6f0e2'; c.fillRect(0, 0, w, h); c.fillStyle = '#e23e57'; c.fillRect(0, 0, w, 54); c.fillStyle = '#fff'; c.font = `400 34px ${DISPLAY}, Impact, sans-serif`; c.fillText('LISTA', 16, 41); c.fillStyle = '#8b8494'; for (let i = 0; i < 7; i++) { c.fillRect(42, 78 + i * 25, 100 + (i * 37) % 44, 7); c.strokeStyle = '#4a4453'; c.lineWidth = 3; c.strokeRect(18, 73 + i * 25, 14, 14) } } },
  fragil: { w: 340, h: 128, paint: (c, w, h) => { c.fillStyle = '#e23e57'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(9, 9, w - 18, h - 18); c.fillStyle = '#fff'; c.font = `400 82px ${DISPLAY}, Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FRÁGIL', w / 2, h / 2 + 5) } },
  'cartel-noche': { w: 260, h: 378, paint: poster('#ff5f4a', '#fff3dc', ['NOCHE', 'DANZ'], (c, w) => { c.fillStyle = '#17151c'; c.beginPath(); c.arc(w / 2, 112, 88, 0, 7); c.fill(); c.strokeStyle = '#4a4453'; c.lineWidth = 2; for (const r of [76, 64, 52]) { c.beginPath(); c.arc(w / 2, 112, r, 0, 7); c.stroke() } c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(w / 2, 112, 32, 0, 7); c.fill() }) },
  'cartel-rosa': { w: 260, h: 378, paint: poster('#fff1df', '#c8385f', ['HECHO', 'A MANO'], (c, w) => { flower(c, w / 2, 112, 84, '#c8385f') }) },
  'cartel-cine': { w: 260, h: 378, paint: poster('#ffd24a', '#17151c', ['TOMA', 'BUENA'], (c, w) => { c.fillStyle = '#17151c'; c.fillRect(38, 74, w - 76, 104); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#fff' : '#17151c'; c.save(); c.translate(38 + i * 37, 40); c.transform(1, 0, -0.35, 1, 10, 0); c.fillRect(0, 0, 37, 30); c.restore() } }) },
  'cartel-plano': { w: 260, h: 378, paint: poster('#1f6f9f', '#fff3dc', ['CAPA', 'A CAPA'], (c, w) => { c.strokeStyle = '#ffffff55'; c.lineWidth = 1.5; for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(10, 14 + i * 16); c.lineTo(w - 10, 14 + i * 16); c.stroke() } c.strokeStyle = '#fff3dc'; c.lineWidth = 7; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(w / 2, 172 - i * 22, 70 - i * 9, 17 - i * 2, 0, 0, 7); c.stroke() } }) },
  'cartel-disco': { w: 260, h: 378, paint: poster('#7b2f4f', '#ffd24a', ['DISCO', 'DEL MES'], (c, w) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#ffd24a' : '#e2574c'; c.beginPath(); c.moveTo(w / 2, 190); c.arc(w / 2, 190, 160, Math.PI + i * Math.PI / 12, Math.PI + (i + 1) * Math.PI / 12); c.fill() } }) },
  'tee-tracks': { w: 256, h: 256, paint: () => {}, image: '/idle/tees/tracks.png' },
  'tee-club': { w: 256, h: 256, paint: () => {}, image: '/idle/tees/club.png' },
  'tee-disco': { w: 256, h: 256, paint: () => {}, image: '/idle/tees/disco.png' },
}
export type Atlas = { texture: THREE.CanvasTexture; at: Record<string, [number, number, number, number]> }
export async function paintAtlas(): Promise<Atlas> {
  try { await document.fonts.load(`400 60px ${DISPLAY}`) } catch { /* Impact is close enough. */ }
  const canvas = document.createElement('canvas'), W = canvas.width = 1600, H = canvas.height = 1400, c = canvas.getContext('2d')!, at: Atlas['at'] = {}
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.NoColorSpace; texture.anisotropy = 4; texture.generateMipmaps = true
  let x = 4, y = 4, row = 0
  for (const [name, art] of Object.entries(ART)) {
    if (x + art.w > W) { x = 4; y += row + 6; row = 0 }
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, art.w, art.h); c.clip(); art.paint(c, art.w, art.h); c.restore()
    if (art.image) { const img = new Image(), px = x, py = y; img.onload = () => { c.drawImage(img, px, py, art.w, art.h); texture.needsUpdate = true }; img.src = art.image }
    at[name] = [x / W, 1 - (y + art.h) / H, art.w / W, art.h / H]
    x += art.w + 6; row = Math.max(row, art.h)
  }
  texture.needsUpdate = true
  return { texture, at }
}
