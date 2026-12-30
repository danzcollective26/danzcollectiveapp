/** TEKNO K.O. — the moves of your fighter, from the pause. */
import { FIGHTERS, type FighterDef } from './fighters'
import { moveList } from './help'

export function ClashMoves({ fighter, onDone }: { fighter: FighterDef['id']; onDone(): void }) {
  return <div className="clash-overlay clash-moves" role="dialog" aria-label="Golpes">
    <h2>{FIGHTERS[fighter].name}</h2>
    <p className="clash-perk"><b>{FIGHTERS[fighter].perk.name}</b> {FIGHTERS[fighter].perk.how}</p>
    <ul>{moveList(fighter).map(m => <li key={m.slot}><b>{m.how}</b><span>{m.name}</span>{m.what && <small>{m.what}</small>}</li>)}</ul>
    <p>En el suelo: un toque atrás rueda, un toque abajo espera.</p>
    <button type="button" className="clash-go" onClick={onDone}>LISTO</button>
  </div>
}
