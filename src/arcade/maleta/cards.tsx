import type { ReactNode } from 'react'
import { ScoreRank } from '../ranking/Ranking'
import { nextDay, specialOf } from './daily'
import type { Dare } from './dare'
import type { Level } from './engine'
import type { Mode } from './hud'
import { num } from './numbers'
import { CaseIcon, GoalIcon, missingStars, nextCase, Stars, Sticker } from './panels'
import type { Photo } from './photo'
import { hourOf } from './places'
import { SHOT_LEVELS, ZONE_LINES, ZONE_NEWS, zoneOf, ZONES } from './shotLevels'
import { prizeOf, type Skin } from './skins'
import { STICKERS } from './stickers'
import { dayName, ending } from './texts'
import { dealt, GIGS, say } from './tour'
import { ALL_GIGS, isWeek, weekName } from './weeks'

/** The cards over the case: what a gig asks for before it starts, and how it ended. */
export const TABLES = ['maleta-libre', 'maleta-hoy'] as const
type Won = { won: boolean; stars: number; title?: string; text: string; prize?: Skin; /** Played from a dare before getting there: it does not count for your own way. */ shut?: boolean; /** Times lost in a row. */ tries: number }
export type End = {
  score: number; /** With the pieces of a dare: it does not go to the tables. */ rehearsed?: boolean; best: Level; isRecord: boolean; record: number; /** AAAAMMDD of LA MALETA DE HOY. */ day?: number; photo?: Photo
  shot?: Won & { /** All the stars of LA BOLA. */ ball: number }; gig?: Won
  /** A sticker won with this game. */ sticker?: { zone: number; gold: boolean }
  /** This was the last thing left to close. */ finale?: { stickers: readonly number[]; stars: number; best: number }
  /** What you can send to a friend, and how you did against the one you got. */ dare?: Dare; verdict?: { won: boolean; text: string }
}
const Prize = ({ prize }: { prize?: Skin }) => prize ? <div className="maleta-prize is-won"><CaseIcon skin={prize}/><span><small>PREMIO</small><b>{prize.name}</b><em>Ya la llevas puesta.</em></span></div> : null

export function IntroCard({ mode, i, stars, icons, go }: { mode: Mode; /** The gig or the level. */ i: number; /** Won before. */ stars: number; icons: string[]; go: () => void }) {
  const main = <button type="button" className="is-main" autoFocus onClick={go}>VAMOS</button>
  if (mode === 'bola') { const z = zoneOf(i); return <><small>{hourOf(i)}</small><h1 className="is-name">{ZONES[z]}</h1><p>{ZONE_LINES[z]}</p><p className="maleta-news"><b>{ZONE_NEWS[z].title}</b> {ZONE_NEWS[z].text}</p><div className="maleta-prize"><Sticker zone={z} gold={false}/><span><small>PREMIO</small><b>{STICKERS[z]}</b><em>Al pasar sus diez niveles.</em></span></div>{main}</> }
  const gig = ALL_GIGS[i], prize = stars ? undefined : prizeOf(i)
  return <><small>{isWeek(i) ? weekName(i - GIGS.length, new Date()) : `BOLO ${i + 1}`}</small><h1 className="is-name">{gig.name}</h1><p>{gig.line}</p><ul className="maleta-ask">{gig.goals.map(goal => <li key={say(goal)}><GoalIcon goal={goal} icons={icons}/><b>{say(goal)}</b></li>)}</ul><p><b>Con {gig.pieces} piezas.</b>{dealt(gig) && ' Las que te tocan hechas no cuentan.'}</p><p className="maleta-spare"><span>Si te sobran</span><span><Stars n={2}/> {gig.stars[1]}</span><span><Stars n={3}/> {gig.stars[0]}</span></p>{prize && <div className="maleta-prize"><CaseIcon skin={prize}/><span><small>PREMIO</small><b>{prize.name}</b></span></div>}{gig.news && <p className="maleta-news"><b>{gig.news.title}</b> {gig.news.text}</p>}{main}</>
}

export function EndCard({ mode, end, i, count, share, start, bridge, repeats, own, skip, free }: { mode: Mode; end: End; i: number; /** The points, counting up. */ count: number; share: ReactNode; start: (i: number, again?: boolean) => void; /** To LA DE HOY, when it is still to be played. */ bridge?: () => void; /** Back to your own way after a dare further on. */ own?: { label: string; go: () => void }; /** Leave it for later. */ skip?: () => void; /** Leave the dare. */ free?: () => void; /** The next one has the same pieces. */ repeats: boolean }) {
  const { shot, gig, finale } = end, done = shot ?? gig
  const verdict = end.verdict && <p className="maleta-verdict" data-won={end.verdict.won || undefined}>{end.verdict.text}</p>
  const sticker = end.sticker && <div className="maleta-prize is-won"><Sticker {...end.sticker}/><span><small>{end.sticker.gold ? 'PEGATINA DORADA' : 'PEGATINA'}</small><b>{STICKERS[end.sticker.zone]}</b><em>Ya está en tu maleta.</em></span></div>
  const daily = bridge && <button type="button" onClick={bridge}>LA DE HOY TE ESPERA</button>
  if (finale) return <><small>LAS SEIS EN PUNTO</small><h1 className="is-name">TODO DENTRO</h1><p>Quince bolos y sesenta niveles. No queda nada fuera. Yeppo cierra, apaga la luz y te da las gracias.</p>
    <div className="maleta-wall" role="img" aria-label="Tus pegatinas">{finale.stickers.map((n, z) => n > 0 && <Sticker key={STICKERS[z]} zone={z} gold={n > 1}/>)}</div>
    <ul className="maleta-totals"><li><b>{GIGS.length}</b>bolos</li><li><b>{SHOT_LEVELS.length}</b>niveles</li><li><b>{finale.stars}</b>estrellas</li></ul>{share}<button type="button" className="is-main" autoFocus onClick={() => bridge ? bridge() : start(i, true)}>{bridge ? 'Y AHORA, LA DE HOY' : 'OTRA VEZ'}</button></>
  if (done) {
    const last = i === (shot ? SHOT_LEVELS.length : GIGS.length) - 1, more = done.won && !last && !isWeek(shot ? 0 : i) && !own, far = shot?.won && !end.sticker && !shot.prize ? nextCase(shot.ball) : null
    return <><small>{shot ? `NIVEL ${i + 1}` : done.won ? 'LA MALETA CIERRA' : 'LA MALETA NO CIERRA'}</small>{done.won ? <Stars n={done.stars}/> : <h1 className="is-name">{done.title ?? 'CASI'}</h1>}
      <p>{done.won && last ? shot ? 'Son las seis. No queda caja que se te resista.' : 'Gira terminada. Yeppo quiere otra.' : done.text}</p>{verdict}{sticker}<Prize prize={done.prize}/>
      {far && <p className="maleta-far"><CaseIcon skin={far.skin}/>{missingStars(far.missing)} para <b>{far.skin.name}</b></p>}{share}
      {own ? <>{done.won && <p>{shot ? 'Este nivel aún lo tienes cerrado: no cuenta para tu camino.' : 'Este bolo aún lo tienes cerrado: no cuenta para tu gira.'}</p>}<button type="button" className="is-main" autoFocus onClick={own.go}>{own.label}</button><button type="button" onClick={() => start(i, true)}>OTRA VEZ</button></> : more ? <><button type="button" className="is-main" autoFocus onClick={() => start(i + 1)}>{shot ? 'SIGUIENTE NIVEL' : 'SIGUIENTE BOLO'}</button><button type="button" onClick={() => start(i, true)}>REPETIR</button></> : <button type="button" className="is-main" autoFocus onClick={() => start(i, true)}>OTRA VEZ</button>}{skip && !done.won && !last && <button type="button" onClick={skip}>DEJARLO PARA LUEGO</button>}{!shot && done.won && !more && daily}</>
  }
  return <><small>{end.isRecord ? '¡NUEVO RÉCORD!' : end.day ? `LA DE HOY · ${dayName(end.day)}` : 'LA MALETA NO CIERRA'}</small><h1 aria-label={num(end.score)}>{num(count)}</h1>{verdict}
    <p>{ending(end.best, end.score)}{!end.isRecord && end.record > end.score && <><br/>A {num(end.record - end.score)} de tu récord.</>}{end.day && <><br/><b>Mañana, {specialOf(nextDay(end.day)).name || 'otra maleta'}.</b></>}</p>{sticker}{share}
    {mode !== 'obstaculos' && !end.rehearsed && <ScoreRank board={mode === 'dia' ? 'maleta-hoy' : 'maleta-libre'} score={end.score} day={mode === 'dia' ? end.day : undefined} boards={TABLES}/>}
    <button type="button" className="is-main" autoFocus onClick={() => start(0, true)}>{repeats ? 'OTRO INTENTO' : 'OTRA MALETA'}</button>{free && <button type="button" onClick={free}>DEJAR EL RETO</button>}{daily}</>
}
