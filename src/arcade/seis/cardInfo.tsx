import type { Special } from './engine.ts'

/** One-line effect of each special card, shown when the player taps it. */
export const SPECIAL_INFO: Record<Special, { icon: string; text: string }> = {
  yeppo: { icon: '🌸', text: 'Yeppo te echa un cable: escudo contra el próximo marrón, o robar y jugar.' },
  panas: { icon: '🤝', text: 'Elige un pana: protección mutua un turno o intercambiar una carta.' },
  'panas-fuerte': { icon: '🛡️', text: 'Protección larga con un pana durante dos vueltas.' },
  'jack-cruzado': { icon: '🔀', text: 'Cambia el sentido y el siguiente solo puede tirar Jack.' },
  drop: { icon: '💥', text: 'DROP: todos roban una y el siguiente se salta el turno.' },
  resaca: { icon: '🥴', text: 'El siguiente, de resaca: roba una y pasa, o roba dos y tira la que quiera.' },
  wishlist: { icon: '📝', text: 'Mira tres cartas del mazo: quédate una y el siguiente se come otra.' },
  cambio: { icon: '🎨', text: 'Elige color y, si quieres, exige un símbolo o número.' },
  'flor-negra': { icon: '🖤', text: 'Elige color y llévate escudo o consejo de Yeppo.' },
  'flor-blanca': { icon: '🤍', text: 'Comodín suave: elige color y Yeppo te da un consejo.' },
  'vinilo-rallado': { icon: '💿', text: 'El siguiente roba una y juega a ciegas su próximo turno.' },
  'luz-estrobo': { icon: '🔦', text: 'Todos enseñan una carta: elige una y dásela a quien quieras (también la tuya).' },
  'doble-jack': { icon: '➕2', text: 'El siguiente roba dos cartas.' },
  'jack-gordo': { icon: '➕4', text: 'El siguiente roba cuatro (tres si sois dos) y pierde el turno. Solo sobre un Jack o si no tienes otra.' },
}

/** Symbol art for normal cards (the flower always has six petals). */
export function SymbolArt({ symbol, size = 40 }: { symbol: string; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 40 40', 'aria-hidden': true } as const
  if (symbol === 'flor') return <svg {...common}><g fill="none" stroke="currentColor" strokeWidth="2.4">{[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 - Math.PI / 2; return <circle key={i} cx={20 + Math.cos(a) * 9} cy={20 + Math.sin(a) * 9} r="7" /> })}</g><circle cx="20" cy="20" r="7" fill="currentColor" /></svg>
  if (symbol === 'vinilo') return <svg {...common}><circle cx="20" cy="20" r="16" fill="currentColor" /><circle cx="20" cy="20" r="11" fill="none" stroke="#ffffff55" strokeWidth="1" /><circle cx="20" cy="20" r="7" fill="none" stroke="#ffffff55" strokeWidth="1" /><circle cx="20" cy="20" r="4" fill="#ff789f" /><circle cx="20" cy="20" r="1.2" fill="#101011" /></svg>
  if (symbol === 'jack') return <svg {...common}><path d="M8 32l9-9" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><rect x="15" y="10" width="10" height="16" rx="3" transform="rotate(45 20 18)" fill="currentColor" /><path d="M24 14l6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
  if (symbol === 'luz') return <svg {...common}><path d="M14 8h12l-2 14h-8z" fill="currentColor" /><path d="M20 22v4M10 34l6-8M30 34l-6-8M20 26v10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" opacity=".7" /></svg>
  return <span style={{ fontSize: size * 0.95, lineHeight: 1 }}>{symbol}</span>
}
