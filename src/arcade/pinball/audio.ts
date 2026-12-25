/**
 * DANZ PINBALL · synthesized sound. Every hit, the flippers and a club beat (kick, hat, bass) are made in the
 * browser with Web Audio: no recorded or protected music, nothing downloaded or cached.
 * The beat follows the table's BPM and opens up (bass line, louder hats) during the table mode.
 */
import type { HitKind } from './scoring'

export interface PinballAudio {
  hit(kind: HitKind): void
  flipper(): void
  launch(): void
  drain(): void
  jackpot(): void
  setMode(on: boolean): void
  setMuted(muted: boolean): void
  start(bpm: number): void
  stop(): void
  close(): void
}

const MUTE_KEY = 'danz-pinball-muted'
export const readPinballMuted = () => { try { return localStorage.getItem(MUTE_KEY) === 'true' } catch { return false } }
export const savePinballMuted = (m: boolean) => { try { localStorage.setItem(MUTE_KEY, String(m)) } catch { /* Local preference only. */ } }

export function createPinballAudio(initialMuted = false): PinballAudio {
  type Ctor = typeof AudioContext
  const AC: Ctor | undefined = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext)
  let ctx: AudioContext | null = null, master: GainNode | null = null, noise: AudioBuffer | null = null
  let muted = initialMuted, mode = false, timer = 0, bpm = 126, step = 0, nextAt = 0, duckUntil = 0
  const ensure = () => {
    if (!AC) return null
    if (!ctx) {
      try {
        ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.45; master.connect(ctx.destination)
        noise = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate)
        const d = noise.getChannelData(0); let seed = 99991
        for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1 }
      } catch { ctx = null; return null }
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return ctx
  }
  const tone = (f: number, end: number, dur: number, vol: number, type: OscillatorType = 'square', at?: number) => {
    const c = ensure(); if (!c || !master || muted) return
    const t = at ?? c.currentTime, o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur)
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02)
  }
  const hiss = (dur: number, vol: number, cutoff: number, at?: number) => {
    const c = ensure(); if (!c || !master || !noise || muted) return
    const t = at ?? c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = cutoff
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur)
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.02)
  }
  /** Wind: band-passed noise whose centre sweeps (orbits and ramps). */
  const whoosh = (dur: number, vol: number, from: number, to: number) => {
    const c = ensure(); if (!c || !master || !noise || muted) return
    const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur)
    g.gain.setValueAtTime(0.0005, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0005, t + dur)
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + 0.02)
  }
  /** Solenoid: the low mechanical thunk under every coil (flippers, pops, slings, kickers). */
  const coil = (vol: number) => { tone(75, 38, 0.07, vol, 'sine'); hiss(0.025, vol * 0.4, 500) }
  const arp = (notes: number[], gap: number, vol: number) => { const c = ensure(); if (!c) return; notes.forEach((n, i) => tone(n, n, 0.12, vol, 'square', c.currentTime + i * gap)) }
  // Club beat: four-on-the-floor kick, off-beat hats, bass line in the mode. Scheduled 120 ms ahead.
  const BASS = [55, 55, 65.4, 55, 73.4, 55, 65.4, 49]
  const tick = () => {
    const c = ctx; if (!c || muted) return
    const sixteenth = 60 / bpm / 4
    while (nextAt < c.currentTime + 0.12) {
      const s = step % 16
      // The beat ducks under jackpots and call-outs.
      const k = nextAt < duckUntil ? 0.3 : 1
      if (s % 4 === 0) tone(120, 42, 0.16, 0.5 * k, 'sine', nextAt)
      if (s % 4 === 2) hiss(0.04, (mode ? 0.14 : 0.07) * k, 7000, nextAt)
      if (mode && s % 2 === 1) tone(BASS[(step >> 1) % 8], BASS[(step >> 1) % 8], sixteenth * 0.9, 0.12 * k, 'sawtooth', nextAt)
      nextAt += sixteenth; step++
    }
  }
  return {
    hit(kind) {
      if (kind === 'pop') { coil(0.3); tone(880, 440, 0.07, 0.12); hiss(0.03, 0.06, 3000) }
      else if (kind === 'sling') { coil(0.28); tone(300, 160, 0.06, 0.12) }
      else if (kind === 'drop') tone(520, 260, 0.09, 0.12, 'triangle')
      else if (kind === 'jko') arp([660, 990], 0.05, 0.08)
      else if (kind === 'ramp' || kind === 'loop') { whoosh(0.5, 0.18, kind === 'loop' ? 400 : 300, kind === 'loop' ? 2600 : 1800); arp(kind === 'ramp' ? [392, 523, 659, 784] : [440, 554, 659], 0.05, 0.08) }
      else if (kind === 'spinner') tone(1400, 1300, 0.025, 0.05)
      else if (kind === 'inlane') tone(740, 740, 0.05, 0.05, 'triangle')
      else if (kind === 'toplane') tone(990, 1320, 0.05, 0.07, 'triangle')
      else if (kind === 'saucer') { coil(0.35); tone(90, 50, 0.4, 0.3, 'sawtooth'); hiss(0.3, 0.08, 800) }
      else if (kind === 'mover') { tone(1200, 600, 0.08, 0.12, 'square'); tone(600, 1200, 0.08, 0.06) }
      else if (kind === 'boss') { coil(0.4); tone(160, 55, 0.35, 0.28, 'sawtooth'); hiss(0.18, 0.12, 700) }
      else if (kind === 'skyramp') { whoosh(0.9, 0.2, 250, 3000); arp([392, 523, 659, 784, 1046], 0.06, 0.1) }
      else if (kind === 'kickback') { coil(0.4); tone(80, 400, 0.18, 0.25, 'sawtooth'); hiss(0.15, 0.1, 1200) }
    },
    flipper() { coil(0.22); tone(180, 90, 0.035, 0.06, 'square'); hiss(0.02, 0.05, 2000) },
    launch() { hiss(0.25, 0.12, 400); tone(200, 600, 0.25, 0.08, 'sawtooth') },
    drain() { tone(330, 60, 0.6, 0.15, 'sawtooth') },
    jackpot() { if (ctx) duckUntil = ctx.currentTime + 1.3; arp([523, 659, 784, 1046, 784, 1046], 0.07, 0.1) },
    setMode(on) { mode = on },
    setMuted(m) { muted = m; if (master && ctx) master.gain.setValueAtTime(m ? 0 : 0.45, ctx.currentTime) },
    start(b) {
      bpm = b; const c = ensure(); if (!c) return
      if (!timer) { nextAt = c.currentTime + 0.05; step = 0; timer = window.setInterval(tick, 40) }
    },
    stop() { if (timer) { window.clearInterval(timer); timer = 0 } },
    close() { this.stop(); void ctx?.close().catch(() => {}); ctx = null; master = null },
  }
}
