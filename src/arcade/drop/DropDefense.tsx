import { memo, useEffect, useRef, useState } from 'react'
import ArcadeLobby from '../ArcadeLobby'
import GameSurface from '../GameSurface'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { delightMuted, setDelightMuted } from '../../feel/sounds'
import { pulse } from '../../feel/haptics'
import { BOARD, DEFENSES, DIFFICULTIES, ENEMIES, MAPS, WAVES, BRANCHES, enemyPoint, mapOf, buildDefense, callWave, upgradeDefense, createDrop, defenseStats, earlyBonus, mikeNeed, pauseDrop, sellDefense, sellValue, startDrop, stepDrop, upgradeCost, useMike, waveQueue, type Defense, type DefenseBranch, type DefenseType, type DropDifficulty, type DropEvent, type DropState, type EnemyType } from './engine'
import './drop.css'

const TYPES: DefenseType[] = ['altavoz', 'luz', 'barrera']
/** Blender-rendered sprites (D-ART, scripts/drop-art). Each night's floor already paints its path. */
const ART = '/arcade/drop/'
const DEFENSE_ART: Record<DefenseType, string> = { altavoz: 'altavoz', luz: 'estrobo', barrera: 'barrera' }
const LAST_MODE = 'danz-drop-mode-v1', RECORDS = 'danz-drop-records-v1', TUTORIAL = 'danz-drop-first-tower-v1'
const MODE_ORDER: DropDifficulty[] = ['tranquila', 'normal', 'lleno']
const MODE_ART: Record<DropDifficulty, string> = { tranquila: `${ART}waterparty.webp`, normal: `${ART}multipasao.webp`, lleno: `${ART}tentacion.webp` }
/** Best night per mode in this browser: a win beats any loss, then more aforo left, then further waves. */
type DropRecord = { won: boolean; lives: number; wave: number }
const better = (a: DropRecord, b?: DropRecord) => !b || (a.won !== b.won ? a.won : a.won ? a.lives > b.lives : a.wave > b.wave)
function readRecords(): Partial<Record<DropDifficulty, DropRecord>> { try { return JSON.parse(localStorage.getItem(RECORDS) ?? '{}') ?? {} } catch { return {} } }
function readMode(): DropDifficulty { try { const saved = localStorage.getItem(LAST_MODE); return saved === 'tranquila' || saved === 'lleno' ? saved : 'normal' } catch { return 'normal' } }
/** Stars per night: a win is one, keeping half the aforo two, 90% three. */
export const starsFor = (r: DropRecord | undefined, mode: DropDifficulty) => !r?.won ? 0 : r.lives >= DIFFICULTIES[mode].lives * .9 ? 3 : r.lives >= DIFFICULTIES[mode].lives * .5 ? 2 : 1
const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n)
const recordLabel = (r: DropRecord | undefined, mode: DropDifficulty) => !r ? 'Sin jugar' : r.won ? `${starText(starsFor(r, mode))} · ${r.lives} de aforo` : `Hasta oleada ${r.wave}`
const ENEMY_SIZE: Record<EnemyType, number> = { waterparty: 15, guysong: 14, tentacion: 19, hippies: 12, multipasao: 16 }

/** Tiny synth cues; silent when the app-wide "sonidos" preference is muted. */
let audio: AudioContext | null = null
function sfx(kind: 'build' | 'kill' | 'leak' | 'wave' | 'clear' | 'mike' | 'won' | 'lost') {
  if (typeof window === 'undefined' || delightMuted()) return
  const Ctx = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return
  try {
    audio ??= new Ctx()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
    const notes: Record<typeof kind, [number, number, OscillatorType]> = {
      build: [330, .08, 'square'], kill: [880, .05, 'triangle'], leak: [140, .25, 'sawtooth'], wave: [220, .3, 'square'],
      clear: [660, .2, 'triangle'], mike: [110, .45, 'sawtooth'], won: [784, .5, 'triangle'], lost: [98, .6, 'sawtooth'],
    }
    const [freq, length, type] = notes[kind], now = audio.currentTime
    const osc = audio.createOscillator(), gain = audio.createGain()
    osc.type = type; osc.frequency.setValueAtTime(freq, now)
    if (kind === 'wave' || kind === 'clear' || kind === 'won') osc.frequency.exponentialRampToValueAtTime(freq * 2, now + length)
    if (kind === 'leak' || kind === 'lost' || kind === 'mike') osc.frequency.exponentialRampToValueAtTime(freq / 2, now + length)
    gain.gain.setValueAtTime(.0001, now); gain.gain.exponentialRampToValueAtTime(kind === 'kill' ? .025 : .05, now + .01); gain.gain.exponentialRampToValueAtTime(.0001, now + length)
    osc.connect(gain).connect(audio.destination); osc.start(now); osc.stop(now + length + .02)
  } catch { /* Sound is optional. */ }
}

type Floater = { id: number; x: number; y: number; text: string; kind: 'cash' | 'leak'; born: number }
/** A knocked-down gatecrasher: squash, flash and confetti where it fell (art review P1). */
type Pop = { id: number; x: number; y: number; type: EnemyType; born: number }
const CONFETTI = ['#ff6fa8', '#d9ff6b', '#2fd3e0', '#ffb627', '#ff6fa8', '#2fd3e0']
/** The floor never changes during a night, so it skips the per-frame render. */
const Floor = memo(function Floor({ floor }: { floor: string }) {
  return <image href={`${ART}${floor}.webp`} width={BOARD.w} height={BOARD.h} preserveAspectRatio="none"/>
})

/** DROP DEFENSE: la culpa es de Mike. Tap a pad to build; tap a defense to see it, upgrade it or sell it. */
export default function DropDefense({ onBack }: { onBack: () => void }) {
  const [mode, setModeState] = useState<DropDifficulty>(readMode)
  const setMode = (id: string) => { const next = MODE_ORDER.find(m => m === id) ?? 'normal'; setModeState(next); try { localStorage.setItem(LAST_MODE, next) } catch { /* Optional preference. */ } }
  const modeRef = useRef(mode); modeRef.current = mode
  const [records, setRecords] = useState(readRecords)
  const [newRecord, setNewRecord] = useState(false)
  const [game, setGame] = useState<DropState>(() => createDrop(readMode()))
  const state = useRef(game)
  const [selected, setSelected] = useState<DefenseType>('altavoz')
  // Fast-forward like Bloons/Kingdom Rush. Only the clock runs faster; the engine steps stay at 50 ms.
  const [fast, setFast] = useState(false)
  const speed = useRef(1)
  speed.current = fast ? 2 : 1
  const [muted, setMuted] = useState(delightMuted)
  const [reduced] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  // Tower sheet: tapping a built defense opens it and freezes the night while you decide.
  const [sheetPad, setSheetPad] = useState<number | null>(null)
  const sheetOpen = useRef(false); sheetOpen.current = sheetPad !== null
  const [floaters, setFloaters] = useState<Floater[]>([])
  const [pops, setPops] = useState<Pop[]>([])
  const [banner, setBanner] = useState<{ text: string; until: number } | null>(null)
  const [leakFlash, setLeakFlash] = useState(0)
  const [justBuilt, setJustBuilt] = useState<{ pad: number; at: number } | null>(null)
  const floaterId = useRef(0)
  const lastCommit = useRef(0)

  /** Juice: turn engine events into floaters, flashes, banners, sound and vibration. */
  const react = (events: DropEvent[]) => {
    if (!events.length) return
    const now = performance.now(), born: Floater[] = [], fell: Pop[] = []
    let kills = 0
    for (const e of events) {
      if (e.kind === 'kill') { kills++; if (fell.length < 8) fell.push({ id: floaterId.current++, x: e.x, y: e.y, type: e.type, born: now }); if (born.length < 6) born.push({ id: floaterId.current++, x: e.x, y: e.y - 30, text: `+${e.amount}`, kind: 'cash', born: now }) }
      else if (e.kind === 'leak') { setLeakFlash(now); sfx('leak'); pulse('confirm'); born.push({ id: floaterId.current++, x: mapOf(state.current).vip.x, y: mapOf(state.current).vip.y - 30, text: '−1 AFORO', kind: 'leak', born: now }) }
      else if (e.kind === 'wave') { setBanner({ text: e.wave === WAVES ? `ÚLTIMA OLEADA` : `OLEADA ${e.wave}`, until: now + 1300 }); sfx('wave') }
      else if (e.kind === 'clear') { setBanner({ text: `¡SUPERADA! +${e.bonus}`, until: now + 1300 }); sfx('clear') }
      else if (e.kind === 'mike') sfx('mike')
      else if (e.kind === 'won') sfx('won')
      else if (e.kind === 'lost') { sfx('lost'); pulse('confirm') }
    }
    if (kills) sfx('kill')
    if (born.length) setFloaters(list => [...list.filter(f => now - f.born < 900), ...born])
    if (fell.length) setPops(list => [...list.filter(f => now - f.born < 600), ...fell])
  }
  const commit = (next: DropState, force = true) => {
    if (next === state.current) return
    state.current = next
    if (next.events?.length) react(next.events)
    const now = performance.now()
    // During the build countdown nothing moves: four renders a second are enough.
    if (!force && next.phase === 'build' && !next.events?.length && now - lastCommit.current < 250) return
    lastCommit.current = now
    setGame(next)
  }
  const running = game.phase === 'build' || game.phase === 'wave'
  const play = () => { commit(startDrop(state.current, state.current.phase === 'paused' ? state.current.difficulty : mode)); requestArcadeFullscreen() }
  const start = () => { setNewRecord(false); commit(startDrop(createDrop(mode), mode)); requestArcadeFullscreen() }
  const toMenu = () => { setSheetPad(null); setFloaters([]); setPops([]); commit(createDrop(modeRef.current)) }
  // Save the night once it ends; only a strictly better night counts as a new record.
  useEffect(() => {
    if (game.phase !== 'won' && game.phase !== 'lost') return
    const result: DropRecord = { won: game.phase === 'won', lives: game.lives, wave: game.wave }
    setRecords(old => {
      if (!better(result, old[game.difficulty])) { setNewRecord(false); return old }
      setNewRecord(true)
      const next = { ...old, [game.difficulty]: result }; try { localStorage.setItem(RECORDS, JSON.stringify(next)) } catch { /* Optional record. */ } return next
    })
  }, [game.phase, game.difficulty, game.lives, game.wave])
  const pause = () => commit(pauseDrop(state.current))

  useEffect(() => {
    if (!running) return
    let frame = 0, last = performance.now()
    const tick = (now: number) => {
      let remaining = Math.min(500, now - last) * speed.current, next = state.current; last = now
      const events: DropEvent[] = []
      // The tower sheet freezes the night: deciding an upgrade never costs aforo.
      if (!sheetOpen.current) while (remaining > 0 && (next.phase === 'build' || next.phase === 'wave')) { const step = Math.min(50, remaining); next = stepDrop(next, step); if (next.events?.length) events.push(...next.events); remaining -= step }
      if (next !== state.current) commit({ ...next, events }, false)
      if (state.current.phase === 'build' || state.current.phase === 'wave') frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])
  useEffect(() => {
    const hidden = () => { if (document.hidden) commit(pauseDrop(state.current)) }
    const blur = () => commit(pauseDrop(state.current))
    const key = (e: KeyboardEvent) => {
      const s = state.current
      if (s.phase === 'ready') return
      if (e.key === 'Escape') { if (sheetOpen.current) setSheetPad(null); else if (s.phase === 'build' || s.phase === 'wave') commit(pauseDrop(s)); else if (s.phase === 'paused') commit(startDrop(s)); else toMenu(); return }
      const i = ['1', '2', '3'].indexOf(e.key); if (i >= 0) setSelected(TYPES[i])
      if (e.key.toLowerCase() === 'm') commit(useMike(state.current))
      if (e.key.toLowerCase() === 'n') commit(callWave(state.current))
      if (e.key.toLowerCase() === 'f') setFast(value => !value)
      if (e.code === 'Space') { e.preventDefault(); commit(s.phase === 'paused' || s.phase === 'won' || s.phase === 'lost' ? startDrop(s) : pauseDrop(s)) }
    }
    document.addEventListener('visibilitychange', hidden); window.addEventListener('blur', blur); window.addEventListener('keydown', key)
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('blur', blur); window.removeEventListener('keydown', key) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Expire floaters and banners.
  useEffect(() => {
    if (!floaters.length && !banner) return
    const id = window.setTimeout(() => { const now = performance.now(); setFloaters(list => list.filter(f => now - f.born < 900)); setBanner(b => b && b.until > now ? b : null) }, 300)
    return () => window.clearTimeout(id)
  }, [floaters, banner])

  const tap = (pad: number) => {
    const built = state.current.defenses.find(d => d.pad === pad)
    if (built) { setSheetPad(pad); return }
    const next = buildDefense(state.current, pad, selected)
    if (next.defenses.length > state.current.defenses.length) {
      sfx('build'); pulse('tap'); setJustBuilt({ pad, at: performance.now() })
      try { localStorage.setItem(TUTORIAL, 'done') } catch { /* Optional. */ }
    }
    commit(next)
  }
  const sheetTower = sheetPad === null ? undefined : game.defenses.find(d => d.pad === sheetPad)
  const upgrade = (branch: DefenseBranch) => { if (sheetPad !== null) { const next = upgradeDefense(state.current, sheetPad, branch); if (next !== state.current) { sfx('build'); pulse('tap') } commit(next) } setSheetPad(null) }
  const sell = () => { if (sheetPad !== null) commit(sellDefense(state.current, sheetPad)); setSheetPad(null) }
  const mikeOn = game.mikeUntil > game.elapsed
  const over = game.phase === 'won' || game.phase === 'lost'
  const level = DIFFICULTIES[game.difficulty], map = mapOf(game), need = mikeNeed(game.mikeLevel)
  const firstTower = game.phase === 'build' && game.wave === 0 && !game.defenses.length

  if (game.phase === 'ready') {
    const modes = MODE_ORDER.map(id => ({ id, name: DIFFICULTIES[id].name, badge: DIFFICULTIES[id].badge, note: `${MAPS[id].name} · ${DIFFICULTIES[id].note}`, image: MODE_ART[id], stat: recordLabel(records[id], id) }))
    const d = DIFFICULTIES[mode], stars = MODE_ORDER.reduce((sum, id) => sum + starsFor(records[id], id), 0)
    return <ArcadeLobby title="DROP DEFENSE" eyebrow="LA CULPA ES DE MIKE / TOWER DEFENSE" art={`${ART}cover.webp`} accent="#ff6fa8" modesLabel="Noche de DROP DEFENSE" modes={modes} mode={mode} onMode={setMode}
      summary={`${MAPS[mode].name} · ${WAVES} oleadas · aforo ${d.lives} · caja ${d.money}`}
      event={stars > 0 ? <p className="drop-lobby-chip">★ {stars}/{MODE_ORDER.length * 3} estrellas</p> : undefined}
      onBack={onBack}
      action={{ label: 'ABRIR PUERTAS', hint: `${d.name} · práctica local, sin DANZPOINTS`, onClick: start }}
      settings={<div className="drop-lobby-settings">
        <p className="drop-lobby-note"><b>{MAPS[mode].name}.</b> {MAPS[mode].note}</p>
        <p className="drop-lobby-note">Tu récord en esta noche: <b>{recordLabel(records[mode], mode).toLowerCase()}</b>. Estrellas: salvar la noche ★, guardar la mitad del aforo ★★, el 90 % ★★★.</p>
        <ul className="drop-legend drop-legend-traits" aria-label="Colados">{(Object.keys(ENEMIES) as EnemyType[]).map(t => <li key={t}><img src={`${ART}${t}.webp`} alt="" width="36" height="36"/><span><b>{ENEMIES[t].name}</b>{ENEMIES[t].trait}</span></li>)}</ul>
      </div>}
      help={<><h2>EL AFORO ES SAGRADO.</h2>
        <p>Los colados entran por la <b>PUERTA</b> y van a por la <b>ZONA VIP</b>. Cada uno que llega te quita uno de aforo. Si llega a cero, se acabó la noche.</p>
        <p>Elige abajo una defensa y toca una placa <b>✚</b> para montarla. La noche no empieza hasta que montas la primera.</p>
        <p>Toca una defensa montada para ver su alcance y sus números, mejorarla o venderla por el 70 % de lo invertido. Mientras la miras, la noche se para.</p>
        <p><b>CAÑÓN BAFLE:</b> mucho daño a uno, pero el afro de los hippies y las lentejuelas de Tentación lo amortiguan. <b>MORTERO BOMBO:</b> cada golpe es una onda que daña a todos en su radio. <b>AMPLI ALAMBRADA:</b> no daña, pero frena a todo el que pasa.</p>
        <p>Cada colado que tumbas carga a <b>MIKE</b>. Suéltalo y los manda de vuelta hacia la puerta, aturdidos y tocados. Cada vez que lo usas sube de nivel y necesita más carga.</p>
        <p>Llamar la oleada antes de tiempo paga en caja los segundos que te ahorras.</p>
        <details><summary>TECLADO</summary><small>1, 2 y 3 eligen defensa · N llama la siguiente oleada · M suelta a Mike · F cambia a ×2 · Espacio pausa · Esc pausa o cierra.</small></details></>}/>
  }

  const nextWave = Math.min(WAVES, game.wave + 1)
  const preview = game.phase === 'build' ? [...new Set(waveQueue(nextWave).map(q => q.type))] : []
  const bonus = earlyBonus(game)
  const now = performance.now()
  const flashing = now - leakFlash < 500
  return <section className={`drop-game${flashing ? ' is-leak' : ''}${mikeOn && reduced ? ' is-mike-calm' : ''}`} aria-label="DROP DEFENSE, la culpa es de Mike" data-phase={game.phase} data-wave={game.wave} data-money={game.money} data-lives={game.lives} data-map={map.floor}>
    <header className="drop-top">
      <h2 className="drop-sr">DROP DEFENSE · {map.name} · {level.name}</h2>
      <button type="button" className="drop-icon" onClick={() => running ? pause() : toMenu()} aria-label={running ? 'Pausar y ver opciones' : 'Volver al menú de DROP DEFENSE'}>←</button>
      <div className="drop-hud" aria-label="Marcador">
        <span>{game.phase === 'build' ? 'PRÓXIMA' : 'OLEADA'}<b>{game.phase === 'build' ? nextWave : Math.max(1, game.wave)}<small>/{WAVES}</small></b></span>
        <span>CAJA<b><i className="drop-coin" aria-hidden="true"/>{game.money}</b></span>
        <span className={flashing ? 'is-hit' : undefined}>AFORO<b className={game.lives <= Math.ceil(level.lives / 3) ? 'is-low' : undefined}>{game.lives}<small>/{level.lives}</small></b></span>
        <span className="drop-mike-meter" aria-label={`Mike nivel ${game.mikeLevel}: ${game.mike} de ${need}`}>MIKE {game.mikeLevel}<i><s style={{ width: `${game.mike / need * 100}%` }}/></i></span>
      </div>
      <div className="drop-top-actions">
        <button type="button" className="drop-icon drop-sound" aria-pressed={!muted} aria-label={muted ? 'Activar sonido' : 'Silenciar'} onClick={() => { setDelightMuted(!muted); setMuted(!muted) }}>{muted ? '🔇' : '🔊'}</button>
        <button type="button" className="drop-icon" disabled={!running && game.phase !== 'paused'} onClick={() => running ? pause() : play()} aria-label={game.phase === 'paused' ? 'Seguir' : 'Pausar'}>{game.phase === 'paused' ? '▶' : 'II'}</button>
      </div>
    </header>
    <GameSurface ratio={BOARD.w / BOARD.h} className="drop-board-slot">
      <svg className="drop-board" viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} role="group" aria-label={`${map.name}: ${game.defenses.length} defensas y ${game.enemies.length} colados en pista`}>
        <Floor floor={map.floor}/>
        {map.doors.map((d, i) => <g key={i} className="drop-door" transform={`translate(${d.x} ${d.y})`} aria-hidden="true"><text textAnchor="middle" className="drop-sign">{map.doors.length > 1 ? `PUERTA ${i + 1}` : 'PUERTA'}</text><path d="M-8 10 L0 22 L8 10" className="drop-door-arrow"/></g>)}
        <text x={map.vip.x} y={map.vip.y} textAnchor="middle" className="drop-sign drop-sign-vip" aria-hidden="true">ZONA VIP</text>
        {map.pads.map((p, i) => {
          const d = game.defenses.find(x => x.pad === i)
          const showRange = d && (sheetPad === i || (justBuilt?.pad === i && now - justBuilt.at < 1400))
          return <g key={i} className={`drop-pad${d ? ' is-built' : ''}${firstTower ? ' is-hint' : ''}`} transform={`translate(${p.x} ${p.y})`} role="button" tabIndex={running ? 0 : -1}
            aria-label={d ? `${DEFENSES[d.type].name} nivel ${d.level}: ver, mejorar o vender` : `Placa ${i + 1}: montar ${DEFENSES[selected].name} por ${DEFENSES[selected].cost}`}
            onClick={() => tap(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i) } }}>
            <circle r="40" className="drop-pad-hit"/>
            {d && <circle r={defenseStats(d).range} className={`drop-range drop-range-${d.type}${showRange ? ' is-shown' : ''}`}/>}
            {!d ? <><circle r="24" className="drop-pad-ring"/><path d="M-8 0H8M0-8V8" className="drop-pad-plus"/></> : <DefenseArt type={d.type} level={d.level} branch={d.branch} firing={!reduced && game.elapsed - d.shotAt < 160}/>}
          </g>
        })}
        {game.defenses.filter(d => d.type === 'altavoz' && d.target !== null && game.elapsed - d.shotAt < 160).map(d => {
          const target = game.enemies.find(e => e.id === d.target); if (!target) return null
          const a = map.pads[d.pad], b = enemyPoint(game, target), t = Math.min(1, (game.elapsed - d.shotAt) / 120)
          const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, x = a.x + (b.x - a.x) * t, y = a.y - 20 + (b.y - a.y + 20) * t
          return <g key={`shot-${d.pad}`} className="drop-shot" aria-hidden="true">
            {t < 1 ? <g transform={`translate(${x} ${y}) rotate(${angle})`}>{[0, 9, 18].map(o => <path key={o} d={`M${-o} -${10 - o * .2} Q${6 - o} 0 ${-o} ${10 - o * .2}`}/>)}</g>
              : <circle cx={b.x} cy={b.y - 12} r="14" className="drop-hitring"/>}
          </g>
        })}
        {game.defenses.filter(d => d.type === 'luz' && !reduced && game.elapsed - d.shotAt < 260).map(d => {
          const a = map.pads[d.pad], r = defenseStats(d).range
          return <g key={`wave-${d.pad}-${d.shotAt}`} className="drop-boom" transform={`translate(${a.x} ${a.y})`} style={{ ['--r' as string]: r }} aria-hidden="true">
            <circle r={r} className="drop-boom-ring"/><circle r={r * .6} className="drop-boom-ring is-inner"/>
            {[0, 60, 120, 180, 240, 300].map(k => <path key={k} d={`M0 ${-r * .35}V${-r * .75}`} transform={`rotate(${k + 30})`} className="drop-boom-spark"/>)}
          </g>
        })}
        {game.enemies.map(e => {
          const p = enemyPoint(game, e), big = ENEMY_SIZE[e.type], size = big * 7.3, top = big * 0.85 - size * 0.8, head = top + size * 0.1
          return <g key={e.id} transform={`translate(${p.x} ${p.y})`} className={`drop-enemy drop-enemy-${e.type}${e.stunUntil > game.elapsed ? ' is-stunned' : ''}${e.slowUntil > game.elapsed ? ' is-slowed' : ''}`}>
            <ellipse cy={big * .8} rx={big} ry={big * .35} fill="#0009"/>
            {e.stunUntil > game.elapsed && <ellipse cy={big * .8} rx={big * 1.25} ry={big * .5} className="drop-stun"/>}
            {e.slowUntil > game.elapsed && <ellipse cy={big * .8} rx={big * 1.15} ry={big * .45} className="drop-wire"/>}
            <g className="drop-walker" style={{ animationDelay: `${-(e.id % 7) * 90}ms` }}><image href={`${ART}${e.type}.webp`} x={-size / 2} y={top} width={size} height={size}/></g>
            {e.hp < e.maxHp && <g className="drop-hp"><rect x={-big - 1} y={head - 4} width={big * 2 + 2} height="7" rx="3.5" fill="#0d0912"/><rect x={-big} y={head - 3} width={big * 2 * Math.max(0, e.hp / e.maxHp)} height="5" rx="2.5" fill={e.hp / e.maxHp > .5 ? '#d9ff6b' : e.hp / e.maxHp > .25 ? '#ffb627' : '#ff3b5c'}/></g>}
          </g>
        })}
        {pops.map(f => { const big = ENEMY_SIZE[f.type], size = big * 7.3; return <g key={f.id} transform={`translate(${f.x} ${f.y})`} className="drop-pop" aria-hidden="true">
          <g className="drop-pop-body"><image href={`${ART}${f.type}.webp`} x={-size / 2} y={big * .85 - size * .8} width={size} height={size}/></g>
          {!reduced && <g transform={`translate(0 ${-big * 1.6})`}>{CONFETTI.map((c, k) => <rect key={k} x="-3" y="-4" width="6" height="9" rx="1.5" fill={c} className="drop-confetti" style={{ ['--a' as string]: `${k * 60 + 15}deg` }}/>)}</g>}
        </g> })}
        {floaters.map(f => <text key={f.id} x={f.x} y={f.y} textAnchor="middle" className={`drop-floater drop-floater-${f.kind}`} aria-hidden="true">{f.text}</text>)}
        {mikeOn && <g className="drop-mike-fx" pointerEvents="none" aria-hidden="true"><rect width={BOARD.w} height={BOARD.h} fill="#2fd3e0" opacity=".12"/><image href={`${ART}mike.webp`} x={BOARD.w / 2 - 190} y={BOARD.h - 420} width="380" height="380" className="drop-mike-art"/><text x={BOARD.w / 2} y="120" textAnchor="middle" className="drop-mike-text">¡MIKE LO PARA TODO!</text></g>}
        {banner && <text x={BOARD.w / 2} y={BOARD.h / 2} textAnchor="middle" className="drop-banner" aria-hidden="true">{banner.text}</text>}
      </svg>
    </GameSurface>
    <div className="drop-ticker">
      <p className="drop-message">
        <span role="status">{firstTower ? 'Toca una placa ✚ para montar tu primera defensa.' : game.message}</span>
        {game.phase === 'build' && !firstTower && <span className="drop-countdown" aria-hidden="true"> · {Math.ceil((game.buildEndsAt - game.elapsed) / 1000)} s</span>}
      </p>
      {preview.length > 0 && <div className="drop-preview" aria-label={`Próxima oleada: ${preview.map(t => ENEMIES[t].name).join(', ')}`}><small>LLEGAN</small>{preview.map(t => <img key={t} src={`${ART}${t}.webp`} alt="" width="26" height="26"/>)}</div>}
    </div>
    <div className="drop-controls">
      <div className="drop-picker" role="group" aria-label="Defensa a montar">{TYPES.map((t, i) => <button key={t} type="button" aria-pressed={selected === t} disabled={game.money < DEFENSES[t].cost && selected !== t ? false : undefined} className={game.money < DEFENSES[t].cost ? 'is-short' : undefined} onClick={() => setSelected(t)}><svg viewBox="-60 -80 120 116" aria-hidden="true"><DefenseArt type={t} level={0} firing={false}/></svg><span>{DEFENSES[t].name}<small><i className="drop-coin" aria-hidden="true"/>{DEFENSES[t].cost}<kbd> · {i + 1}</kbd></small></span></button>)}</div>
      <div className="drop-actions">
        <button type="button" className="drop-fast" aria-pressed={fast} onClick={() => setFast(value => !value)} aria-label={fast ? 'Velocidad normal' : 'Acelerar a doble velocidad'}>{fast ? '×2' : '×1'}</button>
        <button type="button" className="drop-next" disabled={game.phase !== 'build' || firstTower} onClick={() => commit(callWave(state.current))} aria-label={bonus ? `Siguiente oleada, más ${bonus} de caja` : 'Siguiente oleada'}>SIGUIENTE OLEADA{bonus ? <b> +{bonus}</b> : null}</button>
        <button type="button" className="drop-mike" disabled={game.phase !== 'wave' || game.mike < need} onClick={() => commit(useMike(state.current))}>{game.mike >= need ? `MIKE NV${game.mikeLevel} LISTO ⚡` : `MIKE NV${game.mikeLevel} · ${game.mike}/${need}`}</button>
      </div>
    </div>
    {sheetTower && running && <TowerSheet tower={sheetTower} money={game.money} low={map.pads[sheetTower.pad].y > BOARD.h / 2} onUpgrade={upgrade} onSell={sell} onClose={() => setSheetPad(null)}/>}
    {!running && <div className="drop-overlay" role="dialog" aria-label="Menú de DROP DEFENSE">
      <div className="drop-card">
        <span className="drop-kicker">{map.name} · {level.name} · OLEADA {Math.max(1, game.wave)}/{WAVES}</span>
        <h1>{game.phase === 'won' ? 'NOCHE SALVADA.' : game.phase === 'lost' ? 'AFORO DESBORDADO.' : 'EN PAUSA.'}</h1>
        {game.phase === 'won' && <p className="drop-stars" aria-label={`${starsFor({ won: true, lives: game.lives, wave: game.wave }, game.difficulty)} estrellas de 3`}>{starText(starsFor({ won: true, lives: game.lives, wave: game.wave }, game.difficulty))}</p>}
        <p>{over ? `${game.kills} colados frenados · aforo ${game.lives}/${level.lives}${newRecord ? ' · ¡nuevo récord en esta noche!' : ''}` : `Aforo ${game.lives}/${level.lives} · caja ${game.money}. La noche espera.`}</p>
        <button type="button" className="drop-play" onClick={play}>{game.phase === 'paused' ? 'SEGUIR LA NOCHE' : 'OTRA NOCHE'}</button>
        <button type="button" className="drop-menu" onClick={toMenu}>{game.phase === 'paused' ? 'DEJAR LA NOCHE Y VOLVER AL MENÚ' : 'CAMBIAR DE NOCHE'}</button>
        <small className="drop-note">Práctica local. Sin DANZPOINTS.</small>
      </div>
    </div>}
  </section>
}

/** What a defense does now and after the next upgrade, in numbers. */
function statLines(d: Defense, next?: Defense) {
  const a = defenseStats(d), b = next ? defenseStats(next) : undefined
  const fmt = (v: number) => (Math.round(v * 10) / 10).toLocaleString('es-ES')
  const rows: [string, string, string | undefined][] = d.type === 'barrera'
    ? [['FRENO', `${Math.round((1 - a.slow) * 100)} %`, b && `${Math.round((1 - b.slow) * 100)} %`], ['ALCANCE', fmt(a.range), b && fmt(b.range)]]
    : [['DAÑO', fmt(a.damage), b && fmt(b.damage)], ['ALCANCE', fmt(a.range), b && fmt(b.range)], ['GOLPES/S', fmt(1000 / a.cooldown), b && fmt(1000 / b.cooldown)]]
  return rows
}

function TowerSheet({ tower, money, low, onUpgrade, onSell, onClose }: { tower: Defense; money: number; low: boolean; onUpgrade: (b: DefenseBranch) => void; onSell: () => void; onClose: () => void }) {
  const cost = upgradeCost(tower), maxed = tower.level >= 3
  const branches: DefenseBranch[] = tower.branch ? [tower.branch] : ['a', 'b']
  return <div className={`drop-sheet${low ? ' is-top' : ''}`} role="dialog" aria-label={`${DEFENSES[tower.type].name} nivel ${tower.level}`}>
    <header><strong>{DEFENSES[tower.type].name}{tower.branch ? ` · ${BRANCHES[tower.type][tower.branch].name}` : ''}</strong><span>NIVEL {tower.level}/3 · LA NOCHE ESPERA</span></header>
    {maxed ? <dl className="drop-stats">{statLines(tower).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      : <div className="drop-sheet-branches">{branches.map(b => {
        const next = { ...tower, level: (tower.level + 1) as 2 | 3, branch: b }
        return <button key={b} type="button" className={`drop-branch-${b}`} disabled={money < cost} onClick={() => onUpgrade(b)}>
          <b>{BRANCHES[tower.type][b].name}</b><small>{BRANCHES[tower.type][b].note}</small>
          <span className="drop-stats">{statLines(tower, next).map(([k, v, w]) => <span key={k}><span>{k}</span><span>{v} → <em>{w}</em></span></span>)}</span>
          <span className="drop-sheet-cost"><i className="drop-coin" aria-hidden="true"/>{cost}{money < cost ? ` · faltan ${cost - money}` : ''}</span>
        </button>
      })}</div>}
    <div className="drop-sheet-foot">
      <button type="button" className="drop-sell" onClick={onSell}>VENDER <i className="drop-coin" aria-hidden="true"/>+{sellValue(tower)}</button>
      <button type="button" className="drop-sheet-close" onClick={onClose}>CERRAR</button>
    </div>
  </div>
}

function DefenseArt({ type, level, firing, branch }: { type: DefenseType; level: number; firing: boolean; branch?: DefenseBranch }) {
  // Upgrades read on the board (art review P1): a glowing stage ring in the branch colour,
  // a second ring and a bigger rig at level 3, instead of tiny dots only.
  const color = branch === 'b' ? '#2fd3e0' : '#d9ff6b', grow = 1 + Math.max(0, level - 1) * .09
  return <g className={`drop-art drop-art-${type}${firing ? ' is-firing' : ''}${level > 1 ? ` is-lv${level}` : ''}`}>
    {level >= 2 && <ellipse cy="16" rx="50" ry="19" className="drop-stage" style={{ stroke: color, color }}/>}
    {level >= 3 && <ellipse cy="16" rx="60" ry="23" className="drop-stage is-outer" style={{ stroke: color, color }}/>}
    {firing && type === 'altavoz' && <circle r="30" className="drop-pulse"/>}
    <g transform={grow > 1 ? `scale(${grow})` : undefined}><image href={`${ART}${DEFENSE_ART[type]}.webp`} x="-62" y="-82" width="124" height="124"/></g>
    <Level n={level} color={color}/>
  </g>
}

const Level = ({ n, color = '#d9ff6b' }: { n: number; color?: string }) => n < 1 ? null : <g transform="translate(0 40)" className="drop-level">{Array.from({ length: n }, (_, i) => <path key={i} d={`M${(i - (n - 1) / 2) * 13 - 6} 3 l6 -5 l6 5`} stroke={color}/>)}</g>
