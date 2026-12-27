import { delightMuted } from '../../feel/sounds'
import { difficulty, type GameEvent } from './engine'

/**
 * BUTANO · sound, all synthesised (no samples, no licensed music). An original chip tune in the voice of
 * an old arcade board: two pulse channels, a triangle bass and noise. The tune is a rumba over the
 * Andalusian cadence, with claps and a tapped butane bottle, and runs on the game's own beat.
 */
const KEY = 'danz-butano-music-v1'
export function readMusic() { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }
function saveMusic(on: boolean) { try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* Optional preference. */ } }

const CHORDS = [[110, 220, 261.6, 329.6], [98, 196, 246.9, 293.7], [87.3, 174.6, 220, 261.6], [82.4, 164.8, 207.7, 246.9]]

export function createAudio() {
  let ctx: AudioContext | null = null, out: AudioNode | null = null, hiss: AudioBuffer | null = null, music = readMusic(), right = false, level = 1
  const ready = () => {
    const Ctx = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    try {
      if (!ctx) {
        ctx = new Ctx(); const comp = ctx.createDynamicsCompressor(), vol = ctx.createGain(); vol.gain.value = 0.75; vol.connect(comp); comp.connect(ctx.destination); out = vol
        hiss = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      return ctx
    } catch { return null }
  }
  const tone = (f: number, len: number, type: OscillatorType, vol: number, at = 0, to = f) => {
    const a = ready(); if (!a || !out) return
    const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * level, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02)
  }
  const noise = (len: number, vol: number, at = 0, freq = 4000, type: BiquadFilterType = 'highpass', q = 0.7) => {
    const a = ready(); if (!a || !out || !hiss) return
    const t = a.currentTime + at, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
    s.buffer = hiss; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol * level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.2, len + 0.02)
  }
  const clap = (at: number, vol = 0.16) => { noise(0.05, vol, at, 1700, 'bandpass', 1.1); noise(0.03, vol * 0.7, at + 0.011, 2300, 'bandpass', 1.1) }
  const metal = (at: number, vol = 0.05, f = 1240) => { tone(f, 0.28, 'triangle', vol, at); tone(f * 1.51, 0.18, 'sine', vol * 0.7, at); tone(f * 2.34, 0.1, 'sine', vol * 0.5, at) }

  /** Lead, two bars of eighths per chord: 0 rests, the rest are steps of the chord table. */
  const RIFF = [3, 0, 2, 3, 0, 2, 1, 0, 2, 0, 3, 2, 0, 1, 0, 2]
  function beat(n: number, loop: number) {
    const len = 60 / difficulty(loop).bpm, chord = CHORDS[Math.floor(n / 4) % 4], k = n % 4
    tone(k === 2 ? 150 : 190, 0.09, 'triangle', 0.4, 0, 45); if (k % 2 === 1) noise(0.06, 0.09, 0, 2600)
    if (k === 0) { clap(len * 0.5, 0.1); clap(len * 0.75, 0.06) } else if (k === 2) { clap(len * 0.25, 0.06); clap(len * 0.5, 0.1) } else clap(len * 0.5, 0.08)
    // Walking triangle bass and a fast pulse arpeggio: how three voices pretended to be a band.
    tone(chord[0], len * 0.4, 'triangle', 0.26); tone(chord[0] * (k % 2 ? 1.5 : 2), len * 0.4, 'triangle', 0.2, len * 0.5)
    for (let i = 0; i < 6; i++) tone(chord[1 + (i % 3)] * 2, len / 7, 'square', 0.014, i * len / 6)
    for (let i = 0; i < 2; i++) { const s = RIFF[(n * 2 + i) % 16]; if (s) tone(chord[s] * (Math.floor(n / 16) % 2 ? 4 : 2), len * 0.36, 'square', 0.036, i * len / 2) }
    if (n % 8 === 7) { metal(0, 0.03); metal(len * 0.5, 0.034, 1490) }
  }
  function event(e: GameEvent, loop: number) {
    if (delightMuted()) return
    level = e.type === 'beat' ? 1 : 1.7 // Effects sit on top of the tune.
    switch (e.type) {
      case 'beat': if (music) beat(e.beat, loop); break
      case 'windup': tone(300, 0.14, 'square', 0.025, 0, 460); break
      case 'throw': if (e.kind === 'zapatilla') noise(0.3, 0.1, 0, 1200, 'bandpass', 2); else metal(0, 0.09, 720); break
      case 'clank': metal(0, 0.075, 880 + Math.random() * 200); break
      case 'hiss': noise(0.4, 0.07, 0, 5200); break
      case 'jump': for (let i = 0; i < 5; i++) tone(260 + i * 95, 0.03, 'square', 0.045, i * 0.022); break
      case 'land': if (e.hard) { tone(120, 0.2, 'sine', 0.3, 0, 50); noise(0.12, 0.1, 0, 500, 'bandpass') } else tone(130, 0.04, 'square', 0.035, 0, 80); break
      case 'step': tone(right ? 392 : 330, 0.035, 'square', 0.022); right = !right; break
      case 'climb': tone(right ? 587 : 494, 0.035, 'square', 0.022); right = !right; break
      case 'bounce': for (let i = 0; i < 8; i++) tone(200 * 1.16 ** i, 0.04, 'square', 0.05, i * 0.028); if (e.torn) noise(0.25, 0.14, 0.05, 2600); break
      case 'score': tone(988, 0.06, 'square', 0.04); tone(e.points >= 300 ? 1661 : 1319, 0.16, 'square', 0.04, 0.06); break
      case 'door': for (let i = 0; i < 6; i++) tone(300 + i * 140, 0.05, 'triangle', 0.09, i * 0.03, 900 + i * 140); break
      case 'crack': noise(e.state === 'cae' ? 0.2 : 0.06, 0.12, 0, e.state === 'cae' ? 700 : 1800, 'bandpass'); break
      case 'photo': noise(0.05, 0.14, 0, 4200); tone(1760, 0.08, 'square', 0.04, 0.06); tone(880, 0.2, 'square', 0.04, 0.14); break
      case 'stomp': tone(700, 0.08, 'square', 0.04, 0, 300); for (let i = 0; i < 4; i++) noise(0.04, 0.06, 0.05 + i * 0.05, 1500, 'bandpass'); break
      case 'pot': if (e.state === 'rota') { noise(0.18, 0.18, 0, 2600); tone(190, 0.1, 'square', 0.05, 0, 90) } else tone(1500, 0.05, 'triangle', 0.03); break
      case 'smash': noise(0.12, 0.14, 0, 900, 'bandpass'); if (e.kind === 'bombona' || e.kind === 'loca') metal(0, 0.08, 600); break
      case 'item': [659, 880, 1174].forEach((f, i) => tone(f, 0.08, 'square', 0.045, i * 0.055)); break
      case 'unlock': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'square', 0.035, i * 0.08)); break
      case 'water': for (let i = 0; i < 7; i++) tone(700 + (i % 3) * 350, 0.05, 'square', 0.035, i * 0.045, 1700); break
      case 'horns': [330, 415, 494].forEach(f => tone(f, 0.6, 'sawtooth', 0.05, 0, f * 1.02)); for (let i = 0; i < 5; i++) tone(470 - i * 26, 0.08, 'square', 0.04, 0.1 + i * 0.1, 380 - i * 24); break
      case 'hit': for (let i = 0; i < 6; i++) tone(520 - i * 70, 0.045, 'square', 0.06, i * 0.045); noise(0.16, 0.12, 0, 900); break
      case 'yawn': tone(440, 0.6, 'triangle', 0.14, 0, 160); break
      case 'clear': [440, 523, 659, 880, 1046].forEach((f, i) => { tone(f, 0.13, 'square', 0.05, i * 0.1); tone(f / 2, 0.13, 'triangle', 0.14, i * 0.1) }); break
      case 'over': [392, 349, 330, 262, 196].forEach((f, i) => { tone(f, 0.2, 'square', 0.05, i * 0.18); tone(f / 2, 0.2, 'triangle', 0.14, i * 0.18) }); break
      default: break
    }
  }
  return { event, resume: () => { ready() }, setMusic: (on: boolean) => { music = on; saveMusic(on) }, close: () => { try { void ctx?.close() } catch { /* Closed already. */ } ctx = null; out = null } }
}
