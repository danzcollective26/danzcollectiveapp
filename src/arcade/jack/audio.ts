import type { DeviceKind } from './rooms'
import { GAIN, type Volumes } from './volume'

/**
 * The room's music, synthesised here (no recordings): it starts as a muffled kick behind the door
 * and every device that is plugged in adds its own layer. All of it lit is the drop.
 * Same tempo all night; key, bass line, kick and lead change with the room.
 */
export const BPM = 126
const STEP = 60 / BPM / 4
const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12)
type Song = { root: number; kick: readonly number[]; bass: readonly number[]; arp: readonly number[]; lead: OscillatorType; stabs: readonly number[]; /** Heard from the start, through the door. */ call: readonly number[] }
const ARP = [69, 72, 76, 81, 76, 72, 79, 76, 69, 72, 77, 81, 77, 72, 76, 74], FOUR = [0, 4, 8, 12]
const SONGS: readonly Song[] = [
  { root: 0, kick: FOUR, bass: [33, 0, 33, 45, 0, 33, 0, 36, 33, 0, 33, 45, 0, 31, 0, 28], arp: ARP, lead: 'square', stabs: [3, 6, 11, 14], call: [69, 0, 0, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { root: 3, kick: FOUR, bass: [33, 0, 0, 33, 0, 0, 33, 0, 40, 0, 0, 38, 0, 0, 36, 0], arp: [69, 0, 76, 0, 74, 72, 0, 69, 0, 67, 69, 0, 72, 0, 74, 0], lead: 'triangle', stabs: [2, 5, 10, 13], call: [0, 0, 76, 0, 0, 74, 0, 0, 0, 0, 72, 0, 0, 0, 0, 0] },
  { root: -2, kick: [0, 6, 8, 14], bass: [33, 33, 0, 33, 0, 0, 34, 0, 33, 33, 0, 33, 0, 0, 31, 0], arp: [69, 0, 0, 70, 0, 0, 69, 0, 76, 0, 0, 75, 0, 0, 74, 0], lead: 'sawtooth', stabs: [4, 7, 12], call: [69, 0, 0, 70, 0, 0, 69, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { root: 5, kick: FOUR, bass: [0, 0, 33, 33, 0, 0, 33, 33, 0, 0, 36, 36, 0, 0, 31, 31], arp: [81, 76, 72, 76, 81, 76, 72, 76, 79, 74, 71, 74, 79, 74, 71, 74], lead: 'square', stabs: [2, 6, 10, 14], call: [81, 0, 0, 0, 79, 0, 0, 0, 76, 0, 0, 0, 0, 0, 0, 0] },
  { root: 7, kick: [0, 4, 8, 11, 14], bass: [33, 0, 0, 40, 0, 0, 38, 0, 33, 0, 0, 40, 0, 43, 0, 0], arp: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 77, 0, 81, 0, 77, 0], lead: 'triangle', stabs: [3, 8, 11], call: [72, 0, 76, 0, 79, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { root: -4, kick: FOUR, bass: [33, 0, 0, 0, 0, 33, 0, 0, 36, 0, 0, 0, 0, 35, 0, 34], arp: [76, 75, 76, 0, 72, 0, 69, 0, 76, 75, 76, 0, 71, 0, 68, 0], lead: 'triangle', stabs: [2, 7, 10, 15], call: [76, 75, 76, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { root: -5, kick: [0, 3, 4, 8, 11, 12], bass: [33, 33, 33, 0, 33, 33, 33, 0, 31, 31, 31, 0, 31, 31, 34, 0], arp: [69, 0, 69, 0, 70, 0, 69, 0, 67, 0, 67, 0, 70, 0, 72, 0], lead: 'sawtooth', stabs: [6, 14], call: [69, 0, 69, 0, 0, 0, 0, 0, 70, 0, 69, 0, 0, 0, 0, 0] },
  { root: 0, kick: FOUR, bass: [33, 0, 33, 33, 45, 0, 33, 33, 31, 0, 31, 31, 43, 0, 40, 40], arp: [81, 84, 88, 84, 81, 84, 88, 91, 79, 83, 86, 83, 79, 83, 86, 88], lead: 'square', stabs: [0, 3, 6, 10, 13], call: [81, 0, 84, 0, 88, 0, 84, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
]
const CHORDS = [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
const RISE = .5

export type FugaAudio = ReturnType<typeof createFugaAudio>
export function createFugaAudio() {
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let ctx: AudioContext | null = null, master: GainNode, music: GainNode, bed: GainNode, score: GainNode, filter: BiquadFilterNode, noise: AudioBuffer
  let timer = 0, step = 0, next = 0, volumes: Volumes = { music: 3, fx: 3 }, song = SONGS[0], near = 0, pan = 0, playing = false, lit = new Set<DeviceKind>(), drop = false, dark = false, overload = false

  function open() {
    if (!Context) return false
    if (!ctx) {
      ctx = new Context()
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6
      // The compressor lets the first hit through: this rounds it off instead of letting the phone crackle.
      const edge = ctx.createWaveShaper(); edge.curve = Float32Array.from({ length: 1025 }, (_, i) => { const x = i / 512 - 1, a = Math.abs(x); return Math.sign(x) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)) }); limit.connect(edge); edge.connect(ctx.destination)
      master = ctx.createGain(); master.gain.value = .8 * GAIN[volumes.fx]; master.connect(limit)
      score = ctx.createGain(); score.gain.value = .8 * GAIN[volumes.music]; score.connect(limit)
      filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 260; filter.Q.value = .8; filter.connect(score)
      music = ctx.createGain(); music.gain.value = .55; music.connect(filter)
      // What gets through the door whatever is lit: without it, a phone speaker plays nothing in a dark room.
      bed = ctx.createGain(); bed.gain.value = .5; bed.connect(score)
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
    const s = i % 16, bar = Math.floor(i / 16), all = drop, few = lit.size < 2 && !all, up = song.root
    if (song.kick.includes(s) || (all && s % 4 === 0)) { if (few || all) hiss('bandpass', 2600, at, .03, all ? .5 : .3, bed); const heavy = lit.has('subs') || all; tone('sine', heavy ? 165 : 120, 44, at, heavy ? .34 : .22, heavy ? .95 : .6, music) }
    if (few) { const n = song.call[s]; if (n && bar % 2 === 0) { tone('triangle', NOTE(n + up), NOTE(n + up), at, .22, .3, bed); tone('square', NOTE(n + up), NOTE(n + up), at, .09, .05, bed) } if (s % 4 === 2) hiss('highpass', 6500, at, .04, .1, bed) }
    if (all && s % 2 === 0) { const n = song.arp[s] || song.arp[0]; for (const wide of [-.12, 0, .12]) tone('sawtooth', NOTE(n + up + wide), NOTE(n + up + wide), at, .2, .13, bed); if (s % 4 === 2) hiss('highpass', 7000, at, .12, .4, bed); if (s % 8 === 4) hiss('bandpass', 1500, at, .2, .7, bed) }
    if (near > 0 && s % (near > .75 ? 2 : near > .4 ? 4 : 8) === (near > .75 ? 1 : 2)) boots(at)
    if (lit.has('caja') || all) {
      if (s % 4 === 2) hiss('highpass', 8200, at, .07, .24, music)
      if (s % 2 === 1) hiss('highpass', 10500, at, .03, .08, music)
      if (s === 4 || s === 12) { hiss('bandpass', 1700, at, .16, .42, music); tone('triangle', 210, 140, at, .09, .2, music) }
    }
    if (lit.has('sinte') || all) {
      const n = song.bass[s]
      if (n) {
        const o = ctx!.createOscillator(), f = ctx!.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = NOTE(n + up + (bar % 4 === 3 ? -2 : 0))
        f.type = 'lowpass'; f.Q.value = 9; f.frequency.setValueAtTime(overload ? 2400 : 900 + (s % 5) * 170, at); f.frequency.exponentialRampToValueAtTime(140, at + .16)
        o.connect(f); f.connect(env(at, .34, .19, music)); o.start(at); o.stop(at + .22)
      }
    }
    if ((lit.has('platos') || all) && song.stabs.includes(s)) for (const n of CHORDS[bar % 4]) tone('sawtooth', NOTE(n + up), NOTE(n + up), at, .15, .075, music)
    if ((lit.has('luces') || all) && song.arp[s]) tone(song.lead, NOTE(song.arp[s] + up + (bar % 4 === 2 ? -4 : 0)), NOTE(song.arp[s] + up + (bar % 4 === 2 ? -4 : 0)), at, .1, (overload ? .07 : .042) * (song.lead === 'triangle' ? 2.4 : 1), music)
  }
  /** His boots and his keys, closer and faster as he comes, from the side he is on. */
  function boots(at: number) {
    let out: AudioNode = master
    if ('createStereoPanner' in ctx!) { const p = ctx!.createStereoPanner(); p.pan.value = pan; p.connect(master); out = p }
    tone('triangle', 170, 90, at, .07, .15 + near * .4, out); hiss('bandpass', 1100, at, .04, .1 + near * .3, out); hiss('highpass', 7600, at + .06, .05, near * .16, out)
  }
  /** Half a second of nothing but the riser, and then everything at once. */
  function release() {
    const t = ctx!.currentTime; next = t + RISE; step = 0
    music.gain.cancelScheduledValues(t); music.gain.setValueAtTime(.0001, t); music.gain.setValueAtTime(.95, t + RISE); bed.gain.setValueAtTime(.0001, t); bed.gain.setValueAtTime(.8, t + RISE)
    const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = noise; f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(7000, t + RISE)
    g.gain.setValueAtTime(.02, t); g.gain.exponentialRampToValueAtTime(.7, t + RISE); s.connect(f); f.connect(g); g.connect(score); s.start(t); s.stop(t + RISE)
    hiss('highpass', 3200, t + RISE, 1.3, .8, score); tone('sine', 120, 30, t + RISE, .9, 1, score)
  }
  function colour() {
    if (!ctx) return
    const base = drop ? 16000 : 420 * 2.5 ** lit.size
    filter.frequency.setTargetAtTime(Math.min(16000, dark ? Math.min(base, 420) : base), ctx.currentTime, .12)
  }
  function tick() {
    if (!ctx || !playing) return
    if (next < ctx.currentTime - .3) next = ctx.currentTime + .05
    while (next < ctx.currentTime + .14) { schedule(next, step++); next += STEP }
  }
  const sfx = (draw: (at: number) => void) => { if (ctx && volumes.fx && ctx.state === 'running') draw(ctx.currentTime + .005) }
  return {
    unlock: open,
    play() { if (playing || !open()) return; playing = true; next = ctx!.currentTime + .06; step -= step % 16; timer = window.setInterval(tick, 40) },
    stop() { playing = false; window.clearInterval(timer) },
    volume(v: Volumes) { volumes = v; if (ctx) { master.gain.setTargetAtTime(.8 * GAIN[v.fx], ctx.currentTime, .02); score.gain.setTargetAtTime(.8 * GAIN[v.music], ctx.currentTime, .02) } },
    /** Where the music is, in beats: lights and dancers follow this clock, also after a pause. */
    beats(): number | null { return ctx && playing && ctx.state === 'running' ? (ctx.currentTime - (ctx.outputLatency || 0) - next + step * STEP) / (4 * STEP) : null },
    /** 0 far or gone, 1 on top of you; pan −1 left, 1 right. */
    tech(close: number, side: number) { near = close; pan = Math.max(-.8, Math.min(.8, side)) },
    state(v: { room: number; lit: DeviceKind[]; drop: boolean; dark: boolean; overload: boolean }) {
      const now = SONGS[v.room % SONGS.length]
      if (now === song && v.drop === drop && v.dark === dark && v.overload === overload && v.lit.length === lit.size) return
      const hit = v.drop && !drop, end = !v.drop && drop
      song = now; lit = new Set(v.lit); drop = v.drop; dark = v.dark; overload = v.overload; colour()
      if (ctx && playing) { if (hit) release(); else if (end) { music.gain.setTargetAtTime(.55, ctx.currentTime, .1); bed.gain.setTargetAtTime(.5, ctx.currentTime, .1) } }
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
    crouch() { sfx(t => { tone('square', 240, 620, t, .4, .16, master); hiss('bandpass', 500, t, .1, .4, master) }) },
    lunge() { sfx(t => { hiss('bandpass', 1500, t, .28, .7, master); tone('sawtooth', 420, 160, t, .25, .2, master) }) },
    miss() { sfx(t => { hiss('lowpass', 500, t, .14, .9, master); tone('triangle', 700, 240, t + .06, .3, .3, master) }) },
    helper() { sfx(t => { for (const at of [0, .16]) tone('sine', 1500, 2300, t + at, .13, .3, master) }) },
    hide() { sfx(t => { hiss('highpass', 4500, t, .12, .3, master); hiss('highpass', 5200, t + .18, .1, .26, master) }) },
    gate(shut: boolean) { sfx(t => { hiss('bandpass', shut ? 420 : 900, t, .16, .5, master); tone('square', shut ? 130 : 190, shut ? 70 : 260, t, .12, .16, master) }) },
    blackout() { sfx(t => { tone('sawtooth', 420, 32, t, 1.1, .5, master); hiss('lowpass', 700, t + .9, .3, .8, master) }) },
    win() { sfx(t => { for (const [i, n] of [69, 73, 76, 81, 85, 88].entries()) tone('square', NOTE(n), NOTE(n), t + i * .09, .5, .15, master); hiss('highpass', 4000, t + .5, 1, .3, master) }) },
    over() { sfx(t => { for (const [i, n] of [64, 60, 57, 52].entries()) tone('sawtooth', NOTE(n), NOTE(n - 1), t + i * .17, .3, .24, master) }) },
    dispose() { playing = false; window.clearInterval(timer); const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
}
