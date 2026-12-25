import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { menuIndex } from './menuNavigation'

export type CarouselItem = { id: string; name: string; badge?: string; note?: string; poster?: string }

/**
 * Tracks side by side: the finger moves them and the one that stops in the middle is chosen.
 * `children` (the real 3D) covers only the middle card, and steps aside while the cards move.
 */
export default function CollectaCarousel({ label, items, value, onChange, children }: { label: string; items: readonly CarouselItem[]; value: string; onChange: (id: string) => void; children?: ReactNode }) {
  const track = useRef<HTMLDivElement>(null), idle = useRef(0), placed = useRef(false), [moving, setMoving] = useState(false)
  const index = Math.max(0, items.findIndex(i => i.id === value)), item = items[index]
  const latest = useRef({ index, items, onChange }); latest.current = { index, items, onChange }
  const place = (smooth: boolean) => {
    const box = track.current, card = box?.children[latest.current.index] as HTMLElement | undefined
    if (box && card) box.scrollTo({ left: card.offsetLeft - (box.clientWidth - card.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'instant' })
  }
  useLayoutEffect(() => {
    place(placed.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches); placed.current = true
  }, [index, items.length])
  useEffect(() => {
    const box = track.current
    if (!box) return
    // Turning the phone changes the widths, never the choice.
    const resize = new ResizeObserver(() => place(false)); resize.observe(box)
    return () => { resize.disconnect(); window.clearTimeout(idle.current) }
  }, [])
  const settle = () => {
    setMoving(false)
    const box = track.current
    if (!box) return
    const middle = box.scrollLeft + box.clientWidth / 2, { items, index, onChange } = latest.current
    let nearest = index, best = Infinity
    Array.from(box.children).forEach((card, i) => { const c = card as HTMLElement, gap = Math.abs(c.offsetLeft + c.offsetWidth / 2 - middle); if (gap < best) { best = gap; nearest = i } })
    if (nearest !== index && items[nearest]) onChange(items[nearest].id)
  }
  const step = (by: number) => onChange(items[menuIndex(index, by, items.length)].id)
  return <div className="collecta-carousel" role="group" aria-label={label} data-moving={moving || undefined}
    onKeyDown={e => { const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (by) { e.preventDefault(); step(by) } }}>
    <div className="collecta-track-box">
      <div ref={track} className="collecta-track" onScroll={() => { setMoving(true); window.clearTimeout(idle.current); idle.current = window.setTimeout(settle, 140) }}>
        {items.map(i => <button key={i.id} type="button" data-choice={i.id} tabIndex={i.id === value ? 0 : -1} aria-pressed={i.id === value} aria-label={i.name} onClick={() => onChange(i.id)} style={i.poster ? { backgroundImage: `url("${i.poster}")` } : undefined}/>)}
      </div>
      {children && <div className="collecta-track-live" aria-hidden="true">{children}</div>}
      <button type="button" className="collecta-step is-prev" aria-label={`${label}: anterior`} onClick={() => step(-1)}>‹</button>
      <button type="button" className="collecta-step is-next" aria-label={`${label}: siguiente`} onClick={() => step(1)}>›</button>
    </div>
    <div className="collecta-dots" aria-hidden="true">{items.map(i => <i key={i.id} data-on={i.id === value || undefined}/>)}</div>
    <div className="collecta-chosen" aria-live="polite">{item?.badge && <small>{item.badge}</small>}<strong>{item?.name}</strong>{item?.note && <p>{item.note}</p>}</div>
  </div>
}
