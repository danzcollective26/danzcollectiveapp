/** TEKNO K.O. — which button is next when you push up, down, left or right. */
export type Way = 'up' | 'down' | 'left' | 'right'
export interface Spot { x: number; y: number; w: number; h: number }
/** The nearest one that way; being in line counts more than being near. Null when there is nothing there. */
export function nextSpot(all: readonly Spot[], from: number, way: Way): number | null {
  const a = all[from], flat = way === 'left' || way === 'right', sign = way === 'right' || way === 'down' ? 1 : -1
  let best: number | null = null, least = Infinity
  all.forEach((b, i) => {
    if (i === from) return
    const dx = b.x + b.w / 2 - a.x - a.w / 2, dy = b.y + b.h / 2 - a.y - a.h / 2, ahead = (flat ? dx : dy) * sign
    // Something beside a wide button is not above it, even if its middle is a little higher.
    const clear = flat ? (sign > 0 ? b.x - (a.x + a.w) : a.x - (b.x + b.w)) : (sign > 0 ? b.y - (a.y + a.h) : a.y - (b.y + b.h))
    if (ahead <= 1 || clear < -4) return
    // How much is missing for the two to share a line.
    const gap = flat ? Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h)) : Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w))
    const cost = Math.max(0, clear) + gap * 3 + Math.abs(flat ? dy : dx) * 0.2
    if (cost < least) { least = cost; best = i }
  })
  return best
}
