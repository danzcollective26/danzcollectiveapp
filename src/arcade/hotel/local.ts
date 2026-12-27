/** IDLE STUDIO · EL LOCAL: where everything is and what it costs. One floor, two rows of rooms and an aisle. */
import type { CastId, FloorId } from '../edificio/floors.ts'

export type PlaceId = 'recepcion' | FloorId | 'tienda' | 'radio' | 'arcade' | 'sala'
export type Point = { x: number; z: number }
export type Place = {
  id: PlaceId; name: string; color: string
  /** Column: 1 is the left one, with its open side to the right; -1 is the mirror. Row 0 is by the door. */
  side: 1 | -1; row: number
  worker: string; cast: CastId
  /** What the person brings and what the room gains at levels 3, 6 and 10. */
  job: string; extras: readonly [string, string, string]
  /** Loops: opening it, what a client pays, first upgrade of the station and hiring. */
  open: number; price: number; cost: number; hire: number
}
export const ROW = 6, CENTER = 3.25, APRON = 1.35, AISLE = 0.9
export const PLACES: readonly Place[] = [
  { id: 'recepcion', name: 'Puerta', color: '#d9ff6b', side: 1, row: 0, worker: 'Mono', cast: 'mono', job: 'deja pasar a la cola', extras: ['Vallas y foco', 'Arco de luces', 'Taquilla de oro'], open: 0, price: 0, cost: 90, hire: 220 },
  { id: 'envios', name: 'Envíos', color: '#ffb347', side: -1, row: 0, worker: 'Baul', cast: 'baul', job: 'reparte cajas', extras: ['Cinta transportadora', 'Estanterías hasta el techo', 'Muelle de carga dorado'], open: 0, price: 0, cost: 70, hire: 900 },
  { id: 'musica', name: 'Música', color: '#a77bff', side: 1, row: 1, worker: 'Luitzmi', cast: 'luitzmi', job: 'graba con los clientes', extras: ['Cabina de voz', 'Monitores y sintes', 'Pared de discos de oro'], open: 0, price: 10, cost: 35, hire: 80 },
  { id: 'moda', name: 'Moda', color: '#ff6f9f', side: -1, row: 1, worker: 'Roncero', cast: 'roncero', job: 'viste a los clientes', extras: ['Mesa de corte', 'Maniquís y espejo', 'Escaparate con la colección'], open: 130, price: 22, cost: 120, hire: 300 },
  { id: 'video', name: 'Vídeo', color: '#4fd6ff', side: 1, row: 2, worker: 'Cosa', cast: 'cosa', job: 'rueda los clips', extras: ['Segunda cámara', 'Plató con ciclorama', 'Sala de montaje'], open: 800, price: 52, cost: 480, hire: 1300 },
  { id: 'primos', name: 'Los Primos', color: '#ff8a3c', side: -1, row: 2, worker: 'Mike', cast: 'mike', job: 'imprime inventos', extras: ['Otra impresora', 'Pared de filamentos', 'Granja de impresión'], open: 2800, price: 120, cost: 1900, hire: 5200 },
  { id: 'sello', name: 'Sello', color: '#ffd24a', side: 1, row: 3, worker: 'León', cast: 'leon', job: 'firma los discos', extras: ['El archivo', 'Sofá y tocadiscos', 'Pared de platino'], open: 8500, price: 280, cost: 7200, hire: 19000 },
  { id: 'azotea', name: 'Azotea', color: '#6fe0d0', side: -1, row: 3, worker: 'Amanda', cast: 'amanda', job: 'monta la fiesta', extras: ['Barra', 'Pista de luces', 'Pantalla gigante'], open: 26000, price: 640, cost: 27000, hire: 70000 },
  { id: 'tienda', name: 'Tienda', color: '#3fe08f', side: 1, row: 4, worker: 'Alpi', cast: 'alpi', job: 'vende de todo, y casi todo es nuestro', extras: ['Probador', 'Pared de camisetas', 'Escaparate giratorio'], open: 90000, price: 1500, cost: 90000, hire: 220000 },
  { id: 'radio', name: 'Radio', color: '#ff5b4a', side: -1, row: 4, worker: 'Chicharro', cast: 'chicharro', job: 'entrevista sin sonreír', extras: ['Segundo micro', 'Cabina con cristal', 'Antena en directo'], open: 300000, price: 3500, cost: 300000, hire: 750000 },
  { id: 'arcade', name: 'Recreativos', color: '#5c93ff', side: 1, row: 5, worker: 'Jokano', cast: 'jokano', job: 'cambia fichas y arregla mandos', extras: ['Pinball', 'Pista de baile', 'Fila de recreativas'], open: 1000000, price: 8200, cost: 1000000, hire: 2500000 },
  { id: 'sala', name: 'Sala', color: '#ff9ad5', side: -1, row: 5, worker: 'Tomy', cast: 'tomy', job: 'toca su música en directo', extras: ['Batería', 'Torres de sonido', 'Techo de focos'], open: 3500000, price: 19000, cost: 3400000, hire: 8500000 },
]
export const FIRST = 2, COUNT = PLACES.length, TOP_LEVEL = 10
export const stageAt = (level: number) => level >= 10 ? 3 : level >= 6 ? 2 : level >= 3 ? 1 : 0
export const slotsAt = (level: number) => level >= 7 ? 3 : level >= 3 ? 2 : 1

/** From room to building. Rooms on the right are a mirror, so `x` always grows towards the aisle. */
export const inside = (i: number, x: number, z: number): Point => ({ x: PLACES[i].side * (x - CENTER), z: z - PLACES[i].row * ROW })
export const SLOTS: readonly (readonly [number, number])[] = [[-1.15, -0.45], [0.2, -0.4], [-0.5, 0.45]]
export const padOf = (i: number) => i === 0 ? inside(0, 1.3, -0.55) : i === 1 ? inside(1, 0.9, 0.2) : inside(i, 1.35, 0.1)
/** Material of a station, right by the aisle, and the pile of money in front. */
export const stackOf = (i: number) => i === 1 ? inside(1, 0.15, -0.35) : inside(i, 2.05, -0.4)
export const cashOf = (i: number) => inside(i, 0.3, 0.95)
export const openPadOf = (i: number) => inside(i, 0.4, 0.55)
export const DOOR: Point = { x: 0, z: 4.6 }
export const queueLine: Point[] = [[-3.35, -0.55], [-3.35, 0.2], [-3.1, 0.9], [-2.4, 1.2], [-1.65, 1.35], [-0.9, 1.5]].map(([x, z]) => ({ x, z }))
export const queueSpot = (i: number) => queueLine[Math.min(i, queueLine.length - 1)]
export const QUEUE = queueLine.length

/** Where one can walk: aisle, the strip in front of each open room and the entrance. */
export function walkable(x: number, z: number, rows: number): boolean {
  if (z > 2.1) return Math.abs(x) < 1.1 && z < 3.2
  const deep = -z / ROW, row = Math.max(0, Math.ceil(deep - APRON / ROW))
  if (row >= rows) return false
  const local = z + row * ROW
  if (local > -0.75 && local < (row ? APRON : 2)) return Math.abs(x) < CENTER + 2.1
  return Math.abs(x) < AISLE - 0.15 && !(row === rows - 1 && local < -0.75)
}
