import type { DefenseType, DropDifficulty, DropEvent } from './engine'

/**
 * DROP DEFENSE · sound, all synthesised (no samples, no licensed music). Three tunes of our own at the
 * tempo of the picture, one per venue, that dress up as the night goes on; the defenses play on their
 * beat, each with its own instrument. Mixed for a phone: what matters lives above 300 Hz.
 */
export const BPM = 124
const S16 = 60 / BPM / 4, LOUD = .62
const MUSIC = 'danz-drop-music-v1', EFFECTS = 'danz-drop-effects-v1'
const readLevel = (key: string, usual: number) => { try { const v = Number(localStorage.getItem(key) ?? usual); return v >= 0 && v <= 1 ? v : usual } catch { return usual } }
const keep = (key: string, v: number) => { try { localStorage.setItem(key, String(v)) } catch { /* It still sounds like that until the game closes. */ } }
export const readMusic = () => readLevel(MUSIC, .8), readEffects = () => readLevel(EFFECTS, .8)

/** Steps of sixteen: 0 rests, the rest are MIDI notes. `chords` last two bars each. */
type Song = { chords: number[][]; bass: number[]; /** Steps where the chord is hit. */ stabs: number[]; lead: number[]; answer: number[]; scale: number[]; shaker: boolean; acid: boolean }
const SONGS: Record<DropDifficulty, Song> = {
  // La Terraza: warm house for the last light. A minor, open chords and a walking bass.
  tranquila: { chords: [[57, 64, 67, 72], [53, 60, 64, 69], [50, 60, 65, 69], [52, 59, 62, 67]], bass: [0, 0, 1, 0, 0, 1, 0, 8, 0, 0, 1, 0, 1, 0, 0, 5], stabs: [3, 6, 11, 14], lead: [76, 0, 0, 79, 0, 0, 76, 0, 74, 0, 72, 0, 0, 0, 74, 0], answer: [72, 0, 0, 74, 0, 0, 69, 0, 0, 0, 67, 0, 69, 0, 0, 0], scale: [0, 3, 5, 7, 10], shaker: true, acid: false },
  // El Club: Saturday. E minor, the bass on the off-beat and a hook that comes back.
  normal: { chords: [[52, 64, 67, 71], [52, 64, 67, 71], [48, 64, 67, 72], [50, 62, 66, 69]], bass: [0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 8, 1, 0], stabs: [2, 5, 10], lead: [0, 0, 83, 0, 0, 79, 0, 0, 76, 0, 0, 79, 0, 0, 78, 0], answer: [0, 0, 83, 0, 0, 86, 0, 0, 83, 0, 79, 0, 0, 78, 0, 0], scale: [0, 3, 5, 7, 10], shaker: false, acid: false },
  // La Azotea: disco for the last sun. F major, a bass that jumps octaves and strings that answer.
  azotea: { chords: [[53, 60, 65, 69], [50, 62, 65, 69], [55, 62, 65, 70], [48, 60, 64, 70]], bass: [1, 0, 8, 0, 1, 0, 8, 0, 1, 0, 8, 1, 0, 1, 8, 0], stabs: [2, 6, 10, 14], lead: [77, 0, 0, 0, 81, 0, 79, 0, 77, 0, 0, 74, 0, 0, 72, 0], answer: [70, 0, 72, 0, 74, 0, 77, 0, 0, 0, 76, 0, 72, 0, 0, 0], scale: [0, 2, 4, 7, 9], shaker: true, acid: false },
  // La Nave: warehouse techno. D with a flat second, one chord like a siren far away and an acid line.
  lleno: { chords: [[50, 62, 65, 69], [50, 62, 65, 69], [51, 63, 67, 70], [50, 62, 65, 69]], bass: [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 8], stabs: [6], lead: [74, 0, 74, 86, 0, 75, 74, 0, 74, 77, 0, 74, 86, 0, 75, 72], answer: [74, 0, 81, 74, 0, 75, 74, 0, 86, 74, 0, 77, 75, 0, 74, 72], scale: [0, 1, 5, 7, 8], shaker: false, acid: true },
  // El Parking: garage with the bass dragging behind. C minor, chopped chords and few notes.
  parking: { chords: [[48, 63, 67, 70], [48, 63, 67, 70], [44, 60, 63, 67], [46, 62, 65, 68]], bass: [1, 0, 0, 1, 0, 0, 0, 5, 0, 0, 1, 0, 0, 8, 0, 0], stabs: [3, 8, 13], lead: [75, 0, 0, 74, 0, 0, 72, 0, 0, 0, 70, 0, 0, 67, 0, 0], answer: [75, 0, 0, 79, 0, 0, 77, 0, 0, 75, 0, 0, 74, 0, 70, 0], scale: [0, 3, 5, 7, 10], shaker: false, acid: false },
}
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
/** How dressed the tune is, from 1 to 5. Between waves the kick leaves and the room breathes. */
export const dress = (wave: number, boss: boolean) => boss ? 5 : wave >= 9 ? 5 : wave >= 6 ? 4 : wave >= 3 ? 3 : 2
export type Mood = { night: DropDifficulty; /** The crowd is in. */ on: boolean; wave: number; boss: boolean; /** Little aforo left. */ tense: boolean }
export type DropAudio = ReturnType<typeof createDropAudio>

export function createDropAudio(make: () => BaseAudioContext | null = () => { const C = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; return C ? new C() : null }) {
  let ctx: BaseAudioContext | null = null, out: GainNode, band: GainNode, fx: GainNode, duck: GainNode, crush: WaveShaperNode, low: BiquadFilterNode, acid: BiquadFilterNode, hiss: AudioBuffer
  let timer = 0, sleep = 0, next = 0, n = 0, quiet = true, muted = false, music = readMusic(), effects = readEffects(), stage = 1, ended: '' | 'won' | 'lost' = '', combo = 0, lastKill = 0
  let mood: Mood = { night: 'normal', on: false, wave: 0, boss: false, tense: false }
  const wait: Record<string, number> = {}, sides: AudioNode[] = []

  const open = () => {
    try {
      if (!ctx) {
        ctx = make(); if (!ctx) return false
        const c = ctx, gain = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g }
        const wall = c.createDynamicsCompressor(); wall.threshold.value = -16; wall.knee.value = 6; wall.ratio.value = 6; wall.attack.value = .002; wall.release.value = .14; const round = c.createWaveShaper(); round.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.6) * .93); wall.connect(round); round.connect(c.destination)
        const shelf = c.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 160; shelf.gain.value = -5; shelf.connect(gain(1.7, wall))
        out = gain(muted ? 0 : 1, shelf); band = gain(music * LOUD, out); fx = gain(effects, out); duck = gain(1, band)
        // The kick is saturated: a phone cannot play its bottom, but it can play what the saturation adds.
        crush = c.createWaveShaper(); crush.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 3)); crush.connect(band)
        const over = c.createBiquadFilter(); over.type = 'highpass'; over.frequency.value = 300; crush.connect(over); over.connect(gain(1.5, band))
        low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 700; low.Q.value = 5; low.connect(duck)
        acid = c.createBiquadFilter(); acid.type = 'lowpass'; acid.frequency.value = 1200; acid.Q.value = 11; acid.connect(duck)
        if (typeof c.createStereoPanner === 'function') for (const [i, v] of [-.5, .5].entries()) { const p = c.createStereoPanner(); p.pan.value = v; p.connect(fx); sides[i] = p }
        hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      wake(); return true
    } catch { return false }
  }
  /** Safari also has 'interrupted', after a call or an alarm. */
  const wake = () => { window.clearTimeout(sleep); if (ctx && 'resume' in ctx && ctx.state !== 'running' && ctx.state !== 'closed') void (ctx as AudioContext).resume().catch(() => {}) }
  const env = (t: number, v: number, len: number, to: AudioNode) => { const g = ctx!.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(to); return g }
  const tone = (type: OscillatorType, a: number, b: number, t: number, len: number, v: number, to: AudioNode = fx) => { const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); if (a !== b) o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + len * .85); o.connect(env(t, v, len, to)); o.start(t); o.stop(t + len + .03) }
  const noise = (kind: BiquadFilterType, f: number, t: number, len: number, v: number, to: AudioNode = fx, end = f) => { const s = ctx!.createBufferSource(), q = ctx!.createBiquadFilter(); s.buffer = hiss; q.type = kind; q.frequency.setValueAtTime(f, t); if (end !== f) q.frequency.exponentialRampToValueAtTime(end, t + len); s.connect(q); q.connect(env(t, v, len, to)); s.start(t, Math.random() * .3); s.stop(t + len + .03) }
  /** Something climbing for a whole bar: a new layer or a wave is coming. */
  const riser = (t: number, len: number, v: number) => { const s = ctx!.createBufferSource(), q = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = hiss; s.loop = true; q.type = 'bandpass'; q.Q.value = 1.4; q.frequency.setValueAtTime(500, t); q.frequency.exponentialRampToValueAtTime(6000, t + len); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(v, t + len * .95); g.gain.linearRampToValueAtTime(0, t + len); s.connect(q); q.connect(g); g.connect(band); s.start(t); s.stop(t + len + .02) }

  const chordAt = (i: number) => { const song = SONGS[mood.night]; return song.chords[Math.floor(i / 32) % 4] }
  const play = (t: number, i: number) => {
    if (ended === 'lost') return
    const song = SONGS[mood.night], s = i % 16, bar = Math.floor(i / 16), chord = chordAt(i), up = mood.boss ? 1 : 0, wanted = ended === 'won' ? 3 : mood.on ? dress(mood.wave, mood.boss) : 1
    // It undresses at once and dresses bar by bar, so a new layer always lands on a one.
    if (wanted < stage && wanted === 1) stage = 1; else if (s === 0) stage = wanted > stage ? stage + (stage === 1 ? wanted - 1 : 1) : wanted
    const kick = stage > 1, last = bar % 8 === 7
    if (last && s === 8 && stage > 2) riser(t, S16 * 8, .1)
    if (kick && s % 4 === 0 && !(last && s === 12)) {
      const o = ctx!.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.setTargetAtTime(50, t, .024); o.connect(env(t, .62, .2, crush)); o.start(t); o.stop(t + .24)
      tone('triangle', 1000, 320, t, .045, .4, band); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(.35, t); duck.gain.linearRampToValueAtTime(1, t + S16 * 2.4)
    }
    if (s % 4 === 2) noise('highpass', 7200, t, kick ? .1 : .05, kick ? .3 : .12, duck)
    if (kick && stage > 2 && (s === 4 || s === 12)) { noise('bandpass', 1700, t, .15, .75, duck); noise('bandpass', 2300, t + .011, .1, .4, duck) }
    if (stage > 3 && s % 2) noise('highpass', 9500, t, .035, .2, duck)
    if (song.shaker) { noise('bandpass', 5200, t, .04, s % 4 === 0 ? .12 : .07, duck); if ([3, 6, 10, 13].includes(s) && stage > 1) tone('sine', s > 8 ? 420 : 320, s > 8 ? 380 : 290, t, .1, .24, duck) }
    const b = song.bass[s]
    if (b && (kick || s % 8 === 2)) { const f = hz(chord[0] - (chord[0] > 52 ? 24 : 12) + (b === 8 ? 12 : b === 5 ? 7 : 0) + up); low.frequency.setTargetAtTime(500 + stage * 190, t, .08); tone('sawtooth', f, f, t, .14, .5, low); tone('square', f * 2, f * 2, t, .1, .12, duck) }
    // The chord: long and soft while building, short and in its place while they come in.
    if (!kick) { if (s === 0 && bar % 2 === 0) for (const c of chord.slice(1)) tone('triangle', hz(c + up), hz(c + up), t, S16 * 26, .13, duck) }
    else if (song.stabs.includes(s)) for (const c of chord.slice(1)) { tone('sawtooth', hz(c + up), hz(c + up), t, .13, stage > 2 ? .085 : .06, duck); tone('triangle', hz(c + 12 + up), hz(c + 12 + up), t, .16, .07, duck) }
    const line = bar % 4 === 3 ? song.answer : song.lead, l = line[s]
    if (l && (stage > 2 && (stage > 3 || bar % 4 > 1) || !kick && bar % 4 === 2 && s < 8)) {
      if (song.acid) { acid.frequency.setTargetAtTime(700 + stage * 260 + Math.sin(i / 37) * 500, t, .03); tone('sawtooth', hz(l - 12 + up), hz(l - 12 + up), t, .11, .26, acid) }
      else { tone('square', hz(l + up), hz(l + up), t, .12, .11, duck); tone('triangle', hz(l + up), hz(l + up), t + S16 * 3, .1, .06, duck) }
    }
    if (mood.boss) { if (s === 0) tone('sawtooth', hz(38 + up), hz(38 + up), t, .4, .24, duck); /* His walkie, somewhere in the crowd. */ if (bar % 4 === 1 && s === 6) for (const d of [0, .09, .2]) noise('bandpass', 1900, t + d, .06, .4, fx) }
    if (mood.tense && mood.on && (s === 0 || s === 3)) tone('square', hz(81), hz(81), t, .06, .1, band)
  }
  const tick = () => {
    if (!ctx || quiet || ctx.state !== 'running') return
    const late = ctx.currentTime - next; if (late > 0) { const lost = Math.ceil(late / S16); n += lost; next += lost * S16 }
    while (next < ctx.currentTime + .22) { if (!muted && music > 0) play(next, n); n++; next += S16 }
  }
  const now = () => ctx!.currentTime + .004
  const ready = () => ctx !== null && !muted && effects > 0 && !quiet
  /** The next half step of the song, a sixteenth of a second at most: the defenses play in time. */
  const inTime = (t: number) => { if (!timer) return t; let at = next - Math.floor((next - t) / (S16 / 2)) * (S16 / 2); if (at < t) at += S16 / 2; return at }
  const aside = (t: number, len: number) => { band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(music * LOUD * .35, t, .01); band.gain.setTargetAtTime(music * LOUD, t + len, .12) }
  const inKey = (step: number) => { const { scale } = SONGS[mood.night]; return hz(chordAt(n)[0] % 12 + 72 + scale[step % 5] + Math.floor(step / 5) * 12 + (mood.boss ? 1 : 0)) }

  return {
    /** Call it from a tap: phones only let sound start there. */
    start() { if (!open()) return; quiet = false; ended = ''; if (!timer) { n = 0; stage = 1; next = ctx!.currentTime + .06; timer = window.setInterval(tick, 40) } },
    /** Paused, the sound card sleeps too. */
    hush(after = 700) { quiet = true; const c = ctx; window.clearTimeout(sleep); if (c && 'suspend' in c) sleep = window.setTimeout(() => { if (quiet && c.state === 'running') void (c as AudioContext).suspend().catch(() => {}) }, after) },
    stop() { this.hush(); window.clearInterval(timer); timer = 0 },
    close() { window.clearInterval(timer); window.clearTimeout(sleep); timer = 0; const c = ctx; ctx = null; if (c && 'close' in c) void (c as AudioContext).close().catch(() => {}) },
    mute(v: boolean) { muted = v; if (ctx) out.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, .02) },
    /** A taste of what a slider does, also in the middle of a pause. */
    sample(what: 'music' | 'effects') {
      if (!open() || muted) return
      const silent = quiet, t = ctx!.currentTime + .05; quiet = false
      if (what === 'effects') this.touch('upgrade'); else { const was = stage; stage = 4; for (let i = 0; i < 8; i++) play(t + i * S16, 65 + i); stage = was }
      if (silent) this.hush(1200)
    },
    levels: () => ({ music, effects }),
    setMusic(v: number) { music = v; keep(MUSIC, v); if (ctx) { band.gain.cancelScheduledValues(ctx.currentTime); band.gain.setTargetAtTime(v * LOUD, ctx.currentTime, .03) } },
    setEffects(v: number) { effects = v; keep(EFFECTS, v); if (ctx) fx.gain.setTargetAtTime(v, ctx.currentTime, .03) },
    mood(next: Mood) { mood = next },
    /** Beats heard so far, so the floor and the crowd move with the ear. */
    beats: () => ctx && timer && !quiet && !muted && music > 0 && ctx.state === 'running' ? Math.max(0, n / 4 - (next - ctx.currentTime) / (S16 * 4)) : undefined,
    /** A defense fires. `side` goes from −1 to 1, where it stands in the picture. */
    shot(type: DefenseType, level: number, side: number) {
      if (!ready()) return
      const t = inTime(now()); if (t < (wait[type] ?? 0)) return
      const to = side < -.3 && sides[0] || side > .3 && sides[1] || fx, big = level / 4, root = hz(chordAt(n)[0] % 12 + 48)
      wait[type] = t + (type === 'luz' ? S16 : type === 'barrera' ? S16 * 2 : S16 * .9)
      if (type === 'altavoz') { tone('square', root * 3, root, t, .09, .13 + big * .05, to); noise('bandpass', 1500, t, .025, .3, to) }
      else if (type === 'luz') { tone('sine', 260 - big * 60, 70, t, .2, .42, to); tone('triangle', 720, 300, t, .05, .32, to); noise('bandpass', 900, t, .06, .3, to) }
      else if (type === 'laser') { tone('sawtooth', 2600, 520, t, .12, .1 + big * .03, to); tone('sine', 3400, 900, t, .08, .06, to) }
      else if (type === 'barrera') for (const [i, k] of [2, 3, 4].entries()) tone('sawtooth', root * k, root * k * .99, t + i * .012, .12, .06, to)
      else { tone('sine', 1760, 1760, t, .07, .12, to); tone('sine', 2637, 2637, t + .06, .16, .11, to) }
    },
    /** What the player's own finger does. */
    touch(what: 'build' | 'upgrade' | 'star' | 'sell' | 'plan' | 'no') {
      if (!ready()) return
      const t = now()
      if (what === 'plan') tone('triangle', inKey(2), inKey(2), t, .06, .16)
      else if (what === 'no') { tone('square', 196, 185, t, .09, .14); tone('square', 175, 165, t + .1, .12, .14) }
      else if (what === 'sell') for (const i of [4, 2, 0]) tone('sine', inKey(i) * 2, inKey(i) * 2, t + (4 - i) * .04, .12, .14)
      else { tone('sine', 170, 60, t, .16, .5); noise('bandpass', 1300, t, .05, .5); const run = what === 'build' ? [0, 2] : what === 'upgrade' ? [0, 2, 4] : [0, 2, 4, 5, 7, 9]; for (const [i, k] of run.entries()) tone('square', inKey(k), inKey(k), t + .05 + i * .07, .13, .12) }
    },
    event(e: DropEvent) {
      if (e.kind === 'won' || e.kind === 'lost') ended = e.kind
      if (!ready()) return
      const t = now()
      if (e.kind === 'kill') {
        // Knock-downs in a row climb the scale; a stampede is a run, not a buzz.
        const at = inTime(t); if (at < (wait.kill ?? 0)) return; wait.kill = at + S16 * .9; combo = at - lastKill < .5 ? Math.min(12, combo + 1) : 0; lastKill = at
        if (e.type === 'segurata' || e.type === 'vecino' || e.type === 'promotor') { aside(t, .8); noise('lowpass', 1800, t, .8, .8, fx, 200); tone('sawtooth', 220, 40, t, .8, .4); for (let i = 0; i < 8; i++) tone('square', inKey(i), inKey(i), t + .1 + i * .06, .2, .13); return }
        tone('triangle', inKey(combo), inKey(combo), at, .11, .2); noise('highpass', 5000, at, .02, .12)
      }
      else if (e.kind === 'leak') { combo = 0; if (t < (wait.leak ?? 0)) return; wait.leak = t + .2; aside(t, .25); for (const [i, f] of [622, 466].entries()) { tone('square', f, f * .97, t + i * .12, .13, .24); tone('sawtooth', f / 2, f / 2.1, t + i * .12, .14, .18) } }
      else if (e.kind === 'boss') { aside(t, 1.1); for (const d of [0, .1, .28]) noise('bandpass', 1900, t + d, .07, .9); for (const [i, f] of [73, 73, 78, 73].entries()) { tone('sawtooth', f * 2, f * 2, t + .4 + i * .18, .2, .3); tone('square', f * 4, f * 4, t + .4 + i * .18, .16, .12) } }
      else if (e.kind === 'act') { aside(t, .5); if (e.type === 'vecino') for (const d of [0, .07, .14, .3, .37, .44]) tone('square', 1480, 1480, t + d, .05, .16); else for (const [i, k] of [4, 5, 7].entries()) tone('sawtooth', inKey(k) / 2, inKey(k) / 2, t + i * .1, .1, .2) }
      else if (e.kind === 'wave') { noise('highpass', 3000, t, .7, .35, fx, 900); tone('sine', 150, 45, t, .4, .5); for (const d of [0, .12, .24]) tone('sawtooth', inKey(4) / 2, inKey(4) / 2, t + d, .1, .15) }
      else if (e.kind === 'clear') for (const [i, k] of [0, 2, 4, 5].entries()) tone('triangle', inKey(k), inKey(k), t + i * .08, .22, .26)
      else if (e.kind === 'mike') {
        // The needle dragged across the record, and his horn.
        aside(t, 1.1); noise('bandpass', 500, t, .13, 1.2, fx, 3200); noise('bandpass', 3000, t + .14, .16, 1.2, fx, 400); tone('sawtooth', 300, 1400, t, .12, .14); tone('sine', 120, 38, t + .3, .6, .6)
        for (const d of [.32, .5, .58, .66]) for (const f of [466, 587, 698]) tone('sawtooth', f, f * .985, t + d, d === .66 ? .5 : .12, .11)
      }
      else if (e.kind === 'won') for (const [i, k] of [0, 2, 4, 5, 4, 5, 7, 9].entries()) { tone('square', inKey(k), inKey(k), t + i * .11, i === 7 ? .7 : .16, .15); tone('triangle', inKey(k) / 2, inKey(k) / 2, t + i * .11, .2, .2) }
      else if (e.kind === 'lost') { tone('sawtooth', 330, 40, t, 1.3, .3); tone('square', 660, 70, t, 1.1, .1); noise('lowpass', 2400, t, 1.2, .4, fx, 120) }
    },
    /** Only for measuring in tests: one step of the tune at a given moment. */
    step: (t: number, i: number) => { if (open()) play(t, i) },
  }
}
