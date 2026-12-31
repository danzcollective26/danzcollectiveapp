/**
 * TEKNO K.O. — everything a stage needs besides painting it: the fixed 60 Hz step, the camera, the
 * impacts, sparks and words. The 3D stage and the retro one share it, so both feel the same.
 */
import type { Wear } from './club'
import { BEAT_FRAMES, BODY, GUARD_MAX, STAGE, defOf, moveOf, type ClashEvent, type ClashState, type Fighter, type PlayerId, ROUNDS_TO_WIN } from './engine'
import { crescent, star } from './fx'
import { strikePoses } from './motion'
import { heavyHeight } from './rig3d'
import type { Pen } from './pen'
import type { ClashStageName } from './scenery'

export interface ClashStageHooks {
  /** Advance one engine frame and return its events. */
  tick(): ClashEvent[]
  read(): ClashState
  paused(): boolean
  /** The countdown before the first bell: the fight waits, and the fighters use it to walk in. */
  entrance?(): boolean
  reducedMotion: boolean
  /** Asked for in the settings, at any moment: no flashes nor shaking. */
  calm?(): boolean
  /** Draw the hit boxes, to learn distances. */
  boxes: boolean
  /** Backdrop: the club floor, the DANZ studio or the club door. */
  stage?: ClashStageName
  /** Colours and poses earned on the club card, by side. */
  wear?: [Wear | null, Wear | null]
  /** The 3D context died: the page can switch to the other stage. */
  lost?(): void
}
export interface ClashStage { destroy(): void }

export const STEP = 1000 / 60
export const VIEW_H = 600
/** World height of a standing fighter (feet to top of the head). */
export const ART_H = 300
/** How far past the wall the lens can go, so a body thrown against it stays in the picture. */
const WALL = 170
export const RIM = [0xff5c8d, 0x55d6ff] as const
export const hex = (color: string) => Number.parseInt(color.slice(1), 16)

interface Burst { x: number; y: number; age: number; life: number; size: number; color: number; kind: 'spark' | 'hit' | 'slash' | 'block' | 'cut' | 'ring' | 'dust'; dir: number; turn: number }
interface Shard { x: number; y: number; vx: number; vy: number; age: number; life: number; color: number; size: number }
export type LabelName = 'beat' | 'armor' | 'cut' | 'counter' | 'break' | 'tech' | 'stale' | 'buy' | 'encore'
export interface Label { name: LabelName; age: number; x: number; y: number; player: PlayerId }
/** Only one word per fighter at a time: the most important one stays. */
const WEIGHT: Record<LabelName, number> = { encore: 7, break: 6, cut: 5, counter: 4, armor: 3, tech: 3, buy: 3, beat: 2, stale: 1 }
export const LABEL_LIFE = 48
export const LABELS: Record<LabelName, [string, string, number]> = {
  beat: ['AL BEAT!', '#ffd23f', 30], armor: ['AGUANTA', '#ff9a5f', 24], cut: ['¡CORTE!', '#7dffda', 38], counter: ['¡A LA CONTRA!', '#ff6f4f', 30],
  break: ['¡GUARDIA ROTA!', '#ffffff', 36], tech: ['SE SUELTA', '#d9ff6b', 26], stale: ['MUY VISTO', '#a99fba', 22], buy: ['¡COMPRADO!', '#ffd23f', 30], encore: ['¡A COMPÁS!', '#ffd23f', 44],
}
export const labelPop = (l: Label) => l.age < 6 ? 1.5 - l.age / 12 : 1
export const labelY = (l: Label) => Math.min(352, l.y) + l.age * 0.7
/** How much a blow weighs on screen: 0 a tap, 1 a heavy one, 2 a special or a grab, 3 the end of a DROP. By kind and not by damage, so a combo never ends feeling weaker than it began. */
export const weightOf = (e: ClashEvent) => e.final ? 3 : e.slot === 'special' || e.slot === 'special2' || e.slot === 'antiair' || e.slot === 'throw' ? 2 : e.slot === 'heavy' || e.slot === 'super' ? 1 : 0
const motionReach = (box: number) => Math.min(190, box + 30)

/** Where the camera is this frame, in screen pixels. The fight plane always maps straight. */
export interface View { zoom: number; ground: number; pulse: number; shakeX: number; sx(x: number): number; sy(y: number): number }

export class Show {
  bursts: Burst[] = []
  shards: Shard[] = []
  labels: Label[] = []
  land = [0, 0]
  /** Frames left of the white flash of a heavy hit, per fighter. */
  white = [0, 0]
  camX = STAGE.width / 2
  /** The blow that ends a round: where, how long ago and whose. */
  ko: { x: number; y: number; age: number; color: number; last: boolean; winner: PlayerId | null; /** Nobody fell: the clock ran out. */ time?: boolean } | null = null
  private lift = 0
  zoom = 1
  punch = 0
  shake = 0
  flash = 0
  superDim = 0
  private slow = 0
  /** In slow motion each step is shown in two halves. */
  private half = 0
  /** What leaves when the freeze of a blow ends: the second half of the impact. */
  private after: { x: number; y: number; dir: number; weight: number; color: number } | null = null
  /** How hard the one who is hit rattles, and for how many steps. */
  private shiver = [0, 1]
  private frozen = 0
  private pace = STEP
  private times: number[] = []
  private since = 0
  private push = 0
  private beats = [0, 0]
  private from: { x: number; y: number }[] | null = null
  private acc = 0
  private steady = true
  private seen = 0
  private framed = false
  private ticks = 0
  private lastFrame = 0
  constructor(private hooks: ClashStageHooks) {}

  /**
   * Real milliseconds since the last frame, and the engine steps that fit in them. `now` is the
   * time of the screen refresh: the clock read inside the frame arrives early or late by a few
   * milliseconds, and on a 60 Hz screen that turned into frames with no step and frames with two.
   */
  advance(now = performance.now()) {
    const took = this.lastFrame ? Math.max(0, now - this.lastFrame) : STEP
    this.lastFrame = now
    if (this.hooks.paused()) { this.acc = 0; this.from = null; return took }
    if (took < 100) this.pace += (took - this.pace) * 0.05
    const steady = Math.abs(this.pace - STEP) < 0.7
    if (steady && Math.abs(took - STEP) < 4) this.acc = STEP
    else this.acc += Math.min(took, 100)
    this.steady = steady
    let steps = 0
    while (this.acc >= STEP && steps < 6) {
      this.acc -= STEP; steps += 1
      // A K.O. plays at half speed: the engine takes the same steps, only further apart.
      // The freeze of the last hit is already long enough at full speed.
      if (this.slow > 0 && this.hooks.read().hitstop === 0) { this.slow -= 1; if (this.slow % 2) { this.half = 1; continue } }
      this.half = 0
      this.from = this.steady && !this.slow ? null : this.hooks.read().fighters.map(f => ({ x: f.x, y: f.y }))
      this.effects(this.hooks.tick())
    }
    if (steps === 6) this.acc = 0
    return took
  }

  /**
   * What to paint. A 60 Hz screen shows each step as it is; on 90 or 120 Hz the bodies are drawn
   * between the last two steps, so they glide instead of moving in some frames and not in others.
   */
  picture(state: ClashState): ClashState {
    const from = this.from, t = this.slow > 0 ? (this.half + (this.steady ? 1 : this.acc / STEP)) / 2 : this.acc / STEP
    if (!from || t >= 1) return state
    const between = (f: Fighter, i: number): Fighter => Math.abs(f.x - from[i].x) > 60 ? f : { ...f, x: from[i].x + (f.x - from[i].x) * t, y: from[i].y + (f.y - from[i].y) * t }
    const [a, b] = state.fighters
    return { ...state, fighters: [between(a, 0), between(b, 1)], projectiles: state.hitstop ? state.projectiles : state.projectiles.map(p => ({ ...p, x: p.x - p.vx * (1 - t) })) }
  }

  /**
   * True when the usual frame of the last second and a half is too slow. Loading at the start and
   * single stalls (a notification, a new texture) do not count: they are not the device's pace.
   */
  struggling(took: number, limit = 18.5) {
    if (this.hooks.paused() || took > 100) return false
    if ((this.since += took) < 2000) return false
    this.times.push(took)
    if (this.times.length < 90) return false
    const usual = this.times.sort((a, b) => a - b)[45]
    this.times = []
    return usual > limit
  }

  /** Closer when they are close, wider when they part; both always fit, also in portrait. */
  view(state: ClashState, W: number, H: number, k: number): View {
    const reduced = this.hooks.reducedMotion, [a, b] = state.fighters
    const gap = Math.abs(a.x - b.x)
    const near = 1.1 - 0.1 * Math.min(1, Math.max(0, (gap - 220) / 420))
    // After a K.O. the lens stays with both until the body lands, then closes on the winner.
    const ended = !reduced && (state.phase === 'ko' || state.phase === 'over') ? this.ko : null, hero = ended && ended.winner !== null && ended.age > 70 ? state.fighters[ended.winner] : null
    const target = hero ? Math.min(H / VIEW_H * 1.42, W / 420) : Math.min(H / VIEW_H * near * (ended ? 1.12 : 1), W / (gap + 330))
    if (!this.framed) { this.framed = true; this.zoom = target / H }
    this.zoom += (target / H - this.zoom) * (reduced ? 1 : Math.min(1, (hero ? 0.05 : 0.09) * k))
    this.punch = Math.max(0, this.punch - 0.006 * k)
    const zoom = this.zoom * H * (1 + this.punch)
    const half = W / zoom / 2, middle = hero ? hero.x : (a.x + b.x) / 2
    const goal = half * 2 >= STAGE.width ? STAGE.width / 2 : Math.max(half - WALL, Math.min(STAGE.width - half + WALL, middle))
    this.camX += (goal - this.camX) * (reduced ? 1 : Math.min(1, (hero ? 0.07 : 0.16) * k))
    // Whoever jumps high keeps the head in the picture.
    const over = Math.max(0, Math.max(a.y, b.y) + ART_H + 24 - (H * 0.87 - 78 * (H / VIEW_H)) / zoom)
    this.lift += (Math.min(170, over) - this.lift) * (reduced ? 1 : Math.min(1, 0.2 * k))
    this.shake = Math.max(0, this.shake - 0.9 * k)
    this.ticks += k
    // Starts in the direction of the hit, then rattles.
    const shakeX = Math.cos(this.ticks * 2.1) * this.push * this.shake * zoom * 0.7, shakeY = Math.sin(this.ticks * 2.7) * this.shake * zoom * 0.4
    const ground = H - 78 * (H / VIEW_H) + this.lift * zoom + shakeY, camX = this.camX
    const pulse = reduced ? 0.4 : Math.max(0, 1 - (state.frame % BEAT_FRAMES) / BEAT_FRAMES * 2.4)
    return { zoom, ground, pulse, shakeX, sx: x => (x - camX) * zoom + W / 2 + shakeX, sy: y => ground - y * zoom }
  }

  /** Whether this fighter leaves afterimages. */
  fast(f: Fighter) {
    if (this.hooks.reducedMotion) return false
    if (f.state === 'ko' && f.y > 0 || f.state === 'dash' || f.state === 'backdash') return true
    return f.state === 'attack' && (f.move === 'super' || f.move === 'antiair' || (moveOf(f)?.advance ?? 0) >= 5)
  }
  /** The hit fighter rattles during the freeze frame; the attacker holds the pose. */
  rattle(f: Fighter, state: ClashState, zoom: number) {
    return !this.hooks.reducedMotion && state.hitstop > 0 && (f.state === 'hitstun' || f.state === 'dizzy' || f.state === 'ko' && f.frame === 0) ? Math.sin(state.frame * 2.6) * this.shiver[0] * Math.min(1, state.hitstop / this.shiver[1]) * zoom : 0
  }
  /** Guard arc and dizzy stars. */
  status(pen: Pen, f: Fighter, state: ClashState, x: number, y: number, zoom: number) {
    if (f.state === 'blockstun') crescent(pen, x + f.facing * 6 * zoom, y - (f.crouchBlock ? 86 : 158) * zoom, 98 * zoom, -52, 52, f.facing, f.guard < GUARD_MAX * 0.35 ? 0xff8a4f : 0x9fe4ff, 0.25 + 0.4 * Math.min(1, f.stun / 10), 0.12)
    if (f.state === 'dizzy') for (let i = 0; i < 4; i++) { const a = state.frame / 9 + i * 1.571; star(pen, x + Math.cos(a) * 50 * zoom, y - (296 + Math.sin(a) * 12) * zoom, 12 * zoom, 5, a, 0xffd23f) }
  }

  private say(name: LabelName, player: PlayerId, x: number, y: number) {
    const old = this.labels.find(l => l.player === player && l.age < 30)
    if (old && WEIGHT[old.name] > WEIGHT[name]) return
    this.labels = this.labels.filter(l => l.player !== player)
    const crowd = this.labels.filter(l => l.age < 18 && Math.abs(l.x - x) < 130).length
    this.labels.push({ name, player, age: 0, x, y: y + crowd * 34 })
  }

  effects(events: ClashEvent[]) {
    const reduced = this.hooks.reducedMotion, state = this.hooks.read()
    const jolt = (amount: number, side = 1) => { if (reduced || this.hooks.calm?.() || amount <= this.shake) return; this.shake = amount; this.push = side; this.ticks = 0 }
    const zoomIn = (amount: number) => { if (!reduced) this.punch = Math.max(this.punch, amount) }
    const timeUp = events.some(e => e.type === 'timeup')
    for (const e of events) {
      const by = state.fighters[e.player], dir = by.facing
      // The impact goes where the drawn fist or foot is, not at a fixed height.
      const strike = by.state === 'attack' && !moveOf(by)?.projectile ? strikePoses(by)[0] : null
      const at = strike && by.move === 'heavy' ? by.y + heavyHeight(by.def) : strike ? by.y + { jab: 232, cross: 192, upper: 236, sweep: by.y > 0 ? 120 : 44, guard: 170, crouch: 90 }[strike] : e.y
      switch (e.type) {
        case 'hit': case 'throw': {
          const value = e.value ?? 0
          const weight = weightOf(e), own = hex(defOf(state.fighters[e.player]).color), tint = e.onBeat ? 0xffd23f : own
          // Three shapes and not three sizes: a spark, a star with its cut, and a star with a ring of the fighter's colour.
          this.burst(weight ? 'hit' : 'spark', e.x, at, [30, 48, 52, 74][weight] + Math.min(16, (state.fighters[e.player ? 0 : 1].combo - 1) * 3), tint, dir)
          if (weight === 1 || weight === 3) this.burst('slash', e.x, at, weight === 3 ? 250 : 180, 0xffffff, dir)
          if (weight === 2) this.burst('ring', e.x, at, 135, own, dir)
          jolt([4, 11, 14, 18][weight] + (e.counter ? 4 : 0), dir)
          if (weight) zoomIn([0, 0.045, 0.06, 0.14][weight])
          this.shiver = [[3, 7, 9, 11][weight], Math.max(1, state.hitstop)]; this.after = { x: e.x, y: at, dir, weight, color: tint }
          if (weight || value >= 60) this.white[e.player ? 0 : 1] = 2
          // The last blow of a DROP is seen against a dark room.
          if (e.final) { this.superDim = Math.max(this.superDim, 45); this.burst('ring', e.x, at, 330, 0xffffff, dir); this.burst('ring', e.x, at, 230, hex(defOf(state.fighters[e.player]).color), dir) }
          // Landing on the beat shows as a golden spark; the word comes with the second in a row, when it starts to pay.
          this.beats[e.player] = e.onBeat ? this.beats[e.player] + 1 : 0
          if (e.onBeat) this.burst('ring', e.x, at, 90, 0xffd23f, dir)
          if (e.encore) { this.burst('ring', e.x, at, 260, 0xffd23f, dir); this.burst('ring', e.x, at, 170, 0xffffff, dir); zoomIn(0.08); this.say('encore', e.player, e.x, e.y + 110) }
          else if (e.counter) this.say('counter', e.player, e.x, e.y + 100)
          else if (e.onBeat && this.beats[e.player] > 0 && this.beats[e.player] % 2 === 0) this.say('beat', e.player, e.x, e.y + 100)
          else if (e.stale && state.training) this.say('stale', e.player, e.x, e.y + 100)
          break
        }
        case 'block': {
          // A guard that takes a heavy blow says so; one about to break changes colour.
          const weight = weightOf(e), low = state.fighters[e.player ? 0 : 1].guard < GUARD_MAX * 0.35
          this.burst('block', e.x, at, [28, 46, 52, 66][weight], low ? 0xff8a4f : 0x9fe4ff, dir)
          if (weight) { this.burst('ring', e.x, at, [0, 90, 110, 170][weight], low ? 0xff8a4f : 0x9fe4ff, dir); this.dust(state.fighters[e.player ? 0 : 1].x, dir, 5) }
          jolt([1.5, 6, 8, 12][weight], dir); break
        }
        case 'cut': this.burst('cut', e.x, e.y, 66, 0x7dffda, dir); this.burst('ring', e.x, e.y, 120, 0x7dffda, dir); this.say('cut', e.player, e.x, e.y + 80); jolt(5); break
        case 'break': this.burst('ring', e.x, e.y - 40, 190, 0xffffff, dir); this.burst('hit', e.x, e.y - 40, 90, 0x55d6ff, dir); this.say('break', e.player, e.x, e.y + 60); jolt(14, dir); break
        case 'tech': this.burst('ring', e.x, e.y, 90, 0xd9ff6b, dir); this.say('tech', e.player, e.x, e.y + 80); break
        case 'armor': this.burst('ring', e.x, e.y, 110, 0xff9a3f, dir); this.say('armor', e.player, e.x, e.y + 90); break
        case 'buy': this.burst('ring', e.x, e.y, 130, 0xffd23f, dir); this.say('buy', e.player, e.x, e.y + 90); break
        case 'back': this.burst('ring', e.x, e.y, 50, 0x8fe07a, dir); break
        case 'clash': this.burst('hit', e.x, e.y, 70, 0xc8ff3f, dir); break
        case 'super': this.superDim = 70; if (!reduced) { if (!this.hooks.calm?.()) this.flash = 3; this.punch = 0.15 } break
        case 'round': this.ko = null; break
        case 'fall': {
          jolt(e.value ? 14 : 7); if (reduced) break
          if (e.value) { this.burst('dust', e.x, 6, 300, 0xe8d8f0, dir, 30); this.dust(e.x, 1, 12); this.dust(e.x, -1, 12) }
          for (let i = 0; i < 12; i++) this.shards.push({ x: e.x + (i - 5.5) * 13, y: 4, vx: (i - 5.5) * 0.9, vy: 1.2 + (i % 4) * 0.8, age: 0, life: 26 + (i % 3) * 5, color: 0xd8c4dc, size: 13 })
          break
        }
        case 'ko': {
          const last = state.fighters.some(f => f.rounds >= ROUNDS_TO_WIN)
          const winner = e.value === -1 ? null : e.player, down = state.fighters[winner === 0 ? 1 : 0], hue = hex(defOf(by).color)
          // Nobody fell: no blow, no slow motion, only the light on the winner.
          if (timeUp) { this.ko = { x: down.x, y: down.y + 175, age: 0, color: hue, last, winner, time: true }; if (winner !== null) this.burst('ring', by.x, 175, 300, hue, dir, 34); break }
          this.shiver = [11, Math.max(1, state.hitstop)]; this.after = { x: this.after?.x ?? down.x, y: down.y + 175, dir, weight: 3, color: hue }
          this.slow = reduced ? 0 : 80; this.ko = { x: down.x - dir * 20, y: down.y + 175, age: 0, color: hue, last, winner }
          // Whatever the last blow was, a jab or the first hit of a DROP, a K.O. looks like one.
          if (winner !== null) { this.burst('hit', this.ko.x, this.ko.y, last ? 125 : 105, hue, dir, last ? 22 : 18); for (const [size, color] of [[last ? 620 : 460, 0xffffff], [last ? 430 : 320, hue]]) this.burst('ring', this.ko.x, this.ko.y, size, color, dir, 34) }
          zoomIn(last ? 0.22 : 0.16); jolt(18, dir); break
        }
        case 'land': case 'dash': {
          if (e.type === 'land') this.land[e.player] = 9
          if (!reduced) for (let i = 0; i < 6; i++) this.shards.push({ x: e.x, y: 3, vx: (i - 2.5) * 1.5 - (e.type === 'dash' ? (e.value ?? 0) * 4 : 0), vy: 1 + (i % 3) * 0.7, age: 0, life: 20, color: 0xd8c4dc, size: 9 })
          break
        }
      }
    }
    if (reduced) { this.after = null; return }
    // The freeze is over: whatever was held back flies out with the body.
    if (this.after && state.hitstop === 0) {
      const { x, y, dir, weight, color } = this.after; this.after = null
      if (weight) {
        for (let i = 0; i < 6 + weight * 5; i++) { const a = ((i * 0.618) % 1 - 0.5) * 1.5, v = 9 + (i * 7 % 10) + weight * 2; this.shards.push({ x, y, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v + 2, age: 0, life: 16 + i % 4 * 5, color: i % 3 ? color : 0xffffff, size: 4 + i % 3 * 2 }) }
        this.dust(x, dir, 4 + weight * 2); jolt(3 + weight * 2.2, 0)
      }
    }
    // The flight of a K.O.: a wake of the winner's colour and lines of speed.
    const down = this.ko && !this.ko.time ? state.fighters.find(f => f.state === 'ko' && f.y > 4) : null
    if (down && this.ko && state.hitstop === 0) {
      const way = -down.facing, wave = this.ticks * 1.7
      this.shards.push({ x: down.x - way * 20, y: down.y + 120 + Math.sin(wave) * 34, vx: -way * 0.6, vy: 0.2, age: 0, life: 26, color: this.ko.color, size: 26 })
      for (const i of [0, 1]) this.shards.push({ x: down.x - way * (40 + i * 30), y: down.y + 90 + (wave * 37 + i * 71) % 130, vx: way * 11, vy: 0.5, age: 0, life: 12, color: i ? 0xffffff : this.ko.color, size: 5 })
    }
  }
  /** Dust along the floor. */
  private dust(x: number, dir: number, n: number) { if (!this.hooks.reducedMotion) for (let i = 0; i < n; i++) this.shards.push({ x: x + dir * i * 5, y: 4 + i % 3 * 3, vx: dir * (2 + i * 0.7), vy: 0.6 + i % 3 * 0.6, age: 0, life: 22 + i % 4 * 5, color: 0xd8c4dc, size: 12 }) }

  burst(kind: Burst['kind'], x: number, y: number, power: number, color: number, dir: number, life = kind === 'ring' ? 18 : 13) {
    this.bursts.push({ kind, x, y, age: 0, life, size: power, color, dir, turn: (this.seen++ * 1.7) % 6.28 })
    if (this.hooks.reducedMotion || kind === 'ring' || kind === 'dust' || kind === 'slash') return
    const n = Math.round(5 + power / 9)
    for (let i = 0; i < n; i++) {
      const a = (i / n - 0.5) * 2.5 + Math.sin(this.seen + i * 5) * 0.3, v = 5 + ((i * 7 + this.seen * 3) % 9)
      this.shards.push({ x, y, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v + 3, age: 0, life: 18 + (i % 4) * 5, color: i % 3 ? color : 0xffffff, size: 3 + (i % 3) * 2 })
    }
  }

  /** The air a fast limb moves: a tapered crescent that lives only while the strike does. */
  swing(pen: Pen, f: Fighter, x: number, y: number, zoom: number, reduced: boolean) {
    const move = moveOf(f)
    if (reduced || f.state !== 'attack' || !move || move.projectile || move.level === 'throw' || f.move === 'super') return
    const t = (f.frame - move.startup + 1) / (move.active + 4)
    if (t < 0 || t > 1) return
    // It dies during the freeze too: air does not stand still.
    const alpha = 0.62 * (1 - t) * Math.max(0, 1 - this.frozen / 5), color = f.moveOnBeat ? 0xffe08a : 0xffffff, d = f.facing
    const fist = motionReach(move.box[0] + move.box[2])
    if (f.move === 'low' || move.level === 'low') crescent(pen, x, y - 26 * zoom, (fist + 26) * zoom, -100, 8, d, color, alpha, 0.3, 0.26)
    else if (f.move === 'air' || move.level === 'high') crescent(pen, x, y - 120 * zoom, 190 * zoom, 60, -38, d, color, alpha, 0.3)
    else if (f.move === 'antiair') crescent(pen, x - d * 20 * zoom, y - 150 * zoom, 178 * zoom, -45, 68, d, color, alpha, 0.36)
    else if ((move.hits ?? 1) === 1 && f.move !== 'jab') crescent(pen, x - d * 40 * zoom, y - 150 * zoom, (fist + 44) * zoom, 74, 4, d, color, alpha, 0.2, 0.62)
  }

  particles(pen: Pen, sx: (x: number) => number, sy: (y: number) => number, zoom: number, k: number) {
    const g = pen; this.frozen = this.hooks.read().hitstop > 0 ? this.frozen + k : 0
    if (this.ko) this.ko.age += k
    for (const s of this.shards) {
      s.age += k; s.x += s.vx * k; s.y += s.vy * k
      const left = Math.max(0, 1 - s.age / s.life)
      if (s.size > 8) { s.vx *= 1 - 0.07 * k; g.fillStyle(s.color, 0.28 * left).fillCircle(sx(s.x), sy(s.y), (s.size + s.age) * zoom) }
      else { s.vy -= 0.55 * k; g.lineStyle(s.size * left * zoom, s.color, 1).lineBetween(sx(s.x), sy(s.y), sx(s.x - s.vx * 2.4), sy(s.y - s.vy * 2.4)) }
    }
    this.shards = this.shards.filter(s => s.age < s.life)
    for (const b of this.bursts) {
      const t = b.age / b.life, x = sx(b.x), y = sy(b.y), r = b.size * zoom
      b.age += k
      if (b.kind === 'ring') g.lineStyle(12 * (1 - t) * zoom, b.color, 1 - t).strokeCircle(x, y, r * (0.3 + 0.7 * (1 - (1 - t) ** 3)))
      else if (b.kind === 'dust') { const w = r * (0.4 + 0.6 * (1 - (1 - t) ** 3)); g.lineStyle(10 * (1 - t) * zoom, b.color, 0.55 * (1 - t)).strokePoints(Array.from({ length: 25 }, (_, i) => ({ x: x + Math.cos(i / 12 * Math.PI) * w, y: y + Math.sin(i / 12 * Math.PI) * w * 0.16 })), true, true) }
      else if (b.kind === 'slash') {
        const l = r * (0.5 + 0.5 * Math.min(1, t * 3)), w = r * 0.07 * (1 - t), slope = -0.34 * b.dir
        g.fillStyle(b.color, 1 - t * t).fillPoints([{ x: x - l * 0.6, y: y - l * 0.6 * slope }, { x: x + w * slope, y: y - w }, { x: x + l, y: y + l * slope }, { x: x - w * slope, y: y + w }], true)
      }
      else if (b.kind === 'spark') { const fade = 1 - t * t, grow = 0.6 + 0.7 * Math.min(1, t * 3); star(g, x, y, r * grow * 1.25, 4, b.turn, 0x15101c, fade * 0.9); star(g, x, y, r * grow, 4, b.turn, b.color, fade); star(g, x, y, r * grow * 0.55, 4, b.turn, 0xfff8e8, fade) }
      else if (b.kind === 'block') { crescent(g, x - b.dir * 26 * zoom, y, r * (1.1 + t), -60, 60, b.dir, b.color, 0.8 * (1 - t), 0.2); star(g, x, y, r * 0.6 * (1 - t), 6, b.turn, 0xffffff) }
      else {
        const grow = 0.55 + 0.6 * Math.min(1, t * 4)
        // Full for an instant and then only its outline, so the blow is seen under it.
        if (b.age > 5) { const fade = 1 - t; star(g, x, y, r * grow * (1.1 + t * 0.5), 9, b.turn, 0x15101c, fade * 0.8, 9 * fade * zoom); star(g, x, y, r * grow * (1.1 + t * 0.5), 9, b.turn, b.color, fade, 5 * fade * zoom); continue }
        const fade = 1
        star(g, x, y, r * grow * 1.28, 9, b.turn, 0x15101c, fade * 0.9); star(g, x, y, r * grow * 1.08, 9, b.turn, b.color, fade); star(g, x, y, r * grow * 0.66, 8, b.turn + 0.3, 0xfff8e8, fade)
      }
    }
    this.bursts = this.bursts.filter(b => b.age < b.life)
    for (const l of this.labels) l.age += k
    this.labels = this.labels.filter(l => l.age < LABEL_LIFE)
  }

    /** Training: the active hitbox and the body box, so players can learn ranges. */
    trainingBoxes(pen: Pen, f: Fighter, sx: (x: number) => number, sy: (y: number) => number, zoom: number, line = 1) {
      const g = pen, move = f.state === 'attack' ? moveOf(f) : null
      if (move && f.frame > move.startup && f.frame <= move.startup + move.active && !move.projectile) {
        const [ahead, bottom, w, h] = move.box, x0 = f.facing > 0 ? f.x + ahead : f.x - ahead - w
        g.fillStyle(0xff3b3b, 0.16).fillRect(sx(x0), sy(f.y + bottom + h), w * zoom, h * zoom).lineStyle(2 * line, 0xff3b3b, 0.9).strokeRect(sx(x0), sy(f.y + bottom + h), w * zoom, h * zoom)
      }
      const h = f.state === 'crouch' ? BODY.crouch : BODY.stand
      g.lineStyle(line, 0x3fff8f, 0.4).strokeRect(sx(f.x - BODY.half), sy(f.y + h), BODY.half * 2 * zoom, h * zoom)
    }
}
