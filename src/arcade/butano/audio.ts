import { TUNING, difficulty, dueling, heat, keysLeft, type Game, type GameEvent } from './engine'
import type { Look } from './levels'

/**
 * BUTANO · sound, all synthesised (no samples, no licensed music). An original chip tune in the voice of
 * an old arcade board: two pulse channels, a triangle bass and noise. The tune is a rumba over the
 * Andalusian cadence, with claps and a tapped butane bottle, and runs on the game's own beat.
 *
 * Mixed for a phone lying flat: the tune lives above 300 Hz, the low end only leans on it, and whatever
 * warns you is louder than everything else. It obeys its own two switches and nobody else's.
 */
const KEY = 'danz-butano-music-v1', FX = 'danz-butano-effects-v1'
export function readMusic() { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }
export function readEffects() { try { return localStorage.getItem(FX) !== 'off' } catch { return true } }
function save(key: string, on: boolean) { try { localStorage.setItem(key, on ? 'on' : 'off') } catch { /* Optional preference. */ } }

const RUMBA = [[110, 220, 261.6, 329.6], [98, 196, 246.9, 293.7], [87.3, 174.6, 220, 261.6], [82.4, 164.8, 207.7, 246.9]]
/** Bass and three notes as MIDI numbers. */
const midi = (rows: number[][]) => rows.map(r => r.map(n => 440 * 2 ** ((n - 69) / 12)))
/** Four places, four tunes of our own: one bar of chord each, and a lead of two bars of eighths (0 rests, the rest are steps of the chord). */
type Tune = { chords: number[][]; riff: number[]; /** The answer: once every four rounds, so nobody whistles the same two bars all night. */ turn: number[]; claps: boolean; offbeat: boolean; arp: number }
const STREET: Tune = { chords: RUMBA, riff: [3, 0, 2, 3, 0, 2, 1, 0, 2, 0, 3, 2, 0, 1, 0, 2], turn: [1, 0, 1, 2, 0, 3, 0, 2, 3, 3, 0, 2, 1, 0, 0, 0], claps: true, offbeat: false, arp: 6 }
const TUNES: Partial<Record<Look, Tune>> = {
  estudio: { chords: midi([[38, 62, 65, 69], [43, 62, 67, 71], [41, 60, 65, 69], [45, 61, 64, 69]]), riff: [1, 0, 0, 2, 0, 3, 0, 2, 1, 0, 3, 0, 2, 0, 0, 0], turn: [3, 0, 2, 0, 1, 0, 0, 0, 2, 0, 1, 0, 3, 0, 2, 0], claps: false, offbeat: false, arp: 6 },
  club: { chords: midi([[40, 64, 67, 71], [40, 64, 67, 71], [36, 60, 64, 67], [38, 62, 66, 69]]), riff: [0, 3, 0, 3, 0, 2, 3, 0, 0, 3, 0, 1, 0, 2, 0, 0], turn: [3, 0, 0, 3, 0, 0, 2, 0, 3, 0, 0, 1, 2, 0, 3, 0], claps: false, offbeat: true, arp: 6 },
  azotea: { chords: midi([[35, 62, 66, 71], [43, 62, 67, 71], [38, 62, 66, 69], [42, 61, 66, 70]]), riff: [1, 2, 3, 0, 0, 3, 2, 0, 1, 0, 2, 0, 3, 0, 0, 0], turn: [3, 0, 2, 1, 0, 0, 2, 3, 0, 2, 0, 1, 0, 0, 0, 0], claps: true, offbeat: false, arp: 3 },
}

export function createAudio() {
  let ctx: AudioContext | null = null, out: AudioNode | null = null, band: GainNode | null = null, asleep = false, tune = STREET, chordNow = STREET.chords[0], effects = readEffects(), hiss: AudioBuffer | null = null, music = readMusic(), right = false, level = 1, lead = 0, due = 0, wet = false, picked = -1
  const ready = () => {
    const Ctx = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    try {
      if (!ctx) {
        ctx = new Ctx(); const comp = ctx.createDynamicsCompressor(), vol = ctx.createGain(); vol.gain.value = 0.75; vol.connect(comp); const gain = ctx.createGain(); gain.gain.value = 1.4; comp.connect(gain); gain.connect(ctx.destination); out = vol; band = ctx.createGain(); band.connect(vol)
        hiss = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      // Safari also has 'interrupted', after a call or an alarm.
      if (ctx.state !== 'running' && !asleep) void ctx.resume().catch(() => {})
      return ctx
    } catch { return null }
  }
  /** The band has its own fader, so a jingle or a knock can push it down. */
  let playing = false; const bus = () => playing && band ? band : out!
  const duck = (to: number, back: number) => { if (!ctx || !band) return; const t = ctx.currentTime, v = band.gain; v.cancelScheduledValues(t); v.setTargetAtTime(to, t, 0.03); v.setTargetAtTime(1, t + back, 0.12) }
  const tone = (f: number, len: number, type: OscillatorType, vol: number, at = 0, to = f) => {
    const a = ready(); if (!a || !out) return
    const t = a.currentTime + lead + at, o = a.createOscillator(), g = a.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * level, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(bus()); o.start(t); o.stop(t + len + 0.02)
  }
  const noise = (len: number, vol: number, at = 0, freq = 4000, type: BiquadFilterType = 'highpass', q = 0.7) => {
    const a = ready(); if (!a || !out || !hiss) return
    const t = a.currentTime + lead + at, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
    s.buffer = hiss; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol * level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    s.connect(f).connect(g).connect(bus()); s.start(t, Math.random() * 0.2, len + 0.02)
  }
  const clap = (at: number, vol = 0.16) => { noise(0.05, vol, at, 1700, 'bandpass', 1.1); noise(0.03, vol * 0.7, at + 0.011, 2300, 'bandpass', 1.1) }
  const metal = (at: number, vol = 0.05, f = 1240) => { tone(f, 0.28, 'triangle', vol, at); tone(f * 1.51, 0.18, 'sine', vol * 0.7, at); tone(f * 2.34, 0.1, 'sine', vol * 0.5, at) }

  /** Frames come when they come and a knock stops the game for a blink: the band keeps its own time and only drifts back to the game's. */
  function onTime(len: number) {
    const now = ctx!.currentTime, want = now + 0.05
    due = Math.abs(due + len - want) > 0.2 ? want : due + len + (want - due - len) * 0.2
    return Math.max(0, due - now)
  }
  function beat(n: number, g: Game) {
    const len = 60 / difficulty(heat(g)).bpm, chord = tune.chords[Math.floor(n / 4) % 4], k = n % 4; chordNow = chord
    // How it is going can be heard: one heart left thins the band out, water lifts it, the last key claps twice.
    const last = g.hearts === 1, water = g.player.water > 0, fight = dueling(g) && g.duel!.left > 0, close = fight || (g.level.goal.needsKeys && keysLeft(g) === 1)
    lead = onTime(len)
    tone(k === 2 ? 150 : 190, 0.09, 'triangle', 0.2, 0, 45); if (k % 2 === 1) noise(0.06, 0.09, 0, 2600)
    if (fight) tone(170, 0.07, 'triangle', 0.16, len * 0.5, 50)
    if (tune.offbeat || fight) noise(0.04, 0.07, len * 0.5, 7000)
    if (!tune.claps) { if (k === 3) noise(0.05, 0.12, 0, 1500, 'bandpass', 2) } else if (k === 0) { clap(len * 0.5, 0.1); clap(len * 0.75, 0.06) } else if (k === 2) { clap(len * 0.25, 0.06); clap(len * 0.5, 0.1) } else clap(len * 0.5, 0.08)
    if (close) { clap(0, 0.09); clap(len * 0.25, 0.07) }
    // Walking triangle bass and a fast pulse arpeggio: how three voices pretended to be a band.
    tone(chord[0], len * 0.4, 'triangle', 0.12); tone(chord[0] * (k % 2 ? 1.5 : 2), len * 0.4, 'triangle', 0.1, len * 0.5)
    if (!last) for (let i = 0; i < tune.arp; i++) tone(chord[1 + (i % 3)] * 2, len / (tune.arp + 1), 'square', 0.024, i * len / tune.arp)
    // The bass again, an octave up: a phone speaker loses the low one.
    tone(chord[0] * 2, len * 0.3, 'square', 0.05)
    const riff = Math.floor(n / 8) % 4 === 2 ? tune.turn : tune.riff, high = water || Math.floor(n / 32) % 2 === 1
    for (let i = 0; i < 2; i++) { const s = riff[(n * 2 + i) % 16]; if (s) tone(chord[s] * (high ? 4 : 2), len * 0.36, 'square', high ? 0.06 : 0.075, i * len / 2) }
    if (n % 8 === 7) { metal(0, 0.03); metal(len * 0.5, 0.034, 1490) }
    // Nearly asleep: the band yawns. The water running out: two notes down.
    if (g.sleep < 0.28 && n % 4 === 3) tone(523, len * 0.9, 'triangle', 0.09, 0, 294)
    if (wet && !water) { tone(1319, 0.07, 'square', 0.05); tone(880, 0.12, 'square', 0.05, 0.08) }
    wet = water; lead = 0
  }
  /** A note of the chord that is sounding, somewhere a phone can play it: the prizes are in tune with the band. */
  const inTune = (i: number, from: number) => { let f = chordNow[i]; while (f < from) f *= 2; return f }
  function event(e: GameEvent, g: Game) {
    // Nothing is queued while the audio clock is stopped, or it would all come out at once.
    const a = ready(); if (!a || a.state !== 'running') return
    tune = TUNES[g.level.look] ?? STREET
    if (e.type === 'clear' || e.type === 'over') duck(0.15, e.type === 'clear' && g.level.duel ? 3.2 : 2.4); else if (e.type === 'hit') duck(0.5, 0.25); else if (effects && (e.type === 'warn' || e.type === 'hiss' || (e.type === 'pot' && e.state === 'tiembla') || (e.type === 'crack' && e.state === 'cruje'))) duck(0.4, 0.22)
    if (e.type !== 'beat' && !effects) return
    level = e.type === 'beat' ? 1 : 2.6 // Effects sit on top of the tune.
    switch (e.type) {
      case 'beat': if (music) { playing = true; beat(e.beat, g); playing = false } break
      case 'windup': tone(880, 0.07, 'square', 0.03); tone(1175, 0.09, 'square', 0.03, 0.08); break
      case 'warn': // What is about to happen next to you, each with its own voice.
        if (e.kind === 'boca') { tone(440, 0.05, 'square', 0.075); tone(330, 0.07, 'square', 0.075, 0.08) }
        else if (e.kind === 'impresa') tone(1100, 0.13, 'square', 0.06, 0, 560)
        else if (e.kind === 'paloma') for (let i = 0; i < 4; i++) tone(620 + i * 90, 0.07, 'square', 0.07, i * 0.075, 540 + i * 90)
        else for (let i = 0; i < 3; i++) tone(e.kind === 'camara' ? 1760 : 1320, 0.035, 'square', 0.06, i * 0.07)
        break
      case 'empty': tone(196, 0.06, 'square', 0.03); tone(147, 0.09, 'square', 0.03, 0.07); break
      case 'throw': if (e.kind === 'zapatilla') noise(0.3, 0.1, 0, 1200, 'bandpass', 2); else metal(0, 0.09, 720); break
      case 'clank': metal(0, 0.075, 880 + Math.random() * 200); break
      case 'hiss': noise(0.4, 0.1, 0, 5200); tone(1568, 0.05, 'square', 0.045); tone(1568, 0.05, 'square', 0.045, 0.1); break
      case 'jump': for (let i = 0; i < 5; i++) tone(260 + i * 95, 0.03, 'square', 0.045, i * 0.022); break
      case 'land': if (e.hard) { tone(120, 0.2, 'sine', 0.3, 0, 50); noise(0.12, 0.1, 0, 500, 'bandpass') } else tone(130, 0.04, 'square', 0.035, 0, 80); break
      case 'step': tone(chordNow[right ? 2 : 1] * (chordNow[1] < 250 ? 2 : 1), 0.035, 'square', 0.02 + Math.random() * 0.004); right = !right; break
      case 'climb': tone(right ? 587 : 494, 0.035, 'square', 0.022); right = !right; break
      case 'bounce': for (let i = 0; i < 8; i++) tone(200 * 1.16 ** i, 0.04, 'square', 0.05, i * 0.028); if (e.torn) noise(0.25, 0.14, 0.05, 2600); break
      case 'score': // Picking something up already has its own jingle.
        if (a.currentTime - picked < 0.03) break
        tone(inTune(2, 700), 0.06, 'square', 0.036); tone(inTune(e.points >= 300 ? 1 : 3, 1200), 0.16, 'square', 0.036, 0.06); break
      case 'door': if (e.exit) break; for (let i = 0; i < 6; i++) tone(300 + i * 140, 0.05, 'triangle', 0.09, i * 0.03, 900 + i * 140); break
      case 'crack': if (e.state === 'cruje') { tone(1397, 0.04, 'square', 0.06); tone(1109, 0.06, 'square', 0.06, 0.06) }
        noise(e.state === 'cae' ? 0.2 : 0.06, 0.12, 0, e.state === 'cae' ? 700 : 1800, 'bandpass'); break
      case 'photo': noise(0.05, 0.14, 0, 4200); tone(1760, 0.08, 'square', 0.04, 0.06); tone(880, 0.2, 'square', 0.04, 0.14); break
      case 'stomp': tone(700, 0.08, 'square', 0.04, 0, 300); for (let i = 0; i < 4; i++) noise(0.04, 0.06, 0.05 + i * 0.05, 1500, 'bandpass'); break
      case 'pot': if (e.state === 'rota') { noise(0.18, 0.18, 0, 2600); tone(190, 0.1, 'square', 0.05, 0, 90) } else { tone(1760, 0.05, 'square', 0.06); tone(1397, 0.07, 'square', 0.06, 0.07) } break
      case 'smash': noise(0.12, 0.14, 0, 900, 'bandpass'); if (e.kind === 'bombona' || e.kind === 'loca') metal(0, 0.08, 600); break
      case 'item': picked = a.currentTime; [659, 880, 1174].forEach((f, i) => tone(f, 0.08, 'square', 0.045, i * 0.055)); break
      case 'unlock': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'square', 0.035, i * 0.08)); break
      case 'water': for (let i = 0; i < 7; i++) tone(700 + (i % 3) * 350, 0.05, 'square', 0.035, i * 0.045, 1700); break
      case 'horns': [330, 415, 494].forEach(f => tone(f, 0.6, 'sawtooth', 0.05, 0, f * 1.02)); for (let i = 0; i < 5; i++) tone(470 - i * 26, 0.08, 'square', 0.04, 0.1 + i * 0.1, 380 - i * 24); break
      case 'hit': for (let i = 0; i < 6; i++) tone(520 - i * 70, 0.045, 'square', 0.06, i * 0.045); noise(0.16, 0.12, 0, 900); break
      case 'yawn': tone(440, 0.6, 'triangle', 0.14, 0, 160); break
      case 'boss': // Her coo, lower and slower each time she loses.
        if (e.state === 'pisada') { noise(0.14, 0.14, 0, 800, 'bandpass'); for (let i = 0; i < 6; i++) tone(700 - i * 40 - (TUNING.duel - e.left) * 60, 0.05, 'square', 0.05, i * 0.05, 500) }
        else if (e.state === 'carga') { for (let i = 0; i < 5; i++) noise(0.05, 0.09, i * 0.09, 1500, 'bandpass') }
        else if (e.state === 'choca') { tone(150, 0.2, 'square', 0.06, 0, 60); noise(0.12, 0.12, 0, 600, 'bandpass') }
        else if (e.state === 'baja') tone(1400, 0.5, 'square', 0.035, 0, 420)
        else [466, 440, 415, 311].forEach((f, i) => tone(f, i === 3 ? 0.4 : 0.12, 'square', 0.05, i * 0.13))
        break
      case 'clear': if (g.level.duel) { // Home, at last: the only tune that takes its time.
        [[440, 0], [523, 0.13], [659, 0.26], [880, 0.39], [784, 0.65], [880, 0.78], [1046, 0.91], [988, 1.17], [880, 1.3], [1319, 1.56]].forEach(([f, t], i) => tone(f, i === 9 ? 0.9 : 0.14, 'square', 0.045, t));
        [[110, 0], [87.3, 0.65], [98, 1.17], [110, 1.56]].forEach(([f, t], i) => { for (const m of [2, 3, 4]) tone(f * m, i === 3 ? 0.9 : 0.45, 'triangle', 0.07, t) }); for (let i = 0; i < 12; i++) clap(i * 0.13, i % 3 ? 0.04 : 0.08); break }
        [440, 523, 659, 880, 1046].forEach((f, i) => { tone(f, 0.13, 'square', 0.05, i * 0.1); tone(f / 2, 0.13, 'triangle', 0.14, i * 0.1) }); break
      case 'over': [392, 349, 330, 262, 196].forEach((f, i) => { tone(f, 0.2, 'square', 0.05, i * 0.18); tone(f / 2, 0.2, 'triangle', 0.14, i * 0.18) }); break
      default: break
    }
  }
  return { event, resume: () => { asleep = false; ready() }, 
    suspend: () => { asleep = true; void ctx?.suspend().catch(() => {}) }, setEffects: (on: boolean) => { effects = on; save(FX, on) },
    /** Before the first beat, while the card is read: only the clapping. */
    clapIn: (n: number) => { if (!music || ctx?.state !== 'running') return; level = 1; clap(0, 0.08); if (n % 2) clap(0.14, 0.05) },
    /** The keys in his pocket: nobody mentions it. */
    chink: (at = 0) => { if (!effects || ctx?.state !== 'running') return; level = 2.6; tone(2637, 0.07, 'triangle', 0.07, at); tone(3520, 0.11, 'triangle', 0.06, at + 0.05) },
    setMusic: (on: boolean) => { music = on; save(KEY, on) }, close: () => { try { void ctx?.close() } catch { /* Closed already. */ } ctx = null; out = null; band = null } }
}
