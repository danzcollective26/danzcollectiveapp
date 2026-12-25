import type React from 'react'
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

/** Card back: the full Danz Collective wordmark, the flower and «Seis in the morning». */
export function CardBack() {
  return <span className="seis-backart" aria-hidden="true">
    <svg className="seis-backflower" viewBox="0 0 100 100"><g fill="none" strokeWidth="6">{[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 - Math.PI / 2; return <circle key={i} cx={50 + Math.cos(a) * 30} cy={50 + Math.sin(a) * 30} r="17" /> })}</g><circle cx="50" cy="50" r="19" /></svg>
    <i className="seis-backword" />
    <em>Seis in the morning</em>
  </span>
}

/** One-liner with a joke for each special: on the info panel and when it hits the table. */
export const SPECIAL_QUIP: Record<Special, string> = {
  yeppo: 'Yeppo invita. Hoy no pagas ni un marrón.',
  panas: 'Tú y yo contra el mundo. Bueno, un turno.',
  'panas-fuerte': 'Amistad blindada hasta el after.',
  'jack-cruzado': '¡Media vuelta! Y ahora solo se baila Jack.',
  drop: 'Cuando cae el drop, cae carta pa’ todos.',
  resaca: 'Ibuprofeno, agua y a elegir tu castigo.',
  wishlist: 'Querido DJ: pido esta, esta no, esta sí.',
  cambio: 'El DJ cambia de tema y tú, de color.',
  'flor-negra': 'Elegancia oscura. Aquí mando yo.',
  'flor-blanca': 'Paz, amor y un consejito de Yeppo.',
  'vinilo-rallado': 'Rrrrrasss… ahora juegas a ciegas.',
  'luz-estrobo': 'Todos enseñan carta. Nadie parpadea.',
  'doble-jack': 'Dos cartitas de regalo. De nada.',
  'jack-gordo': 'Cuatro cartas y a la barra a pensar.',
}

/* Cartoon faces for the specials: shapes in the card's accent (currentColor), features in ink. */
const INK = '#101011', CREAM = '#fbf6e9'
const Eyes = ({ x1, x2, y, r = 1.7 }: { x1: number; x2: number; y: number; r?: number }) => <g fill={INK}><circle cx={x1} cy={y} r={r} /><circle cx={x2} cy={y} r={r} /><circle cx={x1 + 0.5} cy={y - 0.6} r={r * 0.35} fill={CREAM} /><circle cx={x2 + 0.5} cy={y - 0.6} r={r * 0.35} fill={CREAM} /></g>
const Smile = ({ x, y, w = 5 }: { x: number; y: number; w?: number }) => <path d={`M${x - w / 2} ${y}q${w / 2} ${w * 0.7} ${w} 0`} fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
const Blush = ({ x1, x2, y }: { x1: number; x2: number; y: number }) => <g fill="#ff7aa0" opacity=".7"><ellipse cx={x1} cy={y} rx="1.8" ry="1" /><ellipse cx={x2} cy={y} rx="1.8" ry="1" /></g>
const Petals = ({ fill, stroke = INK, r = 6.4, d = 9.2 }: { fill: string; stroke?: string; r?: number; d?: number }) => <g fill={fill} stroke={stroke} strokeWidth="1.4">{[0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 - Math.PI / 2; return <circle key={i} cx={20 + Math.cos(a) * d} cy={20 + Math.sin(a) * d} r={r} /> })}</g>
const Cup = ({ x, tilt, glasses = false }: { x: number; tilt: number; glasses?: boolean }) => <g transform={`rotate(${tilt} ${x} 24)`}>
  <path d={`M${x - 5.5} 13h11l-1.4 18h-8.2z`} fill="currentColor" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
  <path d={`M${x - 5} 16h10`} stroke={CREAM} strokeWidth="1.2" opacity=".7" />
  {glasses ? <g fill={INK}><rect x={x - 4.6} y="20" width="4" height="2.6" rx="1" /><rect x={x + 0.6} y="20" width="4" height="2.6" rx="1" /><path d={`M${x - 0.6} 21h1.2`} stroke={INK} strokeWidth="1" /></g> : <Eyes x1={x - 2.2} x2={x + 2.2} y={21.5} r={1.3} />}
  <Smile x={x} y={25.2} w={3.6} />
</g>
const Plug = ({ x, y, s = 1, dizzy = false, grin = false }: { x: number; y: number; s?: number; dizzy?: boolean; grin?: boolean }) => <g transform={`translate(${x} ${y}) scale(${s})`}>
  <rect x="-1.4" y="-15" width="2.8" height="6" rx="1" fill={CREAM} stroke={INK} strokeWidth="1" />
  <rect x="-6" y="-10" width="12" height="18" rx="4" fill="currentColor" stroke={INK} strokeWidth="1.3" />
  <path d="M-1.5 8v5" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
  {dizzy ? <g fill="none" stroke={INK} strokeWidth="1"><path d="M-3.6 -3.5a1.4 1.4 0 1 1 1 1.6" /><path d="M2.4 -3.5a1.4 1.4 0 1 1 1 1.6" /></g> : <Eyes x1={-2.6} x2={2.6} y={-3} r={1.3} />}
  {grin ? <path d="M-3.2 1.2q3.2 3.6 6.4 0z" fill={INK} /> : <Smile x={0} y={1.6} w={4} />}
</g>

/** Specials as little characters (40×40). */
export function SpecialArt({ special, size = 40 }: { special: Special; size?: number }) {
  const svg = (children: React.ReactNode) => <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="seis-sp-art" data-sp={special}>{children}</svg>
  switch (special) {
    case 'yeppo': return svg(<><Petals fill="currentColor" /><circle cx="20" cy="20" r="7" fill={CREAM} stroke={INK} strokeWidth="1.4" /><path d="M16 18.6q1.5-1.3 3 0" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" /><circle cx="23" cy="18.6" r="1.3" fill={INK} /><path d="M16.6 21.6q3.4 3.4 6.8 0z" fill={INK} /><path d="M19 23.2q1 1.8 2.4 0" fill="#ff7aa0" /><Blush x1={15.2} x2={24.8} y={21} /></>)
    case 'panas': return svg(<><Cup x={13} tilt={-14} /><Cup x={27} tilt={14} /><g stroke={CREAM} strokeWidth="1.4" strokeLinecap="round"><path d="M20 6v3M16 7.5l1.4 2M24 7.5l-1.4 2" /></g></>)
    case 'panas-fuerte': return svg(<><Cup x={13} tilt={-8} glasses /><Cup x={27} tilt={8} glasses /><path d="M20 4.5l1.4 2.9 3.1.4-2.3 2.1.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.1 3.1-.4z" fill={CREAM} stroke={INK} strokeWidth=".8" /><path d="M14 30.5q6 4 12 0" fill="none" stroke={CREAM} strokeWidth="2" strokeLinecap="round" /></>)
    case 'jack-cruzado': return svg(<><path d="M33 12a14 14 0 0 0-24 2" fill="none" stroke={CREAM} strokeWidth="2" strokeLinecap="round" /><path d="M7 10.5l2 4 3.6-2.6" fill="none" stroke={CREAM} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M7 28a14 14 0 0 0 24-2" fill="none" stroke={CREAM} strokeWidth="2" strokeLinecap="round" /><path d="M33 29.5l-2-4-3.6 2.6" fill="none" stroke={CREAM} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><Plug x={20} y={22} s={0.95} dizzy /></>)
    case 'drop': return svg(<><g fill="none" stroke={CREAM} strokeWidth="1.6" strokeLinecap="round"><path d="M31 13q3 7 0 14M34.5 10q5 10 0 20" /><path d="M9 13q-3 7 0 14M5.5 10q-5 10 0 20" /></g><rect x="11" y="7" width="18" height="26" rx="3" fill="currentColor" stroke={INK} strokeWidth="1.4" /><circle cx="20" cy="25" r="5.2" fill={INK} /><circle cx="20" cy="25" r="2.6" fill="currentColor" /><path d="M14.5 13.2l3.3 1.4M25.5 13.2l-3.3 1.4" stroke={INK} strokeWidth="1.4" strokeLinecap="round" /><circle cx="16.4" cy="16" r="1.3" fill={INK} /><circle cx="23.6" cy="16" r="1.3" fill={INK} /></>)
    case 'resaca': return svg(<><circle cx="20" cy="23" r="12" fill="currentColor" stroke={INK} strokeWidth="1.4" /><path d="M9.5 15.5q10.5-11 21 0q-10.5 3.5-21 0z" fill="#8fd6ff" stroke={INK} strokeWidth="1.2" /><path d="M20 6.5v3" stroke={INK} strokeWidth="1.2" /><g fill="none" stroke={INK} strokeWidth="1.1"><path d="M14 21.5a2 2 0 1 1 1.6 2.2" /><path d="M24 21.5a2 2 0 1 1 1.6 2.2" /></g><path d="M14.5 29q1.4-1.6 2.8 0t2.8 0 2.8 0 2.8 0" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" /><path d="M31 25q1.5 2.5 0 3.6q-1.5-1.1 0-3.6z" fill="#8fd6ff" /></>)
    case 'wishlist': return svg(<><rect x="9" y="6" width="22" height="28" rx="3" fill={CREAM} stroke={INK} strokeWidth="1.4" /><path d="M13 24h14M13 28h9" stroke={INK} strokeWidth="1.2" strokeLinecap="round" opacity=".5" /><path d="M14.5 13.4c-1.6-1.9-4 .4-1.8 2.4l1.8 1.6 1.8-1.6c2.2-2-.2-4.3-1.8-2.4z" fill="currentColor" stroke={INK} strokeWidth=".8" /><path d="M25.5 13.4c-1.6-1.9-4 .4-1.8 2.4l1.8 1.6 1.8-1.6c2.2-2-.2-4.3-1.8-2.4z" fill="currentColor" stroke={INK} strokeWidth=".8" /><Smile x={20} y={19.4} w={5} /><path d="M29 30l6-9 2 1.4-6 9-2.6.9z" fill="currentColor" stroke={INK} strokeWidth="1" /></>)
    case 'cambio': return svg(<><g stroke={INK} strokeWidth="1.2">
      <path d="M20 20L20 5A15 15 0 0 1 34.3 15.4Z" fill="#c8f04a" /><path d="M20 20L34.3 15.4A15 15 0 0 1 28.8 32.1Z" fill="#ff5c8a" />
      <path d="M20 20L28.8 32.1A15 15 0 0 1 11.2 32.1Z" fill="#9b7dff" /><path d="M20 20L11.2 32.1A15 15 0 0 1 5.7 15.4Z" fill="#35c6d8" />
      <path d="M20 20L5.7 15.4A15 15 0 0 1 20 5Z" fill="#2b2b33" /></g><circle cx="20" cy="20" r="8" fill={CREAM} stroke={INK} strokeWidth="1.3" /><Eyes x1={17.3} x2={22.7} y={18.6} r={1.3} /><path d="M16.4 21.4q3.6 4 7.2 0z" fill={INK} /></>)
    case 'flor-negra': return svg(<><Petals fill={INK} stroke="currentColor" /><circle cx="20" cy="20" r="7.2" fill="currentColor" stroke={INK} strokeWidth="1.3" /><g fill={INK}><rect x="14.6" y="17" width="4.8" height="3" rx="1.2" /><rect x="20.6" y="17" width="4.8" height="3" rx="1.2" /><path d="M19.2 18h1.6" stroke={INK} strokeWidth="1" /></g><path d="M17.6 23q2.4 1.4 4.8-.6" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" /></>)
    case 'flor-blanca': return svg(<><ellipse cx="20" cy="5.2" rx="7" ry="2" fill="none" stroke="currentColor" strokeWidth="1.6" /><Petals fill={CREAM} /><circle cx="20" cy="20" r="7" fill="currentColor" stroke={INK} strokeWidth="1.3" /><g fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round"><path d="M16 19q1.5-1.4 3 0" /><path d="M21 19q1.5-1.4 3 0" /></g><Smile x={20} y={22} w={4.4} /><Blush x1={15.4} x2={24.6} y={21.6} /></>)
    case 'vinilo-rallado': return svg(<><circle cx="20" cy="20" r="15" fill={INK} stroke="currentColor" strokeWidth="1.4" /><circle cx="20" cy="20" r="11" fill="none" stroke="#ffffff22" /><circle cx="20" cy="20" r="7.5" fill="currentColor" stroke={INK} strokeWidth="1" /><path d="M16.4 18.8l2-1M23.6 18.8l-2-1" stroke={INK} strokeWidth="1.1" strokeLinecap="round" /><circle cx="17.4" cy="19.8" r="1" fill={INK} /><circle cx="22.6" cy="19.8" r="1" fill={INK} /><path d="M17.6 23.6q2.4-1.8 4.8 0" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" /><path d="M29 5l-4 6 4 2-4 7" fill="none" stroke={CREAM} strokeWidth="1.8" strokeLinejoin="round" /><g transform="rotate(-35 30 29)"><rect x="25" y="27" width="10" height="4.2" rx="1.6" fill="#f2c9a0" stroke={INK} strokeWidth=".8" /></g></>)
    case 'luz-estrobo': return svg(<><g stroke={CREAM} strokeWidth="1.6" strokeLinecap="round"><path d="M20 2.5v3M6.5 8l2.2 2.2M33.5 8l-2.2 2.2M3 20h3M34 20h3" /></g><path d="M20 7a10 10 0 0 0-6 18v4h12v-4a10 10 0 0 0-6-18z" fill="currentColor" stroke={INK} strokeWidth="1.4" /><rect x="14.5" y="29" width="11" height="5" rx="1.6" fill="#9a9aa6" stroke={INK} strokeWidth="1.1" /><g fill={INK}><path d="M16.2 14.5l.7 1.6 1.7.2-1.3 1.1.4 1.7-1.5-.9-1.5.9.4-1.7-1.3-1.1 1.7-.2z" /><path d="M23.8 14.5l.7 1.6 1.7.2-1.3 1.1.4 1.7-1.5-.9-1.5.9.4-1.7-1.3-1.1 1.7-.2z" /></g><ellipse cx="20" cy="23" rx="2.4" ry="2" fill={INK} /></>)
    case 'doble-jack': return svg(<><Plug x={13} y={23} s={0.78} grin /><Plug x={27} y={23} s={0.78} grin /><g transform="translate(20 8)"><circle r="6.5" fill={CREAM} stroke={INK} strokeWidth="1.2" /><text y="2.8" textAnchor="middle" fontFamily="Impact,'Arial Narrow',sans-serif" fontSize="8.5" fill={INK}>+2</text></g></>)
    case 'jack-gordo': return svg(<><rect x="18" y="2" width="4" height="7" rx="1.2" fill={CREAM} stroke={INK} strokeWidth="1" /><ellipse cx="20" cy="21" rx="14" ry="12.5" fill="currentColor" stroke={INK} strokeWidth="1.4" /><path d="M18.5 33.5v4M21.5 33.5v4" stroke={INK} strokeWidth="2.2" strokeLinecap="round" /><Eyes x1={15} x2={25} y={15.5} r={1.6} /><path d="M12.5 12.5l4 1.2M27.5 12.5l-4 1.2" stroke={INK} strokeWidth="1.3" strokeLinecap="round" /><path d="M14.5 19q5.5 4 11 0" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" /><ellipse cx="20" cy="26.5" rx="6" ry="4.2" fill={CREAM} stroke={INK} strokeWidth="1" /><text x="20" y="29.4" textAnchor="middle" fontFamily="Impact,'Arial Narrow',sans-serif" fontSize="8" fill={INK}>+4</text></>)
  }
}
