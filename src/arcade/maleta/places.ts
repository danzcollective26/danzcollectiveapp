import { FONT, flower, INK, PAPER, paint } from './pieces3d.ts'

/**
 * Where the case is opened: every zone of LA BOLA and every kind of gig of LA GIRA is a different place, printed on the inside of the case, with
 * its own colour on the wall behind. Three tones of one ink and one dim accent, so the pieces are always the brightest thing you see.
 */
export type PlaceId = 'cola' | 'escalera' | 'barra' | 'pista' | 'ventilador' | 'seis' | 'casa' | 'nave' | 'aire' | 'festival'
export type Place = {
  id: PlaceId
  /** Colour of the foam, of the wall of posters and of the lid with its grooves. */
  foam: string; wall: string; lid: readonly [string, string]
  /** Semitones the theme goes up or down here. */
  key: number
  /** Something that turns: the blades of the fan, the lights of the floor or the rays of the sun, with its centre in case units. */
  turn?: { kind: 'blades' | 'lights' | 'rays'; x: number; y: number; size: number; speed: number; color: string; opacity: number }
}
export const PLACES: Readonly<Record<PlaceId, Place>> = {
  cola: { id: 'cola', foam: '#1f3a7d', wall: '#7fa0ff', lid: ['#182d63', '#142656'], key: 0 },
  escalera: { id: 'escalera', foam: '#3f6b1c', wall: '#c9ff6a', lid: ['#30541a', '#294816'], key: -2 },
  barra: { id: 'barra', foam: '#8a3a12', wall: '#ffb066', lid: ['#6d2d0f', '#5f270c'], key: 3 },
  pista: { id: 'pista', foam: '#8b1560', wall: '#ff7cc4', lid: ['#6d114c', '#5e0e41'], key: 5, turn: { kind: 'lights', x: 5, y: 10.2, size: 17, speed: .22, color: '#ff9ad6', opacity: .3 } },
  ventilador: { id: 'ventilador', foam: '#14605f', wall: '#7ff0e6', lid: ['#104b4a', '#0d403f'], key: -4, turn: { kind: 'blades', x: 5, y: 6.2, size: 7.4, speed: 1.1, color: '#0a3938', opacity: .95 } },
  seis: { id: 'seis', foam: '#b04a1e', wall: '#ffc58a', lid: ['#8c3a18', '#7a3214'], key: 7, turn: { kind: 'rays', x: 5, y: 4.2, size: 19, speed: .1, color: '#ffd27a', opacity: .3 } },
  casa: { id: 'casa', foam: '#7a5a1c', wall: '#ffd98a', lid: ['#604717', '#533d13'], key: 0 },
  nave: { id: 'nave', foam: '#3b3f63', wall: '#aab2ff', lid: ['#2f3250', '#282b45'], key: -2 },
  aire: { id: 'aire', foam: '#1a7396', wall: '#8fe4ff', lid: ['#155b77', '#124e66'], key: 5, turn: { kind: 'rays', x: 7.6, y: 9.4, size: 12, speed: .08, color: '#fff0a8', opacity: .24 } },
  festival: { id: 'festival', foam: '#6d1f8c', wall: '#e79bff', lid: ['#56186f', '#4a145f'], key: 3, turn: { kind: 'lights', x: 5, y: 9.6, size: 18, speed: -.16, color: '#ffd257', opacity: .26 } },
}
/** One per zone of LA BOLA, in order, and one per gig of LA GIRA. */
/** At what time you play in each gig, when it is not until six. */
export const GIG_HOURS: Partial<Record<number, string>> = { 12: '16:00' }
export const ZONE_PLACES: readonly PlaceId[] = ['cola', 'escalera', 'barra', 'pista', 'ventilador', 'seis']
export const GIG_PLACES: readonly PlaceId[] = ['casa', 'casa', 'barra', 'festival', 'nave', 'escalera', 'aire', 'cola', 'aire', 'pista', 'aire', 'casa', 'festival', 'aire', 'seis']
/** LA MALETA DE HOY opens somewhere else every day. */
export const placeOfDay = (day: number): PlaceId => { const all = Object.keys(PLACES) as PlaceId[]; return all[day % all.length] }
/** LIBRE opens with your own case and the night moves on every NIGHT pieces; with obstacles, every obstacle is in its own place. */
export const NIGHT = 20
export const nightAt = (drops: number, change = 0): { place: PlaceId | null; hour: string; stop: number } => {
  if (change) { const stop = Math.floor(drops / change) % ZONE_PLACES.length; return { place: ZONE_PLACES[stop], hour: '06:00', stop } }
  const stop = Math.min(ZONE_PLACES.length, Math.floor(drops / NIGHT)); return { place: stop ? ZONE_PLACES[stop - 1] : null, hour: `0${stop}:00`, stop }
}
/** The clock of the lid: LA BOLA starts at midnight and its sixty levels end at six in the morning. */
export const hourOf = (level: number) => { const m = (level + 1) * 6; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }

type G = CanvasRenderingContext2D
const W = 800, H = 960
const mix = (a: string, b: string, k: number) => { const n = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16); return `#${[0, 1, 2].map(i => Math.round(n(a, i) + (n(b, i) - n(a, i)) * k).toString(16).padStart(2, '0')).join('')}` }
const poly = (g: G, color: string, points: readonly number[]) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]); g.closePath(); g.fill() }
const box = (g: G, color: string, x: number, y: number, w: number, h: number, r = 0) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
const disc = (g: G, color: string, x: number, y: number, r: number) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
const print = (g: G, color: string, text: string, x: number, y: number, size: number, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = color; g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 0); g.restore() }
const person = (g: G, color: string, x: number, y: number, k: number, arm = 0) => { disc(g, color, x, y - 120 * k, 30 * k); box(g, color, x - 42 * k, y - 84 * k, 84 * k, 260 * k, 34 * k); if (arm) { g.save(); g.translate(x + arm * 30 * k, y - 66 * k); g.rotate(arm * .32); box(g, color, -11 * k, -130 * k, 22 * k, 150 * k, 11 * k); g.restore() } }

const DRAW: Record<PlaceId, (g: G, dark: string, base: string, light: string, glow: string) => void> = {
  // The street: the only door with light, the rope and everybody who is not on the list.
  cola(g, dark, base, light, glow) {
    for (let y = 0; y < 640; y += 40) for (let x = y / 40 % 2 * -45; x < W; x += 90) box(g, mix(base, dark, .35), x + 2, y + 2, 86, 36, 3)
    box(g, dark, 250, 190, 300, 500, 8); poly(g, mix(base, glow, .3), [300, 240, 500, 240, 500, 690, 300, 690]); poly(g, mix(base, glow, .14), [300, 690, 500, 690, 690, H, 110, H]); box(g, dark, 230, 120, 340, 84, 10); print(g, light, 'DANZ', 400, 166, 74)
    box(g, mix(base, dark, .6), 0, 690, W, 12); person(g, dark, 640, 560, 1.15); person(g, dark, 735, 580, 1); person(g, dark, 60, 570, 1.1); person(g, dark, 160, 590, .95)
    g.strokeStyle = light; g.lineWidth = 12; g.beginPath(); g.moveTo(210, 700); g.quadraticCurveTo(260, 790, 330, 700); g.moveTo(470, 700); g.quadraticCurveTo(540, 790, 590, 700); g.stroke(); for (const x of [210, 330, 470, 590]) { box(g, light, x - 7, 670, 14, 170, 5); disc(g, light, x, 668, 15) }
  },
  // The way down to the toilets: always down.
  escalera(g, dark, base, light) {
    for (let y = 0; y < H; y += 64) for (let x = 0; x < W; x += 64) box(g, mix(base, dark, (x + y) / 64 % 2 ? .22 : .34), x + 2, y + 2, 60, 60, 4)
    for (let i = 0; i < 8; i++) { const y = 330 + i * 80, x = 90 + i * 82; poly(g, mix(dark, base, i / 12), [x, y, W, y, W, y + 80, x, y + 80]); box(g, light, x, y, W - x, 9) }
    g.strokeStyle = dark; g.lineWidth = 26; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 120); g.lineTo(760, 822); g.stroke(); for (let i = 0; i < 6; i++) box(g, dark, 90 + i * 124, 170 + i * 121, 14, 190)
    g.save(); g.translate(610, 170); g.rotate(.76); box(g, light, -120, -34, 170, 68, 6); poly(g, light, [40, -74, 130, 0, 40, 74]); g.restore()
  },
  // Shelves and bottles, and three lamps over the counter.
  barra(g, dark, base, light, glow) {
    for (let x = 0; x < W; x += 80) box(g, mix(base, dark, x / 80 % 2 ? .28 : .4), x, 0, 78, H)
    const shapes = [[34, 120], [44, 96], [28, 140], [50, 84], [36, 112], [30, 132]]
    for (const [row, y] of [330, 540, 750].entries()) { for (let i = 0; i < 12; i++) { const [w, h] = shapes[(i * 5 + row * 2) % 6], x = 34 + i * 63; box(g, i % 4 === row ? mix(base, glow, .34) : dark, x - w / 2 + 20, y - h, w, h, 9); box(g, i % 4 === row ? mix(base, glow, .34) : dark, x + 20 - w * .19, y - h - 40, w * .38, 46, 5) } box(g, light, 0, y, W, 13) }
    box(g, dark, 0, 850, W, 110); box(g, light, 0, 850, W, 14)
    for (const x of [150, 400, 650]) { box(g, dark, x - 3, 0, 6, 70); poly(g, mix(base, glow, .16), [x - 60, 140, x + 60, 140, x + 170, 420, x - 170, 420]); poly(g, dark, [x - 22, 66, x + 22, 66, x + 66, 142, x - 66, 142]) }
  },
  // The floor: beams from the ceiling, everybody with their hands up.
  pista(g, dark, base, light, glow) {
    box(g, mix(base, dark, .3), 0, 0, W, H); for (const [x, to, k] of [[90, 340, .2], [250, -80, .14], [400, 560, .22], [560, 260, .14], [710, 900, .2]]) poly(g, mix(base, glow, k), [x - 10, 70, x + 10, 70, to + 120, H, to - 120, H])
    box(g, dark, 0, 40, W, 34); for (let x = 20; x < W; x += 60) { g.strokeStyle = dark; g.lineWidth = 8; g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 30, 60); g.lineTo(x + 60, 10); g.stroke() } for (const x of [90, 250, 400, 560, 710]) disc(g, light, x, 82, 22)
    for (let i = 0; i < 9; i++) person(g, mix(base, dark, .72), 20 + i * 96, 690 + (i * 37) % 46, .95, i % 3 - 1); for (let i = 0; i < 8; i++) person(g, dark, 60 + i * 100, 820 + (i * 53) % 50, 1.15, (i + 1) % 3 - 1)
  },
  // The room of the machine: ducts, a grille and the fan that is all the air there is.
  ventilador(g, dark, base, light) {
    box(g, mix(base, dark, .25), 0, 0, W, H); for (const y of [60, 800]) { box(g, dark, 0, y, W, 118); box(g, mix(base, dark, .5), 0, y + 14, W, 30); for (let x = 30; x < W; x += 148) box(g, light, x, y - 8, 14, 134, 4) }
    for (let i = 0; i < 6; i++) box(g, mix(base, dark, .6), 24, 236 + i * 88, 92, 44, 8); for (let i = 0; i < 6; i++) box(g, mix(base, dark, .6), 684, 236 + i * 88, 92, 44, 8)
    disc(g, dark, 400, 464, 330); disc(g, mix(base, dark, .1), 400, 464, 298); g.strokeStyle = mix(base, dark, .55); g.lineWidth = 7; for (const r of [250, 190, 130]) { g.beginPath(); g.arc(400, 464, r, 0, 7); g.stroke() }
    for (let i = 0; i < 8; i++) disc(g, light, 400 + Math.cos(i * Math.PI / 4 + .39) * 314, 464 + Math.sin(i * Math.PI / 4 + .39) * 314, 9)
  },
  // Six in the morning: the sun comes up behind the roofs and nobody has slept.
  seis(g, dark, base, light, glow) {
    for (let i = 0; i < 9; i++) box(g, mix(mix(base, dark, .5), mix(base, glow, .3), i / 8), 0, i * 80, W, 81); disc(g, mix(base, glow, .52), 400, 624, 210); disc(g, mix(base, glow, .7), 400, 624, 160)
    const roofs = [[0, 640, 130], [130, 560, 90], [220, 690, 110], [330, 740, 140], [470, 670, 90], [560, 600, 120], [680, 700, 120]]; for (const [x, y, w] of roofs) { box(g, dark, x, y, w + 2, H - y); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) if ((x + r * 3 + c) % 4 === 1) box(g, mix(base, glow, .4), x + 14 + c * w / 3.4, y + 26 + r * 48, w / 6, 24, 2) }
    g.strokeStyle = dark; g.lineWidth = 6; for (const [x, y, k] of [[180, 230, 1], [250, 190, .7], [600, 260, 1.1]]) { g.beginPath(); g.arc(x - 22 * k, y, 22 * k, Math.PI * 1.1, Math.PI * 1.95); g.arc(x + 22 * k, y, 22 * k, Math.PI * 1.05, Math.PI * 1.9); g.stroke() } box(g, light, 160, 552, 6, 14); g.strokeStyle = dark; g.beginPath(); g.moveTo(176, 560); g.lineTo(176, 470); g.moveTo(150, 490); g.lineTo(202, 490); g.stroke()
  },
  // Somebody's house: wallpaper, their pictures and a sofa that will never be the same.
  casa(g, dark, base, light, glow) {
    for (let x = 0; x < W; x += 100) { box(g, mix(base, dark, .3), x, 0, 50, 700); for (let y = 40; y < 700; y += 118) flower(g, x + 75, y + x % 200 * .3, 44, mix(base, dark, .42), null, 9) }
    box(g, light, 0, 700, W, 16); box(g, mix(base, dark, .5), 0, 716, W, 244); for (const [x, y, w, h, a] of [[110, 150, 170, 210, -.04], [330, 110, 140, 140, .05], [350, 290, 120, 150, -.03]]) { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(a); box(g, dark, -w / 2, -h / 2, w, h, 6); box(g, mix(base, light, .5), -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 3); flower(g, 0, 0, Math.min(w, h) * .5, dark, null, 9); g.restore() }
    poly(g, mix(base, glow, .2), [610, 300, 720, 300, 800, 620, 530, 620]); poly(g, light, [622, 220, 708, 220, 745, 320, 585, 320]); box(g, dark, 660, 320, 10, 390)
    box(g, dark, 70, 560, 470, 220, 40); box(g, mix(dark, base, .25), 120, 640, 180, 90, 24); box(g, mix(dark, base, .25), 312, 640, 180, 90, 24); box(g, dark, 40, 620, 90, 170, 30); box(g, dark, 482, 620, 90, 170, 30)
  },
  // An industrial shed: trusses, broken windows and two walls of speakers.
  nave(g, dark, base, light, glow) {
    box(g, mix(base, dark, .25), 0, 0, W, H); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) box(g, (i * 3 + j) % 5 === 1 ? dark : mix(base, glow, .16), 172 + i * 78, 250 + j * 78, 68, 68, 3)
    g.strokeStyle = dark; g.lineWidth = 20; g.beginPath(); g.moveTo(0, 210); g.lineTo(400, 40); g.lineTo(800, 210); g.lineTo(0, 210); for (const x of [130, 265, 400, 535, 670]) { g.moveTo(x, 210); g.lineTo(x, 40 + Math.abs(x - 400) * .425) } g.stroke(); box(g, light, 0, 204, W, 8)
    for (const x of [20, 620]) for (let i = 0; i < 4; i++) { box(g, dark, x, 330 + i * 142, 160, 136, 8); disc(g, mix(dark, base, .5), x + 80, 398 + i * 142, 52); disc(g, dark, x + 80, 398 + i * 142, 24); disc(g, light, x + 80, 398 + i * 142, 9) }
    box(g, dark, 230, 690, 340, 24); box(g, mix(dark, base, .3), 260, 714, 280, 190); flower(g, 400, 808, 130, light, null, 7); box(g, dark, 0, 898, W, 62)
  },
  // Outdoors: sea, palms, a boat and the plane somebody is going to miss.
  aire(g, dark, base, light, glow) {
    for (let i = 0; i < 8; i++) box(g, mix(mix(base, glow, .16), mix(base, dark, .2), i / 7), 0, i * 80, W, 81); disc(g, mix(base, glow, .55), 608, 208, 96); for (const [x, y, k] of [[130, 190, 1], [330, 320, .7], [680, 420, .8]]) for (const [dx, r] of [[-50, 34], [0, 50], [52, 38]]) disc(g, mix(base, light, .3), x + dx * k, y - r * k * .3, r * k)
    box(g, mix(base, dark, .5), 0, 640, W, 320); for (let i = 0; i < 9; i++) { g.strokeStyle = mix(base, dark, .25); g.lineWidth = 9; g.beginPath(); for (let x = -40; x < W + 40; x += 80) g.arc(x + i % 2 * 40, 676 + i * 34, 40, Math.PI * .15, Math.PI * .85); g.stroke() }
    poly(g, dark, [470, 640, 700, 640, 660, 700, 510, 700]); box(g, dark, 580, 470, 9, 172); poly(g, light, [596, 480, 596, 620, 690, 620])
    g.save(); g.translate(300, 120); g.rotate(-.16); box(g, dark, -90, -13, 180, 26, 13); poly(g, dark, [-10, 0, 34, 0, -34, 74, -58, 74]); poly(g, dark, [-10, 0, 26, 0, -26, -58, -46, -58]); poly(g, dark, [-92, -4, -62, -4, -84, -46, -104, -46]); g.restore()
    g.strokeStyle = dark; g.lineWidth = 24; g.beginPath(); g.moveTo(90, H); g.quadraticCurveTo(70, 700, 150, 500); g.stroke(); for (const a of [-2.7, -2.1, -1.4, -.8, -.2, .5]) { g.save(); g.translate(150, 500); g.rotate(a); g.fillStyle = dark; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(100, -54, 180, 20); g.quadraticCurveTo(90, -4, 0, 16); g.fill(); g.restore() }
  },
  // The big stage, the wheel and forty thousand people at four in the afternoon.
  festival(g, dark, base, light, glow) {
    box(g, mix(base, dark, .2), 0, 0, W, H); g.strokeStyle = mix(base, dark, .55); g.lineWidth = 9; g.beginPath(); g.arc(650, 330, 150, 0, 7); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; g.moveTo(650 - Math.cos(a) * 150, 330 - Math.sin(a) * 150); g.lineTo(650 + Math.cos(a) * 150, 330 + Math.sin(a) * 150) } g.moveTo(650, 330); g.lineTo(560, 640); g.moveTo(650, 330); g.lineTo(740, 640); g.stroke(); for (let i = 0; i < 12; i++) disc(g, i % 2 ? light : dark, 650 + Math.cos(i * Math.PI / 6) * 150, 330 + Math.sin(i * Math.PI / 6) * 150, 17)
    poly(g, dark, [40, 330, 290, 190, 540, 330, 540, 640, 40, 640]); poly(g, mix(base, glow, .3), [90, 370, 490, 370, 490, 610, 90, 610]); flower(g, 290, 480, 190, dark, null, 8); box(g, light, 40, 326, 500, 13); for (const x of [40, 540]) { box(g, dark, x - 14, 300, 28, 360) }
    for (let i = 0; i < 9; i++) { const x = i * 100, y = 70 + Math.sin(i / 8 * Math.PI) * 60; poly(g, i % 2 ? light : dark, [x + 8, y, x + 92, y + 6, x + 50, y + 74]) }
    for (let i = 0; i < 12; i++) person(g, mix(base, dark, .7), i * 74, 730 + (i * 41) % 40, .72, i % 3 - 1); for (let i = 0; i < 9; i++) person(g, dark, 30 + i * 94, 850 + (i * 29) % 40, .95, (i + 2) % 3 - 1)
  },
}
/** The picture for the inside of the case. The foam shader writes screen colours as they are, so it is not converted. */
export function placeArt(place: Place) {
  const dark = mix(place.foam, INK, .5), light = mix(place.foam, PAPER, .22)
  const t = paint(W, H, g => { g.fillStyle = place.foam; g.fillRect(0, 0, W, H); DRAW[place.id](g, dark, place.foam, light, '#ffe9b0') }); t.colorSpace = ''; return t
}
/** Four curved blades of a big fan, or soft spots of light in a ring. White: the stage tints them. */
export const blades = () => paint(512, 512, g => { g.translate(256, 256); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(40, -90, 130, -200, 40, -248); g.bezierCurveTo(-40, -250, -70, -130, 0, 0); g.fill() } g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill() })
export const spots = () => paint(512, 512, g => { for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 7 + ring * 4; i++) { const a = i / (7 + ring * 4) * Math.PI * 2 + ring, r = 70 + ring * 52; g.save(); g.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 13 + ring * 2, 7 + ring, 0, 0, 7); g.fill(); g.restore() } })
