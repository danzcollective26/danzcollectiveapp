/**
 * DANZ PINBALL · synthesized sound. The machine (steel ball, coils, rubber, ramps) and the music of each venue are
 * made in the browser with Web Audio: no recorded or protected music, nothing downloaded or cached.
 * Mixed for phone speakers: everything important sits above 180 Hz. Four buses meet in a limiter: the machine leads,
 * prizes sit just under it and the music stays behind and steps back when something is called out. Prizes are heard one
 * after another (cues.ts), so a shot that wins three things sounds like three things.
 */
import { CUE_LEN, line, nextCue, quiet } from './cues'
import type { GameEvent, HitKind } from './scoring'
import type { SoundMode } from './settings'
import type { TableId } from './tables'

/** What is going on, for the music: each step adds a layer on the next bar. */
export type Scene = { table: TableId; bpm: number; level: number; launch: boolean; mode: boolean; multi: boolean; boss: boolean; final: boolean }
export type Material = 'wall' | 'post' | 'rubber' | 'flipper' | 'target' | 'ball' | 'floor'
export interface PinballAudio {
  hit(kind: HitKind, index?: number): void
  /** Everything one shot set off, the most important first. */
  events(list: readonly GameEvent[]): void
  contact(material: Material, force: number, x: number): void
  roll(floor: number, ramp: number, x: number): void
  flipper(down: boolean): void
  launch(power: number): void
  saucerKick(): void
  nudge(): void
  drain(): void
  scene(next: Scene): void
  setMode(mode: SoundMode): void
  /** Music and machine on. Call it from a tap: phones only start sound inside one. */
  start(): void
  /** Everything silent: pause, menu or the app in the background. */
  stop(): void
  /** Beats of the music since it started, or null without music, so the lights can follow what is heard. */
  beats(): number | null
  close(): void
}

/** Sixteen steps a bar. `bass` are semitones from the root or null; the strings mark hits with x. */
type Groove = { root: number; bass: (number | null)[][]; wave: OscillatorType; kick: string; hat: string; clap: string; perc: string; percHz: number[]; lead: (number | null)[]; stab: number[] }
const o = null
const GROOVES: Record<TableId, Groove> = {
  // El Antro: house of a small club, off-beat bass and an organ stab.
  antro: { root: 110, wave: 'square', kick: 'x...x...x...x...', hat: '..x...x...x...x.', clap: '....x.......x...', perc: '...x..x....x..x.', percHz: [420, 420], stab: [0, 3, 7, 10],
    bass: [[o, o, 0, o, o, o, 0, 0, o, o, 0, o, o, 3, o, 5], [o, o, 0, o, o, o, 0, 0, o, o, -2, o, o, -2, o, 3]], lead: [12, o, o, 15, o, o, 10, o, 12, o, o, 7, o, 10, o, o] },
  // Amazonia: tribal, toms running under the kick and a wooden pluck.
  amazonia: { root: 98, wave: 'triangle', kick: 'x...x...x...x..x', hat: '..x...x...x...xx', clap: '............x...', perc: 'x..x..x.x..x.xx.', percHz: [210, 280, 340], stab: [0, 5, 7],
    bass: [[0, o, o, 0, o, o, 0, o, o, o, 0, o, 3, o, o, o], [0, o, o, 0, o, o, 5, o, o, o, 3, o, 0, o, o, o]], lead: [o, 12, o, o, 17, o, 15, o, o, 12, o, 10, o, o, 15, o] },
  // Shangó: techno, a rolling low line and a dry siren.
  shango: { root: 104, wave: 'sawtooth', kick: 'x...x...x...x...', hat: '..x...x...x...x.', clap: '....x.......x..x', perc: '.xx..xx..xx..xx.', percHz: [900, 700], stab: [0, 1, 7],
    bass: [[o, 0, 0, 0, o, 0, 0, 0, o, 0, 0, 0, o, 0, 1, 0], [o, 0, 0, 0, o, 0, 0, 0, o, 0, 0, 3, o, 3, 1, 0]], lead: [0, o, 12, o, o, 0, o, 13, o, o, 12, o, 0, o, o, 8] },
  jokano: { root: 110, wave: 'square', kick: 'x...x...x...x...', hat: '..x...x...x...x.', clap: '....x.......x...', perc: '................', percHz: [400], stab: [0, 3, 7],
    bass: [[o, 0, o, 0, o, 3, o, 0, o, 0, o, 5, o, 3, o, -2]], lead: [12, o, o, 10, o, o, 7, o, 12, o, o, 15, o, o, 10, o] },
}
const LEVELS = { machine: 1, prize: 0.8, music: 0.4 }
const SCALE = [0, 3, 5, 7, 10, 12, 15]

export function createPinballAudio(initial: SoundMode = 'all'): PinballAudio {
  type Ctor = typeof AudioContext
  const AC: Ctor | undefined = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext)
  type Rig = { ctx: AudioContext; out: GainNode; machine: GainNode; prize: GainNode; music: GainNode; noise: AudioBuffer; floor: { gain: GainNode; filter: BiquadFilterNode; pan: StereoPannerNode | null }; ramp: GainNode }
  let rig: Rig | null = null, sound = initial, on = false, timer = 0, retry = 0, popStep = 0
  let now: Scene = { table: 'antro', bpm: 126, level: 1, launch: true, mode: false, multi: false, boss: false, final: false }, playing = now
  let step = 0, nextAt = 0, beatAt = 0, beatCount = 0
  const last = new Map<string, number>(); let voices: number[] = []
  /** Prizes waiting to be heard, the output of the one sounding, and how many jackpots this multiball has given. */
  let cues = quiet(), cueOut: GainNode | null = null, playingOut: GainNode | null = null, jackpots = 0

  const build = (): Rig | null => {
    if (!AC) return null
    try {
      // On iPhone the machine respects the silent switch and does not stop the player's own music.
      try { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = 'ambient' } catch { /* Optional. */ }
      const ctx = new AC(), gain = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -6; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.12; limit.knee.value = 4; limit.connect(ctx.destination)
      const out = gain(sound === 'off' ? 0 : 0.8, limit)
      const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = noise.getChannelData(0); let seed = 99991
      for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1 }
      const machine = gain(LEVELS.machine, out), prize = gain(LEVELS.prize, out), music = gain(sound === 'all' ? LEVELS.music : 0, out)
      // The ball rolling on wood, and on wire: two loops that are always there, opened by the speed of the ball.
      const loop = (type: BiquadFilterType, hz: number, q: number, to: AudioNode) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = gain(0, to); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; s.connect(f).connect(g); s.start(); return { gain: g, filter: f } }
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; pan?.connect(machine)
      return { ctx, out, machine, prize, music, noise, floor: { ...loop('bandpass', 300, 0.8, pan ?? machine), pan }, ramp: loop('bandpass', 2400, 6, machine).gain }
    } catch { return null }
  }
  const ensure = () => {
    if (!rig) rig = build()
    const r = rig; if (!r) return null
    // 'interrupted' is what an iPhone says after a call; only 'running' makes sound.
    if (on && r.ctx.state !== 'running') void r.ctx.resume().catch(() => {})
    return r
  }
  const live = () => on && sound !== 'off' ? ensure() : null

  type Out = 'machine' | 'prize' | 'music'
  const env = (r: Rig, bus: Out, t: number, vol: number, dur: number, attack: number, x?: number) => {
    const to = bus === 'prize' && cueOut ? cueOut : r[bus], g = r.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0004, t + attack + dur)
    if (x !== undefined && r.ctx.createStereoPanner) { const p = r.ctx.createStereoPanner(); p.pan.value = Math.max(-0.4, Math.min(0.4, (x - 164) / 400)); g.connect(p).connect(to) } else g.connect(to)
    return g
  }
  const tone = (bus: Out, from: number, to: number, dur: number, vol: number, type: OscillatorType = 'sine', at = 0, x?: number, cut = 0) => {
    const r = live(); if (!r) return
    const t = Math.max(at, r.ctx.currentTime), osc = r.ctx.createOscillator(), g = env(r, bus, t, vol, dur, 0.002, x)
    osc.type = type; osc.frequency.setValueAtTime(from, t); if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur)
    if (cut) { const f = r.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, cut * 0.35), t + dur); f.Q.value = 4; osc.connect(f).connect(g) } else osc.connect(g)
    osc.start(t); osc.stop(t + dur + 0.05)
  }
  const hiss = (bus: Out, hz: number, q: number, dur: number, vol: number, at = 0, x?: number, to = hz) => {
    const r = live(); if (!r) return
    const t = Math.max(at, r.ctx.currentTime), s = r.ctx.createBufferSource(), f = r.ctx.createBiquadFilter()
    s.buffer = r.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(hz, t); if (to !== hz) f.frequency.exponentialRampToValueAtTime(to, t + dur)
    s.connect(f).connect(env(r, bus, t, vol, dur, dur > 0.2 ? dur * 0.25 : 0.001, x)); s.start(t, Math.random() * 0.7); s.stop(t + dur * 1.3 + 0.05)
  }
  const vary = () => 0.96 + Math.random() * 0.08
  /** Coil: a thump you can hear on a phone and the snap of the plunger against its stop. */
  const coil = (vol: number, body = 420, x?: number) => { const k = vary(); tone('machine', body * k, body * 0.55 * k, 0.06, vol, 'triangle', 0, x); hiss('machine', 2900 * k, 1.2, 0.028, vol * 0.9, 0, x) }
  const notes = (semis: number[], gap: number, vol: number, dur = 0.14, wave: OscillatorType = 'square', from = 0) => {
    const r = live(); if (!r) return
    semis.forEach((n, i) => { const f = GROOVES[playing.table].root * 4 * 2 ** (n / 12); tone('prize', f, f, dur, vol, wave, Math.max(from, r.ctx.currentTime) + i * gap, undefined, 5000) })
  }
  /** The music steps back, further for the biggest moments. */
  const duck = (hold: number, deep = 0.4) => { const r = rig; if (!r || sound !== 'all') return; const g = r.music.gain, t = r.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(LEVELS.music * deep, t + 0.03); g.setValueAtTime(LEVELS.music * deep, t + hold); g.linearRampToValueAtTime(LEVELS.music, t + hold + 0.4) }

  /** A bell: a note with a high partial that dies first, which cuts through on a small speaker. */
  const bell = (semi: number, at: number, vol: number, dur = 0.5) => { const f = GROOVES[playing.table].root * 4 * 2 ** (semi / 12); tone('prize', f, f, dur, vol, 'triangle', at); tone('prize', f * 2.76, f * 2.76, dur * 0.4, vol * 0.45, 'sine', at) }
  /** Several notes at once, wide enough to sound like a crowd of them. */
  const chord = (semis: number[], at: number, vol: number, dur: number) => { for (const n of semis) { const f = GROOVES[playing.table].root * 4 * 2 ** (n / 12); tone('prize', f, f, dur, vol, 'sawtooth', at, undefined, 5200); tone('prize', f * 1.006, f * 1.006, dur, vol * 0.7, 'sawtooth', at, undefined, 4200) } }
  /** Coins into a metal tray. */
  const coins = (from: number, n: number, vol: number) => { for (let i = 0; i < n; i++) { const f = 2300 + ((i * 7) % 5) * 260; tone('prize', f, f * 0.98, 0.06, vol, 'triangle', from + i * 0.055, i % 2 ? 84 : 244) } }
  const thump = (at: number, vol: number) => { tone('prize', 420, 150, 0.16, vol, 'triangle', at); hiss('prize', 1900, 1, 0.05, vol, at) }
  /**
   * Each family has its own voice, so the ear knows what was won: bells for jackpots, a chord with coins for the Super,
   * a siren and three coils for the multiball, a fall and a blow for the boss, and short square notes for the rest.
   */
  const SOUNDS: Partial<Record<GameEvent, (t: number) => void>> = {
    jackpot: t => { duck(0.7, 0.3); const up = Math.min(12, jackpots++ * 2); thump(t, 0.4); bell(12 + up, t, 0.34); bell(19 + up, t + 0.09, 0.34); bell(24 + up, t + 0.18, 0.4, 0.6) },
    super: t => { duck(1.5, 0.12); hiss('prize', 500, 1.4, 0.3, 0.5, t, undefined, 6000); thump(t + 0.28, 0.6); chord([12, 16, 19, 24], t + 0.28, 0.13, 0.8); bell(36, t + 0.28, 0.3, 0.9); coins(t + 0.5, 14, 0.2) },
    multiball: t => { duck(1.6, 0.12); for (let i = 0; i < 3; i++) { tone('prize', 500, 1300, 0.2, 0.24, 'sawtooth', t + i * 0.23, undefined, 4200); thump(t + i * 0.23, 0.55) } chord([0, 7, 12, 15], t + 0.72, 0.13, 0.7); notes([12, 15, 19, 24, 27, 31], 0.07, 0.22, 0.14, 'square', t + 0.76) },
    wizard: t => { duck(2, 0.05); hiss('prize', 300, 1.2, 0.8, 0.55, t, undefined, 7000); notes([0, 3, 7, 12, 15, 19, 24], 0.1, 0.2, 0.2, 'square', t); thump(t + 0.8, 0.7); chord([0, 7, 12, 15, 24], t + 0.8, 0.13, 1.1); bell(36, t + 0.8, 0.3, 1); bell(31, t + 1.1, 0.26, 0.8); bell(39, t + 1.35, 0.26, 0.8) },
    bossDown: t => { duck(1.3, 0.12); tone('prize', 760, 110, 0.5, 0.42, 'sawtooth', t, undefined, 3000); thump(t + 0.46, 0.75); hiss('prize', 1400, 0.8, 0.5, 0.5, t + 0.46, undefined, 400); notes([12, 16, 19, 24], 0.09, 0.26, 0.2, 'square', t + 0.62) },
    modeDone: t => { duck(1.1, 0.25); notes([12, 12, 12, 16], 0.09, 0.22, 0.09, 'square', t); chord([12, 16, 19, 24], t + 0.38, 0.13, 0.55); thump(t + 0.38, 0.5) },
    modeEnd: t => { duck(0.6); notes([12, 7, 3], 0.13, 0.2, 0.2, 'triangle', t); tone('prize', 900, 300, 0.45, 0.14, 'sawtooth', t, undefined, 2200) },
    modeStart: t => { duck(0.9, 0.25); hiss('prize', 300, 1.4, 0.45, 0.5, t, undefined, 5000); notes([0, 0, 7, 12], 0.09, 0.24, 0.12, 'square', t + 0.3) },
    extraBall: t => { duck(1); notes([12, 12, 19], 0.11, 0.24, 0.1, 'square', t); bell(24, t + 0.34, 0.36, 0.6); bell(31, t + 0.44, 0.3, 0.6) },
    combo: t => { duck(0.8); hiss('prize', 5000, 1, 0.4, 0.5, t, undefined, 300); notes([12, 24, 12, 31], 0.05, 0.22, 0.14, 'square', t) },
    skill: t => { duck(0.6); notes([12, 19], 0.06, 0.24, 0.1, 'square', t); bell(24, t + 0.13, 0.34, 0.45) }, mini: t => { duck(0.6); bell(12, t, 0.3, 0.3); bell(16, t + 0.08, 0.3, 0.3); bell(19, t + 0.16, 0.32, 0.4) },
    lock: t => { duck(0.6); coil(0.7, 220); notes([7, 0], 0.12, 0.22, 0.2, 'square', t) }, lockLit: t => notes([0, 7, 12], 0.08, 0.2, 0.14, 'square', t), set: t => notes([0, 7, 12], 0.08, 0.2, 0.14, 'square', t),
    level: t => { duck(0.8); notes([0, 5, 12, 17], 0.08, 0.22, 0.14, 'square', t) }, mission: t => { duck(0.6); notes([7, 12], 0.1, 0.22, 0.14, 'square', t); bell(16, t + 0.2, 0.32, 0.4) }, bank: t => { hiss('machine', 900, 1.5, 0.2, 0.5, t); notes([5, 12], 0.08, 0.18, 0.14, 'square', t) }, lanes: t => notes([12, 14, 16, 19], 0.06, 0.18, 0.14, 'square', t),
    saved: t => notes([7, 12, 7, 12], 0.07, 0.2, 0.14, 'square', t), warning: t => tone('prize', 300, 280, 0.3, 0.35, 'square', t, undefined, 1200), ball: t => notes([0, 7], 0.09, 0.12, 0.12, 'triangle', t), lostBall: t => tone('prize', 260, 190, 0.4, 0.3, 'square', t, undefined, 1200),
    tilt: t => { duck(1.5); tone('prize', 420, 50, 1, 0.5, 'sawtooth', t, undefined, 1600) }, bonus: t => notes([0, 3, 5, 7, 10, 12], 0.09, 0.16, 0.08, 'square', t), over: t => { duck(1.6); notes([12, 7, 3, 0], 0.16, 0.22, 0.4, 'triangle', t) },
  }
  /** Plays the next prize in the line. One that matters more fades the one before it. */
  const playCue = (r: Rig) => {
    const t = r.ctx.currentTime, was = cues, next = nextCue(cues, t); cues = next.line
    if (!next.play) return
    if (playingOut && was.playing && t < was.endsAt) { const old = playingOut.gain; old.setValueAtTime(1, t); old.linearRampToValueAtTime(0, t + 0.04) }
    playingOut = cueOut = r.ctx.createGain(); cueOut.connect(r.prize)
    const out = cueOut; try { SOUNDS[next.play]?.(t) } finally { cueOut = null }
    window.setTimeout(() => out.disconnect(), (CUE_LEN[next.play]! + 1.5) * 1000)
  }

  const tick = () => {
    const r = rig; if (!r || !on || r.ctx.state !== 'running') return
    playCue(r)
    if (nextAt < r.ctx.currentTime - 0.2) nextAt = r.ctx.currentTime + 0.05
    while (nextAt < r.ctx.currentTime + 0.12) {
      const s = step % 16, bar = Math.floor(step / 16)
      // Layers and tempo change on the bar, never in the middle of one.
      if (s === 0) playing = now
      const g = GROOVES[playing.table], p = playing, len = 60 / p.bpm / 4, at = nextAt, note = (n: number, oct = 1) => g.root * oct * 2 ** (n / 12)
      const busy = p.mode || p.multi || p.final
      if (s % 4 === 0) { beatAt = at; beatCount = step / 4 }
      if (sound === 'all') {
        if (g.kick[s] === 'x' && !(p.final && bar % 8 === 7 && s > 7)) { tone('music', 180, 90, 0.13, p.launch ? 0.4 : 0.6, 'sine', at); tone('music', 1100, 260, 0.045, p.launch ? 0.3 : 0.55, 'triangle', at); hiss('music', 2200, 1, 0.015, p.launch ? 0.4 : 0.8, at) }
        if (g.hat[s] === 'x') hiss('music', 8500, 1.5, busy ? 0.07 : 0.035, p.launch ? 0.45 : 0.9, at, s % 8 < 4 ? 104 : 224)
        if (!p.launch) {
          const b = g.bass[bar % g.bass.length][s]
          // The bass carries its octaves, which are the part a phone can play.
          if (b !== null) { tone('music', note(b), note(b), len * 1.5, 0.2, g.wave, at, undefined, busy ? 3200 : 1800); tone('music', note(b, 2), note(b, 2), len * 1.3, 0.24, 'sawtooth', at, undefined, busy ? 4500 : 2600); tone('music', note(b, 4), note(b, 4), len, 0.1, 'square', at, undefined, 3500) }
          if (p.level > 1 || busy) { if (g.clap[s] === 'x') hiss('music', 1700, 0.9, 0.13, 1.1, at) }
          if ((p.level > 2 || p.boss || p.table === 'amazonia') && g.perc[s] === 'x') { const f = g.percHz[(s + bar) % g.percHz.length]; tone('music', f * 2, f * 1.4, 0.08, 0.3, 'triangle', at, s % 2 ? 84 : 244) }
          if (p.mode || p.final) { if (s === 3 || s === 10) for (const n of g.stab) tone('music', note(n, 4), note(n, 4), 0.16, 0.14, 'sawtooth', at, undefined, 2600) }
          if (p.multi || p.final) { const n = g.lead[(step + bar) % 16]; if (n !== null) tone('music', note(n, 4), note(n, 4), len * 1.4, 0.2, 'square', at, undefined, 3200) }
          if (p.boss && s === 0 && bar % 2 === 0) tone('music', note(0, 2), note(-5, 2), 0.7, 0.2, 'sawtooth', at, undefined, 900)
        }
      }
      nextAt += len; step++
    }
  }
  return {
    hit(kind, index = 0) {
      const r = live(); if (!r) return
      const x = undefined
      if (kind === 'pop') { coil(0.5, 520, x); const n = SCALE[popStep++ % SCALE.length]; const f = GROOVES[playing.table].root * 8 * 2 ** (n / 12); tone('prize', f, f, 0.1, 0.16, 'square', 0, undefined, 6000) }
      else if (kind === 'sling') coil(0.5, 640)
      else if (kind === 'drop') { hiss('machine', 1500, 2, 0.05, 0.6); tone('machine', 380, 190, 0.09, 0.4, 'triangle') }
      else if (kind === 'jko') notes([12 + index * 2, 19 + index * 2], 0.05, 0.16)
      else if (kind === 'ramp' || kind === 'loop') { hiss('prize', 500, 2.5, 0.45, 0.35, 0, undefined, 2600); notes([0, 3, 7, 12], 0.05, 0.15) }
      else if (kind === 'skyramp') { hiss('machine', 1500, 5, 0.6, 0.35, 0, undefined, 4000); notes([0, 5, 7, 12, 15], 0.06, 0.16) }
      else if (kind === 'spinner') hiss('machine', 3400 * vary(), 5, 0.025, 0.4)
      else if (kind === 'inlane') tone('machine', 1500, 1450, 0.03, 0.14, 'triangle')
      else if (kind === 'toplane') notes([19 + index * 2], 0.05, 0.16, 0.1, 'triangle')
      else if (kind === 'saucer') { coil(0.5, 260); hiss('machine', 700, 1.5, 0.18, 0.4) }
      else if (kind === 'mover') { coil(0.4, 700); notes([10, 6], 0.06, 0.16) }
      else if (kind === 'boss') { coil(0.7, 300); tone('prize', 320, 120, 0.3, 0.4, 'sawtooth', 0, undefined, 1800) }
      else if (kind === 'kickback') { coil(0.8, 360); tone('machine', 240, 900, 0.16, 0.25, 'triangle') }
    },
    events(list) {
      const r = live(); if (!r) return
      if (list.includes('multiball')) jackpots = 0
      cues = line(cues, list, r.ctx.currentTime); playCue(r)
    },
    contact(material, force, x) {
      if (force < 1.2) return
      const r = live(); if (!r) return
      const t = r.ctx.currentTime; if (t - (last.get(material) ?? -1) < 0.06) return
      voices = voices.filter(v => v > t); if (voices.length >= 6) return
      last.set(material, t); voices.push(t + 0.08)
      const v = Math.min(1, (force / 26) ** 1.5 * 2.4) , k = vary()
      if (material === 'ball') { tone('machine', 3100 * k, 3000 * k, 0.07, v * 0.6, 'triangle', 0, x); tone('machine', 4700 * k, 4600 * k, 0.05, v * 0.35, 'sine', 0, x) }
      else if (material === 'wall') { tone('machine', 1650 * k, 1500 * k, 0.05, v * 0.4, 'triangle', 0, x); hiss('machine', 2600 * k, 2, 0.03, v * 0.7, 0, x) }
      else if (material === 'post' || material === 'rubber') tone('machine', 520 * k, 300 * k, 0.06, v * 0.7, 'triangle', 0, x)
      else if (material === 'flipper') { tone('machine', 700 * k, 380 * k, 0.05, v * 0.6, 'triangle', 0, x); hiss('machine', 1900 * k, 2, 0.02, v * 0.5, 0, x) }
      else hiss('machine', 2100 * k, 2.5, 0.04, v * 0.8, 0, x)
    },
    roll(floor, ramp, x) {
      const r = rig; if (!r || !on) return
      const t = r.ctx.currentTime, v = Math.min(1, floor / 22)
      r.floor.gain.gain.setTargetAtTime(floor > 0.6 ? 0.05 + v * 0.22 : 0, t, 0.05); r.floor.filter.frequency.setTargetAtTime(200 + v * 1000, t, 0.05); r.floor.pan?.pan.setTargetAtTime(Math.max(-0.4, Math.min(0.4, (x - 164) / 400)), t, 0.05)
      r.ramp.gain.setTargetAtTime(ramp ? 0.3 + ramp * 0.3 : 0, t, 0.05)
    },
    flipper(down) { if (down) coil(0.55, 480); else { hiss('machine', 1500, 1.5, 0.02, 0.22); tone('machine', 330, 240, 0.03, 0.14, 'triangle') } },
    launch(power) { coil(0.5 + power * 0.4, 300); hiss('machine', 700, 1.5, 0.3 + power * 0.25, 0.3 + power * 0.25, 0, 330, 2200) },
    saucerKick() { coil(0.8, 330) },
    nudge() { hiss('machine', 260, 1, 0.12, 0.9); tone('machine', 260, 140, 0.12, 0.6, 'triangle') },
    drain() { hiss('machine', 900, 1.5, 0.35, 0.4, 0, undefined, 250); tone('prize', 420, 160, 0.5, 0.25, 'triangle') },
    scene(next) { now = next },
    setMode(m) {
      sound = m; const r = rig; if (!r) return
      const t = r.ctx.currentTime; r.out.gain.setTargetAtTime(m === 'off' ? 0 : 0.8, t, 0.02); r.music.gain.cancelScheduledValues(t); r.music.gain.setTargetAtTime(m === 'all' ? LEVELS.music : 0, t, 0.05)
    },
    start() {
      on = true; if (sound === 'off') return
      const r = ensure(); if (!r) return
      // Some phones never bring a context back after a call: half a second later a new one takes over.
      window.clearTimeout(retry); retry = window.setTimeout(() => { if (on && rig === r && r.ctx.state !== 'running') { void r.ctx.close().catch(() => {}); rig = null; ensure(); nextAt = 0 } }, 500)
      playing = now; if (!timer) timer = window.setInterval(tick, 30)
    },
    stop() { on = false; cues = quiet(); window.clearInterval(timer); timer = 0; window.clearTimeout(retry); const r = rig; if (r) { r.floor.gain.gain.setValueAtTime(0, r.ctx.currentTime); r.ramp.gain.setValueAtTime(0, r.ctx.currentTime); void r.ctx.suspend().catch(() => {}) } },
    beats() { const r = rig; return on && sound === 'all' && r && r.ctx.state === 'running' && timer ? Math.max(0, beatCount + (r.ctx.currentTime - beatAt) / (60 / playing.bpm)) : null },
    close() { this.stop(); void rig?.ctx.close().catch(() => {}); rig = null },
  }
}
