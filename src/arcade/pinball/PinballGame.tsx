import { useEffect, useRef, useState } from 'react'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { createPinball, drain, hit, launch, nudge, readPinballBest, readyBall, savePinballBest, type HitKind, type PinballState } from './scoring'
import type { TableControls } from './table'
import './pinball.css'

/** TWO HANDS JOKANO · first playable prototype of the approved pinball design. Local practice, no DANZPOINTS. */
export default function PinballGame({ onBack }: { onBack: () => void }) {
  const [game, setGame] = useState<PinballState>(() => createPinball(readPinballBest()))
  const state = useRef(game)
  const [paused, setPaused] = useState(false)
  const [charge, setCharge] = useState(0)
  const host = useRef<HTMLDivElement>(null)
  const table = useRef<{ pause: (p: boolean) => void; nudge: (dx: number) => void; destroy: () => void } | null>(null)
  const controls = useRef<TableControls>({ left: false, right: false, plunger: 0, tilted: false })
  const chargeStart = useRef<number | null>(null)
  const reduced = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const commit = (next: PinballState) => { if (next === state.current) return; state.current = next; controls.current.tilted = next.phase === 'tilt'; setGame(next); if (next.phase === 'over') savePinballBest(next.score) }
  const running = game.phase === 'launch' || game.phase === 'playing' || game.phase === 'tilt'

  useEffect(() => {
    if (!running || !host.current || table.current) return
    let cancelled = false
    void import('./table').then(({ createPinballTable }) => {
      if (cancelled || !host.current) return
      table.current = createPinballTable(host.current, {
        controls: () => controls.current,
        onHit: (kind: HitKind, index: number) => commit(hit(state.current, kind, performance.now(), index)),
        onDrain: () => commit(drain(state.current, performance.now())),
        onLaunchReady: () => { controls.current.plunger = 0 },
        dropsUp: () => state.current.drops.map(d => !d),
        ballInLane: () => state.current.phase === 'launch',
        reduced,
      })
    })
    return () => { cancelled = true }
  }, [running])
  useEffect(() => () => { table.current?.destroy(); table.current = null }, [])
  useEffect(() => { table.current?.pause(paused || !running) }, [paused, running])

  const press = (side: 'left' | 'right', down: boolean) => { controls.current[side] = down }
  const startCharge = () => { if (state.current.phase === 'launch') { chargeStart.current = performance.now(); setCharge(0.01) } }
  const releaseCharge = () => {
    if (chargeStart.current === null) return
    const power = Math.min(1, (performance.now() - chargeStart.current) / 900)
    chargeStart.current = null; setCharge(0)
    commit(launch(state.current, performance.now()))
    controls.current.plunger = Math.max(0.35, power)
    setTimeout(() => { controls.current.plunger = 0 }, 80)
  }
  useEffect(() => {
    if (chargeStart.current === null) return
    let frame = 0
    const tick = () => { if (chargeStart.current === null) return; setCharge(Math.min(1, (performance.now() - chargeStart.current) / 900)); frame = requestAnimationFrame(tick) }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [charge > 0])
  const doNudge = (dx: number) => { const next = nudge(state.current); commit(next); if (next.phase === 'playing' || next.phase === 'tilt') table.current?.nudge(dx) }

  useEffect(() => {
    const keys: Record<string, 'left' | 'right'> = { z: 'left', arrowleft: 'left', m: 'right', arrowright: 'right' }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 'escape') { setPaused(true); return }
      if (keys[k]) { e.preventDefault(); press(keys[k], true) }
      if ((k === ' ' || k === 'arrowdown') && !e.repeat) { e.preventDefault(); startCharge() }
      if (k === 'x') doNudge(-3); if (k === 'c') doNudge(0); if (k === 'b') doNudge(3)
    }
    const up = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (keys[k]) press(keys[k], false); if (k === ' ' || k === 'arrowdown') releaseCharge() }
    const hide = () => { if (document.hidden) { setPaused(true); controls.current.left = controls.current.right = false } }
    const blur = () => { setPaused(true); controls.current.left = controls.current.right = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', blur)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', blur) }
  }, [])

  const start = () => { commit(readyBall(createPinball(readPinballBest()))); setPaused(false); requestArcadeFullscreen() }
  const flipper = (side: 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); press(side, true) },
    onPointerUp: () => press(side, false), onPointerCancel: () => press(side, false), onLostPointerCapture: () => press(side, false),
  })
  const mult = game.rage ? `×${game.multiplier} · RAGE ×${game.rage.multiplier}` : `×${game.multiplier}`
  return <section className="pinball-game" aria-label="Two Hands Jokano, pinball" data-phase={game.phase} data-score={game.score} data-ball={game.ball}>
    <header className="pinball-top">
      <button type="button" onClick={onBack} aria-label="Salir del pinball">← ARCADE</button>
      <div><strong>TWO HANDS <em>JOKANO</em></strong><span>PINBALL · PROTOTIPO</span></div>
      <button type="button" onClick={() => setPaused(p => !p)} disabled={!running}>{paused ? 'SEGUIR' : 'PAUSA'}</button>
    </header>
    <div className="pinball-hud" aria-live="polite">
      <span>PUNTOS<b>{game.score.toLocaleString('es-ES')}</b></span>
      <span>BOLA<b>{Math.min(game.ball, game.balls)}/{game.balls}</b></span>
      <span>MULTI<b>{mult}</b></span>
    </div>
    <p className="pinball-message" role="status">{game.phase === 'tilt' ? 'TILT · Los flippers se apagan hasta la siguiente bola.' : game.message}</p>
    <div className="pinball-stage">
      <div ref={host} className="pinball-canvas" aria-hidden="true"/>
      {running && <>
        <button type="button" className="pinball-zone is-left" aria-label="Flipper izquierdo" {...flipper('left')}><span>◀</span></button>
        <button type="button" className="pinball-zone is-right" aria-label="Flipper derecho" {...flipper('right')}><span>▶</span></button>
      </>}
    </div>
    {running && <div className="pinball-actions">
      <button type="button" className="pinball-nudge" onClick={() => doNudge(-3)} aria-label="Empujar a la izquierda">↖ EMPUJE</button>
      <button type="button" className="pinball-plunger" disabled={game.phase !== 'launch'} onPointerDown={startCharge} onPointerUp={releaseCharge} onPointerCancel={releaseCharge} onKeyDown={e => { if (e.key === 'Enter') { startCharge(); setTimeout(releaseCharge, 500) } }} style={{ ['--charge' as string]: charge }}>LANZAR <small>{game.phase === 'launch' ? 'mantén y suelta' : `${3 - Math.min(3, game.nudges)} empujes`}</small></button>
      <button type="button" className="pinball-nudge" onClick={() => doNudge(3)} aria-label="Empujar a la derecha">EMPUJE ↗</button>
    </div>}
    {(!running || paused) && <div className="pinball-overlay" role="dialog" aria-label="Menú del pinball">
      <div className="pinball-card">
        <span className="pinball-kicker">ARCADANZ · PINBALL · PROTOTIPO</span>
        <h1>{game.phase === 'over' ? 'SESIÓN CERRADA.' : paused && running ? 'EN PAUSA.' : 'TWO HANDS JOKANO.'}</h1>
        <p>{game.phase === 'over' ? `${game.score.toLocaleString('es-ES')} puntos · récord ${game.best.toLocaleString('es-ES')}` : 'Afterparty postapocalíptico: el club está destrozado, pero la cabina sigue sonando. Toca la mitad izquierda o derecha para los flippers, mantén LANZAR y suelta. Rampas y loops seguidos suben el multiplicador; dos bancos de dianas despiertan la rabia de Jokano.'}</p>
        <small>Teclado: Z / M flippers · Espacio lanzar · X C B empujar. Práctica local, sin DANZPOINTS.</small>
        {paused && running ? <button type="button" className="pinball-play" onClick={() => setPaused(false)}>SEGUIR LA SESIÓN</button> : <button type="button" className="pinball-play" onClick={start}>{game.phase === 'over' ? 'OTRA SESIÓN' : 'JUGAR'}</button>}
        {game.best > 0 && game.phase !== 'over' && <small>Récord en este navegador: {game.best.toLocaleString('es-ES')}</small>}
      </div>
    </div>}
  </section>
}
