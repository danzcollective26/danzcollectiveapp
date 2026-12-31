/**
 * El sonido del hotel, hecho en el navegador y sin archivos. Es propio, aparte del de Idle Studio: aquí la música
 * tiene que oírse en el altavoz de un móvil, así que el bajo lleva armónicos, el bombo un golpe seco y al final
 * hay un limitador para que muchos ruidos a la vez no revienten.
 */
type Paso = number | null
type Style = { bpm: number; root: number; kick: number[]; hat: number[]; open?: number[]; clap?: number[]; /** Semitonos por semicorchea, 16 o 32. */ bass: Paso[]; cut: number; /** Acordes por compás y en qué pasos suenan. */ chords: number[][]; stab: number[]; largo: number; /** Línea ácida de vez en cuando. */ acid?: Paso[] }
const _ = null
/** Bajo tranquilo: una nota por tiempo. */
const negras = (...n: number[]): Paso[] => n.flatMap((v) => [v, _, _, _])

const STYLES: Record<string, Style> = {
  // El Club: house de unos 124, bajo a contratiempo y acordes cortos
  club: { bpm: 124, root: 55, kick: [0, 4, 8, 12], hat: [0, 4, 6, 8, 12, 14], open: [2, 6, 10, 14], clap: [4, 12], bass: [_, _, 0, _, _, 0, 3, _, _, _, 0, _, 7, _, 10, _, _, _, 0, _, _, 0, 3, _, _, _, 5, _, 3, _, -2, _], cut: 900, chords: [[0, 3, 7, 10], [0, 3, 7, 10], [5, 8, 12, 15], [3, 7, 10, 14]], stab: [3, 6, 11], largo: 1.6 },
  // La Nave: techno de 134, bajo que rueda y poco más
  nave: { bpm: 134, root: 43.65, kick: [0, 4, 8, 12], hat: [1, 3, 5, 7, 9, 11, 13, 15], open: [2, 6, 10, 14], clap: [4, 12], bass: [_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 1], cut: 700, chords: [[0, 7, 13]], stab: [6], largo: 1, acid: [0, _, 12, _, 3, _, _, 0, _, 15, _, 0, 6, _, 12, _] },
  // salas de estar: despacio y con aire
  manager: { bpm: 92, root: 65.41, kick: [0, 10], hat: [4, 12], bass: [...negras(0, 0, 9, 7), ...negras(5, 5, 7, 7)], cut: 700, chords: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], stab: [0], largo: 13 },
  music: { bpm: 118, root: 55, kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12], bass: [0, _, _, 0, _, _, 12, _, 0, _, _, 0, _, 7, 10, _], cut: 900, chords: [[0, 3, 7, 10], [5, 8, 12, 15], [3, 7, 10, 14], [-2, 2, 5, 8]], stab: [0, 7], largo: 3 },
  sala: { bpm: 90, root: 46.25, kick: [0, 10], hat: [4, 12], bass: negras(0, 0, 5, 5), cut: 800, chords: [[0, 4, 9]], stab: [0], largo: 14 },
  fashion: { bpm: 118, root: 58.27, kick: [0, 4, 8, 12], hat: [1, 3, 5, 7, 9, 11, 13, 15], clap: [4, 12], bass: negras(0, 7, 12, 7), cut: 900, chords: [[0, 4, 7], [5, 9, 12]], stab: [2, 10], largo: 3 },
  video: { bpm: 96, root: 51.91, kick: [0, 7, 10], hat: [4, 12], clap: [4, 12], bass: negras(0, 0, 5, 5), cut: 800, chords: [[0, 4, 11], [5, 9, 12]], stab: [0], largo: 10 },
  cocina: { bpm: 100, root: 65.41, kick: [0, 8], hat: [6, 14], bass: negras(0, 4, 7, 4), cut: 800, chords: [[0, 4, 7]], stab: [2, 6], largo: 2 },
  seguridad: { bpm: 100, root: 43.65, kick: [0, 8], hat: [12], bass: negras(0, 0, 1, 1), cut: 800, chords: [[0, 3, 6]], stab: [0], largo: 14 },
}
/** Lo que dura medio tiempo en cada sala, para bailar a compás. */
export const medioTiempo = (zone: string) => 30_000 / (STYLES[zone] ?? STYLES.music!).bpm
const VOLUMEN = 0.4
/** Salas de estar, un poco por debajo de las de baile. */
const suave = (s: Style) => (s === STYLES.manager ? 0.7 : 1)

export class HotelSound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private music: GainNode | null = null
  private noise: AudioBuffer | null = null
  private timer = 0
  private step = 0
  private nextAt = 0
  /** Ahora mismo suena música: no la ha parado un juego ni la sala es de estar callados. */
  private playing = true
  on = true
  /** La música se puede quitar y dejar los efectos. */
  musica = true
  zone: string | null = "manager"

  /** Llamar desde un gesto. En iPhone, una llamada deja el sonido «interrumpido»: también se recupera aquí. */
  unlock() {
    if (typeof window === "undefined") return
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return
      try { this.ctx = new Ctor() } catch { return }
      this.wire(this.ctx)
    }
    if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {})
    if (!this.timer) { this.nextAt = this.ctx.currentTime + 0.1; this.timer = window.setInterval(() => this.schedule(), 90) }
  }
  private wire(ctx: AudioContext) {
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -9; limit.knee.value = 4; limit.ratio.value = 14; limit.attack.value = 0.003; limit.release.value = 0.14
    limit.connect(ctx.destination)
    this.master = ctx.createGain(); this.master.gain.value = this.on ? 0.6 : 0; this.master.connect(limit)
    this.music = ctx.createGain(); this.music.gain.value = this.sounding ? VOLUMEN : 0; this.music.connect(this.master)
    const len = Math.floor(ctx.sampleRate * 0.25), data = (this.noise = ctx.createBuffer(1, len, ctx.sampleRate)).getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  }
  private get sounding() { return this.playing && this.musica }
  /** Medios tiempos que lleva la música, para bailar con lo que de verdad suena; null, no suena. */
  latido(): number | null {
    const { ctx } = this
    if (!ctx || !this.on || !this.sounding || ctx.state !== "running" || !this.step) return null
    return (this.step - (this.nextAt - ctx.currentTime) / (60 / this.estilo.bpm / 4)) / 2
  }
  private get estilo() { return STYLES[this.zone ?? ""] ?? STYLES.manager! }
  private ramp(g: GainNode | null, v: number, t: number) { if (g && this.ctx) g.gain.setTargetAtTime(v, this.ctx.currentTime, t) }

  setOn(on: boolean) { this.on = on; this.ramp(this.master, on ? 0.6 : 0, 0.05) }
  setMusica(on: boolean) { this.musica = on; this.ramp(this.music, this.sounding ? VOLUMEN : 0, 0.05) }
  /** Corta o devuelve solo la música; los efectos siguen sonando. */
  setMusic(on: boolean) { this.playing = on; this.ramp(this.music, this.sounding ? VOLUMEN : 0, 0.015) }
  suspend() { if (this.ctx?.state === "running") void this.ctx.suspend() }
  resume() { if (this.ctx && this.ctx.state !== "running" && this.ctx.state !== "closed") void this.ctx.resume().catch(() => {}) }
  dispose() { if (this.timer) window.clearInterval(this.timer); this.timer = 0; void this.ctx?.close(); this.ctx = null }

  blip(freq: number, len = 0.12, type: OscillatorType = "triangle", gain = 0.12) {
    const ctx = this.ctx
    // con el reloj parado (una recreativa, una llamada) los ruidos se quedarían en cola y saldrían todos juntos al volver
    if (!ctx || !this.master || !this.on || ctx.state !== "running") return
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type; o.frequency.value = freq
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(this.master); o.start(t); o.stop(t + len + 0.02)
  }
  coin(step = 0) { const k = Math.pow(2, step / 12); this.blip(988 * k, 0.08, "square", 0.05); window.setTimeout(() => this.blip(1319 * k, 0.14, "square", 0.05), 70) }
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => window.setTimeout(() => this.blip(f, 0.18, "triangle", 0.09), i * 90)) }

  private schedule() {
    const ctx = this.ctx
    if (!ctx || !this.music) return
    // en silencio no se prepara nada: solo se deja el reloj listo para volver
    if (!this.on || !this.sounding || ctx.state !== "running") { this.nextAt = Math.max(this.nextAt, ctx.currentTime + 0.05); return }
    const s = this.estilo, k = suave(s), baile = s.kick.length > 3, paso = 60 / s.bpm / 4, hz = (n: number, oct = 1) => s.root * oct * Math.pow(2, n / 12)
    // tras una pausa larga se sigue desde ahora, sin soltar de golpe lo atrasado
    if (this.nextAt < ctx.currentTime - 0.2) this.nextAt = ctx.currentTime + 0.05
    while (this.nextAt < ctx.currentTime + 0.25) {
      const i = this.step % 16, bar = Math.floor(this.step / 16), t = this.nextAt
      // cada ocho compases, uno sin bombo para que se note cuando vuelve
      const hueco = s.kick.length > 3 && bar % 8 === 7 && i >= 8
      if (s.kick.includes(i) && !hueco) this.kick(t)
      if (s.hat.includes(i)) this.hiss(t, 0.035, 7000, 0.22)
      if (s.open?.includes(i)) this.hiss(t, 0.13, 6000, 0.2)
      if (s.clap?.includes(i)) { this.hiss(t, 0.11, 1300, 0.5); this.hiss(t + 0.012, 0.09, 1700, 0.3) }
      const b = s.bass[this.step % s.bass.length] ?? null
      if (b !== null) {
        const largo = paso * (baile ? 1.5 : 3.4)
        this.tone(t, hz(b), largo, "sawtooth", 0.5 * k, s.cut)
        // la misma nota más arriba: es lo que se oye del bajo en el altavoz de un móvil
        let alta = hz(b, 2); while (alta < 200) alta *= 2
        this.tone(t, alta, largo, "square", 0.16 * k, 2200)
      }
      if (s.stab.includes(i)) for (const n of s.chords[bar % s.chords.length]!) this.tone(t, hz(n, 4), paso * s.largo, s.largo > 5 ? "triangle" : "sawtooth", (s.largo > 5 ? 0.17 : 0.2) * k, s.largo > 5 ? 1800 : 1500 + 700 * Math.sin(bar / 3))
      const a = s.acid && bar % 16 >= 8 ? s.acid[i] ?? null : null
      if (a !== null) this.tone(t, hz(a, 4), paso * 0.9, "sawtooth", 0.26, 700 + 1500 * ((bar % 8) / 8), 9)
      this.step++; this.nextAt += paso
    }
  }
  private tone(t: number, freq: number, len: number, type: OscillatorType, gain: number, cutoff: number, q = 1) {
    const ctx = this.ctx!, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    o.type = type; o.frequency.value = freq; f.type = "lowpass"; f.Q.value = q
    f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(cutoff * 0.55, t + len)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(f).connect(g).connect(this.music!); o.start(t); o.stop(t + len + 0.05)
  }
  private kick(t: number) {
    const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11)
    g.gain.setValueAtTime(0.95, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24)
    o.connect(g).connect(this.music!); o.start(t); o.stop(t + 0.26)
    // el golpe medio y el chasquido son lo que se oye en un altavoz pequeño
    this.tone(t, 420, 0.07, "triangle", 0.7, 2500)
    this.hiss(t, 0.014, 1800, 0.45)
  }
  private hiss(t: number, len: number, hp: number, gain: number) {
    const ctx = this.ctx!, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    src.buffer = this.noise; f.type = "highpass"; f.frequency.value = hp
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    src.connect(f).connect(g).connect(this.music!); src.start(t, Math.random() * 0.1); src.stop(t + len + 0.01)
  }
}
