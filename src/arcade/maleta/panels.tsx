import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { MONTHS, months, page, type Days } from './days'
import { nextDay, specialOf } from './daily'
import { mult, PIECES, SHAKE_NEED, type Level } from './engine'
import { HOW, zoneStickers } from './feats'
import { num, sum } from './numbers'
import { CHANGE } from './obstacles'
import { PLACES, ZONE_PLACES } from './places'
import { nextShot, SHOT_LEVELS, ZONE_LINES, ZONES, zoneOf } from './shotLevels'
import { TONES, WILD, type ShotLevel } from './shots'
import { isOpen, prizeOf, SKINS, type Skin } from './skins'
import { openTill } from './skips'
import { stickerPicture, STICKERS } from './stickers'
import { soft } from './texts'
import { GIGS, nextGig, say, type Goal } from './tour'
import { WEEKS, weeksOpen } from './weeks'

/** Where the balls of LA BOLA start in the list of icons, and where their effects do. */
export const BALLS = 9, EFFECTS = 14
/** The same pictures as in the case, painted beforehand: they are there before the 3D is. Pieces, junk, fragile strip, balls and effects, in that order. */
export const Piece = ({ i, size = 40 }: { i: number; size?: number }) => <i className="maleta-piece" aria-hidden="true" style={{ width: size, height: size, backgroundPositionX: `${i / 15 * 100}%` }}/>
/** What a gig asks for, with its picture. */
export function GoalIcon({ goal, icons }: { goal: Goal; icons: string[] }) {
  if (goal.type === 'chain') return <b className="maleta-times" aria-hidden="true">×{mult(goal.n)}</b>
  if (goal.type === 'clear') return <CaseIcon skin={SKINS[0]}/>
  const at = 'level' in goal ? goal.level : goal.type === 'throw' ? 7 : 6
  return icons[at] ? goal.type === 'keep' ? <span className="maleta-fragile"><img src={icons[at]} alt="" width="44" height="44"/><img src={icons[8]} alt="" width="44" height="44"/></span> : <img src={icons[at]} alt="" width="44" height="44"/> : null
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

export function Sticker({ zone, gold, off }: { zone: number; gold: boolean; off?: boolean }) { const src = useMemo(() => stickerPicture(zone, gold), [zone, gold]); return <img className="maleta-sticker" data-off={off || undefined} src={src} alt={off ? '' : `Pegatina ${STICKERS[zone]}${gold ? ' dorada' : ''}`} width="96" height="96"/> }

/** How far the next case of LA BOLA is, or null when both are yours. */
export function nextCase(ball: number) { const skin = SKINS.find(s => s.stars !== undefined && s.stars > ball); return skin ? { skin, missing: skin.stars! - ball } : null }
export const missingStars = (n: number) => n === 1 ? 'Te falta 1 estrella' : `Te faltan ${n} estrellas`
/** The nine stickers, with what each one asks for. */
export function Album({ won }: { won: readonly number[] }) {
  return <><h3 className="maleta-h3">PEGATINAS <b>{won.filter(Boolean).length}/{won.length}</b></h3><ul className="maleta-album">{won.map((n, i) => <li key={STICKERS[i]} data-won={n || undefined}><Sticker zone={i} gold={n > 1} off={!n}/><span>{n > 1 ? 'Dorada. No hay más.' : n ? `Dorada: ${HOW[i].gold.toLowerCase()}` : HOW[i].how}</span></li>)}</ul></>
}

/** What is inside a level, in small: you see at a glance which one it is. */
export function MiniBoard({ level }: { level: ShotLevel }) {
  const y = (v: number) => 12 - v, box = (b: { x: number; w: number }, color: string) => <path d={`M${b.x - b.w / 2} ${10.7}V11.9H${b.x + b.w / 2}V10.7`} style={{ stroke: color }}/>
  return <svg className="maleta-mini" viewBox="-.3 2.4 10.6 9.9" aria-hidden="true" strokeLinecap="round">{level.bars.map((b, i) => <line key={i} x1={b.x1} y1={y(b.y1)} x2={b.x2 + .001} y2={y(b.y2)} strokeWidth={Math.max(.7, b.r * 2.2)} data-kick={b.kick ? '' : undefined} data-moves={b.spin || b.move ? '' : undefined}/>)}{box(level.box, 'var(--box)')}{level.plus && box(level.plus, '#ffb800')}</svg>
}

/** The road of LA BOLA: it starts at the bottom, at the door of the club, and climbs until six in the morning. */
export function ShotMap({ stars, left, half, onBack, onPick }: { stars: readonly number[]; /** Left for later. */ left: readonly number[]; /** The ones left halfway. */ half: ReadonlySet<number>; onBack: () => void; onPick: (i: number) => void }) {
  const next = nextShot(stars, left), till = openTill(stars, left), here = useRef<HTMLButtonElement>(null), total = stars.reduce((a, b) => a + b, 0), won = zoneStickers(stars), place = (i: number) => ({ x: 50 + Math.sin(i * .82) * 31, y: 60 + (SHOT_LEVELS.length - 1 - i) * 82 + (ZONES.length - 1 - zoneOf(i)) * 148 }), high = place(0).y + 224
  useEffect(() => { here.current?.scrollIntoView({ block: 'center' }); here.current?.focus({ preventScroll: true }) }, [])
  const road = (to: number) => SHOT_LEVELS.slice(0, to + 1).map((_, i) => { const p = place(i); return `${i ? 'L' : 'M'}${p.x} ${p.y}` }).join('')
  return <section className="maleta-lobby maleta-map" role="dialog" aria-modal="true" aria-label="LA BOLA" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onBack() } }}>
    <header><button type="button" aria-label="Volver" onClick={onBack}>←</button><h1>LA BOLA</h1><b aria-label={`${total} de ${SHOT_LEVELS.length * 3} estrellas`}><i/>{total}/{SHOT_LEVELS.length * 3}</b></header>
    {nextCase(total) && <p className="maleta-far"><CaseIcon skin={nextCase(total)!.skin}/>{missingStars(nextCase(total)!.missing)} para <b>{nextCase(total)!.skin.name}</b></p>}
    <div className="maleta-road"><div style={{ height: high }}>
      {ZONES.map((name, z) => <div key={name} className="maleta-zone" data-zone={z} aria-hidden="true" style={{ top: place(z * 10 + 9).y - (z === ZONES.length - 1 ? 60 : 41), height: place(z * 10).y - place(z * 10 + 9).y + (z === ZONES.length - 1 ? 60 : 41) + (z ? 189 : 224), background: PLACES[ZONE_PLACES[z]].foam }}/>)}
      <svg viewBox={`0 0 100 ${high}`} preserveAspectRatio="none" aria-hidden="true"><path d={road(SHOT_LEVELS.length - 1)} data-back/><path d={road(SHOT_LEVELS.length - 1)}/><path d={road(till)} data-done/></svg>
      {ZONES.map((name, z) => <div key={name} className="maleta-sign" style={{ top: place(z * 10).y + 112 }}><Sticker zone={z} gold={won[z] > 1} off={!won[z]}/><div><h2>{name}</h2><p>{ZONE_LINES[z]}</p></div></div>)}
      <ol>{SHOT_LEVELS.map((_, i) => { const p = place(i), open = i <= till; return <li key={i} style={{ left: `${p.x}%`, top: p.y }}><button type="button" ref={i === next ? here : undefined} disabled={!open} data-next={i === next && !stars[i] || undefined} data-half={half.has(i) || undefined} data-big={i % 10 === 9 || undefined} aria-label={open ? `Nivel ${i + 1}. ${stars[i]} de 3 estrellas${half.has(i) ? '. A medias' : ''}` : `Nivel ${i + 1}, cerrado`} onClick={() => onPick(i)}><MiniBoard level={SHOT_LEVELS[i]}/><b>{i + 1}</b></button>{stars[i] > 0 && <Stars n={stars[i]}/>}</li> })}</ol>
    </div></div>
  </section>
}
type Pass = { i: number; stars: number; half: boolean; onPick: (i: number) => void }
const label = (stars: number, half: boolean) => `${stars} de 3 estrellas${half ? '. A medias' : ''}`
/** EL BOLO DE LA SEMANA, wide, over the tour, and the ones of other weeks under it. */
function WeekPass({ i, stars, half, onPick, now }: Pass & { now?: boolean }) {
  const gig = WEEKS[i]
  return <button type="button" className="maleta-week" data-now={now || undefined} data-half={half || undefined} aria-label={`${now ? 'El bolo de la semana' : `Semana ${i + 1}`}: ${gig.name}. ${label(stars, half)}`} onClick={() => onPick(GIGS.length + i)}>
    <span><small>{now ? 'EL BOLO DE LA SEMANA' : `SEMANA ${i + 1}`}</small><strong>{gig.name}</strong>{now && <em>{soft(gig.goals.map(say).join(' y '))}</em>}</span><Stars n={stars}/></button>
}
export function TourMap({ stars, left, weeks, half, onBack, onPick }: { stars: readonly number[]; /** Left for later. */ left: readonly number[]; /** Stars of the gigs of the week. */ weeks: readonly number[]; half: ReadonlySet<number>; onBack: () => void; onPick: (i: number) => void }) {
  const total = sum(stars), upcoming = nextGig(stars, left), till = openTill(stars, left), [now, ...before] = useMemo(() => weeksOpen(new Date()), []), here = useRef<HTMLButtonElement>(null), pass = (i: number): Pass => ({ i, stars: weeks[i], half: half.has(GIGS.length + i), onPick })
  // Only as far as needed: the gig of the week stays whole if both fit.
  useEffect(() => { here.current?.focus({ preventScroll: true }); here.current?.scrollIntoView({ block: 'nearest' }) }, [])
  return <section className="maleta-lobby maleta-map" role="dialog" aria-modal="true" aria-label="LA GIRA" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onBack() } }}>
    <header><button type="button" aria-label="Volver" onClick={onBack}>←</button><h1>LA GIRA</h1><b aria-label={`${total} de ${GIGS.length * 3} estrellas`}><i/>{total}/{GIGS.length * 3}</b></header>
    <div className="maleta-scroll">
      <WeekPass {...pass(now)} now/>
      <ol>{GIGS.map((g, i) => <li key={g.name}><button type="button" disabled={i > till} data-half={half.has(i) || undefined} data-big={g.big || undefined} data-next={i === upcoming && !stars[i] || undefined} ref={i === upcoming ? here : undefined} aria-label={i > till ? `Bolo ${i + 1}, cerrado` : `Bolo ${i + 1}: ${g.name}. ${label(stars[i], half.has(i))}`} onClick={() => onPick(i)}>
        <strong>{i + 1}</strong><span>{i > till ? '···' : g.name}</span><Stars n={stars[i]}/>{!stars[i] && prizeOf(i) && <CaseIcon skin={prizeOf(i)!}/>}</button></li>)}</ol>
      {before.length > 0 && <><h2>DE OTRAS SEMANAS</h2><div className="maleta-weeks">{before.map(i => <WeekPass key={i} {...pass(i)}/>)}</div></>}
    </div>
  </section>
}

/** LA DE HOY: the case of today and the calendar with what you got every day. A day without playing is just a day. */
export function DayMap({ days, today, onBack, onPlay }: { days: Days; /** AAAAMMDD */ today: number; onBack: () => void; onPlay: () => void }) {
  const list = months(days, today), [at, setAt] = useState(list.length - 1), month = list[Math.min(at, list.length - 1)], marks = Object.entries(days).filter(([d]) => Math.floor(Number(d) / 100) === month), top = Math.max(0, ...marks.map(([, n]) => n)), played = Object.keys(days).length
  return <section className="maleta-lobby maleta-map" role="dialog" aria-modal="true" aria-label="LA DE HOY" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onBack() } }}>
    <header><button type="button" aria-label="Volver" onClick={onBack}>←</button><h1>LA DE HOY</h1><b>{played} {played === 1 ? 'DÍA' : 'DÍAS'}</b></header>
    <div className="maleta-scroll"><div className="maleta-calendar">
      <div className="maleta-day"><strong>{today % 100}</strong><span><b>{days[today] ? `${num(days[today])} puntos` : 'Maleta nueva'}</b><em>{days[today] ? 'Puedes mejorarla hasta las doce.' : 'La misma para todo el mundo.'}</em></span></div>
      {specialOf(today).name && <p className="maleta-news"><b>{specialOf(today).name}</b> {specialOf(today).text}</p>}<p className="maleta-far">Mañana: <b>{specialOf(nextDay(today)).name}</b></p>
      <button type="button" className="maleta-play" autoFocus onClick={onPlay}>{days[today] ? 'OTRO INTENTO' : 'JUGAR LA DE HOY'}</button>
      <nav><button type="button" aria-label="Mes anterior" disabled={at < 1} onClick={() => setAt(at - 1)}>←</button><h2 aria-live="polite">{MONTHS[month % 100 - 1]} {Math.floor(month / 100)}</h2><button type="button" aria-label="Mes siguiente" disabled={at >= list.length - 1} onClick={() => setAt(at + 1)}>→</button></nav>
      <ol className="maleta-page">{['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => <li key={d} data-head aria-hidden="true">{d}</li>)}{page(month).map((day, i) => day === null ? <li key={`hole${i}`} data-hole aria-hidden="true"/> : <li key={day} data-today={day === today || undefined} data-played={days[day] ? '' : undefined} data-top={days[day] && days[day] === top ? '' : undefined} aria-label={`${day % 100}${days[day] ? `: ${num(days[day])} puntos${days[day] === top ? ', la mejor del mes' : ''}` : ''}`}><i>{day % 100}</i>{days[day] > 0 && <b>{num(days[day])}</b>}</li>)}</ol>
    </div></div>
  </section>
}

/** How to play, drawn: a case from the side and the pieces themselves. */
const Drawing = ({ children, line }: { children?: ReactNode; line?: 'calm' | 'red' }) => <span className="maleta-drawing" aria-hidden="true" data-line={line}>{children}</span>
const at = (i: number, x: number, y: number, size: number, more?: CSSProperties) => <span key={`${i}${x}${y}`} style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, translate: '-50% -50%', ...more }}><Piece i={i} size={size}/></span>
/** In the menu it tells everything; in the pause, only the mode you are in. */
export function Help({ only }: { only?: string }) {
  const show = (id: string) => !only || only === id, pieces = only !== 'bola'
  return <div className="maleta-help">
    {pieces && <>
      <figure><Drawing line="calm">{at(0, 58, 16, 26)}<u style={{ left: '58%' }}/>{at(0, 58, 82, 26, { opacity: .4 })}{at(1, 26, 80, 32)}</Drawing><figcaption><b>ARRASTRA Y SUELTA</b>La pieza cae donde apuntas. ¿Te arrepientes? Suelta el dedo sobre un panel.</figcaption></figure>
      <figure><Drawing>{at(1, 15, 50, 26)}{at(1, 41, 50, 26)}<em>→</em>{at(2, 82, 50, 35)}</Drawing><figcaption><b>DOS IGUALES HACEN LA SIGUIENTE</b>Si una pieza provoca varias uniones seguidas, valen el doble y el triple.</figcaption></figure>
      <div className="maleta-chainof" role="img" aria-label={`De menor a mayor: ${PIECES.map(p => p.name.toLowerCase()).join(', ')}`}>{PIECES.map((p, i) => <Piece key={p.name} i={i as Level} size={24 + i * 4}/>)}</div>
      <figure><Drawing line="red">{at(4, 34, 66, 48)}{at(3, 68, 60, 38)}{at(2, 52, 26, 30)}</Drawing><figcaption><b>QUE NADA ASOME</b>Si algo se queda por encima de la línea, la maleta no cierra.</figcaption></figure>
      <figure><Drawing><span className="maleta-meneo">MENEO</span></Drawing><figcaption><b>MENEO</b>Se carga uniendo: {SHAKE_NEED} veces, y menos en los bolos cortos. Tres golpes, y fuera hasta tres piezas pequeñas.</figcaption></figure>
      <figure><Drawing>{at(6, 28, 50, 54)}{at(6, 72, 50, 54)}</Drawing><figcaption><b>DOBLE YEPPO</b>Salen bailando, te dejan el hueco y 500 puntos.</figcaption></figure>
    </>}
    {!only && <h3 className="maleta-h3">LOS MODOS</h3>}
    {show('gira') && <figure><Drawing>{at(4, 26, 50, 38)}<strong style={{ left: '71%' }}>0/2</strong></Drawing><figcaption><b>LA GIRA</b>Cada bolo pide algo con las piezas contadas. Solo valen las que haces tú. Si uno se te atraganta, podrás dejarlo para luego. Si te sobran, más estrellas. Y cada lunes, un bolo nuevo.</figcaption></figure>}
    {show('bola') && <><figure><Drawing>{at(9, 15, 50, 25)}{at(9, 40, 50, 25)}<em>→</em>{at(10, 82, 50, 33)}</Drawing><figcaption><b>LA BOLA</b>Cuela bolas en la caja del fondo. Dos iguales hacen la siguiente: {TONES.slice(0, WILD).map(t => t.name.toLowerCase()).join(', ')}.</figcaption></figure>
      <figure><Drawing>{at(13, 18, 50, 32)}<span className="maleta-stack">{at(12, 50, 50, 32)}{at(14, 50, 50, 32)}</span><span className="maleta-stack is-two">{at(11, 50, 50, 32)}{at(15, 50, 50, 32)}</span></Drawing><figcaption><b>BOLAS RARAS</b>La de espejos se une con cualquiera. La de hierro casi no rebota. La doble se parte en dos.</figcaption></figure></>}
    {show('obstaculos') && <figure><Drawing><svg viewBox="0 0 100 60">{[[24, 20], [50, 14], [76, 20], [38, 40], [62, 40]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" fill="#ff3e9e" stroke="#120e16" strokeWidth="2.5"/>)}</svg></Drawing><figcaption><b>CON OBSTÁCULOS</b>Hay cosas en medio y cambian cada {CHANGE} piezas. La segunda vuelta aprieta más.</figcaption></figure>}
    {show('libre') && <figure><Drawing line="calm"><u className="is-pad" style={{ left: '12%' }}/><u className="is-pad" style={{ left: '88%' }}/>{at(3, 50, 66, 40)}</Drawing><figcaption><b>LIBRE</b>Hasta que no cierre. Desde la pieza 100 la maleta se estrecha.</figcaption></figure>}
    {show('dia') && <figure><Drawing><strong style={{ left: '50%', fontSize: 40 }}>{new Date().getDate()}</strong></Drawing><figcaption><b>LA DE HOY</b>Las mismas piezas para todo el mundo, y cada día de la semana tiene lo suyo. Repite las veces que quieras: cuenta la mejor.</figcaption></figure>}
    {!only && <><p>Si sales a medias, la partida te espera.</p><details><summary>TECLADO</summary><p>Flechas o A y D para mover, Espacio para soltar, M para el meneo, P o Esc para la pausa.</p></details></>}
  </div>
}
