import { delightMuted } from '../../feel/sounds'
import { difficulty, type GameEvent } from './engine'

/**
 * BUTANO · sound, all synthesised (no samples, no licensed music). A rumba-flavoured loop over the
 * Andalusian cadence: hand claps, a cajón and a butane bottle being tapped, which is how you know he is
 * in your street. It runs on the game's own beat, so throws always land on it.
 */
const KEY = 'danz-butano-music-v1'
export function readMusic() { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }
function saveMusic(on: boolean) { try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* Optional preference. */ } }

const CHORDS = [[110, 220, 261.6, 329.6], [98, 196, 246.9, 293.7], [87.3, 174.6, 220, 261.6], [82.4, 164.8, 207.7, 246.9]]

export function createAudio() {
  let ctx: AudioContext | null = null, out: AudioNode | null = null, hiss: AudioBuffer | null = null, music = readMusic()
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
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02)
  }
  const noise = (len: number, vol: number, at = 0, freq = 4000, type: BiquadFilterType = 'highpass', q = 0.7) => {
    const a = ready(); if (!a || !out || !hiss) return
    const t = a.currentTime + at, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain()
    s.buffer = hiss; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.2, len + 0.02)
  }
  const clap = (at: number, vol = 0.16) => { noise(0.05, vol, at, 1700, 'bandpass', 1.1); noise(0.03, vol * 0.7, at + 0.011, 2300, 'bandpass', 1.1) }
  const metal = (at: number, vol = 0.05, f = 1240) => { tone(f, 0.28, 'triangle', vol, at); tone(f * 1.51, 0.18, 'sine', vol * 0.7, at); tone(f * 2.34, 0.1, 'sine', vol * 0.5, at) }

  function beat(n: number, loop: number) {
    const len = 60 / difficulty(loop).bpm, chord = CHORDS[Math.floor(n / 4) % 4], k = n % 4
    tone(k === 2 ? 95 : 120, 0.15, 'sine', 0.42, 0, 42); if (k % 2 === 1) noise(0.09, 0.1, 0, 900, 'bandpass', 0.8)
    // Rumba claps: the accents fall between the beats.
    if (k === 0) { clap(len * 0.5); clap(len * 0.75, 0.09) } else if (k === 1) { clap(0); clap(len * 0.5, 0.1) } else if (k === 2) { clap(len * 0.25, 0.09); clap(len * 0.5) } else { clap(0); clap(len * 0.5); clap(len * 0.75, 0.1) }
    tone(chord[0], len * 0.42, 'triangle', 0.2); if (k === 1 || k === 3) tone(chord[0] * 1.5, len * 0.25, 'triangle', 0.12, len * 0.5)
    // Plucked chord, strummed.
    for (const [at, v] of k % 2 ? [[len * 0.5, 0.03]] : [[0, 0.034], [len * 0.75, 0.024]]) chord.slice(1).forEach((f, i) => tone(f * 2, 0.22, 'sawtooth', v * 0.62, at + i * 0.012, f * 1.995))
    if (n % 8 === 7) { metal(0, 0.04); metal(len * 0.5, 0.045, 1490) }
  }
  function event(e: GameEvent, loop: number) {
    if (delightMuted()) return
    switch (e.type) {
      case 'beat': if (music) beat(e.beat, loop); break
      case 'windup': tone(300, 0.14, 'square', 0.025, 0, 460); break
      case 'throw': if (e.kind === 'zapatilla') noise(0.3, 0.1, 0, 1200, 'bandpass', 2); else metal(0, 0.09, 720); break
      case 'clank': metal(0, 0.075, 880 + Math.random() * 200); break
      case 'hiss': noise(0.4, 0.07, 0, 5200); break
      case 'jump': tone(330, 0.13, 'square', 0.04, 0, 620); break
      case 'land': if (e.hard) { tone(120, 0.2, 'sine', 0.3, 0, 50); noise(0.12, 0.1, 0, 500, 'bandpass') } else noise(0.04, 0.05, 0, 700, 'bandpass'); break
      case 'step': noise(0.025, 0.028, 0, 2200, 'bandpass'); break
      case 'climb': tone(520, 0.03, 'triangle', 0.03); break
      case 'bounce': tone(180, 0.32, 'sine', 0.2, 0, 640); if (e.torn) noise(0.25, 0.14, 0.05, 2600); break
      case 'score': tone(880, 0.07, 'triangle', 0.045); tone(e.points >= 300 ? 1480 : 1174, 0.1, 'triangle', 0.045, 0.06); break
      case 'stomp': tone(700, 0.08, 'square', 0.04, 0, 300); for (let i = 0; i < 4; i++) noise(0.04, 0.06, 0.05 + i * 0.05, 1500, 'bandpass'); break
      case 'pot': if (e.state === 'rota') { noise(0.18, 0.18, 0, 2600); tone(190, 0.1, 'square', 0.05, 0, 90) } else tone(1500, 0.05, 'triangle', 0.03); break
      case 'smash': noise(0.12, 0.14, 0, 900, 'bandpass'); if (e.kind === 'bombona' || e.kind === 'loca') metal(0, 0.08, 600); break
      case 'item': [659, 880, 1174].forEach((f, i) => tone(f, 0.12, 'triangle', 0.055, i * 0.06)); break
      case 'unlock': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'square', 0.035, i * 0.08)); break
      case 'water': for (let i = 0; i < 7; i++) tone(500 + Math.random() * 900, 0.09, 'sine', 0.06, i * 0.045, 1500); noise(0.4, 0.06, 0, 2500, 'bandpass'); break
      case 'horns': [330, 415, 494].forEach(f => tone(f, 0.6, 'sawtooth', 0.05, 0, f * 1.02)); for (let i = 0; i < 5; i++) tone(470 - i * 26, 0.08, 'square', 0.04, 0.1 + i * 0.1, 380 - i * 24); break
      case 'hit': tone(260, 0.3, 'square', 0.07, 0, 80); noise(0.12, 0.14, 0, 700, 'bandpass'); break
      case 'yawn': tone(420, 0.7, 'sine', 0.07, 0, 170); break
      case 'clear': [440, 523, 659, 880, 1046].forEach((f, i) => { tone(f, 0.24, 'triangle', 0.07, i * 0.1); clap(i * 0.1, 0.1) }); break
      case 'over': [392, 349, 330, 262].forEach((f, i) => tone(f, 0.32, 'triangle', 0.07, i * 0.2)); break
      default: break
    }
  }
  return { event, resume: () => { ready() }, setMusic: (on: boolean) => { music = on; saveMusic(on) }, close: () => { try { void ctx?.close() } catch { /* Closed already. */ } ctx = null; out = null } }
}
