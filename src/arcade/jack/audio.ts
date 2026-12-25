import type { DeviceKind } from './rooms'

/**
 * The room's music, synthesised here (no recordings): it starts as a muffled kick behind the door
 * and every device that is plugged in adds its own layer. All of it lit is the drop.
 */
export const BPM = 126
const STEP = 60 / BPM / 4
const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12)
const BASS = [33, 0, 33, 45, 0, 33, 0, 36, 33, 0, 33, 45, 0, 31, 0, 28]
const ARP = [69, 72, 76, 81, 76, 72, 79, 76, 69, 72, 77, 81, 77, 72, 76, 74]
const CHORDS = [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]]

export type FugaAudio = ReturnType<typeof createFugaAudio>
export function createFugaAudio() {
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let ctx: AudioContext | null = null, master: GainNode, music: GainNode, filter: BiquadFilterNode, noise: AudioBuffer
  let timer = 0, step = 0, next = 0, muted = false, playing = false, lit = new Set<DeviceKind>(), drop = false, dark = false, overload = false

  function open() {
    if (!Context) return false
    if (!ctx) {
      ctx = new Context()
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; limit.connect(ctx.destination)
      master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(limit)
      filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 260; filter.Q.value = .8; filter.connect(master)
      music = ctx.createGain(); music.gain.value = .55; music.connect(filter)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return true
  }
  const env = (at: number, peak: number, length: number, to: AudioNode, attack = .003) => {
    const g = ctx!.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + length); g.connect(to); return g
  }
  const tone = (type: OscillatorType, from: number, to: number, at: number, length: number, peak: number, out: AudioNode) => {
    const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * .8)
    o.connect(env(at, peak, length, out)); o.start(at); o.stop(at + length + .02)
  }
  const hiss = (kind: BiquadFilterType, freq: number, at: number, length: number, peak: number, out: AudioNode) => {
    const s = ctx!.createBufferSource(); s.buffer = noise; const f = ctx!.createBiquadFilter(); f.type = kind; f.frequency.value = freq
    s.connect(f); f.connect(env(at, peak, length, out)); s.start(at, Math.random() * .5); s.stop(at + length + .02)
  }
  function schedule(at: number, i: number) {
    const s = i % 16, bar = Math.floor(i / 16), all = drop
    if (s % 4 === 0) { const heavy = lit.has('subs') || all; tone('sine', heavy ? 165 : 120, 44, at, heavy ? .34 : .22, heavy ? .95 : .6, music) }
    if (lit.has('caja') || all) {
      if (s % 4 === 2) hiss('highpass', 8200, at, .07, .24, music)
      if (s % 2 === 1) hiss('highpass', 10500, at, .03, .08, music)
      if (s === 4 || s === 12) { hiss('bandpass', 1700, at, .16, .42, music); tone('triangle', 210, 140, at, .09, .2, music) }
    }
    if (lit.has('sinte') || all) {
      const n = BASS[s]
      if (n) {
        const o = ctx!.createOscillator(), f = ctx!.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = NOTE(n + (bar % 4 === 3 ? -2 : 0))
        f.type = 'lowpass'; f.Q.value = 9; f.frequency.setValueAtTime(overload ? 2400 : 900 + (s % 5) * 170, at); f.frequency.exponentialRampToValueAtTime(140, at + .16)
        o.connect(f); f.connect(env(at, .34, .19, music)); o.start(at); o.stop(at + .22)
      }
    }
    if ((lit.has('platos') || all) && [3, 6, 11, 14].includes(s)) for (const n of CHORDS[bar % 4]) tone('sawtooth', NOTE(n), NOTE(n), at, .15, .075, music)
    if (lit.has('luces') || all) tone('square', NOTE(ARP[s] + (bar % 4 === 2 ? -4 : 0)), NOTE(ARP[s] + (bar % 4 === 2 ? -4 : 0)), at, .1, overload ? .07 : .042, music)
  }
  function colour() {
    if (!ctx) return
    const base = drop ? 16000 : 260 * 2.7 ** lit.size
    filter.frequency.setTargetAtTime(Math.min(16000, dark ? Math.min(base, 420) : base), ctx.currentTime, .12)
  }
  function tick() {
    if (!ctx || !playing) return
    if (next < ctx.currentTime - .3) next = ctx.currentTime + .05
    while (next < ctx.currentTime + .14) { schedule(next, step++); next += STEP }
  }
  const sfx = (draw: (at: number) => void) => { if (ctx && !muted && ctx.state === 'running') draw(ctx.currentTime + .005) }
  return {
    unlock: open,
    play() { if (playing || !open()) return; playing = true; next = ctx!.currentTime + .06; step = 0; timer = window.setInterval(tick, 40) },
    stop() { playing = false; window.clearInterval(timer) },
    mute(on: boolean) { muted = on; if (ctx) master.gain.setTargetAtTime(on ? 0 : .8, ctx.currentTime, .02) },
    state(v: { lit: DeviceKind[]; drop: boolean; dark: boolean; overload: boolean }) {
      if (v.drop === drop && v.dark === dark && v.overload === overload && v.lit.length === lit.size) return
      lit = new Set(v.lit); drop = v.drop; dark = v.dark; overload = v.overload; colour()
    },
    pick(n: number) { sfx(t => { const f = NOTE(69 + [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27][Math.min(11, n - 1)]); tone('square', f, f, t, .07, .16, master); tone('square', f * 1.5, f * 1.5, t + .055, .1, .13, master) }) },
    plug() { sfx(t => { hiss('lowpass', 900, t, .09, .7, master); tone('sawtooth', 50, 52, t, .32, .4, master) }) },
    charge(n: number) { sfx(t => { const f = NOTE(57 + n * 2); tone('sawtooth', f, f * 2, t, .1, .2, master) }) },
    lit() { sfx(t => { for (const [i, n] of [57, 64, 69, 76, 81].entries()) tone('square', NOTE(n), NOTE(n), t + i * .045, .28, .13, master); hiss('highpass', 3000, t, .5, .22, master) }) },
    crash() { sfx(t => { hiss('lowpass', 1800, t, .5, .8, master); tone('sawtooth', 190, 38, t, .55, .5, master); tone('square', 97, 40, t + .05, .3, .25, master) }) },
    shield() { sfx(t => tone('triangle', 520, 130, t, .3, .5, master)) },
    pull() { sfx(t => { tone('sawtooth', 620, 170, t, .28, .3, master); hiss('bandpass', 1200, t, .16, .4, master) }) },
    tied() { sfx(t => { for (let i = 0; i < 6; i++) tone('triangle', 300 + i * 90, 520 + i * 90, t + i * .06, .09, .34, master); tone('square', 880, 1320, t + .38, .3, .2, master) }) },
    ko() { sfx(t => { hiss('bandpass', 700, t, .14, .9, master); tone('sine', 900, 120, t, .4, .4, master) }) },
    item() { sfx(t => { for (const [i, n] of [72, 76, 79, 84].entries()) tone('triangle', NOTE(n), NOTE(n), t + i * .05, .16, .28, master) }) },
    warn() { sfx(t => { tone('square', 330, 330, t, .12, .16, master); tone('square', 262, 262, t + .16, .18, .16, master) }) },
    over() { sfx(t => { for (const [i, n] of [64, 60, 57, 52].entries()) tone('sawtooth', NOTE(n), NOTE(n - 1), t + i * .17, .3, .24, master) }) },
    dispose() { playing = false; window.clearInterval(timer); const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
}
