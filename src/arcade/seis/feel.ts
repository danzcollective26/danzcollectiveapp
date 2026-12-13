import { delightMuted } from '../../feel/sounds.ts'
import { cardOf, type SeisState } from './engine.ts'

/** SE-JUICE: how a table change should feel. Pure, so the tests can check it without a browser. */
export type SeisCue = 'card' | 'special' | 'draw' | 'color' | 'seis' | 'rooster' | 'win' | 'tick'
export type SeisFx = { cues: SeisCue[]; seis: number | null; rooster: number | null; from: number | null }

export function diffTable(prev: SeisState | null, next: SeisState): SeisFx {
  const fx: SeisFx = { cues: [], seis: null, rooster: null, from: null }
  if (!prev || next.step < prev.step || prev.players.length !== next.players.length) return fx
  const top = next.discard[0]
  if (top !== undefined && top !== prev.discard[0]) {
    fx.from = prev.current
    fx.cues.push(cardOf(top).special ? 'special' : 'card')
  } else if (next.deck.length < prev.deck.length) fx.cues.push('draw')
  if (next.color !== prev.color) fx.cues.push('color')
  next.players.forEach((seat, i) => {
    const before = prev.players[i]
    if (seat.saidSeis && !before.saidSeis && seat.hand.length === 1) fx.seis ??= i
    // Forgot the SEIS: one card, never said, and now two more in the hand.
    if (before.hand.length === 1 && !before.saidSeis && !seat.saidSeis && seat.hand.length >= 3) fx.rooster ??= i
  })
  if (fx.seis !== null) fx.cues.push('seis')
  if (fx.rooster !== null) fx.cues.push('rooster')
  if (next.phase === 'over' && prev.phase !== 'over') fx.cues.push('win')
  return fx
}

export const SEIS_MUTE_KEY = 'danz-seis-muted'
export function seisMuted() {
  try { return localStorage.getItem(SEIS_MUTE_KEY) === 'true' || delightMuted() } catch { return false }
}
export function setSeisMuted(value: boolean) {
  try { localStorage.setItem(SEIS_MUTE_KEY, String(value)) } catch { /* The button still shows the tap. */ }
}

const PULSES: Partial<Record<SeisCue, number | number[]>> = {
  card: 8, tick: 6, special: [14, 30, 26], color: 10, seis: [30, 40, 30, 40, 90], rooster: [90, 60, 90], win: [20, 40, 20, 40, 120],
}

let audio: AudioContext | null = null
function context() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  audio ??= new Ctx()
  if (audio.state === 'suspended') void audio.resume().catch(() => {})
  return audio
}
function tone(ctx: AudioContext, type: OscillatorType, from: number, to: number, start: number, length: number, level: number) {
  const osc = ctx.createOscillator(), gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(to, start + length)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(level, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start); osc.stop(start + length + 0.02)
}
function noise(ctx: AudioContext, start: number, length: number, level: number, hz: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
  src.buffer = buffer; filter.type = 'bandpass'; filter.frequency.value = hz; filter.Q.value = 0.8
  gain.gain.value = level
  src.connect(filter).connect(gain).connect(ctx.destination)
  src.start(start)
}

/** Quiet sounds made in the browser plus a short vibration. Nothing plays while muted. */
export function playCue(cue: SeisCue) {
  if (seisMuted()) return
  try {
    const pattern = PULSES[cue]
    if (pattern && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(pattern)
  } catch { /* Vibration is optional. */ }
  try {
    const ctx = context()
    if (!ctx) return
    const t = ctx.currentTime + 0.01
    if (cue === 'card') { noise(ctx, t, 0.06, 0.5, 2600); tone(ctx, 'sine', 180, 90, t, 0.08, 0.05) }
    if (cue === 'draw') { noise(ctx, t, 0.09, 0.28, 4200); noise(ctx, t + 0.07, 0.07, 0.2, 5200) }
    if (cue === 'special') { noise(ctx, t, 0.06, 0.5, 2600); tone(ctx, 'sine', 140, 42, t + 0.02, 0.32, 0.12); tone(ctx, 'triangle', 880, 1320, t + 0.04, 0.12, 0.025) }
    if (cue === 'color') tone(ctx, 'sine', 330, 990, t, 0.22, 0.035)
    if (cue === 'seis') {
      tone(ctx, 'sine', 110, 55, t, 0.45, 0.14)
      ;[523, 659, 784, 1047].forEach((hz, i) => tone(ctx, 'triangle', hz, hz, t + i * 0.07, 0.3, 0.04))
    }
    if (cue === 'rooster') {
      ;[[700, 900, 0, 0.09], [900, 1250, 0.11, 0.09], [1250, 1150, 0.22, 0.12], [1150, 620, 0.36, 0.34]].forEach(([a, b, at, len]) => tone(ctx, 'sawtooth', a, b, t + at, len, 0.022))
    }
    if (cue === 'tick') tone(ctx, 'square', 1400, 1400, t, 0.04, 0.02)
    if (cue === 'win') [392, 523, 659, 784, 1047].forEach((hz, i) => tone(ctx, 'triangle', hz, hz, t + i * 0.09, 0.34, 0.04))
  } catch { /* Audio is optional. */ }
}

/** SE-TOYS: the table toys (vinyl scratch, glass clink, disco ball sparkle). Sound only, never the game. */
export type SeisToy = 'vinyl' | 'glass' | 'ball'
export function playToy(toy: SeisToy) {
  if (seisMuted()) return
  try {
    const ctx = context()
    if (!ctx) return
    const t = ctx.currentTime + 0.01
    if (toy === 'vinyl') {
      noise(ctx, t, 0.12, 0.45, 1800); noise(ctx, t + 0.13, 0.1, 0.4, 900)
      tone(ctx, 'sawtooth', 220, 620, t, 0.12, 0.03); tone(ctx, 'sawtooth', 620, 180, t + 0.13, 0.11, 0.03)
    }
    if (toy === 'glass') { tone(ctx, 'sine', 2350, 2330, t, 0.9, 0.05); tone(ctx, 'sine', 3520, 3500, t, 0.6, 0.025); tone(ctx, 'sine', 5150, 5100, t, 0.35, 0.012) }
    if (toy === 'ball') [1568, 2093, 2637, 3136].forEach((hz, i) => tone(ctx, 'triangle', hz, hz * 1.01, t + i * 0.06, 0.22, 0.018))
  } catch { /* Audio is optional. */ }
}

/** SE-SOCIAL: what each seat did during the game, for the joke awards. */
export type SeisStats = { specials: number; drawn: number; colors: number; forgot: number; fines: number; seis: number; jacks: number; maxHand: number }
export const blankStats = (): SeisStats => ({ specials: 0, drawn: 0, colors: 0, forgot: 0, fines: 0, seis: 0, jacks: 0, maxHand: 0 })

export function tally(stats: SeisStats[], prev: SeisState, next: SeisState, fx: SeisFx) {
  const at = (i: number) => (stats[i] ??= blankStats())
  if (fx.from !== null && fx.cues.includes('special')) at(fx.from).specials += 1
  if (fx.from !== null && cardOf(next.discard[0]).symbol === 'jack') at(fx.from).jacks += 1
  next.players.forEach((seat, i) => { at(i).maxHand = Math.max(at(i).maxHand, seat.hand.length) })
  next.players.forEach((seat, i) => {
    const grew = seat.hand.length - prev.players[i].hand.length
    if (grew > 0 && i !== fx.from) at(i).drawn += grew
  })
  if (fx.cues.includes('color')) at(prev.current).colors += 1
  if (fx.rooster !== null) at(fx.rooster).forgot += 1
  if (fx.seis !== null) at(fx.seis).seis += 1
}

const AWARDS: { key: keyof SeisStats; icon: string; title: string; min: number }[] = [
  { key: 'drawn', icon: '🧺', title: 'COLECCIONISTA DE MARRONES', min: 3 },
  { key: 'specials', icon: '🪩', title: 'ALMA DE LA FIESTA', min: 2 },
  { key: 'colors', icon: '🎨', title: 'DJ DEL CAMBIO DE COLOR', min: 2 },
  { key: 'forgot', icon: '🐓', title: 'SE DURMIÓ CON EL SEIS', min: 1 },
  { key: 'fines', icon: '🚨', title: 'MULTA DEL PORTERO DEL AÑO', min: 1 },
  { key: 'seis', icon: '6️⃣', title: 'GARGANTA DE ORO', min: 2 },
]

/** Up to four awards: the seat with the highest count wins each one; ties go to the first seat. */
export function awardsFor(stats: SeisStats[], name: (i: number) => string, solo: boolean) {
  const list: { icon: string; title: string; who: string }[] = []
  for (const award of AWARDS) {
    let best = -1, value = 0
    stats.forEach((seat, i) => { if (seat && seat[award.key] > value) { best = i; value = seat[award.key] } })
    if (best < 0 || value < award.min) continue
    list.push({ icon: award.icon, title: award.title, who: `${solo && best === 0 ? 'TÚ' : name(best)} · ${value}` })
    if (list.length === 4) break
  }
  return list
}

export const MET_KEY = 'danz-seis-met-v1'
export function readMet() {
  try { return new Set<string>(JSON.parse(localStorage.getItem(MET_KEY) ?? '[]')) } catch { return new Set<string>() }
}
export function rememberMet(met: Set<string>) {
  try { localStorage.setItem(MET_KEY, JSON.stringify([...met])) } catch { /* The intro may show again. */ }
}

/** SE-RIVALS: what each rival says when something happens to them. Only the UI speaks; the engine and its replay do not change. */
export const RIVAL_TALK: Record<string, { hit: string[]; brag: string[]; seis: string[]; rooster: string[] }> = {
  agresiva: {
    hit: ['¿A mí? Te vas a enterar.', 'Apuntado. Esto se devuelve.', 'Vale, ahora es personal.'],
    brag: ['Me quedan dos. Id pidiendo la cuenta.', 'Huele a victoria y a after.', 'Esto ya está, ¿no?'],
    seis: ['¡SEIS! Y no lo digo bajito.', '¡SEIS! A temblar.'],
    rooster: ['No me lo puedo creer.', 'Que nadie diga nada.'],
  },
  conservadora: {
    hit: ['Respira, respira…', 'Lo apunto en mi libreta.', 'Paciencia, que la noche es larga.'],
    brag: ['Despacito y con buena letra.', 'Ya casi. Sin hacer ruido.', 'Os dije que no corría.'],
    seis: ['Seis. Con educación.', 'Seis, por favor y gracias.'],
    rooster: ['Me he despistado mirando el reloj.', 'Mañana madrugo, perdonad.'],
  },
  caotica: {
    hit: ['¡Más cartas! ¡Más fiesta!', '¿Eso era para mí? Me encanta.', 'Colecciono, no sufro.'],
    brag: ['No sé cómo, pero voy ganando.', '¿Me quedan dos? ¡Ni idea de cómo!', 'El caos funciona, apuntadlo.'],
    seis: ['¡SEIS! O siete, no sé contar.', '¡SEISSSS!'],
    rooster: ['¿Había que decir algo?', 'Estaba bailando, lo siento.'],
  },
}
export type RivalMood = 'hit' | 'brag' | 'seis' | 'rooster'
/** Which rival reacts to this table change, if any (solo only). */
export function rivalReaction(prev: SeisState | null, next: SeisState, fx: SeisFx): { seat: number; mood: RivalMood } | null {
  if (!prev || next.names || next.phase === 'over') return null
  if (fx.seis !== null && fx.seis > 0) return { seat: fx.seis, mood: 'seis' }
  if (fx.rooster !== null && fx.rooster > 0) return { seat: fx.rooster, mood: 'rooster' }
  for (let i = 1; i < next.players.length; i += 1) if (next.players[i].hand.length - prev.players[i].hand.length >= 2) return { seat: i, mood: 'hit' }
  for (let i = 1; i < next.players.length; i += 1) if (next.players[i].hand.length === 2 && prev.players[i].hand.length > 2) return { seat: i, mood: 'brag' }
  return null
}

/** SE-MUSIC: a quiet house loop made in the browser (no audio files, nothing protected). Off until the player turns it on. */
export const SEIS_MUSIC_KEY = 'danz-seis-music'
export function musicOn() {
  try { return localStorage.getItem(SEIS_MUSIC_KEY) === 'true' } catch { return false }
}
export function setMusicOn(value: boolean) {
  try { localStorage.setItem(SEIS_MUSIC_KEY, String(value)) } catch { /* This visit only. */ }
}
const BPM = 118
const CHORDS = [[220, 261.6, 329.6], [174.6, 220, 261.6], [130.8, 164.8, 196], [196, 246.9, 293.7]]
let loop: { timer: number; master: GainNode; next: number; step: number } | null = null
export function startMusic() {
  if (loop || typeof window === 'undefined') return
  const ctx = context()
  if (!ctx) return
  const master = ctx.createGain()
  master.gain.value = 0.0001
  master.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 1.2)
  master.connect(ctx.destination)
  const sixteenth = 60 / BPM / 4
  const state = { timer: 0, master, next: ctx.currentTime + 0.1, step: 0 }
  const schedule = () => {
    while (state.next < ctx.currentTime + 0.25) {
      const t = state.next, s = state.step % 64
      if (s % 4 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.18); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g).connect(master); o.start(t); o.stop(t + 0.24) }
      if (s % 4 === 2) { const len = 0.035, buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), data = buffer.getChannelData(0); for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length); const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = buffer; f.type = 'highpass'; f.frequency.value = 7000; g.gain.value = 0.05; src.connect(f).connect(g).connect(master); src.start(t) }
      if (s % 16 === 0) {
        const chord = CHORDS[Math.floor(s / 16) % CHORDS.length], bar = sixteenth * 16
        chord.forEach(hz => { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = hz; f.type = 'lowpass'; f.frequency.value = 900; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.012, t + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + bar); o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + bar + 0.05) })
      }
      state.next += sixteenth; state.step += 1
    }
  }
  schedule()
  state.timer = window.setInterval(schedule, 100)
  loop = state
}
export function stopMusic() {
  if (!loop) return
  const { timer, master } = loop
  loop = null
  window.clearInterval(timer)
  try { master.gain.cancelScheduledValues(0); master.gain.setTargetAtTime(0.0001, master.context.currentTime, 0.15); window.setTimeout(() => master.disconnect(), 600) } catch { /* Already gone. */ }
}
