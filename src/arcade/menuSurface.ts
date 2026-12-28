import { useEffect, type KeyboardEvent, type RefObject } from 'react'

/** While a full-screen menu is open, everything behind it is inert. */
export function useOnlySurface(menu: RefObject<HTMLElement | null>, first: string) {
  useEffect(() => {
    const saved: [HTMLElement, boolean][] = []
    let node: HTMLElement | null = menu.current
    while (node && node !== document.body) {
      const parent: HTMLElement | null = node.parentElement
      if (!parent) break
      for (const sibling of parent.children) if (sibling !== node && sibling instanceof HTMLElement) { saved.push([sibling, sibling.inert]); sibling.inert = true }
      node = parent
    }
    const frame = requestAnimationFrame(() => { if (menu.current && !menu.current.contains(document.activeElement)) menu.current.querySelector<HTMLElement>(first)?.focus({ preventScroll: true, focusVisible: false } as FocusOptions) })
    return () => { cancelAnimationFrame(frame); for (const [element, inert] of saved) element.inert = inert }
  }, [menu, first])
}
/** Someone is using the shared tables on top of the game: its keys are theirs. */
export const inRanking = (e: Event) => e.target instanceof Element && e.target.closest('.rank-veil') !== null
/** Tab goes round inside `root` instead of leaving the menu. */
export function keepTabInside(e: KeyboardEvent, root: HTMLElement | null) {
  if (e.key !== 'Tab') return
  const nodes = Array.from(root?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,[tabindex="0"]') ?? []).filter(el => el.getClientRects().length)
  const first = nodes[0], last = nodes.at(-1)
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
}
