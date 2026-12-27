/** EL CLUB: plano, muebles y pintura de la sala común. Mismo píxel que el Idle Studio. */
import { GLYPHS } from "../idle/studio/font.ts"
import { furniSprite } from "../idle/studio/furni.ts"
import { COLS, ROWS, type FloorStyle, type FurniKind, type WallDeco } from "../idle/studio/layout.ts"
import type { Dir } from "../idle/studio/avatar.ts"
import { box, boxColors, diamond, fillPoly, hair, HALF_H, HALF_W, iso, makeHD, outlineSolid, px, shade, wallPanel, type Ctx, type Pt } from "../idle/studio/pixel.ts"
import { deco, ORIGIN, tile, WALL_H, WORLD_H, WORLD_W, worldPt } from "../idle/studio/room.ts"
import { CHAIR_TILES } from "./silla.ts"

export { COLS, ROWS, ORIGIN, WORLD_H, WORLD_W, worldPt }

type OwnKind = "barra" | "botellero" | "grada"
type Item = { kind: FurniKind | OwnKind; x: number; y: number; w?: number; d?: number; tint?: string; seat?: Dir; flat?: boolean }

export const DANCE = { x: 3, y: 2, w: 5, d: 5 }
export const STAGE = { x: 9, y: 6, w: 7, d: 8 }
export const DOOR = { x: 0, y: 14 }
export const SPAWNS = [{ x: 2, y: 14 }, { x: 3, y: 14 }, { x: 4, y: 14 }, { x: 5, y: 14 }, { x: 3, y: 15 }, { x: 5, y: 15 }]
/** Sitio delante de la barra desde el que se pide. */
export const BAR_FRONT = [{ x: 12, y: 3 }, { x: 14, y: 3 }, { x: 16, y: 3 }]

export const ITEMS: Item[] = [
  { kind: "dancefloor", ...DANCE, flat: true },
  { kind: "djbooth", x: 1, y: 3, d: 2 },
  { kind: "speaker", x: 1, y: 1 }, { kind: "speaker", x: 1, y: 6 },
  { kind: "arcade", x: 8, y: 0 }, { kind: "arcade", x: 9, y: 0 }, { kind: "jukebox", x: 6, y: 0 },
  { kind: "palm", x: 10, y: 0 }, { kind: "plant", x: 0, y: 0 },
  { kind: "botellero", x: 11, y: 0, w: 6 },
  { kind: "barra", x: 11, y: 2, w: 6 },
  { kind: "stool", x: 11, y: 3, seat: "ne", tint: "#ff7ab8" }, { kind: "stool", x: 13, y: 3, seat: "ne", tint: "#ff7ab8" }, { kind: "stool", x: 15, y: 3, seat: "ne", tint: "#ff7ab8" },
  { kind: "plant", x: 17, y: 2 },
  { kind: "rug", x: 0, y: 8, w: 6, d: 5, tint: "#2c5a63", flat: true },
  { kind: "lamp", x: 0, y: 8 },
  { kind: "sofa", x: 1, y: 8, w: 3, seat: "sw" },
  { kind: "table", x: 1, y: 10, w: 2 },
  { kind: "pouf", x: 4, y: 10, seat: "sw" }, { kind: "pouf", x: 1, y: 11, seat: "ne", tint: "#ff7ab8" }, { kind: "pouf", x: 3, y: 12, seat: "ne", tint: "#6ad7ff" },
  { kind: "dogbed", x: 5, y: 8 },
  { kind: "palm", x: 0, y: 11 },
  { kind: "neon", x: 7, y: 14 },
  { kind: "grada", x: 17, y: 7, d: 6, seat: "sw" },
  { kind: "palm", x: 17, y: 15 }, { kind: "plant", x: 17, y: 5 }, { kind: "lamp", x: 9, y: 15, tint: "#ff7ab8" },
  ...CHAIR_TILES.map((c) => ({ kind: "chair" as const, ...c, seat: "se" as Dir, tint: "#d9ff6b" })),
]
/** Detrás de la barra solo pasa la casa. */
const STAFF_ONLY = Array.from({ length: 7 }, (_, i) => ({ x: 11 + i, y: 1 }))

export type House = { id: string; name: string; x: number; y: number; dir: Dir; pose: "stand" | "work" | "sit"; plays?: boolean; lines: string[] }
/** Gente de la casa: siempre está, aunque no haya nadie más. */
export const HOUSE: House[] = [
  { id: "casa:Luitzmi", name: "Luitzmi", x: 0, y: 3, dir: "se", pose: "work", lines: ["La siguiente es buena.", "Peticiones, en un papel. Y el papel, a la papelera.", "Cinco minutos más. Siempre son cinco."] },
  { id: "casa:Amanda", name: "Amanda", x: 13, y: 1, dir: "sw", pose: "stand", lines: ["¿Qué te pongo?", "El hielo es gratis. El resto, también.", "Taro no bebe. Él invita."] },
  { id: "casa:Mono", name: "Mono", x: 1, y: 13, dir: "se", pose: "stand", lines: ["Pasa, estás en la lista.", "Zapatillas blancas, bien. Muy blancas, sospechoso.", "Aquí no se corre. Bueno, en la silla sí."] },
  { id: "casa:Taro", name: "Taro", x: 5, y: 8, dir: "sw", pose: "sit", lines: ["¡Guau!", "Zzz…", "*mueve la cola*"] },
  { id: "casa:Roncero", name: "Roncero", x: 7, y: 7, dir: "nw", pose: "stand", plays: true, lines: ["Yo no bailo. Yo muevo la cabeza.", "¿Jugamos a la silla o qué?"] },
  { id: "casa:Cosa", name: "Cosa", x: 8, y: 1, dir: "ne", pose: "work", plays: true, lines: ["Una partida y voy.", "La máquina hace trampas."] },
  { id: "casa:Alpi", name: "Alpi", x: 2, y: 9, dir: "nw", pose: "stand", plays: true, lines: ["He venido a mirar.", "Ese sofá tiene dueño: yo."] },
]

const seats = new Map<string, Dir>()
const SEAT_LIFT: Partial<Record<Item["kind"], number>> = { grada: 5, stool: 6, pouf: 7, sofa: 8, chair: 7 }
const lifts = new Map<string, number>()
const key = (x: number, y: number) => `${x},${y}`
for (const it of ITEMS) if (it.seat) for (let dx = 0; dx < (it.w ?? 1); dx++) for (let dy = 0; dy < (it.d ?? 1); dy++) {
  seats.set(key(it.x + dx, it.y + dy), it.seat)
  lifts.set(key(it.x + dx, it.y + dy), SEAT_LIFT[it.kind] ?? 7)
}
export const seatDir = (x: number, y: number): Dir | null => seats.get(key(x, y)) ?? null
export const seatLift = (x: number, y: number) => lifts.get(key(x, y)) ?? 0
export const chairAt = (x: number, y: number) => CHAIR_TILES.findIndex((c) => c.x === x && c.y === y)

/** 1 = se puede pisar. */
export const GRID = (() => {
  const g = new Uint8Array(COLS * ROWS).fill(1)
  for (const it of ITEMS) if (!it.flat && !it.seat && it.kind !== "dogbed") for (let dx = 0; dx < (it.w ?? 1); dx++) for (let dy = 0; dy < (it.d ?? 1); dy++) g[(it.y + dy) * COLS + it.x + dx] = 0
  for (const t of STAFF_ONLY) g[t.y * COLS + t.x] = 0
  for (const p of HOUSE) if (!p.plays) g[p.y * COLS + p.x] = 0
  for (const t of [{ x: 17, y: 0 }, { x: 0, y: 2 }, { x: 0, y: 4 }, { x: 0, y: 1 }, { x: 0, y: 5 }]) g[t.y * COLS + t.x] = 0
  return g
})()

const C = boxColors
const at = (o: Pt, x: number, y: number, z = 0): Pt => { const p = iso(x, y, z); return { x: p.x + o.x, y: p.y + o.y } }
const own: Record<OwnKind, (ctx: Ctx, o: Pt, w: number, d: number) => void> = {
  barra(ctx, o, w) {
    box(ctx, o, 0.02, 0.2, 0, w - 0.04, 0.62, 17, C("#3a2458"))
    for (let i = 0; i < w; i++) {
      const face = (z0: number, z1: number, color: string) => fillPoly(ctx, [at(o, i + 0.1, 0.82, z0), at(o, i + 0.9, 0.82, z0), at(o, i + 0.9, 0.82, z1), at(o, i + 0.1, 0.82, z1)], color)
      face(4, 14, "#ff7ab8"); face(5, 13, i % 2 ? "#5a357f" : "#6b3f95")
    }
    hair(ctx, at(o, 0.02, 0.82, 2), at(o, w - 0.02, 0.82, 2), "#d9ff6b")
    box(ctx, o, 0, 0.12, 17, w, 0.8, 3, C("#f3e7d0"))
    for (const [x, c] of [[0.7, "#ffe066"], [2.6, "#a9e4ff"], [4.7, "#d9ff6b"]] as const) { box(ctx, o, x, 0.4, 20, 0.14, 0.14, 5, C(c, false)); const p = at(o, x + 0.1, 0.5, 26); px(ctx, p.x, p.y, "#e94f6b") }
    box(ctx, o, 3.5, 0.3, 20, 0.5, 0.35, 5, C("#8e939c"))
  },
  botellero(ctx, o, w) {
    box(ctx, o, 0.05, 0.05, 0, w - 0.1, 0.55, 14, C("#4a2f6b"))
    box(ctx, o, 0.05, 0.05, 14, w - 0.1, 0.12, 34, C("#2c1c44"))
    const colors = ["#e94f6b", "#6ad7ff", "#f2b533", "#d9ff6b", "#ff7ab8", "#f3f0e8", "#36b37e"]
    for (const z of [14, 25, 36]) {
      if (z > 14) box(ctx, o, 0.1, 0.17, z - 1, w - 0.2, 0.22, 1, C("#d9ff6b", false))
      for (let i = 0; i < w * 5; i++) {
        const c = colors[(i * 3 + z) % colors.length]!, tall = 5 + ((i * 7 + z) % 3)
        const p = at(o, 0.2 + i * 0.193, 0.3, z)
        px(ctx, p.x, p.y - tall, c, 2, tall); px(ctx, p.x, p.y - tall - 2, shade(c, -0.3), 1, 2); px(ctx, p.x, p.y - tall + 1, shade(c, 0.5), 1, 2)
      }
    }
  },
  grada(ctx, o, _w, d) {
    box(ctx, o, 0.12, 0.05, 0, 0.76, d - 0.1, 6, C("#4b3a78"))
    for (let i = 0; i < d; i++) box(ctx, o, 0.16, i + 0.1, 6, 0.68, 0.8, 3, C(i % 2 ? "#e94f9b" : "#7b4bc4"))
  },
}
const ownCache = new Map<string, { canvas: HTMLCanvasElement; ox: number; oy: number }>()

export function itemSprite(it: Item, frame: number) {
  const w = it.w ?? 1, d = it.d ?? 1
  if (!(it.kind in own)) return furniSprite(it.kind as FurniKind, w, d, it.tint, it.kind === "dancefloor" ? frame % 5 : 0)
  const hit = ownCache.get(it.kind)
  if (hit) return hit
  const { canvas, ctx } = makeHD((w + d) * HALF_W + 4, (w + d) * HALF_H + 68)
  const o = { x: d * HALF_W + 2, y: 66 }
  own[it.kind as OwnKind](ctx, o, w, d)
  outlineSolid(canvas)
  const out = { canvas, ox: o.x, oy: o.y }
  ownCache.set(it.kind, out)
  return out
}

function floorAt(x: number, y: number): FloorStyle {
  if (x >= STAGE.x && x < STAGE.x + STAGE.w && y >= STAGE.y && y < STAGE.y + STAGE.d) return "velvet"
  if (x >= 11 && y <= 4) return "checker"
  return "wood"
}

const WALLS: WallDeco[] = [
  { side: "left", along: 6.6, kind: "golddisc", lv: 1 },
  { side: "left", along: 8.4, kind: "poster", lv: 1, tint: "#e94f6b" },
  { side: "left", along: 10, kind: "poster", lv: 1, tint: "#3b8fd1" },
  { side: "left", along: 11.6, kind: "flower", lv: 1 },
  { side: "left", along: 14, kind: "door", lv: 1 },
  { side: "right", along: 0.8, kind: "window", lv: 1 },
  { side: "right", along: 3.2, kind: "window", lv: 1 },
]

const NEONS: Array<{ text: string; side: "left" | "right"; along: number; z: number; size: number; tint: string }> = [
  { text: "DANZ", side: "left", along: 2.3, z: 40, size: 0.18, tint: "#d9ff6b" },
  { text: "ARCADE", side: "right", along: 7.2, z: 49, size: 0.11, tint: "#6ad7ff" },
  { text: "BAR", side: "right", along: 13, z: 50, size: 0.14, tint: "#ff9acb" },
]
function blocks(text: string, cell: (u: number, v: number) => void) {
  ;[...text].forEach((ch, i) => { const g = GLYPHS[ch]; if (g) for (let k = 0; k < 15; k++) if (g[k] === "1") cell(i * 4 + (k % 3), Math.floor(k / 3)) })
}

export function paintClub(): HTMLCanvasElement {
  const { canvas, ctx } = makeHD(WORLD_W, WORLD_H)
  const o = ORIGIN
  const q = (x: number, y: number, z = 0) => at(o, x, y, z)
  const R = "#6a4aa0", L = "#573b88", LIME = "#d9ff6b", SLAB = 20
  fillPoly(ctx, [q(0, ROWS), q(COLS, ROWS), q(COLS, ROWS, -SLAB), q(0, ROWS, -SLAB)], "#33254c")
  fillPoly(ctx, [q(COLS, 0), q(COLS, ROWS), q(COLS, ROWS, -SLAB), q(COLS, 0, -SLAB)], "#241a37")
  fillPoly(ctx, [q(0, ROWS, -4), q(COLS, ROWS, -4), q(COLS, ROWS, -6), q(0, ROWS, -6)], shade(LIME, -0.2))
  fillPoly(ctx, [q(COLS, 0, -4), q(COLS, ROWS, -4), q(COLS, ROWS, -6), q(COLS, 0, -6)], shade(LIME, -0.4))
  for (const [side, len, c] of [["right", COLS, R], ["left", ROWS, L]] as const) {
    wallPanel(ctx, o, side, 0, len, 0, WALL_H, c)
    for (let i = 0; i < len; i++) wallPanel(ctx, o, side, i, 0.04, 0, WALL_H, shade(c, -0.08))
    wallPanel(ctx, o, side, 0, len, 5, 15, shade(c, -0.22))
    wallPanel(ctx, o, side, 0, len, 20, 1.5, shade(c, 0.25))
    wallPanel(ctx, o, side, 0, len, 0, 5, "#231a33")
    wallPanel(ctx, o, side, 0, len, WALL_H - 9, 3, LIME)
  }
  fillPoly(ctx, [q(-0.25, -0.25, WALL_H), q(COLS, -0.25, WALL_H), q(COLS, 0, WALL_H), q(-0.25, 0, WALL_H)], "#a88ad8")
  fillPoly(ctx, [q(-0.25, -0.25, WALL_H), q(0, -0.25, WALL_H), q(0, ROWS, WALL_H), q(-0.25, ROWS, WALL_H)], "#a88ad8")
  fillPoly(ctx, [q(COLS, 0), q(COLS, -0.25), q(COLS, -0.25, WALL_H), q(COLS, 0, WALL_H)], "#3d2b60")
  fillPoly(ctx, [q(0, ROWS), q(-0.25, ROWS), q(-0.25, ROWS, WALL_H), q(0, ROWS, WALL_H)], "#7a5bb0")
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) tile(ctx, o, x, y, floorAt(x, y))
  for (const item of WALLS) deco(ctx, o, item, 0)
  // rótulos de neón: cada píxel de la letra es un trozo de pared, así no se tuercen
  for (const n of NEONS) {
    const len = (n.text.length * 4 - 1) * n.size
    ctx.globalAlpha = 0.2
    wallPanel(ctx, o, n.side, n.along - 0.15, len + 0.3, n.z - 3, 5 * n.size * 18 + 6, n.tint)
    ctx.globalAlpha = 1
    // en la pared izquierda se lee de fondo hacia la esquina
    blocks(n.text, (u, v) => wallPanel(ctx, o, n.side, n.side === "left" ? n.along + len - (u + 1) * n.size : n.along + u * n.size, n.size * 0.98, n.z + (4 - v) * n.size * 18, n.size * 18, n.tint))
  }
  // borde de la zona de la silla y su rótulo en el suelo
  const { x, y, w, d } = STAGE
  for (const [a, b, c, e] of [[x, y, w, 0.1], [x, y + d - 0.1, w, 0.1], [x, y, 0.1, d], [x + w - 0.1, y, 0.1, d]] as const) diamond(ctx, o, a, b, c, e, LIME)
  blocks("LA SILLA", (u, v) => diamond(ctx, o, x + 0.4 + u * 0.13, y + d - 1.05 + v * 0.13, 0.13, 0.13, "#ffb3d9"))
  // la pista tiene su marco
  diamond(ctx, o, DANCE.x - 0.12, DANCE.y - 0.12, DANCE.w + 0.24, DANCE.d + 0.24, "#17131c")
  for (const t of [0.7, 0.4, 0.2]) {
    ctx.globalAlpha = 0.08
    fillPoly(ctx, [q(0, 0), q(COLS, 0), q(COLS, t), q(t, t), q(t, ROWS), q(0, ROWS)], "#000000")
  }
  ctx.globalAlpha = 1
  return canvas
}
