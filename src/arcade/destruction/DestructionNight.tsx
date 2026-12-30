import { useBackStep } from '../backStep'
import { inRanking } from '../menuSurface'
import { ScoreRank } from '../ranking/Ranking'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { readGroovePreferences } from '../groovePreferences'
import { createNocheAudio, type NocheAudio } from './audio'
import { advance, choose, createNight, DROP_FULL, fire, MAX_LIVES, multiplier, readProgress, recordNight, recordRoom, saveProgress, TICK, useDrop as dropTheBass, type Fx, type Night, type Progress } from './engine'
import { BOSSES, ENEMIES, ROOMS, TWISTS, WEAPONS, WEAPON_IDS, type WeaponId } from './rooms'
import { createStage, type Stage } from './stage3d'
import './noche.css'

/**
 * DESTRUCCIÓN · LA NOCHE: eight rooms in first person until DJ BUCLE stops the loop.
 * Local practice only: the record stays in this browser and gives no DANZPOINTS.
 */
export const MEDAL_NAMES = ['SIN MEDALLA', 'BRONCE', 'PLATA', 'ORO'] as const
export const MUTE_KEY = 'danz-destruccion-mute-v1'
const stored = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const store = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* Optional preference. */ } }

type Hud = {
  phase: Night['phase']; score: number; lives: number; times: number; combo: number; room: number; wave: number; waves: number; weapon: WeaponId; owned: WeaponId[]
  drop: number; dropping: boolean; jam: boolean; boss: { name: string; share: number } | null; tip: WeaponId | null
}
/** The weapon that suits whoever is closest: its button winks. */
function tipFor(g: Night): WeaponId | null {
  const near = g.targets.filter(t => t.down <= 0 && ENEMIES[t.kind].weak && t.kind !== 'vinilo').sort((a, b) => a.d - b.d)[0], weak = near && ENEMIES[near.kind].weak
  return weak && g.owned.includes(weak) && weak !== g.weapon ? weak : null
}
const hudOf = (g: Night): Hud => ({
  phase: g.phase, score: g.score, lives: g.lives, times: multiplier(g), combo: g.combo, room: g.room, wave: g.wave, waves: ROOMS[g.room].waves.length + (ROOMS[g.room].boss ? 1 : 0), weapon: g.weapon, owned: g.owned,
  drop: Math.floor(g.drop), dropping: g.dropT > 0, jam: g.jam > 0, boss: g.boss && g.boss.phase !== 'dead' ? { name: BOSSES[g.boss.id].name, share: Math.ceil(g.boss.hp / g.boss.maxHp * 100) / 100 } : null, tip: tipFor(g),
})
type Pop = { id: number; x: number; y: number; text: string; tone: string; big: boolean }
type Banner = { id: number; title: string; line?: string; tone: 'big' | 'bad' | 'info'; weapon?: WeaponId; medal?: number }

export default function DestructionNight({ startRoom, onExit, onRetro }: { startRoom: number; onExit: () => void; onRetro: () => void }) {
  const host = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), bottom = useRef<HTMLDivElement>(null)
  const game = useRef<Night>(null!); if (!game.current) game.current = createNight(Date.now() % 2147483646 + 1, startRoom)
  const stage = useRef<Stage | null>(null), audio = useRef<NocheAudio | null>(null), finger = useRef<{ id: number; x: number; y: number; down: boolean; since: number } | null>(null)
  const rings = useRef<Partial<Record<WeaponId, HTMLElement | null>>>({})
  const [hud, setHud] = useState(() => hudOf(game.current)), [paused, setPaused] = useState(false), [failed, setFailed] = useState(false)
  const [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<Banner | null>(null), [flash, setFlash] = useState(''), [cracks, setCracks] = useState<{ id: number; x: number; y: number; turn: number } | null>(null)
  const [muted, setMuted] = useState(() => stored(MUTE_KEY) === 'on'), [result, setResult] = useState<{ before: Progress; after: Progress } | null>(null), [hint, setHint] = useState(() => !readProgress().learned)
  const live = useRef({ paused, muted }); live.current = { paused, muted }
  const ids = useRef(1), reduced = useRef(false), timers = useRef(new Set<number>()), freeze = useRef(0)

  /** The record is written whenever the night stops, not only when it ends: leaving halfway must not lose it. */
  const bestBefore = useRef(readProgress().best), bank = useCallback(() => { const g = game.current; if (g.score && g.startRoom === 0) saveProgress(recordNight(readProgress(), g)) }, [])
  const later = (run: () => void, ms: number) => { const t = window.setTimeout(() => { timers.current.delete(t); run() }, ms); timers.current.add(t) }
  const say = useCallback((b: Omit<Banner, 'id'>, ms = 1500) => { const id = ids.current++; setBanner({ ...b, id }); later(() => setBanner(v => v?.id === id ? null : v), ms) }, [])
  const pop = (x: number, y: number, text: string, tone: string, big = false) => {
    const p = stage.current?.project(x, y), box = host.current; if (!p || !box) return
    const id = ids.current++; setPops(list => [...list.slice(-7), { id, x: Math.max(46, Math.min(box.clientWidth - 46, p.x)), y: Math.max(96, p.y), text, tone, big }]); later(() => setPops(list => list.filter(q => q.id !== id)), 800)
  }
  const buzz = (pattern: number | number[]) => { try { if (!reduced.current) navigator.vibrate?.(pattern) } catch { /* Not every browser allows it. */ } }
  const stop = (ms: number) => { if (!reduced.current) freeze.current = Math.max(freeze.current, ms) }

  const react = (fx: Fx, g: Night) => {
    const s = audio.current; stage.current?.effect(fx, g)
    if (fx.type === 'room') say({ title: ROOMS[g.room].name, line: g.twists[g.room] ? TWISTS[g.twists[g.room]!] : `${ROOMS[g.room].hour} · ${ROOMS[g.room].line}`, tone: 'big' }, 1900)
    else if (fx.type === 'wave') { if (fx.wave > 0) say({ title: fx.last ? '¡ÚLTIMA OLEADA!' : `OLEADA ${fx.wave + 1}`, line: g.room === 0 && fx.wave === 1 && !g.props.some(p => p.kind === 'trampa' && p.hp <= 0) ? 'EL CARTEL QUE PARPADEA TAMBIÉN CAE' : undefined, tone: 'info' }, g.room ? 1000 : 1800) }
    else if (fx.type === 'shot') s?.shot(fx.weapon)
    else if (fx.type === 'break') {
      s?.crack(fx.target.radius, g.combo); if (fx.points) pop(fx.target.x, fx.target.y, fx.weak && fx.target.kind !== 'vinilo' ? `¡CLAVADO! +${fx.points}` : `+${fx.points}`, fx.target.kind === 'dorado' ? '#ffe45c' : fx.weak && fx.target.kind !== 'vinilo' ? '#c9ff3d' : '#fff3d6', fx.weak && fx.target.kind !== 'vinilo' || fx.target.kind === 'dorado')
      if (fx.target.radius > 1.4) { stop(55); buzz(35) } else buzz(8)
    }
    else if (fx.type === 'multi') { stop(45); pop(fx.x, fx.y + .08, `×${fx.count} DE GOLPE`, '#ff8a2b', true) }
    else if (fx.type === 'hit') s?.hit()
    else if (fx.type === 'clank') { s?.clank(); pop(fx.target.x, fx.target.y, 'BLINDAJE', '#c4d2de') }
    else if (fx.type === 'prop') { if (fx.points) { s?.prop(); buzz(25); pop(fx.prop.fx * (stage.current?.view.half ?? 10) / fx.prop.d, (fx.prop.y - 4.5) / fx.prop.d, `DESTROZO +${fx.points}`, '#38e0d0') } else s?.hit() }
    else if (fx.type === 'trap') { s?.drop(); buzz([30, 20, 120]); stop(110); say({ title: ROOMS[g.room].trap, tone: 'big' }, 1200) }
    else if (fx.type === 'event') { s?.warn(); say({ title: ROOMS[g.room].event.title, line: ROOMS[g.room].event.line, tone: 'info' }, 1700) }
    else if (fx.type === 'jam') { s?.jam(); buzz([60, 30, 60]); say({ title: '¡ACOPLE!', line: 'A LOS ALTAVOCES ROJOS, NI TOCARLOS', tone: 'bad' }, 1100) }
    else if (fx.type === 'hurt') { s?.hurt(); buzz([80, 40, 100]); setFlash('bad'); later(() => setFlash(''), 280); const p = stage.current?.project(fx.target.x, fx.target.y); if (p) { const id = ids.current++; setCracks({ id, x: p.x, y: p.y, turn: id * 77 % 360 }); later(() => setCracks(c => c?.id === id ? null : c), 1500) } }
    else if (fx.type === 'life') { s?.good(); pop(fx.target.x, fx.target.y, '+1 VIDA', '#9dff6a', true) }
    else if (fx.type === 'revive') pop(fx.target.x, fx.target.y, 'SU GEMELO LO DESPIERTA', '#c79bff')
    else if (fx.type === 'warn') { s?.warn(); say({ title: '¡CÁLLALO!', line: 'DISPARA AL ANILLO ROJO', tone: 'bad' }, 1100) }
    else if (fx.type === 'counter') { s?.counter(); stop(70); pop(fx.target.x, fx.target.y, `¡CORTADO!${fx.points ? ` +${fx.points}` : ''}`, '#38e0ff', true) }
    else if (fx.type === 'full') { s?.good(); say({ title: 'DROP LISTO', line: 'SUÉLTALO CUANDO MÁS DUELA', tone: 'info' }, 1200) }
    else if (fx.type === 'drop') { s?.drop(); buzz([40, 20, 160]); stop(90); setFlash('drop'); later(() => setFlash(''), 420); say({ title: '¡DROP!', line: 'PUNTOS DOBLES', tone: 'big' }, 900) }
    else if (fx.type === 'boss' && g.boss) { s?.warn(); say({ title: BOSSES[g.boss.id].name, line: BOSSES[g.boss.id].line, tone: 'bad' }, 2100) }
    else if (fx.type === 'stage') { s?.prop(); stop(110); say({ title: g.boss && g.boss.stage === BOSSES[g.boss.id].stages.length - 1 ? '¡A LA BOCA!' : '¡A LOS OJOS!', tone: 'info' }, 1200) }
    else if (fx.type === 'bossdead') { s?.drop(); stop(260); buzz([60, 40, 60, 40, 200]); say({ title: '¡DESTROZADO!', line: `+${fx.points}`, tone: 'big' }, 2300) }
    else if (fx.type === 'clear') {
      s?.good(); setHint(false); const next = recordRoom(readProgress(), g); saveProgress(next)
      if (g.phase === 'clear') say(fx.prize ? { title: WEAPONS[fx.prize].name.toUpperCase(), line: WEAPONS[fx.prize].short.toUpperCase(), tone: 'info', weapon: fx.prize, medal: fx.medal } : { title: 'SALA DESTROZADA', line: `+${fx.bonus}`, tone: 'info', medal: fx.medal }, 3800)
    }
    else if (fx.type === 'over' || fx.type === 'win') { if (fx.type === 'over') s?.over(); else s?.drop(); const now = readProgress(), before = { ...now, best: bestBefore.current }, after = recordNight(now, g); saveProgress(after); later(() => setResult({ before, after }), fx.type === 'win' ? 900 : 700) }
  }
  const reactRef = useRef(react); reactRef.current = react

  // One loop for everything: fixed 20 ms rules, then one picture per frame.
  useEffect(() => {
    if (!host.current) return
    reduced.current = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    const view = createStage(host.current, { reduced: reduced.current, lite: readGroovePreferences().effects === 'lite', onLost: () => setFailed(true) })
    if (!view) { setFailed(true); return }
    stage.current = view; audio.current = createNocheAudio(); audio.current.mute(live.current.muted); audio.current.play()
    const fit = () => { const box = host.current!.getBoundingClientRect(); view.resize(box.width, box.height, { top: top.current!.getBoundingClientRect().bottom - box.top, bottom: box.bottom - bottom.current!.getBoundingClientRect().top }) }
    fit(); const observer = new ResizeObserver(fit); observer.observe(host.current); observer.observe(top.current!); observer.observe(bottom.current!)
    let frame = 0, last = performance.now(), acc = 0, shown = '', time = 0
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(.1, Math.max(0, (now - last) / 1000)), g = game.current, go = !live.current.paused && !document.hidden; last = now
      let step = 0
      if (go) {
        if (freeze.current > 0) freeze.current -= dt * 1000
        else { step = dt * (g.boss?.phase === 'dead' && g.boss.t < 700 ? .35 : 1); acc += step * 1000 }
        while (acc >= TICK) {
          acc -= TICK; const f = finger.current
          if (f && (f.down || now - f.since < 260)) { const a = view.aim(f.x, f.y); view.point(a.x, a.y); if (fire(g, a.x, a.y, view.view) && !f.down) finger.current = null }
          advance(g, view.view); if (g.fx.length) for (const fx of g.fx.splice(0)) reactRef.current(fx, g)
        }
      }
      time += step
      audio.current?.state({ level: g.phase === 'play' ? Math.min(3, g.wave + 1 + (g.combo > 20 ? 1 : 0)) : 0, boss: Boolean(g.boss), drop: g.dropT > 0 || g.phase === 'clear' || g.phase === 'win', dull: !go || g.phase === 'over' || g.jam > 0 })
      view.render(g, time, step)
      for (const id of g.owned) { const el = rings.current[id]; if (el) el.style.transform = `scaleY(${Math.max(0, Math.min(1, (g.ready[id] - g.time) / WEAPONS[id].cooldown)).toFixed(3)})` }
      const next = hudOf(g), key = JSON.stringify(next); if (key !== shown) { shown = key; setHud({ ...next, owned: [...next.owned] }) }
    }
    frame = requestAnimationFrame(tick)
    if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __noche?: unknown }).__noche = { get game() { return game.current }, view, advance, fire, choose, freeze }
    const pending = timers.current
    return () => { bank(); cancelAnimationFrame(frame); observer.disconnect(); view.dispose(); stage.current = null; audio.current?.dispose(); audio.current = null; pending.forEach(clearTimeout); pending.clear() }
  }, [])

  const pause = useCallback(() => { finger.current = null; bank(); if (game.current.phase !== 'over' && game.current.phase !== 'win') setPaused(true) }, [bank])
  useBackStep(true, () => { if (paused || ['over', 'win'].includes(game.current.phase)) onExit(); else pause() })
  const resume = () => { requestArcadeFullscreen(); audio.current?.unlock(); audio.current?.play(); setPaused(false) }
  useEffect(() => { if (paused) audio.current?.stop() }, [paused])
  useEffect(() => {
    const hide = () => { if (document.hidden) pause() }, turn = window.matchMedia('(orientation: landscape)')
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', pause); turn.addEventListener('change', pause)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', pause); turn.removeEventListener('change', pause) }
  }, [pause])
  const equip = (id: WeaponId) => { if (!live.current.paused) { choose(game.current, id); audio.current?.unlock() } }
  const drop = () => { if (!live.current.paused) dropTheBass(game.current) }
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (inRanking(e)) return
      const n = Number(e.key)
      if (n >= 1 && n <= 8) equip(WEAPON_IDS[n - 1])
      else if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat || result) return; if (live.current.paused) resume(); else pause() }
      else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); drop() }
    }
    window.addEventListener('keydown', down, true); return () => window.removeEventListener('keydown', down, true)
  }, [result])

  const local = (e: PointerEvent) => { const box = host.current!.getBoundingClientRect(); return { x: e.clientX - box.left, y: e.clientY - box.top } }
  const press = (e: PointerEvent) => { if (paused || result || (e.target as HTMLElement).closest('button')) return; audio.current?.unlock(); if (finger.current?.down) return; finger.current = { id: e.pointerId, ...local(e), down: true, since: performance.now() }; setHint(false) }
  const drag = (e: PointerEvent) => { const f = finger.current; if (f?.id === e.pointerId && f.down) Object.assign(f, local(e)); else if (e.pointerType === 'mouse' && stage.current && !paused) { const p = local(e), a = stage.current.aim(p.x, p.y); stage.current.point(a.x, a.y) } }
  const lift = (e: PointerEvent) => { const f = finger.current; if (f?.id === e.pointerId) f.down = false }
  const restart = (from = startRoom) => { bank(); bestBefore.current = readProgress().best; game.current = createNight(Date.now() % 2147483646 + 1, from); finger.current = null; setResult(null); setBanner(null); setPops([]); setCracks(null); resume() }
  const toggleMute = () => { const next = !muted; setMuted(next); audio.current?.mute(next); store(MUTE_KEY, next ? 'on' : 'off') }

  if (failed) return <div className="noche noche-failed" role="alertdialog" aria-label="LA NOCHE no disponible"><h2>ESTE NAVEGADOR NO PUEDE CON EL 3D</h2><p>LA NOCHE necesita WebGL. El modo Arcade retro sí funciona aquí.</p><button className="noche-main" onClick={onRetro}>JUGAR ARCADE RETRO</button><button onClick={onExit}>VOLVER</button></div>
  const g = game.current, over = result && (hud.phase === 'over' || hud.phase === 'win'), won = hud.phase === 'win', ready = hud.drop >= DROP_FULL && hud.phase === 'play'
  const favourite = (Object.entries(g.stats.byWeapon) as [WeaponId, number][]).sort((a, b) => b[1] - a[1])[0]
  return <section className="noche" aria-label="Destrucción, La Noche" data-phase={hud.phase} data-paused={paused} data-room={hud.room + 1} data-wave={hud.wave + 1} data-lives={hud.lives} data-score={hud.score} data-weapon={hud.weapon} data-flash={flash} data-hot={hud.dropping} onPointerDown={press} onPointerMove={drag} onPointerUp={lift} onPointerCancel={lift}>
    <div ref={host} className="noche-stage" role="img" aria-label={`Sala ${hud.room + 1}, ${ROOMS[hud.room].name}. Toca donde quieras disparar`} />
    {cracks && <svg key={cracks.id} className="noche-cracks" style={{ left: cracks.x, top: cracks.y, rotate: `${cracks.turn}deg` }} viewBox="-100 -100 200 200" aria-hidden="true"><path d="M0 0-22-34-14-62-38-98M0 0 34-20 58-14 98-40M0 0 30 30 26 60 52 98M0 0-34 22-62 18-98 44M0 0-6 40-18 66-10 98M-22-34-58-40M34-20 40-56M30 30 66 36M-34 22-44 56" /></svg>}
    <div ref={top} className="noche-top">
      <div className="noche-line">
        <button type="button" className="noche-pause" aria-label="Pausar" onClick={pause}><i /><i /></button>
        <div className="noche-score"><small><time>{ROOMS[hud.room].hour} · </time>{ROOMS[hud.room].name}</small><strong data-testid="noche-score">{hud.score.toLocaleString('es-ES')}</strong></div>
        <span className="noche-times" data-hot={hud.times > 1} aria-label={`Multiplicador por ${hud.times}`}>×{hud.times}</span>
        <span className="noche-lives" role="img" aria-label={`${hud.lives} de ${MAX_LIVES} vidas`}>{Array.from({ length: MAX_LIVES }, (_, i) => <i key={i} data-on={i < hud.lives} />)}</span>
      </div>
      {hud.boss ? <div className="noche-boss" role="progressbar" aria-label={hud.boss.name} aria-valuenow={Math.round(hud.boss.share * 100)}><i style={{ transform: `scaleX(${hud.boss.share})` }} /><b>{hud.boss.name}</b></div>
        : <div className="noche-waves" aria-label={`Oleada ${hud.wave + 1} de ${hud.waves}`}>{Array.from({ length: hud.waves }, (_, i) => <i key={i} data-state={i < hud.wave ? 'done' : i === hud.wave ? 'now' : ''} />)}</div>}
    </div>
    <div ref={bottom} className="noche-bottom">
      <button type="button" className="noche-drop" data-ready={ready} disabled={!ready} aria-label={ready ? 'Soltar el DROP' : `DROP al ${hud.drop} %`} style={{ '--p': hud.dropping ? 1 : hud.drop / DROP_FULL } as CSSProperties} onPointerDown={e => { e.preventDefault(); drop() }} onClick={e => { if (e.detail === 0) drop() }}><b>DROP</b></button>
      <div className="noche-dock" role="group" aria-label="Armas" data-n={hud.owned.length} style={{ '--n': hud.owned.length } as CSSProperties}>{hud.owned.map(id => <button key={id} type="button" aria-pressed={hud.weapon === id} aria-label={WEAPONS[id].name} data-tip={hud.tip === id} style={{ '--c': WEAPONS[id].color } as CSSProperties} onPointerDown={e => { e.preventDefault(); equip(id) }} onClick={e => { if (e.detail === 0) equip(id) }}>
          <img src={`/arcade/groove/weapons/${id}.webp`} alt="" width="48" height="36" draggable={false} /><s ref={el => { rings.current[id] = el }} /></button>)}</div>
    </div>
    {hint && !paused && hud.phase === 'play' && <p className="noche-hint">TOCA PARA DISPARAR<br />MANTÉN PULSADO PARA NO PARAR</p>}
    <div className="noche-pops" aria-hidden="true">{pops.map(p => <span key={p.id} data-big={p.big} style={{ left: p.x, top: p.y, color: p.tone }}>{p.text}</span>)}</div>
    <div aria-live="polite">{banner && !over && !paused && <div key={banner.id} className="noche-banner" data-play={hud.phase === 'play'} data-tone={banner.tone} data-prize={Boolean(banner.weapon)}>
      {banner.medal !== undefined && <em data-medal={banner.medal}>{banner.medal ? `SALA DE ${MEDAL_NAMES[banner.medal]}` : 'SALA SUPERADA'}</em>}
      {banner.weapon && <><small>ARMA NUEVA</small><img src={`/arcade/groove/weapons/${banner.weapon}.webp`} alt="" /></>}
      <strong>{banner.title}</strong>{banner.line && <span>{banner.line}</span>}</div>}</div>
    {paused && !over && <div className="noche-veil"><div className="noche-card" role="dialog" aria-modal="true" aria-label="Pausa">
      <h2>EN PAUSA</h2><p>Sala {hud.room + 1} de {ROOMS.length} · {ROOMS[hud.room].name}</p>
      <button autoFocus type="button" className="noche-main" onClick={resume}>SEGUIR</button>
      <button type="button" aria-pressed={!muted} onClick={toggleMute}>SONIDO {muted ? 'OFF' : 'ON'}</button>
      <div className="noche-pair"><button type="button" onClick={() => restart()}>REINICIAR</button><button type="button" onClick={onExit}>SALIR AL MENÚ</button></div>
    </div></div>}
    {over && <div className="noche-veil"><div className="noche-card" role="dialog" aria-modal="true" aria-label="Fin de la noche">
      <h2>{won ? 'SE ACABÓ EL BUCLE' : 'TE HAN ECHADO'}</h2><strong className="noche-total">{g.score.toLocaleString('es-ES')}</strong>
      <p>{g.startRoom ? 'El récord solo cuenta desde la sala 1' : result.after.best > result.before.best ? '¡RÉCORD NUEVO!' : `Récord: ${result.after.best.toLocaleString('es-ES')}`}</p>
      <ol className="noche-medals" aria-label="Medallas por sala">{ROOMS.map((r, i) => <li key={r.name} data-medal={g.medals[i]} aria-label={`${r.name}: ${MEDAL_NAMES[g.medals[i]]}`}>{i + 1}</li>)}</ol>
      <dl><div><dt>Rotos</dt><dd>{g.stats.broken}</dd></div><div><dt>Racha</dt><dd>{g.stats.bestCombo}</dd></div><div><dt>Puntería</dt><dd>{g.stats.shots ? Math.round(g.stats.hits / g.stats.shots * 100) : 0}%</dd></div></dl>
      {!g.startRoom && <ScoreRank board="destruccion" score={g.score}/>}
      {favourite && <p>Tu arma: {WEAPONS[favourite[0]].name}</p>}
      <button autoFocus type="button" className="noche-main" onClick={() => restart(won ? 0 : g.room)}>{won ? 'OTRA NOCHE' : g.room ? `REINTENTAR LA SALA ${g.room + 1}` : 'OTRA VEZ'}</button>
      <div className="noche-pair">{!won && g.room > 0 && <button type="button" onClick={() => restart(0)}>DESDE LA PUERTA</button>}<button type="button" onClick={onExit}>SALIR AL MENÚ</button></div>
    </div></div>}
  </section>
}
