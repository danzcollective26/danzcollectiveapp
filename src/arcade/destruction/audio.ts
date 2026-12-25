import type { WeaponId } from './rooms'

/** Music and hits of LA NOCHE, all synthesised here: the kick is always there and each wave, combo and boss adds layers. */
export const BPM = 128
const STEP = 60 / BPM / 4, NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12)
const BASS = [36, 0, 36, 0, 0, 36, 0, 39, 36, 0, 36, 0, 43, 0, 41, 39], STAB = [[60, 63, 67], [60, 63, 67], [56, 60, 63], [58, 62, 65]], LEAD = [72, 0, 75, 72, 0, 79, 0, 77, 75, 0, 72, 0, 70, 72, 0, 67]

export type NocheAudio = ReturnType<typeof createNocheAudio>
export function createNocheAudio() {
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let ctx: AudioContext | null = null, master: GainNode, music: GainNode, filter: BiquadFilterNode, noise: AudioBuffer
  let timer = 0, step = 0, next = 0, muted = false, playing = false, level = 0, boss = false, drop = false, dull = false
  function open() {
    if (!Context) return false
    if (!ctx) {
      try { ctx = new Context() } catch { return false }
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; limit.connect(ctx.destination)
      master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(limit)
      filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700; filter.connect(master); music = ctx.createGain(); music.gain.value = .42; music.connect(filter)
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {}); return true
  }
  const env = (at: number, peak: number, length: number, to: AudioNode) => { const g = ctx!.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + .003); g.gain.exponentialRampToValueAtTime(.0001, at + length); g.connect(to); return g }
  const tone = (type: OscillatorType, from: number, to: number, at: number, length: number, peak: number, out: AudioNode) => { const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * .8); o.connect(env(at, peak, length, out)); o.start(at); o.stop(at + length + .02) }
  const hiss = (kind: BiquadFilterType, freq: number, at: number, length: number, peak: number, out: AudioNode) => { const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(); s.buffer = noise; f.type = kind; f.frequency.value = freq; s.connect(f); f.connect(env(at, peak, length, out)); s.start(at, Math.random() * .5); s.stop(at + length + .02) }
  function schedule(at: number, i: number) {
    const s = i % 16, bar = Math.floor(i / 16) % 4
    if (s % 4 === 0) tone('sine', 165, 44, at, .3, .95, music)
    if (level > 0 || drop) { if (s % 4 === 2) hiss('highpass', 8500, at, .07, .24, music); if (s === 4 || s === 12) hiss('bandpass', 1800, at, .15, .42, music) }
    const n = BASS[s]; if (n && (level > 0 || boss || drop)) tone('sawtooth', NOTE(n + (boss ? 1 : 0)), NOTE(n + (boss ? 1 : 0)), at, .16, .24, music)
    if ((level > 1 || drop) && [3, 6, 11, 14].includes(s)) for (const q of STAB[bar]) tone('sawtooth', NOTE(q), NOTE(q), at, .14, .07, music)
    if ((level > 2 || boss || drop) && LEAD[s]) tone('square', NOTE(LEAD[s] + (boss ? 1 : 0)), NOTE(LEAD[s] + (boss ? 1 : 0)), at, .11, .05, music)
  }
  const tick = () => { if (!ctx || !playing) return; if (next < ctx.currentTime - .3) next = ctx.currentTime + .05; while (next < ctx.currentTime + .14) { schedule(next, step++); next += STEP } }
  const sfx = (draw: (at: number) => void) => { if (ctx && !muted && ctx.state === 'running') draw(ctx.currentTime + .004) }
  const SHOT: Record<WeaponId, (t: number) => void> = {
    blaster: t => { tone('square', 980, 210, t, .09, .2, master); hiss('highpass', 4000, t, .03, .15, master) },
    scatter: t => { hiss('lowpass', 2600, t, .22, .85, master); tone('triangle', 260, 70, t, .16, .5, master); for (let i = 0; i < 4; i++) tone('sine', 1500 + i * 420, 1400 + i * 420, t + .05 + i * .02, .08, .08, master) },
    laser: t => { tone('sawtooth', 1700, 130, t, .3, .26, master); tone('square', 850, 90, t, .26, .14, master) },
    paint: t => { tone('sine', 190, 620, t, .1, .5, master); hiss('lowpass', 1100, t + .06, .16, .7, master) },
    cannon: t => { tone('sine', 130, 30, t, .5, 1, master); hiss('lowpass', 500, t, .3, .8, master) },
    boomerang: t => { for (let i = 0; i < 4; i++) tone('triangle', 420 + i * 60, 760 + i * 60, t + i * .07, .07, .28, master) },
    flower: t => { for (const [i, n] of [76, 79, 83, 88].entries()) tone('sine', NOTE(n), NOTE(n), t + i * .045, .2, .2, master) },
    yeppo: t => { tone('sine', 260, 48, t, .24, 1, master); hiss('bandpass', 900, t + .03, .09, .9, master); tone('square', 120, 420, t + .1, .16, .16, master) },
  }
  return {
    unlock: open,
    play() { if (playing || !open()) return; playing = true; next = ctx!.currentTime + .06; timer = window.setInterval(tick, 40) },
    stop() { playing = false; window.clearInterval(timer) },
    mute(on: boolean) { muted = on; if (ctx) master.gain.setTargetAtTime(on ? 0 : .8, ctx.currentTime, .02) },
    state(v: { level: number; boss: boolean; drop: boolean; dull: boolean }) { if (v.level === level && v.boss === boss && v.drop === drop && v.dull === dull) return; ({ level, boss, drop, dull } = v); if (ctx) filter.frequency.setTargetAtTime(dull ? 380 : drop ? 16000 : boss ? 7000 : 1400 + level * 2600, ctx.currentTime, .1) },
    shot(w: WeaponId) { sfx(SHOT[w]) },
    crack(size: number, combo: number) { sfx(t => { hiss('highpass', 3200, t, .1, .5, master); hiss('bandpass', 1300, t, .14 + size * .05, .5, master); const f = NOTE(72 + [0, 3, 5, 7, 10, 12, 15, 17][Math.min(7, Math.floor(combo / 4))]); tone('triangle', f, f, t + .02, .12, .24, master) }) },
    hit() { sfx(t => tone('triangle', 520, 380, t, .05, .16, master)) },
    clank() { sfx(t => { tone('triangle', 1800, 1700, t, .14, .2, master); tone('triangle', 2730, 2600, t, .1, .12, master) }) },
    prop() { sfx(t => { hiss('highpass', 2200, t, .4, .6, master); tone('sawtooth', 150, 50, t, .25, .3, master) }) },
    jam() { sfx(t => { tone('sawtooth', 2100, 2350, t, .8, .22, master); tone('square', 1050, 1190, t, .7, .1, master) }) },
    hurt() { sfx(t => { hiss('lowpass', 1500, t, .4, .9, master); tone('sawtooth', 200, 40, t, .45, .5, master) }) },
    warn() { sfx(t => { for (let i = 0; i < 3; i++) tone('square', 392, 392, t + i * .16, .1, .2, master) }) },
    counter() { sfx(t => { tone('square', 440, 1320, t, .2, .24, master); hiss('bandpass', 2000, t, .2, .5, master) }) },
    good() { sfx(t => { for (const [i, n] of [72, 76, 79, 84].entries()) tone('triangle', NOTE(n), NOTE(n), t + i * .06, .18, .3, master) }) },
    drop() { sfx(t => { tone('sine', 220, 26, t, 1.1, 1, master); hiss('lowpass', 3000, t, .7, .8, master); for (const n of [60, 67, 72, 76]) tone('sawtooth', NOTE(n), NOTE(n), t + .05, .5, .1, master) }) },
    over() { sfx(t => { for (const [i, n] of [64, 60, 57, 52].entries()) tone('sawtooth', NOTE(n), NOTE(n - 1), t + i * .17, .3, .24, master) }) },
    dispose() { playing = false; window.clearInterval(timer); const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
}
