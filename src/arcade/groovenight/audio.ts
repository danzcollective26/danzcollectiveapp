/**
 * The night's own music, synthesised here (no recordings), locked to the game clock at 120 BPM.
 * It grows with you: every step of the multiplier opens a new layer and the DROP opens them all.
 * With a DANZ song playing, `backing` is off and only the cuts sound.
 */
const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12)
/** Root of each track: bass line, chord and arpeggio move with it. */
const KEYS = [45, 43, 48, 41, 46, 45]
const BASS = [[0, 0, 12, 0, 0, 12, 0, 10, 0, 0, 12, 0, 7, 0, 10, 12], [0, 0, 0, 12, 0, 0, 10, 0, 0, 0, 0, 12, 0, 7, 0, 3]]
const ARP = [12, 15, 19, 24, 22, 19, 15, 19, 12, 15, 20, 24, 20, 17, 15, 17]
const CHORDS = [[0, 3, 7, 10], [0, 3, 7, 10], [-4, 0, 3, 8], [-2, 2, 5, 9]]
export type NightAudio = ReturnType<typeof createNightAudio>

export function createNightAudio() {
  const Context = typeof window === 'undefined' ? undefined : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let ctx: AudioContext | null = null, master: GainNode, music: GainNode, filter: BiquadFilterNode, noise: AudioBuffer
  let timer = 0, step = 0, anchor = 0, muted = false, playing = false, backing = true, layers = 1, tema = 0, drop = false, muffled = false
  const STEP = .125
  type Hold = { source: AudioBufferSourceNode; gain: GainNode }
  let needle: { on: Hold; back: Hold } | null = null
  function open() {
    if (!Context) return false
    try {
      if (!ctx) {
        ctx = new Context(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -13; limit.ratio.value = 7; limit.connect(ctx.destination)
        master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(limit)
        filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900; filter.Q.value = .7; filter.connect(master)
        music = ctx.createGain(); music.gain.value = .5; music.connect(filter)
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      return true
    } catch { return false }
  }
  const env = (at: number, peak: number, length: number, to: AudioNode, attack = .003) => { const g = ctx!.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + length); g.connect(to); return g }
  const tone = (type: OscillatorType, from: number, to: number, at: number, length: number, peak: number, out: AudioNode) => { const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * .8); o.connect(env(at, peak, length, out)); o.start(at); o.stop(at + length + .02) }
  const hiss = (kind: BiquadFilterType, freq: number, at: number, length: number, peak: number, out: AudioNode, to = freq) => { const s = ctx!.createBufferSource(); s.buffer = noise; const f = ctx!.createBiquadFilter(); f.type = kind; f.Q.value = kind === 'bandpass' ? 1.4 : .7; f.frequency.setValueAtTime(freq, at); if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, at + length); s.connect(f); f.connect(env(at, peak, length, out)); s.start(at, Math.random() * .5); s.stop(at + length + .02) }
  function schedule(at: number, i: number) {
    const s = i % 16, bar = Math.floor(i / 16), root = KEYS[tema % KEYS.length], level = drop ? 5 : layers
    if (s % 4 === 0) { tone('sine', 170, 45, at, .3, .95, music); hiss('highpass', 4000, at, .012, .25, music) }
    if (s % 4 === 2) hiss('highpass', 8500, at, .07, .2, music)
    if (level > 1 && (s === 4 || s === 12)) { hiss('bandpass', 1500, at, .15, .5, music); tone('triangle', 220, 150, at, .08, .18, music) }
    if (level > 2 && s % 2) hiss('highpass', 11000, at, .03, .09, music)
    const b = BASS[(bar + tema) % 2][s]
    if (s % 4 !== 0 || level > 3) { const o = ctx!.createOscillator(), f = ctx!.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = NOTE(root - 12 + b + (bar % 4 === 3 ? -2 : 0)); f.type = 'lowpass'; f.Q.value = 7; f.frequency.setValueAtTime(420 + level * 260, at); f.frequency.exponentialRampToValueAtTime(130, at + .13); o.connect(f); f.connect(env(at, .3, .15, music)); o.start(at); o.stop(at + .18) }
    if (level > 1 && [3, 6, 11, 14].includes(s)) for (const n of CHORDS[bar % 4]) tone('sawtooth', NOTE(root + 12 + n), NOTE(root + 12 + n), at, .14, .05, music)
    if (level > 3) { const n = NOTE(root + 12 + ARP[s] + (bar % 4 === 2 ? -4 : 0)); tone('square', n, n, at, .1, drop ? .06 : .035, music) }
  }
  const colour = () => { if (ctx) filter.frequency.setTargetAtTime(muffled ? 380 : drop ? 16000 : 900 * 2 ** (layers - 1), ctx.currentTime, .09) }
  function tick() {
    if (!ctx || !playing || !backing || ctx.state !== 'running') return
    step = Math.max(step, Math.floor((ctx.currentTime - anchor) / STEP))
    for (let n = 0; n < 12 && anchor + step * STEP < ctx.currentTime + .13; n++, step++) schedule(Math.max(ctx.currentTime + .002, anchor + step * STEP), step)
  }
  const sfx = (draw: (at: number) => void) => { if (ctx && !muted && ctx.state === 'running') draw(ctx.currentTime + .004) }
  /** The record under the hand: one synthesised syllable, looped forwards and backwards. */
  function cueUp() {
    if (needle || !ctx) return
    const n = Math.floor(ctx.sampleRate * .62), on = ctx.createBuffer(1, n, ctx.sampleRate), back = ctx.createBuffer(1, n, ctx.sampleRate), a = on.getChannelData(0), b = back.getChannelData(0); let phase = 0
    for (let i = 0; i < n; i++) { const t = i / n, f = 150 + 190 * Math.sin(Math.PI * t) ** 2; phase += f / ctx.sampleRate; const voice = (phase % 1 * 2 - 1) * .5 + Math.sin(phase * 2 * Math.PI * (4 + 3 * t)) * .32, breath = (Math.random() * 2 - 1) * (t < .22 ? .8 : .12); a[i] = (voice * Math.min(1, t * 6) + breath) * Math.sin(Math.PI * t) ** .35 * .8; b[n - 1 - i] = a[i] }
    const hold = (buffer: AudioBuffer): Hold => { const source = ctx!.createBufferSource(), gain = ctx!.createGain(), tone = ctx!.createBiquadFilter(); source.buffer = buffer; source.loop = true; gain.gain.value = 0; tone.type = 'bandpass'; tone.frequency.value = 1500; tone.Q.value = .5; source.connect(tone); tone.connect(gain); gain.connect(master); source.start(); return { source, gain } }
    needle = { on: hold(on), back: hold(back) }
  }
  return {
    unlock: open,
    /** Speed of the plate under the hand (radians per second, clockwise positive); 0 is silence. */
    needle(speed: number) { if (!ctx || ctx.state !== 'running') return; if (!needle) { if (!speed) return; cueUp() } const v = Math.abs(speed), t = ctx.currentTime; for (const [h, live] of [[needle!.on, speed > 0], [needle!.back, speed < 0]] as const) { h.gain.gain.setTargetAtTime(live && v > .3 ? Math.min(.62, .2 + v * .06) : 0, t, .008); if (live) h.source.playbackRate.setTargetAtTime(Math.max(.35, Math.min(3.2, v / 3)), t, .012) } },
    play(gameMs: number, withBacking: boolean) { backing = withBacking; if (!open()) return; playing = true; anchor = ctx!.currentTime - gameMs / 1000 + .02; step = Math.ceil(gameMs / 1000 / STEP); window.clearInterval(timer); timer = window.setInterval(tick, 30) },
    /** Phones drop frames: follow the game clock instead of drifting away from it. */
    sync(gameMs: number) { if (ctx && playing && Math.abs(ctx.currentTime - anchor - gameMs / 1000) > .055) { anchor = ctx.currentTime - gameMs / 1000; step = Math.ceil(gameMs / 1000 / STEP) } },
    stop() { playing = false; window.clearInterval(timer) },
    mute(on: boolean) { muted = on; if (ctx) master.gain.setTargetAtTime(on ? 0 : .8, ctx.currentTime, .02) },
    state(next: { layers: number; tema: number; drop: boolean; muffled: boolean }) { if (next.layers === layers && next.tema === tema && next.drop === drop && next.muffled === muffled) return; layers = next.layers; tema = next.tema; drop = next.drop; muffled = next.muffled; colour() },
    /** Steel, crack, body: pitch climbs with the combo. */
    cut(combo: number, look: { great: boolean; gold: boolean; heavy: boolean }) { sfx(t => {
      const up = 2 ** ([0, 3, 5, 7, 10, 12, 15, 17][Math.min(7, Math.floor(combo / 3))] / 12)
      hiss('highpass', 5200, t, .05, .35, master, 9000); hiss('bandpass', 2300 * up, t + .006, .07, .7, master, 700); tone('sine', look.heavy ? 130 : 190, 50, t, look.heavy ? .22 : .1, .5, master)
      const n = NOTE(69) * up; tone('triangle', n, n, t + .01, .1, .16, master)
      if (look.great) { tone('square', n * 2, n * 2, t + .03, .16, .07, master); tone('triangle', n * 3, n * 3, t + .05, .2, .08, master) }
      if (look.gold) [84, 88, 91].forEach((m, i) => tone('triangle', NOTE(m), NOTE(m), t + .03 + i * .04, .2, .12, master))
    }) },
    swing() { sfx(t => hiss('bandpass', 900, t, .11, .16, master, 3200)) },
    multi(n: number) { sfx(t => { for (let i = 0; i < Math.min(6, n + 1); i++) tone('square', NOTE(69 + [0, 4, 7, 12, 16, 19][i]), NOTE(69 + [0, 4, 7, 12, 16, 19][i]), t + i * .035, .16, .1, master) }) },
    miss() { sfx(t => { tone('sawtooth', 210, 60, t, .24, .2, master); hiss('bandpass', 700, t, .18, .3, master, 250) }) },
    acople(shield: boolean) { sfx(t => { if (shield) { tone('triangle', 900, 300, t, .3, .4, master); return } tone('sine', 2650, 2900, t, .55, .3, master); tone('square', 1325, 1420, t, .4, .1, master); hiss('lowpass', 1500, t, .4, .9, master) }) },
    clank() { sfx(t => { tone('square', 1700, 1500, t, .06, .13, master); tone('triangle', 2500, 2300, t, .12, .15, master) }) },
    ready() { sfx(t => [69, 76, 81, 88].forEach((n, i) => tone('sawtooth', NOTE(n), NOTE(n), t + i * .06, .18, .12, master))) },
    drop() { sfx(t => { hiss('lowpass', 9000, t, .9, .7, master, 200); tone('sine', 220, 30, t, .9, .95, master); [57, 64, 69, 76].forEach(n => tone('sawtooth', NOTE(n), NOTE(n), t, .5, .11, master)) }) },
    drink() { sfx(t => { for (let i = 0; i < 4; i++) tone('sine', 2100 + i * 330, 2000 + i * 300, t + i * .05, .16, .14, master); tone('sine', 500, 160, t + .1, .5, .2, master) }) },
    tema() { sfx(t => { hiss('bandpass', 500, t, .7, .35, master, 6000); tone('sawtooth', 110, 220, t, .7, .1, master) }) },
    clear() { sfx(t => [57, 60, 64, 69, 72, 76, 81].forEach((n, i) => tone('square', NOTE(n), NOTE(n), t + i * .06, .3, .1, master))) },
    boss() { sfx(t => { for (let i = 0; i < 3; i++) { tone('sawtooth', 98, 92, t + i * .32, .26, .4, master); tone('square', 49, 46, t + i * .32, .28, .35, master) } }) },
    bossHit() { sfx(t => { hiss('bandpass', 1300, t, .3, .95, master, 300); tone('sawtooth', 330, 60, t, .3, .4, master); tone('sine', 120, 38, t, .35, .8, master) }) },
    bossDown() { sfx(t => { hiss('lowpass', 7000, t, 1.3, .9, master, 150); for (let i = 0; i < 9; i++) tone('square', NOTE(60 + i * 3), NOTE(60 + i * 3), t + .1 + i * .06, .22, .1, master); tone('sine', 160, 28, t, 1.1, .95, master) }) },
    pick() { sfx(t => [72, 79, 84].forEach((n, i) => tone('triangle', NOTE(n), NOTE(n), t + i * .05, .16, .24, master))) },
    over() { sfx(t => { tone('sawtooth', 440, 40, t, 1.3, .3, master); hiss('bandpass', 1200, t, 1, .25, master, 150) }) },
    dispose() { playing = false; window.clearInterval(timer); const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
}
