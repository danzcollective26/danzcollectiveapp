import type { Level } from './engine.ts'

/**
 * Sound of LA MALETA, synthesised here (no recordings, no samples and a tune of its own). The theme is there from the first second and grows with
 * what you carry: hook and drum, hats, bass, claps, chords, arpeggio and the answer an octave up. Everything that matters sounds above 400 Hz,
 * because that is where the speaker of a phone starts.
 */
const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12)
export const BPM = 122
const BEAT = 60 / BPM, STEP = BEAT / 4, BARS = 8
export const STEP_SECONDS = STEP
const SCALE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84]
// Four bars: la minor, fa, re minor and sol. The hook and its answer, one row per bar and one number per sixteenth (0 is silence).
const CHORDS = [[69, 72, 76], [69, 72, 77], [69, 74, 77], [67, 71, 74]], ROOTS = [45, 41, 38, 43], BASS = [0, 0, 12, 0, 0, 12, 0, 0, 7, 0, 12, 0, 0, 10, 12, 0]
const HOOK = [[81, 0, 0, 76, 0, 0, 79, 0, 0, 0, 76, 0, 74, 0, 72, 0], [81, 0, 0, 77, 0, 0, 79, 0, 0, 0, 77, 0, 76, 0, 72, 0], [81, 0, 0, 77, 0, 0, 74, 0, 0, 0, 77, 0, 79, 0, 81, 0], [83, 0, 0, 79, 0, 0, 74, 0, 0, 0, 74, 0, 76, 0, 79, 0]]
const ANSWER = [[0, 0, 0, 0, 0, 0, 0, 0, 88, 0, 0, 86, 0, 84, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 89, 0, 0, 88, 0, 84, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 86, 0, 0, 89, 0, 93, 0, 0], [0, 0, 91, 0, 0, 88, 0, 86, 0, 83, 0, 86, 0, 88, 0, 0]]
export type Sound = 'todo' | 'efectos' | 'nada'
export const SOUNDS: readonly { id: Sound; name: string }[] = [{ id: 'todo', name: 'MÚSICA Y EFECTOS' }, { id: 'efectos', name: 'SOLO EFECTOS' }, { id: 'nada', name: 'SIN SONIDO' }]
/** The saved choice. Before there were three, only the silence was saved. */
export const parseSound = (raw: string | null, muted: string | null): Sound => raw === 'todo' || raw === 'efectos' || raw === 'nada' ? raw : muted === '1' ? 'nada' : 'todo'
export type MaletaAudio = ReturnType<typeof createAudio>
export function createAudio() {
  const Context = typeof window === 'undefined' ? undefined : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let ctx: AudioContext | null = null, master: GainNode, music: GainNode, tone: BiquadFilterNode, noise: AudioBuffer, timer = 0, step = 0, at0 = 0, sound: Sound = 'todo', playing = false, level = 0, key = 0, danger = 0, nextKey = 0
  const loud = () => sound === 'nada' ? 0 : .72, band = () => sound === 'todo' ? .5 : 0, open = () => 3200 + level * 1500
  function wake() {
    if (!Context) return false
    try {
      if (!ctx) {
        ctx = new Context(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -12; limit.ratio.value = 8; limit.attack.value = .003; limit.release.value = .16; { const top = ctx.createGain(); top.gain.value = .88; limit.connect(top); top.connect(ctx.destination) }
        master = ctx.createGain(); master.gain.value = loud(); master.connect(limit); tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = open(); tone.Q.value = .4; tone.connect(master); music = ctx.createGain(); music.gain.value = band(); music.connect(tone)
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      // An iPhone leaves it «interrupted» after a call, which is not the same as suspended.
      if (ctx.state !== 'running') void ctx.resume().catch(() => {})
      return true
    } catch { return false }
  }
  const env = (t: number, peak: number, len: number, to: AudioNode) => { const g = ctx!.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(to); return g }
  const osc = (type: OscillatorType, from: number, to: number, t: number, len: number, peak: number, out: AudioNode) => { const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); o.connect(env(t, peak, len, out)); o.start(t); o.stop(t + len + .03) }
  const hiss = (type: BiquadFilterType, f: number, t: number, len: number, peak: number, out: AudioNode, to = f) => { const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (to !== f) b.frequency.exponentialRampToValueAtTime(to, t + len); s.connect(b); b.connect(env(t, peak, len, out)); s.start(t, Math.random() * .5, len + .05) }
  /** The voice of the hook: wood, with a little plastic on top. */
  const pluck = (n: number, t: number, len: number, peak: number, out: AudioNode) => { osc('triangle', NOTE(n), NOTE(n), t, len, peak, out); osc('square', NOTE(n), NOTE(n), t, len * .5, peak * .28, out); osc('sine', NOTE(n + 12), NOTE(n + 12), t, len * .3, peak * .3, out) }
  function schedule(t: number, i: number) {
    const s = i % 16, bar = Math.floor(i / 16), four = bar % 4, eight = bar % BARS, up = (n: number) => n + key
    // Every eight bars it takes a breath: one without drum and one that climbs back. While the case is about to give up there is no rest.
    const rest = eight === 6 && level > 1 && !danger, climb = eight === 7 && level > 1 && !danger
    if (s % 4 === 0 && !rest && !(climb && s > 7)) { osc('sine', 165, 47, t, .24, .95, music); osc('triangle', 720, 160, t, .05, .5, music); hiss('bandpass', 2400, t, .018, .4, music) }
    if (climb && s % (s > 11 ? 1 : 2) === 0) hiss('bandpass', 900 + s * 160, t, .05, .1 + s * .022, music)
    if (s % 2 === 1) hiss('highpass', 9000, t, .03, .07, music)
    const n = HOOK[four][s]; if (n) pluck(up(n - (level < 1 ? 12 : 0)), t, .26, level < 1 ? .3 : .24, music)
    if (level > 0 && s % 4 === 2) hiss('highpass', 7000, t, .07, .26, music)
    if (level > 1 && !rest && BASS[s] !== undefined && (s % 4 === 2 || BASS[s] > 0)) { const f = NOTE(up(ROOTS[four] + BASS[s])); osc('sawtooth', f, f, t, .14, .2, music); osc('square', f * 2, f * 2, t, .1, .1, music) }
    if (level > 2 && !rest && (s === 4 || s === 12)) { hiss('bandpass', 1500, t, .15, .55, music); hiss('bandpass', 2600, t + .012, .09, .3, music) }
    if (level > 3 && [0, 3, 6, 10, 14].includes(s)) for (const c of CHORDS[four]) osc('sawtooth', NOTE(up(c)), NOTE(up(c)), t, .15, .05, music)
    if (level > 4 && s % 2 === 0) { const c = up(CHORDS[four][(s / 2) % 3] + 12); osc('square', NOTE(c), NOTE(c), t, .08, .05, music) }
    const a = ANSWER[four][s]; if (level > 5 && a && bar % 8 > 3) pluck(up(a), t, .3, .16, music)
  }
  /** The alarm goes with the band, two notes that will not resolve, faster when it is about to end. It also sounds with only the effects. */
  const alarm = (t: number, s: number) => { if (danger && s % (danger > 1 ? 2 : 4) === 0) { const f = NOTE(key + (s % 8 ? 80 : 81)); osc('square', f, f, t, .09, .13, master) } }
  /** After a pause or a stall the tune goes on from the start of its bar, `wait` seconds from now. */
  const hold = (wait: number) => { step -= step % 16; at0 = ctx!.currentTime + wait - step * STEP }
  function tick() { if (!ctx || !playing || ctx.state !== 'running') return; if (at0 + step * STEP < ctx.currentTime - .2) hold(0); while (at0 + step * STEP < ctx.currentTime + .14) { const t = Math.max(ctx.currentTime, at0 + step * STEP); if (step % 16 === 0) key = nextKey; if (sound === 'todo') schedule(t, step); if (sound !== 'nada') alarm(t, step % 16); step++ } }
  const sfx = (f: (t: number) => void) => { if (ctx && sound !== 'nada' && ctx.state === 'running') f(ctx.currentTime + .003) }
  /** The band steps back while something big happens. */
  const duck = (t: number, to: number, len: number) => { const g = music.gain; g.cancelScheduledValues(t); g.setTargetAtTime(band() * to, t, .02); g.setTargetAtTime(band(), t + len, .18) }
  /** The effects sound in the key of the place, never more than half an octave away. */
  const own = (n: number) => n + (key > 5 ? key - 12 : key)
  const run = (notes: readonly number[], t: number, gap: number, len: number, peak: number) => notes.forEach((n, j) => pluck(own(n), t + j * gap, len, peak, master))
  const settle = () => { if (ctx) tone.frequency.setTargetAtTime(danger > 1 ? 1300 : open(), ctx.currentTime, .15) }
  const api = {
    start(transpose = 0) { if (!wake()) return; playing = true; level = 0; key = nextKey = transpose; danger = 0; step = 0; at0 = ctx!.currentTime + .05; music.gain.cancelScheduledValues(ctx!.currentTime); music.gain.setValueAtTime(band(), ctx!.currentTime); settle(); window.clearInterval(timer); timer = window.setInterval(tick, 40) },
    resume() { if (!wake()) return; playing = true; hold(.05) }, pause() { playing = false },
    /** The band fades instead of being cut, so the last fusion is heard. */
    stop() { if (ctx && playing) { const t = ctx.currentTime, g = music.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t + .12, .14) } playing = false; window.clearInterval(timer) },
    /** 1 on the kick, falling to 0: the lights follow it. Without sound it keeps its own time. */
    beat(clock: number) { const t = ctx && playing && ctx.state === 'running' ? ctx.currentTime - at0 : clock; return t < 0 ? 0 : (1 - (t % BEAT) / BEAT) ** 2.4 },
    set(next: Sound) { sound = next; if (!ctx) return; master.gain.setTargetAtTime(loud(), ctx.currentTime, .02); music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setTargetAtTime(band(), ctx.currentTime, .05) },
    /** The night moves on: the tune changes key at the next bar. */
    travel(transpose: number) { nextKey = transpose },
    level(l: number) { if (l === level) return; level = l; settle() },
    /** 0 calm, 1 something sticks out, 2 it is about to give up. */
    tense(n: 0 | 1 | 2) { danger = n; settle() },
    drop() { sfx(t => { hiss('bandpass', 1100, t, .08, .2, master); osc('sine', 620, 330, t, .09, .2, master) }) },
    hit(l: Level, speed: number) { sfx(t => { const k = Math.min(1, speed / 26); osc('sine', 230 - l * 24, 60, t, .07 + l * .025, .45 * k, master); osc('triangle', [2100, 1500, 1050, 620, 480, 1900, 700][l], [1500, 1000, 700, 380, 300, 1300, 420][l], t, .045 + l * .008, .2 * k, master); hiss(l === 0 || l === 5 ? 'highpass' : 'bandpass', l === 0 ? 5200 : l === 5 ? 6500 : 1300 - l * 120, t, .05, .26 * k, master) }) },
    merge(l: Level, combo: number) { sfx(t => { const i = Math.min(SCALE.length - 3, l + combo - 1); for (const [j, n] of [SCALE[i], SCALE[i + 2]].entries()) pluck(own(n + 12), t + j * .055, .26, .3, master); osc('sine', 150 + l * 8, 45, t, .16, .5, master); osc('triangle', 900, 260, t, .06, .3, master); if (l > 2) { duck(t, .55, .18); hiss('bandpass', 1800, t, .12, .3, master) } if (l === 5) for (let j = 0; j < 9; j++) osc('sine', 2200 + j * 340, 2200 + j * 340, t + .08 + j * .04, .22, .08, master)
      if (l === 6) { duck(t, .12, 1.1); hiss('bandpass', 500, t, .5, .4, master, 5000); run([69, 72, 76, 81], t + .12, .09, .3, .3); for (const n of [69, 76, 81, 88]) osc('sawtooth', NOTE(own(n)), NOTE(own(n)), t + .5, .7, .075, master); run([93, 88, 93], t + .52, .12, .35, .22) } }) },
    double() { sfx(t => { duck(t, .08, 1.9); hiss('lowpass', 7000, t, .9, .7, master); osc('sine', 200, 30, t, .8, .9, master); run([69, 72, 76, 81, 84, 88, 93], t + .05, .08, .32, .28); for (const at of [.7, 1.05]) for (const n of [69, 76, 81, 84, 88]) osc('sawtooth', NOTE(own(n)), NOTE(own(n)), t + at, at > 1 ? .9 : .28, .07, master) }) },
    ready() { sfx(t => run([76, 81, 88], t, .06, .18, .2)) },
    /** MENEO: the breath before the blows, and each one of them. */
    shake() { sfx(t => { hiss('bandpass', 400, t, .34, .45, master, 2600); osc('triangle', 240, 700, t, .34, .22, master) }) },
    blow(n: number) { sfx(t => { duck(t, .5, .2); osc('sine', 170, 40, t, .26, .95, master); osc('triangle', 780 - n * 90, 190, t, .1, .5, master); for (let i = 0; i < 6; i++) hiss('bandpass', 900 + (i * 7 % 5) * 620, t + .03 + i * .034, .05, .42 - i * .05, master) }) },
    toss() { sfx(t => osc('triangle', 640, 1900, t + .04, .2, .2, master)) },
    /** The junk leaves with a squeak of rubber. */
    out() { sfx(t => { osc('sine', 300, 1100, t, .2, .3, master); osc('square', 900, 1500, t + .05, .07, .07, master); osc('square', 1400, 1000, t + .16, .06, .06, master) }) },
    crack() { sfx(t => { hiss('highpass', 4200, t, .22, .5, master); for (let j = 0; j < 5; j++) osc('triangle', 3400 - j * 420, 2900 - j * 420, t + j * .025, .09, .1, master) }) },
    /** LA BOLA: in the box, in the small one, on the floor, and the one that splits. */
    into(plus: boolean, n: number) { sfx(t => { duck(t, .5, .25); osc('sine', 190, 60, t, .14, .5, master); run(plus ? [76, 81, 84, 88, 93] : [81 + n * 2, 88 + n * 2], t, plus ? .055 : .075, .3, .32); for (let j = 0; j < (plus ? 6 : 3); j++) osc('sine', 2600 + j * 420, 2600 + j * 420, t + .06 + j * .04, .16, .07, master) }) },
    lost() { sfx(t => { osc('triangle', 560, 190, t, .24, .34, master); osc('sine', 280, 95, t, .24, .3, master); hiss('lowpass', 900, t, .09, .25, master) }) },
    split() { sfx(t => { for (const at of [0, .07]) { osc('triangle', 1500, 700, t + at, .07, .3, master); hiss('highpass', 3000, t + at, .03, .25, master) } }) },
    /** The obstacles change: a motor and its stop. */
    twist() { sfx(t => { duck(t, .5, .4); osc('sawtooth', 260, 620, t, .3, .13, master); osc('square', 523, 523, t + .32, .09, .12, master); osc('square', 784, 784, t + .42, .16, .12, master); hiss('bandpass', 2400, t + .3, .05, .3, master) }) },
    /** The lid slams and the two latches click shut. */
    won() { sfx(t => { osc('sine', 130, 36, t + .6, .4, .9, master); osc('triangle', 640, 150, t + .6, .13, .6, master); hiss('lowpass', 1800, t + .6, .16, .7, master); for (const [i, d] of [.82, .94].entries()) { hiss('highpass', 3000, t + d, .035, .6, master); osc('square', 1900 + i * 500, 1500 + i * 500, t + d, .03, .2, master) } run([69, 72, 76, 81, 84], t + 1.05, .075, .3, .28); for (const n of [69, 76, 81, 84]) osc('sawtooth', NOTE(own(n)), NOTE(own(n)), t + 1.44, .6, .06, master) }) },
    over() { sfx(t => { osc('sawtooth', 440, 70, t, 1.1, .22, master); osc('triangle', 660, 220, t, .9, .2, master); hiss('lowpass', 1400, t, .5, .5, master); osc('sine', 90, 38, t + .1, .5, .8, master) }) },
    // The panels.
    tap() { if (wake()) sfx(t => { osc('triangle', 980, 720, t, .05, .2, master); hiss('highpass', 5000, t, .02, .12, master) }) },
    star(n: number) { sfx(t => { run([[76, 83], [79, 86], [84, 91]][n], t, .05, .3, .28); hiss('highpass', 6000, t, .08, .14, master) }) },
    prize() { sfx(t => { run([72, 76, 79, 84, 88, 91], t, .06, .4, .24); hiss('bandpass', 700, t, .4, .3, master, 6000) }) },
    /** The camera of the photo: mirror up, mirror down. */
    shutter() { sfx(t => { for (const at of [0, .085]) { hiss('bandpass', 2600 - at * 9000, t + at, .035, .8, master); osc('square', 1300 - at * 4000, 500, t + at, .02, .16, master) } }) },
    dispose() { playing = false; window.clearInterval(timer); const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
  return api
}
