/**
 * El hotel por salas. Cada sala es un rectángulo del mismo plano, pero solo se ve, se pisa y se oye la sala
 * en la que estás. Aquí se dice qué salas hay, en qué planta están y por dónde se pasa de una a otra.
 */
import { PAREDES } from "./decorado.ts"
import type { Colgado } from "./pared.ts"
import type { Kind } from "./partida.ts"
import { inside, type Rect, type XY } from "./plano.ts"

export type RoomId = "vestibulo" | "cafeteria" | "tienda" | "estadio" | "club" | "gimnasio" | "gallinero" | "recreativos" | "cine" | "azotea" | "feria" | "playa" | "circuito" | "casa" | "calle" | "discos" | "nave" | "bolera" | "mercadillo"
type Neon = { text: string; side: "left" | "right"; along: number; z: number; size: number; tint: string }
export type RoomDef = {
  id: RoomId; name: string; floor: number | null; rect: Rect; hint: string; kinds: Kind[]; spawn: XY
  /** Pared derecha e izquierda; sin paredes, al aire libre. */
  walls: [string, string] | null; wallH: number; sky: [string, string]
  /** Posiciones contadas desde la esquina de la sala. */
  deco: Colgado[]; neon: Neon[]; music: string
}
const NIGHT: [string, string] = ["#241640", "#0f0a1c"], DAY: [string, string] = ["#7cc8f0", "#3f8fc9"], DUSK: [string, string] = ["#f09a7a", "#6a3f8f"]

/** Lo que está fuera del hotel va aparte en el mapa. */
export const BARRIO = 9
const SALAS: Array<Omit<RoomDef, "deco">> = [
  { id: "azotea", name: "Azotea", floor: 3, rect: { x: 12, y: 16, w: 34, d: 20 }, hint: "Piscina, toboganes y el bar de Sol", kinds: ["tiburon"], spawn: { x: 14, y: 20 }, walls: null, wallH: 0, sky: DUSK, neon: [], music: "playa" },
  { id: "cine", name: "Cine", floor: 2, rect: { x: 0, y: 58, w: 16, d: 15 }, hint: "Coge palomitas y siéntate", kinds: [], spawn: { x: 5, y: 71 }, walls: ["#4a1730", "#3b1226"], wallH: 118, sky: ["#170a14", "#0a0509"], neon: [], music: "" },
  { id: "recreativos", name: "Recreativos", floor: 2, rect: { x: 18, y: 0, w: 11, d: 16 }, hint: "Máquinas que funcionan y Colores", kinds: ["colores"], spawn: { x: 20, y: 6 }, walls: ["#3f3a8c", "#322d74"], wallH: 84, sky: NIGHT, neon: [{ text: "RECREATIVOS", side: "right", along: 1.6, z: 60, size: 0.17, tint: "#6ad7ff" }], music: "video" },
  { id: "gimnasio", name: "Gimnasio", floor: 1, rect: { x: 46, y: 0, w: 26, d: 15 }, hint: "La Bomba y Pintura", kinds: ["bomba", "pintura"], spawn: { x: 58, y: 1 }, walls: ["#2d6f8c", "#235a73"], wallH: 84, sky: NIGHT, neon: [{ text: "PINTURA", side: "right", along: 3, z: 46, size: 0.2, tint: "#d9ff6b" }, { text: "LA BOMBA", side: "right", along: 15, z: 50, size: 0.2, tint: "#ff8a3c" }], music: "music" },
  { id: "gallinero", name: "El Gallinero", floor: 1, rect: { x: 0, y: 16, w: 12, d: 20 }, hint: "El Pato: que no te vea", kinds: ["pato"], spawn: { x: 2, y: 17 }, walls: ["#4f8f6a", "#3f7757"], wallH: 84, sky: NIGHT, neon: [{ text: "EL PATO", side: "left", along: 5.6, z: 32, size: 0.24, tint: "#ffd23f" }], music: "seguridad" },
  { id: "vestibulo", name: "Vestíbulo", floor: 0, rect: { x: 20, y: 58, w: 18, d: 14 }, hint: "Recepción, ascensor y trabajos", kinds: [], spawn: { x: 25, y: 68 }, walls: ["#b0683f", "#93532f"], wallH: 96, sky: NIGHT, neon: [{ text: "HOTEL DANZ", side: "right", along: 5.1, z: 67, size: 0.14, tint: "#d9ff6b" }], music: "manager" },
  { id: "cafeteria", name: "Cafetería", floor: 0, rect: { x: 42, y: 58, w: 14, d: 12 }, hint: "Siéntate o ponte a trabajar", kinds: [], spawn: { x: 43, y: 62 }, walls: ["#d98f5c", "#bf7746"], wallH: 84, sky: NIGHT, neon: [{ text: "CAFE", side: "right", along: 3, z: 56, size: 0.2, tint: "#fff2c2" }], music: "cocina" },
  { id: "tienda", name: "Tienda de Alpi", floor: 0, rect: { x: 60, y: 58, w: 12, d: 11 }, hint: "Muebles para tu habitación", kinds: [], spawn: { x: 61, y: 63 }, walls: ["#8b4fc4", "#733da8"], wallH: 84, sky: NIGHT, neon: [{ text: "TIENDA", side: "right", along: 2.4, z: 52, size: 0.22, tint: "#ffd23f" }], music: "fashion" },
  { id: "club", name: "El Club", floor: -1, rect: { x: 0, y: 0, w: 18, d: 16 }, hint: "Luitzmi pincha y Amanda invita", kinds: ["silla"], spawn: { x: 4, y: 14 }, walls: ["#6a4aa0", "#573b88"], wallH: 84, sky: NIGHT, neon: [{ text: "DANZ", side: "left", along: 2.3, z: 40, size: 0.18, tint: "#d9ff6b" }, { text: "BAR", side: "right", along: 13, z: 56, size: 0.14, tint: "#ff9acb" }], music: "club" },
  { id: "feria", name: "La Feria", floor: null, rect: { x: 0, y: 36, w: 47, d: 20 }, hint: "Noria, montaña rusa y laberinto", kinds: [], spawn: { x: 24, y: 41 }, walls: null, wallH: 0, sky: DUSK, neon: [], music: "feria" },
  { id: "playa", name: "La Playa", floor: null, rect: { x: 47, y: 36, w: 25, d: 20 }, hint: "Tirolina, cañón y hoguera", kinds: [], spawn: { x: 49, y: 42 }, walls: null, wallH: 0, sky: DAY, neon: [], music: "playa" },
  { id: "estadio", name: "El Estadio", floor: null, rect: { x: 29, y: 0, w: 17, d: 16 }, hint: "Partido de fútbol por equipos", kinds: ["futbol"], spawn: { x: 38, y: 6 }, walls: ["#3d7a4d", "#31663f"], wallH: 84, sky: NIGHT, neon: [], music: "carrera" },
  { id: "circuito", name: "El Circuito", floor: null, rect: { x: 46, y: 15, w: 26, d: 21 }, hint: "Karts, tres vueltas", kinds: ["karts"], spawn: { x: 50, y: 15 }, walls: null, wallH: 0, sky: DAY, neon: [], music: "carrera" },
  { id: "casa", name: "Mi habitación", floor: 2, rect: { x: 4, y: 74, w: 14, d: 14 }, hint: "Tuya: ponla como quieras", kinds: [], spawn: { x: 5, y: 77 }, walls: ["#6a4aa0", "#573b88"], wallH: 84, sky: NIGHT, neon: [], music: "manager" },
  { id: "calle", name: "La Calle", floor: BARRIO, rect: { x: 20, y: 74, w: 36, d: 14 }, hint: "Kiosco, metro y tiendas", kinds: [], spawn: { x: 30, y: 76 }, walls: null, wallH: 128, sky: NIGHT, neon: [], music: "calle" },
  { id: "discos", name: "Tienda de discos", floor: BARRIO, rect: { x: 58, y: 74, w: 13, d: 12 }, hint: "Escucha, rebusca o despacha", kinds: [], spawn: { x: 60, y: 82 }, walls: ["#2f6f6a", "#255a56"], wallH: 90, sky: NIGHT, neon: [{ text: "DISCOS", side: "right", along: 2.6, z: 58, size: 0.28, tint: "#ffd23f" }], music: "discos" },
  { id: "bolera", name: "La Bolera", floor: BARRIO, rect: { x: 22, y: 92, w: 22, d: 18 }, hint: "Ocho pistas: bolos con gente", kinds: ["bolos"], spawn: { x: 24, y: 107 }, walls: ["#2b4a8c", "#223c73"], wallH: 90, sky: NIGHT, neon: [{ text: "BOLOS", side: "right", along: 5.2, z: 60, size: 0.36, tint: "#ff7ab8" }], music: "discos" },
  { id: "nave", name: "La Nave", floor: BARRIO, rect: { x: 0, y: 92, w: 20, d: 17 }, hint: "Bafles, humo y mesa de luces", kinds: [], spawn: { x: 2, y: 104 }, walls: ["#5c5a66", "#4a4854"], wallH: 104, sky: NIGHT, neon: [{ text: "NAVE", side: "left", along: 3.4, z: 68, size: 0.34, tint: "#d9ff6b" }], music: "nave" },
  { id: "mercadillo", name: "El Mercadillo", floor: BARRIO, rect: { x: 46, y: 92, w: 25, d: 16 }, hint: "Gangas, trastos y un loro", kinds: [], spawn: { x: 49, y: 96 }, walls: null, wallH: 0, sky: DAY, neon: [], music: "mercado" },
]
export const ROOMS: RoomDef[] = SALAS.map((r) => ({ ...r, deco: PAREDES[r.id] ?? [] }))
export const roomDef = (id: RoomId) => ROOMS.find((r) => r.id === id)!
export const roomAt = (x: number, y: number) => ROOMS.find((r) => inside(r.rect, x, y))
export const PUBLIC_ROOMS = ROOMS.filter((r) => r.id !== "casa")
export const roomOfKind = (k: Kind) => ROOMS.find((r) => r.kinds.includes(k))!
export const floorName = (f: number | null) => (f === BARRIO ? "El barrio" : f === null ? "Exterior" : f === 0 ? "Planta baja" : f < 0 ? "Sótano" : `Planta ${f}`)

// ---------- por dónde se pasa ----------
export type Way = "puerta" | "ascensor" | "barra" | "tubo" | "trampilla" | "senal" | "metro"
/** wall: hueco pintado en la pared. item: baldosa del objeto que se toca. Sin `out`, solo se llega. */
export type Portal = XY & { room: RoomId; way: Way; name: string; out?: { room: RoomId; x: number; y: number; land: Way | "agua" }; wall?: { side: "left" | "right"; along: number }; item?: XY }
type End = XY & { room: RoomId; wall?: Portal["wall"]; item?: XY }
/** Ida y vuelta por el mismo sitio. */
const pair = (way: "puerta" | "senal", a: End, b: End): Portal[] => [[a, b], [b, a]].map(([from, to]) => ({ ...from!, way: from!.wall ? "puerta" : way, name: to!.room === "vestibulo" && (!from!.wall || from!.room === "calle") ? "Hotel" : roomDef(to!.room).name, out: { room: to!.room, x: to!.x, y: to!.y, land: way } }))
const left = (room: RoomId, y: number): End => { const r = roomDef(room).rect; return { room, x: r.x, y: r.y + y, wall: { side: "left", along: y } } }
const right = (room: RoomId, x: number): End => { const r = roomDef(room).rect; return { room, x: r.x + x, y: r.y, wall: { side: "right", along: x } } }
const lift = (e: End): Portal => ({ ...e, way: "ascensor", name: "Ascensor" })
const metro = (e: End): Portal => ({ ...e, way: "metro", name: "Metro" })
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
  // el barrio: a la calle por la puerta del hotel, y por ella o en metro a lo demás
  ...pair("puerta", left("vestibulo", 11), right("calle", 10)),
  ...pair("puerta", right("calle", 19), left("discos", 8)),
  ...pair("puerta", right("calle", 28), left("bolera", 15)),
  metro({ room: "calle", x: 50, y: 77, item: { x: 50, y: 76 } }), metro(right("discos", 10)), metro(right("bolera", 19)), metro(left("nave", 12)), metro({ room: "mercadillo", x: 47, y: 94, item: { x: 47, y: 93 } }),
]
/** Plantas a las que llega el ascensor. */
export const LIFT_STOPS = PORTALS.filter((p) => p.way === "ascensor")
/** Paradas del metro, en el orden de la línea. */
export const METRO_STOPS = PORTALS.filter((p) => p.way === "metro")
/** Los sitios a los que llega una conexión sin destino fijo: las demás de su clase. */
export const stopsOf = (way: Way) => PORTALS.filter((p) => p.way === way && !p.out)
export const liftIn = (room: RoomId) => LIFT_STOPS.find((p) => p.room === room)
export const placesIn = (room: RoomId, list: XY[]) => list.filter((q) => inside(roomDef(room).rect, q.x, q.y))

/** Camino más corto entre dos salas andando, sin mapa: lo usa el trabajo de botones para medir el encargo. */
export function hops(from: RoomId, to: RoomId): number {
  const seen = new Map<RoomId, number>([[from, 0]]), queue = [from]
  while (queue.length) {
    const r = queue.shift()!, n = seen.get(r)!
    if (r === to) return n
    const next = PORTALS.filter((p) => p.room === r).flatMap((p) => (p.out ? [p.out.room] : stopsOf(p.way).map((l) => l.room)))
    for (const q of next) if (!seen.has(q)) { seen.set(q, n + 1); queue.push(q) }
  }
  return Infinity
}
