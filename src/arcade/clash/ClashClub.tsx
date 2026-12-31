/** TEKNO K.O. — the club card on screen: who is who when choosing, and the whole card with its trials and prizes. */
import type { CSSProperties } from 'react'
import { ClashPodium } from './ClashPodium'
import { WINS, DYES, LINES, TRIALS_OF_CLUB, WHO, canDye, canPose, canSay, cardOf, rivalOf, starsOf, trialsOf, type ClubSave, type Wear } from './club'
import { FIGHTERS, FIGHTER_IDS, fighterArt, fighterFace, type FighterDef } from './fighters'

type Id = FighterDef['id']
export const Stars = ({ n }: { n: number }) => <b className="clash-stars" role="img" aria-label={`${n} de ${TRIALS_OF_CLUB} estrellas`}>{Array.from({ length: TRIALS_OF_CLUB }, (_, i) => <i key={i} data-on={i < n || undefined}>★</i>)}</b>

/** Who you have just chosen. */
export function ClubBrief({ id, save, mine, onOpen }: { id: Id; save: ClubSave; /** Only your own fighter has a card. */ mine: boolean; onOpen(): void }) {
  const f = FIGHTERS[id]
  return <div className="clash-brief" style={{ '--c': f.color } as CSSProperties}>
    <h3>{f.name}</h3>
    <p><b>{f.perk.name}</b> {f.perk.how}</p>
    {mine && <button type="button" onClick={onOpen}><span>CARNÉ DEL CLUB</span><Stars n={starsOf(save, id)} /></button>}
  </div>
}

export function ClashClub({ id, save, solid, reduced, onWear, onDone }: { id: Id; save: ClubSave; /** The 3D look, the only one that shows colours and poses. */ solid: boolean; reduced: boolean; onWear(wear: Partial<Wear>): void; onDone(): void }) {
  const f = FIGHTERS[id], card = cardOf(save, id), foe = rivalOf(id), { wear } = card, art = <img src={fighterArt(id)} alt="" width={262} height={560} decoding="async" />
  const met = FIGHTER_IDS.flatMap(r => card.versus[r] ? [[r, card.versus[r]!] as const] : [])
  return <section className="clash clash-club" aria-label={`Carné del club de ${f.name}`} style={{ '--c': f.color } as CSSProperties}>
    <header className="clash-menu-head"><button type="button" className="clash-back" onClick={onDone}><i aria-hidden="true">←</i>Volver</button><h1>CARNÉ DEL CLUB</h1></header>
    <div className="clash-club-card">
      <div className="clash-club-body">{solid ? <ClashPodium fighters={[id]} pose="win" wear={wear} reduced={reduced}>{art}</ClashPodium> : art}</div>
      <div className="clash-club-data">
        <h2>{f.name}</h2><Stars n={starsOf(save, id)} />
        <p>{WHO[id]}</p>
        <p><b>{f.perk.name}</b> {f.perk.how}</p>
        <p>{f.moves.special.name} · {f.moves.super.name}</p>
        <dl><div><dt>GANADOS</dt><dd>{card.wins}</dd></div><div><dt>PERDIDOS</dt><dd>{card.losses}</dd></div><div><dt>CONTRA {FIGHTERS[foe].name}</dt><dd>{(card.versus[foe] ?? [0, 0]).join(' a ')}</dd></div></dl>
      </div>
    </div>
    <h2>CINCO PRUEBAS</h2>
    <ol className="clash-club-trials">{trialsOf(id).map((t, i) => <li key={t.text} data-done={card.done[i] || undefined}><i aria-hidden="true">★</i><div><b>{t.text}{i === 0 && !card.done[0] && card.wins > 0 ? ` (llevas ${Math.min(card.wins, WINS)})` : ''}</b><small>{card.done[i] ? 'Conseguido: ' : 'Premio: '}{t.prize}</small></div></li>)}</ol>
    <fieldset className="clash-field"><legend>COLOR</legend>{DYES.map((d, i) => <button key={d.name} type="button" className="clash-dye" style={{ '--d': d.color ?? f.color } as CSSProperties} disabled={!canDye(card, i)} aria-pressed={wear.dye === i} onClick={() => onWear({ dye: i as Wear['dye'] })}>{d.name}</button>)}</fieldset>
    <fieldset className="clash-field"><legend>FRASE AL GANAR</legend>{[f.quotes.win, LINES[id]].map((l, i) => <button key={l} type="button" disabled={i === 1 && !canSay(card)} aria-pressed={wear.line === (i === 1)} onClick={() => onWear({ line: i === 1 })}>«{l}»</button>)}</fieldset>
    <fieldset className="clash-field"><legend>POSE AL GANAR</legend>{['LA SUYA', 'LA OTRA'].map((l, i) => <button key={l} type="button" disabled={i === 1 && !canPose(card)} aria-pressed={wear.pose === (i === 1)} onClick={() => onWear({ pose: i === 1 })}>{l}</button>)}</fieldset>
    <small>Los colores y las poses se ven en 3D, en este móvil. Cuentan los combates contra la máquina y contra un amigo a distancia.</small>
    {met.length > 0 && <><h2>CONTRA CADA UNO</h2><ul className="clash-club-versus">{met.map(([r, [w, l]]) => <li key={r} data-rival={r === foe || undefined}><img src={fighterFace(r)} alt="" width={96} height={96} loading="lazy" decoding="async" /><span>{FIGHTERS[r].name}</span><b>{w} a {l}</b></li>)}</ul></>}
  </section>
}
