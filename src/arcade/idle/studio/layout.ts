/**
 * Plano del estudio: una nave con nueve espacios. Cada espacio tiene su suelo,
 * sus muebles por nivel, el sitio donde trabajas y los sitios del equipo.
 */
import type { Dir, Pose } from "./avatar.ts"

export const COLS = 18
export const ROWS = 16

export type FloorStyle = "carpet" | "wood" | "studio" | "workshop" | "velvet" | "pink" | "checker" | "concrete" | "tiles"

export type FurniKind =
  | "rug" | "console" | "chair" | "lamp" | "speaker" | "mic" | "onair" | "keys" | "crate" | "plant" | "goldstand" | "platinum"
  | "shelf" | "packtable" | "boxes" | "cart" | "pallet"
  | "rack" | "cuttable" | "mannequin" | "sewing" | "tees" | "display" | "merchbag" | "merchshort"
  | "dogbed" | "dogbowl" | "neon" | "arcade" | "pouf" | "palm" | "synth" | "jukebox" | "pizza"
  | "greenfloor" | "tripod" | "softbox" | "editdesk" | "monitors"
  | "printer" | "spools" | "counter" | "trophies"
  | "execdesk" | "sofa" | "recordshelf" | "turntable" | "safe"
  | "secdesk" | "lockers" | "gearrack"
  | "kitchen" | "fridge" | "table" | "stool" | "coffee"
  | "dancefloor" | "discoball" | "djbooth"

export type FurniDef = {
  kind: FurniKind
  /** Coordenadas locales dentro del espacio. */
  x: number
  y: number
  w?: number
  d?: number
  /** Nivel del espacio a partir del cual aparece. */
  lv: number
  label: string
  /** Variante de color o detalle. */
  tint?: string
}

export type Spot = { x: number; y: number; dir: Dir; pose: Pose }

export type WallDeco = { side: "left" | "right"; along: number; kind: "poster" | "neon" | "greenscreen" | "mirror" | "window" | "golddisc" | "door" | "cctv" | "teeposter" | "flower" | "sign"; lv: number; tint?: string; text?: string }

export type ZoneDef = {
  id: string
  name: string
  x: number
  y: number
  w: number
  d: number
  floor: FloorStyle
  furni: FurniDef[]
  work: Spot
  /** Encargado al 30 y segundo puesto al 60. */
  crew?: { main?: Spot; side?: Spot }
  /** Gente que vive en el espacio aunque no tenga operador. */
  hosts?: Array<{ name: string; spot: Spot }>
  walls?: WallDeco[]
}

export const ZONES: ZoneDef[] = [
  {
    id: "sala", name: "Sala", x: 0, y: 0, w: 6, d: 5, floor: "pink",
    work: { x: 1, y: 2, dir: "sw", pose: "sit" },
    furni: [
      { kind: "sofa", x: 1, y: 2, w: 2, d: 1, lv: 1, label: "un sofá" },
      { kind: "plant", x: 0, y: 0, lv: 1, label: "una planta" },
      { kind: "dancefloor", x: 3, y: 2, w: 2, d: 2, lv: 2, label: "la pista" },
      { kind: "djbooth", x: 5, y: 1, d: 2, lv: 3, label: "la consola" },
      { kind: "discoball", x: 3, y: 2, lv: 5, label: "la bola de espejos" },
      { kind: "speaker", x: 5, y: 4, lv: 7, label: "otro altavoz" },
      { kind: "lamp", x: 0, y: 4, lv: 9, label: "la lámpara rosa", tint: "#ff7ab8" },
    ],
    hosts: [{ name: "Taro", spot: { x: 2, y: 2, dir: "sw", pose: "sit" } }, { name: "Amanda", spot: { x: 4, y: 3, dir: "sw", pose: "stand" } }],
    walls: [
      { side: "right", along: 1, kind: "window", lv: 1 },
      { side: "right", along: 3.6, kind: "neon", lv: 6, tint: "#ff7ab8", text: "LOVE" },
      { side: "left", along: 1.2, kind: "flower", lv: 1 },
      { side: "left", along: 3.2, kind: "poster", lv: 4, tint: "#7b4bc4" },
    ],
  },
  {
    id: "sello", name: "Sello", x: 6, y: 0, w: 6, d: 5, floor: "velvet",
    work: { x: 2, y: 2, dir: "se", pose: "sit" },
    furni: [
      { kind: "rug", x: 1, y: 1, w: 3, d: 3, lv: 1, label: "la alfombra", tint: "#3b1a26" },
      { kind: "chair", x: 2, y: 2, lv: 1, label: "la silla", tint: "#1c1c1f" },
      { kind: "execdesk", x: 3, y: 2, d: 2, lv: 1, label: "la mesa del sello" },
      { kind: "sofa", x: 0, y: 4, w: 2, d: 1, lv: 2, label: "el sofá de las firmas", tint: "#6b2337" },
      { kind: "recordshelf", x: 5, y: 0, lv: 3, label: "la estantería de discos" },
      { kind: "turntable", x: 1, y: 0, lv: 5, label: "el tocadiscos" },
      { kind: "safe", x: 0, y: 0, lv: 12, label: "la caja fuerte" },
      { kind: "plant", x: 5, y: 4, lv: 16, label: "una planta" },
      { kind: "chair", x: 4, y: 2, lv: 60, label: "la silla de Tomy", tint: "#1c1c1f" },
      { kind: "execdesk", x: 5, y: 2, d: 2, lv: 60, label: "la segunda mesa" },
    ],
    crew: { main: { x: 2, y: 2, dir: "se", pose: "sit" }, side: { x: 4, y: 2, dir: "se", pose: "sit" } },
    walls: [
      { side: "right", along: 0.6, kind: "golddisc", lv: 1 },
      { side: "right", along: 2.2, kind: "neon", lv: 2, tint: "#f2b533", text: "SELLO" },
      { side: "right", along: 4.2, kind: "golddisc", lv: 20, tint: "#dfe6ef" },
    ],
  },
  {
    id: "video", name: "Vídeo", x: 12, y: 0, w: 6, d: 5, floor: "studio",
    work: { x: 4, y: 2, dir: "se", pose: "sit" },
    furni: [
      { kind: "greenfloor", x: 0, y: 0, w: 3, d: 2, lv: 1, label: "el croma" },
      { kind: "chair", x: 4, y: 2, lv: 1, label: "la silla", tint: "#2a2a2e" },
      { kind: "editdesk", x: 5, y: 2, d: 2, lv: 1, label: "la mesa de edición" },
      { kind: "tripod", x: 2, y: 3, lv: 2, label: "la cámara" },
      { kind: "softbox", x: 0, y: 3, lv: 3, label: "un foco" },
      { kind: "softbox", x: 4, y: 0, lv: 5, label: "otro foco" },
      { kind: "monitors", x: 5, y: 0, lv: 10, label: "los monitores" },
      { kind: "plant", x: 0, y: 4, lv: 16, label: "una planta" },
    ],
    crew: { main: { x: 4, y: 2, dir: "se", pose: "sit" }, side: { x: 3, y: 4, dir: "nw", pose: "work" } },
    walls: [
      { side: "right", along: 0.2, kind: "greenscreen", lv: 1 },
      { side: "right", along: 4, kind: "sign", lv: 1, tint: "#e94f4f", text: "REC" },
    ],
  },
  {
    id: "fashion", name: "Moda", x: 0, y: 5, w: 6, d: 6, floor: "wood",
    work: { x: 2, y: 2, dir: "se", pose: "work" },
    furni: [
      { kind: "rack", x: 0, y: 1, d: 2, lv: 1, label: "el burro" },
      { kind: "cuttable", x: 3, y: 2, d: 2, lv: 1, label: "la mesa de corte" },
      { kind: "mannequin", x: 4, y: 0, lv: 2, label: "el maniquí" },
      { kind: "sewing", x: 1, y: 4, w: 2, lv: 5, label: "la máquina de coser" },
      { kind: "chair", x: 1, y: 3, lv: 5, label: "la silla", tint: "#c9a227" },
      { kind: "tees", x: 5, y: 5, lv: 12, label: "las camisetas dobladas" },
      { kind: "plant", x: 5, y: 0, lv: 16, label: "una planta" },
      { kind: "display", x: 3, y: 5, w: 2, lv: 20, label: "el escaparate" },
    ],
    crew: { main: { x: 2, y: 2, dir: "se", pose: "work" }, side: { x: 1, y: 3, dir: "sw", pose: "sit" } },
    walls: [
      { side: "left", along: 0.4, kind: "mirror", lv: 1 },
      { side: "left", along: 2.4, kind: "teeposter", lv: 1, tint: "#1f1f22" },
      { side: "left", along: 4.2, kind: "teeposter", lv: 3, tint: "#efe8d8" },
    ],
  },
  {
    id: "music", name: "Música", x: 6, y: 5, w: 6, d: 6, floor: "carpet",
    work: { x: 2, y: 2, dir: "se", pose: "sit" },
    furni: [
      { kind: "rug", x: 1, y: 1, w: 3, d: 3, lv: 1, label: "la alfombra", tint: "#2b2140" },
      { kind: "chair", x: 2, y: 2, lv: 1, label: "la silla roja", tint: "#e23b3b" },
      { kind: "console", x: 3, y: 2, d: 2, lv: 1, label: "la mesa" },
      { kind: "lamp", x: 3, y: 1, lv: 2, label: "la lámpara" },
      { kind: "mic", x: 1, y: 3, lv: 3, label: "el micro" },
      { kind: "speaker", x: 3, y: 4, lv: 4, label: "los monitores" },
      { kind: "onair", x: 4, y: 0, lv: 4, label: "el ON AIR" },
      { kind: "keys", x: 2, y: 5, w: 2, lv: 8, label: "el sinte" },
      { kind: "crate", x: 0, y: 5, lv: 12, label: "la caja de vinilos" },
      { kind: "plant", x: 5, y: 5, lv: 16, label: "una planta" },
      { kind: "goldstand", x: 0, y: 0, lv: 20, label: "el disco de oro" },
      { kind: "platinum", x: 1, y: 0, lv: 41, label: "el disco de platino" },
      { kind: "chair", x: 4, y: 3, lv: 60, label: "la silla de Chicharro", tint: "#3a6ea5" },
      { kind: "console", x: 5, y: 3, d: 2, lv: 60, label: "la segunda mesa" },
    ],
    crew: { main: { x: 2, y: 2, dir: "se", pose: "sit" }, side: { x: 4, y: 3, dir: "se", pose: "sit" } },
  },
  {
    id: "print", name: "Los Primos", x: 12, y: 5, w: 6, d: 6, floor: "workshop",
    work: { x: 2, y: 1, dir: "se", pose: "work" },
    furni: [
      { kind: "printer", x: 3, y: 1, d: 2, lv: 1, label: "la impresora" },
      { kind: "spools", x: 5, y: 0, lv: 2, label: "las bobinas" },
      { kind: "printer", x: 3, y: 4, d: 2, lv: 3, label: "la segunda impresora", tint: "#e94f6b" },
      { kind: "counter", x: 0, y: 5, w: 2, lv: 5, label: "el mostrador de Los Primos" },
      { kind: "boxes", x: 5, y: 5, lv: 10, label: "el stock" },
      { kind: "trophies", x: 0, y: 0, lv: 20, label: "los trofeos al casi" },
      { kind: "plant", x: 5, y: 3, lv: 16, label: "una planta" },
    ],
    crew: { main: { x: 2, y: 1, dir: "se", pose: "work" }, side: { x: 2, y: 4, dir: "se", pose: "work" } },
  },
  {
    id: "seguridad", name: "Seguridad", x: 0, y: 11, w: 6, d: 5, floor: "tiles",
    work: { x: 2, y: 1, dir: "se", pose: "sit" },
    furni: [
      { kind: "chair", x: 2, y: 1, lv: 1, label: "la silla", tint: "#2a2a2e" },
      { kind: "secdesk", x: 3, y: 1, d: 2, lv: 1, label: "las cámaras" },
      { kind: "lockers", x: 5, y: 0, lv: 2, label: "las taquillas" },
      { kind: "gearrack", x: 5, y: 3, lv: 3, label: "el armario del equipo" },
      { kind: "plant", x: 0, y: 0, lv: 4, label: "una planta" },
    ],
    hosts: [{ name: "Mono", spot: { x: 1, y: 3, dir: "se", pose: "stand" } }],
    walls: [
      { side: "left", along: 2, kind: "door", lv: 0 },
      { side: "left", along: 0.4, kind: "cctv", lv: 1 },
      { side: "left", along: 3.6, kind: "sign", lv: 1, tint: "#d9ff6b", text: "STAFF" },
    ],
  },
  {
    id: "envios", name: "Envíos", x: 6, y: 11, w: 6, d: 5, floor: "concrete",
    work: { x: 2, y: 1, dir: "se", pose: "work" },
    crew: { main: { x: 4, y: 3, dir: "nw", pose: "work" } },
    furni: [
      { kind: "shelf", x: 0, y: 0, w: 2, lv: 1, label: "el estante" },
      { kind: "packtable", x: 3, y: 1, d: 2, lv: 1, label: "la mesa de empaquetar" },
      { kind: "boxes", x: 5, y: 0, lv: 1, label: "las cajas" },
      { kind: "cart", x: 5, y: 4, lv: 10, label: "la carretilla" },
      { kind: "pallet", x: 0, y: 4, w: 2, lv: 20, label: "el palé" },
    ],
  },
  {
    id: "cocina", name: "Cocina", x: 12, y: 11, w: 6, d: 5, floor: "checker",
    work: { x: 2, y: 1, dir: "se", pose: "work" },
    furni: [
      { kind: "kitchen", x: 3, y: 1, d: 2, lv: 1, label: "la encimera" },
      { kind: "fridge", x: 5, y: 0, lv: 3, label: "la nevera" },
      { kind: "table", x: 1, y: 3, w: 2, lv: 4, label: "la mesa" },
      { kind: "stool", x: 1, y: 4, lv: 4, label: "un taburete" },
      { kind: "stool", x: 2, y: 4, lv: 4, label: "otro taburete" },
      { kind: "coffee", x: 5, y: 2, lv: 6, label: "la cafetera" },
      { kind: "plant", x: 5, y: 4, lv: 8, label: "una planta" },
    ],
    hosts: [{ name: "Sol", spot: { x: 4, y: 3, dir: "sw", pose: "stand" } }],
  },
]

export const DOOR_TILE = { x: 0, y: 13 }
export const SPAWN_TILE = { x: 8, y: 13 }

/** Muebles en los que uno se sienta: se puede pisar su baldosa. */
const SEATS = new Set<FurniKind>(["chair", "sofa", "stool"])
/** Planos: no bloquean. */
const FLAT = new Set<FurniKind>(["rug", "greenfloor", "dancefloor", "discoball"])

export function zoneById(id: string) {
  return ZONES.find((zone) => zone.id === id)
}

export function zoneAt(x: number, y: number): ZoneDef | null {
  const tx = Math.floor(x)
  const ty = Math.floor(y)
  return ZONES.find((z) => tx >= z.x && tx < z.x + z.w && ty >= z.y && ty < z.y + z.d) ?? null
}

/** Hay asiento (silla, sofá, taburete) en esta baldosa del mapa. */
export function seatAt(x: number, y: number): boolean {
  const zone = zoneAt(x, y)
  if (!zone) return false
  const tx = Math.floor(x) - zone.x
  const ty = Math.floor(y) - zone.y
  return zone.furni.some((f) => SEATS.has(f.kind) && tx >= f.x && tx < f.x + (f.w ?? 1) && ty >= f.y && ty < f.y + (f.d ?? 1))
}

export function visibleFurni(zone: ZoneDef, level: number) {
  return zone.furni.filter((item) => level >= item.lv)
}

/** Lo siguiente que entra en el espacio al subir de nivel. */
export function nextFurni(zone: ZoneDef | undefined, level: number): FurniDef | null {
  if (!zone) return null
  return zone.furni.filter((item) => item.lv > level).sort((a, b) => a.lv - b.lv)[0] ?? null
}

export type Grid = { walk: Uint8Array; levelOf: (zoneId: string) => number }

/** 1 = se puede pisar. levels: nivel por espacio, 0 = cerrado. */
export function buildGrid(levels: Record<string, number>): Uint8Array {
  const walk = new Uint8Array(COLS * ROWS)
  for (const zone of ZONES) {
    const level = levels[zone.id] ?? 0
    if (level <= 0) continue
    for (let y = zone.y; y < zone.y + zone.d; y++) for (let x = zone.x; x < zone.x + zone.w; x++) walk[y * COLS + x] = 1
    for (const item of visibleFurni(zone, level)) {
      if (FLAT.has(item.kind)) continue
      const seat = SEATS.has(item.kind)
      for (let dy = 0; dy < (item.d ?? 1); dy++) {
        for (let dx = 0; dx < (item.w ?? 1); dx++) {
          const gx = zone.x + item.x + dx
          const gy = zone.y + item.y + dy
          if (seat && (item.kind !== "sofa" || true)) continue
          walk[gy * COLS + gx] = 0
        }
      }
    }
  }
  return walk
}

export function isWalk(walk: Uint8Array, x: number, y: number) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false
  return walk[y * COLS + x] === 1
}

/** A* en 8 direcciones sin cortar esquinas. Devuelve baldosas sin la de salida. */
export function findPath(walk: Uint8Array, from: { x: number; y: number }, to: { x: number; y: number }): Array<{ x: number; y: number }> {
  const sx = Math.round(from.x)
  const sy = Math.round(from.y)
  let gx = to.x
  let gy = to.y
  if (!isWalk(walk, gx, gy)) {
    // la baldosa libre más cercana al destino
    let best: { x: number; y: number } | null = null
    let bestD = Infinity
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!isWalk(walk, x, y)) continue
      const d = Math.hypot(x - gx, y - gy) + Math.hypot(x - sx, y - sy) * 0.01
      if (d < bestD) {
        bestD = d
        best = { x, y }
      }
    }
    if (!best) return []
    gx = best.x
    gy = best.y
  }
  if (sx === gx && sy === gy) return []
  const key = (x: number, y: number) => y * COLS + x
  const open: number[] = [key(sx, sy)]
  const g = new Map<number, number>([[key(sx, sy), 0]])
  const came = new Map<number, number>()
  const f = new Map<number, number>([[key(sx, sy), Math.hypot(gx - sx, gy - sy)]])
  const closed = new Set<number>()
  let guard = 0
  while (open.length && guard++ < 4000) {
    let bi = 0
    for (let i = 1; i < open.length; i++) if ((f.get(open[i]!) ?? Infinity) < (f.get(open[bi]!) ?? Infinity)) bi = i
    const cur = open.splice(bi, 1)[0]!
    const cx = cur % COLS
    const cy = Math.floor(cur / COLS)
    if (cx === gx && cy === gy) {
      const path: Array<{ x: number; y: number }> = []
      let k: number | undefined = cur
      while (k !== undefined && k !== key(sx, sy)) {
        path.unshift({ x: k % COLS, y: Math.floor(k / COLS) })
        k = came.get(k)
      }
      return path
    }
    closed.add(cur)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue
      const nx = cx + dx
      const ny = cy + dy
      if (!isWalk(walk, nx, ny)) continue
      if (dx && dy && (!isWalk(walk, cx + dx, cy) || !isWalk(walk, cx, cy + dy))) continue
      const nk = key(nx, ny)
      if (closed.has(nk)) continue
      const cost = (g.get(cur) ?? 0) + (dx && dy ? 1.414 : 1)
      if (cost < (g.get(nk) ?? Infinity)) {
        came.set(nk, cur)
        g.set(nk, cost)
        f.set(nk, cost + Math.hypot(gx - nx, gy - ny))
        if (!open.includes(nk)) open.push(nk)
      }
    }
  }
  return []
}

export function workTile(zoneId: string) {
  const zone = zoneById(zoneId)
  if (!zone) return null
  return { x: zone.x + zone.work.x, y: zone.y + zone.work.y, dir: zone.work.dir, pose: zone.work.pose }
}

export function dirFromDelta(dx: number, dy: number, fallback: Dir): Dir {
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) return fallback
  // pantalla: +x va abajo a la derecha, +y abajo a la izquierda
  const sx = dx - dy
  const sy = dx + dy
  if (sy >= 0) return sx >= 0 ? "se" : "sw"
  return sx >= 0 ? "ne" : "nw"
}

/** Tramo de tabique entre dos espacios con su hueco de paso de 2 baldosas. */
export type Partition = { x: number; y: number; w: number; d: number; gap: number }

const FLAT_FURNI = new Set<FurniKind>(["rug", "greenfloor", "dancefloor", "discoball"])

/**
 * Tabiques bajos entre espacios. El hueco de paso va lo más cerca posible del
 * centro de cada tramo, en baldosas sin muebles a ninguno de los dos lados.
 */
export function partitions(): Partition[] {
  const busy = new Set<string>()
  for (const z of ZONES) for (const f of z.furni) {
    if (FLAT_FURNI.has(f.kind)) continue
    for (let i = 0; i < (f.w ?? 1); i++) for (let j = 0; j < (f.d ?? 1); j++) busy.add(`${z.x + f.x + i}:${z.y + f.y + j}`)
  }
  const out: Partition[] = []
  for (const z of ZONES) {
    const segs: Array<[number, number, number, number]> = []
    if (z.x + z.w < COLS) segs.push([z.x + z.w, z.y, 0, z.d])
    if (z.y + z.d < ROWS) segs.push([z.x, z.y + z.d, z.w, 0])
    for (const [x, y, w, d] of segs) {
      const len = w || d
      const free = (k: number) => [k, k + 1].every((t) => {
        const a = w ? `${x + t}:${y - 1}` : `${x - 1}:${y + t}`
        const b = w ? `${x + t}:${y}` : `${x}:${y + t}`
        return !busy.has(a) && !busy.has(b)
      })
      const mid = Math.floor(len / 2) - 1
      const order = Array.from({ length: len - 1 }, (_, i) => i).sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid))
      out.push({ x, y, w, d, gap: order.find(free) ?? mid })
    }
  }
  return out
}
