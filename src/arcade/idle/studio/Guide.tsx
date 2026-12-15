import { useEffect, useState } from "react"
import type { GuideStep } from "./meta.ts"
import { PixelIcon } from "./ui.tsx"

const SELECTOR: Record<GuideStep["target"], string> = {
  work: ".hs-work",
  goal: ".hs-goal",
  buy: ".hs-card:not(.is-folded) .hs-buy, .hs-minibuy",
}

type Box = { x: number; y: number; w: number; h: number; vh: number }

/** Mano que señala el siguiente toque en la primera partida, con una frase corta. */
export function Guide({ guide, onSkip }: { guide: GuideStep; onSkip: () => void }) {
  const [box, setBox] = useState<Box | null>(null)
  useEffect(() => {
    let raf = 0
    const tick = () => {
      const el = document.querySelector<HTMLElement>(SELECTOR[guide.target])
      const r = el?.getBoundingClientRect()
      setBox((prev) => {
        if (!r || r.width === 0) return null
        if (prev && Math.abs(prev.x - r.left) < 1 && Math.abs(prev.y - r.top) < 1 && prev.w === r.width) return prev
        return { x: r.left, y: r.top, w: r.width, h: r.height, vh: window.innerHeight }
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [guide.target])
  if (!box) return null
  const below = box.y + box.h / 2 < box.vh / 2
  const cx = box.x + box.w / 2
  const handY = below ? box.y + box.h + 4 : box.y - 50
  const textY = below ? handY + 54 : handY - 62
  return (
    <div className="hs-guide" aria-live="polite">
      <span className="hs-guide-ring" style={{ left: box.x - 4, top: box.y - 4, width: box.w + 8, height: box.h + 8 }} />
      <span className={`hs-guide-hand ${below ? "" : "is-down"}`} style={{ left: cx - 22, top: handY }}>
        <PixelIcon name="hand" size={44} />
      </span>
      <p className="hs-guide-text" style={{ top: textY }}>
        <b>{guide.step}/3</b> {guide.text}
        <button type="button" onClick={onSkip}>Saltar</button>
      </p>
    </div>
  )
}
