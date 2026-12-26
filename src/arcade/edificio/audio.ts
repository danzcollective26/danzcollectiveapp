/**
 * Music made in the browser, without audio files. Every floor adds its own part to the same loop, so the
 * building sounds fuller as it grows: kick, bass, hats, claps, blips, chords and lead.
 */
const STEP = 60 / 124 / 4
const ROOT = 55, SCALE = [0, 3, 5, 7, 10]
const note = (semitone: number, octave = 0) => ROOT * 2 ** (octave + semitone / 12)

export class BuildingAudio {
  private context: AudioContext | null = null
  private master!: GainNode; private song!: GainNode; private filter!: BiquadFilterNode; private noise!: AudioBuffer
  private step = 0; private next = 0; private timer = 0
  on = false
  /** Floors that play, from the ground up, and whether the DROP is on. */
  floors = 2; drop = false

  /** Browsers only allow it from a tap. */
  start() {
    if (this.on) return
    try {
      if (!this.context) {
        const c = this.context = new AudioContext(), limiter = c.createDynamicsCompressor()
        this.master = c.createGain(); this.song = c.createGain(); this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 3200
        this.song.gain.value = 0.42; this.song.connect(this.filter).connect(this.master); this.master.connect(limiter).connect(c.destination)
        this.noise = c.createBuffer(1, c.sampleRate / 2, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      }
      void this.context.resume(); this.master.gain.value = 0.7; this.on = true; this.next = this.context.currentTime + 0.06
      this.timer = window.setInterval(() => this.fill(), 60)
    } catch { this.on = false }
  }
  stop() { this.on = false; clearInterval(this.timer); if (this.context) { this.master.gain.value = 0; void this.context.suspend() } }
  dispose() { this.stop(); void this.context?.close(); this.context = null }

  private tone(type: OscillatorType, from: number, to: number, at: number, length: number, volume: number, out: AudioNode = this.song) {
    const c = this.context!, o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + length * 0.6)
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(volume, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + length); o.connect(g).connect(out); o.start(at); o.stop(at + length + 0.02)
  }
  private hiss(at: number, length: number, volume: number, frequency: number, out: AudioNode = this.song) {
    const c = this.context!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = frequency; f.Q.value = 0.8; g.gain.setValueAtTime(volume, at); g.gain.exponentialRampToValueAtTime(0.0001, at + length); s.connect(f).connect(g).connect(out); s.start(at, Math.random() * 0.2, length + 0.02)
  }
  private fill() {
    const c = this.context!; if (c.currentTime - this.next > 0.5) this.next = c.currentTime + 0.05
    this.filter.frequency.setTargetAtTime(this.drop ? 12000 : 2600 + this.floors * 500, c.currentTime, 0.12)
    while (this.next < c.currentTime + 0.16) { this.play(this.step, this.next); this.step = (this.step + 1) % 128; this.next += STEP }
  }
  private play(step: number, at: number) {
    const s = step % 16, bar = Math.floor(step / 16) % 4, chord = [0, 0, 8, 5][bar], loud = this.drop ? 1.25 : 1
    if (s % 4 === 0) this.tone('sine', 150, 44, at, 0.26, 0.95 * loud)
    if (this.floors > 1 && [2, 3, 6, 10, 11, 14].includes(s)) this.tone('sawtooth', note(chord + (s === 11 ? 7 : 0)), note(chord + (s === 11 ? 7 : 0)), at, 0.15, 0.2 * loud)
    if (this.floors > 2 && s % 4 === 2) this.hiss(at, 0.07, 0.2, 9000)
    if (this.floors > 2 && s % 2 === 1) this.hiss(at, 0.025, 0.07, 11000)
    if (this.floors > 3 && s % 8 === 4) { this.hiss(at, 0.13, 0.34, 1700); this.hiss(at + 0.012, 0.09, 0.2, 2300) }
    if (this.floors > 4 && [0, 3, 7, 10, 13].includes(s)) this.tone('square', note(SCALE[(s + bar * 2) % 5], 3), note(SCALE[(s + bar * 2) % 5], 3), at, 0.07, 0.05)
    if (this.floors > 5 && [0, 6, 12].includes(s)) for (const n of [0, 3, 7, 10]) this.tone('triangle', note(chord + n, 2), note(chord + n, 2), at, 0.3, 0.085)
    if ((this.floors > 6 || this.drop) && s % 2 === 0) { const n = SCALE[(Math.floor(s / 2) * 3 + bar) % 5]; this.tone('sawtooth', note(n, 3), note(n, 3), at, 0.11, this.drop ? 0.09 : 0.04) }
  }

  private effect(play: (at: number, out: GainNode) => void) { if (this.on && this.context) play(this.context.currentTime + 0.005, this.master) }
  coin() { this.effect((at, o) => { this.tone('triangle', 880, 880, at, 0.07, 0.09, o); this.tone('triangle', 1320, 1320, at + 0.06, 0.12, 0.09, o) }) }
  tap() { this.effect((at, o) => { const n = note(SCALE[Math.floor(Math.random() * 5)], 3); this.tone('triangle', n, n, at, 0.14, 0.16, o) }) }
  buy() { this.effect((at, o) => { [0, 7, 12].forEach((n, i) => this.tone('square', note(n, 3), note(n, 3), at + i * 0.05, 0.1, 0.07, o)) }) }
  milestone() { this.effect((at, o) => { [0, 3, 7, 12, 15, 19].forEach((n, i) => this.tone('triangle', note(n, 3), note(n, 3), at + i * 0.07, 0.35, 0.14, o)) }) }
  thud() { this.effect((at, o) => { this.tone('sine', 120, 30, at, 0.6, 0.9, o); this.hiss(at, 0.4, 0.35, 400, o) }) }
  riser() { this.effect((at, o) => { this.tone('sawtooth', 110, 1760, at, 0.7, 0.12, o); this.hiss(at, 0.7, 0.2, 5000, o); this.tone('sine', 130, 32, at + 0.6, 0.8, 0.9, o) }) }
}
