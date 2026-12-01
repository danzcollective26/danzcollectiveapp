import { useEffect, useRef, useState } from 'react'
import GameSurface from '../GameSurface'
import { requestArcadeFullscreen } from '../arcadeFullscreen'
import { BOARD, DEFENSES, ENEMIES, MIKE_FULL, PADS, PATH, START_LIVES, WAVES, buildDefense, callWave, createDrop, defenseStats, pauseDrop, pointAt, startDrop, stepDrop, upgradeCost, useMike, type DefenseType, type DropState, type EnemyType } from './engine'
import './drop.css'

const TYPES: DefenseType[] = ['altavoz', 'luz', 'barrera']
const ENEMY_COLORS: Record<EnemyType, [string, string]> = { waterparty: ['#2fd3e0', 'WP'], guysong: ['#ff6fa8', 'GS'], tentacion: ['#ba9efa', 'T'], hippies: ['#d9ff6b', 'H'], multipasao: ['#ffb627', 'M'] }
const pathD = PATH.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ')

/** DROP DEFENSE: la culpa es de Mike. Tap a pad to build the selected defense or upgrade it. */
export default function DropDefense({ onBack }: { onBack: () => void }) {
  const [game, setGame] = useState<DropState>(createDrop)
  const state = useRef(game)
  const [selected, setSelected] = useState<DefenseType>('altavoz')
  const [reduced] = useState(() => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches))
  const commit = (next: DropState) => { if (next !== state.current) { state.current = next; setGame(next) } }
  const running = game.phase === 'build' || game.phase === 'wave'
  const play = () => { commit(startDrop(state.current)); requestArcadeFullscreen() }
  const pause = () => commit(pauseDrop(state.current))

  useEffect(() => {
    if (!running) return
    let frame = 0, last = performance.now()
    const tick = (now: number) => {
      let remaining = Math.min(500, now - last), next = state.current; last = now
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
      if (e.key === 'Escape') { onBack(); return }
      const i = ['1', '2', '3'].indexOf(e.key); if (i >= 0) setSelected(TYPES[i])
      if (e.key.toLowerCase() === 'm') commit(useMike(state.current))
      if (e.key.toLowerCase() === 'n') commit(callWave(state.current))
      if (e.code === 'Space') { e.preventDefault(); const s = state.current; commit(s.phase === 'paused' || s.phase === 'ready' ? startDrop(s) : pauseDrop(s)) }
    }
    document.addEventListener('visibilitychange', hidden); window.addEventListener('blur', blur); window.addEventListener('keydown', key)
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('blur', blur); window.removeEventListener('keydown', key) }
  }, [])

  const tap = (pad: number) => commit(buildDefense(state.current, pad, selected))
  const mikeOn = game.mikeUntil > game.elapsed
  const over = game.phase === 'won' || game.phase === 'lost'
  return <section className="drop-game" aria-label="DROP DEFENSE, la culpa es de Mike" data-phase={game.phase} data-wave={game.wave} data-money={game.money} data-lives={game.lives}>
    <header className="drop-top"><button type="button" onClick={onBack} aria-label="Salir de DROP DEFENSE">← ARCADE</button><div><strong>DROP <em>DEFENSE</em></strong><span>LA CULPA ES DE MIKE</span></div><button type="button" disabled={!running && game.phase !== 'paused'} onClick={() => running ? pause() : play()}>{game.phase === 'paused' ? 'SEGUIR' : 'PAUSAR'}</button></header>
    <div className="drop-hud" aria-label="Marcador">
      <span>OLEADA<b>{Math.max(1, game.wave)}/{WAVES}</b></span>
      <span>CAJA<b>{game.money}</b></span>
      <span>AFORO<b className={game.lives <= 5 ? 'is-low' : undefined}>{game.lives}/{START_LIVES}</b></span>
      <span className="drop-mike-meter" aria-label={`Mike ${game.mike} de ${MIKE_FULL}`}>MIKE<i><s style={{ width: `${game.mike / MIKE_FULL * 100}%` }}/></i></span>
    </div>
    <GameSurface ratio={BOARD.w / BOARD.h} className="drop-board-slot">
      <svg className="drop-board" viewBox={`0 0 ${BOARD.w} ${BOARD.h}`} role="img" aria-label={`Pista con ${game.defenses.length} defensas y ${game.enemies.length} colados`}>
        <defs>
          <pattern id="drop-tiles" width="64" height="64" patternUnits="userSpaceOnUse"><rect width="64" height="64" fill="#16121d"/><rect x="2" y="2" width="60" height="60" rx="6" fill="#1d1726"/></pattern>
          <radialGradient id="drop-spot"><stop stopColor="#ff6fa8" stopOpacity=".22"/><stop offset="1" stopColor="#ff6fa8" stopOpacity="0"/></radialGradient>
        </defs>
        <rect width={BOARD.w} height={BOARD.h} fill="url(#drop-tiles)"/>
        <circle cx="140" cy="210" r="210" fill="url(#drop-spot)"/><circle cx="520" cy="660" r="230" fill="url(#drop-spot)"/>
        {/* The path is the red carpet the gatecrashers walk, from the door to the VIP booth. */}
        <path d={pathD} fill="none" stroke="#0b0910" strokeWidth="64" strokeLinejoin="round"/>
        <path d={pathD} fill="none" stroke="#7a1f3a" strokeWidth="52" strokeLinejoin="round"/>
        <path d={pathD} fill="none" stroke="#c9a14a" strokeWidth="2" strokeDasharray="6 14" strokeLinejoin="round"/>
        <text x="90" y="28" textAnchor="middle" className="drop-sign">PUERTA</text>
        <rect x="490" y="845" width="140" height="44" rx="8" fill="#1b2a12" stroke="#d9ff6b"/><text x="560" y="874" textAnchor="middle" className="drop-sign drop-sign-vip">ZONA VIP</text>
        {PADS.map((p, i) => {
          const d = game.defenses.find(x => x.pad === i)
          return <g key={i} className={`drop-pad${d ? ' is-built' : ''}`} transform={`translate(${p.x} ${p.y})`} role="button" tabIndex={running ? 0 : -1} aria-label={d ? `${DEFENSES[d.type].name} nivel ${d.level}${d.level < 3 ? `, mejorar por ${upgradeCost(d)}` : ''}` : `Placa ${i + 1}: montar ${DEFENSES[selected].name} por ${DEFENSES[selected].cost}`} onClick={() => tap(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i) } }}>
            <circle r="34" className="drop-pad-hit"/>
            {d && <circle r={defenseStats(d).range} className={`drop-range drop-range-${d.type}`}/>}
            {!d ? <><circle r="24" className="drop-pad-ring"/><path d="M-8 0H8M0-8V8" className="drop-pad-plus"/></> : <DefenseArt type={d.type} level={d.level} firing={!reduced && game.elapsed - d.shotAt < 160}/>}
          </g>
        })}
        {game.defenses.filter(d => d.type === 'altavoz' && d.target !== null && game.elapsed - d.shotAt < 140).map(d => {
          const target = game.enemies.find(e => e.id === d.target); if (!target) return null
          const a = PADS[d.pad], b = pointAt(target.distance)
          return <line key={`shot-${d.pad}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="drop-shot"/>
        })}
        {game.enemies.map(e => {
          const p = pointAt(e.distance), [color, label] = ENEMY_COLORS[e.type], big = e.type === 'tentacion' ? 20 : e.type === 'hippies' ? 12 : 15
          return <g key={e.id} transform={`translate(${p.x} ${p.y})`} className={`drop-enemy${e.stunUntil > game.elapsed ? ' is-stunned' : ''}`}>
            <ellipse cy={big * .8} rx={big} ry={big * .35} fill="#0007"/>
            <circle r={big} fill={color} stroke="#0d0b12" strokeWidth="3"/>
            <text y="5" textAnchor="middle" className="drop-enemy-label">{label}</text>
            <rect x={-big} y={-big - 9} width={big * 2} height="4" rx="2" fill="#0009"/><rect x={-big} y={-big - 9} width={big * 2 * Math.max(0, e.hp / e.maxHp)} height="4" rx="2" fill="#d9ff6b"/>
          </g>
        })}
        {mikeOn && <g className="drop-mike-fx" pointerEvents="none"><rect width={BOARD.w} height={BOARD.h} fill="#2fd3e0" opacity=".12"/><text x={BOARD.w / 2} y="120" textAnchor="middle" className="drop-mike-text">¡MIKE LO PARA TODO!</text></g>}
      </svg>
    </GameSurface>
    <p className="drop-message" role="status">{game.phase === 'build' ? `${game.message} · Siguiente oleada en ${Math.ceil((game.buildEndsAt - game.elapsed) / 1000)} s` : game.message}</p>
    <div className="drop-controls">
      <div className="drop-picker" role="group" aria-label="Defensa a montar">{TYPES.map((t, i) => <button key={t} type="button" aria-pressed={selected === t} onClick={() => setSelected(t)}><svg viewBox="-30 -30 60 60" aria-hidden="true"><DefenseArt type={t} level={1} firing={false}/></svg><span>{DEFENSES[t].name}<small>{DEFENSES[t].cost} · {i + 1}</small></span></button>)}</div>
      <div className="drop-actions">
        <button type="button" className="drop-next" disabled={game.phase !== 'build'} onClick={() => commit(callWave(state.current))}>SIGUIENTE OLEADA</button>
        <button type="button" className="drop-mike" disabled={game.phase !== 'wave' || game.mike < MIKE_FULL} onClick={() => commit(useMike(state.current))}>{game.mike >= MIKE_FULL ? 'MIKE LISTO ⚡' : `MIKE ${game.mike}/${MIKE_FULL}`}</button>
      </div>
    </div>
    {!running && <div className="drop-overlay" role="dialog" aria-label="Menú de DROP DEFENSE">
      <div className="drop-card">
        <span className="drop-kicker">ARCADANZ · TOWER DEFENSE</span>
        <h1>{game.phase === 'won' ? 'NOCHE SALVADA.' : game.phase === 'lost' ? 'AFORO DESBORDADO.' : game.phase === 'paused' ? 'EN PAUSA.' : 'DROP DEFENSE.'}</h1>
        <p>{over ? `${game.kills} colados frenados · oleada ${game.wave}/${WAVES}` : 'Los colados entran por la puerta y van a por la zona VIP. Monta altavoces, luces y barreras en las placas, mejóralas tocándolas otra vez y suelta a Mike cuando se ponga feo.'}</p>
        <ul className="drop-legend">{(Object.keys(ENEMIES) as EnemyType[]).map(t => <li key={t}><i style={{ background: ENEMY_COLORS[t][0] }}/>{ENEMIES[t].name}</li>)}</ul>
        <button type="button" className="drop-play" onClick={play}>{game.phase === 'paused' ? 'SEGUIR LA NOCHE' : over ? 'OTRA NOCHE' : 'ABRIR PUERTAS'}</button>
        <small className="drop-note">Práctica local. Sin DANZPOINTS.</small>
      </div>
    </div>}
  </section>
}

function DefenseArt({ type, level, firing }: { type: DefenseType; level: number; firing: boolean }) {
  if (type === 'altavoz') return <g className="drop-art"><rect x="-17" y="-22" width="34" height="44" rx="5" fill="#1d2329" stroke="#ffb627" strokeWidth="3"/><circle cy="-8" r="7" fill="#0b0f12" stroke="#5a6872" strokeWidth="2"/><circle cy="9" r="10" fill="#0b0f12" stroke={firing ? '#ffb627' : '#5a6872'} strokeWidth={firing ? 4 : 2}/><Level n={level}/></g>
  if (type === 'luz') return <g className="drop-art">{firing && <circle r="30" fill="#fff3c4" opacity=".35"/>}<path d="M-16 14H16L10-4H-10Z" fill="#2a2333" stroke="#ff6fa8" strokeWidth="3"/><circle cy="-10" r="11" fill={firing ? '#fff3c4' : '#ff6fa8'} stroke="#0d0b12" strokeWidth="2"/><Level n={level}/></g>
  return <g className="drop-art"><path d="M-22 12V-10M22 12V-10M-22-6H22M-22 4H22" stroke="#2fd3e0" strokeWidth="4" strokeLinecap="round"/><path d="M-26 14H-18M18 14H26" stroke="#2fd3e0" strokeWidth="5" strokeLinecap="round"/><Level n={level}/></g>
}
const Level = ({ n }: { n: number }) => <g transform="translate(0 30)">{Array.from({ length: n }, (_, i) => <circle key={i} cx={(i - (n - 1) / 2) * 9} r="3.2" fill="#d9ff6b"/>)}</g>
