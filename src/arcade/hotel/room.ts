/** Las salas del hotel por dentro: muebles, gente de la casa y pintura. Mismo píxel que el Idle Studio. */
import { furniSprite } from "../idle/studio/furni.ts"
import type { FloorStyle, FurniKind } from "../idle/studio/layout.ts"
import type { Dir } from "../idle/studio/avatar.ts"
import { box, diamond, dot, fillPoly, hair, hashString, makeHD, px, RES, shade, wallPanel, type Ctx, type Pt } from "../idle/studio/pixel.ts"
import { tile } from "../idle/studio/room.ts"
import { PITCH } from "./balon.ts"
import { blocks, CELDA, largoDe } from "./letras.ts"
import { MARCADOR, paintAtletismo, paintGradas, VUELO } from "./estadio.ts"
import { esSuelo, granoDe, paintCalzada, paintFachadas, paintPistas, SUELOS, sueloDe, type Suelo } from "./calle.ts"
import { paintCircuit } from "./atracciones.ts"
import { COASTER, MAZE_WALLS, PRIZE } from "./parque.ts"
import { ARENA, CHAIR_TILES, PATO } from "./partida.ts"
import { at, C, sprite, type Sprite } from "./pincel.ts"
import { cosas, type Cosa } from "./cosas.ts"
import { EXTRAS, PAPEL, PAPEL_CASA } from "./decorado.ts"
import { empapelar, wallSprite, type Colgado } from "./pared.ts"
import { CATALOG, FLOORS, PAPERS, shapeOf, type Casa } from "./casa.ts"
import { muebles, type Mueble } from "./muebles.ts"
import { COLS, inside, ROWS, worldPt, type Rect, type XY } from "./plano.ts"
import { PORTALS, roomDef, type Portal, type RoomDef, type RoomId } from "./salas.ts"
import { RIDES, type Cell, type Ride } from "./toboganes.ts"

type OwnKind = "barra" | "botellero" | "grada" | "maquina" | "porteria" | "pato" | "cama" | "hamaca" | "sombrilla" | "flotador"
  | "muro" | "suelo" | "seto" | "canon" | "hoguera" | "tronco" | "cohetes" | "ruedas" | "arco" | "premio" | "poste" | "quiosco"
export type Item = { kind: FurniKind | OwnKind | Mueble | Cosa; x: number; y: number; w?: number; d?: number; tint?: string; seat?: Dir; flat?: boolean; solid?: boolean; /** Girado: el dibujo en espejo. */ flip?: boolean; /** No estorba al andar. */ open?: boolean }

export const DANCE: Rect = { x: 3, y: 2, w: 5, d: 5 }
export const POOL: Rect = { x: 15, y: 21, w: 22, d: 12 }
/** La playa del sur: el mar se sale por el borde. */
export const SEA: Rect = { x: 48, y: 46, w: 24, d: 10 }
export const CASTLE: Rect = { x: 30, y: 47, w: 6, d: 6 }
export const FIRE = { x: 55, y: 41 }
export const ROCKETS = { x: 58, y: 42 }
export const STAGE: Rect = { x: 31, y: 0, w: 10, d: 3 }
export const SCREEN = MARCADOR
export const TRAMPOLINES: Rect[] = [{ x: 39, y: 18, w: 2, d: 2 }, { x: 42, y: 18, w: 2, d: 2 }, CASTLE]
export const DUCK = { x: 5, y: 17 }
export const DOOR = { x: 0, y: 14 }
export const SPAWNS = [{ x: 2, y: 14 }, { x: 3, y: 14 }, { x: 4, y: 14 }, { x: 5, y: 14 }, { x: 3, y: 15 }, { x: 5, y: 15 }]
/** Las barras: quién sirve, dónde se toca, desde dónde se pide y qué dan. */
export const BARS: Array<{ who: string | null; area: Rect; front: XY[]; dir: Dir; menu: number[] }> = [
  { who: "casa:Amanda", area: { x: 11, y: 0, w: 6, d: 3 }, front: [{ x: 12, y: 3 }, { x: 14, y: 3 }, { x: 16, y: 3 }], dir: "ne", menu: [1, 2, 3, 4] },
  { who: "casa:Sol", area: { x: 40, y: 24, w: 5, d: 2 }, front: [{ x: 41, y: 26 }, { x: 42, y: 26 }, { x: 43, y: 26 }], dir: "ne", menu: [1, 3, 4] },
  { who: null, area: { x: 2, y: 71, w: 2, d: 1 }, front: [{ x: 2, y: 70 }, { x: 3, y: 70 }], dir: "sw", menu: [5] },
]
/** Los cuatro grifos de la cafetería: el orden es el de las cuatro bebidas. */
export const TAPS: XY[] = [0, 1, 2, 3].map((i) => ({ x: 46 + i, y: 60 }))
/** Donde se sienta la clientela de la cafetería. */
export const CLIENT_SEATS: XY[] = [{ x: 44, y: 63 }, { x: 47, y: 63 }, { x: 49, y: 63 }, { x: 52, y: 63 }, { x: 44, y: 67 }, { x: 47, y: 67 }, { x: 49, y: 67 }, { x: 52, y: 67 }]
/** Muebles que abren un panel al tocarlos. */
export const PANELS: Array<Rect & { what: "jobs" | "shop" | "desk"; from: XY }> = [
  { what: "jobs", x: 25, y: 58, w: 3, d: 1, from: { x: 26, y: 59 } },
  { what: "desk", x: 27, y: 61, w: 4, d: 1, from: { x: 28, y: 62 } },
  { what: "shop", x: 64, y: 60, w: 4, d: 1, from: { x: 65, y: 61 } },
]
/** Sitios de las salas grandes a los que se va de un toque. */
export const PLACES: Array<{ name: string; hint: string } & XY> = [
  { name: "Pista de baile", hint: "Luitzmi pincha", x: 5, y: 7 },
  { name: "Barra", hint: "Invita Amanda", x: 13, y: 4 },
  { name: "Máquinas", hint: "Funcionan de verdad", x: 23, y: 3 },
  { name: "Grada de animación", hint: "Lo que digas sale en el marcador", x: 36, y: 2 },
  { name: "Campo", hint: "Corre hacia el balón", x: 36, y: 13 },
  { name: "Piscina", hint: "Con zona de tiburones", x: 27, y: 20 },
  { name: "Toboganes", hint: "El Rápido y La Culebra", x: 31, y: 16 },
  { name: "Camas elásticas", hint: "Sube y salta", x: 41, y: 21 },
  { name: "Terraza", hint: "Sol sirve zumos", x: 42, y: 28 },
  { name: "La salida del Pato", hint: "Que no te vea", x: 9, y: 35 },
  { name: "Recta de meta", hint: "Tres vueltas al circuito", x: 57, y: 15 },
  { name: "La Bomba", hint: "Que no te explote", x: 59, y: 7 },
  { name: "Pintura", hint: "Pisa y mancha", x: 58, y: 10 },
  { name: "La Noria", hint: "Se ve todo desde arriba", x: 33, y: 45 },
  { name: "El Tiovivo", hint: "Dos vueltas a caballo", x: 41, y: 46 },
  { name: "La Rusa", hint: "Montaña rusa entera", x: 15, y: 54 },
  { name: "El Laberinto", hint: "Hay premio en el centro", x: 23, y: 49 },
  { name: "Castillo hinchable", hint: "Aquí se salta", x: 33, y: 50 },
  { name: "La Tirolina", hint: "Del faro al mar", x: 49, y: 38 },
  { name: "El Cañón", hint: "Y al agua", x: 52, y: 44 },
  { name: "Hoguera", hint: "Y fuegos artificiales", x: 57, y: 43 },
  { name: "Recepción", hint: "Pregunta a Juanfran", x: 29, y: 63 },
  { name: "Fuente", hint: "Punto de encuentro", x: 28, y: 68 },
  { name: "Mesas", hint: "Café y charla", x: 45, y: 65 },
  { name: "Escaparate", hint: "Precio de amigo", x: 66, y: 64 },
  { name: "Palomitas", hint: "Recién hechas", x: 3, y: 70 },
  { name: "Kiosco", hint: "Ramona lo sabe todo", x: 24, y: 77 },
  { name: "Paso de cebra", hint: "Punto de encuentro", x: 30, y: 81 },
  { name: "Cubetas", hint: "Rebusca con calma", x: 65, y: 79 },
  { name: "Pistas", hint: "Ocho, con sus bolos", x: 31, y: 106 },
  { name: "Zapatos", hint: "Pili sabe tu número", x: 41, y: 101 },
  { name: "Centro de la nave", hint: "Aquí se baila", x: 9, y: 101 },
  { name: "Mesa de luces", hint: "Goyo te la deja", x: 9, y: 95 },
  { name: "Puestos", hint: "El Primo de Alpi regatea", x: 58, y: 97 },
  { name: "El loro", hint: "Repite lo que quiere", x: 64, y: 103 },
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

const palms = (...at: Array<number[]>): Item[] => at.map(([x, y]) => ({ kind: "palm", x: x!, y: y! }))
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
  { kind: "palm", x: 45, y: 0 }, 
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
  // karts
  { kind: "arco", x: 59, y: 16, d: 5 },
  { kind: "grada", x: 46, y: 19, d: 8, seat: "se" }, { kind: "grada", x: 46, y: 28, d: 5, seat: "se" },
  ...([[53, 21], [54, 21], [64, 21], [65, 21], [62, 24], [62, 25], [53, 30], [54, 30], [57, 26], [63, 22]] as const).map(([x, y], i): Item => ({ kind: "ruedas", x, y, tint: i % 2 ? "#fffdf5" : "#e3123d" })),
  ...palms([52, 27], [52, 23], [47, 15], [71, 15], [71, 35], [66, 31], [70, 33]),
  // pintura y la bomba
  { kind: "speaker", x: 47, y: 1 }, { kind: "speaker", x: 56, y: 1 }, { kind: "plant", x: 46, y: 14 }, { kind: "neon", x: 70, y: 1 },
  { kind: "sofa", x: 62, y: 0, w: 3, seat: "sw" }, { kind: "arcade", x: 66, y: 0 }, { kind: "plant", x: 71, y: 0 }, { kind: "pouf", x: 70, y: 6, seat: "sw", tint: "#ffd23f" }, { kind: "pouf", x: 70, y: 9, seat: "nw", tint: "#ff7ab8" },
  // parque
  ...MAZE_WALLS.map((q): Item => ({ kind: "seto", ...q, tint: ["#2f8f46", "#369a4d", "#2a8440"][(q.x * 7 + q.y * 3) % 3]! })), { kind: "premio", ...PRIZE },
  { kind: "muro", x: CASTLE.x, y: CASTLE.y, w: CASTLE.w }, { kind: "muro", x: CASTLE.x, y: CASTLE.y, d: CASTLE.d }, { kind: "suelo", ...CASTLE, solid: true },
  { kind: "quiosco", x: 28, y: 41, w: 1, d: 1, tint: "#ff7ab8" }, { kind: "quiosco", x: 39, y: 47, w: 1, d: 1, tint: "#ffd23f" },
  { kind: "pouf", x: 28, y: 44, seat: "se", tint: "#6ad7ff" }, { kind: "pouf", x: 38, y: 50, seat: "ne", tint: "#ff7ab8" }, { kind: "pouf", x: 40, y: 51, seat: "nw", tint: "#d9ff6b" }, { kind: "table", x: 38, y: 51, w: 2 },
  { kind: "lamp", x: 29, y: 38, tint: "#ffd27a" }, { kind: "lamp", x: 38, y: 38, tint: "#ff7ab8" }, { kind: "lamp", x: 45, y: 40, tint: "#ffd27a" },
  ...palms([0, 37], [27, 46], [28, 54], [37, 45], [45, 49], [44, 54], [0, 55], [0, 45], [5, 55]),
  // playa
  { kind: "canon", x: 50, y: 44 }, { kind: "cohetes", ...ROCKETS }, { kind: "hoguera", ...FIRE },
  { kind: "tronco", x: 54, y: 40, seat: "sw" }, { kind: "tronco", x: 56, y: 40, seat: "sw" }, { kind: "tronco", x: 54, y: 42, seat: "ne" }, { kind: "tronco", x: 53, y: 41, seat: "se" }, { kind: "tronco", x: 56, y: 42, seat: "nw" },
  ...[61, 63, 65, 67].map((x, i): Item => ({ kind: "hamaca", x, y: 42, d: 2, seat: "sw", tint: i % 2 ? "#d9ff6b" : "#ff8a3c" })),
  { kind: "sombrilla", x: 62, y: 42, tint: "#6ad7ff" }, { kind: "sombrilla", x: 66, y: 42, tint: "#ff7ab8" }, { kind: "sombrilla", x: 69, y: 40, tint: "#ffd23f" },
  { kind: "poste", x: 62, y: 49 }, { kind: "flotador", x: 55, y: 48, tint: "#ff7ab8" }, { kind: "flotador", x: 59, y: 52, tint: "#ffd23f" }, { kind: "flotador", x: 69, y: 48, tint: "#6ad7ff" },
  ...palms([51, 38], [60, 38], [71, 38], [71, 43], [47, 47]),
  ...palms([14, 34], [27, 18], [26, 35], [38, 23], [38, 34], [45, 17], [45, 24], [45, 34], [12, 28]),
  // vestíbulo
  { kind: "tablon", x: 25, y: 58, w: 3 }, { kind: "escaparate", x: 27, y: 61, w: 4, tint: "#7a4a28" }, { kind: "maletas", x: 32, y: 61 },
  { kind: "rug", x: 24, y: 64, w: 7, d: 5, tint: "#8c2f45", flat: true }, { kind: "fuente", x: 26, y: 65, w: 3, d: 3, solid: true },
  { kind: "sofa", x: 33, y: 62, w: 3, seat: "sw" }, { kind: "table", x: 33, y: 64, w: 2 }, { kind: "pouf", x: 36, y: 64, seat: "nw", tint: "#ff8a3c" },
  { kind: "barrasube", x: 34, y: 67, open: true }, { kind: "farol", x: 31, y: 59 }, { kind: "farol", x: 23, y: 63 },
  ...palms([20, 58], [37, 58], [20, 71], [37, 71], [31, 71]), { kind: "pouf", x: 22, y: 70, seat: "se" }, { kind: "pouf", x: 24, y: 71, seat: "ne", tint: "#6ad7ff" },
  // cafetería
  ...TAPS.map((t, i): Item => ({ kind: "grifo", ...t, tint: ["#ffe066", "#7a3b22", "#a9e4ff", "#d9ff6b"][i]! })), { kind: "barra", x: 50, y: 60, w: 2 }, { kind: "fridge", x: 46, y: 58 }, { kind: "coffee", x: 48, y: 58 }, { kind: "shelf", x: 50, y: 58 },
  ...CLIENT_SEATS.map((t, i): Item => ({ kind: "pouf", ...t, seat: i % 2 ? "nw" : "se", tint: ["#ff7ab8", "#6ad7ff", "#ffd23f", "#ff8a3c"][i % 4]! })),
  ...[[45, 63], [50, 63], [45, 67], [50, 67]].map(([x, y]): Item => ({ kind: "table", x: x!, y: y!, w: 2 })),
  { kind: "tubo", x: 53, y: 59, tint: "#ff8a3c" }, { kind: "plant", x: 42, y: 58 }, { kind: "plant", x: 55, y: 69 }, { kind: "palm", x: 55, y: 62 }, { kind: "farol", x: 42, y: 65 }, { kind: "jukebox", x: 55, y: 58 },
  // tienda
  { kind: "escaparate", x: 64, y: 60, w: 4, tint: "#ff5fa8" }, { kind: "armario", x: 71, y: 58, tint: "#3b8fd1" }, { kind: "estanteria", x: 69, y: 58 }, { kind: "recordshelf", x: 61, y: 58, w: 2 },
  { kind: "camita", x: 69, y: 62, w: 2, d: 2, tint: "#36b37e", solid: true }, { kind: "tele", x: 71, y: 66 }, { kind: "pecera", x: 60, y: 66 }, { kind: "patito", x: 62, y: 68 }, { kind: "caballete", x: 68, y: 68, tint: "#ff5fa8" }, { kind: "farol", x: 65, y: 68 }, { kind: "pouf", x: 63, y: 65, seat: "sw", tint: "#ff7ab8" }, { kind: "pouf", x: 65, y: 65, seat: "sw", tint: "#6ad7ff" }, { kind: "palm", x: 60, y: 60 },
  // cine
  ...[64, 66, 68].flatMap((y) => [3, 4, 5, 6, 9, 10, 11, 12].map((x): Item => ({ kind: "butaca", x, y, seat: "ne", tint: "#c22848" }))),
  { kind: "quiosco", x: 2, y: 71, w: 1, d: 1, tint: "#e3123d" }, { kind: "quiosco", x: 3, y: 71, w: 1, d: 1, tint: "#e3123d" }, { kind: "speaker", x: 0, y: 59 }, { kind: "speaker", x: 15, y: 59 }, { kind: "farol", x: 0, y: 72 }, { kind: "plant", x: 15, y: 72 },
  // lo que marca cada conexión
  { kind: "barrasube", x: 58, y: 2, open: true },
  ...PORTALS.filter((p) => p.item).map((p): Item => ({ kind: p.way === "barra" ? "barrabaja" : p.way === "tubo" ? "tubo" : p.way === "trampilla" ? "trampilla" : p.way === "metro" ? "boca" : p.way === "senal" ? "senal" : "caseta", ...p.item!, ...(p.way === "metro" ? { w: 2 } : {}), tint: p.way === "tubo" ? (p.room === "cine" ? "#ff8a3c" : "#36b37e") : p.way === "ascensor" ? "#7b4bc4" : p.name === "Hotel" ? "#b0683f" : p.way === "senal" ? "#ffd23f" : "#3d7a4d" })),
  ...EXTRAS,
]
/** Detrás de las barras solo pasa la casa; los rincones sin salida se cierran. */
const CLOSED: XY[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ x: 11 + i, y: 1 })), { x: 17, y: 0 },
  { x: 0, y: 1 }, { x: 0, y: 2 }, { x: 0, y: 4 }, { x: 0, y: 5 },
  { x: 40, y: 24 }, { x: 41, y: 24 }, { x: 42, y: 24 }, { x: 43, y: 24 }, { x: 40, y: 25 }, { x: 44, y: 25 }, { x: 44, y: 24 },
  // las pistas de bolos y el rincón de quien atiende
  ...Array.from({ length: 17 * 12 }, (_, i) => ({ x: 22 + (i % 17), y: 92 + Math.floor(i / 17) })), ...Array.from({ length: 4 }, (_, i) => ({ x: 40 + i, y: 99 })),
  // detrás del mostrador, de los grifos y de la caja
  ...Array.from({ length: 4 }, (_, i) => ({ x: 27 + i, y: 60 })), ...Array.from({ length: 6 }, (_, i) => ({ x: 46 + i, y: 59 })), { x: 47, y: 58 }, { x: 49, y: 58 }, { x: 51, y: 58 }, ...Array.from({ length: 4 }, (_, i) => ({ x: 64 + i, y: 59 })),
]

export type House = { id: string; name: string; x: number; y: number; dir: Dir; pose: "stand" | "work" | "sit"; free?: boolean; lines: string[] }
/** Gente de la casa: siempre está, aunque no haya nadie más. */
export const HOUSE: House[] = [
  { id: "casa:Luitzmi", name: "Luitzmi", x: 0, y: 3, dir: "se", pose: "work", lines: ["La siguiente es buena.", "Peticiones, en un papel. Y el papel, a la papelera.", "Cinco minutos más. Siempre son cinco."] },
  { id: "casa:Amanda", name: "Amanda", x: 13, y: 1, dir: "sw", pose: "stand", lines: ["¿Qué te pongo?", "El hielo es gratis. El resto, también.", "Taro no bebe. Él invita."] },
  { id: "casa:Sol", name: "Sol", x: 42, y: 24, dir: "sw", pose: "stand", lines: ["Aquí el sol lo pongo yo.", "¿Un zumo antes del tobogán?", "No se salta con el vaso en la mano."] },
  { id: "casa:Mono", name: "Mono", x: 1, y: 13, dir: "se", pose: "stand", lines: ["Pasa, estás en la lista.", "Zapatillas blancas, bien. Muy blancas, sospechoso.", "En la piscina no se corre. En el resto, tampoco."] },
  { id: "casa:Taro", name: "Taro", x: 5, y: 8, dir: "sw", pose: "sit", lines: ["¡Guau!", "Zzz…", "*mueve la cola*"] },
  { id: "casa:Roncero", name: "Roncero", x: 7, y: 7, dir: "nw", pose: "stand", free: true, lines: ["Yo no bailo. Yo muevo la cabeza.", "¿Echamos una o qué?"] },
  { id: "casa:Cosa", name: "Cosa", x: 8, y: 1, dir: "ne", pose: "work", free: true, lines: ["Una partida y voy.", "La máquina hace trampas."] },
  { id: "casa:Alpi", name: "Alpi", x: 65, y: 59, dir: "sw", pose: "stand", lines: ["Para ti, precio de amigo. El doble. Digo, la mitad.", "Esto en otra tienda te sale más barato, pero no me tienes a mí.", "Devoluciones, los martes. Los martes cierro."] },
  { id: "casa:Juanfran", name: "Juanfran", x: 28, y: 60, dir: "sw", pose: "stand", lines: ["El ascensor llega a casi todo. Al Club se baja por esa puerta.", "En el tablón hay trabajo.", "Tu habitación está arriba. El ascensor sabe cuál es."] },
  { id: "casa:Mike", name: "Mike", x: 50, y: 59, dir: "sw", pose: "stand", lines: ["¿Vienes a sentarte o a trabajar?", "La cola con hielo es la del grifo marrón.", "Aquí se paga en fichas."] },
  { id: "casa:Ramona", name: "Ramona", x: 24, y: 75, dir: "sw", pose: "stand", lines: ["El periódico de hoy es el de ayer, pero con más arrugas.", "¿El metro? En la boca roja. La nave es la cuarta parada.", "Si vas a la bolera, no pises la raya."] },
  { id: "casa:Vera", name: "Vera", x: 62, y: 81, dir: "se", pose: "stand", lines: ["Busco a alguien que distinga una portada azul de otra azul.", "Ese disco lo tengo. Ese otro también. Encontrarlos ya es otra cosa.", "Se puede tocar. Se debe tocar."] },
  { id: "casa:Pili", name: "Pili", x: 41, y: 99, dir: "sw", pose: "stand", lines: ["¿Qué número calzas? No mientas.", "La pista tres tira un poco a la izquierda. Y la cuatro. Y tú.", "Si tiras los diez, no hace falta gritar. Bueno, un poco."] },
  { id: "casa:Goyo", name: "Goyo", x: 7, y: 93, dir: "sw", pose: "work", lines: ["Más humo no arregla nada, pero ayuda.", "Hoy las luces las lleva quien quiera.", "El bafle de la derecha también tiene sentimientos."] },
  { id: "casa:Primo", name: "Primo de Alpi", x: 59, y: 94, dir: "sw", pose: "stand", lines: ["Esto lo vende mi primo al triple. Yo, al doble.", "Antigüedad auténtica. De esta mañana.", "Regatea, que si no me aburro."] },
]

/** Quien pasea por el hotel: cada rato está en otra sala, el mismo en todas las pantallas. */
export const WALKERS: Array<{ id: string; name: string; lines: string[] }> = [
  { id: "casa:Bau", name: "Bau", lines: ["¿Otra vez tú? Yo ya estaba aquí.", "Vengo de la playa. Y del escenario. Y de la noria.", "Estoy en todas partes."] },
  { id: "casa:Chicharro", name: "Chicharro", lines: ["Me lo estoy pasando bien. Esta es mi cara.", "No, no sonrío en las fotos.", "Ja."] },
  { id: "casa:León", name: "León", lines: ["¿Y si la noria girase al revés?", "Lo imposible, hoy. Lo fácil, mañana.", "Quiero cruzar el laberinto sin girar."] },
  { id: "casa:Tomy", name: "Tomy", lines: ["El motor del kart está en la menor.", "De ese chapoteo sale una base.", "Tararea eso otra vez."] },
  { id: "casa:Jokano", name: "Jokano", lines: ["Tres vueltas y te dejo ganar. Mentira.", "¿Has visto el cañón?"] },
]
export const linesOf = (id: string): string[] => [...HOUSE, ...WALKERS].find((h) => h.id === id)?.lines ?? ["¡Buenas!"]

const seats = new Map<string, Dir>()
const SEAT_LIFT: Partial<Record<Item["kind"], number>> = { grada: 5, stool: 6, pouf: 7, sofa: 8, chair: 7, hamaca: 5, tronco: 6, butaca: 7, sillon: 7, banco: 7, banquillo: 7 }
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
  for (let y = SEA.y; y < SEA.y + SEA.d; y++) for (let x = SEA.x; x < SEA.x + SEA.w; x++) g[y * COLS + x] = 2
  for (const it of ITEMS) {
    if (it.kind === "hamaca") { block(it.x, it.y + 1); continue }
    if (it.flat || it.seat || it.open || ["dogbed", "cama", "flotador", "muro", "suelo", "premio", "poste"].includes(it.kind)) continue
    if (it.kind === "arco") { block(it.x, it.y); block(it.x, it.y + 4); continue }
    for (let dx = 0; dx < (it.w ?? 1); dx++) for (let dy = 0; dy < (it.d ?? 1); dy++) block(it.x + dx, it.y + dy)
  }
  for (const r of RIDES) for (const c of r.cells) if (!r.plank || c === r.cells[0]) block(c.x, c.y)
  // por debajo de la vía baja no se pasa
  for (const p of COASTER) if (p.z < 46) block(Math.round(p.x), Math.round(p.y))
  for (let x = 32; x <= 36; x++) for (let y = 41; y <= 43; y++) block(x, y)
  for (let x = 41; x <= 45; x++) for (let y = 41; y <= 45; y++) block(x, y)
  for (const t of CLOSED) block(t.x, t.y)
  for (const p of HOUSE) if (!p.free) block(p.x, p.y)
  return g
})()
export const isWater = (x: number, y: number) => inside(POOL, Math.round(x), Math.round(y)) || inside(SEA, Math.round(x), Math.round(y))

// ---------- la sala en la que estás ----------
export type Scene = { def: RoomDef; items: Item[]; grid: Uint8Array; casa: Casa | null; seatDir: (x: number, y: number) => Dir | null; seatLift: (x: number, y: number) => number; portals: Array<Portal & { i: number }>; jump: (x: number, y: number) => boolean }
const portalsOf = (id: RoomId) => PORTALS.map((p, i) => ({ ...p, i })).filter((p) => p.room === id)
/** Lo que se ve y se pisa en una sala. La habitación propia sale de lo que haya colocado su dueño. */
export function sceneOf(id: RoomId, casa: Casa | null = null): Scene {
  const base = roomDef(id), grid = new Uint8Array(COLS * ROWS), portals = portalsOf(id)
  const fill = (r: Rect, v: (x: number, y: number) => number) => { for (let y = r.y; y < r.y + r.d; y++) for (let x = r.x; x < r.x + r.w; x++) grid[y * COLS + x] = v(x, y) }
  if (id !== "casa") {
    fill(base.rect, (x, y) => GRID[y * COLS + x]!)
    return { def: base, items: ITEMS.filter((it) => inside(base.rect, it.x, it.y)), grid, casa: null, seatDir, seatLift, portals, jump: onTrampoline }
  }
  const c: Casa = casa ?? { size: 8, floor: 0, wall: 0, items: [] }, rect = { ...base.rect, w: c.size, d: c.size }
  const items: Item[] = [], deco: Colgado[] = [], dirs = new Map<string, Dir>(), up = new Map<string, number>(), beds = new Set<string>()
  fill(rect, () => 1)
  for (const p of c.items) {
    const { def, w, d, seat } = shapeOf(p)
    if (def.wall) { deco.push({ side: p.x === -1 ? "left" : "right", along: p.x === -1 ? p.y : p.x, kind: def.wall, lv: 1, tint: def.tint }); continue }
    items.push({ kind: def.kind, x: rect.x + p.x, y: rect.y + p.y, w, d, tint: def.tint, seat, flat: def.flat, flip: p.r === 1, solid: w > 1 && d > 1 && !def.flat })
    if (def.flat) continue
    for (let i = 0; i < w * d; i++) {
      const x = rect.x + p.x + (i % w), y = rect.y + p.y + Math.floor(i / w)
      if (seat) { dirs.set(key(x, y), seat); up.set(key(x, y), SEAT_LIFT[def.kind] ?? 7) } else if (def.kind === "cama") beds.add(key(x, y)); else if (def.kind !== "dogbed" && def.kind !== "flotador") grid[y * COLS + x] = 0
    }
  }
  const wall = PAPERS[c.wall]![0]
  return { def: { ...base, rect, deco, walls: [wall, shade(wall, -0.14)] }, items, grid, casa: c, seatDir: (x, y) => dirs.get(key(x, y)) ?? null, seatLift: (x, y) => up.get(key(x, y)) ?? 0, portals, jump: (x, y) => beds.has(key(x, y)) }
}
const objItem = (o: number): Item => { const def = CATALOG[o]!; return { kind: def.kind, x: 0, y: 0, w: def.w, d: def.d, tint: def.tint } }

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
    box(ctx, o, 0, 0, 0, 2, 2, 3, C("#7a4a28")); box(ctx, o, 0.12, 0.12, 3, 1.76, 1.76, 3, C("#c98a4e"))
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
  muro(ctx, o, w, d) {
    // pared hinchable por detrás del castillo, a tramos de color
    const n = Math.max(w, d), wide = w > 1
    for (let i = 0; i < n; i++) { const c = C(["#ff5fa8", "#6ad7ff", "#ffd23f"][i % 3]!); if (wide) { box(ctx, o, i, 0, 0, 1, 0.28, 36, c); box(ctx, o, i + 0.2, 0, 36, 0.6, 0.28, 9, c) } else { box(ctx, o, 0, i, 0, 0.28, 1, 36, c); box(ctx, o, 0, i + 0.2, 36, 0.28, 0.6, 9, c) } }
    for (const k of [0, n - 0.6]) { const [a, b] = wide ? [k, 0] : [0, k]; box(ctx, o, a, b, 0, 0.6, 0.6, 50, C("#7b4bc4")); const t = at(o, a + 0.3, b + 0.3, 72), l = at(o, a - 0.05, b + 0.65, 50), m = at(o, a + 0.65, b + 0.65, 50), r = at(o, a + 0.65, b - 0.05, 50); fillPoly(ctx, [t, l, m], "#ff5fa8"); fillPoly(ctx, [t, m, r], "#c43a79") }
  },
  suelo(ctx, o, w, d) {
    box(ctx, o, 0, 0, 0, w, d, 11, C("#7b4bc4"))
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) diamond(ctx, o, i + 0.06, j + 0.06, 0.88, 0.88, (i + j) % 2 ? "#ff8fc2" : "#ffd97a", 11)
    for (const [x, y] of [[w - 0.4, 0], [0, d - 0.4], [w - 0.4, d - 0.4]] as const) box(ctx, o, x, y, 11, 0.4, 0.4, 12, C("#6ad7ff"))
  },
  seto(ctx, o, _w, _d, tint) {
    box(ctx, o, 0, 0, 0, 1, 1, 24, C(tint))
    for (let i = 0; i < 46; i++) { const h = hashString(`seto${i}`), u = (h % 97) / 97, v = ((h >>> 8) % 97) / 97, p = i % 3 === 0 ? at(o, u, v, 24) : i % 3 === 1 ? at(o, u, 1, v * 23) : at(o, 1, u, v * 23); px(ctx, p.x, p.y, shade(tint, i % 2 ? 0.3 : -0.22), 2, 1); if (i % 15 === 0) px(ctx, p.x, p.y, "#ff9acb", 2, 2) }
  },
  canon(ctx, o) {
    box(ctx, o, 0.15, 0.15, 0, 0.7, 0.7, 6, C("#4b3a78"))
    for (const y of [0.2, 0.75]) { const p = at(o, 0.5, y, 9); ctx.fillStyle = "#26232c"; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 7); ctx.fill(); ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, 7); ctx.fill() }
    const a = at(o, 0.3, 0.3, 14), b = at(o, 1, 0.72, 34), n = { x: 5, y: -8 }
    fillPoly(ctx, [{ x: a.x - n.x, y: a.y - n.y }, { x: b.x - n.x * 1.2, y: b.y - n.y * 1.2 }, { x: b.x + n.x * 1.2, y: b.y + n.y * 1.2 }, { x: a.x + n.x, y: a.y + n.y }], "#e3123d")
    fillPoly(ctx, [a, b, { x: b.x + n.x * 1.2, y: b.y + n.y * 1.2 }, { x: a.x + n.x, y: a.y + n.y }], "#ff5470")
    ctx.fillStyle = "#17131c"; ctx.beginPath(); ctx.ellipse(b.x, b.y, 10, 5, -1, 0, 7); ctx.fill()
  },
  hoguera(ctx, o) {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; box(ctx, o, 0.42 + Math.cos(a) * 0.38, 0.42 + Math.sin(a) * 0.38, 0, 0.18, 0.18, 4, C("#8e939c")) }
    box(ctx, o, 0.15, 0.42, 2, 0.7, 0.16, 4, C("#7a4a28")); box(ctx, o, 0.42, 0.15, 5, 0.16, 0.7, 4, C("#8f5a32"))
  },
  tronco(ctx, o) { box(ctx, o, 0.08, 0.28, 0, 0.84, 0.44, 7, C("#8f5a32")); box(ctx, o, 0.86, 0.3, 1, 0.07, 0.4, 5, C("#e2b77c")) },
  cohetes(ctx, o) {
    box(ctx, o, 0.08, 0.08, 0, 0.84, 0.84, 9, C("#4b3a78"))
    for (const [x, y, c] of [[0.2, 0.2, "#e3123d"], [0.62, 0.2, "#6ad7ff"], [0.2, 0.62, "#ffd23f"], [0.62, 0.62, "#ff5fa8"]] as const) { box(ctx, o, x, y, 9, 0.18, 0.18, 14, C(c)); const p = at(o, x + 0.09, y + 0.09, 23); fillPoly(ctx, [{ x: p.x - 4, y: p.y + 1 }, { x: p.x + 4, y: p.y + 1 }, { x: p.x, y: p.y - 7 }], "#fffdf5") }
  },
  ruedas(ctx, o, _w, _d, tint) { for (let i = 0; i < 3; i++) { box(ctx, o, 0.14, 0.14, i * 6, 0.72, 0.72, 5, C(i === 1 ? tint : "#2c2833")); diamond(ctx, o, 0.36, 0.36, 0.28, 0.28, "#17131c", i * 6 + 5) } },
  arco(ctx, o, _w, d) {
    box(ctx, o, 0.4, 0.05, 0, 0.18, 0.18, 62, C("#e3123d"))
    box(ctx, o, 0.42, 0.05, 50, 0.14, d - 0.1, 15, C("#fffdf5"))
    for (let i = 0; i < (d - 0.1) * 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) fillPoly(ctx, [at(o, 0.56, 0.05 + i / 4, 50 + j * 5), at(o, 0.56, Math.min(d - 0.05, 0.3 + i / 4), 50 + j * 5), at(o, 0.56, Math.min(d - 0.05, 0.3 + i / 4), 55 + j * 5), at(o, 0.56, 0.05 + i / 4, 55 + j * 5)], "#17131c")
    box(ctx, o, 0.4, d - 0.23, 0, 0.18, 0.18, 62, C("#e3123d"))
  },
  premio(ctx, o) { box(ctx, o, 0.2, 0.2, 0, 0.6, 0.6, 5, C("#7b4bc4")); box(ctx, o, 0.44, 0.44, 5, 0.12, 0.12, 8, C("#ffd23f")); box(ctx, o, 0.28, 0.28, 13, 0.44, 0.44, 11, C("#ffd23f")) },
  poste(ctx, o) { box(ctx, o, 0.4, 0.9, -5, 0.2, 0.2, 47, C("#f7f3ff")); box(ctx, o, 0.34, 0.84, 38, 0.32, 0.32, 6, C("#ff8a3c")) },
  quiosco(ctx, o, _w, _d, tint) {
    box(ctx, o, 0.08, 0.1, 0, 0.84, 0.74, 18, C("#fffdf5")); box(ctx, o, 0.04, 0.06, 18, 0.92, 0.84, 3, C(tint))
    for (const x of [0.1, 0.82]) box(ctx, o, x, 0.14, 21, 0.07, 0.07, 26, C("#f7f3ff"))
    // algodón de azúcar en el mostrador
    for (const [x, c] of [[0.3, "#ff9acb"], [0.55, "#9be2fb"], [0.78, "#ffe066"]] as const) { const p = at(o, x, 0.5, 21); px(ctx, p.x, p.y - 6, "#fffdf5", 1, 6); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p.x, p.y - 10, 5, 0, 7); ctx.fill() }
    for (let i = 0; i < 4; i++) box(ctx, o, i / 4, 0, 46, 0.25, 1, 4, C(i % 2 ? "#fffdf5" : tint))
  },
  grada(ctx, o, _w, d) {
    box(ctx, o, 0.12, 0.05, 0, 0.76, d - 0.1, 6, C("#4b3a78"))
    for (let i = 0; i < d; i++) box(ctx, o, 0.16, i + 0.1, 6, 0.68, 0.8, 3, C(i % 2 ? "#e94f9b" : "#7b4bc4"))
  },
}
const mirrored = new WeakMap<HTMLCanvasElement, Sprite>()
/** El mismo mueble visto en espejo: mira hacia el otro lado. */
function mirror(s: Sprite): Sprite {
  const hit = mirrored.get(s.canvas)
  if (hit) return hit
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d")!
  canvas.width = s.canvas.width; canvas.height = s.canvas.height
  ctx.scale(-1, 1); ctx.drawImage(s.canvas, -canvas.width, 0)
  const out = { canvas, ox: canvas.width / RES - s.ox, oy: s.oy }
  mirrored.set(s.canvas, out)
  return out
}
/** s: estado del objeto y f: su fotograma, para los que cambian o se mueven solos. */
export function itemSprite(it: Item, frame: number, tint = it.tint, s = 0, f = 0): Sprite {
  if (it.flip) return mirror(itemSprite({ ...it, flip: false, w: it.d, d: it.w }, frame, tint, s, f))
  const w = it.w ?? 1, d = it.d ?? 1
  if (it.kind in cosas) return sprite(`${it.kind}|${w}|${d}|${tint}|${s}|${f}`, w, d, 104, (ctx, o) => cosas[it.kind as Cosa](ctx, o, w, d, tint ?? "#ff5fa8", s, f))
  if (it.kind in muebles) return sprite(`${it.kind}|${w}|${d}|${tint}`, w, d, 104, (ctx, o) => muebles[it.kind as Mueble](ctx, o, w, d, tint ?? "#d9ff6b"))
  if (!(it.kind in own)) return furniSprite(it.kind as FurniKind, w, d, it.tint, it.kind === "dancefloor" ? frame % 5 : 0)
  return sprite(`${it.kind}|${w}|${d}|${tint}`, w, d, 80, (ctx, o) => own[it.kind as OwnKind](ctx, o, w, d, tint ?? "#d9ff6b"))
}

/** Dibujo suelto de un objeto del catálogo, para la tienda y el inventario. */
export function objPicture(o: number): HTMLCanvasElement {
  const def = CATALOG[o]!
  if (!def.wall) return itemSprite(objItem(o), 0).canvas
  return wallSprite({ side: "right", along: 0, kind: def.wall, lv: 1, tint: def.tint }, 0, 0).canvas
}

/** Un tramo de tobogán: patas, canal y bordes. */
export type { Sprite }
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

/** A qué suena lo que se pisa: solo el agua y el mar callan, que ya chapotean. */
export function pisadaEn(x: number, y: number): "madera" | "duro" | "hierba" | "arena" | null {
  const g = floorAt(x, y)
  if (g === "agua" || g === "mar") return null
  return g === "sand" || g === "tierra" ? "arena" : g === "grass" || g === "carpet" || g === "velvet" || g === "moqueta" ? "hierba" : g === "wood" || g === "deck" || g === "arce" || g === "studio" || g === "cine" ? "madera" : "duro"
}

type Ground = FloorStyle | Suelo | "mar" | "adoquin" | "blanco" | "deck" | "grass" | "sand" | "azulejo" | "atletismo" | "agua" | "marmol" | "cine"
function floorAt(x: number, y: number): Ground {
  if (y >= 74) return sueloDe(x, y)
  if (y >= 58) return x < 16 ? "cine" : x < 38 ? "marmol" : x < 56 ? (y < 61 ? "checker" : "wood") : "tiles"
  if (inside(ARENA.silla, x, y)) return "velvet"
  if (inside(POOL, x, y)) return "agua"
  if (inside(ARENA.colores, x, y)) return "tiles"
  if (inside(PITCH, x, y)) return "grass"
  if (inside(SEA, x, y)) return "mar"
  if (y >= 36) return x >= 47 ? "sand" : x < 27 && y > 37 ? "grass" : "adoquin"
  if (x >= 46) return inside(ARENA.pintura, x, y) ? "blanco" : inside(ARENA.bomba, x, y) ? "checker" : inside(ARENA.karts, x, y) ? "grass" : y < 15 ? "arce" : "deck"
  if (x < 18 && y < 16) return x >= 11 && y <= 4 ? "checker" : "wood"
  if (y < 16) return x < 29 ? "carpet" : "atletismo"
  if (x < 11) return inside({ x: 1, y: 16, w: 10, d: 20 }, x, y) ? "tierra" : "grass"
  if (x >= 38) return y < 22 ? "grass" : "sand"
  return x >= POOL.x - 1 && x <= POOL.x + POOL.w && y >= POOL.y - 1 && y <= POOL.y + POOL.d ? "azulejo" : "deck"
}
const GROUNDS: Record<Exclude<Ground, FloorStyle>, [string, string]> = {
  deck: ["#c79a68", "#bd8f5d"], grass: ["#4fae55", "#48a34f"], sand: ["#f0d39a", "#ebcb8e"], azulejo: ["#f4f1fb", "#e3dcf3"], atletismo: ["#c4583f", "#be523a"], agua: ["#2fb2e6", "#29a8de"], mar: ["#1fa3c9", "#1c9cc2"], adoquin: ["#e9c9dd", "#dfb9d1"], blanco: ["#fbf8ff", "#f1ecfa"], marmol: ["#f3e4cf", "#dcc3a0"], cine: ["#45172c", "#3d1427"], ...SUELOS,
}
function ground(ctx: Ctx, o: Pt, x: number, y: number, style: Ground) {
  if (!(style in GROUNDS)) return tile(ctx, o, x, y, style as FloorStyle)
  const kind = style as keyof typeof GROUNDS, [a, b] = GROUNDS[kind]
  const h = hashString(`${x}:${y}`), rnd = (i: number) => ((Math.imul(h ^ (i * 2654435761), 1597334677) >>> 0) % 1000) / 1000
  // el césped se siega a rayas; el resto, a cuadros
  const base = (kind === "grass" ? x % 2 === 0 : (x + y) % 2 === 0) ? a : b
  const z = kind === "agua" || kind === "mar" ? -5 : 0
  diamond(ctx, o, x, y, 1, 1, base, z)
  const Q = (u: number, v: number) => at(o, x + u, y + v, z)
  if (esSuelo(kind)) granoDe(ctx, o, x, y, kind, base, h, Q, rnd)
  if (kind === "deck") for (let i = 0; i < 4; i++) { diamond(ctx, o, x + i / 4, y, 0.25, 1, shade(base, (rnd(i) - 0.5) * 0.12)); hair(ctx, Q(i / 4, 0), Q(i / 4, 1), shade(base, -0.25)) }
  if (kind === "azulejo") { hair(ctx, Q(0, 0), Q(1, 0), "#c3b6e0"); hair(ctx, Q(0, 0), Q(0, 1), "#c3b6e0"); hair(ctx, Q(0.5, 0), Q(0.5, 1), "#d4cae9"); hair(ctx, Q(0, 0.5), Q(1, 0.5), "#d4cae9") }
  if (kind === "grass" || kind === "sand" || kind === "atletismo") for (let i = 0; i < 12; i++) { const p = Q(rnd(i), rnd(i + 30)); dot(ctx, p.x, p.y, shade(base, i % 2 ? 0.18 : -0.16)) }
  if (kind === "adoquin") { for (const k of [0, 0.5]) { hair(ctx, Q(0, k), Q(1, k), shade(base, -0.16)); hair(ctx, Q(k, k ? 0 : 0.5), Q(k, k ? 0.5 : 1), shade(base, -0.16)) } if (h % 5 === 0) diamond(ctx, o, x + 0.52, y + 0.04, 0.44, 0.42, shade(base, 0.25)) }
  if (kind === "marmol") { hair(ctx, Q(rnd(1), 0), Q(rnd(2), 1), shade(base, -0.1)); hair(ctx, Q(0, 0), Q(1, 0), shade(base, -0.2)); hair(ctx, Q(0, 0), Q(0, 1), shade(base, -0.2)) }
  if (kind === "cine") for (let i = 0; i < 5; i++) { const p = Q(rnd(i), rnd(i + 30)); dot(ctx, p.x, p.y, i % 2 ? "#6b2a45" : "#2b0d1b") }
  if (kind === "blanco") { hair(ctx, Q(0, 0), Q(1, 0), "#d9d0ea"); hair(ctx, Q(0, 0), Q(0, 1), "#d9d0ea") }
  if (kind === "mar") for (let i = 0; i < 3; i++) { const u = rnd(i) * 0.5, v = rnd(i + 9); hair(ctx, Q(u, v), Q(u + 0.4, v), i ? "#3dbbdc" : "#178bb0") }
  if (kind === "agua") {
    // fondo de azulejo que se ve a través
    hair(ctx, Q(0, 0), Q(1, 0), "#249ccf"); hair(ctx, Q(0, 0), Q(0, 1), "#249ccf")
    for (let i = 0; i < 2; i++) { const u = rnd(i) * 0.6, v = rnd(i + 9); hair(ctx, Q(u, v), Q(u + 0.3, v), "#66d0f5") }
  }
}

/** Los rótulos encendidos de la pared. De noche se pintan otra vez encima, como luz. */
export function paintNeon(ctx: CanvasRenderingContext2D, corner: { x: number; y: number }, def: RoomDef, luz = 1) {
  for (const n of def.neon) {
    const len = largoDe(n.text) * n.size
    ctx.globalAlpha = 0.2 * luz
    wallPanel(ctx, corner, n.side, n.along - 0.15, len + 0.3, n.z - 3, 5 * n.size * 18 + 6, n.tint)
    ctx.globalAlpha = luz
    // en la pared izquierda se lee de fondo hacia la esquina
    const { du, dv } = CELDA
    blocks(n.text, (u, v) => wallPanel(ctx, corner, n.side, n.side === "left" ? n.along + len - (u + du * 1.35) * n.size : n.along + u * n.size, n.size * du * 1.35, n.z + (5 - v - dv) * n.size * 18, n.size * dv * 18, n.tint))
  }
  ctx.globalAlpha = 1
}

const SLAB = 20, LIP = 14
export type Painted = { canvas: HTMLCanvasElement; x: number; y: number; w: number; h: number }
/** Suelo, paredes y rótulos de una sala, de una vez. x,y es dónde cae su esquina en el plano. */
export function paintRoom(scene: Scene): Painted {
  const { def, casa } = scene, r = def.rect, X = r.x + r.w, Y = r.y + r.d
  const aire = def.id === "estadio" ? VUELO * 16 : 0
  const x0 = worldPt(r.x, Y).x - 10 - aire, y0 = worldPt(r.x, r.y).y - Math.max(def.wallH, 26) - 10
  const w0 = (r.w + r.d) * 16 + 20 + aire * 2, h0 = worldPt(X, Y).y + SLAB + 4 - y0
  const { canvas, ctx } = makeHD(w0, h0)
  const zero = worldPt(0, 0), o = { x: zero.x - x0, y: zero.y - y0 }, corner = at(o, r.x, r.y)
  const q = (x: number, y: number, z = 0) => at(o, x, y, z)
  const LIME = "#d9ff6b", H = def.wallH
  fillPoly(ctx, [q(r.x, Y), q(X, Y), q(X, Y, -SLAB), q(r.x, Y, -SLAB)], "#33254c")
  fillPoly(ctx, [q(X, r.y), q(X, Y), q(X, Y, -SLAB), q(X, r.y, -SLAB)], "#241a37")
  fillPoly(ctx, [q(r.x, Y, -4), q(X, Y, -4), q(X, Y, -6), q(r.x, Y, -6)], shade(LIME, -0.2))
  fillPoly(ctx, [q(X, r.y, -4), q(X, Y, -4), q(X, Y, -6), q(X, r.y, -6)], shade(LIME, -0.4))
  if (def.walls) {
    for (const [side, len, c] of [["right", r.w, def.walls[0]], ["left", r.d, def.walls[1]]] as const) {
      const panel = (a: number, l: number, z: number, h: number, col: string) => wallPanel(ctx, corner, side, a, l, z, h, col)
      const papel = casa ? PAPEL_CASA[casa.wall]! : PAPEL[def.id] ?? "listones", base = papel !== "ladrillo" && papel !== "tablones"
      panel(0, len, 0, H, c)
      empapelar(ctx, corner, side, len, H, c, papel)
      // zócalo de cuarterones, moldura y cornisa
      if (base) { panel(0, len, 5, 15, shade(c, -0.22)); for (let i = 0; i < len; i++) { panel(i + 0.1, 0.8, 7.5, 9.5, shade(c, -0.3)); panel(i + 0.1, 0.8, 7.5, 1, shade(c, -0.1)) } panel(0, len, 20, 2, shade(c, 0.3)) }
      panel(0, len, 0, 5, "#231a33"); panel(0, len, 5, 1, shade(c, 0.12)); panel(0, len, H - 9, 3, def.id === "cine" || def.id === "vestibulo" ? "#f2c14e" : LIME); panel(0, len, H - 6, 6, shade(c, 0.18)); panel(0, len, H - 11, 2, shade(c, -0.25))
    }
    const top = shade(def.walls[0], 0.35)
    fillPoly(ctx, [q(r.x - 0.25, r.y - 0.25, H), q(X, r.y - 0.25, H), q(X, r.y, H), q(r.x - 0.25, r.y, H)], top)
    fillPoly(ctx, [q(r.x - 0.25, r.y - 0.25, H), q(r.x, r.y - 0.25, H), q(r.x, Y, H), q(r.x - 0.25, Y, H)], top)
    fillPoly(ctx, [q(X, r.y), q(X, r.y - 0.25), q(X, r.y - 0.25, H), q(X, r.y, H)], shade(def.walls[1], -0.35))
    fillPoly(ctx, [q(r.x, Y), q(r.x - 0.25, Y), q(r.x - 0.25, Y, H), q(r.x, Y, H)], shade(def.walls[1], 0.12))
  } else if (def.id === "calle") paintFachadas(ctx, corner, blocks)
  else if (def.id === "estadio") paintGradas(ctx, o, r)
  else {
    // al aire libre: un murete bajo por detrás, con bombillas en la feria
    const c = { azotea: "#8f5a9c", feria: "#e0559a", playa: "#d9b070", circuito: "#e3123d", mercadillo: "#a5673a" }[def.id as string] ?? "#8f5a9c"
    for (const [side, len] of [["right", r.w], ["left", r.d]] as const) {
      const base = side === "right" ? c : shade(c, -0.18)
      wallPanel(ctx, corner, side, 0, len, 0, LIP, base); wallPanel(ctx, corner, side, 0, len, LIP - 3, 3, shade(base, 0.45))
      for (let i = 0; i < len; i++) { if (def.id === "circuito" && i % 2) wallPanel(ctx, corner, side, i, 1, 0, LIP - 3, side === "right" ? "#fffdf5" : "#d9d0dc"); wallPanel(ctx, corner, side, i, 0.06, 0, LIP, shade(base, -0.25)); if (def.id !== "playa") { const p = side === "right" ? at(corner, i + 0.5, 0, LIP + 4) : at(corner, 0, i + 0.5, LIP + 4); px(ctx, p.x - 1, p.y, ["#ffd23f", "#6ad7ff", "#ff7ab8"][i % 3]!, 3, 3) } }
    }
  }
  const style = casa ? FLOORS[casa.floor]![0] : null
  for (let y = r.y; y < Y; y++) for (let x = r.x; x < X; x++) ground(ctx, o, x, y, style ?? floorAt(x, y))
  if (def.walls) cenefa(ctx, o, r, CENEFAS[def.id] ?? "#ffffff")
  if (def.id === "azotea") paintPool(ctx, o)
  if (def.id === "playa") paintSea(ctx, o)
  if (def.id === "circuito") paintCircuit(ctx, o)
  if (def.id === "estadio") paintStage(ctx, o)
  if (def.id === "cine") paintScreen(ctx, corner)
  if (def.id === "calle") paintCalzada(ctx, o)
  if (def.id === "bolera") paintPistas(ctx, o, corner)
  if (def.id === "estadio") paintAtletismo(ctx, o, r, PITCH)
  if (def.id === "gallinero") paintCorral(ctx, o)
  if (def.id === "gimnasio") paintGimnasio(ctx, o, r)
  sombras(ctx, o, scene.items)
  for (const p of scene.portals) if (p.wall) paintDoor(ctx, corner, p)
  // rótulos de neón: cada píxel de la letra es un trozo de pared, así no se tuercen
  paintNeon(ctx, corner, def)
  // cada juego tiene su marco y su rótulo en el suelo
  const frame = ({ x, y, w, d }: Rect, c: string) => { for (const [a, b, e, f] of [[x, y, w, 0.1], [x, y + d - 0.1, w, 0.1], [x, y, 0.1, d], [x + w - 0.1, y, 0.1, d]] as const) diamond(ctx, o, a, b, e, f, c) }
  const write = (text: string, x: number, y: number, size: number, c: string) => blocks(text, (u, v) => diamond(ctx, o, x + u * size, y + v * size, size * CELDA.du, size * CELDA.dv, c))
  switch (def.id) {
    case "club":
      frame(ARENA.silla, LIME); write("LA SILLA", ARENA.silla.x + 0.4, ARENA.silla.y + ARENA.silla.d - 1.05, 0.13, "#ffb3d9")
      diamond(ctx, o, DANCE.x - 0.12, DANCE.y - 0.12, DANCE.w + 0.24, DANCE.d + 0.24, "#17131c")
      break
    case "recreativos": frame({ x: ARENA.colores.x - 0.1, y: ARENA.colores.y - 0.1, w: 8.2, d: 8.1 }, "#ffffff"); write("COLORES", ARENA.colores.x + 0.2, ARENA.colores.y - 0.9, 0.13, "#ffd23f"); break
    case "estadio": {
      const { x, y, w, d } = PITCH, WHITE = "#eafbe6"
      frame(PITCH, WHITE); diamond(ctx, o, x + w / 2 - 0.05, y, 0.1, d, WHITE)
      for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; diamond(ctx, o, x + w / 2 + Math.cos(t) * 1.5 - 0.06, y + d / 2 + Math.sin(t) * 1.5 - 0.06, 0.14, 0.14, WHITE) }
      for (const ax of [x, x + w - 2]) frame({ x: ax, y: y + 1.5, w: 2, d: 5 }, WHITE)
      break
    }
    case "gallinero": {
      // la calle del pato: ocho carriles, salida y meta
      const p = ARENA.pato
      for (let i = 0; i <= p.w; i++) diamond(ctx, o, p.x + i - 0.03, PATO.finish, 0.06, PATO.start - PATO.finish + 1, "#fff3d9")
      for (let i = 0; i < p.w * 2; i++) for (let j = 0; j < 2; j++) diamond(ctx, o, p.x + i / 2, PATO.finish - 0.5 + j / 2, 0.5, 0.5, (i + j) % 2 ? "#ffffff" : "#17131c")
      diamond(ctx, o, p.x, PATO.start - 0.1, p.w, 0.12, "#17131c"); write("SALIDA", p.x + 2, PATO.start + 1.15, 0.17, "#8a5a2c")
      break
    }
    case "azotea": write("TIBURONES", ARENA.tiburon.x + 1.6, POOL.y + POOL.d + 0.2, 0.15, "#e3123d"); write("TOBOGANES", 28.6, POOL.y + POOL.d + 0.2, 0.15, "#2478c4"); break
    case "gimnasio":
      frame({ x: ARENA.pintura.x - 0.1, y: ARENA.pintura.y - 0.1, w: 10.2, d: 10.2 }, "#6ad7ff"); frame({ x: ARENA.bomba.x - 0.1, y: ARENA.bomba.y - 0.1, w: 9.2, d: 9.2 }, "#ff8a3c")
      write("PINTURA", ARENA.pintura.x + 0.2, 13.3, 0.15, "#ff5fa8"); write("LA BOMBA", ARENA.bomba.x + 0.2, 12.3, 0.15, "#ff8a3c")
      break
    case "circuito": write("KARTS", 54.7, 22.8, 0.3, "#ffffff"); break
    case "playa": write("PLAYA", 53, 36.6, 0.24, "#c98a3c"); break
    case "nave": write("NAVE", 6, 99, 0.5, "#8a8593"); frame({ x: 4.6, y: 98, w: 10.4, d: 5.2 }, "#d9b53a"); break
    case "mercadillo": write("MERCADILLO", 57.5, 106.6, 0.16, "#b98f5a"); break
    case "feria": write("LABERINTO", 10, 51.3, 0.12, "#fffdf5")
  }
  if (def.walls) for (const t of [0.7, 0.4, 0.2]) {
    ctx.globalAlpha = 0.08
    fillPoly(ctx, [q(r.x, r.y), q(X, r.y), q(X, r.y + t), q(r.x + t, r.y + t)], "#000000")
    fillPoly(ctx, [q(r.x, r.y), q(r.x + t, r.y + t), q(r.x + t, Y), q(r.x, Y)], "#000000")
  }
  ctx.globalAlpha = 1
  return { canvas, x: x0, y: y0, w: w0, h: h0 }
}

/** Un ribete de dos hilos y esquinas que remata el suelo por dentro. */
const CENEFAS: Partial<Record<RoomId, string>> = { vestibulo: "#a3552f", cafeteria: "#7a3b22", tienda: "#ff9acb", cine: "#f2c14e", recreativos: "#6ad7ff", gimnasio: "#ffd23f", gallinero: "#fffdf5", club: "#d9ff6b", estadio: "#fffdf5", casa: "#fffdf5", discos: "#ffd23f", nave: "#d9ff6b" }
function cenefa(ctx: Ctx, o: Pt, r: Rect, c: string) {
  ctx.globalAlpha = 0.4
  for (const [k, g] of [[0.2, 0.1], [0.38, 0.04]] as const) for (const [x, y, w, d] of [[r.x + k, r.y + k, r.w - 2 * k, g], [r.x + k, r.y + r.d - k - g, r.w - 2 * k, g], [r.x + k, r.y + k + g, g, r.d - 2 * k - 2 * g], [r.x + r.w - k - g, r.y + k + g, g, r.d - 2 * k - 2 * g]] as const) diamond(ctx, o, x, y, w, d, c)
  ctx.globalAlpha = 0.6
  for (const [x, y] of [[r.x + 0.5, r.y + 0.5], [r.x + r.w - 0.9, r.y + 0.5], [r.x + 0.5, r.y + r.d - 0.9], [r.x + r.w - 0.9, r.y + r.d - 0.9]] as const) diamond(ctx, o, x, y, 0.4, 0.4, c)
  ctx.globalAlpha = 1
}
/** Puerta abierta con luz al otro lado, o las dos hojas del ascensor. */
function paintDoor(ctx: Ctx, corner: Pt, p: Portal) {
  const { side, along } = p.wall!, panel = (a: number, l: number, z: number, h: number, c: string) => wallPanel(ctx, corner, side, along + a, l, z, h, c)
  if (p.way === "ascensor") {
    panel(-0.12, 1.24, 0, 56, "#26232c"); panel(0, 1, 0, 50, "#8e939c"); panel(0.03, 0.45, 1, 48, "#c9ced8"); panel(0.52, 0.45, 1, 48, "#b3b9c6"); panel(0.36, 0.06, 6, 38, "#e6e9ef")
    panel(0.2, 0.6, 51, 4, "#d9ff6b"); panel(1.2, 0.18, 22, 9, "#26232c"); panel(1.25, 0.08, 25, 3, "#ffd23f")
    return
  }
  if (p.way === "metro") {
    // boca de azulejo con las escaleras hacia abajo
    panel(-0.24, 1.48, 0, 58, "#f4f1fb"); for (let z = 0; z < 56; z += 7) panel(-0.24, 1.48, z, 0.8, "#c9c2d8"); for (let i = 0; i < 5; i++) panel(-0.24 + i * 0.32, 0.04, 0, 56, "#c9c2d8"); panel(0, 1, 0, 40, "#2a2433"); for (let i = 0; i < 6; i++) panel(0.06, 0.88, 2 + i * 4, 1.6, shade("#b9b3c6", -0.1 * i)); panel(-0.24, 1.48, 42, 15, "#e3123d"); panel(-0.18, 1.36, 43.4, 12, "#fffdf5")
    ;["10001", "11011", "10101", "10001"].forEach((r, j) => [...r].forEach((v, i) => { if (v === "1") panel(0.2 + i * 0.12, 0.125, 52 - j * 2.3, 2.4, "#e3123d") }))
    return
  }
  const out = p.out ? roomDef(p.out.room) : null, glow = out?.walls?.[0] ?? out?.sky[0] ?? "#ffd27a"
  panel(-0.14, 1.28, 0, 54, "#3a2a22"); panel(0, 1, 0, 49, shade(glow, 0.12)); panel(0, 1, 0, 15, shade(glow, -0.3)); panel(0.12, 0.76, 15, 24, shade(glow, 0.35)); panel(0, 0.08, 0, 49, "#1d1420"); panel(-0.14, 1.28, 50, 4, "#f2c14e")
}
export const FILM = { along: 1.6, len: 12.8, z: 26, h: 80 }
function paintScreen(ctx: Ctx, corner: Pt) {
  const { along, len, z, h } = FILM, panel = (a: number, l: number, y: number, k: number, c: string) => wallPanel(ctx, corner, "right", a, l, y, k, c)
  // telones a los lados y marco dorado
  for (let i = 0; i < 5; i++) for (const a of [0.1 + i * 0.28, 16 - 0.1 - (i + 1) * 0.28]) panel(a, 0.28, 8, 104, i % 2 ? "#a3182f" : "#c22040")
  panel(along - 0.2, len + 0.4, z - 4, h + 8, "#f2c14e"); panel(along - 0.08, len + 0.16, z - 2, h + 4, "#0a0508")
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

function paintSea(ctx: Ctx, o: Pt) {
  const { x, y, w, d } = SEA, q = (a: number, b: number, z = 0) => at(o, a, b, z)
  fillPoly(ctx, [q(x, y), q(x + w, y), q(x + w, y, -5), q(x, y, -5)], "#c9a465"); fillPoly(ctx, [q(x, y), q(x, y + d), q(x, y + d, -5), q(x, y, -5)], "#b8935a")
  // la orilla: espuma y arena mojada
  for (let i = 0; i < w * 4; i++) { const k = 0.35 + Math.sin(i * 0.9) * 0.18; diamond(ctx, o, x + i / 4, y - k, 0.27, k, "#dcb97c"); diamond(ctx, o, x + i / 4, y, 0.27, 0.25 + Math.sin(i * 0.7 + 1) * 0.12, "#e6faff", -4) }
  for (let i = 0; i < d * 4; i++) { const k = 0.35 + Math.cos(i * 0.8) * 0.18; diamond(ctx, o, x - k, y + i / 4, k, 0.27, "#dcb97c"); diamond(ctx, o, x, y + i / 4, 0.25 + Math.cos(i * 0.6) * 0.12, 0.27, "#e6faff", -4) }
  // y por delante cae en cascada
  for (let i = 0; i < w * 4; i++) fillPoly(ctx, [q(x + i / 4, y + d, -5), q(x + (i + 1) / 4, y + d, -5), q(x + (i + 1) / 4, y + d, -20), q(x + i / 4, y + d, -20)], ["#2fb2d6", "#5fcbe6", "#1c9cc2"][(i * 5) % 3]!)
  for (let i = 0; i < d * 4; i++) fillPoly(ctx, [q(x + w, y + i / 4, -5), q(x + w, y + (i + 1) / 4, -5), q(x + w, y + (i + 1) / 4, -20), q(x + w, y + i / 4, -20)], ["#1c8fb3", "#49b8d6", "#177f9f"][(i * 5) % 3]!)
}

/** La grada de animación: un graderío bajo de cemento, con su bordillo pintado y el sitio de cada cual. */
function paintStage(ctx: Ctx, o: Pt) {
  const s = STAGE
  box(ctx, o, s.x, s.y, 0, s.w, s.d, STAGE_Z, C("#8f8aa3"))
  for (let y = 0; y < s.d; y++) for (let x = 0; x < s.w; x++) { diamond(ctx, o, s.x + x + 0.03, s.y + y + 0.03, 0.94, 0.94, shade((x + y) % 2 ? "#a7a2b8" : "#9d98b0", 0), STAGE_Z); if (x % 5 !== 2) diamond(ctx, o, s.x + x + 0.2, s.y + y + 0.3, 0.6, 0.4, x < 5 ? "#3fb8ff" : "#ff5fa8", STAGE_Z) }
  diamond(ctx, o, s.x, s.y + s.d - 0.14, s.w, 0.14, "#ffd23f", STAGE_Z)
}
/** El corral: carriles rastrillados, paja suelta y un tablón de salida. */
function paintCorral(ctx: Ctx, o: Pt) {
  const p = ARENA.pato, largo = PATO.start - PATO.finish, r = (n: number) => { const v = Math.sin(n * 91.7) * 4375.5; return v - Math.floor(v) }
  for (let i = 0; i < p.w; i++) for (let k = 1; k < 6; k++) { const x = p.x + i + k / 6; let a = at(o, x, PATO.finish + 0.6); for (let y = 0.9; y <= largo; y += 0.35) { const b = at(o, x + Math.sin(y * 1.9 + i) * 0.05, PATO.finish + y); hair(ctx, a, b, k % 2 ? "#c09b69" : "#e8cda0"); a = b } }
  for (let i = 0; i < 150; i++) { const x = 1 + r(i) * 9.8, y = 16.2 + r(i + 200) * 19.4, l = r(i + 400) * 0.36 - 0.18; hair(ctx, at(o, x, y), at(o, x + 0.2, y + l), i % 3 ? "#f2d06b" : "#c99a3a") }
  for (let k = 0; k < 3; k++) { diamond(ctx, o, p.x - 0.1, PATO.start + 0.02 + k * 0.32, p.w + 0.2, 0.3, ["#b87a45", "#a96d3b", "#b87a45"][k]!); for (let i = 0; i < 5; i++) { const q = at(o, p.x + 0.3 + i * 1.85, PATO.start + 0.17 + k * 0.32); dot(ctx, q.x, q.y, "#5e3a1e") } }
}
/** El gimnasio: líneas de cancha, un lienzo de verdad para Pintura y colchonetas para La Bomba. */
function paintGimnasio(ctx: Ctx, o: Pt, r: Rect) {
  const linea = (x: number, y: number, w: number, d: number, c: string) => diamond(ctx, o, x, y, w, d, c), Q = (x: number, y: number, z = 0) => at(o, x, y, z)
  for (const [x, y, w, d] of [[r.x + 0.6, 1.2, r.w - 1.2, 0.09], [r.x + 0.6, 13.9, r.w - 1.2, 0.09], [r.x + 0.6, 1.2, 0.09, 12.7], [r.x + r.w - 0.69, 1.2, 0.09, 12.7]] as const) linea(x, y, w, d, "#fffdf5")
  linea(58.45, 1.2, 0.09, 12.7, "#e3123d"); for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283; linea(58.45 + Math.cos(a) * 1.3, 7.5 + Math.sin(a) * 1.3, 0.12, 0.12, "#e3123d") }
  // el lienzo: tela con caída, pliegues y manchas secas
  const a = ARENA.pintura
  fillPoly(ctx, [Q(a.x - 0.35, a.y - 0.3), Q(a.x + a.w + 0.3, a.y - 0.35), Q(a.x + a.w + 0.35, a.y + a.d + 0.3), Q(a.x - 0.3, a.y + a.d + 0.35)], "#b8ad9a")
  fillPoly(ctx, [Q(a.x - 0.25, a.y - 0.25, 1), Q(a.x + a.w + 0.25, a.y - 0.25, 1), Q(a.x + a.w + 0.25, a.y + a.d + 0.25, 1), Q(a.x - 0.25, a.y + a.d + 0.25, 1)], "#f6efe0")
  for (let i = 1; i < 5; i++) { linea(a.x + i * 2, a.y - 0.2, 0.04, a.d + 0.4, "#e0d6c2"); linea(a.x - 0.2, a.y + i * 2, a.w + 0.4, 0.04, "#e0d6c2") }
  const mancha = (x: number, y: number, k: number, c: string) => { const p = Q(x, y, 1); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(p.x, p.y, 7 * k, 3.6 * k, 0, 0, 7); ctx.fill(); for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(p.x + Math.cos(i * 1.1 + x) * 11 * k, p.y + Math.sin(i * 1.1 + x) * 5.4 * k, 1.5 * k, k, 0, 0, 7); ctx.fill() } }
  ctx.globalAlpha = 0.5; [[1.6, 2, 1.1, 0], [7.8, 1.5, 0.8, 1], [4.6, 4.8, 1.3, 2], [8.4, 6.4, 1, 3], [2.2, 7.6, 0.9, 4], [6, 8.6, 1.1, 5], [3.4, 1.2, 0.6, 3]].forEach(([x, y, k, c]) => mancha(a.x + x!, a.y + y!, k!, ["#ff5fa8", "#3fb8ff", "#ffd23f", "#36b37e", "#ff8a3c", "#7b4bc4"][c!]!)); ctx.globalAlpha = 1
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) { const cx = a.x + (x ? a.w + 0.25 : -0.25), cy = a.y + (y ? a.d + 0.25 : -0.25), dx = x ? -0.9 : 0.9, dy = y ? -0.9 : 0.9; fillPoly(ctx, [Q(cx + dx, cy, 1), Q(cx, cy + dy, 1), Q(cx + dx * 0.72, cy + dy * 0.72, 2)], "#d3c6ad") }
  // colchonetas de tres en tres
  const b = ARENA.bomba
  for (let i = 0; i < 9; i++) { const x = b.x + (i % 3) * 3, y = b.y + Math.floor(i / 3) * 3, c = i % 2 ? "#3f7fb8" : "#e2703a"; box(ctx, o, x + 0.03, y + 0.03, 0, 2.94, 2.94, 1.4, C(shade(c, -0.1))); diamond(ctx, o, x + 0.16, y + 0.16, 2.68, 2.68, c, 1.4); for (const [u, v] of [[0.75, 0.75], [2.25, 0.75], [0.75, 2.25], [2.25, 2.25], [1.5, 1.5]] as const) { const p = Q(x + u, y + v, 1.4); dot(ctx, p.x, p.y, shade(c, -0.35)) } }
}
/** Lo que no pisa suelo, o ya trae su sombra. */
const SIN_SOMBRA = new Set(["cama", "muro", "suelo", "flotador", "poste", "premio", "gaviota", "arco", "cohetes"])
/** Una misma sombra de contacto bajo cada objeto: lo clava al suelo en todas las salas. */
function sombras(ctx: Ctx, o: Pt, items: readonly Item[]) {
  for (const it of items) {
    if (it.flat || SIN_SOMBRA.has(it.kind) || !(it.kind in cosas || it.kind in muebles || it.kind in own) || isWater(it.x, it.y)) continue
    const w = it.w ?? 1, d = it.d ?? 1, z = groundZ(it.x, it.y)
    ctx.globalAlpha = 0.12
    for (const g of [0.16, 0.04]) diamond(ctx, o, it.x + 0.04 - g / 2, it.y + 0.06 - g / 2, w + g + 0.1, d + g + 0.04, "#0b0614", z)
  }
  ctx.globalAlpha = 1
}
