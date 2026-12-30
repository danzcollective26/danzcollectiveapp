import { BALLS, EFFECTS, GoalIcon, ShotGoals } from './panels'
import { PIECES, type Game, type Kind, type Level } from './engine'
import { num } from './numbers'
import { CHANGE } from './obstacles'
import { effectOf, HEAVY, toneOf, TONES, TWIN, WILD, type ShotLevel } from './shots'
import { say, whole, type Gig } from './tour'

/** What the panels show of a game. */
export type Hud = { score: number; next: Level; best: Level; shake: number; danger: boolean; phase: Game['phase']; nextKind: Kind; left: number; goals: string; change: number; /** Fusions of the MENEO. */ need: number; /** The two that come after the next one, by picture. */ then: string }
export type Mode = 'gira' | 'bola' | 'obstaculos' | 'libre' | 'dia'
export const ballName = (code: number) => `${TONES[toneOf(code)].name.toLowerCase()}${effectOf(code) ? effectOf(code) === HEAVY ? ' de hierro' : ' doble' : ''}`
type Common = { mode: Mode; hud: Hud | null; icons: string[]; /** The level of LA BOLA and the gig: only the one of the mode is looked at. */ level: ShotLevel; gig: Gig }

/** Over the case: pause, what you have, what it asks for and what comes next. */
export function HudTop({ mode, hud, icons, level, gig, index, bar, rival, onPause }: Common & { /** Of the level. */ index: number; /** The record to beat. */ bar: number; /** Points of whoever dared you, or 0. */ rival: number; onPause: () => void }) {
  const score = hud?.score ?? 0, nextBall = hud ? Number(hud.goals.split(',')[1] ?? -1) : level.queue[1] ?? -1, last = hud?.left === 1 || hud?.left === 0
  const beside = rival ? score > rival ? <span className="is-new">¡LE GANAS!</span> : <span className="is-rival">RETO {num(rival)}</span> : bar > 0 && score > bar ? <span className="is-new">¡RÉCORD!</span> : bar > 0 && <span>{mode === 'dia' ? 'HOY' : 'RÉCORD'} {num(bar)}</span>
  return <header className="maleta-top">
    <button type="button" className="maleta-icon" onClick={onPause} aria-label="Pausa"><i aria-hidden="true"/></button>
    <div className="maleta-score">{mode === 'bola' ? <><b key={hud?.left} data-few={(hud?.left ?? 9) <= 1 || undefined}>{hud?.left ?? level.queue.length}</b><span>NIVEL {index + 1}</span></> : mode === 'gira' ? <><b key={hud?.left} data-few={(hud?.left ?? 9) <= 3 || undefined}>{hud?.left ?? gig.pieces}</b><span>PIEZAS</span></> : <><b key={score}>{num(score)}</b>{beside}</>}{mode === 'obstaculos' && <span className="maleta-change">CAMBIA EN {hud?.change ?? CHANGE}</span>}</div>
    {mode === 'gira' && <ul className="maleta-goals" aria-label="Encargo">{gig.goals.map((goal, i) => { const raw = hud?.goals.split(',')[i] ?? '', ok = raw.startsWith('+'), got = ok ? raw.slice(1) : raw; return <li key={say(goal)} data-done={ok || undefined} aria-label={`${say(goal)}: ${ok ? 'hecho' : got || `0 de ${whole(goal)}`}`}><GoalIcon goal={goal} icons={icons}/>{goal.type === 'chain' ? <b>{ok ? 'HECHA' : 'CADENA'}</b> : <b key={got}>{got}{goal.type === 'both' && <small>A LA VEZ</small>}</b>}</li> })}</ul>}
    {mode === 'bola' ? <><ShotGoals level={level} at={hud?.goals.split(',')[0] ?? ''} icons={icons} label={ballName(level.goal)}/><div className="maleta-next" role="img" aria-label={nextBall < 0 ? 'No quedan más' : `Sigue: bola ${ballName(nextBall)}`}><small>SIGUE</small>{icons[BALLS] && (nextBall < 0 ? <em>FIN</em> : <div key={hud?.left}><img src={icons[BALLS + toneOf(nextBall)]} alt="" width="48" height="48"/>{effectOf(nextBall) > 0 && <img src={icons[EFFECTS + (effectOf(nextBall) === HEAVY ? 0 : 1)]} alt="" width="48" height="48"/>}</div>)}</div></>
      : <div className="maleta-next" role="img" aria-label={last ? 'No quedan más' : `Sigue: ${hud?.nextKind === 'junk' ? 'TRASTO' : PIECES[hud?.next ?? 0].name}${hud?.nextKind === 'glass' ? ' frágil' : ''}`}><small>SIGUE</small>{icons.length > 0 && (last ? <em>FIN</em> : <div key={`${hud?.next}${hud?.nextKind}`}><img src={icons[hud?.nextKind === 'junk' ? 7 : hud?.next ?? 0]} alt="" width="48" height="48"/>{hud?.nextKind === 'glass' && <img src={icons[8]} alt="" width="48" height="48"/>}</div>)}{hud?.then && icons.length > 0 && <span className="maleta-then" aria-hidden="true">{hud.then.split(',').map((n, k) => <img key={k} src={icons[Number(n)]} alt="" width="22" height="22"/>)}</span>}</div>}
  </header>
}

/** Under the case: how the balls join, or the chain of pieces and the MENEO. */
export function HudFoot({ mode, hud, icons, level, gig, index, onShake }: Common & { index: number; onShake: () => void }) {
  if (mode === 'bola') {
    const codes = new Set(level.queue.map(effectOf)), joins = !level.ask || level.ask.type === 'set'
    if (index < 3 || !joins && codes.size < 2) return null
    return <footer className="maleta-foot is-balls"><ol aria-label="Cómo se unen">{joins && <li className="is-pair" data-on><small>DOS<br/>IGUALES</small></li>}{joins && TONES.slice(0, Math.min(WILD, level.goal + (level.ask ? 2 : 1))).map((t, i) => <li key={t.name} data-on data-best={(level.ask?.type === 'set' ? level.ask.tones.includes(i) : i === level.goal) || undefined}>{icons[BALLS] && <img src={icons[BALLS + i]} alt={i ? `Dos bolas de la anterior hacen una ${t.name.toLowerCase()}` : t.name} width="40" height="40"/>}</li>)}{joins && level.queue.includes(WILD) && <li className="is-wild" data-on>{icons[BALLS] && <img src={icons[BALLS + WILD]} alt="" width="40" height="40"/>}<small>CON<br/>TODAS</small></li>}{[HEAVY, TWIN].filter(c => codes.has(c)).map(c => <li key={c} className="is-wild" data-on>{icons[EFFECTS] && <img src={icons[EFFECTS + (c === HEAVY ? 0 : 1)]} alt="" width="40" height="40"/>}<small>{c === HEAVY ? <>PESA<br/>MUCHO</> : <>SE PARTE<br/>EN DOS</>}</small></li>)}</ol></footer>
  }
  const fill = hud?.shake ?? 0, need = hud?.need ?? 14, ready = fill >= need
  return <footer className="maleta-foot">
    <ol aria-label="De menor a mayor">{PIECES.map((p, i) => <li key={p.name} data-on={i <= Math.max(2, hud?.best ?? 0) || undefined} data-best={i === (hud?.best ?? 0) || undefined} title={p.name} style={{ ['--s' as string]: `${28 + i * 2}px` }}>{icons[i] && <img src={icons[i]} alt={p.name} width="40" height="40"/>}</li>)}</ol>
    {(mode !== 'gira' || gig.pieces > (gig.need ?? 14) + 2) && <button type="button" className="maleta-shake" data-ready={ready || undefined} aria-disabled={!ready} aria-label={ready ? 'Meneo: listo' : `Meneo: ${fill} de ${need} uniones`} style={{ ['--fill' as string]: fill / need }} onClick={onShake}><span>MENEO{!ready && <small>{fill}/{need}</small>}</span></button>}
  </footer>
}
