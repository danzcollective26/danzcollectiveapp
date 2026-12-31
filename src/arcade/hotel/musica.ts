/**
 * La música del hotel, escrita en notas y sin archivos. Aquí solo se decide QUÉ suena en cada paso; quien lo toca es
 * sonido.ts. Cada pieza tiene ocho bloques (entrada, cuerpo, bajada, vuelta…), así que tarda unos dos minutos en repetirse.
 */
type Paso = number | null
const _ = null
/** Cómo va la sala: a su aire, esperando a que empiece una partida, jugando o en el tramo final. */
export type Nivel = "libre" | "espera" | "partida" | "final"
export type Suceso =
  | { que: "bombo"; vol: number }
  | { que: "aire"; len: number; hp: number; vol: number }
  | { que: "tono"; hz: number; len: number; tipo: OscillatorType; vol: number; corte: number; q: number }

type Melodia = { a: Paso[]; b: Paso[]; tipo: OscillatorType; oct: number; vol: number; largo: number }
type Estilo = {
  bpm: number; root: number; /** Para que todas suenen igual de fuerte en un móvil. */ vol: number
  /** Semicorcheas por compás (12, un vals) y compases por bloque. */ pasos?: number; bloque?: number
  /** Cuánto se retrasan las semicorcheas impares. */ swing?: number
  kick: number[]; hat: number[]; open?: number[]; clap?: number[]
  /** Semitonos desde la nota base. Un bajo y una rueda de acordes para el cuerpo y otros para el cambio. */
  bajo: [Paso[], Paso[]]; cut: number; acordes: [number[][], number[][]]; stab: number[]; largo: number
  mel: Melodia; acid?: Paso[]
}

/** Una nota por tiempo. */
const negras = (...n: number[]): Paso[] => n.flatMap((v) => [v, _, _, _])
/** Bajo de house: siempre entre bombo y bombo. */
const contra = (...n: number[]): Paso[] => n.flatMap((r) => [_, _, r, _, _, _, r, _, _, _, r, _, _, r + 12, r, _])
/** Bajo de disco: salta de octava. */
const saltos = (...n: number[]): Paso[] => n.flatMap((r) => [r, _, r + 12, _, r, _, r + 12, _, r, _, r + 12, _, r, r, r + 12, _])
/** Bajo que rueda, tres de cada cuatro. */
const rueda = (...n: number[]): Paso[] => n.flatMap((r) => [_, r, r, r, _, r, r, r, _, r, r, r, _, r, r, r])
/** Bajo largo con un empujón al final. */
const calma = (...n: number[]): Paso[] => n.flatMap((r) => [r, _, _, _, _, _, r, _, _, _, r + 7, _, _, _, r, _])
/** Vals: el grave en el uno. */
const vals = (...n: number[]): Paso[] => n.flatMap((r) => [r, _, _, _, _, _, _, _, _, _, _, _])
/** Escribe una melodía: números separados por espacios, puntos para los silencios. */
const m = (s: string): Paso[] => s.trim().split(/\s+/).map((v) => (v === "." ? _ : Number(v)))

const M7 = (r: number) => [r, r + 4, r + 7, r + 11], m7 = (r: number) => [r, r + 3, r + 7, r + 10], D7 = (r: number) => [r, r + 4, r + 7, r + 10]
const M = (r: number) => [r, r + 4, r + 7], mi = (r: number) => [r, r + 3, r + 7]

export const ESTILOS = {
  // El Club: house de 124
  club: {
    bpm: 124, root: 55, vol: 1, kick: [0, 4, 8, 12], hat: [0, 4, 6, 8, 12, 14], open: [2, 6, 10, 14], clap: [4, 12],
    bajo: [m(". . 0 . . 0 3 . . . 0 . 7 . 10 . . . 0 . . 0 3 . . . 5 . 3 . -2 ."), contra(-4, -2, 0, -5)], cut: 900,
    acordes: [[m7(0), m7(0), m7(5), M7(3)], [M7(-4), D7(-2), m7(0), m7(-5)]], stab: [3, 6, 11], largo: 1.6,
    mel: { a: m("12 . . 10 . . 7 . . . 3 . 5 . . . 7 . . . . . . . . . 10 . 7 . . ."), b: m("15 . . 12 . . 10 . . . 12 . . . 7 . 10 . . 7 . . 5 . 3 . . . . . . ."), tipo: "triangle", oct: 8, vol: 0.2, largo: 2.4 },
  },
  // La Nave: techno de 134
  nave: {
    bpm: 134, root: 43.65, vol: 1, kick: [0, 4, 8, 12], hat: [1, 3, 5, 7, 9, 11, 13, 15], open: [2, 6, 10, 14], clap: [4, 12],
    bajo: [[...rueda(0).slice(0, 15), 1], rueda(0, 0, 3, 1)], cut: 700, acordes: [[[0, 7, 13]], [[0, 7, 13], [0, 7, 13], [3, 10, 15], [1, 8, 13]]], stab: [6], largo: 1,
    mel: { a: m("0 . . . . . . 1 . . . . . . . . . . . . . . 3 . . . . . 1 . . ."), b: m("12 . . 12 . . 13 . . . . . . . . . 12 . . 12 . . 10 . . . . . 7 . . ."), tipo: "square", oct: 8, vol: 0.09, largo: 2 },
    acid: m("0 . 12 . 3 . . 0 . 15 . 0 6 . 12 ."),
  },
  // el vestíbulo: el bajo va con los acordes, do, la menor, fa y sol
  manager: {
    bpm: 92, root: 65.41, vol: 0.74, swing: 0.16, kick: [0, 10], hat: [4, 12],
    bajo: [calma(0, -3, 5, 7), calma(5, 4, 2, 7)], cut: 700, acordes: [[M7(0), m7(-3), M7(5), D7(7)], [M7(5), m7(4), m7(2), D7(7)]], stab: [0], largo: 13,
    mel: { a: m("7 . . . 9 . 12 . . . . . 9 . . . 7 . . . 4 . . . . . . . . . . ."), b: m("12 . . 14 . . 16 . . . 14 . 12 . . . 9 . . . 12 . . . 7 . . . . . . ."), tipo: "sine", oct: 4, vol: 0.2, largo: 4 },
  },
  // el gimnasio: para sudar
  music: {
    bpm: 118, root: 55, vol: 1, kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12],
    bajo: [m("0 . . 0 . . 12 . 0 . . 0 . 7 10 ."), saltos(5, 5, 3, -2)], cut: 900, acordes: [[m7(0), m7(5), M7(3), D7(-2)], [m7(5), m7(5), M7(3), M(-2)]], stab: [0, 7], largo: 3,
    mel: { a: m("0 . 3 . 5 . 7 . . . 7 . 5 . 3 . 0 . 3 . 5 . 10 . . . 7 . . . . ."), b: m("12 . . 10 . . 12 . . . 15 . . . 12 . 10 . . 7 . . 10 . . . 5 . . . . ."), tipo: "square", oct: 8, vol: 0.07, largo: 1.6 },
  },
  // jukebox, lo lento
  sala: {
    bpm: 90, root: 46.25, vol: 1.1, swing: 0.2, kick: [0, 10], hat: [4, 12], bajo: [calma(0, 0, 5, 5), calma(9, 2, 7, 7)], cut: 800,
    acordes: [[M7(0), [0, 4, 9], M7(5), [5, 9, 14]], [m7(-3), m7(2), D7(7), D7(7)]], stab: [0], largo: 14,
    mel: { a: m("16 . . . . . 14 . 12 . . . . . . . 9 . . . . . 12 . . . . . . . . ."), b: m("12 . . . 9 . . . 7 . . . . . . . 14 . . . 12 . . . 14 . . . . . . ."), tipo: "triangle", oct: 4, vol: 0.2, largo: 5 },
  },
  // la tienda de Alpi: escaparate y pasarela
  fashion: {
    bpm: 118, root: 58.27, vol: 1, kick: [0, 4, 8, 12], hat: [1, 3, 5, 7, 9, 11, 13, 15], clap: [4, 12],
    bajo: [negras(0, 7, 12, 7), contra(-3, 5, 2, 7)], cut: 900, acordes: [[M7(0), M7(0), M7(5), M7(5)], [m7(-3), M7(5), m7(2), D7(7)]], stab: [2, 10], largo: 3,
    mel: { a: m("7 . . 9 . . 12 . . . . . . . . . 14 . . 12 . . 9 . . . . . . . . ."), b: m("16 . 14 . 12 . . . . . 9 . 12 . . . 14 . 12 . 9 . . . . . 7 . . . . ."), tipo: "sine", oct: 8, vol: 0.13, largo: 2.5 },
  },
  // recreativos: de máquina antigua
  video: {
    bpm: 132, root: 51.91, vol: 1, kick: [0, 7, 10], hat: [4, 12], clap: [4, 12],
    bajo: [saltos(0, 0, 5, 7), saltos(-3, 5, 0, 7)], cut: 1200, acordes: [[M(0), M(0), M(5), M(7)], [mi(-3), M(5), M(0), M(7)]], stab: [0, 6], largo: 2,
    mel: { a: m("12 . 16 . 19 . 16 . 12 . 16 . 19 . 24 . 17 . 21 . 24 . 21 . 19 . 14 . 11 . 7 ."), b: m("9 9 . 12 . . 16 . 14 . 12 . 9 . . . 12 12 . 16 . . 19 . 21 . 19 . 14 . . ."), tipo: "square", oct: 8, vol: 0.07, largo: 1.2 },
  },
  // la cafetería: taza, cuchara y vibráfono
  cocina: {
    bpm: 100, root: 65.41, vol: 1.1, swing: 0.24, kick: [0, 8], hat: [6, 14],
    bajo: [negras(0, 4, 7, 9, -3, 0, 4, 7, 2, 5, 9, 12, 7, 5, 4, 2), negras(5, 9, 12, 9, 4, 7, 11, 7, 2, 5, 9, 5, 7, 11, 14, 11)], cut: 800,
    acordes: [[M7(0), m7(-3), m7(2), D7(7)], [M7(5), m7(4), m7(2), D7(7)]], stab: [2, 6], largo: 2,
    mel: { a: m("4 . . 7 . . 9 . . . 7 . . . . . 12 . . 9 . . 7 . . . 4 . . . . ."), b: m("9 . 12 . . . 9 . 7 . . . 4 . . . 5 . 9 . . . 7 . 2 . . . . . . ."), tipo: "sine", oct: 8, vol: 0.16, largo: 3 },
  },
  // El Gallinero: de puntillas, que mira el pato
  seguridad: {
    bpm: 104, root: 43.65, vol: 1.4, swing: 0.12, kick: [0, 8], hat: [12],
    bajo: [negras(0, 3, 7, 3, 0, 3, 6, 3), negras(5, 8, 12, 8, 7, 10, 13, 10)], cut: 900, acordes: [[mi(0), mi(0), [0, 3, 6], [0, 3, 6]], [mi(5), mi(5), D7(7), D7(7)]], stab: [4, 12], largo: 1.2,
    mel: { a: m("12 . . . . . 11 . 12 . . . . . . . 15 . . . . . 14 . 12 . . . 7 . . ."), b: m("17 . . 15 . . 12 . . . . . 8 . . . 19 . . 17 . . 13 . . . . . 11 . . ."), tipo: "triangle", oct: 8, vol: 0.18, largo: 1.4 },
  },
  // playa y azotea: guitarra de arena y sol bajo
  playa: {
    bpm: 110, root: 49, vol: 1, swing: 0.1, kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [12],
    bajo: [m("0 . . 0 . . 7 . . . 0 . . . 7 . 5 . . 5 . . 12 . . . 5 . . . 7 ."), calma(-3, 5, 0, 7)], cut: 800, acordes: [[M7(0), M7(5)], [m7(-3), M7(5), M7(0), D7(7)]], stab: [0, 3, 6, 10], largo: 1.6,
    mel: { a: m("16 . . 14 . . 12 . . . 9 . 12 . . . 14 . . 12 . . 9 . . . 7 . . . . ."), b: m("19 . . . 16 . . . 14 . 16 . . . . . 12 . . . 14 . . . 9 . . . . . . ."), tipo: "triangle", oct: 8, vol: 0.2, largo: 2 },
  },
  // La Feria: un vals de organillo
  feria: {
    bpm: 172, root: 65.41, vol: 1.35, pasos: 12, bloque: 16, kick: [0], hat: [4, 8],
    bajo: [vals(0, 7, 0, 7, 2, 7, 0, 7), vals(5, 5, 0, 0, 2, 2, 7, 7)], cut: 900, acordes: [[M(0), M(0), M(0), M(0), D7(-5), D7(-5), M(0), M(0)], [M(5), M(5), M(0), M(0), D7(2), D7(2), D7(-5), D7(-5)]], stab: [4, 8], largo: 1.4,
    mel: { a: m("12 . . . 11 . 12 . . . 16 . 19 . . . . . . . 16 . . . 17 . . . 16 . 17 . . . 14 . 12 . . . . . . . . . . ."), b: m("21 . . . 19 . 17 . . . 21 . 19 . . . 16 . 12 . . . . . 18 . . . 16 . 14 . . . 18 . 19 . . . . . . . . . . ."), tipo: "square", oct: 4, vol: 0.12, largo: 2.6 },
  },
  // circuito y estadio: con prisa
  carrera: {
    bpm: 142, root: 49, vol: 1, kick: [0, 6, 10], hat: [0, 2, 4, 6, 8, 10, 12, 14], clap: [4, 12],
    bajo: [m("0 . 0 0 . 0 . 0 0 . 0 0 . 3 . 5"), m("-4 . -4 -4 . -4 . -4 -4 . -4 -4 . -4 . -4 -2 . -2 -2 . -2 . -2 -2 . -2 -2 . -2 . 3")], cut: 1100,
    acordes: [[mi(0), mi(0), M(3), M(-2)], [M(-4), M(-2), M(-4), M(-2)]], stab: [0, 3, 6], largo: 1.4,
    mel: { a: m("12 . . 12 . . 15 . . . 12 . 10 . 7 . 12 . . 12 . . 17 . . . 15 . . . . ."), b: m("15 . . . 12 . 15 . 19 . . . 17 . . . 15 . 17 . 15 . 10 . . . . . . . . ."), tipo: "sawtooth", oct: 8, vol: 0.08, largo: 1.8 },
  },
  // tienda de discos y bolera: disco con palmas
  discos: {
    bpm: 112, root: 51.91, vol: 1, swing: 0.14, kick: [0, 4, 8, 12], hat: [0, 4, 8, 12], open: [2, 6, 10, 14], clap: [4, 12],
    bajo: [saltos(0, 0, 5, -2), saltos(-4, -2, 3, 0)], cut: 1000, acordes: [[m7(0), m7(0), m7(5), D7(-2)], [M7(-4), D7(-2), M7(3), m7(0)]], stab: [2, 5, 10, 13], largo: 1,
    mel: { a: m("7 . 10 . 12 . . . . . 10 . 12 . . . 15 . . 12 . . 10 . . . 7 . 5 . . ."), b: m("19 . . 17 . . 15 . . . 17 . . . . . 15 . . 12 . . 10 . 12 . . . . . . ."), tipo: "triangle", oct: 8, vol: 0.17, largo: 1.8 },
  },
  // La Calle, de noche: cascos y farolas
  calle: {
    bpm: 84, root: 55, vol: 0.88, swing: 0.26, kick: [0, 7, 10], hat: [0, 2, 4, 6, 8, 10, 12, 14], clap: [4, 12],
    bajo: [calma(0, 5, -4, 3), calma(-4, -2, 0, 0)], cut: 700, acordes: [[m7(0), m7(5), M7(-4), M7(3)], [M7(-4), D7(-2), m7(0), m7(0)]], stab: [0, 9], largo: 7,
    mel: { a: m("12 . . . . . 10 . 7 . . . . . . . . . 5 . 7 . . . 3 . . . . . . ."), b: m(". . 15 . . . 12 . . . 14 . . . . . 12 . . . . . 10 . 7 . . . . . . ."), tipo: "sine", oct: 8, vol: 0.16, largo: 4 },
  },
  // El Mercadillo: un radiocasete con rumba
  mercado: {
    bpm: 104, root: 49, vol: 1.05, kick: [0, 6, 8, 14], hat: [2, 3, 6, 10, 11, 14], clap: [3, 6, 11, 14],
    bajo: [m("0 . . 0 . . 7 . 0 . . . 7 . . . -2 . . -2 . . 5 . -2 . . . 5 . . . -4 . . -4 . . 3 . -4 . . . 3 . . . -5 . . -5 . . 2 . -5 . . . 2 . . ."), calma(5, 0, -5, 0)], cut: 900,
    acordes: [[mi(0), M(-2), M(-4), M(-5)], [mi(5), mi(0), D7(-5), mi(0)]], stab: [0, 3, 6, 8, 11, 14], largo: 0.9,
    mel: { a: m("7 . 8 . 7 . 5 . 3 . . . . . . . 5 . 7 . 5 . 3 . 2 . . . . . . ."), b: m("12 . . 12 . 14 . 15 . . 14 . 12 . . . 8 . 7 . 8 . 11 . 12 . . . . . . ."), tipo: "sawtooth", oct: 8, vol: 0.1, largo: 1.8 },
  },
} satisfies Record<string, Estilo>
export type Musica = keyof typeof ESTILOS
export const estiloDe = (z: string | null): Estilo => (ESTILOS as Record<string, Estilo>)[z ?? ""] ?? ESTILOS.manager

/** Los ocho bloques de una pieza. */
type Bloque = { bombo: boolean; palma: boolean; bajo: boolean; parte: 0 | 1; mel: 0 | 1 | null; brillo: number; prisa?: boolean }
const FORMA: Bloque[] = [
  { bombo: true, palma: false, bajo: true, parte: 0, mel: null, brillo: 0.6 },
  { bombo: true, palma: true, bajo: true, parte: 0, mel: null, brillo: 1 },
  { bombo: true, palma: true, bajo: true, parte: 0, mel: 0, brillo: 1 },
  { bombo: true, palma: true, bajo: true, parte: 1, mel: 1, brillo: 1.1 },
  // la bajada: sin bombo ni bajo, los acordes se van abriendo
  { bombo: false, palma: false, bajo: false, parte: 0, mel: 0, brillo: 0.7 },
  { bombo: true, palma: true, bajo: true, parte: 0, mel: 1, brillo: 1.3, prisa: true },
  { bombo: true, palma: true, bajo: true, parte: 1, mel: 0, brillo: 1.2, prisa: true },
  { bombo: true, palma: false, bajo: true, parte: 1, mel: null, brillo: 0.8 },
]
/** Jugando no hay entrada ni bajada: que nadie confunda un respiro de la música con un aviso. */
const JUGANDO = [1, 1, 2, 3, 2, 5, 6, 3]

const pasosDe = (e: Estilo) => e.pasos ?? 16, bloqueDe = (e: Estilo) => e.bloque ?? 8
/** Pasos de la pieza entera, hasta que vuelve a empezar. */
export const largoPieza = (z: string) => { const e = estiloDe(z); return pasosDe(e) * bloqueDe(e) * FORMA.length }
export const segundosPieza = (z: string) => (largoPieza(z) * 60) / estiloDe(z).bpm / 4
/** Al entrar en una sala se coge la entrada por la mitad, para no esperar. */
export const primerPaso = (z: string) => { const e = estiloDe(z); return (pasosDe(e) * bloqueDe(e)) / 2 }
/** Lo que tarda en sonar un paso respecto a su sitio exacto, en pasos. */
export const retraso = (z: string, step: number) => (step % 2 ? estiloDe(z).swing ?? 0 : 0)
/** Lo que dura medio tiempo en cada sala, para bailar a compás. */
export const medioTiempo = (z: string) => 30_000 / estiloDe(z).bpm

export function enPaso(z: string, step: number, nivel: Nivel = "libre"): Suceso[] {
  const e = estiloDe(z), P = pasosDe(e), B = bloqueDe(e), out: Suceso[] = [], paso = 60 / e.bpm / 4, k = e.vol
  const i = step % P, bar = Math.floor(step / P), en = bar % B, n = Math.floor(bar / B) % FORMA.length
  const f = FORMA[nivel === "partida" || nivel === "final" ? JUGANDO[n]! : n]!, espera = nivel === "espera", baile = e.kick.length > 3
  const hz = (s: number, oct = 1) => e.root * oct * Math.pow(2, s / 12)
  const aire = (len: number, hp: number, vol: number) => out.push({ que: "aire", len, hp, vol: vol * k })
  const tono = (h: number, len: number, tipo: OscillatorType, vol: number, corte: number, q = 1) => out.push({ que: "tono", hz: h, len, tipo, vol: vol * k, corte, q })
  // al final de cada bloque, medio compás sin bombo y un redoble para que se note el cambio
  const remate = en === B - 1 && i >= P / 2, sube = !f.bombo && en >= B - 2
  if (f.bombo && !espera && e.kick.includes(i) && !(remate && baile)) out.push({ que: "bombo", vol: k * (baile ? 1 : 0.85) })
  if (e.hat.includes(i) && (f.bombo || i % 4 === 0)) aire(0.035, 7000, espera ? 0.12 : 0.22)
  if (f.prisa || nivel === "final") { if (!e.hat.includes(i) && (nivel === "final" || i % 2 === 0)) aire(0.025, 8500, 0.13) }
  if (e.open?.includes(i) && f.bombo && !espera) aire(0.13, 6000, 0.2)
  const palma = (v: number) => { aire(0.11, 1300, 0.5 * v); aire(0.09, 1700, 0.25 * v) }
  if (e.clap?.includes(i) && f.palma && !espera) palma(baile ? 1 : 0.7)
  if (!espera && remate && f.bombo && i >= P - 3) palma(0.45 + 0.2 * (i - P + 3))
  // la subida antes de la vuelta: cada vez más seguido y más fuerte
  if (sube && !espera && i % (en === B - 1 ? 1 : 2) === 0) palma(0.12 + 0.4 * ((en - B + 2) * P + i) / (2 * P))
  const linea = e.bajo[f.parte], b = f.bajo || nivel === "final" ? linea[step % linea.length] ?? null : null
  if (b !== null) {
    const largo = paso * (baile ? 1.5 : P === 12 ? 4 : 3.4)
    tono(hz(b), largo, "sawtooth", 0.5, e.cut)
    // la misma nota más arriba: es lo que se oye del bajo en el altavoz de un móvil
    let alta = hz(b, 2); while (alta < 200) alta *= 2
    tono(alta, largo, "square", 0.16, 2200)
  }
  const rueda = e.acordes[f.parte], cambio = Math.max(1, Math.round(B / 8)), pad = e.largo > 5
  // sin bombo, los acordes sostienen la pieza
  const lleno = f.bombo ? 1 : pad ? 1.1 : 1.4
  const brillo = f.bombo ? f.brillo : f.brillo + (1.1 * (en * P + i)) / (B * P)
  if (e.stab.includes(i)) for (const s of rueda[(cambio > 1 ? bar : en) % rueda.length]!) tono(hz(s, 4), paso * e.largo * (f.bombo || pad ? 1 : 2.2), pad ? "triangle" : "sawtooth", 0.17 * lleno, (pad ? 1800 : 1600) * brillo)
  if (f.mel !== null) {
    const v = f.mel ? e.mel.b : e.mel.a, s = v[step % v.length] ?? null
    if (s !== null) {
      tono(hz(s, e.mel.oct), paso * e.mel.largo, e.mel.tipo, e.mel.vol * (espera ? 0.7 : f.bombo ? 1 : 1.15), 3400)
      // en la vuelta la melodía se dobla por abajo
      if (f.prisa) tono(hz(s, e.mel.oct / 2), paso * e.mel.largo, e.mel.tipo, e.mel.vol * 0.5, 2400)
    }
  }
  const a = e.acid && (n === 3 || n === 5 || n === 6 || nivel === "final") ? e.acid[i] ?? null : null
  if (a !== null) tono(hz(a, 4), paso * 0.9, "sawtooth", 0.26, 700 + 1700 * (en / B), 9)
  return out
}
