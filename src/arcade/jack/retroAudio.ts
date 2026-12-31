import type { Game } from '../../snake.ts'
import { GAIN, type Volumes } from './volume.ts'

/** RETRO sounds like a machine of its time: one square-wave voice, four notes walking and a beep for everything. */
export type RetroSound = 'walk' | 'eat' | 'level' | 'over' | 'win'
export function retroEvents(game: Game, before: Game): RetroSound[] {
  if (game === before || game.steps < before.steps && !game.over) return []
  if (game.won && !before.won) return ['win']
  if (game.over && !before.over) return ['over']
  if (game.score > before.score) return [game.levelUp || Math.floor(game.score / 50) > Math.floor(before.score / 50) ? 'level' : 'eat']
  return game.running && game.steps > before.steps ? ['walk'] : []
}
const NOTES: Record<Exclude<RetroSound, 'walk'>, readonly number[]> = { eat: [660, 990], level: [523, 659, 784, 1047], over: [392, 330, 262, 165], win: [523, 659, 784, 1047, 1319, 1568] }
const WALK = [110, 98, 87, 98]
export function createRetroAudio() {
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  let ctx: AudioContext | null = null, step = 0
  const beep = (freq: number, at: number, length: number, gain: number) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = 'square'; o.frequency.value = freq
    g.gain.setValueAtTime(gain, at); g.gain.setValueAtTime(gain, at + length * .8); g.gain.linearRampToValueAtTime(0, at + length); o.connect(g); g.connect(ctx!.destination); o.start(at); o.stop(at + length + .01)
  }
  return {
    play(sound: RetroSound, volumes: Volumes) {
      const loud = GAIN[sound === 'walk' ? volumes.music : volumes.fx]; if (!Context || !loud) return
      try {
        ctx ??= new Context(); if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
        const t = ctx.currentTime + .005
        if (sound === 'walk') beep(WALK[step++ % 4] * 2, t, .05, .05 * loud)
        else NOTES[sound].forEach((f, i) => beep(f, t + i * .08, .075, .13 * loud))
      } catch { /* Silent, but playable. */ }
    },
    dispose() { const c = ctx; ctx = null; if (c) void c.close().catch(() => {}) },
  }
}
