import { useEffect, useRef, useState } from 'react'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { addBall, flipperTip, step, type Ball, type World } from './engine'
import { createFlipperInput, type Side } from './flipperInput'
import { createDmd } from './dmd'
import { createRenderer } from './render'
import { BALLS, createGame, current, drain, goalsMet, hit, laneChange, launch, MISSIONS, nudge, RANKS, readProgress, readyBall, recordGame, saveProgress, takeActions, type Hit, type PinballGame as Game, type Progress } from './rules'
import { ballInLane, buildAntro, LANE_X, LANE_REST_Y, TABLES, type AntroLayout, type TableId } from './tables'
import './pinball.css'

/**
 * DANZ PINBALL · one table per venue of the collective. Table 1: EL ANTRO. Own sub-stepped physics,
 * Canvas 2D art, dot-matrix display, missions with ranks, 1–2 players by turns and table unlocks.
 * Local practice only: no DANZPOINTS, scores stay in this browser.
 */
const STEP = 1 / 120
type Snap = { phase: Game['phase']; turn: number; ball: number; scores: number[]; rank: number; laneReady: boolean; message: string; done: number; kickback: boolean; multiball: boolean }
const snapOf = (g: Game, laneReady: boolean): Snap => ({ phase: g.phase, turn: g.turn, ball: current(g).ball, scores: g.players.map(p => p.score), rank: current(g).rank, laneReady, message: g.message, done: current(g).done.length, kickback: current(g).kickback, multiball: Boolean(g.multiball) })

export default function PinballGame({ onBack }: { onBack: () => void }) {
  const [progress, setProgress] = useState<Progress>(() => readProgress())
  const [tableId, setTableId] = useState<TableId>('antro')
  const [players, setPlayers] = useState(1)
  const [snap, setSnap] = useState<Snap | null>(null)
  const [paused, setPaused] = useState(false)
  const [charge, setCharge] = useState(0)
  const [result, setResult] = useState<{ game: Game; unlocked: TableId[] } | null>(null)
  const stage = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLCanvasElement>(null), dmdRef = useRef<HTMLCanvasElement>(null)
  const sim = useRef<{ world: World; layout: AntroLayout; game: Game } | null>(null)
  const [controls] = useState(createFlipperInput)
  const pausedRef = useRef(false)
  const chargeStart = useRef<number | null>(null)
  const reduced = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const running = snap !== null && snap.phase !== 'over'

  useEffect(() => { pausedRef.current = paused; if (paused) controls.clear() }, [paused])

  // Game loop: fixed 120 Hz physics, one render per animation frame.
  useEffect(() => {
    if (!running || !canvasRef.current || !stage.current || !dmdRef.current || !sim.current) return
    const s = sim.current
    const renderer = createRenderer(canvasRef.current, s.layout, reduced)
    const dmd = createDmd(dmdRef.current)
    const fit = () => { const box = stage.current!.getBoundingClientRect(); renderer.resize(box.width, box.height); dmd.resize(dmdRef.current!.parentElement!.getBoundingClientRect().width) }
    fit()
    const observer = new ResizeObserver(fit); observer.observe(stage.current)
    const cooldown = new Map<string, number>()
    let frame = 0, last = performance.now(), acc = 0, lastSnap = 0, launchQueue: number[] = []
    const prevPressed = { left: false, right: false }

    const commit = (next: Game) => { s.game = next }
    const serve = (auto: boolean) => { const b = addBall(s.world, LANE_X, LANE_REST_Y - 2); if (auto) launchQueue.push(b.id) }
    const once = (key: string, now: number, ms: number) => { if ((cooldown.get(key) ?? 0) > now) return false; cooldown.set(key, now + ms); return true }

    const handle = (now: number) => {
      const w = s.world
      for (const ev of w.events) {
        if (ev.type === 'drain') { commit(drain(s.game, now, w.balls.length)); if (navigator.vibrate && !reduced) navigator.vibrate(25); continue }
        if (ev.type === 'eject') continue
        const [name, idx] = ev.id.split('-'), index = Number(idx ?? 0)
        let kind: Hit | null = null
        if (ev.type === 'capture' && name === 'scoop') kind = 'scoop'
        else if (ev.type === 'cross') kind = name === 'lane' ? 'lane' : name === 'loop' ? 'loop' : name === 'ramp' ? 'ramp' : name === 'spinner' ? 'spinner' : name === 'inlane' ? 'inlane' : name === 'outlane' ? 'outlane' : null
        else if (ev.type === 'hit') {
          if (name === 'pop' && once(ev.id, now, 60)) kind = 'pop'
          else if (name === 'sling' && ev.speed > 40 && once(ev.id, now, 120)) kind = 'sling'
          else if (name === 'drop' && ev.speed > 25 && once(ev.id, now, 200)) kind = 'drop'
          else if (name === 'focus' && ev.speed > 60 && once(ev.id, now, 250)) kind = 'focus'
        }
        if (!kind) continue
        const ball = w.balls.find(b => b.id === ev.ball)
        renderer.flash(ev.id, now, ball?.x, ball?.y, kind === 'pop' ? '#ff5fa2' : kind === 'sling' ? '#d9ff6b' : '#f3efe4')
        commit(hit(s.game, kind, now, index, ev.ball))
      }
      w.events.length = 0
      for (const a of takeActions(s.game)) {
        if (a.type === 'kickback') { const b = w.balls.find(x => x.id === a.ball); if (b) { b.vx = 70; b.vy = -1550 } }
        else if (a.type === 'addBall') serve(true)
        else if (a.type === 'serve') serve(false)
      }
      // Glasses follow the rules: knocked ones stop colliding.
      const p = current(s.game)
      s.layout.drops.forEach((d, i) => { d.on = !p.drops[i] })
      // A new turn starts with an empty table: put its ball in the lane.
      if (s.game.phase === 'launch' && !w.balls.length) serve(false)
    }

    const tick = (t: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (t - last) / 1000); last = t
      const w = s.world, g = s.game
      if (!pausedRef.current && g.phase !== 'over') {
        acc += dt
        let steps = 0
        while (acc >= STEP && steps < 6) {
          const dead = s.game.phase === 'tilt'
          for (const [i, side] of (['left', 'right'] as const).entries()) {
            const pressed = controls.step(side) && !dead
            w.flippers[i].pressed = pressed
            if (pressed && !prevPressed[side]) commit(laneChange(s.game, side))
            prevPressed[side] = pressed
          }
          step(w, STEP); handle(t)
          // Multiball balls launch themselves once they settle in the lane.
          launchQueue = launchQueue.filter(id => { const b = w.balls.find(x => x.id === id); if (!b) return false; if (ballInLane(b)) { b.vy = -1700; return false } return true })
          rescueStuck(w)
          acc -= STEP; steps++
        }
        if (steps === 6) acc = 0
      }
      renderer.draw(w, s.game, t, dt)
      const p = current(s.game), recent = t - s.game.messageAt < 2600
      dmd.draw(recent ? { big: '', small: '', scroll: s.game.message } : { big: p.score.toLocaleString('es-ES'), small: `${s.game.players.length > 1 ? `J${s.game.turn + 1} · ` : ''}BOLA ${Math.min(p.ball, BALLS)} · ${RANKS[p.rank]}` }, t)
      const laneReady = w.balls.some(b => ballInLane(b))
      if (t - lastSnap > 200 || s.game.phase !== snapRef.phase || laneReady !== snapRef.laneReady) {
        lastSnap = t; const next = snapOf(s.game, laneReady); snapRef = next; setSnap(next)
        if (s.game.phase === 'over') finish(s.game)
      }
    }
    let snapRef = snapOf(s.game, false)
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); renderer.destroy() }
  }, [running])

  function rescueStuck(w: World) {
    for (const b of w.balls) {
      if (b.still < 3 || ballInLane(b) || b.held) continue
      const cradled = w.flippers.some(f => { const tip = flipperTip(f); return f.pressed && Math.hypot(b.x - (f.px + tip.x) / 2, b.y - (f.py + tip.y) / 2) < 50 })
      if (!cradled) { b.vy = -420; b.vx = b.x < 167 ? 160 : -160; b.still = 0 }
    }
  }

  function finish(game: Game) {
    const before = readProgress(), unlocked = goalsMet(game, before), next = recordGame(game, before)
    saveProgress(next); setProgress(next); setResult({ game, unlocked })
  }

  // Pause when the page hides, the window loses focus or the phone turns; release the flippers.
  useEffect(() => {
    const stop = () => { if (sim.current && sim.current.game.phase !== 'over') setPaused(true); controls.clear() }
    const hide = () => { if (document.hidden) stop() }
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', stop); window.addEventListener('orientationchange', stop)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', stop); window.removeEventListener('orientationchange', stop) }
  }, [])

  const start = () => {
    const { world, layout } = buildAntro()
    const game = readyBall(createGame(tableId, players), performance.now())
    addBall(world, LANE_X, LANE_REST_Y - 2)
    controls.clear()
    sim.current = { world, layout, game }
    setResult(null); setPaused(false); setSnap(snapOf(game, false)); requestArcadeFullscreen()
  }
  const plungeFrom = (power: number) => {
    const s = sim.current; if (!s) return
    const b = s.world.balls.find((x: Ball) => ballInLane(x)); if (!b) return
    b.vy = -(1250 + power * 750)
    if (s.game.phase === 'launch') s.game = launch(s.game, performance.now())
  }
  const startCharge = () => { if (snap?.laneReady && !paused) { chargeStart.current = performance.now(); setCharge(0.01) } }
  const releaseCharge = () => {
    if (chargeStart.current === null) return
    const power = Math.min(1, (performance.now() - chargeStart.current) / 900)
    chargeStart.current = null; setCharge(0); plungeFrom(power)
  }
  useEffect(() => {
    if (!charge) return
    let f = 0
    const tick = () => { if (chargeStart.current === null) return; setCharge(Math.min(1, (performance.now() - chargeStart.current) / 900)); f = requestAnimationFrame(tick) }
    f = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(f)
  }, [charge > 0])
  const doNudge = (dx: number) => {
    const s = sim.current; if (!s || paused) return
    s.game = nudge(s.game, performance.now())
    for (const b of s.world.balls) if (!b.held && !ballInLane(b)) { b.vx += dx * 70; b.vy -= 130 }
    if (!reduced) { stage.current?.classList.remove('is-shaking'); void stage.current?.offsetWidth; stage.current?.classList.add('is-shaking') }
  }

  useEffect(() => {
    const keys: Record<string, 'left' | 'right'> = { z: 'left', arrowleft: 'left', m: 'right', arrowright: 'right' }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 'escape') { setPaused(true); return }
      if (keys[k] && running && !pausedRef.current) { e.preventDefault(); if (!e.repeat) controls.press(keys[k], k) }
      if ((k === ' ' || k === 'arrowdown') && !e.repeat) { e.preventDefault(); startCharge() }
      if (!e.repeat) { if (k === 'x') doNudge(-1); if (k === 'c') doNudge(0); if (k === 'b') doNudge(1) }
    }
    const up = (e: KeyboardEvent) => { const k = e.key.toLowerCase(); if (keys[k]) controls.release(keys[k], k); if (k === ' ' || k === 'arrowdown') releaseCharge() }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  })

  const flipper = (side: Side) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (pausedRef.current || e.button !== 0) return
      e.preventDefault()
      try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* The pointer may already have ended. */ }
      controls.press(side, String(e.pointerId))
    },
    onPointerUp: (e: React.PointerEvent) => controls.release(side, String(e.pointerId)),
    onPointerCancel: (e: React.PointerEvent) => controls.release(side, String(e.pointerId), true),
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      // A regular release already removed the owner. Its short-tap pulse must survive.
      controls.release(side, String(e.pointerId), true)
    },
    onClick: (e: React.MouseEvent) => {
      if (!e.detail && !pausedRef.current) {
        controls.press(side, 'activate'); controls.release(side, 'activate')
      }
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  })
  const table = TABLES.find(t => t.id === tableId)!

  return <section className="pinball-game" aria-label={`DANZ Pinball, mesa ${table.name}`} data-phase={snap?.phase ?? 'ready'} data-score={snap?.scores[snap.turn] ?? 0} data-ball={snap?.ball ?? 1} data-table={tableId}>
    <header className="pinball-top">
      <button type="button" onClick={onBack} aria-label="Salir del pinball">← ARCADE</button>
      <div><strong>TwoHands<em>Jokano</em></strong><span>MESA {table.number} · {table.name}</span></div>
      {running && <div className="pinball-nudges"><button type="button" className="pinball-nudge" onClick={() => doNudge(-1)} aria-label="Empujar a la izquierda">↖</button><button type="button" className="pinball-nudge" onClick={() => doNudge(1)} aria-label="Empujar a la derecha">↗</button></div>}
      <button type="button" onClick={() => setPaused(p => !p)} disabled={!running}>{paused ? 'SEGUIR' : 'PAUSA'}</button>
    </header>
    <div className="pinball-dmd"><canvas ref={dmdRef} role="img" aria-label={snap ? `Marcador: ${snap.scores[snap.turn].toLocaleString('es-ES')} puntos, bola ${Math.min(snap.ball, BALLS)}, rango ${RANKS[snap.rank]}` : 'Marcador'}/></div>
    <p className="pinball-sr" role="status" aria-live="polite">{snap?.message}</p>
    {snap && snap.scores.length > 1 && <div className="pinball-players">{snap.scores.map((sc, i) => <span key={i} className={i === snap.turn ? 'is-turn' : ''}>J{i + 1} <b>{sc.toLocaleString('es-ES')}</b></span>)}</div>}
    <div className="pinball-stage" ref={stage}>
      <canvas ref={canvasRef} className="pinball-canvas" aria-hidden="true"/>
      {running && <>
        <button type="button" className="pinball-zone is-left" aria-label="Flipper izquierdo" {...flipper('left')}><span>◀</span></button>
        <button type="button" className="pinball-zone is-right" aria-label="Flipper derecho" {...flipper('right')}><span>▶</span></button>
      </>}
    </div>
    {running && <div className="pinball-actions">
      <button type="button" className="pinball-paddle" aria-label="Pala izquierda" {...flipper('left')}>◀ PALA IZQ.</button>
      <button type="button" className="pinball-plunger" disabled={!snap?.laneReady || paused} onPointerDown={startCharge} onPointerUp={releaseCharge} onPointerCancel={releaseCharge} onKeyDown={e => { if (e.key === 'Enter' && !e.repeat) { startCharge(); setTimeout(releaseCharge, 500) } }} style={{ ['--charge' as string]: charge }}>LANZAR <small>{snap?.laneReady ? 'mantén y suelta' : snap?.multiball ? 'MULTIBOLA' : `${MISSIONS.length - (snap?.done ?? 0)} misiones`}</small></button>
      <button type="button" className="pinball-paddle" aria-label="Pala derecha" {...flipper('right')}>PALA DER. ▶</button>
    </div>}
    {(!running || paused) && <div className="pinball-overlay" role="dialog" aria-label="Menú del pinball">
      <div className="pinball-card">
        <span className="pinball-kicker">ARCADANZ · PINBALL · LAS SALAS</span>
        {paused && running ? <>
          <h1>EN PAUSA.</h1>
          <p>Los flippers se sueltan al pausar. Sigue cuando quieras.</p>
          <button type="button" className="pinball-play" onClick={() => setPaused(false)}>SEGUIR LA SESIÓN</button>
        </> : <>
          <h1>{result ? 'SESIÓN CERRADA.' : 'TwoHandsJokano'}</h1>
           {!result && <img src="/arcade/twohandsjokano-cover.webp" alt="Portada de TwoHandsJokano" width="1086" height="1448" decoding="async" style={{ display: 'block', width: 'auto', maxWidth: '100%', height: 'auto', maxHeight: '25dvh', objectFit: 'contain', margin: '0 auto', borderRadius: 8 }} />}
          {result && <div className="pinball-result">
            <p>{result.game.message}</p>
            {result.game.players.map((p, i) => <span key={i}>{result.game.players.length > 1 ? `J${i + 1} · ` : ''}{p.score.toLocaleString('es-ES')} · {RANKS[p.rank]}</span>)}
            {result.unlocked.map(id => <strong key={id} className="pinball-unlock">MESA DESBLOQUEADA · {TABLES.find(t => t.id === id)!.name}</strong>)}
          </div>}
          <p>Una mesa por cada sala donde ha sonado DANZ. Cumple misiones para subir de PÚBLICO a HEADLINER y desbloquea la siguiente sala.</p>
          <div className="pinball-tables" role="group" aria-label="Mesa">
            {TABLES.map(t => {
              const open = progress.unlocked.includes(t.id), playable = open && t.built
              return <button key={t.id} type="button" className="pinball-table" aria-pressed={tableId === t.id} disabled={!playable} onClick={() => setTableId(t.id)}>
                <small>MESA {t.number}{!open ? ' · BLOQUEADA' : !t.built ? ' · EN OBRAS' : ''}</small>
                <strong>{t.name}</strong>
                <span>{!open ? `Para abrirla: ${t.unlock!.text}` : !t.built ? 'Desbloqueada. La mesa se construye con fotos y detalles reales de la sala.' : `${t.venue}. ${t.tagline}`}</span>
                {open && progress.best[t.id] ? <em>Récord: {progress.best[t.id]!.toLocaleString('es-ES')}</em> : null}
              </button>
            })}
          </div>
          <div className="pinball-players-pick" role="group" aria-label="Jugadores">
            {[1, 2].map(n => <button key={n} type="button" aria-pressed={players === n} onClick={() => setPlayers(n)}>{n === 1 ? '1 JUGADOR' : '2 · POR TURNOS'}</button>)}
          </div>
          <button type="button" className="pinball-play" onClick={start}>{result ? 'OTRA SESIÓN' : 'JUGAR'}</button>
          <small>Toca cualquier mitad de la mesa o su botón PALA. Mantén para sujetar la bola. Mantén LANZAR y suelta. Teclado: Z / M flippers · Espacio lanzar · X C B empujar. Práctica local, sin DANZPOINTS.</small>
        </>}
      </div>
    </div>}
  </section>
}
