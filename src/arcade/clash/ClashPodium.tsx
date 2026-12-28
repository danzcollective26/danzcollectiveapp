import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { PodiumOptions } from './podium3d'

/** The fighters in 3D; `children` (their drawings) stay until the 3D is ready, or if it cannot run. */
export function ClashPodium({ fighters, pose, place, reduced, children }: PodiumOptions & { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [ready, setReady] = useState(false), key = fighters.join()
  useEffect(() => {
    let gone = false, handle: { destroy(): void } | null = null
    void Promise.all([import('./podium3d'), import('./sculpt3d').then(m => m.loadSculpts(key.split(',') as PodiumOptions['fighters']))]).then(([{ createPodium }]) => {
      if (gone || !box.current) return
      handle = createPodium(box.current, { fighters: key.split(',') as PodiumOptions['fighters'], pose, place, reduced }); setReady(Boolean(handle))
    }).catch(() => undefined)
    return () => { gone = true; handle?.destroy() }
  }, [key, pose, place, reduced])
  return <><div className="clash-podium" ref={box} aria-hidden="true" />{!ready && children}</>
}
