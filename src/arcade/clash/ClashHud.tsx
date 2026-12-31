/** TEKNO K.O. — bars, clock, signs and the DROP cut-in. React draws it once; every frame writes only what changed. */
import type { ReactNode, RefObject } from 'react'
import { GUARD_MAX, HYPE_MAX, STALE_FRAMES, type ClashEvent, type ClashState, type PlayerId } from './engine'
import { FIGHTERS, fighterFace, type FighterDef } from './fighters'

export function ClashHud({ box, fighters, time, tag }: { box: RefObject<HTMLDivElement | null>; fighters: [FighterDef['id'], FighterDef['id']]; time: ReactNode; tag(i: PlayerId): ReactNode }) {
  return <div className="clash-hud" ref={box}>
    {([0, 1] as PlayerId[]).map(i => { const { name } = FIGHTERS[fighters[i]]; return <div key={i} className={`clash-side clash-side-${i}`}>
      <div className="clash-name"><img src={fighterFace(fighters[i])} alt="" width={40} height={40} decoding="async" /><span>{name}</span>{tag(i)}</div>
      <div className="clash-bar clash-hp" data-hp={i} role="img" aria-label={`Vida ${name}`}><u /><i /></div>
      <div className="clash-bar clash-guard" data-guard={i} role="img" aria-label={`Guardia ${name}`}><i /></div>
      <div className="clash-bar clash-hype" data-hype={i} role="img" aria-label={`HYPE ${name}`}><i /><span>HYPE</span><b>DROP</b></div>
      <div className="clash-pips" data-rounds={i} data-won="0"><b /><b /></div>
      <div className="clash-combo" data-combo={i} aria-live="polite" />
    </div> })}
    <div className="clash-center">
      <div className="clash-beat" data-beat title="AL BEAT" />
      <div className="clash-timer" data-timer>{time}</div>
    </div>
    <div className="clash-banner" data-banner aria-live="assertive" />
    <div className="clash-cutin" data-cutin aria-hidden="true"><img alt="" width={96} height={96} /><div><span /><small /></div></div>
  </div>
}

/** In the lesson about rhythm, GOLPE itself lights up with every kick. */
function teach(root: HTMLElement) {
  const button = root.closest('[data-teach=beat]')?.querySelector<HTMLElement>('.clash-btn-a')
  if (button) { button.classList.remove('on-beat'); void button.offsetWidth; button.classList.add('on-beat') }
}

/** `who` says which fighters have a DROP button on this screen, and whether there is only one set of them. */
export function createHud(root: HTMLElement, who: () => { sides: PlayerId[]; pads: boolean }) {
  const all = (selector: string) => [0, 1].map(i => root.querySelector<HTMLElement>(selector.replace('#', String(i)))!)
  const { sides, pads } = who()
  const cache = {
    hp: all('[data-hp="#"]'), hype: all('[data-hype="#"]'), guard: all('[data-guard="#"]'), pips: all('[data-rounds="#"]'), combo: all('[data-combo="#"]'),
    drop: ([0, 1] as PlayerId[]).map(i => sides.includes(i) ? [...document.querySelectorAll<HTMLElement>(`.clash-btn-c[data-player="${pads ? 0 : i}"]`)] : []),
    timer: root.querySelector<HTMLElement>('[data-timer]'), beat: root.querySelector<HTMLElement>('[data-beat]'), banner: root.querySelector<HTMLElement>('[data-banner]'), last: {} as Record<string, string>,
  }
  return (s: ClashState, events: ClashEvent[]) => {
    const write = (key: string, value: string, apply: () => void) => { if (cache.last[key] !== value) { cache.last[key] = value; apply() } }
    s.fighters.forEach((f, i) => {
      const max = FIGHTERS[f.def].health
      const hp = (f.hp / max).toFixed(3), hype = (f.hype / HYPE_MAX).toFixed(2), full = f.hype >= HYPE_MAX
      write(`hp${i}`, hp, () => cache.hp[i]?.style.setProperty('--v', hp))
      write(`hype${i}`, hype, () => cache.hype[i]?.style.setProperty('--v', hype))
      const guard = (f.guard / GUARD_MAX).toFixed(2)
      write(`guard${i}`, guard, () => { cache.guard[i]?.style.setProperty('--v', guard); cache.guard[i]?.toggleAttribute('data-low', f.guard < GUARD_MAX * 0.35) })
      write(`low${i}`, String(f.hp / max < 0.25), () => cache.hp[i]?.toggleAttribute('data-low', f.hp / max < 0.25))
      write(`full${i}`, String(full), () => { cache.hype[i]?.toggleAttribute('data-full', full); cache.drop[i].forEach(el => el.toggleAttribute('data-ready', full)) })
      write(`pips${i}`, String(f.rounds), () => { if (cache.pips[i]) cache.pips[i].dataset.won = String(f.rounds) })
      const other = s.fighters[i === 0 ? 1 : 0]
      const beats = f.beats > 1 && f.sinceMove < STALE_FRAMES ? `RITMO ×${f.beats}` : ''
      const combo = [other.combo >= 2 ? `${other.combo} GOLPES` : '', beats].filter(Boolean).join(' · ')
      write(`combo${i}`, combo, () => { if (cache.combo[i]) cache.combo[i].textContent = combo })
    })
    // In the lessons the stick points forward until you are near enough.
    const far = String(Math.abs(s.fighters[0].x - s.fighters[1].x) > 190)
    if (s.training) write('far', far, () => root.parentElement?.setAttribute('data-far', far))
    const timer = s.training ? '∞' : String(Math.max(0, Math.ceil(s.timer / 60)))
    write('timer', timer, () => { if (cache.timer) cache.timer.textContent = timer })
    const clock = events.some(e => e.type === 'timeup')
    for (const e of events) {
      let text = ''
      if (e.type === 'round') text = `RONDA ${e.value}`
      else if (e.type === 'fight') text = '¡A BAILAR!'
      else if (e.type === 'ko') text = clock ? e.value === -1 ? 'TIEMPO · EMPATE' : 'TIEMPO' : e.value === -1 ? 'EMPATE' : 'K.O.'
      else if (e.type === 'super') {
        // Arcade cut-in: the fighter's face crosses the screen with the DROP name.
        const cut = root.querySelector<HTMLElement>('[data-cutin]'), f = s.fighters[e.player]
        if (cut && f) {
          cut.dataset.side = String(e.player)
          cut.style.setProperty('--c', FIGHTERS[f.def].color)
          const img = cut.querySelector('img'); if (img) img.src = fighterFace(f.def)
          const label = cut.querySelector('span'); if (label) label.textContent = FIGHTERS[f.def].quotes.super
          const under = cut.querySelector('small'); if (under) under.textContent = FIGHTERS[f.def].name
          cut.classList.remove('on'); void cut.offsetWidth; cut.classList.add('on')
        } else text = e.move ?? 'DROP'
      }
      else if (e.type === 'beat' && cache.beat) { cache.beat.classList.remove('on'); void cache.beat.offsetWidth; cache.beat.classList.add('on'); teach(root) }
      if (text && cache.banner) { cache.banner.classList.toggle('ko', text === 'K.O.'); cache.banner.textContent = text; cache.banner.classList.remove('on'); void cache.banner.offsetWidth; cache.banner.classList.add('on') }
    }
  }
}
