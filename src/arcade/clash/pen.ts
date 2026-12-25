/**
 * TEKNO K.O. — the few drawing calls the effects need. Phaser's Graphics already has them; the 3D
 * stage uses CanvasPen, the same calls on a 2D canvas laid over the scene.
 */
type Points = { x: number; y: number }[]
export interface Pen {
  fillStyle(color: number, alpha?: number): Pen
  lineStyle(width: number, color: number, alpha?: number): Pen
  fillRect(x: number, y: number, w: number, h: number): Pen
  strokeRect(x: number, y: number, w: number, h: number): Pen
  fillRoundedRect(x: number, y: number, w: number, h: number, r?: number): Pen
  strokeRoundedRect(x: number, y: number, w: number, h: number, r?: number): Pen
  fillCircle(x: number, y: number, r: number): Pen
  strokeCircle(x: number, y: number, r: number): Pen
  fillEllipse(x: number, y: number, w: number, h: number): Pen
  fillTriangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): Pen
  strokeTriangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): Pen
  lineBetween(ax: number, ay: number, bx: number, by: number): Pen
  fillPoints(points: Points, close?: boolean): Pen
  strokePoints(points: Points, close?: boolean, closePath?: boolean): Pen
  beginPath(): Pen
  arc(x: number, y: number, r: number, from: number, to: number): Pen
  slice(x: number, y: number, r: number, from: number, to: number): Pen
  strokePath(): Pen
  fillPath(): Pen
}

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`

export class CanvasPen implements Pen {
  private fill = '#fff'; private fillAlpha = 1; private line = '#fff'; private lineAlpha = 1; private width = 1
  constructor(readonly c: CanvasRenderingContext2D) {}
  fillStyle(color: number, alpha = 1) { this.fill = css(color); this.fillAlpha = Math.max(0, Math.min(1, alpha)); return this }
  lineStyle(width: number, color: number, alpha = 1) { this.width = Math.max(0, width); this.line = css(color); this.lineAlpha = Math.max(0, Math.min(1, alpha)); return this }
  fillPath() { this.c.globalAlpha = this.fillAlpha; this.c.fillStyle = this.fill; this.c.fill(); return this }
  strokePath() { if (!this.width) return this; this.c.globalAlpha = this.lineAlpha; this.c.strokeStyle = this.line; this.c.lineWidth = this.width; this.c.stroke(); return this }
  beginPath() { this.c.beginPath(); return this }
  arc(x: number, y: number, r: number, from: number, to: number) { this.c.arc(x, y, Math.max(0, r), from, to); return this }
  slice(x: number, y: number, r: number, from: number, to: number) { this.c.beginPath(); this.c.moveTo(x, y); this.c.arc(x, y, Math.max(0, r), from, to); this.c.closePath(); return this }
  private rect(x: number, y: number, w: number, h: number, r: number) { this.c.beginPath(); if (r) this.c.roundRect(x, y, w, h, r); else this.c.rect(x, y, w, h); return this }
  private oval(x: number, y: number, rx: number, ry: number) { this.c.beginPath(); this.c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2); return this }
  private path(points: Points, close: boolean) { this.c.beginPath(); points.forEach((p, i) => i ? this.c.lineTo(p.x, p.y) : this.c.moveTo(p.x, p.y)); if (close) this.c.closePath(); return this }
  fillRect(x: number, y: number, w: number, h: number) { return this.rect(x, y, w, h, 0).fillPath() }
  strokeRect(x: number, y: number, w: number, h: number) { return this.rect(x, y, w, h, 0).strokePath() }
  fillRoundedRect(x: number, y: number, w: number, h: number, r = 20) { return this.rect(x, y, w, h, r).fillPath() }
  strokeRoundedRect(x: number, y: number, w: number, h: number, r = 20) { return this.rect(x, y, w, h, r).strokePath() }
  fillCircle(x: number, y: number, r: number) { return this.oval(x, y, r, r).fillPath() }
  strokeCircle(x: number, y: number, r: number) { return this.oval(x, y, r, r).strokePath() }
  fillEllipse(x: number, y: number, w: number, h: number) { return this.oval(x, y, w / 2, h / 2).fillPath() }
  fillTriangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number) { return this.path([{ x: ax, y: ay }, { x: bx, y: by }, { x: cx, y: cy }], true).fillPath() }
  strokeTriangle(ax: number, ay: number, bx: number, by: number, cx: number, cy: number) { return this.path([{ x: ax, y: ay }, { x: bx, y: by }, { x: cx, y: cy }], true).strokePath() }
  lineBetween(ax: number, ay: number, bx: number, by: number) { return this.path([{ x: ax, y: ay }, { x: bx, y: by }], false).strokePath() }
  fillPoints(points: Points) { return this.path(points, true).fillPath() }
  strokePoints(points: Points, close = false, closePath = false) { return this.path(points, close || closePath).strokePath() }
}
