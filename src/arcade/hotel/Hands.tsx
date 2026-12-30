import { useEffect, useReducer, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { haptic } from '../../ui/haptics.ts'
import type { Act } from './engine.ts'
import type { Sound } from './sound.ts'
import { COINS, GESTURES, layerAt, LAYERS, lift, press, shown, signal, subject, TAKES, tune, watching, type Play } from './gestures.ts'

/** The little game of each room: a paper card with one thing to do with one finger. It only draws and passes touches on. */
const INK = '#121214', PAPER = '#f3f0e8', LIME = '#d9ff6b', RED = '#ff5b4a'
export const SHADES = [{ name: 'lima', color: '#a8cc35' }, { name: 'rosa', color: '#ff789f' }, { name: 'azul', color: '#3f7be0' }, { name: 'negra', color: '#2a2836' }]
const GARMENT = [{ name: 'camiseta', d: 'M14 8 4 15l5 9 5-3v23h20V21l5 3 5-9-10-7c-3 6-17 6-20 0z' }, { name: 'gorra', d: 'M6 32c0-14 8-21 18-21s17 7 17 18l5 1c2 3-1 6-6 6L6 36z' }, { name: 'falda', d: 'M15 8h18v6l9 28H6l9-28z' }, { name: 'zapatilla', d: 'M5 18c5 3 10 2 13-3l14 13c6 2 11 3 11 9v4H5z' }]
const SHAPE = ['M24 6a18 18 0 1 0 .1 0z', 'M8 8h32v32H8z', 'M24 5 43 41H5z', 'M24 4l6 13 14 2-10 10 2 14-12-7-12 7 2-14L4 19l14-2z']
const LAMPS = ['#ff789f', '#d9ff6b', '#5c93ff', '#ffd24a', '#ba9efa', '#3fe08f']
const Garment = ({ k, size = 46 }: { k: number; size?: number }) => <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true"><path d={GARMENT[k >> 2].d} fill={SHADES[k & 3].color} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /></svg>
const Shape = ({ s, c, size = 46 }: { s: number; c: number; size?: number }) => <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true"><path d={SHAPE[s]} fill={SHADES[c].color} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" /></svg>
const Cup = ({ on }: { on: boolean }) => <svg viewBox="0 0 48 48" width="70" height="70" aria-hidden="true"><path d="M5 14 24 5l19 9v22l-19 8-19-8z" fill="#c98f55" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" /><path d="M5 14l19 8 19-8M24 22v22" fill="none" stroke={INK} strokeWidth="2" />{on ? <path d="M9 21l10 4.5c0 5-1.5 8-5 6.5S9 25 9 21zM14 32v6m-3-1.5 6 2.6" fill="#fff" stroke={INK} strokeWidth="1.6" /> : <path d="m9 24 10 4.5m-10 1 6 2.7" fill="none" stroke={INK} strokeWidth="2" />}</svg>

function Art({ p }: { p: Play }) {
  switch (p.id) {
    case 'recepcion': return <div className="ha-pair"><figure><Shape s={p.data[0]} c={p.data[1]} /><figcaption>Hoy</figcaption></figure><figure className="is-pass"><Shape s={p.data[2]} c={p.data[3]} /><figcaption>Su pase</figcaption></figure></div>
    case 'envios': return <div className="ha-row"><Cup on={p.data[Math.min(p.n, p.data.length - 1)] === 0} /><ol className="ha-dots">{p.data.map((_, i) => <li key={i} className={i < p.n ? 'is-on' : ''} />)}</ol></div>
    case 'musica': return <svg viewBox="0 0 300 74" className="ha-art" aria-hidden="true"><path d="M0 37h300" stroke="#4a4a50" strokeWidth="3" /><path d="M62 6v62" stroke={LIME} strokeWidth="6" />{p.data.map((t, i) => { const x = 62 + (t - p.t) * 132; return i >= p.n && x > -20 && x < 330 ? <circle key={i} cx={x} cy="37" r={Math.abs(t - p.t) < 0.12 ? 19 : 15} fill="#ba9efa" stroke={INK} strokeWidth="3" /> : null })}</svg>
    case 'moda': { const r = Math.min(1, p.n) * 5; return <div className="ha-row"><span className="ha-think"><Garment k={p.data[r]} size={58} /></span><b>{GARMENT[p.data[r] >> 2].name} {SHADES[p.data[r] & 3].name}</b></div> }
    case 'video': { const x = 150 + subject(p) * 128, y = 44 - Math.max(0, 1 - Math.abs(subject(p)) * 1.6) * 22, near = Math.abs(subject(p)) < 0.17; return <svg viewBox="0 0 300 74" className="ha-art" aria-hidden="true"><path d="M0 70h300" stroke="#4a4a50" strokeWidth="4" /><g transform={`translate(${x} ${y})`} stroke={PAPER} strokeWidth="6" strokeLinecap="round" fill="none"><circle cx="0" cy="-22" r="8" fill={PAPER} stroke="none" /><path d={near ? 'M0-12V6M-16-22 0-8l16-14M0 6l-12 12M0 6l12 12' : 'M0-12V6M-10 0 0-8l10 8M0 6l-7 17M0 6l7 17'} /></g><path d="M112 22V6h16M172 6h16v16M188 54v16h-16M128 70h-16V54" fill="none" stroke={near ? LIME : RED} strokeWidth="5" />{Array.from({ length: TAKES }, (_, i) => <circle key={i} cx={274 + i * 14} cy="12" r="5" fill={i < p.n ? RED : '#4a4a50'} />)}</svg> }
    case 'primos': { const W = 200, x0 = 50, at = p.on && p.score === null ? layerAt(p) : 0.5; return <svg viewBox="0 0 300 74" className="ha-art" aria-hidden="true"><path d="M30 71h240" stroke="#4a4a50" strokeWidth="4" />{p.data.map((c, i) => <rect key={i} x={x0 + (c - Math.max(0.05, p.got) / 2) * W} y={57 - i * 13} width={Math.max(0.05, p.got) * W} height="12" fill={['#ff8a3c', '#ffb347', '#ff8a3c', '#ffb347', '#ff8a3c'][i % 5]} stroke={INK} strokeWidth="1.5" />)}{p.score === null && p.n < LAYERS && <rect x={x0 + (at - p.got / 2) * W} y={57 - p.data.length * 13 - 2} width={p.got * W} height="12" fill={LIME} stroke={INK} strokeWidth="1.5" />}</svg> }
    case 'azotea': { const top = 66 - p.data[0] * 54, now = 66 - Math.min(1.04, p.x) * 54; return <svg viewBox="0 0 300 74" className="ha-art" aria-hidden="true"><path d="M112 6l8 60h60l8-60" fill="none" stroke={PAPER} strokeWidth="5" strokeLinejoin="round" /><path d={`M${188 - (1 - (now - 6) / 60) * 0 - ((now - 6) / 60) * 8 - 2.5} ${now}H${112 + ((now - 6) / 60) * 8 + 2.5}L122.5 64h55z`} fill="#ffb347" opacity={p.x > 0.01 ? 1 : 0} />{p.x > 0.05 && <path d={`M118 ${now}h64`} stroke="#fff6e0" strokeWidth="5" />}<path d={`M96 ${top}h108`} stroke={LIME} strokeWidth="4" strokeDasharray="9 5" />{p.hold && <path d={`M150-4V${now}`} stroke="#ffb347" strokeWidth="6" />}</svg> }
    case 'tienda': return <div className="ha-row ha-change"><span>Le debes <b>{p.data[0]}</b></span><span className={p.x > p.data[0] ? 'is-bad' : ''}>Llevas <b>{p.x}</b></span></div>
    case 'radio': { const s = signal(p); return <svg viewBox="0 0 300 74" className="ha-art" aria-hidden="true"><path d={`M0 37${Array.from({ length: 60 }, (_, i) => { const x = (i + 1) * 5, clean = Math.sin(x * 0.12 + p.t * 9) * 24, dirt = Math.sin(i * 91.7 + Math.floor(p.t * 14) * 7) * 28; return `L${x} ${(37 + clean * s + dirt * (1 - s)).toFixed(1)}` }).join('')}`} fill="none" stroke={s > 0.84 ? LIME : RED} strokeWidth="4" strokeLinejoin="round" /></svg> }
    case 'arcade': return null
    case 'sala': return <p className="ha-say">{!p.on ? 'Cuatro notas y te toca' : watching(p) ? 'Mira…' : `Ahora tú: ${p.n}/${p.data.length}`}</p>
    case 'sello': return null
  }
}
/** Dots joined by dragging, or tapped one by one. */
function Sign({ p, onPress }: { p: Play; onPress: (k: number) => void }) {
  const box = useRef<SVGSVGElement>(null), at = (i: number) => [p.data[i * 2] * 300, p.data[i * 2 + 1] * 116] as const
  const touch = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 300, y = (e.clientY - r.top) / r.height * 116; if (e.buttons === 0 && e.pointerType === 'mouse') return; if (p.n < 5) { const [a, b] = at(p.n); if (Math.hypot(a - x, b - y) < 24) onPress(p.n) } }
  return <svg ref={box} viewBox="0 0 300 116" className="ha-art ha-sign" onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); touch(e) }} onPointerMove={touch} role="img" aria-label="Cinco puntos para unir. También con la tecla espacio">
    <path d="M12 104h276" stroke="#8a8a90" strokeWidth="2" strokeDasharray="6 5" />{p.n > 1 && <path d={`M${Array.from({ length: p.n }, (_, i) => at(i).join(' ')).join('L')}`} fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />}
    {[0, 1, 2, 3, 4].map(i => { const [x, y] = at(i); return <g key={i}><circle cx={x} cy={y} r={i === p.n ? 17 : 13} fill={i < p.n ? INK : i === p.n ? LIME : '#ffffff'} stroke={INK} strokeWidth="3" /><text x={x} y={y + 6} textAnchor="middle" fontSize="16" fontWeight="800" fill={i < p.n ? PAPER : INK}>{i + 1}</text></g> })}
  </svg>
}
const verdict = (s: number) => s >= 0.92 ? '¡Bordado!' : s >= 0.6 ? '¡Bien!' : s >= 0.3 ? 'Pasable' : 'Otra vez será'

export function Hands({ act, streak, sound }: { act: Act; streak: number; sound: Sound | null }) {
  const p = act.play, [, draw] = useReducer((n: number) => n + 1, 0), info = GESTURES[p.id]
  useEffect(() => { let id = 0; let heard = -1; const loop = () => { const k = shown(act.play); if (k !== heard) { heard = k; if (k >= 0) sound?.key(k) } if (act.play.id === 'radio') sound?.tuning(act.play.score === null ? signal(act.play) : null); draw(); id = requestAnimationFrame(loop) }; id = requestAnimationFrame(loop); return () => { cancelAnimationFrame(id); sound?.tuning(null) } }, [act, sound])
  const hit = (k = 0) => { if (p.score !== null) return; const cold = !p.on; sound?.wake(); if (!watching(p)) haptic('selection')
    press(p, k)
    // The beats of the card start on the next beat of the song.
    if (p.id === 'musica' && cold) p.t = -(sound?.toBeat() ?? 0)
    if (p.id === 'sala') { if (!cold && !watching(p)) sound?.key(k) } else if (cold && info.starts) sound?.tap(); else sound?.hit(p.good !== false)
    draw()
  }
  useEffect(() => {
    const mine = (e: KeyboardEvent) => !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement)
    // A key of the game counts even with a button focused, which only wants the space bar.
    const free = (e: KeyboardEvent) => !(e.target instanceof HTMLInputElement)
    const down = (e: KeyboardEvent) => { if (e.repeat || !free(e)) return; const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n) hit(Number(n[1]) - 1); else if (e.code === 'Space' && mine(e)) { e.preventDefault(); hit(p.id === 'sello' ? p.n : 0) } }, up = (e: KeyboardEvent) => { if (e.code === 'Space' && mine(e)) lift(p) }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  })
  /** Fingers answer on touch; keyboards and screen readers, on click. */
  const tap = (k: number) => ({ onPointerDown: (e: PointerEvent) => { e.stopPropagation(); hit(k) }, onClick: (e: { detail: number }) => { if (e.detail === 0) hit(k) } })
  const one = (label: string) => <button type="button" className="ha-one" {...tap(0)}>{label}</button>
  const cold = info.starts && !p.on, options: ReactNode = (() => {
    switch (p.id) {
      case 'recepcion': return <div className="ha-keys is-2"><button type="button" className="is-yes" {...tap(0)}>Es el de hoy</button><button type="button" className="is-no" {...tap(1)}>Es falso</button></div>
      case 'envios': return <div className="ha-keys is-2"><button type="button" className="is-no" {...tap(0)}>Frágil</button><button type="button" className="is-yes" {...tap(1)}>Normal</button></div>
      case 'moda': return <div className="ha-keys is-4">{p.data.slice(Math.min(1, p.n) * 5 + 1, Math.min(1, p.n) * 5 + 5).map((k, i) => <button key={`${p.n}${i}`} type="button" aria-label={`${GARMENT[k >> 2].name} ${SHADES[k & 3].name}`} {...tap(i)}><Garment k={k} /></button>)}</div>
      case 'azotea': return <button type="button" className="ha-one" onPointerDown={e => { e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); hit() }} onPointerUp={() => lift(p)} onPointerCancel={() => lift(p)} onClick={e => { if (e.detail === 0) { if (p.hold) lift(p); else hit() } }}>{p.hold ? 'Suelta en la marca' : 'Mantén para servir'}</button>
      case 'tienda': return <div className="ha-keys is-3">{COINS.map((c, i) => <button key={c} type="button" className="ha-coin" aria-label={`Moneda de ${c}`} {...tap(i)}>{c}</button>)}</div>
      case 'radio': return <input type="range" className="ha-dial" min="0" max="1000" value={Math.round(p.x * 1000)} aria-label="Dial" onPointerDown={e => e.stopPropagation()} onChange={e => { tune(p, Number(e.target.value) / 1000); draw() }} />
      case 'arcade': return <div className="ha-keys is-3 is-pads">{LAMPS.map((c, i) => <button key={c} type="button" aria-label={`Botón ${i + 1}${p.on && p.data[p.n] === i ? ', encendido' : ''}`} style={{ '--lamp': c } as CSSProperties} className={p.on && p.score === null && p.data[p.n] === i ? 'is-lit' : ''} {...tap(i)} />)}</div>
      case 'sala': { const lit = shown(p); return <div className="ha-keys is-4 is-pads">{LAMPS.slice(0, 4).map((c, i) => <button key={c} type="button" aria-label={`Tecla ${i + 1}${lit === i ? ', suena' : ''}`} style={{ '--lamp': c } as CSSProperties} className={lit === i || (!watching(p) && p.n > 0 && p.ago < 0.16 && p.data[p.n - 1] === i) ? 'is-lit' : ''} {...tap(i)} />)}</div> }
      case 'sello': return <Sign p={p} onPress={hit} />
      case 'musica': return one('¡Ahora!')
      case 'video': return one('Grabar')
      case 'primos': return one('Soltar capa')
    }
  })()
  const done = p.score !== null, flash = p.ago < 0.28 && p.good !== null ? p.good ? ' is-good' : ' is-bad' : ''
  return <section className={`ha-card${flash}`} aria-label={info.title}>
    <header><h2>{info.title}</h2>{streak > 1 && <b>Racha {streak}</b>}</header>
    {done ? <p className="ha-end" role="status">{verdict(p.score!)}</p> : <>{!(cold && p.id === 'arcade') && <Art p={p} />}{cold ? one('Empezar') : options}<p className="ha-how">{info.how}</p></>}
    {p.on && !done && <i className="ha-time" style={{ transform: `scaleX(${Math.max(0, 1 - p.t / info.seconds)})` }} />}
  </section>
}
