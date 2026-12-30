import { flower, FONT, INK, PAPER, PINK, ACID } from './pieces3d.ts'

/**
 * LA FOTO DE LAS SEIS: the case as you left it, printed as a 1080 by 1350 poster, ready to send. Nothing leaves the phone until the person taps share.
 */
export type Photo = { /** Big line: the points or what was done. */ title: string; small: string; line: string }
/** The short address printed on it, for whoever only gets the picture. */
const ADDRESS = 'danzcollectiveapp.vercel.app/maleta'
export function drawPhoto(shot: HTMLCanvasElement | null, info: Photo, color: string, now = new Date()): HTMLCanvasElement | null {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'); if (!g) return null
  const write = (text: string, x: number, y: number, size: number, most: number, ink: string, line = 0, shadow = '') => { let s = size; do { g.font = `${s}px ${FONT}`; s -= 3 } while (g.measureText(text).width > most && s > 20); if (shadow) { g.strokeStyle = shadow; g.lineWidth = line * 1.4; g.strokeText(text, x + 7, y + 9) } if (line) { g.strokeStyle = INK; g.lineWidth = line; g.strokeText(text, x, y) } g.fillStyle = ink; g.fillText(text, x, y) }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  g.fillStyle = color; g.fillRect(0, 0, 1080, 1350); g.fillStyle = '#120e1626'; for (let row = 0; row < 60; row++) for (let col = 0; col < 46; col++) { const r = 11 * (1 - row / 60); g.beginPath(); g.arc(col * 24 + row % 2 * 12, row * 23, r, 0, 7); g.fill() }
  flower(g, 60, 1230, 420, '#120e1630', null, 6); flower(g, 1040, 110, 380, '#120e1630', null, 6)
  // The print, taped to the poster.
  const w = 760, h = 880; g.save(); g.translate(540, 520); g.rotate(-.035); g.fillStyle = INK; g.fillRect(-w / 2 + 14, -h / 2 + 18, w, h); g.fillStyle = PAPER; g.fillRect(-w / 2, -h / 2, w, h); g.fillStyle = INK; g.fillRect(-w / 2 + 30, -h / 2 + 30, w - 60, h - 150)
  if (shot) { const k = Math.max((w - 60) / shot.width, (h - 150) / shot.height), sw = (w - 60) / k, sh = (h - 150) / k; g.drawImage(shot, (shot.width - sw) / 2, Math.max(0, (shot.height - sh) * .62), sw, sh, -w / 2 + 30, -h / 2 + 30, w - 60, h - 150) }
  write(info.small, 0, h / 2 - 60, 54, w - 70, INK)
  for (const [x, y, a, ink] of [[-w / 2 + 40, -h / 2, -.6, PINK], [w / 2 - 40, -h / 2, .6, ACID]] as const) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = ink; g.fillRect(-100, -26, 200, 52); g.restore() }
  // The hour it was really taken, on the clock of the case.
  g.save(); g.translate(w / 2 - 128, -h / 2 + 84); g.rotate(.05); g.fillStyle = INK; g.beginPath(); g.roundRect(-104, -44, 208, 88, 16); g.fill(); g.strokeStyle = ACID; g.lineWidth = 5; g.stroke(); write(now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }), 0, 4, 66, 180, ACID); g.restore()
  // The name, for whoever gets the picture without a word.
  g.save(); g.translate(-w / 2 + 214, -h / 2 + 88); g.rotate(-.04); g.fillStyle = INK; g.fillRect(-212, -58, 424, 116); g.fillStyle = PAPER; g.fillRect(-204, -50, 408, 100); write('LA MALETA', 0, 5, 82, 384, INK); g.restore()
  g.restore()
  g.save(); g.translate(540, 1052); g.transform(1, -.03, -.1, 1, 0, 0); write(info.title, 0, 0, 150, 960, ACID, 30, PINK); g.restore()
  write(info.line, 540, 1160, 40, 940, PAPER, 14); write('¿A TI TE CIERRA?', 540, 1228, 64, 900, PAPER, 18)
  g.fillStyle = INK; g.fillRect(0, 1270, 1080, 80); flower(g, 50, 1310, 62, ACID, INK, 5); g.textAlign = 'left'; write('DANZ COLLECTIVE', 92, 1313, 36, 330, PAPER); g.textAlign = 'right'; write(ADDRESS, 1054, 1313, 36, 600, ACID); g.textAlign = 'center'
  return c
}
export type Shared = 'shared' | 'copied' | 'cancelled' | 'failed'
/** Whether the phone can send the picture itself. */
export const sendsPhotos = () => { try { return Boolean(navigator.canShare?.({ files: [new File([''], 'la-maleta.jpg', { type: 'image/jpeg' })] })) } catch { return false } }
/** From a tap: the picture where the phone takes files, and the text with its link everywhere else. */
export async function sharePhoto(picture: HTMLCanvasElement | null, text: string, url: string): Promise<Shared> {
  const blob = picture && await new Promise<Blob | null>(done => picture.toBlob(done, 'image/jpeg', .9)), file = blob && new File([blob], 'la-maleta.jpg', { type: 'image/jpeg' })
  if (typeof navigator.share === 'function') try {
    if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `${text} ${url}` }); else await navigator.share({ text, url })
    return 'shared'
  } catch (e) { if ((e as Error)?.name === 'AbortError') return 'cancelled' }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copied' } catch { return 'failed' }
}
