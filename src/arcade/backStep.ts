import { useEffect, useRef } from 'react'

/**
 * The phone's Back button, one step at a time inside a game: it closes a panel, pauses, or returns to
 * the game's menu, instead of throwing the person out to the library. One guard entry in the browser
 * history covers every open step; when nothing is left to step back from, Back works as usual.
 */
type Step = { run: () => void }
const steps: Step[] = []
const here = () => { const q = new URLSearchParams(window.location.search); return `${q.get('seccion') ?? ''}/${q.get('juego') ?? ''}` }
const onGuard = () => window.history.state?.danzStep === here()
let guard: string | null = null

function arm() {
  if (!steps.length) return
  try { if (!onGuard()) window.history.pushState({ ...window.history.state, danzStep: here() }, '', window.location.href); guard = here() } catch { guard = null }
}
function pop(event: PopStateEvent) {
  const was = guard
  guard = onGuard() ? here() : null
  // Only the hop from the guard entry to the page right under it is ours.
  if (was === null || guard !== null || was !== here()) return
  event.stopImmediatePropagation()
  const top = steps.at(-1)
  if (!top) { window.history.back(); return }
  top.run()
  window.setTimeout(arm)
}

// Registered on load, before the app's own listener, which would read the address and leave the game:
// Chrome calls window listeners in the order they were added, even those in capture.
if (typeof window !== 'undefined') window.addEventListener('popstate', pop, true)

/** Opens a page or a game in the browser history, remembering what is right under it. */
export function enterPage(url: URL) {
  window.history.pushState({ ...window.history.state, danzStep: undefined, danzUnder: here() }, '', url)
}
/** Leaves a game through the entry it was opened from, so a later Back does not open it again. */
export function leaveGame() {
  if (window.history.state?.danzUnder !== 'arcade/') return false
  const hops = onGuard() ? -2 : -1
  guard = null
  window.history.go(hops)
  return true
}

export function useBackStep(active: boolean, onStep: () => void) {
  const step = useRef(onStep)
  useEffect(() => { step.current = onStep })
  useEffect(() => {
    if (!active) return
    const entry = { run: () => step.current() }
    steps.push(entry); arm()
    return () => { steps.splice(steps.indexOf(entry), 1) }
  }, [active])
}

/** The same step the phone's Back would take, for Escape or the button of a pad. False when there is none. */
export function stepBack() { const top = steps.at(-1); top?.run(); return top !== undefined }
