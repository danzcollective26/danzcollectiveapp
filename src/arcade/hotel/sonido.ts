/**
 * El sonido del hotel, hecho en el navegador y sin archivos. Es propio, aparte del de Idle Studio: aquí la música
 * tiene que oírse en el altavoz de un móvil, así que el bajo lleva armónicos, el bombo un golpe seco y al final
 * hay un limitador para que muchos ruidos a la vez no revienten. Las notas están en musica.ts y el fondo de cada sala, en ambiente.ts.
 */
import { AMBIENTES, type Ambiente, type Capa } from "./ambiente.ts"
import type { Aviso } from "./avisos.ts"
import { enPaso, estiloDe, primerPaso, retraso, type Nivel, type Suceso } from "./musica.ts"
import { suena, type Ruido } from "./ruidos.ts"
import type { RoomId } from "./salas.ts"
import type { Silaba } from "./voces.ts"
export { medioTiempo } from "./musica.ts"

export const VOLUMEN = 0.4, MAESTRO = 0.6
/** Cuánto suena el fondo de la sala. */
const FONDO = 0.5
/** De una sala a otra: baja una música y entra la otra en el primer golpe. */
const BAJA = 0.3, SUBE = 0.6

// ---------- lo que se oye, pieza a pieza ----------
/** El limitador de la salida. */
export function limitador(ctx: BaseAudioContext) {
  const l = ctx.createDynamicsCompressor()
  l.threshold.value = -9; l.knee.value = 4; l.ratio.value = 14; l.attack.value = 0.003; l.release.value = 0.14
  l.connect(ctx.destination)
  return l
}
/** Tres segundos de ruido: para platos, olas y murmullos sin que se note que se repite. */
export function siseo(ctx: BaseAudioContext) {
  const len = Math.floor(ctx.sampleRate * 3), b = ctx.createBuffer(1, len, ctx.sampleRate), data = b.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  return b
}
function tono(ctx: BaseAudioContext, out: AudioNode, t: number, freq: number, len: number, type: OscillatorType, gain: number, cutoff: number, q = 1) {
  const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  o.type = type; o.frequency.value = freq; f.type = "lowpass"; f.Q.value = q
  f.frequency.setValueAtTime(cutoff, t); f.frequency.exponentialRampToValueAtTime(cutoff * 0.55, t + len)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + len + 0.05)
}
function aire(ctx: BaseAudioContext, ruido: AudioBuffer, out: AudioNode, t: number, len: number, hp: number, gain: number) {
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  src.buffer = ruido; f.type = "highpass"; f.frequency.value = hp
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  src.connect(f).connect(g).connect(out); src.start(t, Math.random() * 2); src.stop(t + len + 0.01)
}
function bombo(ctx: BaseAudioContext, ruido: AudioBuffer, out: AudioNode, t: number, vol: number) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11)
  g.gain.setValueAtTime(0.95 * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24)
  o.connect(g).connect(out); o.start(t); o.stop(t + 0.26)
  // el golpe medio y el chasquido son lo que se oye en un altavoz pequeño
  tono(ctx, out, t, 420, 0.07, "triangle", 0.7 * vol, 2500)
  aire(ctx, ruido, out, t, 0.014, 1800, 0.45 * vol)
}
export function toca(ctx: BaseAudioContext, ruido: AudioBuffer, out: AudioNode, t: number, s: Suceso) {
  if (s.que === "bombo") bombo(ctx, ruido, out, t, s.vol)
  else if (s.que === "aire") aire(ctx, ruido, out, t, s.len, s.hp, s.vol)
  else tono(ctx, out, t, s.hz, s.len, s.tipo, s.vol, s.corte, s.q)
}
/** Un tono corto. Los graves llevan un toque más arriba: sin él, en un móvil no se oyen. */
export function pitido(ctx: BaseAudioContext, out: AudioNode, t: number, freq: number, len: number, type: OscillatorType, gain: number) {
  const uno = (hz: number, dura: number, vol: number) => {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type; o.frequency.value = hz
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura)
    o.connect(g).connect(out); o.start(t); o.stop(t + dura + 0.02)
  }
  uno(freq, len, gain)
  if (freq < 200 && (type === "sine" || type === "triangle")) { let alta = freq; while (alta < 420) alta *= 2; uno(alta, Math.min(len, 0.08), gain * 0.5) }
}
/** Una capa del fondo, sonando hasta que se pare. */
export function capa(ctx: BaseAudioContext, ruido: AudioBuffer, out: AudioNode, c: Capa): AudioScheduledSourceNode[] {
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), all: AudioScheduledSourceNode[] = [src]
  src.buffer = ruido; src.loop = true; f.type = c.filtro; f.frequency.value = c.hz; f.Q.value = c.q
  let fin: AudioNode = src.connect(f)
  for (const [hz, hondo] of c.vaiven ?? []) {
    // entre 1 y 1 menos «hondo»
    const g = ctx.createGain(), o = ctx.createOscillator(), k = ctx.createGain()
    g.gain.value = 1 - hondo / 2; o.frequency.value = hz; k.gain.value = hondo / 2
    o.connect(k).connect(g.gain); o.start(); all.push(o); fin = fin.connect(g)
  }
  const v = ctx.createGain(); v.gain.value = c.vol; fin.connect(v).connect(out)
  src.start(0, Math.random() * 2)
  return all
}

/** De qué está hecho lo que se pisa. */
export type Pisada = "madera" | "duro" | "hierba" | "arena"

export class HotelSound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private music: GainNode | null = null
  /** Cada música tiene su propia salida: así una se va mientras entra la siguiente. */
  private pista: GainNode | null = null
  private fondo: GainNode | null = null
  private suenan: AudioScheduledSourceNode[] = []
  private noise: AudioBuffer | null = null
  private timer = 0
  private step = 0
  private nextAt = 0
  private suelto = 0
  private room: RoomId | null = null
  private kart: { o: OscillatorNode; f: BiquadFilterNode; g: GainNode } | null = null
  private hablaAt = 0
  private pisaAt = 0
  private pie = false
  /** Ahora mismo suena música: no la ha parado un juego ni la sala es de estar callados. */
  private playing = true
  private style: string = "manager"
  nivel: Nivel = "libre"
  on = true
  /** La música se puede quitar y dejar los efectos. */
  musica = true

  get zone() { return this.style }
  /** Cambia de música. La que sonaba baja y la nueva entra en el golpe siguiente. */
  set zone(z: string) {
    if (!z || z === this.style) return
    const antes = 60 / estiloDe(this.style).bpm
    this.style = z; this.step = primerPaso(z)
    const { ctx } = this
    if (!ctx || !this.music) return
    const now = ctx.currentTime, vieja = this.pista
    let entra = now + 0.05
    if (vieja && this.sounding && ctx.state === "running") {
      // `nextAt` va por semicorcheas: se busca el primer tiempo que deje sitio a la bajada
      entra = this.nextAt; while (entra < now + BAJA) entra += antes
      vieja.gain.setTargetAtTime(0, now, BAJA / 4)
      window.setTimeout(() => vieja.disconnect(), 2500)
    } else vieja?.disconnect()
    this.pista = this.salida(entra)
    this.nextAt = entra
  }
  private salida(desde: number) {
    const g = this.ctx!.createGain()
    g.gain.setValueAtTime(0.25, desde); g.gain.linearRampToValueAtTime(1, desde + SUBE)
    g.connect(this.music!)
    return g
  }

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
    this.noise = siseo(ctx)
    this.master = ctx.createGain(); this.master.gain.value = this.on ? MAESTRO : 0; this.master.connect(limitador(ctx))
    this.music = ctx.createGain(); this.music.gain.value = this.sounding ? VOLUMEN : 0; this.music.connect(this.master)
    this.step = primerPaso(this.style); this.pista = this.salida(ctx.currentTime)
    if (this.room) this.ambienta(this.room)
  }
  private get sounding() { return this.playing && this.musica }
  /** Medios tiempos que lleva la música, para bailar con lo que de verdad suena; null, no suena. */
  latido(): number | null {
    const { ctx } = this
    if (!ctx || !this.on || !this.sounding || ctx.state !== "running") return null
    const v = this.step - (this.nextAt - ctx.currentTime) / (60 / estiloDe(this.style).bpm / 4)
    return v < 0 ? null : v / 2
  }
  private ramp(g: GainNode | null, v: number, t: number) { if (g && this.ctx) g.gain.setTargetAtTime(v, this.ctx.currentTime, t) }

  setOn(on: boolean) { this.on = on; this.ramp(this.master, on ? MAESTRO : 0, 0.05) }
  setMusica(on: boolean) { this.musica = on; this.ramp(this.music, this.sounding ? VOLUMEN : 0, 0.05) }
  /** Corta o devuelve solo la música; los efectos siguen sonando. */
  setMusic(on: boolean) { this.playing = on; this.ramp(this.music, this.sounding ? VOLUMEN : 0, 0.015) }
  suspend() { if (this.ctx?.state === "running") void this.ctx.suspend() }
  resume() { if (this.ctx && this.ctx.state !== "running" && this.ctx.state !== "closed") void this.ctx.resume().catch(() => {}) }
  dispose() { if (this.timer) window.clearInterval(this.timer); this.timer = 0; void this.ctx?.close(); this.ctx = null }
  /** El reloj del sonido anda. Parado (una recreativa, una llamada), los ruidos se quedarían en cola y saldrían todos juntos al volver. */
  private get vivo() { return this.ctx && this.master && this.on && this.ctx.state === "running" ? this.ctx : null }

  // ---------- efectos ----------
  blip(freq: number, len = 0.12, type: OscillatorType = "triangle", gain = 0.12) { const ctx = this.vivo; if (ctx) pitido(ctx, this.master!, ctx.currentTime, freq, len, type, gain) }
  coin(step = 0) { const k = Math.pow(2, step / 12); this.blip(988 * k, 0.08, "square", 0.05); window.setTimeout(() => this.blip(1319 * k, 0.14, "square", 0.05), 70) }
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => window.setTimeout(() => this.blip(f, 0.18, "triangle", 0.09), i * 90)) }
  aviso(a: Aviso) {
    if (a === "cuenta") this.blip(587, 0.12, "square", 0.08)
    if (a === "ya") { this.blip(1175, 0.32, "square", 0.07); this.blip(784, 0.32, "triangle", 0.1) }
    if (a === "tic") this.blip(1250, 0.04, "square", 0.1)
    if (a === "tac") { this.blip(440, 0.06, "square", 0.09); this.blip(220, 0.08, "triangle", 0.12) }
    if (a === "prisa") this.blip(988, 0.09, "square", 0.09)
  }
  /** Un goterón de pintura: cada baldosa, un poco distinto. */
  gota() { const k = 0.9 + Math.random() * 0.35; this.blip(520 * k, 0.05, "sine", 0.08); window.setTimeout(() => this.blip(830 * k, 0.06, "sine", 0.07), 35) }
  campana() { this.blip(1568, 0.5, "sine", 0.12); this.blip(2349, 0.4, "sine", 0.06) }
  paso(donde: Pisada) {
    const ctx = this.vivo
    if (!ctx || ctx.currentTime - this.pisaAt < 0.17) return
    this.pisaAt = ctx.currentTime; this.pie = !this.pie
    const t = ctx.currentTime, k = this.pie ? 1 : 0.88
    if (donde === "arena") aire(ctx, this.noise!, this.master!, t, 0.09, 1500 * k, 0.035)
    else if (donde === "hierba") aire(ctx, this.noise!, this.master!, t, 0.06, 2600 * k, 0.03)
    else { tono(ctx, this.master!, t, (donde === "madera" ? 300 : 520) * k, 0.05, "triangle", donde === "madera" ? 0.1 : 0.055, 1500); aire(ctx, this.noise!, this.master!, t, 0.02, 1800, 0.02) }
  }
  /** El motor de tu kart, de 0 a 1. Sin kart, null. */
  motor(v: number | null) {
    const ctx = this.vivo
    if (v === null || !ctx) { const k = this.kart; if (k && this.ctx) { this.kart = null; k.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06); k.o.stop(this.ctx.currentTime + 0.4) } return }
    if (!this.kart) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain()
      o.type = "sawtooth"; f.type = "lowpass"; f.Q.value = 3; g.gain.value = 0
      o.connect(f).connect(g).connect(this.master!); o.start(); this.kart = { o, f, g }
    }
    const { o, f, g } = this.kart, t = ctx.currentTime
    o.frequency.setTargetAtTime(62 + v * 130, t, 0.05); f.frequency.setTargetAtTime(500 + v * 1300, t, 0.05); g.gain.setTargetAtTime(0.035 + v * 0.045, t, 0.08)
  }
  /** Un murmullo. `cerca` va de 0 a 1. Nunca dos a la vez. */
  habla(list: Silaba[], cerca: number) {
    const ctx = this.vivo
    if (!ctx || cerca <= 0 || ctx.currentTime < this.hablaAt) return
    const t0 = ctx.currentTime + 0.01
    for (const s of list) {
      const t = t0 + s.cuando, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain()
      o.type = s.tipo; o.frequency.setValueAtTime(s.hz * 1.04, t); o.frequency.linearRampToValueAtTime(s.hz, t + s.len)
      f.type = "bandpass"; f.Q.value = 2.2; f.frequency.setValueAtTime(s.formante * 0.7, t); f.frequency.linearRampToValueAtTime(s.formante, t + s.len * 0.4)
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime((s.tipo === "square" ? 0.1 : 0.16) * cerca, t + 0.02); g.gain.linearRampToValueAtTime(0.0001, t + s.len)
      o.connect(f).connect(g).connect(this.master!); o.start(t); o.stop(t + s.len + 0.02)
    }
    const last = list.at(-1)
    if (last) this.hablaAt = t0 + last.cuando + last.len + 0.15
  }
  ascensor() { this.blip(1047, 0.35, "sine", 0.12); window.setTimeout(() => { this.blip(784, 0.5, "sine", 0.12); const ctx = this.vivo; if (ctx) tono(ctx, this.master!, ctx.currentTime, 190, 0.35, "sawtooth", 0.05, 900) }, 170) }
  /** El metro: traqueteo que se frena y puertas. Devuelve cómo callarlo si se baja antes. */
  metro(): () => void {
    const ctx = this.vivo
    if (!ctx) return () => {}
    const t = ctx.currentTime, out = ctx.createGain()
    out.connect(this.master!)
    const r = capa(ctx, this.noise!, out, { filtro: "bandpass", hz: 420, q: 0.6, vol: 0.45 })
    out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(1, t + 0.25); out.gain.setValueAtTime(1, t + 1.1); out.gain.linearRampToValueAtTime(0.12, t + 1.7); out.gain.setValueAtTime(1, t + 1.75)
    for (const n of r) n.stop(t + 1.72)
    // las juntas de la vía, cada vez más espaciadas
    for (let at = 0.1, hueco = 0.2; at < 1.6; at += hueco, hueco *= 1.14) for (const d of [0, 0.07]) tono(ctx, out, t + at + d, 340, 0.05, "triangle", 0.2, 1400)
    tono(ctx, out, t + 1.1, 1700, 0.6, "sine", 0.02, 3000)
    for (const [d, hz] of [[1.85, 784], [2.05, 659]] as const) tono(ctx, out, t + d, hz, 0.3, "sine", 0.12, 3000)
    return () => { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.04); window.setTimeout(() => out.disconnect(), 400) }
  }

  // ---------- el fondo de la sala ----------
  ambienta(room: RoomId) {
    const { ctx } = this, igual = room === this.room && this.fondo
    this.room = room
    if (igual || !ctx || !this.master) return
    const vieja = this.fondo, suenan = this.suenan, a = AMBIENTES[room], t = ctx.currentTime
    if (vieja) { vieja.gain.setTargetAtTime(0, t, 0.12); for (const n of suenan) n.stop(t + 0.7); window.setTimeout(() => vieja.disconnect(), 2500) }
    this.fondo = null; this.suenan = []
    if (!a) return
    this.fondo = ctx.createGain(); this.fondo.gain.setValueAtTime(0, t); this.fondo.gain.linearRampToValueAtTime(FONDO, t + 1.2); this.fondo.connect(this.master)
    this.suenan = a.capas.flatMap((c) => capa(ctx, this.noise!, this.fondo!, c))
    this.suelto = t + this.espera(a)
  }
  private espera(a: Ambiente) { const [min, max] = a.sueltos?.cada ?? [1e9, 1e9]; return min + Math.random() * (max - min) }
  /** Algo suena a lo lejos. */
  private lejos(r: Ruido, vol: number) {
    const ctx = this.ctx!, f = ctx.createBiquadFilter(), g = ctx.createGain()
    f.type = "lowpass"; f.frequency.value = 2200; g.gain.value = vol
    f.connect(g).connect(this.fondo!)
    suena({ blip: (hz, len = 0.12, tipo = "triangle", v = 0.12) => { const c = this.vivo; if (c) pitido(c, f, c.currentTime, hz, len, tipo, v) } }, r)
  }

  private schedule() {
    const ctx = this.ctx
    if (!ctx || !this.music) return
    if (this.vivo && this.room && ctx.currentTime > this.suelto) { const a = AMBIENTES[this.room]; if (a?.sueltos) this.lejos(a.sueltos.ruidos[Math.floor(Math.random() * a.sueltos.ruidos.length)]!, a.sueltos.vol); this.suelto = ctx.currentTime + (a ? this.espera(a) : 1e9) }
    // en silencio no se prepara nada: solo se deja el reloj listo para volver
    if (!this.on || !this.sounding || ctx.state !== "running") { this.nextAt = Math.max(this.nextAt, ctx.currentTime + 0.05); return }
    const paso = 60 / estiloDe(this.style).bpm / 4
    // tras una pausa larga se sigue desde ahora, sin soltar de golpe lo atrasado
    if (this.nextAt < ctx.currentTime - 0.2) this.nextAt = ctx.currentTime + 0.05
    while (this.nextAt < ctx.currentTime + 0.25) {
      const t = this.nextAt + retraso(this.style, this.step) * paso
      for (const s of enPaso(this.style, this.step, this.nivel)) toca(ctx, this.noise!, this.pista!, t, s)
      this.step++; this.nextAt += paso
    }
  }
}
