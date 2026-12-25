import { useEffect, useRef, useState } from 'react'
import { lookWithBoss, type CollectaLook } from './arena/crew'
import { MECHANIC_NAMES, stageFor, type ArenaRules } from './arena/engine'
import { hasWebGL } from './arena/loadStage'
import { readStyle } from './arena/style'
import { CHASE_MAPS, type ChaseMapId } from './chase/engine'
import type { StagePreview } from './collecta3d/preview3d'

type Show = { game: 'arena'; rules: ArenaRules; boss?: NonNullable<CollectaLook['boss']> } | { game: 'chase'; map: ChaseMapId }
const TURN_MS = 3600
/** A still of the same stage: seen at once, and all there is without WebGL or in the retro look. */
export const trackPoster = (game: 'arena' | 'chase', id: string) => `/arcade/collecta/track-${game}-${id}.webp`

/** The track you are choosing, drawn by the same 3D stage as the match. Rotation shows its tracks one after another. */
export default function CollectaStagePreview({ show, look, caption = false }: { show: Show; look: CollectaLook; /** Name and trick over the picture, where nothing else says them. */ caption?: boolean }) {
  const host = useRef<HTMLDivElement>(null), stage = useRef<StagePreview | null>(null)
  const [solid] = useState(() => readStyle() === '3d' && hasWebGL()), [seen, setSeen] = useState(false), [ready, setReady] = useState(false), [failed, setFailed] = useState(false), [turn, setTurn] = useState(0)
  const rotating = show.game === 'arena' && show.rules.stage === 'rotation', boss = show.game === 'arena' ? show.boss : undefined
  const track = show.game === 'arena' ? stageFor(show.rules, 0, turn + 1) : null, map = show.game === 'chase' ? CHASE_MAPS.find(m => m.id === show.map) ?? CHASE_MAPS[0] : null
  // A chase room is built once per map; Arena changes its floor inside the same stage.
  const wanted = JSON.stringify(track ? { stage: track } : { map: map!.id }), kind = map ? `chase:${map.id}` : `arena:${boss ?? ''}`, dress = JSON.stringify(boss ? lookWithBoss(look, boss) : look)
  const latest = useRef(wanted); latest.current = wanted
  const on = solid && !failed

  // Nothing is downloaded or drawn until the preview is on screen, and it rests when it is not.
  useEffect(() => {
    const element = host.current
    if (!element) return
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: .15 })
    watch.observe(element); return () => watch.disconnect()
  }, [on])
  const [opened, setOpened] = useState(false)
  useEffect(() => { if (seen) setOpened(true) }, [seen])
  useEffect(() => {
    const parent = host.current
    if (!parent || !opened) return
    let live = true; setReady(false)
    void import('./collecta3d/preview3d').then(m => { if (live) stage.current = m.createPreview(parent, JSON.parse(latest.current), JSON.parse(dress) as CollectaLook, () => { if (live) setReady(true) }, () => { if (live) setFailed(true) }) }).catch(() => { if (live) setFailed(true) })
    return () => { live = false; stage.current?.destroy(); stage.current = null }
  }, [kind, dress, opened])
  useEffect(() => { stage.current?.show(JSON.parse(wanted)) }, [wanted])
  useEffect(() => { stage.current?.play(seen) }, [seen, ready])
  useEffect(() => {
    if (!rotating || !seen || !ready || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = window.setInterval(() => setTurn(n => n + 1), TURN_MS); return () => window.clearInterval(timer)
  }, [rotating, seen, ready])

  const name = track?.name ?? map!.name, trick = track ? track.mechanics.map(m => MECHANIC_NAMES[m]).join(' · ') || 'SIN TRUCOS' : 'PERSECUCIÓN'
  const poster = map ? trackPoster('chase', map.id) : trackPoster('arena', track!.id === 'custom' ? track!.layout ?? 'club' : track!.id)
  return <figure className="collecta-preview" data-ready={ready || undefined} data-track={track?.id ?? map!.id} aria-hidden="true" style={{ backgroundImage: `url("${poster}")` }}>{on && <div ref={host}/>}{caption && <figcaption><b>{name}</b><span>{trick}</span></figcaption>}</figure>
}
