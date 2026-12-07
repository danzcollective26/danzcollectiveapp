/**
 * TEKNO K.O. (antes DANZ CLASH) — synthesized sound (F0). A 120 BPM metronome loop marks AL BEAT
 * and short noise/tone hits give feedback. No recorded or protected music is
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
  const tone = (freq: number, end: number, duration: number, volume: number, type: OscillatorType = 'sine') => {
    const c = ensure(); if (!c || !master || muted) return
    const t = c.currentTime, osc = c.createOscillator(), gain = c.createGain()
    osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration)
    gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
    osc.connect(gain).connect(master); osc.start(t); osc.stop(t + duration + 0.02)
  }
  const burst = (duration: number, volume: number, cutoff: number) => {
    const c = ensure(); if (!c || !master || !noise || muted) return
    const t = c.currentTime, src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain()
    src.buffer = noise; filter.type = 'bandpass'; filter.frequency.value = cutoff; filter.Q.value = 0.8
    gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
    src.connect(filter).connect(gain).connect(master); src.start(t); src.stop(t + duration + 0.02)
  }
  return {
    events(list) {
      for (const e of list) {
        switch (e.type) {
          case 'beat': tone(110, 45, 0.12, (e.value ?? 0) % 4 === 0 ? 0.32 : 0.2); break
          case 'hit': burst(0.12, 0.6, 900); tone(e.onBeat ? 660 : 180, 80, 0.1, e.onBeat ? 0.25 : 0.3, e.onBeat ? 'square' : 'sine'); break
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
