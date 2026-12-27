/**
 * El hotel por salas. Cada sala es un rectángulo del mismo plano, pero solo se ve, se pisa y se oye la sala
 * en la que estás. Aquí se dice qué salas hay, en qué planta están y por dónde se pasa de una a otra.
 */
import type { WallDeco } from "../idle/studio/layout.ts"
import type { Kind } from "./partida.ts"
import { inside, type Rect, type XY } from "./plano.ts"

export type RoomId = "vestibulo" | "cafeteria" | "tienda" | "estadio" | "club" | "gimnasio" | "gallinero" | "recreativos" | "cine" | "azotea" | "feria" | "playa" | "circuito" | "casa"
type Neon = { text: string; side: "left" | "right"; along: number; z: number; size: number; tint: string }
export type RoomDef = {
  id: RoomId; name: string; floor: number | null; rect: Rect; hint: string; kinds: Kind[]; spawn: XY
  /** Pared derecha e izquierda; sin paredes, al aire libre. */
  walls: [string, string] | null; wallH: number; sky: [string, string]
  /** Posiciones contadas desde la esquina de la sala. */
  deco: WallDeco[]; neon: Neon[]; music: string
}
const win = (side: "left" | "right", ...at: number[]): WallDeco[] => at.map((along) => ({ side, along, kind: "window", lv: 1 }))
const NIGHT: [string, string] = ["#241640", "#0f0a1c"], DAY: [string, string] = ["#7cc8f0", "#3f8fc9"], DUSK: [string, string] = ["#f09a7a", "#6a3f8f"]

export const ROOMS: RoomDef[] = [
  { id: "azotea", name: "Azotea", floor: 3, rect: { x: 12, y: 16, w: 34, d: 20 }, hint: "Piscina, toboganes y el bar de Sol", kinds: ["tiburon"], spawn: { x: 14, y: 20 }, walls: null, wallH: 0, sky: DUSK, deco: [], neon: [], music: "music" },
  { id: "cine", name: "Cine", floor: 2, rect: { x: 0, y: 58, w: 16, d: 15 }, hint: "Coge palomitas y siéntate", kinds: [], spawn: { x: 1, y: 70 }, walls: ["#4a1730", "#3b1226"], wallH: 118, sky: ["#170a14", "#0a0509"], deco: [], neon: [], music: "" },
  { id: "recreativos", name: "Recreativos", floor: 2, rect: { x: 18, y: 0, w: 11, d: 16 }, hint: "Máquinas que funcionan y Colores", kinds: ["colores"], spawn: { x: 20, y: 6 }, walls: ["#3f3a8c", "#322d74"], wallH: 84, sky: NIGHT, deco: [{ side: "left", along: 10, kind: "poster", lv: 1, tint: "#e94f6b" }, { side: "left", along: 12.4, kind: "poster", lv: 1, tint: "#3b8fd1" }], neon: [{ text: "RECREATIVOS", side: "right", along: 1.6, z: 60, size: 0.17, tint: "#6ad7ff" }], music: "music" },
  { id: "gimnasio", name: "Gimnasio", floor: 1, rect: { x: 46, y: 0, w: 26, d: 15 }, hint: "La Bomba y Pintura", kinds: ["bomba", "pintura"], spawn: { x: 58, y: 1 }, walls: ["#2d6f8c", "#235a73"], wallH: 84, sky: NIGHT, deco: [...win("right", 9.2, 22.6), { side: "left", along: 9, kind: "poster", lv: 1, tint: "#36b37e" }], neon: [{ text: "PINTURA", side: "right", along: 3, z: 46, size: 0.2, tint: "#d9ff6b" }, { text: "LA BOMBA", side: "right", along: 15, z: 50, size: 0.2, tint: "#ff8a3c" }], music: "music" },
  { id: "gallinero", name: "El Gallinero", floor: 1, rect: { x: 0, y: 16, w: 12, d: 20 }, hint: "El Pato: que no te vea", kinds: ["pato"], spawn: { x: 2, y: 17 }, walls: ["#4f8f6a", "#3f7757"], wallH: 84, sky: NIGHT, deco: win("left", 1.6, 14, 16.4), neon: [{ text: "EL PATO", side: "left", along: 5.6, z: 32, size: 0.24, tint: "#ffd23f" }], music: "music" },
  { id: "vestibulo", name: "Vestíbulo", floor: 0, rect: { x: 20, y: 58, w: 18, d: 14 }, hint: "Recepción, ascensor y trabajos", kinds: [], spawn: { x: 25, y: 68 }, walls: ["#b0683f", "#93532f"], wallH: 96, sky: NIGHT, deco: [{ side: "left", along: 5.6, kind: "poster", lv: 1, tint: "#e94f6b" }, { side: "left", along: 10.6, kind: "flower", lv: 1 }, { side: "right", along: 4.4, kind: "golddisc", lv: 1 }], neon: [{ text: "HOTEL DANZ", side: "right", along: 5.1, z: 62, size: 0.14, tint: "#d9ff6b" }], music: "manager" },
  { id: "cafeteria", name: "Cafetería", floor: 0, rect: { x: 42, y: 58, w: 14, d: 12 }, hint: "Siéntate o ponte a trabajar", kinds: [], spawn: { x: 43, y: 62 }, walls: ["#d98f5c", "#bf7746"], wallH: 84, sky: NIGHT, deco: [...win("right", 8.6, 11), { side: "left", along: 6.4, kind: "poster", lv: 1, tint: "#36b37e" }, { side: "left", along: 9, kind: "flower", lv: 1 }], neon: [{ text: "CAFE", side: "right", along: 3, z: 56, size: 0.2, tint: "#fff2c2" }], music: "manager" },
  { id: "tienda", name: "Tienda de Alpi", floor: 0, rect: { x: 60, y: 58, w: 12, d: 11 }, hint: "Muebles para tu habitación", kinds: [], spawn: { x: 61, y: 63 }, walls: ["#8b4fc4", "#733da8"], wallH: 84, sky: NIGHT, deco: [...win("right", 9.4), { side: "left", along: 7.2, kind: "teeposter", lv: 1 }], neon: [{ text: "TIENDA", side: "right", along: 2.4, z: 52, size: 0.22, tint: "#ffd23f" }], music: "manager" },
  { id: "club", name: "El Club", floor: -1, rect: { x: 0, y: 0, w: 18, d: 16 }, hint: "Luitzmi pincha y Amanda invita", kinds: ["silla"], spawn: { x: 4, y: 14 }, walls: ["#6a4aa0", "#573b88"], wallH: 84, sky: NIGHT, deco: [{ side: "left", along: 6.6, kind: "golddisc", lv: 1 }, { side: "left", along: 8.4, kind: "poster", lv: 1, tint: "#e94f6b" }, { side: "left", along: 10, kind: "poster", lv: 1, tint: "#3b8fd1" }, { side: "left", along: 11.6, kind: "flower", lv: 1 }], neon: [{ text: "DANZ", side: "left", along: 2.3, z: 40, size: 0.18, tint: "#d9ff6b" }, { text: "BAR", side: "right", along: 13, z: 56, size: 0.14, tint: "#ff9acb" }], music: "music" },
  { id: "feria", name: "La Feria", floor: null, rect: { x: 0, y: 36, w: 47, d: 20 }, hint: "Noria, montaña rusa y laberinto", kinds: [], spawn: { x: 28, y: 39 }, walls: null, wallH: 0, sky: DUSK, deco: [], neon: [], music: "music" },
  { id: "playa", name: "La Playa", floor: null, rect: { x: 47, y: 36, w: 25, d: 20 }, hint: "Tirolina, cañón y hoguera", kinds: [], spawn: { x: 49, y: 42 }, walls: null, wallH: 0, sky: DAY, deco: [], neon: [], music: "music" },
  { id: "estadio", name: "El Estadio", floor: null, rect: { x: 29, y: 0, w: 17, d: 16 }, hint: "Partido de fútbol por equipos", kinds: ["futbol"], spawn: { x: 40, y: 4 }, walls: ["#3d7a4d", "#31663f"], wallH: 84, sky: NIGHT, deco: win("right", 15.2), neon: [], music: "music" },
  { id: "circuito", name: "El Circuito", floor: null, rect: { x: 46, y: 15, w: 26, d: 21 }, hint: "Karts, tres vueltas", kinds: ["karts"], spawn: { x: 50, y: 15 }, walls: null, wallH: 0, sky: DAY, deco: [], neon: [], music: "music" },
  { id: "casa", name: "Mi habitación", floor: 2, rect: { x: 4, y: 74, w: 14, d: 14 }, hint: "Tuya: ponla como quieras", kinds: [], spawn: { x: 5, y: 77 }, walls: ["#6a4aa0", "#573b88"], wallH: 84, sky: NIGHT, deco: [], neon: [], music: "manager" },
]
export const roomDef = (id: RoomId) => ROOMS.find((r) => r.id === id)!
export const roomAt = (x: number, y: number) => ROOMS.find((r) => inside(r.rect, x, y))
export const PUBLIC_ROOMS = ROOMS.filter((r) => r.id !== "casa")
export const roomOfKind = (k: Kind) => ROOMS.find((r) => r.kinds.includes(k))!
export const floorName = (f: number | null) => (f === null ? "Exterior" : f === 0 ? "Planta baja" : f < 0 ? "Sótano" : `Planta ${f}`)

// ---------- por dónde se pasa ----------
export type Way = "puerta" | "ascensor" | "barra" | "tubo" | "trampilla" | "senal"
/** wall: hueco pintado en la pared. item: baldosa del objeto que se toca. Sin `out`, solo se llega. */
export type Portal = XY & { room: RoomId; way: Way; name: string; out?: { room: RoomId; x: number; y: number; land: Way | "agua" }; wall?: { side: "left" | "right"; along: number }; item?: XY }
type End = XY & { room: RoomId; wall?: Portal["wall"]; item?: XY }
/** Ida y vuelta por el mismo sitio. */
const pair = (way: "puerta" | "senal", a: End, b: End): Portal[] => [[a, b], [b, a]].map(([from, to]) => ({ ...from!, way: from!.wall ? "puerta" : way, name: to!.room === "vestibulo" && !from!.wall ? "Hotel" : roomDef(to!.room).name, out: { room: to!.room, x: to!.x, y: to!.y, land: way } }))
const left = (room: RoomId, y: number): End => { const r = roomDef(room).rect; return { room, x: r.x, y: r.y + y, wall: { side: "left", along: y } } }
const right = (room: RoomId, x: number): End => { const r = roomDef(room).rect; return { room, x: r.x + x, y: r.y, wall: { side: "right", along: x } } }
const lift = (e: End): Portal => ({ ...e, way: "ascensor", name: "Ascensor" })
export const PORTALS: Portal[] = [
  ...pair("puerta", left("vestibulo", 3), left("cafeteria", 3)),
  ...pair("puerta", left("vestibulo", 8), left("tienda", 4)),
  ...pair("puerta", right("vestibulo", 16), left("club", 14)),
  ...pair("puerta", right("vestibulo", 2), { room: "feria", x: 28, y: 37, item: { x: 28, y: 36 } }),
  ...pair("puerta", left("recreativos", 6), left("cine", 12)),
  ...pair("puerta", left("gimnasio", 5), right("gallinero", 2)),
  ...pair("puerta", right("estadio", 14), { room: "feria", x: 36, y: 37, item: { x: 36, y: 36 } }),
  ...pair("puerta", left("estadio", 14), { room: "circuito", x: 49, y: 15, item: { x: 48, y: 15 } }),
  ...pair("senal", { room: "feria", x: 46, y: 51, item: { x: 46, y: 52 } }, { room: "playa", x: 47, y: 42, item: { x: 47, y: 41 } }),
  ...pair("senal", { room: "feria", x: 46, y: 38, item: { x: 46, y: 37 } }, { room: "circuito", x: 47, y: 35, item: { x: 46, y: 35 } }),
  lift(right("vestibulo", 12)), lift(left("recreativos", 2)), lift(right("gimnasio", 12)), lift({ room: "azotea", x: 13, y: 18, item: { x: 13, y: 17 } }), lift(left("casa", 3)),
  { room: "recreativos", x: 27, y: 6, item: { x: 28, y: 6 }, way: "barra", name: "Barra al Gimnasio", out: { room: "gimnasio", x: 58, y: 2, land: "barra" } },
  { room: "gimnasio", x: 58, y: 13, item: { x: 59, y: 13 }, way: "barra", name: "Barra al Vestíbulo", out: { room: "vestibulo", x: 34, y: 67, land: "barra" } },
  { room: "azotea", x: 45, y: 30, item: { x: 45, y: 29 }, way: "tubo", name: "Tubo a la Playa", out: { room: "playa", x: 53, y: 49, land: "agua" } },
  { room: "cine", x: 14, y: 70, item: { x: 14, y: 71 }, way: "tubo", name: "Tubo a la Cafetería", out: { room: "cafeteria", x: 53, y: 60, land: "tubo" } },
  { room: "gallinero", x: 11, y: 31, item: { x: 11, y: 32 }, way: "trampilla", name: "Trampilla al Club", out: { room: "club", x: 7, y: 14, land: "trampilla" } },
]
/** Plantas a las que llega el ascensor. */
export const LIFT_STOPS = PORTALS.filter((p) => p.way === "ascensor")
export const liftIn = (room: RoomId) => LIFT_STOPS.find((p) => p.room === room)
export const placesIn = (room: RoomId, list: XY[]) => list.filter((q) => inside(roomDef(room).rect, q.x, q.y))

/** Camino más corto entre dos salas andando, sin mapa: lo usa el trabajo de botones para medir el encargo. */
export function hops(from: RoomId, to: RoomId): number {
  const seen = new Map<RoomId, number>([[from, 0]]), queue = [from]
  while (queue.length) {
    const r = queue.shift()!, n = seen.get(r)!
    if (r === to) return n
    const next = PORTALS.filter((p) => p.room === r).flatMap((p) => (p.out ? [p.out.room] : LIFT_STOPS.map((l) => l.room)))
    for (const q of next) if (!seen.has(q)) { seen.set(q, n + 1); queue.push(q) }
  }
  return Infinity
}
