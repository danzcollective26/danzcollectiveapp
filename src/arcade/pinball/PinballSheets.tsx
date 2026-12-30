import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ScoreRank } from '../ranking/Ranking'
import { isBoard, type BoardId } from '../ranking/boards'
import { keepTabInside } from '../menuSurface'
import type { Night } from '../../events/nights'
import { MISSIONS_TO_OPEN, type PinballSettings } from './settings'
import { drawCard, shareScore } from './share'
import { RANK_NAMES, rankFor, type TableDef } from './tables'

const fmt = (n: number) => n.toLocaleString('es-ES')

/** Bottom sheet over the table. Takes the keyboard focus and gives it back; a tap left over from playing does nothing. */
export function Sheet({ label, children, guard }: { label: string; children: ReactNode; /** Ignore taps for a moment: fingers may still be on the flippers. */ guard?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [armed, setArmed] = useState(!guard)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus({ preventScroll: true })
    const t = window.setTimeout(() => setArmed(true), 450)
    return () => { window.clearTimeout(t); before?.focus?.({ preventScroll: true }) }
  }, [])
  return <div className="pinball-overlay"><div ref={ref} className="pinball-card" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={e => keepTabInside(e, ref.current)} onClickCapture={e => { if (!armed) { e.preventDefault(); e.stopPropagation() } }}>{children}</div></div>
}

export function SettingsPanel({ value, onChange, onGuide }: { value: PinballSettings; onChange: (next: PinballSettings) => void; onGuide?: () => void }) {
  const [marked, setMarked] = useState(false)
  const row = <K extends keyof PinballSettings>(key: K, title: string, options: [PinballSettings[K], string][], note?: string) => <div className="pinball-set" role="group" aria-label={title}>
    <b>{title}</b><div>{options.map(([v, name]) => <button key={name} type="button" aria-pressed={value[key] === v} onClick={() => onChange({ ...value, [key]: v })}>{name}</button>)}</div>{note && <small>{note}</small>}
  </div>
  return <div className="pinball-settings">
    {row('sound', 'Sonido', [['all', 'Todo'], ['machine', 'Solo máquina'], ['off', 'Nada']], '¿No se oye en un iPhone? Quita el modo silencio.')}
    {row('effects', 'Efectos', [['full', 'Completos'], ['soft', 'Suaves']], 'Los suaves quitan destellos y temblores.')}
    {row('vibration', 'Vibración', [[true, 'Sí'], [false, 'No']])}
    {row('saver', 'Ahorro de batería', [[false, 'No'], [true, 'Sí']])}
    <small>Efectos y ahorro cambian al empezar la siguiente partida.</small>
    {onGuide && <button type="button" className="pinball-back" disabled={marked} onClick={() => { setMarked(true); onGuide() }}>{marked ? '✓ LA VERÁS EN LA PRÓXIMA PARTIDA' : 'VER LA GUÍA EN LA PRÓXIMA PARTIDA'}</button>}
  </div>
}

export function NightLine({ night }: { night: { when: 'next' | 'last'; night: Night } | null }) {
  if (!night) return null
  const day = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(night.night.startsAt)
  return <a className="pinball-night" href="/?seccion=noches">{night.when === 'next' ? 'Próxima noche aquí' : 'Última vez aquí'}: <b>{day}</b></a>
}

export type EndInfo = {
  def: TableDef; score: number; /** Record before this session. */ before: number; missionsLeft: string[]
  challenge: number | null; /** Table that opened with this session. */ opened: TableDef | null
  /** Next table still closed, with the missions already done towards it. */ next: { def: TableDef; missions: number } | null
  feat: string; /** Borrowed for a challenge: the score is not kept. */ lent: boolean; ranked: boolean; week: ReactNode; night: ReactNode
}
/** End of a session: the score first, one goal, and one button to play again. */
export function EndSheet({ info, onAgain, onOpen, onExit }: { info: EndInfo; onAgain: () => void; onOpen: (t: TableDef) => void; onExit: () => void }) {
  const { def, score, before, challenge, opened, next } = info
  const rank = rankFor(def, score), goal = def.ranks.findIndex(r => score < r), record = score > before && !info.lent
  const [picture, setPicture] = useState<Blob | null>(null), [note, setNote] = useState('')
  // The picture is ready before the tap: phones only open the share sheet right after one.
  useEffect(() => { let on = true; void drawCard(def, score, rank >= 0 ? RANK_NAMES[rank] : '', info.feat).then(b => { if (on) setPicture(b) }).catch(() => undefined); return () => { on = false } }, [def, score, rank, info.feat])
  const share = () => { void shareScore(def, score, picture).then(r => setNote(r === 'copied' ? 'Enlace copiado. Pégalo donde quieras.' : r === 'failed' ? 'No se ha podido compartir.' : '')) }
  return <Sheet label="Fin de la sesión" guard>
    <div className="pinball-end-top"><span className="pinball-kicker">{def.name}</span><button type="button" onClick={onExit}>SALIR</button></div>
    <h1 className="pinball-end-score">{fmt(score)}</h1>
    <p className="pinball-end-line">{record && before > 0 ? <b>¡RÉCORD NUEVO!</b> : record ? <b>Tu primer récord</b> : info.lent ? <>Mesa prestada para el reto: no guarda récord</> : <>Tu récord: {fmt(before)}</>}{rank >= 0 ? ` · ${RANK_NAMES[rank]}` : ''}</p>
    {challenge !== null && <p className="pinball-end-goal">{score > challenge ? '¡RETO SUPERADO! Devuélveselo.' : `Te han faltado ${fmt(challenge - score + 1)} para superar el reto.`}</p>}
    {opened ? <p className="pinball-end-goal">Se abre <b>{opened.name}</b>.</p>
      : goal >= 0 ? <p className="pinball-end-goal">Te faltan <b>{fmt(def.ranks[goal] - score)}</b> para {RANK_NAMES[goal]}{next && next.def.unlock?.rank === goal ? ` y abrir ${next.def.name}` : ''}.{next ? ` ${next.def.name} también se abre con ${MISSIONS_TO_OPEN} misiones de esta mesa: llevas ${Math.min(next.missions, MISSIONS_TO_OPEN)}.` : ''}</p>
      : info.missionsLeft.length > 0 && <p className="pinball-end-goal">Ahora prueba: {info.missionsLeft[0]}.</p>}
    {info.week}{info.night}
    {info.ranked && <ScoreRank board={`pinball-${def.id}` as BoardId} score={score} boards={BOARDS_SHARED}/>}
    {opened && <button type="button" className="pinball-play" onClick={() => onOpen(opened)}>JUGAR {opened.name}</button>}
    <button type="button" className={opened ? 'pinball-back' : 'pinball-play'} onClick={onAgain}>OTRA PARTIDA</button>
    <button type="button" className="pinball-back" onClick={share}>RETAR A ALGUIEN</button>
    {note && <small role="status">{note}</small>}
  </Sheet>
}
export const BOARDS_SHARED = ['pinball-antro', 'pinball-amazonia', 'pinball-shango'].filter(isBoard)
