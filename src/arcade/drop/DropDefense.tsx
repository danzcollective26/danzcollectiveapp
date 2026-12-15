import { useEffect, useRef, useState } from 'react'
import ArcadeLobby from '../ArcadeLobby'
import GameSurface from '../GameSurface'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { BOARD, DEFENSES, DIFFICULTIES, ENEMIES, MAPS, MIKE_FULL, WAVES, BRANCHES, enemyPoint, mapOf, buildDefense, callWave, upgradeDefense, createDrop, defenseStats, pauseDrop, startDrop, stepDrop, upgradeCost, useMike, type DefenseBranch, type DefenseType, type DropDifficulty, type DropState, type EnemyType } from './engine'
import './drop.css'

const TYPES: DefenseType[] = ['altavoz', 'luz', 'barrera']
/** Blender-rendered sprites (D-ART). The floor already paints the red carpet along PATH. */
const ART = '/arcade/drop/'
const DEFENSE_ART: Record<DefenseType, string> = { altavoz: 'altavoz', luz: 'estrobo', barrera: 'barrera' }
const LAST_MODE = 'danz-drop-mode-v1', RECORDS = 'danz-drop-records-v1'
const MODE_ORDER: DropDifficulty[] = ['tranquila', 'normal', 'lleno']
const MODE_ART: Record<DropDifficulty, string> = { tranquila: `${ART}waterparty.webp`, normal: `${ART}multipasao.webp`, lleno: `${ART}tentacion.webp` }
/** Best night per mode in this browser: a win beats any loss, then more aforo left, then further waves. */
type DropRecord = { won: boolean; lives: number; wave: number }
const better = (a: DropRecord, b?: DropRecord) => !b || (a.won !== b.won ? a.won : a.won ? a.lives > b.lives : a.wave > b.wave)
function readRecords(): Partial<Record<DropDifficulty, DropRecord>> { try { return JSON.parse(localStorage.getItem(RECORDS) ?? '{}') ?? {} } catch { return {} } }
function readMode(): DropDifficulty { try { const saved = localStorage.getItem(LAST_MODE); return saved === 'tranquila' || saved === 'lleno' ? saved : 'normal' } catch { return 'normal' } }
const recordLabel = (r?: DropRecord) => !r ? 'Sin jugar' : r.won ? `Récord ${r.lives} de aforo` : `Hasta oleada ${r.wave}`
const ENEMY_SIZE: Record<EnemyType, number> = { waterparty: 15, guysong: 14, tentacion: 19, hippies: 12, multipasao: 16 }

/** DROP DEFENSE: la culpa es de Mike. Tap a pad to build the selected defense or upgrade it. */
export default function DropDefense({ onBack }: { onBack: () => void }) {
  const [mode, setModeState] = useState<DropDifficulty>(readMode)
  const setMode = (id: string) => { const next = MODE_ORDER.find(m => m === id) ?? 'normal'; setModeState(next); try { localStorage.setItem(LAST_MODE, next) } catch { /* Optional preference. */ } }
  const modeRef = useRef(mode); modeRef.current = mode
  const [records, setRecords] = useState(readRecords)
  const [game, setGame] = useState<DropState>(() => createDrop(readMode()))
  const state = useRef(game)
  const [selected, setSelected] = useState<DefenseType>('altavoz')
  // Block 4: fast-forward like Bloons/Kingdom Rush. Only the clock runs faster; the engine steps stay at 50 ms.
  const [fast, setFast] = useState(false)
  const speed = useRef(1)
  speed.current = fast ? 2 : 1
  const [reduced] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const commit = (next: DropState) => { if (next !== state.current) { state.current = next; setGame(next) } }
  const running = game.phase === 'build' || game.phase === 'wave'
  const play = () => { commit(startDrop(state.current, state.current.phase === 'paused' ? state.current.difficulty : mode)); requestArcadeFullscreen() }
  const start = () => { commit(startDrop(createDrop(mode), mode)); requestArcadeFullscreen() }
  const toMenu = () => { setBranchPad(null); commit(createDrop(modeRef.current)) }
  // Save the night once it ends.
  useEffect(() => {
    if (game.phase !== 'won' && game.phase !== 'lost') return
    const result: DropRecord = { won: game.phase === 'won', lives: game.lives, wave: game.wave }
    setRecords(old => { if (!better(result, old[game.difficulty])) return old; const next = { ...old, [game.difficulty]: result }; try { localStorage.setItem(RECORDS, JSON.stringify(next)) } catch { /* Optional record. */ } return next })
  }, [game.phase, game.difficulty, game.lives, game.wave])
  const pause = () => commit(pauseDrop(state.current))

  useEffect(() => {
    if (!running) return
    let frame = 0, last = performance.now()
    const tick = (now: number) => {
      let remaining = Math.min(500, now - last) * speed.current, next = state.current; last = now
      while (remaining > 0 && (next.phase === 'build' || next.phase === 'wave')) { const step = Math.min(50, remaining); next = stepDrop(next, step); remaining -= step }
      commit(next)
      if (next.phase === 'build' || next.phase === 'wave') frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running])
  useEffect(() => {
    const hidden = () => { if (document.hidden) commit(pauseDrop(state.current)) }
    const blur = () => commit(pauseDrop(state.current))
    const key = (e: KeyboardEvent) => {
      const s = state.current
      if (s.phase === 'ready') return
      if (e.key === 'Escape') { if (s.phase === 'build' || s.phase === 'wave') commit(pauseDrop(s)); else toMenu(); return }
      const i = ['1', '2', '3'].indexOf(e.key); if (i >= 0) setSelected(TYPES[i])
      if (e.key.toLowerCase() === 'm') commit(useMike(state.current))
      if (e.key.toLowerCase() === 'n') commit(callWave(state.current))
      if (e.key.toLowerCase() === 'f') setFast(value => !value)
      if (e.code === 'Space') { e.preventDefault(); commit(s.phase === 'paused' || s.phase === 'won' || s.phase === 'lost' ? startDrop(s) : pauseDrop(s)) }
    }
    document.addEventListener('visibilitychange', hidden); window.addEventListener('blur', blur); window.addEventListener('keydown', key)
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('blur', blur); window.removeEventListener('keydown', key) }
  }, [])

  // First upgrade of a tower asks which branch to follow; later upgrades keep it.
  const [branchPad, setBranchPad] = useState<number | null>(null)
  const tap = (pad: number) => {
    const built = state.current.defenses.find(d => d.pad === pad)
    if (built && built.level === 1) { setBranchPad(pad); return }
    commit(buildDefense(state.current, pad, selected))
  }
  const chooseBranch = (branch: DefenseBranch) => { if (branchPad !== null) commit(upgradeDefense(state.current, branchPad, branch)); setBranchPad(null) }
  const branchTower = branchPad === null ? undefined : game.defenses.find(d => d.pad === branchPad)
  const mikeOn = game.mikeUntil > game.elapsed
  const over = game.phase === 'won' || game.phase === 'lost'
  const level = DIFFICULTIES[game.difficulty], map = mapOf(game)
  if (game.phase === 'ready') {
    const modes = MODE_ORDER.map(id => ({ id, name: DIFFICULTIES[id].name, badge: DIFFICULTIES[id].badge, note: `${MAPS[id].name} · ${DIFFICULTIES[id].note}`, image: MODE_ART[id], stat: recordLabel(records[id]) }))
    const d = DIFFICULTIES[mode], wins = MODE_ORDER.filter(id => records[id]?.won).length
    return <ArcadeLobby title="DROP DEFENSE" eyebrow="LA CULPA ES DE MIKE / TOWER DEFENSE" art={`${ART}cover.webp`} accent="#ff6fa8" modesLabel="Noche de DROP DEFENSE" modes={modes} mode={mode} onMode={setMode}
      summary={`${WAVES} oleadas · aforo ${d.lives} · caja ${d.money} · montaje ${d.buildMs / 1000} s`}
      event={wins > 0 ? <p className="drop-lobby-chip">🛡 {wins}/{MODE_ORDER.length} noches salvadas</p> : undefined}
      onBack={onBack}
      action={{ label: 'ABRIR PUERTAS', hint: `${d.name} · práctica local, sin DANZPOINTS`, onClick: start }}
      settings={<div className="drop-lobby-settings">
        <p className="drop-lobby-note"><b>{MAPS[mode].name}.</b> {MAPS[mode].note}</p>
        <p className="drop-lobby-note">Tu récord en esta noche: <b>{recordLabel(records[mode]).toLowerCase()}</b>.</p>
        <ul className="drop-legend" aria-label="Colados">{(Object.keys(ENEMIES) as EnemyType[]).map(t => <li key={t}><img src={`${ART}${t}.webp`} alt="" width="28" height="28"/>{ENEMIES[t].name}</li>)}</ul>
      </div>}
      help={<><h2>EL AFORO ES SAGRADO.</h2>
        <p>Los colados entran por la <b>PUERTA</b> y van a por la <b>ZONA VIP</b>. Cada uno que llega te quita uno de aforo. Si llega a cero, se acabó la noche.</p>
        <p>Elige abajo una defensa y toca una placa para montarla. Toca otra vez para mejorarla: la primera mejora te deja elegir entre dos ramas.</p>
        <p><b>CAÑÓN BAFLE:</b> un bafle convertido en cañón, mucho daño a uno. <b>MORTERO BOMBO:</b> cada golpe es una onda que daña a todos en su radio. <b>AMPLI ALAMBRADA:</b> no daña, pero frena a todo el que pasa.</p>
        <p>Cada colado frenado carga a <b>MIKE</b>. Suéltalo y lo para todo unos segundos; cada vez que lo usas sube de nivel.</p>
        <p>El <b>MULTIPASAO</b> se parte en dos hippies al caer. La <b>TENTACIÓN</b> es lenta, pero aguanta mucho.</p>
        <details><summary>TECLADO</summary><small>1, 2 y 3 eligen defensa · N llama la siguiente oleada · M suelta a Mike · F cambia a ×2 · Espacio pausa · Esc pausa y vuelve al menú.</small></details></>}/>
  }
  return <section className="drop-game" aria-label="DROP DEFENSE, la culpa es de Mike" data-phase={game.phase} data-wave={game.wave} data-money={game.money} data-lives={game.lives}>
    <header className="drop-top"><button type="button" onClick={() => running ? pause() : toMenu()} aria-label={running ? 'Pausar y ver opciones' : 'Volver al menú de DROP DEFENSE'}>← MENÚ</button><div><strong>DROP <em>DEFENSE</em></strong><span>LA CULPA ES DE MIKE</span></div><button type="button" disabled={!running && game.phase !== 'paused'} onClick={() => running ? pause() : play()}>{game.phase === 'paused' ? 'SEGUIR' : 'PAUSAR'}</button></header>
    <div className="drop-hud" aria-label="Marcador">
      <span>OLEADA<b>{Math.max(1, game.wave)}/{WAVES}</b></span>
      <span>CAJA<b>{game.money}</b></span>
      <span>AFORO<b className={game.lives <= Math.ceil(level.lives / 3) ? 'is-low' : undefined}>{game.lives}/{level.lives}</b></span>
      <span className="drop-mike-meter" aria-label={`Mike ${game.mike} de ${MIKE_FULL}`}>MIKE<i><s style={{ width: `${game.mike / MIKE_FULL * 100}%` }}/></i></span>
    </div>
    <GameSurface ratio={BOARD.w / BOARD.h} className="drop-board-slot">
      <svg className="drop-board" viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} role="img" aria-label={`Pista con ${game.defenses.length} defensas y ${game.enemies.length} colados`}>
        <image href={`${ART}${map.floor}.webp`} width={BOARD.w} height={BOARD.h} preserveAspectRatio="none"/>
        {/* Gatecrashers walk the rendered red carpet from the door to the VIP booth (PATH in engine.ts). */}
        {map.doors.map((d, i) => <text key={i} x={d.x} y={d.y} textAnchor="middle" className="drop-sign">{map.doors.length > 1 ? `PUERTA ${i + 1}` : 'PUERTA'}</text>)}
        <text x={map.vip.x} y={map.vip.y} textAnchor="middle" className="drop-sign drop-sign-vip">ZONA VIP</text>
        {map.pads.map((p, i) => {
          const d = game.defenses.find(x => x.pad === i)
          return <g key={i} className={`drop-pad${d ? ' is-built' : ''}`} transform={`translate(${p.x} ${p.y})`} role="button" tabIndex={running ? 0 : -1} aria-label={d ? `${DEFENSES[d.type].name} nivel ${d.level}${d.level < 3 ? `, mejorar por ${upgradeCost(d)}` : ''}` : `Placa ${i + 1}: montar ${DEFENSES[selected].name} por ${DEFENSES[selected].cost}`} onClick={() => tap(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i) } }}>
            <circle r="40" className="drop-pad-hit"/>
            {d && <circle r={defenseStats(d).range} className={`drop-range drop-range-${d.type}`}/>}
            {!d ? <><circle r="24" className="drop-pad-ring"/><path d="M-8 0H8M0-8V8" className="drop-pad-plus"/></> : <DefenseArt type={d.type} level={d.level} branch={d.branch} firing={!reduced && game.elapsed - d.shotAt < 160}/>}
          </g>
        })}
        {game.defenses.filter(d => d.type === 'altavoz' && d.target !== null && game.elapsed - d.shotAt < 140).map(d => {
          const target = game.enemies.find(e => e.id === d.target); if (!target) return null
          const a = map.pads[d.pad], b = enemyPoint(game, target)
          return <line key={`shot-${d.pad}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="drop-shot"/>
        })}
        {game.enemies.map(e => {
          const p = enemyPoint(game, e), big = ENEMY_SIZE[e.type], size = big * 5, top = big * 1.2 - size
          return <g key={e.id} transform={`translate(${p.x} ${p.y})`} className={`drop-enemy drop-enemy-${e.type}${e.stunUntil > game.elapsed ? ' is-stunned' : ''}`}>
            <ellipse cy={big * .8} rx={big} ry={big * .35} fill="#0009"/>
            {e.stunUntil > game.elapsed && <ellipse cy={big * .8} rx={big * 1.25} ry={big * .5} className="drop-stun"/>}
            <g className="drop-walker" style={{ animationDelay: `${-(e.id % 7) * 90}ms` }}><image href={`${ART}${e.type}.webp`} x={-size / 2} y={top} width={size} height={size}/></g>
            <rect x={-big} y={top - 2} width={big * 2} height="4" rx="2" fill="#0009"/><rect x={-big} y={top - 2} width={big * 2 * Math.max(0, e.hp / e.maxHp)} height="4" rx="2" fill="#d9ff6b"/>
          </g>
        })}
        {mikeOn && <g className="drop-mike-fx" pointerEvents="none"><rect width={BOARD.w} height={BOARD.h} fill="#2fd3e0" opacity=".12"/><text x={BOARD.w / 2} y="120" textAnchor="middle" className="drop-mike-text">¡MIKE LO PARA TODO!</text></g>}
      </svg>
    </GameSurface>
    <p className="drop-message" role="status">{game.phase === 'build' ? `${game.message} · Siguiente oleada en ${Math.ceil((game.buildEndsAt - game.elapsed) / 1000)} s` : game.message}</p>
    <div className="drop-controls">
      <div className="drop-picker" role="group" aria-label="Defensa a montar">{TYPES.map((t, i) => <button key={t} type="button" aria-pressed={selected === t} onClick={() => setSelected(t)}><svg viewBox="-50 -66 100 100" aria-hidden="true"><DefenseArt type={t} level={0} firing={false}/></svg><span>{DEFENSES[t].name}<small>{DEFENSES[t].cost} · {i + 1}</small></span></button>)}</div>
      <div className="drop-actions">
        <button type="button" className="drop-fast" aria-pressed={fast} onClick={() => setFast(value => !value)} aria-label={fast ? 'Velocidad normal' : 'Acelerar a doble velocidad'}>{fast ? '×2' : '×1'}</button>
        <button type="button" className="drop-next" disabled={game.phase !== 'build'} onClick={() => commit(callWave(state.current))}>SIGUIENTE OLEADA</button>
        <button type="button" className="drop-mike" disabled={game.phase !== 'wave' || game.mike < MIKE_FULL} onClick={() => commit(useMike(state.current))}>{game.mike >= MIKE_FULL ? `MIKE NV${game.mikeLevel} LISTO ⚡` : `MIKE NV${game.mikeLevel} · ${game.mike}/${MIKE_FULL}`}</button>
      </div>
    </div>
    {branchTower && running && <div className="drop-branch" role="dialog" aria-label={`Mejorar ${DEFENSES[branchTower.type].name}`}>
      <strong>ELIGE MEJORA · {upgradeCost(branchTower)}</strong>
      <div>{(['a', 'b'] as const).map(b => <button key={b} type="button" className={`drop-branch-${b}`} disabled={game.money < upgradeCost(branchTower)} onClick={() => chooseBranch(b)}>{BRANCHES[branchTower.type][b].name}<small>{BRANCHES[branchTower.type][b].note}</small></button>)}</div>
      <button type="button" className="drop-branch-cancel" onClick={() => setBranchPad(null)}>CANCELAR</button>
    </div>}
    {!running && <div className="drop-overlay" role="dialog" aria-label="Menú de DROP DEFENSE">
      <div className="drop-card">
        <span className="drop-kicker">{level.name} · OLEADA {Math.max(1, game.wave)}/{WAVES}</span>
        <h1>{game.phase === 'won' ? 'NOCHE SALVADA.' : game.phase === 'lost' ? 'AFORO DESBORDADO.' : 'EN PAUSA.'}</h1>
        <p>{over ? `${game.kills} colados frenados · aforo ${game.lives}/${level.lives}${game.phase === 'won' && records[game.difficulty]?.won && records[game.difficulty]?.lives === game.lives ? ' · tu récord en esta noche' : ''}` : `Aforo ${game.lives}/${level.lives} · caja ${game.money}. La noche espera.`}</p>
        <button type="button" className="drop-play" onClick={play}>{game.phase === 'paused' ? 'SEGUIR LA NOCHE' : 'OTRA NOCHE'}</button>
        <button type="button" className="drop-menu" onClick={toMenu}>{game.phase === 'paused' ? 'DEJAR LA NOCHE Y VOLVER AL MENÚ' : 'CAMBIAR DE NOCHE'}</button>
        <small className="drop-note">Práctica local. Sin DANZPOINTS.</small>
      </div>
    </div>}
  </section>
}

function DefenseArt({ type, level, firing, branch }: { type: DefenseType; level: number; firing: boolean; branch?: DefenseBranch }) {
  return <g className={`drop-art drop-art-${type}${firing ? ' is-firing' : ''}`}>
    {firing && type === 'luz' && <circle r="34" fill="#ffd0e4" opacity=".4"/>}
    {firing && type === 'altavoz' && <circle r="30" className="drop-pulse"/>}
    <image href={`${ART}${DEFENSE_ART[type]}.webp`} x="-55" y="-72" width="110" height="110"/>
    <Level n={level} color={branch === 'b' ? '#2fd3e0' : '#d9ff6b'}/>
  </g>
}
const Level = ({ n, color = '#d9ff6b' }: { n: number; color?: string }) => <g transform="translate(0 30)">{Array.from({ length: n }, (_, i) => <circle key={i} cx={(i - (n - 1) / 2) * 9} r="3.2" fill={color}/>)}</g>
