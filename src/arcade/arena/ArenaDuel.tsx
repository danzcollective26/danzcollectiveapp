import CollectaMatchMenu from '../CollectaMatchMenu'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import GameSurface from '../GameSurface'
import ModeStinger from '../ModeStinger'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { actArena, actionLabel, createArena, layoutOf, pauseArena, placeBomb, startArena, stepArena, roundMsOf, suddenStart, CURSE_NAMES, type Arena, type Direction, type PlayerId } from './engine'
import { lookWithBoss, readLook, type CollectaLook } from './crew'
import { BOSSES, withBoss } from './boss'
import { createCollectaAudio } from './collectaAudio'
import { buzz } from './haptics'
import { setPendingSetup, takeSetup, starsFor, saveCampaignResult, recordCampaignTry, coachDone, saveCoachDone, COACH_STEPS, saveDailyResult, type ArenaSetup } from './collectaSession'
import { openArena, type StageHandle } from './loadStage'
import { readStyle } from './style'
import { createArenaBot, thinkArenaBotAs } from './bot'
import { worldDirection } from '../versusView'
import { useVersusView } from '../useVersusView'
import VersusJoystick from '../VersusJoystick'
import { cardinalDirection, type StickVector } from '../joystick'
import { DEFAULT_COLLECTA_CONTROLS, type CollectaControls } from '../collectaControls'
import './arena.css'
import '../versusControls.css'

/** Only seats 1 and 2 have hands on the phone; seats 3 and 4 are always the crew. */
type HumanSeat = 0 | 1
const KEYS: Record<string, [HumanSeat, Direction]> = { w: [0, 'up'], s: [0, 'down'], a: [0, 'left'], d: [0, 'right'], ArrowUp: [1, 'up'], ArrowDown: [1, 'down'], ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'] }
const DIRECTIONS: [Direction, string, string][] = [['up', 'Arriba', '↑'], ['left', 'Izquierda', '←'], ['down', 'Abajo', '↓'], ['right', 'Derecha', '→']]

export default function ArenaDuel({ onBack, controls = DEFAULT_COLLECTA_CONTROLS, opponent = 'human', setup: given, look: givenLook }: { onBack: () => void; controls?: CollectaControls; opponent?: 'human' | 'cpu'; setup?: ArenaSetup; look?: CollectaLook }) {
  const solo = opponent === 'cpu'
  // Collecta 2.0: rules, stage rotation, bot level, campaign night or daily challenge, chosen in the hub.
  const [setup] = useState<ArenaSetup>(() => given ?? takeSetup(solo))
  useEffect(() => setPendingSetup(null), [])
  const [look] = useState<CollectaLook>(() => lookWithBoss(givenLook ?? readLook(), setup.boss))
  const audio = useRef<ReturnType<typeof createCollectaAudio> | null>(null)
  // Primera noche: guided steps; the crew waits until the last one.
  const coach = useRef(setup.tutorial && !coachDone() ? 0 : -1), [coachStep, setCoachStep] = useState(coach.current)
  useEffect(() => { if (coachStep !== COACH_STEPS.length - 1) return; const t = window.setTimeout(() => setCoachStep(-1), 4000); return () => window.clearTimeout(t) }, [coachStep])
  const [result, setResult] = useState<{ stars: number; note: string; share?: string } | null>(null)
  const [finale, setFinale] = useState(false), [replaying, setReplaying] = useState(false), finaleTimers = useRef<number[]>([])
  const endFinale = () => { finaleTimers.current.forEach(clearTimeout); finaleTimers.current = []; setReplaying(false); setFinale(false) }
  useEffect(() => () => finaleTimers.current.forEach(clearTimeout), [])
  // The boss walks in for a moment on the first round; the clock and the controls wait.
  const entrance = useRef(0)
  const totalMs = useRef(0)
  const winsNeeded = setup.rules.wins
  // One brain per automatic seat: the crew in solo, and extra seats in a crowd of 3 or 4.
  const brains = useRef([0, 1, 2, 3].map(() => createArenaBot(setup.botLevel)))
  const seats = setup.rules.players ?? 2
  const state = useRef(createArena(setup.seed, 1, [0, 0], setup.rules))
  const [hud, setHud] = useState<Arena>(state.current)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const host = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const pointers = useRef(new Map<number, [HumanSeat, Direction]>())
  const keys = useRef(new Map<string, [HumanSeat, Direction]>())
  const renderer = useRef<StageHandle | null>(null)
  const back = useRef(onBack); back.current = onBack
  const sticks = useRef<[StickVector, StickVector]>([{x:0,y:0},{x:0,y:0}])
  const stickDirection = useRef<[Direction|null,Direction|null]>([null,null])
  const clear = () => { pointers.current.clear(); keys.current.clear(); sticks.current = [{x:0,y:0},{x:0,y:0}]; stickDirection.current = [null,null]; brains.current = [0, 1, 2, 3].map(() => createArenaBot(setup.botLevel)) }
  const sync = (next: Arena) => {
    const resetClock = next.phase === 'playing' && state.current.phase !== 'playing'
    state.current = next; setHud(next); renderer.current?.wake(resetClock)
  }
  /** Sound and the end-of-match bookkeeping follow the engine's events; nothing here changes the rules. */
  const lastCue = useRef(0)
  const cue = (previous: Arena, next: Arena) => {
    const a = audio.current
    if (a) {
      const start = suddenStart(next)
      a.setTheme(layoutOf(next.stage))
      a.setIntensity(Number.isFinite(start) ? (next.elapsed - start + 10_000) / 25_000 : (next.elapsed - (roundMsOf(next) - 15_000)) / 15_000)
      if (next.bombs.length > previous.bombs.length) a.sfx('drop')
      if (next.blasts.length > previous.blasts.filter(b => b.until > next.elapsed).length) a.sfx('blast')
      for (const e of next.events ?? []) {
        if (e.id <= lastCue.current) continue
        lastCue.current = e.id
        buzz(e.kind === 'death' ? [40, 40, 90] : e.kind === 'pickup' && (e.player === 0 || !solo) ? 18 : e.kind === 'revive' ? [20, 30, 20] : 0)
        a.sfx(e.kind === 'pickup' ? (e.detail && e.detail in CURSE_NAMES ? 'curse' : 'pickup') : e.kind === 'curse' ? 'curse' : e.kind === 'death' ? 'death' : e.kind === 'tele' ? 'tele' : e.kind === 'throw' ? 'throw' : e.kind === 'closing' || e.kind === 'trick' ? 'closing' : e.kind === 'strike' ? (e.detail === 'carga' ? 'blast' : 'throw') : e.kind === 'revive' ? 'revive' : 'drop')
      }
    }
    if (previous.phase === 'playing' && next.phase !== 'playing' && next.phase !== 'paused') {
      a?.stop(); if (next.winner === 0 || (!solo && next.winner === 1)) a?.sfx('win')
      totalMs.current += next.elapsed
      endFinale()
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches, replay = still ? 0 : renderer.current?.replay?.() ?? 0
      setFinale(true); setReplaying(replay > 0)
      finaleTimers.current = [window.setTimeout(() => setReplaying(false), replay), window.setTimeout(endFinale, still ? 0 : replay + 1100)]
      if (next.phase === 'match-over' && setup.kind === 'campaign' && setup.levelId) {
        const stars = starsFor(next, setup.crateGoal); saveCampaignResult(setup.levelId, stars); recordCampaignTry(setup.levelId, stars > 0)
        setResult({ stars, note: stars ? `NOCHE SUPERADA · ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : 'LA CREW GANA ESTA NOCHE · INTÉNTALO OTRA VEZ' })
      } else if (next.phase === 'match-over' && setup.kind === 'daily') {
        const seconds = Math.round(totalMs.current / 1000), record = saveDailyResult(next, seconds, setup.crateGoal)
        if (record.won) void Promise.all([import('../../auth/client'), import('./crews')]).then(([a, m]) => a.supabase ? m.sendDaily(a.supabase, record) : false).catch(() => false)
        const dailyStars = starsFor(next, setup.crateGoal ?? 12), mark = '★'.repeat(dailyStars) + '☆'.repeat(3 - dailyStars)
        setResult({ stars: dailyStars, note: next.winner === 0 ? `RETO SUPERADO EN ${seconds} s · MEJOR DE HOY: ${record.won ? `${record.seconds} s` : '—'}` : `RETO FALLIDO · INTENTO ${record.tries}`,
          share: `DANZ Collecta · ${setup.title ?? 'Reto diario'} · ${next.winner === 0 ? `${seconds} s ${mark}` : 'la crew me ganó'} · intento ${record.tries}. ¿Lo mejoras?` })
      }
    }
  }
  const pause = () => { clear(); audio.current?.stop(); sync(pauseArena(state.current)) }
  const landscape = useVersusView(pause)
  // The stage may turn the floor to fill a tall phone; arrows then follow the turned view, as they do in landscape.
  const [turned, setTurned] = useState(false), turnedNow = useRef(false)
  const view = useRef(false); view.current = turnedNow.current || (!solo && landscape)
  const drop = (id: HumanSeat) => { if (entrance.current <= 0 && (!solo || id === 0)) sync(actArena(state.current, id)) }
  const play = () => {
    clear()
    const before = state.current
    let next = startArena(before)
    if (before.phase === 'match-over') { totalMs.current = 0; setResult(null) }
    // Campaign bosses start each round with their upgrades.
    if (setup.boost && before.phase !== 'paused') next = { ...next, players: [next.players[0], { ...next.players[1], range: setup.boost.range ?? next.players[1].range, capacity: setup.boost.capacity ?? next.players[1].capacity, speed: setup.boost.speed ?? next.players[1].speed }] }
    if (setup.boss && before.phase !== 'paused') {
      next = withBoss(next, setup.boss)
      if (next.round === 1 && readStyle() === '3d' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) entrance.current = 1500
    }
    // Help from the house (chosen after three lost tries): P1 starts each round a bit stronger.
    if (setup.assist && before.phase !== 'paused') next = { ...next, players: [{ ...next.players[0], range: Math.max(next.players[0].range, setup.assist.range ?? 0), capacity: Math.max(next.players[0].capacity, setup.assist.capacity ?? 0), speed: Math.max(next.players[0].speed ?? 0, setup.assist.speed ?? 0) }, next.players[1]] }
    sync(next)
    if (entrance.current > 0) renderer.current?.present?.(entrance.current)
    if (!audio.current) audio.current = createCollectaAudio()
    audio.current.start()
    panel.current?.focus({ preventScroll: true })
    requestArcadeFullscreen()
  }
  const exit = () => {
    pause()
    if (document.fullscreenElement === panel.current) void document.exitFullscreen().catch(() => {})
    back.current()
  }
  const actions = useRef({ pause, drop, exit }); actions.current = { pause, drop, exit }

  useEffect(() => {
    const parent = host.current
    if (!parent) return
    let alive = true, booted = false, publishIn = 0
    setError(''); setReady(false)
    const timeout = window.setTimeout(() => { if (alive && !booted) setError('La pista no se ha podido abrir. Prueba a cargarla otra vez.') }, 8000)
    try {
      renderer.current = openArena(parent, () => state.current, delta => {
        if (!alive) return
        if (entrance.current > 0 && state.current.phase === 'playing') { entrance.current -= delta; return }
        const input: (Direction | null)[] = Array(seats).fill(null)
        for (const [id, direction] of [...keys.current.values(), ...pointers.current.values()]) input[id] = worldDirection(direction, id, view.current)
        for (const id of [0,1] as const) {
          const local = cardinalDirection(sticks.current[id], stickDirection.current[id]); stickDirection.current[id] = local
          if (!input[id] && local) input[id] = worldDirection(local,id,view.current)
        }
        const previous = state.current
        let next = previous, remaining = delta
        // Bounded catch-up steps preserve real fuse time on slower phones.
        while (remaining > 0 && next.phase === 'playing') {
          const step = Math.min(remaining, 50)
          if (coach.current < 0 || coach.current >= COACH_STEPS.length - 1) for (let seat = solo ? 1 : 2; seat < seats; seat++) {
            const decision = thinkArenaBotAs(next, brains.current[seat], step, seat); brains.current[seat] = decision.brain
            if (decision.drop) next = placeBomb(next, seat as PlayerId)
            else if (decision.act) next = actArena(next, seat as PlayerId)
            input[seat] = decision.direction
          }
          next = stepArena(next, input, step); remaining -= step
        }
        state.current = next
        if (coach.current >= 0 && coach.current < COACH_STEPS.length - 1) {
          const p = next.players[0], step = coach.current
          const done = step === 0 ? p.x !== 1 || p.y !== 1
            : step === 1 ? next.bombs.some(b => b.owner === 0)
            : step === 2 ? next.blasts.length > 0 && p.alive
            : (next.events ?? []).some(e => e.kind === 'pickup' && e.player === 0) || next.elapsed > 45_000
          if (done) { coach.current = step + 1; setCoachStep(coach.current); if (coach.current === COACH_STEPS.length - 1) saveCoachDone() }
        }
        cue(previous, next)
        publishIn += delta
        if (next !== previous && (publishIn >= 100 || next.phase !== previous.phase || next.bombs.length !== previous.bombs.length)) { publishIn = 0; setHud(next) }
    }, () => { booted = true; window.clearTimeout(timeout); if (alive) setReady(true) }, solo, look, next => { turnedNow.current = next; view.current = next || (!solo && window.matchMedia('(orientation: landscape)').matches); if (alive) setTurned(next) }, () => { if (alive) setError('La pista no se ha podido abrir. Prueba a cargarla otra vez.') })
    } catch { setError('La pista no se ha podido abrir. Prueba a cargarla otra vez.') }
    return () => { alive = false; window.clearTimeout(timeout); renderer.current?.destroy(); renderer.current = null; clear() }
  }, [retry, solo])
  useEffect(() => () => { audio.current?.dispose(); audio.current = null }, [])

  useEffect(() => {
    const previous = document.body.style.overflow, element = panel.current
    let native = Boolean(document.fullscreenElement)
    document.body.style.overflow = 'hidden'
    const hidden = () => { if (document.hidden) actions.current.pause() }
    const blur = () => actions.current.pause()
    const fullscreen = () => { if (document.fullscreenElement) native = true; else if (native) { native = false; actions.current.pause() } }
    const down = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key === 'Escape') { actions.current.exit(); return }
      if ((event.target as HTMLElement)?.closest('input,textarea,select')) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (KEYS[key]) { event.preventDefault(); keys.current.set(key, solo ? [0, KEYS[key][1]] : KEYS[key]) }
      if ((key === 'f' || (!solo && key === 'l')) && !event.repeat) { event.preventDefault(); actions.current.drop(key === 'f' ? 0 : 1) }
    }
    const up = (event: KeyboardEvent) => keys.current.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key)
    document.addEventListener('visibilitychange', hidden)
    document.addEventListener('fullscreenchange', fullscreen)
    window.addEventListener('blur', blur); window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('visibilitychange', hidden)
      document.removeEventListener('fullscreenchange', fullscreen)
      window.removeEventListener('blur', blur); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up)
      if (document.fullscreenElement === element) void document.exitFullscreen().catch(() => {})
    }
  }, [solo])

  const move = (event: PointerEvent<HTMLButtonElement>, id: HumanSeat, direction: Direction) => {
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, [id, direction])
  }
  const release = (event: PointerEvent<HTMLButtonElement>) => { pointers.current.delete(event.pointerId) }
  const active = hud.phase === 'playing'
  const over = hud.phase === 'round-over' || hud.phase === 'match-over'
  const roundMs = roundMsOf(hud), golden = Boolean(hud.golden)
  // A1: closing-time lights over the last 15 s of a round. Visual only — rules and timing are untouched.
  const closing = active ? Math.max(0, Math.min(1, (hud.elapsed - (roundMs - 15_000)) / 15_000)) : 0
  const closingLeft = Math.max(0, Math.ceil((roundMs - hud.elapsed) / 1000))
  const sudden = golden || setup.rules.suddenDeath
  const stage = hud.stage
  const status = (id: PlayerId) => { const p = hud.players[id]; return p.ghost ? `GRADA ${Math.max(0, Math.ceil(((p.ghostUntil ?? 0) - hud.elapsed) / 1000))}s` : p.curse ? 'RESACA' : id === 0 ? 'CONTROL' : solo ? (setup.boss ? 'JEFE' : 'LA CREW') : 'LA CREW' }
  const crowdWin = typeof hud.winner === 'number' && hud.winner >= 2 ? `LA CREW ${hud.winner + 1} SE LO LLEVA.` : ''
  const duelTitle = crowdWin && over ? crowdWin : hud.phase === 'paused' ? 'RECUENTO.' : over ? hud.winner === 'draw' ? 'NI UNO RECOGE.' : `P${Number(hud.winner)+1} ${hud.winner === 0 ? 'PONE ORDEN.' : 'SE ESCAQUEA.'}` : 'ÚLTIMO AVISO.'
  const title = crowdWin && over ? crowdWin : solo ? (hud.phase === 'paused' ? 'PAUSA DE CIERRE.' : over ? hud.winner === 'draw' ? 'OTRO TEMA MÁS.' : hud.winner === 0 ? 'TURNO CERRADO.' : 'LA CREW SE CUELA.' : 'ÚLTIMO TURNO.') : duelTitle
  const controller = (id: HumanSeat) => <section className={`arena-controller arena-p${id + 1} versus-controller versus-p${id + 1}`} aria-label={`Mando del jugador ${id + 1}`}><div className="versus-face">
    {controls[id] === 'joystick' ? <VersusJoystick player={id} active={active} onChange={v=>{sticks.current[id]=v}}/> : <div className="arena-dpad versus-pad">{DIRECTIONS.map(([direction, label, arrow]) => <button key={direction} type="button" className={`arena-dir-${direction} versus-${direction}`} disabled={!active} aria-label={`P${id + 1} ${label}`} onPointerDown={event => move(event, id, direction)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onClick={event => { if (event.detail === 0) { const d = worldDirection(direction, id, view.current); sync(stepArena(state.current, id === 0 ? [d, null] : [null, d], 0)) } }}>{arrow}</button>)}</div>}
    <div className="versus-meta">
    <header><span>P{id + 1} <b>{status(id)}</b></span><strong aria-label={`Victorias del jugador ${id + 1}`}>{hud.scores[id]}<small>/{winsNeeded}</small></strong></header>
    <button type="button" className="arena-drop versus-action" disabled={!active} onPointerDown={event => { event.preventDefault(); drop(id) }} onClick={event => { if (event.detail === 0) drop(id) }} aria-label={`P${id + 1} ${actionLabel(hud, id) === 'DISCO' ? 'Soltar disco' : actionLabel(hud, id) === 'LANZAR' ? 'Lanzar disco' : 'Detonar discos'}`} data-action={actionLabel(hud, id)}>{actionLabel(hud, id)} <span>{hud.players[id].ghost ? 'DESDE LA GRADA' : `${Math.max(0, hud.players[id].capacity - hud.bombs.filter(b => b.owner === id).length)}/${hud.players[id].capacity}`}</span></button>
    <small className="arena-keyboard">{id === 0 ? 'W A S D · F = DISCO' : 'FLECHAS · L = DISCO'}</small>
  </div></div></section>

  return <section ref={panel} tabIndex={-1} className={`arena-game${solo ? ' arena-solo' : ''}`} aria-label={solo ? 'Arena DANZ, contra la máquina' : 'Arena DANZ, duelo local'} data-opponent={opponent} data-view={landscape ? 'landscape' : 'portrait'} data-turned={turned || undefined} data-phase={hud.phase} data-p1={`${hud.players[0].x},${hud.players[0].y}`} data-p2={`${hud.players[1].x},${hud.players[1].y}`} data-bombs={hud.bombs.length} data-elapsed={Math.floor(hud.elapsed)} data-round={hud.round} data-boss={setup.boss}>
    <ModeStinger low={Boolean(setup.boss) && hud.round === 1} mode={solo ? 'cpu' : 'arena'} phase={hud.phase} round={hud.round} title={golden ? 'RONDA DE ORO' : setup.boss && hud.round === 1 ? BOSSES[setup.boss].name : stage?.name} sub={golden ? 'SIN CAJAS NI REVANCHA · QUIEN QUEDE EN PIE SE LO LLEVA' : setup.boss && hud.round === 1 ? BOSSES[setup.boss].note : stage ? `${stage.tagline}${sudden ? ' · LIMPIEZA A LOS ' + Math.round((roundMs - 15_000) / 1000) + ' s' : ''}` : undefined}/>
    <header className="arena-top" aria-hidden={!active}><button type="button" onClick={exit} aria-label="Salir de Arena DANZ">← MODOS</button><div><strong>COLLECTA <em>{solo ? 'SOLO' : 'ARENA'}</em></strong><span>{stage ? stage.name : solo ? 'ÚLTIMO TURNO · CREW AUTOMÁTICA' : 'CIERRE DE PISTA · EL ÚLTIMO TURNO'}{setup.kind === 'campaign' ? ' · TURNO DE NOCHE' : setup.kind === 'daily' ? ' · RETO DIARIO' : ''}</span></div><button type="button" disabled={!active && hud.phase !== 'paused'} onClick={() => active ? pause() : play()}>{hud.phase === 'paused' ? 'REANUDAR' : 'PAUSAR'}</button></header>
    <div className="arena-round"><span>{golden ? 'RONDA DE ORO' : `RONDA ${hud.round.toString().padStart(2, '0')}`}</span><strong aria-label="Tiempo de la ronda">{Math.max(0, Math.ceil((roundMs - hud.elapsed) / 1000))}<small>s</small></strong><span>{seats > 2 ? <span aria-label="Victorias de la crew en las plazas extra">{hud.scores.slice(solo ? 1 : 2).map((n, i) => `C${(solo ? 2 : 3) + i} ${n}`).join(' · ')}/{winsNeeded}</span> : solo ? <span aria-label="Victorias de la crew automática">CREW {hud.scores[1]}/{winsNeeded}</span> : `PRIMERO EN GANAR ${winsNeeded}`}</span></div>
    <div className="arena-layout versus-layout" aria-hidden={!active && !replaying}>{controller(0)}<GameSurface ratio={11/9} enabled={false} className="arena-board-wrap versus-board"><div className="arena-board" ref={host} role="img" aria-label="Pista de Arena DANZ con dos jugadores, altavoces y cajas destructibles" data-ready={ready}/>
      {closing > 0 && <div className="arena-closing" aria-hidden="true" data-final={closingLeft <= 5 || undefined} data-sudden={sudden || undefined} style={{ '--closing': closing } as CSSProperties}><span>{sudden ? `LIMPIEZA CIERRA LA PISTA · ${closingLeft}` : closingLeft <= 5 ? `SEGURIDAD APAGA LAS LUCES · ${closingLeft}` : 'ÚLTIMOS 15 s · CIERRE DE PISTA'}</span></div>}

      {replaying && <button type="button" className="arena-replay" onClick={() => { renderer.current?.skip?.(); endFinale() }}><b>REPETICIÓN</b> SALTAR</button>}
      {coachStep >= 0 && active && <div className="arena-coach" role="status" aria-live="polite"><small>PRIMERA NOCHE · {Math.min(coachStep + 1, COACH_STEPS.length)}/{COACH_STEPS.length}</small><b>{COACH_STEPS[Math.min(coachStep, COACH_STEPS.length - 1)]}</b></div>}
    </GameSurface>{!solo && controller(1)}</div>
    <footer className="arena-note">{solo ? 'PRÁCTICA LOCAL · RIVAL AUTOMÁTICO' : 'PRÁCTICA LOCAL'} <span>{setup.rules.powerups === 'all' ? 'Mejoras: alcance, disco, zapatillas, patada, guante, mando y resaca' : 'Disco de aviso: 1,9 s · + alcance / ◉ disco extra'}{setup.rules.revenge && !golden ? ' · Si caes, venganza desde la grada' : ''}</span></footer>
    {(error||(!active&&!finale))&&<CollectaMatchMenu game="arena" look={look} winner={over ? hud.winner : null} wins={winsNeeded} title={setup.kind !== 'free' && hud.phase === 'ready' ? setup.title ?? title : title} phase={hud.phase} solo={solo} stats={hud.phase === 'match-over' ? hud.stats : undefined} result={result?.note} share={result?.share} objective={hud.phase === 'ready' ? setup.objective : undefined} stage={hud.phase === 'ready' || over ? stage?.name : undefined} score={`P1 ${hud.scores[0]} · ${hud.scores[1]} ${solo?'CREW':'P2'}`} disabled={!error&&!ready} error={error} onBack={exit} onPlay={error?()=>setRetry(n=>n+1):play} action={error?'VOLVER A CARGAR':!ready?'ABRIENDO LA PISTA…':hud.phase==='paused'?solo?'SEGUIR EL TURNO':'SEGUIR EL DUELO':hud.phase==='match-over'?(setup.kind==='campaign'&&result?.stars?'REPETIR LA NOCHE':'REVANCHA'):over?(hud.winner==='draw'&&setup.rules.golden?'RONDA DE ORO':'SIGUIENTE RONDA'):solo?'EMPEZAR TURNO':'EMPEZAR DUELO'}/>}
  </section>
}
