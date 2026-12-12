import { currentBakeScale, type Sprite } from './sprites.ts'

/**
 * MIKE&MONEY · 3D toon cast and bosses.
 * Mike (from the M$M model of TEKNO K.O.), the bodyguard, the ten zombis and the two city bosses
 * are modelled and rendered in Blender (scripts/mike-money-3d) into two atlases.
 * Until an atlas has loaded, the game keeps using the cartoon sprites drawn in code.
 */
export const CAST_URL = '/arcade/mike-money/cast-3d-v3.webp'
export const BOSSES_URL = '/arcade/mike-money/bosses-3d-v1.webp'
// Keep in sync with CAST and BOSSES in scripts/mike-money-3d/pack_atlas.py.
export const CAST_ROWS = ['mike', 'guarda', 'pesado', 'prestame', 'selfi', 'patinete', 'guia', 'excursion', 'mochila', 'foto', 'timbre', 'taichi', 'mikeidle'] as const
export const BOSS_ROWS = ['tapon', 'tapon-rojo', 'dragon', 'seg-a', 'seg-b'] as const
export type CastName = (typeof CAST_ROWS)[number]
export type BossSpriteName = (typeof BOSS_ROWS)[number]

type Sheet = { url: string; rows: readonly string[]; frames: number; cellW: number; cellH: number; footX: number; footY: number; pxW: number; pxH: number; img: HTMLImageElement | null; ready: boolean }
const cast: Sheet = { url: CAST_URL, rows: CAST_ROWS, frames: 8, cellW: 80, cellH: 96, footX: 40, footY: 88, pxW: 128, pxH: 154, img: null, ready: false }
const bosses: Sheet = { url: BOSSES_URL, rows: BOSS_ROWS, frames: 4, cellW: 160, cellH: 128, footX: 80, footY: 100, pxW: 256, pxH: 205, img: null, ready: false }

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
