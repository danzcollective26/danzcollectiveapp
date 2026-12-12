import { currentBakeScale, type Sprite } from './sprites.ts'

/**
 * MIKE&MONEY · 3D toon cast.
 * Mike, the bodyguard and the ten zombis are modelled and rendered in Blender
 * (scripts/mike-money-3d) into one atlas: a row per character, 8 walk frames per row.
 * Until the atlas has loaded, the game keeps using the cartoon sprites drawn in code.
 */
export const CAST_URL = '/arcade/mike-money/cast-3d-v2.webp'
// Keep in sync with ROWS in scripts/mike-money-3d/pack_atlas.py.
export const CAST_ROWS = ['mike', 'guarda', 'pesado', 'prestame', 'selfi', 'patinete', 'guia', 'excursion', 'mochila', 'foto', 'timbre', 'taichi'] as const
export type CastName = (typeof CAST_ROWS)[number]
const CELL_W = 80, CELL_H = 96, FOOT_X = 40, FOOT_Y = 88, PX_W = 128, PX_H = 154

let atlas: HTMLImageElement | null = null, ready = false

/** Starts loading the atlas once; calls back when the 3D cast can be drawn. */
export function loadCast(onReady: () => void) {
  if (ready) { onReady(); return }
  if (!atlas) { atlas = new Image(); atlas.decoding = 'async'; atlas.src = CAST_URL }
  const img = atlas
  const done = () => { if (img.naturalWidth) { ready = true; onReady() } }
  if (img.complete) done(); else img.addEventListener('load', done, { once: true })
}
export const castReady = () => ready

/** One walk frame of a 3D character at the current bake scale, or null while the atlas loads. */
export function castSprite(name: CastName, frame: number, unitScale = 1): Sprite | null {
  if (!ready || !atlas) return null
  const row = CAST_ROWS.indexOf(name), k = currentBakeScale() * unitScale
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(CELL_W * k); canvas.height = Math.ceil(CELL_H * k)
  const c = canvas.getContext('2d')!
  c.imageSmoothingQuality = 'high'
  c.drawImage(atlas, (frame % 8) * PX_W, row * PX_H, PX_W, PX_H, 0, 0, canvas.width, canvas.height)
  return { canvas, w: CELL_W * unitScale, h: CELL_H * unitScale, ax: FOOT_X * unitScale, ay: FOOT_Y * unitScale, finished: true }
}
