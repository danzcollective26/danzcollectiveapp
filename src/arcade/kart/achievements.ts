import { CUPS, type Career } from './career.ts'
import { TRACKS } from './engine.ts'
import type { KartProgress } from './unlocks.ts'

/** v13 LOGROS (expert review, economy): read from what the game already saves on this phone. Nothing new is stored. */
export type Achievement = { id: string; name: string; how: string; done: boolean }
const circuits = Object.keys(TRACKS)
const base = (course: string) => course.replace(/-r$/, '')
export function achievements(career: Career, progress: KartProgress): Achievement[] {
  const stars = CUPS.reduce((n, cup) => n+(career.stars[cup.id] ?? 0), 0), finished = new Set(progress.finishes.map(base)), crew = new Set(progress.crewBeaten.map(base))
  const list: [string, string, string, boolean][] = [
    ['meta', 'PRIMERA META', 'Termina una carrera.', progress.finishes.length > 0],
    ['victoria', 'PRIMERA VICTORIA', 'Gana una CREW RACE.', progress.wins.length > 0],
    ['gira', 'GIRA COMPLETA', 'Termina en los siete circuitos.', circuits.every(c => finished.has(c))],
    ['reves', 'AL REVÉS', 'Gana en sentido inverso.', progress.wins.some(w => w.endsWith('-r'))],
    ['cazacrew', 'CAZACREW', 'Gana a LA CREW en contrarreloj.', crew.size > 0],
    ['crewtodas', 'LA CREW EN TODAS', 'Gana a LA CREW en contrarreloj en los siete circuitos.', circuits.every(c => crew.has(c))],
    ['bronce', 'PRIMER TROFEO', 'Gana la COPA BRONCE.', career.won.includes('bronce')],
    ['danz', 'LA DANZ ES TUYA', 'Gana la COPA DANZ.', career.won.includes('danz')],
    ['noche', 'LA NOCHE ES TUYA', 'Gana la COPA DE LA NOCHE.', career.won.includes('noche')],
    ['pleno', 'PLENO', `Tres estrellas en las ${CUPS.length} copas.`, stars === CUPS.length*3],
    ['taller', 'TALLER A TOPE', 'Las cuatro mejoras al máximo.', Object.values(career.tune).every(level => level >= 4)],
    ['tienda', 'COLECCIONISTA', 'Compra tres cosas en la tienda.', career.bought.length >= 3],
  ]
  return list.map(([id, name, how, done]) => ({ id, name, how, done }))
}
