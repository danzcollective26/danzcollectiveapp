/** TEKNO K.O. — the big screen of a club night. It runs by itself: nobody has to touch the computer. */
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useBackStep } from '../backStep'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { createCpu, cpuInput, type Cpu } from './ai'
import { createClashAudio, type ClashAudio } from './audio'
import { ClashHud, createHud } from './ClashHud'
import { NO_INPUT, createClash, stepClash, type ClashEvent, type ClashInput, type ClashState, type PlayerId } from './engine'
import { dropAlive, fightOf } from './music'
import { FIGHTERS, FIGHTER_IDS, fighterArt, fighterFace } from './fighters'
import { NIGHT_ROUND, fightersOf, newNight, placeOf, settle, stepNight, toShow, type Night } from './night'
import { KEYS, merge, padInput, pads } from './pads'
import { talkOf } from './rivals'
import type { ClashStage, ClashStageHooks } from './show'
import './clash.css'

const STEP = 1000 / 60, LINK = () => `${window.location.origin}/?seccion=arcade&juego=tekno-ko`

export default function ClashNight({ look, reduced, onExit }: { look: '3d' | 'retro'; reduced: boolean; onExit(): void }) {
  const night = useRef<Night | null>(null)
  if (!night.current) { night.current = newNight(); toShow(night.current, Math.random) }
  const [, redraw] = useState(0), [qr, setQr] = useState(''), [plugged, setPlugged] = useState(0)
  const n = night.current, stage = useRef<HTMLDivElement>(null), hud = useRef<HTMLDivElement>(null)
  const state = useRef<ClashState | null>(null), minds = useRef<[Cpu | null, Cpu | null]>([null, null]), writer = useRef<ReturnType<typeof createHud> | null>(null)
  const keys = useRef(new Set<string>()), taps = useRef(new Set<string>()), audio = useRef<ClashAudio | null>(null), rest = useRef(0)
  const again = useCallback(() => redraw(v => v + 1), [])
  useBackStep(true, onExit)

  const inputFor = (i: PlayerId): ClashInput => {
    const input: ClashInput = { ...NO_INPUT }
    for (const code of new Set([...keys.current, ...taps.current])) { const [owner, field, value] = KEYS[code]; if (owner === i) { if (field === 'x' || field === 'y') input[field] = value as -1 | 1; else input[field] = true } }
    return merge(input, padInput(i))
  }
  const tick = (): ClashEvent[] => {
    const s = state.current, now = night.current!
    if (!s || (now.phase !== 'fight' && now.phase !== 'show' && now.phase !== 'result')) return []
    const show = now.phase === 'show', side = (i: PlayerId) => minds.current[i] ? cpuInput(minds.current[i]!, s) : now.phase === 'fight' ? inputFor(i) : NO_INPUT
    stepClash(s, [side(0), side(1)])
    if (now.phase === 'fight') taps.current.clear()
    const { events } = s
    if (events.some(e => e.type === 'round')) s.timer = NIGHT_ROUND
    if (hud.current) (writer.current ??= createHud(hud.current, () => ({ sides: [], pads: false })))(s, events)
    // The show is silent: the club has its own music until somebody plays.
    if (!show) audio.current?.events(events, { ...fightOf(s), place: placeOf(night.current!), cast: [s.fighters[0].def, s.fighters[1].def], drop: dropAlive(s), draw: s.winner === 'draw' })
    if (s.winner !== null && s.phase === 'over') {
      if (now.phase === 'fight') { settle(now, s.winner); again() }
      else if (show && ++rest.current > 150) { rest.current = 0; toShow(now, Math.random); again() }
    }
    return events
  }
  const tickRef = useRef(tick); tickRef.current = tick

  // Between fights the club plays its own music.
  useEffect(() => { if (n.phase === 'pick' || n.phase === 'show') audio.current?.scene(null) }, [n.phase])

  // One stage per fight.
  const { fight } = n
  useEffect(() => {
    const now = night.current!, [p1, p2] = fightersOf(now), seed = Math.floor(Math.random() * 1e9), show = now.phase === 'show'
    const s = state.current = createClash({ p1, p2 }); s.timer = NIGHT_ROUND
    // No long presentation: the pick was the presentation.
    s.phaseFrame = 130
    minds.current = [0, 1].map(i => show || now.cpu === i ? createCpu(i as PlayerId, show ? 1.3 : 0.8, seed + i) : null) as [Cpu | null, Cpu | null]
    let destroy: (() => void) | null = null, gone = false
    const open = async (kind: '3d' | 'retro' | 'plain') => {
      let handle: ClashStage | null = null
      await Promise.race([document.fonts?.load('40px "Clash Anton"').catch(() => undefined), new Promise(done => setTimeout(done, 900))])
      if (gone || !stage.current) return
      const hooks: ClashStageHooks = { tick: () => tickRef.current(), read: () => state.current!, paused: () => night.current!.phase === 'pick', reducedMotion: reduced, boxes: false, stage: placeOf(now), lost: () => { destroy?.(); destroy = null; void open('plain') } }
      if (kind === '3d') { const [{ createStage3d }] = await Promise.all([import('./stage3d'), import('./sculpt3d').then(m => m.loadSculpts([p1, p2]))]); if (gone || !stage.current) return; handle = createStage3d(stage.current, hooks) }
      if (!handle) { const { createClashStage } = await import('./render'); if (gone || !stage.current) return; handle = createClashStage(stage.current, hooks, kind === 'retro') }
      destroy = handle.destroy
    }
    void open(look)
    return () => { gone = true; destroy?.(); writer.current = null }
  }, [fight, look, reduced])

  // Everything outside the fight runs on its own clock.
  useEffect(() => {
    let running = 0, last = performance.now(), owed = 0
    const loop = (t: number) => {
      running = requestAnimationFrame(loop); owed = Math.min(200, owed + t - last); last = t
      for (; owed >= STEP; owed -= STEP) {
        const now = night.current!; if (now.phase === 'fight') continue
        if (stepNight(now, [inputFor(0), inputFor(1)], Math.random)) again()
        taps.current.clear()
      }
      const count = pads().length; setPlugged(v => v === count ? v : count)
    }
    running = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(running)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const wake = () => { if (!audio.current) audio.current = createClashAudio(); audio.current.resume() }
    const down = (e: KeyboardEvent) => { if (e.code === 'Escape') { onExit(); return } if (!KEYS[e.code]) return; e.preventDefault(); wake(); keys.current.add(e.code); if (!e.repeat) taps.current.add(e.code) }
    const up = (e: KeyboardEvent) => { keys.current.delete(e.code) }, drop = () => keys.current.clear()
    // The screen must not go to sleep in the middle of the night.
    let lock: { release(): Promise<void> } | null = null, gone = false
    const awake = () => { if (document.hidden) return; void (navigator as unknown as { wakeLock?: { request(kind: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen').then(l => { if (gone) void l.release(); else lock = l }).catch(() => undefined) }
    wake(); awake()
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', drop); document.addEventListener('visibilitychange', awake)
    void import('qrcode').then(q => q.default.toDataURL(LINK(), { margin: 2, width: 420 })).then(url => { if (!gone) setQr(url) }).catch(() => undefined)
    return () => { gone = true; void lock?.release().catch(() => undefined); audio.current?.close(); audio.current = null; window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', drop); document.removeEventListener('visibilitychange', awake) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const pair = fightersOf(n), names = pair.map(id => FIGHTERS[id].name), playing = n.phase === 'fight'
  return <section className="clash clash-fight clash-night" data-phase={n.phase} aria-label="TEKNO K.O. — Noche de club" onPointerDown={() => { requestArcadeFullscreen(); audio.current?.resume() }}>
    <div className="clash-stage" ref={stage} aria-hidden="true" />
    <ClashHud key={fight} box={hud} fighters={pair} time={45} tag={i => n.cpu === i && playing ? <span className="clash-level"> · CPU</span> : n.champ === i && playing ? <b className="clash-you">CAMPEÓN ×{n.streak}</b> : null} />
    {n.phase === 'show' && <div className="clash-night-show">
      <h1>TEKNO <span>K.O.</span></h1>
      <p className="clash-night-call">PULSA UN BOTÓN</p>
      <p>Dos mandos. El que gana se queda.</p>
      {n.best && <p className="clash-night-best">RACHA DE LA NOCHE: {n.best.streak} CON {FIGHTERS[n.best.id].name}</p>}
    </div>}
    {n.phase === 'show' && <button type="button" className="clash-night-out" onClick={onExit}>SALIR</button>}
    {n.phase === 'show' && qr && <figure className="clash-night-qr"><img src={qr} alt="Código QR para abrir TEKNO K.O. en el móvil" width={210} height={210} /><figcaption>JUEGA EN TU MÓVIL</figcaption></figure>}
    {n.phase === 'show' && plugged < 2 && <p className="clash-night-pads" role="status">{plugged === 0 ? 'Sin mandos: conéctalos y pulsa un botón en cada uno.' : 'Un mando conectado. Falta el segundo.'}</p>}
    {n.phase === 'pick' && <div className="clash-night-pick" role="dialog" aria-label="Elegir luchador">
      <b className="clash-night-clock">{Math.ceil(n.clock / 60)}</b>
      {([0, 1] as PlayerId[]).map(i => { const seat = n.seats[i], f = FIGHTERS[pair[i]], champ = n.champ === i; return <div key={i} className={`clash-night-seat clash-night-seat-${i}`} style={{ '--c': f.color } as CSSProperties} data-ready={seat.ready || undefined}>
        {seat.taken ? <><img src={fighterArt(f.id)} alt="" width={262} height={560} /><h2>{f.name}</h2><p>{champ ? `CAMPEÓN · RACHA ${n.streak}` : f.perk.name}</p><strong>{seat.ready ? 'LISTO' : 'GOLPE: LISTO'}</strong></> : <strong className="clash-night-join">P{i + 1}<br />PULSA UN BOTÓN</strong>}
      </div> })}
      <ul>{FIGHTER_IDS.map((id, at) => <li key={id} data-p1={n.seats[0].taken && n.seats[0].at === at || undefined} data-p2={n.seats[1].taken && n.seats[1].at === at || undefined}><img src={fighterFace(id)} alt={FIGHTERS[id].name} width={96} height={96} /></li>)}</ul>
    </div>}
    {n.phase === 'result' && <div className="clash-night-result" role="status">
      <h2>{n.winner === 'draw' ? 'EMPATE' : `GANA ${names[n.winner ?? 0]}`}</h2>
      {n.winner !== 'draw' && n.winner !== null && <p>«{talkOf(pair[n.winner], pair[n.winner ? 0 : 1]).win}»</p>}
      <strong>{n.champ === null ? 'SITIO LIBRE PARA DOS' : n.streak > 1 ? `RACHA ${n.streak} · SE QUEDA` : 'SE QUEDA. ¿QUIÉN ENTRA?'}</strong>
    </div>}
  </section>
}
