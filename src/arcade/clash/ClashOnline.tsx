import { useEffect, useState, type RefObject } from 'react'
import { liveRooms } from '../letra/liveRoom'
import type { FighterDef } from './fighters'
import { ClashRoom, cleanCode, newCode, type RoomView } from './room'
import type { ClashStageName } from './scenery'

const link = (code: string) => `${window.location.origin}/?seccion=arcade&juego=tekno-ko&sala=${code}`
const STOPPED: Partial<Record<RoomView['status'], string>> = {
  missing: 'No hay nadie en esa sala. Mira que el código sea el mismo y que tu amigo la tenga abierta.',
  full: 'Esa sala ya tiene a dos.',
  old: 'Uno de los dos tiene el juego sin actualizar. Recargad la página en los dos móviles.',
  left: 'Tu rival se ha ido.',
  broken: 'Se ha cortado la sala.',
}

/** ONLINE: open a room or enter with a code, and say when you are ready. */
export function ClashOnline({ room, view, fighter, stage, invited, onView, onReady }: { room: RefObject<ClashRoom | null>; view: RoomView | null; fighter: FighterDef['id']; stage: ClashStageName; invited: () => string; onView: (view: RoomView | null) => void; onReady: () => void }) {
  const [code, setCode] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false)
  const enter = async (with_: string, host: boolean) => {
    setNote(''); setBusy(true)
    const client = await import('../../auth/client').then(m => m.supabase, () => null)
    setBusy(false)
    if (!client) { setNote('El online no está disponible ahora mismo.'); return }
    room.current?.close()
    const next: ClashRoom = new ClashRoom(liveRooms(client), with_, host, fighter, stage, v => { if (room.current === next || room.current === null) onView(v) })
    room.current = next; onView(next.view)
  }
  useEffect(() => {
    const asked = cleanCode(invited()); if (asked.length !== 5 || room.current) return
    // Read once: leaving the room must not open it again.
    const url = new URL(window.location.href); url.searchParams.delete('sala'); window.history.replaceState(window.history.state, '', url)
    void enter(asked, false)
  }, [])
  const leave = () => { room.current?.close(); room.current = null; onView(null) }
  const share = async () => {
    if (!view) return
    const text = 'Te reto en TEKNO K.O.', url = link(view.code)
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(url); setNote('Enlace copiado. Pásaselo a tu rival.') } }
    catch (e) { if ((e as Error)?.name !== 'AbortError') setNote(`Pásale el código ${view.code}.`) }
  }
  const stopped = view && STOPPED[view.status], me = view?.me ?? 0, rival = me === 0 ? 1 : 0
  return <fieldset className="clash-field clash-online"><legend>SALA CON UN AMIGO</legend>
    {!view || stopped ? <>
      {stopped && <p role="alert">{stopped}</p>}
      <button type="button" className="clash-go" disabled={busy} onClick={() => void enter(newCode(), true)}>CREAR SALA</button>
      <form onSubmit={e => { e.preventDefault(); if (code.length === 5 && !busy) void enter(code, false) }}>
        <input aria-label="Código de la sala" placeholder="CÓDIGO" value={code} maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={e => setCode(cleanCode(e.target.value))} />
        <button type="submit" disabled={code.length !== 5 || busy}>ENTRAR</button>
      </form>
      <small>Cada uno en su móvil. Uno crea la sala y le pasa el código al otro.</small>
    </> : <>
      <p className="clash-code"><span>SALA</span><b>{view.code}</b></p>
      {view.status === 'connecting' ? <p role="status">Conectando…</p>
        : view.status === 'waiting' ? <><p role="status">{view.me === 0 ? 'Esperando a tu rival. Pásale el enlace o el código.' : 'Buscando la sala…'}</p>{view.me === 0 && <button type="button" className="clash-go" onClick={() => void share()}>INVITAR</button>}</>
        : <><p role="status">{view.ready[rival] ? 'Tu rival está listo.' : view.ready[me] ? 'Esperando a que tu rival esté listo.' : 'Tu rival ha llegado. Elige luchador.'}</p>
          <button type="button" className="clash-go" aria-pressed={view.ready[me]} onClick={() => { onReady(); room.current?.ready(!view.ready[me]) }}>{view.ready[me] ? 'ESPERA, CAMBIO' : 'LISTO'}</button></>}
      <button type="button" onClick={leave}>SALIR DE LA SALA</button>
    </>}
    {note && <small role="status">{note}</small>}
  </fieldset>
}
