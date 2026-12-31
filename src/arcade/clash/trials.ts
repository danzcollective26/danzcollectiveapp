/**
 * TEKNO K.O. — guided lessons of the training mode. They only read engine events, so a lesson
 * passes when the move really landed, never because of the buttons pressed.
 */
import type { DummyMode } from './ai.ts'
import { countFeats, newFeats } from './club.ts'
import type { ClashState } from './engine.ts'
import type { MoveSlot } from './fighters.ts'

/** What passes a step: a move that lands, or something done with it. */
/** `own`: the rule of that fighter at work, the same thing their card counts. `dash` is only drawn. */
export type Goal = MoveSlot | 'cut' | 'block' | 'encore' | 'beat' | 'own' | 'dash'
export interface Trial { name: string; how: string; /** What the sparring does, when the lesson needs it. */ dummy?: DummyMode; steps: { label: string; slot: Goal; /** What to press, when it is not the goal itself. */ show?: Goal }[] }
const step = (label: string, slot: Goal) => ({ label, slot })
const JAB = step('GOLPE', 'jab'), HEAVY = step('ADELANTE + GOLPE', 'heavy'), LOW = step('ABAJO + GOLPE', 'low'), BEAT = step('GOLPE CON EL BOMBO ×2', 'beat')

export const TRIALS: Trial[] = [
  { name: 'EL FUERTE', how: 'Un paso de distancia y adelante + GOLPE.', steps: [HEAVY] },
  { name: 'EL BARRIDO', how: 'Abajo + GOLPE. Entra a quien bloquea de pie.', steps: [LOW] },
  { name: 'EL ESPECIAL', how: 'Pulsa ESPECIAL. Cada luchador tiene el suyo; adelante y abajo lo cambian.', steps: [step('ESPECIAL', 'special')] },
  { name: 'EL AGARRE', how: 'Pegado al rival, adelante + GOLPE. No se puede bloquear.', steps: [step('AGARRE', 'throw')] },
  { name: 'PRIMER COMBO', how: 'Cuando acierte GOLPE, pulsa adelante + GOLPE.', steps: [JAB, HEAVY] },
  { name: 'LA GUARDIA', how: 'Mantén atrás hasta parar un golpe. Ahora ataca el sparring.', steps: [step('MANTÉN ATRÁS', 'block')] },
  { name: 'EL CORTE', how: 'Pulsa atrás justo antes de que te dé. Ahora ataca el sparring.', steps: [step('ATRÁS A TIEMPO', 'cut')] },
  { name: 'AL RITMO', how: 'GOLPE justo con el bombo, dos seguidos. Pega más.', steps: [BEAT] },
  { name: 'REMATE A COMPÁS', how: 'Acierta un fuerte y pulsa GOLPE una sola vez, justo con el siguiente bombo.', steps: [HEAVY, step('GOLPE AL BOMBO', 'encore')] },
  { name: 'COMBO AL DROP', how: 'Encadena los tres sin parar; el DROP con la barra llena.', steps: [JAB, HEAVY, step('DROP', 'super')] },
]

/** The first fight ever: one minute, one thing at a time, and a DROP as a present. */
export const FIRST_LESSON: Trial[] = [
  { name: 'PEGA', how: 'Acércate y pulsa GOLPE.', steps: [JAB] },
  { name: 'PEGA FUERTE', how: 'Un paso de distancia: adelante y GOLPE a la vez.', steps: [HEAVY] },
  { name: 'TU ESPECIAL', how: 'Pulsa ESPECIAL y dale.', steps: [step('ESPECIAL', 'special')] },
  { name: 'PÁRALO', how: 'Ahora pega él. Mantén atrás para bloquear.', steps: [step('MANTÉN ATRÁS', 'block')] },
  { name: 'AL RITMO', how: 'GOLPE justo con el bombo, dos seguidos. Pega más.', steps: [BEAT] },
  { name: 'REGALO: TU DROP', how: 'HYPE lleno. Acércate y pulsa DROP.', steps: [step('DROP', 'super')] },
]
/** Lessons in which the sparring has to attack. */
export const wantsAttack = (trial?: Trial) => trial?.dummy === 'ataca' || trial?.steps[0].slot === 'cut' || trial?.steps[0].slot === 'block'

/** Steps of the current lesson already done in this combo. */
export interface TrialRun { index: number; lit: number; /** Blows off the beat in the lesson about it. */ off?: number; /** On which side the rival was. */ side?: number }
/** Rhythm is not for everybody at the first go: after these many blows the class goes on. */
export const BEAT_TRIES = 14

/** Feed one engine frame. Returns the same object while nothing changes. */
export function trackTrial(run: TrialRun, state: ClashState, list = TRIALS): TrialRun {
  const trial = list[run.index]
  if (!trial) return run
  const me = state.fighters[0], rival = state.fighters[1]
  if (trial.steps[0].slot === 'beat') {
    const mine = state.events.filter(e => e.type === 'hit' && e.player === 0), off = (run.off ?? 0) + mine.length
    if (!mine.length) return run
    return mine.some(e => e.onBeat) || off >= BEAT_TRIES ? { index: run.index + 1, lit: 0 } : { ...run, off }
  }
  if (trial.steps[0].slot === 'own') {
    const feats = { ...newFeats(), side: run.side ?? 0 }; countFeats(feats, state, state.events, 0)
    return feats.own > 0 ? { index: run.index + 1, lit: 0 } : feats.side === run.side ? run : { ...run, side: feats.side }
  }
  let lit = run.lit
  // The combo was dropped: start again.
  if (lit > 0 && rival.combo === 0) lit = 0
  for (const e of state.events) {
    if (e.type === 'block' && e.player === 1 && trial.steps[0].slot === 'block') return { index: run.index + 1, lit: 0 }
    if (e.player !== 0) continue
    const slot = e.type === 'cut' ? 'cut' : e.type === 'hit' && e.encore ? 'encore' : e.type === 'hit' || e.type === 'throw' ? me.lastSlot : null
    if (!slot) continue
    if (lit > 0 && rival.combo === 1) lit = 0
    if (slot === trial.steps[lit].slot) lit += 1
    else if (lit === 0 || slot !== trial.steps[lit - 1].slot) lit = slot === trial.steps[0].slot ? 1 : 0
    if (lit === trial.steps.length) return { index: run.index + 1, lit: 0 }
  }
  return lit === run.lit ? run : { ...run, lit }
}
