import type { Level } from './engine.ts'

/** Sound of LA MALETA, synthesised here (no recordings): a soft beat that opens up with the biggest thing you carry. */
const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12)
export const BPM = 122
const BEAT = 60 / BPM, STEP = BEAT / 4
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84], BASS = [0, 0, 12, 0, 0, 10, 0, 7, 0, 0, 12, 0, 3, 0, 5, 7], CHORDS = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]]
export type MaletaAudio = ReturnType<typeof createAudio>
export function createAudio() {
  const Context = typeof window === 'undefined' ? undefined : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let ctx: AudioContext | null = null, master: GainNode, music: GainNode, tone: BiquadFilterNode, noise: AudioBuffer, timer = 0, step = 0, at0 = 0, muted = false, playing = false, level = 0
  function open() {
    if (!Context) return false
    try {
      if (!ctx) {
        ctx = new Context(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; limit.connect(ctx.destination)
        master = ctx.createGain(); master.gain.value = muted ? 0 : .75; master.connect(limit); tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 500; tone.connect(master); music = ctx.createGain(); music.gain.value = .34; music.connect(tone)
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      return true
    } catch { return false }
  }
  const env = (t: number, peak: number, len: number, to: AudioNode) => { const g = ctx!.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(to); return g }
  const osc = (type: OscillatorType, from: number, to: number, t: number, len: number, peak: number, out: AudioNode) => { const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); o.connect(env(t, peak, len, out)); o.start(t); o.stop(t + len + .03) }
  const hiss = (type: BiquadFilterType, f: number, t: number, len: number, peak: number, out: AudioNode) => { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.value = f; s.connect(b); b.connect(env(t, peak, len, out)); s.start(t, Math.random() * .5, len + .05) }
  function schedule(t: number, i: number) {
    const s = i % 16, bar = Math.floor(i / 16) % 4
    if (s % 4 === 0) osc('sine', 150, 46, t, .26, 1, music)
    if (level > 0 && s % 4 === 2) hiss('highpass', 8000, t, .06, .3, music)
    if (level > 1 && s % 2 === 1 || level > 1 && s % 4 === 0) osc('sawtooth', NOTE(33 + BASS[s]), NOTE(33 + BASS[s]), t, .13, .22, music)
    if (level > 2 && (s === 4 || s === 12)) hiss('bandpass', 1700, t, .13, .6, music)
    if (level > 3 && [0, 3, 6, 10, 14].includes(s)) for (const n of CHORDS[bar]) osc('sawtooth', NOTE(n), NOTE(n), t, .16, .07, music)
    if (level > 4 && s % 2 === 0) osc('square', NOTE(CHORDS[bar][(s / 2) % 3] + 12), NOTE(CHORDS[bar][(s / 2) % 3] + 12), t, .09, .06, music)
  }
  function tick() { if (!ctx || !playing || ctx.state !== 'running') return; if (at0 + step * STEP < ctx.currentTime - .2) { at0 = ctx.currentTime; step = 0 } while (at0 + step * STEP < ctx.currentTime + .14) { schedule(Math.max(ctx.currentTime, at0 + step * STEP), step); step++ } }
  const sfx = (f: (t: number) => void) => { if (ctx && !muted && ctx.state === 'running') f(ctx.currentTime + .003) }
  return {
    start() { if (!open()) return; playing = true; level = 0; step = 0; at0 = ctx!.currentTime + .05; tone.frequency.value = 500; window.clearInterval(timer); timer = window.setInterval(tick, 40) },
    resume() { if (!open()) return; playing = true; at0 = ctx!.currentTime + .05; step = 0 }, pause() { playing = false }, stop() { playing = false; window.clearInterval(timer) },
    /** 1 on the kick, falling to 0: the lights follow it. Without sound it keeps its own time. */
    beat(clock: number) { const t = ctx && playing && ctx.state === 'running' ? ctx.currentTime - at0 : clock; return t < 0 ? 0 : (1 - (t % BEAT) / BEAT) ** 2.4 },
    mute(on: boolean) { muted = on; if (ctx) master.gain.setTargetAtTime(on ? 0 : .75, ctx.currentTime, .02) },
    level(l: Level) { level = l; if (ctx) tone.frequency.setTargetAtTime(500 * 2 ** (l * .8), ctx.currentTime, .2) },
    /** The music goes underwater while the case is about to give up. */
    tense(on: boolean) { if (ctx) tone.frequency.setTargetAtTime(on ? 260 : 500 * 2 ** (level * .8), ctx.currentTime, .12) },
    drop() { sfx(t => { hiss('bandpass', 900, t, .09, .18, master); osc('sine', 420, 210, t, .09, .2, master) }) },
    hit(l: Level, speed: number) { sfx(t => { const k = Math.min(1, speed / 26); osc('sine', 230 - l * 24, 60, t, .07 + l * .025, .5 * k, master); hiss(l === 0 || l === 5 ? 'highpass' : 'lowpass', l === 0 ? 5200 : l === 5 ? 6500 : 900, t, .05, .3 * k, master) }) },
    merge(l: Level, combo: number) { sfx(t => { const i = Math.min(SCALE.length - 3, l + combo - 1); for (const [j, n] of [SCALE[i], SCALE[i + 2]].entries()) { osc('triangle', NOTE(n), NOTE(n), t + j * .05, .28, .3, master); osc('sine', NOTE(n + 12), NOTE(n + 12), t + j * .05, .18, .12, master) } osc('sine', 120 + l * 6, 45, t, .16, .5, master)
      if (l === 5) for (let j = 0; j < 7; j++) osc('sine', 2200 + j * 390, 2200 + j * 390, t + .08 + j * .045, .2, .06, master)
      if (l === 6) [60, 64, 67, 72, 76, 79].forEach((n, j) => osc('square', NOTE(n), NOTE(n), t + .1 + j * .07, .22, .09, master)) }) },
    double() { sfx(t => { hiss('lowpass', 6000, t, .9, .7, master); osc('sine', 200, 30, t, .8, .9, master); [60, 64, 67, 72, 76, 79, 84].forEach((n, j) => osc('square', NOTE(n), NOTE(n), t + j * .08, .3, .1, master)) }) },
    ready() { sfx(t => [72, 76, 79].forEach((n, j) => osc('triangle', NOTE(n), NOTE(n), t + j * .06, .16, .2, master))) },
    shake() { sfx(t => { for (let i = 0; i < 9; i++) { hiss('bandpass', 700 + (i % 3) * 500, t + i * .095, .07, .5, master); osc('sine', 110, 60, t + i * .095, .07, .4, master) } }) },
    out() { sfx(t => { osc('sine', 300, 1100, t, .2, .3, master); osc('square', 900, 1500, t + .05, .07, .07, master) }) },
    crack() { sfx(t => { hiss('highpass', 4200, t, .22, .5, master); for (let j = 0; j < 5; j++) osc('triangle', 3400 - j * 420, 2900 - j * 420, t + j * .025, .09, .1, master) }) },
    /** The lid slams and the two latches click shut. */
    won() { sfx(t => { osc('sine', 130, 36, t + .6, .4, .9, master); hiss('lowpass', 1500, t + .6, .14, .7, master); for (const d of [.82, .94]) hiss('highpass', 3000, t + d, .04, .5, master); [60, 64, 67, 72, 76].forEach((n, j) => { osc('square', NOTE(n), NOTE(n), t + 1.02 + j * .08, .26, .09, master); osc('triangle', NOTE(n + 12), NOTE(n + 12), t + 1.02 + j * .08, .3, .14, master) }) }) },
    over() { sfx(t => { osc('sawtooth', 330, 45, t, 1.1, .25, master); hiss('lowpass', 1200, t, .5, .5, master); osc('sine', 90, 38, t + .1, .5, .8, master) }) },
    dispose() { playing = false; window.clearInterval(timer); const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
}
