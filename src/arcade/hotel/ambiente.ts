/** Lo que se oye de fondo en cada sala, por debajo de la música: ruido filtrado que va y viene y algún sonido suelto a lo lejos. */
import type { Ruido } from "./ruidos.ts"
import type { RoomId } from "./salas.ts"

export type Capa = { filtro: BiquadFilterType; hz: number; q: number; vol: number; /** Cuánto sube y baja y cada cuánto: veces por segundo y de 0 a 1. */ vaiven?: Array<[number, number]> }
export type Ambiente = { capas: Capa[]; sueltos?: { cada: [number, number]; ruidos: Ruido[]; vol: number } }
/** Gente hablando a la vez, sin que se entienda nada. */
const gente = (vol: number): Capa[] => [{ filtro: "bandpass", hz: 520, q: 1.1, vol, vaiven: [[0.31, 0.3], [2.3, 0.35]] }, { filtro: "bandpass", hz: 1150, q: 1.6, vol: vol * 0.55, vaiven: [[0.47, 0.35], [3.1, 0.4]] }]

export const AMBIENTES: Partial<Record<RoomId, Ambiente>> = {
  // olas que rompen cada ocho o diez segundos
  playa: { capas: [{ filtro: "lowpass", hz: 900, q: 0.4, vol: 0.13, vaiven: [[0.11, 0.75]] }, { filtro: "bandpass", hz: 2600, q: 0.5, vol: 0.045, vaiven: [[0.11, 0.95]] }], sueltos: { cada: [9, 20], ruidos: ["gaviota"], vol: 0.35 } },
  azotea: { capas: [{ filtro: "bandpass", hz: 1300, q: 0.7, vol: 0.1, vaiven: [[0.7, 0.4], [1.9, 0.3]] }], sueltos: { cada: [8, 18], ruidos: ["agua", "burbujas"], vol: 0.3 } },
  cafeteria: { capas: gente(0.16), sueltos: { cada: [4, 10], ruidos: ["vidrio", "vapor", "clin"], vol: 0.4 } },
  vestibulo: { capas: gente(0.08), sueltos: { cada: [12, 26], ruidos: ["clin", "llaves", "ruedas"], vol: 0.35 } },
  // un coche que pasa de vez en cuando
  calle: { capas: [{ filtro: "lowpass", hz: 420, q: 0.5, vol: 0.12 }, { filtro: "bandpass", hz: 800, q: 0.7, vol: 0.17, vaiven: [[0.083, 1], [0.031, 0.6]] }], sueltos: { cada: [14, 30], ruidos: ["claxon", "guau"], vol: 0.2 } },
  mercadillo: { capas: gente(0.17), sueltos: { cada: [7, 16], ruidos: ["moneda", "papel", "cuac"], vol: 0.3 } },
  gallinero: { capas: [{ filtro: "bandpass", hz: 3200, q: 0.8, vol: 0.03, vaiven: [[0.2, 0.7]] }], sueltos: { cada: [5, 12], ruidos: ["gallina", "pollito", "pollito"], vol: 0.35 } },
  bolera: { capas: gente(0.1), sueltos: { cada: [5, 13], ruidos: ["bolas", "bolas", "palmas"], vol: 0.45 } },
  feria: { capas: gente(0.14), sueltos: { cada: [7, 15], ruidos: ["campanilla", "palomitas", "globo"], vol: 0.3 } },
  estadio: { capas: gente(0.2), sueltos: { cada: [10, 22], ruidos: ["palmas", "silbato"], vol: 0.25 } },
  circuito: { capas: [{ filtro: "bandpass", hz: 700, q: 0.8, vol: 0.09, vaiven: [[0.13, 0.9]] }], sueltos: { cada: [9, 20], ruidos: ["motor"], vol: 0.35 } },
  recreativos: { capas: gente(0.05), sueltos: { cada: [4, 9], ruidos: ["sorpresa", "laser", "moneda", "crece"], vol: 0.25 } },
  gimnasio: { capas: [{ filtro: "lowpass", hz: 500, q: 0.4, vol: 0.09 }], sueltos: { cada: [8, 18], ruidos: ["golpe", "metal"], vol: 0.3 } },
  club: { capas: gente(0.13) },
  nave: { capas: [{ filtro: "lowpass", hz: 380, q: 0.6, vol: 0.12, vaiven: [[0.09, 0.4]] }, ...gente(0.08)] },
  // la aguja sobre el vinilo
  discos: { capas: [{ filtro: "highpass", hz: 4500, q: 0.4, vol: 0.012, vaiven: [[5.5, 0.6]] }], sueltos: { cada: [9, 20], ruidos: ["papel", "scratch"], vol: 0.25 } },
  tienda: { capas: gente(0.05), sueltos: { cada: [14, 28], ruidos: ["campanilla", "tela"], vol: 0.35 } },
  // el proyector, muy bajito
  cine: { capas: [{ filtro: "bandpass", hz: 1900, q: 1.2, vol: 0.06, vaiven: [[12, 0.8]] }], sueltos: { cada: [12, 28], ruidos: ["palomitas"], vol: 0.2 } },
}
