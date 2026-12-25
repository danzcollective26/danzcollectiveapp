import CollectaMatchMenu from '../CollectaMatchMenu'
import ModeStinger from '../ModeStinger'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import GameSurface from '../GameSurface'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { createChase, startChase, pauseChase, dashChase, stepChase, chaseMapOf, CHASE_DURATION, HOT_TARGET, ITEM_NAMES, type Chase, type ChaseConfig, type PlayerId, type Vector } from './engine'
import { CHASE_SKILLS, createChaseBot, thinkChase } from './bot'
import { BOT_LEVELS } from '../arena/bot'
import { readChasePrefs } from '../arena/collectaSession'
import { readLook, type CollectaLook } from '../arena/crew'
import { createCollectaAudio } from '../arena/collectaAudio'
import { buzz } from '../arena/haptics'
import { openChase } from './loadStage'
import type { StageHandle } from '../arena/loadStage'
import { useVersusView } from '../useVersusView'
import { directionVector, worldDirection, worldVector, type LocalDirection } from '../versusView'
import VersusJoystick from '../VersusJoystick'
import type { StickVector } from '../joystick'
import { DEFAULT_COLLECTA_CONTROLS, type CollectaControls } from '../collectaControls'
import './chase.css'
import '../versusControls.css'

const KEYS: Record<string, [PlayerId, LocalDirection]> = { w: [0, 'up'], s: [0, 'down'], a: [0, 'left'], d: [0, 'right'], ArrowUp: [1, 'up'], ArrowDown: [1, 'down'], ArrowLeft: [1, 'left'], ArrowRight: [1, 'right'] }
const DIRECTIONS: [LocalDirection, string, string][] = [['up', 'Arriba', '↑'], ['left', 'Izquierda', '←'], ['down', 'Abajo', '↓'], ['right', 'Derecha', '→']]

export default function YeppoChase({ onBack, controls = DEFAULT_COLLECTA_CONTROLS, config: given, look: givenLook }: { onBack: () => void; controls?: CollectaControls; config?: ChaseConfig; look?: CollectaLook }) {
  const [config] = useState<ChaseConfig>(() => given ?? readChasePrefs())
  const [look] = useState<CollectaLook>(() => givenLook ?? readLook())
  // Against the machine only P1's controls exist and the screen never turns towards the other end.
  const solo = Boolean(config.cpu), rivalName = BOT_LEVELS.find(b => b.id === config.cpu)?.name, brain = useRef(createChaseBot())
  const side = (id: number) => id === 1 && solo ? 'CREW' : `P${id + 1}`
  const hot = config.mode === 'hot', mapName = chaseMapOf(createChase(1, config)).name
  const audio = useRef<ReturnType<typeof createCollectaAudio> | null>(null), lastCue = useRef(0)
  const state = useRef<Chase>(createChase(1, config))
  const [hud, setHud] = useState<Chase>(state.current)
  const [ready, setReady] = useState(false), [error, setError] = useState(''), [retry, setRetry] = useState(0)
  const host = useRef<HTMLDivElement>(null), panel = useRef<HTMLElement>(null)
  const pointers = useRef(new Map<number, [PlayerId, LocalDirection]>()), keys = useRef(new Map<string, [PlayerId, LocalDirection]>())
  const renderer = useRef<StageHandle | null>(null)
  const back = useRef(onBack); back.current = onBack
  const sticks = useRef<[StickVector,StickVector]>([{x:0,y:0},{x:0,y:0}])
  const clear = () => { pointers.current.clear(); keys.current.clear(); sticks.current = [{x:0,y:0},{x:0,y:0}] }
  const sync = (next: Chase) => { const reset = next.phase === 'playing' && state.current.phase !== 'playing'; state.current = next; setHud(next); renderer.current?.wake(reset) }
  const pause = () => { clear(); audio.current?.stop(); sync(pauseChase(state.current)) }
  const landscape = useVersusView(pause), turnedNow = useRef(false), view = useRef(landscape); view.current = turnedNow.current || (!solo && landscape)
  const [turned, setTurned] = useState(false), [finale, setFinale] = useState(false)
  const dash = (id: PlayerId) => { if (!solo || id === 0) sync(dashChase(state.current, id)) }
  const play = () => {
    if (state.current.phase !== 'paused') brain.current = createChaseBot()
    clear(); sync(startChase(state.current)); panel.current?.focus({ preventScroll: true })
    if (!audio.current) audio.current = createCollectaAudio()
    audio.current.start()
    requestArcadeFullscreen()
  }
  const exit = () => { pause(); if (document.fullscreenElement === panel.current) void document.exitFullscreen().catch(() => {}); back.current() }
  const actions = useRef({ pause, dash, exit }); actions.current = { pause, dash, exit }

  useEffect(() => {
    const parent = host.current
    if (!parent) return
    let alive = true, booted = false, publishIn = 0
    setReady(false); setError('')
    const timer = window.setTimeout(() => { if (alive && !booted) { actions.current.pause(); setError('La pista no se ha podido abrir. Vuelve a cargarla.') } }, 8000)
    try {
      renderer.current = openChase(parent, () => state.current, dt => {
        if (!alive) return
        const input: [Vector, Vector] = [{ x: 0, y: 0 }, { x: 0, y: 0 }]
        const pressed: [Set<LocalDirection>, Set<LocalDirection>] = [new Set(), new Set()]
        for (const [id, direction] of [...keys.current.values(), ...pointers.current.values()]) pressed[id].add(direction)
        for (const id of [0, 1] as const) for (const direction of pressed[id]) {
          const v = directionVector[worldDirection(direction, id, view.current)]; input[id].x += v.x; input[id].y += v.y
        }
        for (const id of [0,1] as const) { const v = worldVector(sticks.current[id],id,view.current); input[id].x += v.x; input[id].y += v.y }
        const previous = state.current
        let moved = previous
        if (config.cpu && previous.phase === 'playing') {
          const choice = thinkChase(previous, 1, brain.current, CHASE_SKILLS[config.cpu])
          brain.current = choice.brain; input[1] = choice.move
          if (choice.dash) moved = dashChase(previous, 1)
        }
        const next = stepChase(moved, input, dt)
        state.current = next; publishIn += dt
        const a = audio.current
        if (a) {
          a.setTheme(next.config?.map === 'club' || !next.config ? 'club' : next.config.map)
          a.setIntensity(next.elapsed / CHASE_DURATION)
          for (const e of next.events ?? []) { if (e.id <= lastCue.current) continue; lastCue.current = e.id; buzz(e.kind === 'tag' ? [30, 30, 30] : e.kind === 'boom' ? 60 : 12); a.sfx(e.kind === 'boom' ? 'blast' : e.kind === 'item' ? 'pickup' : 'tag') }
          if (!next.events && next.tags !== previous.tags) a.sfx('tag')
          if (next.phase === 'over' && previous.phase === 'playing') { a.stop(); if (!solo || next.winner === 0) a.sfx('win') }
        }
        if (next.phase === 'over' && previous.phase === 'playing') { setFinale(true); window.setTimeout(() => setFinale(false), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1100) }
        if (next !== previous && (publishIn >= 100 || next.phase !== previous.phase || next.tags !== previous.tags)) { publishIn = 0; setHud(next) }
      }, () => { booted = true; window.clearTimeout(timer); if (alive) setReady(true) }, look, next => { turnedNow.current = next; view.current = next || (!solo && window.matchMedia('(orientation: landscape)').matches); if (alive) setTurned(next) }, () => { if (alive) setError('La pista no se ha podido abrir. Vuelve a cargarla.') })
    } catch { setError('La pista no se ha podido abrir. Vuelve a cargarla.') }
    return () => { alive = false; window.clearTimeout(timer); renderer.current?.destroy(); renderer.current = null; clear() }
  }, [retry])
  useEffect(() => () => { audio.current?.dispose(); audio.current = null }, [])

  useEffect(() => {
    const previous = document.body.style.overflow, element = panel.current
    let native = Boolean(document.fullscreenElement)
    document.body.style.overflow = 'hidden'
    const hidden = () => { if (document.hidden) actions.current.pause() }
    const blur = () => actions.current.pause()
    const fullscreen = () => { if (document.fullscreenElement) native = true; else if (native) { native = false; actions.current.pause() } }
    const down = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      if (e.key === 'Escape') { actions.current.exit(); return }
      if ((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true]')) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (KEYS[key]) { e.preventDefault(); keys.current.set(key, solo ? [0, KEYS[key][1]] : KEYS[key]) }
      if ((key === 'f' || (!solo && key === 'l')) && !e.repeat) { e.preventDefault(); actions.current.dash(key === 'f' ? 0 : 1) }
    }
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)
    document.addEventListener('visibilitychange', hidden); document.addEventListener('fullscreenchange', fullscreen)
    window.addEventListener('blur', blur); window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('visibilitychange', hidden); document.removeEventListener('fullscreenchange', fullscreen)
      window.removeEventListener('blur', blur); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up)
      if (document.fullscreenElement === element) void document.exitFullscreen().catch(() => {})
    }
  }, [])

  const secs = (id: 0 | 1) => ((hud.held?.[id] ?? 0) / 1000).toFixed(1)
  const active = hud.phase === 'playing', over = hud.phase === 'over'
  const hold = (e: PointerEvent<HTMLButtonElement>, id: PlayerId, direction: LocalDirection) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); pointers.current.set(e.pointerId, [id, direction]) }
  const release = (e: PointerEvent<HTMLButtonElement>) => { pointers.current.delete(e.pointerId) }
  const nudge = (id: PlayerId, direction: LocalDirection) => { const input: [Vector, Vector] = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; input[id] = directionVector[worldDirection(direction, id, view.current)]; sync(stepChase(state.current, input, 100)) }
  const controller = (id: PlayerId) => <section className={`chase-controller versus-controller versus-p${id + 1}`} data-role={hud.hunter === id ? 'hunter' : 'runner'} aria-label={`Mando de Pilla-Pilla del jugador ${id + 1}`}><div className="versus-face">
    {controls[id] === 'joystick' ? <VersusJoystick player={id} active={active} onChange={v=>{sticks.current[id]=v}}/> : <div className="chase-dpad versus-pad">{DIRECTIONS.map(([direction, label, arrow]) => <button type="button" key={direction} className={`versus-${direction}`} disabled={!active} aria-label={`P${id + 1} ${label}`} onPointerDown={e => hold(e, id, direction)} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onClick={e => { if (e.detail === 0) nudge(id, direction) }}>{arrow}</button>)}</div>}
    <div className="versus-meta"><header><span>P{id + 1}<b>{hot ? (hud.hunter === id ? '◆ LLEVA EL MARRÓN' : '○ HUYE') : hud.hunter === id ? '◆ COBRA' : '○ ESCAPA'}</b></span>{hud.held ? <strong aria-label={`Segundos con la factura del jugador ${id + 1}`}>{Math.floor(hud.held[id] / 1000)}<small>s</small></strong> : <strong aria-label={`Capturas del jugador ${id + 1}`}>{hud.players[id].score}</strong>}</header>
    <button type="button" className="chase-dash versus-action" disabled={!active || hud.players[id].dashReadyAt > hud.elapsed} aria-label={`P${id + 1} Sprint`} onPointerDown={e => { e.preventDefault(); dash(id) }} onClick={e => { if (e.detail === 0) dash(id) }}>SPRINT<span>{hud.players[id].dashReadyAt > hud.elapsed ? `${Math.ceil((hud.players[id].dashReadyAt - hud.elapsed) / 1000)}s` : 'LISTO ↗'}</span></button></div>
  </div></section>
  const seriesOn = Boolean(hud.series), seriesNext = over && seriesOn && !hud.seriesOver
  const seriesLead = hud.series ? (hud.series[0] === hud.series[1] ? null : hud.series[0] > hud.series[1] ? 0 : 1) : null
  const title = hud.phase === 'paused' ? 'VAMOS A HABLAR.' : over && hud.seriesOver && seriesLead !== null ? `${solo && seriesLead === 1 ? 'LA CREW' : `P${seriesLead + 1}`} SE LLEVA LA SERIE.` : over ? hud.winner === 'draw' ? 'QUE PAGUE OTRO.' : solo ? hud.winner === 0 ? 'FACTURA TRAMITADA.' : 'LA CREW TE LA CUELA.' : `P${Number(hud.winner)+1} LO TRAMITA.` : seriesOn && (hud.seriesRound ?? 1) > 1 ? `RONDA ${hud.seriesRound}.` : 'PASA EL MARRÓN.'
  return <section ref={panel} tabIndex={-1} className={`chase-game${solo ? ' chase-solo' : ''}`} aria-label={solo ? 'Persecución de DANZ Collecta, contra la máquina' : 'Persecución de DANZ Collecta, duelo local'} data-opponent={config.cpu} data-phase={hud.phase} data-view={landscape ? 'landscape' : 'portrait'} data-p1={`${hud.players[0].x.toFixed(1)},${hud.players[0].y.toFixed(1)}`} data-p2={`${hud.players[1].x.toFixed(1)},${hud.players[1].y.toFixed(1)}`} data-turned={turned || undefined} data-hunter={hud.hunter} data-tags={hud.tags} data-elapsed={Math.floor(hud.elapsed)}>
    <ModeStinger mode="chase" phase={hud.phase} round={hud.match} title={hot ? 'MARRÓN CALIENTE' : undefined} sub={`${mapName}${hot ? ' · QUE NO TE EXPLOTE EN LAS MANOS' : ''}${config.items ? ' · CON OBJETOS' : ''}${solo ? ` · CONTRA ${rivalName}` : ''}`}/>
    <header className="chase-top" aria-hidden={!active}><button type="button" onClick={exit} aria-label="Salir de Persecución">← MODOS</button><div><strong>COLLECTA <em>PERSECUCIÓN</em></strong><span>{hot ? 'MARRÓN CALIENTE' : 'PASA EL MARRÓN'} · {mapName}</span></div><button type="button" disabled={!active && hud.phase !== 'paused'} onClick={() => active ? pause() : play()}>{hud.phase === 'paused' ? 'REANUDAR' : 'PAUSAR'}</button></header>
    <div className="chase-status"><strong aria-label="Tiempo de Pilla-Pilla">{Math.max(0, Math.ceil((CHASE_DURATION - hud.elapsed) / 1000))}<small>s</small></strong><span role="status">{hot && (hud.lastBoomAt ?? -9999) > hud.elapsed - 1500 ? `¡BOOM! ${side(hud.hunter)} SE COME LA FACTURA` : hud.events?.some(e => e.kind === 'item' && e.at > hud.elapsed - 1200) ? `${side(hud.events.filter(e => e.kind === 'item').at(-1)?.player ?? 0)}: ${ITEM_NAMES[(hud.events.filter(e => e.kind === 'item').at(-1)?.detail ?? 'cono') as keyof typeof ITEM_NAMES]}` : hot ? `${side(hud.hunter)} LLEVA EL MARRÓN · ${Math.max(0, ((hud.hotUntil ?? 0) - hud.elapsed) / 1000).toFixed(1)} s` : hud.elapsed - hud.lastTagAt < 1200 ? `${side(Number(hud.lastCatcher))}: TRAMITADO. ${side(hud.hunter)} LLEVA LA FACTURA.` : `${side(hud.hunter)} COBRA · ${side(hud.hunter===0?1:0)} SE ESCAQUEA`}{hud.held && <b className="chase-held" aria-hidden="true">CON LA FACTURA: {solo ? 'TÚ' : 'P1'} {Math.floor(hud.held[0] / 1000)} s · {side(1)} {Math.floor(hud.held[1] / 1000)} s</b>}</span></div>
    <div className="chase-layout versus-layout" aria-hidden={!active}>{controller(0)}<GameSurface ratio={880/600} enabled={false} className="chase-board-wrap versus-board"><div className="chase-board" ref={host} role="img" aria-label="Club de Collecta con dos jugadores, cabina y altavoces" data-ready={ready}/>

    </GameSurface>{!solo && controller(1)}</div>
    <footer className="chase-note">{hot ? `PRIMERO EN ${HOT_TARGET} PUNTOS O 60 s` : 'GANA QUIEN MENOS TIEMPO LLEVE LA FACTURA · 60 s'} · SIN PREMIOS COMPETITIVOS<span>Al girar el móvil, se pausa la partida.</span></footer>
    {((!active&&!finale)||error)&&<CollectaMatchMenu game="chase" solo={solo} look={look} winner={over ? hud.winner : null} title={title} phase={hud.phase} score={`${hud.held ? `FACTURA: ${solo ? 'TÚ' : 'P1'} ${secs(0)} s · ${side(1)} ${secs(1)} s` : `P1 ${hud.players[0].score} · ${hud.players[1].score} ${side(1)}`}${hud.series ? ` · SERIE ${hud.series[0]}-${hud.series[1]}` : ''}`} disabled={!error&&!ready} error={error} onBack={exit} onPlay={error?()=>setRetry(n=>n+1):play} action={error?'VOLVER A CARGAR':!ready?'ABRIENDO EL CLUB…':hud.phase==='paused'?'SEGUIR CORRIENDO':seriesNext?'SIGUIENTE RONDA':over?(seriesOn?'OTRA SERIE':'REVANCHA'):'EMPEZAR PERSECUCIÓN'}/>}
  </section>
}
