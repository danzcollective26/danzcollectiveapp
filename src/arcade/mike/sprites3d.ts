import { currentBakeScale, type Sprite } from './sprites.ts'

/**
 * MIKE&MONEY · 3D toon cast and bosses.
 * Mike (from the M$M model of TEKNO K.O.), the bodyguard, the ten zombis and the two city bosses
 * are modelled and rendered in Blender (scripts/mike-money-3d) into two atlases.
 * Until an atlas has loaded, the game keeps using the cartoon sprites drawn in code.
 */
export const CAST_URL = '/arcade/mike-money/cast-3d-v9.webp'
export const BOSSES_URL = '/arcade/mike-money/bosses-3d-v4.webp'
// Keep in sync with CAST and BOSSES in scripts/mike-money-3d/pack_atlas.py.
export const CAST_ROWS = ['mike', 'guarda', 'pesado', 'prestame', 'selfi', 'patinete', 'guia', 'excursion', 'mochila', 'foto', 'timbre', 'taichi', 'mikeidle', 'mikes', 'mikese', 'mikene', 'miken', 'mikeidlese', 'mikeidlee', 'mikeidlene', 'mikeidlen'] as const
export const BOSS_ROWS = ['tapon', 'tapon-rojo', 'dragon', 'seg-a', 'seg-b'] as const
export type CastName = (typeof CAST_ROWS)[number]
export type BossSpriteName = (typeof BOSS_ROWS)[number]

type Sheet = { url: string; rows: readonly string[]; frames: number; cellW: number; cellH: number; footX: number; footY: number; pxW: number; pxH: number; img: HTMLImageElement | null; ready: boolean }
const cast: Sheet = { url: CAST_URL, rows: CAST_ROWS, frames: 8, cellW: 80, cellH: 96, footX: 40, footY: 88, pxW: 192, pxH: 230, img: null, ready: false }
const bosses: Sheet = { url: BOSSES_URL, rows: BOSS_ROWS, frames: 4, cellW: 160, cellH: 128, footX: 80, footY: 100, pxW: 512, pxH: 410, img: null, ready: false }

function load(sheet: Sheet, onReady: () => void) {
  if (sheet.ready) { onReady(); return }
  if (!sheet.img) { sheet.img = new Image(); sheet.img.decoding = 'async'; sheet.img.src = sheet.url }
  const img = sheet.img
  const done = () => { if (img.naturalWidth) { sheet.ready = true; onReady() } }
  if (img.complete) done(); else img.addEventListener('load', done, { once: true })
}

/** Starts loading both atlases once; calls back each time one of them becomes drawable. */
export function loadCast(onReady: () => void) { load(cast, onReady); load(bosses, onReady) }
export const castReady = () => cast.ready
export const bossesReady = () => bosses.ready

function cell(sheet: Sheet, row: number, frame: number, unitScale: number, ax: number, ay: number): Sprite | null {
  if (!sheet.ready || !sheet.img || row < 0) return null
  const k = currentBakeScale() * unitScale
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(sheet.cellW * k); canvas.height = Math.ceil(sheet.cellH * k)
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.drawImage(sheet.img, (frame % sheet.frames) * sheet.pxW, row * sheet.pxH, sheet.pxW, sheet.pxH, 0, 0, canvas.width, canvas.height)
  return { canvas, w: sheet.cellW * unitScale, h: sheet.cellH * unitScale, ax: ax * unitScale, ay: ay * unitScale, finished: true }
}

/** One frame of a 3D character at the current bake scale, or null while the atlas loads. */
export function castSprite(name: CastName, frame: number, unitScale = 1): Sprite | null {
  return cell(cast, CAST_ROWS.indexOf(name), frame, unitScale, cast.footX, cast.footY)
}

/** One frame of a 3D boss. Anchored on the ground point, or on `anchor` (sprite units) when given. */
export function bossSprite(name: BossSpriteName, frame: number, unitScale = 1, anchor?: { x: number; y: number }): Sprite | null {
  return cell(bosses, BOSS_ROWS.indexOf(name), frame, unitScale, anchor?.x ?? bosses.footX, anchor?.y ?? bosses.footY)
}

/**
 * Gives the plain grey-lilac shirt of the common zombi a new colour, so a crowd is not all clones.
 * Only greyish-lilac mid tones change (the shirt); skin, hair, trousers, shoes and outline keep their colour.
 */
export function reshirt(s: Sprite | null, hue: number): Sprite | null {
  if (!s) return s
  const c = s.canvas.getContext('2d', { willReadFrequently: true })!, img = c.getImageData(0, 0, s.canvas.width, s.canvas.height), d = img.data
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, ch = max - min
    if (l < 0.3 || l > 0.74 || ch < 0.012) continue
    const sat = ch / (1 - Math.abs(2 * l - 1))
    if (sat > 0.22) continue
    let h = max === r ? ((g - b) / ch) % 6 : max === g ? (b - r) / ch + 2 : (r - g) / ch + 4
    h *= 60; if (h < 0) h += 360
    if (h < 215 || h > 300) continue
    // HSL to RGB with the new hue and a livelier saturation, same lightness.
    const S = 0.48, C = (1 - Math.abs(2 * l - 1)) * S, X = C * (1 - Math.abs(((hue / 60) % 2) - 1)), m = l - C / 2
    const [R, G, B] = hue < 60 ? [C, X, 0] : hue < 120 ? [X, C, 0] : hue < 180 ? [0, C, X] : hue < 240 ? [0, X, C] : hue < 300 ? [X, 0, C] : [C, 0, X]
    d[i] = (R + m) * 255; d[i + 1] = (G + m) * 255; d[i + 2] = (B + m) * 255
  }
  c.putImageData(img, 0, 0)
  return s
}
