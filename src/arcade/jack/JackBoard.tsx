import { useEffect, useRef, useState, type HTMLAttributes } from 'react'
import { GRID, type Game } from '../../snake'
import { createFugaAudio, type FugaAudio } from './audio'
import { events, follow, MAX_LEVEL } from './board'
import { createFuga } from './engine'
import { readFuga } from './engine'
import type { DeviceKind } from './rooms'
import { readSkin } from './skins'
import type { Extras } from './practice'
import type { Volumes } from './volume'
import { createStage, type Stage, type View } from './stage3d'

/**
 * Classic, Maze and daily on the stage of LA FUGA. It only draws the state of src/snake.ts and
 * never dispatches a move, so ranked replays stay valid. The 2D board below keeps its cells for
 * assistive tech and takes over if WebGL is missing.
 */
const LAYERS: readonly DeviceKind[] = ['subs', 'caja', 'sinte', 'platos', 'luces']

export default function JackBoard({ game, level, stepMs, sound, faces, flower, extras, onState, ...gestures }: {
  game: Game; level: number; stepMs: number; sound: Volumes; faces: readonly string[]; flower: string; extras: Extras | null; onState: (state: 'loading' | 'ready' | 'failed') => void
} & Pick<HTMLAttributes<HTMLDivElement>, 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onLostPointerCapture'>) {
  const host = useRef<HTMLDivElement>(null), live = useRef({ game, level, stepMs, sound, extras }); live.current = { game, level, stepMs, sound, extras }
  const audio = useRef<FugaAudio | null>(null), [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const el = host.current!, panel = el.parentElement!
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    let failed = false
    const stage: Stage | null = createStage(el, { faces, flower, reduced, skin: readSkin(readFuga()), cells: GRID * GRID, onLost: () => {
      // Same as LA FUGA: a phone back from the background gets its scene rebuilt; after that, the 2D board.
      if (attempt < 2) setAttempt(attempt + 1); else { failed = true; onState('failed') }
    } })
    if (!stage) { onState('failed'); return }
    const view: View = { ...createFuga(1), w: GRID, h: GRID, devices: [], techs: [], robots: [], puddles: [], items: [], tail: null, invulnerable: 0, phase: 'play', board: { key: '', stepMs, lag: 0, trail: [], energy: 0 } }
    const music = createFugaAudio(); audio.current = music; music.volume(live.current.sound)
    let size = '', still = 0
    // The scene fills the screen; the board goes exactly in the gap the HUD leaves for it.
    const fit = () => {
      const box = el.getBoundingClientRect(), gap = panel.querySelector('.game-board-space')?.getBoundingClientRect(); if (!gap || !box.width) return
      const insets = { top: gap.top - box.top, bottom: box.bottom - gap.bottom, left: gap.left - box.left, right: box.right - gap.right }, next = JSON.stringify([box.width, box.height, insets])
      if (next !== size) { size = next; still = 0; stage.resize(box.width, box.height, insets) }
    }
    fit(); const observer = new ResizeObserver(fit); observer.observe(el); const gap = panel.querySelector('.game-board-space'); if (gap) observer.observe(gap)
    let frame = 0, last = performance.now(), time = 0, shown: Game | null = null, shownLevel = level, drawn = 0, heard = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(.1, Math.max(0, (now - last) / 1000)), { game: g, level: lv, stepMs: ms } = live.current; last = now
      // Nothing to draw behind the opaque lobby once the scene is up.
      if (drawn > 2 && panel.querySelector('.arcade-console-menu')) return
      // Paused or over: let the last sparks settle and stop drawing, a still picture costs no battery.
      still = g.running || g !== shown ? 0 : still + dt; if (still > 2) return
      time += dt; const before = shown
      if (g !== before) { follow(view, g, before, lv, ms); if (before) for (const fx of events(g, before, lv, shownLevel)) { stage.effect(fx, view); if (fx.type === 'pick') music.pick(fx.count); else if (fx.type === 'crash') music.crash(); else if (fx.type === 'clear') music.lit(); else if (fx.type === 'tied') music.lit() } shown = g; shownLevel = lv }
      const board = view.board!; if (g.running) board.lag = Math.max(0, board.lag - dt * 1000 / ms * (.9 + .2 * board.lag))
      if (g.running) { music.play(); music.state({ room: view.room, lit: LAYERS.slice(0, lv), drop: lv >= MAX_LEVEL, dark: view.dark > 0, overload: false }) } else music.stop()
      const x = live.current.extras; view.items = x?.item ? [{ ...x.item, id: 1, left: (x.item.until - g.steps) * ms }] : []; view.dark = x?.dark ?? 0; view.shield = x?.shield ?? false; view.beer = x?.slow ?? 0
      if (x?.said && x.said.n !== heard) { const { kind } = x.said; if (kind === 'apagon') music.warn(); else if (kind === 'salvado') { music.shield(); stage.effect({ type: 'shield', at: g.snake[0] }, view) } else { music.item(); stage.effect({ type: 'item', at: g.snake[0], kind }, view) } } heard = x?.said?.n ?? 0
      stage.render(view, time, dt, g.running, g.running ? music.beats() : null); if (++drawn === 2) onState('ready')
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); stage.dispose(); music.dispose(); audio.current = null; if (!failed) onState('loading') }
  }, [attempt])
  useEffect(() => { audio.current?.volume(sound) }, [sound])
  return <div ref={host} className="jack3d" aria-hidden="true" {...gestures} />
}
