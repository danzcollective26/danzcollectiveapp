import { useBackStep } from '../backStep'
import { inRanking } from '../menuSurface'
import { ScoreRank } from '../ranking/Ranking'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import content from '../../content/collective.json'
import { parseCollective } from '../../content/collective'
import { useMusicAccess } from '../../music/useMusicAccess'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { GrooveMusic, grooveSong } from '../grooveMusic'
import GrooveSettings from '../GrooveSettings'
import type { GroovePreferences } from '../groovePreferences'
import { createNightAudio, loudness, type NightAudio } from './audio'
import { advance, beginStroke, BOARD_OF, BOSSES, choose, completes, createNight, daySeed, hardOpen, nightDay, nightKey, PAIRS, readDay, saveDay, TRACKS, dropping, DROP_MS, endStroke, fieldSize, keySlash, medalOf, MEDALS, multiplier, place, readNight, recordNight, resize, saveNight, strokeTo, TICK, trigger, UPGRADES, type Fx, type Kind, type Night, type NightMode, type NightRecord, type UpgradeId } from './engine'
import { createStage, type Blade, type Stage } from './stage3d'
import './night.css'

/**
 * VINYL CUT · Groove Ninja's main mode. You are behind the decks with the katana of the cover and the
 * crowd throws you its records. Local practice only: the record stays in this browser, no DANZPOINTS.
 */
const crewArt = parseCollective(content).snake
const FACES = crewArt.faces.filter(face => face.frames === 3).map(face => face.image), FLOWER = crewArt.headImage ?? '/arcade/brand/danz-flower.png'
const MEET: Partial<Record<Kind, readonly [string, string]>> = {
  oro: ['DORADO', 'VALE EL TRIPLE'], acople: ['¡ACOPLE!', 'ESTE NO SE CORTA'], cubata: ['CUBATA', 'CÓRTALO Y TODO VA MÁS LENTO'], maleta: ['MALETA', 'DENTRO HAY SEIS SINGLES'], maxi: ['MAXI', 'NECESITA TRES TAJOS'], flecha: ['FLECHA', 'CORTA HACIA DONDE APUNTA'],
}
const BOSS_ORDER = Object.keys(BOSSES)
const NAMES: Record<NightMode, string> = { libre: 'TEMA', hoy: 'HOY', dificil: 'DIFÍCIL' }
const SOUNDS = ['¡ZAS!', '¡CRAC!', '¡RAS!', '¡CHAS!']
const MULTI = ['', '', '', '¡TRIPLE!', '¡CUÁDRUPLE!', '¡REPÓQUER!', '¡BARRIDO!']
const ARROWS: Record<string, number> = { ArrowRight: 0, ArrowUp: Math.PI / 2, ArrowLeft: Math.PI, ArrowDown: -Math.PI / 2, d: 0, w: Math.PI / 2, a: Math.PI, s: -Math.PI / 2 }
const ICONS: Record<UpgradeId, string> = {
  filo: 'M8 40 34 10l4-2-1 5L12 43zM18 44 42 18l4-1-2 4-22 25z', aguja: 'M6 44 30 20l3 3L9 46zM30 14a9 9 0 1 1 9 9l-5-1-3-3z', cascos: 'M8 28a18 18 0 0 1 36 0v12h-9V27h4a13 13 0 0 0-26 0h4v13H8z',
  oro: 'M26 6l6 13 14 2-10 10 2 14-12-7-12 7 2-14L6 21l14-2z', barra: 'M12 8h28l-4 36H16zm5 10 1 8h16l1-8z', fiel: 'M26 44C-6 24 12 4 26 16 40 4 58 24 26 44z',
  graves: 'M8 6h36v40H8zm18 14a11 11 0 1 0 .1 0zm0 6a5 5 0 1 1-.1 0zM26 9a3 3 0 1 0 .1 0z', eco: 'M26 20a6 6 0 1 0 .1 0zM12 12a20 20 0 0 0 0 28l4-4a14 14 0 0 1 0-20zm28 0a20 20 0 0 1 0 28l-4-4a14 14 0 0 0 0-20z',
}
type Hud = { phase: Night['phase']; score: number; times: number; combo: number; energy: number; flow: number; drop: number; tema: number; progress: number; shield: number; boss: number; jam: boolean; slow: boolean; offer: string }
const hudOf = (g: Night): Hud => {
  const t = g.plan[g.tema], boss = g.boss ? g.boss.hp / g.boss.max : 0
  return { phase: g.phase, score: g.score, times: multiplier(g), combo: g.combo, energy: Math.ceil(g.energy), flow: Math.floor(g.flow / 4) * 4, drop: dropping(g) ? Math.ceil((g.dropUntil - g.time) / DROP_MS * 24) / 24 : 0, tema: g.tema, progress: Math.min(1, Math.round(g.beat / (t.phrases * 8) * 40) / 40), shield: g.shield, boss, jam: g.time < g.jam, slow: g.slowUntil > g.time, offer: g.offer.join() }
}
type Pop = { id: number; x: number; y: number; text: string; sub?: string; tone: string; tilt: number }
type Banner = { id: number; title: string; line?: string; tone: 'red' | 'gold' | 'ink'; big: boolean }
const stored = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
const store = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* Optional preference. */ } }
const number = (n: number) => n.toLocaleString('es-ES')

export default function GrooveNight({ mode, onMode, music: musicId, preferences, onPreferences, onBack, onRetro }: { mode: NightMode; onMode: (mode: NightMode) => void; music: string; preferences: GroovePreferences; onPreferences: (change: Partial<GroovePreferences>) => void; onBack: () => void; onRetro: () => void }) {
  const soft = preferences.effects === 'lite', { latency, vibration } = preferences
  const root = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), media = useRef<HTMLAudioElement>(null)
  const song = grooveSong(musicId), access = useMusicAccess(song?.id)
  const size = () => fieldSize(root.current?.clientWidth || window.innerWidth, root.current?.clientHeight || window.innerHeight)
  // A night of today that ends after midnight still belongs to the day it began.
  const day = useRef(0), records = nightKey(musicId, mode)
  const fresh = () => { const f = size(); day.current = nightDay(); return createNight(mode === 'hoy' ? daySeed(day.current) : Date.now() % 2147483646 + 1, f.w, f.h, song?.bpm ?? 120, !song, latency, mode) }
  const game = useRef<Night>(null!); if (!game.current) game.current = fresh()
  const stage = useRef<Stage | null>(null), audio = useRef<NightAudio | null>(null), track = useRef<GrooveMusic | null>(null)
  const blade = useRef<Blade & { id: number | null; trail: { x: number; y: number; at: number }[]; dist: number }>({ x: .6, y: .2, down: false, trail: [], id: null, dist: 0 })
  const [hud, setHud] = useState(() => hudOf(game.current)), [paused, setPaused] = useState(false), [count, setCount] = useState(0), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0)
  const [pops, setPops] = useState<Pop[]>([]), [banner, setBanner] = useState<Banner | null>(null), [flash, setFlash] = useState(''), [notice, setNotice] = useState(''), [tuning, setTuning] = useState(false)
  const [muted, setMuted] = useState(() => stored('danz-groove-muted') === 'true'), [result, setResult] = useState<{ before: NightRecord; after: NightRecord } | null>(null)
  const reduced = useRef(soft), timers = useRef(new Set<number>()), ids = useRef(1), live = useRef({ paused, count, muted, vibration }); live.current = { paused, count, muted, vibration }
  const seen = useRef(new Set(readNight(musicId).seen)), taught = useRef(0)

  const drop = () => { blade.current.down = false; blade.current.id = null; endStroke(game.current) }
  const pause = useCallback(() => { drop(); if (!['over', 'win'].includes(game.current.phase)) setPaused(true) }, [])
  const later = (run: () => void, ms: number) => { const t = window.setTimeout(() => { timers.current.delete(t); run() }, ms); timers.current.add(t) }
  const say = useCallback((title: string, line: string | undefined, tone: Banner['tone'], ms = 1500, big = false) => { const id = ids.current++; setBanner({ id, title, line, tone, big }); later(() => setBanner(b => b?.id === id ? null : b), ms) }, [])
  const pop = (x: number, y: number, text: string, tone: string, sub?: string) => { const id = ids.current++; setPops(list => [...list.slice(-7), { id, x: Math.max(.16, Math.min(.84, (x + 1) / 2)), y: 1 - Math.max(.12, Math.min(.84, y)), text, sub, tone, tilt: (id % 5 - 2) * 4 }]); later(() => setPops(list => list.filter(p => p.id !== id)), 750) }
  const buzz = (pattern: number | number[]) => { try { if (live.current.vibration) navigator.vibrate?.(pattern) } catch { /* Not every browser allows it. */ } }
  const blink = (name: string, ms: number) => { setFlash(name); later(() => setFlash(f => f === name ? '' : f), ms) }

  const react = (fx: Fx, g: Night) => {
    const s = audio.current; stage.current?.effect(fx, g)
    if (fx.type === 'cut') {
      const great = fx.judge === 'perfecto', gold = fx.kind === 'oro'
      s?.cut(fx.combo, { great, gold, heavy: fx.kind === 'maxi' || fx.kind === 'maleta' }, fx.x); buzz(great || gold ? 22 : 9)
      if (fx.kind === 'mini' && !great) return
      const label = great ? '¡PERFECTO!' : fx.judge === 'beat' ? '¡AL BEAT!' : fx.judge === 'limpio' ? '¡LIMPIO!' : gold ? '¡ORO!' : fx.kind === 'maxi' && fx.whole ? '¡OTRA!' : dropping(g) || fx.combo % 3 ? undefined : SOUNDS[fx.id % SOUNDS.length]
      pop(fx.x, fx.y, label ?? `+${number(fx.points)}`, great ? 'gold' : gold ? 'gold' : label ? 'red' : 'cream', label ? `+${number(fx.points)}` : undefined)
    }
    else if (fx.type === 'multi') { s?.multi(fx.count); buzz([20, 20, 35]); say(MULTI[Math.min(6, fx.count)], `${fx.count} DE UN TAJO · +${number(fx.points)}`, 'gold', 900) }
    else if (fx.type === 'miss') { s?.miss(fx.x); buzz([25, 30, 25]); pop(fx.x, .16, 'SE VA GENTE', 'ink'); blink('miss', 260) }
    else if (fx.type === 'acople') { s?.acople(fx.shield, fx.x); buzz(fx.shield ? 30 : [90, 40, 90]); if (fx.shield) pop(fx.x, fx.y, 'CASCOS', 'cream', 'SIN DAÑO'); else { blink('acople', 480); say('¡PIIIIII!', 'HAS CORTADO UN ACOPLE', 'red', 1000) } }
    else if (fx.type === 'clank') { s?.clank(); buzz(12); pop(fx.x, fx.y, '¡CLANC!', 'cream', g.boss?.open ? 'SIGUE LA LÍNEA' : 'MIRA LA FLECHA') }
    else if (fx.type === 'swish') s?.swing()
    else if (fx.type === 'ready') { s?.ready(); buzz([20, 30, 20]) }
    else if (fx.type === 'drop') { s?.drop(); buzz([60, 30, 120]); blink('drop', 500); say('¡DROP!', 'CÓRTALO TODO', 'gold', 1100, true) }
    else if (fx.type === 'cubata') { s?.drink(); say('CUBATA', 'TODO VA MÁS LENTO', 'ink', 900) }
    else if (fx.type === 'level') { s?.level(fx.times); say(`×${fx.times}`, fx.times === 5 ? 'AL MÁXIMO' : 'LA MÚSICA CRECE', 'gold', 750) }
    else if (fx.type === 'meet') { const text = MEET[fx.kind]; if (text && !seen.current.has(fx.kind)) say(text[0], text[1], fx.kind === 'acople' ? 'red' : 'ink', 1900); seen.current.add(fx.kind) }
    else if (fx.type === 'tema') { s?.tema(); say(g.plan[fx.tema].name, g.plan[fx.tema].line, 'red', 1900, true) }
    else if (fx.type === 'boss') { s?.boss(); buzz([80, 60, 80]); const boss = BOSSES[g.boss!.id]; say(boss.name, boss.line, 'red', 2100) }
    else if (fx.type === 'pair') { const pair = PAIRS[fx.id]; buzz([30, 30, 60]); later(() => { audio.current?.ready(); say(pair.name, pair.text.toUpperCase(), 'gold', 2200, true) }, 1900) }
    else if (fx.type === 'bossHit') { s?.bossHit(); buzz(50); pop(fx.x, fx.y, SOUNDS[fx.left % 4], 'gold', `+${number(fx.points)}`) }
    else if (fx.type === 'bossMiss') { s?.miss(); blink('miss', 260); say('¡TARDE!', 'SE HA CABREADO', 'red', 900) }
    else if (fx.type === 'bossDown') { s?.bossDown(); buzz([60, 40, 60, 40, 200]); blink('drop', 500); say('¡HECHO TRIZAS!', `+${number(fx.points)}`, 'gold', 1800, true) }
    else if (fx.type === 'clear') { s?.clear(); say(fx.clean ? '¡TEMA PERFECTO!' : '¡TEMAZO!', `${fx.clean ? 'NI UN DISCO AL SUELO' : 'PISTA AL ' + Math.round(g.energy) + ' %'} · +${number(fx.bonus)}`, 'gold', 2300, true) }
    else if (fx.type === 'over' || fx.type === 'win') { if (fx.type === 'win') s?.bossDown(); else s?.over(); track.current?.pause(); setBanner(null); const before = mode === 'hoy' ? { ...readNight(records), best: readDay(day.current) } : readNight(records), after = recordNight(g, before)
      // Closing the night of today also opens the hard one, but its points stay in their own table.
      if (mode === 'hoy') { saveDay(day.current, g.score); saveNight({ ...after, best: readNight(records).best }, records) } else saveNight(after, records)
      later(() => setResult({ before, after }), fx.type === 'over' ? 1300 : 300) }
  }
  const reactRef = useRef(react); reactRef.current = react

  /**
   * Starts (or resumes) whatever should be sounding. With a DANZ song the night waits for it, so records
   * fly on its beat; if the song cannot play, the house music takes over and the game never stops.
   */
  const songFrom = useRef(0), tune = useRef<{ state: 'off' | 'loading' | 'on' | 'retry'; since: number; tries: number }>({ state: 'off', since: 0, tries: 0 })
  /** The two sliders; a DANZ song also pushes with the multiplier, as the house music does. */
  const level = () => { audio.current?.volume(preferences.music, preferences.sounds); track.current?.level(loudness(preferences.music) * (.64 + hud.times * .05)) }
  const levelRef = useRef(level); levelRef.current = level
  const tried = useRef(preferences.sounds)
  useEffect(() => { levelRef.current(); if (tried.current !== preferences.sounds) { tried.current = preferences.sounds; audio.current?.pick() } }, [preferences.music, preferences.sounds, hud.times])
  const house = () => audio.current?.play(game.current.time, true, game.current.beatMs)
  /** Said on the spot, once: a silent change of music looks like a mistake. */
  const told = useRef(false)
  const noSong = () => { setNotice('El tema no ha sonado: sigues con la música de la casa.'); if (!told.current) { told.current = true; say('SIN TEMA DANZ', 'SUENA LA MÚSICA DE LA CASA', 'ink', 2400) } }
  const soundOn = () => {
    const g = game.current, t = tune.current; audio.current?.mute(live.current.muted)
    if (!song || !media.current || !access.owner || t.tries > 2) { house(); return }
    const src = access.freshSource()
    if (!src) { t.state = 'retry'; access.prepare(); house(); return }
    track.current ??= new GrooveMusic(media.current, () => {}, () => {
      // The night can outlast the song: put it on again.
      if (media.current?.ended) { songFrom.current = game.current.time; if (!live.current.paused) soundRef.current(); return }
      tune.current.state = 'retry'; tune.current.tries++; noSong(); if (!live.current.paused) house()
    })
    levelRef.current(); audio.current?.play(g.time, false, g.beatMs); t.state = 'loading'; t.since = performance.now()
    void track.current.start({ ...song, src }, g.time - songFrom.current, live.current.muted).then(ok => { if (ok) { t.state = 'on'; t.tries = 0; setNotice('') } })
  }
  const soundRef = useRef(soundOn); soundRef.current = soundOn

  useEffect(() => { if (!count || paused) return; const t = window.setTimeout(() => { setCount(count - 1); if (count === 1) soundRef.current() }, 450); return () => window.clearTimeout(t) }, [count, paused])
  // A renewed permission puts the song back; signing out takes it away at once.
  useEffect(() => { if (song && access.status === 'ready' && tune.current.state === 'retry' && !live.current.paused && !live.current.count && !['over', 'win'].includes(game.current.phase)) soundRef.current() }, [access.status, access.src, song])
  const owner = useRef(access.owner)
  useEffect(() => { if (owner.current && access.owner !== owner.current) { track.current?.destroy(); track.current = null; tune.current.state = 'off'; pause() } owner.current = access.owner }, [access.owner])
  useEffect(() => { if (song && ['signin', 'error'].includes(access.status) && tune.current.state !== 'on') noSong() }, [access.status, song])
  useEffect(() => { game.current.latency = latency }, [latency])
  // One loop for everything: fixed 10 ms rules, then one picture per frame.
  useEffect(() => {
    if (failed || !host.current || !root.current) return
    reduced.current = soft || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    const view = createStage(host.current, { faces: FACES, flower: FLOWER, reduced: reduced.current, onLost: () => {
      if (attempt >= 2) { setFailed(true); return }
      if (!['over', 'win'].includes(game.current.phase)) setPaused(true); setAttempt(attempt + 1)
    } })
    if (!view) { setFailed(true); return }
    stage.current = view; audio.current ??= createNightAudio(); levelRef.current(); if (!live.current.paused) soundRef.current()
    let still = 0
    const fit = () => { if (!root.current) return; const f = size(), g = game.current; if ((f.w > f.h) !== (g.w > g.h) && g.phase !== 'over' && g.phase !== 'win' && g.time > 0) setPaused(true); resize(g, f.w, f.h); still = 0; view.resize(root.current.clientWidth, root.current.clientHeight, f) }
    fit(); const observer = new ResizeObserver(fit); observer.observe(root.current)
    let frame = 0, last = performance.now(), acc = 0, shown = '', time = 0
    const tick = (t: number) => {
      frame = requestAnimationFrame(tick); const dt = Math.min(.1, Math.max(0, (t - last) / 1000)), g = game.current; last = t
      const loading = tune.current.state === 'loading' && t - tune.current.since < 4000, go = !live.current.paused && !live.current.count && !document.hidden && !loading; still = go ? 0 : still + dt; if (still > 2) return
      if (go) { const song = track.current?.clock(); time += dt; acc += dt * 1000 + (song == null ? 0 : Math.max(-3, Math.min(6, song - (g.time - songFrom.current)))); while (acc >= TICK) { advance(g); acc -= TICK; if (g.fx.length) for (const fx of g.fx.splice(0)) reactRef.current(fx, g) } audio.current?.sync(g.time) }
      const b = blade.current; b.trail = b.trail.filter(p => t - p.at < (reduced.current ? 60 : 130))
      audio.current?.state({ layers: multiplier(g), tema: g.tema, drop: dropping(g), muffled: !go || g.phase === 'shop' || g.phase === 'over' || g.time < g.jam, flow: g.phase === 'play' ? g.flow : 0, boss: g.boss ? BOSS_ORDER.indexOf(g.boss.id) + 1 : 0 })
      view.render(g, time, go ? dt : 0, b)
      const next = hudOf(g), key = JSON.stringify(next); if (key !== shown) { shown = key; setHud(next) }
      if (g.tema === 0 && g.phase === 'play' && !seen.current.has('vinilo') && taught.current < 2) {
        if (taught.current === 0 && g.beat > .4) { taught.current = 1; say('DESLIZA', 'CORTA LOS DISCOS ANTES DE QUE CAIGAN', 'ink', 2400) }
        else if (taught.current === 1 && g.beat > 8) { taught.current = 2; say('DE UN SOLO TAJO', 'TRES O MÁS DISCOS DAN PREMIO', 'ink', 2200) }
      }
    }
    frame = requestAnimationFrame(tick)
    if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) (window as unknown as { __night?: unknown }).__night = { get game() { return game.current }, advance, place, choose, beginStroke, strokeTo, endStroke, trigger, view, blade: blade.current }
    return () => { cancelAnimationFrame(frame); observer.disconnect(); view.dispose(); stage.current = null }
  }, [attempt, failed, soft])
  useEffect(() => { root.current?.focus({ preventScroll: true }); const pending = timers.current; return () => { audio.current?.dispose(); audio.current = null; track.current?.destroy(); track.current = null; pending.forEach(clearTimeout); pending.clear() } }, [])

  const resume = () => { requestArcadeFullscreen(); audio.current?.unlock(); setTuning(false); setPaused(false); if (['play', 'intro', 'clear'].includes(game.current.phase)) setCount(3); else soundOn() }
  useEffect(() => { if (paused) { audio.current?.stop(); track.current?.pause() } }, [paused])
  useEffect(() => { const hide = () => { if (document.hidden) pause() }; document.addEventListener('visibilitychange', hide); window.addEventListener('blur', pause); return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', pause) } }, [pause])
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (inRanking(e)) return
      const g = game.current, angle = ARROWS[e.key.length === 1 ? e.key.toLowerCase() : e.key], button = e.target instanceof HTMLButtonElement
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) { if (live.current.paused) resume(); else pause() } }
      else if (g.phase === 'shop' && ['1', '2', '3'].includes(e.key)) { e.preventDefault(); if (!live.current.paused) take(Number(e.key) - 1) }
      else if (e.code === 'Space' && !button) { e.preventDefault(); fire() }
      else if (angle !== undefined && g.phase === 'play' && !live.current.paused && !live.current.count) { e.preventDefault(); if (!e.repeat) keySlash(g, angle) }
    }
    window.addEventListener('keydown', down, true); return () => window.removeEventListener('keydown', down, true)
  }, [])
  const point = (e: { clientX: number; clientY: number }) => { const r = root.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height } }
  const start = (e: PointerEvent) => {
    if (blade.current.id !== null || (e.target as HTMLElement).closest('button,.gv-veil') || (e.pointerType === 'mouse' && e.button)) return
    audio.current?.unlock(); const p = point(e), b = blade.current; b.id = e.pointerId; b.down = true; b.x = p.x; b.y = p.y; b.dist = 0; b.trail = [{ ...p, at: performance.now() }]
    root.current?.setPointerCapture?.(e.pointerId); if (!paused && !count) beginStroke(game.current, p.x, p.y)
  }
  const move = (e: PointerEvent) => {
    const b = blade.current; if (b.id !== e.pointerId) return
    const samples = e.nativeEvent.getCoalescedEvents?.() ?? []
    for (const sample of samples.length ? samples : [e.nativeEvent]) {
      const p = point(sample); b.dist += Math.hypot(p.x - b.x, p.y - b.y); b.x = p.x; b.y = p.y; b.trail.push({ ...p, at: performance.now() }); if (b.trail.length > 60) b.trail.shift()
      if (!paused && !count) { if (!game.current.stroke) beginStroke(game.current, p.x, p.y); strokeTo(game.current, p.x, p.y) }
    }
    if (b.dist > .7) { b.dist = 0; audio.current?.swing() }
  }
  const end = (e: PointerEvent) => {
    if (blade.current.id !== e.pointerId) return
    drop(); if (tune.current.state === 'retry' && tune.current.tries === 1 && !paused && !count) soundOn() // Phones may want a touch before playing a song.
  }
  const fire = () => { if (!live.current.paused && !live.current.count) trigger(game.current) }
  const take = (i: number) => { if (choose(game.current, i)) { audio.current?.pick(); buzz(20) } }
  useBackStep(true, () => { if (paused || ['over', 'win'].includes(game.current.phase)) onBack(); else pause() })
  const restart = () => { game.current = fresh(); songFrom.current = 0; tune.current.tries = 0; told.current = false; track.current?.pause(); setResult(null); setBanner(null); setPops([]); setNotice(''); setPaused(false); setCount(0); requestArcadeFullscreen(); soundOn() }
  const toggle = () => { const next = !muted; setMuted(next); audio.current?.mute(next); track.current?.mute(next); store('danz-groove-muted', String(next)) }

  if (failed) return <div className="gv gv-failed" role="alertdialog" aria-label="Vinyl Cut no disponible"><h2>ESTE NAVEGADOR NO PUEDE CON EL 3D</h2><p>Arcade Retro sí funciona aquí.</p><button className="gv-main" onClick={onRetro}>JUGAR ARCADE RETRO</button><button onClick={onBack}>VOLVER</button></div>
  const g = game.current, tema = g.plan[hud.tema], low = hud.energy <= 30, medal = medalOf(g.score), won = hud.phase === 'win'
  const missing = (['bronce', 'plata', 'oro'] as const).find(m => g.score < MEDALS[m])
  return <div ref={root} className="gv" tabIndex={-1} role="application" aria-label="Vinyl Cut: corta los vinilos deslizando" data-phase={hud.phase} data-paused={paused} data-tema={hud.tema + 1} data-score={hud.score} data-energy={hud.energy} data-flash={flash} data-drop={hud.drop > 0} data-low={low} data-calm={reduced.current}
    onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
    <audio ref={media} preload="none" controlsList="nodownload noremoteplayback" hidden />
    <div ref={host} className="gv-stage" /><div className="gv-edge" aria-hidden="true" />
    <div className="gv-top">
      <button type="button" className="gv-pause" aria-label="Pausar" onClick={pause}><i /><i /></button>
      <div className="gv-score"><small>{NAMES[mode]} {hud.tema + 1}/{TRACKS}</small><strong>{number(hud.score)}</strong></div>
      <div key={hud.times} className="gv-times" data-hot={hud.times > 1} aria-label={`Multiplicador por ${hud.times}`}><b>×{hud.times}</b><i style={{ '--p': hud.times === 5 ? 1 : hud.combo % 8 / 8 } as CSSProperties} /></div>
      <div className="gv-floor" role="meter" aria-label="Gente en la pista" aria-valuemin={0} aria-valuemax={100} aria-valuenow={hud.energy}><span>PISTA</span><i><b style={{ '--p': hud.energy / 100 } as CSSProperties} /></i>{hud.shield > 0 && <em title="Cascos">CASCOS {hud.shield}</em>}</div>
      <div className="gv-line" data-boss={hud.boss > 0} aria-hidden="true"><b style={{ '--p': hud.boss || hud.progress } as CSSProperties} />{hud.boss > 0 && <span>{g.boss && BOSSES[g.boss.id].name}</span>}</div>
    </div>
    {hud.phase !== 'shop' && !result && <button type="button" className="gv-drop" data-ready={hud.flow >= 100} disabled={hud.flow < 100} aria-label={hud.flow >= 100 ? 'Soltar el DROP' : `DROP cargado al ${hud.flow} %`} style={{ '--p': hud.drop || hud.flow / 100 } as CSSProperties} onPointerDown={e => { e.stopPropagation(); fire() }} onClick={fire}><b>DROP</b></button>}
    <div className="gv-pops" aria-hidden="true">{pops.map(p => <span key={p.id} data-tone={p.tone} style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, '--tilt': `${p.tilt}deg` } as CSSProperties}><b>{p.text}</b>{p.sub && <small>{p.sub}</small>}</span>)}</div>
    <div aria-live="polite">{banner && !result && !paused && hud.phase !== 'shop' && <div key={banner.id} className="gv-banner" data-tone={banner.tone} data-big={banner.big}><strong>{banner.title}</strong>{banner.line && <span>{banner.line}</span>}</div>}</div>
    {count > 0 && !paused && <div key={`c${count}`} className="gv-banner gv-count" data-tone="gold" aria-hidden="true"><strong>{count}</strong></div>}
    {hud.phase === 'shop' && !paused && <div className="gv-veil"><section className="gv-shop" role="dialog" aria-modal="true" aria-label="Elige una mejora">
      <h2>ELIGE UNA MEJORA</h2><p>Siguiente: {g.plan[hud.tema + 1]?.name}</p>
      <div>{g.offer.map((id, i) => { const pair = completes(g, id); return <button type="button" key={id} data-pair={pair} style={{ '--i': i } as CSSProperties} onClick={() => take(i)}><svg viewBox="0 0 52 52" aria-hidden="true"><path d={ICONS[id]} fillRule="evenodd" /></svg><span><b>{UPGRADES[id].name}{(g.upgrades[id] ?? 0) > 0 && ` ${(g.upgrades[id] ?? 0) + 1}`}</b><small>{UPGRADES[id].text}</small>{pair && <em>+ {UPGRADES[PAIRS[pair].of.find(u => u !== id)!].name} = {PAIRS[pair].name}. {PAIRS[pair].text}</em>}</span></button> })}</div>
    </section></div>}
    {paused && !result && tuning && <div className="gv-veil"><section className="gv-card gv-tuning" role="dialog" aria-modal="true" aria-label="Ajustes">
      <h2>AJUSTES</h2><GrooveSettings preferences={preferences} onChange={onPreferences} />
      <button autoFocus type="button" className="gv-main" onClick={() => setTuning(false)}>LISTO</button>
    </section></div>}
    {paused && !result && !tuning && <div className="gv-veil"><section className="gv-card" role="dialog" aria-modal="true" aria-label="Pausa">
      <h2>EN PAUSA</h2><p>Tema {hud.tema + 1} · {tema.name}</p>{notice && <p>{notice}</p>}
      <button autoFocus type="button" className="gv-main" onClick={resume}>SEGUIR</button>
      <div><button type="button" aria-pressed={!muted} onClick={toggle}>SONIDO {muted ? 'OFF' : 'ON'}</button><button type="button" onClick={() => setTuning(true)}>AJUSTES</button><button type="button" onClick={restart}>REINICIAR</button><button type="button" onClick={onBack}>SALIR AL MENÚ</button></div>
    </section></div>}
    {result && <div className="gv-veil"><section className="gv-card gv-over" role="dialog" aria-modal="true" aria-label="Fin de la noche" data-medal={medal ?? 'none'}>
      <img src="/arcade/groove-ninja-approved-mobile.webp" alt="" width="1086" height="1448" />
      <h2>{won ? 'NOCHE CERRADA' : 'PISTA VACÍA'}</h2>{mode !== 'libre' && <small className="gv-kind">{mode === 'hoy' ? 'NOCHE DE HOY' : 'NOCHE DIFÍCIL'}</small>}<strong className="gv-total">{number(g.score)}</strong>
      <p>{medal && <b>VINILO DE {medal.toUpperCase()} · </b>}{result.after.best > result.before.best ? '¡Récord nuevo!' : `Récord: ${number(result.after.best)}`}</p>
      <dl><div><dt>Tema</dt><dd>{hud.tema + 1}/{TRACKS}</dd></div><div><dt>Cortes</dt><dd>{g.stats.cuts}</dd></div><div><dt>Mejor combo</dt><dd>{g.best}</dd></div><div><dt>De un tajo</dt><dd>{g.stats.bestMulti || '–'}</dd></div></dl>
      {missing && <p className="gv-next">Te faltan {number(MEDALS[missing] - g.score)} para el vinilo de {missing}.</p>}
      <ScoreRank board={BOARD_OF[mode]} score={g.score} day={mode === 'hoy' ? day.current : undefined}/>
      {won && mode !== 'dificil' && hardOpen() && <button type="button" onClick={() => onMode('dificil')}>PROBAR LA NOCHE DIFÍCIL</button>}
      <button autoFocus type="button" className="gv-main" onClick={restart}>{mode === 'hoy' ? 'REPETIR LA DE HOY' : 'OTRA NOCHE'}</button><button type="button" onClick={onBack}>SALIR AL MENÚ</button>
    </section></div>}
  </div>
}
