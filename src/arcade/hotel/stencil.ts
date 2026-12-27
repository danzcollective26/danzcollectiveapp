/** What is painted on the floor of EL LOCAL: numbers, names and the flower, with worn edges. */
import * as THREE from 'three'
import { DISPLAY } from '../edificio/signs.ts'
import { PLACES } from './local.ts'

const W = 2048, H = 1024, CELL_W = 512, CELL_H = 150
export type Stencils = { texture: THREE.CanvasTexture; at: Record<string, [number, number, number, number]> }
export function paintStencils(): Stencils {
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const c = canvas.getContext('2d')!, at: Stencils['at'] = {}
  const put = (name: string, x: number, y: number, w: number, h: number, draw: () => void) => { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); draw(); c.restore(); at[name] = [x / W, 1 - (y + h) / H, w / W, h / H] }
  c.fillStyle = c.strokeStyle = '#ffffff'; c.textBaseline = 'middle'
  const fit = (t: string, x: number, y: number, size: number, wide: number) => { c.font = `400 ${size}px ${DISPLAY}, Impact, sans-serif`; const w = c.measureText(t).width; c.save(); c.translate(x, y); c.scale(Math.min(1, wide / w), 1); c.fillText(t, 0, 0); c.restore() }
  /** Bridges of a cut stencil and the wear of a lot of nights. */
  const worn = (w: number, h: number, seed: number) => { c.globalCompositeOperation = 'destination-out'; for (let x = 60; x < w; x += 118) c.fillRect(x, 0, 6, h); for (let i = 0; i < 90; i++) { const r = Math.abs(Math.sin(i * 91.7 + seed) * 43758) % 1, q = Math.abs(Math.sin(i * 47.3 + seed * 3) * 24634) % 1; c.beginPath(); c.arc(r * w, q * h, 1 + (i % 5), 0, 7); c.fill() } }
  const flower = (x: number, y: number, r: number) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.3, 0, 7); c.lineWidth = r * 0.12; c.stroke() } c.beginPath(); c.arc(x, y, r * 0.24, 0, 7); c.fill() }
  PLACES.forEach((p, i) => put(p.id, (i % 4) * CELL_W, Math.floor(i / 4) * CELL_H, CELL_W, CELL_H, () => { c.fillRect(6, 20, 128, 114); c.globalCompositeOperation = 'destination-out'; fit(String(i + 1).padStart(2, '0'), 18, 82, 104, 104); c.globalCompositeOperation = 'source-over'; fit(p.name.toUpperCase(), 152, 82, 128, 350); worn(CELL_W, CELL_H, i) }))
  put('danz', 0, 470, 1100, 400, () => { flower(200, 200, 170); fit('DANZ', 410, 214, 400, 680); worn(1100, 400, 31) })
  put('flor', 1660, 470, 360, 360, () => { flower(180, 180, 160); worn(360, 360, 5) })
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.NoColorSpace; texture.anisotropy = 4; return { texture, at }
}
