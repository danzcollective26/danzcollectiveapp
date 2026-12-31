/**
 * The night's own music, synthesised here (no recordings), locked to the game clock.
 * It grows with you: every step of the multiplier opens a layer and pushes harder, the roll climbs while the
 * DROP fills, and each boss brings its own tune. Music and effects have separate volumes.
 * With a DANZ song playing, `backing` is off and only the effects sound.
 */
const NOTE = (n: number) => 440 * 2 ** ((n - 69) / 12)
/** Root of each track: bass line, chord and arpeggio move with it. */
const KEYS = [45, 43, 48, 41, 46, 45]
const BASS = [[0, 0, 12, 0, 0, 12, 0, 10, 0, 0, 12, 0, 7, 0, 10, 12], [0, 0, 0, 12, 0, 0, 10, 0, 0, 0, 0, 12, 0, 7, 0, 3]]
const ARP = [12, 15, 19, 24, 22, 19, 15, 19, 12, 15, 20, 24, 20, 17, 15, 17]
const CHORDS = [[0, 3, 7, 10], [0, 3, 7, 10], [-4, 0, 3, 8], [-2, 2, 5, 9]]
/** One tune per boss, in the order of BOSSES: a stubborn scratched riff, a restless arpeggio, a golden anthem and a riff that always strikes twice. */
export const BOSS_TUNES = [
  { root: 40, bass: [0, 0, 12, 0, 1, 0, 12, 0, 0, 0, 12, 6, 0, 5, 1, 0], lead: [12, -1, 12, 13, -1, 12, -1, 18, 17, -1, 17, 13, -1, 12, -1, 7], chords: [[0, 3, 6], [0, 3, 6], [1, 5, 8], [-1, 3, 6]] },
  { root: 45, bass: [0, 0, 0, 12, 0, 0, 12, 0, 3, 3, 3, 15, 5, 5, 7, 10], lead: [0, 3, 7, 12, 15, 12, 7, 3, 2, 5, 10, 14, 17, 14, 10, 5], chords: [[0, 3, 7, 10], [-2, 2, 5, 9], [-4, 0, 3, 7], [-2, 2, 5, 10]] },
  { root: 41, bass: [0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 7, 10], lead: [12, -1, -1, 15, -1, -1, 19, -1, 24, -1, 22, -1, 19, -1, 15, -1], chords: [[0, 3, 7, 12], [-4, 0, 3, 8], [-2, 2, 5, 10], [-5, 2, 7, 11]] },
  { root: 38, bass: [0, 0, 0, 0, 0, 0, 12, 12, 0, 0, 0, 0, 1, 1, 13, 13], lead: [12, 12, -1, -1, -1, -1, 13, 13, -1, -1, 12, 12, -1, -1, 6, 6], chords: [[0, 7, 12], [0, 7, 12], [1, 8, 13], [-2, 5, 10]] },
] as const
/** How hard the house plays at each multiplier; the last one is the DROP. */
export const FORCE = [.46, .53, .61, .7, .8, .95] as const
/** 0-100 on the slider to a gain that sounds even. */
export const loudness = (percent: number) => Math.max(0, Math.min(1, percent / 100)) ** 1.6
/** From 60 % of the DROP on, the roll starts to climb: 0 is silence, 1 is ready. */
export const tension = (flow: number, drop: boolean) => drop ? 0 : Math.max(0, Math.min(1, (flow - 60) / 40))
export type AudioState = { layers: number; tema: number; drop: boolean; muffled: boolean; flow?: number; /** 0 none; from 1, its place in BOSSES. */ boss?: number }
export type NightAudio = ReturnType<typeof createNightAudio>

export function createNightAudio() {
  const Context = typeof window === 'undefined' ? undefined : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let ctx: AudioContext | null = null, master: GainNode, fx: GainNode, music: GainNode, pump: GainNode, left: AudioNode, right: AudioNode, gate: GainNode, musicVolume: GainNode, echo: GainNode, fxEcho: GainNode, filter: BiquadFilterNode, noise: AudioBuffer
  let timer = 0, step = 0, anchor = 0, muted = false, playing = false, backing = true, layers = 1, tema = 0, drop = false, muffled = false, flow = 0, boss = 0, readyStep = -1, volumes = { music: 1, effects: 1 }, STEP = .125
  type Hold = { source: AudioBufferSourceNode; gain: GainNode }
  let needle: { on: Hold; back: Hold } | null = null
  function open() {
    if (!Context) return false
    try {
      if (!ctx) {
        ctx = new Context(); const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.ratio.value = 6; limit.attack.value = .004; limit.release.value = .16
        // Whatever gets past the limiter bends instead of cracking.
        const lower = ctx.createGain(), bend = ctx.createWaveShaper(), curve = new Float32Array(1025); lower.gain.value = .5; for (let i = 0; i <= 1024; i++) curve[i] = Math.tanh((i / 512 - 1) * 2.3) * .97; bend.curve = curve; limit.connect(lower); lower.connect(bend); bend.connect(ctx.destination)
        master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(limit)
        filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900; filter.Q.value = .7
        fx = ctx.createGain(); fx.gain.value = volumes.effects; fx.connect(master)
        musicVolume = ctx.createGain(); musicVolume.gain.value = volumes.music; musicVolume.connect(master)
        gate = ctx.createGain(); gate.connect(musicVolume); filter.connect(gate)
        music = ctx.createGain(); music.gain.value = FORCE[0]; music.connect(filter)
        // Bass and chords breathe with the kick; the high parts live on the sides.
        pump = ctx.createGain(); pump.connect(music); left = side(-.7, pump); right = side(.7, pump)
        // Ping-pong echo for the leads and, apart, for the big moments.
        const pingPong = (out: AudioNode) => { const send = ctx!.createGain(), near = ctx!.createDelay(1), far = ctx!.createDelay(1), back = ctx!.createGain(); send.gain.value = .5; near.delayTime.value = far.delayTime.value = STEP * 3; back.gain.value = .36; send.connect(near); near.connect(side(-.8, out)); near.connect(far); far.connect(side(.8, out)); far.connect(back); back.connect(near); return send }
        echo = pingPong(musicVolume); fxEcho = pingPong(fx)
        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      }
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
      return true
    } catch { return false }
  }
  /** A place between the two speakers. Old browsers without a panner stay in the middle. */
  const side = (pan: number, out: AudioNode): AudioNode => { if (!ctx!.createStereoPanner) return out; const p = ctx!.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(out); return p }
  const env = (at: number, peak: number, length: number, to: AudioNode, attack = .003) => { const g = ctx!.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + length); g.connect(to); return g }
  const tone = (type: OscillatorType, from: number, to: number, at: number, length: number, peak: number, out: AudioNode) => { const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * .8); o.connect(env(at, peak, length, out)); o.start(at); o.stop(at + length + .02) }
  const hiss = (kind: BiquadFilterType, freq: number, at: number, length: number, peak: number, out: AudioNode, to = freq) => { const s = ctx!.createBufferSource(); s.buffer = noise; const f = ctx!.createBiquadFilter(); f.type = kind; f.Q.value = kind === 'bandpass' ? 1.4 : .7; f.frequency.setValueAtTime(freq, at); if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, at + length); s.connect(f); f.connect(env(at, peak, length, out)); s.start(at, Math.random() * .5); s.stop(at + length + .02) }
  function schedule(at: number, i: number) {
    const s = i % 16, bar = Math.floor(i / 16), tune = boss ? BOSS_TUNES[(boss - 1) % BOSS_TUNES.length] : null, root = tune ? tune.root : KEYS[tema % KEYS.length], level = drop ? 6 : Math.min(5, layers + (tune ? 1 : 0)), rise = tension(flow, drop)
    if (s % 4 === 0) {
      tone('sine', 170 + level * 8, 45, at, .24 + level * .02, .82 + level * .03, music); hiss('highpass', 2600, at, .016, .5, music)
      const dip = .75 - level * .08; pump.gain.setValueAtTime(dip, at); pump.gain.linearRampToValueAtTime(1, at + STEP * 2.6)
    }
    if (s % 4 === 2) hiss('highpass', 8500, at, .07, .5, s % 8 === 2 ? left : right)
    if (level > 1 && (s === 4 || s === 12)) { hiss('bandpass', 1500, at, .15, .85, left); hiss('bandpass', 1650, at + .011, .15, .85, right); tone('triangle', 220, 150, at, .08, .18, music) }
    if (level > 2 && s % 2) hiss('highpass', 11000, at, .035, .26, s % 4 === 1 ? right : left)
    if (level > 5 && s % 16 === 0) hiss('highpass', 6000, at, .9, .2, music)
    const b = (tune ? tune.bass : BASS[(bar + tema) % 2])[s]
    if (s % 4 !== 0 || level > 3) for (const o of level > 4 ? [-7, 7] : [0]) { const v = ctx!.createOscillator(), f = ctx!.createBiquadFilter(); v.type = 'sawtooth'; v.detune.value = o; v.frequency.value = NOTE(root - 12 + b + (!tune && bar % 4 === 3 ? -2 : 0)); f.type = 'lowpass'; f.Q.value = 7; f.frequency.setValueAtTime(420 + level * 260, at); f.frequency.exponentialRampToValueAtTime(130, at + .13); v.connect(f); f.connect(env(at, o ? .2 : .3, .15, pump)); v.start(at); v.stop(at + .18) }
    if (level > 1 && [3, 6, 11, 14].includes(s)) for (const n of (tune ? tune.chords : CHORDS)[bar % 4]) { const f = NOTE(root + 12 + n); tone('sawtooth', f * .996, f * .996, at, .16, .13, left); tone('sawtooth', f * 1.004, f * 1.004, at, .16, .13, right) }
    if (tune) { const n = tune.lead[s]; if (n >= 0) for (const out of [music, echo]) tone('square', NOTE(root + 12 + n), NOTE(root + 12 + n), at, .13, out === echo ? .08 : .1, out) }
    else if (level > 3) { const n = NOTE(root + 12 + ARP[s] + (bar % 4 === 2 ? -4 : 0)), out = s % 2 ? right : left; tone('square', n, n, at, .1, drop ? .17 : .12, out); if (level > 4) tone('square', n, n, at, .1, .04, echo) }
    // The climb to the DROP: the roll fills in with the meter and takes off for two bars once it is ready.
    if (rise >= 1 && readyStep < 0) readyStep = i
    if (rise < 1) readyStep = -1
    const since = readyStep < 0 ? -1 : i - readyStep
    if (since >= 0 && since < 32) { const k = since / 32; if (since === 0) hiss('bandpass', 500, at, STEP * 32, .34, music, 9000); hiss('bandpass', 1400 + 2200 * k, at, .07, .3 + .5 * k, s % 2 ? right : left); tone('triangle', 200 * 2 ** k, 180 * 2 ** k, at, .06, .24, music) }
    else if (since >= 32 && s % 4 === 2) { const n = NOTE(root + 36); tone('triangle', n, n, at, .12, .07, s % 8 === 2 ? left : right) }
    else if (rise > 0 && s >= 8 && (rise > .6 || s % 2 === 0)) hiss('bandpass', 1300 + 1200 * rise, at, .06, .2 + .35 * rise * (s - 7) / 8, s % 4 < 2 ? left : right)
  }
  const colour = () => { if (!ctx) return; const t = ctx.currentTime; filter.frequency.setTargetAtTime(muffled ? 380 : drop ? 16000 : 1100 * 2 ** (Math.min(5, layers + (boss ? 1 : 0)) - 1), t, .09); music.gain.setTargetAtTime(drop ? FORCE[5] : FORCE[Math.max(0, Math.min(4, layers - 1))], t, .12) }
  function tick() {
    if (!ctx || !playing || !backing || ctx.state !== 'running') return
    step = Math.max(step, Math.floor((ctx.currentTime - anchor) / STEP))
    for (let n = 0; n < 12 && anchor + step * STEP < ctx.currentTime + .13; n++, step++) schedule(Math.max(ctx.currentTime + .002, anchor + step * STEP), step)
  }
  const bus = () => fx
  const sfx = (draw: (at: number) => void) => { if (ctx && !muted && ctx.state === 'running') draw(ctx.currentTime + .004) }
  /** The record under the hand: one synthesised syllable, looped forwards and backwards. */
  function cueUp() {
    if (needle || !ctx) return
    const n = Math.floor(ctx.sampleRate * .62), on = ctx.createBuffer(1, n, ctx.sampleRate), back = ctx.createBuffer(1, n, ctx.sampleRate), a = on.getChannelData(0), b = back.getChannelData(0); let phase = 0
    for (let i = 0; i < n; i++) { const t = i / n, f = 150 + 190 * Math.sin(Math.PI * t) ** 2; phase += f / ctx.sampleRate; const voice = (phase % 1 * 2 - 1) * .5 + Math.sin(phase * 2 * Math.PI * (4 + 3 * t)) * .32, breath = (Math.random() * 2 - 1) * (t < .22 ? .8 : .12); a[i] = (voice * Math.min(1, t * 6) + breath) * Math.sin(Math.PI * t) ** .35 * .8; b[n - 1 - i] = a[i] }
    const hold = (buffer: AudioBuffer, pan: number): Hold => { const source = ctx!.createBufferSource(), gain = ctx!.createGain(), tone = ctx!.createBiquadFilter(); source.buffer = buffer; source.loop = true; gain.gain.value = 0; tone.type = 'bandpass'; tone.frequency.value = 1500; tone.Q.value = .5; source.connect(tone); tone.connect(gain); gain.connect(side(pan, fx)); source.start(); return { source, gain } }
    needle = { on: hold(on, .3), back: hold(back, -.3) }
  }
  return {
    unlock: open,
    /** Two sliders, 0-100. */
    volume(musicPercent: number, effectsPercent: number) { volumes = { music: loudness(musicPercent), effects: loudness(effectsPercent) }; if (!ctx) return; musicVolume.gain.setTargetAtTime(volumes.music, ctx.currentTime, .03); fx.gain.setTargetAtTime(volumes.effects, ctx.currentTime, .03) },
    /** Speed of the plate under the hand (radians per second, clockwise positive); 0 is silence. */
    needle(speed: number) { if (!ctx || ctx.state !== 'running') return; if (!needle) { if (!speed) return; cueUp() } const v = Math.abs(speed), t = ctx.currentTime; for (const [h, live] of [[needle!.on, speed > 0], [needle!.back, speed < 0]] as const) { h.gain.gain.setTargetAtTime(live && v > .3 ? Math.min(.62, .2 + v * .06) : 0, t, .008); if (live) h.source.playbackRate.setTargetAtTime(Math.max(.35, Math.min(3.2, v / 3)), t, .012) } },
    play(gameMs: number, withBacking: boolean, beatMs = 500) { backing = withBacking; STEP = beatMs / 4000; readyStep = -1; if (!open()) return; playing = true; anchor = ctx!.currentTime - gameMs / 1000 + .02; step = Math.ceil(gameMs / 1000 / STEP); window.clearInterval(timer); timer = window.setInterval(tick, 30) },
    /** Phones drop frames: follow the game clock instead of drifting away from it. */
    sync(gameMs: number) { if (ctx && playing && Math.abs(ctx.currentTime - anchor - gameMs / 1000) > .055) { anchor = ctx.currentTime - gameMs / 1000; step = Math.ceil(gameMs / 1000 / STEP) } },
    stop() { playing = false; window.clearInterval(timer) },
    mute(on: boolean) { muted = on; if (ctx) master.gain.setTargetAtTime(on ? 0 : .8, ctx.currentTime, .02) },
    state(next: AudioState) { flow = next.flow ?? 0; if (next.layers === layers && next.tema === tema && next.drop === drop && next.muffled === muffled && (next.boss ?? 0) === boss) return; layers = next.layers; tema = next.tema; drop = next.drop; muffled = next.muffled; boss = next.boss ?? 0; colour() },
    /** Steel, crack, body: pitch climbs with the combo. */
    cut(combo: number, look: { great: boolean; gold: boolean; heavy: boolean }, pan = 0) { sfx(t => {
      const fx = side(pan * .75, bus())
      const up = 2 ** ([0, 3, 5, 7, 10, 12, 15, 17][Math.min(7, Math.floor(combo / 3))] / 12)
      hiss('highpass', 5200, t, .05, .35, fx, 9000); hiss('bandpass', 2300 * up, t + .006, .07, .7, fx, 700); tone('sine', look.heavy ? 130 : 190, 50, t, look.heavy ? .22 : .1, .5, fx)
      const n = NOTE(69) * up; tone('triangle', n, n, t + .01, .1, .16, fx)
      if (look.great) { tone('triangle', n * 2, n * 2, t + .03, .12, .12, fxEcho); tone('square', n * 2, n * 2, t + .03, .16, .07, fx); tone('triangle', n * 3, n * 3, t + .05, .2, .08, fx) }
      if (look.gold) [84, 88, 91].forEach((m, i) => tone('triangle', NOTE(m), NOTE(m), t + .03 + i * .04, .2, .12, fx))
    }) },
    swing() { sfx(t => hiss('bandpass', 900, t, .11, .16, fx, 3200)) },
    multi(n: number) { sfx(t => { for (let i = 0; i < Math.min(6, n + 1); i++) tone('square', NOTE(69 + [0, 4, 7, 12, 16, 19][i]), NOTE(69 + [0, 4, 7, 12, 16, 19][i]), t + i * .035, .16, .1, fx) }) },
    /** The multiplier goes up: a stab that opens to both sides. */
    level(times: number) { sfx(t => { const n = NOTE(57 + times * 3); [[-.8, .994], [.8, 1.006]].forEach(([pan, tune]) => { const out = side(pan, fx); tone('sawtooth', n * tune, n * tune, t, .28, .12, out); tone('sawtooth', n * 1.5 * tune, n * 1.5 * tune, t + .06, .26, .1, out) }); hiss('highpass', 5000, t, .35, .16, fx, 11000) }) },
    miss(pan = 0) { sfx(t => { const fx = side(pan * .75, bus()); tone('sawtooth', 210, 60, t, .24, .2, fx); hiss('bandpass', 700, t, .18, .3, fx, 250) }) },
    acople(shield: boolean, pan = 0) { sfx(t => { const fx = side(pan * .75, bus()); if (shield) { tone('triangle', 900, 300, t, .3, .4, fx); return } tone('sine', 2650, 2900, t, .55, .3, fx); tone('square', 1325, 1420, t, .4, .1, fx); hiss('lowpass', 1500, t, .4, .9, fx) }) },
    clank() { sfx(t => { tone('square', 1700, 1500, t, .06, .13, fx); tone('triangle', 2500, 2300, t, .12, .15, fx) }) },
    ready() { sfx(t => [69, 76, 81, 88].forEach((n, i) => tone('sawtooth', NOTE(n), NOTE(n), t + i * .06, .18, .12, fx))) },
    /** A tenth of a second of nothing, and then everything. */
    drop() { if (ctx) { const g = gate.gain, now = ctx.currentTime; g.cancelScheduledValues(now); g.setTargetAtTime(0, now, .008); g.setValueAtTime(1, now + .12) }
      sfx(now => { hiss('bandpass', 900, now, .11, .3, fx, 7000); const t = now + .115; for (const pan of [-.9, .9]) hiss('highpass', 3500, t, 1.4, .3, side(pan, fx)); [69, 76].forEach(n => tone('sawtooth', NOTE(n), NOTE(n), t, .3, .08, fxEcho)); hiss('lowpass', 9000, t, .9, .7, fx, 200); tone('sine', 220, 30, t, .9, .8, fx); [57, 64, 69, 76].forEach(n => tone('sawtooth', NOTE(n), NOTE(n), t, .5, .11, fx)) }) },
    drink() { sfx(t => { for (let i = 0; i < 4; i++) tone('sine', 2100 + i * 330, 2000 + i * 300, t + i * .05, .16, .14, fx); tone('sine', 500, 160, t + .1, .5, .2, fx) }) },
    tema() { sfx(t => { hiss('bandpass', 500, t, .7, .35, fx, 6000); tone('sawtooth', 110, 220, t, .7, .1, fx) }) },
    clear() { sfx(t => [57, 60, 64, 69, 72, 76, 81].forEach((n, i) => tone('square', NOTE(n), NOTE(n), t + i * .06, .3, .1, fx))) },
    boss() { sfx(t => { for (let i = 0; i < 3; i++) { tone('sawtooth', 98, 92, t + i * .32, .26, .4, fx); tone('square', 49, 46, t + i * .32, .28, .35, fx) } }) },
    bossHit() { sfx(t => { hiss('bandpass', 1300, t, .3, .95, fx, 300); tone('sawtooth', 330, 60, t, .3, .4, fx); tone('sine', 120, 38, t, .35, .8, fx) }) },
    bossDown() { sfx(t => { hiss('lowpass', 7000, t, 1.3, .9, fx, 150); for (let i = 0; i < 9; i++) tone('square', NOTE(60 + i * 3), NOTE(60 + i * 3), t + .1 + i * .06, .22, .1, fx); tone('sine', 160, 28, t, 1.1, .95, fx) }) },
    pick() { sfx(t => [72, 79, 84].forEach((n, i) => tone('triangle', NOTE(n), NOTE(n), t + i * .05, .16, .24, fx))) },
    over() { sfx(t => { tone('sawtooth', 440, 40, t, 1.3, .3, fx); hiss('bandpass', 1200, t, 1, .25, fx, 150) }) },
    dispose() { playing = false; window.clearInterval(timer); const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
}
