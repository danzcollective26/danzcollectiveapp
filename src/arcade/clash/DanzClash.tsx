import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { createClashAudio, type ClashAudio } from './audio'
import { createCpu, cpuInput, dummyInput, DIFFICULTY_LABEL, type Cpu, type Difficulty, type DummyMode } from './ai'
import { GUARD_MAX, HYPE_MAX, NO_INPUT, ROUND_FRAMES, createClash, stepClash, type Axis, type ClashEvent, type ClashInput, type ClashState, type PlayerId } from './engine'
import { FIGHTERS, FIGHTER_IDS, ROSTER, fighterArt, fighterFace, type FighterDef } from './fighters'
import { ClashButtons, ClashDirection, type ClashControlKind, type PadValue } from './ClashPad'
import './clash.css'

type Mode = 'cpu' | 'versus' | 'training'
type FighterId = FighterDef['id']
interface Setup { mode: Mode; difficulty: Difficulty; fighters: [FighterId, FighterId]; controls: [ClashControlKind, ClashControlKind]; dummy: DummyMode; muted: boolean; stage: 'pista' | 'estudio' }
interface Held { x: Axis; y: Axis; a: boolean; b: boolean; c: boolean }

const SETUP_KEY = 'danz-clash-setup-v1'
const RECORD_KEY = 'danz-clash-record-v1'
const DEFAULT_SETUP: Setup = { mode: 'cpu', difficulty: 'normal', fighters: ['chicharro', 'roncero'], controls: ['arrows', 'arrows'], dummy: 'quieto', muted: false, stage: 'pista' }
const MODE_LABEL: Record<Mode, string> = { cpu: 'CONTRA LA MÁQUINA', versus: 'DUELO LOCAL', training: 'ENTRENAMIENTO' }

export function parseClashSetup(raw: string | null): Setup {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Setup> | null
    if (!v || typeof v !== 'object') return DEFAULT_SETUP
    const fighter = (id: unknown, fallback: FighterId) => (FIGHTER_IDS as string[]).includes(id as string) ? id as FighterId : fallback
    const control = (c: unknown): ClashControlKind => c === 'joystick' ? 'joystick' : 'arrows'
    return {
      mode: v.mode === 'versus' || v.mode === 'training' ? v.mode : 'cpu',
      difficulty: v.difficulty === 'facil' || v.difficulty === 'dificil' ? v.difficulty : 'normal',
      fighters: [fighter(v.fighters?.[0], 'chicharro'), fighter(v.fighters?.[1], 'roncero')],
      controls: [control(v.controls?.[0]), control(v.controls?.[1])],
      dummy: v.dummy === 'bloquea' ? 'bloquea' : 'quieto',
      muted: v.muted === true,
      stage: v.stage === 'estudio' ? 'estudio' : 'pista',
    }
  } catch { return DEFAULT_SETUP }
}
const readSetup = () => { try { return parseClashSetup(localStorage.getItem(SETUP_KEY)) } catch { return DEFAULT_SETUP } }
const readRecord = (): { wins: number; losses: number } => { try { const v = JSON.parse(localStorage.getItem(RECORD_KEY) ?? 'null'); return { wins: Number(v?.wins) || 0, losses: Number(v?.losses) || 0 } } catch { return { wins: 0, losses: 0 } } }

const KEYS: Record<string, [PlayerId, keyof Held, number]> = {
  KeyA: [0, 'x', -1], KeyD: [0, 'x', 1], KeyW: [0, 'y', -1], KeyS: [0, 'y', 1], KeyF: [0, 'a', 1], KeyG: [0, 'b', 1], KeyH: [0, 'c', 1],
  ArrowLeft: [1, 'x', -1], ArrowRight: [1, 'x', 1], ArrowUp: [1, 'y', -1], ArrowDown: [1, 'y', 1], KeyK: [1, 'a', 1], KeyL: [1, 'b', 1], Semicolon: [1, 'c', 1],
}
const emptyHeld = (): Held => ({ x: 0, y: 0, a: false, b: false, c: false })
const clampAxis = (v: number): Axis => (v > 0 ? 1 : v < 0 ? -1 : 0)

export default function DanzClash({ onBack }: { onBack: () => void }) {
  const [setup, setSetup] = useState<Setup>(readSetup)
  const [screen, setScreen] = useState<'menu' | 'fight'>('menu')
  const [picking, setPicking] = useState<PlayerId>(0)
  const [paused, setPaused] = useState(false)
  const [result, setResult] = useState<{ winner: PlayerId | 'draw'; text: string } | null>(null)
  const [record, setRecord] = useState(readRecord)
  const [matchId, setMatchId] = useState(0)
  const [reduced] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const stage = useRef<HTMLDivElement>(null)
  const hud = useRef<HTMLDivElement>(null)
  const state = useRef<ClashState | null>(null)
  const cpu = useRef<Cpu | null>(null)
  const touch = useRef<[Held, Held]>([emptyHeld(), emptyHeld()])
  const keys = useRef(new Set<string>())
  // Taps shorter than one frame still count: presses latch until the next engine step reads them.
  const latched = useRef<[Set<'a' | 'b' | 'c'>, Set<'a' | 'b' | 'c'>]>([new Set(), new Set()])
  const pausedRef = useRef(false)
  const audio = useRef<ClashAudio | null>(null)
  const setupRef = useRef(setup); setupRef.current = setup

  useEffect(() => { try { localStorage.setItem(SETUP_KEY, JSON.stringify(setup)) } catch { /* Setup stays in memory. */ } }, [setup])
  useEffect(() => { audio.current?.setMuted(setup.muted) }, [setup.muted])
  useEffect(() => () => { audio.current?.close(); audio.current = null }, [])

  const releaseAll = useCallback(() => { touch.current = [emptyHeld(), emptyHeld()]; keys.current.clear(); latched.current[0].clear(); latched.current[1].clear() }, [])
  const pause = useCallback(() => {
    if (!state.current || state.current.phase === 'over') return
    pausedRef.current = true; setPaused(true); releaseAll()
  }, [releaseAll])
  const resume = () => { pausedRef.current = false; setPaused(false); audio.current?.resume() }

  const inputFor = (player: PlayerId): ClashInput => {
    const t = touch.current[player]
    const latch = latched.current[player]
    let x = t.x as number, y = t.y as number, a = t.a || latch.has('a'), b = t.b || latch.has('b'), c = t.c || latch.has('c')
    latch.clear()
    const versus = setupRef.current.mode === 'versus'
    for (const code of keys.current) {
      const map = KEYS[code]; if (!map) continue
      const owner = versus ? map[0] : 0
      if (owner !== player) continue
      const [, field, value] = map
      if (field === 'x') x += value; else if (field === 'y') y += value; else if (field === 'a') a = true; else if (field === 'b') b = true; else c = true
    }
    return { x: clampAxis(x), y: clampAxis(y), a, b, c }
  }

  // HUD nodes are looked up once per match and only written when a value changes.
  const hudCache = useRef<{ root: HTMLElement; hp: HTMLElement[]; hype: HTMLElement[]; guard: HTMLElement[]; drop: HTMLElement[][]; pips: HTMLElement[]; combo: HTMLElement[]; timer: HTMLElement | null; beat: HTMLElement | null; banner: HTMLElement | null; last: Record<string, string> } | null>(null)
  const updateHud = (s: ClashState, events: ClashEvent[]) => {
    const root = hud.current; if (!root) return
    let c = hudCache.current
    if (!c || c.root !== root) {
      const all = (selector: string) => [0, 1].map(i => root.querySelector<HTMLElement>(selector.replace('#', String(i)))!)
      c = hudCache.current = {
        root, hp: all('[data-hp="#"]'), hype: all('[data-hype="#"]'), guard: all('[data-guard="#"]'), pips: all('[data-rounds="#"]'), combo: all('[data-combo="#"]'),
        drop: [0, 1].map(i => [...document.querySelectorAll<HTMLElement>(`.clash-btn-c[data-player="${i}"]`)]),
        timer: root.querySelector('[data-timer]'), beat: root.querySelector('[data-beat]'), banner: root.querySelector('[data-banner]'), last: {},
      }
    }
    const cache = c
    const write = (key: string, value: string, apply: () => void) => { if (cache.last[key] !== value) { cache.last[key] = value; apply() } }
    s.fighters.forEach((f, i) => {
      const max = FIGHTERS[f.def].health
      const hp = (f.hp / max).toFixed(3), hype = (f.hype / HYPE_MAX).toFixed(2), full = f.hype >= HYPE_MAX
      write(`hp${i}`, hp, () => cache.hp[i]?.style.setProperty('--v', hp))
      write(`hype${i}`, hype, () => cache.hype[i]?.style.setProperty('--v', hype))
      const guard = (f.guard / GUARD_MAX).toFixed(2)
      write(`guard${i}`, guard, () => { cache.guard[i]?.style.setProperty('--v', guard); cache.guard[i]?.toggleAttribute('data-low', f.guard < GUARD_MAX * 0.35) })
      write(`low${i}`, String(f.hp / max < 0.25), () => cache.hp[i]?.toggleAttribute('data-low', f.hp / max < 0.25))
      write(`full${i}`, String(full), () => { cache.hype[i]?.toggleAttribute('data-full', full); cache.drop[i].forEach(el => el.toggleAttribute('data-ready', full)) })
      write(`pips${i}`, String(f.rounds), () => { if (cache.pips[i]) cache.pips[i].dataset.won = String(f.rounds) })
      const other = s.fighters[i === 0 ? 1 : 0]
      const combo = other.combo >= 2 ? `${other.combo} GOLPES` : ''
      write(`combo${i}`, combo, () => { if (cache.combo[i]) cache.combo[i].textContent = combo })
    })
    const timer = s.training ? '∞' : String(Math.max(0, Math.ceil(s.timer / 60)))
    write('timer', timer, () => { if (cache.timer) cache.timer.textContent = timer })
    for (const e of events) {
      let text = ''
      if (e.type === 'round') text = `RONDA ${e.value}`
      else if (e.type === 'fight') text = '¡A BAILAR!'
      else if (e.type === 'ko') text = e.value === -1 ? 'EMPATE' : 'K.O.'
      else if (e.type === 'timeup') text = 'TIEMPO'
      else if (e.type === 'super') {
        // Arcade cut-in: the fighter's face crosses the screen with the DROP name.
        const cut = root.querySelector<HTMLElement>('[data-cutin]'), f = s.fighters[e.player]
        if (cut && f) {
          cut.dataset.side = String(e.player)
          cut.style.setProperty('--c', FIGHTERS[f.def].color)
          const img = cut.querySelector('img'); if (img) img.src = fighterFace(f.def)
          const label = cut.querySelector('span'); if (label) label.textContent = e.move ?? 'DROP'
          cut.classList.remove('on'); void cut.offsetWidth; cut.classList.add('on')
        } else text = e.move ?? 'DROP'
      }
      else if (e.type === 'beat' && cache.beat) { cache.beat.classList.remove('on'); void cache.beat.offsetWidth; cache.beat.classList.add('on') }
      if (text && cache.banner) { cache.banner.classList.toggle('ko', text === 'K.O.'); cache.banner.textContent = text; cache.banner.classList.remove('on'); void cache.banner.offsetWidth; cache.banner.classList.add('on') }
    }
  }

  const tick = (): ClashEvent[] => {
    const s = state.current; if (!s) return []
    const cfg = setupRef.current
    const p1 = inputFor(0)
    const p2 = cfg.mode === 'versus' ? inputFor(1) : cfg.mode === 'training' ? dummyInput(s, 1, cfg.dummy) : cpu.current ? cpuInput(cpu.current, s) : { ...NO_INPUT }
    stepClash(s, [p1, p2])
    const events = s.events
    audio.current?.events(events)
    updateHud(s, events)
    const over = events.find(e => e.type === 'over')
    if (over && s.winner !== null) {
      const winner = s.winner
      const quote = winner === 'draw' ? 'Nadie cierra la pista hoy.' : FIGHTERS[s.fighters[winner].def].quotes.win
      const name = winner === 'draw' ? 'EMPATE' : `${FIGHTERS[s.fighters[winner].def].name} GANA`
      setResult({ winner, text: `${name} — «${quote}»` })
      if (cfg.mode === 'cpu' && winner !== 'draw') {
        setRecord(prev => {
          const next = winner === 0 ? { ...prev, wins: prev.wins + 1 } : { ...prev, losses: prev.losses + 1 }
          try { localStorage.setItem(RECORD_KEY, JSON.stringify(next)) } catch { /* Record stays in memory. */ }
          return next
        })
      }
    }
    return events
  }
  const tickRef = useRef(tick); tickRef.current = tick

  // Engine + renderer lifetime: one Phaser game per match.
  useEffect(() => {
    if (screen !== 'fight' || !stage.current) return
    const cfg = setupRef.current
    state.current = createClash({ p1: cfg.fighters[0], p2: cfg.fighters[1], training: cfg.mode === 'training' })
    cpu.current = cfg.mode === 'cpu' ? createCpu(1, cfg.difficulty, 0x5eed + matchId * 7919) : null
    pausedRef.current = false; setPaused(false); setResult(null); releaseAll()
    let destroy: (() => void) | null = null, cancelled = false
    void import('./render').then(({ createClashStage }) => {
      if (cancelled || !stage.current) return
      const handle = createClashStage(stage.current, { tick: () => tickRef.current(), read: () => state.current!, paused: () => pausedRef.current, reducedMotion: reduced, stage: cfg.stage })
      destroy = handle.destroy
    })
    return () => { cancelled = true; destroy?.(); state.current = null; hudCache.current = null; releaseAll() }
  }, [screen, matchId, reduced, releaseAll])

  // Keyboard, focus loss, hidden tab and rotation all pause and release inputs.
  useEffect(() => {
    if (screen !== 'fight') return
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (pausedRef.current) resume(); else pause(); return }
      if (!KEYS[e.code] || pausedRef.current) return
      e.preventDefault(); keys.current.add(e.code)
      const [owner, field] = KEYS[e.code]
      if (field === 'a' || field === 'b' || field === 'c') latched.current[setupRef.current.mode === 'versus' ? owner : 0].add(field)
    }
    const up = (e: KeyboardEvent) => { if (KEYS[e.code]) { e.preventDefault(); keys.current.delete(e.code) } }
    const hide = () => { if (document.hidden) pause() }
    const orientation = window.matchMedia?.('(orientation: portrait)')
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    window.addEventListener('blur', pause); document.addEventListener('visibilitychange', hide)
    orientation?.addEventListener?.('change', pause)
    return () => {
      window.removeEventListener('keydown', down); window.removeEventListener('keyup', up)
      window.removeEventListener('blur', pause); document.removeEventListener('visibilitychange', hide)
      orientation?.removeEventListener?.('change', pause)
    }
  }, [screen, pause])

  const start = () => {
    requestArcadeFullscreen()
    try { void (window.screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape')?.catch(() => undefined) } catch { /* Orientation lock is optional. */ }
    if (!audio.current) { audio.current = createClashAudio(); audio.current.setMuted(setup.muted) }
    audio.current.resume()
    setMatchId(id => id + 1); setScreen('fight')
  }
  const toMenu = () => { setScreen('menu'); setPaused(false); setResult(null); pausedRef.current = false }
  const setPad = (player: PlayerId) => (v: PadValue) => { touch.current[player].x = v.x; touch.current[player].y = v.y }
  const setButton = (player: PlayerId) => (button: 'a' | 'b' | 'c', held: boolean) => { touch.current[player][button] = held; if (held) latched.current[player].add(button) }
  const update = (patch: Partial<Setup>) => setSetup(prev => ({ ...prev, ...patch }))
  const pickFighter = (player: PlayerId, id: FighterId) => setSetup(prev => { const fighters = [...prev.fighters] as Setup['fighters']; fighters[player] = id; return { ...prev, fighters } })
  const pickControl = (player: PlayerId, kind: ClashControlKind) => setSetup(prev => { const controls = [...prev.controls] as Setup['controls']; controls[player] = kind; return { ...prev, controls } })

  if (screen === 'menu') {
    const rival = setup.mode === 'cpu' ? 'CPU' : setup.mode === 'training' ? 'SPARRING' : 'P2'
    return <section className="clash clash-menu" aria-label="TEKNO K.O.">
      <header className="clash-menu-head">
        <button type="button" className="clash-back" onClick={onBack}>← BIBLIOTECA</button>
        <p className="clash-kicker">NUEVO / LUCHA · 12 DEL ESTUDIO</p>
        <h1>TEKNO <span>K.O.</span></h1>
        <p className="clash-sub">Lucha 1 contra 1 del estudio. Los 12 del estudio, todos listos para pelear.</p>
      </header>
      <div className="clash-menu-grid">
        <fieldset className="clash-field"><legend>MODO</legend>
          {(['cpu', 'versus', 'training'] as Mode[]).map(m => <button key={m} type="button" aria-pressed={setup.mode === m} onClick={() => update({ mode: m })}>{MODE_LABEL[m]}</button>)}
        </fieldset>
        {setup.mode === 'cpu' && <fieldset className="clash-field"><legend>DIFICULTAD</legend>
          {(['facil', 'normal', 'dificil'] as Difficulty[]).map(d => <button key={d} type="button" aria-pressed={setup.difficulty === d} onClick={() => update({ difficulty: d })}>{DIFFICULTY_LABEL[d]}</button>)}
          <small>Récord local contra la máquina: {record.wins} G · {record.losses} P</small>
        </fieldset>}
        {setup.mode === 'training' && <fieldset className="clash-field"><legend>SPARRING</legend>
          {(['quieto', 'bloquea'] as DummyMode[]).map(d => <button key={d} type="button" aria-pressed={setup.dummy === d} onClick={() => update({ dummy: d })}>{d === 'quieto' ? 'SE QUEDA QUIETO' : 'BLOQUEA TODO'}</button>)}
          <small>Vida y HYPE se recargan. Se ven las cajas de golpe.</small>
        </fieldset>}
        <fieldset className="clash-field"><legend>ESCENARIO</legend>
          {(['pista', 'estudio'] as const).map(st => <button key={st} type="button" aria-pressed={setup.stage === st} onClick={() => update({ stage: st })}>{st === 'pista' ? 'LA NOCHE' : 'EL ESTUDIO'}</button>)}
          <small>{setup.stage === 'pista' ? 'Noche DANZ: cabina, focos y público al ritmo.' : 'El estudio: música, moda e impresión 3D.'}</small>
        </fieldset>
        <fieldset className="clash-field clash-select"><legend>SELECCIONA LUCHADOR</legend>
          <div className="clash-select-vs" aria-hidden="true">
            {([0, 1] as PlayerId[]).map(player => { const f = FIGHTERS[setup.fighters[player]]; return <figure key={player} className={`clash-select-side clash-select-side-${player}`} style={{ '--c': f.color } as CSSProperties}>
              <img src={fighterArt(f.id)} alt="" width={262} height={560} decoding="async" />
              <figcaption><small>{player === 0 ? 'P1' : rival}</small>{f.name}</figcaption>
            </figure> })}
            <b className="clash-select-vs-mark">VS</b>
          </div>
          <div className="clash-select-who" role="group" aria-label="Elegir luchador para">
            {([0, 1] as PlayerId[]).map(player => <button key={player} type="button" aria-pressed={picking === player} onClick={() => setPicking(player)}>ELIGE {player === 0 ? 'P1' : rival}</button>)}
          </div>
          <div className="clash-fighters">
            {ROSTER.map(entry => {
              if (!entry.id || !FIGHTER_IDS.includes(entry.id)) return <button key={entry.name} type="button" className="clash-fighter-locked" disabled aria-label={`${entry.name}: próximamente`}><i aria-hidden="true">?</i><strong>{entry.name}</strong></button>
              const id = entry.id, f = FIGHTERS[id]
              const tags = [setup.fighters[0] === id ? 'P1' : '', setup.fighters[1] === id ? (setup.mode === 'cpu' ? 'CPU' : 'P2') : ''].filter(Boolean)
              return <button key={id} type="button" aria-pressed={setup.fighters[picking] === id} aria-label={`${f.name}, ${f.studio}`} style={{ '--c': f.color, '--a': f.accent } as CSSProperties} onClick={() => { pickFighter(picking, id); if (picking === 0) setPicking(1) }}>
                <img src={fighterFace(id)} alt="" width={96} height={96} decoding="async" /><strong>{f.name}</strong>
                {tags.length > 0 && <span className="clash-fighter-tags">{tags.map(t => <em key={t} data-tag={t}>{t}</em>)}</span>}
              </button>
            })}
          </div>
          <small>{FIGHTERS[setup.fighters[picking]].studio} · Especial: {FIGHTERS[setup.fighters[picking]].moves.special.name} · {FIGHTERS[setup.fighters[picking]].moves.super.name}</small>
        </fieldset>
        {([0, 1] as PlayerId[]).filter(p => p === 0 || setup.mode === 'versus').map(player => <fieldset key={`c${player}`} className="clash-field"><legend>CONTROL P{player + 1}</legend>
          {(['arrows', 'joystick'] as ClashControlKind[]).map(k => <button key={k} type="button" aria-pressed={setup.controls[player] === k} onClick={() => pickControl(player, k)}>{k === 'arrows' ? 'FLECHAS' : 'JOYSTICK'}</button>)}
        </fieldset>)}
      </div>
      <details className="clash-help"><summary>CÓMO SE JUEGA</summary>
        <ul>
          <li><b>Mover</b> izquierda/derecha · <b>arriba</b> salta · <b>abajo</b> agacha.</li>
          <li><b>Bloquear:</b> mantén hacia atrás. Los barridos se bloquean agachado; los ataques en salto, de pie. Los agarres no se bloquean.</li>
          <li><b>GOLPE</b> rápido · adelante+GOLPE fuerte (o agarre si estás pegado) · abajo+GOLPE barrido.</li>
          <li><b>ESPECIAL</b> · adelante+ESPECIAL segundo especial · abajo+ESPECIAL antiaéreo invulnerable.</li>
          <li><b>¡CORTE!</b> Pulsa atrás justo antes de recibir el golpe: el rival se queda abierto y puedes castigar.</li>
          <li><b>Combo:</b> si aciertas GOLPE, sigue con adelante+GOLPE, después ESPECIAL y remata con DROP.</li>
          <li><b>Repetir no vale:</b> el mismo golpe seguido sale más lento y pega menos. Bloquear siempre rompe tu guardia (barra azul).</li>
          <li><b>Dos toques</b> adelante o atrás para correr o esquivar. Si te agarran, pulsa GOLPE a la vez para soltarte.</li>
          <li><b>AL BEAT:</b> golpear al ritmo del metrónomo (120 BPM) llena más HYPE; no hace más daño.</li>
          <li><b>DROP:</b> con la barra de HYPE llena, el súper de tu personaje.</li>
          <li>Teclado: P1 WASD + F/G/H · P2 flechas + K/L/Ñ · Esc pausa.</li>
        </ul>
      </details>
      <div className="clash-menu-actions">
        <button type="button" className="clash-go" onClick={start}>¡A PISTA! ↗</button>
        <button type="button" className="clash-mute" aria-pressed={setup.muted} onClick={() => update({ muted: !setup.muted })}>{setup.muted ? 'SONIDO: NO' : 'SONIDO: SÍ'}</button>
      </div>
      <p className="clash-note">Juego local: sin cuentas, sin clasificación y sin modo online. Tekno a 120 BPM sintetizado en el móvil.</p>
    </section>
  }

  const versus = setup.mode === 'versus'
  const active = !paused && !result
  const names = setup.fighters.map(id => FIGHTERS[id].name)
  return <section className={`clash clash-fight${versus ? ' clash-versus' : ''}`} aria-label={`TEKNO K.O. — ${MODE_LABEL[setup.mode]}`}>
    <div className="clash-stage" ref={stage} aria-hidden="true" />
    <div className="clash-hud" ref={hud}>
      {([0, 1] as PlayerId[]).map(i => <div key={i} className={`clash-side clash-side-${i}`}>
        <div className="clash-name"><img src={fighterFace(setup.fighters[i])} alt="" width={40} height={40} decoding="async" />{names[i]}{i === 1 && setup.mode === 'cpu' && <span className="clash-level"> · CPU {DIFFICULTY_LABEL[setup.difficulty]}</span>}</div>
        <div className="clash-bar clash-hp" data-hp={i} role="img" aria-label={`Vida ${names[i]}`}><u /><i /></div>
        <div className="clash-bar clash-guard" data-guard={i} role="img" aria-label={`Guardia ${names[i]}`}><i /></div>
        <div className="clash-bar clash-hype" data-hype={i} role="img" aria-label={`HYPE ${names[i]}`}><i /><span>HYPE</span></div>
        <div className="clash-pips" data-rounds={i} data-won="0"><b /><b /></div>
        <div className="clash-combo" data-combo={i} aria-live="polite" />
      </div>)}
      <div className="clash-center">
        <div className="clash-beat" data-beat title="AL BEAT" />
        <div className="clash-timer" data-timer>{setup.mode === 'training' ? '∞' : ROUND_FRAMES / 60}</div>
      </div>
      <div className="clash-banner" data-banner aria-live="assertive" />
      <div className="clash-cutin" data-cutin aria-hidden="true"><img alt="" width={96} height={96} /><span /></div>
    </div>
    <div className="clash-intro" key={matchId} aria-hidden="true">
      {([0, 1] as PlayerId[]).map(i => { const f = FIGHTERS[setup.fighters[i]]; return <figure key={i} className={`clash-intro-side clash-intro-side-${i}`} style={{ '--c': f.color } as CSSProperties}>
        <img src={fighterArt(f.id)} alt="" width={262} height={560} decoding="async" /><figcaption>{f.name}<small>«{f.quotes.intro}»</small></figcaption>
      </figure> })}
      <b>VS</b>
    </div>
    <button type="button" className="clash-pause" aria-label="Pausa" onClick={() => paused ? resume() : pause()}>II</button>
    <div className="clash-controls">
      <div className="clash-player clash-player-0">
        <ClashDirection player={0} kind={setup.controls[0]} active={active} onChange={setPad(0)} />
        <ClashButtons player={0} active={active} onChange={setButton(0)} />
      </div>
      {versus && <div className="clash-player clash-player-1">
        <ClashButtons player={1} active={active} onChange={setButton(1)} />
        <ClashDirection player={1} kind={setup.controls[1]} active={active} onChange={setPad(1)} />
      </div>}
    </div>
    <div className="clash-rotate" aria-hidden="true">Gira el móvil en horizontal para jugar más cómodo.</div>
    {paused && !result && <div className="clash-overlay" role="dialog" aria-label="Pausa">
      <h2>PAUSA</h2>
      <button type="button" onClick={resume}>CONTINUAR</button>
      <button type="button" onClick={() => setMatchId(id => id + 1)}>REINICIAR</button>
      <button type="button" onClick={toMenu}>CAMBIAR MODO / LUCHADORES</button>
      <button type="button" onClick={() => update({ muted: !setup.muted })}>{setup.muted ? 'ACTIVAR SONIDO' : 'SILENCIAR'}</button>
      <button type="button" onClick={onBack}>SALIR A LA BIBLIOTECA</button>
    </div>}
    {result && <div className="clash-overlay" role="dialog" aria-label="Fin del combate">
      <h2>{result.winner === 'draw' ? 'EMPATE' : result.winner === 0 ? (versus ? 'GANA P1' : '¡GANAS!') : (versus ? 'GANA P2' : 'GANA LA CPU')}</h2>
      <p>{result.text}</p>
      {setup.mode === 'cpu' && <small>Récord local: {record.wins} G · {record.losses} P</small>}
      <button type="button" onClick={() => setMatchId(id => id + 1)}>REVANCHA</button>
      <button type="button" onClick={toMenu}>CAMBIAR MODO / LUCHADORES</button>
      <button type="button" onClick={onBack}>BIBLIOTECA</button>
    </div>}
  </section>
}
