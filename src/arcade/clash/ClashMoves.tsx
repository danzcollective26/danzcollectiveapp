/** TEKNO K.O. — the moves of your fighter, from the pause. */
import { ClashCombo } from './ClashCombo'
import { FIGHTERS, type FighterDef } from './fighters'
import { moveList } from './help'
import type { Hands } from './pads'

export function ClashMoves({ fighter, hands, onDone }: { fighter: FighterDef['id']; hands: Hands; onDone(): void }) {
  return <div className="clash-overlay clash-moves" role="dialog" aria-modal="true" aria-label="Golpes">
    <h2 className="clash-name-big">{FIGHTERS[fighter].name}</h2>
    <p className="clash-perk"><b>{FIGHTERS[fighter].perk.name}</b> {FIGHTERS[fighter].perk.how}</p>
    <ul>{moveList(fighter).map(m => <li key={m.slot}><ClashCombo slot={m.slot} hands={hands} /><span>{m.name}</span>{m.what && <small>{m.what}</small>}</li>)}</ul>
    <p>En el suelo: un toque atrás rueda, un toque abajo espera.</p>
    <button type="button" className="clash-go clash-done" onClick={onDone}>LISTO</button>
  </div>
}
