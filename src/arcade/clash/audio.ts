/**
 * TEKNO K.O. (antes DANZ CLASH) — synthesized sound. A 120 BPM techno loop (kick, hats, clap and
 * bass) is scheduled from the engine's own beats, so AL BEAT is always what you hear. No recorded or protected music is
 * used, nothing is downloaded and nothing is cached.
 *
 * Music and hits have their own channel: a hit pushes the music down for a moment, so it never gets
 * lost under the kick, and each has parts above 300 Hz because a phone cannot play what is below.
 */
import type { ClashEvent } from './engine'
import type { FighterDef, MoveSlot } from './fighters'

/** How close the fight is to its end, for the music. */
export interface ClashMood { /** 0 calm, 1 somebody about to fall or with a DROP ready. */ heat: number }
export interface ClashAudio { events(list: ClashEvent[], mood?: ClashMood): void; setMuted(muted: boolean): void; resume(): void; close(): void }

const MUSIC = 0.62, SFX = 0.92
/** What the blow is made of. */
type Matter = 'puño' | 'tela' | 'metal' | 'chispa'
const SPECIAL: Record<FighterDef['id'], Matter> = {
  juanfranela: 'tela', mesm: 'tela', cosanostra: 'tela', leonidas: 'metal', tomyhawk: 'metal', bauldozer: 'metal', jokannon: 'metal',
  luismisil: 'chispa', alpixel: 'chispa', chicharro: 'chispa', roncero: 'tela', monolito: 'puño',
}
export const matterOf = (by?: FighterDef['id'], slot?: MoveSlot): Matter => by && (slot === 'special' || slot === 'special2' || slot === 'antiair' || slot === 'super') ? SPECIAL[by] : 'puño'

export function createClashAudio(): ClashAudio {
  type AudioCtor = typeof AudioContext
  const Ctor: AudioCtor | undefined = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext)
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let music: GainNode | null = null
  let sfx: GainNode | null = null
  /** Everything musical goes through this filter: it opens with the fight and closes on a K.O. */
  let sweep: BiquadFilterNode | null = null
  let noise: AudioBuffer | null = null
  let curve: Float32Array<ArrayBuffer> | null = null
  let muted = false
  /** The training has no starting bell, so the first beat opens the music. */
  let opened = false
  // Fixed pseudo-random numbers so the sound is identical every session.
  let seed = 1234567
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const vary = () => 1 + (random() - 0.5) * 0.16
  const ensure = () => {
    if (!Ctor) return null
    if (!ctx) {
      try {
        const c = ctx = new Ctor()
        const limiter = c.createDynamicsCompressor()
        limiter.threshold.value = -10; limiter.knee.value = 4; limiter.ratio.value = 12; limiter.attack.value = 0.002; limiter.release.value = 0.12
        limiter.connect(c.destination)
        master = c.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(limiter)
        sweep = c.createBiquadFilter(); sweep.type = 'lowpass'; sweep.frequency.value = 700; sweep.connect(master)
        music = c.createGain(); music.gain.value = MUSIC; music.connect(sweep)
        sfx = c.createGain(); sfx.gain.value = SFX; sfx.connect(master)
        noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1
        curve = new Float32Array(512); for (let i = 0; i < 512; i++) curve[i] = Math.tanh((i / 255.5 - 1) * 3)
      } catch { ctx = null; return null }
    }
    return ctx
  }
  type Bus = 'music' | 'sfx'
  const out = (bus: Bus) => bus === 'music' ? music! : sfx!
  const envelope = (gain: GainNode, volume: number, t: number, duration: number) => {
    gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.002); gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
  }
  /** `dirty` saturates the wave: it adds the harmonics that let a small speaker suggest the bass. */
  const tone = (freq: number, end: number, duration: number, volume: number, type: OscillatorType = 'sine', delay = 0, bus: Bus = 'sfx', dirty = false) => {
    const c = ensure(); if (!c || !master || muted) return
    const t = c.currentTime + delay, osc = c.createOscillator(), gain = c.createGain()
    osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration)
    envelope(gain, volume, t, duration)
    if (dirty) { const shaper = c.createWaveShaper(); shaper.curve = curve; osc.connect(shaper).connect(gain) } else osc.connect(gain)
    gain.connect(out(bus)); osc.start(t); osc.stop(t + duration + 0.02)
  }
  const burst = (duration: number, volume: number, cutoff: number, delay = 0, bus: Bus = 'sfx', type: BiquadFilterType = 'bandpass', end = cutoff) => {
    const c = ensure(); if (!c || !master || !noise || muted) return
    const t = c.currentTime + delay, src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain()
    src.buffer = noise; filter.type = type; filter.Q.value = 0.8; filter.frequency.setValueAtTime(cutoff, t); if (end !== cutoff) filter.frequency.exponentialRampToValueAtTime(end, t + duration)
    envelope(gain, volume, t, duration)
    src.connect(filter).connect(gain).connect(out(bus)); src.start(t, random() * 0.6); src.stop(t + duration + 0.02)
  }
  /** The music steps back while something lands. */
  const duck = (to: number, hold: number) => {
    if (!ctx || !music || muted) return
    const t = ctx.currentTime; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(MUSIC * to, t, 0.004); music.gain.setTargetAtTime(MUSIC, t + hold, 0.05)
  }
  const open = (hertz: number, over: number, delay = 0) => { opened = true; if (ctx && sweep) sweep.frequency.setTargetAtTime(hertz, ctx.currentTime + delay, over) }
  /** Seconds in a sixteenth at 120 BPM. */
  const SIXTEENTH = 0.125
  const BASS = [55, 55, 65.4, 49]
  const groove = (beat: number, heat: number) => {
    const bar = Math.floor(beat / 4), root = BASS[Math.floor(bar / 2) % 4]
    tone(150, 46, 0.2, 0.5, 'sine', 0, 'music', true); burst(0.012, 0.2, 3000, 0, 'music', 'highpass')
    burst(0.045, 0.3, 8500, SIXTEENTH * 2, 'music')
    if (beat % 2) burst(0.11, 0.45, 1700, 0, 'music')
    for (const step of [1, 2, 3]) if ((beat * 3 + step) % 4 !== 1) {
      const high = step === 3 && bar % 2 ? 2 : 1
      tone(root * 2 * high, root * 1.96, 0.1, 0.16, 'sawtooth', SIXTEENTH * step, 'music'); tone(root * 4, root * 3.92, 0.07, 0.07, 'square', SIXTEENTH * step, 'music')
    }
    if (bar % 4 > 1) tone(root * [8, 12, 9.5, 16][beat % 4], root * 8, 0.09, 0.07, 'square', SIXTEENTH * (beat % 3 + 1), 'music')
    // Somebody is about to fall: sixteenth hats and a second line on top.
    if (heat > 0.5) { for (const step of [0, 1, 3]) burst(0.03, 0.2, 9500, SIXTEENTH * step, 'music'); tone(root * [16, 19, 24, 19][beat % 4], root * 16, 0.1, 0.06, 'sawtooth', SIXTEENTH * 2, 'music') }
  }
  /** Click, crunch and body: what tells a blow from a kick drum. */
  const blow = (value: number, matter: Matter, counter: boolean, final: boolean) => {
    const w = Math.min(1, value / 110), v = vary()
    duck(final ? 0.2 : 0.45, final ? 0.4 : 0.08 + w * 0.08)
    burst(0.012, 0.9, 3500, 0, 'sfx', 'highpass')
    burst(0.06 + w * 0.08, 1.5 + w * 0.8, (1500 - w * 500) * v)
    tone((330 - w * 110) * v, (110 - w * 30) * v, 0.1 + w * 0.1, 0.42 + w * 0.22, 'sine', 0, 'sfx', true)
    if (matter === 'metal') { tone(1870 * v, 1810 * v, 0.16, 0.16, 'square'); tone(2790 * v, 2720 * v, 0.11, 0.1, 'square') }
    else if (matter === 'tela') burst(0.13, 0.7, 2600, 0.012, 'sfx', 'bandpass', 900)
    else if (matter === 'chispa') { tone(1400 * v, 240, 0.13, 0.17, 'sawtooth'); tone(700 * v, 2100, 0.07, 0.09, 'square', 0.03) }
    if (counter) tone(1500, 380, 0.2, 0.22, 'triangle')
    if (final) { burst(0.55, 1.5, 1400, 0, 'sfx', 'lowpass', 160); tone(190, 48, 0.6, 0.7, 'sine', 0, 'sfx', true); burst(0.5, 0.35, 6000, 0.03, 'sfx', 'highpass') }
  }
  return {
    events(list, mood) {
      if (!list.length || muted || !ensure()) return
      for (const e of list) {
        switch (e.type) {
          case 'beat': if (!opened) open(9000, 0.12); groove(e.value ?? 0, mood?.heat ?? 0); break
          case 'hit': blow(e.value ?? 40, matterOf(e.by, e.slot), Boolean(e.counter), Boolean(e.final)); if (e.onBeat) tone(990, 1480, 0.12, 0.14, 'square'); break
          case 'swing': { const heavy = e.slot !== 'jab', v = vary(); if (e.slot !== 'throw') burst(heavy ? 0.12 : 0.06, heavy ? 0.34 : 0.22, (heavy ? 700 : 1200) * v, 0, 'sfx', 'bandpass', (heavy ? 1900 : 2600) * v); break }
          case 'cut': duck(0.4, 0.14); tone(880, 1760, 0.22, 0.3, 'triangle'); tone(2640, 2600, 0.16, 0.1, 'square'); burst(0.05, 0.8, 5200); break
          case 'break': duck(0.25, 0.3); burst(0.4, 1.3, 2600); tone(420, 90, 0.45, 0.35, 'sawtooth'); break
          case 'buy': tone(1320, 1320, 0.07, 0.2, 'square'); tone(1760, 1760, 0.22, 0.2, 'square', 0.07); break
          case 'back': burst(0.05, 0.5, 2200); tone(300, 220, 0.07, 0.2, 'triangle'); break
          case 'tech': tone(520, 780, 0.1, 0.22, 'square'); burst(0.05, 0.6, 1800); break
          case 'dash': burst(0.09, 0.35, 1200); break
          case 'land': tone(150, 70, 0.07, 0.24, 'sine', 0, 'sfx', true); burst(0.05, 0.3, 800); break
          case 'fall': tone(120, 42, 0.2, e.value ? 0.62 : 0.45, 'sine', 0, 'sfx', true); burst(0.12, e.value ? 0.9 : 0.6, 500, 0, 'sfx', 'lowpass', 140); burst(0.05, 0.35, 1900, 0.01); break
          case 'block': duck(0.7, 0.05); burst(0.05, 0.9, 2600 * vary()); tone(720, 520, 0.05, 0.18, 'square'); break
          case 'armor': tone(180, 110, 0.2, 0.4, 'sawtooth', 0, 'sfx', true); burst(0.06, 0.7, 900); break
          case 'throw': duck(0.4, 0.2); burst(0.1, 0.6, 1100); burst(0.16, 1.3, 700, 0.12); tone(220, 70, 0.2, 0.55, 'sine', 0.12, 'sfx', true); break
          // The music goes under water for the freeze and comes back with the first hit.
          case 'super': open(260, 0.03); open(9000, 0.05, 0.45); tone(220, 1400, 0.42, 0.26, 'sawtooth'); burst(0.42, 0.5, 500, 0, 'sfx', 'bandpass', 5200); break
          case 'projectile': tone(500, 900, 0.12, 0.25, 'triangle'); burst(0.08, 0.3, 2000); break
          case 'clash': burst(0.15, 0.9, 3000); tone(1200, 500, 0.14, 0.2, 'square'); break
          case 'ko': duck(0.15, 0.7); open(200, 0.08); burst(0.5, 1.4, 1200, 0, 'sfx', 'lowpass', 180); tone(300, 60, 0.8, 0.5, 'sawtooth', 0, 'sfx', true); break
          case 'round': open(700, 0.1); tone(330, 330, 0.12, 0.16, 'square'); tone(440, 440, 0.2, 0.16, 'square', 0.14); break
          case 'fight': open(9000, 0.12); tone(440, 880, 0.18, 0.24, 'square'); burst(0.25, 0.4, 5000, 0, 'sfx', 'highpass'); break
          // Four notes to close: the fight is over.
          case 'over': open(9000, 0.2); [392, 523.3, 659.3, 784].forEach((f, i) => { tone(f, f, i === 3 ? 0.5 : 0.13, 0.26, 'square', i * 0.12); tone(f / 2, f / 2, i === 3 ? 0.5 : 0.13, 0.2, 'sawtooth', i * 0.12) }); break
        }
      }
    },
    setMuted(value) { muted = value; if (master && ctx) master.gain.setValueAtTime(value ? 0 : 0.7, ctx.currentTime) },
    resume() { const c = ensure(); if (c?.state === 'suspended') void c.resume().catch(() => undefined) },
    close() { if (ctx) void ctx.close().catch(() => undefined); ctx = null; master = music = sfx = null; sweep = null },
  }
}
