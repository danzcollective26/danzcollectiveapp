import type { EnemyKind } from './cities.ts'

/**
 * MIKE&MONEY · cartoon sprites drawn once into small canvases and reused every frame.
 * Characters use a 3/4 top-down view: head on top, body below, feet on the shadow.
 * Every sprite faces right; the renderer mirrors it for the left.
 */
export const SPRITE_SCALE = 1.3
/** Eight-frame walk: a smooth stride, the body rising as the legs pass. */
export const WALK_FRAMES = 8
function gait(frame: number) { const step = Math.sin(((frame % WALK_FRAMES) / WALK_FRAMES) * Math.PI * 2); return { step, bob: -(1 - Math.abs(step)) * 1.6 } }
/** finished: already outlined and lit (the 3D toon renders), so the renderer adds no sticker pass. */
export type Sprite = { canvas: HTMLCanvasElement; w: number; h: number; ax: number; ay: number; finished?: boolean }

const INK = '#1a1220'

let bakeScale = SPRITE_SCALE
export const currentBakeScale = () => bakeScale
/** Bake sprites at an exact pixel density, so the renderer can copy them to the screen without resampling. */
export function withScale<T>(scale: number, build: () => T): T { const prev = bakeScale; bakeScale = scale; try { return build() } finally { bakeScale = prev } }

function make(w: number, h: number, ax: number, ay: number, draw: (c: CanvasRenderingContext2D) => void): Sprite {
  const canvas = document.createElement('canvas'), k = bakeScale
  canvas.width = Math.ceil(w * k); canvas.height = Math.ceil(h * k)
  const c = canvas.getContext('2d')!
  c.scale(k, k); c.lineJoin = 'round'; c.lineCap = 'round'
  draw(c)
  return { canvas, w, h, ax, ay }
}

function blob(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, shade?: string, line = 2) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  if (shade) { const g = c.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 1, x, y, Math.max(rx, ry) * 1.1); g.addColorStop(0, fill); g.addColorStop(1, shade); c.fillStyle = g } else c.fillStyle = fill
  c.fill(); if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke() }
}
function rrect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, shade?: string, line = 2) {
  c.beginPath(); c.roundRect(x, y, w, h, r)
  if (shade) { const g = c.createLinearGradient(x, y, x, y + h); g.addColorStop(0, fill); g.addColorStop(1, shade); c.fillStyle = g } else c.fillStyle = fill
  c.fill(); if (line) { c.strokeStyle = INK; c.lineWidth = line; c.stroke() }
}
function limb(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w: number, color: string) {
  c.strokeStyle = INK; c.lineWidth = w + 3; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
  c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke()
}

type Look = { shirt: string; shirtShade: string; pants: string; skin: string; skinShade: string; hat?: 'cap' | 'helmet' | 'band' | 'hair'; hatColor?: string; prop?: 'phone' | 'camera' | 'flag' | 'backpack' | 'none'; scale: number }
const SKINS: [string, string][] = [['#a9c46c', '#6b7f3e'], ['#b0bf72', '#707c42'], ['#9fb878', '#61773f']] // MM34: olive, bright green is money
export const LOOKS: Record<EnemyKind, Look> = {
  pesado: { shirt: '#8a8496', shirtShade: '#5d5868', pants: '#3a3550', skin: '', skinShade: '', hat: 'hair', hatColor: '#4a3a2a', prop: 'none', scale: 1 },
  prestame: { shirt: '#7b4fd0', shirtShade: '#4f2f92', pants: '#2b2440', skin: '', skinShade: '', hat: 'cap', hatColor: '#ffd23f', prop: 'none', scale: 0.92 },
  selfi: { shirt: '#ff5fa2', shirtShade: '#c23a76', pants: '#2b2b3a', skin: '', skinShade: '', hat: 'hair', hatColor: '#f2c230', prop: 'phone', scale: 0.95 },
  patinete: { shirt: '#3fb0d8', shirtShade: '#226f8c', pants: '#2b2b3a', skin: '', skinShade: '', hat: 'helmet', hatColor: '#ff8a1f', prop: 'none', scale: 0.95 },
  guia: { shirt: '#ff8a1f', shirtShade: '#c05a10', pants: '#3a3550', skin: '', skinShade: '', hat: 'cap', hatColor: '#ff4a3d', prop: 'flag', scale: 1 },
  excursion: { shirt: '#3f6fd8', shirtShade: '#2a4a96', pants: '#2b2b3a', skin: '', skinShade: '', hat: 'cap', hatColor: '#ffd23f', prop: 'none', scale: 0.85 },
  mochila: { shirt: '#6b8a3a', shirtShade: '#46602a', pants: '#4a3a2a', skin: '', skinShade: '', hat: 'band', hatColor: '#ff5fa2', prop: 'backpack', scale: 1.35 },
  foto: { shirt: '#ffb04a', shirtShade: '#d0772a', pants: '#e8e2d2', skin: '', skinShade: '', hat: 'cap', hatColor: '#f3efe4', prop: 'camera', scale: 0.95 },
  timbre: { shirt: '#e8362b', shirtShade: '#a81f17', pants: '#2b2b3a', skin: '', skinShade: '', hat: 'helmet', hatColor: '#f3efe4', prop: 'none', scale: 1 },
  taichi: { shirt: '#f3efe4', shirtShade: '#c9c2b2', pants: '#f3efe4', skin: '', skinShade: '', hat: 'hair', hatColor: '#d6d0dc', prop: 'none', scale: 1 },
}

/** One zombi walk frame (0–3). Arms stretched forward, droopy eyes, a silly grin. */
export function zombiSprite(kind: EnemyKind, variant: number, frame: number): Sprite {
  const look = LOOKS[kind], [skin, skinShade] = SKINS[variant % SKINS.length], s = look.scale
  const W = 64 * s, H = 74 * s
  return make(W, H, W / 2, H - 8 * s, c => {
    c.scale(s, s)
    const { step, bob } = gait(frame)
    if (kind === 'patinete') { rrect(c, 8, 60, 46, 5, 2, '#2b2733', undefined, 1.5); limb(c, 50, 62, 52, 34, 3, '#c9c2b2'); blob(c, 14, 66, 4, 4, '#111', undefined, 0); blob(c, 48, 66, 4, 4, '#111', undefined, 0) }
    if (kind === 'timbre') { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(14, 60, 9, 0, Math.PI * 2); c.arc(52, 60, 9, 0, Math.PI * 2); c.stroke(); limb(c, 14, 60, 34, 50, 3, '#c8352b'); limb(c, 34, 50, 52, 60, 3, '#c8352b'); limb(c, 48, 38, 52, 60, 3, '#c8352b') }
    // Legs.
    if (kind !== 'timbre') { limb(c, 27, 48 + bob, 25 + step * 4, 62, 6, look.pants); limb(c, 37, 48 + bob, 39 - step * 4, 62, 6, look.pants); blob(c, 25 + step * 4, 63, 5, 3, '#2b2733', undefined, 1.5); blob(c, 39 - step * 4, 63, 5, 3, '#2b2733', undefined, 1.5) }
    if (look.prop === 'backpack') rrect(c, 12, 22 + bob, 18, 26, 6, '#c86b2b', '#8a4517')
    // Back arm, body, front arm reaching forward.
    limb(c, 28, 32 + bob, 50, 30 + bob - step, 5, skinShade)
    rrect(c, 20, 28 + bob, 24, 24, 8, look.shirt, look.shirtShade)
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.roundRect(22, 30 + bob, 7, 18, 4); c.fill()
    c.strokeStyle = look.shirtShade; c.lineWidth = 1.5; c.beginPath(); c.moveTo(27, 29 + bob); c.lineTo(32, 34 + bob); c.lineTo(37, 29 + bob); c.stroke()
    c.strokeRect(35, 38 + bob, 6, 5)
    if (kind === 'taichi') { c.strokeStyle = '#2b2733'; c.lineWidth = 3; c.beginPath(); c.moveTo(20, 42 + bob); c.lineTo(44, 42 + bob); c.stroke() }
    if (kind === 'guia') { c.fillStyle = '#ffd23f'; c.fillRect(22, 31 + bob, 20, 3) }
    limb(c, 36, 34 + bob, 56, 33 + bob + step, 5, skin)
    blob(c, 57, 33 + bob + step, 3.5, 3.5, skin, undefined, 1.5)
    // Head, lolling a little with each step.
    c.save(); c.translate(32, 30 + bob); c.rotate(step * 0.09); c.translate(-32, -30 - bob)
    blob(c, 32, 18 + bob, 15, 14, skin, skinShade, 2.2)
    // A rim of light on the crown and a stitched scar: cartoon, never gory.
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(32, 18 + bob, 11.5, Math.PI * 1.1, Math.PI * 1.55); c.stroke()
    c.strokeStyle = skinShade; c.lineWidth = 1.2; c.beginPath(); c.moveTo(22, 20 + bob); c.lineTo(27, 23 + bob); for (let i = 0; i < 3; i++) { c.moveTo(23 + i * 1.6, 20 + bob + i); c.lineTo(24.5 + i * 1.6, 23 + bob + i) } c.stroke()
    // Eyes: one big, one small, droopy lids.
    blob(c, 34, 16 + bob, 5, 5.5, '#ffffff', undefined, 1.5); blob(c, 43, 17 + bob, 3.6, 4, '#ffffff', undefined, 1.5)
    blob(c, 35.5, 17 + bob, 2, 2, INK, undefined, 0); blob(c, 44, 18 + bob, 1.5, 1.5, INK, undefined, 0)
    c.fillStyle = skinShade; c.fillRect(29, 10.5 + bob, 10, 3); c.fillRect(40, 13 + bob, 7, 2)
    // Grin with a tooth.
    c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.arc(40, 22 + bob, 5, 0.2, Math.PI - 0.6); c.stroke()
    c.fillStyle = '#fff'; c.fillRect(39, 25 + bob, 3, 3)
    // Headwear.
    if (look.hat === 'cap') { c.fillStyle = look.hatColor!; c.beginPath(); c.ellipse(31, 8 + bob, 13, 6, 0, Math.PI, 0); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); rrect(c, 36, 6 + bob, 14, 4, 2, look.hatColor!, undefined, 1.5) }
    if (look.hat === 'helmet') { c.fillStyle = look.hatColor!; c.beginPath(); c.ellipse(32, 10 + bob, 15, 9, 0, Math.PI, 0); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke() }
    if (look.hat === 'band') { c.fillStyle = look.hatColor!; c.fillRect(18, 9 + bob, 28, 4) }
    if (look.hat === 'hair') { c.fillStyle = look.hatColor!; c.beginPath(); c.moveTo(22, 10 + bob); c.quadraticCurveTo(28, 0 + bob, 34, 7 + bob); c.quadraticCurveTo(38, 1 + bob, 42, 9 + bob); c.lineTo(36, 9 + bob); c.closePath(); c.fill() }
    c.restore()
    // Props.
    if (look.prop === 'phone') { limb(c, 50, 32 + bob, 58, 14 + bob, 2, '#c9c2b2'); rrect(c, 54, 4 + bob, 9, 13, 2, '#2b2733', undefined, 1.5); c.fillStyle = '#6bd5ff'; c.fillRect(55.5, 6 + bob, 6, 8) }
    if (look.prop === 'camera') { rrect(c, 40, 34 + bob, 14, 10, 2, '#2b2733', undefined, 1.5); blob(c, 47, 39 + bob, 3, 3, '#6bd5ff', undefined, 1) }
    if (look.prop === 'flag') { limb(c, 52, 34 + bob, 54, 0 + bob, 2, '#d6d0dc'); c.fillStyle = '#ff4a3d'; c.beginPath(); c.moveTo(54, 0 + bob); c.lineTo(64, 4 + bob); c.lineTo(54, 9 + bob); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke() }
  })
}

/** Mike in his white tee, gold chain and watch. The face comes from his approved TEKNO K.O. portrait. */
export function mikeSprite(frame: number, face: HTMLImageElement | null): Sprite {
  return make(64, 82, 32, 74, c => {
    const { step, bob } = gait(frame)
    limb(c, 27, 54 + bob, 25 + step * 4, 70, 7, '#3b4a6b'); limb(c, 37, 54 + bob, 39 - step * 4, 70, 7, '#3b4a6b')
    rrect(c, 18 + step * 4, 68, 13, 6, 3, '#f3efe4', undefined, 1.5); rrect(c, 33 - step * 4, 68, 13, 6, 3, '#f3efe4', undefined, 1.5)
    limb(c, 22, 38 + bob, 18 - step * 3, 52 + bob, 6, '#d9a782')
    rrect(c, 17, 34 + bob, 30, 24, 9, '#ffffff', '#d8d2c6', 2.2)
    c.strokeStyle = '#ffd23f'; c.lineWidth = 2.6; c.beginPath(); c.arc(32, 36 + bob, 8, 0.25, Math.PI - 0.25); c.stroke()
    blob(c, 32, 44 + bob, 2.6, 3, '#ffd23f', '#b8860b', 1)
    limb(c, 42, 38 + bob, 48 + step * 3, 52 + bob, 6, '#d9a782'); rrect(c, 44 + step * 3, 47 + bob, 7, 4, 1.5, '#ffd23f', undefined, 1)
    // Head.
    c.save(); c.beginPath(); c.arc(32, 19 + bob, 17, 0, Math.PI * 2); c.clip()
    if (face && face.complete && face.naturalWidth) c.drawImage(face, 32 - 21, 19 + bob - 20, 42, 42)
    else { c.fillStyle = '#d9a782'; c.fillRect(10, 0, 44, 40); c.fillStyle = '#2b1d16'; c.fillRect(10, 0, 44, 12 + bob) }
    c.restore()
    c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.arc(32, 19 + bob, 17, 0, Math.PI * 2); c.stroke()
  })
}

export function billSprite(gold = false): Sprite {
  return make(22, 14, 11, 7, c => {
    rrect(c, 1, 1, 20, 12, 2, gold ? '#ffe27a' : '#7ee08f', gold ? '#d9a521' : '#3a9a52', 1.5)
    c.strokeStyle = gold ? '#a87a10' : '#1d5a2c'; c.lineWidth = 1; c.strokeRect(4, 3.5, 14, 7)
    c.fillStyle = gold ? '#a87a10' : '#1d5a2c'; c.font = '900 8px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', 11, 7.5)
  })
}

export function coinSprite(): Sprite {
  return make(16, 16, 8, 8, c => { blob(c, 8, 8, 6.5, 6.5, '#ffe27a', '#d9a521', 1.5); c.fillStyle = '#a87a10'; c.font = '900 8px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', 8, 8.5) })
}

export function waterSprite(): Sprite {
  return make(16, 26, 8, 22, c => { rrect(c, 2, 6, 12, 18, 4, '#b5ecff', '#4aa8d8', 1.5); rrect(c, 4.5, 1, 7, 6, 2, '#3f6fd8', undefined, 1.2); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(4.5, 9, 2, 11) })
}

export function guardSprite(frame: number): Sprite {
  return make(56, 74, 28, 66, c => {
    const { step } = gait(frame)
    limb(c, 23, 48, 21 + step * 4, 64, 7, '#16141a'); limb(c, 33, 48, 35 - step * 4, 64, 7, '#16141a')
    rrect(c, 13, 28, 30, 26, 8, '#26222c', '#0f0d12', 2.2)
    c.fillStyle = '#f3efe4'; c.beginPath(); c.moveTo(24, 28); c.lineTo(28, 38); c.lineTo(32, 28); c.fill()
    blob(c, 28, 16, 13, 13, '#c69172', '#9a6a50', 2.2)
    rrect(c, 17, 11, 22, 6, 2, '#0b0910', undefined, 0)
    c.strokeStyle = '#f3efe4'; c.lineWidth = 1; c.beginPath(); c.moveTo(39, 18); c.quadraticCurveTo(43, 24, 40, 30); c.stroke()
  })
}

export function printerSprite(): Sprite {
  return make(40, 34, 20, 28, c => {
    rrect(c, 3, 10, 34, 18, 4, '#e8e4dc', '#b5b0a6', 2); rrect(c, 9, 2, 22, 10, 2, '#7ee08f', '#3a9a52', 1.5)
    c.fillStyle = '#2b2733'; c.fillRect(8, 18, 24, 3); blob(c, 31, 14, 2, 2, '#ff4a3d', undefined, 0)
  })
}

/** Ground tile baked once per city, used as a repeating pattern. */
export function groundTile(city: 'madrid' | 'pekin', rnd: () => number): HTMLCanvasElement {
  const size = 256, canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  if (city === 'madrid') {
    c.fillStyle = '#2f2622'; c.fillRect(0, 0, size, size)
    // Cobblestones in staggered rows, each slightly different.
    for (let row = 0; row < 16; row++) for (let col = -1; col < 9; col++) {
      const w = 30, h = 15, x = col * 32 + (row % 2 ? 16 : 0) + (rnd() - 0.5) * 2, y = row * 16 + (rnd() - 0.5) * 1.5
      const l = 34 + rnd() * 14, hue = 18 + rnd() * 14
      c.fillStyle = `hsl(${hue} 18% ${l}%)`; c.beginPath(); c.roundRect(x + 1, y + 1, w - 2, h - 2, 5); c.fill()
      c.fillStyle = `hsl(${hue} 20% ${l + 8}%)`; c.beginPath(); c.roundRect(x + 3, y + 2, w - 10, 4, 3); c.fill()
    }
  } else {
    c.fillStyle = '#26232a'; c.fillRect(0, 0, size, size)
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const l = 30 + rnd() * 8
      c.fillStyle = `hsl(260 6% ${l}%)`; c.fillRect(col * 64 + 2, row * 64 + 2, 60, 60)
      c.fillStyle = `hsl(260 6% ${l + 5}%)`; c.fillRect(col * 64 + 2, row * 64 + 2, 60, 6)
      for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(col * 64 + 8 + rnd() * 44, row * 64 + 10 + rnd() * 44, 2 + rnd() * 8, 1.5) }
    }
  }
  return canvas
}

/** Icons for the level-up cards, drawn in the same cartoon style as the game. */
export function upgradeIcon(id: string, size = 56): HTMLCanvasElement {
  const canvas = document.createElement('canvas'), k = size / 48
  canvas.width = canvas.height = Math.round(size * 2)
  const c = canvas.getContext('2d')!
  c.scale(k * 2, k * 2); c.lineJoin = 'round'; c.lineCap = 'round'
  const bg = c.createRadialGradient(18, 14, 2, 24, 24, 26); bg.addColorStop(0, '#3a2f4a'); bg.addColorStop(1, '#16111e')
  c.fillStyle = bg; c.beginPath(); c.arc(24, 24, 22, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 2; c.stroke()
  const bill = (x: number, y: number, a: number, gold = false) => { c.save(); c.translate(x, y); c.rotate(a); rrect(c, -10, -6, 20, 12, 2, gold ? '#ffe27a' : '#7ee08f', gold ? '#d9a521' : '#3a9a52', 1.5); c.fillStyle = gold ? '#a87a10' : '#1d5a2c'; c.font = '900 8px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', 0, 0.5); c.restore() }
  const coinAt = (x: number, y: number, r: number) => { blob(c, x, y, r, r, '#ffe27a', '#d9a521', 1.5); c.fillStyle = '#a87a10'; c.font = `900 ${Math.round(r * 1.2)}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', x, y + 0.5) }
  switch (id) {
    case 'fajo': bill(24, 30, -0.1); bill(24, 25, 0.08); bill(24, 20, -0.05); c.fillStyle = '#ff5fa2'; c.fillRect(21, 13, 6, 20); break
    case 'lluvia': bill(14, 16, -0.6); bill(32, 14, 0.5); bill(24, 28, 0.1); bill(13, 34, 0.7); bill(35, 33, -0.4); break
    case 'cadena': for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; c.strokeStyle = '#7a5a10'; c.lineWidth = 4.5; c.beginPath(); c.ellipse(24 + Math.cos(a) * 11, 24 + Math.sin(a) * 11, 5, 3.5, a, 0, Math.PI * 2); c.stroke(); c.strokeStyle = '#ffd23f'; c.lineWidth = 2.5; c.stroke() } break
    case 'monedas': coinAt(16, 30, 7); coinAt(30, 28, 7); coinAt(23, 17, 7); break
    case 'impresora': rrect(c, 9, 20, 30, 15, 4, '#e8e4dc', '#b5b0a6', 1.8); rrect(c, 14, 11, 20, 11, 2, '#7ee08f', '#3a9a52', 1.5); c.fillStyle = '#2b2733'; c.fillRect(14, 27, 20, 3); blob(c, 34, 24, 2, 2, '#ff4a3d', undefined, 0); break
    case 'maletin': rrect(c, 19, 12, 10, 6, 2, '#ffd23f', undefined, 1.5); rrect(c, 10, 17, 28, 19, 4, '#8a5a2a', '#5a3515', 1.8); c.fillStyle = '#ffd23f'; c.fillRect(22, 24, 4, 4); break
    case 'guardas': rrect(c, 14, 24, 20, 16, 6, '#26222c', '#0f0d12', 1.8); blob(c, 24, 18, 8, 8, '#c69172', '#9a6a50', 1.8); c.fillStyle = '#0b0910'; c.fillRect(17, 15, 14, 4); break
    case 'reloj': c.strokeStyle = '#1a1220'; c.lineWidth = 7; c.beginPath(); c.moveTo(24, 6); c.lineTo(24, 42); c.stroke(); c.strokeStyle = '#d9a521'; c.lineWidth = 4; c.stroke(); blob(c, 24, 24, 11, 11, '#ffe27a', '#d9a521', 2); blob(c, 24, 24, 8, 8, '#f3efe4', undefined, 1.2); c.strokeStyle = '#1a1220'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(24, 24); c.lineTo(24, 18); c.moveTo(24, 24); c.lineTo(28, 25); c.stroke(); break
    case 'zapatillas': c.beginPath(); c.moveTo(9, 30); c.quadraticCurveTo(12, 18, 22, 20); c.lineTo(30, 26); c.quadraticCurveTo(40, 27, 40, 33); c.lineTo(9, 33); c.closePath(); c.fillStyle = '#f3efe4'; c.fill(); c.strokeStyle = '#1a1220'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = '#ff5fa2'; c.fillRect(9, 32, 31, 4); c.strokeStyle = '#ff5fa2'; c.lineWidth = 2; c.beginPath(); c.moveTo(18, 24); c.lineTo(27, 30); c.stroke(); break
    case 'iman': c.strokeStyle = '#1a1220'; c.lineWidth = 11; c.beginPath(); c.arc(24, 22, 11, Math.PI, 0); c.lineTo(35, 34); c.moveTo(13, 22); c.lineTo(13, 34); c.stroke(); c.strokeStyle = '#e8362b'; c.lineWidth = 7; c.stroke(); c.fillStyle = '#e8e4dc'; c.fillRect(9.5, 31, 7, 5); c.fillRect(31.5, 31, 7, 5); break
    case 'inversion': c.strokeStyle = '#1a1220'; c.lineWidth = 6; c.beginPath(); c.moveTo(10, 34); c.lineTo(19, 25); c.lineTo(26, 30); c.lineTo(37, 15); c.stroke(); c.strokeStyle = '#9be564'; c.lineWidth = 3.5; c.stroke(); c.fillStyle = '#9be564'; c.beginPath(); c.moveTo(39, 11); c.lineTo(39, 21); c.lineTo(30, 14); c.closePath(); c.fill(); c.strokeStyle = '#1a1220'; c.lineWidth = 1.5; c.stroke(); break
    case 'agua': rrect(c, 17, 14, 14, 24, 5, '#b5ecff', '#4aa8d8', 1.8); rrect(c, 20, 8, 8, 7, 2, '#3f6fd8', undefined, 1.5); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(20, 18, 2.5, 14); break
    default: coinAt(24, 24, 10)
  }
  return canvas
}
