/**
 * TEKNO K.O. — LA CLASE DE…: three lessons that belong to each fighter. The first is the rule nobody else has,
 * the second a move worth learning and the third their best combo. tests/clash-classes.test.ts plays them all.
 */
import { FIGHTERS, FIGHTER_IDS, type FighterDef, type MoveSlot } from './fighters.ts'
import type { DummyMode } from './ai.ts'
import type { Goal, Trial } from './trials.ts'

type Id = FighterDef['id']
const KEYS: Partial<Record<Goal, string>> = { jab: 'GOLPE', heavy: 'ADELANTE + GOLPE', low: 'ABAJO + GOLPE', special: 'ESPECIAL', special2: 'ADELANTE + ESPECIAL', antiair: 'ABAJO + ESPECIAL', super: 'DROP', throw: 'AGARRE' }
const steps = (slots: Goal[], shows?: Goal[]) => slots.map((slot, i) => ({ label: KEYS[shows?.[i] ?? slot] ?? '', slot, ...(shows ? { show: shows[i] } : {}) }))

/** What to do to see their rule at work, what it looks like in buttons, and what the sparring does meanwhile. */
const RULE: Record<Id, [how: string, shows: Goal, dummy: DummyMode]> = {
  chicharro: ['Adelante + ESPECIAL justo con el bombo: sale antes y pega más.', 'special2', 'quieto'],
  roncero: ['Atrás justo antes de que te dé. Tienes más margen que nadie.', 'cut', 'ataca'],
  juanfranela: ['Pega con la punta, desde lejos: hace un 20 % más.', 'heavy', 'quieto'],
  jokannon: ['Cinco golpes sin soltarle: a ti casi no te pierden fuerza.', 'special', 'quieto'],
  luismisil: ['Salta, salta otra vez en el aire y pega antes de caer.', 'air', 'quieto'],
  mesm: ['Acierta adelante + ESPECIAL y pulsa ESPECIAL: pagas 25 de HYPE.', 'special2', 'quieto'],
  cosanostra: ['Pégale aunque se tape: su guardia se gasta mucho antes.', 'heavy', 'bloquea'],
  leonidas: ['Adelante + GOLPE casi pegado: agarras desde más lejos que nadie.', 'throw', 'quieto'],
  bauldozer: ['A un paso de él, adelante + GOLPE a la vez que él: aguantas y no te paras.', 'heavy', 'ataca'],
  tomyhawk: ['Lánzala desde lejos: al volver puede darle otra vez.', 'special', 'quieto'],
  alpixel: ['Dos toques adelante: tu carrera le atraviesa y sales por su espalda.', 'dash', 'quieto'],
  monolito: ['Mantén atrás: casi no retrocedes y la guardia vuelve antes.', 'block', 'ataca'],
}
/** The move worth learning. */
const KNACK: Record<Id, [slots: MoveSlot[], how: string]> = {
  chicharro: [['heavy', 'special'], 'Acierta el fuerte y sigue con ESPECIAL: rasca tres veces.'],
  roncero: [['low', 'special2'], 'Del barrido al Dossier: los dos van a los pies.'],
  juanfranela: [['low', 'special2'], 'Bárrele y tira de la cinta: te lo trae hacia ti.'],
  jokannon: [['heavy', 'special2'], 'Del fuerte a la embestida: es lo que más daño hace.'],
  luismisil: [['heavy', 'special2'], 'Del fuerte al picado. El picado hay que bloquearlo de pie.'],
  mesm: [['heavy', 'special2'], 'Del fuerte a la inversión, que además aguanta un golpe.'],
  cosanostra: [['heavy', 'special'], 'Del fuerte a la cláusula: aguanta un golpe y pega como nadie.'],
  leonidas: [['heavy', 'special2'], 'Del fuerte a la patada: le manda a la otra punta.'],
  bauldozer: [['heavy', 'special'], 'Del fuerte a la carretilla: te lo llevas por delante.'],
  tomyhawk: [['heavy', 'special2'], 'Del hachazo al single: llega muy lejos.'],
  alpixel: [['heavy', 'special2'], 'Del fuerte al render: sale despedido.'],
  monolito: [['heavy', 'special2'], 'Del fuerte a la ensalada: seis golpes seguidos.'],
}
const BEST: Record<Id, MoveSlot[]> = {
  chicharro: ['jab', 'heavy', 'special', 'super'], roncero: ['jab', 'heavy', 'special2', 'super'], juanfranela: ['jab', 'heavy', 'special2', 'super'], jokannon: ['jab', 'heavy', 'special2', 'super'],
  luismisil: ['jab', 'heavy', 'special2', 'super'], mesm: ['jab', 'heavy', 'special2', 'super'], cosanostra: ['jab', 'heavy', 'special', 'super'], leonidas: ['jab', 'heavy', 'special2', 'super'],
  bauldozer: ['jab', 'heavy', 'special', 'super'], tomyhawk: ['jab', 'heavy', 'special2', 'super'], alpixel: ['jab', 'heavy', 'special2', 'super'], monolito: ['jab', 'heavy', 'special2', 'super'],
}
export function classOf(id: Id): Trial[] {
  const f = FIGHTERS[id], [how, show, dummy] = RULE[id], [slots, why] = KNACK[id]
  return [
    { name: f.perk.name, how, dummy, steps: steps(['own'], [show]) },
    { name: f.moves[slots.at(-1)!].name.toUpperCase(), how: why, steps: steps(slots) },
    { name: 'SU MEJOR COMBO', how: 'Encadena los cuatro sin parar: cada uno, en cuanto acierte el anterior.', steps: steps(BEST[id]) },
  ]
}

/** Lessons passed: the basic ones, and those of each fighter. */
export const CLASS_KEY = 'danz-clash-class-v1'
export type ClassSave = Partial<Record<Id | 'base', number>>
export function parseClasses(raw: string | null): ClassSave {
  const save: ClassSave = {}
  try { const v = JSON.parse(raw ?? 'null'); for (const id of ['base', ...FIGHTER_IDS] as const) if (Number.isInteger(v?.[id]) && v[id] > 0) save[id] = Math.min(v[id], 99) } catch { /* It starts from the first one. */ }
  return save
}
/** Where to go on; a finished class starts again. */
export const resumeAt = (save: ClassSave, who: Id | 'base', of: number) => { const n = save[who] ?? 0; return n < of ? n : 0 }
