import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { haptic } from '../../ui/haptics.ts'
import { useBackStep } from '../backStep.ts'
import { Board, Coin, Sleeve, type Tab } from './Board.tsx'
import { drawBubbles, type Note } from './bubbles.ts'
import { Painter, Wardrobe } from './Choose.tsx'
import { HowTo, PhotoCard, Report } from './Extra.tsx'
import { Hands } from './Hands.tsx'
import { drawPhoto } from './photo.ts'
import { sample } from './sample.ts'
import { openSave, takeTurn, TURN_KEY, writeSave } from './save.ts'
import {
  boxTime, carryOf, createLocal, giftCost, GIFT_TOP, GOALS, goalOf, nextPlace, openCost, payAt, rowsOf, short, staffCost, staffTime, startDrop, stationCost, step,
  buyDecor, cityOf, decorOk, startDaily, dropSpot, dropTime, goOnTour, holdDecor, paceAt, putDecor, startNight, swapStaff, traitAt, type Act, type Night,
  handOrder, orderShare, ORDERS_FROM, prizeReady, takePrize, upgradeMe, upgradeStaff, upgradeStation, worth, type Gift, type Local as Game,
} from './engine.ts'
import { CENTER, FIRST, openPadOf, padOf, PLACES, ROW, slotsAt, stageAt, TOP_LEVEL } from './local.ts'
import { DECOR, DISCS, TWISTS, HAPPENS, LEON, NIGHTS, PRIZES, VIPS, type DecorId, type NightId } from './more.ts'
import { createScene, type Scene } from './scene.ts'
import { PART, Sound } from './sound.ts'
import { nameOf, SAYS } from './team.ts'
import '../edificio/edificio.css'
import './local.css'

/**
 * IDLE STUDIO · EL LOCAL. The idle turned into a hotel-type game on one floor: the player walks, serves,
 * carries and collects, and spends it on stations and on the people who work at them. Own save, no DANZPOINTS.
 */
type Panel = 'me' | 'look' | 'reset' | 'board' | 'help' | 'bug' | 'photo' | null
const NAMES: Record<Exclude<Panel, 'look' | null>, string> = { me: 'Mejorarte', reset: 'Empezar de cero', board: 'Tablón', help: 'Cómo se juega', bug: 'Contarnos un fallo', photo: 'Foto del local' }
/** What the sheet of a room shows. */
type Side = 'main' | 'swap' | 'paint'
type Hud = { loops: number; rating: number; hype: number; drop: number; goal: { index: number; text: string; share: number; reward: number } | null; rooms: { level: number; staff: number; station: number; hire: number }[]; me: Record<Gift, number>; opening: number; next: number | null; board: number; event: string | null; city: number; night: Night | null; act: Act | null; streak: number; holding: DecorId | null; fits: boolean }
/** `&muestra=tokio` opens a finished place in that city to have a look: it is never saved. */
const demoOf = () => new URLSearchParams(location.search).get('muestra')
/** Today where the player is. */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const eventText = (g: Game) => { const e = g.event; if (!e) return null; if (e.kind === 'leon' && e.started) return `Atiende tú a ${LEON.clients} clientes en ${LEON.seconds} s`; if (e.kind === 'alpi') return `Alpi tiene un trato: todas las cajas por ${short(worth(g) * 2)}`; const h = HAPPENS[e.kind]; return `${h.title.replace(/^¡|!$/g, '')}: ${h.line.charAt(0).toLowerCase()}${h.line.slice(1)}` }
const hudOf = (g: Game): Hud => { const goal = goalOf(g); return { loops: g.loops, rating: g.rating, hype: g.hype, drop: g.drop, goal: goal && { index: g.goal, text: goal.text, share: Math.min(1, goal.share(g)), reward: goal.reward }, rooms: g.rooms.map((r, i) => ({ level: r.level, staff: r.staff, station: r.level && r.level < TOP_LEVEL ? stationCost(g, i) : Infinity, hire: r.level && r.staff < TOP_LEVEL ? staffCost(g, i) : Infinity })), me: { legs: g.me.legs, arms: g.me.arms, magnet: g.me.magnet }, opening: g.opening, next: nextPlace(g), board: g.goal < ORDERS_FROM ? -1 : g.orders.filter(o => orderShare(g, o) >= 1).length + PRIZES.filter((_, k) => prizeReady(g, k)).length, event: eventText(g), city: g.city, night: g.night && { ...g.night }, act: g.act, streak: g.streak, holding: g.holding, fits: g.holding !== null && decorOk(g, g.holding, dropSpot(g)) } }
const GIFTS: { id: Gift; name: string; line: (n: number) => string }[] = [
  { id: 'legs', name: 'Piernas', line: () => 'Andas más rápido' }, { id: 'arms', name: 'Brazos', line: n => `Llevas ${2 + n} cajas a la vez` }, { id: 'magnet', name: 'Imán', line: () => 'Coges el dinero desde más lejos' },
]
const seconds = (n: number) => n.toFixed(1).replace('.', ',')
const Up = () => <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 1 11 6.5H8V11H4V6.5H1z" fill="currentColor" /></svg>
const Speaker = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 9.5v5H7l5 4v-13l-5 4z" fill="currentColor" />{on ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.3a8 8 0 0 1 0 11.4" /> : <path d="m16 9.5 5 5m0-5-5 5" />}</svg>
const KEYS: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }
const REACH = 46

/** Losing the 3D or taking the game back from another window starts the screen again from the save. */
export default function Local({ onExit }: { onExit: () => void }) { const [turn, setTurn] = useState(0); return <Place key={turn} onExit={onExit} onAgain={() => setTurn(n => n + 1)} /> }
function Place({ onExit, onAgain }: { onExit: () => void; onAgain: () => void }) {
  const host = useRef<HTMLDivElement>(null), over = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null), audio = useRef<Sound | null>(null), tags = useRef<(HTMLButtonElement | null)[]>([]), door = useRef<HTMLDivElement>(null), stick = useRef<HTMLDivElement>(null)
  const [demo] = useState(demoOf), [found0] = useState(() => demo !== null ? { game: sample(demo), how: 'saved' as const } : openSave(localStorage)), [id] = useState(() => `${Date.now()}-${Math.random()}`)
  const [stopped, setStopped] = useState<'lost' | 'taken' | null>(null), halt = useRef(false)
  const save = useCallback((g: Game, copy = false) => { if (demo === null && !halt.current && !writeSave(localStorage, id, g, copy)) { halt.current = true; setStopped('taken') } }, [demo, id])
  const [first] = useState(() => found0.game ?? createLocal(1 + Math.floor(Math.random() * 1e6))), game = useRef(first), input = useRef({ x: 0, z: 0 }), held = useRef(new Set<string>()), bannerId = useRef(0), notes = useRef<Note[]>([])
  const [hud, setHud] = useState(() => hudOf(first)), [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [open, setOpen] = useState<number | null>(null), [panel, setPanel] = useState<Panel>(null), [side, setSide] = useState<Side>('main'), [heard, setHeard] = useState({ music: false, effects: false }), [banner, setBanner] = useState<{ id: number; title: string; line: string } | null>(null)
  const refresh = useCallback(() => setHud(hudOf(game.current)), [])
  // One sign at a time: the next one waits, and with a lot to say the oldest is dropped.
  const signs = useRef<{ title: string; line: string }[]>([]), showing = useRef(0)
  const nextSign = useCallback(() => { const n = signs.current.shift(); if (!n) { showing.current = 0; setBanner(null); return } setBanner({ id: ++bannerId.current, ...n }); showing.current = window.setTimeout(nextSign, signs.current.length ? 1900 : 2600) }, [])
  const announce = useCallback((title: string, line: string) => { signs.current.push({ title, line }); if (signs.current.length > 3) signs.current.shift(); if (!showing.current) nextSign() }, [nextSign])
  useEffect(() => () => { clearTimeout(showing.current); showing.current = 0 }, [])
  const note = useCallback((x: number, y: number, z: number, text: string, color = '#d9ff6b', size = 24) => { notes.current.push({ x, y, z, t: 0, text, color, size }); if (notes.current.length > 14) notes.current.shift() }, [])

  /* The place waits while something covers it: a panel, the clothes or the paint. */
  const choosing = panel === 'look' ? 'me' : open !== null && side === 'paint' ? open : null, waiting = useRef(false)
  useEffect(() => { waiting.current = choosing !== null || panel !== null || stopped !== null; if (waiting.current) { held.current.clear(); input.current = { x: 0, z: 0 } } scene.current?.focus(choosing) }, [choosing, panel, ready, stopped])

  const [disc, setDisc] = useState<string | null>(null), found = useCallback((id: string) => { setDisc(id); window.setTimeout(() => setDisc(now => now === id ? null : now), 3800) }, [])

  useEffect(() => {
    const el = host.current, ink = over.current?.getContext('2d'); if (!el || !ink) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, view = createScene(el, calm, () => { save(game.current); halt.current = true; setStopped('lost'); window.reportError?.(new Error('EL LOCAL: se ha perdido el contexto 3D')) })
    if (!view) { setFailed(true); return }
    scene.current = view; const sounds = audio.current = new Sound(); setHeard(sounds.heard); if (demo === null) takeTurn(localStorage, id); let frame = 0, last = performance.now(), hudAt = 0, saveAt = last, live = true, started = false, clock = 0, saves = 0
    void view.ready.then(() => { if (live) { started = true; setReady(true); if (found0.how === 'copy') announce('Partida recuperada', 'La última estaba dañada: seguimos con la copia'); else if (found0.how === 'broken') announce('Partida nueva', 'La anterior no se podía leer. La hemos guardado aparte') } })
    const size = () => { const c = over.current!, r = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(el.clientWidth * r); c.height = Math.round(el.clientHeight * r); ink.setTransform(r, 0, 0, r, 0, 0) }
    size()
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop)
      if (halt.current) return
      const g = game.current, gone = Math.max(0, (now - last) / 1000), dt = Math.min(0.1, gone); last = now; clock += dt
      // The clock only runs with somebody looking: nothing happens while loading or away.
      for (let left = started && !waiting.current ? Math.min(0.25, gone) : 0; left > 0.0001; left -= 0.05) {
        for (const e of step(g, input.current, Math.min(0.05, left))) {
          if (e.type === 'cash') { view.fly(e.place, e.amount / payAt(g, e.place)); note(g.me.x, 1.7, g.me.z, `+${short(e.amount)}`, '#d9ff6b', e.amount > payAt(g, e.place) * 6 ? 38 : 27); sounds.coin(); haptic() }
          else if (e.type === 'paid') { note(e.client.x, 1.6, e.client.z, e.client.vip ? `VIP +${short(e.amount)}` : e.tip ? `+${short(e.amount)} con propina` : `+${short(e.amount)}`, e.client.vip ? '#ffd24a' : '#f3f0e8', e.client.vip ? 30 : 18); view.cheer(e.place); if (e.client.vip) { view.party({ x: e.client.x, z: e.client.z }); sounds.win() } }
          else if (e.type === 'pick' || e.type === 'deliver') { sounds.tap(); haptic('selection') }
          else if (e.type === 'checkin') sounds.tap()
          else if (e.type === 'angry') { note(e.client.x, 1.4, e.client.z, 'Se ha ido: menos estrellas', '#ff8a96', 18); sounds.angry() }
          else if (e.type === 'tired') { const at = padOf(e.place); note(at.x, 1.9, at.z, SAYS[g.posts[e.place]].sleepy, '#bfe3ff', 17); sounds.yawn() }
          else if (e.type === 'awake') { const at = padOf(e.place); note(at.x, 1.8, at.z, `¡Arriba, ${nameOf(g.posts[e.place])}!`, '#bfe3ff', 20); view.cheer(e.place) }
          else if (e.type === 'vip') { announce(`¡${VIPS[e.client.id % VIPS.length]}!`, `Un VIP va a ${PLACES[e.client.place].name} y solo se fía de ti`); sounds.win() }
          else if (e.type === 'happen') { announce(HAPPENS[e.kind].title, e.text); if (e.kind === 'apagon') sounds.thud(); else sounds.win(); haptic('success') }
          else if (e.type === 'missed') note(g.me.x, 2.1, g.me.z, e.text, '#ff8a96', 18)
          else if (e.type === 'short') note(g.me.x, 2.1, g.me.z, 'Alpi: «Sin Loops no hay amistad»', '#ff8a96', 18)
          else if (e.type === 'solved') {
            const text = { rata: '¡Cazada!', apagon: 'Hay luz', baul: '¡Ronda de Baul!', paquete: 'Paquete abierto', leon: 'Era posible', alpi: 'Todo lleno. No preguntes', cola: '', vecino: '«Buenas noches»' }[e.kind]; note(e.at.x, 1.9, e.at.z, e.amount ? `${text} +${short(e.amount)}` : text, '#d9ff6b', 28); view.party(e.at, 40); sounds.buy(); if (e.disc) found(e.disc)
          }
          else if (e.type === 'hands') { const at = padOf(e.place); if (e.amount) note(at.x, 1.9, at.z, `+${short(e.amount)}${e.streak > 1 ? ` · racha ${e.streak}` : ''}`, '#d9ff6b', 28); if (e.score >= 0.6) { sounds.win(); view.cheer(e.place); view.party(at, e.score > 0.9 ? 30 : 12) } else sounds.fail() }
          else if (e.type === 'night') { const n = NIGHTS.find(n => n.id === e.id)!; announce(e.won ? `¡${n.name} superada!` : e.noisy ? 'Han llamado a la policía' : 'Casi', e.won ? `${e.first ? `${n.trophy}, para la entrada. ` : ''}+${short(e.amount)} Loops` : 'Cuando quieras, otra vez'); if (e.disc) found(e.disc); if (e.won) { sounds.riser(); view.party(undefined, 160) } else sounds.fail(); haptic('success') }
          else if (e.type === 'open') { announce(`¡${PLACES[e.place].name} abierto!`, `Nuevos clientes, y ${PART[PLACES[e.place].id as keyof typeof PART]} en la mezcla`); sounds.thud(); view.party(openPadOf(e.place), 90); haptic('success') }
          else if (e.type === 'goal') { if (e.reward) note(g.me.x, 2.3, g.me.z, `${e.met > 1 ? `${e.met} objetivos` : 'Hecho'} +${short(e.reward)}`, '#d9ff6b', 28); sounds.buy(); view.party(g.me, 16); if (e.index === GOALS.length - 1) announce('Local legendario', 'No queda nada por mejorar. Ahora, a disfrutarlo') }
        }
      }
      notes.current = notes.current.filter(n => (n.t += dt / 1.15) < 1)
      sounds.drop = g.drop > 0; sounds.city = cityOf(g).id; g.rooms.forEach((r, i) => { if (r.level) sounds.rooms.add(PLACES[i].id); else sounds.rooms.delete(PLACES[i].id) })
      view.render(g, dt); if (started) drawBubbles(ink, el.clientWidth, el.clientHeight, g, view, notes.current, clock, calm)
      const rows = rowsOf(g), w = el.clientWidth, h = el.clientHeight
      PLACES.forEach((p, i) => { const t = tags.current[i]; if (!t) return; const at = view.spot(-p.side * (CENTER - 0.4), 2.25, -p.row * ROW - 3.2), mine = Math.abs(g.me.z + p.row * ROW - 0.2) < 2.2, seen = p.row < rows && g.rooms[i].level > 0 && (at.y > 140 || mine) && at.y < h - 130 && at.x > -50 && at.x < w + 50; t.style.transform = `translate3d(${Math.max(66 + p.name.length * 4, Math.min(w - 66 - p.name.length * 4, at.x)).toFixed(1)}px,${Math.max(156, at.y).toFixed(1)}px,0) translate(-50%,-50%)`; t.style.visibility = seen ? 'visible' : 'hidden' })
      const next = nextPlace(g); if (door.current && next !== null) { const pad = openPadOf(next), at = view.spot(pad.x, 0, pad.z - 0.95); door.current.style.transform = `translate3d(${Math.max(92, Math.min(w - 92, at.x)).toFixed(1)}px,${at.y.toFixed(1)}px,0) translate(-50%,-50%)`; door.current.style.visibility = at.y > 110 && at.y < h + 20 && at.x > 10 && at.x < w - 10 ? 'visible' : 'hidden' }
      if (now - hudAt > 140) { hudAt = now; refresh(); el.dataset.at = `${g.me.x.toFixed(2)},${g.me.z.toFixed(2)}` }
      if (now - saveAt > 4000) { saveAt = now; save(g, ++saves % 30 === 0) }
    }
    frame = requestAnimationFrame(loop)
    const observer = new ResizeObserver(() => { view.resize(); size() }); observer.observe(el)
    const keys = (e: KeyboardEvent) => { if (!(e.code in KEYS) || e.ctrlKey || e.metaKey || waiting.current || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return; if (e.type === 'keydown') { held.current.add(e.code); e.preventDefault() } else held.current.delete(e.code); let x = 0, z = 0; held.current.forEach(k => { x += KEYS[k][0]; z += KEYS[k][1] }); const l = Math.hypot(x, z) || 1; input.current = { x: x / l, z: z / l } }
    const still = () => { held.current.clear(); input.current = { x: 0, z: 0 } }
    const visibility = () => { cancelAnimationFrame(frame); if (document.hidden) { still(); save(game.current); sounds.rest() } else { sounds.wake(); last = performance.now(); frame = requestAnimationFrame(loop) } }, leave = () => save(game.current), other = (e: StorageEvent) => { if (demo === null && e.key === TURN_KEY && e.newValue !== id) { halt.current = true; sounds.rest(); setStopped('taken') } }
    window.addEventListener('storage', other)
    window.addEventListener('keydown', keys); window.addEventListener('keyup', keys); window.addEventListener('blur', still); document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', leave)
    return () => { window.removeEventListener('storage', other); live = false; cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener('keydown', keys); window.removeEventListener('keyup', keys); window.removeEventListener('blur', still); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', leave); leave(); view.dispose(); sounds.dispose(); scene.current = null }
  }, [announce, demo, found, found0, id, note, refresh, save])

  /* A thumb anywhere on the place becomes the stick. */
  const thumb = useRef<{ id: number; x: number; y: number } | null>(null)
  const show = (x: number, y: number, dx: number, dy: number, on: boolean) => { const s = stick.current; if (!s) return; s.style.opacity = on ? '1' : '0'; s.style.left = `${x}px`; s.style.top = `${y}px`; (s.firstElementChild as HTMLElement).style.transform = `translate(${dx}px,${dy}px)` }
  const down = (e: PointerEvent) => { if (thumb.current) return; e.currentTarget.setPointerCapture(e.pointerId); const r = host.current!.getBoundingClientRect(); thumb.current = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top }; setOpen(null); setSide('main'); show(thumb.current.x, thumb.current.y, 0, 0, true) }
  const drag = (e: PointerEvent) => {
    const t = thumb.current; if (!t || t.id !== e.pointerId) return
    const r = host.current!.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; let dx = px - t.x, dy = py - t.y; const d = Math.hypot(dx, dy)
    // The base follows the thumb, so turning round never needs a long trip.
    if (d > REACH) { t.x = px - dx / d * REACH; t.y = py - dy / d * REACH; dx *= REACH / d; dy *= REACH / d }
    show(t.x, t.y, dx, dy, true); const f = Math.min(1, Math.max(0, d - 5) / 26), l = d || 1; input.current = { x: dx / Math.min(l, REACH) * f, z: dy / Math.min(l, REACH) * f }
  }
  const lift = (e: PointerEvent) => { if (thumb.current?.id !== e.pointerId) return; thumb.current = null; input.current = { x: 0, z: 0 }; show(0, 0, 0, 0, false) }

  const bought = (place: number | null) => { audio.current?.buy(); haptic(); if (place !== null) { scene.current?.cheer(place); scene.current?.party(padOf(place), 14) } refresh(); save(game.current) }
  const doStation = (i: number) => { const g = game.current, before = g.rooms[i].level; if (!upgradeStation(g, i)) return; const after = before + 1; bought(i); if (stageAt(after) > stageAt(before)) { audio.current?.win(); announce(`${PLACES[i].name} · nivel ${after}`, PLACES[i].extras[stageAt(after) - 1]) } else if (i >= FIRST && slotsAt(after) > slotsAt(before)) announce(`${PLACES[i].name} · nivel ${after}`, `Ya caben ${slotsAt(after)} clientes`) }
  const doStaff = (i: number) => { const g = game.current, isNew = !g.rooms[i].staff; if (!upgradeStaff(g, i)) return; bought(i); if (isNew) { audio.current?.win(); announce(`¡${nameOf(g.posts[i])} se une!`, `«${SAYS[g.posts[i]].hello}». Ahora ${PLACES[i].job}`) } }
  const doGift = (k: Gift) => { if (upgradeMe(game.current, k)) bought(null) }
  const doDrop = () => { if (!startDrop(game.current)) return; audio.current?.riser(); scene.current?.party(undefined, 120); announce('¡DROP!', `Todos cobran el triple ${dropTime(game.current)} segundos`); haptic('success'); refresh() }
  const [tab, setTab] = useState<Tab>('orders')
  const doOrder = (k: number) => { const got = handOrder(game.current, k); if (!got) return; if (got.disc) { found(got.disc); audio.current?.win() } bought(null) }
  const doPrize = (k: number) => { if (takePrize(game.current, k)) bought(null) }
  const doDecor = (id: DecorId) => { if (buyDecor(game.current, id)) { bought(null); audio.current?.win() } }
  const doTour = () => { if (!goOnTour(game.current)) return; const city = cityOf(game.current); audio.current?.riser(); setPanel(null); setOpen(null); bought(null); announce(`¡Hola, ${city.name}!`, city.rule) }
  const doNight = (id: NightId) => { if (!startNight(game.current, id)) return; const n = NIGHTS.find(n => n.id === id)!; setPanel(null); setOpen(null); audio.current?.riser(); announce(n.name, n.line); refresh() }
  const doDaily = () => { const g = game.current; if (!startDaily(g, today()) || !g.night) return; const n = NIGHTS.find(n => n.id === g.night!.id)!; setPanel(null); setOpen(null); audio.current?.riser(); announce('La noche de hoy', `${n.name}. ${TWISTS[g.night.twist!].line}`); refresh() }
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null), photoText = useRef('')
  const doPhoto = () => { const g = game.current, view = scene.current; if (!view) return; const city = cityOf(g), rooms = g.rooms.filter(r => r.level).length, stars = g.rating.toFixed(1).replace('.', ','); photoText.current = `Mi club en ${city.name}: ${rooms} salas y ${stars} estrellas. ¿Y el tuyo?`; void document.fonts.load("40px 'Edificio Anton'").then(() => { setPicture(drawPhoto(view.shot(), { city: city.name, title: `${rooms} salas · ${stars} estrellas`, line: `${g.done.served} ${g.done.served === 1 ? 'cliente' : 'clientes'} · ${g.discs.length} discos · ${g.done.tours ? `${g.done.tours} ${g.done.tours === 1 ? 'gira' : 'giras'}` : 'sin salir de gira'}`, trophies: NIGHTS.filter(n => g.wins[n.id]).slice(0, 3).map(n => n.trophy) })); setPanel('photo') }) }
  const doMove = (id: DecorId) => { if (holdDecor(game.current, id)) { setPanel(null); refresh() } }
  const doPut = () => { if (putDecor(game.current)) { bought(null); scene.current?.party(undefined, 20) } }
  /* The phone's Back and Escape undo one step at a time: what is carried, the page of the panel, the panel. */
  const stepBack = () => { if (hud.holding) { holdDecor(game.current, null); refresh() } else if (panel !== null && ['reset', 'look', 'help', 'bug', 'photo'].includes(panel)) setPanel('me'); else if (panel) setPanel(null); else if (side !== 'main') setSide('main'); else setOpen(null) }
  const inside = !!hud.holding || panel !== null || open !== null; useBackStep(inside, stepBack)
  useEffect(() => { if (!inside) return; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') stepBack() }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key) })
  const doSwap = (i: number, k: number) => { if (!swapStaff(game.current, i, k)) return; bought(i); scene.current?.cheer(k); setSide('main') }
  const doReset = () => { game.current = createLocal(1 + Math.floor(Math.random() * 1e6)); save(game.current); setPanel(null); setOpen(null); refresh() }
  const hear = (v: { music: boolean; effects: boolean }) => { const a = audio.current; if (!a) return; a.set(v); setHeard(v); a.tap() }, sound = heard.music || heard.effects
  const leaveGame = () => { if (demo !== null) { const u = new URL(location.href); u.searchParams.delete('muestra'); history.replaceState(history.state, '', u) } onExit() }
  /* A panel takes the focus, keeps it and gives it back. */
  const box = useRef<HTMLElement>(null), modal = panel !== null && panel !== 'look'
  useEffect(() => {
    if (!modal) return; const before = document.activeElement as HTMLElement | null; box.current?.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => { if (e.key !== 'Tab' || !box.current) return; const all = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea,a[href]')]; if (!all.length) return; const at = document.activeElement, first = all[0], last = all[all.length - 1]; if (e.shiftKey ? at === first || at === box.current : at === last) { e.preventDefault(); (e.shiftKey ? last : first).focus() } }
    window.addEventListener('keydown', key); return () => { window.removeEventListener('keydown', key); if (before?.isConnected) before.focus({ preventScroll: true }) }
  }, [modal])
  useEffect(() => { box.current?.scrollTo(0, 0) }, [panel, tab])

  const place = open !== null ? PLACES[open] : null, room = open !== null ? hud.rooms[open] : null, full = hud.hype >= 100, gift = GIFTS.some(k => hud.me[k.id] < GIFT_TOP && giftCost(game.current, k.id) <= hud.loops), next = hud.next !== null ? PLACES[hud.next] : null
  const stationLine = open === null || !room ? '' : open === 0 ? 'Llega gente más a menudo' : open === 1 ? `Una caja cada ${seconds(boxTime(room.level))} s → ${seconds(boxTime(room.level + 1))} s` : slotsAt(room.level + 1) > slotsAt(room.level) ? `Cabe un cliente más y pagan ${short(payAt(game.current, open, room.level + 1))}` : `Cada cliente paga ${short(payAt(game.current, open, room.level))} → ${short(payAt(game.current, open, room.level + 1))}`
  const worker = open === null ? '' : nameOf(game.current.posts[open]), pace = open === null ? 1 : paceAt(game.current, open), others = open === null || open < FIRST || !hud.rooms[open].staff ? [] : hud.rooms.flatMap((r, k) => k >= FIRST && k !== open && r.staff ? [k] : [])
  const extra = room && place ? [3, 6, 10].findIndex(n => room.level < n) : -1

  return <div className="ed-root lo-root" onContextMenu={e => e.preventDefault()} onPointerDownCapture={() => audio.current?.wake()}>
    <div ref={host} className="ed-view lo-view" role="application" aria-label="El local. Arrastra el dedo para moverte, o usa las flechas" onPointerDown={down} onPointerMove={drag} onPointerUp={lift} onPointerCancel={lift} />
    <canvas ref={over} className="lo-over" aria-hidden="true" />
    <div className="lo-shade" aria-hidden="true" />
    <div ref={stick} className="lo-stick" aria-hidden="true"><i /></div>
    {ready && <div className="lo-tags">
      {PLACES.map((p, i) => { const r = hud.rooms[i], can = Math.min(r.station, r.hire) <= hud.loops; return r.level > 0 && <button key={p.id} ref={el => { tags.current[i] = el }} type="button" className={`lo-tag${can ? ' can' : ''}`} style={{ '--tone': p.color } as CSSProperties} onClick={() => { setSide('main'); setOpen(i) }} aria-label={`${p.name}, nivel ${r.level}${can ? ', se puede mejorar' : ''}`}><b>{p.name}</b><em>{r.level}</em>{can && <span><Up /></span>}</button> })}
      {next && <div ref={door} className={`lo-door${hud.loops + hud.opening >= openCost(game.current, hud.next!) ? ' can' : ''}`} style={{ '--tone': next.color } as CSSProperties}><span>Abrir <b>{next.name}</b></span><strong><Coin />{short(Math.max(0, openCost(game.current, hud.next!) - hud.opening))}</strong></div>}
    </div>}

    <header className="ed-top">
      <button type="button" className="ed-round lo-back" onClick={leaveGame} aria-label="Salir del juego">← Juegos</button>
      <div className="ed-money"><strong aria-label={`${short(hud.loops)} Loops`}><Coin />{short(hud.loops)}</strong><small aria-label={`${hud.rating.toFixed(1).replace('.', ',')} estrellas de 5`} className="lo-stars" style={{ '--rate': hud.rating / 5 } as CSSProperties} /></div>
      <button type="button" className="ed-round" onClick={() => hear({ music: !sound, effects: !sound })} aria-pressed={sound} aria-label={sound ? 'Quitar sonido' : 'Poner sonido'}><Speaker on={sound} /></button>
      {hud.event && choosing === null && <div className="lo-event" role="status">{hud.event}</div>}
      {choosing !== null ? null : hud.night ? <Nightly n={hud.night} /> : hud.goal && <div className="ed-goal" role="status"><span>{hud.goal.text}</span>{hud.goal.reward > 0 && <b><Coin />{short(hud.goal.reward)}</b>}<i style={{ transform: `scaleX(${hud.goal.share})` }} /></div>}
    </header>
    {banner && <div key={banner.id} className="ed-banner" role="status"><strong>{banner.title}</strong><span>{banner.line}</span></div>}

    {disc && <div className="lo-found" role="status"><Sleeve disc={DISCS.find(d => d.id === disc)!} /><div><span>Disco nuevo</span><strong>{DISCS.find(d => d.id === disc)!.title}</strong><span>{DISCS.find(d => d.id === disc)!.by}</span></div></div>}

    {hud.act && open === null && !panel && ready && <Hands act={hud.act} streak={hud.streak} sound={audio.current} />}
    {hud.holding && open === null ? <div className="lo-holding"><button type="button" className="lo-chip" onClick={() => { holdDecor(game.current, null); refresh() }}>Cancelar</button><button type="button" className="ed-main" disabled={!hud.fits} onClick={doPut}>{hud.fits ? `Dejar aquí: ${DECOR.find(d => d.id === hud.holding)!.name}` : 'Aquí estorba'}</button></div>
    : place && room && open !== null ? <section className={`ed-sheet lo-sheet${side === 'paint' ? ' lo-look' : ''}`} style={{ '--tone': place.color } as CSSProperties} aria-label={place.name}>
      <button type="button" className="ed-close" onClick={() => { setOpen(null); setSide('main') }} aria-label="Cerrar">×</button>
      <h2>{place.name}</h2>
      {side === 'main' ? <><div className="lo-card"><div><h3>Puesto <em>nivel {room.level}</em></h3><p>{room.level < TOP_LEVEL ? stationLine : 'Al máximo'}</p>{extra >= 0 && <small>Nivel {[3, 6, 10][extra]}: {place.extras[extra]}</small>}</div>
        {room.level < TOP_LEVEL && <button type="button" className="ed-main" disabled={room.station > hud.loops} onClick={() => doStation(open)} aria-label={`Mejorar puesto por ${short(room.station)}`}><Coin />{short(room.station)}</button>}</div>
      <div className="lo-card"><div><h3>{worker} <em>{room.staff ? `nivel ${room.staff}` : 'sin contratar'}</em></h3><p>{!room.staff ? `Contratado, ${place.job} cuando no estás` : room.staff >= TOP_LEVEL ? 'Al máximo' : open === 1 ? `Va más rápido y lleva ${1 + Math.floor((room.staff + 1) / 2)}` : `Tarda ${seconds(staffTime(open, room.staff) / pace)} s → ${seconds(staffTime(open, room.staff + 1) / pace)} s y aguanta más`}</p><p className="lo-trait"><span>{traitAt(game.current, open).good}</span><span className="is-bad">{traitAt(game.current, open).bad}</span></p></div>
        {room.staff < TOP_LEVEL && <button type="button" className="ed-main" disabled={room.hire > hud.loops} onClick={() => doStaff(open)} aria-label={`${room.staff ? 'Mejorar' : 'Contratar'} a ${worker} por ${short(room.hire)}`}><Coin />{short(room.hire)}</button>}</div>
      <div className="lo-pair" style={open < FIRST ? { gridTemplateColumns: '1fr' } : undefined}>{open >= FIRST && <button type="button" disabled={!others.length} onClick={() => setSide('swap')}>{others.length ? 'Cambiar de persona' : 'Contrata a dos para cambiar'}</button>}<button type="button" onClick={() => setSide('paint')}>Pintar la sala</button></div></>
      : side === 'paint' ? <><Painter paint={game.current.paint[open]} onPaint={p => { game.current.paint[open] = p; audio.current?.tap(); refresh() }} /><button type="button" className="ed-main is-wide lo-ok" onClick={() => { save(game.current); setOpen(null); setSide('main') }}>Listo</button></>
      : <><p>¿Con quién cambia {worker}? Fuera de su sala van un 15 % más despacio.</p><div className="lo-pick">{others.map(k => { const who = game.current.posts[k]; return <button key={k} type="button" onClick={() => doSwap(open, k)}><b>{nameOf(who)}</b><em>{who === open ? 'esta es su sala' : `en ${PLACES[k].name}`} · nivel {hud.rooms[k].staff}</em><small>{traitAt(game.current, k).good}. {traitAt(game.current, k).bad}</small></button> })}</div><button type="button" className="ed-link" onClick={() => setSide('main')}>Volver</button></>}
    </section> : <nav className="ed-bar lo-bar" aria-label="Controles"><div className="lo-left">
      {hud.board >= 0 && <button type="button" className={`ed-side${hud.board ? ' is-hot' : ''}`} onClick={() => setPanel('board')}><b>Tablón</b><span>{hud.board ? `${hud.board} por recoger` : 'Encargos y más'}</span></button>}
      <button type="button" className={`ed-side${gift ? ' is-hot' : ''}`} onClick={() => setPanel('me')}><b>Tú</b><span>Mejoras y ropa</span></button></div>
      <button type="button" className={`ed-drop${full ? ' is-full' : ''}`} style={{ '--fill': hud.drop > 0 ? hud.drop / dropTime(game.current) : hud.hype / 100 } as CSSProperties} disabled={!full || hud.drop > 0} onClick={doDrop} aria-label={full ? 'Soltar el DROP' : `DROP al ${Math.floor(hud.hype)} %`}><b>DROP</b><span>{hud.drop > 0 ? `${Math.ceil(hud.drop)} s` : full ? '¡Suéltalo!' : `${Math.floor(hud.hype)} %`}</span></button>
    </nav>}

    {panel === 'look' && <section className="ed-sheet lo-sheet lo-look" style={{ '--tone': '#d9ff6b' } as CSSProperties} aria-label="Tu ropa"><button type="button" className="ed-close" onClick={() => setPanel(null)} aria-label="Cerrar">×</button><h2>Tu ropa</h2><Wardrobe look={game.current.look} onLook={l => { game.current.look = l; audio.current?.tap(); refresh() }} /><button type="button" className="ed-main is-wide lo-ok" onClick={() => { save(game.current); setPanel(null) }}>Listo</button></section>}
    {panel && panel !== 'look' && <div className="ed-over" onClick={e => { if (e.target === e.currentTarget) setPanel(null) }}><section className="ed-panel lo-panel" role="dialog" aria-modal="true" ref={box} tabIndex={-1} aria-label={NAMES[panel]}>
      {(panel === 'help' || panel === 'bug' || panel === 'photo') && <><button type="button" className="ed-close" onClick={() => setPanel('me')} aria-label="Cerrar">×</button><h2>{NAMES[panel]}</h2>{panel === 'help' ? <HowTo /> : panel === 'bug' ? <Report context={`EL LOCAL · ${cityOf(game.current).name} · objetivo ${hud.goal?.index ?? 'fin'} · salas ${hud.rooms.map(r => `${r.level}/${r.staff}`).join(' ')}`} onClose={() => setPanel('me')} /> : picture && <PhotoCard picture={picture} text={photoText.current} />}</>}
      {panel === 'board' ? <><button type="button" className="ed-close" onClick={() => setPanel(null)} aria-label="Cerrar">×</button><Board g={game.current} day={today()} onDaily={doDaily} tab={tab} onTab={setTab} onOrder={doOrder} onDecor={doDecor} onPrize={doPrize} onTour={doTour} onNight={doNight} onMove={doMove} /></>
        : panel === 'me' ? <><button type="button" className="ed-close" onClick={() => setPanel(null)} aria-label="Cerrar">×</button><h2>Tú</h2><div className="lo-pair" ><button type="button" onClick={() => setPanel('look')}>Cambiarme de ropa</button><button type="button" onClick={doPhoto}>Foto del local</button></div>
        {GIFTS.map(k => { const n = hud.me[k.id], cost = giftCost(game.current, k.id); return <div key={k.id} className="lo-card"><div><h3>{k.name} <em>{n}/{GIFT_TOP}</em></h3><p>{n < GIFT_TOP ? k.line(n + 1) : k.id === 'arms' ? `Llevas ${carryOf(game.current.me)} cajas` : 'Al máximo'}</p></div>{n < GIFT_TOP && <button type="button" className="ed-main" disabled={cost > hud.loops} onClick={() => doGift(k.id)} aria-label={`Mejorar ${k.name.toLowerCase()} por ${short(cost)}`}><Coin />{short(cost)}</button>}</div> })}
        <div className="lo-pair"><button type="button" aria-pressed={heard.music} onClick={() => hear({ ...heard, music: !heard.music })}>Música: {heard.music ? 'sí' : 'no'}</button><button type="button" aria-pressed={heard.effects} onClick={() => hear({ ...heard, effects: !heard.effects })}>Efectos: {heard.effects ? 'sí' : 'no'}</button><button type="button" onClick={() => setPanel('help')}>Cómo se juega</button><button type="button" onClick={() => setPanel('bug')}>Algo falla</button></div>
        <button type="button" className="ed-link" onClick={() => setPanel('reset')}>Empezar de cero</button><small className="ed-note">Los Loops son del juego: sin valor real ni canje.</small></>
        : panel === 'reset' && <><h2>¿Empezar de cero?</h2><p>Se borra este local. Los otros Idle Studio no se tocan.</p><button type="button" className="ed-main is-wide" onClick={() => setPanel(null)}>No, seguir</button><button type="button" className="ed-link" onClick={doReset}>Sí, borrar</button></>}
    </section></div>}
    {stopped && <div className="ed-over lo-stopped"><section className="ed-panel lo-panel" role="alertdialog" aria-modal="true" aria-label={stopped === 'taken' ? 'Abierto en otra ventana' : 'Se ha parado el dibujo'}><h2>{stopped === 'taken' ? 'Abierto en otra ventana' : 'Se ha parado el dibujo'}</h2><p>{stopped === 'taken' ? 'El local está abierto en otro sitio. Este se queda quieto para no pisar la partida.' : 'El móvil ha soltado el 3D. Tu partida está guardada.'}</p><button type="button" className="ed-main is-wide" autoFocus onClick={onAgain}>{stopped === 'taken' ? 'Seguir aquí' : 'Volver a cargar'}</button><button type="button" className="ed-link" onClick={leaveGame}>Salir</button></section></div>}
    {!ready && !stopped && <div className={`ed-load${failed ? '' : ' lo-cover'}`} role="status">{failed ? <><p>Este navegador no puede dibujar en 3D.</p><button type="button" className="ed-main" onClick={onExit}>Volver</button></> : <><img src="/arcade/idle-local/el-local-cover-v1.webp" alt="" width="1080" height="1440" /><p>Abriendo el local…</p></>}</div>}
  </div>
}

/** Time, count and, with the neighbours, how loud it is. */
function Nightly({ n }: { n: Night }) {
  const info = NIGHTS.find(x => x.id === n.id)!, left = Math.max(0, Math.ceil(n.left)), loud = n.id === 'vecinos'
  return <div className={`lo-night${loud ? ' is-noise' : ''}`} role="timer"><b>{info.name}</b><span>{n.count}/{n.need} {info.count}</span><strong>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</strong><u aria-label={loud ? `Ruido al ${Math.round(n.noise)} %` : undefined}><i style={{ transform: `scaleX(${loud ? Math.min(1, n.noise / 100) : Math.min(1, n.count / n.need)})` }} /></u></div>
}
