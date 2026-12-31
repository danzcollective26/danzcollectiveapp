import { useState } from 'react'
import { dailyNight, type FugaProgress } from './engine'
import { ROOMS } from './rooms'
import { CABLES, JACKS, readSkin, saveSkin } from './skins'

const num = (n: number) => n.toLocaleString('es-ES'), css = (n: number) => `#${n.toString(16).padStart(6, '0')}`

/** The night on one page: rooms already lit with their best mark, the ones still dark, and where to start. */
export function NightMap({ progress, room, onRoom }: { progress: FugaProgress; room: number; onRoom: (i: number) => void }) {
  return <div className="jack-map" role="group" aria-label="Sala inicial">
    <h4>EMPIEZA EN</h4>
    <div>{ROOMS.map((r, i) => { const open = i <= progress.room, best = progress.rooms[i]; return <button key={r.name} type="button" data-lit={best > 0} aria-pressed={room === i} disabled={!open} style={{ '--led': r.theme.led, '--floor': r.theme.floor } as React.CSSProperties} onClick={() => onRoom(i)}><b>{i + 1}</b><span>{r.name}</span><small>{best > 1 ? num(best) : best ? 'Encendida' : open ? 'A oscuras' : 'Cerrada'}</small></button> })}</div>
    <p>{progress.nights} {progress.nights === 1 ? 'noche completa' : 'noches completas'} · {num(progress.ties)} {progress.ties === 1 ? 'lío' : 'líos'} al técnico · Récord {num(progress.best)}</p>
    {room > 0 && <p>El récord y la clasificación cuentan desde la sala 1.</p>}
  </div>
}
export function TonightCard() { const { mod } = dailyNight(); return <div className="jack-map"><h4>HOY: {mod.name}</h4><p>{mod.text} La misma noche para todos, con su clasificación. Mañana cambia.</p></div> }

/** Looks earned by playing. What is still closed says how to open it. */
export function SkinPicker({ progress }: { progress: FugaProgress }) {
  const [skin, setSkin] = useState(() => readSkin(progress))
  const pick = (jack: string, cable: string) => { saveSkin(jack, cable); setSkin(readSkin(progress)) }
  return <>
    <div className="jack-skins" role="group" aria-label="Tu jack"><h4>TU JACK</h4><div>{JACKS.map(j => { const open = j.open(progress); return <button key={j.id} type="button" disabled={!open} aria-pressed={skin.jack.id === j.id} onClick={() => pick(j.id, skin.cable.id)}><i style={{ background: `linear-gradient(90deg,${css(j.barrel)} 55%,${css(j.tip)} 0)` }}/><b>{j.name}</b>{!open && <small>{j.need}</small>}</button> })}</div></div>
    <div className="jack-skins" role="group" aria-label="Tu cable"><h4>TU CABLE</h4><div>{CABLES.map(c => { const open = c.open(progress); return <button key={c.id} type="button" disabled={!open} aria-pressed={skin.cable.id === c.id} onClick={() => pick(skin.jack.id, c.id)}><i style={{ background: `repeating-linear-gradient(90deg,${c.jacket[0]} 0 8px,${c.jacket[1]} 8px 14px)` }}/><b>{c.name}</b>{!open && <small>{c.need}</small>}</button> })}</div></div>
  </>
}
