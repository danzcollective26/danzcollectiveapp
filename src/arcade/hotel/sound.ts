/**
 * Sound of EL LOCAL, made in the browser without audio files. Every room that opens adds its own part to the same
 * loop, each city plays it in its own way and the little games hit on the beat. Mixed for the speaker of a phone:
 * the kick and the bass carry harmonics, because under 300 Hz a phone plays next to nothing.
 */
import type { PlaceId } from './local.ts'
import type { CityId } from './more.ts'

export const BPM = 124, BEAT = 60 / BPM, STEP = BEAT / 4
const ROOT = 55
type Place = Exclude<PlaceId, 'recepcion' | 'envios'>
/** Scale, chords and instruments of each city; `late` pushes every other sixteenth back. */
type Style = { root: number; scale: readonly number[]; chords: readonly number[]; minor: boolean; lead: OscillatorType; keys: OscillatorType; late: number; open: number }
export const STYLES: Record<CityId, Style> = {
  madrid: { root: 0, scale: [0, 3, 5, 7, 10], chords: [0, 0, 8, 5], minor: true, lead: 'sawtooth', keys: 'triangle', late: 0, open: 1 },
  ibiza: { root: 3, scale: [0, 2, 4, 7, 9], chords: [0, 9, 5, 7], minor: false, lead: 'triangle', keys: 'triangle', late: 0.12, open: 1.25 },
  berlin: { root: -2, scale: [0, 1, 3, 7, 8], chords: [0, 0, 0, 1], minor: true, lead: 'square', keys: 'sawtooth', late: 0, open: 0.7 },
  tokio: { root: 2, scale: [0, 2, 3, 7, 8], chords: [0, 8, 3, 7], minor: true, lead: 'square', keys: 'square', late: 0, open: 1.3 },
  mexico: { root: 5, scale: [0, 2, 4, 5, 7], chords: [0, 5, 7, 0], minor: false, lead: 'sawtooth', keys: 'triangle', late: 0.2, open: 1.15 },
  nuevayork: { root: -4, scale: [0, 3, 5, 6, 10], chords: [0, 3, 5, 10], minor: true, lead: 'triangle', keys: 'sine', late: 0.3, open: 0.9 },
}
/** What each room plays, to tell it when it opens. */
export const PART: Record<Place, string> = { musica: 'el bajo', moda: 'los platos', video: 'las palmas', primos: 'los pitidos', sello: 'los acordes', azotea: 'la melodía', tienda: 'la caja registradora', radio: 'la sintonía', arcade: 'los 8 bits', sala: 'el solo de Tomy' }

const KEY = 'danz-idle-local-audio-v1'
export type Heard = { music: boolean; effects: boolean }
export function readHeard(): Heard { try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Heard | null; return { music: v?.music === true, effects: v?.effects === true } } catch { return { music: false, effects: false } } }
const writeHeard = (v: Heard) => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* Private mode: only for today. */ } }

export class Sound {
  private c: BaseAudioContext | null = null
  private bus!: GainNode; private song!: GainNode; private low!: BiquadFilterNode; private fx!: GainNode; private noise!: AudioBuffer
  private dial: { tone: GainNode; dirt: GainNode; pitch: OscillatorNode } | null = null
  private step = 0; private next = 0; private timer = 0; private coins = 0; private coinAt = -9; private dropAt = 0
  heard: Heard
  /** Rooms that are open, city and whether the DROP is on. */
  rooms = new Set<PlaceId>(['musica']); city: CityId = 'madrid'; drop = false
  constructor(heard: Heard = readHeard(), context: BaseAudioContext | null = null) { this.heard = heard; if (context) this.build(context) }

  get on() { return this.heard.music || this.heard.effects }
  private build(c: BaseAudioContext) {
    this.c = c; const glue = c.createDynamicsCompressor(), out = c.createGain(); glue.threshold.value = -14; glue.ratio.value = 3; glue.attack.value = 0.004; glue.release.value = 0.14; out.gain.value = 2.05; const roof = c.createDynamicsCompressor(); roof.threshold.value = -5; roof.ratio.value = 20; roof.knee.value = 0; roof.attack.value = 0.001; roof.release.value = 0.06
    this.bus = c.createGain(); this.song = c.createGain(); this.fx = c.createGain(); this.low = c.createBiquadFilter(); this.low.type = 'lowpass'; this.low.frequency.value = 5000
    this.song.connect(this.low).connect(this.bus); this.fx.connect(this.bus); this.bus.connect(glue).connect(out).connect(roof).connect(c.destination)
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.level()
  }
  private level() { if (!this.c) return; const at = this.c.currentTime; this.song.gain.setTargetAtTime(this.heard.music ? this.drop ? 0.95 : 0.42 : 0, at, 0.02); this.fx.gain.setTargetAtTime(this.heard.effects ? 1.9 : 0, at, 0.01) }
  /** Browsers only allow sound from a tap: every tap calls this, and it also brings it back after a call. */
  wake() {
    if (!this.on) return
    try {
      if (!this.c) this.build(new AudioContext())
      const c = this.c as AudioContext; if (c.state !== 'running') void c.resume()
      if (!this.timer) { this.next = c.currentTime + 0.06; this.timer = window.setInterval(() => this.fill(), 60) }
    } catch { this.c = null }
  }
  set(heard: Heard) { this.heard = heard; writeHeard(heard); if (this.on) this.wake(); this.level(); if (!this.on) this.rest() }
  /** Away from the game; `wake` goes on where it was. */
  rest() { clearInterval(this.timer); this.timer = 0; const c = this.c as AudioContext | null; if (c?.state === 'running') void c.suspend() }
  dispose() { this.rest(); void (this.c as AudioContext | null)?.close?.(); this.c = null }
  /** Seconds until the next kick is heard; 0 without sound. */
  toBeat() { const c = this.c as AudioContext | null; if (!c || !this.timer) return 0; const start = this.next - this.step * STEP, late = c.outputLatency || c.baseLatency || 0, at = c.currentTime - late - start; return BEAT - ((at % BEAT) + BEAT) % BEAT }

  private tone(type: OscillatorType, from: number, to: number, at: number, length: number, volume: number, out: AudioNode = this.song) {
    const c = this.c!, o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * 0.6)
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(volume, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, at + length); o.connect(g).connect(out); o.start(at); o.stop(at + length + 0.02)
  }
  private hiss(at: number, length: number, volume: number, frequency: number, out: AudioNode = this.song, to = frequency, grow = false) {
    const c = this.c!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(frequency, at); if (to !== frequency) f.frequency.exponentialRampToValueAtTime(to, at + length); f.Q.value = 0.8
    if (grow) { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(volume, at + length) } else { g.gain.setValueAtTime(volume, at); g.gain.exponentialRampToValueAtTime(0.0001, at + length) }
    s.connect(f).connect(g).connect(out); s.start(at, Math.random() * 0.4); s.stop(at + length + 0.02)
  }
  private note(semitone: number, octave = 0) { return ROOT * 2 ** (octave + (semitone + STYLES[this.city].root) / 12) }
  private fill() {
    const c = this.c; if (!c) return; if (c.currentTime - this.next > 0.4) { const gone = Math.ceil((c.currentTime + 0.05 - this.next) / STEP); this.step += gone; this.next += gone * STEP }
    this.low.frequency.setTargetAtTime((this.drop ? 14000 : 4200 + this.rooms.size * 550) * STYLES[this.city].open, c.currentTime, 0.12)
    if (this.heard.music) this.song.gain.setTargetAtTime(this.drop ? 0.95 : 0.42, c.currentTime, 0.05)
    this.run(c.currentTime + 0.16)
  }
  /** Writes the song up to a moment. */
  run(until: number) { while (this.next < until) { if (this.heard.music) this.play(this.step, this.next); this.step++; this.next += STEP } }
  private play(step: number, from: number) {
    const s = step % 16, bar = Math.floor(step / 16) % 4, k = STYLES[this.city], chord = k.chords[bar], has = (id: PlaceId) => this.rooms.has(id), at = from + (s % 2 ? k.late * STEP : 0), third = k.minor ? 3 : 4
    // The moment before the DROP everything stops, so that it can come in.
    if (at < this.dropAt) return
    const loud = this.drop ? 1.3 : 1
    if (s % 4 === 0) { this.tone('sine', 135, 46, at, 0.2, 0.42 * loud); this.tone('square', 640, 330, at, 0.05, 0.16 * loud); this.hiss(at, 0.014, 0.9, 3000) }
    if (has('musica') && [2, 3, 6, 10, 11, 14].includes(s)) { const n = this.note(chord + (s === 11 ? 7 : 0)); this.tone('sawtooth', n, n, at, 0.15, 0.2 * loud); this.tone('square', n * 4, n * 4, at, 0.1, 0.16 * loud) }
    if (has('moda') && s % 4 === 2) this.hiss(at, 0.07, 0.5, 8000)
    if (has('moda') && s % 2 === 1) this.hiss(at, 0.025, 0.2, 10000)
    if (has('video') && s % 8 === 4) { this.hiss(at, 0.14, 0.95 * loud, 1700); this.hiss(at + 0.012, 0.09, 0.6, 2500) }
    if (has('primos') && [0, 3, 7, 10, 13].includes(s)) { const n = this.note(k.scale[(s + bar * 2) % 5], 3); this.tone('square', n, n, at, 0.07, 0.13) }
    if (has('sello') && [0, 6, 12].includes(s)) for (const n of [0, third, 7, k.minor ? 10 : 11]) this.tone(k.keys, this.note(chord + n, 2), this.note(chord + n, 2), at, 0.28, 0.15)
    if ((has('azotea') || this.drop) && s % 2 === 0) { const n = this.note(k.scale[(Math.floor(s / 2) * 3 + bar) % 5], 3); this.tone(k.lead, n, n, at, 0.12, this.drop ? 0.2 : 0.11) }
    // Shop: the drawer of the till closes every bar and rings every four.
    if (has('tienda')) { if (s === 14) this.hiss(at, 0.05, 0.6, 2800); if (s === 15) this.hiss(at, 0.03, 0.5, 4600); if (s === 0 && bar === 0) for (const n of [2093, 2637, 3136]) this.tone('triangle', n, n, at, 0.5, 0.11) }
    // Radio: a jingle of three notes and the dial going past.
    if (has('radio')) { const j = [4, 7, 10].indexOf(s); if (bar === 2 && j >= 0) { const n = this.note([0, 7, 12][j], 4); this.tone('sine', n, n, at, 0.3, 0.2) } if (bar === 3 && s === 8) this.hiss(at, STEP * 7, 0.3, 900, this.song, 5200) }
    // Arcade: quick arpeggio of an old machine.
    if (has('arcade') && bar % 2 === 1) { const n = this.note(chord + [0, third, 7, 12][s % 4], 4); this.tone('square', n, n, at, 0.045, 0.085) }
    // Sala: Tomy answers with a phrase that changes every eight bars.
    if (has('sala') && Math.floor(step / 64) % 2 === 1 && [0, 3, 6, 8, 11, 14].includes(s)) { const n = this.note(k.scale[(s * 2 + bar * 3 + Math.floor(step / 128)) % 5] + (s === 8 ? 12 : 0), 3); this.tone('sawtooth', n, n * (s === 14 ? 1.06 : 1), at, 0.22, 0.15); this.tone('triangle', n * 2, n * 2, at + STEP * 1.5, 0.12, 0.07) }
  }

  private effect(play: (at: number, out: GainNode) => void) { if (this.heard.effects && this.c && (this.timer || !(this.c instanceof AudioContext))) play(this.c.currentTime + 0.004, this.fx) }
  /** Goes up one note with every pile picked in a row. */
  coin() { this.effect((at, o) => { this.coins = at - this.coinAt < 1.6 ? Math.min(9, this.coins + 1) : 0; this.coinAt = at; const s = STYLES[this.city].scale, n = this.note(s[this.coins % 5] + 12 * Math.floor(this.coins / 5), 4); this.tone('triangle', n, n, at, 0.07, 0.2, o); this.tone('triangle', n * 1.5, n * 1.5, at + 0.055, 0.13, 0.2, o) }) }
  tap() { this.effect((at, o) => { const n = this.note(STYLES[this.city].scale[Math.floor(Math.random() * 5)], 3); this.tone('triangle', n, n, at, 0.11, 0.3, o); this.hiss(at, 0.015, 0.12, 3000, o) }) }
  buy() { this.effect((at, o) => { [0, 7, 12].forEach((n, i) => this.tone('square', this.note(n, 3), this.note(n, 3), at + i * 0.05, 0.1, 0.12, o)) }) }
  win() { this.effect((at, o) => { [0, 4, 7, 12, 16, 19].forEach((n, i) => this.tone('triangle', this.note(n, 3), this.note(n, 3), at + i * 0.065, 0.3, 0.12, o)) }) }
  fail() { this.effect((at, o) => { this.tone('sawtooth', 320, 210, at, 0.16, 0.14, o); this.tone('sawtooth', 240, 130, at + 0.15, 0.28, 0.14, o) }) }
  angry() { this.effect((at, o) => { this.tone('square', 190, 120, at, 0.09, 0.12, o); this.tone('square', 170, 90, at + 0.11, 0.14, 0.12, o); this.hiss(at, 0.22, 0.12, 700, o) }) }
  yawn() { this.effect((at, o) => { this.tone('sine', 520, 660, at, 0.2, 0.12, o); this.tone('sine', 640, 250, at + 0.2, 0.55, 0.12, o) }) }
  thud() { this.effect((at, o) => { this.tone('sine', 130, 40, at, 0.4, 0.22, o); this.tone('square', 700, 340, at, 0.09, 0.14, o); this.hiss(at, 0.05, 0.7, 2400, o); this.hiss(at, 0.3, 0.6, 700, o) }) }
  /** Hit of «Clava el ritmo» and of any right answer; `false` sounds dull. */
  hit(good = true) { this.effect((at, o) => { if (good) { this.hiss(at, 0.1, 1.5, 1900, o); this.tone('square', this.note(12, 3), this.note(12, 3), at, 0.09, 0.3, o) } else { this.tone('triangle', 170, 90, at, 0.12, 0.35, o) } }) }
  /** Always the same note for the same key, when Tomy plays it and when it is repeated. */
  key(k: number) { this.effect((at, o) => { const n = this.note([0, 4, 7, 12][k % 4], 3); this.tone('triangle', n, n, at, 0.32, 0.34, o); this.tone('square', n * 2, n * 2, at, 0.12, 0.05, o) }) }
  /** The dial: noise that clears as the station comes near. Null switches it off. */
  tuning(clean: number | null) {
    const c = this.c; if (!c) return
    if (clean === null) { const d = this.dial; if (d) { d.tone.gain.setTargetAtTime(0, c.currentTime, 0.04); d.dirt.gain.setTargetAtTime(0, c.currentTime, 0.04); const old = d; this.dial = null; setTimeout(() => { old.tone.disconnect(); old.dirt.disconnect(); try { old.pitch.stop() } catch { /* Already closed. */ } }, 300) } return }
    if (!this.dial) { const tone = c.createGain(), dirt = c.createGain(), pitch = c.createOscillator(), s = c.createBufferSource(), f = c.createBiquadFilter(); tone.gain.value = dirt.gain.value = 0; pitch.type = 'triangle'; pitch.frequency.value = this.note(12, 3); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.5; pitch.connect(tone).connect(this.fx); s.connect(f).connect(dirt).connect(this.fx); pitch.start(); s.start(); this.dial = { tone, dirt, pitch } }
    this.dial.tone.gain.setTargetAtTime(clean * clean * 0.22, c.currentTime, 0.03); this.dial.dirt.gain.setTargetAtTime((1 - clean) * 0.3, c.currentTime, 0.03); this.dial.pitch.frequency.setTargetAtTime(this.note(12, 3) * (1 + (1 - clean) * 0.12), c.currentTime, 0.03)
  }
  /** Something that grows, half a beat of nothing and in. Falls on a beat when there is music. */
  riser() {
    if (!this.c || !this.on) return
    const c = this.c, now = c.currentTime + 0.01, wait = this.toBeat() || BEAT, at = now + (wait < 0.42 ? wait + BEAT : wait), long = at - now, out = this.heard.effects ? this.fx : this.song
    this.dropAt = at - 0.001; this.hiss(now, long * 0.92, 0.32, 600, out, 9000, true); this.tone('sawtooth', 180, 1900, now, long * 0.94, 0.12, out)
    for (let i = 0; i < 6; i++) this.hiss(now + long * i / 6, 0.05, 0.12 + i * 0.05, 2200, out)
    this.tone('sine', 135, 38, at, 0.7, 0.32, out); this.tone('square', 900, 330, at, 0.16, 0.22, out); this.hiss(at, 1.4, 0.45, 5200, out, 1500); for (const n of [0, 7, 12, 19]) this.tone('sawtooth', this.note(n, 2), this.note(n, 2), at, 0.7, 0.1, out)
  }
}
