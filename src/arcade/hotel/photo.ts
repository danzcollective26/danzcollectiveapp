/** The photo of the place: a 1080 by 1350 poster with what is on the screen, to send to whoever one wants. Nothing leaves the phone until the person shares it. */
export type Photo = { city: string; title: string; line: string; trophies: string[] }
const INK = '#121214', PAPER = '#f3f0e8', LIME = '#d9ff6b', PINK = '#ff789f', FONT = "'Edificio Anton', Impact, sans-serif"
export const GAME_PATH = '/?seccion=arcade&juego=idle-local'

export function drawPhoto(shot: HTMLCanvasElement, info: Photo): HTMLCanvasElement | null {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'); if (!g) return null
  const write = (text: string, x: number, y: number, size: number, most: number, ink: string) => { let s = size; do { g.font = `${s}px ${FONT}`; s -= 2 } while (g.measureText(text).width > most && s > 18); g.fillStyle = ink; g.fillText(text, x, y); return g.measureText(text).width }
  const flower = (x: number, y: number, r: number, ink: string, heart: string) => { g.fillStyle = ink; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + Math.cos(i * Math.PI / 3 + Math.PI / 6) * r * 0.62, y + Math.sin(i * Math.PI / 3 + Math.PI / 6) * r * 0.62, r * 0.4, 0, 7); g.fill() } g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.fill(); g.fillStyle = heart; g.beginPath(); g.arc(x, y, r * 0.29, 0, 7); g.fill() }
  g.fillStyle = LIME; g.fillRect(0, 0, 1080, 1350); g.textBaseline = 'middle'; g.textAlign = 'left'
  flower(1010, 40, 230, '#c6ec58', LIME)
  write(info.city.toUpperCase(), 60, 122, 150, 780, INK)
  // The print, a little crooked and with tape.
  g.save(); g.translate(540, 622); g.rotate(-0.022); g.fillStyle = INK; g.fillRect(-478, -414, 980, 852); g.fillStyle = PAPER; g.fillRect(-492, -430, 984, 856)
  const w = 940, h = 812, k = Math.max(w / shot.width, h / shot.height), sw = w / k, sh = h / k; g.imageSmoothingQuality = 'high'; g.drawImage(shot, (shot.width - sw) / 2, Math.max(0, (shot.height - sh) * 0.5), sw, sh, -w / 2, -408, w, h)
  g.fillStyle = PINK; for (const [x, a] of [[-430, -0.7], [430, 0.7]] as const) { g.save(); g.translate(x, -420); g.rotate(a); g.fillRect(-90, -24, 180, 48); g.restore() }
  g.restore()
  write(info.title, 60, 1130, 70, 960, INK)
  g.fillStyle = INK; g.fillRect(0, 1186, 1080, 164); write(info.line, 60, 1232, 46, 960, LIME)
  write(info.trophies.length ? info.trophies.join(' · ') : 'Idle Studio · EL LOCAL', 60, 1290, 32, 700, PAPER); g.textAlign = 'right'; write('danzcollectiveapp.vercel.app', 1020, 1290, 26, 300, PAPER)
  return c
}
export type Shared = 'shared' | 'saved' | 'cancelled' | 'failed'
/** The picture where the phone can send files; elsewhere it is downloaded and the link is copied. */
export async function sharePhoto(picture: HTMLCanvasElement, text: string): Promise<Shared> {
  const url = location.origin + GAME_PATH, blob = await new Promise<Blob | null>(done => picture.toBlob(done, 'image/jpeg', 0.9)); if (!blob) return 'failed'
  const file = new File([blob], 'el-local.jpg', { type: 'image/jpeg' })
  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file], text: `${text} ${url}` }); return 'shared' } catch (e) { if ((e as Error)?.name === 'AbortError') return 'cancelled' }
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'el-local.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); await navigator.clipboard?.writeText(`${text} ${url}`).catch(() => {}); return 'saved' } catch { return 'failed' }
}
