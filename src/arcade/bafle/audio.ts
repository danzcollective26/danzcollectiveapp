import { delightMuted } from '../../feel/sounds'
import type { Fx, Game } from './engine'

/** OPERACIÓN BAFLE · sound, all synthesised: a marching techno riff that gets fuller with every neighbour who dances. */
export const BPM = 138
const S16 = 60 / BPM / 4, hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
const BASS = [40, 0, 40, 40, 0, 40, 43, 0, 40, 0, 40, 40, 0, 45, 43, 38], LEAD = [64, 0, 67, 0, 71, 0, 69, 67, 0, 64, 0, 67, 74, 71, 69, 67], ROOT = [0, 0, 3, -2]
export type BafleAudio = ReturnType<typeof createAudio>
export function createAudio(on: boolean) {
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let ctx: AudioContext | null = null, out: GainNode, band: GainNode, hiss: AudioBuffer, timer = 0, next = 0, n = 0, music = on, party = 0, boss = false, quiet = false, wait = 0
  const open = () => {
    if (!Context || delightMuted()) return false
    try {
      if (!ctx) {
        ctx = new Context(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -16; limit.ratio.value = 7; limit.connect(ctx.destination)
        out = ctx.createGain(); out.gain.value = .75; out.connect(limit); band = ctx.createGain(); band.gain.value = music ? .5 : 0; band.connect(out)
        hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      return true
    } catch { return false }
  }
  const env = (t: number, v: number, len: number, to: AudioNode) => { const g = ctx!.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(to); return g }
  const tone = (type: OscillatorType, a: number, b: number, t: number, len: number, v: number, to: AudioNode = out) => { const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); if (a !== b) o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + len * .85); o.connect(env(t, v, len, to)); o.start(t); o.stop(t + len + .03) }
  const noise = (kind: BiquadFilterType, f: number, t: number, len: number, v: number, to: AudioNode = out) => { const s = ctx!.createBufferSource(), q = ctx!.createBiquadFilter(); s.buffer = hiss; q.type = kind; q.frequency.value = f; s.connect(q); q.connect(env(t, v, len, to)); s.start(t, Math.random() * .5); s.stop(t + len + .03) }
  const play = (t: number, i: number) => {
    const s = i % 16, bar = Math.floor(i / 16), up = ROOT[Math.floor(bar / 2) % 4] + (boss ? 1 : 0)
    if (s % 4 === 0) tone('sine', 170, 44, t, .24, .95, band)
    if (s === 4 || s === 12) { noise('bandpass', 1800, t, .15, .5, band); tone('triangle', 220, 150, t, .08, .25, band) }
    if (s % 2) noise('highpass', 9000, t, .04, .1, band); if (s % 4 === 2) noise('highpass', 7500, t, .09, .16, band)
    const b = BASS[s]; if (b) tone('sawtooth', hz(b + up), hz(b + up), t, .11, .3, band)
    // The brass joins in when the street is dancing, or for the boss.
    if (party > 3 || boss) { const l = LEAD[(s + (bar % 2 ? 4 : 0)) % 16]; if (l && bar % 4 !== 3) { tone('square', hz(l + up), hz(l + up), t, .12, .1, band); tone('square', hz(l + up - 12), hz(l + up - 12), t, .12, .07, band) } }
    if (boss && s % 8 === 0) tone('sawtooth', hz(28 + up), hz(28 + up), t, .4, .24, band)
  }
  const tick = () => { if (!ctx || quiet) return; if (next < ctx.currentTime - .3) next = ctx.currentTime + .05; while (next < ctx.currentTime + .13) { play(next, n++); next += S16 } }
  return {
    start() { if (!open()) return; quiet = false; if (!timer) { next = ctx!.currentTime + .05; n = 0; timer = window.setInterval(tick, 35) } },
    hush(v: boolean) { quiet = v },
    setMusic(v: boolean) { music = v; if (ctx) band.gain.setTargetAtTime(v ? .5 : 0, ctx.currentTime, .03) },
    state(g: Game) { party = g.foes.filter(f => f.state === 'dance').length; boss = Boolean(g.boss && g.boss.move !== 'fuera') },
    effect(fx: Fx) {
      if (!ctx || ctx.state !== 'running') return
      const t = ctx.currentTime + .003
      switch (fx.type) {
        case 'shot': if (t < wait) return; wait = t + .05; if (fx.weapon === 'plato') tone('square', 760, 240, t, .07, .13); else if (fx.weapon === 'casete') tone('square', 980, 420, t, .045, .1); else if (fx.weapon === 'laser') tone('sawtooth', 1900, 500, t, .09, .1); else { tone('sine', 140, 38, t, .32, .8); noise('lowpass', 500, t, .14, .35) } break
        case 'spark': if (t < wait) return; wait = t + .03; noise('highpass', 5200, t, .04, .1); break
        case 'melee': noise('bandpass', 1300, t, .09, .6); tone('triangle', 320, 90, t, .12, .5); break
        case 'dance': { const f = hz(76 + [0, 3, 5, 7, 10][Math.floor(Math.random() * 5)]); tone('square', f, f, t, .08, .12); tone('square', f * 1.5, f * 1.5, t + .07, .13, .1); break }
        case 'boom': noise('lowpass', 900, t, .45, .9); tone('sine', 120, 30, t, .4, .8); break
        case 'jump': tone('square', 260, 560, t, .1, .1); break
        case 'land': noise('lowpass', 400, t, .06, .3); break
        case 'ball': tone('triangle', 420, 900, t, .13, .2); break
        case 'throw': noise('bandpass', fx.kind === 'chist' ? 5200 : 1500, t, fx.kind === 'chist' ? .4 : .12, fx.kind === 'chist' ? .3 : .16); break
        case 'hurt': case 'vanhurt': tone('sawtooth', 420, 90, t, .28, .4); noise('bandpass', 900, t, .16, .5); break
        case 'vanin': tone('sawtooth', 70, 180, t, .5, .4); tone('square', 392, 392, t + .1, .12, .14); tone('square', 494, 494, t + .1, .12, .14); break
        case 'pickup': [72, 79, 84].forEach((m, i) => tone('triangle', hz(m), hz(m), t + i * .05, .14, .3)); break
        case 'rescue': [64, 67, 71, 76, 79].forEach((m, i) => tone('square', hz(m), hz(m), t + i * .06, .16, .13)); break
        case 'warning': case 'bossin': for (let i = 0; i < 3; i++) { tone('square', 740, 740, t + i * .22, .1, .13); tone('square', 554, 554, t + i * .22 + .11, .1, .13) } break
        case 'dead': [64, 60, 57, 52].forEach((m, i) => tone('sawtooth', hz(m), hz(m - 1), t + i * .16, .26, .24)); break
        case 'win': [64, 67, 71, 76, 71, 76, 83].forEach((m, i) => { tone('square', hz(m), hz(m), t + i * .12, .2, .16); tone('triangle', hz(m - 12), hz(m - 12), t + i * .12, .2, .3) }); break
        case 'go': case 'checkpoint': [76, 83].forEach((m, i) => tone('square', hz(m), hz(m), t + i * .09, .14, .14)); break
        case 'empty': tone('square', 180, 150, t, .08, .14); break
      }
    },
    dispose() { window.clearInterval(timer); timer = 0; const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
}
