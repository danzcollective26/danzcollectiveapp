import { delightMuted } from '../../feel/sounds'
import { difficulty, type GameEvent } from './engine'

/**
 * MONTAJE · sound, synthesised with Web Audio (no samples, no licensed tracks).
 * The music is a four-on-the-floor loop driven by the game's own beat, so BAULDOZER's throws land on
 * the kick and the wind-up is the snare before it. Effects follow the app-wide "sonidos" preference;
 * the music has its own switch.
 */
const MUSIC_KEY = 'danz-montaje-music-v1'
export function readMusic() { try { return localStorage.getItem(MUSIC_KEY) !== 'off' } catch { return true } }
export function saveMusic(on: boolean) { try { localStorage.setItem(MUSIC_KEY, on ? 'on' : 'off') } catch { /* Optional preference. */ } }

/** A minor bass line, eight beats long. */
const BASS = [55, 55, 65.4, 55, 73.4, 55, 65.4, 49]

export function createAudio() {
  let ctx: AudioContext | null = null, master: GainNode | null = null, music = readMusic()
  const ready = () => {
    if (typeof window === 'undefined') return null
    const Ctx = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return null
    try {
      if (!ctx) { ctx = new Ctx(); master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination) }
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      return ctx
    } catch { return null }
  }
  const tone = (freq: number, len: number, type: OscillatorType, vol: number, at = 0, slide = 1) => {
    const a = ready(); if (!a || !master) return
    const t = a.currentTime + at, o = a.createOscillator(), gn = a.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t)
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + len)
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(gn).connect(master); o.start(t); o.stop(t + len + 0.02)
  }
  const noise = (len: number, vol: number, at = 0, high = 6000) => {
    const a = ready(); if (!a || !master) return
    const t = a.currentTime + at, n = Math.floor(a.sampleRate * len), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
    const src = a.createBufferSource(), f = a.createBiquadFilter(), gn = a.createGain()
    src.buffer = buf; f.type = 'highpass'; f.frequency.value = high
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + len)
    src.connect(f).connect(gn).connect(master); src.start(t)
  }

  function event(e: GameEvent, loop: number) {
    const sfx = !delightMuted()
    if (e.type === 'beat') {
      if (!music || !sfx) return
      const beatLen = 60 / difficulty(loop).bpm
      tone(110, 0.16, 'sine', 0.5, 0, 0.4)
      noise(0.04, 0.08, beatLen / 2)
      tone(BASS[e.beat % BASS.length], beatLen * 0.45, 'sawtooth', 0.07, beatLen / 2)
      if (loop > 0 && e.beat % 2) noise(0.03, 0.05, beatLen * 0.75)
      return
    }
    if (!sfx) return
    switch (e.type) {
      case 'windup': noise(0.12, 0.12, 0, 1800); break
      case 'throw': tone(196, 0.12, 'square', 0.06, 0, 0.6); break
      case 'jump': tone(392, 0.12, 'square', 0.04, 0, 1.6); break
      case 'land': tone(140, 0.05, 'triangle', 0.05); break
      case 'climb': tone(620, 0.025, 'triangle', 0.018); break
      case 'score': tone(880, 0.07, 'triangle', 0.04); tone(1320, 0.09, 'triangle', 0.035, 0.06); break
      case 'near': tone(1568, 0.08, 'sine', 0.05); break
      case 'telegraph': tone(1046, 0.05, 'sine', 0.025); break
      case 'zap': noise(0.18, 0.12, 0, 3000); tone(80, 0.18, 'sawtooth', 0.05, 0, 2); break
      case 'pickup': [523, 659, 784].forEach((f, i) => tone(f, 0.1, 'square', 0.04, i * 0.06)); break
      case 'smash': noise(0.08, 0.16, 0, 800); tone(240, 0.1, 'square', 0.06, 0, 0.5); break
      case 'drop': tone(880, 0.5, 'sawtooth', 0.06, 0, 0.2); noise(0.4, 0.14, 0.1, 400); break
      case 'die': tone(392, 0.6, 'square', 0.06, 0, 0.25); break
      case 'clear': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.06, i * 0.11)); break
      case 'life': [784, 988, 1175].forEach((f, i) => tone(f, 0.12, 'triangle', 0.05, i * 0.08)); break
      case 'over': [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'triangle', 0.06, i * 0.22)); break
      default: break
    }
  }
  return {
    event,
    resume: () => { ready() },
    setMusic: (on: boolean) => { music = on; saveMusic(on) },
    close: () => { try { void ctx?.close() } catch { /* Already closed. */ } ctx = null; master = null },
  }
}
