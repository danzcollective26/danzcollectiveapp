/** Result of a session as a 1080×1350 picture with a link that opens the same table with the score to beat. */
import type { TableDef } from './tables'

export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed'
export const challengeLink = (table: string, score: number, origin = window.location.origin) => `${origin}/?seccion=arcade&juego=pinball&mesa=${encodeURIComponent(table)}&reto=${Math.max(1, Math.floor(score))}`
const ART: Record<string, string> = { antro: '/arcade/pinball-antro.webp', amazonia: '/arcade/pinball-amazonia.webp', shango: '/arcade/pinball-shango.webp' }
const load = (src: string) => new Promise<HTMLImageElement | null>(done => { const img = new Image(); img.onload = () => done(img); img.onerror = () => done(null); img.src = src })

export async function drawCard(def: TableDef, score: number, rank: string, feat: string): Promise<Blob | null> {
  const [{ fontsFor, loadTableFonts }, art] = await Promise.all([import('./fonts'), load(ART[def.id] ?? '/arcade/twohandsjokano-cover.webp')])
  await loadTableFonts(def.id)
  const F = fontsFor(def.id), c = document.createElement('canvas'); c.width = 1080; c.height = 1350
  const g = c.getContext('2d'); if (!g) return null
  const base = `#${def.palette.base.toString(16).padStart(6, '0')}`
  g.fillStyle = base; g.fillRect(0, 0, 1080, 1350)
  if (art) { const k = Math.max(1080 / art.width, 900 / art.height); g.drawImage(art, (1080 - art.width * k) / 2, (900 - art.height * k) / 2, art.width * k, art.height * k) }
  const shade = g.createLinearGradient(0, 380, 0, 900); shade.addColorStop(0, `${base}00`); shade.addColorStop(1, base); g.fillStyle = shade; g.fillRect(0, 380, 1080, 970)
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const line = (text: string, y: number, size: number, font: string, color: string) => { let s = size; do { g.font = font.replace('#', String(s)); s -= 4 } while (g.measureText(text).width > 960 && s > 24); g.fillStyle = color; g.fillText(text, 540, y) }
  line(def.name, 800, 130, `${F.displayWeight} #px ${F.display}`, def.palette.css)
  line(score.toLocaleString('es-ES'), 960, 170, '900 #px Impact, "Arial Narrow", system-ui, sans-serif', '#ffffff')
  line([rank, feat].filter(Boolean).join(' · '), 1085, 46, '800 #px system-ui, sans-serif', '#f3f0e8')
  line('¿LO SUPERAS?', 1195, 64, '900 #px system-ui, sans-serif', def.palette.css)
  line('PINBALL · DANZ COLLECTIVE', 1290, 32, '800 #px system-ui, sans-serif', '#cfcabd')
  return new Promise(done => c.toBlob(done, 'image/png'))
}
/** Call it from a tap. With a picture where the phone takes files, with the text and the link everywhere else. */
export async function shareScore(def: TableDef, score: number, picture: Blob | null): Promise<ShareResult> {
  const url = challengeLink(def.id, score), text = `${score.toLocaleString('es-ES')} en ${def.name}. ¿Lo superas?`
  const file = picture && new File([picture], `pinball-${def.id}.png`, { type: 'image/png' })
  if (typeof navigator.share === 'function') try {
    if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `${text} ${url}` }); else await navigator.share({ text, url })
    return 'shared'
  } catch (e) { if ((e as Error)?.name === 'AbortError') return 'cancelled' }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copied' } catch { return 'failed' }
}
