/**
 * Sonido del estudio, sintetizado en el navegador (sin archivos de audio):
 * un bucle suave distinto por espacio y efectos cortos. Arranca con el primer
 * toque, como piden los navegadores.
 */
type Style = { bpm: number; root: number; kick: number[]; hat: number[]; bass: number[]; chord: number[] }

const STYLES: Record<string, Style> = {
  music: { bpm: 122, root: 55, kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], bass: [0, 3, 7, 10], chord: [0, 3, 7] },
  sello: { bpm: 124, root: 49, kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], bass: [0, 0, 7, 5], chord: [0, 3, 10] },
  fashion: { bpm: 118, root: 58.27, kick: [0, 4, 8, 12], hat: [1, 3, 5, 7, 9, 11, 13, 15], bass: [0, 7, 12, 7], chord: [0, 4, 7] },
  video: { bpm: 96, root: 51.91, kick: [0, 7, 10], hat: [4, 12], bass: [0, 5], chord: [0, 4, 11] },
  print: { bpm: 110, root: 61.74, kick: [0, 8], hat: [4, 12], bass: [0, 7], chord: [0, 4, 7] },
  sala: { bpm: 90, root: 46.25, kick: [0, 10], hat: [4, 12], bass: [0, 5], chord: [0, 4, 9] },
  cocina: { bpm: 100, root: 65.41, kick: [0, 8], hat: [6, 14], bass: [0, 4], chord: [0, 4, 7] },
  envios: { bpm: 112, root: 55, kick: [0, 8], hat: [4, 12], bass: [0, 7], chord: [0, 5, 9] },
  seguridad: { bpm: 100, root: 43.65, kick: [0, 8], hat: [12], bass: [0, 1], chord: [0, 3, 6] },
}

export class StudioSound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private music: GainNode | null = null
  private timer = 0
  private step = 0
  private nextAt = 0
  on = true
  zone: string | null = "envios"

  /** Llamar desde un gesto del usuario. */
  unlock() {
    if (typeof window === "undefined") return
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      try {
        this.ctx = new Ctor()
      } catch {
        return
      }
      this.master = this.ctx.createGain()
      this.master.gain.value = this.on ? 0.6 : 0
      this.master.connect(this.ctx.destination)
      this.music = this.ctx.createGain()
      this.music.gain.value = 0.05
      this.music.connect(this.master)
    }
    if (this.ctx.state === "suspended") void this.ctx.resume()
    if (!this.timer) {
      this.nextAt = this.ctx.currentTime + 0.1
      this.timer = window.setInterval(() => this.schedule(), 90)
    }
  }

  setOn(on: boolean) {
    this.on = on
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(on ? 0.6 : 0, this.ctx.currentTime, 0.05)
  }

  /** Corta o devuelve solo la música; los efectos siguen sonando. */
  setMusic(on: boolean) {
    if (this.music && this.ctx) this.music.gain.setTargetAtTime(on ? 0.05 : 0, this.ctx.currentTime, 0.015)
  }

  /** Pausa todo (pestaña oculta). */
  suspend() {
    if (this.ctx && this.ctx.state === "running") void this.ctx.suspend()
  }

  resume() {
    if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume()
  }

  dispose() {
    if (this.timer) window.clearInterval(this.timer)
    this.timer = 0
    void this.ctx?.close()
    this.ctx = null
  }

  blip(freq: number, len = 0.12, type: OscillatorType = "triangle", gain = 0.12) {
    const ctx = this.ctx
    if (!ctx || !this.master || !this.on) return
    const t = ctx.currentTime
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = freq
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g)
    g.connect(this.master)
    o.start(t)
    o.stop(t + len + 0.02)
  }

  coin(step = 0) {
    const k = Math.pow(2, step / 12)
    this.blip(988 * k, 0.08, "square", 0.05)
    window.setTimeout(() => this.blip(1319 * k, 0.14, "square", 0.05), 70)
  }

  fanfare() {
    ;[523, 659, 784, 1047].forEach((f, i) => window.setTimeout(() => this.blip(f, 0.18, "triangle", 0.09), i * 90))
  }

  private schedule() {
    const ctx = this.ctx
    if (!ctx || !this.music) return
    const style = STYLES[this.zone ?? ""] ?? STYLES.envios!
    const sixteenth = 60 / style.bpm / 4
    while (this.nextAt < ctx.currentTime + 0.25) {
      const i = this.step % 16
      const t = this.nextAt
      if (style.kick.includes(i)) this.kick(t)
      if (style.hat.includes(i)) this.hat(t)
      if (i % 4 === 0) {
        const n = style.bass[(this.step / 4) % style.bass.length | 0] ?? 0
        this.tone(t, style.root * Math.pow(2, n / 12), sixteenth * 3, "sawtooth", 0.5, 380)
      }
      if (this.step % 32 === 0) {
        for (const n of style.chord) this.tone(t, style.root * 4 * Math.pow(2, n / 12), sixteenth * 30, "triangle", 0.18, 1600)
      }
      this.step++
      this.nextAt += sixteenth
    }
  }

  private tone(t: number, freq: number, len: number, type: OscillatorType, gain: number, cutoff: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const f = ctx.createBiquadFilter()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = freq
    f.type = "lowpass"
    f.frequency.value = cutoff
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(f)
    f.connect(g)
    g.connect(this.music!)
    o.start(t)
    o.stop(t + len + 0.05)
  }

  private kick(t: number) {
    const ctx = this.ctx!
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.setValueAtTime(130, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14)
    g.gain.setValueAtTime(0.9, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
    o.connect(g)
    g.connect(this.music!)
    o.start(t)
    o.stop(t + 0.22)
  }

  private hat(t: number) {
    const ctx = this.ctx!
    const len = 0.04
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length)
    const src = ctx.createBufferSource()
    const f = ctx.createBiquadFilter()
    const g = ctx.createGain()
    src.buffer = buffer
    f.type = "highpass"
    f.frequency.value = 7000
    g.gain.value = 0.25
    src.connect(f)
    f.connect(g)
    g.connect(this.music!)
    src.start(t)
  }
}
