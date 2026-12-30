import { delightMuted } from '../../feel/sounds'
import type { EnemyKind, Fx, Game } from './engine'
import type { LevelId } from './level'

/** OPERACIÓN BAFLE · sound, all synthesised: a marching techno riff that gets fuller while the hero keeps the street dancing. */
export const BPM = 138
const LOUD = .4, S16 = 60 / BPM / 4, hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
const BASS = [40, 0, 40, 40, 0, 40, 43, 0, 40, 0, 40, 40, 0, 45, 43, 38], LEAD = [64, 0, 67, 0, 71, 0, 69, 67, 0, 64, 0, 67, 74, 71, 69, 67], ROOT = [0, 0, 3, -2]
/** Missions 3 and 4: the car park drags its feet over a flat second; the roof is the first tune in a major key, a fourth up. */
const BASS3 = [38, 0, 0, 38, 0, 38, 0, 39, 38, 0, 0, 38, 0, 45, 44, 39], LEAD3 = [62, 0, 63, 0, 0, 69, 0, 68, 0, 62, 0, 63, 0, 0, 57, 58], ROOT3 = [0, 0, 1, -2]
const BASS4 = [45, 0, 45, 57, 45, 0, 45, 57, 45, 0, 45, 57, 45, 52, 49, 47], LEAD4 = [73, 76, 0, 81, 0, 80, 76, 0, 78, 0, 76, 73, 0, 76, 71, 69], ROOT4 = [0, 5, -3, 7]
/** Mission 2: lower, straighter, with the clatter of the rails and the door chime as its tune. */
const BASS2 = [33, 33, 0, 33, 0, 33, 33, 0, 36, 0, 33, 33, 0, 31, 0, 32], LEAD2 = [69, 0, 0, 65, 0, 0, 72, 0, 0, 69, 0, 0, 76, 0, 74, 72], ROOT2 = [0, 5, 3, -2]
const SONGS: Record<LevelId, { bass: number[]; lead: number[]; root: number[] }> = { calle: { bass: BASS, lead: LEAD, root: ROOT }, metro: { bass: BASS2, lead: LEAD2, root: ROOT2 }, garaje: { bass: BASS3, lead: LEAD3, root: ROOT3 }, azotea: { bass: BASS4, lead: LEAD4, root: ROOT4 } }
/** Between 900 and 2,400 Hz: where the ear is sharpest and a phone plays best, and above the shots. */
const WARN: Record<EnemyKind, number> = { escoba: 1175, vecino: 1320, senora: 1480, presidente: 932, dron: 1760, megafono: 1245, revisor: 1397, tardon: 1108, obrero: 880, paloma: 1865, portero: 988, robot: 2093, abogada: 1568, socorrista: 1661, yogui: 1047, paraguas: 1244 }
export type BafleAudio = ReturnType<typeof createAudio>
export function createAudio(on: boolean) {
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let place: LevelId = 'calle', ctx: AudioContext | null = null, out: GainNode, band: GainNode, hiss: AudioBuffer, timer = 0, next = 0, n = 0, music = on, heat = 0, boss = false, quiet = false, gap = 0, heavy = 0, sleep = 0, stage = 4, asked = 4, low8 = false, ended: '' | 'win' | 'dead' = '', cue: GainNode, crush: WaveShaperNode, fist: WaveShaperNode, duck: GainNode, low: BiquadFilterNode, mid: BiquadFilterNode
  const sides: AudioNode[] = []
  const wait = { shot: 0, spark: 0, boom: 0 }, warned: Partial<Record<EnemyKind, number>> = {}
  const open = () => {
    if (!Context || delightMuted()) return false
    try {
      if (!ctx) {
        ctx = new Context(); const limit = ctx.createDynamicsCompressor(), wall = ctx.createDynamicsCompressor(); limit.threshold.value = -16; limit.ratio.value = 7; limit.connect(wall)
        // A wall at the end: many things at once get closer together, they do not break up.
        wall.threshold.value = -5; wall.knee.value = 0; wall.ratio.value = 20; wall.attack.value = .002; wall.release.value = .12; const last = ctx.createGain(); last.gain.value = .86; wall.connect(last); last.connect(ctx.destination)
        // The bottom is held back before the limiter: down there it is not heard on a phone and it was squeezing all the rest.
        const shelf = ctx.createBiquadFilter(); shelf.type = 'lowshelf'; shelf.frequency.value = 170; shelf.gain.value = -7; shelf.connect(limit); out = ctx.createGain(); out.gain.value = 1; out.connect(shelf); band = ctx.createGain(); band.gain.value = music ? LOUD : 0; band.connect(out)
        // Shots and sparks go through `cue`, which steps aside for a warning. The kick and the DROP are saturated: their harmonics are what a phone can play.
        cue = ctx.createGain(); cue.connect(out); crush = ctx.createWaveShaper(); crush.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.6) / Math.tanh(2.6)); crush.connect(band)
        // The DROP is heard with the music off too.
        fist = ctx.createWaveShaper(); fist.curve = Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 6)); const punch = ctx.createGain(); punch.gain.value = .7; fist.connect(punch); punch.connect(out)
        // What the saturation adds over 300 Hz, louder: a small speaker plays that and the ear fills in the rest.
        for (const [from, to, v] of [[crush, band, 1.8], [fist, out, 1.5]] as const) { const q = ctx.createBiquadFilter(), k = ctx.createGain(); q.type = 'highpass'; q.frequency.value = 300; k.gain.value = v; from.connect(q); q.connect(k); k.connect(to) }
        if (ctx.createStereoPanner) for (const [i, v] of [-.55, .55].entries()) { const p = ctx.createStereoPanner(); p.pan.value = v; p.connect(out); sides[i] = p }
        // Everything but the kick goes through `duck`: it ducks on every beat, and the bass opens with the heat.
        duck = ctx.createGain(); duck.connect(band); low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 900; low.Q.value = 4; low.connect(duck)
        // The bass again, an octave up and without its bottom: the only bass a phone can play.
        mid = ctx.createBiquadFilter(); mid.type = 'highpass'; mid.frequency.value = 350; mid.connect(duck)
        hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      window.clearTimeout(sleep); if (ctx.state !== 'running' && ctx.state !== 'closed') void ctx.resume().catch(() => {})
      return true
    } catch { return false }
  }
  const env = (t: number, v: number, len: number, to: AudioNode) => { const g = ctx!.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len); g.connect(to); return g }
  /** Holds before it lets go, so that there is a note to hear and not only its edge. */
  const held = (t: number, v: number, hold: number, off: number, to: AudioNode) => { const g = ctx!.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .003); g.gain.setValueAtTime(v, t + hold); g.gain.setTargetAtTime(0, t + hold, off / 3); g.connect(to); return g }
  const note = (type: OscillatorType, f: number, t: number, hold: number, off: number, v: number, to: AudioNode) => { const o = ctx!.createOscillator(); o.type = type; o.frequency.value = f; o.connect(held(t, v, hold, off, to)); o.start(t); o.stop(t + hold + off * 2) }
  const thump = (t: number, from: number, to: number, bend: number, hold: number, off: number, v: number, into: AudioNode = crush) => { const o = ctx!.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.setTargetAtTime(to, t, bend); o.connect(held(t, v, hold, off, into)); o.start(t); o.stop(t + hold + off * 2) }
  /** The stick on the skin: fifteen thousandths of a second in the range of a small speaker. */
  const knock = (t: number, v: number, to: AudioNode) => { const o = ctx!.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(950, t); o.frequency.exponentialRampToValueAtTime(330, t + .03); o.connect(env(t, v, .05, to)); o.start(t); o.stop(t + .08) }
  /** The next beat that is far enough to be felt as an answer, for what has to fall on it. */
  const beatAfter = (t: number, room: number) => { const s16 = (4 - n % 4) % 4; let at = next + s16 * S16; while (at - S16 * 4 > t + room) at -= S16 * 4; while (at < t + room) at += S16 * 4; return at }
  const tone = (type: OscillatorType, a: number, b: number, t: number, len: number, v: number, to: AudioNode = out) => { const o = ctx!.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); if (a !== b) o.frequency.exponentialRampToValueAtTime(Math.max(20, b), t + len * .85); o.connect(env(t, v, len, to)); o.start(t); o.stop(t + len + .03) }
  const noise = (kind: BiquadFilterType, f: number, t: number, len: number, v: number, to: AudioNode = out) => { const s = ctx!.createBufferSource(), q = ctx!.createBiquadFilter(); s.buffer = hiss; q.type = kind; q.frequency.value = f; s.connect(q); q.connect(env(t, v, len, to)); s.start(t, Math.random() * .5); s.stop(t + len + .03) }
  const play = (t: number, i: number) => {
    const song = SONGS[place], s = i % 16, bar = Math.floor(i / 16), up = song.root[Math.floor(bar / 2) % 4] + (boss ? 1 : 0)
    if (ended) return coda(t, s, up, bar)
    // The song is dressed little by little as the mission advances, and only every four bars: one is a riser before each new layer.
    if (s === 0 && bar % 4 === 0) stage = asked
    const full = boss || t < heavy, coming = s === 0 && bar % 4 === 3 && asked > stage
    if (coming) noise('bandpass', 2600, t, 1.6, .14, duck)
    // One bar in sixteen the kick goes away and the noise climbs: what comes back sounds bigger.
    const rest = !boss && bar % 16 === 15; if (t < gap) return
    if (rest && s === 0) noise('bandpass', 2600, t, 1.6, .16, duck)
    if (s % 4 === 0 && !(rest && s > 3)) { thump(t, 180, 50, .025, .045, .08, .5); knock(t, .55, band); noise('highpass', 3000, t, .014, .5, band); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(.35, t); duck.gain.linearRampToValueAtTime(1, t + .2); low.frequency.setTargetAtTime(900 + (boss ? 6 : heat) * 220, t, .1) }
    if (t < heavy && s % 4 === 2) noise('highpass', 6500, t, .16, .3, duck)
    if ((s === 4 || s === 12) && (stage > 1 || full)) { noise('bandpass', 1800, t, .17, 1.1, duck); tone('triangle', 220, 150, t, .08, .25, duck) }
    if (s % 2 && (stage > 2 || full)) noise('highpass', 9000, t, .05, .3, duck); if (s % 4 === 2) noise('highpass', 7500, t, .11, .45, duck)
    if (place === 'metro' && (s === 6 || s === 7)) noise('bandpass', s === 6 ? 900 : 700, t, .05, .3, duck)
    // Every place adds one thing of its own: a drop in the car park, a clave on the roof.
    if (place === 'garaje' && s === 10 && bar % 2) tone('sine', 1700, 900, t, .12, .12, duck); if (place === 'azotea' && [0, 3, 6, 10, 12].includes(s)) tone('triangle', 1900, 1850, t, .04, .13, duck)
    const b = song.bass[s]; if (b) { note('sawtooth', hz(b + up), t, .06, .04, .3, low); note('square', hz(b + up + 12), t, .06, .04, .2, mid) }
    // From the first bar, two notes of the tune, so that the mission has a face.
    if (stage < 3 && !full && (s === 0 || s === 6) && bar % 2 === 0) { const l = song.lead.filter(Boolean)[s ? 1 : 0]; note('square', hz(l + up - 12), t, .07, .08, .18, duck) }
    // The brass joins in when the street is dancing, or for the boss; an answer an octave up when it is on fire.
    if ((stage > 3 && heat > 3 || full) && s % 8 === 6) { const l = hz(83 + up); tone('triangle', l, l, t, .2, .12, duck); tone('triangle', l, l, t + S16 * 3, .16, .06, duck) }
    // Against the machine the tune waits four bars, and below half its energy a second voice joins in.
    if ((stage > 2 || t < heavy) && !boss || boss && since > 3) { const l = song.lead[(s + (bar % 2 ? 4 : 0)) % 16], high = t < heavy ? 12 : 0; if (l && bar % 4 !== 3) { note('square', hz(l + up + high), t, .07, .07, .22, duck); note('square', hz(l + up - 12), t, .07, .07, .12, duck); if (boss && low8) note('triangle', hz(l + up + 12), t + S16, .06, .06, .26, duck) } }
    if (boss && s === 0) since++
    if (boss && s % 8 === 0) note('sawtooth', hz(28 + up), t, .2, .2, .2, band)
  }
  let since = 0
  /** After the last blow: no kick for the fall of the machine, a tune in the key of the mission, and a quiet loop under the panel. */
  const coda = (t: number, s: number, up: number, bar: number) => { const song = SONGS[place]; if (ended === 'dead') return; const b = song.bass[s]; if (b && s % 4 === 0) note('triangle', hz(b + up), t, .12, .12, .3, duck); if (bar % 2 && s % 8 === 4) noise('highpass', 7500, t, .09, .1, duck); const l = song.lead[s]; if (l && s % 4 === 0) note('triangle', hz(l + up), t, .1, .2, .1, duck) }
  const tick = () => { if (!ctx || quiet) return; const late = ctx.currentTime - next; if (late > 0) { const lost = Math.ceil(late / S16); n += lost; next += lost * S16 } while (next < ctx.currentTime + .25) { play(next, n++); next += S16 } }
  let row = 0, lastDance = -9
  /** Notes that always fit the mission: its own scale over the chord of the moment. */
  const key = (i: number) => { const scale = place === 'azotea' ? [0, 2, 4, 7, 9] : place === 'garaje' ? [0, 1, 5, 7, 8] : [0, 3, 5, 7, 10], song = SONGS[place], at = Math.floor(i / 5); return hz((song.bass[0] % 12) + 72 + song.root[Math.floor(n / 32) % 4] + scale[((i % 5) + 5) % 5] + at * 12) }
  /** A warning is heard before anything else: shots and music step aside for a moment. */
  const aside = (t: number) => { cue.gain.cancelScheduledValues(t); cue.gain.setTargetAtTime(.4, t, .005); cue.gain.setTargetAtTime(1, t + .18, .04); if (music) { band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(LOUD * .6, t, .008); band.gain.setTargetAtTime(LOUD, t + .18, .05) } }
  const siren = (t: number) => { aside(t); for (let i = 0; i < 3; i++) { tone('square', 740, 740, t + i * .22, .1, .19); tone('square', 554, 554, t + i * .22 + .11, .1, .19) } }
  /** Weapons that fire three times each two steps of the song; the rest go by half steps. */
  const TRIPLET = new Set<string>(['casete', 'humo'])
  /** Every weapon has its place: records a dry tick, tapes a rattle, the laser a whistle, and the heavy ones a body that a phone can play too. */
  const click = (f: number, t: number, v: number) => noise('bandpass', f, t, .02, v, cue)
  const shot = (weapon: string, t: number) => {
    if (weapon === 'plato') { const k = .96 + Math.random() * .08; tone('square', 760 * k, 240 * k, t, .07, .12, cue); click(3100, t, .3) }
    else if (weapon === 'casete') { tone('square', 980, 420, t, .045, .11, cue); click(2300, t, .28) }
    else if (weapon === 'laser') { tone('sawtooth', 2300, 620, t, .09, .13, cue); click(3800, t, .2) }
    else if (weapon === 'vinilo') { noise('bandpass', 1100, t, .3, .3); tone('triangle', 330, 660, t, .22, .3) }
    else if (weapon === 'confeti') { noise('highpass', 1500, t, .1, .5); tone('square', 520, 130, t, .1, .2) }
    else if (weapon === 'humo') noise('bandpass', 900, t, .11, .3)
    else if (weapon === 'cohete') { noise('bandpass', 2400, t, .3, .3); tone('sine', 500, 1500, t, .28, .16) }
    else { tone('sine', 140, 38, t, .3, .5, fist); knock(t, .4, out); noise('bandpass', 1200, t, .12, .45) }
  }
  return {
    start() { if (!open()) return; quiet = false; ended = ''; since = 0; heavy = 0; if (!timer) { next = ctx!.currentTime + .05; n = 0; timer = window.setInterval(tick, 35) } },
    /** Paused, the sound card sleeps too. */
    hush(v: boolean) { quiet = v; if (!ctx) return; window.clearTimeout(sleep); const c = ctx; if (v) sleep = window.setTimeout(() => { if (quiet && c.state === 'running') void c.suspend().catch(() => {}) }, 400); else if (c.state !== 'running' && c.state !== 'closed') void c.resume().catch(() => {}) },
    setMusic(v: boolean) { music = v; if (ctx) band.gain.setTargetAtTime(v ? LOUD : 0, ctx.currentTime, .03) },
    /** Beats heard so far, so that the picture moves with the ear. */
    beats() { return ctx && ctx.state === 'running' && timer && !quiet ? Math.max(0, n / 4 - (next - ctx.currentTime) / (S16 * 4)) : undefined },
    state(g: Game) { place = g.level.id; heat = g.heat; { const now = Boolean(g.boss && g.boss.move !== 'fuera'); if (now !== boss) since = 0; boss = now; low8 = Boolean(g.boss && g.boss.hp < g.boss.max / 2) } asked = Math.min(4, 1 + Math.floor(g.hero.x / g.level.boss.x * 4)); if (g.phase === 'play' && !(g.boss?.move === 'fuera')) ended = ''; else if (g.boss?.move === 'fuera') ended = 'win' },
    /** `side`: −1 to 1, where it happens in the picture. */
    effect(fx: Fx, side = 0) {
      if (!ctx || ctx.state !== 'running') return
      const t = ctx.currentTime + .003, there = side < -.25 && sides[0] || side > .25 && sides[1] || out
      switch (fx.type) {
        // Every shot waits for its place in the song, a twentieth of a second at most: the street is fired in time.
        case 'shot': { let at = t; if (music) { const slot = TRIPLET.has(fx.weapon) ? S16 / 3 : S16 / 2; at = next - Math.floor((next - t) / slot) * slot; if (at < t) at += slot } if (at < wait.shot) return; wait.shot = at + .03; shot(fx.weapon, at); break }
        case 'spark': if (t < wait.spark) return; wait.spark = t + .05; noise('highpass', fx.block ? 6500 : 4200, t, .05, .14, cue); if (fx.block) tone('triangle', 1500, 1400, t, .07, .16); break
        // Every danger has its own warning, heard before it is seen.
        case 'windup': { if (t < (warned[fx.kind] ?? 0)) return; warned[fx.kind] = t + .18; aside(t); const f = WARN[fx.kind]; for (const d of [0, .075]) note('square', f * (d ? 1.33 : 1), t + d, .035, .03, .25, there); break }
        case 'drip': tone('sine', 1500, 900, t, .06, .1); break
        case 'sweep': aside(t); for (const d of [0, .14]) tone('square', fx.kind === 'senal' || fx.kind === 'sabana' ? 988 : 370, fx.kind === 'senal' || fx.kind === 'sabana' ? 988 : 370, t + d, .1, .2); if (fx.kind === 'ola') noise('bandpass', 1100, t, .9, .45); if (fx.kind === 'vagoneta' || fx.kind === 'coche') { tone('sawtooth', 311, 300, t, .5, .16); tone('sawtooth', 370, 358, t, .5, .16) } break
        // Willow on whatever they threw, and the crowd that comes after it.
        case 'swing': noise('bandpass', 900, t, .12, .28); break
        case 'homer': noise('highpass', 2200, t, .03, .8); tone('triangle', 900, 520, t, .07, .7); [0, 2, 4].forEach((m, i) => tone('square', key(m), key(m), t + .06 + i * .05, .1, .13)); break
        case 'secret': [0, 2, 4, 7, 9].forEach((m, i) => tone('triangle', key(m), key(m), t + i * .06, .2, .3)); break
        case 'open': noise('lowpass', 1400, t, .2, .6); tone('triangle', 240, 70, t, .16, .4); break
        case 'dark': tone('sawtooth', 220, 40, t, .6, .3); noise('lowpass', 300, t, .3, .5); break
        case 'gate': aside(t); for (const d of [0, .22, .44]) tone('square', 1320, 1320, t + d, .1, .14); break
        case 'spring': tone('sine', 180, 720, t, .24, .4); break
        case 'wind': noise('bandpass', 900, t, 1, .45); break
        case 'steam': noise('highpass', 3400, t, .7, .1); break
        case 'quake': tone('sine', 90, 30, t, .35, .8); noise('lowpass', 500, t, .25, .5); break
        case 'mark': tone('triangle', 1400, 500, t, .2, .22); break
        case 'shock': noise('highpass', 2600, t, .5, .5); tone('sawtooth', 110, 104, t, .5, .35); break
        case 'absorb': tone('sine', 90, 420, t, .16, .55); noise('bandpass', 700, t, .12, .3); tone('triangle', key(fx.load - 3), key(fx.load - 3), t + .09, .18, .25); break
        // A dry knock at once, silence, and the weight on the next beat. Then eight bars with everything on.
        case 'drop': { const at = beatAfter(t, .12), up = SONGS[place].bass[0] - 12; gap = at - .001; heavy = at + S16 * 128; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(0, t, .008); duck.gain.setValueAtTime(1, at); noise('highpass', 1800, t, .04, .6); tone('sine', 60, 260, t, Math.max(.1, at - t), .4); thump(at, 190, 46, .06, .15, .7, .45, fist); knock(at, .7, out); noise('bandpass', 1200, at, .5, .8); noise('highpass', 6000, at, .9, .3); [12, 24, 31, 36].forEach(m => tone('sawtooth', hz(up + m), hz(up + m), at, .8, .2)); break }
        case 'melee': knock(t, .5, out); noise('bandpass', 1300, t, .09, .8); tone('triangle', 320, 90, t, .12, .5); break
        // They leave in tune, a step higher the longer the conga.
        case 'dance': { row = t < lastDance + 2.5 ? Math.min(9, row + 1) : 0; lastDance = t; tone('square', key(row), key(row), t, .08, .14, there); tone('square', key(row + 2), key(row + 2), t + S16, .12, .12, there); break }
        case 'boom': { if (t < wait.boom - .2) return; const v = t < wait.boom ? .45 : 1; wait.boom = t + .28; noise('lowpass', 900, t, .45, .7 * v, there); noise('bandpass', 1200, t, .22, .6 * v, there); tone('sine', 120, 30, t, .32, .5 * v, fist); break }
        case 'jump': tone('square', 260, 560, t, .1, .1); break
        case 'land': noise('lowpass', 400, t, .06, .3); break
        case 'ball': tone('triangle', 420, 900, t, .13, .2); break
        case 'throw': noise('bandpass', fx.kind === 'chist' ? 5200 : 1500, t, fx.kind === 'chist' ? .4 : .12, fx.kind === 'chist' ? .3 : .16); break
        case 'hurt': case 'vanhurt': tone('sawtooth', 420, 90, t, .28, .4); noise('bandpass', 900, t, .16, .5); break
        case 'vanin': tone('sawtooth', 70, 180, t, .5, .4); tone('square', 392, 392, t + .1, .12, .14); tone('square', 494, 494, t + .1, .12, .14); break
        case 'pickup': [0, 3, 5].forEach((m, i) => tone('triangle', key(m), key(m), t + i * .05, .14, .3)); break
        case 'rescue': [-3, 0, 2, 3, 5].forEach((m, i) => tone('square', key(m), key(m), t + i * .06, .16, .13)); break
        // The machine says with the melody what to do: up, jump; down, duck; three the same, it comes from above.
        case 'warning': if (fx.tell) { aside(t); const f = fx.tell === 'salta' ? [700, 1050, 1575] : fx.tell === 'agacha' ? [1575, 1050, 700] : [1250, 1250, 1250]; f.forEach((q, i) => note('square', q, t + i * .09, .055, .03, .2, out)); break }
          siren(t); break
        case 'bossin': siren(t); break
        // Somebody has put a hand on the record.
        case 'dead': ended = 'dead'; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(1, t, .02); tone('sawtooth', key(-5), key(-5) / 9, t, .75, .4); tone('square', key(0), key(0) / 9, t, .7, .16); noise('lowpass', 900, t, .5, .3); break
        case 'win': { const at = beatAfter(t, .02); [-5, -3, -1, 0, -1, 0, 3].forEach((m, i) => { const f = key(m), w = at + i * S16 * 1; note('square', f, w, i > 5 ? .5 : .07, i > 5 ? .5 : .06, .14, out); note('triangle', f / 2, w, i > 5 ? .5 : .07, i > 5 ? .5 : .06, .28, out) }); thump(at + S16 * 6, 180, 50, .03, .1, .4, 1); break }
        case 'go': case 'checkpoint': [76, 83].forEach((m, i) => tone('square', hz(m), hz(m), t + i * .09, .14, .14)); break
        case 'swap': tone('triangle', 420, 760, t, .07, .16); break
        case 'empty': tone('square', 180, 150, t, .08, .14); break
      }
    },
    dispose() { window.clearInterval(timer); window.clearTimeout(sleep); timer = 0; const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
}
