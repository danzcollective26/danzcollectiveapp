import { useEffect, useMemo, useRef } from 'react'
import { CHANGE } from './obstacles'
import { mult, PIECES, SHAKE_NEED } from './engine'
import { nextShot, SHOT_LEVELS, ZONE_LINES, ZONES, zoneOf } from './shotLevels'
import { TONES, WILD, type ShotLevel } from './shots'
import { isOpen, prizeOf, SKINS, type Skin } from './skins'
import { stickerPicture, STICKERS } from './stickers'
import { GIGS, nextGig, type Goal } from './tour'

/** Where the balls of LA BOLA start in the list of icons, and where their effects do. */
export const BALLS = 9, EFFECTS = 14
/** What a gig asks for, with its picture. */
export function GoalIcon({ goal, icons }: { goal: Goal; icons: string[] }) {
  if (goal.type === 'chain') return <b className="maleta-times" aria-hidden="true">×{mult(goal.n)}</b>
  const at = goal.type === 'make' ? goal.level : goal.type === 'throw' ? 7 : 6
  return icons[at] ? <img src={icons[at]} alt="" width="44" height="44"/> : null
}
export const Stars = ({ n }: { n: number }) => <span className="maleta-stars" role="img" aria-label={`${n} de 3 estrellas`}>{[1, 2, 3].map(i => <i key={i} data-on={i <= n || undefined}/>)}</span>

/** What a level of LA BOLA asks for, with how far it is. */
export function ShotGoals({ level, at, icons, label }: { level: ShotLevel; at: string; icons: string[]; label: string }) {
  const { ask, goal } = level, ball = (t: number) => icons[BALLS] && <img src={icons[BALLS + t]} alt="" width="44" height="44"/>
  if (ask?.type === 'set') return <ul className="maleta-goals is-set" aria-label="Encargo">{ask.tones.map((t, i) => <li key={t} data-done={at[i] === '1' || undefined} aria-label={`Bola ${TONES[t].name.toLowerCase()}: ${at[i] === '1' ? 'dentro' : 'falta'}`}>{ball(t)}</li>)}</ul>
  if (ask) return <ul className="maleta-goals" aria-label="Encargo"><li data-done={Number(at) >= ask.n || undefined} aria-label={`${ask.type === 'row' ? 'Seguidas' : 'En la caja dorada'}: ${at || 0} de ${ask.n}`}><i className="maleta-ask-mark" data-gold={ask.type === 'gold' || undefined} aria-hidden="true"/><b key={at}>{at || 0}/{ask.n}<small>{ask.type === 'row' ? 'SEGUIDAS' : 'DORADA'}</small></b></li></ul>
  return <ul className="maleta-goals" aria-label="Encargo"><li data-done={at === '1' || undefined} aria-label={`Consigue la bola ${label} en la caja`}>{ball(goal)}<b>{at === '1' ? 1 : 0}/1</b></li></ul>
}

/** A small case in the colours of its prize. */
export const CaseIcon = ({ skin }: { skin: Skin }) => <svg className="maleta-case" viewBox="0 0 64 52" aria-hidden="true" stroke="#120e16" strokeWidth="3" strokeLinejoin="round">
  <path d="M22 13V6q0-3 3-3h14q3 0 3 3v7" fill="none" strokeWidth="5"/><rect x="3" y="12" width="58" height="37" rx="6" fill={skin.id === 'serie' ? '#c9cdd6' : skin.metal}/><rect x="10" y="19" width="44" height="23" rx="3" fill={skin.foam}/>
  <g fill="#f6e9d2" stroke="none">{[0, 1, 2, 3, 4, 5].map(i => <circle key={i} cx={32 + Math.cos(i * Math.PI / 3) * 6} cy={30.5 + Math.sin(i * Math.PI / 3) * 6} r="3.6"/>)}<circle cx="32" cy="30.5" r="2.8" fill="#120e16"/></g></svg>
export function CasePicker({ skin, stars, ball, onPick }: { skin: Skin; stars: readonly number[]; ball: number; onPick: (skin: Skin) => void }) {
  return <div className="maleta-cases" role="group" aria-label="Tu maleta">{SKINS.map(s => { const open = isOpen(s, stars, ball), how = s.stars ? `con ${s.stars} estrellas de LA BOLA` : `en el bolo ${(s.gig ?? 0) + 1}`; return <button key={s.id} type="button" disabled={!open} aria-pressed={s.id === skin.id} aria-label={open ? s.name : `${s.name}: se gana ${how}`} onClick={() => onPick(s)}><CaseIcon skin={s}/><span>{open ? s.name : s.stars ? <>{s.stars} ★<br/>LA BOLA</> : `BOLO ${(s.gig ?? 0) + 1}`}</span></button> })}</div>
}

/** What each zone gives: 0 nothing yet, 1 its sticker, 2 the golden one, with every star of the zone. */
export const stickersOf = (shots: readonly number[]) => ZONES.map((_, z) => { const own = shots.slice(z * 10, z * 10 + 10); return own.every(n => n > 2) ? 2 : own.every(n => n > 0) ? 1 : 0 })
export function Sticker({ zone, gold, off }: { zone: number; gold: boolean; off?: boolean }) { const src = useMemo(() => stickerPicture(zone, gold), [zone, gold]); return <img className="maleta-sticker" data-off={off || undefined} src={src} alt={off ? '' : `Pegatina ${STICKERS[zone]}${gold ? ' dorada' : ''}`} width="96" height="96"/> }

/** The road of LA BOLA: it starts at the bottom, at the door of the club, and climbs until six in the morning. */
export function ShotMap({ stars, half, onBack, onPick }: { stars: readonly number[]; /** The ones left halfway. */ half: ReadonlySet<number>; onBack: () => void; onPick: (i: number) => void }) {
  const next = nextShot(stars), here = useRef<HTMLButtonElement>(null), total = stars.reduce((a, b) => a + b, 0), won = stickersOf(stars), place = (i: number) => ({ x: 50 + Math.sin(i * .82) * 31, y: 60 + (SHOT_LEVELS.length - 1 - i) * 82 + (ZONES.length - 1 - zoneOf(i)) * 148 }), high = place(0).y + 224
  useEffect(() => { here.current?.scrollIntoView({ block: 'center' }); here.current?.focus({ preventScroll: true }) }, [])
  const road = (to: number) => SHOT_LEVELS.slice(0, to + 1).map((_, i) => { const p = place(i); return `${i ? 'L' : 'M'}${p.x} ${p.y}` }).join('')
  return <section className="maleta-lobby maleta-map" role="dialog" aria-modal="true" aria-label="LA BOLA" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onBack() } }}>
    <header><button type="button" aria-label="Volver" onClick={onBack}>←</button><h1>LA BOLA</h1><b aria-label={`${total} de ${SHOT_LEVELS.length * 3} estrellas`}><i/>{total}/{SHOT_LEVELS.length * 3}</b></header>
    <div className="maleta-road"><div style={{ height: high }}>
      {ZONES.map((name, z) => <div key={name} className="maleta-zone" data-zone={z} aria-hidden="true" style={{ top: place(z * 10 + 9).y - (z === ZONES.length - 1 ? 60 : 41), height: place(z * 10).y - place(z * 10 + 9).y + (z === ZONES.length - 1 ? 60 : 41) + (z ? 189 : 224) }}/>)}
      <svg viewBox={`0 0 100 ${high}`} preserveAspectRatio="none" aria-hidden="true"><path d={road(SHOT_LEVELS.length - 1)} data-back/><path d={road(SHOT_LEVELS.length - 1)}/><path d={road(next)} data-done/></svg>
      {ZONES.map((name, z) => <div key={name} className="maleta-sign" style={{ top: place(z * 10).y + 112 }}><Sticker zone={z} gold={won[z] > 1} off={!won[z]}/><div><h2>{name}</h2><p>{ZONE_LINES[z]}</p></div></div>)}
      <ol>{SHOT_LEVELS.map((_, i) => { const p = place(i), open = i <= next; return <li key={i} style={{ left: `${p.x}%`, top: p.y }}><button type="button" ref={i === next ? here : undefined} disabled={!open} data-next={i === next && !stars[i] || undefined} data-half={half.has(i) || undefined} data-big={i % 10 === 9 || undefined} aria-label={open ? `Nivel ${i + 1}. ${stars[i]} de 3 estrellas${half.has(i) ? '. A medias' : ''}` : `Nivel ${i + 1}, cerrado`} onClick={() => onPick(i)}>{i + 1}</button>{stars[i] > 0 && <Stars n={stars[i]}/>}</li> })}</ol>
    </div></div>
  </section>
}
export function TourMap({ stars, half, ball, skin, onSkin, onBack, onPick }: { stars: readonly number[]; half: ReadonlySet<number>; ball: number; skin: Skin; onSkin: (skin: Skin) => void; onBack: () => void; onPick: (i: number) => void }) {
  const total = stars.reduce((a, b) => a + b, 0), upcoming = nextGig(stars)
  return <section className="maleta-lobby maleta-map" role="dialog" aria-modal="true" aria-label="LA GIRA" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onBack() } }}>
    <header><button type="button" aria-label="Volver" onClick={onBack}>←</button><h1>LA GIRA</h1><b aria-label={`${total} de ${GIGS.length * 3} estrellas`}><i/>{total}/{GIGS.length * 3}</b></header>
    <CasePicker skin={skin} stars={stars} ball={ball} onPick={onSkin}/>
    <ol>{GIGS.map((g, i) => <li key={g.name}><button type="button" disabled={i > upcoming} data-half={half.has(i) || undefined} data-big={g.big || undefined} data-next={i === upcoming && !stars[i] || undefined} autoFocus={i === upcoming} aria-label={i > upcoming ? `Bolo ${i + 1}, cerrado` : `Bolo ${i + 1}: ${g.name}. ${stars[i]} de 3 estrellas${half.has(i) ? '. A medias' : ''}`} onClick={() => onPick(i)}>
      <strong>{i + 1}</strong><span>{i > upcoming ? '···' : g.name}</span><Stars n={stars[i]}/>{!stars[i] && prizeOf(i) && <CaseIcon skin={prizeOf(i)!}/>}</button></li>)}</ol>
  </section>
}

/** How to play. In the menu it tells everything; in the pause, only the mode you are in. */
export function Help({ only }: { only?: string }) {
  const show = (id: string) => !only || only === id
  return <>{!only && <h2>JUNTA DOS IGUALES.</h2>}
    {only !== 'bola' && <><p>Arrastra el dedo para apuntar y suelta para dejar caer la pieza en la maleta. Si te arrepientes, suelta el dedo sobre un panel y no cae.</p><p>Dos piezas iguales que se tocan se convierten en la siguiente: {PIECES.map(p => p.name.toLowerCase()).join(', ')}. Encadenar uniones multiplica hasta ×3.</p><p><b>Dos Yeppos</b> juntos salen bailando y te dejan el hueco: 500 puntos.</p></>}
    {show('gira') && <p>En <b>LA GIRA</b> cada bolo te pide algo con las piezas contadas. Solo valen las que sacas tú uniendo. Cuantas más piezas te sobren, más estrellas. Los bolos gordos regalan una maleta nueva, que solo cambia el aspecto.</p>}
    {show('bola') && <p>En <b>LA BOLA</b> cuelas bolas en la caja del fondo. Dos iguales se unen y hacen la siguiente: {TONES.slice(0, WILD).map(t => t.name.toLowerCase()).join(', ')}. También se unen si se tocan al caer. La de espejos se une con cualquiera, la de hierro casi no rebota y la doble se parte en dos. La caja dorada sube la bola un color. Lo amarillo las lanza lejos. Cada zona da una pegatina para tu maleta, y con todas sus estrellas se vuelve dorada.</p>}
    {show('obstaculos') && <p><b>CON OBSTÁCULOS</b> se juega igual, sin encargos, pero dentro de la maleta hay cosas que desvían, arrastran o empujan las piezas. Cambian cada {CHANGE} piezas, y al cambiar tienes unos segundos de calma.</p>}
    {show('dia') && <p><b>LA DE HOY</b> es la misma maleta para todo el mundo y cambia cada noche. Puedes repetirla las veces que quieras: cuenta la mejor.</p>}
    {only !== 'bola' && <><p><b>MENEO</b> se carga con {SHAKE_NEED} uniones: tres golpes que remueven las piezas y echan fuera hasta tres de las pequeñas.</p><p>Si algo se queda por encima del borde, la luz se pone roja y la maleta no cierra.</p></>}
    {!only && <><p>Si sales a medias, la partida te espera donde la dejaste.</p><details><summary>TECLADO</summary><small>Flechas o A y D para mover, Espacio para soltar, M para el meneo, P o Esc para la pausa.</small></details></>}</>
}
