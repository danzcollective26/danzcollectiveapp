import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import ArcadeLobby from '../ArcadeLobby'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { pulse } from '../../feel/haptics'
import { createAudio, type BafleAudio } from './audio'
import { HEROES, NO_INPUT, STEP, TUNING, WEAPONS, carryOn, createGame, medal, step, takeFx, type Fx, type Game, type HeroId, type Input } from './engine'
import type { Gift } from './level'
import { createStage, type LookId, type Stage } from './stage3d'
import './bafle.css'

/**
 * OPERACIÓN BAFLE · provisional name. Run and gun of the crew against the neighbours' committee: first
 * mission, playable. Local practice: the record stays in this browser and gives no DANZPOINTS.
 * It can be mounted anywhere (the library or an arcade machine): it takes the whole screen and calls `onBack`.
 */
const SAVE = 'danz-bafle-v2', ART = '/arcade/bafle/calle-provisional-v3.webp'
type Save = { best: number; medal: string; hero: HeroId; look: LookId; music: boolean }
const FRESH: Save = { best: 0, medal: '', hero: 'costalero', look: 'cartel', music: true }
const load = (): Save => { try { return { ...FRESH, ...JSON.parse(localStorage.getItem(SAVE) ?? '{}') as Partial<Save> } } catch { return FRESH } }
const LOOKS: readonly { id: LookId; name: string; note: string }[] = [
  { id: 'cartel', name: 'CARTEL', note: 'Serigrafía a tres tintas' }, { id: 'grabado', name: 'GRABADO', note: 'Plumilla sobre papel viejo' }, { id: 'musica', name: 'COLOR AL OÍDO', note: 'Todo gris menos lo que suena' },
  { id: 'pixel', name: 'PÍXEL', note: 'Como una recreativa' }, { id: '3d', name: '3D', note: 'Sin tratamiento' },
]
const lookOf = (id: LookId) => LOOKS.find(l => l.id === id) ?? LOOKS[0]
const GIFT: Record<Gift, string> = { plato: 'PLATOS', casete: 'CASETES', graves: 'GRAVES', laser: 'LÁSER', corazon: '+1 VIDA', bolas: '+6 BOLAS' }
const num = (n: number) => n.toLocaleString('es-ES')
type Hud = { score: number; hearts: number; weapon: string; ammo: number; balls: number; van: number; boss: number; phase: Game['phase']; count: number; inVan: boolean; nearVan: boolean; rescued: number }
const hudOf = (g: Game): Hud => ({ score: g.score, hearts: g.hero.hearts, weapon: g.hero.inVan ? 'BAJO' : WEAPONS[g.hero.weapon].name, ammo: g.hero.inVan ? Infinity : g.hero.ammo, balls: g.hero.balls, van: g.van.hp, boss: g.boss ? Math.ceil(g.boss.hp / g.boss.max * 50) / 50 : -1, phase: g.phase, count: g.phase === 'dead' ? Math.max(0, 10 - Math.floor(g.since)) : 0, inVan: g.hero.inVan, nearVan: !g.van.gone && !g.hero.inVan && Math.abs(g.van.x - g.hero.x) < 4, rescued: g.rescued })
type Pop = { id: number; x: number; y: number; text: string; kind: 'points' | 'say' | 'boom' }
const KEYS: Record<string, 'left' | 'right' | 'up' | 'down' | 'jump' | 'fire' | 'ball'> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', ' ': 'jump', k: 'jump', z: 'jump', j: 'fire', x: 'fire', l: 'ball', c: 'ball' }

/** `cabinet`: played on an arcade machine, so it always starts in pixel and leaves the saved look alone. */
export default function BafleGame({ onBack, cabinet = false }: { onBack: () => void; cabinet?: boolean }) {
  const [save, setSave] = useState(() => cabinet ? { ...load(), look: 'pixel' as LookId } : load()), [playing, setPlaying] = useState(false), [run, setRun] = useState(0), [paused, setPaused] = useState(false), [failed, setFailed] = useState(false)
  const [hud, setHud] = useState<Hud | null>(null), [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<{ id: number; title: string; line?: string; tone?: string } | null>(null), [record, setRecord] = useState(false)
  const root = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), stick = useRef<HTMLDivElement>(null), game = useRef<Game | null>(null), stage = useRef<Stage | null>(null), audio = useRef<BafleAudio | null>(null)
  const held = useRef({ left: false, right: false, up: false, down: false, jump: false, fire: false, ball: false }), pad = useRef({ x: 0, up: false, down: false }), tap = useRef({ jump: false, ball: false })
  const live = useRef({ paused, save }); live.current = { paused, save }
  const ids = useRef(1), timers = useRef(new Set<number>()), [knob, setKnob] = useState({ x: 0, y: 0 })
  const keep = (change: Partial<Save>) => setSave(s => { const next = { ...s, ...change }; try { localStorage.setItem(SAVE, JSON.stringify(cabinet ? { ...next, look: load().look } : next)) } catch { /* Optional. */ } return next })
  const later = (f: () => void, ms: number) => { const t = window.setTimeout(() => { timers.current.delete(t); f() }, ms); timers.current.add(t) }
  const release = () => { held.current = { left: false, right: false, up: false, down: false, jump: false, fire: false, ball: false }; pad.current = { x: 0, up: false, down: false }; tap.current = { jump: false, ball: false }; setKnob({ x: 0, y: 0 }) }
  const pause = useCallback((on: boolean) => { setPaused(on); audio.current?.hush(on); if (on) release() }, [])
  const say = (title: string, line?: string, tone = '', ms = 1700) => { const id = ids.current++; setBanner({ id, title, line, tone }); later(() => setBanner(b => b?.id === id ? null : b), ms) }
  const pop = (x: number, y: number, text: string, kind: Pop['kind'], ms: number) => { const p = stage.current?.project(x, y); if (!p) return; const id = ids.current++; setPops(l => [...l.slice(-7), { id, ...p, text, kind }]); later(() => setPops(l => l.filter(q => q.id !== id)), ms) }

  const react = (fx: Fx, g: Game) => {
    stage.current?.effect(fx); audio.current?.effect(fx)
    if (fx.type === 'dance') { pop(fx.x, fx.y + .8, `+${fx.points}`, 'points', 700); pulse('tap') }
    else if (fx.type === 'say') pop(fx.x, fx.y + .3, fx.line, 'say', 1500)
    else if (fx.type === 'boom' && fx.size > 1.2) pop(fx.x, fx.y + .6, ['¡BUM!', '¡DROP!', '¡TUMBA!'][ids.current % 3], 'boom', 520)
    else if (fx.type === 'rescue') { pop(fx.x, fx.y + .5, fx.line, 'say', 2600); say(fx.away ? 'LUISMI NO ESTÁ' : `${{ roncero: 'RONCERO', leonidas: 'LEÓN', bauldozer: 'BAU', alpixel: 'ALPI', luismisil: 'LUISMI', jokannon: 'JOKA' }[fx.who]}, LIBRE`, fx.away ? 'Pero ha mandado una postal' : '+1.000', 'good', 1800); pulse('confirm') }
    else if (fx.type === 'pickup') pop(fx.x, fx.y + 1.2, GIFT[fx.gift], 'points', 1000)
    else if (fx.type === 'hurt' || fx.type === 'vanhurt') pulse('confirm')
    else if (fx.type === 'vanin') say('LA FURGO', 'Sube el cañón apuntando arriba', 'good')
    else if (fx.type === 'vanlost') say('SE ACABÓ LA FURGO', 'A pie, como siempre', 'bad')
    else if (fx.type === 'warning' && !g.boss) say('¡JUNTA DE VECINOS!', 'De aquí no pasa nadie', 'bad')
    else if (fx.type === 'bossin') say('LA BARREDORA', 'Limpieza municipal, siete en punto', 'bad', 2300)
    else if (fx.type === 'go') say('¡TIRA!', undefined, 'good', 1100)
    else if (fx.type === 'checkpoint') pop(fx.x, fx.y + .4, 'PUNTO GUARDADO', 'points', 1300)
    else if (fx.type === 'win') { const s = live.current.save, better = g.score > s.best; setRecord(better); if (better) keep({ best: g.score, medal: medal(g) }) }
  }
  const reactRef = useRef(react); reactRef.current = react

  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; const pending = timers.current; return () => { mounted.current = false; pending.forEach(clearTimeout); pending.clear(); audio.current?.dispose(); audio.current = null } }, [])
  useEffect(() => { audio.current?.setMusic(save.music) }, [save.music])
  useEffect(() => { stage.current?.setLook(save.look) }, [save.look])

  useEffect(() => {
    const g = game.current, box = host.current
    if (!playing || !g || !box) return
    const view = createStage(box, { game: g, hero: live.current.save.hero, look: live.current.save.look, reduced: Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches), onLost: () => { pause(true); setRun(r => r + 1) } })
    if (!view) { setFailed(true); setPlaying(false); return }
    stage.current = view
    const fit = () => { const r = box.getBoundingClientRect(); view.resize(r.width, r.height); g.view = view.view }
    fit(); const watch = new ResizeObserver(fit); watch.observe(box)
    let frame = 0, last = performance.now(), acc = 0, shown = '', still = 0
    const advance = (): void => {
      const k = held.current, p = pad.current, input: Input = { ...NO_INPUT, x: (k.right ? 1 : 0) - (k.left ? 1 : 0) || p.x, up: k.up || p.up, down: k.down || p.down, jump: k.jump, jumpPressed: tap.current.jump, fire: k.fire, ball: tap.current.ball }
      tap.current = { jump: false, ball: false }; step(g, input); for (const fx of takeFx(g)) reactRef.current(fx, g)
    }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick); const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now
      if (live.current.paused) { still += dt; if (still < .5) view.render(g, 0); return }
      still = 0; acc += dt; while (acc >= STEP) { acc -= STEP; advance() }
      view.render(g, dt); audio.current?.state(g)
      const next = hudOf(g), key = JSON.stringify(next); if (key !== shown) { shown = key; setHud(next) }
    }
    if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __bafle?: unknown }).__bafle = { g, view, step: (input: Partial<Input>, n = 1) => { for (let i = 0; i < n; i++) { step(g, { ...NO_INPUT, ...input, jumpPressed: Boolean(input.jumpPressed) && i === 0, ball: Boolean(input.ball) && i === 0 }); for (const fx of takeFx(g)) reactRef.current(fx, g) } setHud(hudOf(g)) }, freeze: () => cancelAnimationFrame(frame) }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); watch.disconnect(); view.dispose(); stage.current = null }
  }, [playing, run, pause])

  useEffect(() => {
    if (!playing) return
    const stop = () => { if (game.current?.phase === 'play') pause(true); else release() }, hide = () => { if (document.hidden) stop() }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(); if (k === 'escape' || k === 'p') { e.preventDefault(); e.stopPropagation(); pause(!live.current.paused); return }
      const a = KEYS[k]; if (!a || live.current.paused || game.current?.phase !== 'play') return
      e.preventDefault(); if (!e.repeat) { if (a === 'jump') tap.current.jump = true; if (a === 'ball') tap.current.ball = true } held.current[a] = true
    }
    const up = (e: KeyboardEvent) => { const a = KEYS[e.key.toLowerCase()]; if (a) held.current[a] = false }
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', stop); window.addEventListener('orientationchange', stop); window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    const before = document.body.style.overflow; document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', stop); window.removeEventListener('orientationchange', stop); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); document.body.style.overflow = before }
  }, [playing, pause])

  const start = async () => {
    requestArcadeFullscreen(); if (!audio.current) audio.current = createAudio(save.music)
    audio.current.start()
    // The street's signs are painted once: wait for their lettering, but never for long.
    await Promise.race([document.fonts?.load("40px 'Clash Anton'").catch(() => []), new Promise(r => window.setTimeout(r, 900))])
    if (!mounted.current) return
    game.current = createGame(Date.now() % 1e9); release(); setHud(null); setPops([]); setRecord(false); setPaused(false); setFailed(false)
    setRun(r => r + 1); setPlaying(true); say('MISIÓN 1', 'La calle del club', '', 2200)
  }
  const leave = () => { setPlaying(false); pause(false); audio.current?.hush(true) }
  const hold = (e: PointerEvent) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* Synthetic pointer. */ } }
  const steer = (e: PointerEvent) => {
    const r = stick.current?.getBoundingClientRect(); if (!r || paused) return
    const dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2), far = Math.hypot(dx, dy), a = Math.atan2(-dy, Math.abs(dx)) * 180 / Math.PI
    // Eight directions with generous sideways slices: running must never aim by accident.
    pad.current = far < .22 ? { x: 0, up: false, down: false } : { x: Math.abs(a) > 66 ? 0 : Math.sign(dx), up: a > 32, down: a < -38 }
    const k = Math.min(1, 1 / Math.max(far, .001)); setKnob({ x: dx * k, y: dy * k })
  }
  const centre = () => { pad.current = { x: 0, up: false, down: false }; setKnob({ x: 0, y: 0 }) }
  const button = (name: 'jump' | 'fire' | 'ball') => ({ onPointerDown: (e: PointerEvent) => { hold(e); if (paused) return; held.current[name] = true; if (name !== 'fire') tap.current[name] = true }, onPointerUp: () => { held.current[name] = false }, onPointerCancel: () => { held.current[name] = false }, onLostPointerCapture: () => { held.current[name] = false }, onContextMenu: (e: React.MouseEvent) => e.preventDefault() })

  if (!playing) return <ArcadeLobby title="OPERACIÓN BAFLE" eyebrow="ARCADANZ · EN PRUEBAS" art={ART} accent="#ff9a3c" modeName="MISIÓN 1 · LA CALLE" image={ART}
    summary={`${HEROES.find(h => h.id === save.hero)?.name} · ${lookOf(save.look).name}${save.best ? ` · RÉCORD ${num(save.best)}` : ''}`}
    notice={failed ? <p role="alert">Este navegador no puede abrir el 3D.</p> : undefined} onBack={onBack} action={{ label: 'A LA CALLE', hint: 'Práctica local, sin DANZPOINTS', onClick: () => void start() }}
    settings={<div className="bafle-settings">
      <h4>Quién sale</h4><div role="group" aria-label="Personaje">{HEROES.map(h => <button key={h.id} type="button" aria-pressed={save.hero === h.id} onClick={() => keep({ hero: h.id })}><b>{h.name}</b><small>{h.note}</small></button>)}</div>
      <h4>Aspecto</h4><div role="group" aria-label="Aspecto">{LOOKS.map(({ id, name, note }) => <button key={id} type="button" aria-pressed={save.look === id} onClick={() => keep({ look: id })}><b>{name}</b><small>{note}</small></button>)}</div>
      <label><input type="checkbox" checked={save.music} onChange={e => keep({ music: e.target.checked })}/> Música</label>
    </div>}
    help={<>
      <h2>AQUÍ NO MUERE NADIE. BAILAN.</h2>
      <p>La comunidad se ha llevado los bafles y a medio colectivo. Recupéralos a base de música: a quien le das, se va bailando de la calle.</p>
      <p><b>Palanca:</b> correr, agacharte y apuntar arriba o en diagonal. En el aire, abajo dispara al suelo.</p>
      <p><b>FUEGO:</b> mantén pulsado. Pegado a alguien, discazo en la cabeza, que vale más.</p>
      <p><b>BOLA:</b> bola de espejos. Revienta cajas y carpetas de presidente.</p>
      <p><b>LA FURGO:</b> salta encima para subir. Abajo y SALTAR para bajarte.</p>
      <p><b>Colegas atados:</b> tócalos y te dan algo. Si los sacas a todos sin repetir ronda, ORO.</p>
      <details><summary>TECLADO</summary><small>Flechas o WASD · Espacio o K saltar · J o X fuego · L o C bola · P o Esc pausa.</small></details>
    </>}/>

  const g = game.current, h = hud
  return <div ref={root} className={`bafle look-${save.look}`} role="application" aria-label="Operación Bafle" data-phase={h?.phase ?? 'play'} data-score={h?.score ?? 0}>
    <div className="bafle-stage" ref={host}>
      <div className="bafle-pops" aria-hidden="true">{pops.map(p => <span key={p.id} className={`is-${p.kind}`} style={{ left: p.x, top: p.y }}>{p.text}</span>)}</div>
      <header className="bafle-top">
        <button type="button" className="bafle-icon" aria-label="Pausa" onClick={() => pause(!paused)}>II</button>
        <div className="bafle-life"><span role="img" aria-label={`${h?.hearts ?? 3} vidas`}>{Array.from({ length: TUNING.hearts }, (_, i) => <i key={i} className={i < (h?.hearts ?? 3) ? 'is-on' : ''}/>)}</span>{h?.inVan && <span className="is-van" role="img" aria-label={`Furgo ${h.van} de ${TUNING.van.hp}`}>{Array.from({ length: TUNING.van.hp }, (_, i) => <i key={i} className={i < h.van ? 'is-on' : ''}/>)}</span>}</div>
        <div className="bafle-arms"><b>{h?.weapon ?? 'PLATOS'}</b><em>{!h || !Number.isFinite(h.ammo) ? '∞' : h.ammo}</em></div>
        <div className="bafle-score"><b>{num(h?.score ?? 0)}</b><small>{h?.rescued ?? 0}/{g?.captives.length ?? 5} colegas</small></div>
      </header>
      {(h?.boss ?? -1) >= 0 && <div className="bafle-boss" role="img" aria-label="Energía de la barredora"><b>LA BARREDORA</b><i><u style={{ width: `${(h?.boss ?? 0) * 100}%` }}/></i></div>}
      {banner && <div key={banner.id} className={`bafle-banner is-${banner.tone}`} role="status"><strong>{banner.title}</strong>{banner.line && <span>{banner.line}</span>}</div>}
      {h?.phase === 'play' && (h.nearVan || (h.inVan && g && g.van.x < g.level.van + 8)) && <p className="bafle-tip">{h.nearVan ? 'SALTA ENCIMA DE LA FURGO' : 'ABAJO + SALTAR PARA BAJARTE'}</p>}
    </div>
    <div className="bafle-pad">
      <div ref={stick} className="bafle-stick" role="group" aria-label="Palanca: correr, agacharse y apuntar" onPointerDown={e => { hold(e); steer(e) }} onPointerMove={e => { if (e.buttons || e.pointerType === 'touch') steer(e) }} onPointerUp={centre} onPointerCancel={centre} onLostPointerCapture={centre} onContextMenu={e => e.preventDefault()}><i style={{ transform: `translate(${knob.x * 34}px, ${knob.y * 34}px)` }}/></div>
      <div className="bafle-buttons">
        <button type="button" className="is-ball" {...button('ball')} aria-label={`Bola de espejos, quedan ${h?.balls ?? 0}`}>BOLA<small>{h?.balls ?? 0}</small></button>
        <button type="button" className="is-jump" {...button('jump')}>SALTAR</button>
        <button type="button" className="is-fire" {...button('fire')}>FUEGO</button>
      </div>
    </div>
    {paused && <div className="bafle-over" role="dialog" aria-modal="true" aria-label="Pausa"><div><h2>PAUSA</h2>
      <button type="button" className="is-main" autoFocus onClick={() => { audio.current?.start(); pause(false) }}>SEGUIR</button>
      <button type="button" onClick={() => keep({ look: LOOKS[(LOOKS.indexOf(lookOf(save.look)) + 1) % LOOKS.length].id })}>ASPECTO: {lookOf(save.look).name}</button>
      <button type="button" onClick={() => keep({ music: !save.music })}>MÚSICA: {save.music ? 'SÍ' : 'NO'}</button>
      <button type="button" onClick={leave}>SALIR AL MENÚ</button></div></div>}
    {!paused && h?.phase === 'dead' && g && g.since > .9 && <div className="bafle-over" role="dialog" aria-modal="true" aria-label="Te han mandado a dormir"><div><small>TE HAN MANDADO A DORMIR</small><h2>¿OTRA RONDA?</h2>{h.count > 0 && <strong className="bafle-count">{h.count}</strong>}
      <button type="button" className="is-main" autoFocus onClick={() => { carryOn(g); setHud(hudOf(g)) }}>SEGUIR DESDE EL ÚLTIMO PUNTO</button><p>Te quedas con la mitad de los puntos.</p><button type="button" onClick={leave}>A DORMIR</button></div></div>}
    {!paused && h?.phase === 'win' && g && g.since > 1.6 && <div className="bafle-over is-win" role="dialog" aria-modal="true" aria-label="Misión cumplida"><div><small>MISIÓN CUMPLIDA</small><h2>{medal(g)}</h2><strong className="bafle-count">{num(h.score)}</strong>{record && <em>NUEVO RÉCORD</em>}
      <ul><li><b>{g.danced}</b> vecinos a bailar</li><li><b>{g.rescued}/{g.captives.length}</b> colegas libres</li><li><b>{g.continues}</b> rondas de más</li></ul>
      <button type="button" className="is-main" autoFocus onClick={() => void start()}>OTRA VEZ</button><button type="button" onClick={leave}>MENÚ</button></div></div>}
  </div>
}
