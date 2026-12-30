import { FONT, INK, PAPER, ACID, PINK, flower, paint } from './pieces3d.ts'

/** Everything printed in LA MALETA: the wall of old posters, the lid, the tapes and the stickers. All painted here, no image files. */
type G = CanvasRenderingContext2D
const random = (seed: number) => () => (seed = seed * 16807 % 2147483647) / 2147483647

/** Halftone: dots on a 45 degree grid; `ink(x, y)` from 0 to 1 says how much. */
function halftone(g: G, x: number, y: number, w: number, h: number, step: number, color: string, ink: (u: number, v: number) => number) {
  g.fillStyle = color
  for (let row = 0; row * step / 2 < h; row++) for (let col = 0; col * step < w; col++) {
    const px = col * step + (row % 2 ? step / 2 : 0), py = row * step / 2, k = Math.min(1, Math.max(0, ink(px / w, py / h))); if (k < .04) continue
    g.beginPath(); g.arc(x + px, y + py, step * .37 * Math.sqrt(k), 0, 7); g.fill()
  }
}
/** A sheet of paper with a torn edge. */
function torn(g: G, x: number, y: number, w: number, h: number, a: number, fill: string, draw?: () => void, seed = 5, edge = PAPER) {
  const rnd = random(seed), sides: [number, number][] = [], n = 13
  for (const [x0, y0, x1, y1] of [[-w / 2, -h / 2, w / 2, -h / 2], [w / 2, -h / 2, w / 2, h / 2], [w / 2, h / 2, -w / 2, h / 2], [-w / 2, h / 2, -w / 2, -h / 2]]) for (let i = 0; i < n; i++) sides.push([x0 + (x1 - x0) * i / n + (rnd() - .5) * 13, y0 + (y1 - y0) * i / n + (rnd() - .5) * 13])
  const path = () => { g.beginPath(); sides.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath() }
  g.save(); g.translate(x, y); g.rotate(a); path(); g.fillStyle = edge; g.fill(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = edge; g.stroke(); path(); g.clip(); g.fillStyle = fill; g.fillRect(-w, -h, w * 2, h * 2); draw?.(); g.restore()
}
export function sticker(g: G, x: number, y: number, a: number, w: number, h: number, back: string, ink: string, text: string, size: number) {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = INK; g.beginPath(); g.roundRect(-w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 16); g.fill(); g.fillStyle = PAPER; g.beginPath(); g.roundRect(-w / 2 - 9, -h / 2 - 9, w + 18, h + 18, 12); g.fill(); g.fillStyle = back; g.fillRect(-w / 2, -h / 2, w, h)
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${FONT}`; g.fillText(text, 0, size * .05); g.restore()
}
/** Poster lettering: slanted, ink outline and a hard pink shadow. */
export function lettering(g: G, text: string, x: number, y: number, size: number, color: string, shadow: string, slant = -.14) {
  g.save(); g.translate(x, y); g.transform(1, -.05, slant, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${FONT}`; g.lineJoin = 'round'
  g.strokeStyle = shadow; g.lineWidth = size * .3; g.strokeText(text, size * .05, size * .07); g.strokeStyle = INK; g.lineWidth = size * .19; g.strokeText(text, 0, 0); g.fillStyle = color; g.fillText(text, 0, 0); g.restore()
}

/** The wall: layers of torn posters, dark enough to stay behind. */
export const wall = () => paint(1024, 1536, g => {
  g.fillStyle = INK; g.fillRect(0, 0, 1024, 1536)
  const crowd = (w: number, h: number, seed: number) => { halftone(g, -w / 2, -h / 2, w, h, 13, '#7b3fd1', (_, v) => .95 - v * .9); g.fillStyle = INK; const rnd = random(seed); for (let i = 0; i < 16; i++) { const x = -w / 2 + (i + .5) * w / 16, r = 20 + rnd() * 9, y = h * .27 + rnd() * h * .12; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillRect(x - r * 1.3, y + r * .7, r * 2.6, h); if (rnd() > .45) { g.save(); g.translate(x + r, y + r); g.rotate((rnd() - .3) * .7); g.beginPath(); g.roundRect(-7, -r * 3.6, 14, r * 4, 7); g.fill(); g.restore() } } }
  // It repeats sideways: whatever crosses one edge comes back on the other.
  const stick = (...[c, x, ...rest]: Parameters<typeof torn>) => { for (const side of [-1024, 0, 1024]) torn(c, x + side, ...rest) }
  stick(g, 170, 190, 420, 520, -.07, '#2c1550', () => crowd(420, 520, 3), 3); stick(g, 830, 150, 470, 420, .05, PINK, () => { halftone(g, -235, -210, 470, 420, 16, INK, (u, v) => .15 + u * .5 + v * .4); lettering(g, 'DANZ', 0, 30, 170, PAPER, INK) }, 11)
  stick(g, 520, 420, 380, 460, .03, PAPER, () => { flower(g, 0, -20, 340, INK, null, 5); g.fillStyle = INK; g.fillRect(-160, 176, 320, 12) }, 17); stick(g, 120, 720, 360, 440, .06, '#b9dd12', () => { halftone(g, -180, -220, 360, 440, 15, INK, (u, v) => v * .8 + u * .1 - .1); flower(g, 40, 20, 420, INK, null, 6) }, 23)
  stick(g, 880, 640, 400, 520, -.05, '#2c1550', () => crowd(400, 520, 29), 31); stick(g, 540, 900, 520, 420, -.03, INK, () => { halftone(g, -260, -210, 520, 420, 14, '#4d2794', (u, v) => 1 - Math.hypot(u - .5, v - .5) * 1.7); lettering(g, '06:00', 0, 0, 150, '#b9dd12', '#4d2794') }, 37, '#8d7f6c')
  stick(g, 140, 1160, 420, 420, -.04, PINK, () => { halftone(g, -210, -210, 420, 420, 15, INK, (_, v) => .2 + v * .8); flower(g, -20, -40, 300, PAPER, null, 6) }, 41); stick(g, 860, 1130, 440, 440, .06, PAPER, () => { halftone(g, -220, -220, 440, 440, 15, INK, (u, v) => u * v * 1.1); lettering(g, 'DANZ', 0, -40, 140, PINK, PAPER) }, 43)
  // Dirt, folds and strips of tape.
  const rnd = random(77); for (let i = 0; i < 2600; i++) { g.fillStyle = i % 3 ? '#120e1655' : '#f6e9d222'; g.fillRect(rnd() * 1024, rnd() * 1536, 1 + rnd() * 3, 1 + rnd() * 3) }
  for (const [x, y, a, w, c] of [[330, 160, -.5, 170, PINK], [700, 380, .4, 150, '#b9dd12'], [300, 960, .2, 190, PINK], [760, 860, -.3, 160, PAPER]] as const) { g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = .9; g.fillStyle = c; g.fillRect(-w / 2, -17, w, 34); g.restore() }
  // Everything goes back into the dark, and the centre more than the sides.
  g.fillStyle = '#120e16a8'; g.fillRect(0, 0, 1024, 1536); const v = g.createLinearGradient(0, 0, 0, 1536); v.addColorStop(0, '#120e16e6'); v.addColorStop(.16, '#120e1699'); v.addColorStop(.45, '#120e1600'); v.addColorStop(1, '#120e16b0'); g.fillStyle = v; g.fillRect(0, 0, 1024, 1536)
})

/** Stage boards with a pool of printed light, fading into ink. */
export const boards = () => paint(1024, 512, g => {
  g.fillStyle = '#1b1422'; g.fillRect(0, 0, 1024, 512); for (let y = 0; y < 512; y += 46) { g.fillStyle = y / 46 % 2 ? '#211829' : '#1d1525'; g.fillRect(0, y, 1024, 44); g.fillStyle = '#0c090f'; g.fillRect(0, y + 43, 1024, 3); for (let x = (y * 7) % 300; x < 1024; x += 300) g.fillRect(x, y, 3, 44) }
  halftone(g, 100, 40, 824, 430, 13, '#5a2c9e', (u, v) => 1 - Math.hypot((u - .5) * 2, (v - .45) * 2.2) * 1.05)
  const v = g.createRadialGradient(512, 230, 120, 512, 256, 540); v.addColorStop(0, '#120e1600'); v.addColorStop(1, '#120e16'); g.fillStyle = v; g.fillRect(0, 0, 1024, 512)
})

/** Inside of the lid. The lower half stays clear: that is where the held piece travels. */
export const lidInside = (base: string, line: string, hour = '06:00') => paint(1024, 500, g => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 500); g.save(); g.lineWidth = 9; g.strokeStyle = line; for (let x = -500; x < 1100; x += 74) { g.beginPath(); g.moveTo(x, 510); g.lineTo(x + 510, 0); g.stroke() } g.restore()
  const v = g.createLinearGradient(0, 0, 0, 500); v.addColorStop(0, '#120e1600'); v.addColorStop(1, '#120e1688'); g.fillStyle = v; g.fillRect(0, 0, 1024, 500)
  g.save(); g.translate(512, 104); g.rotate(-.03); g.fillStyle = INK; g.beginPath(); g.roundRect(-150, -72, 300, 144, 26); g.fill(); g.lineWidth = 8; g.strokeStyle = ACID; g.beginPath(); g.roundRect(-136, -58, 272, 116, 18); g.stroke(); g.fillStyle = ACID; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `92px ${FONT}`; g.fillText(hour, 0, 6); g.restore()
  sticker(g, 186, 100, -.09, 230, 78, ACID, INK, 'FRÁGIL (YO)', 38); sticker(g, 836, 104, .08, 250, 72, PINK, PAPER, 'NO ES EQUIPAJE', 32)
})

export const plate = () => paint(1024, 200, g => {
  const rnd = random(9), edge = (x: number) => { for (let y = 0; y <= 200; y += 14) g.lineTo(x + (rnd() - .5) * 18, y) }; g.beginPath(); g.moveTo(16, 0); edge(16); g.lineTo(1008, 200); for (let y = 200; y >= 0; y -= 14) g.lineTo(1008 + (rnd() - .5) * 18, y); g.closePath(); g.fillStyle = PAPER; g.fill(); g.globalAlpha = .05; g.fillStyle = INK; for (let x = 0; x < 1024; x += 7) g.fillRect(x, 0, 2, 200); g.globalAlpha = 1
  flower(g, 118, 100, 140, INK, ACID, 7); flower(g, 906, 100, 140, INK, PINK, 7); g.save(); g.translate(512, 106); g.transform(1, 0, -.12, 1, 0, 0); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `132px ${FONT}`; g.fillText('LA MALETA', 0, 0); g.restore()
})

/** The tape that marks how high you can pack, and the same tape when it is about to go wrong. */
export const tape = () => paint(1536, 96, g => { g.fillStyle = ACID; g.fillRect(0, 0, 1536, 96); g.fillStyle = INK; for (const s of [0, 1]) for (let i = 0; i < 7; i++) { const x = s ? 1536 - i * 56 : i * 56; g.beginPath(); for (const [dx, y] of [[0, 96], [26, 96], [66, 0], [40, 0]]) g.lineTo(x + (s ? -dx : dx), y); g.fill() } g.textBaseline = 'middle'; g.font = `76px ${FONT}`; g.textAlign = 'center'; g.fillText('HASTA AQUÍ CIERRA', 768, 52) })
/** The chain a low roof hangs from, one link per tile. */
export const links = () => paint(64, 96, g => { g.lineWidth = 20; g.strokeStyle = INK; const link = () => { g.beginPath(); g.roundRect(16, 4, 32, 60, 16); g.stroke(); g.beginPath(); g.moveTo(32, 62); g.lineTo(32, 96); g.stroke() }; link(); g.lineWidth = 10; g.strokeStyle = PAPER; link() })
export const stripes = () => paint(128, 64, g => { g.fillStyle = PAPER; g.fillRect(0, 0, 128, 64); g.fillStyle = INK; for (const x of [-64, 0, 64, 128]) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 32, 64); g.lineTo(x + 96, 0); g.lineTo(x + 64, 0); g.fill() } })
export const dashes = () => paint(16, 64, g => { g.fillStyle = INK; g.beginPath(); g.roundRect(0, 3, 16, 42, 8); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(3, 6, 10, 36, 5); g.fill() })
export const flowerSticker = (back: string) => paint(128, 128, g => { flower(g, 64, 64, 122, INK, INK, 12); flower(g, 64, 64, 112, INK, back, 6) })
/** The poster burst of a fusion: white here, tinted by the stage; the ink edge stays ink. */
export const pow = () => paint(512, 512, g => {
  const star = (k: number, color: string) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, r = (i % 2 ? 178 : 232 + (i * 37 % 5) * 5) * k; g.lineTo(256 + Math.cos(a) * r, 256 + Math.sin(a) * r) } g.closePath(); g.fill() }
  star(1, INK); star(.93, '#ffffff')
})
export const rays = () => paint(512, 512, g => { g.fillStyle = '#fff'; g.save(); g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.moveTo(256, 256); g.arc(256, 256, 256, a, a + Math.PI / 16) } g.clip(); g.fillRect(0, 0, 512, 512); g.restore(); g.globalCompositeOperation = 'destination-in'; const r = g.createRadialGradient(256, 256, 60, 256, 256, 256); r.addColorStop(0, '#000'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 512, 512) })
export const metal = () => paint(64, 256, g => { const rnd = random(4); g.fillStyle = '#c9cdd6'; g.fillRect(0, 0, 64, 256); for (let i = 0; i < 90; i++) { g.fillStyle = rnd() > .5 ? '#ffffff30' : '#6d728033'; g.fillRect(rnd() * 64, 0, 1, 256) } })
/** Arrows of the belt, one per tile: they point right and the stage slides them. */
export const chevrons = () => paint(128, 128, g => {
  g.fillStyle = INK; g.fillRect(0, 0, 128, 128); g.strokeStyle = ACID; g.lineWidth = 26; g.lineJoin = 'miter'
  g.beginPath(); g.moveTo(36, 14); g.lineTo(88, 64); g.lineTo(36, 114); g.stroke()
})
/** The front of the box of LA BOLA: a flower between two arrows that point into it. */
export const boxSign = () => paint(256, 128, g => {
  flower(g, 128, 64, 96, INK, PAPER, 7); g.fillStyle = INK
  for (const x of [32, 224]) { g.beginPath(); g.moveTo(x - 24, 48); g.lineTo(x + 24, 48); g.lineTo(x, 92); g.fill() }
})

/** The front of the small box: a ball goes up one colour in it. */
export const smallSign = () => paint(256, 160, g => {
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `74px ${FONT}`; g.fillText('SUBE', 128, 84)
  for (const x of [26, 230]) { g.beginPath(); g.moveTo(x - 22, 106); g.lineTo(x + 22, 106); g.lineTo(x, 50); g.fill() }
})

/** The outside of the lid, seen only when the case shuts: the band's stencil and what the road has stuck on it. */
export const lidOutside = () => paint(1024, 1024, g => {
  g.fillStyle = '#211b27'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#2c2433'; for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) { g.beginPath(); g.arc(x * 26 + y % 2 * 13, y * 26, 4.5, 0, 7); g.fill() }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  const write = (text: string, x: number, y: number, size: number, a: number, ink: string, line: number, most = 900) => { g.save(); g.translate(x, y); g.rotate(a); let n = size; do g.font = `${n}px ${FONT}`; while (g.measureText(text).width > most && (n -= 6) > 20); g.strokeStyle = PINK; g.lineWidth = line; g.strokeText(text, 7, 10); g.strokeStyle = INK; g.strokeText(text, 0, 0); g.fillStyle = ink; g.fillText(text, 0, 0); g.restore() }
  const label = (text: string, x: number, y: number, w: number, a: number, paper: string, ink: string) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = INK; g.fillRect(-w / 2 - 6, -46, w + 12, 92); g.fillStyle = paper; g.fillRect(-w / 2, -40, w, 80); g.fillStyle = ink; let n = 60; do g.font = `${n}px ${FONT}`; while (g.measureText(text).width > w - 30 && (n -= 3) > 16); g.fillText(text, 0, 3); g.restore() }
  g.save(); g.translate(512, 380); g.rotate(-.12); flower(g, 0, 0, 600, INK, ACID, 5, INK); g.restore()
  write('LA MALETA', 512, 420, 230, -.05, PAPER, 40)
  label('DANZ COLLECTIVE', 512, 610, 460, -.03, PAPER, INK); label('FRÁGIL (YO)', 235, 770, 300, .09, ACID, INK); label('NO ES EQUIPAJE', 760, 780, 380, -.07, PINK, PAPER); label('SI SUENA, NO ABRIR', 500, 905, 520, .02, PAPER, INK)
})
