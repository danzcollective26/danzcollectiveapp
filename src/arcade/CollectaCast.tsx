import { useEffect, useRef } from 'react'
import { hasWebGL } from './arena/loadStage'
import type { CastMember } from './collecta3d/cast3d'

/** Your 3D character in the look page and both players on the match card. Decorative: without WebGL it is simply not there. */
export default function CollectaCast({ cast }: { cast: CastMember[] }) {
  const host = useRef<HTMLDivElement>(null), key = JSON.stringify(cast), show = hasWebGL()
  useEffect(() => {
    const parent = host.current
    if (!parent) return
    let live = true, stop = () => {}
    void import('./collecta3d/cast3d').then(m => { if (live) stop = m.createCast(parent, JSON.parse(key) as CastMember[]) }).catch(() => {})
    return () => { live = false; stop() }
  }, [key, show])
  return show ? <div ref={host} className="collecta-cast" aria-hidden="true"/> : null
}
