/** Los trabajos del hotel. Son turnos cortos: siempre hay algo que hacer con las manos. */
import { hops, PUBLIC_ROOMS, type RoomId } from "./salas.ts"

export type Job = "camarero" | "botones" | "limpieza" | "discos" | "luces" | "bolera" | "puesto"
export type Shift = { job: Job; left: number; done: number; miss: number; pay: number; /** Botones: a dónde va la maleta. */ to?: RoomId }
export const JOBS: Record<Job, { name: string; where: RoomId[]; line: string; how: string; time: number; /** Lo que suele salir de un turno normal. */ suele: number; /** Fichas por encargo. */ paga?: number; /** Se hace de cerca, con las manos. */ mano?: boolean }> = {
  camarero: { name: "Barra de la cafetería", where: ["cafeteria"], line: "Sirve a cada mesa lo que pide", how: "Mira qué piden, coge ese vaso en la barra y toca a quien lo espera.", time: 75, suele: 24 },
  botones: { name: "Botones", where: ["vestibulo"], line: "Lleva maletas a otras plantas", how: "Lleva la maleta a la sala del cartel antes de que se acabe el tiempo. Sin mapa: puertas, ascensor, barras y tubos.", time: 0, suele: 35 },
  limpieza: { name: "Limpieza", where: ["feria", "playa"], line: "Recoge lo que ha dejado la gente", how: "Pasa por encima de cada cosa tirada. Son doce.", time: 60, suele: 20 },
  discos: { name: "Dependiente de discos", where: ["discos"], line: "Encuentra la portada que te piden", how: "Te describen un disco a medias. Toca esa portada en la cubeta.", time: 75, suele: 24, paga: 2, mano: true },
  luces: { name: "Luces de la nave", where: ["nave"], line: "Repite el juego de focos", how: "Mira en qué orden se encienden los focos y tócalos igual. Cada vez, uno más.", time: 80, suele: 24, paga: 4, mano: true },
  bolera: { name: "Mecánico de la bolera", where: ["bolera"], line: "Pon los bolos de pie a tiempo", how: "La máquina se ha roto. Toca cada bolo tumbado antes de que llegue la bola.", time: 70, suele: 27, paga: 3, mano: true },
  puesto: { name: "Puesto del mercadillo", where: ["mercadillo"], line: "Regatea y vende a tiempo", how: "Cada cliente va subiendo su oferta. Toca su mano para cerrar el trato antes de que se harte.", time: 75, suele: 40, paga: 4, mano: true },
}
export const LITTER = 12
export const BAGS = 3
const others = (from: RoomId) => PUBLIC_ROOMS.filter((r) => r.id !== from && r.id !== "vestibulo" && hops(from, r.id) >= 1)
/** Destino de la maleta y segundos para llegar. */
export function nextBag(from: RoomId, rnd: () => number): { to: RoomId; time: number } {
  const list = others(from), to = list[Math.floor(rnd() * list.length)]!.id
  return { to, time: 26 + 13 * hops(from, to) }
}
export function startShift(job: Job, from: RoomId, rnd = Math.random): Shift {
  const s: Shift = { job, left: JOBS[job].time, done: 0, miss: 0, pay: 0 }
  if (job === "botones") { const b = nextBag(from, rnd); s.left = b.time; s.to = b.to }
  return s
}
/** Encargo cumplido: suma su paga. Con las maletas, además, sale la siguiente. */
export function serveOne(s: Shift, at: RoomId, rnd = Math.random, paga?: number): Shift {
  const done = s.done + 1
  if (s.job === "botones") {
    const next = nextBag(at, rnd), pay = s.pay + 9
    return done >= BAGS ? { ...s, done, pay: pay + 8, left: 0, to: undefined } : { ...s, done, pay, left: next.time, to: next.to }
  }
  if (s.job === "limpieza") return { ...s, done, pay: s.pay + 1 + (done === LITTER ? 8 : 0), left: done === LITTER ? 0 : s.left }
  return { ...s, done, pay: s.pay + (paga ?? JOBS[s.job].paga ?? 3) }
}
/** Cada cliente: qué quiere (0 a 3) y cuánta paciencia le queda. */
export type Client = { seat: number; want: number; wait: number }
export const PATIENCE = 24
