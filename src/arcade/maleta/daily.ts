import type { Mods } from './engine.ts'

/** LA DE HOY has a character for each day of the week, the same for everybody: you know what a Friday is before you open it. */
export type Special = { name: string; text: string; mods: Mods | null }
/** Before this day every case was a plain one, and the ones left halfway must stay as they were. */
export const FROM = 20261231
/** From Sunday, as Date counts them. */
const WEEK: readonly Special[] = [
  { name: 'DOMINGO BAJO', text: 'La línea está más abajo. Cabe menos.', mods: { top: 9.4 } },
  { name: 'LUNES TRANQUILO', text: 'Sin sorpresas. Tú y las piezas.', mods: null },
  { name: 'MARTES ESTRECHO', text: 'Espuma a los lados desde el principio.', mods: { pad: .9 } },
  { name: 'MIÉRCOLES FRÁGIL', text: 'Algunas piezas se rompen si les cae algo.', mods: { glass: .28 } },
  { name: 'JUEVES DE ZAPATILLAS', text: 'Una zapatilla cada nueve piezas. Únele algo al lado y sale volando.', mods: { each: 9 } },
  { name: 'VIERNES MOVIDO', text: 'La maleta se inclina. La línea te dice dónde cae.', mods: { turns: [{ at: 0, name: 'VIERNES MOVIDO', text: 'La maleta se inclina', twist: { tilt: { power: 10, every: 8 } } }] } },
  { name: 'SÁBADO DE FOCOS', text: 'A la pieza diez cae un foco y se queda en medio.', mods: { turns: [{ at: 10, name: 'CAE UN FOCO', text: 'Se queda colgando, de lado a lado', twist: { clears: 2, bars: [{ x1: 4.2, y1: 7.6, x2: 5.8, y2: 7.6, r: .3, move: { x: 2.4, y: 0, every: 7 } }] } }] } },
]
export const specialOf = (day: number): Special => day < FROM ? { name: '', text: 'La misma maleta para todo el mundo', mods: null } : WEEK[new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100).getDay()]
export const nextDay = (day: number) => { const d = new Date(Math.floor(day / 10000), Math.floor(day / 100) % 100 - 1, day % 100 + 1); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() }
