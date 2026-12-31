import type { TrackId } from './engine.ts'

/**
 * Original music for each DANZPORTER circuit, synthesised live with Web Audio (no samples,
 * no licensed tracks). Each song is a 16-step loop with its own tempo, scale, groove and
 * instruments, so every circuit sounds different. Pure data plus a small scheduler.
 */
type Wave = OscillatorType
export type Song = {
  name: string; bpm: number; root: number; scale: number[]
  kick: string; snare: string; hat: string; open?: string
  bass: (number | null)[]; bassWave: Wave; bassCut: number
  lead: (number | null)[]; leadWave: Wave; leadCut: number; leadOctave: number
  /** Scale degree each bar starts from, so the loop moves through chords. */
  chords: number[]; pad?: boolean
}
const _ = null
export const SONGS: Record<TrackId, Song> = {
  dock: { name:'MUELLE DEEP', bpm:122, root:45, scale:[0,2,3,5,7,8,10],
    kick:'x...x...x...x...', snare:'....x.......x...', hat:'..x...x...x...x.',
    bass:[_,_,0,_,_,_,0,_,_,_,0,_,_,_,2,_], bassWave:'sawtooth', bassCut:520,
    lead:[_,_,_,4,_,_,2,_,_,_,_,4,_,_,_,_], leadWave:'square', leadCut:1500, leadOctave:2, chords:[0,5,3,4], pad:true },
  backstage: { name:'RING TECHNO', bpm:130, root:38, scale:[0,1,3,5,7,8,10],
    kick:'x...x...x...x...', snare:'....x.......x..x', hat:'x.x.x.x.x.x.x.x.', open:'..x...x...x...x.',
    bass:[_,0,0,0,_,0,0,0,_,0,0,0,_,0,0,1], bassWave:'sawtooth', bassCut:380,
    lead:[0,_,7,_,2,_,9,0,_,4,_,7,1,_,2,_], leadWave:'sawtooth', leadCut:1100, leadOctave:2, chords:[0,0,1,0] },
  speedway: { name:'VELOCIDAD PUNTA', bpm:150, root:40, scale:[0,2,3,5,7,8,10],
    kick:'x.....x...x.....', snare:'....x.......x...', hat:'xxxxxxxxxxxxxxxx',
    bass:[0,_,_,0,_,_,0,_,_,_,0,_,0,_,_,_], bassWave:'square', bassCut:600,
    lead:[0,2,4,7,4,2,0,2,4,7,9,7,4,2,4,7], leadWave:'triangle', leadCut:2600, leadOctave:2, chords:[0,5,6,4] },
  vinilo: { name:'FUNK DEL SURCO', bpm:116, root:41, scale:[0,2,4,5,7,9,10],
    kick:'x.....x.x.......', snare:'....x.......x...', hat:'x.x.x.x.x.x.x.x.', open:'...x.......x....',
    bass:[0,_,7,_,0,0,7,_,_,0,_,6,_,7,_,4], bassWave:'square', bassCut:700,
    lead:[_,_,4,_,_,4,_,_,_,_,4,_,4,_,_,_], leadWave:'square', leadCut:2000, leadOctave:2, chords:[0,3,4,3] },
  terraza: { name:'TERRAZA 6AM', bpm:104, root:48, scale:[0,2,4,5,7,9,11],
    kick:'x.......x.......', snare:'......x.......x.', hat:'x.xxx.xxx.xxx.xx',
    bass:[0,_,_,_,_,_,4,_,0,_,_,_,_,_,_,_], bassWave:'sine', bassCut:900,
    lead:[_,7,_,9,_,_,11,_,_,9,_,7,_,_,4,_], leadWave:'sine', leadCut:3000, leadOctave:1, chords:[0,5,3,4], pad:true },
  ocho: { name:'ELECTRO OCHO', bpm:126, root:43, scale:[0,2,3,5,7,8,10],
    kick:'x.....x...x.....', snare:'....x.......x...', hat:'x.x.x.x.x.x.x.x.',
    bass:[0,_,_,0,_,_,7,_,_,0,_,_,3,_,_,_], bassWave:'sawtooth', bassCut:650,
    lead:[0,_,4,_,7,_,4,_,0,_,4,_,9,_,7,_], leadWave:'square', leadCut:1800, leadOctave:2, chords:[0,0,5,6] },
  cuesta: { name:'CUESTA DEMBOW', bpm:96, root:47, scale:[0,2,3,5,7,8,10],
    kick:'x...x...x...x...', snare:'...x..x....x..x.', hat:'x.x.x.x.x.x.x.x.',
    bass:[0,_,_,_,0,_,_,_,0,_,_,_,0,_,_,_], bassWave:'sine', bassCut:500,
    lead:[0,_,_,2,_,_,4,_,_,_,4,_,2,_,_,_], leadWave:'triangle', leadCut:2400, leadOctave:2, chords:[0,5,2,6] },
}
/** v15: off the track. SALA DE ESPERA sits under the menus (slow, warm, no kick on every beat);
 * PODIO plays over the results, brighter and in a major key, so finishing sounds like an ending. */
export const LOUNGE: Record<'menu' | 'podium', Song> = {
  menu: { name:'SALA DE ESPERA', bpm:88, root:45, scale:[0,2,3,5,7,8,10],
    kick:'x.........x.....', snare:'........x.......', hat:'..x...x...x...x.',
    bass:[0,_,_,_,_,_,0,_,_,_,4,_,_,_,_,_], bassWave:'sine', bassCut:420,
    lead:[_,_,_,_,4,_,_,_,_,_,_,_,2,_,_,_], leadWave:'triangle', leadCut:1600, leadOctave:2, chords:[0,5,3,6], pad:true },
  podium: { name:'PODIO', bpm:112, root:48, scale:[0,2,4,5,7,9,11],
    kick:'x.......x.......', snare:'....x.......x...', hat:'x.x.x.x.x.x.x.x.',
    bass:[0,_,_,0,_,_,4,_,0,_,_,0,_,_,5,_], bassWave:'triangle', bassCut:700,
    lead:[0,_,2,_,4,_,7,_,_,_,4,_,7,_,9,_], leadWave:'square', leadCut:2200, leadOctave:2, chords:[0,3,4,0], pad:true },
}
export const songFor = (track: TrackId) => SONGS[track] ?? SONGS.dock
export const midiHz = (note: number) => 440*2**((note-69)/12)
/** MIDI note of a scale degree (degrees beyond the scale climb an octave). */
export function degreeNote(song: Song, degree: number, octave = 0) {
  const n = song.scale.length, d = ((degree % n)+n) % n
  return song.root+song.scale[d]+12*(Math.floor(degree/n)+octave)
}
export type MusicEvent = { voice: 'kick' | 'snare' | 'hat' | 'open' | 'bass' | 'lead' | 'pad'; note?: number; length: number }
/** Everything that plays on one sixteenth of the loop. `final` adds drive for the last lap. */
/** `loop` counts whole passes of the chords: every other pass is a B section (lead a third up, off-beat hats)
 * and its last bar ends in a snare fill, so a 50-second race no longer hears the same eight seconds seven times. */
export function eventsAt(song: Song, bar: number, step: number, final = false, loop = 0): MusicEvent[] {
  const b = loop % 2 === 1, fillBar = b && bar === song.chords.length-1
  const s = step % 16, chord = song.chords[bar % song.chords.length], sixteenth = 60/song.bpm/4, out: MusicEvent[] = []
  const hit = (pattern: string | undefined) => pattern?.[s % pattern.length] === 'x'
  if (hit(song.kick)) out.push({ voice:'kick', length:.28 })
  if (hit(song.snare)) out.push({ voice:'snare', length:.16 })
  else if ((final && s === 15) || (fillBar && s >= 12)) out.push({ voice:'snare', length:.08 })
  if (hit(song.hat) || (final && s % 2 === 1)) out.push({ voice:'hat', length:.04 })
  else if (b && s % 4 === 2) out.push({ voice:'open', length:.12 })
  if (hit(song.open)) out.push({ voice:'open', length:.18 })
  const bass = song.bass[s]; if (bass !== null) out.push({ voice:'bass', note:degreeNote(song, bass+chord), length:sixteenth*1.7 })
  const lead = song.lead[s]; if (lead !== null && !(b && s % 2 === 1)) out.push({ voice:'lead', note:degreeNote(song, lead+chord+(b ? 2 : 0), song.leadOctave), length:sixteenth*1.4 })
  if (song.pad && s === 0) for (const d of [0, 2, 4]) out.push({ voice:'pad', note:degreeNote(song, d+chord, 1), length:sixteenth*15 })
  return out
}

/** Plays a song into `destination`, scheduling a little ahead of the audio clock. */
export class KartMusic {
  private timer: ReturnType<typeof setInterval> | null = null
  private bus: GainNode
  private noise: AudioBuffer
  private song: Song | null = null
  private next = 0
  private step = 0
  private final = false
  private loop = 0
  private ctx: AudioContext
  private volume: number
  constructor(ctx: AudioContext, destination: AudioNode, volume = .5) {
    this.ctx = ctx
    this.bus = ctx.createGain(); this.bus.gain.value = 0; this.bus.connect(destination); this.volume = volume
    const buffer = this.noise = ctx.createBuffer(1, ctx.sampleRate/2, ctx.sampleRate), data = buffer.getChannelData(0)
    let seed = 7; for (let i = 0; i < data.length; i++) { seed = (seed*1664525+1013904223)>>>0; data[i] = seed/4294967296*2-1 }
  }
  get playing() { return this.timer !== null }
  get title() { return this.song?.name ?? null }
  play(track: TrackId) { this.playSong(songFor(track)) }
  /** Any song, including the menu and podium ones. */
  playSong(song: Song) {
    if (this.timer && this.song === song) return
    this.stop(true); this.song = song; this.step = 0; this.loop = 0; this.final = false; this.next = this.ctx.currentTime+.06
    const now = this.ctx.currentTime; this.bus.gain.cancelScheduledValues(now); this.bus.gain.setValueAtTime(0, now); this.bus.gain.linearRampToValueAtTime(this.volume, now+.6)
    this.timer = setInterval(() => this.pump(), 25); this.pump()
  }
  /** Last lap: a touch faster with busier hats. */
  setFinal(final: boolean) {
    // Into the last lap: a rising snare roll on top of the music, once.
    if (final && !this.final && this.timer && this.song) { const sixteenth = 60/this.song.bpm/4; for (let i = 0; i < 8; i++) this.voice(this.song, { voice:'snare', length:.07+i*.006 }, this.ctx.currentTime+.03+i*sixteenth/2) }
    this.final = final
  }
  /** AJUSTES, VOLUMEN DE MÚSICA. */
  setVolume(volume: number) { this.volume = volume; if (this.timer) { const t = this.ctx.currentTime; this.bus.gain.cancelScheduledValues(t); this.bus.gain.setTargetAtTime(volume, t, .05) } }
  stop(now = false) {
    if (this.timer) clearInterval(this.timer); this.timer = null
    const t = this.ctx.currentTime; this.bus.gain.cancelScheduledValues(t); this.bus.gain.setValueAtTime(this.bus.gain.value, t); this.bus.gain.linearRampToValueAtTime(0, t+(now ? .02 : .4))
  }
  private pump() {
    const song = this.song; if (!song || this.ctx.state !== 'running') return
    const sixteenth = 60/(song.bpm*(this.final ? 1.06 : 1))/4
    if (this.next < this.ctx.currentTime) this.next = this.ctx.currentTime+.02
    while (this.next < this.ctx.currentTime+.12) {
      for (const e of eventsAt(song, Math.floor(this.step/16), this.step, this.final, this.loop)) this.voice(song, e, this.next)
      this.next += sixteenth; this.step = (this.step+1) % (16*song.chords.length); if (this.step === 0) this.loop++
    }
  }
  private env(at: number, peak: number, length: number) {
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at+.005); g.gain.exponentialRampToValueAtTime(.0008, at+length); g.connect(this.bus); return g
  }
  private hit(node: AudioScheduledSourceNode, gain: GainNode, at: number, length: number, extra: AudioNode[] = []) {
    node.start(at); node.stop(at+length+.03); node.onended = () => { node.disconnect(); gain.disconnect(); for (const n of extra) n.disconnect() }
  }
  private voice(song: Song, e: MusicEvent, at: number) {
    const ctx = this.ctx
    if (e.voice === 'kick') { const o = ctx.createOscillator(), g = this.env(at, .9, e.length); o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(42, at+.12); o.connect(g); this.hit(o, g, at, e.length); return }
    if (e.voice === 'snare' || e.voice === 'hat' || e.voice === 'open') {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = this.env(at, e.voice === 'snare' ? .45 : e.voice === 'open' ? .12 : .1, e.length)
      src.buffer = this.noise; f.type = e.voice === 'snare' ? 'bandpass' : 'highpass'; f.frequency.value = e.voice === 'snare' ? 1800 : 7200; src.connect(f); f.connect(g); this.hit(src, g, at, e.length, [f]); return
    }
    const wave = e.voice === 'bass' ? song.bassWave : e.voice === 'lead' ? song.leadWave : 'triangle', cut = e.voice === 'bass' ? song.bassCut : e.voice === 'lead' ? song.leadCut : 1800
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), peak = e.voice === 'bass' ? .32 : e.voice === 'lead' ? .1 : .05
    const g = ctx.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at+(e.voice === 'pad' ? .3 : .008)); g.gain.setValueAtTime(peak, at+e.length*.6); g.gain.exponentialRampToValueAtTime(.0008, at+e.length); g.connect(this.bus)
    o.type = wave; o.frequency.value = midiHz(e.note!); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = e.voice === 'lead' && wave === 'sawtooth' ? 6 : .8
    o.connect(f); f.connect(g); this.hit(o, g, at, e.length, [f])
  }
}
