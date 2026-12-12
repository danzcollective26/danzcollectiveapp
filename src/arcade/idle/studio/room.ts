/** Suelo, paredes y carteles de la nave, pintados una vez por cambio de nivel. */
import { pixelText, textWidth } from "./font.ts"
import { COLS, ROWS, ZONES, type FloorStyle, type WallDeco } from "./layout.ts"
import { diamond, fillPoly, HALF_H, HALF_W, iso, line, makeCanvas, px, shade, wallPanel, type Ctx, type Pt } from "./pixel.ts"

export const WALL_H = 72
export const MARGIN = 24
export const WORLD_W = (COLS + ROWS) * HALF_W + MARGIN * 2
export const WORLD_H = (COLS + ROWS) * HALF_H + WALL_H + MARGIN * 2 + 10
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
  workshop: ["#6d7178", "#64686f"],
  velvet: ["#5e1b2e", "#672036"],
  pink: ["#e6a2c1", "#dc94b6"],
  checker: ["#f1efe8", "#2b2b2f"],
  concrete: ["#8d8c86", "#85847e"],
  tiles: ["#3c4452", "#36404c"],
}

function tile(ctx: Ctx, o: Pt, x: number, y: number, style: FloorStyle) {
  const [a, b] = FLOORS[style]
  const alt = (x + y) % 2 === 0
  const base = style === "checker" ? (alt ? a : b) : alt ? a : b
  diamond(ctx, o, x, y, 1, 1, shade(base, -0.12))
  diamond(ctx, o, x + 0.04, y + 0.04, 0.92, 0.92, base)
  if (style === "wood") {
    for (let i = 1; i < 4; i++) line(ctx, add(o, iso(x + i / 4, y + 0.05)), add(o, iso(x + i / 4, y + 0.95)), shade(a, -0.2))
  }
  if (style === "carpet" || style === "velvet" || style === "pink") {
    for (let i = 0; i < 4; i++) {
      const p = add(o, iso(x + 0.2 + ((i * 0.37 + x * 0.13) % 0.6), y + 0.2 + ((i * 0.53 + y * 0.29) % 0.6)))
      px(ctx, p.x, p.y, shade(base, 0.12))
    }
  }
  if (style === "workshop" || style === "concrete") {
    const p = add(o, iso(x + 0.3 + ((x * 7 + y * 3) % 5) / 10, y + 0.5))
    px(ctx, p.x, p.y, shade(base, -0.18), 2, 1)
  }
}

function add(a: Pt, b: Pt): Pt {
  return { x: a.x + b.x, y: a.y + b.y }
}

/** Cinta de obra en el borde de un espacio cerrado. */
function tape(ctx: Ctx, o: Pt, x0: number, y0: number, w: number, d: number) {
  const edges: Array<[number, number, number, number]> = [
    [x0, y0 + d - 0.08, w, 0.08],
    [x0 + w - 0.08, y0, 0.08, d],
    [x0, y0, w, 0.08],
    [x0, y0, 0.08, d],
  ]
  for (const [x, y, ew, ed] of edges) {
    const steps = Math.round((ew > ed ? ew : ed) * 4)
    for (let i = 0; i < steps; i++) {
      if (i % 2) continue
      const color = "#c9a227"
      if (ew > ed) diamond(ctx, o, x + i / 4, y, 0.25, ed, color)
      else diamond(ctx, o, x, y + i / 4, ew, 0.25, color)
    }
  }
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
export function paintRoom(levels: Record<string, number>): HTMLCanvasElement {
  const canvas = makeCanvas(WORLD_W, WORLD_H)
  const ctx = canvas.getContext("2d")!
  const o = ORIGIN
  // grosor del suelo
  fillPoly(ctx, [add(o, iso(0, ROWS)), add(o, iso(COLS, ROWS)), add(o, iso(COLS, ROWS, -8)), add(o, iso(0, ROWS, -8))], "#1a1720")
  fillPoly(ctx, [add(o, iso(COLS, 0)), add(o, iso(COLS, ROWS)), add(o, iso(COLS, ROWS, -8)), add(o, iso(COLS, 0, -8))], "#121016")
  // paredes
  const wallR = "#ebe6dc"
  const wallL = "#d9d3c7"
  wallPanel(ctx, o, "right", 0, COLS, 0, WALL_H, wallR)
  wallPanel(ctx, o, "left", 0, ROWS, 0, WALL_H, wallL)
  for (let i = 0; i < COLS; i += 1) wallPanel(ctx, o, "right", i, 0.04, 0, WALL_H, shade(wallR, -0.04))
  for (let i = 0; i < ROWS; i += 1) wallPanel(ctx, o, "left", i, 0.04, 0, WALL_H, shade(wallL, -0.04))
  // zócalo y remate
  wallPanel(ctx, o, "right", 0, COLS, 0, 5, "#2a2630")
  wallPanel(ctx, o, "left", 0, ROWS, 0, 5, "#2a2630")
  fillPoly(ctx, [add(o, iso(0, 0, WALL_H)), add(o, iso(COLS, 0, WALL_H)), add(o, iso(COLS, -0.25, WALL_H)), add(o, iso(-0.25, -0.25, WALL_H)), add(o, iso(-0.25, ROWS, WALL_H)), add(o, iso(0, ROWS, WALL_H))], "#3a3440")
  // cantos de las paredes: dan grosor a la nave
  fillPoly(ctx, [add(o, iso(COLS, 0, 0)), add(o, iso(COLS, -0.25, 0)), add(o, iso(COLS, -0.25, WALL_H)), add(o, iso(COLS, 0, WALL_H))], "#a8a196")
  fillPoly(ctx, [add(o, iso(0, ROWS, 0)), add(o, iso(-0.25, ROWS, 0)), add(o, iso(-0.25, ROWS, WALL_H)), add(o, iso(0, ROWS, WALL_H))], "#c4bdb1")
  // franja de marca arriba
  wallPanel(ctx, o, "right", 0, COLS, WALL_H - 9, 3, "#d9ff6b")
  wallPanel(ctx, o, "left", 0, ROWS, WALL_H - 9, 3, "#d9ff6b")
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
    if (!open) tape(ctx, o, zone.x + 0.15, zone.y + 0.15, zone.w - 0.3, zone.d - 0.3)
    // pared del espacio
    for (const item of zone.walls ?? []) {
      if (item.kind !== "door" && (!open || (levels[zone.id] ?? 0) < item.lv)) continue
      deco(ctx, o, item, item.side === "right" ? zone.x : zone.y)
    }
  }
  // sombra de las paredes sobre el suelo
  ctx.globalAlpha = 0.18
  fillPoly(ctx, [add(o, iso(0, 0)), add(o, iso(COLS, 0)), add(o, iso(COLS, 0.5)), add(o, iso(0.5, 0.5)), add(o, iso(0.5, ROWS)), add(o, iso(0, ROWS))], "#000000")
  ctx.globalAlpha = 1
  return canvas
}
