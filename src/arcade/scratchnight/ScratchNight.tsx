import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import content from '../../content/collective.json'
import { parseCollective } from '../../content/collective'
import { useMusicAccess } from '../../music/useMusicAccess'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { useBackStep } from '../backStep'
import { GrooveMusic, grooveSong } from '../grooveMusic'
import type { GroovePreferences } from '../groovePreferences'
import GrooveSettings from '../GrooveSettings'
import { createNightAudio, loudness, type NightAudio } from '../groovenight/audio'
import { createNight, fieldSize } from '../groovenight/engine'
import { createStage, type Stage } from '../groovenight/stage3d'
import '../groovenight/night.css'
import { inRanking } from '../menuSurface'
import { advance, createScratch, dropping, DROP_BEATS, grab, medalOf, MEDALS, multiplier, press, readScratch, release, saveScratch, TEMAS, TICK, trigger, turn, type Dir, type Fx, type Scratch, type ScratchRecord } from './engine'
import { createPlate, plateOf } from './plate3d'
import './scratch.css'

/** SCRATCH · the same club as Vinyl Cut, but now you hold the record. Local practice: no DANZPOINTS. */
const crewArt = parseCollective(content).snake
const FACES = crewArt.faces.filter(face => face.frames === 3).map(face => face.image), FLOWER = crewArt.headImage ?? '/arcade/brand/danz-flower.png'
/** Which light of the club each track uses. */
const LIGHTS = [0, 1, 2, 4]
const WHY = { tarde: ['¡TARDE!', 'SE TE ESCAPÓ'], alreves: ['¡AL REVÉS!', 'MIRA LA FLECHA'], suelta: ['SE CORTÓ', 'NO PARES EL PLATO'] } as const
const KEYS: Record<string, Dir> = { ArrowRight: 1, d: 1, ArrowUp: 1, ArrowLeft: -1, a: -1, ArrowDown: -1 }
type Hud = { phase: Scratch['phase']; score: number; times: number; combo: number; energy: number; flow: number; drop: number; tema: number; progress: number }
const hudOf = (g: Scratch): Hud => ({ phase: g.phase, score: g.score, times: multiplier(g), combo: g.combo, energy: Math.ceil(g.energy), flow: Math.floor(g.flow / 4) * 4, drop: dropping(g) ? Math.ceil((g.dropUntil - g.time) / (DROP_BEATS * g.beatMs) * 24) / 24 : 0, tema: g.tema, progress: g.phase === 'play' ? Math.max(0, Math.min(1, Math.round((g.time - g.from) / (TEMAS[g.tema].phrases * 8 * g.beatMs) * 40) / 40)) : g.phase === 'intro' ? 0 : 1 })
type Pop = { id: number; x: number; y: number; text: string; sub?: string; tone: string; tilt: number }
type Banner = { id: number; title: string; line?: string; tone: 'red' | 'gold' | 'ink'; big: boolean }
const stored = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const store = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* Optional preference. */ } }
const number = (n: number) => n.toLocaleString('es-ES')

export default function ScratchNight({ music: musicId, preferences, onPreferences, onBack }: { music: string; preferences: GroovePreferences; onPreferences: (change: Partial<GroovePreferences>) => void; onBack: () => void }) {
  const soft = preferences.effects === 'lite', { latency, vibration } = preferences
  const root = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), media = useRef<HTMLAudioElement>(null)
  const song = grooveSong(musicId), access = useMusicAccess(song?.id)
  const size = () => fieldSize(root.current?.clientWidth || window.innerWidth, root.current?.clientHeight || window.innerHeight)
  const fresh = () => createScratch(Date.now() % 2147483646 + 1, song?.bpm ?? 120, latency)
  const game = useRef<Scratch>(null!); if (!game.current) game.current = fresh()
  const stage = useRef<Stage | null>(null), plate = useRef<ReturnType<typeof createPlate> | null>(null), audio = useRef<NightAudio | null>(null), track = useRef<GrooveMusic | null>(null)
  const finger = useRef<{ id: number; x: number; y: number } | null>(null), held = useRef<Dir | 0>(0)
  const [hud, setHud] = useState(() => hudOf(game.current)), [paused, setPaused] = useState(false), [count, setCount] = useState(0), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0), [tuning, setTuning] = useState(false)
  const [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<Banner | null>(null), [flash, setFlash] = useState(''), [notice, setNotice] = useState('')
  const [muted, setMuted] = useState(() => stored('danz-groove-muted') === 'true'), [result, setResult] = useState<{ before: ScratchRecord; after: ScratchRecord } | null>(null)
  const reduced = useRef(soft), timers = useRef(new Set<number>()), ids = useRef(1), live = useRef({ paused, count, muted, vibration }); live.current = { paused, count, muted, vibration }

  const letGo = () => { finger.current = null; held.current = 0; release(game.current) }
  const pause = useCallback(() => { letGo(); if (!['over', 'win'].includes(game.current.phase)) setPaused(true) }, [])
  const later = (run: () => void, ms: number) => { const t = window.setTimeout(() => { timers.current.delete(t); run() }, ms); timers.current.add(t) }
  const say = useCallback((title: string, line: string | undefined, tone: Banner['tone'], ms = 1500, big = false) => { const id = ids.current++; setBanner({ id, title, line, tone, big }); later(() => setBanner(b => b?.id === id ? null : b), ms) }, [])
  /** Judgements land just above the needle, one at a time per kind of news. */
  const pop = (text: string, tone: string, sub?: string) => { const id = ids.current++, f = size(), y = plateOf(f).top / f.h + .5; setPops(list => [...list.slice(-3), { id, x: .5 + (id % 2 ? .24 : -.24), y: 1 - y - .07, text, sub, tone, tilt: (id % 5 - 2) * 3 }]); later(() => setPops(list => list.filter(p => p.id !== id)), 750) }
  const buzz = (pattern: number | number[]) => { try { if (live.current.vibration) navigator.vibrate?.(pattern) } catch { /* Not every browser allows it. */ } }
  const blink = (name: string, ms: number) => { setFlash(name); later(() => setFlash(f => f === name ? '' : f), ms) }

  const react = (fx: Fx, g: Scratch) => {
    const s = audio.current
    if (fx.type === 'hit') { const great = fx.judge === 'perfecto'; plate.current?.strike(fx.judge, fx.dir); buzz(great ? 20 : 9); pop(great ? '¡PERFECTO!' : fx.late > 0 ? 'UN PELÍN TARDE' : 'UN PELÍN PRONTO', great ? 'gold' : 'cream', `+${number(fx.points)}`) }
    else if (fx.type === 'free') { plate.current?.strike('free', fx.dir); if (fx.beat) buzz(12); pop(`+${number(fx.points)}`, fx.beat ? 'gold' : 'cream') }
    else if (fx.type === 'long') { s?.pick(); buzz([15, 20, 25]); pop(fx.clean ? '¡ENTERA!' : 'CASI ENTERA', 'gold', `+${number(fx.points)}`) }
    else if (fx.type === 'miss') { s?.miss(); buzz([25, 30, 25]); plate.current?.strike('miss', 1); pop(WHY[fx.why][0], 'red', WHY[fx.why][1]); blink('miss', 260); stage.current?.effect({ type: 'miss', x: 0 }, shell.current) }
    else if (fx.type === 'noise') { plate.current?.strike('miss', 1); pop('RUIDO', 'ink', 'ESPERA A LA MARCA') }
    else if (fx.type === 'ready') { s?.ready(); buzz([20, 30, 20]) }
    else if (fx.type === 'drop') { s?.drop(); buzz([60, 30, 120]); blink('drop', 500); say('¡DROP!', 'RASCA A TU BOLA', 'gold', 1100, true); stage.current?.effect({ type: 'drop' }, shell.current) }
    else if (fx.type === 'level') { s?.level(fx.times); say(`×${fx.times}`, fx.times === 5 ? 'AL MÁXIMO' : 'LA MÚSICA CRECE', 'gold', 750) }
    else if (fx.type === 'tema') { s?.tema(); say(TEMAS[fx.tema].name, TEMAS[fx.tema].line, 'red', 2300, true) }
    else if (fx.type === 'clear') { s?.clear(); say(fx.clean ? '¡TEMA PERFECTO!' : '¡TEMAZO!', `${fx.clean ? 'NI UN FALLO' : 'PISTA AL ' + Math.round(g.energy) + ' %'} · +${number(fx.bonus)}`, 'gold', 2200, true) }
    else if (fx.type === 'over' || fx.type === 'win') { if (fx.type === 'win') s?.bossDown(); else s?.over(); s?.needle(0); track.current?.pause(); setBanner(null); const before = readScratch(musicId), after = saveScratch(g, before, musicId); later(() => setResult({ before, after }), fx.type === 'over' ? 1300 : 300) }
  }
  const reactRef = useRef(react); reactRef.current = react

  // With a DANZ song the session follows its clock; if it cannot play, the house music takes over.
  const songFrom = useRef(0), tune = useRef<{ state: 'off' | 'loading' | 'on' | 'retry'; since: number; tries: number }>({ state: 'off', since: 0, tries: 0 }), told = useRef(false)
  const noSong = () => { setNotice('El tema no ha sonado: sigues con la música de la casa.'); if (!told.current) { told.current = true; say('SIN TEMA DANZ', 'SUENA LA MÚSICA DE LA CASA', 'ink', 2400) } }
  /** The two sliders; a DANZ song also pushes with the multiplier, as the house music does. */
  const level = () => { audio.current?.volume(preferences.music, preferences.sounds); track.current?.level(loudness(preferences.music) * (.64 + hud.times * .05)) }
  const levelRef = useRef(level); levelRef.current = level
  const tried = useRef(preferences.sounds)
  useEffect(() => { levelRef.current(); if (tried.current !== preferences.sounds) { tried.current = preferences.sounds; audio.current?.pick() } }, [preferences.music, preferences.sounds, hud.times])
  const house = () => audio.current?.play(game.current.time, true, game.current.beatMs)
  const soundOn = () => {
    const g = game.current, t = tune.current; audio.current?.mute(live.current.muted)
    if (!song || !media.current || !access.owner || t.tries > 2) { house(); return }
    const src = access.freshSource(); if (!src) { t.state = 'retry'; access.prepare(); house(); return }
    track.current ??= new GrooveMusic(media.current, () => {}, () => {
      if (media.current?.ended) { songFrom.current = game.current.time; if (!live.current.paused) soundRef.current(); return }
      tune.current.state = 'retry'; tune.current.tries++; noSong(); if (!live.current.paused) house()
    })
    levelRef.current(); audio.current?.play(g.time, false, g.beatMs); t.state = 'loading'; t.since = performance.now()
    void track.current.start({ ...song, src }, g.time - songFrom.current, live.current.muted).then(ok => { if (ok) { t.state = 'on'; t.tries = 0; setNotice('') } })
  }
  const soundRef = useRef(soundOn); soundRef.current = soundOn
  useEffect(() => { if (!count || paused) return; const t = window.setTimeout(() => { setCount(count - 1); if (count === 1) soundRef.current() }, 450); return () => window.clearTimeout(t) }, [count, paused])
  useEffect(() => { if (song && access.status === 'ready' && tune.current.state === 'retry' && !live.current.paused && !live.current.count && !['over', 'win'].includes(game.current.phase)) soundRef.current() }, [access.status, access.src, song])
  useEffect(() => { if (song && ['signin', 'error'].includes(access.status) && tune.current.state !== 'on') noSong() }, [access.status, song])
  const owner = useRef(access.owner)
  useEffect(() => { if (owner.current && access.owner !== owner.current) { track.current?.destroy(); track.current = null; tune.current.state = 'off'; pause() } owner.current = access.owner }, [access.owner])
  useEffect(() => { game.current.latency = latency }, [latency])

  /** The club only knows Vinyl Cut's state: this is the session told in its words. */
  const shell = useRef(createNight(1, 8, 16))
  useEffect(() => {
    if (failed || !host.current || !root.current) return
    reduced.current = soft || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    const view = createStage(host.current, { faces: FACES, flower: FLOWER, reduced: reduced.current, deck: scene => (plate.current = createPlate(scene, () => game.current, { flower: FLOWER, reduced: reduced.current })), onLost: () => {
      if (attempt >= 2) { setFailed(true); return }
      if (!['over', 'win'].includes(game.current.phase)) setPaused(true); setAttempt(attempt + 1)
    } })
    if (!view) { setFailed(true); return }
    stage.current = view; audio.current ??= createNightAudio(); levelRef.current(); if (!live.current.paused) soundRef.current()
    let still = 0, wide = size().w > size().h
    const fit = () => { if (!root.current) return; const f = size(); if (f.w > f.h !== wide) { wide = f.w > f.h; pause() } still = 0; view.resize(root.current.clientWidth, root.current.clientHeight, f) }
    fit(); const observer = new ResizeObserver(fit); observer.observe(root.current)
    let frame = 0, last = performance.now(), acc = 0, shown = '', time = 0, angle = game.current.angle, speed = 0
    const blade = { x: 0, y: 0, down: false, trail: [] }
    const tick = (t: number) => {
      frame = requestAnimationFrame(tick); const dt = Math.min(.1, Math.max(0, (t - last) / 1000)), g = game.current; last = t
      const loading = tune.current.state === 'loading' && t - tune.current.since < 4000, go = !live.current.paused && !live.current.count && !document.hidden && !loading; still = go ? 0 : still + dt; if (still > 2) return
      if (go) {
        const clock = track.current?.clock(); time += dt; acc += dt * 1000 + (clock == null ? 0 : Math.max(-3, Math.min(6, clock - (g.time - songFrom.current))))
        while (acc >= TICK) { if (held.current) turn(g, held.current * .035); advance(g); acc -= TICK; if (g.fx.length) for (const fx of g.fx.splice(0)) reactRef.current(fx, g) }
        audio.current?.sync(g.time)
      }
      // The hand's speed drives the sound; let go and the motor takes the record back.
      const down = g.hand.down && go, now = dt ? (g.angle - angle) / dt : 0; speed += ((down ? now : 0) - speed) * Math.min(1, dt * 40); audio.current?.needle(down && Math.abs(speed) > .3 ? speed : 0)
      if (!down && go) g.angle += dt * 2.6; angle = g.angle
      const n = shell.current; Object.assign(n, { phase: g.phase, time: g.time, beatMs: g.beatMs, tema: LIGHTS[g.tema], energy: g.energy, flow: g.flow, combo: g.combo, dropUntil: g.dropUntil })
      audio.current?.state({ layers: multiplier(g), tema: n.tema, drop: dropping(g), muffled: !go || g.phase === 'over', flow: g.phase === 'play' ? g.flow : 0 })
      view.render(n, time, go ? dt : 0, blade)
      const next = hudOf(g), key = JSON.stringify(next); if (key !== shown) { shown = key; setHud(next) }
    }
    frame = requestAnimationFrame(tick)
    if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __scratch?: unknown }).__scratch = { get game() { return game.current }, press, release, turn, advance }
    return () => { cancelAnimationFrame(frame); observer.disconnect(); view.dispose(); stage.current = null; plate.current = null }
  }, [attempt, failed, soft])
  useEffect(() => { root.current?.focus({ preventScroll: true }); const pending = timers.current; return () => { audio.current?.dispose(); audio.current = null; track.current?.destroy(); track.current = null; pending.forEach(clearTimeout); pending.clear() } }, [])

  const resume = () => { requestArcadeFullscreen(); audio.current?.unlock(); setTuning(false); setPaused(false); if (game.current.phase === 'play') setCount(3); else soundOn() }
  useEffect(() => { if (paused) { audio.current?.needle(0); audio.current?.stop(); track.current?.pause() } }, [paused])
  useEffect(() => { const hide = () => { if (document.hidden) pause() }; document.addEventListener('visibilitychange', hide); window.addEventListener('blur', pause); return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', pause) } }, [pause])
  const playable = () => !live.current.paused && !live.current.count
  const fire = () => { if (playable()) trigger(game.current) }
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (inRanking(e)) return
      const dir = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { if (live.current.paused) resume(); else pause() } }
      else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); fire() }
      else if (dir && playable()) { e.preventDefault(); if (!e.repeat) { press(game.current, dir); held.current = dir } }
    }
    const up = (e: KeyboardEvent) => { if (KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key] === held.current && held.current) { held.current = 0; release(game.current) } }
    window.addEventListener('keydown', down, true); window.addEventListener('keyup', up); return () => { window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up) }
  }, [])
  /** Finger position around the centre of the plate, in the units of the picture. */
  const around = (e: { clientX: number; clientY: number }) => { const r = root.current!.getBoundingClientRect(), f = size(); return { x: ((e.clientX - r.left) / r.width - .5) * f.w, y: (.5 - (e.clientY - r.top) / r.height) * f.h - plateOf(f).y } }
  const start = (e: PointerEvent) => {
    if (finger.current || (e.target as HTMLElement).closest('button,.gv-veil') || (e.pointerType === 'mouse' && e.button)) return
    audio.current?.unlock(); finger.current = { id: e.pointerId, ...around(e) }; root.current?.setPointerCapture?.(e.pointerId); if (playable()) grab(game.current)
  }
  const move = (e: PointerEvent) => {
    const f = finger.current; if (!f || f.id !== e.pointerId) return
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? [], r = plateOf(size()).r
    for (const sample of samples.length ? samples : [e.nativeEvent]) { const p = around(sample), length = Math.hypot(f.x, f.y) || 1, sweep = (f.y * p.x - f.x * p.y) / length / r; f.x = p.x; f.y = p.y; if (playable()) { if (!game.current.hand.down) grab(game.current); turn(game.current, sweep) } }
  }
  const end = (e: PointerEvent) => { if (finger.current?.id !== e.pointerId) return; letGo(); if (tune.current.state === 'retry' && tune.current.tries === 1 && playable()) soundOn() }
  useBackStep(true, () => { if (paused || ['over', 'win'].includes(game.current.phase)) onBack(); else pause() })
  const restart = () => { game.current = fresh(); songFrom.current = 0; tune.current.tries = 0; told.current = false; track.current?.pause(); setResult(null); setBanner(null); setPops([]); setNotice(''); setPaused(false); setCount(0); requestArcadeFullscreen(); soundOn() }
  const toggle = () => { const next = !muted; setMuted(next); audio.current?.mute(next); track.current?.mute(next); store('danz-groove-muted', String(next)) }

  if (failed) return <div className="gv gv-failed" role="alertdialog" aria-label="Scratch no disponible"><h2>ESTE NAVEGADOR NO PUEDE CON EL 3D</h2><p>Arcade Retro sí funciona aquí.</p><button className="gv-main" onClick={onBack}>VOLVER</button></div>
  const g = game.current, medal = medalOf(g.score), missing = (['bronce', 'plata', 'oro'] as const).find(m => g.score < MEDALS[m]), accuracy = Math.round(g.stats.hits / Math.max(1, g.stats.hits + g.stats.misses) * 100)
  return <div ref={root} className="gv gv-scratch" tabIndex={-1} role="application" aria-label="Scratch: arrastra el disco a la derecha o a la izquierda cuando la marca llegue a la aguja" data-phase={hud.phase} data-paused={paused} data-tema={hud.tema + 1} data-score={hud.score} data-energy={hud.energy} data-combo={hud.combo} data-flash={flash} data-drop={hud.drop > 0} data-low={hud.energy <= 30} data-calm={reduced.current}
    onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
    <audio ref={media} preload="none" controlsList="nodownload noremoteplayback" hidden />
    <div ref={host} className="gv-stage" /><div className="gv-edge" aria-hidden="true" />
    <div className="gv-top">
      <button type="button" className="gv-pause" aria-label="Pausar" onClick={pause}><i /><i /></button>
      <div className="gv-score"><small>TEMA {hud.tema + 1}/{TEMAS.length}</small><strong>{number(hud.score)}</strong></div>
      <div key={hud.times} className="gv-times" data-hot={hud.times > 1} aria-label={`Multiplicador por ${hud.times}`}><b>×{hud.times}</b><i style={{ '--p': hud.times === 5 ? 1 : hud.combo % 8 / 8 } as CSSProperties} /></div>
      <div className="gv-floor" role="meter" aria-label="Gente en la pista" aria-valuemin={0} aria-valuemax={100} aria-valuenow={hud.energy}><span>PISTA</span><i><b style={{ '--p': hud.energy / 100 } as CSSProperties} /></i></div>
      <div className="gv-line" aria-hidden="true"><b style={{ '--p': hud.progress } as CSSProperties} /></div>
    </div>
    {!result && <button type="button" className="gv-drop" data-ready={hud.flow >= 100} disabled={hud.flow < 100} aria-label={hud.flow >= 100 ? 'Soltar el DROP' : `DROP cargado al ${hud.flow} %`} style={{ '--p': hud.drop || hud.flow / 100 } as CSSProperties} onPointerDown={e => { e.stopPropagation(); fire() }} onClick={fire}><b>DROP</b></button>}
    <div className="gv-pops" aria-hidden="true">{pops.map(p => <span key={p.id} data-tone={p.tone} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, '--tilt': `${p.tilt}deg` } as CSSProperties}><b>{p.text}</b>{p.sub && <small>{p.sub}</small>}</span>)}</div>
    <div aria-live="polite">{banner && !result && !paused && <div key={banner.id} className="gv-banner" data-tone={banner.tone} data-big={banner.big}><strong>{banner.title}</strong>{banner.line && <span>{banner.line}</span>}</div>}</div>
    {count > 0 && !paused && <div key={`c${count}`} className="gv-banner gv-count" data-tone="gold" aria-hidden="true"><strong>{count}</strong></div>}
    {paused && !result && tuning && <div className="gv-veil"><section className="gv-card gv-tuning" role="dialog" aria-modal="true" aria-label="Ajustes">
      <h2>AJUSTES</h2><GrooveSettings preferences={preferences} onChange={onPreferences} />
      <button autoFocus type="button" className="gv-main" onClick={() => setTuning(false)}>LISTO</button>
    </section></div>}
    {paused && !result && !tuning && <div className="gv-veil"><section className="gv-card" role="dialog" aria-modal="true" aria-label="Pausa">
      <h2>EN PAUSA</h2><p>Tema {hud.tema + 1} · {TEMAS[hud.tema].name}</p>{notice && <p>{notice}</p>}
      <button autoFocus type="button" className="gv-main" onClick={resume}>SEGUIR</button>
      <div><button type="button" aria-pressed={!muted} onClick={toggle}>SONIDO {muted ? 'OFF' : 'ON'}</button><button type="button" onClick={() => setTuning(true)}>AJUSTES</button><button type="button" onClick={restart}>REINICIAR</button><button type="button" onClick={onBack}>SALIR AL MENÚ</button></div>
    </section></div>}
    {result && <div className="gv-veil"><section className="gv-card gv-over" role="dialog" aria-modal="true" aria-label="Fin de la sesión" data-medal={medal ?? 'none'}>
      <img src="/arcade/groove-ninja-approved-mobile.webp" alt="" width="1086" height="1448" />
      <h2>{hud.phase === 'win' ? 'SESIÓN CERRADA' : 'PISTA VACÍA'}</h2><strong className="gv-total">{number(g.score)}</strong>
      <p>{medal && <b>VINILO DE {medal.toUpperCase()} · </b>}{result.after.best > result.before.best ? '¡Récord nuevo!' : `Récord: ${number(result.after.best)}`}</p>
      <dl><div><dt>Tema</dt><dd>{hud.tema + 1}/{TEMAS.length}</dd></div><div><dt>Acierto</dt><dd>{accuracy}%</dd></div><div><dt>Perfectos</dt><dd>{g.stats.perfects}</dd></div><div><dt>Mejor combo</dt><dd>{g.best}</dd></div></dl>
      {missing && <p className="gv-next">Te faltan {number(MEDALS[missing] - g.score)} para el vinilo de {missing}.</p>}
      <button autoFocus type="button" className="gv-main" onClick={restart}>OTRA SESIÓN</button><button type="button" onClick={onBack}>SALIR AL MENÚ</button>
    </section></div>}
  </div>
}
