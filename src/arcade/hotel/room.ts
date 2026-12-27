/** El plano del hotel: zonas, muebles y pintura. Mismo píxel que el Idle Studio. */
import { GLYPHS } from "../idle/studio/font.ts"
import { furniSprite } from "../idle/studio/furni.ts"
import type { FloorStyle, FurniKind, WallDeco } from "../idle/studio/layout.ts"
import type { Dir } from "../idle/studio/avatar.ts"
import { box, boxColors, diamond, dot, fillPoly, hair, HALF_H, HALF_W, hashString, iso, makeHD, outlineSolid, px, shade, wallPanel, type Ctx, type Pt } from "../idle/studio/pixel.ts"
import { deco, tile } from "../idle/studio/room.ts"
import { PITCH } from "./balon.ts"
import { ARENA, CHAIR_TILES, PATO } from "./partida.ts"
import { COLS, inside, ORIGIN, ROWS, WALL_H, WORLD_H, WORLD_W, type Rect, type XY } from "./plano.ts"
import { RIDES, type Cell, type Ride } from "./toboganes.ts"

type OwnKind = "barra" | "botellero" | "grada" | "maquina" | "porteria" | "pato" | "cama" | "hamaca" | "sombrilla" | "flotador"
export type Item = { kind: FurniKind | OwnKind; x: number; y: number; w?: number; d?: number; tint?: string; seat?: Dir; flat?: boolean; solid?: boolean }

export const DANCE: Rect = { x: 3, y: 2, w: 5, d: 5 }
export const POOL: Rect = { x: 15, y: 21, w: 22, d: 12 }
export const STAGE: Rect = { x: 31, y: 0, w: 10, d: 3 }
export const SCREEN = { along: 31.6, len: 8.8, z: 20, h: 46 }
export const TRAMPOLINES: Rect[] = [{ x: 39, y: 18, w: 2, d: 2 }, { x: 42, y: 18, w: 2, d: 2 }]
export const DUCK = { x: 5, y: 17 }
export const DOOR = { x: 0, y: 14 }
export const SPAWNS = [{ x: 2, y: 14 }, { x: 3, y: 14 }, { x: 4, y: 14 }, { x: 5, y: 14 }, { x: 3, y: 15 }, { x: 5, y: 15 }]
/** Las dos barras: quién sirve, dónde se toca y desde dónde se pide. */
export const BARS = [
  { who: "casa:Amanda", area: { x: 11, y: 0, w: 6, d: 3 }, front: [{ x: 12, y: 3 }, { x: 14, y: 3 }, { x: 16, y: 3 }], dir: "ne" as Dir },
  { who: "casa:Sol", area: { x: 40, y: 24, w: 5, d: 2 }, front: [{ x: 41, y: 26 }, { x: 42, y: 26 }, { x: 43, y: 26 }], dir: "ne" as Dir },
]
/** Sitios a los que se va de un toque desde el mapa. */
export const PLACES: Array<{ name: string; hint: string } & XY> = [
  { name: "Pista de baile", hint: "Luitzmi pincha", x: 5, y: 7 },
  { name: "Barra", hint: "Invita Amanda", x: 13, y: 4 },
  { name: "Recreativos", hint: "Máquinas que funcionan", x: 23, y: 3 },
  { name: "Escenario", hint: "Lo que digas sale en grande", x: 36, y: 2 },
  { name: "Fútbol", hint: "Corre hacia el balón", x: 36, y: 13 },
  { name: "Piscina", hint: "Con zona de tiburones", x: 27, y: 20 },
  { name: "Toboganes", hint: "El Rápido y La Culebra", x: 31, y: 16 },
  { name: "Camas elásticas", hint: "Sube y salta", x: 41, y: 21 },
  { name: "Terraza", hint: "Sol sirve zumos", x: 42, y: 28 },
  { name: "El Pato", hint: "Que no te vea", x: 11, y: 20 },
]

/** Recreativas: qué juego abre cada una se decide en machines.tsx. */
export const MACHINES: Array<XY & { game: string; tint: string }> = [
  { x: 9, y: 0, game: "drop", tint: "#36b37e" },
  { x: 19, y: 0, game: "pinball", tint: "#e94f6b" },
  { x: 21, y: 0, game: "witzmi", tint: "#3b8fd1" },
  { x: 23, y: 0, game: "bafle", tint: "#f2b533" },
  { x: 25, y: 0, game: "tekno", tint: "#7b4bc4" },
  { x: 27, y: 0, game: "mike", tint: "#36b37e" },
]

const palms = (...at: Array<[number, number]>): Item[] => at.map(([x, y]) => ({ kind: "palm", x, y }))
export const ITEMS: Item[] = [
  // el club
  { kind: "dancefloor", ...DANCE, flat: true },
  { kind: "djbooth", x: 1, y: 3, d: 2 },
  { kind: "speaker", x: 1, y: 1 }, { kind: "speaker", x: 1, y: 6 },
  { kind: "arcade", x: 8, y: 0 }, { kind: "jukebox", x: 6, y: 0 },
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
  { kind: "grada", x: 17, y: 7, d: 6, seat: "sw" },
  { kind: "plant", x: 17, y: 5 },
  ...CHAIR_TILES.map((c): Item => ({ kind: "chair", ...c, seat: "se", tint: "#d9ff6b" })),
  // recreativos
  ...MACHINES.map((m): Item => ({ kind: "maquina", x: m.x, y: m.y, tint: m.tint })),
  { kind: "pouf", x: 20, y: 4, seat: "ne", tint: "#6ad7ff" }, { kind: "pouf", x: 26, y: 4, seat: "ne", tint: "#ff7ab8" }, { kind: "plant", x: 28, y: 0 }, { kind: "pizza", x: 23, y: 5 },
  // escenario y campo
  { kind: "speaker", x: 30, y: 1 }, { kind: "speaker", x: 41, y: 1 }, { kind: "mic", x: 36, y: 0 },
  { kind: "porteria", x: 29, y: 9, d: 4 }, { kind: "porteria", x: 44, y: 9, d: 4 },
  { kind: "palm", x: 45, y: 0 }, { kind: "plant", x: 43, y: 0 }, { kind: "lamp", x: 28, y: 6, tint: "#ff7ab8" },
  // el pato
  { kind: "pato", ...DUCK, w: 2, d: 2, solid: true },
  { kind: "palm", x: 0, y: 18 }, { kind: "plant", x: 0, y: 34 }, { kind: "neon", x: 11, y: 17 },
  // piscina
  ...[16, 18, 20, 22, 24].map((x, i): Item => ({ kind: "hamaca", x, y: 18, d: 2, seat: "sw", tint: i % 2 ? "#6ad7ff" : "#ff7ab8" })),
  { kind: "sombrilla", x: 17, y: 18, tint: "#d9ff6b" }, { kind: "sombrilla", x: 21, y: 18, tint: "#ff7ab8" }, { kind: "sombrilla", x: 25, y: 18, tint: "#6ad7ff" },
  { kind: "flotador", x: 33, y: 31, tint: "#ff7ab8" }, { kind: "flotador", x: 27, y: 31, tint: "#ffd23f" }, { kind: "flotador", x: 31, y: 25, tint: "#ff8a3c" },
  // terraza
  ...TRAMPOLINES.map((t): Item => ({ kind: "cama", ...t, solid: true })),
  { kind: "barra", x: 41, y: 25, w: 3 },
  { kind: "table", x: 41, y: 30, w: 2 }, { kind: "pouf", x: 41, y: 29, seat: "sw", tint: "#6ad7ff" }, { kind: "pouf", x: 43, y: 30, seat: "nw" }, { kind: "pouf", x: 42, y: 31, seat: "ne", tint: "#ff7ab8" },
  { kind: "sombrilla", x: 40, y: 32, tint: "#ff8a3c" }, { kind: "hamaca", x: 39, y: 31, d: 2, seat: "sw", tint: "#d9ff6b" },
  ...palms([14, 19], [14, 34], [27, 18], [26, 35], [38, 23], [38, 34], [45, 17], [45, 24], [45, 34], [12, 28]),
]
/** Detrás de las barras solo pasa la casa; los rincones sin salida se cierran. */
const CLOSED: XY[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ x: 11 + i, y: 1 })), { x: 17, y: 0 },
  { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 4 }, { x: 0, y: 5 },
  { x: 40, y: 24 }, { x: 41, y: 24 }, { x: 42, y: 24 }, { x: 43, y: 24 }, { x: 40, y: 25 }, { x: 44, y: 25 }, { x: 44, y: 24 },
]

export type House = { id: string; name: string; x: number; y: number; dir: Dir; pose: "stand" | "work" | "sit"; plays?: boolean; lines: string[] }
/** Gente de la casa: siempre está, aunque no haya nadie más. */
export const HOUSE: House[] = [
  { id: "casa:Luitzmi", name: "Luitzmi", x: 0, y: 3, dir: "se", pose: "work", lines: ["La siguiente es buena.", "Peticiones, en un papel. Y el papel, a la papelera.", "Cinco minutos más. Siempre son cinco."] },
  { id: "casa:Amanda", name: "Amanda", x: 13, y: 1, dir: "sw", pose: "stand", lines: ["¿Qué te pongo?", "El hielo es gratis. El resto, también.", "Taro no bebe. Él invita."] },
  { id: "casa:Sol", name: "Sol", x: 42, y: 24, dir: "sw", pose: "stand", lines: ["Aquí el sol lo pongo yo.", "¿Un zumo antes del tobogán?", "No se salta con el vaso en la mano."] },
  { id: "casa:Mono", name: "Mono", x: 1, y: 13, dir: "se", pose: "stand", lines: ["Pasa, estás en la lista.", "Zapatillas blancas, bien. Muy blancas, sospechoso.", "En la piscina no se corre. En el resto, tampoco."] },
  { id: "casa:Taro", name: "Taro", x: 5, y: 8, dir: "sw", pose: "sit", lines: ["¡Guau!", "Zzz…", "*mueve la cola*"] },
  { id: "casa:Roncero", name: "Roncero", x: 7, y: 7, dir: "nw", pose: "stand", plays: true, lines: ["Yo no bailo. Yo muevo la cabeza.", "¿Echamos una o qué?"] },
  { id: "casa:Cosa", name: "Cosa", x: 8, y: 1, dir: "ne", pose: "work", plays: true, lines: ["Una partida y voy.", "La máquina hace trampas."] },
  { id: "casa:Alpi", name: "Alpi", x: 16, y: 18, dir: "sw", pose: "sit", plays: true, lines: ["He venido a mirar.", "Esta hamaca tiene dueño: yo.", "Eso de ahí no era una sombra."] },
]

const seats = new Map<string, Dir>()
const SEAT_LIFT: Partial<Record<Item["kind"], number>> = { grada: 5, stool: 6, pouf: 7, sofa: 8, chair: 7, hamaca: 5 }
const lifts = new Map<string, number>()
const key = (x: number, y: number) => `${x},${y}`
for (const it of ITEMS) if (it.seat) for (let dx = 0; dx < (it.w ?? 1); dx++) for (let dy = 0; dy < (it.kind === "hamaca" ? 1 : it.d ?? 1); dy++) {
  seats.set(key(it.x + dx, it.y + dy), it.seat)
  lifts.set(key(it.x + dx, it.y + dy), SEAT_LIFT[it.kind] ?? 7)
}
export const seatDir = (x: number, y: number): Dir | null => seats.get(key(x, y)) ?? null
export const seatLift = (x: number, y: number) => lifts.get(key(x, y)) ?? 0
export const chairAt = (x: number, y: number) => CHAIR_TILES.findIndex((c) => c.x === x && c.y === y)
export const onTrampoline = (x: number, y: number) => TRAMPOLINES.some((t) => inside(t, x, y))
export const STAGE_Z = 9
/** Altura del suelo: el escenario y las camas elásticas están en alto. */
export const groundZ = (x: number, y: number) => (inside(STAGE, x, y) ? STAGE_Z : onTrampoline(x, y) ? 11 : 0)

/** 0 = no se pisa, 1 = suelo, 2 = agua. */
export const GRID = (() => {
  const g = new Uint8Array(COLS * ROWS).fill(1)
  const block = (x: number, y: number) => { g[y * COLS + x] = 0 }
  for (let y = POOL.y; y < POOL.y + POOL.d; y++) for (let x = POOL.x; x < POOL.x + POOL.w; x++) g[y * COLS + x] = 2
  for (const it of ITEMS) {
    if (it.kind === "hamaca") { block(it.x, it.y + 1); continue }
    if (it.flat || it.seat || ["dogbed", "cama", "flotador"].includes(it.kind)) continue
    for (let dx = 0; dx < (it.w ?? 1); dx++) for (let dy = 0; dy < (it.d ?? 1); dy++) block(it.x + dx, it.y + dy)
  }
  for (const r of RIDES) for (const c of r.cells) if (!r.plank || c === r.cells[0]) block(c.x, c.y)
  for (const t of CLOSED) block(t.x, t.y)
  for (const p of HOUSE) if (!p.plays) block(p.x, p.y)
  return g
})()
export const isWater = (x: number, y: number) => inside(POOL, Math.round(x), Math.round(y))

const C = boxColors
const at = (o: Pt, x: number, y: number, z = 0): Pt => { const p = iso(x, y, z); return { x: p.x + o.x, y: p.y + o.y } }
const own: Record<OwnKind, (ctx: Ctx, o: Pt, w: number, d: number, tint: string) => void> = {
  barra(ctx, o, w) {
    box(ctx, o, 0.02, 0.2, 0, w - 0.04, 0.62, 17, C("#3a2458"))
    for (let i = 0; i < w; i++) {
      const face = (z0: number, z1: number, color: string) => fillPoly(ctx, [at(o, i + 0.1, 0.82, z0), at(o, i + 0.9, 0.82, z0), at(o, i + 0.9, 0.82, z1), at(o, i + 0.1, 0.82, z1)], color)
      face(4, 14, "#ff7ab8"); face(5, 13, i % 2 ? "#5a357f" : "#6b3f95")
    }
    hair(ctx, at(o, 0.02, 0.82, 2), at(o, w - 0.02, 0.82, 2), "#d9ff6b")
    box(ctx, o, 0, 0.12, 17, w, 0.8, 3, C("#f3e7d0"))
    for (const [x, c] of ([[0.7, "#ffe066"], [2.6, "#a9e4ff"], [4.7, "#d9ff6b"]] as const).filter(([x]) => x < w)) { box(ctx, o, x, 0.4, 20, 0.14, 0.14, 5, C(c, false)); const p = at(o, x + 0.1, 0.5, 26); px(ctx, p.x, p.y, "#e94f6b") }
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
  maquina(ctx, o, _w, _d, tint) {
    // de cara a la sala: pantalla encendida, mando y monedero
    const front = (a: number, b: number, z0: number, z1: number, c: string) => fillPoly(ctx, [at(o, a, 0.86, z0), at(o, b, 0.86, z0), at(o, b, 0.86, z1), at(o, a, 0.86, z1)], c)
    box(ctx, o, 0.08, 0.14, 0, 0.84, 0.72, 48, C(tint))
    box(ctx, o, 0.04, 0.1, 48, 0.92, 0.8, 11, C(shade(tint, 0.25)))
    fillPoly(ctx, [at(o, 0.1, 0.9, 50), at(o, 0.9, 0.9, 50), at(o, 0.9, 0.9, 57), at(o, 0.1, 0.9, 57)], "#fff6cf")
    front(0.16, 0.84, 25, 46, "#101011"); front(0.2, 0.8, 27, 44, "#143a4f"); front(0.24, 0.76, 29, 33, "#5fd35a"); front(0.3, 0.42, 33, 39, "#ffd23f"); front(0.56, 0.7, 34, 42, "#ff5fa8")
    box(ctx, o, 0.1, 0.72, 18, 0.8, 0.26, 5, C("#26232c"))
    for (const [x, c] of [[0.28, "#e94f4f"], [0.52, "#f2b533"], [0.68, "#6ad7ff"]] as const) { const p = at(o, x, 0.86, 25); px(ctx, p.x, p.y, c, 2, 2) }
    front(0.36, 0.64, 5, 13, shade(tint, -0.45)); front(0.42, 0.46, 7, 11, "#ffd23f"); front(0.54, 0.58, 7, 11, "#ffd23f")
  },
  porteria(ctx, o, _w, d) {
    const post = (x: number, y: number) => box(ctx, o, x, y, 0, 0.1, 0.1, 32, C("#f7f3ff"))
    ctx.globalAlpha = 0.5
    for (let i = 0; i <= d * 4; i++) hair(ctx, at(o, 0.45, i / 4, 0), at(o, 0.45, i / 4, 32), "#e6defa")
    for (let z = 4; z < 32; z += 6) hair(ctx, at(o, 0.45, 0, z), at(o, 0.45, d, z), "#e6defa")
    ctx.globalAlpha = 1
    post(0.42, 0); box(ctx, o, 0.42, 0, 32, 0.1, d, 3, C("#f7f3ff")); post(0.42, d - 0.1)
  },
  pato(ctx, o, _w, _d, tint) {
    // tint = "mira" cuando está de cara
    const Y = "#ffd23f", O = "#ff8a3c", look = tint === "mira"
    box(ctx, o, 0.1, 0.1, 0, 1.8, 1.8, 6, C("#ff5fa8"))
    box(ctx, o, 0.25, 0.2, 6, 1.5, 1.6, 24, C(Y))
    box(ctx, o, 0.12, 0.5, 12, 0.13, 0.9, 12, C(shade(Y, -0.1))); box(ctx, o, 1.75, 0.5, 12, 0.13, 0.9, 12, C(shade(Y, -0.1)))
    if (!look) box(ctx, o, 0.75, 1.8, 16, 0.5, 0.2, 10, C(shade(Y, 0.15)))
    box(ctx, o, 0.45, look ? 0.75 : 0.35, 30, 1.1, 1.05, 26, C(Y))
    if (!look) { box(ctx, o, 0.8, 0.8, 56, 0.4, 0.3, 5, C(Y)); return }
    const f = (a: number, b: number, z0: number, z1: number, c: string) => fillPoly(ctx, [at(o, a, 1.8, z0), at(o, b, 1.8, z0), at(o, b, 1.8, z1), at(o, a, 1.8, z1)], c)
    f(0.55, 0.88, 42, 52, "#ffffff"); f(1.12, 1.45, 42, 52, "#ffffff"); f(0.68, 0.84, 43, 50, "#e3123d"); f(1.16, 1.32, 43, 50, "#e3123d")
    f(0.5, 0.92, 52, 54, "#7a3b10"); f(1.08, 1.5, 52, 54, "#7a3b10")
    box(ctx, o, 0.72, 1.8, 34, 0.56, 0.32, 6, C(O))
    box(ctx, o, 0.85, 1.0, 56, 0.3, 0.3, 5, C(Y))
  },
  cama(ctx, o, w, d) {
    for (const [x, y] of [[0.05, 0.05], [w - 0.15, 0.05], [0.05, d - 0.15], [w - 0.15, d - 0.15]] as const) box(ctx, o, x, y, 0, 0.1, 0.1, 9, C("#8e939c"))
    box(ctx, o, 0, 0, 8, w, d, 3, C("#ff5fa8"))
    diamond(ctx, o, 0.22, 0.22, w - 0.44, d - 0.44, "#1d1630", 11)
    for (let i = 1; i < 6; i++) { hair(ctx, at(o, 0.22 + i * 0.26, 0.22, 11), at(o, 0.22 + i * 0.26, d - 0.22, 11), "#3a2d5c"); hair(ctx, at(o, 0.22, 0.22 + i * 0.26, 11), at(o, w - 0.22, 0.22 + i * 0.26, 11), "#3a2d5c") }
  },
  hamaca(ctx, o, _w, d, tint) {
    for (const y of [0.35, d - 0.25]) { box(ctx, o, 0.16, y, 0, 0.08, 0.08, 4, C("#f7f3ff")); box(ctx, o, 0.76, y, 0, 0.08, 0.08, 4, C("#f7f3ff")) }
    // respaldo inclinado y tumbona a rayas
    fillPoly(ctx, [at(o, 0.12, 0.45, 5), at(o, 0.88, 0.45, 5), at(o, 0.88, 0.05, 20), at(o, 0.12, 0.05, 20)], shade(tint, 0.1))
    fillPoly(ctx, [at(o, 0.32, 0.45, 5), at(o, 0.5, 0.45, 5), at(o, 0.5, 0.05, 20), at(o, 0.32, 0.05, 20)], "#fffdf5")
    box(ctx, o, 0.12, 0.42, 4, 0.76, d - 0.55, 2, C(tint))
    diamond(ctx, o, 0.32, 0.42, 0.18, d - 0.55, "#fffdf5", 6)
  },
  sombrilla(ctx, o, _w, _d, tint) {
    box(ctx, o, 0.4, 0.4, 0, 0.2, 0.2, 3, C("#8e939c")); box(ctx, o, 0.47, 0.47, 3, 0.07, 0.07, 42, C("#f7f3ff"))
    const c = at(o, 0.5, 0.5, 0), n = 8, top = { x: c.x, y: c.y - 58 }
    const rim = Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; return { x: c.x + Math.cos(a) * 21, y: c.y - 44 + Math.sin(a) * 9 } })
    for (const i of [5, 4, 6, 3, 7, 2, 0, 1]) fillPoly(ctx, [top, rim[i]!, rim[(i + 1) % n]!], i % 2 ? "#fffdf5" : i > 3 ? shade(tint, -0.12) : tint)
  },
  flotador(ctx, o, _w, _d, tint) {
    const c = at(o, 0.5, 0.5, 0)
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; px(ctx, c.x + Math.cos(a) * 9 - 2, c.y - 3 + Math.sin(a) * 4.5, Math.floor(i / 6) % 2 ? "#fffdf5" : tint, 5, 4) }
    for (let i = 0; i < 24; i++) { const a = Math.PI + (i / 24) * Math.PI; px(ctx, c.x + Math.cos(a) * 9 - 1, c.y - 3 + Math.sin(a) * 4.5, "#ffffff", 2, 1) }
  },
  grada(ctx, o, _w, d) {
    box(ctx, o, 0.12, 0.05, 0, 0.76, d - 0.1, 6, C("#4b3a78"))
    for (let i = 0; i < d; i++) box(ctx, o, 0.16, i + 0.1, 6, 0.68, 0.8, 3, C(i % 2 ? "#e94f9b" : "#7b4bc4"))
  },
}
const cache = new Map<string, Sprite>()
export type Sprite = { canvas: HTMLCanvasElement; ox: number; oy: number }
function sprite(id: string, w: number, d: number, tall: number, paint: (ctx: Ctx, o: Pt) => void): Sprite {
  const hit = cache.get(id)
  if (hit) return hit
  const { canvas, ctx } = makeHD((w + d) * HALF_W + 16, (w + d) * HALF_H + tall + 6)
  const o = { x: d * HALF_W + 8, y: tall }
  paint(ctx, o)
  outlineSolid(canvas)
  const out = { canvas, ox: o.x, oy: o.y }
  cache.set(id, out)
  return out
}

export function itemSprite(it: Item, frame: number, tint = it.tint): Sprite {
  const w = it.w ?? 1, d = it.d ?? 1
  if (!(it.kind in own)) return furniSprite(it.kind as FurniKind, w, d, it.tint, it.kind === "dancefloor" ? frame % 5 : 0)
  return sprite(`${it.kind}|${w}|${d}|${tint}`, w, d, 74, (ctx, o) => own[it.kind as OwnKind](ctx, o, w, d, tint ?? "#d9ff6b"))
}

/** Un tramo de tobogán: patas, canal y bordes. */
export function slideSprite(r: Ride, i: number): Sprite {
  const c = r.cells[i]!, next = r.cells[i + 1] ?? c
  return sprite(`tobogan|${r.id}|${i}`, 1, 1, Math.max(c.z0, c.z1) + 44, (ctx, o) => {
    if (r.plank) {
      if (i === 0) { for (const [x, y] of [[0.1, 0.2], [0.8, 0.2], [0.1, 0.72], [0.8, 0.72]] as const) box(ctx, o, x, y, 0, 0.1, 0.1, c.z0 - 3, C("#8e939c")); ladder(ctx, o, "x", c.z0) }
      box(ctx, o, 0, 0.22, c.z0 - 3, 1, 0.56, 3, C(r.tint))
      return
    }
    const T = r.tint, wall = 8
    if (i === 0) {
      for (const [x, y] of [[0.05, 0.05], [0.85, 0.05], [0.05, 0.85], [0.85, 0.85]] as const) box(ctx, o, x, y, 0, 0.1, 0.1, c.z0 + 14, C("#f7f3ff"))
      for (let z = 14; z < c.z0 - 8; z += 20) { hair(ctx, at(o, 0.1, 0.95, z), at(o, 0.9, 0.95, z + 16), "#cbbfe0"); hair(ctx, at(o, 0.9, 0.95, z), at(o, 0.1, 0.95, z + 16), "#cbbfe0") }
      box(ctx, o, 0, 0, c.z0 - 4, 1, 1, 4, C(T))
      ladder(ctx, o, "x", c.z0)
      // techillo a rayas
      for (let k = 0; k < 4; k++) box(ctx, o, k / 4, 0, c.z0 + 34, 0.25, 1, 3, C(k % 2 ? "#fffdf5" : T))
      for (const [x, y] of [[0.05, 0.85], [0.85, 0.85]] as const) box(ctx, o, x, y, c.z0 + 14, 0.08, 0.08, 20, C("#f7f3ff"))
      return
    }
    const low = Math.min(c.z0, c.z1)
    if (low > 12 && i % 2 === 0) box(ctx, o, 0.42, 0.42, 0, 0.16, 0.16, low - 4, C("#cbbfe0"))
    slope(ctx, o, c, next, T, wall)
  })
}
function ladder(ctx: Ctx, o: Pt, _side: "x", top: number) {
  hair(ctx, at(o, 1, 0.25, 0), at(o, 1, 0.25, top + 10), "#ffffff"); hair(ctx, at(o, 1, 0.7, 0), at(o, 1, 0.7, top + 10), "#ffffff")
  for (let z = 4; z < top; z += 6) { hair(ctx, at(o, 1, 0.25, z), at(o, 1, 0.7, z), "#ffffff"); hair(ctx, at(o, 1, 0.25, z - 1), at(o, 1, 0.7, z - 1), "#8e939c") }
}
function slope(ctx: Ctx, o: Pt, c: Cell, next: Cell, tint: string, wall: number) {
  const turn = next.dx !== c.dx || next.dy !== c.dy, alongX = c.dx !== 0
  const zAt = (x: number, y: number) => { const k = alongX ? x : y; return c.z0 + (c.z1 - c.z0) * k }
  const P = (x: number, y: number, dz = 0) => at(o, x, y, zAt(x, y) + dz)
  const side = (x0: number, y0: number, x1: number, y1: number, col: string, from = -3) => fillPoly(ctx, [P(x0, y0, from), P(x1, y1, from), P(x1, y1, wall), P(x0, y0, wall)], col)
  const a = 0.12, b = 0.88
  // bordes de atrás, canal con agua y bordes de delante (los que miran a la cámara)
  const open = (x: number, y: number) => (c.dx === -x && c.dy === -y) || (next.dx === x && next.dy === y && turn) || (!turn && c.dx === x && c.dy === y)
  if (!open(0, -1)) side(open(-1, 0) ? 0 : a, a, open(1, 0) ? 1 : b, a, shade(tint, -0.28), 0)
  if (!open(-1, 0)) side(a, open(0, -1) ? 0 : a, a, open(0, 1) ? 1 : b, shade(tint, -0.18), 0)
  const x0 = open(-1, 0) ? 0 : a, x1 = open(1, 0) ? 1 : b, y0 = open(0, -1) ? 0 : a, y1 = open(0, 1) ? 1 : b
  fillPoly(ctx, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], "#8fe3ff")
  if (alongX) fillPoly(ctx, [P(x0, 0.4), P(x1, 0.4), P(x1, 0.55), P(x0, 0.55)], "#e6faff"); else fillPoly(ctx, [P(0.4, y0), P(0.55, y0), P(0.55, y1), P(0.4, y1)], "#e6faff")
  if (!open(0, 1)) { side(x0, b, x1, b, tint); hair(ctx, P(x0, b, wall), P(x1, b, wall), shade(tint, 0.6)) }
  if (!open(1, 0)) { side(b, y0, b, y1, shade(tint, -0.12)); hair(ctx, P(b, y0, wall), P(b, y1, wall), shade(tint, 0.6)) }
}

type Ground = FloorStyle | "deck" | "grass" | "sand" | "azulejo" | "pista" | "agua"
function floorAt(x: number, y: number): Ground {
  if (inside(ARENA.silla, x, y)) return "velvet"
  if (inside(POOL, x, y)) return "agua"
  if (inside(ARENA.colores, x, y)) return "tiles"
  if (inside(PITCH, x, y)) return "grass"
  if (x < 18 && y < 16) return x >= 11 && y <= 4 ? "checker" : "wood"
  if (y < 6) return x < 29 ? "carpet" : "studio"
  if (y < 16) return x < 29 ? "carpet" : "studio"
  if (x < 11) return inside({ x: 1, y: 16, w: 10, d: 20 }, x, y) ? "pista" : "grass"
  if (x >= 38) return y < 22 ? "grass" : "sand"
  return x >= POOL.x - 1 && x <= POOL.x + POOL.w && y >= POOL.y - 1 && y <= POOL.y + POOL.d ? "azulejo" : "deck"
}
const GROUNDS: Record<Exclude<Ground, FloorStyle>, [string, string]> = {
  deck: ["#c79a68", "#bd8f5d"], grass: ["#4fae55", "#48a34f"], sand: ["#f0d39a", "#ebcb8e"], azulejo: ["#f4f1fb", "#e3dcf3"], pista: ["#ff9ac4", "#f58ab7"], agua: ["#2fb2e6", "#29a8de"],
}
function ground(ctx: Ctx, o: Pt, x: number, y: number, style: Ground) {
  if (!(style in GROUNDS)) return tile(ctx, o, x, y, style as FloorStyle)
  const kind = style as keyof typeof GROUNDS, [a, b] = GROUNDS[kind]
  const h = hashString(`${x}:${y}`), rnd = (i: number) => ((Math.imul(h ^ (i * 2654435761), 1597334677) >>> 0) % 1000) / 1000
  // el césped se siega a rayas; el resto, a cuadros
  const base = (kind === "grass" ? x % 2 === 0 : (x + y) % 2 === 0) ? a : b
  const z = kind === "agua" ? -5 : 0
  diamond(ctx, o, x, y, 1, 1, base, z)
  const Q = (u: number, v: number) => at(o, x + u, y + v, z)
  if (kind === "deck") for (let i = 0; i < 4; i++) { diamond(ctx, o, x + i / 4, y, 0.25, 1, shade(base, (rnd(i) - 0.5) * 0.12)); hair(ctx, Q(i / 4, 0), Q(i / 4, 1), shade(base, -0.25)) }
  if (kind === "azulejo") { hair(ctx, Q(0, 0), Q(1, 0), "#c3b6e0"); hair(ctx, Q(0, 0), Q(0, 1), "#c3b6e0"); hair(ctx, Q(0.5, 0), Q(0.5, 1), "#d4cae9"); hair(ctx, Q(0, 0.5), Q(1, 0.5), "#d4cae9") }
  if (kind === "grass" || kind === "sand") for (let i = 0; i < 12; i++) { const p = Q(rnd(i), rnd(i + 30)); dot(ctx, p.x, p.y, shade(base, i % 2 ? 0.18 : -0.16)) }
  if (kind === "agua") {
    // fondo de azulejo que se ve a través
    hair(ctx, Q(0, 0), Q(1, 0), "#249ccf"); hair(ctx, Q(0, 0), Q(0, 1), "#249ccf")
    for (let i = 0; i < 2; i++) { const u = rnd(i) * 0.6, v = rnd(i + 9); hair(ctx, Q(u, v), Q(u + 0.3, v), "#66d0f5") }
  }
}

const WALLS: WallDeco[] = [
  { side: "left", along: 6.6, kind: "golddisc", lv: 1 },
  { side: "left", along: 8.4, kind: "poster", lv: 1, tint: "#e94f6b" },
  { side: "left", along: 10, kind: "poster", lv: 1, tint: "#3b8fd1" },
  { side: "left", along: 11.6, kind: "flower", lv: 1 },
  { side: "left", along: 14, kind: "door", lv: 1 },
  { side: "left", along: 17, kind: "window", lv: 1 }, { side: "left", along: 19.4, kind: "window", lv: 1 }, { side: "left", along: 29, kind: "window", lv: 1 }, { side: "left", along: 31.4, kind: "window", lv: 1 }, { side: "left", along: 33.8, kind: "window", lv: 1 },
  { side: "right", along: 0.8, kind: "window", lv: 1 },
  { side: "right", along: 3.2, kind: "window", lv: 1 },
  { side: "right", along: 42.4, kind: "window", lv: 1 },
]

const NEONS: Array<{ text: string; side: "left" | "right"; along: number; z: number; size: number; tint: string }> = [
  { text: "DANZ", side: "left", along: 2.3, z: 40, size: 0.18, tint: "#d9ff6b" },
  { text: "BAR", side: "right", along: 13, z: 56, size: 0.14, tint: "#ff9acb" },
  { text: "RECREATIVOS", side: "right", along: 19.6, z: 60, size: 0.15, tint: "#6ad7ff" },
  { text: "EL PATO", side: "left", along: 21.6, z: 32, size: 0.24, tint: "#ffd23f" },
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
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) ground(ctx, o, x, y, floorAt(x, y))
  paintPool(ctx, o)
  paintStage(ctx, o)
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
  // cada juego tiene su marco y su rótulo en el suelo
  const frame = ({ x, y, w, d }: Rect, c: string) => { for (const [a, b, e, f] of [[x, y, w, 0.1], [x, y + d - 0.1, w, 0.1], [x, y, 0.1, d], [x + w - 0.1, y, 0.1, d]] as const) diamond(ctx, o, a, b, e, f, c) }
  const write = (text: string, x: number, y: number, size: number, c: string) => blocks(text, (u, v) => diamond(ctx, o, x + u * size, y + v * size, size, size, c))
  frame(ARENA.silla, LIME); write("LA SILLA", ARENA.silla.x + 0.4, ARENA.silla.y + ARENA.silla.d - 1.05, 0.13, "#ffb3d9")
  frame({ x: ARENA.colores.x - 0.1, y: ARENA.colores.y - 0.1, w: 8.2, d: 8.2 }, "#ffffff"); write("COLORES", ARENA.colores.x + 0.2, ARENA.colores.y + 8.25, 0.13, "#ffd23f")
  // campo
  const { x, y, w, d } = PITCH, WHITE = "#eafbe6"
  frame(PITCH, WHITE); diamond(ctx, o, x + w / 2 - 0.05, y, 0.1, d, WHITE)
  for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; diamond(ctx, o, x + w / 2 + Math.cos(t) * 1.5 - 0.06, y + d / 2 + Math.sin(t) * 1.5 - 0.06, 0.14, 0.14, WHITE) }
  for (const ax of [x, x + w - 2]) frame({ x: ax, y: y + 1.5, w: 2, d: 5 }, WHITE)
  // la calle del pato: ocho carriles, salida y meta
  const p = ARENA.pato
  for (let i = 0; i <= p.w; i++) diamond(ctx, o, p.x + i - 0.03, PATO.finish, 0.06, PATO.start - PATO.finish + 1, "#ffffff")
  for (let i = 0; i < p.w * 2; i++) for (let j = 0; j < 2; j++) diamond(ctx, o, p.x + i / 2, PATO.finish - 0.5 + j / 2, 0.5, 0.5, (i + j) % 2 ? "#ffffff" : "#17131c")
  diamond(ctx, o, p.x, PATO.start - 0.1, p.w, 0.12, "#17131c"); write("SALIDA", p.x + 2, PATO.start + 1.15, 0.17, "#ffffff")
  write("TIBURONES", ARENA.tiburon.x + 1.6, POOL.y + POOL.d + 0.2, 0.15, "#e3123d")
  write("TOBOGANES", 28.6, POOL.y + POOL.d + 0.2, 0.15, "#2478c4")
  // la pista tiene su marco
  diamond(ctx, o, DANCE.x - 0.12, DANCE.y - 0.12, DANCE.w + 0.24, DANCE.d + 0.24, "#17131c")
  for (const t of [0.7, 0.4, 0.2]) {
    ctx.globalAlpha = 0.08
    fillPoly(ctx, [q(0, 0), q(COLS, 0), q(COLS, t), q(t, t)], "#000000")
    fillPoly(ctx, [q(0, 0), q(t, t), q(t, ROWS), q(0, ROWS)], "#000000")
  }
  ctx.globalAlpha = 1
  return canvas
}

function paintPool(ctx: Ctx, o: Pt) {
  const { x, y, w, d } = POOL, q = (a: number, b: number, z = 0) => at(o, a, b, z)
  // el agua está más baja que el borde: se ven los dos cantos del fondo y se tapan los de delante
  fillPoly(ctx, [q(x, y), q(x + w, y), q(x + w, y, -5), q(x, y, -5)], "#1d86b8")
  fillPoly(ctx, [q(x, y), q(x, y + d), q(x, y + d, -5), q(x, y, -5)], "#176f9b")
  for (let i = 0; i < w; i++) for (const s of [0, 0.5]) fillPoly(ctx, [q(x + i + s, y, -1), q(x + i + s + 0.25, y, -1), q(x + i + s + 0.25, y, -3), q(x + i + s, y, -3)], "#9be2fb")
  for (const [a, b, e, f] of [[x - 0.3, y - 0.3, w + 0.6, 0.3], [x - 0.3, y, 0.3, d], [x + w, y, 0.3, d], [x - 0.3, y + d, w + 0.6, 0.3]] as const) diamond(ctx, o, a, b, e, f, "#ffffff")
  // corchera entre los tiburones y los toboganes, y aviso en el agua
  for (let i = 0; i < d * 3; i++) diamond(ctx, o, 26, y + i / 3 + 0.04, 0.2, 0.26, i % 2 ? "#ffffff" : "#e94f6b", -3)
  const s = ARENA.tiburon
  for (let i = 0; i < 16; i++) for (const [a, b] of [[s.x + i / 2, s.y - 0.1], [s.x + i / 2, s.y + s.d], [s.x - 0.1, s.y + i / 2], [s.x + s.w, s.y + i / 2]] as const) if (i % 2) diamond(ctx, o, a, b, 0.2, 0.2, "#ffd23f", -5)
}

function paintStage(ctx: Ctx, o: Pt) {
  const s = STAGE
  box(ctx, o, s.x, s.y, 0, s.w, s.d, STAGE_Z, C("#3a2458"))
  for (let y = 0; y < s.d; y++) for (let x = 0; x < s.w; x++) for (let i = 0; i < 3; i++) diamond(ctx, o, s.x + x, s.y + y + i / 3, 1, 0.31, shade("#7a4f9e", ((x * 7 + y * 3 + i) % 5) * 0.03), STAGE_Z)
  for (let i = 0; i < s.w * 2; i++) fillPoly(ctx, [at(o, s.x + i / 2 + 0.15, s.y + s.d, 3), at(o, s.x + i / 2 + 0.35, s.y + s.d, 3), at(o, s.x + i / 2 + 0.35, s.y + s.d, 6), at(o, s.x + i / 2 + 0.15, s.y + s.d, 6)], i % 2 ? "#ffd23f" : "#ff5fa8")
  wallPanel(ctx, o, "right", SCREEN.along - 0.2, SCREEN.len + 0.4, SCREEN.z - 3, SCREEN.h + 6, "#17131c")
  wallPanel(ctx, o, "right", SCREEN.along, SCREEN.len, SCREEN.z, SCREEN.h, "#24103f")
}
