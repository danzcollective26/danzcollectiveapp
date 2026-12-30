import { ACID, flower, FONT, INK, PAPER, PINK } from './pieces3d.ts'

/** What each zone of LA BOLA gives: a sticker that stays on the front of the case, in every mode. With all its stars it turns golden. */
export const STICKERS = ['EN LISTA', 'SIEMPRE ABAJO', 'LA ÚLTIMA', 'YO NO ME VOY', 'HACE AIRE', 'LAS SEIS'] as const
type G = CanvasRenderingContext2D
const shape = (g: G, points: readonly number[]) => { g.beginPath(); for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]); g.closePath(); g.fill() }
const ICONS: readonly ((g: G) => void)[] = [
  g => { for (const x of [84, 172]) { g.fillRect(x - 6, 78, 12, 70); g.beginPath(); g.arc(x, 74, 13, 0, 7); g.fill(); g.fillRect(x - 20, 144, 40, 11) } g.lineWidth = 12; g.beginPath(); g.moveTo(84, 90); g.quadraticCurveTo(128, 150, 172, 90); g.stroke() },
  g => { shape(g, [70, 70, 104, 70, 104, 96, 130, 96, 130, 122, 156, 122, 156, 154, 70, 154]); shape(g, [160, 62, 188, 62, 188, 92, 206, 92, 174, 126, 142, 92, 160, 92]) },
  g => { shape(g, [88, 62, 168, 62, 156, 156, 100, 156]); g.fillStyle = PAPER; shape(g, [98, 76, 158, 76, 154, 100, 102, 100]); g.fillStyle = INK; g.beginPath(); g.arc(120, 86, 8, 0, 7); g.arc(140, 90, 6, 0, 7); g.fill() },
  g => { g.beginPath(); g.arc(128, 112, 46, 0, 7); g.fill(); g.fillRect(124, 48, 8, 24); g.strokeStyle = PAPER; g.lineWidth = 5; for (const k of [-.55, 0, .55]) { g.beginPath(); g.ellipse(128, 112, 46 * Math.abs(k) + 2, 44, 0, 0, 7); g.moveTo(128 - 42, 112 + k * 46); g.lineTo(128 + 42, 112 + k * 46); g.stroke() } },
  g => { g.save(); g.translate(128, 108); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(12, -26, 46, -50, 12, -54); g.bezierCurveTo(-18, -54, -20, -28, 0, 0); g.fill() } g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.restore() },
  g => { g.beginPath(); g.arc(128, 126, 32, Math.PI, 0); g.fill(); g.fillRect(70, 130, 116, 10); g.lineWidth = 10; for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; g.beginPath(); g.moveTo(128 + Math.cos(a) * 44, 126 + Math.sin(a) * 44); g.lineTo(128 + Math.cos(a) * 64, 126 + Math.sin(a) * 64); g.stroke() } },
]
const BACK = [PINK, ACID, '#ff6a1f', '#ff9ad6', '#7ff0e6', '#ffc82e']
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
