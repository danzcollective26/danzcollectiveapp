/**
 * Decoración: rincones libres de cada espacio donde poner muebles de adorno.
 * Es solo estética, se compra con Loops del juego y se queda aunque salgas de gira.
 */
import { buildGrid, COLS, ROWS, SPAWN_TILE, ZONES, type FurniKind } from "./layout.ts"

export type DecoItem = { id: string; kind: FurniKind; name: string; cost: number; tint?: string; extra?: number; merch?: boolean }

export const DECO_ITEMS: DecoItem[] = ([
  { id: "plant", kind: "plant", name: "Planta", cost: 300 },
  { id: "lamp-pink", kind: "lamp", name: "Lámpara rosa", cost: 800, tint: "#ff7ab8" },
  { id: "lamp-lime", kind: "lamp", name: "Lámpara lima", cost: 800, tint: "#d9ff6b" },
  { id: "bowl", kind: "dogbowl", name: "Cuenco y hueso", cost: 500 },
  { id: "pouf", kind: "pouf", name: "Puf lima", cost: 1_200, tint: "#d9ff6b" },
  { id: "crate", kind: "crate", name: "Caja de vinilos", cost: 1_500 },
  { id: "pizza", kind: "pizza", name: "Cajas de pizza", cost: 2_000 },
  { id: "dogbed", kind: "dogbed", name: "Cama de Taro y Bhanba", cost: 2_500 },
  { id: "speaker", kind: "speaker", name: "Altavoz", cost: 3_000 },
  { id: "palm", kind: "palm", name: "Palmera", cost: 5_000 },
  { id: "turntable", kind: "turntable", name: "Tocadiscos", cost: 8_000 },
  { id: "synth", kind: "synth", name: "Sintetizador", cost: 12_000 },
  { id: "gold", kind: "goldstand", name: "Disco de oro", cost: 20_000 },
  { id: "tee-tc", kind: "mannequin", name: "Tracks & Cocktails Tee", cost: 40_000, extra: 1, merch: true },
  { id: "neon", kind: "neon", name: "Neón flor DANZ", cost: 30_000 },
  { id: "trophies", kind: "trophies", name: "Vitrina de trofeos", cost: 60_000 },
  { id: "tee-ch", kind: "mannequin", name: "Club House Tee", cost: 90_000, extra: 2, merch: true },
  { id: "arcade", kind: "arcade", name: "Máquina arcade", cost: 75_000 },
  { id: "yepo-bag", kind: "merchbag", name: "Yepo Bag", cost: 120_000, merch: true },
  { id: "platinum", kind: "platinum", name: "Disco de platino", cost: 150_000 },
  { id: "jukebox", kind: "jukebox", name: "Jukebox", cost: 200_000 },
  { id: "tee-dc", kind: "mannequin", name: "Disco Culture Tee", cost: 250_000, extra: 3, merch: true },
  { id: "yepo-short", kind: "merchshort", name: "Yepo Swim Short", cost: 320_000, merch: true },
  { id: "mannequin", kind: "mannequin", name: "Maniquí", cost: 400_000 },
] satisfies DecoItem[]).sort((a, b) => a.cost - b.cost)

export type DecoSpot = { id: string; zoneId: string; x: number; y: number }

const PER_ZONE = 2

function reachable(walk: Uint8Array): number {
  const seen = new Uint8Array(COLS * ROWS)
  const queue = [SPAWN_TILE.y * COLS + SPAWN_TILE.x]
  seen[queue[0]!] = 1
  let count = 0
  while (queue.length) {
    const k = queue.pop()!
    count++
    const x = k % COLS
    const y = Math.floor(k / COLS)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
      const nk = ny * COLS + nx
      if (seen[nk] || !walk[nk]) continue
      seen[nk] = 1
      queue.push(nk)
    }
  }
  return count
}

let cached: DecoSpot[] | null = null

/**
 * Rincones de adorno: baldosas libres pegadas a la pared del fondo que no son de nadie
 * (ni puesto, ni equipo, ni visitas) y que, tapadas, no dejan ninguna baldosa sin camino.
 */
export function decoSpots(): DecoSpot[] {
  if (cached) return cached
  const full: Record<string, number> = {}
  for (const zone of ZONES) full[zone.id] = 999
  const walk = buildGrid(full)
  let base = reachable(walk)
  const out: DecoSpot[] = []
  for (const zone of ZONES) {
    const reserved = new Set<string>()
    const keep = (x: number, y: number) => {
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) reserved.add(`${zone.x + x + dx},${zone.y + y + dy}`)
    }
    keep(zone.work.x, zone.work.y)
    if (zone.crew?.main) keep(zone.crew.main.x, zone.crew.main.y)
    if (zone.crew?.side) keep(zone.crew.side.x, zone.crew.side.y)
    for (const host of zone.hosts ?? []) keep(host.spot.x, host.spot.y)
    const candidates: Array<{ x: number; y: number }> = []
    for (let y = 0; y < zone.d; y++) for (let x = 0; x < zone.w; x++) {
      const gx = zone.x + x
      const gy = zone.y + y
      if (!walk[gy * COLS + gx] || reserved.has(`${gx},${gy}`)) continue
      if (x !== 0 && y !== 0) continue
      candidates.push({ x: gx, y: gy })
    }
    candidates.sort((a, b) => (a.x - zone.x + a.y - zone.y) - (b.x - zone.x + b.y - zone.y) || a.x - b.x)
    let placed = 0
    for (const c of candidates) {
      if (placed >= PER_ZONE) break
      const k = c.y * COLS + c.x
      walk[k] = 0
      const now = reachable(walk)
      if (now === base - 1) {
        base = now
        out.push({ id: `${zone.id}:${placed}`, zoneId: zone.id, x: c.x, y: c.y })
        placed++
      } else {
        walk[k] = 1
      }
    }
  }
  cached = out
  return out
}

export function decoItem(id: string | undefined): DecoItem | null {
  return DECO_ITEMS.find((item) => item.id === id) ?? null
}

/** Quita de la cuadrícula las baldosas con adorno puesto. */
export function blockDeco(walk: Uint8Array, placed: Record<string, string>) {
  for (const spot of decoSpots()) if (decoItem(placed[spot.id])) walk[spot.y * COLS + spot.x] = 0
}
