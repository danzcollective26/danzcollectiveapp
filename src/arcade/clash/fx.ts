/**
 * TEKNO K.O. — effects drawn with Graphics: what each fighter throws, the prop or force behind
 * each special and the DROP shows. They only read the engine state.
 */
import { defOf, moveOf, type ClashState, type Fighter } from './engine'
import type { FighterDef, MoveSlot } from './fighters'
import type { Pen } from './pen'

type Map1 = (v: number) => number
const hex = (color: string) => Number.parseInt(color.slice(1), 16)

/** Tapered crescent between two angles (degrees, 0 = forward, 90 = up) around a shoulder or hip. */
export function crescent(g: Pen, x: number, y: number, r: number, from: number, to: number, facing: number, color: number, alpha: number, thick = 0.34, squash = 1) {
  const outer: { x: number; y: number }[] = [], inner: { x: number; y: number }[] = [], n = 14
  for (let i = 0; i <= n; i++) {
    const k = i / n, a = (from + (to - from) * k) * Math.PI / 180, w = r * (1 - thick * k * k)
    const c = Math.cos(a) * facing, s = -Math.sin(a) * squash
    outer.push({ x: x + c * r, y: y + s * r }); inner.unshift({ x: x + c * w, y: y + s * w })
  }
  g.fillStyle(color, alpha).fillPoints([...outer, ...inner], true)
}
/** Comic impact star. */
export function star(g: Pen, x: number, y: number, r: number, points: number, turn: number, color: number, alpha = 1, /** Only the outline, this thick. */ line = 0) {
  const list: { x: number; y: number }[] = []
  for (let i = 0; i < points * 2; i++) { const a = turn + i * Math.PI / points, q = i % 2 ? r * 0.42 : r * (0.82 + ((i * 7) % 5) * 0.09); list.push({ x: x + Math.cos(a) * q, y: y + Math.sin(a) * q }) }
  if (line) g.lineStyle(line, color, alpha).strokePoints(list, true, true); else g.fillStyle(color, alpha).fillPoints(list, true)
}

type Prop = 'waves' | 'tape' | 'truss' | 'axe' | 'shield' | 'steam' | 'flash' | 'glitch' | 'thrust' | 'torch' | 'case' | 'coins' | 'umbrella' | 'vinyl' | 'yolks' | 'roar'
export const PROPS: Partial<Record<FighterDef['id'], Partial<Record<MoveSlot, Prop>>>> = {
  juanfranela: { special2: 'tape', antiair: 'steam' },
  chicharro: { special: 'vinyl', special2: 'waves', antiair: 'waves' },
  jokannon: { special2: 'thrust', antiair: 'shield' },
  luismisil: { heavy: 'thrust', special2: 'thrust', antiair: 'thrust' },
  mesm: { special2: 'coins', antiair: 'coins' },
  roncero: { special2: 'case', antiair: 'umbrella' },
  cosanostra: { special2: 'flash', antiair: 'flash' },
  leonidas: { heavy: 'shield', special2: 'roar', antiair: 'shield' },
  bauldozer: { heavy: 'case', special: 'case', special2: 'truss', antiair: 'case' },
  tomyhawk: { heavy: 'axe', special2: 'vinyl', antiair: 'axe' },
  monolito: { heavy: 'torch', special2: 'yolks' },
  alpixel: { heavy: 'flash', special2: 'glitch', antiair: 'glitch' },
}

/** Props that the 3D stage models instead of drawing. */
const SOLID: Prop[] = ['tape', 'truss', 'axe', 'shield', 'case', 'coins', 'umbrella', 'vinyl', 'yolks']

/** The object or force that makes a special recognisable, stretched over its real hitbox. */
export function moveFx(g: Pen, f: Fighter, sx: Map1, sy: Map1, z: number, reduced: boolean, solid = false) {
  const move = moveOf(f), prop = f.move ? PROPS[f.def]?.[f.move] : undefined
  if (!move || !prop || (solid && SOLID.includes(prop))) return
  const into = f.frame - move.startup
  if (into < 0 || into > move.active + 6) return
  const def = defOf(f), color = hex(def.color), dir = f.facing
  const fade = into > move.active ? 1 - (into - move.active) / 6 : 1, t = Math.min(1, into / Math.max(1, move.active))
  const [ahead, bottom, w, h] = move.box
  const X = (u: number) => sx(f.x + dir * u), Y = (v: number) => sy(f.y + v)
  const midY = bottom + h / 2, far = ahead + w, spin = reduced ? 0 : f.frame * 0.5
  switch (prop) {
    case 'waves': for (let i = 0; i < 3; i++) { const k = (t + i / 3) % 1; g.lineStyle((9 - k * 5) * z, i % 2 ? 0xffffff : color, fade * (1 - k * 0.7)).beginPath().arc(X(ahead - 20), Y(midY), (30 + k * (w + 20)) * z, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9).strokePath() } break
    case 'tape': {
      const end = 60 + (far - 60) * Math.min(1, t * 2), y = Y(midY + 24)
      g.fillStyle(0x15121a, fade).fillRect(Math.min(X(60), X(end)), y - 8 * z, Math.abs(X(end) - X(60)), 16 * z)
      g.fillStyle(0xffd23f, fade).fillRect(Math.min(X(60), X(end)), y - 6 * z, Math.abs(X(end) - X(60)), 12 * z)
      g.lineStyle(2 * z, 0x15121a, fade); for (let u = 70; u < end; u += 12) g.lineBetween(X(u), y - 6 * z, X(u), y - (u % 24 < 12 ? -1 : 2) * z)
      g.fillStyle(0xd8dde8, fade).fillRect(X(end) - 4 * z, y - 11 * z, 8 * z, 22 * z); break
    }
    case 'truss': {
      const a = X(ahead - 10), b = X(far), y = Y(24)
      g.lineStyle(8 * z, 0x15121a, fade).lineBetween(a, y - 14 * z, b, y - 14 * z).lineBetween(a, y + 12 * z, b, y + 12 * z)
      g.lineStyle(5 * z, 0xc9ced8, fade).lineBetween(a, y - 14 * z, b, y - 14 * z).lineBetween(a, y + 12 * z, b, y + 12 * z)
      g.lineStyle(3 * z, 0x99a0b0, fade); for (let u = ahead; u < far - 10; u += 26) g.lineBetween(X(u), y + 12 * z, X(u + 13), y - 14 * z).lineBetween(X(u + 13), y - 14 * z, X(u + 26), y + 12 * z)
      break
    }
    case 'axe': {
      const up = f.move === 'antiair', a = (up ? -10 + 150 * t : 100 - 120 * t) * Math.PI / 180, r = (up ? 150 : far - 10) * z
      const cx = X(10), cy = Y(150), ex = cx + Math.cos(a) * r * dir, ey = cy - Math.sin(a) * r
      crescent(g, cx, cy, r, up ? -10 + 150 * t - 80 : 100 - 120 * t + 80, up ? -10 + 150 * t : 100 - 120 * t, dir, 0xffffff, 0.35 * fade, 0.5)
      const mx = cx + (ex - cx) * 0.6, my = cy + (ey - cy) * 0.6
      g.lineStyle(12 * z, 0x15121a, fade).lineBetween(mx, my, ex, ey); g.lineStyle(7 * z, 0xb07a3f, fade).lineBetween(mx, my, ex, ey)
      const nx = -(ey - cy) / r, ny = (ex - cx) / r, ux = (ex - cx) / r, uy = (ey - cy) / r, q = 30 * z
      const blade = [{ x: ex - ux * q * 0.9, y: ey - uy * q * 0.9 }, { x: ex + nx * q * 1.5 - ux * q * 1.3, y: ey + ny * q * 1.5 - uy * q * 1.3 }, { x: ex + nx * q * 1.5 + ux * q * 0.6, y: ey + ny * q * 1.5 + uy * q * 0.6 }, { x: ex, y: ey }]
      g.fillStyle(0xd7dde8, fade).fillPoints(blade, true); g.lineStyle(3 * z, 0x15121a, fade).strokePoints(blade, true, true); break
    }
    case 'shield': {
      const bronze = f.def === 'leonidas', cx = X(ahead + w * (bronze ? 0.85 : 0.6)), cy = Y(midY - (f.move === 'antiair' ? 20 : -28)), r = (bronze ? 66 : 84) * (0.85 + 0.15 * t) * z, n = f.def === 'jokannon' ? 6 : 26
      const list = Array.from({ length: n }, (_, i) => ({ x: cx + Math.cos(i / n * 6.283 + 0.52) * r * 0.8, y: cy + Math.sin(i / n * 6.283 + 0.52) * r }))
      g.fillStyle(bronze ? 0xc9923a : color, (bronze ? 1 : 0.3) * fade).fillPoints(list, true); g.lineStyle(7 * z, 0x15121a, fade).strokePoints(list, true, true); g.lineStyle(4 * z, hex(def.color), fade).strokePoints(list, true, true)
      if (n === 6) for (let i = 0; i < 6; i++) g.lineStyle(2 * z, 0xffd9a8, 0.7 * fade).lineBetween(cx, cy, list[i].x, list[i].y)
      else g.fillStyle(0x8f2030, fade).fillEllipse(cx, cy, r * 1.05, r * 1.3).fillStyle(0xf0c060, fade).fillCircle(cx, cy, r * 0.24)
      break
    }
    case 'steam': for (let i = 0; i < 9; i++) { const k = (t * 0.8 + i / 9) % 1; g.fillStyle(0xe8f6ff, 0.42 * fade * (1 - k)).fillCircle(X(ahead + 34 + Math.sin(i * 4.1) * 44 * k), Y(130 + k * 190), (16 + k * 34) * z) } break
    case 'flash': {
      const cx = X(64), cy = Y(midY + 10)
      g.fillStyle(0xfff6d8, 0.42 * fade).fillTriangle(cx, cy, X(far + 40), Y(midY + 88), X(far + 40), Y(midY - 78))
      star(g, cx, cy, 44 * z * (1.1 - t * 0.5), 8, spin * 0.2, 0xffffff, fade); break
    }
    case 'glitch': { const c = [0xff2fd6, 0x30e6ff, 0x3fff8f, 0xffffff]; for (let i = 0; i < 16; i++) { const q = (i * 53 + Math.floor(f.frame / 2) * 37) % 100 / 100, u = ahead + q * w, v = bottom + ((i * 31 + Math.floor(f.frame / 2) * 17) % 100) / 100 * h; g.fillStyle(c[i % 4], 0.85 * fade).fillRect(X(u) - 12 * z, Y(v), (12 + i % 4 * 9) * z, (6 + i % 3 * 6) * z) } break }
    case 'thrust': {
      const up = f.move === 'antiair'
      for (let i = 0; i < 6; i++) { const k = i / 6, u = up ? Math.sin(i * 3 + spin) * 12 : -30 - k * 90, v = up ? 20 - k * 80 : midY - 20 + Math.sin(i * 3 + spin) * 12; g.fillStyle(i < 2 ? 0xfff2a8 : i < 4 ? 0xffa62f : color, 0.8 * fade * (1 - k * 0.6)).fillCircle(X(u), Y(v), (26 - i * 3) * z) }
      break
    }
    case 'torch': g.fillStyle(0xfff0a8, 0.4 * fade).fillTriangle(X(118), Y(midY + 24), X(far + 90), Y(midY + 92), X(far + 90), Y(midY - 60)); g.fillStyle(0xffffff, 0.75 * fade).fillTriangle(X(118), Y(midY + 24), X(far + 50), Y(midY + 50), X(far + 50), Y(midY - 6)); break
    case 'case': {
      const s = f.def === 'roncero' ? 0.6 : 1, cx = X(far - 40), cy = Y(f.move === 'special2' ? 36 : midY), a = 50 * s * z, b = 40 * s * z
      g.fillStyle(0x15121a, fade).fillRoundedRect(cx - a - 4 * z, cy - b - 4 * z, a * 2 + 8 * z, b * 2 + 8 * z, 8 * z)
      g.fillStyle(f.def === 'roncero' ? 0x3a2d24 : 0x3c4252, fade).fillRoundedRect(cx - a, cy - b, a * 2, b * 2, 6 * z)
      g.lineStyle(5 * z, 0xc9ced8, fade).strokeRect(cx - a + 4 * z, cy - b + 4 * z, a * 2 - 8 * z, b * 2 - 8 * z); g.lineStyle(3 * z, 0xc9ced8, fade).lineBetween(cx - a, cy, cx + a, cy)
      g.fillStyle(0xffd21f, fade).fillRect(cx - 9 * z, cy - 8 * z, 18 * z, 16 * z); break
    }
    case 'coins': for (let i = 0; i < 9; i++) { const a = i / 9 * 5 + spin * 0.4, u = ahead + w * 0.45 + Math.cos(a) * w * 0.55, v = midY + Math.sin(a) * h * 0.42; g.fillStyle(0x15121a, fade).fillCircle(X(u), Y(v), 13 * z); g.fillStyle(0xffcf3f, fade).fillCircle(X(u), Y(v), 10 * z); g.fillStyle(0xfff0b0, fade).fillCircle(X(u) - 3 * z, Y(v) - 3 * z, 4 * z) } break
    case 'umbrella': {
      const cx = X(66), cy = Y(232), r = 104 * z * Math.min(1, 0.5 + t)
      g.lineStyle(6 * z, 0x15121a, fade).lineBetween(X(40), Y(180), cx, cy - r * 0.9)
      crescent(g, cx, cy, r, 0, 180, dir, 0x15121a, fade, 0, 0.8)
      const dome = Array.from({ length: 17 }, (_, i) => ({ x: cx + Math.cos(i / 16 * Math.PI) * r, y: cy - Math.sin(i / 16 * Math.PI) * r * 0.8 }))
      g.fillStyle(0x20304f, fade).fillPoints(dome, true); g.lineStyle(4 * z, color, fade).strokePoints(dome, true, true); for (const k of [0.3, 0.5, 0.7]) g.lineStyle(2 * z, color, 0.8 * fade).lineBetween(cx, cy - r * 0.8, cx + (k - 0.5) * 2 * r, cy)
      break
    }
    case 'vinyl': { const cx = X(ahead + w * 0.62), cy = Y(midY), r = 46 * z; g.fillStyle(0x15121a, fade).fillCircle(cx, cy, r); for (const k of [0.85, 0.68, 0.52]) g.lineStyle(1.6 * z, 0x5c5566, fade).strokeCircle(cx, cy, r * k); g.fillStyle(color, fade).fillCircle(cx, cy, r * 0.36); g.fillStyle(0xffffff, 0.35 * fade).slice(cx, cy, r, spin, spin + 0.5).fillPath().slice(cx, cy, r, spin + Math.PI, spin + Math.PI + 0.5).fillPath(); break }
    case 'yolks': for (let i = 0; i < 5; i++) { const k = (t * 4 + i / 5) % 1, u = 90 + k * (w - 10), v = midY + Math.sin(i * 2.4) * h * 0.4; g.lineStyle(9 * z, 0xffffff, 0.35 * fade * (1 - k * 0.5)).lineBetween(X(u - 40), Y(v), X(u), Y(v)); g.fillStyle(0xffd9b0, fade).fillCircle(X(u), Y(v), 10 * z) } break
    case 'roar': for (let i = 0; i < 4; i++) { const k = (t + i / 4) % 1; crescent(g, X(20), Y(150), (50 + k * 150) * z, -42, 42, dir, i % 2 ? 0xffd9a0 : color, 0.7 * fade * (1 - k * 0.6), 0.16) } break
  }
}

export function drawShot(o: Pen, p: ClashState['projectiles'][number], owner: ReturnType<typeof defOf>, sx: (x: number) => number, sy: (y: number) => number, zoom: number, time: number, reduced: boolean) {
  const dir = Math.sign(p.vx) || 1, x = sx(p.x), y = sy(p.y), z = zoom
  const look = owner.moves.special.projectile?.look ?? 'tag'
  const wob = reduced ? 0 : Math.sin(time / 50)
  if (look === 'pins') {
    for (const dy of [-12, 0, 12]) {
      const tail = x - dir * 40 * z, head = x + dir * 18 * z, yy = y + dy * z + wob * dy * 0.1 * z
      o.lineStyle(3 * z, 0xd8dde8, 1).lineBetween(tail, yy - dy * 0.3 * z, head, yy)
      o.fillStyle(0x5fd4ff, 1).fillCircle(tail, yy - dy * 0.3 * z, 5 * z)
    }
  } else if (look === 'match') {
    o.lineStyle(6 * z, 0xe9c98f, 1).lineBetween(x - dir * 24 * z, y, x + dir * 14 * z, y)
    o.fillStyle(0xe8213a, 1).fillCircle(x + dir * 16 * z, y, 6 * z)
    o.fillStyle(0xffb020, 0.9).fillCircle(x + dir * 22 * z, y - (3 + wob * 2) * z, (8 + wob * 2) * z)
    o.fillStyle(0xfff2a8, 1).fillCircle(x + dir * 21 * z, y - 2 * z, 4 * z)
  } else if (look === 'bills') {
    for (let i = 0; i < 3; i++) {
      const bx = x - dir * i * 18 * z, by = y + (i - 1) * 12 * z + (reduced ? 0 : Math.sin(time / 80 + i * 2) * 6 * z)
      o.fillStyle(0x2f9e57, 1).fillRect(bx - 18 * z, by - 9 * z, 36 * z, 18 * z)
      o.lineStyle(2 * z, 0x0b3b20, 1).strokeRect(bx - 18 * z, by - 9 * z, 36 * z, 18 * z)
      o.fillStyle(0xc8ffd8, 1).fillCircle(bx, by, 5 * z)
    }
  } else if (look === 'missile') {
    o.fillStyle(0xff4fa8, 0.5).fillTriangle(x - dir * 22 * z, y - 8 * z, x - dir * 22 * z, y + 8 * z, x - dir * (52 + wob * 8) * z, y)
    o.fillStyle(0xd8dde8, 1).fillRect(dir > 0 ? x - 22 * z : x - 10 * z, y - 8 * z, 32 * z, 16 * z)
    o.fillStyle(0xe8213a, 1).fillTriangle(x + dir * 10 * z, y - 8 * z, x + dir * 10 * z, y + 8 * z, x + dir * 26 * z, y)
    o.fillStyle(0x3a3a40, 1).fillTriangle(x - dir * 22 * z, y - 8 * z, x - dir * 14 * z, y - 8 * z, x - dir * 26 * z, y - 18 * z).fillTriangle(x - dir * 22 * z, y + 8 * z, x - dir * 14 * z, y + 8 * z, x - dir * 26 * z, y + 18 * z)
  } else if (look === 'axe') {
    // Spinning toy axe: wooden handle and a grey blade.
    const a = reduced ? 0 : time / 40 * dir
    const hx = Math.cos(a) * 26 * z, hy = Math.sin(a) * 26 * z
    o.lineStyle(7 * z, 0xa8743a, 1).lineBetween(x - hx, y - hy, x + hx, y + hy)
    o.fillStyle(0xc9ced8, 1).fillTriangle(x + hx, y + hy, x + hx * 0.4 - hy * 0.9, y + hy * 0.4 + hx * 0.9, x + hx * 0.4 + hy * 0.2, y + hy * 0.4 - hx * 0.2)
    o.lineStyle(2 * z, 0x0b0b0f, 1).strokeTriangle(x + hx, y + hy, x + hx * 0.4 - hy * 0.9, y + hy * 0.4 + hx * 0.9, x + hx * 0.4 + hy * 0.2, y + hy * 0.4 - hx * 0.2)
  } else if (look === 'pixel') {
    // A dead pixel crawling on the floor, flickering through RGB before it pops.
    const c = [0xff2f6d, 0x3fff8f, 0x3fd0ff][Math.floor(time / 90) % 3]
    const k = reduced ? 1 : 1 + Math.sin(time / 60) * 0.12
    o.fillStyle(0x0b0b0f, 1).fillRect(x - 20 * z * k, y - 20 * z * k, 40 * z * k, 40 * z * k)
    o.fillStyle(c, 1).fillRect(x - 15 * z * k, y - 15 * z * k, 30 * z * k, 30 * z * k)
    o.fillStyle(0xffffff, 0.8).fillRect(x - 15 * z * k, y - 15 * z * k, 10 * z * k, 10 * z * k)
  } else {
    o.fillStyle(hex(owner.accent), 1).fillRect(x - (p.w / 2) * z, sy(p.y + p.h / 2), p.w * z, p.h * z)
    o.lineStyle(2 * z, hex(owner.color), 1).lineBetween(sx(p.x - p.vx * 3), y, sx(p.x - p.vx * 7), y)
  }
}

/** DROP shows that are only objects, which the 3D stage models. */
const SOLID_DROPS: FighterDef['id'][] = ['juanfranela', 'jokannon', 'cosanostra', 'leonidas', 'bauldozer', 'tomyhawk', 'mesm']

/** Per-fighter DROP show, drawn over everything while the super is active. `solid`: the objects are already on stage in 3D. */
export function superFx(fx: Pen, screen: { width: number; height: number }, f: Fighter, d: Fighter, sx: (x: number) => number, sy: (y: number) => number, zoom: number, time: number, reduced: boolean, solid = false) {
  const move = moveOf(f); if (!move || (solid && SOLID_DROPS.includes(f.def))) return
  const t = Math.min(1, f.frame / (move.startup + move.active)), z = zoom
  const dx = sx(d.x), dy = sy(d.y)
  const wob = reduced ? 0 : Math.sin(time / 45)
  switch (f.def) {
    case 'juanfranela': {
      // The blue-eyed dog takes the measurements, then a giant ball of yarn.
      const ang = reduced ? 0 : time / 120
      const hx = dx + Math.cos(ang) * 70 * z, hy = dy - (150 + Math.sin(ang) * 50) * z
      fx.fillStyle(0x8f8f9f, 1).fillEllipse(hx, hy, 70 * z, 58 * z)
      fx.fillStyle(0xf4f0e6, 1).fillEllipse(hx, hy + 10 * z, 44 * z, 34 * z)
      fx.fillStyle(0x8f8f9f, 1).fillTriangle(hx - 30 * z, hy - 14 * z, hx - 18 * z, hy - 44 * z, hx - 6 * z, hy - 20 * z).fillTriangle(hx + 30 * z, hy - 14 * z, hx + 18 * z, hy - 44 * z, hx + 6 * z, hy - 20 * z)
      fx.fillStyle(0x5fd4ff, 1).fillCircle(hx - 12 * z, hy - 4 * z, 6 * z).fillCircle(hx + 12 * z, hy - 4 * z, 6 * z)
      fx.fillStyle(0x0b0b0f, 1).fillCircle(hx, hy + 8 * z, 6 * z)
      fx.lineStyle(4 * z, 0xffd23f, 0.9).lineBetween(sx(f.x), sy(f.y + 160), hx, hy)
      if (t > 0.75) { fx.fillStyle(0x5fd4ff, 1).fillCircle(dx, dy - 300 * z * (1 - (t - 0.75) * 4), 60 * z); fx.lineStyle(4 * z, 0x1f6fa8, 1).strokeCircle(dx, dy - 300 * z * (1 - (t - 0.75) * 4), 60 * z) }
      break
    }
    case 'chicharro':
      for (let i = 0; i < 4; i++) {
        const r = ((t * 4 + i / 4) % 1) * 420 * z
        fx.lineStyle(10 * z, i % 2 ? 0xe8213a : 0xf4f0e6, 0.8 * (1 - r / (420 * z))).strokeCircle(sx(f.x), sy(f.y + 140), r)
      }
      break
    case 'jokannon': {
      const y = dy - (700 - 560 * Math.min(1, t * 1.3)) * z
      fx.fillStyle(0xff8a1f, 1).fillRoundedRect(dx - 90 * z, y - 140 * z, 180 * z, 140 * z, 30 * z)
      fx.lineStyle(6 * z, 0x0b0b0f, 1).strokeRoundedRect(dx - 90 * z, y - 140 * z, 180 * z, 140 * z, 30 * z)
      for (let i = 1; i < 4; i++) fx.lineBetween(dx - 90 * z + i * 45 * z, y - 140 * z, dx - 90 * z + i * 45 * z, y - 60 * z)
      for (let i = 0; i < 5; i++) fx.lineStyle(2 * z, 0xffb060, 0.6).lineBetween(dx - 80 * z, y - (20 + i * 25) * z, dx + 80 * z, y - (20 + i * 25) * z)
      break
    }
    case 'luismisil': {
      if (t < 0.6) {
        if (solid) break
        const k = t / 0.6, mx = dx + (1 - k) * 200 * z, my = dy - (900 * (1 - k) + 120) * z
        fx.fillStyle(0xff4fa8, 0.6).fillTriangle(mx - 14 * z, my - 30 * z, mx + 14 * z, my - 30 * z, mx + 60 * z, my - 160 * z)
        fx.fillStyle(0xd8dde8, 1).fillRect(mx - 14 * z, my - 50 * z, 28 * z, 60 * z)
        fx.fillStyle(0xe8213a, 1).fillTriangle(mx - 14 * z, my + 10 * z, mx + 14 * z, my + 10 * z, mx, my + 34 * z)
      } else {
        const k = (t - 0.6) / 0.4
        fx.fillStyle(0xffd23f, (solid ? 0.35 : 0.8) * (1 - k)).fillCircle(dx, dy - 120 * z, (80 + 220 * k) * z)
        fx.fillStyle(0xff4fa8, (solid ? 0.3 : 0.7) * (1 - k)).fillCircle(dx, dy - 120 * z, (40 + 140 * k) * z)
      }
      break
    }
    case 'roncero': {
      fx.fillStyle(0xfff2a8, 0.18).fillTriangle(sx(f.x), sy(620), sx(f.x) - 120 * z, sy(f.y), sx(f.x) + 120 * z, sy(f.y))
      if (!solid) for (let i = 0; i < 30; i++) {
        const px = dx + Math.sin(i * 12.9) * 220 * z, py = dy - ((i * 37 + t * 900) % 520) * z
        fx.fillStyle([0xff2f6d, 0x3fd0ff, 0xffd23f, 0xc8ff3f][i % 4], 1).fillRect(px, py, 10 * z, (6 + wob * 3) * z)
      }
      break
    }
    case 'monolito': {
      const cy = dy - 150 * z, r = (90 - 30 * Math.min(1, t * 2)) * z
      fx.lineStyle(6 * z, 0xff2f2f, 0.95).strokeCircle(dx, cy, r).lineBetween(dx - r * 1.4, cy, dx - r * 0.5, cy).lineBetween(dx + r * 0.5, cy, dx + r * 1.4, cy).lineBetween(dx, cy - r * 1.4, dx, cy - r * 0.5).lineBetween(dx, cy + r * 0.5, dx, cy + r * 1.4)
      fx.fillStyle(0xffd400, 0.12).fillRect(0, 0, screen.width, screen.height)
      break
    }
    case 'cosanostra': {
      // AfterMovie: film frames replay the night around the rival, then the clapperboard snaps.
      for (let i = 0; i < 5; i++) {
        const a = (reduced ? 0 : time / 500) + i * 1.257, fx0 = dx + Math.cos(a) * 170 * z, fy0 = dy - (160 + Math.sin(a) * 90) * z
        fx.fillStyle(0x0b0b0f, 0.9).fillRect(fx0 - 46 * z, fy0 - 32 * z, 92 * z, 64 * z)
        fx.fillStyle(0xc9a227, 0.8).fillRect(fx0 - 38 * z, fy0 - 22 * z, 76 * z, 44 * z)
        for (let k = 0; k < 4; k++) fx.fillStyle(0xf4f0e6, 1).fillRect(fx0 - 42 * z + k * 24 * z, fy0 - 30 * z, 8 * z, 5 * z).fillRect(fx0 - 42 * z + k * 24 * z, fy0 + 25 * z, 8 * z, 5 * z)
      }
      if (t > 0.8) { fx.fillStyle(0x0b0b0f, 1).fillRect(dx - 70 * z, dy - 420 * z, 140 * z, 80 * z); fx.fillStyle(0xf4f0e6, 1); for (let k = 0; k < 4; k++) fx.fillTriangle(dx - 70 * z + k * 35 * z, dy - 420 * z, dx - 52 * z + k * 35 * z, dy - 420 * z, dx - 70 * z + k * 35 * z, dy - 400 * z) }
      break
    }
    case 'leonidas': {
      // A giant gold record drops onto the rival.
      const y = dy - (620 - 470 * Math.min(1, t * 1.4)) * z, r = 110 * z
      fx.fillStyle(0xffc93f, 1).fillCircle(dx, y - r, r); fx.lineStyle(4 * z, 0x8a5a10, 1).strokeCircle(dx, y - r, r).strokeCircle(dx, y - r, r * 0.66)
      fx.fillStyle(0xd8202c, 1).fillCircle(dx, y - r, r * 0.3); fx.fillStyle(0x0b0b0f, 1).fillCircle(dx, y - r, 6 * z)
      fx.fillStyle(0xffffff, 0.5).fillTriangle(dx - r * 0.5, y - r * 1.6, dx - r * 0.2, y - r * 1.75, dx - r * 0.75, y - r * 1.2)
      break
    }
    case 'bauldozer':
      // The stage comes down: truss bars and boxes falling.
      for (let i = 0; i < 6; i++) {
        const fy = dy - (700 - ((t * 900 + i * 110) % 700)) * z, fxx = dx + (i - 2.5) * 50 * z
        if (i % 2) fx.fillStyle(0x3b3448, 1).fillRect(fxx - 50 * z, fy - 8 * z, 100 * z, 16 * z)
        else fx.fillStyle(0x1b1526, 1).fillRect(fxx - 26 * z, fy - 26 * z, 52 * z, 52 * z)
        fx.lineStyle(3 * z, 0xffd21f, 1).strokeRect(fxx - 26 * z, fy - (i % 2 ? 8 : 26) * z, 52 * z, (i % 2 ? 16 : 52) * z)
      }
      break
    case 'tomyhawk':
      for (let i = 0; i < 10; i++) {
        const ax = dx + Math.sin(i * 5.1) * 180 * z, ay = dy - (640 - ((t * 1000 + i * 70) % 640)) * z, a = (reduced ? 0 : time / 60) + i
        fx.lineStyle(6 * z, 0xa8743a, 1).lineBetween(ax - Math.cos(a) * 22 * z, ay - Math.sin(a) * 22 * z, ax + Math.cos(a) * 22 * z, ay + Math.sin(a) * 22 * z)
        fx.fillStyle(0xc9ced8, 1).fillCircle(ax + Math.cos(a) * 22 * z, ay + Math.sin(a) * 22 * z, 12 * z)
      }
      break
    case 'alpixel': {
      // Export progress bar; at 100 % the screen glitches.
      const bw = 300 * z, bx = dx - bw / 2, by = dy - 340 * z
      if (!solid) fx.fillStyle(0x0b0b0f, 0.9).fillRect(bx - 6 * z, by - 6 * z, bw + 12 * z, 40 * z)
      if (!solid) fx.fillStyle(0x30e6ff, 1).fillRect(bx, by, bw * Math.min(1, t * 1.2), 28 * z)
      if (t > 0.8 && !reduced) for (let i = 0; i < 8; i++) fx.fillStyle([0xff2fd6, 0x30e6ff, 0x3fff8f][i % 3], 0.35).fillRect(0, ((i * 97 + time / 3) % screen.height), screen.width, 10 * z)
      break
    }
    case 'mesm':
      for (let i = 0; i < 24; i++) {
        const px = dx + Math.sin(i * 7.3) * 200 * z, py = dy - (560 - ((i * 53 + t * 1100) % 560)) * z
        fx.fillStyle(0x2f9e57, 1).fillRect(px, py, 34 * z, 16 * z)
      }
      break
  }
}
