/**
 * TEKNO K.O. (antes DANZ CLASH) — synthesized sound. A 120 BPM techno loop (kick, hats, clap and
 * bass) is scheduled from the engine's own beats, so AL BEAT is always what you hear. No recorded or protected music is
 * used, nothing is downloaded and nothing is cached.
 */
import type { ClashEvent } from './engine'

export interface ClashAudio { events(list: ClashEvent[]): void; setMuted(muted: boolean): void; resume(): void; close(): void }

export function createClashAudio(): ClashAudio {
  type AudioCtor = typeof AudioContext
  const Ctor: AudioCtor | undefined = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext)
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let noise: AudioBuffer | null = null
  let muted = false
  const ensure = () => {
    if (!Ctor) return null
    if (!ctx) {
      try {
        ctx = new Ctor()
        master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination)
        noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate)
        const data = noise.getChannelData(0)
        // Fixed pseudo-random noise so the sound is identical every session.
        let seed = 1234567
        for (let i = 0; i < data.length; i++) { seed = (seed * 16807) % 2147483647; data[i] = (seed / 2147483647) * 2 - 1 }
      } catch { ctx = null; return null }
    }
    return ctx
  }
  const tone = (freq: number, end: number, duration: number, volume: number, type: OscillatorType = 'sine', delay = 0) => {
    const c = ensure(); if (!c || !master || muted) return
    const t = c.currentTime + delay, osc = c.createOscillator(), gain = c.createGain()
    osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration)
    gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
    osc.connect(gain).connect(master); osc.start(t); osc.stop(t + duration + 0.02)
  }
  const burst = (duration: number, volume: number, cutoff: number, delay = 0) => {
    const c = ensure(); if (!c || !master || !noise || muted) return
    const t = c.currentTime + delay, src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain()
    src.buffer = noise; filter.type = 'bandpass'; filter.frequency.value = cutoff; filter.Q.value = 0.8
    gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
    src.connect(filter).connect(gain).connect(master); src.start(t); src.stop(t + duration + 0.02)
  }
  /** Seconds in a sixteenth at 120 BPM. */
  const SIXTEENTH = 0.125
  const BASS = [55, 55, 65.4, 49]
  const groove = (beat: number) => {
    const bar = Math.floor(beat / 4), root = BASS[Math.floor(bar / 2) % 4]
    tone(150, 42, 0.2, 0.5)
    burst(0.045, 0.16, 8500, SIXTEENTH * 2)
    if (beat % 2) burst(0.11, 0.2, 1700)
    for (const step of [1, 2, 3]) if ((beat * 3 + step) % 4 !== 1) tone(root * (step === 3 && bar % 2 ? 2 : 1), root * 0.98, 0.1, 0.15, 'sawtooth', SIXTEENTH * step)
    if (bar % 4 > 1) tone(root * [8, 12, 9.5, 16][beat % 4], root * 8, 0.09, 0.05, 'square', SIXTEENTH * (beat % 3 + 1))
  }
  return {
    events(list) {
      for (const e of list) {
        switch (e.type) {
          case 'beat': groove(e.value ?? 0); break
          case 'hit': {
            const power = Math.min(1, (e.value ?? 40) / 110)
            burst(0.07 + power * 0.1, 0.5 + power * 0.35, 1500 - power * 900); tone(190 - power * 60, 46, 0.12 + power * 0.12, 0.4 + power * 0.25)
            if (e.onBeat) tone(660, 990, 0.12, 0.16, 'square'); if (e.counter) tone(1200, 300, 0.2, 0.18, 'triangle')
            break
          }
          case 'cut': tone(880, 1760, 0.22, 0.26, 'triangle'); burst(0.05, 0.5, 5200); break
          case 'break': burst(0.4, 0.7, 2600); tone(420, 60, 0.45, 0.35, 'sawtooth'); break
          case 'tech': tone(520, 780, 0.1, 0.22, 'square'); break
          case 'dash': burst(0.09, 0.16, 1200); break
          case 'whiff': burst(0.06, 0.1, 2200); break
          case 'block': burst(0.06, 0.35, 2400); break
          case 'armor': tone(90, 60, 0.2, 0.4, 'sawtooth'); break
          case 'throw': burst(0.18, 0.5, 500); break
          case 'super': tone(220, 1200, 0.5, 0.25, 'sawtooth'); break
          case 'projectile': tone(500, 900, 0.12, 0.15, 'triangle'); break
          case 'clash': burst(0.15, 0.45, 3000); break
          case 'ko': tone(300, 40, 0.8, 0.35, 'sawtooth'); break
          case 'fight': tone(440, 880, 0.18, 0.2, 'square'); break
        }
      }
    },
    setMuted(value) { muted = value; if (master && ctx) master.gain.setValueAtTime(value ? 0 : 0.5, ctx.currentTime) },
    resume() { const c = ensure(); if (c?.state === 'suspended') void c.resume().catch(() => undefined) },
    close() { if (ctx) void ctx.close().catch(() => undefined); ctx = null; master = null },
  }
}
