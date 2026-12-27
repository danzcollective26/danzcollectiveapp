import { delightMuted } from '../../feel/sounds'
import type { Fx, Game } from './engine'

/** OPERACIÓN BAFLE · sound, all synthesised: a marching techno riff that gets fuller while the hero keeps the street dancing. */
export const BPM = 138
const S16 = 60 / BPM / 4, hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
const BASS = [40, 0, 40, 40, 0, 40, 43, 0, 40, 0, 40, 40, 0, 45, 43, 38], LEAD = [64, 0, 67, 0, 71, 0, 69, 67, 0, 64, 0, 67, 74, 71, 69, 67], ROOT = [0, 0, 3, -2]
/** Mission 2: lower, straighter, with the clatter of the rails and the door chime as its tune. */
const BASS2 = [33, 33, 0, 33, 0, 33, 33, 0, 36, 0, 33, 33, 0, 31, 0, 32], LEAD2 = [69, 0, 0, 65, 0, 0, 72, 0, 0, 69, 0, 0, 76, 0, 74, 72], ROOT2 = [0, 5, 3, -2]
export type BafleAudio = ReturnType<typeof createAudio>
export function createAudio(on: boolean) {
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let under = false, ctx: AudioContext | null = null, out: GainNode, band: GainNode, hiss: AudioBuffer, timer = 0, next = 0, n = 0, music = on, heat = 0, boss = false, quiet = false, gap = 0, duck: GainNode, low: BiquadFilterNode
  const wait = { shot: 0, spark: 0, warn: 0 }
  const open = () => {
    if (!Context || delightMuted()) return false
    try {
      if (!ctx) {
        ctx = new Context(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -16; limit.ratio.value = 7; limit.connect(ctx.destination)
        out = ctx.createGain(); out.gain.value = .75; out.connect(limit); band = ctx.createGain(); band.gain.value = music ? .5 : 0; band.connect(out)
        // Everything but the kick goes through `duck`: it ducks on every beat, and the bass opens with the heat.
        duck = ctx.createGain(); duck.connect(band); low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 500; low.Q.value = 4; low.connect(duck)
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
    const s = i % 16, bar = Math.floor(i / 16), up = (under ? ROOT2 : ROOT)[Math.floor(bar / 2) % 4] + (boss ? 1 : 0)
    // One bar in sixteen the kick goes away and the noise climbs: what comes back sounds bigger.
    const rest = !boss && bar % 16 === 15; if (t < gap) return
    if (rest && s === 0) noise('bandpass', 2600, t, 1.6, .16, duck)
    if (s % 4 === 0 && !(rest && s > 3)) { tone('sine', 170, 44, t, .24, .95, band); noise('highpass', 3000, t, .012, .4, band); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(.35, t); duck.gain.linearRampToValueAtTime(1, t + .2); low.frequency.setTargetAtTime(420 + (boss ? 6 : heat) * 260, t, .1) }
    if (s === 4 || s === 12) { noise('bandpass', 1800, t, .15, .5, duck); tone('triangle', 220, 150, t, .08, .25, duck) }
    if (s % 2 && (heat > 1 || boss)) noise('highpass', 9000, t, .04, .1, duck); if (s % 4 === 2) noise('highpass', 7500, t, .09, .16, duck)
    if (under && (s === 6 || s === 7)) noise('bandpass', s === 6 ? 900 : 700, t, .05, .3, duck)
    const b = (under ? BASS2 : BASS)[s]; if (b) tone('sawtooth', hz(b + up), hz(b + up), t, .11, .42, low)
    // The brass joins in when the street is dancing, or for the boss; an answer an octave up when it is on fire.
    if ((heat > 5 || boss) && s % 8 === 6) { const l = hz(83 + up); tone('triangle', l, l, t, .2, .12, duck); tone('triangle', l, l, t + S16 * 3, .16, .06, duck) }
    if (heat > 2.5 || boss) { const l = (under ? LEAD2 : LEAD)[(s + (bar % 2 ? 4 : 0)) % 16]; if (l && bar % 4 !== 3) { tone('square', hz(l + up), hz(l + up), t, .12, .1, duck); tone('square', hz(l + up - 12), hz(l + up - 12), t, .12, .07, duck) } }
    if (boss && s % 8 === 0) tone('sawtooth', hz(28 + up), hz(28 + up), t, .4, .24, band)
  }
  const tick = () => { if (!ctx || quiet) return; const late = ctx.currentTime - next; if (late > 0) { const lost = Math.ceil(late / S16); n += lost; next += lost * S16 } while (next < ctx.currentTime + .13) { play(next, n++); next += S16 } }
  return {
    start() { if (!open()) return; quiet = false; if (!timer) { next = ctx!.currentTime + .05; n = 0; timer = window.setInterval(tick, 35) } },
    hush(v: boolean) { quiet = v },
    setMusic(v: boolean) { music = v; if (ctx) band.gain.setTargetAtTime(v ? .5 : 0, ctx.currentTime, .03) },
    /** Beats heard so far, so that the picture moves with the ear. */
    beats() { return ctx && ctx.state === 'running' && timer && !quiet ? Math.max(0, n / 4 - (next - ctx.currentTime) / (S16 * 4)) : undefined },
    state(g: Game) { under = g.level.id === 'metro'; heat = g.heat; boss = Boolean(g.boss && g.boss.move !== 'fuera') },
    effect(fx: Fx) {
      if (!ctx || ctx.state !== 'running') return
      const t = ctx.currentTime + .003
      switch (fx.type) {
        case 'shot': if (t < wait.shot) return; wait.shot = t + .05; if (fx.weapon === 'plato') tone('square', 760, 240, t, .07, .13); else if (fx.weapon === 'casete') tone('square', 980, 420, t, .045, .1); else if (fx.weapon === 'laser') tone('sawtooth', 1900, 500, t, .09, .1); else { tone('sine', 140, 38, t, .32, .8); noise('lowpass', 500, t, .14, .35) } break
        case 'spark': if (t < wait.spark) return; wait.spark = t + .05; noise('highpass', fx.block ? 6500 : 4200, t, .05, .16); if (fx.block) tone('triangle', 1500, 1400, t, .07, .16); break
        // Every danger has its own warning, heard before it is seen.
        case 'windup': { if (t < wait.warn) return; wait.warn = t + .08; const f = { escoba: 392, vecino: 660, senora: 880, presidente: 294, dron: 1180, megafono: 520, revisor: 740, tardon: 587, obrero: 196, paloma: 1320 }[fx.kind]; tone('square', f, f * 1.5, t, .1, .13); break }
        case 'drip': tone('sine', 1500, 900, t, .06, .1); break
        case 'sweep': for (const d of [0, .14]) tone('square', fx.kind === 'senal' ? 988 : 370, fx.kind === 'senal' ? 988 : 370, t + d, .1, .16); if (fx.kind === 'vagoneta') { tone('sawtooth', 311, 300, t, .5, .16); tone('sawtooth', 370, 358, t, .5, .16) } break
        case 'steam': noise('highpass', 3400, t, .7, .1); break
        case 'quake': tone('sine', 90, 30, t, .35, .8); noise('lowpass', 500, t, .25, .5); break
        case 'mark': tone('triangle', 1400, 500, t, .2, .1); break
        case 'shock': noise('highpass', 2600, t, .5, .5); tone('sawtooth', 110, 104, t, .5, .35); break
        case 'absorb': tone('sine', 90, 420, t, .16, .55); noise('bandpass', 700, t, .12, .3); tone('triangle', hz(64 + fx.load * 3), hz(64 + fx.load * 3), t + .09, .18, .25); break
        case 'drop': gap = t + .2; noise('bandpass', 1800, t, .2, .5); tone('sine', 60, 240, t, .2, .5); tone('sine', 190, 28, t + .2, .9, 1); noise('lowpass', 1200, t + .2, .6, .8); noise('highpass', 6000, t + .2, .9, .3); [40, 52, 59, 64].forEach(m => tone('sawtooth', hz(m), hz(m), t + .2, .7, .16)); break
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
