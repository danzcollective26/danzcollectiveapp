import { useRef } from 'react'
import { IDLE_CONFIG, stationById } from './idle-config.ts'
import { unlockHint, type IdleState } from './idle-engine.ts'
import { currentOrder, STUDIO_ORDERS } from './orders.ts'

export default function CollectionBook({ state }: { state: IdleState }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const done = new Set(state.ordersDone)
  const current = currentOrder(state.stations, state.ordersDone)
  const complete = STUDIO_ORDERS.every(order => done.has(order.id))
  const label = current ? `Encargo ${done.size + 1}/${STUDIO_ORDERS.length} · ${current.count} ${current.product}` :
    complete ? 'Primera colección completa' : `Colección · ${done.size}/${STUDIO_ORDERS.length} entregados`
  return <>
    <button className="studio-order-link" type="button" aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>{label} ↗</button>
    <dialog ref={dialog} className="studio-book" aria-labelledby="studio-book-title" onKeyDown={event => event.stopPropagation()}>
      <header>
        <div><small>DANZ IDLE STUDIO</small><h2 id="studio-book-title">Primera colección</h2></div>
        <button type="button" onClick={() => dialog.current?.close()}>Cerrar</button>
      </header>
      <p>{complete ? 'Has entregado los cinco encargos. Puedes seguir ampliando los talleres y el equipo.' : 'Prepara cuatro piezas del mismo taller y envíalas juntas desde Envíos. Cada encargo suma un extra de Loops.'}</p>
      <ol>{STUDIO_ORDERS.map(order => {
        const station = stationById(IDLE_CONFIG, order.stationId)!
        const active = order.id === current?.id
        const progress = done.has(order.id) ? 'Entregado' : active ? `En curso · ${current.count} ${current.product}` :
          state.stations[station.id]?.unlocked ? 'En cola' : unlockHint(IDLE_CONFIG, station)
        return <li key={order.id} data-active={active}>
          <div><strong>{order.title}</strong><span>{progress}</span></div><b>+{order.reward} Loops</b>
        </li>
      })}</ol>
    </dialog>
  </>
}
