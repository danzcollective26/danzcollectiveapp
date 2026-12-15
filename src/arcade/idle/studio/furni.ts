/** Muebles del estudio dibujados a mano en píxeles. Ningún recurso externo. */
import { TEE_COLORS } from "./avatar.ts"
import { pixelText } from "./font.ts"
import { box, boxColors, outlineSolid, diamond, fillPoly, HALF_H, HALF_W, iso, line, makeHD, px, shade, type Ctx, type Pt } from "./pixel.ts"
import type { FurniKind } from "./layout.ts"

export const FURNI_H = 96

/** Planos o casi transparentes: sin contorno. */
const FLAT_KINDS = new Set<FurniKind>(["rug", "greenfloor", "dancefloor", "discoball"])

type Painter = (ctx: Ctx, o: Pt, w: number, d: number, tint: string | undefined, extra: number) => void

const P = (o: Pt, x: number, y: number, z = 0): Pt => {
  const p = iso(x, y, z)
  return { x: p.x + o.x, y: p.y + o.y }
}

const C = boxColors
const WOOD = "#8a5a36"
const DARK = "#26232c"
const METAL = "#8e939c"

/** Sombra de contacto dura: un rombo plano semitransparente, sin difuminar. */
function shadow(ctx: Ctx, o: Pt, x: number, y: number, w: number, d: number) {
  ctx.globalAlpha = 0.26
  diamond(ctx, o, x - 0.04, y + 0.02, w + 0.12, d + 0.1, "#0b0614")
  ctx.globalAlpha = 1
}

function disc(ctx: Ctx, c: Pt, rad: number, color: string, hole?: string) {
  ctx.fillStyle = color
  for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
    if (x * x + y * y <= rad * rad + rad * 0.6) ctx.fillRect(Math.round(c.x + x), Math.round(c.y + y), 1, 1)
  }
  if (hole) px(ctx, c.x, c.y, hole)
}

function flowerMark(ctx: Ctx, c: Pt, color: string) {
  for (const [dx, dy] of [[0, -2], [2, -1], [2, 1], [0, 2], [-2, 1], [-2, -1]]) px(ctx, c.x + dx!, c.y + dy!, color)
  px(ctx, c.x, c.y, color)
}

/** Una hoja: rombo alargado con mitad clara, mitad oscura y nervio central. */
function leaf(ctx: Ctx, base: Pt, ang: number, len: number, wid: number, color: string) {
  const dx = Math.cos(ang)
  const dy = Math.sin(ang)
  const tip = { x: base.x + dx * len, y: base.y + dy * len }
  const mid = { x: base.x + dx * len * 0.45, y: base.y + dy * len * 0.45 }
  const l = { x: mid.x - dy * wid, y: mid.y + dx * wid }
  const r = { x: mid.x + dy * wid, y: mid.y - dx * wid }
  fillPoly(ctx, [base, l, tip, r], shade(color, -0.18))
  fillPoly(ctx, [base, dy > 0 ? r : l, tip], color)
  line(ctx, base, { x: base.x + dx * len * 0.8, y: base.y + dy * len * 0.8 }, shade(color, -0.32))
}

/** Planta de hojas reales: abanico de hojas, las de atrás primero. */
function leaves(ctx: Ctx, c: Pt, seed: number) {
  const greens = ["#2f8f4e", "#3fae5e", "#4fbf6b", "#62c977"]
  const n = 11
  const list = Array.from({ length: n }, (_, i) => {
    const ang = -Math.PI * (0.08 + 0.84 * (i / (n - 1))) + Math.sin(i * 3.1 + seed) * 0.12
    const len = 9 + ((i * 5 + Math.round(seed * 3)) % 5)
    return { ang, len, wid: 2.2 + (i % 2) * 0.6, color: greens[(i + Math.round(seed)) % greens.length]! }
  })
  // primero las más verticales (al fondo), después las que caen a los lados
  list.sort((p, q) => Math.abs(Math.sin(q.ang)) - Math.abs(Math.sin(p.ang)))
  for (const f of list) leaf(ctx, { x: c.x, y: c.y + 4 }, f.ang, f.len, f.wid, f.color)
  // dos hojas delanteras que caen sobre la maceta
  leaf(ctx, { x: c.x, y: c.y + 4 }, Math.PI * 0.18, 7, 2, greens[2]!)
  leaf(ctx, { x: c.x, y: c.y + 4 }, Math.PI * 0.82, 7, 2, greens[1]!)
}

/** Rectángulo pintado sobre la cara delantera izquierda (y fija) de un mueble. */
function faceRect(ctx: Ctx, o: Pt, x0: number, x1: number, y: number, z0: number, z1: number, color: string) {
  fillPoly(ctx, [P(o, x0, y, z0), P(o, x1, y, z0), P(o, x1, y, z1), P(o, x0, y, z1)], color)
}

const painters: Partial<Record<FurniKind, Painter>> = {
  rug(ctx, o, w, d, tint = "#2b2140") {
    diamond(ctx, o, 0.08, 0.08, w - 0.16, d - 0.16, shade(tint, 0.25))
    diamond(ctx, o, 0.2, 0.2, w - 0.4, d - 0.4, tint)
    for (let i = 0; i < w * d * 3; i++) {
      const p = P(o, 0.3 + ((i * 0.37) % (w - 0.6)), 0.3 + ((i * 0.61) % (d - 0.6)))
      px(ctx, p.x, p.y, shade(tint, 0.35))
    }
    flowerMark(ctx, P(o, w / 2, d / 2), shade(tint, 0.5))
  },
  chair(ctx, o, _w, _d, tint = "#e23b3b") {
    shadow(ctx, o, 0.25, 0.25, 0.5, 0.5)
    box(ctx, o, 0.46, 0.46, 0, 0.08, 0.08, 7, C("#2a2a2e", false))
    box(ctx, o, 0.25, 0.25, 7, 0.5, 0.5, 3, C(tint))
    box(ctx, o, 0.18, 0.25, 9, 0.09, 0.5, 13, C(shade(tint, -0.08)))
  },
  console(ctx, o, w, d) {
    shadow(ctx, o, 0.1, 0.05, w - 0.2, d - 0.1)
    box(ctx, o, 0.1, 0.05, 0, w - 0.2, d - 0.1, 13, C("#3a3346"))
    box(ctx, o, 0.2, 0.2, 13, w - 0.5, d - 0.4, 2, C(DARK))
    for (let i = 0; i < 14; i++) {
      const p = P(o, 0.3 + (i % 3) * 0.12, 0.3 + Math.floor(i / 3) * 0.3, 15)
      px(ctx, p.x, p.y, ["#d9ff6b", "#e94f6b", "#6ad7ff"][i % 3]!)
    }
    box(ctx, o, 0.62, 0.35, 15, 0.1, d - 0.9, 13, C("#16161a"))
    const g = P(o, 0.72, d / 2, 22)
    px(ctx, g.x, g.y, "#d9ff6b")
    flowerMark(ctx, P(o, 0.72, d / 2 + 0.2, 24), "#3a3346")
  },
  lamp(ctx, o, _w, _d, tint = "#f6d36b") {
    shadow(ctx, o, 0.3, 0.3, 0.4, 0.4)
    box(ctx, o, 0.35, 0.35, 0, 0.3, 0.3, 2, C(DARK))
    box(ctx, o, 0.47, 0.47, 2, 0.06, 0.06, 26, C("#3a3a40", false))
    box(ctx, o, 0.3, 0.3, 26, 0.4, 0.4, 7, C(tint))
    ctx.globalAlpha = 0.25
    disc(ctx, P(o, 0.5, 0.5, 22), 8, tint)
    ctx.globalAlpha = 1
  },
  speaker(ctx, o) {
    shadow(ctx, o, 0.22, 0.22, 0.56, 0.56)
    // patas, caja, bisel de la tapa y rejilla
    for (const [fx, fy] of [[0.25, 0.7], [0.68, 0.7], [0.68, 0.26]]) box(ctx, o, fx!, fy!, 0, 0.06, 0.06, 2, C("#0e0e10", false))
    box(ctx, o, 0.22, 0.22, 2, 0.56, 0.56, 24, C("#1d1d21"))
    box(ctx, o, 0.26, 0.26, 26, 0.48, 0.48, 1, C("#2a2a30", false))
    faceRect(ctx, o, 0.26, 0.74, 0.78, 4, 24, "#16161a")
    // woofer con anillos, tweeter y puerto reflex
    const wc = P(o, 0.5, 0.78, 10)
    disc(ctx, wc, 4, "#2e2e36")
    disc(ctx, wc, 3, "#3a3a42")
    disc(ctx, wc, 1, "#55555f", "#d9ff6b")
    disc(ctx, P(o, 0.5, 0.78, 19), 2, "#3a3a42", "#e9e4da")
    faceRect(ctx, o, 0.36, 0.64, 0.78, 4.5, 5.5, "#050506")
    flowerMark(ctx, P(o, 0.66, 0.78, 23), "#3a3a44")
  },
  mic(ctx, o) {
    box(ctx, o, 0.4, 0.4, 0, 0.2, 0.2, 1, C(DARK, false))
    box(ctx, o, 0.48, 0.48, 1, 0.04, 0.04, 22, C("#55555c", false))
    box(ctx, o, 0.43, 0.43, 23, 0.14, 0.14, 6, C("#c9c9d1"))
    px(ctx, P(o, 0.5, 0.5, 30).x, P(o, 0.5, 0.5, 30).y, "#6e6e76")
  },
  onair(ctx, o) {
    box(ctx, o, 0.48, 0.48, 0, 0.05, 0.05, 20, C("#3a3a40", false))
    box(ctx, o, 0.05, 0.45, 20, 0.9, 0.14, 13, C("#c0262b"))
    const t = P(o, 0.14, 0.59, 31)
    pixelText(ctx, "ON", t.x + 2, t.y + 1, "#fff2c2", 0.5)
    pixelText(ctx, "AIR", t.x, t.y + 7, "#fff2c2", 0.5)
  },
  keys(ctx, o, w) {
    box(ctx, o, 0.2, 0.4, 0, 0.06, 0.2, 11, C(DARK, false))
    box(ctx, o, w - 0.26, 0.4, 0, 0.06, 0.2, 11, C(DARK, false))
    box(ctx, o, 0.1, 0.3, 11, w - 0.2, 0.42, 3, C("#1c1c20"))
    for (let i = 0; i < 16; i++) {
      const p = P(o, 0.2 + i * ((w - 0.4) / 16), 0.62, 14)
      px(ctx, p.x, p.y, i % 7 === 2 || i % 7 === 5 ? "#26262a" : "#f3f0e8", 1, 2)
    }
  },
  crate(ctx, o) {
    shadow(ctx, o, 0.15, 0.15, 0.7, 0.7)
    box(ctx, o, 0.15, 0.15, 0, 0.7, 0.7, 12, C(WOOD))
    for (let i = 0; i < 6; i++) {
      const a = P(o, 0.25 + i * 0.1, 0.22, 12)
      const b = P(o, 0.25 + i * 0.1, 0.78, 12)
      line(ctx, { x: a.x, y: a.y - 4 }, { x: b.x, y: b.y - 4 }, i % 2 ? "#141416" : "#2a2a30")
    }
  },
  plant(ctx, o) {
    shadow(ctx, o, 0.3, 0.3, 0.4, 0.4)
    box(ctx, o, 0.3, 0.3, 0, 0.4, 0.4, 9, C("#c86a3c"))
    leaves(ctx, P(o, 0.5, 0.5, 18), 1.7)
  },
  goldstand(ctx, o, _w, _d, tint = "#f2c14e") {
    box(ctx, o, 0.3, 0.3, 0, 0.4, 0.4, 2, C(DARK))
    box(ctx, o, 0.45, 0.2, 2, 0.1, 0.6, 20, C("#2a2a2e"))
    const c = P(o, 0.55, 0.5, 12)
    disc(ctx, c, 5, tint, "#2a2a2e")
    disc(ctx, { x: c.x - 1, y: c.y - 1 }, 1, shade(tint, 0.5))
  },
  platinum(ctx, o, w, d) {
    painters.goldstand!(ctx, o, w, d, "#dfe6ef", 0)
  },
  shelf(ctx, o, w, _d, _t, goods) {
    const posts = [0.1, w - 0.16]
    for (const x of posts) for (const y of [0.15, 0.75]) box(ctx, o, x, y, 0, 0.06, 0.06, 34, C("#5a5e66", false))
    for (let level = 0; level < 3; level++) box(ctx, o, 0.08, 0.12, 4 + level * 11, w - 0.16, 0.72, 2, C("#b9bcc3", false))
    const colors = ["#d9ff6b", "#e94f6b", "#6ad7ff", "#f2b533", "#7b4bc4"]
    const n = Math.min(30, goods)
    for (let i = 0; i < n; i++) {
      const level = Math.floor(i / 10)
      const k = i % 10
      const bx = 0.16 + (k % 5) * ((w - 0.4) / 5)
      const by = 0.2 + Math.floor(k / 5) * 0.32
      box(ctx, o, bx, by, 6 + level * 11, 0.22, 0.24, 4, C(colors[i % colors.length]!, false))
    }
  },
  packtable(ctx, o, w, d) {
    shadow(ctx, o, 0.1, 0.05, w - 0.2, d - 0.1)
    for (const y of [0.1, d - 0.18]) box(ctx, o, 0.15, y, 0, 0.08, 0.08, 12, C(METAL, false))
    box(ctx, o, 0.1, 0.05, 12, w - 0.2, d - 0.1, 2, C("#c8a26e"))
    box(ctx, o, 0.25, 0.35, 14, 0.5, 0.55, 7, C("#c79a5b"))
    line(ctx, P(o, 0.25, 0.62, 21), P(o, 0.75, 0.62, 21), "#e9d2a8")
    box(ctx, o, 0.35, d - 0.7, 14, 0.25, 0.25, 3, C("#e9e4da"))
  },
  boxes(ctx, o) {
    shadow(ctx, o, 0.1, 0.1, 0.8, 0.8)
    box(ctx, o, 0.1, 0.1, 0, 0.8, 0.8, 11, C("#c79a5b"))
    box(ctx, o, 0.18, 0.18, 11, 0.6, 0.6, 10, C("#d2a868"))
    box(ctx, o, 0.25, 0.25, 21, 0.45, 0.45, 8, C("#c79a5b"))
    flowerMark(ctx, P(o, 0.5, 0.9, 5), "#8a5a36")
    flowerMark(ctx, P(o, 0.48, 0.78, 15), "#8a5a36")
  },
  cart(ctx, o) {
    box(ctx, o, 0.2, 0.3, 0, 0.6, 0.4, 2, C(METAL))
    box(ctx, o, 0.2, 0.3, 2, 0.06, 0.4, 22, C("#5a5e66", false))
    box(ctx, o, 0.3, 0.32, 2, 0.45, 0.36, 9, C("#c79a5b"))
    disc(ctx, P(o, 0.25, 0.75, 1), 2, "#1b1b1f")
  },
  pallet(ctx, o, w) {
    shadow(ctx, o, 0.05, 0.1, w - 0.1, 0.8)
    box(ctx, o, 0.05, 0.1, 0, w - 0.1, 0.8, 4, C("#b78a55"))
    box(ctx, o, 0.15, 0.2, 4, w - 0.3, 0.6, 18, C("#c79a5b"))
    ctx.globalAlpha = 0.35
    box(ctx, o, 0.13, 0.18, 4, w - 0.26, 0.64, 19, C("#e9f4ff", false))
    ctx.globalAlpha = 1
  },
  rack(ctx, o, _w, d) {
    for (const y of [0.1, d - 0.16]) {
      box(ctx, o, 0.45, y, 0, 0.08, 0.08, 30, C(METAL, false))
      box(ctx, o, 0.35, y - 0.05, 0, 0.3, 0.16, 1, C("#5a5e66", false))
    }
    box(ctx, o, 0.47, 0.1, 30, 0.04, d - 0.2, 2, C("#b9bcc3", false))
    const n = 6
    for (let i = 0; i < n; i++) {
      const tee = TEE_COLORS[i % 3]!
      const y = 0.25 + i * ((d - 0.5) / n)
      box(ctx, o, 0.3, y, 13, 0.4, 0.18, 16, C(tee.shirt, false))
      const m = P(o, 0.5, y + 0.18, 22)
      px(ctx, m.x, m.y, tee.mark[0]!)
    }
  },
  cuttable(ctx, o, w, d) {
    shadow(ctx, o, 0.05, 0.05, w - 0.1, d - 0.1)
    for (const y of [0.1, d - 0.2]) for (const x of [0.12, w - 0.22]) box(ctx, o, x, y, 0, 0.1, 0.1, 13, C(WOOD, false))
    box(ctx, o, 0.05, 0.05, 13, w - 0.1, d - 0.1, 3, C("#e6c899"))
    box(ctx, o, 0.2, 0.3, 16, 0.6, 1.1, 1, C("#e94f9b", false))
    line(ctx, P(o, 0.3, 1.6, 17), P(o, 0.55, 1.75, 17), "#cfd3db")
    line(ctx, P(o, 0.35, 1.55, 17), P(o, 0.6, 1.8, 17), "#cfd3db")
  },
  mannequin(ctx, o, _w, _d, _tint, extra = 0) {
    // extra 1..3: lleva una camiseta real del colectivo (TEE_COLORS)
    const tee = extra > 0 ? TEE_COLORS[(extra - 1) % TEE_COLORS.length] : undefined
    box(ctx, o, 0.35, 0.35, 0, 0.3, 0.3, 2, C(DARK))
    box(ctx, o, 0.48, 0.48, 2, 0.04, 0.04, 12, C("#3a3a40", false))
    box(ctx, o, 0.32, 0.38, 14, 0.36, 0.24, 16, C(tee?.shirt ?? "#d9ff6b"))
    box(ctx, o, 0.42, 0.44, 30, 0.16, 0.12, 4, C("#e9d9c4"))
    if (tee) {
      const m = P(o, 0.52, 0.62, 22)
      tee.mark.forEach((color, i) => px(ctx, m.x - 1 + i, m.y, color))
    } else flowerMark(ctx, P(o, 0.52, 0.62, 22), "#1b1522")
  },
  merchbag(ctx, o) {
    // Yepo Bag colgada de un perchero de pie
    shadow(ctx, o, 0.25, 0.3, 0.5, 0.4)
    box(ctx, o, 0.38, 0.4, 0, 0.24, 0.24, 2, C(DARK))
    box(ctx, o, 0.48, 0.48, 2, 0.04, 0.04, 34, C(METAL, false))
    const t = P(o, 0.5, 0.5, 34)
    px(ctx, t.x - 1, t.y - 1, METAL, 3, 2)
    // asas
    const x0 = Math.round(t.x - 6)
    const y0 = Math.round(t.y + 7)
    for (const hx of [x0 + 2, x0 + 8]) {
      px(ctx, hx, y0 - 5, "#b59c6e", 1, 5)
      px(ctx, hx + 1, y0 - 6, "#b59c6e", 2, 1)
      px(ctx, hx + 3, y0 - 5, "#b59c6e", 1, 5)
    }
    // bolsa de tela con su franja de colores
    px(ctx, x0, y0, "#e6dcc6", 13, 13)
    px(ctx, x0, y0, "#d6c6a3", 1, 13)
    px(ctx, x0 + 12, y0, "#f9f2e2", 1, 13)
    px(ctx, x0, y0 + 12, "#cdbb95", 13, 1)
    px(ctx, x0 + 1, y0, "#f9f2e2", 11, 1)
    ;["#e94f9b", "#d9ff6b", "#3b8fd1", "#f2b533"].forEach((color, i) => px(ctx, x0 + 3 + i * 2, y0 + 6, color, 2, 2))
  },
  merchshort(ctx, o) {
    // YEPO SWIM SHORT en una percha de pie
    shadow(ctx, o, 0.25, 0.3, 0.5, 0.4)
    box(ctx, o, 0.38, 0.4, 0, 0.24, 0.24, 2, C(DARK))
    box(ctx, o, 0.48, 0.48, 2, 0.04, 0.04, 34, C(METAL, false))
    const t = P(o, 0.5, 0.5, 34)
    px(ctx, t.x - 8, t.y + 1, METAL, 17, 1)
    px(ctx, t.x - 1, t.y - 1, METAL, 3, 2)
    const x0 = Math.round(t.x - 7)
    const y0 = Math.round(t.y + 2)
    const sea = "#1f1f22"
    const seaD = "#0f0f12"
    // cintura con cordón
    px(ctx, x0, y0, "#f3eee2", 15, 2)
    px(ctx, x0 + 6, y0 + 2, "#f3eee2", 1, 3)
    px(ctx, x0 + 8, y0 + 2, "#f3eee2", 1, 2)
    // cuerpo y perneras
    px(ctx, x0, y0 + 2, sea, 15, 4)
    px(ctx, x0 + 1, y0 + 6, sea, 13, 1)
    px(ctx, x0, y0 + 6, sea, 6, 6)
    px(ctx, x0 + 9, y0 + 6, sea, 6, 6)
    px(ctx, x0 + 6, y0 + 6, seaD, 3, 1)
    px(ctx, x0, y0 + 2, seaD, 1, 10)
    px(ctx, x0 + 5, y0 + 7, seaD, 1, 5)
    px(ctx, x0 + 14, y0 + 2, "#3a3a40", 1, 10)
    px(ctx, x0, y0 + 11, seaD, 6, 1)
    px(ctx, x0 + 9, y0 + 11, seaD, 6, 1)
    // olas y flores
    for (const [dx, dy, color] of [[2, 4, "#f3eee2"], [3, 3, "#f3eee2"], [4, 4, "#f3eee2"], [10, 5, "#f3eee2"], [11, 4, "#f3eee2"], [12, 5, "#f3eee2"], [2, 9, "#d9ff6b"], [11, 8, "#e94f9b"], [12, 9, "#e94f9b"]] as const) px(ctx, x0 + dx, y0 + dy, color)
  },
  dogbed(ctx, o, _w, _d, tint = "#e94f6b") {
    // cama de perro: borde blando y cojín
    shadow(ctx, o, 0.12, 0.12, 0.76, 0.76)
    box(ctx, o, 0.12, 0.12, 0, 0.76, 0.76, 3, C(shade(tint, -0.15)))
    box(ctx, o, 0.12, 0.12, 3, 0.76, 0.16, 4, C(tint))
    box(ctx, o, 0.12, 0.28, 3, 0.16, 0.6, 4, C(tint))
    box(ctx, o, 0.28, 0.28, 3, 0.6, 0.6, 1, C("#f3eee2", false))
    const b = P(o, 0.55, 0.55, 5)
    for (const [dx, dy] of [[-3, 0], [-2, -1], [2, -1], [3, 0], [-2, 1], [2, 1]] as const) px(ctx, b.x + dx, b.y + dy, "#e3d6bd")
    px(ctx, b.x - 2, b.y, "#e3d6bd", 5, 1)
  },
  dogbowl(ctx, o) {
    // cuenco y hueso
    shadow(ctx, o, 0.25, 0.3, 0.5, 0.4)
    box(ctx, o, 0.28, 0.32, 0, 0.32, 0.32, 3, C("#3b8fd1"))
    diamond(ctx, o, 0.32, 0.36, 0.24, 0.24, "#8a5a36", 3)
    const b = P(o, 0.68, 0.62, 1)
    px(ctx, b.x - 3, b.y, "#f3eee2", 7, 1)
    px(ctx, b.x - 4, b.y - 1, "#f3eee2", 2, 3)
    px(ctx, b.x + 3, b.y - 1, "#f3eee2", 2, 3)
  },
  neon(ctx, o) {
    // letrero de neón DANZ sobre peana
    shadow(ctx, o, 0.2, 0.3, 0.6, 0.4)
    box(ctx, o, 0.2, 0.4, 0, 0.6, 0.2, 4, C(DARK))
    box(ctx, o, 0.2, 0.46, 4, 0.6, 0.08, 18, C("#17131c"))
    ctx.globalAlpha = 0.4
    faceRect(ctx, o, 0.22, 0.78, 0.54, 6, 21, "#ff7ab8")
    ctx.globalAlpha = 1
    const c = P(o, 0.5, 0.54, 13)
    for (const [dx, dy] of [[0, -3], [3, -1], [3, 2], [0, 3], [-3, 2], [-3, -1]] as const) px(ctx, c.x + dx - 1, c.y + dy - 1, "#ffd1ea", 2, 2)
    px(ctx, c.x - 1, c.y - 1, "#d9ff6b", 2, 2)
  },
  arcade(ctx, o) {
    // máquina recreativa
    shadow(ctx, o, 0.18, 0.18, 0.64, 0.64)
    box(ctx, o, 0.2, 0.2, 0, 0.6, 0.6, 40, C("#3a2a6e"))
    box(ctx, o, 0.2, 0.2, 40, 0.6, 0.6, 4, C("#e94f9b"))
    faceRect(ctx, o, 0.26, 0.74, 0.8, 24, 37, "#101011")
    faceRect(ctx, o, 0.3, 0.7, 0.8, 26, 35, "#36b3c9")
    faceRect(ctx, o, 0.42, 0.5, 0.8, 29, 32, "#d9ff6b")
    faceRect(ctx, o, 0.2, 0.8, 0.8, 18, 21, "#26232c")
    for (const [x, color] of [[0.3, "#e94f4f"], [0.48, "#f2b533"], [0.62, "#3b8fd1"]] as const) faceRect(ctx, o, x, x + 0.07, 0.8, 19, 21, color)
  },
  pouf(ctx, o, _w, _d, tint = "#d9ff6b") {
    shadow(ctx, o, 0.2, 0.2, 0.6, 0.6)
    // tambor redondeado: base estrecha, cuerpo y almohadón abombado
    box(ctx, o, 0.26, 0.26, 0, 0.48, 0.48, 2, C(shade(tint, -0.35), false))
    box(ctx, o, 0.2, 0.2, 2, 0.6, 0.6, 7, C(tint))
    box(ctx, o, 0.24, 0.24, 9, 0.52, 0.52, 2, C(shade(tint, 0.1), false))
    // costura y botones del capitoné
    faceRect(ctx, o, 0.22, 0.78, 0.8, 5, 5.6, shade(tint, -0.25))
    for (const [bx, by] of [[0.38, 0.38], [0.62, 0.38], [0.38, 0.62], [0.62, 0.62], [0.5, 0.5]]) {
      const b = P(o, bx!, by!, 11)
      px(ctx, b.x, b.y, shade(tint, -0.35))
    }
  },
  palm(ctx, o) {
    shadow(ctx, o, 0.25, 0.25, 0.5, 0.5)
    box(ctx, o, 0.3, 0.3, 0, 0.4, 0.4, 8, C("#f3eee2"))
    box(ctx, o, 0.47, 0.47, 8, 0.06, 0.06, 22, C("#8a5a36", false))
    const top = P(o, 0.5, 0.5, 31)
    const fronds: [number, string][] = [[-1.75, "#2f8f4e"], [-1.2, "#3fae5e"], [-2.3, "#3fae5e"], [-0.35, "#4fbf6b"], [-2.8, "#4fbf6b"], [0.25, "#62c977"], [2.9, "#62c977"]]
    for (const [ang, color] of fronds) leaf(ctx, top, ang, 13, 2.6, color)
    disc(ctx, top, 1, "#6b4426")
  },
  synth(ctx, o) {
    // sintetizador en soporte de tijera
    shadow(ctx, o, 0.15, 0.3, 0.7, 0.4)
    line(ctx, P(o, 0.25, 0.4, 0), P(o, 0.75, 0.6, 14), "#55555c")
    line(ctx, P(o, 0.75, 0.4, 0), P(o, 0.25, 0.6, 14), "#55555c")
    box(ctx, o, 0.15, 0.35, 14, 0.7, 0.3, 3, C("#26232c"))
    for (let i = 0; i < 9; i++) {
      const k = P(o, 0.2 + i * 0.07, 0.64, 17)
      px(ctx, k.x, k.y, i % 3 === 1 ? "#101011" : "#f3eee2", 1, 2)
    }
    const kn = P(o, 0.3, 0.42, 17)
    px(ctx, kn.x, kn.y, "#f2b533")
    px(ctx, kn.x + 3, kn.y + 1, "#e94f6b")
  },
  jukebox(ctx, o) {
    shadow(ctx, o, 0.18, 0.18, 0.64, 0.64)
    box(ctx, o, 0.2, 0.25, 0, 0.6, 0.5, 30, C("#8a3a2a"))
    box(ctx, o, 0.25, 0.3, 30, 0.5, 0.4, 5, C("#f2b533"))
    faceRect(ctx, o, 0.26, 0.74, 0.75, 20, 28, "#fff2c2")
    ;["#e94f9b", "#36b3c9", "#d9ff6b", "#f2b533"].forEach((color, i) => faceRect(ctx, o, 0.3 + i * 0.11, 0.36 + i * 0.11, 0.75, 21, 27, color))
    faceRect(ctx, o, 0.24, 0.76, 0.75, 14, 15, "#d9ff6b")
    faceRect(ctx, o, 0.24, 0.76, 0.75, 8, 9, "#e94f9b")
  },
  pizza(ctx, o) {
    // cajas de pizza apiladas
    shadow(ctx, o, 0.15, 0.15, 0.7, 0.7)
    for (let i = 0; i < 3; i++) box(ctx, o, 0.15 + (i % 2) * 0.04, 0.15, i * 3, 0.66, 0.66, 3, C(i === 2 ? "#e9d9b4" : "#d8c39a"))
    const t = P(o, 0.5, 0.5, 9)
    px(ctx, t.x - 2, t.y - 1, "#e94f4f", 5, 2)
  },
  sewing(ctx, o, w) {
    shadow(ctx, o, 0.05, 0.1, w - 0.1, 0.8)
    for (const x of [0.1, w - 0.2]) box(ctx, o, x, 0.15, 0, 0.1, 0.7, 12, C(WOOD, false))
    box(ctx, o, 0.05, 0.1, 12, w - 0.1, 0.8, 2, C("#c8a26e"))
    box(ctx, o, 0.5, 0.3, 14, 0.9, 0.3, 4, C("#f3f0e8"))
    box(ctx, o, 1.2, 0.3, 18, 0.2, 0.3, 7, C("#f3f0e8"))
    box(ctx, o, 0.5, 0.3, 25, 0.9, 0.3, 3, C("#f3f0e8"))
    px(ctx, P(o, 0.9, 0.6, 22).x, P(o, 0.9, 0.6, 22).y, "#e94f4f")
  },
  tees(ctx, o) {
    box(ctx, o, 0.15, 0.15, 0, 0.7, 0.7, 10, C("#d8d2c4"))
    for (let i = 0; i < 4; i++) box(ctx, o, 0.25, 0.25, 10 + i * 3, 0.5, 0.5, 3, C(TEE_COLORS[i % 3]!.shirt, false))
  },
  display(ctx, o, w) {
    shadow(ctx, o, 0.05, 0.15, w - 0.1, 0.7)
    box(ctx, o, 0.05, 0.15, 0, w - 0.1, 0.7, 10, C("#f3f0e8"))
    faceRect(ctx, o, 0.15, w - 0.15, 0.85, 3, 7, "#e2ddd1")
    for (let i = 0; i < 3; i++) box(ctx, o, 0.3 + i * 0.5, 0.35, 10, 0.3, 0.3, 4, C(TEE_COLORS[i]!.shirt, false))
    // vitrina: cristal, postes de canto y reflejo en diagonal
    ctx.globalAlpha = 0.3
    box(ctx, o, 0.05, 0.15, 10, w - 0.1, 0.7, 12, C("#bfe9ff", false))
    ctx.globalAlpha = 1
    for (const [cx, cy] of [[0.05, 0.85], [w - 0.09, 0.85], [w - 0.09, 0.15]]) box(ctx, o, cx!, cy! - 0.04, 10, 0.04, 0.04, 12, C("#c9c9d1", false))
    box(ctx, o, 0.05, 0.15, 22, w - 0.1, 0.7, 1, C("#e9e4da", false))
    for (let k = 0; k < 2; k++) line(ctx, P(o, 0.3 + k * 0.9, 0.85, 12), P(o, 0.5 + k * 0.9, 0.85, 20), "#f4fbff")
  },
  greenfloor(ctx, o, w, d) {
    diamond(ctx, o, 0, 0, w, d, "#2fbf5b")
    diamond(ctx, o, 0.05, 0.05, w - 0.1, d - 0.1, "#38cf66")
  },
  tripod(ctx, o) {
    const top = P(o, 0.5, 0.5, 22)
    for (const [x, y] of [[0.2, 0.3], [0.8, 0.4], [0.5, 0.85]]) line(ctx, P(o, x!, y!), top, "#2a2a2e")
    box(ctx, o, 0.3, 0.4, 22, 0.4, 0.22, 8, C("#1b1b1f"))
    box(ctx, o, 0.18, 0.45, 24, 0.12, 0.12, 4, C("#3a3a42"))
    px(ctx, P(o, 0.6, 0.62, 29).x, P(o, 0.6, 0.62, 29).y, "#e94f4f")
  },
  softbox(ctx, o) {
    const top = P(o, 0.5, 0.5, 30)
    for (const [x, y] of [[0.25, 0.3], [0.75, 0.35], [0.5, 0.8]]) line(ctx, P(o, x!, y!), top, "#2a2a2e")
    box(ctx, o, 0.25, 0.3, 28, 0.5, 0.4, 14, C("#2a2a2e"))
    box(ctx, o, 0.27, 0.68, 29, 0.46, 0.04, 12, C("#fffbe6", false))
    ctx.globalAlpha = 0.18
    disc(ctx, P(o, 0.5, 0.9, 34), 10, "#fff6c8")
    ctx.globalAlpha = 1
  },
  editdesk(ctx, o, w, d) {
    shadow(ctx, o, 0.1, 0.05, w - 0.2, d - 0.1)
    box(ctx, o, 0.1, 0.05, 0, w - 0.2, d - 0.1, 13, C("#2d2f36"))
    box(ctx, o, 0.6, 0.15, 13, 0.1, 0.8, 12, C("#16161a"))
    box(ctx, o, 0.6, 1.05, 13, 0.1, 0.8, 12, C("#16161a"))
    box(ctx, o, 0.25, 0.6, 13, 0.25, 0.7, 1, C("#3a3a42", false))
    ctx.globalAlpha = 0.35
    disc(ctx, P(o, 0.5, d / 2, 22), 9, "#6ad7ff")
    ctx.globalAlpha = 1
  },
  monitors(ctx, o) {
    box(ctx, o, 0.15, 0.2, 0, 0.7, 0.6, 12, C("#2a2a2e"))
    box(ctx, o, 0.2, 0.25, 12, 0.6, 0.5, 18, C("#1b1b1f"))
    const colors = ["#6ad7ff", "#e94f9b", "#d9ff6b", "#f2b533"]
    for (let i = 0; i < 4; i++) {
      const p = P(o, 0.27 + (i % 2) * 0.28, 0.75, 16 + Math.floor(i / 2) * 7)
      fillPoly(ctx, [{ x: p.x, y: p.y }, { x: p.x + 4, y: p.y + 2 }, { x: p.x + 4, y: p.y + 7 }, { x: p.x, y: p.y + 5 }], colors[i]!)
    }
  },
  printer(ctx, o, w, d, tint = "#d9ff6b") {
    shadow(ctx, o, 0.08, 0.05, w - 0.16, d - 0.1)
    box(ctx, o, 0.08, 0.05, 0, w - 0.16, d - 0.1, 12, C("#4a4d55"))
    // marco de la impresora
    const z = 12
    for (const [x, y] of [[0.2, 0.25], [0.8, 0.25], [0.2, 1.65], [0.8, 1.65]]) box(ctx, o, x!, y!, z, 0.06, 0.06, 20, C("#1b1b1f", false))
    box(ctx, o, 0.2, 0.25, z + 20, 0.66, 1.46, 2, C("#1b1b1f", false))
    box(ctx, o, 0.3, 0.7, z, 0.4, 0.6, 1, C("#5a5e66", false))
    box(ctx, o, 0.42, 0.85, z + 1, 0.18, 0.3, 6, C(tint, false))
    box(ctx, o, 0.45, 0.9, z + 16, 0.12, 0.12, 4, C("#e9e4da", false))
  },
  spools(ctx, o) {
    box(ctx, o, 0.12, 0.12, 0, 0.76, 0.76, 2, C("#5a5e66"))
    box(ctx, o, 0.12, 0.12, 16, 0.76, 0.76, 2, C("#5a5e66"))
    const colors = ["#e94f6b", "#d9ff6b", "#6ad7ff", "#f2b533", "#7b4bc4", "#f3f0e8"]
    for (let i = 0; i < 6; i++) {
      const c = P(o, 0.3 + (i % 3) * 0.2, 0.82, 6 + Math.floor(i / 3) * 16)
      disc(ctx, c, 3, colors[i]!, "#222")
    }
  },
  counter(ctx, o, w) {
    shadow(ctx, o, 0.05, 0.15, w - 0.1, 0.7)
    box(ctx, o, 0.05, 0.15, 0, w - 0.1, 0.7, 14, C("#e94f6b"))
    box(ctx, o, 0.0, 0.1, 14, w, 0.8, 2, C("#f3f0e8"))
    const t = P(o, 0.3, 0.85, 11)
    pixelText(ctx, "PRIMOS", t.x, t.y, "#fff2c2", 0.5)
    box(ctx, o, 1.3, 0.3, 16, 0.3, 0.3, 6, C("#2a2a2e"))
  },
  trophies(ctx, o) {
    box(ctx, o, 0.1, 0.25, 0, 0.8, 0.5, 30, C(WOOD))
    for (let i = 0; i < 3; i++) {
      box(ctx, o, 0.2 + i * 0.24, 0.6, 30, 0.12, 0.12, 3, C("#f2c14e", false))
      box(ctx, o, 0.17 + i * 0.24, 0.57, 33, 0.18, 0.18, 4, C("#f2c14e", false))
    }
  },
  execdesk(ctx, o, w, d) {
    shadow(ctx, o, 0.08, 0.05, w - 0.16, d - 0.1)
    box(ctx, o, 0.08, 0.05, 0, w - 0.16, d - 0.1, 14, C("#4a2a1e"))
    box(ctx, o, 0.05, 0.02, 14, w - 0.1, d - 0.04, 2, C("#6b3b28"))
    box(ctx, o, 0.3, 0.3, 16, 0.3, 0.4, 1, C("#f3f0e8", false))
    box(ctx, o, 0.3, 1.2, 16, 0.25, 0.3, 3, C("#1b1b1f"))
    disc(ctx, P(o, 0.6, 1.0, 19), 2, "#f2c14e", "#2a2a2e")
  },
  sofa(ctx, o, w, d, tint = "#e94f9b") {
    shadow(ctx, o, 0.05, 0.05, w - 0.1, d - 0.1)
    for (const [lx, ly] of [[0.1, d - 0.16], [w - 0.16, d - 0.16], [w - 0.16, 0.1]]) box(ctx, o, lx!, ly!, 0, 0.06, 0.06, 2, C("#2a1d16", false))
    box(ctx, o, 0.05, 0.05, 2, w - 0.1, d - 0.1, 6, C(shade(tint, -0.15)))
    // cojines del asiento separados
    const n = Math.max(1, Math.round(w))
    const cw = (w - 0.4) / n
    for (let i = 0; i < n; i++) box(ctx, o, 0.2 + i * cw + 0.02, 0.24, 8, cw - 0.04, d - 0.34, 3, C(tint))
    box(ctx, o, 0.05, 0.05, 8, w - 0.1, 0.18, 14, C(shade(tint, -0.05)))
    box(ctx, o, 0.05, 0.05, 8, 0.16, d - 0.1, 8, C(shade(tint, -0.1)))
    box(ctx, o, w - 0.21, 0.05, 8, 0.16, d - 0.1, 8, C(shade(tint, -0.1)))
    // un cojín suelto en lima, la marca
    box(ctx, o, 0.26, 0.25, 11, 0.3, 0.12, 7, C("#d9ff6b", false))
  },
  recordshelf(ctx, o) {
    box(ctx, o, 0.12, 0.2, 0, 0.76, 0.6, 36, C("#3a2a22"))
    const colors = ["#e94f6b", "#f2b533", "#1b1b1f", "#6ad7ff", "#d9ff6b", "#f3f0e8", "#7b4bc4"]
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
      const p = P(o, 0.18 + i * 0.07, 0.82, 4 + r * 11)
      px(ctx, p.x, p.y - 7, colors[(i + r * 2) % colors.length]!, 1, 7)
    }
  },
  turntable(ctx, o) {
    box(ctx, o, 0.15, 0.2, 0, 0.7, 0.6, 12, C(WOOD))
    box(ctx, o, 0.18, 0.25, 12, 0.64, 0.5, 3, C("#1b1b1f"))
    disc(ctx, P(o, 0.45, 0.5, 15), 4, "#2a2a30", "#e94f6b")
  },
  safe(ctx, o) {
    box(ctx, o, 0.15, 0.15, 0, 0.7, 0.7, 20, C("#4a4d55"))
    disc(ctx, P(o, 0.5, 0.85, 10), 2, "#b9bcc3", "#1b1b1f")
  },
  secdesk(ctx, o, w, d) {
    shadow(ctx, o, 0.1, 0.05, w - 0.2, d - 0.1)
    box(ctx, o, 0.1, 0.05, 0, w - 0.2, d - 0.1, 13, C("#2d2f36"))
    for (let i = 0; i < 2; i++) box(ctx, o, 0.6, 0.15 + i * 0.85, 13, 0.12, 0.75, 11, C("#16161a"))
    box(ctx, o, 0.6, 0.55, 24, 0.12, 0.9, 10, C("#16161a"))
    px(ctx, P(o, 0.72, 0.6, 18).x, P(o, 0.72, 0.6, 18).y, "#36e07a")
    box(ctx, o, 0.25, 1.1, 13, 0.18, 0.18, 4, C("#d9ff6b", false))
  },
  lockers(ctx, o) {
    box(ctx, o, 0.15, 0.1, 0, 0.7, 0.8, 34, C("#5b6c7d"))
    for (let i = 1; i < 3; i++) line(ctx, P(o, 0.85, 0.1 + i * 0.27, 2), P(o, 0.85, 0.1 + i * 0.27, 33), "#3d4a57")
    for (let i = 0; i < 3; i++) px(ctx, P(o, 0.85, 0.2 + i * 0.27, 20).x, P(o, 0.85, 0.2 + i * 0.27, 20).y, "#d9ff6b")
  },
  gearrack(ctx, o) {
    box(ctx, o, 0.2, 0.2, 0, 0.6, 0.6, 30, C("#2a2a2e"))
    box(ctx, o, 0.25, 0.25, 12, 0.5, 0.55, 14, C("#3a3d44", false))
    box(ctx, o, 0.35, 0.35, 14, 0.3, 0.45, 10, C("#d9ff6b", false))
  },
  kitchen(ctx, o, w, d) {
    shadow(ctx, o, 0.08, 0.05, w - 0.16, d - 0.1)
    box(ctx, o, 0.08, 0.05, 0, w - 0.16, d - 0.1, 14, C("#f3f0e8"))
    box(ctx, o, 0.05, 0.02, 14, w - 0.1, d - 0.04, 2, C("#3a3a40"))
    box(ctx, o, 0.3, 0.2, 16, 0.5, 0.7, 9, C("#d8dbe2"))
    px(ctx, P(o, 0.8, 0.5, 21).x, P(o, 0.8, 0.5, 21).y, "#36e07a", 2, 1)
    box(ctx, o, 0.3, 1.2, 16, 0.4, 0.5, 1, C("#9aa3b0", false))
    box(ctx, o, 0.35, 1.35, 17, 0.1, 0.1, 6, C("#b9bcc3", false))
  },
  fridge(ctx, o) {
    box(ctx, o, 0.15, 0.15, 0, 0.7, 0.7, 38, C("#e9e7e1"))
    line(ctx, P(o, 0.85, 0.2, 24), P(o, 0.85, 0.82, 24), "#b9bcc3")
    px(ctx, P(o, 0.85, 0.3, 30).x, P(o, 0.85, 0.3, 30).y - 4, "#8e939c", 1, 6)
    flowerMark(ctx, P(o, 0.6, 0.85, 14), "#e94f9b")
  },
  table(ctx, o, w) {
    shadow(ctx, o, 0.05, 0.15, w - 0.1, 0.7)
    box(ctx, o, w / 2 - 0.06, 0.44, 0, 0.12, 0.12, 12, C(METAL, false))
    box(ctx, o, 0.05, 0.15, 12, w - 0.1, 0.7, 2, C("#f3f0e8"))
    box(ctx, o, 0.4, 0.4, 14, 0.15, 0.15, 4, C("#e94f6b", false))
    box(ctx, o, 1.3, 0.35, 14, 0.15, 0.15, 4, C("#d9ff6b", false))
  },
  stool(ctx, o, _w, _d, tint = "#f2b533") {
    box(ctx, o, 0.46, 0.46, 0, 0.08, 0.08, 8, C(METAL, false))
    box(ctx, o, 0.3, 0.3, 8, 0.4, 0.4, 2, C(tint))
  },
  coffee(ctx, o) {
    box(ctx, o, 0.1, 0.1, 0, 0.8, 0.8, 14, C("#f3f0e8"))
    box(ctx, o, 0.25, 0.3, 14, 0.4, 0.4, 12, C("#2a2a2e"))
    px(ctx, P(o, 0.65, 0.5, 20).x, P(o, 0.65, 0.5, 20).y, "#e94f4f")
    box(ctx, o, 0.55, 0.45, 14, 0.12, 0.12, 3, C("#f3f0e8", false))
  },
  dancefloor(ctx, o, w, d, _t, frame) {
    const colors = ["#e94f9b", "#6ad7ff", "#d9ff6b", "#f2b533", "#7b4bc4"]
    const n = 4
    for (let y = 0; y < d * n / 2; y++) for (let x = 0; x < w * n / 2; x++) {
      const c = colors[(x * 3 + y * 5 + frame) % colors.length]!
      diamond(ctx, o, x * (2 / n) + 0.03, y * (2 / n) + 0.03, 2 / n - 0.06, 2 / n - 0.06, (x + y + frame) % 3 === 0 ? c : shade(c, -0.45))
    }
  },
  discoball(ctx, o, _w, _d, _t, frame) {
    const c = P(o, 0.5, 0.5, 70)
    line(ctx, { x: c.x, y: c.y - 30 }, { x: c.x, y: c.y - 6 }, "#9aa3b0")
    disc(ctx, c, 5, "#c9ced8")
    for (let i = 0; i < 10; i++) px(ctx, c.x - 4 + ((i * 3 + frame) % 9), c.y - 4 + ((i * 5) % 9), i % 2 ? "#ffffff" : "#8e939c")
  },
  djbooth(ctx, o, w, d) {
    shadow(ctx, o, 0.05, 0.05, w - 0.1, d - 0.1)
    box(ctx, o, 0.05, 0.05, 0, w - 0.1, d - 0.1, 16, C("#1b1b1f"))
    box(ctx, o, 0.85, 0.1, 2, 0.08, d - 0.2, 12, C("#d9ff6b", false))
    disc(ctx, P(o, 0.45, 0.55, 18), 3, "#2a2a30", "#e94f6b")
    disc(ctx, P(o, 0.45, 1.45, 18), 3, "#2a2a30", "#6ad7ff")
  },
}

const cache = new Map<string, { canvas: HTMLCanvasElement; ox: number; oy: number }>()

/**
 * Lienzo del mueble. ox/oy es dónde cae la esquina (0,0) de su huella:
 * se dibuja en pantalla en iso(x, y) - (ox, oy).
 */
export function furniSprite(kind: FurniKind, w: number, d: number, tint: string | undefined, extra = 0) {
  const key = `${kind}|${w}|${d}|${tint ?? ""}|${extra}`
  const hit = cache.get(key)
  if (hit) return hit
  const cw = (w + d) * HALF_W + 4
  const ch = (w + d) * HALF_H + FURNI_H + 4
  const { canvas, ctx } = makeHD(cw, ch)
  const o = { x: d * HALF_W + 2, y: FURNI_H + 2 }
  painters[kind]?.(ctx, o, w, d, tint, extra)
  // contorno como los personajes: muebles y gente hablan el mismo idioma
  if (!FLAT_KINDS.has(kind)) outlineSolid(canvas)
  const out = { canvas, ox: o.x, oy: o.y }
  if (cache.size > 400) cache.clear()
  cache.set(key, out)
  return out
}
