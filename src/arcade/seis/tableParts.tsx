import { cardLabel, colorName, COLORS, nameOf, symbolName, SYMBOLS, type SeisState } from './engine.ts'
import { Card, ColorPip } from './cardArt'

// Piezas de mesa compartidas por la partida local y la online.
export const COLOR_HEX: Record<string, string> = { negro: '#e8c46a', lima: '#c8f04a', rosa: '#ff5c8a', violeta: '#9b7dff', agua: '#35c6d8' }
export const PHASE_HELP: Record<string, string> = {
  seis: 'Te queda una: grita o robas dos.',
  swap: 'Cambio de pareja: ¿con quién cambias tu mano entera?',
  color: 'Elige el color que manda ahora.', demand: 'Si quieres, exige un símbolo o número (o ninguno).',
  'panas-who': '¿Con quién haces panas?', 'panas-how': '¿Protección mutua o intercambio de carta?',
  wishlist: 'Wishlist: quédate una de estas tres.', order: 'Ordena las que vuelven al mazo.',
  resaca: 'Estás de resaca: elige cómo pasarla.', discard: 'Descarta una carta.', strobe: 'Luz estrobo: quédate con una de las enseñadas.',
  give: '¿Te la quedas o se la das a alguien?', yeppo: 'Yeppo te ayuda: ¿escudo o robar y jugar?', boon: 'Flor negra: ¿escudo o consejo?',
}

/** Help line for a phase; friendly tables use the reworked Wishlist and Resaca. */
export function phaseHelp(match: SeisState) {
  if (match.friendly && match.phase === 'wishlist') return 'Wishlist: quédate una. El siguiente se come otra.'
  if (match.friendly && match.phase === 'resaca') return 'Estás de resaca: roba una y pasa, o roba dos y tira la que quieras.'
  return PHASE_HELP[match.phase] ?? 'Elige'
}

export function choices(match: SeisState, act: (action: string) => void, shout = '¡SEIS!') {
  if (match.phase === 'swap') return <>{match.players.map((seat, index) => index === match.current || !seat.hand.length ? null : <button key={index} type="button" onClick={() => act(`k${index}`)}>{nameOf(match, index)} · {seat.hand.length} CARTAS</button>)}<button type="button" onClick={() => act('k-')}>ME QUEDO LAS MÍAS</button></>
  if (match.phase === 'color') return COLORS.map((color, index) => <button key={color} type="button" className={`seis-c-${color}`} onClick={() => act(`c${index}`)}><ColorPip color={color} />{colorName(color)}</button>)
  if (match.phase === 'demand') return <><button type="button" className="seis-none" onClick={() => act('y-')}>NINGUNO · SIGUE LA PARTIDA</button>{SYMBOLS.map(symbol => <button key={symbol} type="button" onClick={() => act(`y${symbol === 'flor' ? 'f' : symbol === 'vinilo' ? 'v' : symbol === 'jack' ? 'j' : 'l'}`)}>{symbolName(symbol)}</button>)}{'0123456789'.split('').map(number => <button key={number} type="button" className="seis-num" onClick={() => act(`y${number}`)}>{number}</button>)}</>
  if (match.phase === 'panas-who') return match.players.map((_, index) => index === match.current ? null : <button key={index} type="button" onClick={() => act(`a${index}`)}>{nameOf(match, index)}</button>)
  if (match.phase === 'panas-how') return <><button type="button" onClick={() => act('m0')}>PROTECCIÓN</button><button type="button" onClick={() => act('m1')}>INTERCAMBIAR</button></>
  if (match.phase === 'wishlist') return match.wish.map((id, index) => <button key={id} type="button" className="seis-choice" aria-label={`Quedarme ${cardLabel(id)}`} onClick={() => act(`w${index}`)}><Card id={id} /></button>)
  if (match.phase === 'order') return <><button type="button" onClick={() => act('o0')}>ARRIBA {cardLabel(match.wish[0])}</button><button type="button" onClick={() => act('o1')}>ARRIBA {cardLabel(match.wish[1])}</button></>
  if (match.phase === 'resaca') return <><button type="button" onClick={() => act('r0')}>{match.friendly ? 'ROBAR UNA Y PASAR' : 'DESCARTAR UNA'}</button><button type="button" onClick={() => act('r1')}>ROBAR DOS Y ELEGIR</button></>
  if (match.phase === 'discard') return match.players[match.current].hand.map(id => <button key={id} type="button" className="seis-choice" aria-label={`Descartar ${cardLabel(id)}`} onClick={() => act(`q${id}`)}><Card id={id} /></button>)
  if (match.phase === 'strobe') return match.strobe.map((item, index) => <button key={`${item.player}-${item.card}`} type="button" className="seis-choice" aria-label={`Elegir ${cardLabel(item.card)} de ${nameOf(match, item.player)}`} onClick={() => act(`l${index}`)}><Card id={item.card} /></button>)
  if (match.phase === 'give') return <><button type="button" onClick={() => act('g-')}>QUEDÁRMELA</button>{match.players.map((_, index) => index === match.current ? null : <button key={index} type="button" onClick={() => act(`g${index}`)}>DAR A {nameOf(match, index)}</button>)}</>
  if (match.phase === 'yeppo') return <><button type="button" onClick={() => act('e0')}>ESCUDO</button><button type="button" onClick={() => act('e1')}>ROBAR Y JUGAR</button></>
  if (match.phase === 'boon') return <><button type="button" onClick={() => act('b0')}>ESCUDO</button><button type="button" onClick={() => act('b1')}>CONSEJO</button></>
  if (match.phase === 'seis') return <><button type="button" className="seis-call" onClick={() => act('s')}>{shout}</button><button type="button" onClick={() => act('n')}>ME LO CALLO</button></>
  return null
}
