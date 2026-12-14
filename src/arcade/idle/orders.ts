import { IDLE_CONFIG, stationById, type IdleConfig } from "./idle-config.ts"
<<<<<<< HEAD
import { PRODUCERS, productName, productTier, productValue, type Good } from "./products.ts"
=======
import { productName, type Good } from "./products.ts"
>>>>>>> origin/feature/arcade-arte-movimiento

export type StudioOrder = {
  id: string
  title: string
  stationId: string
  /** Lo que hace ahora ese puesto (vale cualquier pieza del puesto). */
  product: string
  count: number
  reward: number
}

type StoryOrder = { id: string; title: string; stationId: string; count: number; reward: number }

/** Encargos de historia, en orden. Sus id se avisan a la app; no cambiarlos. */
export const STUDIO_ORDERS: StoryOrder[] = [
  { id: "maqueta", title: "Maqueta para el sello", stationId: "music", count: 4, reward: 12 },
  { id: "club", title: "Club House para el escaparate", stationId: "fashion", count: 4, reward: 20 },
  { id: "clip", title: "Clip para el viernes", stationId: "video", count: 4, reward: 24 },
  { id: "mechero", title: "Mecheros para la puerta", stationId: "print", count: 4, reward: 24 },
  { id: "single", title: "Single del sello", stationId: "sello", count: 4, reward: 32 },
]

<<<<<<< HEAD
/** Encargos que se repiten cuando ya no quedan de historia. */
const ROUND_TITLES: Record<string, string> = {
  music: "Sesión para una fiesta",
  fashion: "Pedido para la tienda",
  video: "Vídeo para redes",
  print: "Merch para un bolo",
  sello: "Lanzamiento del mes",
}
=======
type StationSlice = Record<string, { unlocked?: boolean; level?: number } | undefined>
>>>>>>> origin/feature/arcade-arte-movimiento

type StationSlice = Record<string, { unlocked?: boolean; level?: number } | undefined>

function pieceValue(stations: StationSlice, stationId: string): { name: string; value: number } {
  const level = Math.max(1, stations[stationId]?.level ?? 1)
  return { name: productName(stationId, level), value: productValue(productTier(level)) }
}

/** El encargo que toca ahora: primero los de historia, luego rondas que se repiten. */
export function currentOrder(stations: StationSlice, done: string[] | undefined, round = 0, config: IdleConfig = IDLE_CONFIG): StudioOrder | null {
  const closed = new Set(done ?? [])
<<<<<<< HEAD
  const story = STUDIO_ORDERS.find((order) => !closed.has(order.id) && stationById(config, order.stationId) && stations[order.stationId]?.unlocked)
  if (story) {
    const piece = pieceValue(stations, story.stationId)
    return { ...story, product: piece.name, reward: Math.max(story.reward, story.count * piece.value * 3) }
  }
  const open = [...PRODUCERS].filter((id) => stations[id]?.unlocked)
  // las rondas empiezan cuando Moda ya está abierta y no queda historia a la vista
  if (open.length < 2) return null
  const stationId = open[round % open.length]!
  const piece = pieceValue(stations, stationId)
  const count = 4 + 2 * Math.min(3, Math.floor(round / open.length))
  return { id: `ronda-${round}`, title: ROUND_TITLES[stationId] ?? "Encargo", stationId, product: piece.name, count, reward: count * piece.value * 3 }
}

/**
 * Suma lo enviado al encargo en curso. Las piezas cuentan aunque vayan en cajas distintas.
 * Devuelve el encargo cumplido (si lo hay) y el progreso que queda.
 */
export function shipToOrder(
  stations: StationSlice,
  done: string[] | undefined,
  round: number,
  have: number,
  shipped: Good[],
): { have: number; filled: StudioOrder | null } {
  const order = currentOrder(stations, done, round)
  if (!order) return { have: 0, filled: null }
  const next = have + shipped.filter((good) => good.stationId === order.stationId).length
  if (next < order.count) return { have: next, filled: null }
  return { have: 0, filled: order }
=======
  const order = STUDIO_ORDERS.find((order) => {
    if (closed.has(order.id)) return false
    const station = stationById(config, order.stationId)
    return Boolean(station && stations[order.stationId]?.unlocked)
  })
  if (!order) return null
  return { ...order, product: productName(order.stationId, stations[order.stationId]?.level ?? 1) }
}

export function orderBonus(stations: StationSlice, done: string[] | undefined, shipped: Good[]): { id: string; reward: number; title: string } | null {
  const order = currentOrder(stations, done)
  if (!order) return null
  // Every stocked piece from this workshop counts, including intermediate collections.
  const matching = shipped.filter(good => good.stationId === order.stationId).length
  if (matching < order.count) return null
  return { id: order.id, reward: order.reward, title: order.title }
>>>>>>> origin/feature/arcade-arte-movimiento
}
