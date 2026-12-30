import { useBackStep } from '../backStep'
import { useEffect, useRef, useState } from 'react'
import ArcadeLobby from '../ArcadeLobby'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { joystickVector, STICK_REACH } from '../joystick'
import { BOSS_INFO, CITIES, cityById, type CityId } from './cities.ts'
import { heatRules, HEATS, MAX_HEAT, opened, readHeats, saveHeats, type Heats } from './heat.ts'
import { bosses, choose, createGame, DROP_HOLD, fireDrop, FUSIONS, fusionReady, FUSION_LEVEL, gainsOf, levelOf, MAX_LEVEL, MAX_SLOTS, PASSIVES, reroll, step, STEP, WEAPONS, type Game, type UpgradeId, type WeaponId } from './engine.ts'
import { QUALITY_NAME } from './quality.ts'
import { createTween } from './tween.ts'
import { createMikeAudio, type MikeAudio } from './audio.ts'
import { loadModels } from './models3d.ts'
import { createRenderer } from './render.ts'
import { createStage3D, type Stage3D } from './stage3d.ts'
import { upgradeIcon } from './sprites.ts'
import { buy, canBuy, costOf, earn, holdRun, nextUpgrade, openFund, PERK_IDS, PERKS, saveFund, takeHeld, type Fund, type PerkId } from './taller.ts'
import './mike.css'

/**
 * MIKE&MONEY · one-character wave shooter. Mike shoots by himself; you move, pick upgrades and drop.
 * Prototype: Madrid and Beijing. Local practice only: no DANZPOINTS, records stay in this browser.
 */
const STORE = 'danz-mike-money-v1', LAST_CITY = 'danz-arcade-lobby-mike-v1', MUTED = 'danz-mike-money-muted-v1', LOOK = 'danz-mike-money-look-v1'
const BUZZ = 'danz-mike-money-vibra-v1', SIDE = 'danz-mike-money-drop-lado-v1', KNOWS_DROP = 'danz-mike-money-drop-visto-v1'
const saved = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const save = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* Optional preference. */ } }
/** How long the street is watched after a run is lost: Mike lands sitting and the zombis celebrate. */
const FALL_MS = 1250
/** And after a win: he dances for you. A tap goes on once the first steps have been seen. */
const DANCE_MS = 3400, DANCE_MIN = 900
/** DIORAMA is the lit 3D city (MM50); RETRO is the sprite look the game had before, also used without WebGL. */
type Look = 'diorama' | 'retro'
type Progress = { beaten: CityId[]; best: Partial<Record<CityId, { time: number; kills: number; won: boolean }>> }
export function readProgress(): Progress {
  try { const v = JSON.parse(localStorage.getItem(STORE) ?? 'null'); if (v && Array.isArray(v.beaten)) return { beaten: v.beaten, best: v.best ?? {} } } catch { /* Corrupt or blocked storage. */ }
  return { beaten: [], best: {} }
}
function saveProgress(p: Progress) { try { localStorage.setItem(STORE, JSON.stringify(p)) } catch { /* Private mode: keep playing. */ } }
export const isOpen = (p: Progress, id: CityId) => cityById(id).number === 1 || p.beaten.includes(CITIES[cityById(id).number - 2].id)

// MM44 (expert phase 5): the HUD reads as icon + number, without pills or words.
const ICON = {
  clock: <svg className="mike-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="9" r="6" fill="#ffd23f" stroke="#0b0910" strokeWidth="2"/><path d="M8 6v3.3l2 1.4" stroke="#0b0910" strokeWidth="1.8" fill="none" strokeLinecap="round"/><rect x="6" y="0.8" width="4" height="2.2" rx="1" fill="#0b0910"/></svg>,
  zombi: <svg className="mike-ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 7a5 5 0 0 1 10 0v3.5l-1.6 1.6-1.6-1.6-1.8 1.8-1.8-1.8-1.6 1.6L3 10.5z" fill="#a9c46c" stroke="#0b0910" strokeWidth="1.6" strokeLinejoin="round"/><circle cx="6.2" cy="7.2" r="1.3" fill="#0b0910"/><circle cx="9.8" cy="7.2" r="1.3" fill="#0b0910"/></svg>,
  bill: <svg className="mike-ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="1" y="4" width="14" height="8.5" rx="1.6" fill="#5be08a" stroke="#0b0910" strokeWidth="1.6"/><circle cx="8" cy="8.25" r="2.1" fill="none" stroke="#0b0910" strokeWidth="1.4"/></svg>,
}
type Hud = { phase: Game['phase']; hp: number; maxHp: number; level: number; xp: number; xpNext: number; time: number; kills: number; money: number; drop: number; boss: { name: string; hp: number } | null; choices: UpgradeId[] }
const hudOf = (g: Game): Hud => {
  const b = bosses(g).sort((a, c) => c.maxHp - a.maxHp)[0]
  return { phase: g.phase, hp: Math.ceil(g.mike.hp), maxHp: g.mike.maxHp, level: g.mike.level, xp: g.mike.xp, xpNext: g.mike.xpNext, time: g.time, kills: g.kills, money: g.mike.money, drop: Math.floor(g.drop), boss: b?.boss ? { name: BOSS_INFO[b.boss].name, hp: b.hp / b.maxHp } : null, choices: g.choices }
}
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const upgradeInfo = (id: UpgradeId) => (id in WEAPONS ? WEAPONS[id as keyof typeof WEAPONS] : PASSIVES[id as keyof typeof PASSIVES])

const LOSE_LINES = ['Los zombis solo aceptan efectivo.', 'Mike pidió la cuenta antes de tiempo.', 'Te han cobrado hasta el IVA.', 'Ni con propina te dejan escapar.', 'Hoy pagan ellos. Mañana, Mike.']
const WIN_LINES = ['La ciudad respira. Mike invita.', 'Ni un zombi sin su factura.', 'Cuenta saldada. Ronda para todos.', 'El jefe ha pagado a escote.']

function UpgradeIcon({ id }: { id: UpgradeId }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current; if (!el) return
    const src = upgradeIcon(id, 48); el.width = src.width; el.height = src.height
    el.getContext('2d')?.drawImage(src, 0, 0)
  }, [id])
  return <canvas ref={ref} className="mike-icon" aria-hidden="true"/>
}

/** What Mike carries: weapons on one row, extras on the other, a dot per level. A weapon and the extra that will fuse it glow together. */
function Team({ g, title = 'TU EQUIPO', bare = false }: { g: Game; title?: string; bare?: boolean }) {
  // `bare` leaves out the empty places: after a run nothing can fill them.
  const weapons = bare ? g.weapons.length : MAX_SLOTS, extras = bare ? g.passives.length : Object.keys(PASSIVES).length
  const pairs = g.weapons.filter(w => w.level < FUSION_LEVEL && levelOf(g, FUSIONS[w.id].with)).flatMap(w => [w.id, FUSIONS[w.id].with] as UpgradeId[])
  const slot = (id: UpgradeId | undefined, i: number) => {
    if (!id) return <li key={`v${i}`} className="is-empty" aria-hidden="true"/>
    const level = levelOf(g, id), fused = level >= FUSION_LEVEL, name = fused ? FUSIONS[id as WeaponId].name : upgradeInfo(id).name
    return <li key={id} data-pair={pairs.includes(id) ? '' : undefined} data-fused={fused ? '' : undefined} aria-label={`${name}, ${fused ? 'versión especial' : `nivel ${level} de ${MAX_LEVEL}`}`} title={name}><UpgradeIcon id={id}/><i aria-hidden="true">{fused ? '★' : Array.from({ length: MAX_LEVEL }, (_, k) => <u key={k} data-on={k < level ? '' : undefined}/>)}</i></li>
  }
  return <section className="mike-team" aria-label={title}><small>{title}</small>
    <ul aria-label="Armas">{Array.from({ length: weapons }, (_, i) => slot(g.weapons[i]?.id, i))}</ul>
    {extras > 0 && <ul aria-label="Extras">{Array.from({ length: extras }, (_, i) => slot(g.passives[i]?.id, i))}</ul>}
  </section>
}
/** Money that is counted in front of you. */
function Counted({ from, to }: { from: number; to: number }) {
  const [value, setValue] = useState(from)
  useEffect(() => {
    if (from === to || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setValue(to); return }
    const t0 = performance.now(); let frame = 0
    const tick = (t: number) => { const k = Math.max(0, Math.min(1, (t - t0 - 250) / 900)); setValue(Math.round(from + (to - from) * (1 - (1 - k) ** 3))); if (k < 1) frame = requestAnimationFrame(tick) }
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame)
  }, [from, to])
  return <>{value.toLocaleString('es-ES')} €</>
}
/** Shows which extra a weapon still needs for its special version. */
function fusionHint(g: Game | null, id: UpgradeId) {
  if (!g) return null
  if (!(id in WEAPONS)) {
    const weapon = levelOf(g, id) ? undefined : g.weapons.find(w => FUSIONS[w.id].with === id)
    return weapon ? `Es lo que le falta a ${WEAPONS[weapon.id].name} para ser ${FUSIONS[weapon.id].name}.` : null
  }
  const fusion = FUSIONS[id as keyof typeof WEAPONS]
  return levelOf(g, fusion.with) ? `Ya tienes ${PASSIVES[fusion.with].name}: al máximo será ${fusion.name}.` : `Al máximo y con ${PASSIVES[fusion.with].name}: ${fusion.name}.`
}
function MikeFund({ fund, onBuy }: { fund: Fund; onBuy: (id: PerkId) => void }) {
  return <section className="mike-fund" aria-label="El fondo de Mike">
    <header><strong>EL FONDO DE MIKE</strong><b>{fund.money} €</b></header>
    <p>Lo que recoges en cada partida, ganes o pierdas, se queda aquí. Es dinero de broma.</p>
    {PERK_IDS.map(id => { const cost = costOf(fund, id), max = PERKS[id].costs.length, level = fund.perks[id]; return <button key={id} type="button" disabled={!canBuy(fund, id)} onClick={() => onBuy(id)} aria-label={`${PERKS[id].name}, nivel ${level} de ${max}. ${PERKS[id].text} ${cost === null ? 'Completa' : `Cuesta ${cost} euros`}`}>
      <strong>{PERKS[id].name}</strong><span>{PERKS[id].text}</span><i aria-hidden="true">{Array.from({ length: max }, (_, i) => <u key={i} data-on={i < level ? '' : undefined}/>)}</i><em>{cost === null ? 'LISTO' : `${cost} €`}</em>
    </button> })}
  </section>
}

/** What this phone is showing, in the pause menu: the look adapts by itself and this says where it stands. */
const lookLine = (canvas: HTMLCanvasElement | null, flat: boolean) => {
  if (flat) return 'Aspecto: arcade retro'
  const level = canvas?.dataset.quality as keyof typeof QUALITY_NAME | undefined, fps = canvas?.dataset.fps
  const run = canvas?.dataset.run?.split(' ')
  if (run) return `Calidad gráfica: ${level ? QUALITY_NAME[level] : 'ajustando'} (automática) · ${run[0]} imágenes por segundo de media · en lo peor, ${run[1]} · ${run[2] === '1' ? '1 tirón' : `${run[2]} tirones`}`
  return `Calidad gráfica: ${level ? QUALITY_NAME[level] : 'ajustando'} (automática)${fps ? ` · ${fps} imágenes por segundo` : ''}`
}

export default function MikeMoney({ onBack }: { onBack: () => void }) {
  const [progress, setProgress] = useState<Progress>(() => readProgress())
  // The lobby replays the last city played or chosen.
  const [cityId, setCityIdState] = useState<CityId>(() => { try { const saved = localStorage.getItem(LAST_CITY); return CITIES.some(c => c.id === saved) && isOpen(readProgress(), saved as CityId) ? saved as CityId : 'madrid' } catch { return 'madrid' } })
  const setCityId = (id: CityId) => { setCityIdState(id); try { localStorage.setItem(LAST_CITY, id) } catch { /* Optional preference. */ } }
  const [hud, setHud] = useState<Hud | null>(null)
  const [fund, setFund] = useState<Fund>(() => openFund()), [shop, setShop] = useState(false)
  const spend = (id: PerkId) => { const next = buy(fund, id); if (next === fund) return; saveFund(next); setFund(next) }
  // JALEO: harder versions of a city that is already clean, chosen on the cover.
  const [heats, setHeatsState] = useState<Heats>(() => readHeats(readProgress().beaten)), setHeats = (h: Heats) => { setHeatsState(h); saveHeats(h) }
  const heat = heats[cityId]
  // Each run is banked once, even if its end is seen by two frames.
  const banked = useRef<Game | null>(null)
  const bank = (g: Game) => { if (banked.current === g) return; banked.current = g; takeHeld(); setFund(before => { const next = earn(before, g.mike.money); saveFund(next); return next }) }
  const [muted, setMutedState] = useState(() => { try { return localStorage.getItem(MUTED) === '1' } catch { return false } })
  const setMuted = (value: boolean) => { setMutedState(value); try { localStorage.setItem(MUTED, value ? '1' : '0') } catch { /* Optional preference. */ } }
  const [look, setLookState] = useState<Look>(() => { try { return localStorage.getItem(LOOK) === 'retro' ? 'retro' : 'diorama' } catch { return 'diorama' } })
  const setLook = (value: Look) => { setLookState(value); setNo3d(false); try { localStorage.setItem(LOOK, value) } catch { /* Optional preference. */ } }
  // No WebGL, a lost context or a failed download: this visit plays in RETRO without changing the preference.
  const [no3d, setNo3d] = useState(false), [loading, setLoading] = useState(false)
  const flat = look === 'retro' || no3d
  // The phone took the 3D away (memory, a call): the run waits, paused, until the picture is back.
  const [away, setAway] = useState(false), refresh = useRef(0)
  useEffect(() => {
    if (!away) return
    let left = 6; const id = window.setInterval(() => { if (!document.hidden && --left <= 0) { setAway(false); setNo3d(true) } }, 1000)
    return () => window.clearInterval(id)
  }, [away])
  useEffect(() => { if (look === 'diorama') void loadModels().catch(() => {}) }, [look])
  // A download that takes too long offers a way out instead of an endless wait.
  const [slow, setSlow] = useState(false)
  useEffect(() => { setSlow(false); if (!loading) return; const id = window.setTimeout(() => setSlow(true), 12000); return () => window.clearTimeout(id) }, [loading])
  const audio = useRef<MikeAudio | null>(null)
  const [chest, setChest] = useState<{ key: number; text: string; items: UpgradeId[] } | null>(null)
  const [paused, setPaused] = useState(false)
  const [quitArmed, setQuitArmed] = useState(false)
  const levelAt = useRef(0), skip = useRef(false), retries = useRef(0)
  const [recap, setRecap] = useState<{ record: 'first' | 'new' | null; prev?: number; line: string } | null>(null)
  const [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null)
  const stage = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLCanvasElement>(null)
  const game = useRef<Game | null>(null)
  const pausedRef = useRef(false)
  const keys = useRef(new Set<string>())
  const touch = useRef<{ id: number; x: number; y: number } | null>(null)
  const touchVec = useRef({ x: 0, y: 0 })
  const reduced = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const canBuzz = typeof navigator !== 'undefined' && 'vibrate' in navigator
  const [buzzes, setBuzzesState] = useState(() => { const v = saved(BUZZ); return v ? v === '1' : !reduced }), buzzing = useRef(buzzes); buzzing.current = buzzes
  const buzz = (pattern: number | number[]) => { if (buzzing.current && canBuzz) navigator.vibrate(pattern) }
  const setBuzzes = (on: boolean) => { setBuzzesState(on); save(BUZZ, on ? '1' : '0'); if (on && canBuzz) navigator.vibrate(40) }
  const [left, setLeftState] = useState(() => saved(SIDE) === 'izquierda'), setLeft = (on: boolean) => { setLeftState(on); save(SIDE, on ? 'izquierda' : 'derecha') }
  // The two lessons of the game stay until they are learnt: moving, every run; the DROP, once in this browser.
  const [moved, setMoved] = useState(false), [knowsDrop, setKnowsDrop] = useState(() => saved(KNOWS_DROP) === '1')
  const running = hud !== null && (hud.phase === 'playing' || hud.phase === 'levelup')
  const city = cityById(cityId)

  const release = () => { touch.current = null; touchVec.current = { x: 0, y: 0 }; keys.current.clear(); setStick(null); if (game.current) game.current.input = { x: 0, y: 0 } }
  useEffect(() => { pausedRef.current = paused; if (paused) release(); else setQuitArmed(false) }, [paused])
  // Level-up cards ignore taps for 350 ms, so a movement tap in a panic can't pick one by accident.
  useEffect(() => { if (hud?.phase === 'levelup') levelAt.current = performance.now() }, [hud?.phase])

  // Loop: fixed 60 Hz simulation, one render per animation frame.
  useEffect(() => {
    if (!running || !canvasRef.current || !stage.current || !game.current) return
    const canvas = canvasRef.current, box = stage.current, g = game.current, honk = () => audio.current?.honk()
    const run = (stage3d?: Stage3D) => {
    const renderer = createRenderer(canvas, reduced, honk, stage3d)
    const fit = () => { const box = stage.current!.getBoundingClientRect(); g.view = renderer.resize(box.width, box.height); refresh.current = 3 }
    fit()
    const observer = new ResizeObserver(fit); observer.observe(box)
    let frame = 0, last = performance.now(), acc = 0, lastHud = 0, prevPhase = g.phase, wasLive = true, endedAt = 0, broken = 0
    const tween = createTween(); skip.current = false
    const tick = (t: number) => {
      frame = requestAnimationFrame(tick)
      // A 120 Hz screen draws every other frame: the street steps 60 times a second, and an even pace looks smoother than extra copies.
      if (t - last < 9 && t > last) return
      const dt = Math.min(0.05, (t - last) / 1000); last = t
      if (!pausedRef.current && g.phase === 'playing') {
        const k = keys.current, kx = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0), ky = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0)
        g.input = kx || ky ? { x: kx, y: ky } : touchVec.current
        // Hit-stop (MM41): a big kill freezes the simulation for ~40 ms so it lands with weight.
        acc += renderer.hitStop(dt)
        let steps = 0
        while (acc >= STEP && steps < 5 && g.phase === 'playing') { tween.before(g); step(g); acc -= STEP; steps++ }
        if (steps === 5) acc = 0
      }
      for (const e of g.events) if (e.type === 'hurt') buzz(25); else if (e.type === 'bossdown') buzz([40, 60, 90]); else if (e.type === 'lose') buzz([60, 80, 140]); else if (e.type === 'chest') setChest({ key: t, text: e.text ?? '¡PREMIO!', items: e.items ?? [] })
      audio.current?.events(g.events, reduced ? 0 : DROP_HOLD); renderer.consume(g.events); g.events.length = 0
      // Behind the pause and the cards nothing moves: a few frames settle the picture and then the phone rests.
      // It is over: record and money are already safe, and the street stays on screen while Mike dances or goes down.
      if ((g.phase === 'won' || g.phase === 'lost') && !endedAt) { endedAt = t; skip.current = false; finish(g); release() }
      const seen = t - endedAt, falling = endedAt > 0 && (g.phase === 'won' ? seen < (reduced ? 900 : DANCE_MS) && !(skip.current && seen > DANCE_MIN) : seen < (reduced ? 700 : FALL_MS))
      const live = !pausedRef.current && (g.phase === 'playing' || falling); if (live !== wasLive) { wasLive = live; refresh.current = 3 }
      if (live || refresh.current > 0) { if (!live) refresh.current--
        // One bad picture is reported and forgotten; if they keep coming, the run goes on without 3D.
        try { tween.show(g, g.phase === 'playing' ? acc / STEP : 1, () => renderer.draw(g, live ? dt : 0, t)); broken = 0 }
        catch (error) { if (!broken) reportError(error); if (++broken >= 5 && stage3d) { broken = 0; setNo3d(true) } }
      }
      if (!falling && (t - lastHud > 150 || g.phase !== prevPhase)) {
        lastHud = t; prevPhase = g.phase; setHud(hudOf(g))
        if (g.phase === 'levelup') release()
      }
    }
    frame = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); renderer.destroy() }
    }
    if (flat) return run()
    let stop: (() => void) | undefined, gone = false
    setLoading(true)
    loadModels().then(models => {
      if (gone) return
      const stage3d = createStage3D(canvas, models, { reduced, onHonk: honk, onLost: () => { setPaused(true); setAway(true) }, onBack: () => { refresh.current = 3; setAway(false) } })
      setLoading(false)
      if (stage3d) stop = run(stage3d); else setNo3d(true)
    }).catch(() => { if (!gone) { setLoading(false); setNo3d(true) } })
    return () => { gone = true; setLoading(false); stop?.() }
  }, [running, flat])

  useEffect(() => { if (!chest) return; const id = window.setTimeout(() => setChest(null), 3400); return () => window.clearTimeout(id) }, [chest])

  // Sound: created on the first start (a tap), silent while paused or in the menus, closed on exit.
  useEffect(() => { audio.current?.setMuted(muted) }, [muted])
  useEffect(() => { audio.current?.setRunning(running && !paused) }, [running, paused])
  useEffect(() => { audio.current?.setBoss(Boolean(hud?.boss)) }, [hud?.boss])
  useEffect(() => () => { audio.current?.close(); audio.current = null }, [])

  function finish(g: Game) {
    const before = readProgress(), prev = before.best[g.city.id]
    const best = !prev || (g.phase === 'won' && !prev.won) || (g.phase === 'won') === prev.won && (g.phase === 'won' ? g.time < prev.time : g.time > prev.time) ? { time: Math.round(g.time), kills: g.kills, won: g.phase === 'won' } : prev, easy = g.heat === 1
    const next: Progress = { beaten: g.phase === 'won' && !before.beaten.includes(g.city.id) ? [...before.beaten, g.city.id] : before.beaten, best: easy && best ? { ...before.best, [g.city.id]: best } : before.best }
    saveProgress(next); setProgress(next); bank(g); setShop(false)
    if (g.phase === 'won') setHeats(opened(readHeats(next.beaten), g.city.id, g.heat))
    const won = g.phase === 'won', lines = won ? WIN_LINES : LOSE_LINES
    setRecap({ record: !easy ? null : !prev ? 'first' : best !== prev ? 'new' : null, prev: prev && prev.won === won ? prev.time : undefined, line: lines[(g.kills + Math.round(g.time)) % lines.length] })
  }

  // Pause when the page hides, the window loses focus or the phone turns; release the stick.
  useEffect(() => {
    const stop = () => { if (game.current && game.current.phase === 'playing') setPaused(true); release() }
    const live = () => game.current && (game.current.phase === 'playing' || game.current.phase === 'levelup') ? game.current : null
    const hide = () => {
      const g = live()
      if (document.hidden) { stop(); if (g) { holdRun(g.mike.money); audio.current?.setRunning(false) } }
      else if (g) { takeHeld(); if (g.phase === 'levelup') audio.current?.setRunning(true) }
    }
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', stop); window.addEventListener('orientationchange', stop)
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', stop); window.removeEventListener('orientationchange', stop) }
  }, [])

  useEffect(() => {
    const map: Record<string, string> = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(), g = game.current
      if (!g) return
      if (g.phase === 'won' && [' ', 'enter'].includes(k)) skip.current = true
      if (k === 'escape' && g.phase === 'playing') { setPaused(true); return }
      if (g.phase === 'levelup' && k === 'r' && reroll(g)) { setHud(hudOf(g)); return }
      if (g.phase === 'levelup' && ['1', '2', '3'].includes(k)) { const id = g.choices[Number(k) - 1]; if (id) { choose(g, id); setHud(hudOf(g)) } return }
      if (map[k] && !pausedRef.current) { e.preventDefault(); keys.current.add(map[k]); setMoved(true) }
      if (k === ' ' && !e.repeat && g.phase === 'playing' && !pausedRef.current) { e.preventDefault(); drop() }
    }
    const up = (e: KeyboardEvent) => { const k = map[e.key.toLowerCase()]; if (k) keys.current.delete(k) }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [])

  const start = (id: CityId = cityId, level = heats[id].pick) => {
    // Whatever kept the last run without 3D may be over: it gets two more chances in this visit.
    if (no3d && look === 'diorama' && retries.current < 2) { retries.current++; setNo3d(false) }
    game.current = createGame(id, Date.now(), fund.perks, level)
    if (level !== heats[id].pick) setHeats({ ...heats, [id]: { ...heats[id], pick: level } })
    if (!audio.current) { audio.current = createMikeAudio(); audio.current.setMuted(muted) }
    audio.current.setRunning(true)
    setCityId(id); release(); setMoved(false); setShop(false); setPaused(false); setHud(hudOf(game.current)); requestArcadeFullscreen()
  }
  const otherCards = () => { const g = game.current; if (g && performance.now() - levelAt.current > 350 && reroll(g)) { levelAt.current = performance.now(); setHud(hudOf(g)) } }
  const drop = () => { const g = game.current; if (g && !pausedRef.current && fireDrop(g)) { setHud(hudOf(g)); buzz(reduced ? 40 : [12, DROP_HOLD * 1000 - 12, 70]); if (!knowsDrop) { setKnowsDrop(true); save(KNOWS_DROP, '1') } } }
  const quit = () => { setQuitArmed(false); setPaused(false); setHud(null); if (game.current) bank(game.current); game.current = null }
  const toLobby = () => { setShop(false); setHud(null); setRecap(null); game.current = null }
  // One step per press: shop, pause, and only then the menu (the money is already in the fund).
  useBackStep(hud !== null || shop, () => { if (shop) setShop(false); else if (result) toLobby(); else if (paused) { if (quitArmed) quit(); else setQuitArmed(true) } else setPaused(true) })
  const pick = (id: UpgradeId) => { const g = game.current; if (!g) return; choose(g, id); levelAt.current = performance.now(); setHud(hudOf(g)) }

  const letGo = (e: React.PointerEvent) => { if (touch.current?.id === e.pointerId) release() }
  // Floating joystick: touch anywhere on the street, drag to move, let go to stop.
  const stickHandlers = {
    onPointerDown: (e: React.PointerEvent) => {
      skip.current = true
      if (!running || paused || touch.current || hud?.phase !== 'playing') return
      e.preventDefault()
      try { (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId) } catch { /* Synthetic or finished pointer. */ }
      const box = stage.current!.getBoundingClientRect()
      touch.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
      setStick({ x: e.clientX - box.left, y: e.clientY - box.top, dx: 0, dy: 0 })
    },
    onPointerMove: (e: React.PointerEvent) => {
      const t = touch.current; if (!t || t.id !== e.pointerId) return
      const len = Math.hypot(e.clientX - t.x, e.clientY - t.y)
      // The stick follows a thumb that strays, so turning back answers at once.
      if (len > STICK_REACH) { const k = 1 - STICK_REACH / len; t.x += (e.clientX - t.x) * k; t.y += (e.clientY - t.y) * k }
      const dx = e.clientX - t.x, dy = e.clientY - t.y, box = stage.current!.getBoundingClientRect()
      touchVec.current = joystickVector(dx, dy)
      if (!moved && len > 10) setMoved(true)
      setStick({ x: t.x - box.left, y: t.y - box.top, dx, dy })
    },
    // Only the thumb on the stick lets go of it: the other one is free for the DROP.
    onPointerUp: letGo, onPointerCancel: letGo, onLostPointerCapture: letGo,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  }

  const result = hud && (hud.phase === 'won' || hud.phase === 'lost') ? hud : null
  const next = result?.phase === 'won' ? CITIES.find(c => c.number === city.number + 1) : undefined

  // After cleaning a city: the next one the first time, and more JALEO in the same one from then on.
  const played = game.current?.heat ?? 1, raise = result?.phase === 'won' && played < MAX_HEAT ? played + 1 : 0
  const onward = next && played === 1 ? { label: `IR A ${next.name}`, go: () => start(next.id) } : raise ? { label: `MÁS JALEO: ${HEATS[raise - 1].toUpperCase()}`, go: () => start(cityId, raise) } : { label: 'OTRA VEZ', go: () => start(cityId) }
  const goal = nextUpgrade(fund), team = game.current
  const goalLine = !goal ? 'Lo tienes todo comprado.' : goal.missing ? `Te faltan ${goal.missing} € para «${PERKS[goal.id].name}».` : `Ya puedes comprar «${PERKS[goal.id].name}».`
  const controls = <>
    <button type="button" className="outline-btn" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{muted ? 'SONIDO: APAGADO' : 'SONIDO: ENCENDIDO'}</button>
    {canBuzz && <button type="button" className="outline-btn" aria-pressed={buzzes} onClick={() => setBuzzes(!buzzes)}>{buzzes ? 'VIBRACIÓN: ENCENDIDA' : 'VIBRACIÓN: APAGADA'}</button>}
    <button type="button" className="outline-btn" onClick={() => setLeft(!left)}>{left ? 'BOTÓN DROP: IZQUIERDA' : 'BOTÓN DROP: DERECHA'}</button>
  </>

  return <section className="mike-game" aria-label={`MIKE&MONEY, ${city.name}`} data-phase={hud?.phase ?? 'menu'} data-look={flat ? 'retro' : 'diorama'} data-city={cityId} data-drop-side={left ? 'izquierda' : undefined} data-time={hud ? Math.floor(hud.time) : 0} data-level={hud?.level ?? 1}>
    <header className="mike-top">
      <button type="button" onClick={() => running ? setPaused(true) : onBack()} aria-label="Pausar y ver opciones"><i aria-hidden="true">←</i><b> MENÚ</b></button>
      <div><strong>MIKE<em>&amp;</em>MONEY</strong><span>{city.number} · {city.name}</span></div>
      <button type="button" onClick={() => setPaused(p => !p)} disabled={!running || hud?.phase !== 'playing'} aria-label={paused ? 'SEGUIR' : 'PAUSA'}><i aria-hidden="true">{paused ? '▶' : 'II'}</i><b>{paused ? 'SEGUIR' : 'PAUSA'}</b></button>
    </header>
    {hud && <div className="mike-hud">
      <div className="mike-hud-row">
        <div className="mike-face" aria-hidden="true"><img src={`/arcade/mike-money/face-${flat ? 'v1' : 'v3'}.webp`} alt="" decoding="async"/><b>{hud.level}</b></div>
        <div className="mike-hud-bars">
          <div className={`mike-bar is-hp${hud.hp / hud.maxHp < 0.3 ? ' is-low' : ''}`} role="meter" aria-label="Vida" aria-valuemin={0} aria-valuemax={hud.maxHp} aria-valuenow={hud.hp}><i style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }}/></div>
          <div className="mike-bar is-xp" aria-hidden="true"><i style={{ width: `${(hud.xp / hud.xpNext) * 100}%` }}/></div>
          <div className="mike-stats">
            <span className="is-clock">{ICON.clock}{hud.boss && hud.time >= city.duration ? '¡JEFE!' : <><small className="mike-sr">Jefe en </small>{clock(Math.max(0, city.duration - hud.time))}</>}</span>
            <span className="mike-sr">NV {hud.level}</span>
            <span className="is-kills">{ICON.zombi}{hud.kills}<small className="mike-sr"> zombis</small></span>
            <span className="is-money" key={hud.money}>{ICON.bill}{hud.money}<small className="mike-sr"> euros</small></span>
          </div>
        </div>
      </div>
      {hud.boss && <div className="mike-boss"><b>{hud.boss.name}{hud.boss.hp < 0.5 && <small> · FASE 2</small>}</b><div className="mike-bar is-boss" role="meter" aria-label={hud.boss.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hud.boss.hp * 100)}><i style={{ width: `${hud.boss.hp * 100}%` }}/></div></div>}
    </div>}
    <div className="mike-stage" ref={stage} {...stickHandlers}>
      {/* A canvas keeps its first kind of context for life, so each look gets its own. */}
      <canvas key={flat ? 'retro' : 'diorama'} ref={canvasRef} className="mike-canvas" aria-hidden="true"/>
      {loading && running && <div className="mike-hint" role="status">{slow ? 'La ciudad en 3D tarda en llegar.' : 'Montando la ciudad…'}{slow && <span className="mike-wait"><button type="button" onClick={() => setNo3d(true)}>JUGAR SIN 3D</button><button type="button" onClick={quit}>VOLVER</button></span>}</div>}
      {running && no3d && look === 'diorama' && moved && hud && hud.time < 8 && <p className="mike-hint" role="status">Esta partida va sin 3D: la ciudad no ha cargado.</p>}
      {stick && <div className="mike-stick" style={{ left: stick.x, top: stick.y }} aria-hidden="true"><i style={{ transform: `translate(${stick.dx}px, ${stick.dy}px)` }}/></div>}
      {running && !loading && !stick && !moved && hud?.phase === 'playing' && (knowsDrop || hud.drop < 100) && <p className="mike-hint">Toca y arrastra para moverte. Mike dispara solo.</p>}
      {running && <button type="button" className="mike-drop" disabled={(hud?.drop ?? 0) < 100 || paused} onPointerDown={e => { e.stopPropagation(); drop() }} onClick={e => { if (e.detail === 0) drop() }} style={{ ['--fill' as string]: (hud?.drop ?? 0) / 100 }} aria-label={`DROP, ${hud?.drop ?? 0} por ciento`}><b>DROP</b></button>}
      {running && !knowsDrop && !paused && hud?.phase === 'playing' && hud.drop >= 100 && <p className="mike-tip" role="status"><b>¡Púlsalo!</b> Barre la pantalla.</p>}
    </div>
    <p className="mike-sr" role="status" aria-live="polite">{hud?.boss ? `Jefe: ${hud.boss.name}` : ''}</p>

    {chest && running && <div key={chest.key} className="mike-chest" role="status" aria-label={`Caja fuerte: ${chest.text} ${chest.items.map(id => upgradeInfo(id).name).join(', ')}`}>
      <small>CAJA FUERTE</small>
      <strong>{chest.text}</strong>
      <div className="mike-slots">{chest.items.map((id, i) => <div key={i} className="mike-slot" style={{ '--i': i } as React.CSSProperties}>
        <span className="mike-reel" aria-hidden="true"><b>💵</b><b>⭐</b><b>💰</b><b>🍀</b><b>💵</b></span>
        <span className="mike-prize"><UpgradeIcon id={id}/><em>{upgradeInfo(id).name}</em></span>
      </div>)}</div>
    </div>}
    {hud?.phase === 'levelup' && !paused && <div className="mike-overlay" role="dialog" aria-label="Sube de nivel">
      <div className="mike-card">
        <span className="mike-kicker">NIVEL {hud.level} · ELIGE UNA MEJORA</span>
        <div className="mike-choices">
          {hud.choices.map(id => { const g = game.current, lv = g ? levelOf(g, id) : 0, fused = g ? fusionReady(g, id) : false, info = fused ? FUSIONS[id as keyof typeof WEAPONS] : upgradeInfo(id), hint = fused ? null : fusionHint(g, id), gains = g ? gainsOf(g, id) : []; return <button key={id} type="button" className="mike-choice" data-tier={fused ? 'especial' : lv ? 'sube' : 'nueva'} onClick={() => { if (performance.now() - levelAt.current > 350) pick(id) }}>
            <UpgradeIcon id={id}/><small>{fused ? 'FUSIÓN' : lv ? `NIVEL ${lv} → ${lv + 1}` : id in WEAPONS ? 'ARMA NUEVA' : 'EXTRA NUEVO'}</small><strong>{info.name}</strong>
            {(fused || (!lv && id in WEAPONS)) && <span>{info.text}</span>}
            {gains.length > 0 && <span className="mike-gains">{gains.map(x => <b key={x.label}>{x.label} {x.from !== undefined && <><s>{x.from}</s> → </>}<em>{x.to}</em></b>)}</span>}{hint && <span className="mike-fusion">{hint}</span>}
          </button> })}
        </div>
        {team && team.rerolls > 0 && <button type="button" className="mike-reroll" onClick={otherCards}>OTRAS CARTAS<b>{team.rerolls === 1 ? 'queda 1' : `quedan ${team.rerolls}`}</b></button>}
        {team && <Team g={team}/>}
      </div>
    </div>}

    {hud === null && shop && <div className="mike-overlay is-solid" role="dialog" aria-label="El fondo de Mike"><div className="mike-card">
      <MikeFund fund={fund} onBuy={spend}/>
      <button type="button" className="mike-play" autoFocus onClick={() => setShop(false)}>VOLVER</button>
    </div></div>}
    {!running && !paused && !result && !shop && <ArcadeLobby title="MIKE&MONEY" art="/arcade/mike-money/lobby-madrid-v6.webp" accent="#ffd23f"
      modesLabel="Ciudad" modeName={city.name} onBack={onBack}
      modes={CITIES.map(c => { const best = progress.best[c.id]; return { id: c.id, name: c.name, locked: isOpen(progress, c.id) ? undefined : `Limpia ${CITIES[CITIES.indexOf(c) - 1]?.name} y se abre`, image: `/arcade/modos/mike-${c.id}.webp`, note: `Jefe: ${BOSS_INFO[c.boss].name}`, stat: best ? best.won ? `Limpia en ${clock(best.time)}` : `Récord ${clock(best.time)}` : undefined } })}
      mode={cityId} onMode={id => setCityId(id as CityId)}
      summary={`Ciudad ${city.number} · jefe a los ${clock(city.duration)} · sonido ${muted ? 'apagado' : 'encendido'}`}
      event={<div className="mike-chips">{heat.open > 1 && <button type="button" className="mike-fund-chip is-heat" data-heat={heat.pick} aria-label={`Jaleo ${heat.pick} de ${MAX_HEAT}: ${HEATS[heat.pick - 1]}. Toca para cambiarlo`} onClick={() => setHeats({ ...heats, [cityId]: { ...heat, pick: heat.pick % heat.open + 1 } })}><b>JALEO</b><i aria-hidden="true">{HEATS.map((name, i) => <u key={name} data-on={i < heat.pick || undefined} data-shut={i >= heat.open || undefined}/>)}</i><em>{HEATS[heat.pick - 1]}</em>{heat.pick > 1 && <span>€ ×{heatRules(heat.pick).pay.toLocaleString('es-ES')}</span>}</button>}<button type="button" className="mike-fund-chip" data-ready={goal && !goal.missing ? '' : undefined} onClick={() => setShop(true)}><b>FONDO DE MIKE</b><em>{fund.money.toLocaleString('es-ES')} €</em><span>{goal && !goal.missing ? 'MEJORAR' : 'VER'}</span></button></div>}
      settings={<>{controls}<button type="button" className="outline-btn" aria-pressed={look === 'retro'} onClick={() => setLook(look === 'retro' ? 'diorama' : 'retro')}>{look === 'retro' ? 'ASPECTO: ARCADE RETRO' : 'ASPECTO: DIORAMA 3D'}</button></>}
      help={<><h2>MIKE LO PAGA TODO.</h2><p>Las ciudades más famosas del mundo se han llenado de zombis molestos. Aguanta las oleadas, sube de nivel y acaba con el jefe de cada ciudad.</p><p>Toca y arrastra en cualquier parte para moverte; Mike dispara solo. DROP cuando la barra llegue al 100 %.</p><p>Un arma al nivel 5, con el extra que le va, se convierte en su versión especial. Y el dinero de cada partida paga mejoras permanentes en el Fondo de Mike.</p><p>Al limpiar una ciudad se abre su JALEO: cinco niveles, cada uno más difícil y con más dinero. Los récords se marcan en el normal.</p><details><summary>TECLADO</summary><small>WASD o flechas para moverte, Espacio para el DROP, 1-2-3 para las mejoras, R para pedir otras cartas. Práctica local, sin DANZPOINTS. El dinero es de broma.</small></details></>}
      action={{ label: 'JUGAR AHORA', hint: `${city.name} · ${BOSS_INFO[city.boss].name} te espera`, onClick: () => start(cityId) }}/>}
    {(paused || result) && <div className="mike-overlay" role="dialog" aria-label="Menú de MIKE&MONEY">
      <div className="mike-card">
        <span className="mike-kicker">{city.name}{played > 1 ? ` · JALEO ${played}` : ''} · {clock(hud?.time ?? 0)}{hud ? ` · NIVEL ${hud.level}` : ''}</span>
        {paused && running ? <>
          <h1>EN PAUSA.</h1>
          <p role="status">{away ? 'El móvil ha parado la imagen. Un momento, que vuelve.' : 'Los zombis esperan. Mike también.'}</p>
          <button type="button" className="mike-play" disabled={away} onClick={() => setPaused(false)}>SEGUIR</button>
          {team && <Team g={team}/>}
          <div className="mike-controls">{controls}</div>
          <button type="button" className={quitArmed ? 'is-danger' : undefined} onClick={() => { if (!quitArmed) { setQuitArmed(true); return } quit() }}>{quitArmed ? '¿SEGURO? TOCA OTRA VEZ PARA SALIR' : 'SALIR AL MENÚ'}</button>
          <small className="mike-look">{lookLine(canvasRef.current, flat)}</small>
        </> : result && shop ? <>
          <MikeFund fund={fund} onBuy={spend}/>
          <button type="button" className="mike-play" onClick={onward.go}>{onward.label}</button>
          <button type="button" onClick={() => setShop(false)}>VOLVER</button>
        </> : result && <>
          <h1>{result.phase === 'won' ? `¡${city.name} LIMPIA!` : 'TE HAN LIADO.'}</h1>
          {recap && <p className="mike-line">{recap.line}</p>}
          {result.phase === 'lost' && (result.boss ? <p className="mike-close">{result.boss.name} aguantaba con un {Math.max(1, Math.round(result.boss.hp * 100))} % de vida.</p> : result.time < city.duration && <p className="mike-close">Te faltaban {clock(city.duration - result.time)} para el jefe.</p>)}
          {recap?.record && <span className="mike-record">{recap.record === 'new' ? '¡NUEVO RÉCORD!' : 'PRIMER RÉCORD'}{recap.record === 'new' && recap.prev !== undefined ? ` · antes ${clock(recap.prev)}` : ''}</span>}
          <div className="mike-recap-stats">
            <div><strong>{clock(result.time)}</strong><small>{result.phase === 'won' ? 'TIEMPO' : 'AGUANTANDO'}</small></div>
            <div><strong>{result.level}</strong><small>NIVEL</small></div>
            <div><strong>{result.kills}</strong><small>ZOMBIS</small></div>
            <div><strong>{result.money} €</strong><small>GANADO</small></div>
          </div>
          <button type="button" className="mike-goal" data-ready={goal && !goal.missing ? '' : undefined} aria-label={`Fondo de Mike: ${fund.money} euros. ${goalLine}`} onClick={() => setShop(true)}>
            <strong>FONDO DE MIKE</strong><em><Counted from={Math.max(0, fund.money - result.money)} to={fund.money}/></em>
            {goal && <i aria-hidden="true"><u style={{ width: `${Math.min(100, fund.money / goal.cost * 100)}%` }}/></i>}
            <span>{goalLine}</span>
          </button>
          {result.phase === 'won' && goal && !goal.missing ? <><button type="button" className="mike-play" onClick={() => setShop(true)}>MEJORAR Y SEGUIR</button><button type="button" onClick={onward.go}>{onward.label}</button></>
            : <button type="button" className="mike-play" onClick={onward.go}>{onward.label}</button>}
          {team && <Team g={team} title="CON LO QUE HAS JUGADO" bare/>}
          {next && played === 1 && raise > 0 && <button type="button" onClick={() => start(cityId, raise)}>MÁS JALEO: {HEATS[raise - 1].toUpperCase()}</button>}
          {result.phase === 'won' && <button type="button" onClick={() => start(cityId, played)}>REPETIR {city.name}</button>}
          <button type="button" onClick={toLobby}>SALIR AL MENÚ</button>
          {!flat && <small className="mike-look">{lookLine(canvasRef.current, flat)}</small>}
        </>}
      </div>
    </div>}
  </section>
}
