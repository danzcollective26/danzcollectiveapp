/** Suelo, paredes y carteles de la nave, pintados una vez por cambio de nivel. */
import { pixelText, textWidth } from "./font.ts"
import { COLS, ROWS, ZONES, type FloorStyle, type WallDeco } from "./layout.ts"
import { box, boxColors, diamond, dot, fillPoly, hair, HALF_H, HALF_W, hashString, iso, makeHD, px, shade, wallPanel, type Ctx, type Pt } from "./pixel.ts"

export const WALL_H = 72
export const MARGIN = 24
export const WORLD_W = (COLS + ROWS) * HALF_W + MARGIN * 2
export const WORLD_H = (COLS + ROWS) * HALF_H + WALL_H + MARGIN * 2 + 22
/** Dónde cae la baldosa (0,0) dentro del lienzo del mundo. */
export const ORIGIN: Pt = { x: ROWS * HALF_W + MARGIN, y: WALL_H + MARGIN }

export function worldPt(x: number, y: number, z = 0): Pt {
  const p = iso(x, y, z)
  return { x: p.x + ORIGIN.x, y: p.y + ORIGIN.y }
}

const FLOORS: Record<FloorStyle, [string, string]> = {
  carpet: ["#3b2d5c", "#43346a"],
  wood: ["#b98a57", "#a97b4b"],
  studio: ["#2f3238", "#363a41"],
  workshop: ["#8a7660", "#806d58"],
  velvet: ["#5e1b2e", "#672036"],
  pink: ["#e6a2c1", "#dc94b6"],
  checker: ["#f1efe8", "#2b2b2f"],
  concrete: ["#8d8c86", "#85847e"],
  tiles: ["#3c4452", "#36404c"],
}

function tile(ctx: Ctx, o: Pt, x: number, y: number, style: FloorStyle) {
  const [a, b] = FLOORS[style]
  const alt = (x + y) % 2 === 0
  const h = hashString(`${x}:${y}`)
  const rnd = (i: number) => ((Math.imul(h ^ (i * 2654435761), 1597334677) >>> 0) % 1000) / 1000
  let base = alt ? a : b
  if (style !== "checker") base = shade(base, (rnd(0) - 0.5) * 0.06)
  const Q = (u: number, v: number) => add(o, iso(x + u, y + v))
  diamond(ctx, o, x, y, 1, 1, base)
  if (style === "wood") {
    // tablas a lo largo de x, con veta y juntas alternas
    for (let i = 0; i < 4; i++) {
      const v0 = i / 4
      const tone = shade(base, (rnd(i + 1) - 0.5) * 0.12)
      diamond(ctx, o, x, y + v0, 1, 0.25, tone)
      for (let g = 0; g < 2; g++) {
        const v = v0 + 0.07 + g * 0.1 + rnd(i * 3 + g) * 0.03
        const u0 = rnd(i * 5 + g) * 0.4
        hair(ctx, Q(u0, v), Q(u0 + 0.35 + rnd(g + i) * 0.2, v), shade(tone, -0.1))
      }
      hair(ctx, Q(0, v0), Q(1, v0), shade(base, -0.28))
      const joint = (i % 2 ? 0.35 : 0.8) + (x % 2) * 0.1
      hair(ctx, Q(joint, v0), Q(joint, v0 + 0.25), shade(base, -0.24))
      hair(ctx, Q(0, v0 + 0.02), Q(1, v0 + 0.02), shade(tone, 0.08))
    }
    return
  }
  if (style === "checker") {
    hair(ctx, Q(0.04, 0.04), Q(0.96, 0.04), shade(base, alt ? -0.06 : 0.12))
    hair(ctx, Q(0.04, 0.04), Q(0.04, 0.96), shade(base, alt ? -0.06 : 0.12))
    if (!alt) for (let i = 0; i < 3; i++) dot(ctx, Q(0.2 + rnd(i) * 0.6, 0.2 + rnd(i + 7) * 0.6).x, Q(0.2 + rnd(i) * 0.6, 0.2 + rnd(i + 7) * 0.6).y, shade(base, 0.1))
    return
  }
  if (style === "carpet" || style === "velvet" || style === "pink") {
    for (let i = 0; i < 22; i++) {
      const p = Q(0.05 + rnd(i) * 0.9, 0.05 + rnd(i + 40) * 0.9)
      dot(ctx, p.x, p.y, shade(base, i % 3 === 0 ? -0.12 : 0.1))
    }
    return
  }
  // baldosa, hormigón, taller y plató: junta, bisel y motas
  hair(ctx, Q(0, 0), Q(1, 0), shade(base, -0.26))
  hair(ctx, Q(0, 0), Q(0, 1), shade(base, -0.26))
  hair(ctx, Q(0.06, 0.05), Q(0.95, 0.05), shade(base, 0.09))
  hair(ctx, Q(0.05, 0.06), Q(0.05, 0.95), shade(base, 0.06))
  const specks = style === "concrete" || style === "workshop" ? 9 : 4
  for (let i = 0; i < specks; i++) {
    const p = Q(0.12 + rnd(i) * 0.76, 0.12 + rnd(i + 20) * 0.76)
    dot(ctx, p.x, p.y, shade(base, i % 2 ? -0.14 : 0.08))
  }
  if (style === "workshop" && rnd(99) > 0.7) {
    const p = Q(0.3 + rnd(98) * 0.4, 0.3 + rnd(97) * 0.4)
    ctx.globalAlpha = 0.25
    px(ctx, p.x - 2, p.y - 1, "#2a2a2e", 4, 2)
    ctx.globalAlpha = 1
  }
}

function add(a: Pt, b: Pt): Pt {
  return { x: a.x + b.x, y: a.y + b.y }
}

function deco(ctx: Ctx, o: Pt, item: WallDeco, zoneStart: number) {
  const along = zoneStart + item.along
  const right = item.side === "right"
  const shear = right ? 0.5 : -0.5
  // punto de la pared a una altura z
  const W = (a: number, z: number) => add(o, right ? iso(a, 0, z) : iso(0, a, z))
  const panel = (a: number, len: number, z: number, h: number, color: string) => wallPanel(ctx, o, item.side, a, len, z, h, color)
  switch (item.kind) {
    case "window": {
      panel(along, 1.6, 20, 34, "#2b3d57")
      panel(along + 0.08, 1.44, 23, 28, "#7fb8e6")
      panel(along + 0.08, 1.44, 23, 9, "#a9d3f2")
      panel(along + 0.76, 0.08, 20, 34, "#e9e4da")
      break
    }
    case "neon": {
      const text = item.text ?? "DANZ"
      const p = W(along, 46)
      const tint = item.tint ?? "#d9ff6b"
      ctx.globalAlpha = 0.25
      panel(along - 0.1, textWidth(text) / HALF_W + 0.2, 34, 18, tint)
      ctx.globalAlpha = 1
      pixelText(ctx, text, right ? p.x : p.x - textWidth(text), p.y + (right ? 0 : textWidth(text) * 0.5), tint, shear)
      break
    }
    case "sign": {
      const text = item.text ?? ""
      const len = (textWidth(text) + 6) / HALF_W
      panel(along, len, 34, 11, "#1b1b1f")
      const p = W(along + 3 / HALF_W, 43)
      pixelText(ctx, text, right ? p.x : p.x - textWidth(text), p.y + (right ? 0 : textWidth(text) * 0.5), item.tint ?? "#d9ff6b", shear)
      break
    }
    case "greenscreen":
      panel(along, 2.8, 0, 62, "#2fbf5b")
      panel(along, 2.8, 58, 4, "#2a2a2e")
      break
    case "mirror":
      panel(along, 1.2, 8, 46, "#c9a227")
      panel(along + 0.08, 1.04, 11, 40, "#cfe6f2")
      panel(along + 0.6, 0.2, 18, 28, "#eef8fd")
      break
    case "teeposter": {
      panel(along, 1.2, 22, 28, "#f3f0e8")
      const tee = item.tint ?? "#1f1f22"
      panel(along + 0.25, 0.7, 26, 17, tee)
      panel(along + 0.12, 0.96, 38, 5, tee)
      const p = W(along + 0.6, 34)
      px(ctx, p.x, p.y, "#f0c435", 2, 2)
      break
    }
    case "poster":
      panel(along, 1, 20, 30, item.tint ?? "#7b4bc4")
      panel(along + 0.1, 0.8, 24, 4, "#f3f0e8")
      flowerOnWall(ctx, W(along + 0.5, 36), "#f3f0e8")
      break
    case "flower": {
      const c = W(along + 0.6, 40)
      ctx.globalAlpha = 0.2
      panel(along, 1.2, 26, 28, "#d9ff6b")
      ctx.globalAlpha = 1
      flowerOnWall(ctx, c, "#d9ff6b")
      break
    }
    case "golddisc": {
      panel(along, 1, 22, 24, "#1b1b1f")
      const c = W(along + 0.5, 34)
      const tint = item.tint ?? "#f2c14e"
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y <= 26) px(ctx, c.x + x, c.y + y + x * shear, tint)
      px(ctx, c.x, c.y, "#1b1b1f")
      break
    }
    case "door":
      panel(along, 1, 0, 48, "#3a2a22")
      panel(along + 0.08, 0.84, 0, 44, "#5a3d2e")
      panel(along + 0.7, 0.06, 20, 4, "#f2c14e")
      break
    case "cctv": {
      const p = W(along, 60)
      px(ctx, p.x - 3, p.y - 2, "#e9e4da", 7, 4)
      px(ctx, p.x + 2, p.y - 1, "#e94f4f")
      break
    }
  }
}

function flowerOnWall(ctx: Ctx, c: Pt, color: string) {
  const petals: Array<[number, number]> = [[0, -6], [5, -3], [5, 3], [0, 6], [-5, 3], [-5, -3]]
  for (const [dx, dy] of petals) {
    for (let a = 0; a < 12; a++) {
      const t = (a / 12) * Math.PI * 2
      px(ctx, c.x + dx + Math.cos(t) * 3, c.y + dy + Math.sin(t) * 3, color)
    }
  }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 5) px(ctx, c.x + x, c.y + y, color)
}

/** levels: nivel de cada espacio. 0 = cerrado. */
export function paintRoom(levels: Record<string, number>, theme: { wallR: string; wallL: string; stripe: string } = { wallR: "#ebe6dc", wallL: "#d9d3c7", stripe: "#d9ff6b" }): HTMLCanvasElement {
  const { canvas, ctx } = makeHD(WORLD_W, WORLD_H)
  const o = ORIGIN
  // forjado: el suelo es una losa gruesa, como una maqueta sobre la mesa
  const SLAB = 20
  fillPoly(ctx, [add(o, iso(0, ROWS)), add(o, iso(COLS, ROWS)), add(o, iso(COLS, ROWS, -SLAB)), add(o, iso(0, ROWS, -SLAB))], "#2a2433")
  fillPoly(ctx, [add(o, iso(COLS, 0)), add(o, iso(COLS, ROWS)), add(o, iso(COLS, ROWS, -SLAB)), add(o, iso(COLS, 0, -SLAB))], "#1d1925")
  // banda de marca y canto inferior
  fillPoly(ctx, [add(o, iso(0, ROWS, -4)), add(o, iso(COLS, ROWS, -4)), add(o, iso(COLS, ROWS, -6)), add(o, iso(0, ROWS, -6))], shade(theme.stripe, -0.35))
  fillPoly(ctx, [add(o, iso(COLS, 0, -4)), add(o, iso(COLS, ROWS, -4)), add(o, iso(COLS, ROWS, -6)), add(o, iso(COLS, 0, -6))], shade(theme.stripe, -0.5))
  fillPoly(ctx, [add(o, iso(0, ROWS, -SLAB + 3)), add(o, iso(COLS, ROWS, -SLAB + 3)), add(o, iso(COLS, ROWS, -SLAB)), add(o, iso(0, ROWS, -SLAB))], "#15121b")
  fillPoly(ctx, [add(o, iso(COLS, 0, -SLAB + 3)), add(o, iso(COLS, ROWS, -SLAB + 3)), add(o, iso(COLS, ROWS, -SLAB)), add(o, iso(COLS, 0, -SLAB))], "#0f0d14")
  hair(ctx, add(o, iso(0, ROWS, 0)), add(o, iso(COLS, ROWS, 0)), "#4a4256")
  hair(ctx, add(o, iso(COLS, 0, 0)), add(o, iso(COLS, ROWS, 0)), "#3a3344")
  // paredes
  const wallR = theme.wallR
  const wallL = theme.wallL
  wallPanel(ctx, o, "right", 0, COLS, 0, WALL_H, wallR)
  wallPanel(ctx, o, "left", 0, ROWS, 0, WALL_H, wallL)
  for (let i = 0; i < COLS; i += 1) wallPanel(ctx, o, "right", i, 0.04, 0, WALL_H, shade(wallR, -0.04))
  for (let i = 0; i < ROWS; i += 1) wallPanel(ctx, o, "left", i, 0.04, 0, WALL_H, shade(wallL, -0.04))
  // friso bajo con moldura
  wallPanel(ctx, o, "right", 0, COLS, 5, 17, shade(wallR, -0.07))
  wallPanel(ctx, o, "left", 0, ROWS, 5, 17, shade(wallL, -0.07))
  wallPanel(ctx, o, "right", 0, COLS, 21, 1, shade(wallR, 0.12))
  wallPanel(ctx, o, "left", 0, ROWS, 21, 1, shade(wallL, 0.12))
  wallPanel(ctx, o, "right", 0, COLS, 20, 1, shade(wallR, -0.2))
  wallPanel(ctx, o, "left", 0, ROWS, 20, 1, shade(wallL, -0.2))
  // luz del techo en dos bandas planas (sin degradado): arriba y junto al zócalo
  ctx.globalAlpha = 0.09
  wallPanel(ctx, o, "right", 0, COLS, WALL_H - 8, 8, "#000000")
  wallPanel(ctx, o, "left", 0, ROWS, WALL_H - 8, 8, "#000000")
  wallPanel(ctx, o, "right", 0, COLS, 0, 9, "#000000")
  wallPanel(ctx, o, "left", 0, ROWS, 0, 9, "#000000")
  ctx.globalAlpha = 1
  // pilastras donde empieza cada espacio: dan ritmo a la pared
  const pilaster = (side: "left" | "right", at: number, base: string) => {
    wallPanel(ctx, o, side, at - 0.12, 0.24, 0, WALL_H, shade(base, 0.06))
    wallPanel(ctx, o, side, at + 0.08, 0.04, 0, WALL_H, shade(base, -0.16))
    wallPanel(ctx, o, side, at - 0.12, 0.03, 0, WALL_H, shade(base, 0.16))
    wallPanel(ctx, o, side, at - 0.12, 0.24, WALL_H - 12, 3, shade(base, -0.1))
  }
  for (const at of [6, 12]) pilaster("right", at, wallR)
  for (const at of [5, 11]) pilaster("left", at, wallL)
  // zócalo y remate
  wallPanel(ctx, o, "right", 0, COLS, 0, 5, "#2a2630")
  wallPanel(ctx, o, "left", 0, ROWS, 0, 5, "#2a2630")
  wallPanel(ctx, o, "right", 0, COLS, 5, 0.5, "#4a4452")
  wallPanel(ctx, o, "left", 0, ROWS, 5, 0.5, "#4a4452")
  fillPoly(ctx, [add(o, iso(0, 0, WALL_H)), add(o, iso(COLS, 0, WALL_H)), add(o, iso(COLS, -0.25, WALL_H)), add(o, iso(-0.25, -0.25, WALL_H)), add(o, iso(-0.25, ROWS, WALL_H)), add(o, iso(0, ROWS, WALL_H))], "#3a3440")
  // cantos de las paredes: dan grosor a la nave
  fillPoly(ctx, [add(o, iso(COLS, 0, 0)), add(o, iso(COLS, -0.25, 0)), add(o, iso(COLS, -0.25, WALL_H)), add(o, iso(COLS, 0, WALL_H))], "#a8a196")
  fillPoly(ctx, [add(o, iso(0, ROWS, 0)), add(o, iso(-0.25, ROWS, 0)), add(o, iso(-0.25, ROWS, WALL_H)), add(o, iso(0, ROWS, WALL_H))], "#c4bdb1")
  // franja de marca arriba
  wallPanel(ctx, o, "right", 0, COLS, WALL_H - 9, 3, theme.stripe)
  wallPanel(ctx, o, "left", 0, ROWS, WALL_H - 9, 3, theme.stripe)
  for (const zone of ZONES) {
    const open = (levels[zone.id] ?? 0) > 0
    for (let y = zone.y; y < zone.y + zone.d; y++) {
      for (let x = zone.x; x < zone.x + zone.w; x++) {
        if (open) tile(ctx, o, x, y, zone.floor)
        else {
          tile(ctx, o, x, y, zone.floor)
          ctx.globalAlpha = 0.72
          diamond(ctx, o, x, y, 1, 1, "#121015")
          ctx.globalAlpha = 1
        }
      }
    }
    // pared del espacio
    for (const item of zone.walls ?? []) {
      if (item.kind !== "door" && (!open || (levels[zone.id] ?? 0) < item.lv)) continue
      deco(ctx, o, item, item.side === "right" ? zone.x : zone.y)
    }
  }
  // tabiques bajos entre espacios, con un hueco de paso en medio de cada tramo
  const kerb = boxColors("#4a4452")
  const segs: Array<[number, number, number, number]> = []
  for (const zone of ZONES) {
    if (zone.x + zone.w < COLS) segs.push([zone.x + zone.w, zone.y, 0, zone.d])
    if (zone.y + zone.d < ROWS) segs.push([zone.x, zone.y + zone.d, zone.w, 0])
  }
  for (const [sx, sy, w, d] of segs) {
    const len = w || d
    const gap0 = Math.floor(len / 2) - 1
    for (const [a, b] of [[0, gap0], [gap0 + 2, len]] as const) {
      if (b <= a) continue
      if (w) box(ctx, o, sx + a + 0.06, sy - 0.07, 0, b - a - 0.12, 0.14, 7, kerb)
      else box(ctx, o, sx - 0.07, sy + a + 0.06, 0, 0.14, b - a - 0.12, 7, kerb)
    }
  }
  // sombra de las paredes sobre el suelo, que se difumina
  for (const t of [0.7, 0.45, 0.25, 0.1]) {
    ctx.globalAlpha = 0.06
    fillPoly(ctx, [add(o, iso(0, 0)), add(o, iso(COLS, 0)), add(o, iso(COLS, t)), add(o, iso(t, t)), add(o, iso(t, ROWS)), add(o, iso(0, ROWS))], "#000000")
  }
  ctx.globalAlpha = 1
  return canvas
}
