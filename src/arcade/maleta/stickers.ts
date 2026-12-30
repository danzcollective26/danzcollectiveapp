import { ACID, flower, FONT, INK, PAPER, PINK } from './pieces3d.ts'

/** The stickers of the front of the case, in every mode: the six zones of LA BOLA and the three of feats.ts. The best version is golden. */
export const STICKERS = ['EN LISTA', 'SIEMPRE ABAJO', 'LA ÚLTIMA', 'YO NO ME VOY', 'HACE AIRE', 'LAS SEIS', 'YEPPO VIAJA', 'SIN FRENOS', 'GIRA HECHA'] as const
type G = CanvasRenderingContext2D
const shape = (g: G, points: readonly number[]) => { g.beginPath(); for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]); g.closePath(); g.fill() }
const ICONS: readonly ((g: G) => void)[] = [
  g => { for (const x of [84, 172]) { g.fillRect(x - 6, 78, 12, 70); g.beginPath(); g.arc(x, 74, 13, 0, 7); g.fill(); g.fillRect(x - 20, 144, 40, 11) } g.lineWidth = 12; g.beginPath(); g.moveTo(84, 90); g.quadraticCurveTo(128, 150, 172, 90); g.stroke() },
  g => { shape(g, [70, 70, 104, 70, 104, 96, 130, 96, 130, 122, 156, 122, 156, 154, 70, 154]); shape(g, [160, 62, 188, 62, 188, 92, 206, 92, 174, 126, 142, 92, 160, 92]) },
  g => { shape(g, [88, 62, 168, 62, 156, 156, 100, 156]); g.fillStyle = PAPER; shape(g, [98, 76, 158, 76, 154, 100, 102, 100]); g.fillStyle = INK; g.beginPath(); g.arc(120, 86, 8, 0, 7); g.arc(140, 90, 6, 0, 7); g.fill() },
  g => { g.beginPath(); g.arc(128, 112, 46, 0, 7); g.fill(); g.fillRect(124, 48, 8, 24); g.strokeStyle = PAPER; g.lineWidth = 5; for (const k of [-.55, 0, .55]) { g.beginPath(); g.ellipse(128, 112, 46 * Math.abs(k) + 2, 44, 0, 0, 7); g.moveTo(128 - 42, 112 + k * 46); g.lineTo(128 + 42, 112 + k * 46); g.stroke() } },
  g => { g.save(); g.translate(128, 108); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(12, -26, 46, -50, 12, -54); g.bezierCurveTo(-18, -54, -20, -28, 0, 0); g.fill() } g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.restore() },
  g => { g.beginPath(); g.arc(128, 126, 32, Math.PI, 0); g.fill(); g.fillRect(70, 130, 116, 10); g.lineWidth = 10; for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; g.beginPath(); g.moveTo(128 + Math.cos(a) * 44, 126 + Math.sin(a) * 44); g.lineTo(128 + Math.cos(a) * 64, 126 + Math.sin(a) * 64); g.stroke() } },
  // Yeppo looking out of a case, a wheel in a hurry and the van of the tour.
  g => { g.fillRect(66, 116, 124, 42); g.fillStyle = '#ffc82e'; flower(g, 128, 92, 82, INK, '#ffc82e', 9); g.fillStyle = PAPER; g.beginPath(); g.arc(128, 92, 19, 0, 7); g.fill(); g.fillStyle = INK; for (const x of [121, 135]) { g.beginPath(); g.arc(x, 89, 3.4, 0, 7); g.fill() } g.lineWidth = 3; g.beginPath(); g.arc(128, 94, 8, .3, 2.8); g.stroke(); g.fillStyle = INK; g.fillRect(60, 120, 136, 38); g.fillStyle = PAPER; g.fillRect(114, 130, 28, 8) },
  g => { g.beginPath(); g.arc(150, 112, 44, 0, 7); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.arc(150, 112, 24, 0, 7); g.fill(); g.fillStyle = INK; for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; g.beginPath(); g.arc(150 + Math.cos(a) * 14, 112 + Math.sin(a) * 14, 5, 0, 7); g.fill() } g.lineWidth = 10; g.beginPath(); for (const [y, x] of [[86, 62], [112, 48], [138, 62]]) { g.moveTo(x, y); g.lineTo(96, y) } g.stroke() },
  g => { g.beginPath(); g.roundRect(58, 74, 140, 70, 14); g.fill(); g.fillStyle = PAPER; for (const x of [70, 106]) g.fillRect(x, 86, 28, 24); shape(g, [144, 86, 172, 86, 184, 110, 144, 110]); g.fillStyle = INK; for (const x of [88, 168]) { g.fillStyle = PAPER; g.beginPath(); g.arc(x, 146, 20, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x, 146, 14, 0, 7); g.fill() } },
]
const BACK = [PINK, ACID, '#ff6a1f', '#ff9ad6', '#7ff0e6', '#ffc82e', PINK, '#ff6a1f', ACID]
/** A round die-cut sticker of 256 by 256. */
export function drawSticker(g: G, i: number, gold: boolean) {
  const round = (r: number, color: string) => { g.fillStyle = color; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill() }
  round(126, INK); round(118, PAPER); round(104, gold ? '#ffc82e' : BACK[i])
  if (gold) { g.save(); g.beginPath(); g.arc(128, 128, 104, 0, 7); g.clip(); g.fillStyle = '#fff1b0'; g.rotate(.5); for (let x = 60; x < 420; x += 58) g.fillRect(x, -200, 20, 600); g.restore() }
  g.fillStyle = g.strokeStyle = INK; g.lineJoin = g.lineCap = 'round'; ICONS[i](g)
  g.fillStyle = INK; g.beginPath(); g.roundRect(14, 160, 228, 46, 8); g.fill(); g.fillStyle = PAPER; g.textAlign = 'center'; g.textBaseline = 'middle'; let size = 38; do g.font = `${size--}px ${FONT}`; while (g.measureText(STICKERS[i]).width > 212); g.fillText(STICKERS[i], 128, 184)
  if (gold) flower(g, 206, 56, 66, INK, ACID, 11)
}
/** The same sticker as a picture for the panels. */
export function stickerPicture(i: number, gold: boolean) { const c = document.createElement('canvas'); c.width = c.height = 256; drawSticker(c.getContext('2d')!, i, gold); return c.toDataURL() }
