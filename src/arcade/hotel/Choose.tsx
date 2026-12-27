import { useState, type CSSProperties } from 'react'
import { FLOORS, HAIRS, LEGS, SHOES, SKINS, TINTS, TOPS, WALLS, type Look, type Paint, type Shade } from './looks.ts'

/** Swatches for clothes and paint. What is chosen shows at once on the place itself. */
function Row({ title, items, value, onPick }: { title: string; items: readonly Shade[]; value: number; onPick: (i: number) => void }) {
  return <div role="group" aria-label={title}><h3>{title}: <b>{items[value].name}</b></h3><div className="lo-swatches">{items.map((s, i) => <button key={s.name} type="button" className={s.color ? '' : 'is-word'} aria-label={s.name} aria-pressed={value === i} style={{ '--c': s.color } as CSSProperties} onClick={() => onPick(i)}>{s.color ? '' : s.name}</button>)}</div></div>
}
const PARTS = [{ id: 'top', name: 'Ropa' }, { id: 'hair', name: 'Pelo' }, { id: 'skin', name: 'Piel' }, { id: 'legs', name: 'Pantalón' }, { id: 'shoes', name: 'Pies' }] as const
/** One thing at a time, so the person being dressed is always in sight. */
export function Wardrobe({ look, onLook }: { look: Look; onLook: (l: Look) => void }) {
  const [part, setPart] = useState<typeof PARTS[number]['id']>('top'), set = (k: keyof Look) => (i: number) => onLook({ ...look, [k]: i })
  const words = (k: 'top' | 'hair', title: string, names: readonly string[], more = '') => <div role="group" aria-label={title}><h3>{title}: <b>{names[look[k]]}</b>{more}</h3><div className="lo-swatches">{names.map((n, i) => <button key={n} type="button" className="is-word" aria-pressed={look[k] === i} onClick={() => set(k)(i)}>{n}</button>)}</div></div>
  return <>
    <div className="lo-tabs lo-parts" role="tablist" aria-label="Qué cambiar">{PARTS.map(p => <button key={p.id} type="button" role="tab" aria-selected={part === p.id} onClick={() => setPart(p.id)}>{p.name}</button>)}</div>
    <div className="lo-choose lo-fixed">
      {part === 'top' && words('top', 'Arriba', TOPS.map(t => t.name), TOPS[look.top].print ? ' · de la tienda DANZ' : '')}
      {part === 'hair' && <>{words('hair', 'Pelo', HAIRS.map(h => h.name))}<Row title="Color" items={TINTS} value={look.tint} onPick={set('tint')} /></>}
      {part === 'skin' && <Row title="Piel" items={SKINS} value={look.skin} onPick={set('skin')} />}
      {part === 'legs' && <Row title="Pantalón" items={LEGS} value={look.legs} onPick={set('legs')} />}
      {part === 'shoes' && <Row title="Zapatillas" items={SHOES} value={look.shoes} onPick={set('shoes')} />}
    </div>
  </>
}
export function Painter({ paint, onPaint }: { paint: Paint; onPaint: (p: Paint) => void }) {
  return <div className="lo-choose"><Row title="Paredes" items={WALLS} value={paint.wall} onPick={wall => onPaint({ ...paint, wall })} /><Row title="Suelo" items={FLOORS} value={paint.floor} onPick={floor => onPaint({ ...paint, floor })} /></div>
}
