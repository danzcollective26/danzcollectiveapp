/** TEKNO K.O. — LA LISTA DEL CLUB on screen: the twelve, what is left with each one, and what your streak has given you. */
import type { CSSProperties } from 'react'
import type { ArcadeSave } from './arcade'
import { TRIALS_OF_CLUB, starsOf, type ClubSave } from './club'
import { SEALS, nextSeal, type DailySave } from './daily'
import { FIGHTERS, FIGHTER_IDS, fighterFace, type FighterDef } from './fighters'
import { RANKS, STARS, rollOf } from './roll'

export const Crown = () => <svg className="clash-crown-mark" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18l1.500-11-5.500 4-5-7-5 7-5.500-4z" /></svg>

export function ClashRoll({ club, arcade, daily, onPick, onDone }: { club: ClubSave; arcade: ArcadeSave; daily: DailySave; onPick(id: FighterDef['id']): void; onDone(): void }) {
  const { stars, crowns, rank, next } = rollOf(club, arcade), seal = nextSeal(daily)
  return <section className="clash clash-club clash-roll" aria-label="La lista del club">
    <header className="clash-menu-head"><button type="button" className="clash-back" onClick={onDone}><i aria-hidden="true">←</i>Volver</button><h1>LA LISTA DEL CLUB</h1></header>
    <div className="clash-roll-top">
      <h2>{rank}</h2>
      <p><b>{stars}</b> de {STARS} estrellas · <b>{crowns}</b> de {FIGHTER_IDS.length} ARCADE</p>
      <div className="clash-roll-bar" style={{ '--v': stars / STARS } as CSSProperties} aria-hidden="true"><i />{RANKS.slice(1).map(([n]) => <b key={n} data-on={stars >= n || undefined} style={{ '--at': n / STARS } as CSSProperties}>{n}</b>)}</div>
      <small>{next ? `${next.left === 1 ? 'Te falta 1 estrella' : `Te faltan ${next.left} estrellas`} para «${next.name}».` : 'Lo tienes todo. El club es tuyo.'}</small>
    </div>
    <ul className="clash-roll-list">{FIGHTER_IDS.map(id => { const n = starsOf(club, id), won = arcade.cleared[id] !== undefined; return <li key={id}><button type="button" style={{ '--c': FIGHTERS[id].color } as CSSProperties} data-full={n === TRIALS_OF_CLUB && won || undefined} aria-label={`${FIGHTERS[id].name}: ${n} de ${TRIALS_OF_CLUB} estrellas${won ? ', ARCADE completado' : ''}`} onClick={() => onPick(id)}>
      <img src={fighterFace(id)} alt="" width={96} height={96} decoding="async" /><span>{FIGHTERS[id].name}<i>{'★'.repeat(n)}<em>{'★'.repeat(TRIALS_OF_CLUB - n)}</em></i></span>{won && <Crown />}
    </button></li> })}</ul>
    <h2>TU RACHA</h2>
    <ul className="clash-roll-seals">{SEALS.map(s => <li key={s.days} data-on={daily.best >= s.days || undefined} style={{ '--f': s.frame.length > 1 ? `linear-gradient(120deg,${s.frame.join()})` : s.frame[0] } as CSSProperties}><b>{s.name}</b><small>{s.days} días</small></li>)}</ul>
    <small>{seal ? `Pelea EL DE HOY ${seal.days} días seguidos y el marco «${seal.name}» sale en tus imágenes para siempre.` : 'Tienes todos los marcos.'} Tu mejor racha: {daily.best} {daily.best === 1 ? 'día' : 'días'}.</small>
    <small>Todo esto se guarda en este móvil.</small>
  </section>
}
