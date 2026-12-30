import { FONT, flower, INK, PAPER, paint } from './pieces3d.ts'

/**
 * Where the case is opened: every zone of LA BOLA and every kind of gig of LA GIRA is a different place, printed on the inside of the case, with
 * its own colour on the wall behind. Three tones of one ink and one dim accent, so the pieces are always the brightest thing you see.
 */
export type PlaceId = 'cola' | 'escalera' | 'barra' | 'pista' | 'ventilador' | 'seis' | 'casa' | 'nave' | 'aire' | 'festival'
  | 'garaje' | 'boda' | 'furgo' | 'azotea' | 'barco' | 'hotel' | 'aeropuerto'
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
  seis: { id: 'seis', foam: '#a8405f', wall: '#ffb3c0', lid: ['#86324b', '#752b41'], key: 7, turn: { kind: 'rays', x: 5, y: 4.2, size: 19, speed: .1, color: '#ffd27a', opacity: .3 } },
  casa: { id: 'casa', foam: '#7a5a1c', wall: '#ffd98a', lid: ['#604717', '#533d13'], key: 0 },
  nave: { id: 'nave', foam: '#3b3f63', wall: '#aab2ff', lid: ['#2f3250', '#282b45'], key: -2 },
  aire: { id: 'aire', foam: '#1a7396', wall: '#8fe4ff', lid: ['#155b77', '#124e66'], key: 5, turn: { kind: 'rays', x: 7.6, y: 9.4, size: 12, speed: .08, color: '#fff0a8', opacity: .24 } },
  festival: { id: 'festival', foam: '#6d1f8c', wall: '#e79bff', lid: ['#56186f', '#4a145f'], key: 3, turn: { kind: 'lights', x: 5, y: 9.6, size: 18, speed: -.16, color: '#ffd257', opacity: .26 } },
  garaje: { id: 'garaje', foam: '#5a4a44', wall: '#e8c9b0', lid: ['#483b36', '#3e332f'], key: 0 },
  boda: { id: 'boda', foam: '#8c4a6b', wall: '#ffd3e6', lid: ['#703b56', '#61334a'], key: 5, turn: { kind: 'lights', x: 5, y: 9.4, size: 15, speed: .1, color: '#fff0c8', opacity: .13 } },
  furgo: { id: 'furgo', foam: '#2f4a5c', wall: '#a9d4ee', lid: ['#263b4a', '#203340'], key: -4 },
  azotea: { id: 'azotea', foam: '#3a2f86', wall: '#b7a8ff', lid: ['#2e256b', '#27205b'], key: 3 },
  barco: { id: 'barco', foam: '#0f5a73', wall: '#8fe4ff', lid: ['#0c485c', '#0a3d4e'], key: 5 },
  hotel: { id: 'hotel', foam: '#7c2430', wall: '#ffb0a8', lid: ['#631d26', '#551921'], key: -2 },
  aeropuerto: { id: 'aeropuerto', foam: '#4d6070', wall: '#d3e6f2', lid: ['#3e4d5a', '#35424d'], key: 2 },
}
/** One per zone of LA BOLA, in order, and one per gig of LA GIRA. */
/** At what time you play in each gig, when it is not until six. */
export const GIG_HOURS: Partial<Record<number, string>> = { 12: '16:00' }
export const ZONE_PLACES: readonly PlaceId[] = ['cola', 'escalera', 'barra', 'pista', 'ventilador', 'seis']
export const GIG_PLACES: readonly PlaceId[] = ['garaje', 'casa', 'barra', 'boda', 'nave', 'escalera', 'aire', 'furgo', 'azotea', 'pista', 'barco', 'hotel', 'festival', 'aeropuerto', 'seis']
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
/** The houses of LAS SEIS: the sun is behind them, and so are its rays. */
const ROOFS = [[0, 640, 130], [130, 560, 90], [220, 690, 110], [330, 740, 140], [470, 670, 90], [560, 600, 120], [680, 700, 120]] as const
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
    for (const [x, y, w] of ROOFS) { box(g, dark, x, y, w + 2, H - y); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) if ((x + r * 3 + c) % 4 === 1) box(g, mix(base, glow, .4), x + 14 + c * w / 3.4, y + 26 + r * 48, w / 6, 24, 2) }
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
  // The garage: half-open shutter, tools on the wall and the car that had to share.
  garaje(g, dark, base, light, glow) {
    box(g, mix(base, dark, .3), 0, 0, W, H); box(g, mix(base, glow, .3), 110, 90, 580, 480); for (let i = 0; i < 6; i++) { box(g, dark, 90, 60 + i * 42, 620, 34, 4); box(g, mix(base, dark, .4), 100, 66 + i * 42, 600, 8) } box(g, light, 340, 304, 120, 16, 8)
    for (const [x, y, a] of [[40, 210, .3], [60, 420, -.2], [746, 200, .2], [752, 420, -.3]]) { g.save(); g.translate(x, y); g.rotate(a); box(g, dark, -8, -70, 16, 130, 6); disc(g, dark, 0, -72, 24); disc(g, mix(base, dark, .3), 0, -80, 11); g.restore() }
    poly(g, dark, [210, 500, 300, 380, 500, 380, 590, 500]); poly(g, mix(base, glow, .5), [250, 492, 316, 404, 484, 404, 550, 492]); box(g, dark, 130, 492, 540, 170, 40); for (const x of [212, 588]) { disc(g, light, x, 572, 38); disc(g, glow, x, 572, 24) } for (let i = 0; i < 5; i++) box(g, light, 298, 540 + i * 18, 204, 8, 4); box(g, dark, 160, 640, 90, 90, 14); box(g, dark, 550, 640, 90, 90, 14)
    box(g, mix(base, dark, .55), 0, 730, W, 230); for (let i = 0; i < 5; i++) { g.strokeStyle = dark; g.lineWidth = 5; g.beginPath(); g.ellipse(400, 860, 60 + i * 62, 14 + i * 13, 0, 0, 7); g.stroke() }
  },
  // The wedding: garlands, balloons, the cake and an aunt who is already dancing.
  boda(g, dark, base, light, glow) {
    box(g, mix(base, dark, .15), 0, 0, W, H); for (let i = 0; i < 5; i++) { const x = i * 160; g.fillStyle = mix(base, light, .55); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 160, 0); g.quadraticCurveTo(x + 80, 190, x, 0); g.fill(); disc(g, glow, x, 22, 16) } disc(g, glow, W, 22, 16)
    for (const [x, y, r, t] of [[90, 260, 52, 0], [170, 210, 44, 1], [60, 370, 40, 1], [710, 250, 52, 1], [630, 206, 42, 0], [748, 360, 40, 0]]) { g.strokeStyle = dark; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y + r); g.quadraticCurveTo(x + 18, y + r + 90, x < 400 ? 110 : 700, 640); g.stroke(); disc(g, t ? light : dark, x, y, r); disc(g, mix(base, glow, .5), x - r * .3, y - r * .35, r * .2) }
    for (const [w, y, h] of [[330, 560, 120], [240, 450, 110], [150, 350, 100]]) { box(g, dark, 400 - w / 2, y, w, h + 6, 12); box(g, light, 400 - w / 2 + 10, y + 10, w - 20, 22, 10); for (let i = 0; i < w / 44; i++) disc(g, light, 400 - w / 2 + 24 + i * 44, y + 34, 13) }
    for (const x of [372, 428]) { disc(g, dark, x, 290, 18); poly(g, dark, x < 400 ? [352, 350, 392, 350, 382, 302, 362, 302] : [398, 350, 458, 350, 440, 302, 416, 302]) } box(g, light, 150, 680, 500, 18, 8); box(g, dark, 170, 698, 460, 130); person(g, dark, 90, 830, 1, 1); person(g, dark, 715, 840, 1.05, -1); box(g, dark, 0, 900, W, 60)
  },
  // The van: the road ahead, the wheel, the mirror and somebody asleep on the amps.
  furgo(g, dark, base, light, glow) {
    box(g, mix(base, dark, .5), 0, 0, W, H); for (let i = 0; i < 7; i++) box(g, mix(mix(base, dark, .4), mix(base, glow, .45), i / 6), 60, 110 + i * 52, 680, 53); disc(g, glow, 590, 250, 34)
    poly(g, dark, [60, 420, 200, 330, 330, 400, 470, 310, 640, 410, 740, 360, 740, 480, 60, 480]); poly(g, mix(dark, base, .35), [340, 430, 460, 430, 700, 640, 100, 640]); for (const [y, h, w] of [[440, 24, 9], [482, 38, 15], [540, 70, 26]]) box(g, light, 400 - w / 2, y, w, h)
    g.strokeStyle = dark; g.lineWidth = 60; g.beginPath(); g.roundRect(40, 86, 720, 560, 70); g.stroke(); box(g, dark, 300, 60, 200, 74, 18); box(g, mix(base, light, .6), 316, 74, 168, 46, 10); person(g, dark, 372, 190, .34); person(g, dark, 428, 190, .34)
    box(g, dark, 0, 640, W, 320, 50); g.strokeStyle = light; g.lineWidth = 26; g.beginPath(); g.arc(250, 860, 168, 0, 7); g.stroke(); g.lineWidth = 20; g.beginPath(); g.moveTo(90, 830); g.lineTo(410, 830); g.moveTo(250, 840); g.lineTo(250, 1020); g.stroke(); disc(g, light, 250, 845, 42); box(g, mix(base, light, .4), 500, 700, 230, 84, 12); print(g, dark, '06:66', 615, 745, 60); for (let i = 0; i < 4; i++) disc(g, light, 530 + i * 56, 836, 18)
  },
  // The roof: washing, aerials and the whole city with its lights on.
  azotea(g, dark, base, light, glow) {
    for (let i = 0; i < 9; i++) box(g, mix(mix(base, dark, .5), mix(base, light, .3), i / 8), 0, i * 76, W, 77); disc(g, glow, 640, 150, 62); disc(g, mix(base, dark, .42), 612, 134, 56); for (let i = 0; i < 26; i++) disc(g, light, (i * 197) % 800, (i * 83) % 330, 2.5 + i % 3)
    for (let i = 0; i < 9; i++) { const x = i * 92 - 10, top = 400 + (i * 67) % 130; box(g, dark, x, top, 88, H - top); for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) if ((i * 5 + r * 3 + c * 7) % 3) box(g, mix(base, glow, .5), x + 12 + c * 24, top + 20 + r * 40, 14, 22, 2) }
    g.strokeStyle = light; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 300); g.quadraticCurveTo(400, 372, 800, 280); g.stroke(); for (const [x, y, k] of [[150, 326, 0], [330, 340, 1], [520, 330, 0]]) if (k) poly(g, light, [x, y, x + 96, y, x + 88, y + 150, x + 54, y + 150, x + 48, y + 54, x + 40, y + 150, x + 6, y + 150]); else poly(g, mix(base, glow, .55), [x - 24, y + 18, x + 20, y, x + 74, y, x + 118, y + 18, x + 100, y + 54, x + 84, y + 46, x + 84, y + 130, x + 10, y + 130, x + 10, y + 46, x - 6, y + 54])
    box(g, dark, 0, 740, W, 220); for (let x = 0; x < W; x += 74) box(g, mix(dark, base, .3), x + 4, 756, 66, 30, 3); g.strokeStyle = dark; g.lineWidth = 10; for (const x of [80, 700]) { g.beginPath(); g.moveTo(x, 744); g.lineTo(x, 520); for (let i = 0; i < 4; i++) { g.moveTo(x - 60 + i * 8, 540 + i * 34); g.lineTo(x + 60 - i * 8, 540 + i * 34) } g.stroke() }
  },
  // The boat, seen from inside: portholes with the sea at an angle, a lifebelt and the rail.
  barco(g, dark, base, light, glow) {
    for (let y = 0; y < H; y += 80) box(g, mix(base, dark, y / 80 % 2 ? .2 : .3), 0, y, W, 77); for (let y = 0; y < H; y += 160) for (let x = 30; x < W; x += 105) disc(g, dark, x, y + 6, 6)
    for (const [x, y, r, k] of [[210, 250, 150, 1], [592, 250, 150, 1], [400, 560, 170, 0]]) { disc(g, dark, x, y, r + 14); disc(g, light, x, y, r); if (k) { g.save(); g.beginPath(); g.arc(x, y, r - 34, 0, 7); g.clip(); box(g, mix(base, glow, .6), x - r, y - r, r * 2, r * 2); g.translate(x, y); g.rotate(-.24); box(g, dark, -r * 1.4, 14, r * 3, r * 2); g.strokeStyle = light; g.lineWidth = 7; for (let j = 0; j < 3; j++) { g.beginPath(); for (let q = -5; q < 5; q++) g.arc(q * 42, 46 + j * 32, 21, Math.PI * .1, Math.PI * .9); g.stroke() } g.restore(); for (let i = 0; i < 8; i++) disc(g, dark, x + Math.cos(i * Math.PI / 4) * (r - 17), y + Math.sin(i * Math.PI / 4) * (r - 17), 7) } else { for (let i = 0; i < 4; i++) { g.fillStyle = dark; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, i * Math.PI / 2 + .5, i * Math.PI / 2 + 1.05); g.fill() } disc(g, mix(base, dark, .25), x, y, 88) } }
    box(g, light, 0, 790, W, 16, 8); box(g, light, 0, 870, W, 16, 8); for (let x = 60; x < W; x += 170) box(g, light, x, 780, 18, 180, 6)
  },
  // The hotel: a corridor of doors, the carpet, and a sign nobody has read.
  hotel(g, dark, base, light, glow) {
    box(g, mix(base, dark, .3), 0, 0, W, H); for (let x = 0; x < W; x += 50) for (let y = 0; y < 700; y += 100) disc(g, mix(base, dark, .42), x + y / 100 % 2 * 25, y + 40, 12); poly(g, mix(base, glow, .18), [270, 180, 530, 180, 530, 640, 270, 640])
    for (const [x, w, y, n] of [[30, 210, 130, '204'], [560, 210, 130, '205'], [320, 160, 250, '206']] as const) { const b = x === 320 ? 640 : 760; box(g, dark, x - 14, y - 14, w + 28, b - y + 14, 8); box(g, mix(base, light, .35), x, y, w, b - y, 4); for (const k of [0, 1]) box(g, mix(base, dark, .3), x + w * .16, y + 90 + k * (b - y) * .42, w * .68, (b - y) * .3, 6); box(g, dark, x + w / 2 - 44, y + 24, 88, 46, 8); print(g, light, n, x + w / 2, y + 48, 40); disc(g, glow, x + w * .88, y + (b - y) * .52, 13) }
    g.save(); g.translate(152, 500); g.rotate(.12); box(g, light, -52, 0, 104, 130, 8); disc(g, dark, 0, 18, 12); print(g, dark, 'NO', 0, 62, 46); print(g, dark, 'MOLESTAR', 0, 102, 21); g.restore()
    poly(g, dark, [250, 640, 550, 640, 800, H, 0, H]); poly(g, mix(base, light, .3), [310, 640, 490, 640, 660, H, 140, H]); for (let i = 0; i < 4; i++) flower(g, 400, 678 + i * 74, 50 + i * 20, dark, null, 6); for (const x of [270, 530]) { box(g, dark, x - 6, 236, 12, 34); poly(g, glow, [x - 26, 236, x + 26, 236, x + 16, 186, x - 16, 186]) }
  },
  // The airport: the board where everything is late and a plane that did not wait.
  aeropuerto(g, dark, base, light, glow) {
    box(g, mix(base, light, .15), 0, 0, W, H); box(g, dark, 60, 60, 680, 330, 14); for (let r = 0; r < 5; r++) { box(g, mix(dark, base, .35), 80, 80 + r * 60, 640, 50, 4); print(g, r === 2 ? glow : light, ['IBZ  06:00  A7', 'BCN  06:15  C2', 'DANZ  YA  ¡CORRE!', 'BIO  06:40  B1', 'SVQ  07:05  A3'][r], 400, 107 + r * 60, 38) } for (const x of [180, 610]) box(g, dark, x, 0, 14, 60)
    box(g, mix(base, glow, .4), 0, 440, W, 270); for (let x = -10; x < W; x += 202) box(g, dark, x, 430, 16, 290); box(g, dark, 0, 426, W, 18); g.save(); g.translate(420, 570); g.rotate(-.2); box(g, dark, -190, -26, 380, 52, 26); poly(g, dark, [-20, 0, 70, 0, -60, 150, -108, 150]); poly(g, dark, [-20, 0, 46, 0, -34, -104, -72, -104]); poly(g, dark, [-190, -6, -128, -6, -170, -96, -212, -96]); for (let i = 0; i < 8; i++) disc(g, glow, -110 + i * 32, -6, 7); g.restore()
    box(g, dark, 0, 712, W, 26); box(g, mix(base, dark, .45), 0, 738, W, 222); for (let x = 0; x < W; x += 60) box(g, dark, x, 746, 6, 70); for (const [x, w, h] of [[70, 150, 130], [280, 110, 170], [470, 180, 120]]) { box(g, dark, x, 860 - h, w, h, 14); box(g, light, x + 16, 876 - h, w - 32, 12, 6); box(g, dark, x + w / 2 - 28, 842 - h, 56, 22, 8) } box(g, dark, 0, 860, W, 100)
  },
}
/** The picture for the inside of the case. The foam shader writes screen colours as they are, so it is not converted. */
export function placeArt(place: Place) {
  const dark = mix(place.foam, INK, .5), light = mix(place.foam, PAPER, .22)
  const t = paint(W, H, g => { g.fillStyle = place.foam; g.fillRect(0, 0, W, H); DRAW[place.id](g, dark, place.foam, light, '#ffe9b0') }); t.colorSpace = ''; return t
}
/** Where the rays of the sun are seen: white is sky. Null when nothing stands in front of them. */
export const sky = (place: Place) => place.turn?.kind !== 'rays' ? null : paint(W / 4, H / 4, g => { g.scale(.25, .25); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; if (place.id === 'seis') for (const [x, y, w] of ROOFS) g.fillRect(x, y, w + 2, H - y); else g.fillRect(0, 640, W, H) })
/** Four curved blades of a big fan, or soft spots of light in a ring. White: the stage tints them. */
export const blades = () => paint(512, 512, g => { g.translate(256, 256); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(40, -90, 130, -200, 40, -248); g.bezierCurveTo(-40, -250, -70, -130, 0, 0); g.fill() } g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill() })
export const spots = () => paint(512, 512, g => { for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 7 + ring * 4; i++) { const a = i / (7 + ring * 4) * Math.PI * 2 + ring, r = 70 + ring * 52; g.save(); g.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); g.rotate(a); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 13 + ring * 2, 7 + ring, 0, 0, 7); g.fill(); g.restore() } })
