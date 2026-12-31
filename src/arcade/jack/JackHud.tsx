import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useBackStep } from '../backStep'
import { currentPad } from '../bafle/pad'
import type { Direction, Game } from '../../snake'
import { MAZE_STAGES } from '../../snake'
import { EXTRA_NAME, type Extras } from './practice'
import { LEVEL_NAME, nextLevel, type Volumes } from './volume'
import './fuga.css'

/** Classic, Maze and Retro with the pause button, the marker and the cards of LA FUGA. Competition keeps its own bar. */
export default function JackHud({ game, level, goals, record, retro, extras, volumes, onVolumes, buttons, onButtons, onPlay, onRestart, onExit, onTurn, onCompete, children }: {
  game: Game; level: number; goals: number; record: number; retro: boolean; extras: Extras; volumes: Volumes; onVolumes: (v: Volumes) => void; buttons: boolean; onButtons: () => void
  onPlay: () => void; onRestart: () => void; onExit: () => void; onTurn: (d: Direction) => void; onCompete: () => void; children?: ReactNode
}) {
  const live = useRef({ game, onPlay, onTurn }); live.current = { game, onPlay, onTurn }
  // The record of before: once beaten, it moves with the score and the card could not tell.
  const [before, setBefore] = useState(record); useEffect(() => { if (!game.steps) setBefore(record) }, [game.steps === 0])
  const [sign, setSign] = useState<Extras['said']>(null)
  useEffect(() => { if (!extras.said) { setSign(null); return } setSign(extras.said); const t = window.setTimeout(() => setSign(null), 1500); return () => window.clearTimeout(t) }, [extras.said?.n])
  useBackStep(!game.running, onExit)
  useEffect(() => {
    let frame = 0, held = ''
    const poll = () => {
      frame = requestAnimationFrame(poll); const pad = currentPad(); if (!pad) return
      const press = pad.pause ? 'pause' : pad.x > 0 ? 'right' : pad.x < 0 ? 'left' : pad.up ? 'up' : pad.down ? 'down' : pad.ok ? 'ok' : ''
      if (press === held) return
      held = press; const { game: g, onPlay: play, onTurn: turn } = live.current
      if (press === 'pause' || (press === 'ok' && !g.running)) play(); else if (press && press !== 'ok' && g.running) turn(press as Direction)
    }
    poll(); return () => cancelAnimationFrame(frame)
  }, [])
  const name = game.mode === 'maze' ? MAZE_STAGES[game.stage - 1].toUpperCase() : retro ? 'RETRO' : 'CLÁSICO', title = game.won ? '¡COMPLETADO!' : game.over ? 'PARTY OVER' : game.levelUp ? `NIVEL ${game.stage}` : 'EN PAUSA'
  return <>
    <div className="jack-ui jack-line game-heading">
      <button type="button" className="fuga-pause" aria-label="PAUSAR" disabled={!game.running} onClick={onPlay}><i /><i /></button>
      <div className="fuga-score"><small>{name} · NIVEL {level}</small><strong key={game.score}>{game.score.toLocaleString('es-ES')}</strong></div>
      {extras.shield && <b className="jack-shield">CINTA</b>}
      <div className="fuga-score jack-record"><small>RÉCORD</small><strong>{record.toLocaleString('es-ES')}</strong></div>
    </div>
    <div className="jack-ui fuga-devices jack-goal"><span data-lit={false} style={{ '--c': '#d9ff3d', '--p': goals / 5 } as React.CSSProperties}><b>{level >= (game.mode === 'maze' ? MAZE_STAGES.length : 10) ? 'ÚLTIMO NIVEL' : `HASTA EL NIVEL ${level + 1}`}</b><small>{goals}/5</small></span></div>
    {children}
    <div aria-live="polite">{sign && game.running && <div key={sign.n} className="jack-ui fuga-banner" data-tone="info"><strong>{EXTRA_NAME[sign.kind]}</strong></div>}</div>
    {!game.running && <div className="jack-ui fuga-veil"><section className="fuga-card" role="dialog" aria-modal="true" aria-label={game.over ? 'Fin de la partida' : 'Pausa'}>
      {game.over && !game.won && !retro && <img className="jack-tech" src="/arcade/jack/tecnico-head.webp" alt="" width="384" height="384" />}
      <h2 className="game-overlay-title">{title}</h2>
      {game.over ? <><strong className="fuga-total">{game.score.toLocaleString('es-ES')}</strong><p>{game.score > before ? '¡RÉCORD NUEVO!' : `Récord: ${record.toLocaleString('es-ES')}`}</p></> : <p>{game.levelUp ? name : `${name} · Nivel ${level}`}</p>}
      <button autoFocus type="button" className="fuga-main" onClick={onPlay}>{game.over ? 'OTRA PARTIDA' : game.levelUp ? 'CONTINUAR NIVEL' : 'SEGUIR'}</button>
      {game.over ? !retro && <button type="button" onClick={onCompete}>COMPETIR ESTA SEMANA</button> : <>
        <div className="fuga-pair"><button type="button" onClick={() => onVolumes({ ...volumes, music: nextLevel(volumes.music) })}>MÚSICA {LEVEL_NAME[volumes.music]}</button><button type="button" onClick={() => onVolumes({ ...volumes, fx: nextLevel(volumes.fx) })}>EFECTOS {LEVEL_NAME[volumes.fx]}</button></div>
        <button type="button" aria-pressed={buttons} onClick={onButtons}>BOTONES {buttons ? 'ON' : 'OFF'}</button></>}
      <div className="fuga-pair">{!game.over && <button type="button" onClick={onRestart}>REINICIAR</button>}<button type="button" onClick={onExit}>SALIR AL MENÚ</button></div>
    </section></div>}
  </>
}
