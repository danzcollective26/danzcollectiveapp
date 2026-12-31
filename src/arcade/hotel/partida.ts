/**
 * Los juegos de grupo. Reglas puras, sin red ni dibujo.
 * Cada sala tiene los suyos y hay una partida a la vez; solo la persona anfitriona avanza el reloj y el resto recibe la foto.
 *
 * Fases: en cada juego "music" es el rato tranquilo y "stop" el momento de actuar.
 */
import { inside, type Rect, type XY } from "./plano.ts"

export type Kind = "silla" | "colores" | "tiburon" | "pato" | "karts" | "bomba" | "pintura" | "futbol" | "bolos"
export const KINDS: Kind[] = ["silla", "colores", "tiburon", "pato", "karts", "bomba", "pintura", "futbol", "bolos"]
export type Phase = "idle" | "lobby" | "ready" | "music" | "stop" | "out" | "win"
export type Seat = { id: string; name: string; bot: boolean; alive: boolean; chair: number | null }
export type Partida = { kind: Kind; seed: number; phase: Phase; t: number; round: number; chairs: number[]; seats: Seat[]; champ: string | null; ends: number; /** Partida de prueba: se completa con bots y se avisa. */ bots: boolean; /** Quienes se han apuntado a la siguiente. */ next: Fila[] }
export type Fila = { id: string; name: string }
export type Bot = { id: string; name: string }
/** Lo que el reloj necesita saber de la sala. */
export type Mundo = { rnd: () => number; house?: Bot[]; tile?: (id: string) => XY | null; progress?: (id: string) => number; /** Ha llegado a donde iba. */ quieto?: (id: string) => boolean }

export const MAX_SEATS = 8
/** Con bots se completa hasta cuatro; sin ellos hacen falta dos personas. */
export const MIN_SEATS = 4
export const MIN_PEOPLE = 2
export const MAX_ROUND = 40
export const TIMES = { lobby: 30_000, probe: 9_000, ready: 3_200, stop: 6_000, out: 2_600, win: 8_000, /** Entre una partida y la siguiente, con la gente ya apuntada. */ otra: 10_000, otraBots: 4_000 }

// ---------- dónde se juega ----------
export const ARENA: Record<Kind, Rect> = {
  silla: { x: 9, y: 6, w: 7, d: 8 },
  colores: { x: 19, y: 8, w: 8, d: 8 },
  tiburon: { x: 17, y: 23, w: 8, d: 8 },
  pato: { x: 2, y: 19, w: 8, d: 16 },
  karts: { x: 47, y: 15, w: 24, d: 21 },
  bomba: { x: 60, y: 3, w: 9, d: 9 },
  pintura: { x: 47, y: 3, w: 10, d: 10 },
  futbol: { x: 30, y: 7, w: 14, d: 8 },
  bolos: { x: 23, y: 104, w: 16, d: 1 },
}
/** Orden en que se ponen las sillas: repartidas, para que ningún lado salga ganando. */
export const CHAIR_ORDER = [1, 6, 3, 4, 0, 7, 2, 5]
export const CHAIRS = CHAIR_ORDER.length
/** Sillas en dos filas y el camino de baldosas que las rodea. */
export const CHAIR_TILES = Array.from({ length: CHAIRS }, (_, i) => ({ x: i < 4 ? 11 : 13, y: 8 + (i % 4) }))
export const RING: XY[] = [
  ...Array.from({ length: 4 }, (_, i) => ({ x: 10 + i, y: 7 })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 14, y: 7 + i })),
  ...Array.from({ length: 4 }, (_, i) => ({ x: 14 - i, y: 12 })),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 10, y: 12 - i })),
]
export const RING_SPEED = 2.7
export const PATO = { start: 33, finish: 20, speed: 2.4, grace: 480 }
export const PATO_LEN = PATO.start - PATO.finish

/** Sitio de cada persona al empezar. */
export function spotOf(s: Partida, id: string): XY | null {
  const i = s.seats.findIndex((p) => p.id === id)
  if (i < 0) return null
  const a = ARENA[s.kind]
  if (s.kind === "silla") return s.phase === "lobby" ? RING[Math.floor((i * RING.length) / MAX_SEATS)]! : ringAt(s, id, 0)
  if (s.kind === "pato") return { x: a.x + i, y: PATO.start }
  // cada cual en su pista
  if (s.kind === "bolos") return { x: a.x + i * 2, y: a.y }
  if (s.kind === "karts") return { x: 57 - Math.floor(i / 4), y: 17 + (i % 4) }
  if (s.kind === "pintura") return [{ x: 0, y: 0 }, { x: 9, y: 9 }, { x: 9, y: 0 }, { x: 0, y: 9 }, { x: 4, y: 0 }, { x: 5, y: 9 }, { x: 0, y: 5 }, { x: 9, y: 4 }].map((q) => ({ x: a.x + q.x, y: a.y + q.y }))[i]!
  // cada equipo en su campo, mirando a la portería contraria
  if (s.kind === "futbol") { const k = Math.floor(i / 2), left = i % 2 === 0; return { x: left ? a.x + 4 - (k % 2) * 2 : a.x + a.w - 5 + (k % 2) * 2, y: a.y + 1 + k * 2 - (k > 1 ? 1 : 0) } }
  return { x: a.x + 1 + (i % 4) * 2, y: a.y + 2 + Math.floor(i / 4) * 3 }
}

// ---------- lista y arranque ----------
export const createPartida = (champ: string | null = null): Partida => ({ kind: "silla", seed: 0, phase: "idle", t: 0, round: 0, chairs: [], seats: [], champ, ends: 0, bots: false, next: [] })
const go = (s: Partida, phase: Phase, ends: number, more: Partial<Partida> = {}): Partida => ({ ...s, phase, t: 0, ends, ...more })
export const alive = (s: Partida) => s.seats.filter((p) => p.alive)
export const running = (s: Partida) => s.phase !== "idle" && s.phase !== "lobby"

export function openPartida(s: Partida, kind: Kind = "silla", seed = 0, bots = false): Partida {
  return s.phase === "idle" ? go(s, "lobby", bots ? TIMES.probe : TIMES.lobby, { kind, seed, bots, round: 0, chairs: [], seats: [] }) : s
}

export function joinPartida(s: Partida, id: string, name: string, bot = false): Partida {
  if (s.phase !== "lobby" || s.seats.length >= MAX_SEATS || s.seats.some((p) => p.id === id)) return s
  return { ...s, seats: [...s.seats, { id, name, bot, alive: true, chair: null }] }
}

/** Se apunta a la siguiente, o se borra. Vale mientras hay partida y también si la lista de esta ya está llena. */
export function nextPartida(s: Partida, id: string, name: string, on: boolean): Partida {
  const yo = s.next.some((p) => p.id === id)
  if (on === yo || (on && (s.next.length >= MAX_SEATS || !(running(s) || (s.phase === "lobby" && s.seats.length >= MAX_SEATS && !s.seats.some((p) => p.id === id)))))) return s
  const next = on ? [...s.next, { id, name }] : s.next.filter((p) => p.id !== id)
  // si repite todo el mundo no se espera más
  const ya = s.phase === "win" && s.seats.every((p) => p.bot || !p.alive || next.some((q) => q.id === p.id))
  return { ...s, next, ends: ya ? Math.min(s.ends, s.t + 900) : s.ends }
}
/** Al acabar: con gente apuntada se abre otra lista ya hecha; si no, la sala queda libre. */
function otraVez(s: Partida, rnd: () => number): Partida {
  if (!s.next.length) return createPartida(s.champ)
  const solo = s.next.length < MIN_PEOPLE, bots = s.bots && solo
  return go(s, "lobby", bots ? TIMES.otraBots : solo ? TIMES.lobby : TIMES.otra, { bots, seed: Math.floor(rnd() * 1e9), round: 0, chairs: [], seats: s.next.map((p) => ({ ...p, bot: false, alive: true, chair: null })), next: [] })
}

/** Alguien se va (o se le corta): deja de contar y suelta la silla. */
export function leavePartida(was: Partida, id: string): Partida {
  const s = was.next.some((p) => p.id === id) ? { ...was, next: was.next.filter((p) => p.id !== id) } : was
  if (s.phase === "idle" || !s.seats.some((p) => p.id === id)) return s
  if (s.phase === "lobby") { const seats = s.seats.filter((p) => p.id !== id); return seats.some((p) => !p.bot) ? { ...s, seats } : createPartida(s.champ) }
  return { ...s, seats: s.seats.map((p) => (p.id === id ? { ...p, alive: false, chair: null } : p)) }
}

export const people = (s: Partida) => s.seats.filter((p) => !p.bot).length
export const canStart = (s: Partida) => s.phase === "lobby" && people(s) >= (s.bots ? 1 : MIN_PEOPLE)
/** Cierra la lista y coloca la primera ronda. Los bots solo entran si la partida es de prueba. */
export function startPartida(s: Partida, house: Bot[]): Partida {
  if (s.phase !== "lobby") return s
  if (!canStart(s)) return createPartida(s.champ)
  let next = s
  if (s.bots) for (const bot of house) if (next.seats.length < MIN_SEATS) next = joinPartida(next, bot.id, bot.name, true)
  return s.kind === "silla" ? nextChairs(next) : go(next, "ready", TIMES.ready, { round: 1, chairs: s.kind === "futbol" ? [0, 0] : s.kind === "bolos" ? next.seats.map(() => 0) : [] })
}

// ---------- la silla ----------
function nextChairs(s: Partida): Partida {
  // con mucha gente se van de dos en dos, para que nadie espere media partida mirando
  const n = alive(s).length, quita = n >= 6 ? 2 : 1
  return go(s, "ready", TIMES.ready, { round: s.round + 1, chairs: CHAIR_ORDER.slice(0, n - quita).sort((a, b) => a - b), seats: s.seats.map((p) => ({ ...p, chair: null })) })
}
export const freeChairs = (s: Partida) => s.chairs.filter((c) => !s.seats.some((p) => p.chair === c))

/** Quien llega primero se la queda. Solo vale con la música parada. */
export function claimChair(s: Partida, id: string, chair: number): Partida {
  const me = s.seats.find((p) => p.id === id)
  if (s.kind !== "silla" || s.phase !== "stop" || !me?.alive || me.chair !== null || !freeChairs(s).includes(chair)) return s
  const next = { ...s, seats: s.seats.map((p) => (p.id === id ? { ...p, chair } : p)) }
  return freeChairs(next).length ? next : keep(next, (p) => p.chair !== null)
}

/** Siguen quienes cumplen. Si no cumple nadie, la ronda se repite sin echar a nadie. */
function keep(s: Partida, ok: (p: Seat) => boolean): Partida {
  const some = alive(s).some(ok)
  return go(s, "out", TIMES.out, some ? { seats: s.seats.map((p) => ({ ...p, alive: p.alive && ok(p) })) } : {})
}

/** Punto del corro para quien juega, según lo que lleva sonando la música. */
export function ringAt(s: Partida, id: string, t: number): (XY & { dx: number; dy: number }) | null {
  const list = alive(s), i = list.findIndex((p) => p.id === id)
  if (i < 0) return null
  const where = ((i * RING.length) / list.length + (t / 1000) * RING_SPEED) % RING.length
  const a = RING[Math.floor(where)]!, b = RING[(Math.floor(where) + 1) % RING.length]!, k = where % 1
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: b.x - a.x, dy: b.y - a.y }
}

// ---------- colores y tiburones: hay baldosas buenas y malas ----------
export const COLORS = [
  { name: "Rosa", hex: "#ff5fa8", mark: "●" }, { name: "Azul", hex: "#3fb8ff", mark: "■" }, { name: "Amarillo", hex: "#ffd23f", mark: "▲" },
  { name: "Verde", hex: "#5fd35a", mark: "✚" }, { name: "Naranja", hex: "#ff8a3c", mark: "◆" },
]
const SIDE = 8
const mix = (...n: number[]) => { let h = 2166136261; for (const v of n) { h = Math.imul(h ^ (v + 0x9e37), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15 } return h >>> 0 }
const shuffled = (n: number, ...seed: number[]) => Array.from({ length: n }, (_, i) => ({ i, h: mix(...seed, i) })).sort((a, b) => a.h - b.h || a.i - b.i).map((v) => v.i)
/** Tiempo para llegar a un sitio bueno: cada ronda, menos. */
export const dangerTime = (round: number) => Math.max(1_700, 3_200 - 200 * round)

export type Board = { target: number; tiles: Int8Array; rows: number[]; cols: number[] }
let memo: { key: string; board: Board } | null = null
/** El tablero de la ronda sale de la semilla: todas las pantallas ven el mismo sin enviarlo. */
export function boardOf(s: Partida): Board {
  const key = `${s.kind}:${s.seed}:${s.round}`
  if (memo?.key === key) return memo.board
  const board: Board = { target: 0, tiles: new Int8Array(SIDE * SIDE).fill(-1), rows: [], cols: [] }
  if (s.kind === "colores") {
    // de cada color hay las mismas baldosas; con las rondas hay menos y el resto se apaga
    const each = Math.max(2, 13 - s.round)
    board.target = mix(s.seed, s.round, 77) % COLORS.length
    shuffled(SIDE * SIDE, s.seed, s.round).slice(0, each * COLORS.length).forEach((t, i) => { board.tiles[t] = i % COLORS.length })
  } else {
    // cada tiburón se lleva una fila o una columna entera; siempre queda agua tranquila
    board.rows = shuffled(SIDE, s.seed, s.round, 1).slice(0, Math.min(6, 2 + Math.ceil(s.round / 2)))
    board.cols = shuffled(SIDE, s.seed, s.round, 2).slice(0, Math.min(5, Math.floor(s.round / 2)))
  }
  memo = { key, board }
  return board
}
/** ¿Se salva quien esté en esa baldosa? */
export function safeAt(s: Partida, at: XY | null): boolean {
  const a = ARENA[s.kind]
  if (!at || !inside(a, at.x, at.y)) return false
  const b = boardOf(s), x = at.x - a.x, y = at.y - a.y
  return s.kind === "colores" ? b.tiles[y * SIDE + x] === b.target : !b.rows.includes(y) && !b.cols.includes(x)
}
export function safeTiles(s: Partida): XY[] {
  const a = ARENA[s.kind]
  return Array.from({ length: a.w * a.d }, (_, i) => ({ x: a.x + (i % a.w), y: a.y + Math.floor(i / a.w) })).filter((t) => safeAt(s, t))
}

// ---------- la bomba ----------
/** chairs[0] es el sitio de quien la lleva. */
export const holderOf = (s: Partida): Seat | null => (s.kind === "bomba" && s.phase === "music" ? s.seats[s.chairs[0] ?? -1] ?? null : null)
export function passBomb(s: Partida, from: string, to: string): Partida {
  const i = s.seats.findIndex((p) => p.id === to && p.alive)
  return holderOf(s)?.id === from && i >= 0 && from !== to ? { ...s, chairs: [i] } : s
}
const lightBomb = (s: Partida, rnd: () => number, round: number): Partida => {
  const list = alive(s), who = list[Math.floor(rnd() * list.length)]!
  return go(s, "music", 7_000 + Math.floor(rnd() * 7_000), { round, chairs: [s.seats.indexOf(who)] })
}

// ---------- carreras ----------
export const PAINT_TIME = 30_000
/** Llega a la meta: El Pato y los karts. */
export const raceWin = (s: Partida, id: string): Partida => ((s.kind === "pato" || s.kind === "karts") && running(s) && s.phase !== "win" && s.seats.some((p) => p.id === id && p.alive) ? go(s, "win", TIMES.win, { champ: id }) : s)

// ---------- fútbol ----------
export const MATCH_TIME = 90_000
export const GOALS = 5
/** Los pares atacan hacia un lado y los impares hacia el otro. chairs guarda el marcador. */
export const teamOf = (s: Partida, id: string): 0 | 1 | null => { const i = s.seats.findIndex((p) => p.id === id); return i < 0 ? null : ((i % 2) as 0 | 1) }
/** Equipo que va ganando; null si hay empate. */
export const leading = (s: Partida): 0 | 1 | null => { const [a = 0, b = 0] = s.chairs; return a === b ? null : a > b ? 0 : 1 }
const finish = (s: Partida, side = leading(s)): Partida => go(s, "win", TIMES.win, { champ: side === null ? null : (s.seats.find((p, i) => i % 2 === side && p.alive && !p.bot) ?? s.seats.find((p, i) => i % 2 === side && p.alive))?.id ?? null })
export function goalFor(s: Partida, side: 0 | 1): Partida {
  if (s.kind !== "futbol" || s.phase !== "music") return s
  const chairs = [...s.chairs]; chairs[side] = Math.min(GOALS, (chairs[side] ?? 0) + 1)
  const next = { ...s, chairs }
  return chairs[side]! >= GOALS ? finish(next, side) : next
}
/** ¿Ha ganado esta persona? En el fútbol gana el equipo entero. */
export const wonBy = (s: Partida, id: string) => s.phase === "win" && (s.kind === "futbol" ? teamOf(s, id) !== null && teamOf(s, id) === leadOf(s) : s.champ === id)
const leadOf = (s: Partida) => (s.champ ? teamOf(s, s.champ) : null)

// ---------- bolos ----------
/** Tres turnos de dos bolas, todo el mundo a la vez y cada cual en su pista. Si hay empate arriba, se tira otro. */
export const BOLOS = { rondas: 3, tope: 6, turno: 24_000, premio: 5, medio: 3 }
/** En `chair` se guarda el turno: null sin tirar, de 0 a 9 lo que cayó con la primera, y HECHO al acabar. En `chairs`, los puntos. */
export const HECHO = 10
/** Alguien ha tirado y han caído n. Un pleno son 15; tirarlos todos en dos veces, 13. */
export function tiroBolos(s: Partida, id: string, n: number): Partida {
  const i = s.seats.findIndex((p) => p.id === id), me = s.seats[i]
  if (s.kind !== "bolos" || s.phase !== "music" || !me?.alive || me.chair === HECHO || !Number.isInteger(n) || n < 0 || n > 10 - (me.chair ?? 0)) return s
  const all = (me.chair ?? 0) + n === 10, points = n + (all ? (me.chair === null ? BOLOS.premio : BOLOS.medio) : 0)
  const chairs = [...s.chairs]; chairs[i] = (chairs[i] ?? 0) + points
  const seats = s.seats.map((p, k) => (k === i ? { ...p, chair: me.chair !== null || all ? HECHO : n } : p)), next = { ...s, seats, chairs }
  // cuando ya ha tirado todo el mundo no se espera al reloj: solo a que caigan los bolos
  return alive(next).every((p) => p.chair === HECHO) ? { ...next, ends: Math.min(next.ends, next.t + 2_600) } : next
}
const cabeza = (s: Partida) => { const live = s.seats.map((p, i) => ({ id: p.id, v: p.alive ? s.chairs[i] ?? 0 : -1 })).sort((a, b) => b.v - a.v); return { id: live[0]!.id, empate: live[1]?.v === live[0]!.v } }

// ---------- reloj ----------
export function tickPartida(s: Partida, dt: number, m: Mundo): Partida {
  if (s.phase === "idle") return s
  const { rnd } = m, now = { ...s, t: s.t + dt }, due = now.t >= s.ends
  if (running(s) && s.phase !== "win") {
    const left = alive(s)
    if (!left.length) return otraVez(s, rnd)
    // si solo queda la casa, no se hace esperar a nadie: se corona a quien siga
    const onlyHouse = !left.some((p) => !p.bot)
    if (s.kind === "futbol") {
      // un equipo se ha quedado sin nadie: gana el otro
      const on = [0, 1].map((k) => s.seats.some((p, i) => p.alive && i % 2 === k))
      if (onlyHouse || !on[0] || !on[1]) return finish(s, onlyHouse ? undefined : on[0] ? 0 : 1)
    } else if (left.length === 1 || onlyHouse) if (s.phase !== "out" || due) return go(s, "win", TIMES.win, { champ: left[Math.floor(rnd() * left.length)]!.id })
  }
  // quien llevaba la bomba se ha ido: pasa a otra persona
  if (s.kind === "bomba" && s.phase === "music" && !holderOf(s)?.alive) return lightBomb(s, rnd, s.round)
  // ya está todo el mundo a salvo: no se espera al reloj
  if ((s.kind === "colores" || s.kind === "tiburon") && s.phase === "stop" && now.t > 700 && m.quieto && alive(s).every((p) => m.quieto!(p.id) && safeAt(s, m.tile?.(p.id) ?? null))) return keep(now, () => true)
  if (!due) return now
  if (s.phase === "lobby") return startPartida(s, m.house ?? [])
  if (s.phase === "win") return otraVez(s, rnd)
  const best = () => alive(s).map((p) => ({ id: p.id, v: (m.progress?.(p.id) ?? 0) + rnd() * 0.01 })).sort((a, b) => b.v - a.v)[0]!.id
  if (s.kind === "bolos") {
    if (s.phase === "music") return go(s, "out", 2_400)
    const first = s.phase === "ready", top = cabeza(s)
    if (!first && s.round >= BOLOS.rondas && (!top.empate || s.round >= BOLOS.tope)) return go(s, "win", TIMES.win, { champ: top.id })
    return go(s, "music", BOLOS.turno, { round: first ? 1 : s.round + 1, seats: s.seats.map((p) => ({ ...p, chair: null })) })
  }
  if (s.round >= MAX_ROUND - 1) return go(s, "win", TIMES.win, { champ: best() })
  if (s.kind === "futbol") return s.phase === "ready" ? go(s, "music", MATCH_TIME) : finish(s)
  if (s.kind === "karts" || s.kind === "pintura") return s.phase === "ready" ? go(s, "music", s.kind === "karts" ? 59_000 : PAINT_TIME) : go(s, "win", TIMES.win, { champ: best() })
  if (s.kind === "bomba") {
    if (s.phase === "ready") return lightBomb(s, rnd, s.round)
    if (s.phase === "music") { const h = s.chairs[0]; return go(s, "out", TIMES.out, { seats: s.seats.map((p, i) => (i === h ? { ...p, alive: false } : p)) }) }
    return lightBomb(s, rnd, s.round + 1)
  }
  if (s.kind === "silla") switch (s.phase) {
    case "ready": return go(s, "music", 3_500 + Math.floor(rnd() * 6_000))
    case "music": return go(s, "stop", TIMES.stop)
    case "stop": return keep(s, (p) => p.chair !== null)
    default: return nextChairs(s)
  }
  if (s.kind === "pato") return s.phase === "music" ? go(s, "stop", 1_500 + Math.floor(rnd() * 1_300)) : go(s, "music", 1_300 + Math.floor(rnd() * 2_600), { round: s.phase === "stop" ? s.round + 1 : s.round })
  switch (s.phase) {
    case "ready": return go(s, "music", 1_500)
    case "music": return go(s, "stop", dangerTime(s.round))
    case "stop": return keep(s, (p) => safeAt(s, m.tile?.(p.id) ?? null))
    default: return go(s, "music", 1_300 + Math.floor(rnd() * 900), { round: s.round + 1 })
  }
}
