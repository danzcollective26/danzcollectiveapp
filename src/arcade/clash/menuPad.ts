/**
 * TEKNO K.O. — menus without a finger. The cross of a pad or the arrows move the focus to the nearest button
 * that way, the first button accepts, the second goes back and START pauses, on every screen of the game.
 */
import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { stepBack } from '../backStep'
import { KEYS, pads, readPad, type Hands } from './pads'
import { nextSpot, type Way } from './spots'

const ACTIVE = 'button:not(:disabled),input:not(:disabled),summary,[tabindex="0"]'
/** What can be touched right now: the panel on top, or the menu under it. In the middle of a fight, nothing. */
export const surface = () => document.querySelector<HTMLElement>('.lobby-sheet') ?? document.querySelector<HTMLElement>('.arcade-lobby') ?? [...document.querySelectorAll<HTMLElement>('.clash-overlay')].at(-1) ?? document.querySelector<HTMLElement>('.clash-menu,.clash-club,.clash-ending,.clash-visit')
const inSight = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>(ACTIVE)].filter(el => el.getClientRects().length > 0)

export function focusFirst(root: HTMLElement) {
  if (root.contains(document.activeElement)) return
  (root.querySelector<HTMLElement>('.lobby-play,.clash-go:not(:disabled)') ?? inSight(root)[0])?.focus({ preventScroll: true })
}
/** The focus has gone from one button to another, for whoever wants to be heard. */
export const MOVED = 'danz-clash-moved'
function walk(root: HTMLElement, way: Way) {
  const all = inSight(root), from = all.indexOf(document.activeElement as HTMLElement)
  if (from < 0) { focusFirst(root); return }
  const to = nextSpot(all.map(el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height } }), from, way)
  if (to !== null) { all[to].focus(); window.dispatchEvent(new Event(MOVED)) }
}
/** The shared cover closes its own panels with Escape. */
const back = () => { const lobby = document.querySelector('.arcade-lobby'); if (lobby) (lobby.contains(document.activeElement) ? document.activeElement! : lobby).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); else stepBack() }

/** How long a panel that has just come up ignores the buttons, in ms: whoever was hitting does not choose by accident. */
const WAIT = 250, WAIT_RESULT = 800

export function useMenuPad({ off, onStart }: { /** The big screen runs its own menus. */ off: boolean; onStart(): void }): Hands {
  const [hands, setHands] = useState<Hands>(() => typeof window === 'undefined' || window.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'keys')
  const start = useRef(onStart); start.current = onStart
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (KEYS[e.code] || e.code === 'Tab' || e.code === 'Enter') setHands('keys')
      if (off) return
      const root = surface()
      if (!root || root.closest('.arcade-lobby') || e.defaultPrevented) return
      const text = e.target instanceof HTMLInputElement
      const way = text ? null : ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as Record<string, Way>)[e.code]
      if (way) { e.preventDefault(); walk(root, way) }
      // The fight has its own Escape.
      else if (e.code === 'Escape' && !document.querySelector('.clash-fight')) { e.preventDefault(); stepBack() }
    }
    const touch = (e: PointerEvent) => { if (e.pointerType === 'touch') setHands('touch') }
    window.addEventListener('keydown', key); window.addEventListener('pointerdown', touch, true)
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', touch, true) }
  }, [off])
  useEffect(() => {
    let was = '', held = 0, top: HTMLElement | null = null, since = 0, timer = 0
    const look = () => {
      const all = pads(); if (!all.length) { was = ''; return }
      let x = 0, y = 0, ok = false, no = false, go = false
      for (const p of all) { const v = readPad(p); x ||= v.x; y ||= v.y; ok ||= Boolean(p.buttons[0]?.pressed); no ||= Boolean(p.buttons[1]?.pressed); go ||= Boolean(p.buttons[9]?.pressed) }
      const now = `${x},${y}|${ok}|${no}|${go}`, [wasWay, wasOk, wasNo, wasGo] = (was || '0,0|false|false|false').split('|'), way = `${x},${y}`
      const root = off ? null : surface(), t = performance.now()
      if (root !== top) { top = root; since = t }
      if (now !== was && (x || y || ok || no || go)) setHands('pad')
      if (go && wasGo === 'false' && !off) start.current()
      if (root) {
        // Held, it repeats: first after a moment, then faster.
        if (way !== '0,0' && (way !== wasWay || t > held)) { held = t + (way !== wasWay ? 380 : 140); walk(root, y < 0 ? 'up' : y > 0 ? 'down' : x < 0 ? 'left' : 'right') }
        if (t - since > (root.matches('.clash-result') ? WAIT_RESULT : WAIT)) {
          if (ok && wasOk === 'false') { const at = document.activeElement; if (at instanceof HTMLElement && root.contains(at)) at.click(); else focusFirst(root) }
          else if (no && wasNo === 'false') back()
        }
      }
      was = now
    }
    // Only while there is a pad.
    const plug = () => { window.clearInterval(timer); timer = 0; if (pads().length) timer = window.setInterval(look, 33) }
    plug(); window.addEventListener('gamepadconnected', plug); window.addEventListener('gamepaddisconnected', plug)
    return () => { window.clearInterval(timer); window.removeEventListener('gamepadconnected', plug); window.removeEventListener('gamepaddisconnected', plug) }
  }, [off])
  return hands
}

/** Fingers: answers even with the other thumb on the stick, when the browser gives no click. Mouse and keys use the click. */
export const press = (run: () => void) => ({
  onClick: run,
  onTouchEnd: (e: TouchEvent<HTMLButtonElement>) => {
    const t = e.changedTouches[0], r = e.currentTarget.getBoundingClientRect(); if (e.cancelable) e.preventDefault()
    if (t && t.clientX > r.left - 20 && t.clientX < r.right + 20 && t.clientY > r.top - 20 && t.clientY < r.bottom + 20) run()
  },
})
