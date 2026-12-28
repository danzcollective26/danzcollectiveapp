import { useBackStep } from '../backStep'
import { ScoreRank } from '../ranking/Ranking'
import { isBoard, type BoardId } from '../ranking/boards'
import { useEffect, useRef, useState } from 'react'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import ArcadeLobby from '../ArcadeLobby'
import { bossLeft, createPinball, cycleSkill, drain, drainExtra, hit, laneChange, launch, levelLine, nudge, readPinballBest, readyBall, savePinballBest, type HitKind, type PinballState } from './scoring'
import type { TableControls } from './table'
import { RANK_NAMES, TABLES, isUnlocked, rankFor, tableById, type TableDef, type TableId } from './tables'
import { createPinballAudio, readPinballMuted, savePinballMuted, type PinballAudio } from './audio'
import Dmd from './Dmd'
import { daysLeft, markWeekly, readWeekly, saveWeekly, weeklyGoal, weeklyProgress } from './weekly'
import './pinball.css'

const params = () => typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search)
/** Every table open for testing: /test or ?mesas=todas. Records stay local practice either way. */
const openAll = () => typeof window !== 'undefined' && (/^\/test\/?$/.test(window.location.pathname) || params().get('mesas') === 'todas')
/** Testing only (with every table open): ?nivel=3 starts the session at that level. */
const TABLES_SHARED = ['pinball-antro', 'pinball-amazonia', 'pinball-shango'] as const
/** Tables on show: the approved ones, plus the drafts while testing. */
const shownTables = () => TABLES.filter(t => !t.draft || openAll())
const startLevel = () => { const n = Number(params().get('nivel')); return openAll() && n >= 1 && n <= 4 ? Math.floor(n) : 1 }
const fresh = (def: TableDef) => ({ ...createPinball(readPinballBest(def.id), def.text, def.layout.drops.count, def.missions, def.tier, def.layout.boss?.hits), level: startLevel() })
const fmt = (n: number) => n.toLocaleString('es-ES')
const LAST_KEY = 'danz-pinball-last-table'
const readLast = (): TableId | null => { try { return localStorage.getItem(LAST_KEY) as TableId | null } catch { return null } }
/** Lobby thumbnails rendered from the 3D tables; drafts fall back to the cover. */
const THUMBS: Partial<Record<TableId, string>> = { antro: '/arcade/pinball-antro.webp', amazonia: '/arcade/pinball-amazonia.webp', shango: '/arcade/pinball-shango.webp' }

/** ARCADANZ PINBALL · one table per venue of the collective. Local practice, no DANZPOINTS. */
export default function PinballGame({ onBack }: { onBack: () => void }) {
  const [tableId, setTableId] = useState<TableId | null>(() => { const m = params().get('mesa'); return shownTables().some(t => t.id === m) ? m as TableId : null })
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
    if (next.message !== prev.message && /JACKPOT|COMPLETADO|BANCO COMPLETO|MULTIBALL|MISIÓN|SKILL SHOT|BOLA EXTRA|DERROTAD|AMANECER|ARDE/.test(next.message)) { audio.current?.jackpot(); buzz(/MULTIBALL|SUPER|AMANECER|ARDE/.test(next.message) ? [40, 40, 40, 40, 120] : [30, 40, 30]) }
    if (next.phase === 'tilt' && prev.phase !== 'tilt') buzz(300)
    audio.current?.setMode(Boolean(next.rage))
    trackWeek(next)
    if (next.level > prev.level) { audio.current?.jackpot(); buzz([40, 50, 40, 50, 80]); setBanner({ over: 'SUBES DE', big: `NIVEL ${next.level}`, line: levelLine(next.level, next.text, next.tier) }) }
    if (next.phase === 'over') { savePinballBest(next.score, def.id); setBests(b => ({ ...b, [def.id]: Math.max(b[def.id] ?? 0, next.score) })) }
  }
  const [banner, setBanner] = useState<{ over: string; big: string; line: string } | null>(null)
  const [weekly, setWeekly] = useState(readWeekly)
  const week = useRef(weekly)
  /** The challenge of the week follows the session as it goes, so closing the app halfway keeps what was done. */
  const trackWeek = (s: PinballState) => {
    const goal = weeklyGoal(def.id, week.current.week), amount = weeklyProgress(goal, s), mark = week.current.tables[def.id]
    // Score changes on every hit: it is written down when it counts, not on each bumper.
    if (!amount || mark?.done || amount <= (mark?.best ?? 0) || (goal.key === 'score' && amount < goal.target && s.phase !== 'over')) return
    const next = markWeekly(week.current, def.id, amount); week.current = next; setWeekly(next); saveWeekly(next)
    if (next.tables[def.id]?.done) { audio.current?.jackpot(); buzz([60, 40, 60, 40, 160]); setBanner({ over: 'CUMPLIDO', big: 'RETO DE LA SEMANA', line: goal.label }) }
  }
  const weekCard = (t: TableDef) => {
    const goal = weeklyGoal(t.id, weekly.week), mark = weekly.tables[t.id], left = daysLeft(Date.now()), best = Math.min(goal.target, mark?.best ?? 0)
    return <div className="pinball-week" data-done={mark?.done || undefined}>
      <small>RETO DE LA SEMANA · {left === 1 ? 'ACABA HOY' : `QUEDAN ${left} DÍAS`}</small>
      <b>{goal.label}</b>
      <i aria-hidden="true"><s style={{ width: `${best / goal.target * 100}%` }}/></i>
      <span>{mark?.done ? '✓ Conseguido' : `Tu mejor sesión: ${fmt(best)} de ${fmt(goal.target)}`}{weekly.total > 0 ? ` · ${weekly.total} ${weekly.total === 1 ? 'reto ganado' : 'retos ganados'} en total` : ''}</span>
    </div>
  }
  useEffect(() => { if (!banner) return; const t = window.setTimeout(() => setBanner(null), 2600); return () => window.clearTimeout(t) }, [banner])
  /** The phone could not draw the 3D cabinet: tables open in 2D from then on. */
  const [flat, setFlat] = useState(false)
  const running = game.phase === 'launch' || game.phase === 'playing' || game.phase === 'tilt'

  useEffect(() => {
    if (!running || !host.current || table.current) return
    let cancelled = false
    void Promise.all([import('./table'), import('./fonts').then(f => f.loadTableFonts(def.id))]).then(([{ createPinballTable }]) => {
      if (cancelled || !host.current) return
      table.current = createPinballTable(host.current, {
        def,
        controls: () => controls.current,
        onHit: (kind: HitKind, index: number) => { if (state.current.phase === 'playing') { audio.current?.hit(kind); if (kind === 'sling') buzz(10); if (kind === 'pop') buzz(14); if (kind === 'saucer' || kind === 'mover' || kind === 'boss') buzz([18, 30, 18]); if (kind === 'skyramp' || kind === 'ramp' || kind === 'loop') buzz(25); if (kind === 'kickback') buzz([20, 30, 60]) } commit(hit(state.current, kind, performance.now(), index)) },
        onDrain: () => { audio.current?.drain(); buzz(state.current.ballSaveUntil > performance.now() ? [15, 40, 15] : 120); commit(drain(state.current, performance.now())) },
        onLaunchReady: () => { controls.current.plunger = 0 },
        onLaneRest: () => { if (state.current.phase === 'playing') commit({ ...state.current, phase: 'launch', message: 'Otra vez: mantén LANZAR un poco más.' }) },
        view: () => { const s = state.current, now = performance.now(); return { letters: s.phase === 'launch' && !s.shootAgain ? s.jko.map((on, i) => on || (i === s.skill && Math.floor(now / 160) % 2 === 0)) as [boolean, boolean, boolean] : s.jko, drops: s.drops, mode: Boolean((s.rage && s.rage.until > now) || (s.wizard && s.wizard.until > now)), superLit: s.superLit, miniLit: s.miniLit, multiplier: s.multiplier, extraBalls: s.phase === 'playing' ? s.extraBalls : 0, level: s.level, boss: bossLeft(s, now), bossMax: s.bossMax, topLanes: s.phase === 'launch' && !s.shootAgain ? s.topLanes.map((on, i) => on || (i === s.skill && Math.floor(now / 160) % 2 === 0)) : s.topLanes } },
        onExtraDrain: () => commit(drainExtra(state.current)),
        reduced,
        use3d: !flat && params().get('vista') !== '2d',
        on3dFail: () => { table.current?.destroy(); table.current = null; setFlat(true) },
      })
    })
    return () => { cancelled = true }
  }, [running, def, flat])
  // Leaving a session (game over or a table change) tears the cabinet down so the next one is built for its table.
  useEffect(() => { if (!running) { table.current?.destroy(); table.current = null } }, [running])
  useEffect(() => () => { table.current?.destroy(); table.current = null; audio.current?.close(); audio.current = null }, [])
  // The club beat plays only while a ball is in play and the game is not paused.
  useEffect(() => { if (running && !paused) audio.current?.start(Math.round(def.bpm * (1 + 0.04 * (game.level - 1)))); else audio.current?.stop() }, [running, paused, def, game.level])
  const toggleMute = () => { const m = !muted; setMuted(m); savePinballMuted(m); sound().setMuted(m) }
  useEffect(() => { table.current?.pause(paused || !running) }, [paused, running])

  const [pressed, setPressed] = useState({ left: false, right: false })
  const press = (side: 'left' | 'right', down: boolean) => {
    if (controls.current[side] === down) return
    if (down && state.current.phase === 'playing') { audio.current?.flipper(); buzz(8); commit(laneChange(state.current, side === 'left' ? -1 : 1)) }
    controls.current[side] = down; setPressed(p => ({ ...p, [side]: down }))
  }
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
  // Ball save: the ball goes back to the lane and relaunches by itself (SHOOT AGAIN), as on a real machine.
  useEffect(() => {
    if (game.phase !== 'launch' || !game.shootAgain || paused) return
    const t = window.setTimeout(() => { commit(launch(state.current, performance.now())); audio.current?.launch(); controls.current.plunger = 0.85; setTimeout(() => { controls.current.plunger = 0 }, 80) }, 900)
    return () => window.clearTimeout(t)
  }, [game.phase, game.shootAgain, paused])
  // Skill shot: the lit letter moves on while the ball waits in the lane.
  useEffect(() => {
    if (game.phase !== 'launch' || game.shootAgain || paused) return
    const t = window.setInterval(() => commit(cycleSkill(state.current)), 700)
    return () => window.clearInterval(t)
  }, [game.phase, game.shootAgain, paused])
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
  /** Lobby choice: the last table played if it is still open, else the first open one. */
  const [lobbyId, setLobbyId] = useState<TableId>(() => { const last = readLast(), list = shownTables(); return (list.find(t => t.id === last) ?? list[0]).id })
  const playTable = (t: TableDef) => {
    if (!unlocked(t)) return
    try { localStorage.setItem(LAST_KEY, t.id) } catch { /* Private mode. */ }
    pick(t); sound().start(t.bpm); const next = readyBall(fresh(t)); state.current = next; setGame(next); setPaused(false); requestArcadeFullscreen()
  }
  const toTables = () => {
    table.current?.destroy(); table.current = null
    setPaused(false); setTableId(null); const next = fresh(def); state.current = next; setGame(next)
    const url = new URL(window.location.href); url.searchParams.delete('mesa'); window.history.replaceState(window.history.state, '', url)
  }
  const step = () => { if (running && !paused) setPaused(true); else toTables() }
  useBackStep(tableId !== null, step)
  const rank = rankFor(def, game.phase === 'over' ? game.score : game.best)
  const nextTable = shownTables().find(t => t.unlock?.table === def.id)
  // Flipper input. Touch is read with native touch events on the whole game (each finger is tracked, so both
  // flippers work at once and a finger that slides keeps its flipper); mouse and pen use pointer events.
  // Owner's report 11/12: on the phone the flippers did not respond to the half-screen zones.
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = section.current; if (!el) return
    const fingers = new Map<number, 'left' | 'right'>()
    const sync = () => { const v = [...fingers.values()]; press('left', v.includes('left')); press('right', v.includes('right')) }
    const sideOf = (target: EventTarget | null, x: number): 'left' | 'right' | null => {
      const t = target as HTMLElement | null
      const marked = t?.closest?.('[data-flip]') as HTMLElement | null
      if (marked) return marked.dataset.flip as 'left' | 'right'
      if (t?.closest?.('.pinball-stage')) return x < window.innerWidth / 2 ? 'left' : 'right'
      return null
    }
    const start = (e: TouchEvent) => {
      if (!['launch', 'playing', 'tilt'].includes(state.current.phase)) return
      let handled = false
      for (const t of Array.from(e.changedTouches)) { const side = sideOf(t.target, t.clientX); if (side) { fingers.set(t.identifier, side); handled = true } }
      if (handled) { e.preventDefault(); sync() }
    }
    const end = (e: TouchEvent) => {
      let handled = false
      for (const t of Array.from(e.changedTouches)) if (fingers.delete(t.identifier)) handled = true
      if (handled) { e.preventDefault(); sync() }
    }
    const pdown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !['launch', 'playing', 'tilt'].includes(state.current.phase)) return
      const side = sideOf(e.target, e.clientX); if (!side) return
      e.preventDefault(); fingers.set(-1 - e.pointerId, side); sync()
    }
    const pup = (e: PointerEvent) => { if (fingers.delete(-1 - e.pointerId)) sync() }
    const release = () => { fingers.clear(); sync() }
    el.addEventListener('touchstart', start, { passive: false }); el.addEventListener('touchend', end, { passive: false }); el.addEventListener('touchcancel', end, { passive: false })
    el.addEventListener('pointerdown', pdown); window.addEventListener('pointerup', pup); window.addEventListener('pointercancel', pup); window.addEventListener('blur', release)
    return () => {
      el.removeEventListener('touchstart', start); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end)
      el.removeEventListener('pointerdown', pdown); window.removeEventListener('pointerup', pup); window.removeEventListener('pointercancel', pup); window.removeEventListener('blur', release)
    }
  }, [])
  const mult = game.rage ? `×${game.multiplier} · ${game.text.mode} ×${game.rage.multiplier}` : `×${game.multiplier}`
  const multLabel = game.extraBalls > 0 ? `${mult} · MULTIBALL ×2` : mult
  const style = { ['--pb-accent' as string]: def.palette.css }
  return <section ref={section} className="pinball-game" aria-label={`${def.name}, pinball`} data-phase={game.phase} data-score={game.score} data-ball={game.ball} data-table={tableId ?? ''} style={style}>
    {/* One compact row (exit, score display, pause) so the table gets almost the whole screen. */}
    <header className="pinball-top">
      <button type="button" onClick={step} aria-label={running && !paused ? 'Pausar y ver opciones' : 'Volver a las mesas'}>←</button>
      <div className="pinball-dmd" aria-live="polite">
        <Dmd score={game.score} ball={Math.min(game.ball, game.balls)} balls={game.balls} level={game.level} mult={game.wizard ? '×3' : `×${game.multiplier}${game.extraBalls > 0 ? ' MB' : ''}`} name={def.name} message={game.phase === 'tilt' ? 'TILT · Los flippers se apagan hasta la siguiente bola.' : game.message} skill={game.phase === 'launch' && !game.shootAgain ? game.text.letters[game.skill] : null}/>
        <div className="pinball-sr"><span>{def.name} · PUNTOS {fmt(game.score)}</span><span>BOLA {Math.min(game.ball, game.balls)}/{game.balls} · NIVEL {game.level}/4 · {multLabel}</span></div>
        <p className="pinball-message pinball-sr" role="status">{game.phase === 'tilt' ? 'TILT · Los flippers se apagan hasta la siguiente bola.' : game.message}</p>
      </div>
      <button type="button" onClick={() => setPaused(p => !p)} disabled={!running} aria-label={paused ? 'Seguir' : 'Pausa'}>{paused ? '▶' : 'II'}</button>
    </header>
    <div className="pinball-stage">
      <div ref={host} className="pinball-canvas" aria-hidden="true"/>
      {running && <>
        <div className="pinball-zone is-left" data-flip="left" data-pressed={pressed.left || undefined} aria-hidden="true"/>
        <div className="pinball-zone is-right" data-flip="right" data-pressed={pressed.right || undefined} aria-hidden="true"/>
      </>}
      {banner && <div key={banner.big} className={`pinball-levelup${banner.big.length > 9 ? ' is-long' : ''}`} aria-hidden="true"><small>{banner.over}</small><b>{banner.big}</b><span>{banner.line}</span></div>}
    </div>
    {running && <div className="pinball-actions">
      <button type="button" className="pinball-flip" data-flip="left" data-pressed={pressed.left || undefined} aria-label="Flipper izquierdo">◀<small>FLIPPER</small></button>
      {game.phase === 'launch'
        ? <button type="button" className="pinball-plunger" onPointerDown={startCharge} onPointerUp={releaseCharge} onPointerCancel={releaseCharge} onKeyDown={e => { if (e.key === 'Enter') { startCharge(); setTimeout(releaseCharge, 500) } }} style={{ ['--charge' as string]: charge }}>LANZAR <small>mantén y suelta</small></button>
        : <div className="pinball-nudge" role="group" aria-label="Empujar la mesa">
            <button type="button" onClick={() => doNudge(-2.5)} aria-label="Empujar a la izquierda">◀</button>
            <span>EMPUJE<small>{3 - Math.min(3, game.nudges)} antes del TILT</small></span>
            <button type="button" onClick={() => doNudge(2.5)} aria-label="Empujar a la derecha">▶</button>
          </div>}
      <button type="button" className="pinball-flip" data-flip="right" data-pressed={pressed.right || undefined} aria-label="Flipper derecho">▶<small>FLIPPER</small></button>
    </div>}
    {!tableId && !running && (() => {
      const choice = tableById(lobbyId)
      return <ArcadeLobby title="PINBALL" startWith="antro" art="/arcade/twohandsjokano-cover.webp" accent={choice.palette.css}
        modesLabel="Mesa" mode={lobbyId} onMode={id => { const t = tableById(id as TableId); if (unlocked(t)) setLobbyId(t.id) }}
        modes={shownTables().map(t => {
          const open = unlocked(t), best = bests[t.id] ?? 0, r = rankFor(t, best), req = t.unlock ? tableById(t.unlock.table) : null
          return { id: t.id, name: t.name, badge: `${t.order < 9 ? `MESA ${t.order}` : 'EXTRA'} · ${t.size.toUpperCase()} · ${'★'.repeat(t.tier + 1)}${'☆'.repeat(2 - t.tier)}`, image: THUMBS[t.id] ?? '/arcade/twohandsjokano-cover.webp',
            note: open ? `${['Fácil', 'Media', 'Difícil'][t.tier]}, ${t.size.toLowerCase()}. ${t.tagline}` : `Bloqueada · ${RANK_NAMES[t.unlock!.rank]} en ${req!.name} (${fmt(req!.ranks[t.unlock!.rank])})`,
            locked: open ? undefined : `Consigue ${RANK_NAMES[t.unlock!.rank]} en ${req!.name} (${fmt(req!.ranks[t.unlock!.rank])} puntos) y se abre.`,
            stat: open ? (best ? `${fmt(best)}${r >= 0 ? ` · ${RANK_NAMES[r]}` : ''}` : 'Sin récord') : undefined }
        })}
        summary={`${choice.size} · dificultad ${['suave', 'media', 'alta'][choice.tier]} · récord ${fmt(bests[choice.id] ?? 0)}`}
        event={<p className="pinball-week-chip">{weekly.tables[choice.id]?.done ? '✓ Reto de la semana conseguido' : `Reto de la semana: ${weeklyGoal(choice.id, weekly.week).label}`}</p>}
        settings={<>{weekCard(choice)}<button type="button" className="pinball-lobby-sound" aria-pressed={!muted} onClick={toggleMute}>{muted ? '🔇 SONIDO: NO' : '🔊 SONIDO: SÍ'}</button></>}
        help={<><p>Pulsa los botones FLIPPER o toca la mitad izquierda o derecha de la mesa. Mantén LANZAR y suelta.</p><p>Consigue PLATA en una mesa para abrir la siguiente. Teclado: Z / M flippers · Espacio lanzar · X C B empujar.</p><p>Cada mesa tiene un <b>reto de la semana</b>, el mismo para todo el mundo. Cambia los lunes y cuenta tu mejor sesión.</p><p>La clasificación no da DANZPOINTS.</p></>}
        onBack={onBack} ranking={{ boards: TABLES_SHARED, start: isBoard(`pinball-${choice.id}`) ? `pinball-${choice.id}` as BoardId : undefined }} action={{ label: 'JUGAR AHORA', hint: `${choice.name} · 3 bolas`, onClick: () => playTable(choice), disabled: !unlocked(choice) }} />
    })()}
    {tableId && (!running || paused) && <div className="pinball-overlay" role="dialog" aria-label="Menú del pinball">
      <div className="pinball-card">
        <span className="pinball-kicker">PINBALL · {def.venue.toUpperCase()} · {def.city.toUpperCase()}</span>
        <h1>{game.phase === 'over' ? 'SESIÓN CERRADA.' : paused && running ? 'EN PAUSA.' : `${def.name}.`}</h1>
        {game.phase === 'over'
          ? <p>{fmt(game.score)} puntos · {rank >= 0 ? `rango ${RANK_NAMES[rank]}` : 'sin rango'} · récord {fmt(game.best)}{nextTable && unlocked(nextTable) && !openAll() && rank >= nextTable.unlock!.rank ? ` · ¡${nextTable.name} desbloqueada!` : ''}</p>
          : <p>{def.story}</p>}
        {game.phase === 'over' && !openAll() && isBoard(`pinball-${def.id}`) && <ScoreRank board={`pinball-${def.id}` as BoardId} score={game.score} boards={TABLES_SHARED}/>}
        {weekCard(def)}
        {def.missions.length > 0 && <ul className="pinball-missions" aria-label="Misiones">{def.missions.map((m, i) => <li key={m.label} data-done={(game.phase !== 'ready' && game.missionsDone[i]) || undefined}>{m.label}</li>)}</ul>}
        <div className="pinball-ranks">{def.ranks.map((r, i) => <span key={i} data-on={(game.phase === 'over' ? rankFor(def, game.score) : rankFor(def, game.best)) >= i || undefined}>{RANK_NAMES[i]}<b>{fmt(r)}</b></span>)}</div>
        <small>Pulsa los botones FLIPPER o toca la mitad izquierda o derecha de la mesa{def.layout.upperFlippers ? ' (mueven también las palas de arriba)' : def.layout.miniFlipper ? ' (el izquierdo mueve también la pala alta)' : ''}, mantén LANZAR y suelta. Teclado: Z / M flippers · Espacio lanzar · X C B empujar.</small>
        <button type="button" className="pinball-back" aria-pressed={!muted} onClick={toggleMute}>{muted ? '🔇 SONIDO: NO' : '🔊 SONIDO: SÍ'}</button>
        {paused && running ? <button type="button" className="pinball-play" onClick={() => { sound(); setPaused(false) }}>SEGUIR LA SESIÓN</button> : <button type="button" className="pinball-play" onClick={start}>{game.phase === 'over' ? 'OTRA SESIÓN' : 'JUGAR'}</button>}
        <button type="button" className="pinball-back" onClick={toTables}>SALIR AL MENÚ</button>
        {game.best > 0 && game.phase !== 'over' && <small>Récord en este navegador: {fmt(game.best)}</small>}
      </div>
    </div>}
  </section>
}
