import { cardOf, type Special } from './engine.ts'
import { SymbolArt } from './cardInfo'

/**
 * SE-PRO · premium card faces.
 * Every colour carries its own shape (pip) and background pattern, so two cards
 * can be told apart by colour, by shape and by texture — also with the screen
 * dimmed or for colour-blind players. Normal cards put the value on a vinyl
 * label in the middle; specials are dark "comodín" cards with a five-colour rim.
 */

export const COLOR_SHAPE: Record<string, string> = { negro: 'star', lima: 'circle', rosa: 'diamond', violeta: 'triangle', agua: 'hexagon' }

export function ColorPip({ color, className = '' }: { color: string; className?: string }) {
  return <i className={`seis-pip seis-pip-${COLOR_SHAPE[color] ?? 'circle'} ${className}`} aria-hidden="true" />
}

/** Ataque (rosa), ayuda (lima) o cambio de color (oro): se ve de un vistazo qué tipo de comodín es. */
export function specialKind(special: Special) {
  if (['drop', 'doble-jack', 'jack-gordo', 'resaca', 'jack-cruzado', 'vinilo-rallado', 'luz-estrobo'].includes(special)) return 'ataque'
  if (special === 'cambio' || special === 'flor-negra') return 'color'
  return 'ayuda'
}

const SHORT: Partial<Record<Special, string>> = { 'doble-jack': '+2', 'jack-gordo': '+4' }

export function specialShort(special: Special) {
  const names: Record<Special, string> = {
    yeppo: 'YEPPO', panas: 'PANAS', 'panas-fuerte': 'PANAS FUERTE', 'jack-cruzado': 'JACK CRUZADO',
    drop: 'DROP', resaca: 'RESACA', wishlist: 'WISHLIST', cambio: 'CAMBIO',
    'flor-negra': 'FLOR NEGRA', 'flor-blanca': 'FLOR BLANCA', 'vinilo-rallado': 'VINILO RALLADO',
    'luz-estrobo': 'ESTROBO', 'doble-jack': 'DOBLE JACK', 'jack-gordo': 'JACK GORDO',
  }
  return names[special]
}

export function Card({ id, big = false }: { id: number; big?: boolean }) {
  const card = cardOf(id)
  if (card.special) {
    const short = SHORT[card.special]
    return <span className={`seis-card special${big ? ' big' : ''}`} data-color="comodin" data-special={card.special} data-kind={specialKind(card.special)}>
      <span className="seis-corner">{short ? <b>{short}</b> : <SpecialArt special={card.special} size={big ? 16 : 13} />}</span>
      <span className="seis-medal"><SpecialArt special={card.special} size={big ? 52 : 38} /></span>
      <b className="seis-spname">{specialShort(card.special)}</b>
      <i className="seis-brand" aria-hidden="true" />
      <span className="seis-corner end">{short ? <b>{short}</b> : <SpecialArt special={card.special} size={big ? 16 : 13} />}</span>
    </span>
  }
  const symbol = card.symbol ?? ''
  const numeric = /^\d$/.test(symbol)
  const index = numeric ? <b className={symbol === '6' || symbol === '9' ? 'is-mark' : undefined}>{symbol}</b> : <SymbolArt symbol={symbol} size={big ? 16 : 13} />
  return <span className={`seis-card${big ? ' big' : ''}${numeric ? '' : ' symbol'}`} data-color={card.color ?? 'comodin'} data-value={symbol}>
    <span className="seis-corner">{index}<ColorPip color={card.color ?? ''} /></span>
    <span className="seis-medal seis-flower"><FlowerArt />{numeric ? <b className={symbol === '6' || symbol === '9' ? 'is-mark' : undefined}>{symbol}</b> : <SymbolArt symbol={symbol} size={big ? 30 : 20} />}</span>
    <i className="seis-brand" aria-hidden="true" />
    <span className="seis-corner end">{index}<ColorPip color={card.color ?? ''} /></span>
  </span>
}

/** DANZ flower (six open petals around a solid heart) that frames the value of every normal card. */
function FlowerArt() {
  return <svg className="seis-flower-art" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" strokeWidth="5">{[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 - Math.PI / 2; return <circle key={i} cx={50 + Math.cos(a) * 29} cy={50 + Math.sin(a) * 29} r="16.5" /> })}</g><circle className="heart" cx="50" cy="50" r="23" /></svg>
}

/** Line icons for the 14 specials (40×40, currentColor). */
export function SpecialArt({ special, size = 40 }: { special: Special; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 40 40', 'aria-hidden': true, fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  const petals = (fill: string, stroke = 'currentColor') => <g fill={fill} stroke={stroke} strokeWidth="2">{[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 - Math.PI / 2; return <circle key={i} cx={20 + Math.cos(a) * 9} cy={20 + Math.sin(a) * 9} r="6.6" /> })}</g>
  switch (special) {
    case 'yeppo': return <svg {...common}>{petals('none')}<circle cx="20" cy="20" r="6" fill="currentColor" stroke="none" /><path d="M17 19.5h.01M23 19.5h.01" strokeWidth="2.4" stroke="#101011" /><path d="M17.5 22.5q2.5 2 5 0" strokeWidth="1.6" stroke="#101011" /></svg>
    case 'panas': return <svg {...common}><circle cx="15" cy="20" r="9" /><circle cx="25" cy="20" r="9" /></svg>
    case 'panas-fuerte': return <svg {...common}><path d="M20 5l12 5v9c0 8-5 13-12 16C13 32 8 27 8 19v-9z" /><circle cx="17" cy="20" r="4" strokeWidth="2" /><circle cx="23" cy="20" r="4" strokeWidth="2" /></svg>
    case 'jack-cruzado': return <svg {...common}><path d="M8 14h22l-5-5M32 26H10l5 5" /></svg>
    case 'drop': return <svg {...common}><path d="M20 4l3.5 9 9-4-4 9 8 4-9 3 3 10-9-6-6 9-1.5-10-10 1 7-7-6-8 10 1z" fill="currentColor" fillOpacity=".18" /></svg>
    case 'resaca': return <svg {...common}><path d="M20 20c0-2 3-2 3 0 0 4-6 4-6 0 0-6 9-6 9 0 0 8-12 8-12 0 0-10 15-10 15 0" /><path d="M31 9l3-3M33 13l4-1" strokeWidth="2" /></svg>
    case 'wishlist': return <svg {...common}><rect x="9" y="6" width="22" height="28" rx="3" /><path d="M14 14l2 2 3-4M14 22l2 2 3-4M22 14h5M22 22h5M14 29h13" strokeWidth="2" /></svg>
    case 'cambio': return <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true"><g stroke="#101011" strokeWidth="1.2">
      <path d="M20 20L20 5A15 15 0 0 1 34.3 15.4Z" fill="#c8f04a" /><path d="M20 20L34.3 15.4A15 15 0 0 1 28.8 32.1Z" fill="#ff5c8a" />
      <path d="M20 20L28.8 32.1A15 15 0 0 1 11.2 32.1Z" fill="#9b7dff" /><path d="M20 20L11.2 32.1A15 15 0 0 1 5.7 15.4Z" fill="#35c6d8" />
      <path d="M20 20L5.7 15.4A15 15 0 0 1 20 5Z" fill="#2b2b33" /></g><circle cx="20" cy="20" r="4.5" fill="#fbf6e9" stroke="#101011" strokeWidth="1.2" /></svg>
    case 'flor-negra': return <svg {...common}>{petals('#101011')}<circle cx="20" cy="20" r="5.5" fill="currentColor" stroke="none" /></svg>
    case 'flor-blanca': return <svg {...common}>{petals('currentColor', '#101011')}<circle cx="20" cy="20" r="5" fill="#e8c46a" stroke="#101011" strokeWidth="1.6" /></svg>
    case 'vinilo-rallado': return <svg {...common}><circle cx="20" cy="20" r="15" /><circle cx="20" cy="20" r="9" strokeWidth="1.2" opacity=".6" /><circle cx="20" cy="20" r="3" fill="currentColor" /><path d="M27 6l-4 7 5 2-5 8" stroke="#ff5c8a" strokeWidth="2.4" /></svg>
    case 'luz-estrobo': return <svg {...common}><path d="M23 4L11 22h8l-3 14 13-19h-8z" fill="currentColor" fillOpacity=".2" /><path d="M5 10l4 2M35 10l-4 2M4 26l4-1M36 26l-4-1" strokeWidth="2" /></svg>
    case 'doble-jack': return <svg {...common} stroke="none" fill="currentColor"><text x="20" y="28" textAnchor="middle" fontFamily="Impact,'Arial Narrow',sans-serif" fontSize="24" fontWeight="900">+2</text></svg>
    case 'jack-gordo': return <svg {...common} stroke="none" fill="currentColor"><text x="20" y="28" textAnchor="middle" fontFamily="Impact,'Arial Narrow',sans-serif" fontSize="24" fontWeight="900">+4</text></svg>
  }
}
