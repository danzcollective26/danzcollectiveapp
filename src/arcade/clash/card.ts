/** TEKNO K.O. — the picture for stories: the winner in 3D at the place of the fight, 1080×1920, painted in the phone. */
import type { Wear } from './club'
import { FIGHTERS, fighterArt, fighterFace, type FighterDef } from './fighters'
import { loadCrowd } from './pictures'
import type { ClashStageName } from './scenery'

type FighterId = FighterDef['id']
export interface Card { who: FighterId; /** Whom they beat. */ over: FighterId | null; place: ClashStageName; /** Small sign on top: mode, stars, rung... */ tag: string; quote: string; /** Line under the name when nobody was beaten. */ line?: string; /** Colour and pose they have earned. */ wear?: Wear | null; /** What a long streak gives: a name and the frame. */ seal?: { name: string; frame: readonly string[] } | null }
export const CARD_SIZE = [1080, 1920] as const
const [W, H] = CARD_SIZE, FONT = '"Clash Anton",Impact,"Arial Black",Arial,sans-serif'
const load = (src: string) => new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src })

/** Biggest size, up to `size`, at which the text fits in one line. */
function fitted(g: CanvasRenderingContext2D, text: string, width: number, size: number) {
  g.font = `${size}px ${FONT}`; const w = g.measureText(text).width
  return w > width ? Math.floor(size * width / w) : size
}
function word(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, shade = '#0b0b0f') {
  g.font = `${size}px ${FONT}`; const drop = Math.max(4, size * 0.05)
  g.fillStyle = shade; g.fillText(text, x + drop, y + drop); g.fillStyle = color; g.fillText(text, x, y)
}
/** At most three lines. */
function lines(g: CanvasRenderingContext2D, text: string, width: number) {
  const out = ['']
  for (const w of text.split(' ')) { const next = `${out[out.length - 1]} ${w}`.trim(); if (g.measureText(next).width > width && out[out.length - 1]) out.push(w); else out[out.length - 1] = next }
  return out.slice(0, 3)
}

export async function paintCard({ who, over, place, tag, quote, line, wear, seal }: Card): Promise<Blob | null> {
  const canvas = document.createElement('canvas'); [canvas.width, canvas.height] = CARD_SIZE
  const g = canvas.getContext('2d'); if (!g) return null
  const f = FIGHTERS[who], where = `${window.location.origin}/tekno`, [rival, qr] = await Promise.all([over ? load(fighterFace(over)) : null, import('qrcode').then(q => q.default.toDataURL(where, { margin: 1, width: 200, color: { dark: '#0b0b0f', light: '#ffffff' } })).then(load).catch(() => null), document.fonts?.load('40px "Clash Anton"').catch(() => undefined)])
  g.fillStyle = '#0b0b0f'; g.fillRect(0, 0, W, H)
  // The champion with the place behind; a phone that cannot do it gets the drawing.
  let solid = false
  try {
    const [{ createPodium }, { loadSculpts }] = await Promise.all([import('./podium3d'), import('./sculpt3d')]); await Promise.all([loadSculpts([who]), loadCrowd(place)])
    const podium = createPodium(document.createElement('div'), { fighters: [who], wear, pose: 'win', place, reduced: false, size: [W, H] })
    if (podium) { g.drawImage(podium.picture(), 0, 0); podium.destroy(); solid = true }
  } catch { /* The drawing below. */ }
  if (!solid) {
    const back = g.createLinearGradient(0, 0, W, 1500); back.addColorStop(0, f.color); back.addColorStop(1, '#0b0b0f'); g.fillStyle = back; g.fillRect(0, 0, W, 1500)
    const art = await load(fighterArt(who)); if (art) { const h = 1180, w = h * art.width / art.height; g.drawImage(art, (W - w) / 2, 330, w, h) }
  }
  const top = g.createLinearGradient(0, 0, 0, 460); top.addColorStop(0, '#0b0b0fe6'); top.addColorStop(1, '#0b0b0f00'); g.fillStyle = top; g.fillRect(0, 0, W, 460)
  const low = g.createLinearGradient(0, 990, 0, 1390); low.addColorStop(0, '#0b0b0f00'); low.addColorStop(0.75, '#0b0b0fd9'); low.addColorStop(1, '#0b0b0f'); g.fillStyle = low; g.fillRect(0, 990, W, H - 990)
  // Stories cover the first and last stretch with their own buttons, so nothing important goes there.
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `112px ${FONT}`
  const a = 'TEKNO ', wa = g.measureText(a).width, x0 = (W - wa - g.measureText('K.O.').width) / 2
  word(g, a, x0, 250, 112, '#f7f3ea', '#ff2f6d'); word(g, 'K.O.', x0 + wa, 250, 112, '#4ad4ff')
  g.textAlign = 'center'; g.font = '900 34px system-ui,sans-serif'; const wide = g.measureText(tag).width + 56
  g.fillStyle = '#ffd23f'; g.fillRect((W - wide) / 2, 290, wide, 62); g.fillStyle = '#0b0b0f'; g.fillText(tag, W / 2, 333)
  const size = fitted(g, f.name, 960, 210); word(g, f.name, W / 2, 1330, size, '#ffffff', f.color)
  if (over) {
    const text = `LE GANA A ${FIGHTERS[over].name}`, s = fitted(g, text, 780, 72); g.font = `${s}px ${FONT}`
    const w = g.measureText(text).width, x = (W - w - 140) / 2
    if (rival) { g.save(); g.filter = 'grayscale(1)'; g.drawImage(rival, x, 1366, 116, 116); g.restore(); g.strokeStyle = '#ff2f6d'; g.lineWidth = 8; g.strokeRect(x, 1366, 116, 116); g.beginPath(); g.moveTo(x + 14, 1380); g.lineTo(x + 102, 1468); g.moveTo(x + 102, 1380); g.lineTo(x + 14, 1468); g.stroke() }
    g.textAlign = 'left'; word(g, text, x + 140, 1450, s, '#ffd23f'); g.textAlign = 'center'
  } else if (line) word(g, line, W / 2, 1450, fitted(g, line, 960, 72), '#ffd23f')
  g.font = 'italic 700 42px system-ui,sans-serif'; g.fillStyle = '#f7f3ea'
  g.textAlign = 'left'; lines(g, `«${quote}»`, qr ? 690 : 940).forEach((l, i) => g.fillText(l, 70, 1560 + i * 52))
  g.font = '900 34px system-ui,sans-serif'; g.fillStyle = '#ffd23f'; g.fillText('¿TE ATREVES? ENTRA Y PELEA', 70, 1734)
  const address = where.replace(/^https?:\/\//, ''); g.fillStyle = '#f7f3ea'; g.font = `800 ${Math.min(34, Math.floor(34 * 690 / Math.max(1, (g.font = '800 34px system-ui,sans-serif', g.measureText(address).width))))}px system-ui,sans-serif`; g.fillText(address, 70, 1782)
  if (qr) { g.imageSmoothingEnabled = false; g.drawImage(qr, 806, 1520, 204, 204); g.imageSmoothingEnabled = true; g.font = '900 28px system-ui,sans-serif'; g.fillStyle = '#ffd23f'; g.textAlign = 'center'; g.fillText('ESCANEA', 908, 1762) }
  if (seal) {
    const edge = g.createLinearGradient(0, 0, W, H); seal.frame.forEach((c, i) => edge.addColorStop(seal.frame.length > 1 ? i / (seal.frame.length - 1) : 0, c))
    g.strokeStyle = edge; g.lineWidth = 22; g.strokeRect(11, 11, W - 22, H - 22)
    g.textAlign = 'center'; g.font = `40px ${FONT}`; const w = g.measureText(seal.name).width + 44; g.fillStyle = edge; g.fillRect((W - w) / 2, 0, w, 74); g.fillStyle = '#0b0b0f'; g.fillText(seal.name, W / 2, 54)
  }
  return new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.9))
}
