import { useEffect, useRef, useState } from 'react'
import ArcadeLobby, { type LobbyMode } from '../ArcadeLobby'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { pulse } from '../../feel/haptics'
import { createAudio } from './audio'
import { aim, CASE, createGame, daySeed, drop, left, mult, parseRecords, PIECES, record, shake, SHAKE_NEED, STEP, step, takeEvents, win, type Game, type Kind, type Level, type Records } from './engine'
import { createStage, type Stage } from './stage3d'
import { useBackStep } from '../backStep'
import { isOpen, parseSkin, prizeOf, SKINS, type Skin } from './skins'
import { complete, done, GIGS, nextGig, parseTour, say, starsFor, type Gig, type Goal } from './tour'
import { CHALLENGES, parseChallenges } from './challenges'
import './maleta.css'

/**
 * LA MALETA (27/12/2026), in the Arcade library since the owner approved it.
 * Local practice: records stay in this browser and give no DANZPOINTS.
 */
type Mode = 'gira' | 'retos' | 'libre' | 'dia'
/** The two modes made of screens with an order and stars. */
type Course = 'gira' | 'retos'
const COURSES: Record<Course, { title: string; list: readonly Gig[]; key: string; word: string; next: string; back: string; end: string }> = {
  gira: { title: 'LA GIRA', list: GIGS, key: 'danz-maleta-gira-v1', word: 'BOLO', next: 'SIGUIENTE BOLO', back: 'VER LA GIRA', end: 'Gira terminada. Yeppo quiere otra.' },
  retos: { title: 'DESAFÍOS', list: CHALLENGES, key: 'danz-maleta-desafios-v1', word: 'DESAFÍO', next: 'SIGUIENTE DESAFÍO', back: 'VER LOS DESAFÍOS', end: 'Ya no queda maleta que se te resista.' },
}
const courseOf = (mode: Mode): Course | null => mode === 'gira' || mode === 'retos' ? mode : null
type Hud = { score: number; next: Level; best: Level; shake: number; danger: boolean; phase: Game['phase']; nextKind: Kind; left: number; goals: string }
type End = { score: number; best: Level; isRecord: boolean; record: number; gig?: { won: boolean; stars: number; left: number; text: string; prize?: Skin } }
type Pop = { id: number; x: number; y: number; text: string; size: number }
/** Big fusions hold their breath: the rules stop for a few hundredths, the picture does not. */
const PAUSE: Partial<Record<Level, number>> = { 3: .02, 4: .035, 5: .06, 6: .09 }
const RECORDS = 'danz-maleta-v1', MUTED = 'danz-maleta-muted-v1', TAUGHT = 'danz-maleta-meneo-v1', SKIN = 'danz-maleta-caja-v1', COVER = '/arcade/maleta/portada-alpi-v1.webp', ART = '/arcade/maleta/menu-alpi-'
/** The cover in pieces: Alpi sways slowly between the case and what is packed in front. */
const ALPI = <div className="maleta-alpi"><div><img src={`${ART}alpi-v1.webp`} alt="" width="753" height="641"/></div><img src={`${ART}frente-v1.webp`} alt="" width="900" height="1348"/></div>
const readRecords = () => { try { return parseRecords(localStorage.getItem(RECORDS)) } catch { return parseRecords(null) } }
const readStars = (course: Course) => { const parse = course === 'gira' ? parseTour : parseChallenges; try { return parse(localStorage.getItem(COURSES[course].key)) } catch { return parse(null) } }
const readSkin = (stars: readonly number[]) => { try { return parseSkin(localStorage.getItem(SKIN), stars) } catch { return SKINS[0] } }
const save = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* Local practice: storage is optional. */ } }
const taught = () => { try { return localStorage.getItem(TAUGHT) === '1' } catch { return false } }
const today = () => daySeed(new Date())
const num = (n: number) => n.toLocaleString('es-ES', { useGrouping: true })
const CHEERS = ['¡CABE!', '¡OTRA!', '¡QUÉ ARTE!', '¡NO PARES!']
const ENDINGS: Record<Level, string> = { 0: 'Ni la chapa has metido bien.', 1: 'Un single no llena una noche.', 2: 'Con un LP ya se abre la pista.', 3: 'Hay bombo. Falta sonido.', 4: 'Con ese altavoz se queja el vecino.', 5: 'La bola ya brilla. Falta quien la mire.', 6: 'Has metido a Yeppo en una maleta. Respeto.' }

/** What a gig asks for, with its picture. */
function GoalIcon({ goal, icons }: { goal: Goal; icons: string[] }) {
  if (goal.type === 'chain') return <b className="maleta-times" aria-hidden="true">×{mult(goal.n)}</b>
  const at = goal.type === 'make' ? goal.level : goal.type === 'throw' ? 7 : 6
  return icons[at] ? <img src={icons[at]} alt="" width="44" height="44"/> : null
}
const Stars = ({ n }: { n: number }) => <span className="maleta-stars" role="img" aria-label={`${n} de 3 estrellas`}>{[1, 2, 3].map(i => <i key={i} data-on={i <= n || undefined}/>)}</span>

/** A small case in the colours of its prize. */
const CaseIcon = ({ skin }: { skin: Skin }) => <svg className="maleta-case" viewBox="0 0 64 52" aria-hidden="true" stroke="#120e16" strokeWidth="3" strokeLinejoin="round">
  <path d="M22 13V6q0-3 3-3h14q3 0 3 3v7" fill="none" strokeWidth="5"/><rect x="3" y="12" width="58" height="37" rx="6" fill={skin.id === 'serie' ? '#c9cdd6' : skin.metal}/><rect x="10" y="19" width="44" height="23" rx="3" fill={skin.foam}/>
  <g fill="#f6e9d2" stroke="none">{[0, 1, 2, 3, 4, 5].map(i => <circle key={i} cx={32 + Math.cos(i * Math.PI / 3) * 6} cy={30.5 + Math.sin(i * Math.PI / 3) * 6} r="3.6"/>)}<circle cx="32" cy="30.5" r="2.8" fill="#120e16"/></g></svg>
/** A plan of what waits inside a challenge, drawn from the same numbers the physics uses. */
const Plan = ({ gig }: { gig: Gig }) => { const { bars, belt, tilt } = gig.twist ?? {}; return <svg className="maleta-plan" viewBox="-1.2 -1 12.4 14.2" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round" fill="none" stroke="#d8ff1f" strokeWidth=".7">
  <g transform={tilt && 'rotate(8 5 6)'}><path d="M0 0V12H10V0" stroke="#120e16" strokeWidth="1.2" fill="#5a2fb0"/>
    {[['#f6e9d2', 1.5], ['#ff3e9e', .9]].map(([color, wide]) => bars?.map((b, i) => <path key={`${color}${i}`} stroke={color as string} strokeWidth={wide} d={`M${Math.max(.6, Math.min(9.4, b.x1))} ${12 - b.y1}L${Math.max(.6, Math.min(9.4, b.x2 + .01))} ${12 - b.y2}`}/>))}
    {bars?.some(b => b.spin) && <path d="M2 7.9A3.4 3.4 0 0 1 5 3m-1-1 1.1 1L4 4M8 4.9A3.4 3.4 0 0 1 5 9.8m1 1-1.1-1L6 8.8"/>}
    {bars?.some(b => b.move) && <path d="M2 4.4l-1 1 1 1M8 4.4l1 1-1 1"/>}
    {belt && <path d="M2 9.2l1.1 1.1L2 11.4M4.5 9.2l1.1 1.1-1.1 1.1M7 9.2l1.1 1.1L7 11.4"/>}
    {tilt && <path d="M2 6h6M6.4 4.4 8 6 6.4 7.6M3.6 4.4 2 6l1.6 1.6"/>}</g></svg> }
function CasePicker({ skin, stars, onPick }: { skin: Skin; stars: readonly number[]; onPick: (skin: Skin) => void }) {
  return <div className="maleta-cases" role="group" aria-label="Tu maleta">{SKINS.map(s => { const open = isOpen(s, stars); return <button key={s.id} type="button" disabled={!open} aria-pressed={s.id === skin.id} aria-label={open ? s.name : `${s.name}: se gana en el bolo ${(s.gig ?? 0) + 1}`} onClick={() => onPick(s)}><CaseIcon skin={s}/><span>{open ? s.name : `BOLO ${(s.gig ?? 0) + 1}`}</span></button> })}</div>
}

export default function Maleta({ onBack }: { onBack: () => void }) {
  const [mode, setMode] = useState<Mode>('gira'), [marks, setMarks] = useState(() => ({ gira: readStars('gira'), retos: readStars('retos') })), [skin, setSkin] = useState(() => readSkin(readStars('gira'))), [gig, setGig] = useState(0), [map, setMap] = useState(false), [intro, setIntro] = useState(false), [records, setRecords] = useState<Records>(readRecords), [muted, setMuted] = useState(() => { try { return localStorage.getItem(MUTED) === '1' } catch { return false } })
  const [run, setRun] = useState(0), [paused, setPausedState] = useState(false), [hud, setHud] = useState<Hud | null>(null), [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<{ id: number; text: string; note?: string } | null>(null)
  const [icons, setIcons] = useState<string[]>([]), [failed, setFailed] = useState(false), [status, setStatus] = useState(''), [hint, setHint] = useState(0), [chain, setChain] = useState<{ id: number; n: number } | null>(null), [end, setEnd] = useState<End | null>(null), [count, setCount] = useState(0)
  const host = useRef<HTMLDivElement>(null), root = useRef<HTMLElement>(null), stage = useRef<Stage | null>(null), game = useRef<Game | null>(null), audio = useRef<ReturnType<typeof createAudio> | null>(null), pausedRef = useRef(false), ids = useRef(0), keys = useRef(0), seeds = useRef(0), gigRef = useRef(0), ending = useRef(0), skinRef = useRef(skin)
  const stars = marks.gira, course = courseOf(mode), sheet = COURSES[course ?? 'gira'], list = sheet.list, now = list[gig] ?? list[0], got = marks[course ?? 'gira']
  const setPaused = (on: boolean) => { if (on && game.current && game.current.phase !== 'playing') return; pausedRef.current = on; setPausedState(on); if (on) audio.current?.pause(); else audio.current?.resume() }

  const wearSkin = (next: Skin) => { skinRef.current = next; setSkin(next); save(SKIN, next.id); stage.current?.setSkin(next) }

  useEffect(() => { const a = createAudio(); audio.current = a; return () => a.dispose() }, [])
  useEffect(() => { audio.current?.mute(muted); save(MUTED, muted ? '1' : '0') }, [muted])

  useEffect(() => {
    const box = host.current; if (!run || !box) return
    const reduced = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), view = createStage(box, { reduced, onLost: () => setFailed(true) })
    if (!view) { setFailed(true); return }
    stage.current = view; view.setSkin(skinRef.current); setIcons(view.icons)
    const day = mode === 'dia' ? today() : null, running = courseOf(mode) ?? 'gira', gigs = COURSES[running].list
    const fit = () => {
      const r = box.getBoundingClientRect(), at = (q: string) => root.current?.querySelector(q)?.getBoundingClientRect(), top = at('.maleta-top'), foot = at('.maleta-foot'), side = r.width > r.height * 1.15
      view.resize(r.width, r.height, side ? { top: 6, bottom: 6, left: 0, right: 0 } : { top: (top?.bottom ?? 80) - r.top + 4, bottom: r.bottom - (foot?.top ?? r.bottom - 90) + 6, left: 0, right: 0 })
      root.current?.style.setProperty('--lid', `${Math.round(Math.max(24, view.project(CASE.w / 2, CASE.h + 4.4).y))}px`)
    }
    fit(); let still = false; const fitAgain = () => { still = false; fit() }, watch = new ResizeObserver(fitAgain); watch.observe(box)
    let hold = 0, tense = false, frame = 0, last = performance.now(), acc = 0, clock = 0, hudAt = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const g = game.current, dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now
      if (!g) return
      if (pausedRef.current) { if (!still) { still = true; view.render(g, 0, 0) } return }
      still = false
      clock += dt; if (hold > 0) hold -= dt; else acc += dt
      if (keys.current) aim(g, g.handX + keys.current * dt * 9)
      while (acc >= STEP) { acc -= STEP; step(g); if (g.rules && g.phase === 'playing' && complete(gigs[gigRef.current], g)) win(g) }
      for (const e of takeEvents(g)) {
        view.effect(e)
        if (e.type === 'drop') { audio.current?.drop(); pulse('tap') }
        else if (e.type === 'hit') audio.current?.hit(e.level, e.speed)
        else if (e.type === 'merge' || e.type === 'double') {
          const p = view.project(e.x, e.y), id = ++ids.current, big = e.type === 'double' || e.level > 4; if (!reduced) hold = e.type === 'double' ? .12 : PAUSE[e.level] ?? 0
          setPops(list => [...list.slice(-5), { id, x: p.x, y: p.y, text: `+${num(e.points)}`, size: big ? 52 : [26, 30, 36, 42, 42][Math.min(4, e.combo - 1)] }]); window.setTimeout(() => setPops(list => list.filter(x => x.id !== id)), 900); setHint(2); setChain(e.combo > 1 ? { id, n: mult(e.combo) } : null)
          if (e.type === 'double') { audio.current?.double(); pulse('confirm'); setBanner({ id, text: '¡DOBLE YEPPO!', note: 'La maleta baila y te deja sitio' }); setStatus('Doble Yeppo. Dos piezas menos y 500 puntos.') }
          else {
            audio.current?.merge(e.level, e.combo); if (e.level > 2) pulse('confirm')
            if (e.first) { audio.current?.level(e.level); setStatus(`${PIECES[e.level].name}.`) }
            if (e.first && e.level > 2) setBanner({ id, text: `¡${PIECES[e.level].name}!`, note: e.level === 6 ? 'Lo más grande que cabe en una maleta' : undefined })
            else if (e.combo > 2) setBanner(now => now?.note ? now : { id, text: CHEERS[(e.combo - 3) % CHEERS.length] })
          }
        } else if (e.type === 'ready') { audio.current?.ready(); setStatus('Meneo listo.'); if (!taught()) { save(TAUGHT, '1'); setBanner({ id: ++ids.current, text: '¡MENEO LISTO!', note: 'Toca el botón y sacude la maleta' }) } }
        else if (e.type === 'shake') { audio.current?.shake(); pulse('confirm') }
        else if (e.type === 'out' || e.type === 'break') {
          const p = view.project(e.x, e.y), id = ++ids.current, out = e.type === 'out'; if (out) audio.current?.out(); else audio.current?.crack(); pulse(out ? 'tap' : 'confirm')
          setPops(list => [...list.slice(-5), { id, x: p.x, y: p.y, text: out ? '¡FUERA!' : '¡CRAC!', size: 34 }]); window.setTimeout(() => setPops(list => list.filter(x => x.id !== id)), 900); setStatus(out ? 'Trasto fuera.' : 'Se ha roto una pieza frágil.')
        }
        else if (g.rules && (e.type === 'won' || e.type === 'short' || e.type === 'over')) {
          const i = gigRef.current, won = e.type === 'won', rest = left(g), got = won ? starsFor(gigs[i], rest) : 0; keys.current = 0; audio.current?.stop(); if (won) audio.current?.won(); else audio.current?.over(); pulse('confirm')
          const prize = won && running === 'gira' && !readStars('gira')[i] ? prizeOf(i) : undefined
          if (won) { const next = readStars(running).map((s, n) => n === i ? Math.max(s, got) : s); save(COURSES[running].key, JSON.stringify(next)); setMarks(all => ({ ...all, [running]: next })) }
          const missing = gigs[i].goals.find(goal => done(goal, g) < goal.n)
          const text = won ? rest === 0 ? 'Con la última pieza.' : rest === 1 ? 'Te sobra una pieza.' : `Te sobran ${rest} piezas.` : missing ? `${say(missing)}: llevabas ${done(missing, g)} de ${missing.n}.` : ''
          setStatus(won ? `La maleta cierra. ${got} de 3 estrellas.${prize ? ` Premio: ${prize.name}.` : ''}` : `La maleta no cierra. ${text}`)
          ending.current = window.setTimeout(() => { if (prize) wearSkin(prize); setEnd({ score: g.score, best: g.best, isRecord: false, record: 0, gig: { won, stars: got, left: rest, text, prize } }) }, won ? 1900 : e.type === 'over' ? 1500 : 500)
        }
        else if (e.type === 'over') {
          audio.current?.over(); audio.current?.stop(); pulse('confirm'); keys.current = 0
          const before = readRecords(), after = record(before, g, day), best = day === null ? before.best : before.daily?.day === day ? before.daily.best : 0
          save(RECORDS, JSON.stringify(after)); setRecords(after); setStatus(`La maleta no cierra. ${num(g.score)} puntos.`)
          ending.current = window.setTimeout(() => setEnd({ score: g.score, best: g.best, isRecord: g.score > best && g.score > 0, record: best }), 1500)
        }
      }
      if (g.danger > .5 !== tense) { tense = g.danger > .5; if (g.phase === 'playing') audio.current?.tense(tense) }
      view.render(g, dt, audio.current?.beat(clock) ?? 0)
      if (now - hudAt > 80) { hudAt = now; const next: Hud = { score: g.score, next: g.next, best: g.best, shake: g.shake, danger: g.danger > .12, phase: g.phase, nextKind: g.nextKind, left: g.rules ? left(g) : -1, goals: g.rules ? gigs[gigRef.current].goals.map(goal => done(goal, g)).join() : '' }; setHud(prev => prev && (Object.keys(next) as (keyof Hud)[]).every(k => prev[k] === next[k]) ? prev : next) }
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); view.dispose(); stage.current = null }
  }, [run, mode])

  useEffect(() => { void document.fonts?.load("40px 'LM Display'", 'LA MALETA').catch(() => {}) }, [])
  useEffect(() => {
    if (!end) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setCount(end.score); return }
    let frame = 0; const from = performance.now(), tick = (now: number) => { const k = Math.min(1, (now - from) / 650); setCount(Math.round(end.score * (1 - (1 - k) ** 3))); if (k < 1) frame = requestAnimationFrame(tick) }
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame)
  }, [end])
  useEffect(() => { if (!banner) return; const t = window.setTimeout(() => setBanner(null), 1500); return () => window.clearTimeout(t) }, [banner])
  useEffect(() => {
    if (!run) return
    const hide = () => { if (document.hidden) setPaused(true) }, blur = () => setPaused(true)
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(), g = game.current
      if (k === 'escape' || k === 'p') { e.preventDefault(); setIntro(false); setPaused(!pausedRef.current); return }
      if (!g || pausedRef.current || (e.target as HTMLElement).closest?.('[role=dialog]')) return
      if (k === 'arrowleft' || k === 'a') { e.preventDefault(); keys.current = -1 } else if (k === 'arrowright' || k === 'd') { e.preventDefault(); keys.current = 1 }
      else if ((k === ' ' || k === 'arrowdown') && !e.repeat) { e.preventDefault(); if (drop(g)) setHint(h => Math.max(1, h)) } else if (k === 'm') shake(g)
    }
    const up = (e: KeyboardEvent) => { if (['arrowleft', 'arrowright', 'a', 'd'].includes(e.key.toLowerCase())) keys.current = 0 }
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', blur); window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', blur); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [run])

  const start = (at?: number) => {
    window.clearTimeout(ending.current); const tour = course !== null
    // The first gig of LA GIRA starts by itself; the challenges are always chosen.
    if (tour && at === undefined && (course === 'retos' || stars[0] > 0)) { setMap(true); return }
    const i = at ?? 0; gigRef.current = i; setGig(i); setMap(false); setIntro(tour)
    game.current = tour ? createGame(list[i].seed, list[i]) : createGame(mode === 'dia' ? today() : (Date.now() + ++seeds.current * 7919) >>> 0); keys.current = 0
    pausedRef.current = tour; setPausedState(tour); setEnd(null); setHud(null); setPops([]); setBanner(null); setHint(0); setChain(null); setFailed(false); audio.current?.start(); if (tour) audio.current?.pause(); requestArcadeFullscreen(); if (!run || failed) setRun(n => n + 1)
  }
  const go = () => { setIntro(false); setPaused(false) }
  const leave = (toMap = false) => { window.clearTimeout(ending.current); setMap(toMap); setIntro(false); audio.current?.stop(); game.current = null; pausedRef.current = false; setPausedState(false); setEnd(null); setRun(0) }
  const daily = records.daily?.day === today() ? records.daily.best : 0

  const total = stars.reduce((a, b) => a + b, 0), upcoming = nextGig(stars), beaten = marks.retos.reduce((a, b) => a + b, 0)
  useBackStep(run > 0 || map, () => { if (!run) setMap(false); else if (paused || end || failed) leave(); else setPaused(true) })
  if (!run && map) {
    // LA GIRA opens gig by gig; every challenge is open from the start.
    const sum = got.reduce((a, b) => a + b, 0), last = course === 'gira' ? upcoming : list.length - 1, first = got.indexOf(0), next = course === 'gira' ? upcoming : Math.max(0, first), word = sheet.word.charAt(0) + sheet.word.slice(1).toLowerCase()
    return <section className="maleta-lobby maleta-map" role="dialog" aria-modal="true" aria-label={sheet.title} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); setMap(false) } }}>
      <header><button type="button" aria-label="Volver" onClick={() => setMap(false)}>←</button><h1>{sheet.title}</h1><b aria-label={`${sum} de ${list.length * 3} estrellas`}><i/>{sum}/{list.length * 3}</b></header>
      {course === 'gira' && <CasePicker skin={skin} stars={stars} onPick={wearSkin}/>}
      <ol className={course === 'retos' ? 'is-retos' : undefined}>{list.map((g, i) => <li key={g.name}><button type="button" disabled={i > last} data-big={g.big || undefined} data-next={i === next && !got[i] || undefined} autoFocus={i === next} aria-label={i > last ? `${word} ${i + 1}, cerrado` : `${word} ${i + 1}: ${g.name}. ${got[i]} de 3 estrellas`} onClick={() => start(i)}>
        {g.twist ? <Plan gig={g}/> : <strong>{i + 1}</strong>}<span>{i > last ? '···' : g.name}</span><Stars n={got[i]}/>{course === 'gira' && !stars[i] && prizeOf(i) && <CaseIcon skin={prizeOf(i)!}/>}</button></li>)}</ol>
    </section>
  }
  if (!run) {
    const modes: LobbyMode[] = [
      { id: 'gira', name: 'LA GIRA', note: 'Quince bolos con encargo. Si lo cumples, la maleta cierra.', badge: '15 NIVELES', image: COVER, stat: total ? `${total}/${GIGS.length * 3} ★` : undefined },
      { id: 'retos', name: 'DESAFÍOS', note: 'Seis maletas con algo dentro: pivotes, baldas, un suelo que arrastra…', badge: 'OBSTÁCULOS', image: COVER, stat: beaten ? `${beaten}/${CHALLENGES.length * 3} ★` : undefined },
      { id: 'libre', name: 'MALETA LIBRE', note: 'Cada maleta sale distinta.', badge: 'SIN PRISA', image: COVER, stat: records.best ? num(records.best) : undefined },
      { id: 'dia', name: 'LA MALETA DE HOY', note: 'Las mismas piezas y en el mismo orden para todo el mundo.', badge: 'CAMBIA A LAS 00:00', image: COVER, stat: daily ? num(daily) : undefined },
    ]
    return <div className="maleta-lobby"><ArcadeLobby title="LA MALETA" art={`${ART}fondo-v1.webp`} artLayers={ALPI} accent="#d8ff1f" artTitle modesLabel="Modo de juego" modes={modes} mode={mode} onMode={id => setMode(id === 'dia' || id === 'libre' || id === 'retos' ? id : 'gira')}
      summary={mode === 'gira' ? stars.every(Boolean) ? 'Gira completa. Ve a por las estrellas.' : `Bolo ${upcoming + 1} de ${GIGS.length}: ${GIGS[upcoming].name}` : mode === 'retos' ? `${marks.retos.filter(Boolean).length} de ${CHALLENGES.length} superados. Elige el que quieras.` : mode === 'dia' ? `Récord de hoy ${num(daily)}` : records.best ? `Récord ${num(records.best)} · ${PIECES[records.level].name}` : 'Junta dos iguales. Que cierre.'}
      onBack={onBack} action={{ label: 'JUGAR AHORA', hint: 'Práctica local, sin DANZPOINTS', onClick: () => start() }}
      settings={<><button type="button" className="outline-btn" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? 'SONIDO: APAGADO' : 'SONIDO: ENCENDIDO'}</button><CasePicker skin={skin} stars={stars} onPick={wearSkin}/></>}
      help={<><h2>JUNTA DOS IGUALES.</h2><p>Arrastra el dedo para apuntar y suelta para dejar caer la pieza en la maleta.</p><p>Dos piezas iguales que se tocan se convierten en la siguiente: {PIECES.map(p => p.name.toLowerCase()).join(', ')}.</p><p><b>Dos Yeppos</b> juntos salen bailando y te dejan el hueco: 500 puntos.</p><p>En <b>LA GIRA</b> cada bolo te pide algo con las piezas contadas. Cuantas más te sobren, más estrellas. Los bolos gordos regalan una maleta nueva, que solo cambia el aspecto.</p><p>En <b>DESAFÍOS</b> la maleta trae algo dentro que empuja, frena o desvía las piezas. Puedes empezar por el que quieras.</p><p><b>MENEO</b> se carga con {SHAKE_NEED} uniones y sacude la maleta para que las piezas se recoloquen.</p><p>Si algo se queda por encima del borde, la luz se pone roja y la maleta no cierra.</p><details><summary>TECLADO</summary><small>Flechas o A y D para mover, Espacio para soltar, M para el meneo, P o Esc para la pausa.</small></details></>}/></div>
  }

  // The first gig of LA GIRA has no map to go back to yet.
  const toMap = course === 'retos' || course === 'gira' && stars[0] > 0
  const ready = (hud?.shake ?? 0) >= SHAKE_NEED, best = mode === 'dia' ? daily : records.best, point = (e: React.PointerEvent) => { const g = game.current, box = host.current; if (g && box && stage.current && !pausedRef.current) aim(g, stage.current.toCase(e.clientX - box.getBoundingClientRect().left)) }
  return <section ref={root} className={`maleta${hud?.danger ? ' is-danger' : ''}`} aria-label="Partida de LA MALETA" data-phase={hud?.phase ?? 'playing'} data-score={hud?.score ?? 0}>
    <div ref={host} className="maleta-stage" role="img" aria-label="Una maleta de DJ abierta con las piezas que has ido soltando"
      onPointerDown={e => { if (e.button) return; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* Synthetic pointer. */ } point(e) }} onPointerMove={point}
      onPointerUp={e => { if (e.button) return; point(e); const g = game.current; if (g && !pausedRef.current && drop(g)) setHint(h => Math.max(1, h)) }} onContextMenu={e => e.preventDefault()}/>
    <header className="maleta-top">
      <button type="button" className="maleta-icon" onClick={() => setPaused(true)} aria-label="Pausa"><i aria-hidden="true"/></button>
      <div className="maleta-score">{course ? <><b key={hud?.left} data-few={(hud?.left ?? 9) <= 3 || undefined}>{hud?.left ?? now.pieces}</b><span>PIEZAS</span></> : <><b key={hud?.score ?? 0}>{num(hud?.score ?? 0)}</b>{best > 0 && (hud?.score ?? 0) > best ? <span className="is-new">¡RÉCORD!</span> : best > 0 && <span>{mode === 'dia' ? 'HOY' : 'RÉCORD'} {num(best)}</span>}</>}{chain && <i key={chain.id} className="maleta-chain" onAnimationEnd={() => setChain(null)}>×{chain.n}</i>}</div>
      {course && <ul className="maleta-goals" aria-label="Encargo">{now.goals.map((goal, i) => { const got = Number(hud?.goals.split(',')[i] || 0); return <li key={say(goal)} data-done={got >= goal.n || undefined} aria-label={`${say(goal)}: ${got} de ${goal.n}`}><GoalIcon goal={goal} icons={icons}/>{goal.type !== 'chain' && <b key={got}>{got}/{goal.n}</b>}</li> })}</ul>}
      <div className="maleta-next" role="img" aria-label={hud?.left === 1 || hud?.left === 0 ? 'No quedan más' : `Sigue: ${hud?.nextKind === 'junk' ? 'TRASTO' : PIECES[hud?.next ?? 0].name}${hud?.nextKind === 'glass' ? ' frágil' : ''}`}><small>SIGUE</small>{icons.length > 0 && (hud?.left === 1 || hud?.left === 0 ? <em>FIN</em> : <div key={`${hud?.next}${hud?.nextKind}`}><img src={icons[hud?.nextKind === 'junk' ? 7 : hud?.next ?? 0]} alt="" width="48" height="48"/>{hud?.nextKind === 'glass' && <img src={icons[8]} alt="" width="48" height="48"/>}</div>)}</div>
    </header>
    <p className="maleta-sr" role="status" aria-live="polite">{status}</p>
    <div className="maleta-fx" aria-hidden="true">{pops.map(p => <b key={p.id} style={{ left: p.x, top: p.y, fontSize: p.size }}>{p.text}</b>)}{banner && <div key={banner.id} className="maleta-banner"><strong>{banner.text}</strong>{banner.note && <span>{banner.note}</span>}</div>}{hint < 2 && !paused && gig === 0 && mode !== 'retos' && <p className="maleta-hint">{hint ? 'Júntala con su igual' : 'Arrastra y suelta'}</p>}</div>
    <footer className="maleta-foot">
      <ol aria-label="De menor a mayor">{PIECES.map((p, i) => <li key={p.name} data-on={i <= Math.max(2, hud?.best ?? 0) || undefined} data-best={i === (hud?.best ?? 0) || undefined} title={p.name} style={{ ['--s' as string]: `${28 + i * 2}px` }}>{icons[i] && <img src={icons[i]} alt={p.name} width="40" height="40"/>}</li>)}</ol>
      <button type="button" className="maleta-shake" data-ready={ready || undefined} aria-disabled={!ready} aria-label={ready ? 'Meneo: listo' : `Meneo: ${hud?.shake ?? 0} de ${SHAKE_NEED} uniones`} style={{ ['--fill' as string]: (hud?.shake ?? 0) / SHAKE_NEED }} onClick={() => { const g = game.current; if (g && !pausedRef.current) shake(g) }}><span>MENEO{!ready && <small>{hud?.shake ?? 0}/{SHAKE_NEED}</small>}</span></button>
    </footer>
    {(paused || end || failed) && <div className="maleta-over" role="dialog" aria-modal="true" aria-label={failed ? 'Sin 3D' : intro ? `${course === 'retos' ? 'Desafío' : 'Bolo'} ${gig + 1}: ${now.name}` : end ? 'Fin de la partida' : 'Pausa'}><div>
      {failed ? <><h1>ESTE MÓVIL NO ABRE EL 3D</h1><p>La prueba de LA MALETA lo necesita. Cierra otras pestañas y vuelve a intentarlo.</p><button type="button" className="is-main" autoFocus onClick={() => start(gig)}>REINTENTAR</button></>
        : intro ? <><small>{sheet.word} {gig + 1}</small><h1 className="is-name">{now.name}</h1><p>{now.line}</p><ul className="maleta-ask">{now.goals.map(goal => <li key={say(goal)}><GoalIcon goal={goal} icons={icons}/><b>{say(goal)}</b></li>)}</ul><p><b>Con {now.pieces} piezas.</b></p>{course === 'gira' && !stars[gig] && prizeOf(gig) && <div className="maleta-prize"><CaseIcon skin={prizeOf(gig)!}/><span><small>PREMIO</small><b>{prizeOf(gig)!.name}</b></span></div>}{now.news && <p className="maleta-news">{now.twist && <Plan gig={now}/>}<b>{now.news?.title}</b> {now.news?.text}</p>}<button type="button" className="is-main" autoFocus onClick={go}>VAMOS</button></>
        : end?.gig ? <><small>{end.gig.won ? 'LA MALETA CIERRA' : 'LA MALETA NO CIERRA'}</small>{end.gig.won ? <Stars n={end.gig.stars}/> : <h1 className="is-name">CASI</h1>}<p>{end.gig.won && gig === list.length - 1 ? sheet.end : end.gig.text}</p>{end.gig.prize && <div className="maleta-prize is-won"><CaseIcon skin={end.gig.prize}/><span><small>PREMIO</small><b>{end.gig.prize.name}</b><em>Ya la llevas puesta.</em></span></div>}{end.gig.won && gig < list.length - 1 ? <><button type="button" className="is-main" autoFocus onClick={() => start(gig + 1)}>{sheet.next}</button><button type="button" onClick={() => start(gig)}>REPETIR</button></> : <button type="button" className="is-main" autoFocus onClick={() => start(gig)}>OTRA VEZ</button>}</>
        : end ? <><small>{end.isRecord ? '¡NUEVO RÉCORD!' : 'LA MALETA NO CIERRA'}</small><h1 aria-label={num(end.score)}>{num(count)}</h1>{icons[end.best] && <img src={icons[end.best]} alt={PIECES[end.best].name} width="104" height="104"/>}<p>{ENDINGS[end.best]}{!end.isRecord && end.record > end.score && <><br/>A {num(end.record - end.score)} de tu récord.</>}</p><button type="button" className="is-main" autoFocus onClick={() => start()}>OTRA MALETA</button></>
          : <><h1>EN PAUSA</h1><button type="button" className="is-main" autoFocus onClick={() => setPaused(false)}>SEGUIR</button><button type="button" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? 'SONIDO: APAGADO' : 'SONIDO: ENCENDIDO'}</button></>}
      <button type="button" onClick={() => leave(toMap)}>{toMap ? sheet.back : 'SALIR'}</button>
    </div></div>}
  </section>
}
