/**
 * TEKNO K.O. (antes DANZ CLASH) — synthesized sound. The score of music.ts is played on the engine's own
 * beats, so AL BEAT is always what you hear, and it follows the fight: it builds with the danger, stops for a DROP and
 * comes back with it if it lands. The crowd is synthesized too. No recorded or protected music is used, nothing is
 * downloaded and nothing is cached.
 *
 * Music and hits have their own channel: a hit pushes the music down for a moment, so it never gets
 * lost under the kick, and each has parts above 300 Hz because a phone cannot play what is below.
 */
import type { ClashEvent } from './engine'
import type { FighterDef, MoveSlot } from './fighters'
import { CALM, DROP_BEATS, VENUES, loop, moveAt, score, sectionOf, up, type Fight, type Note, type Scene } from './music'
import type { ClashStageName } from './scenery'
import { MATTER, SIGNATURE, TAIL, type Kit, type Matter } from './signatures'
import { createVoices, lineFor, type Voices } from './voices'

/** How the fight is going, for the music and the crowd. */
export interface ClashMood extends Fight { place: ClashStageName; /** The person holding this phone has lost. */ lost?: boolean; draw?: boolean; /** Who is fighting. */ cast?: readonly [FighterDef['id'], FighterDef['id']]; /** A DROP is on its way; unknown when nobody says. */ drop?: boolean }
/** What a button says. */
export type Tap = 'move' | 'ok' | 'back' | 'pick' | 'ready' | 'prize'
/** From 0 to 1. */
export interface Levels { music: number; sfx: number }
export interface ClashAudio {
  events(list: ClashEvent[], mood?: ClashMood): void
  /** Music outside the fight, or none. */
  scene(what: Scene | null, place?: ClashStageName): void
  /** The sound takes this long to reach the ear: the fight's music starts that much earlier. */
  setLag(ms: number): void
  setLevels(levels: Levels): void
  /** The menus, in the key of the place. Picking a fighter sounds like their blows. */
  tap(what: Tap, place?: ClashStageName, who?: FighterDef['id']): void
  /** 3, 2, 1 and 0 for go. */
  count(left: number): void
  setMuted(muted: boolean): void; resume(): void; close(): void
}
/** Any beat past the way in. */
const SETTLED = 99

const MUSIC = 0.5, SFX = 1.15, CROWD = 1.9, LOUD = 2.1
/** Nothing goes past this: a decibel under the top. */
const CEILING = 0.86
/** How far to a side a blow at the edge of the stage is heard. */
const WIDE = 0.35, MIDDLE = 700
/** What each place sounds like when nobody is hitting: rain on the queue, the hum of the gear, people talking. */
const ROOM: Record<ClashStageName, [type: BiquadFilterType, hertz: number, vol: number]> = { pista: ['bandpass', 480, 0.05], estudio: ['bandpass', 1050, 0.025], puerta: ['highpass', 4200, 0.02] }
export const matterOf = (by?: FighterDef['id'], slot?: MoveSlot): Matter => by && (slot === 'special' || slot === 'special2' || slot === 'antiair' || slot === 'super') ? MATTER[by] : 'puño'

export function createClashAudio(): ClashAudio {
  type AudioCtor = typeof AudioContext
  const Ctor: AudioCtor | undefined = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext)
  let ctx: AudioContext | null = null
  let master: GainNode | null = null
  let music: GainNode | null = null
  let sfx: GainNode | null = null
  /** Bass, chords and tune: they breathe with the kick. */
  let synth: GainNode | null = null
  let crowd: GainNode | null = null
  /** The same people saying "uuuh". */
  let boo: GainNode | null = null
  let voice: GainNode | null = null
  let voices: Voices | null = null
  let room: { filter: BiquadFilterNode; gain: GainNode } | null = null
  /** Blows go to one of five places from side to side. */
  let sides: AudioNode[] = [], side: AudioNode | null = null
  /** The menus are not a fight: their sounds go softer. */
  let quiet: GainNode | null = null
  let levels: Levels = { music: 1, sfx: 1 }
  const spoken = { hits: 0 }
  /** Everything musical goes through this filter: it opens with the fight and closes on a K.O. */
  let sweep: BiquadFilterNode | null = null
  let noise: AudioBuffer | null = null
  let curve: Float32Array<ArrayBuffer> | null = null
  let muted = false
  let lag = 0
  /** Beats since the round began, and since a DROP landed. */
  let since = 0, dropping = -1
  /** The music has stopped for a DROP: beats it still waits for the hit. */
  let waiting = 0
  /** Hits in a row on the beat climb the scale. */
  const climb = [0, 0]
  let playing: { what: Scene; place: ClashStageName; beat: number; next: number; timer: number } | null = null
  /** The training has no starting bell, so the first beat opens the music. */
  let opened = false
  // Fixed pseudo-random numbers so the sound is identical every session.
  let seed = 1234567
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const vary = () => 1 + (random() - 0.5) * 0.16
  const ensure = () => {
    if (!Ctor) return null
    if (!ctx) {
      try {
        const c = ctx = new Ctor()
        const limiter = c.createDynamicsCompressor()
        limiter.threshold.value = -6; limiter.knee.value = 4; limiter.ratio.value = 12; limiter.attack.value = 0.002; limiter.release.value = 0.12
        // The limiter lets the first click of a blow through: this rounds it off, and the rest passes untouched.
        const shape = c.createWaveShaper(), top = new Float32Array(1025), knee = 0.7
        for (let i = 0; i < top.length; i++) { const x = i / 512 - 1, a = Math.abs(x); top[i] = Math.sign(x) * (a < knee ? a : knee + (CEILING - knee) * Math.tanh((a - knee) / (CEILING - knee))) }
        shape.curve = top; limiter.connect(shape).connect(c.destination)
        master = c.createGain(); master.gain.value = muted ? 0 : LOUD; master.connect(limiter)
        sweep = c.createBiquadFilter(); sweep.type = 'lowpass'; sweep.frequency.value = 700; sweep.connect(master)
        music = c.createGain(); music.gain.value = MUSIC * levels.music; music.connect(sweep)
        sfx = c.createGain(); sfx.gain.value = SFX * levels.sfx; sfx.connect(master)
        sides = 'createStereoPanner' in c ? [-1, -0.5, 0, 0.5, 1].map(x => { const pan = c.createStereoPanner(); pan.pan.value = x * WIDE; pan.connect(sfx!); return pan }) : []
        quiet = c.createGain(); quiet.gain.value = 0.28; quiet.connect(sfx)
        synth = c.createGain(); synth.connect(music)
        crowd = c.createGain(); crowd.gain.value = 0; crowd.connect(sfx)
        boo = c.createGain(); boo.gain.value = 0; boo.connect(sfx)
        voice = c.createGain(); voice.gain.value = 1.2; voice.connect(sfx); voices = createVoices(c, voice)
        noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1
        curve = new Float32Array(512); for (let i = 0; i < 512; i++) curve[i] = Math.tanh((i / 255.5 - 1) * 3)
        people(c)
      } catch { ctx = null; return null }
    }
    return ctx
  }
  /** Twenty-four voices holding an "ah", three seconds that loop without a seam. */
  const people = (c: AudioContext) => {
    const rate = 22050, size = rate * 3, data = new Float32Array(size)
    let left = 24
    // One voice at a time: this starts with a tap and a slow phone must not freeze.
    const sing = () => {
      // A whole number of turns in the loop, so the end meets the beginning.
      const turns = Math.round((130 + random() * 300) * 3), sway = 1 + Math.floor(random() * 4), depth = 3 + random() * 6, swell = 1 + Math.floor(random() * 3), at = random()
      for (let i = 0; i < size; i++) { const t = i / size, p = turns * t + depth * Math.sin(6.2832 * (sway * t + at)) + at; data[i] += (p - Math.floor(p) - 0.5) * (0.6 + 0.4 * Math.sin(6.2832 * (swell * t + at))) * 0.07 }
      if (--left) window.setTimeout(sing, 4); else if (ctx === c) join()
    }
    const join = () => {
      const buffer = c.createBuffer(1, size, rate); buffer.getChannelData(0).set(data)
      const src = c.createBufferSource(); src.buffer = buffer; src.loop = true
      for (const [hertz, q, vol] of [[720, 4, 1], [1180, 5, 0.7], [2600, 3, 0.35]]) { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = hertz; f.Q.value = q; g.gain.value = vol; src.connect(f).connect(g).connect(crowd!) }
      for (const [hertz, q, vol] of [[350, 5, 1.5], [720, 7, 0.9]]) { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = hertz; f.Q.value = q; g.gain.value = vol; src.connect(f).connect(g).connect(boo!) }
      const air = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); air.buffer = noise; air.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.5; g.gain.value = 0.045; air.connect(f).connect(g).connect(crowd!)
      const bed = room = { filter: c.createBiquadFilter(), gain: c.createGain() }; bed.gain.gain.value = 0; air.connect(bed.filter).connect(bed.gain).connect(sfx!)
      src.start(); air.start()
    }
    window.setTimeout(sing, 60)
  }
  /** The floor's voice, 0 to 1: it goes to `level` now and settles at `rest`. */
  let busy = 0
  const cheer = (level: number, hold: number, rest: number, delay = 0) => {
    if (!ctx || !crowd || muted) return
    const t = ctx.currentTime + delay; busy = t + hold + 0.6; crowd.gain.cancelScheduledValues(ctx.currentTime)
    if (delay) crowd.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
    crowd.gain.setTargetAtTime(level * CROWD, t, 0.05); crowd.gain.setTargetAtTime(rest * CROWD, t + hold, 0.45)
  }
  /** "Uuuh": something has gone wrong for somebody. */
  const gasp = (level: number, hold: number, delay = 0) => {
    if (!ctx || !boo || muted) return
    const t = ctx.currentTime + delay; boo.gain.cancelScheduledValues(t); boo.gain.setTargetAtTime(level * CROWD * 0.45, t, 0.07); boo.gain.setTargetAtTime(0, t + hold, 0.22)
  }
  /** A handful of people clapping, not together. */
  const applaud = (claps: number) => { for (let i = 0; i < claps; i++) burst(0.022, 0.24 + random() * 0.3, 1100 + random() * 1200, 0.05 + random() * 0.5) }
  /** The room itself, or nothing. */
  const fill = (place: ClashStageName | null) => {
    if (!ctx || !room || muted) return
    const [type, hertz, vol] = ROOM[place ?? 'pista']; if (place) { room.filter.type = type; room.filter.frequency.value = hertz }
    room.gain.gain.setTargetAtTime(place ? vol : 0, ctx.currentTime, 0.4)
  }
  const whistle = (delay: number) => { const v = vary(); tone(1700 * v, 2700 * v, 0.16, 0.05, 'sine', delay); tone(2700 * v, 1900 * v, 0.24, 0.05, 'sine', delay + 0.16) }
  type Bus = 'music' | 'synth' | 'sfx'
  const out = (bus: Bus) => bus === 'music' ? music! : bus === 'synth' ? synth! : side ?? sfx!
  const envelope = (gain: GainNode, volume: number, t: number, duration: number) => {
    gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(volume, t + 0.002); gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
  }
  /** `dirty` saturates the wave: it adds the harmonics that let a small speaker suggest the bass. */
  const tone = (freq: number, end: number, duration: number, volume: number, type: OscillatorType = 'sine', delay = 0, bus: Bus = 'sfx', dirty = false) => {
    const c = ensure(); if (!c || !master || muted) return
    const t = c.currentTime + delay, osc = c.createOscillator(), gain = c.createGain()
    osc.type = type; osc.frequency.setValueAtTime(freq, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration)
    envelope(gain, volume, t, duration)
    if (dirty) { const shaper = c.createWaveShaper(); shaper.curve = curve; osc.connect(shaper).connect(gain) } else osc.connect(gain)
    gain.connect(out(bus)); osc.start(t); osc.stop(t + duration + 0.02)
  }
  const burst = (duration: number, volume: number, cutoff: number, delay = 0, bus: Bus = 'sfx', type: BiquadFilterType = 'bandpass', end = cutoff) => {
    const c = ensure(); if (!c || !master || !noise || muted) return
    const t = c.currentTime + delay, src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain()
    src.buffer = noise; src.loop = duration > 0.4; filter.type = type; filter.Q.value = 0.8; filter.frequency.setValueAtTime(cutoff, t); if (end !== cutoff) filter.frequency.exponentialRampToValueAtTime(end, t + duration)
    envelope(gain, volume, t, duration)
    src.connect(filter).connect(gain).connect(out(bus)); src.start(t, random() * 0.6); src.stop(t + duration + 0.02)
  }
  /** The music steps back while something lands. */
  const duck = (to: number, hold: number) => {
    if (!ctx || !music || muted) return
    const t = ctx.currentTime; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(MUSIC * levels.music * to, t, 0.004); music.gain.setTargetAtTime(MUSIC * levels.music, t + hold, 0.05)
  }
  const open = (hertz: number, over: number, delay = 0) => { opened = true; if (ctx && sweep) sweep.frequency.setTargetAtTime(hertz, ctx.currentTime + delay, over) }
  /** Seconds in a sixteenth at 120 BPM. */
  const SIXTEENTH = 0.125
  /** The wave of each place: bright saws, round house, or square and dirty at the door. */
  const WAVE: Record<ClashStageName, [bass: OscillatorType, tune: OscillatorType]> = { pista: ['sawtooth', 'sawtooth'], estudio: ['triangle', 'triangle'], puerta: ['square', 'square'] }
  const perform = (notes: Note[], place: ClashStageName, delay = 0) => {
    const [low, high] = WAVE[place], soft = high === 'triangle' ? 2 : 1
    for (const { part, at, vol, freq = 0, long = 0.13 } of notes) {
      const t = delay + at * SIXTEENTH
      if (part === 'kick') {
        tone(150, 46, 0.2, vol, 'sine', t, 'music', true); burst(0.012, vol * 0.4, 3000, t, 'music', 'highpass')
        if (synth && ctx && !muted) { synth.gain.setTargetAtTime(0.35, ctx.currentTime + t, 0.005); synth.gain.setTargetAtTime(1, ctx.currentTime + t + 0.07, 0.06) }
      }
      else if (part === 'hat') burst(0.04, vol, 9000, t, 'music')
      else if (part === 'open') burst(0.13, vol * 0.8, 8200, t, 'music', 'highpass')
      else if (part === 'clap') { burst(0.012, vol * 0.7, 1700, t, 'music'); burst(0.12, vol, 1700, t + 0.012, 'music') }
      else if (part === 'snare') burst(0.07, vol * 1.6, 2400, t, 'music')
      else if (part === 'crash') burst(1.1, vol, 6500, t, 'music', 'highpass')
      else if (part === 'bass') { tone(freq, freq * 0.98, 0.11, vol * (low === 'triangle' ? 1.7 : 1), low, t, 'synth', low !== 'sawtooth'); tone(freq * 2, freq * 1.96, 0.08, vol * 0.6, 'square', t, 'synth') }
      else if (part === 'stab') { tone(freq * 1.004, freq * 1.004, 0.2, vol * soft, high, t, 'synth'); tone(freq * 0.996, freq * 0.996, 0.16, vol * 0.7 * soft, 'sawtooth', t, 'synth') }
      else tone(freq, freq, long, vol * soft, high === 'sawtooth' ? 'square' : high, t, 'synth')
    }
  }
  /** To be early for this beat is to be a little short of the next: beats never change speed. */
  const early = () => lag ? 4 * SIXTEENTH - lag / 1000 : 0
  const groove = (mood: ClashMood) => {
    if (waiting) {
      // Only the beat, while everybody waits for the DROP to land.
      waiting = Math.max(mood.drop ? 1 : 0, waiting - 1); since++; burst(0.05, 0.3, 1700, early(), 'music'); return
    }
    const section = dropping >= 0 ? 'drop' : sectionOf(mood, since)
    perform(score(mood.place, section, dropping >= 0 ? dropping : since), mood.place, early())
    // A floor that is with you claps along.
    if (section === 3 || section === 'drop') for (const late of [0, 0.014, 0.03]) burst(0.03, 0.16, 1300 * vary(), early() + late, 'music')
    if (dropping >= 0 && ++dropping >= DROP_BEATS) { dropping = -1; since = 4 * Math.ceil(since / 4) - 1 }
    if (since % 8 === 0) fill(mood.place)
    if (ctx && crowd && ctx.currentTime > busy) crowd.gain.setTargetAtTime(restOf(mood) * CROWD, ctx.currentTime, 0.5)
    since++
  }
  /** How loud the floor is by itself. */
  const restOf = (mood: ClashMood) => { const s = sectionOf(mood, SETTLED); return (s === 3 ? 0.4 : s === 2 ? 0.22 : 0.1) * (mood.place === 'puerta' ? 0.7 : 1) }
  const stopLoop = () => { if (playing) { window.clearInterval(playing.timer); playing = null } }
  /** Outside the fight nobody marks the beat: notes are written a little ahead of the clock. */
  const pump = () => {
    if (!playing || !ctx || ctx.state !== 'running') return
    if (playing.next < ctx.currentTime) playing.next = ctx.currentTime + 0.05
    while (playing.next < ctx.currentTime + 0.4) { perform(loop(playing.what, playing.place, playing.beat++), playing.place, playing.next - ctx.currentTime); playing.next += 4 * SIXTEENTH }
  }
  /** Nobody wants the club playing in a pocket. */
  const hide = () => { if (!ctx) return; if (document.hidden) void ctx.suspend().catch(() => undefined); else void ctx.resume().catch(() => undefined) }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', hide)
  const kit: Kit = { tone: (f, end, long, vol, type, delay) => tone(f, end, long, vol, type, delay), burst: (long, vol, hertz, delay, type, end) => burst(long, vol, hertz, delay, 'sfx', type, end) }
  /** The DROP has missed: the record stops under a hand and the music comes back on the next beat. */
  const flop = () => { waiting = 0; duck(0.2, 0.25); tone(620, 60, 0.32, 0.3, 'sawtooth'); burst(0.3, 1.1, 3000, 0, 'sfx', 'bandpass', 240); gasp(0.8, 0.45, 0.12); open(9000, 0.05, 0.1) }
  let swings = 0
  /** Click, crunch and body: what tells a blow from a kick drum. */
  const blow = (value: number, matter: Matter, counter: boolean, final: boolean, onBeat = false) => {
    const w = Math.min(1, value / 110), v = vary()
    // On the beat the kick is part of the blow, so the music stays.
    if (!onBeat) duck(final ? 0.2 : 0.36, final ? 0.4 : 0.08 + w * 0.08)
    burst(0.012, 0.9, 3500, 0, 'sfx', 'highpass')
    // With something of its own to say, what all blows share steps aside.
    burst(0.06 + w * w * 0.24, (1.4 + w * w * 1.6) * (matter === 'puño' ? 1 : 0.55), (1500 - w * 700) * v)
    tone((330 - w * 110) * v, (110 - w * 30) * v, 0.1 + w * w * 0.24, 0.38 + w * w * 0.45, 'sine', 0, 'sfx', true)
    TAIL[matter](kit, v)
    if (counter) tone(1500, 380, 0.2, 0.22, 'triangle')
    if (final) { burst(0.55, 1.5, 1400, 0, 'sfx', 'lowpass', 160); tone(190, 48, 0.6, 0.7, 'sine', 0, 'sfx', true); burst(0.5, 0.35, 6000, 0.03, 'sfx', 'highpass') }
  }
  return {
    events(list, mood = { ...CALM, place: 'pista' }) {
      if (!list.length || muted || !ensure()) return
      stopLoop()
      if (mood.cast) {
        for (const who of [...mood.cast, 'club' as const]) voices?.load(who)
        const line = mood.draw && list.some(e => e.type === 'over') ? null : lineFor(list, mood.cast, spoken)
        // Four decibels down while somebody speaks.
        if (line && voices?.say(line)) duck(0.63, 0.7)
      }
      if (waiting && mood.drop === false && !list.some(e => e.type === 'hit' && e.slot === 'super' || e.type === 'ko' || e.type === 'super')) flop()
      for (const e of list) {
        side = sides[Math.round(Math.max(-1, Math.min(1, (e.x - MIDDLE) / MIDDLE)) * 2) + 2] ?? null
        switch (e.type) {
          case 'beat': if (!opened) open(9000, 0.12); groove(mood); break
          case 'hit': {
            blow(e.value ?? 40, matterOf(e.by, e.slot), Boolean(e.counter), Boolean(e.final), e.onBeat)
            // Your DROP is the drop of the track: it comes in with the first hit that lands.
            if (e.slot === 'super' && waiting) { waiting = 0; dropping = 0; open(9000, 0.01); burst(1, 0.45, 6500, 0, 'music', 'highpass'); cheer(0.9, 1.6, restOf(mood)) }
            if (e.onBeat) {
              // The chord that is sounding, one note higher each time, and each player with their own climb.
              const { root, chord } = VENUES[mood.place], n = climb[e.player]++, base = root * 8 * 2 ** (moveAt(mood.place, since - 1) / 12), step = up(base, chord[n % chord.length] + 12 * Math.min(1, Math.floor(n / chord.length))), wave = e.player ? 'sawtooth' : 'square'
              for (const k of [0, 12]) tone(up(step, k), up(step, k), 0.3, 0.24, wave)
              tone(step * 2, step * 2, 0.4, 0.3, 'triangle', 0.02); burst(0.1, 1.4, 1900)
              cheer(Math.min(0.75, 0.3 + climb[e.player] * 0.1), 0.25, restOf(mood))
            } else { climb[e.player] = 0; if (e.counter || (e.value ?? 0) >= 90) cheer(0.5, 0.2, restOf(mood)) }
            break
          }
          case 'swing': {
            if (e.slot === 'throw') break
            // A short one, a long one, and what is in the hand cutting the air: never twice the same.
            const v = vary() * [1, 1.14, 0.9][swings++ % 3], matter = matterOf(e.by, e.slot)
            if (e.slot === 'jab') burst(0.06, 0.45, 1200 * v, 0, 'sfx', 'bandpass', 2600 * v)
            else if (matter === 'metal') { burst(0.13, 0.6, 1500 * v, 0, 'sfx', 'bandpass', 4200 * v); tone(1900 * v, 2300 * v, 0.09, 0.05, 'triangle') }
            else burst(0.12, 0.7, 700 * v, 0, 'sfx', 'bandpass', 1900 * v)
            break
          }
          case 'jump': burst(0.07, 0.4, 600, 0, 'sfx', 'bandpass', 1700); tone(260, 430, 0.07, 0.1, 'triangle'); break
          case 'cut': duck(0.4, 0.14); tone(880, 1760, 0.22, 0.3, 'triangle'); tone(2640, 2600, 0.16, 0.1, 'square'); burst(0.05, 0.8, 5200); applaud(9); break
          case 'break': duck(0.25, 0.3); burst(0.4, 1.3, 2600); tone(420, 90, 0.45, 0.35, 'sawtooth'); gasp(0.7, 0.35, 0.08); break
          case 'encore': { const { root, chord } = VENUES[mood.place]; for (const [i, n] of chord.entries()) tone(up(root * 8, n), up(root * 8, n + 12), 0.4, 0.22, 'sawtooth', i * 0.03); cheer(0.8, 0.5, restOf(mood)); break }
          case 'buy': tone(1320, 1320, 0.07, 0.2, 'square'); tone(1760, 1760, 0.22, 0.2, 'square', 0.07); break
          case 'back': burst(0.05, 0.5, 2200); tone(300, 220, 0.07, 0.2, 'triangle'); break
          case 'tech': tone(520, 780, 0.1, 0.22, 'square'); burst(0.05, 0.6, 1800); break
          case 'dash': burst(0.09, 0.35, 1200); break
          case 'land': tone(150, 70, 0.07, 0.24, 'sine', 0, 'sfx', true); burst(0.05, 0.3, 800); break
          case 'fall': tone(120, 42, 0.2, e.value ? 0.62 : 0.45, 'sine', 0, 'sfx', true); burst(0.12, e.value ? 0.9 : 0.6, 500, 0, 'sfx', 'lowpass', 140); burst(0.05, 0.35, 1900, 0.01); break
          case 'block': {
            // A tap ticks on the guard; a heavy blow booms behind it.
            const heavy = e.slot === 'heavy' || e.slot === 'super' ? 1 : e.slot === 'special' || e.slot === 'special2' || e.slot === 'antiair' ? 1.3 : 0, v = vary()
            duck(heavy ? 0.45 : 0.55, heavy ? 0.1 : 0.05); burst(0.05 + heavy * 0.05, 1.3 + heavy * 0.4, (2600 - heavy * 900) * v); tone(720 - heavy * 260, 520 - heavy * 260, 0.05 + heavy * 0.05, 0.25, 'square')
            if (heavy) tone(190 * v, 70, 0.16, 0.5, 'sine', 0, 'sfx', true)
            break
          }
          case 'armor': tone(180, 110, 0.2, 0.4, 'sawtooth', 0, 'sfx', true); burst(0.06, 0.7, 900); break
          case 'throw': duck(0.4, 0.2); burst(0.1, 0.6, 1100); burst(0.16, 1.3, 700, 0.12); tone(220, 70, 0.2, 0.55, 'sine', 0.12, 'sfx', true); cheer(0.4, 0.2, restOf(mood), 0.1); break
          // The music goes under water for the freeze and comes back with the first hit.
          case 'super': waiting = 6; dropping = -1; open(260, 0.03); open(9000, 0.05, 0.45); cheer(0.45, 0.5, 0.45); tone(220, 1400, 0.42, mood.cast ? 0.1 : 0.26, 'sawtooth'); if (mood.cast) SIGNATURE[mood.cast[e.player]](kit); break
          case 'projectile': tone(500, 900, 0.12, 0.25, 'triangle'); burst(0.08, 0.3, 2000); break
          case 'clash': burst(0.15, 0.9, 3000); tone(1200, 500, 0.14, 0.2, 'square'); break
          // The clock and not a blow: horn, whistle and a murmur, no thunder.
          case 'ko': if (list.some(x => x.type === 'timeup')) { waiting = 0; dropping = -1; duck(0.35, 0.6); for (const f of [370, 466]) tone(f, f * 0.98, 0.55, 0.26, 'sawtooth'); whistle(0.5); gasp(0.4, 0.5, 0.3); cheer(0.7, 1, 0.3, 0.3); break }
            waiting = 0; dropping = -1; duck(0.15, 0.7); open(200, 0.08); cheer(1, 1.5, 0.3, 0.45); whistle(0.8); whistle(1.25); burst(0.5, 1.4, 1200, 0, 'sfx', 'lowpass', 180); tone(300, 60, 0.8, 0.5, 'sawtooth', 0, 'sfx', true); break
          case 'round':
            // Between rounds the room holds its breath: a riser and a roll up to FIGHT.
            if ((e.value ?? 1) >= 2) { burst(1.4, 0.4, 400, 0, 'sfx', 'bandpass', 6000); for (let i = 0; i < 6; i++) burst(0.05, 0.2 + i * 0.05, 2400, i * 0.24) }
            since = waiting = climb[0] = climb[1] = 0; fill(mood.place); dropping = -1; cheer(0.35, 0.4, restOf(mood)); open(700, 0.1); tone(330, 330, 0.12, 0.16, 'square'); tone(440, 440, 0.2, 0.16, 'square', 0.14); break
          case 'fight': since = 0; cheer(0.6, 0.5, restOf(mood)); open(9000, 0.12); tone(440, 880, 0.18, 0.24, 'square'); burst(0.25, 0.4, 5000, 0, 'sfx', 'highpass'); break
          // Four notes to close, up or down: the fight is over.
          case 'over': open(9000, 0.2); if (!mood.lost) cheer(0.8, 1.2, 0.18); (mood.lost ? [523.3, 466.2, 392, 311.1] : [392, 523.3, 659.3, 784]).forEach((f, i) => { tone(f, f, i === 3 ? 0.5 : 0.13, 0.26, 'square', i * 0.12); tone(f / 2, f / 2, i === 3 ? 0.5 : 0.13, 0.2, 'sawtooth', i * 0.12) }); break
        }
      }
      side = null
    },
    scene(what, place = 'pista') {
      if (playing && playing.what === what && playing.place === place) return
      stopLoop(); side = null; fill(null); if (!what) { if (ctx) cheer(0, 0, 0); return }
      if (!ensure()) return
      // The music of a result waits for the four closing notes.
      playing = { what, place, beat: 0, next: ctx!.currentTime + (what === 'menu' ? 0.1 : 1.3), timer: window.setInterval(pump, 100) }
      if (what === 'menu') { cheer(0, 0, 0); open(2600, 0.3) } else { open(what === 'win' ? 9000 : 4000, 0.4, 1); cheer(what === 'win' ? 0.7 : 0.1, what === 'win' ? 1.5 : 0, what === 'win' ? 0.12 : 0.05) }
    },
    setLag(ms) { lag = ms },
    setLevels(value) {
      levels = value
      if (!ctx || !music || !sfx) return
      music.gain.cancelScheduledValues(ctx.currentTime); music.gain.setTargetAtTime(MUSIC * levels.music, ctx.currentTime, 0.02); sfx.gain.setTargetAtTime(SFX * levels.sfx, ctx.currentTime, 0.02)
    },
    tap(what, place = 'pista', who) {
      if (muted || !ensure()) return
      side = quiet
      const { root, chord } = VENUES[place], note = (n: number) => up(root * 8, n), blip = (n: number, long: number, vol: number, delay = 0) => tone(note(n), note(n), long, vol, 'triangle', delay)
      if (what === 'move') { blip(12, 0.04, 0.12); burst(0.008, 0.25, 4200) }
      else if (what === 'ok') { blip(0, 0.06, 0.26); blip(12, 0.1, 0.22, 0.05) }
      else if (what === 'back') { blip(12, 0.06, 0.22); blip(0, 0.1, 0.22, 0.05) }
      else if (what === 'pick') { const matter = who ? MATTER[who] : 'puño'; burst(0.05, 0.6, 1500); tone(330, 120, 0.12, 0.16, 'sine', 0, 'sfx', true); TAIL[matter]({ ...kit, tone: (f, end, long, vol, type, delay) => tone(f, end, long, vol * 0.5, type, delay) }, 1); if (matter === 'puño') burst(0.12, 1, 900, 0.01, 'sfx', 'lowpass', 300) }
      else if (what === 'ready') { chord.slice(0, 3).forEach((n, i) => { tone(note(n), note(n), 0.14, 0.2, 'square', i * 0.06) }); tone(note(12), note(12), 0.35, 0.16, 'square', 0.18); burst(0.3, 0.6, 700, 0, 'sfx', 'bandpass', 5000) }
      else [0, 4, 7, 12, 16].forEach((n, i) => { tone(note(n), note(n), i === 4 ? 0.5 : 0.12, 0.2, 'triangle', 0.7 + i * 0.08); tone(note(n) * 2, note(n) * 2, 0.1, 0.08, 'square', 0.7 + i * 0.08) })
      side = null
    },
    count(left) {
      if (muted || !ensure()) return
      side = quiet; tone(left ? 660 : 1320, left ? 660 : 1320, left ? 0.1 : 0.3, 0.17, 'square'); burst(0.02, 0.8, 2600); side = null
    },
    setMuted(value) { muted = value; if (master && ctx) master.gain.setValueAtTime(value ? 0 : LOUD, ctx.currentTime) },
    // A call leaves an iPhone "interrupted", which is not "suspended".
    resume() { const c = ensure(); if (c && c.state !== 'running' && c.state !== 'closed') void c.resume().catch(() => undefined) },
    close() { stopLoop(); if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', hide); if (ctx) void ctx.close().catch(() => undefined); ctx = null; master = music = sfx = synth = crowd = boo = voice = null; sweep = null; room = null; voices = null; sides = []; side = quiet = null },
  }
}
