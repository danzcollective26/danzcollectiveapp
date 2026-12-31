/**
 * TEKNO K.O. — what each fighter sounds like: how their DROP starts and what their blows are made of.
 * Everything is above 300 Hz or has parts there, because a phone cannot play what is below.
 */
import type { FighterDef } from './fighters'

type Id = FighterDef['id']
export interface Kit {
  tone(freq: number, end: number, duration: number, volume: number, type?: OscillatorType, delay?: number): void
  burst(duration: number, volume: number, cutoff: number, delay?: number, type?: BiquadFilterType, end?: number): void
}
/** What the blow is made of. */
export type Matter = 'puño' | 'tela' | 'metal' | 'chispa'
export const MATTER: Record<Id, Matter> = {
  juanfranela: 'tela', mesm: 'tela', cosanostra: 'tela', leonidas: 'metal', tomyhawk: 'metal', bauldozer: 'metal', jokannon: 'metal',
  luismisil: 'chispa', alpixel: 'chispa', chicharro: 'chispa', roncero: 'tela', monolito: 'puño',
}
/** Metal and glass ring out of tune with themselves. */
const RING = [1, 1.52, 2.27, 2.81, 3.6]
const ring = ({ tone }: Kit, freq: number, long: number, vol: number, delay = 0) => RING.forEach((k, i) => tone(freq * k, freq * k * 0.995, long * (1 - i * 0.14), vol / (1 + i * 0.5), i ? 'sine' : 'triangle', delay))
const times = (n: number, each: (i: number) => void) => { for (let i = 0; i < n; i++) each(i) }

/** What is left in the air after the blow: this is what tells one material from another. */
export const TAIL: Record<Matter, (k: Kit, v: number) => void> = {
  puño: () => undefined,
  metal: (k, v) => ring(k, 890 * v, 0.26, 0.24),
  // The crack of the cloth and then the cloth.
  tela: ({ burst }, v) => { burst(0.02, 2, 5200 * v, 0.008, 'highpass'); burst(0.22, 1.3, 4200 * v, 0.03, 'bandpass', 800) },
  chispa: ({ tone, burst }, v) => { times(7, i => burst(0.012, 1.7 - i * 0.18, (3200 + i % 3 * 1900) * v, 0.015 + i * 0.026, 'highpass')); tone(2400 * v, 700, 0.2, 0.16, 'square', 0.01) },
}

/** The freeze before a DROP lasts four tenths of a second: this is what fills it. */
export const FREEZE = 0.42
export const SIGNATURE: Record<Id, (k: Kit) => void> = {
  // Scissors, four snips.
  juanfranela: ({ tone, burst }) => times(4, i => { burst(0.03, 1.1, 5200, i * 0.1, 'highpass'); tone(3100, 3900, 0.04, 0.16, 'square', i * 0.1); burst(0.025, 1.3, 7200, i * 0.1 + 0.04, 'highpass') }),
  // A scratch, there and back.
  chicharro: ({ tone, burst }) => times(4, i => { const [from, to] = i % 2 ? [3200, 700] : [700, 3200]; burst(0.09, 1.7, from, i * 0.1, 'bandpass', to); tone(from / 2, to / 2, 0.09, 0.2, 'sawtooth', i * 0.1) }),
  // The motors of the printer.
  jokannon: ({ tone, burst }) => { times(8, i => tone([622, 830, 740, 988][i % 4], [622, 830, 740, 988][i % 4], 0.045, 0.2, 'square', i * 0.05)); burst(0.4, 0.35, 2600) },
  // Three, two, one.
  luismisil: ({ tone, burst }) => { times(3, i => tone(880, 880, 0.07, 0.3, 'square', i * 0.11)); tone(1760, 1760, 0.09, 0.34, 'square', 0.33); burst(0.42, 0.7, 500, 0, 'bandpass', 5200) },
  // The till opens and the coins fall.
  mesm: ({ tone, burst }) => { burst(0.03, 1.4, 2400); for (const f of [2093, 2637, 3136]) tone(f, f, 0.34, 0.15, 'triangle', 0.07); times(4, i => tone([3951, 4699, 4186, 5274][i], [3951, 4699, 4186, 5274][i], 0.05, 0.1, 'sine', 0.2 + i * 0.05)) },
  // The clapperboard and the film running.
  cosanostra: ({ burst }) => { burst(0.05, 2.4, 1800); burst(0.02, 1.6, 5000, 0.004, 'highpass'); times(9, i => burst(0.014, 0.9, i % 2 ? 2400 : 3600, 0.1 + i * 0.034)) },
  // A golden record spinning.
  leonidas: k => { ring(k, 523, 0.42, 0.34); times(5, i => k.burst(0.05, 0.4 + i * 0.1, 6500, i * 0.075, 'highpass')) },
  // The drill, and the case locks.
  bauldozer: ({ tone, burst }) => { times(3, i => tone(310 + i * 70, 420 + i * 70, 0.1, 0.32, 'sawtooth', i * 0.105)); burst(0.3, 0.6, 3400); burst(0.03, 2, 2100, 0.34); burst(0.03, 1.6, 1500, 0.38) },
  // An axe turning in the air, closer each time.
  tomyhawk: k => { [0, 0.12, 0.21, 0.28].forEach((at, i) => { k.burst(0.08, 0.7 + i * 0.2, 420 + i * 60, at, 'bandpass', 1000 + i * 120); k.tone(1480 + i * 110, 1750 + i * 110, 0.035, 0.14, 'triangle', at + 0.03) }); ring(k, 1320, 0.1, 0.26, 0.33) },
  // The shutter, and the flash charging.
  alpixel: ({ tone, burst }) => { burst(0.018, 2, 4200, 0, 'highpass'); burst(0.02, 1.7, 2600, 0.05); tone(1100, 6200, 0.34, 0.12, 'sine', 0.08); burst(0.04, 1.4, 7000, 0.38, 'highpass') },
  // The hinge, the door and the bolt.
  monolito: ({ tone, burst }) => { tone(340, 560, 0.2, 0.16, 'sawtooth'); burst(0.16, 2.6, 900, 0.22, 'lowpass', 220); tone(420, 90, 0.16, 0.5, 'triangle', 0.22); burst(0.02, 1.9, 2900, 0.35) },
  // The shaker, and the ice in the glass.
  roncero: ({ tone, burst }) => { times(5, i => burst(0.045, 1.5 + i % 2 * 0.6, 1900 + i % 2 * 700, i * 0.06)); for (const [i, f] of [2960, 3729].entries()) tone(f, f * 0.998, 0.14, 0.34, 'sine', 0.26 + i * 0.045) },
}
