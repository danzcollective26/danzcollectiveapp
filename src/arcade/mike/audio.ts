/**
 * MIKE&MONEY · synthesized sound. Short tones and noise hits for the game events plus a light funky
 * loop (kick, clap, hats and a bass line) that gets busier during a boss. Nothing is recorded,
 * downloaded or cached; the context is suspended whenever the game pauses.
 */
import type { GameEvent } from './engine.ts'

export interface MikeAudio { /** `hold`: seconds the picture waits before the DROP leaves. */ events(list: GameEvent[], hold?: number): void; honk(): void; setMuted(muted: boolean): void; setRunning(running: boolean): void; setBoss(on: boolean): void; close(): void }

const BPM = 112, STEP = 60 / BPM / 4
// A minor pentatonic bass riff over two bars, in semitones from A1 (null = rest).
const RIFF: (number | null)[] = [0, null, 0, 12, null, 10, null, 7, 0, null, 3, null, 5, null, 7, 10, 0, null, 0, 12, null, 10, null, 7, 3, null, 5, 3, 0, null, -2, null]

export function createMikeAudio(): MikeAudio {
  type AudioCtor = typeof AudioContext
  const Ctor: AudioCtor | undefined = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext)
  let ctx: AudioContext | null = null, master: GainNode | null = null, music: GainNode | null = null, noise: AudioBuffer | null = null
  let muted = false, running = false, boss = false, timer = 0, nextStep = 0, stepIx = 0
  // The DROP: the loop falls silent until `fallAt` and comes back with every layer until step `partyUntil`.
  let partyUntil = 0, tailUntil = 0, sleep = 0
  const last: Record<string, number> = {}
  let cashRun = 0, cashAt = 0
  const ensure = () => {
    if (!Ctor) return null
    if (!ctx) {
      try {
        ctx = new Ctor()
        master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55
        // Keeps the DROP and a full street from clipping a phone speaker.
        const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 10; limit.attack.value = 0.004; limit.release.value = 0.18; master.connect(limit).connect(ctx.destination)
        music = ctx.createGain(); music.gain.value = 0.32; music.connect(master)
        noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate)
        const data = noise.getChannelData(0)
        let seed = 7654321
        for (let i = 0; i < data.length; i++) { seed = (seed * 16807) % 2147483647; data[i] = (seed / 2147483647) * 2 - 1 }
      } catch { ctx = null; return null }
    }
    return ctx
  }
  /** Lets a sound through at most once every `gap` seconds, so a crowd does not turn into noise. */
  const gate = (key: string, gap: number) => { const c = ctx; if (!c) return true; const t = c.currentTime; if (t - (last[key] ?? -9) < gap) return false; last[key] = t; return true }
  const tone = (freq: number, end: number, duration: number, volume: number, type: OscillatorType = 'sine', at = 0, out: AudioNode | null = master) => {
    const c = ensure(); if (!c || !out || muted) return
    const t = c.currentTime + at, osc = c.createOscillator(), gain = c.createGain()
    osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration)
    gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.006); gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(gain).connect(out); osc.start(t); osc.stop(t + duration + 0.03)
  }
  const burst = (duration: number, volume: number, cutoff: number, at = 0, out: AudioNode | null = master, type: BiquadFilterType = 'bandpass') => {
    const c = ensure(); if (!c || !out || !noise || muted) return
    const t = c.currentTime + at, src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain()
    src.buffer = noise; filter.type = type; filter.frequency.value = cutoff; filter.Q.value = 0.9
    gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.connect(filter).connect(gain).connect(out); src.start(t); src.stop(t + duration + 0.03)
  }
  const note = (semi: number) => 55 * 2 ** (semi / 12)

  // Lookahead scheduler for the loop: queues the next steps a little ahead of the audio clock.
  const schedule = () => {
    const c = ctx; if (!c || !music || muted || !running) return
    while (nextStep < c.currentTime + 0.12) {
      const at = nextStep - c.currentTime, s = stepIx % 32, beat = s % 4 === 0, party = stepIx < partyUntil
      if (party) {
        // Four on the floor, open hats and the riff an octave up, where a phone can play it.
        if (beat) { tone(190, 55, 0.2, 1, 'sine', at, music); burst(0.012, 0.6, 2200, at, music) }
        if (s % 4 === 2) burst(0.07, 0.34, 9000, at, music, 'highpass')
        const hook = RIFF[s]; if (hook !== null) { tone(note(hook + 24), note(hook + 24), STEP * 1.4, 0.3, 'sawtooth', at, music); tone(note(hook + 36), note(hook + 36), STEP * 0.9, 0.12, 'square', at, music) }
      }
      if (s % 8 === 0 || (boss && s % 8 === 6)) tone(120, 42, 0.22, 0.9, 'sine', at, music)
      if (s % 8 === 4) burst(0.13, 0.5, 1800, at, music)
      if (!beat || boss) burst(boss ? 0.03 : 0.025, boss ? 0.22 : 0.14, 8000, at, music, 'highpass')
      const r = RIFF[s]; if (r !== null) tone(note(r + (boss && s % 2 ? 12 : 0)), note(r) * 0.98, STEP * 1.6, 0.42, 'square', at, music)
      if (boss && s % 16 === 0) tone(880, 660, 0.25, 0.12, 'sawtooth', at, music)
      nextStep += STEP; stepIx++
    }
  }
  /** The fall: the loop stops, a riser climbs for two beats and everything comes back at once. */
  const fall = (hold = 0) => {
    const c = ensure(); if (!c || !music || !noise || muted) return
    const t = c.currentTime, wait = STEP * 8 + hold, src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain()
    src.buffer = noise; src.loop = true; filter.type = 'bandpass'; filter.Q.value = 1.4
    filter.frequency.setValueAtTime(400, t); filter.frequency.exponentialRampToValueAtTime(6000, t + wait)
    gain.gain.setValueAtTime(0.02, t); gain.gain.exponentialRampToValueAtTime(0.4, t + wait * 0.95); gain.gain.linearRampToValueAtTime(0.0001, t + wait)
    src.connect(filter).connect(gain).connect(master!); src.start(t); src.stop(t + wait + 0.02)
    for (let i = 0; i < 8; i++) burst(0.05, 0.12 + i * 0.03, 1700, hold + i * STEP)
    tone(170, 60, 0.5, 0.7, 'sine', wait); burst(0.35, 0.5, 2600, wait); burst(0.7, 0.3, 7000, wait, master, 'highpass')
    // Notes already queued fade with the bus; the loop starts again from its first step on the downbeat.
    music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(0.0001, t, 0.015); music.gain.setValueAtTime(0.42, t + wait - 0.004)
    stepIx = 0; partyUntil = 64; nextStep = t + wait; music.gain.setTargetAtTime(0.32, t + wait + STEP * 64, 0.3)
  }
  const startLoop = () => { const c = ensure(); if (!c || timer) return; nextStep = c.currentTime + 0.05; timer = window.setInterval(schedule, 40) }
  const stopLoop = () => { if (timer) { window.clearInterval(timer); timer = 0 } }

  return {
    events(list, hold = 0) {
      if (muted) return
      for (const e of list) switch (e.type) {
        case 'hit': if (gate('hit', 0.07)) tone(320 + Math.random() * 80, 160, 0.06, 0.12, 'triangle'); break
        case 'kill': if (e.kind === 'mochila') { if (gate('thud', 0.12)) { tone(210, 48, 0.24, 0.42, 'sine'); burst(0.1, 0.4, 420, 0, master, 'lowpass'); burst(0.14, 0.3, 300, 0.42, master, 'lowpass'); tone(120, 42, 0.16, 0.34, 'sine', 0.42) } break }
          if (gate((e.r ?? 12) > 30 ? 'fall' : 'kill', 0.06)) { const big = (e.r ?? 12) > 30; tone(big ? 300 : 620 + Math.random() * 120, big ? 60 : 1100, big ? 0.4 : 0.09, big ? 0.4 : 0.16, big ? 'sawtooth' : 'square'); burst(big ? 0.35 : 0.06, big ? 0.5 : 0.18, big ? 600 : 2600) } break
        case 'pickup': {
          // Ka-ching: bills picked up in a row climb the scale.
          const c = ensure(); if (!c || !gate('cash', 0.035)) break
          cashRun = c.currentTime - cashAt < 0.5 ? Math.min(cashRun + 1, 12) : 0; cashAt = c.currentTime
          const f = 880 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][cashRun] / 12)
          tone(f, f, 0.08, 0.09, 'triangle'); tone(f * 1.5, f * 1.5, 0.06, 0.05, 'sine', 0.03)
          break
        }
        case 'hurt': if (gate('hurt', 0.3)) { tone(260, 90, 0.18, 0.35, 'sawtooth'); burst(0.1, 0.3, 400) } break
        case 'level': [0, 4, 7, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), 523 * 2 ** (s / 12), 0.16, 0.2, 'square', i * 0.07)); break
        case 'ready': tone(784, 784, 0.12, 0.2, 'square'); tone(1175, 1175, 0.22, 0.2, 'square', 0.11); break
        // He gathers himself with a short rise, and the blow sounds when the wave is seen to leave.
        case 'drop': if (hold) tone(140, 620, hold, 0.22, 'sawtooth'); tone(180, 60, 0.5, 0.7, 'sine', hold); burst(0.04, 0.6, 2400, hold); burst(0.45, 0.45, 700, hold, master, 'lowpass'); tone(1200, 200, 0.4, 0.12, 'sawtooth', hold); fall(hold); break
        case 'windup': if (gate('windup', 0.25)) { tone(330, 740, 0.5, 0.14, 'sawtooth'); burst(0.4, 0.1, 3000) } break
        case 'rage': [0, 0.12, 0.24].forEach((at, i) => tone(300 + i * 90, 240 + i * 90, 0.14, 0.24, 'sawtooth', at)); break
        case 'bossdown': tone(420, 45, 0.9, 0.5, 'sawtooth'); burst(0.6, 0.5, 900); [0, 7, 12, 19].forEach((s, i) => tone(523 * 2 ** (s / 12), 523 * 2 ** (s / 12), 0.3, 0.16, 'square', 0.35 + i * 0.09)); break
        case 'boom': if (gate('boom', 0.1)) { burst(0.3, 0.45, 500, 0, master, 'lowpass'); tone(110, 40, 0.25, 0.4) } break
        case 'boss': [0, 0.28].forEach(at => tone(440, 330, 0.24, 0.22, 'sawtooth', at)); break
        case 'situation': tone(660, 660, 0.1, 0.12, 'square'); tone(990, 990, 0.14, 0.12, 'square', 0.1); break
        case 'legend': [0, 5, 9].forEach((s, i) => tone(660 * 2 ** (s / 12), 660 * 2 ** (s / 12), 0.3, 0.08, 'sine', i * 0.09)); break
        case 'chest': {
          // Slot machine: reels tick, then a jingle, bigger for a jackpot.
          for (let i = 0; i < 10; i++) burst(0.02, 0.18, 3200, i * 0.06)
          const n = e.items?.length ?? 1
          ;[0, 4, 7, 12, 16, 19].slice(0, 2 + n).forEach((st, i) => tone(523 * 2 ** (st / 12), 523 * 2 ** (st / 12), 0.2, 0.2, 'square', 0.65 + i * 0.08))
          break
        }
        // The end of a run also stops the loop: these keep the sound awake until the tune is over.
        case 'win': tailUntil = (ctx?.currentTime ?? 0) + 1.2; [0, 4, 7, 12, 16].forEach((s, i) => tone(392 * 2 ** (s / 12), 392 * 2 ** (s / 12), 0.25, 0.22, 'square', i * 0.11)); break
        case 'lose': tailUntil = (ctx?.currentTime ?? 0) + 1.2; [0, -3, -6, -10].forEach((s, i) => tone(330 * 2 ** (s / 12), 300 * 2 ** (s / 12), 0.3, 0.2, 'triangle', i * 0.16)); break
      }
    },
    honk() { if (!muted && gate('honk', 0.5)) { tone(415, 415, 0.16, 0.12, 'square'); tone(523, 523, 0.16, 0.1, 'square'); tone(415, 415, 0.2, 0.12, 'square', 0.2) } },
    setMuted(value) { muted = value; if (master && ctx) master.gain.setTargetAtTime(value ? 0 : 0.55, ctx.currentTime, 0.02); if (value) stopLoop(); else if (running) startLoop() },
    setRunning(value) {
      running = value; window.clearTimeout(sleep)
      if (value) { const c = ensure(); if (!c) return; void c.resume().catch(() => {}); if (!muted) startLoop() }
      else {
        stopLoop(); const c = ctx; if (!c || c.state !== 'running') return
        const rest = () => { if (!running) void c.suspend().catch(() => {}) }, left = tailUntil - c.currentTime
        if (left > 0) sleep = window.setTimeout(rest, left * 1000); else rest()
      }
    },
    setBoss(on) { boss = on },
    close() { stopLoop(); window.clearTimeout(sleep); const c = ctx; ctx = null; master = null; music = null; if (c) void c.close().catch(() => {}) },
  }
}
