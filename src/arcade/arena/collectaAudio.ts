/** Collecta 2.0 sound: a tiny synthesized club loop that speeds up when the floor closes, plus short effects.
 * Original, generated in the browser with Web Audio: no files, no network, no protected music. */
export type CollectaSfx = 'drop' | 'blast' | 'pickup' | 'curse' | 'death' | 'tele' | 'throw' | 'closing' | 'revive' | 'win' | 'tag'
const SOUND_KEY = 'danz-collecta-sound-v1'
export function readSound(): boolean { try { return localStorage.getItem(SOUND_KEY) !== 'off' } catch { return true } }
export function saveSound(on: boolean) { try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off') } catch { /* in memory only */ } }

/** Collecta 2.1: each venue has its own groove (tempo, bass line, lead and hats); all original and synthesized. */
export type CollectaTheme = 'club' | 'almacen' | 'cabina' | 'barra' | 'taquillas' | 'backstage' | 'escenario' | 'ropero' | 'cocina' | 'parking'
type Groove = { bpm: number; bass: number[]; wave: OscillatorType; lead: number[]; leadWave: OscillatorType; hats: 'off' | 'eights' | 'shuffle'; kick: 'four' | 'broken' }
const GROOVES: Record<CollectaTheme, Groove> = {
  club: { bpm: 116, bass: [45, 45, 48, 45, 43, 43, 50, 48], wave: 'sawtooth', lead: [69, 72], leadWave: 'square', hats: 'off', kick: 'four' },
  almacen: { bpm: 124, bass: [40, 40, 40, 43, 40, 40, 38, 38], wave: 'square', lead: [64, 64, 67], leadWave: 'square', hats: 'eights', kick: 'four' },
  cabina: { bpm: 128, bass: [41, 44, 48, 44, 39, 43, 46, 43], wave: 'sawtooth', lead: [77, 80, 84], leadWave: 'sawtooth', hats: 'off', kick: 'four' },
  barra: { bpm: 104, bass: [43, 46, 50, 46, 41, 45, 48, 45], wave: 'triangle', lead: [67, 70, 74], leadWave: 'triangle', hats: 'shuffle', kick: 'broken' },
  taquillas: { bpm: 132, bass: [38, 38, 50, 38, 41, 41, 53, 41], wave: 'square', lead: [74, 77], leadWave: 'square', hats: 'eights', kick: 'four' },
  backstage: { bpm: 110, bass: [36, 36, 39, 36, 34, 34, 41, 39], wave: 'sawtooth', lead: [60, 63], leadWave: 'triangle', hats: 'shuffle', kick: 'broken' },
  escenario: { bpm: 126, bass: [47, 47, 50, 52, 45, 45, 48, 50], wave: 'sawtooth', lead: [71, 74, 76, 79], leadWave: 'square', hats: 'off', kick: 'four' },
  ropero: { bpm: 108, bass: [44, 44, 47, 49, 42, 42, 46, 47], wave: 'triangle', lead: [68, 71], leadWave: 'triangle', hats: 'shuffle', kick: 'broken' },
  cocina: { bpm: 136, bass: [42, 42, 45, 42, 40, 40, 47, 45], wave: 'square', lead: [78, 81], leadWave: 'square', hats: 'eights', kick: 'four' },
  parking: { bpm: 120, bass: [33, 33, 36, 33, 31, 31, 38, 36], wave: 'sawtooth', lead: [57, 60], leadWave: 'sawtooth', hats: 'off', kick: 'broken' },
}
const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export function createCollectaAudio() {
  let ctx: AudioContext | null = null, master: GainNode | null = null, timer = 0, enabled = readSound(), running = false
  let intensity = 0, step = 0, nextTime = 0, groove = GROOVES.club
  const ensure = () => {
    if (!enabled) return null
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      ctx = new Ctor(); master = ctx.createGain(); master.gain.value = .32; master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
    return ctx
  }
  const tone = (time: number, f: number, dur: number, type: OscillatorType, vol: number, slide?: number) => {
    if (!ctx || !master) return
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type; o.frequency.setValueAtTime(f, time); if (slide) o.frequency.exponentialRampToValueAtTime(slide, time + dur)
    g.gain.setValueAtTime(vol, time); g.gain.exponentialRampToValueAtTime(.0001, time + dur)
    o.connect(g); g.connect(master); o.start(time); o.stop(time + dur + .02)
  }
  const noise = (time: number, dur: number, vol: number, high = true) => {
    if (!ctx || !master) return
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate), data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain()
    src.buffer = buffer; filter.type = high ? 'highpass' : 'lowpass'; filter.frequency.value = high ? 6500 : 900
    g.gain.setValueAtTime(vol, time); g.gain.exponentialRampToValueAtTime(.0001, time + dur)
    src.connect(filter); filter.connect(g); g.connect(master); src.start(time)
  }
  const schedule = () => {
    if (!ctx || !running) return
    const bpm = groove.bpm + intensity * 34, sixteenth = 60 / bpm / 4
    while (nextTime < ctx.currentTime + .12) {
      const s = step % 16
      const kick = groove.kick === 'four' ? s % 4 === 0 : s === 0 || s === 6 || s === 10
      if (kick) tone(nextTime, 140, .22, 'sine', .9, 45)
      if (groove.hats === 'off' ? s % 4 === 2 : groove.hats === 'eights' ? s % 2 === 0 && s % 4 !== 0 : s % 4 === 3) noise(nextTime, .05, .22)
      if (s === 4 || s === 12) noise(nextTime, .09, .18, false)
      if (intensity > .5 && s % 2 === 1) noise(nextTime, .03, .12)
      if (s % 8 === 2 || s % 8 === 3) tone(nextTime, freq(groove.bass[Math.floor(step / 8) % groove.bass.length]), sixteenth * .9, groove.wave, .16)
      if (s === 14 && intensity > .2) tone(nextTime, freq(groove.lead[Math.floor(step / 16) % groove.lead.length]), .12, groove.leadWave, .07)
      nextTime += sixteenth; step++
    }
  }
  return {
    get enabled() { return enabled },
    setEnabled(on: boolean) { enabled = on; saveSound(on); if (!on) this.stop() },
    /** Call from a user gesture (play/resume) so mobile browsers allow audio. */
    start() { if (!ensure() || running || !ctx) return; running = true; nextTime = ctx.currentTime + .05; timer = window.setInterval(schedule, 40) },
    stop() { running = false; window.clearInterval(timer) },
    /** Switch the groove; takes effect on the next step so the beat never stutters. */
    setTheme(theme: CollectaTheme) { groove = GROOVES[theme] ?? GROOVES.club },
    setIntensity(value: number) { intensity = Math.max(0, Math.min(1, value)) },
    sfx(kind: CollectaSfx) {
      if (!enabled || !ctx || !master) return
      const t = ctx.currentTime
      if (kind === 'drop') tone(t, 220, .08, 'triangle', .3, 160)
      else if (kind === 'blast') { noise(t, .35, .5, false); tone(t, 90, .3, 'sine', .6, 40) }
      else if (kind === 'pickup') { tone(t, 660, .08, 'square', .12); tone(t + .07, 990, .12, 'square', .12) }
      else if (kind === 'curse') { tone(t, 300, .4, 'sawtooth', .12, 120) }
      else if (kind === 'death') { tone(t, 400, .5, 'sawtooth', .2, 60); noise(t, .4, .3, false) }
      else if (kind === 'tele') { tone(t, 300, .18, 'sine', .25, 1200) }
      else if (kind === 'throw') { tone(t, 500, .2, 'triangle', .18, 900) }
      else if (kind === 'closing') { for (let n = 0; n < 3; n++) tone(t + n * .22, 880, .16, 'square', .12, 660) }
      else if (kind === 'revive') { for (const [n, f] of [[0, 523], [1, 659], [2, 784]]) tone(t + n * .08, f, .14, 'triangle', .2) }
      else if (kind === 'win') { for (const [n, f] of [[0, 523], [1, 659], [2, 784], [3, 1047]]) tone(t + n * .1, f, .22, 'square', .14) }
      else if (kind === 'tag') { tone(t, 700, .1, 'square', .15, 350) }
    },
    dispose() { this.stop(); void ctx?.close().catch(() => {}); ctx = null; master = null },
  }
}
export type CollectaAudio = ReturnType<typeof createCollectaAudio>
