/** Collecta 2.0 sound: a tiny synthesized club loop that speeds up when the floor closes, plus short effects.
 * Original, generated in the browser with Web Audio: no files, no network, no protected music. */
export type CollectaSfx = 'drop' | 'blast' | 'pickup' | 'curse' | 'death' | 'tele' | 'throw' | 'closing' | 'revive' | 'win' | 'tag'
const SOUND_KEY = 'danz-collecta-sound-v1'
export function readSound(): boolean { try { return localStorage.getItem(SOUND_KEY) !== 'off' } catch { return true } }
export function saveSound(on: boolean) { try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off') } catch { /* in memory only */ } }

const BASS = [45, 45, 48, 45, 43, 43, 50, 48] // MIDI notes, A minor-ish line, one per half bar
const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export function createCollectaAudio() {
  let ctx: AudioContext | null = null, master: GainNode | null = null, timer = 0, enabled = readSound(), running = false
  let intensity = 0, step = 0, nextTime = 0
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
    const bpm = 116 + intensity * 34, sixteenth = 60 / bpm / 4
    while (nextTime < ctx.currentTime + .12) {
      const s = step % 16
      if (s % 4 === 0) tone(nextTime, 140, .22, 'sine', .9, 45)
      if (s % 4 === 2) noise(nextTime, .05, .22)
      if (intensity > .5 && s % 2 === 1) noise(nextTime, .03, .12)
      if (s % 8 === 2 || s % 8 === 3) tone(nextTime, freq(BASS[Math.floor(step / 8) % BASS.length]), sixteenth * .9, 'sawtooth', .16)
      if (s === 14 && intensity > .2) tone(nextTime, freq(69 + (Math.floor(step / 16) % 2) * 3), .12, 'square', .07)
      nextTime += sixteenth; step++
    }
  }
  return {
    get enabled() { return enabled },
    setEnabled(on: boolean) { enabled = on; saveSound(on); if (!on) this.stop() },
    /** Call from a user gesture (play/resume) so mobile browsers allow audio. */
    start() { if (!ensure() || running || !ctx) return; running = true; nextTime = ctx.currentTime + .05; timer = window.setInterval(schedule, 40) },
    stop() { running = false; window.clearInterval(timer) },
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
