import { useEffect, useRef, useState } from 'react'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { createPinball, drain, drainExtra, hit, launch, nudge, readPinballBest, readyBall, savePinballBest, type HitKind, type PinballState } from './scoring'
import type { TableControls } from './table'
import { RANK_NAMES, TABLES, isUnlocked, rankFor, tableById, type TableDef, type TableId } from './tables'
import { createPinballAudio, readPinballMuted, savePinballMuted, type PinballAudio } from './audio'
import './pinball.css'

const params = () => typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search)
/** Every table open for testing: /test or ?mesas=todas. Records stay local practice either way. */
const openAll = () => typeof window !== 'undefined' && (/^\/test\/?$/.test(window.location.pathname) || params().get('mesas') === 'todas')
const fresh = (def: TableDef) => createPinball(readPinballBest(def.id), def.text, def.layout.drops.count, def.missions)
const fmt = (n: number) => n.toLocaleString('es-ES')

/** ARCADANZ PINBALL · one table per venue of the collective. Local practice, no DANZPOINTS. */
export default function PinballGame({ onBack }: { onBack: () => void }) {
  const [tableId, setTableId] = useState<TableId | null>(() => { const m = params().get('mesa'); return TABLES.some(t => t.id === m) ? m as TableId : null })
  const def = tableById(tableId)
  const [bests, setBests] = useState(() => Object.fromEntries(TABLES.map(t => [t.id, readPinballBest(t.id)])) as Record<TableId, number>)
  const unlocked = (t: TableDef) => isUnlocked(t, id => bests[id] ?? 0, openAll())
  const [game, setGame] = useState<PinballState>(() => fresh(def))
  const [muted, setMuted] = useState(readPinballMuted)
  const audio = useRef<PinballAudio | null>(null)
  /** Short haptic taps on phones that support them (Android Chrome); silent elsewhere and with reduced motion. */
  const buzz = (ms: number | number[]) => { if (!reduced) try { navigator.vibrate?.(ms) } catch { /* Optional. */ } }
  const sound = () => (audio.current ??= createPinballAudio(readPinballMuted()))
  const state = useRef(game)
  const [paused, setPaused] = useState(false)
  const [charge, setCharge] = useState(0)
  const host = useRef<HTMLDivElement>(null)
  const table = useRef<{ pause: (p: boolean) => void; nudge: (dx: number) => void; destroy: () => void } | null>(null)
  const controls = useRef<TableControls>({ left: false, right: false, plunger: 0, tilted: false })
  const chargeStart = useRef<number | null>(null)
  const reduced = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const commit = (next: PinballState) => {
    if (next === state.current) return
    const prev = state.current
    state.current = next; controls.current.tilted = next.phase === 'tilt'; setGame(next)
    if (next.message !== prev.message && /JACKPOT|COMPLETADO|BANCO COMPLETO|MULTIBALL|MISIÓN/.test(next.message)) { audio.current?.jackpot(); buzz([30, 40, 30]) }
    audio.current?.setMode(Boolean(next.rage))
    if (next.phase === 'over') { savePinballBest(next.score, def.id); setBests(b => ({ ...b, [def.id]: Math.max(b[def.id] ?? 0, next.score) })) }
  }
  const running = game.phase === 'launch' || game.phase === 'playing' || game.phase === 'tilt'

  useEffect(() => {
    if (!running || !host.current || table.current) return
    let cancelled = false
    void import('./table').then(({ createPinballTable }) => {
      if (cancelled || !host.current) return
      table.current = createPinballTable(host.current, {
        def,
        controls: () => controls.current,
        onHit: (kind: HitKind, index: number) => { if (state.current.phase === 'playing') { audio.current?.hit(kind); if (kind === 'pop' || kind === 'sling' || kind === 'saucer') buzz(12) } commit(hit(state.current, kind, performance.now(), index)) },
        onDrain: () => { audio.current?.drain(); commit(drain(state.current, performance.now())) },
        onLaunchReady: () => { controls.current.plunger = 0 },
        onLaneRest: () => { if (state.current.phase === 'playing') commit({ ...state.current, phase: 'launch', message: 'Otra vez: mantén LANZAR un poco más.' }) },
        view: () => { const s = state.current; return { letters: s.jko, drops: s.drops, mode: Boolean(s.rage && s.rage.until > performance.now()), superLit: s.superLit, miniLit: s.miniLit, multiplier: s.multiplier, extraBalls: s.phase === 'playing' ? s.extraBalls : 0 } },
        onExtraDrain: () => commit(drainExtra(state.current)),
        reduced,
        use3d: params().get('vista') !== '2d',
      })
    })
    return () => { cancelled = true }
  }, [running, def])
  // Leaving a session (game over or a table change) tears the cabinet down so the next one is built for its table.
  useEffect(() => { if (!running) { table.current?.destroy(); table.current = null } }, [running])
  useEffect(() => () => { table.current?.destroy(); table.current = null; audio.current?.close(); audio.current = null }, [])
  // The club beat plays only while a ball is in play and the game is not paused.
  useEffect(() => { if (running && !paused) audio.current?.start(def.bpm); else audio.current?.stop() }, [running, paused, def])
  const toggleMute = () => { const m = !muted; setMuted(m); savePinballMuted(m); sound().setMuted(m) }
  useEffect(() => { table.current?.pause(paused || !running) }, [paused, running])

  const press = (side: 'left' | 'right', down: boolean) => { if (down && !controls.current[side] && state.current.phase === 'playing') { audio.current?.flipper(); buzz(8) } controls.current[side] = down }
  const startCharge = () => { if (state.current.phase === 'launch') { chargeStart.current = performance.now(); setCharge(0.01) } }
  const releaseCharge = () => {
    if (chargeStart.current === null) return
    const power = Math.min(1, (performance.now() - chargeStart.current) / 900)
    chargeStart.current = null; setCharge(0)
    commit(launch(state.current, performance.now())); audio.current?.launch()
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

  const start = () => { sound().start(def.bpm); commit(readyBall(fresh(def))); setPaused(false); requestArcadeFullscreen() }
  const pick = (t: TableDef) => {
    if (!unlocked(t)) return
    setTableId(t.id); const next = fresh(t); state.current = next; setGame(next)
    const url = new URL(window.location.href); url.searchParams.set('mesa', t.id); window.history.replaceState(window.history.state, '', url)
  }
  const toTables = () => {
    table.current?.destroy(); table.current = null
    setPaused(false); setTableId(null); const next = fresh(def); state.current = next; setGame(next)
    const url = new URL(window.location.href); url.searchParams.delete('mesa'); window.history.replaceState(window.history.state, '', url)
  }
  const rank = rankFor(def, game.phase === 'over' ? game.score : game.best)
  const nextTable = TABLES.find(t => t.unlock?.table === def.id)
  const flipper = (side: 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId); press(side, true) },
    onPointerUp: () => press(side, false), onPointerCancel: () => press(side, false), onLostPointerCapture: () => press(side, false),
  })
  const mult = game.rage ? `×${game.multiplier} · ${game.text.mode} ×${game.rage.multiplier}` : `×${game.multiplier}`
  const multLabel = game.extraBalls > 0 ? `${mult} · MULTIBALL ×2` : mult
  const style = { ['--pb-accent' as string]: def.palette.css }
  return <section className="pinball-game" aria-label={`${def.name}, pinball`} data-phase={game.phase} data-score={game.score} data-ball={game.ball} data-table={tableId ?? ''} style={style}>
    <header className="pinball-top">
      <button type="button" onClick={onBack} aria-label="Salir del pinball">← ARCADE</button>
      <div><strong>{tableId ? def.name : 'DANZ PINBALL'}</strong><span>{tableId ? def.venue.toUpperCase() : 'SALAS DEL COLECTIVO'}</span></div>
      <button type="button" onClick={() => setPaused(p => !p)} disabled={!running}>{paused ? 'SEGUIR' : 'PAUSA'}</button>
    </header>
    <div className="pinball-dmd" aria-live="polite">
      <div className="pinball-dmd-score"><small>PUNTOS</small><b>{fmt(game.score)}</b></div>
      <div className="pinball-dmd-side"><span>BOLA <b>{Math.min(game.ball, game.balls)}/{game.balls}</b></span><span>MULTI <b>{multLabel}</b></span></div>
      <p className="pinball-message" role="status">{game.phase === 'tilt' ? 'TILT · Los flippers se apagan hasta la siguiente bola.' : game.message}</p>
    </div>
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
    {!tableId && !running && <div className="pinball-overlay" role="dialog" aria-label="Elegir mesa">
      <div className="pinball-card pinball-tables">
        <span className="pinball-kicker">ARCADANZ · PINBALL</span>
        <h1>ELIGE SALA.</h1>
        <p>Una mesa por cada sala donde ha sonado el colectivo. Consigue PLATA en una para abrir la siguiente.</p>
        <div className="pinball-table-list">
          {TABLES.map(t => {
            const open = unlocked(t), best = bests[t.id] ?? 0, r = rankFor(t, best), req = t.unlock ? tableById(t.unlock.table) : null
            return <button key={t.id} type="button" className="pinball-table-card" data-locked={!open || undefined} disabled={!open} onClick={() => pick(t)} style={{ ['--pb-accent' as string]: t.palette.css }}>
              <small>{t.order < 9 ? `MESA ${t.order}` : 'EXTRA'} · {t.city.toUpperCase()}</small>
              <strong>{t.name}</strong>
              <span>{open ? t.tagline : `Bloqueada · ${RANK_NAMES[t.unlock!.rank]} en ${req!.name} (${fmt(req!.ranks[t.unlock!.rank])})`}</span>
              <em>{open ? (best ? `Récord ${fmt(best)}${r >= 0 ? ` · ${RANK_NAMES[r]}` : ''}` : 'Sin récord') : '🔒'}</em>
            </button>
          })}
        </div>
        <small>Próximas salas: dinos cuáles y te montamos su mesa. Práctica local, sin DANZPOINTS.</small>
      </div>
    </div>}
    {tableId && (!running || paused) && <div className="pinball-overlay" role="dialog" aria-label="Menú del pinball">
      <div className="pinball-card">
        <span className="pinball-kicker">PINBALL · {def.venue.toUpperCase()} · {def.city.toUpperCase()}</span>
        <h1>{game.phase === 'over' ? 'SESIÓN CERRADA.' : paused && running ? 'EN PAUSA.' : `${def.name}.`}</h1>
        {game.phase === 'over'
          ? <p>{fmt(game.score)} puntos · {rank >= 0 ? `rango ${RANK_NAMES[rank]}` : 'sin rango'} · récord {fmt(game.best)}{nextTable && unlocked(nextTable) && !openAll() && rank >= nextTable.unlock!.rank ? ` · ¡${nextTable.name} desbloqueada!` : ''}</p>
          : <p>{def.story}</p>}
        {def.missions.length > 0 && <ul className="pinball-missions" aria-label="Misiones">{def.missions.map((m, i) => <li key={m.label} data-done={(game.phase !== 'ready' && game.missionsDone[i]) || undefined}>{m.label}</li>)}</ul>}
        <div className="pinball-ranks">{def.ranks.map((r, i) => <span key={i} data-on={(game.phase === 'over' ? rankFor(def, game.score) : rankFor(def, game.best)) >= i || undefined}>{RANK_NAMES[i]}<b>{fmt(r)}</b></span>)}</div>
        <small>Toca la mitad izquierda o derecha para los flippers{def.layout.miniFlipper ? ' (el derecho mueve también el flipper alto)' : ''}, mantén LANZAR y suelta. Teclado: Z / M flippers · Espacio lanzar · X C B empujar.</small>
        <button type="button" className="pinball-back" aria-pressed={!muted} onClick={toggleMute}>{muted ? '🔇 SONIDO: NO' : '🔊 SONIDO: SÍ'}</button>
        {paused && running ? <button type="button" className="pinball-play" onClick={() => { sound(); setPaused(false) }}>SEGUIR LA SESIÓN</button> : <button type="button" className="pinball-play" onClick={start}>{game.phase === 'over' ? 'OTRA SESIÓN' : 'JUGAR'}</button>}
        {!(paused && running) && <button type="button" className="pinball-back" onClick={toTables}>← CAMBIAR DE SALA</button>}
        {game.best > 0 && game.phase !== 'over' && <small>Récord en este navegador: {fmt(game.best)}</small>}
      </div>
    </div>}
  </section>
}
