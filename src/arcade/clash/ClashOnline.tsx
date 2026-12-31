import { useEffect, useState, type RefObject } from 'react'
import { forgetInvite, shareInvite } from '../invite'
import { directo } from '../directo'
import { turnText } from '../turno'
import { useWakeLock } from '../wakeLock'
import type { FighterDef } from './fighters'
import { AWAY, ClashRoom, RETURN, cleanCode, newCode, savedSeat, type RoomView, type Seat } from './room'
import type { ClashStageName } from './scenery'

const STOPPED: Partial<Record<RoomView['status'], string>> = {
  missing: 'No hay nadie en esa sala. Mira que el código sea el mismo y que tu amigo la tenga abierta.',
  full: 'Esa sala ya tiene a dos.',
  old: 'Uno de los dos tiene el juego sin actualizar. Actualizad los dos: la sala os espera.',
  left: 'Tu rival se ha ido.',
  broken: 'Se ha cortado la sala.',
  idle: 'Hemos cerrado tu sala: llevaba diez minutos sin nadie. Invita otra vez cuando quieras.',
}

/** A rival who was cut off, or anybody to whom you gave the link, can still come back to the same room. */
export const canWait = (view: RoomView | null) => view?.status === 'left' && (view.me === 0 || view.why !== 'bye')

/** Seconds left for whoever lost the network to come back to the fight. */
export function ClashReturn({ cut }: { cut: boolean }) {
  const [left, setLeft] = useState(RETURN / 1000)
  useEffect(() => { const t = window.setInterval(() => setLeft(n => Math.max(0, n - 1)), 1000); return () => window.clearInterval(t) }, [])
  return <p className="clash-wait" role="status">{cut ? 'TE HAS QUEDADO SIN RED. VOLVIENDO…' : 'TU RIVAL SE HA CORTADO. TIENE 45 SEGUNDOS PARA VOLVER'} <b aria-hidden="true">{left}</b></p>
}
/** Three bars: how the network between the two phones is doing. */
export function ClashSignal({ room }: { room: RefObject<ClashRoom | null> }) {
  const [bars, setBars] = useState(3)
  useEffect(() => { const t = window.setInterval(() => { const r = room.current; setBars(!r?.net || r.view.quiet || r.view.cut ? 0 : r.net.trip < 9 ? 3 : r.net.trip < 18 ? 2 : 1) }, 1000); return () => window.clearInterval(t) }, [room])
  return <span className="clash-signal" data-bars={bars} role="img" aria-label={`Conexión: ${['cortada', 'floja', 'normal', 'buena'][bars]}`}><i /><i /><i /></span>
}

/** With a friend: one tap opens a room and sends the link; whoever opens the link is already inside. */
export function ClashOnline({ room, view, fighter, stage, invited, onView, onReady, onLocal, onNight, onBack }: { room: RefObject<ClashRoom | null>; view: RoomView | null; fighter: FighterDef['id']; stage: ClashStageName; invited: () => string; onView: (view: RoomView | null) => void; onReady: () => void; onLocal: () => void; onNight: () => void; onBack: () => void }) {
  const [code, setCode] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [back, setBack] = useState(false), [rest, setRest] = useState(false)
  const enter = async (with_: string, host: boolean, patience?: number, seat: Seat | null = null) => {
    setNote(''); setBusy(true)
    const client = await import('../../auth/client').then(m => m.supabase, () => null)
    setBusy(false)
    if (!client) { setNote(navigator.onLine ? 'El online no está disponible ahora mismo.' : 'Estás sin conexión. En cuanto vuelva, toca otra vez.'); return false }
    room.current?.close()
    const { open, ask } = directo(client)
    const next: ClashRoom = new ClashRoom(open, with_, host, fighter, stage, v => { if (room.current === next || room.current === null) onView(v) }, undefined, patience, ask, seat)
    room.current = next; onView(next.view); return true
  }
  // Brought in beforehand: phones only open their share sheet right after the tap.
  useEffect(() => { void import('../../auth/client').catch(() => undefined) }, [])
  useWakeLock(Boolean(view && !STOPPED[view.status]))
  useEffect(() => {
    const asked = cleanCode(invited()); if (room.current) return
    // The page went away in the middle of a fight: straight back to it.
    const seat = asked ? null : savedSeat()
    if (seat) {
      // A seat that keeps being renewed belongs to another tab that is still fighting.
      const t = window.setTimeout(() => { const now = savedSeat(); if (now && now.at === seat.at && !room.current) { setBack(true); setRest(Boolean(now.rest)); void enter(seat.code, seat.host, undefined, seat) } }, 1300)
      return () => window.clearTimeout(t)
    }
    if (asked.length !== 5) return
    forgetInvite()
    void enter(asked, false, AWAY)
  }, [])
  const leave = () => { room.current?.close(); room.current = null; onView(null) }
  const send = async (to: string) => {
    const sent = await shareInvite('tekno-ko', to)
    setNote(sent === 'copied' ? 'Enlace copiado. Pégaselo a tu amigo.' : sent === 'failed' ? `Pásale el código ${to}.` : '')
  }
  const open = () => { const fresh = newCode(); void enter(fresh, true).then(ok => { if (ok) void send(fresh) }) }
  const stopped = view && STOPPED[view.status], me = view?.me ?? 0, rival = me === 0 ? 1 : 0
  return <fieldset className="clash-field clash-online"><legend>JUGAR CON UN AMIGO</legend>
    {!view || stopped ? <>
      {stopped && <p role="alert">{view.status !== 'left' ? stopped : view.why === 'cut' ? 'Te quedaste sin red demasiado tiempo y la sala se ha cortado.' : view.why === 'lost' ? 'Tu rival se ha quedado sin conexión.' : stopped}</p>}
      {view?.status === 'old' && <button type="button" className="clash-go" onClick={() => window.location.reload()}>ACTUALIZAR</button>}
      {canWait(view) && <button type="button" className="clash-go" onClick={() => room.current?.wait()}>ESPERARLE AQUÍ</button>}
      <button type="button" className={view?.status === 'old' || canWait(view) ? undefined : 'clash-go'} disabled={busy} onClick={open}>{view?.status === 'left' ? 'INVITAR A OTRO' : 'INVITAR A UN AMIGO'}</button>
      <small>Eliges a quién mandar el enlace. Cuando lo toque, entra directo a tu sala.</small>
      <details><summary>TENGO UN CÓDIGO</summary>
        <form onSubmit={e => { e.preventDefault(); if (code.length === 5 && !busy) void enter(code, false) }}>
          <input aria-label="Código de la sala" placeholder="CÓDIGO" value={code} maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={e => setCode(cleanCode(e.target.value))} />
          <button type="submit" disabled={code.length !== 5 || busy}>ENTRAR</button>
        </form>
      </details>
      <button type="button" onClick={onLocal}>LOS DOS EN ESTE MÓVIL</button>
      <button type="button" onClick={onNight}>PANTALLA GRANDE</button>
      <button type="button" onClick={onBack}>JUGAR SOLO</button>
      <small>PANTALLA GRANDE es para un ordenador o una tele con dos mandos: el que gana se queda.</small>
    </> : <>
      {view.status === 'connecting' ? <p role="status">{back ? rest ? 'Volviendo a tu sala…' : 'Volviendo al combate…' : 'Conectando…'}</p>
        : view.status === 'waiting' ? view.me === 0
          ? <><p role="status">Esperando a tu amigo. Puedes ir eligiendo luchador.</p><button type="button" className="clash-go" onClick={() => void send(view.code)}>INVITAR</button></>
          : <p role="status">Ya estás dentro. En cuanto tu amigo vuelva al juego, empezáis. Ve eligiendo luchador.</p>
        : <><p role="status">{view.cut ? 'Te has quedado sin red. Volviendo a la sala…' : view.queue ? turnText(view.queue) : view.quiet ? 'Tu rival está fuera un momento. No cierres esta pantalla.' : view.ready[rival] ? 'Tu rival está listo.' : view.ready[me] ? 'Esperando a que tu rival esté listo.' : 'Tu rival ha llegado. Elige luchador.'}</p>
          <button type="button" className="clash-go" aria-pressed={view.ready[me]} onClick={() => { onReady(); room.current?.ready(!view.ready[me]) }}>{view.ready[me] ? view.queue ? 'SALIR DE LA COLA' : 'ESPERA, CAMBIO' : 'LISTO'}</button></>}
      {view.wins.some(Boolean) && <small>En esta sala: tú {view.wins[me]}, tu rival {view.wins[rival]}</small>}
      <p className="clash-code"><span>SALA</span><b>{view.code}</b></p>
      <button type="button" onClick={leave}>SALIR DE LA SALA</button>
    </>}
    {note && <small role="status">{note}</small>}
  </fieldset>
}
