// An original synthesized practice loop. Real DANZ releases/stems are not included.
export class GrooveAudio {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private backing: GainNode | null = null
  private effects: GainNode | null = null
  /** Where tones and hats go: the loop while it is being written, the effects otherwise. */
  private bus: GainNode | null = null
  private volumes = { music: 1, effects: 1 }
  private noise: AudioBuffer | null = null
  private timer: ReturnType<typeof setInterval> | null = null
  // A full backing loop, independent of score. Song reconstruction is parked.
  private readonly levels = [.85, .75, .65, .65]
  private anchor = 0
  private step = 0
  private muted = false
  private generation = 0
  private closed = false
  private lastScratchAt = -1

  async start(elapsed: number, muted: boolean, backing = true) {
    const generation = ++this.generation
    if (this.closed) return null
    try {
      if (!this.context) {
        this.context = new AudioContext()
        this.master = this.context.createGain()
        const limiter = this.context.createDynamicsCompressor()
        limiter.threshold.value = -12; limiter.ratio.value = 10
        this.backing = this.context.createGain(); this.effects = this.context.createGain(); this.backing.gain.value = this.volumes.music; this.effects.gain.value = this.volumes.effects
        this.backing.connect(this.master); this.effects.connect(this.master); this.bus = this.effects
        this.master.connect(limiter); limiter.connect(this.context.destination)
        this.noise = this.context.createBuffer(1, this.context.sampleRate * .12, this.context.sampleRate)
        const data = this.noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
      }
      await this.context.resume()
      if (this.closed || generation !== this.generation) return null
      this.muted = muted; this.master!.gain.setValueAtTime(muted ? 0 : .42, this.context.currentTime)
      this.anchor = this.context.currentTime - elapsed / 1000 + .04
      this.step = Math.ceil(elapsed / 125)
      if (this.timer) clearInterval(this.timer)
      this.timer = backing ? setInterval(() => this.schedule(), 25) : null
      if (backing) this.schedule()
      return this.context.state === 'running'
    } catch { return false }
  }
  /** 0-1 each: the loop and the effects. */
  volume(music: number, effects: number) {
    this.volumes = { music, effects }; if (!this.context) return
    this.backing?.gain.setTargetAtTime(music, this.context.currentTime, .03); this.effects?.gain.setTargetAtTime(effects, this.context.currentTime, .03)
  }
  mute(value: boolean) {
    this.muted = value
    if (this.context && this.master) this.master.gain.setTargetAtTime(value ? 0 : .42, this.context.currentTime, .025)
  }
  pause() {
    this.generation++
    if (this.timer) clearInterval(this.timer)
    this.timer = null
    if (this.context && this.master) {
      this.master.gain.cancelScheduledValues(this.context.currentTime)
      this.master.gain.setValueAtTime(0, this.context.currentTime)
      void this.context.suspend().catch(() => {})
    }
  }
  destroy() { this.pause(); this.closed = true; if (this.context) void this.context.close().catch(() => {}) }
  private tone(time: number, frequency: number, length: number, volume: number, type: OscillatorType, end?: number) {
    if (!this.context || !this.master || volume <= 0) return
    const oscillator = this.context.createOscillator(), gain = this.context.createGain()
    oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, time)
    if (end) oscillator.frequency.exponentialRampToValueAtTime(end, time + length)
    gain.gain.setValueAtTime(.0001, time); gain.gain.exponentialRampToValueAtTime(volume, time + .006)
    gain.gain.exponentialRampToValueAtTime(.0001, time + length)
    oscillator.connect(gain); gain.connect(this.bus!); oscillator.start(time); oscillator.stop(time + length + .01)
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect() }
  }
  private hat(time: number, volume: number) {
    if (!this.context || !this.master || !this.noise || volume <= 0) return
    const source = this.context.createBufferSource(), filter = this.context.createBiquadFilter(), gain = this.context.createGain()
    source.buffer = this.noise; filter.type = 'highpass'; filter.frequency.value = 7000; gain.gain.value = volume
    source.connect(filter); filter.connect(gain); gain.connect(this.bus!); source.start(time)
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect() }
  }
  private schedule() { this.bus = this.backing; try { this.write() } finally { this.bus = this.effects } }
  private write() {
    const context = this.context
    if (!context || context.state !== 'running') return
    const until = context.currentTime - this.anchor + .085
    // Avoid catching up a suspended browser's complete audio backlog.
    this.step = Math.max(this.step, Math.floor((context.currentTime - this.anchor) / .125))
    for (let count = 0; this.step * .125 <= until && count < 8; count++, this.step++) {
      const time = Math.max(context.currentTime + .003, this.anchor + this.step * .125), beat = this.step % 16
      if (beat % 4 === 0) this.tone(time, 125, .18, .12 + this.levels[0] * .34, 'sine', 42)
      if (beat % 4 === 2) this.hat(time, .01 + this.levels[3] * .075)
      if (beat % 2 === 0 && this.levels[1] > 0) {
        const bass = [55, 55, 65.406, 48.999][Math.floor(this.step / 16) % 4]
        this.tone(time, bass * (beat === 14 ? 2 : 1), .18, this.levels[1] * .13, 'triangle')
      }
      if (beat % 4 === 1 && this.levels[2] > 0) {
        const note = [220, 261.626, 329.628, 293.665][Math.floor(this.step / 4) % 4]
        this.tone(time, note, .16, this.levels[2] * .08, 'triangle')
        this.tone(time, note * 1.5, .23, this.levels[2] * .025, 'sine')
      }
    }
  }
  /** Band-passed noise burst: the crack and the zip of a record. */
  private crack(time: number, length: number, from: number, to: number, volume: number, q = 1.2) {
    if (!this.context || !this.master || !this.noise || volume <= 0) return
    const source = this.context.createBufferSource(), filter = this.context.createBiquadFilter(), gain = this.context.createGain()
    source.buffer = this.noise; filter.type = 'bandpass'; filter.Q.value = q
    filter.frequency.setValueAtTime(from, time); if (to !== from) filter.frequency.exponentialRampToValueAtTime(to, time + length)
    gain.gain.setValueAtTime(volume, time); gain.gain.exponentialRampToValueAtTime(.0001, time + length)
    source.connect(filter); filter.connect(gain); gain.connect(this.bus!); source.start(time); source.stop(time + length + .01)
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect() }
  }
  /** A record snapping: vinyl crack + low thump + a scratch zip. Pitch climbs a semitone per combo step (up to +7). */
  slice(combo = 0, extra: { perfect?: boolean; multi?: number; onBeat?: boolean } = {}) {
    if (!this.context || this.muted) return
    const t = this.context.currentTime + .005, up = Math.pow(2, Math.min(7, Math.max(0, combo - 1)) / 12)
    this.crack(t, .025, 2400 * up, 2400 * up, .5)
    this.tone(t, 140, .07, .22, 'sine', 55)
    this.crack(t + .01, .09, 1800 * up, 600 * up, .22, 2)
    // Brass bell on a centred cut or on the beat.
    if (extra.perfect || extra.onBeat) { this.tone(t + .02, 1320 * up, .12, .07, 'triangle'); this.tone(t + .02, 1980 * up, .09, .025, 'sine') }
    // Multi-cut: a short three-note chord.
    if ((extra.multi ?? 0) > 1) [1, 1.26, 1.5].forEach((ratio, i) => this.tone(t + .03 + i * .025, 523.25 * ratio * up, .16, .05, 'triangle'))
  }
  /** The multiplier steps up (×2, ×3, ×4): a short brass stab. */
  level(multiplier: number) {
    if (!this.context || this.muted) return
    const t = this.context.currentTime + .005, base = [0, 0, 220, 261.63, 329.63][Math.min(4, multiplier)] || 220
    for (const cents of [-6, 6]) this.tone(t, base * Math.pow(2, cents / 1200), .18, .06, 'sawtooth')
    this.tone(t, base * 2, .14, .035, 'triangle')
  }
  scratch(direction: number) {
    if (this.context && !this.muted && this.context.currentTime - this.lastScratchAt >= .055) {
      this.lastScratchAt = this.context.currentTime
      this.tone(this.context.currentTime + .003, direction > 0 ? 170 : 700, .075, .08, 'sawtooth', direction > 0 ? 700 : 170)
    }
  }
  /** A miss: the needle drags across the record. */
  stumble() { if (this.context && !this.muted) { const t = this.context.currentTime + .005; this.tone(t, 220, .25, .07, 'sawtooth', 70); this.crack(t, .22, 900, 300, .12, .8) } }
}
