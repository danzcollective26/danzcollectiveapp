/**
 * Smallest distance (and exact centring) that puts every point inside the frustum, in camera space.
 * Pure so the framing can be tested without a GPU.
 */
export function fitFrustum(points: readonly { x: number; y: number; z: number }[], tanX: number, tanY: number) {
  let r = -Infinity, l = -Infinity, u = -Infinity, d = -Infinity
  for (const p of points) { r = Math.max(r, p.x + p.z * tanX); l = Math.max(l, -p.x + p.z * tanX); u = Math.max(u, p.y + p.z * tanY); d = Math.max(d, -p.y + p.z * tanY) }
  return { x: (r - l) / 2, y: (u - d) / 2, z: Math.max((r + l) / (2 * tanX), (u + d) / (2 * tanY)) }
}
/** Turn the board on its side when that makes the cells bigger (tall slot on a phone held upright). */
export function shouldTurn(slotW: number, slotH: number, cols: number, rows: number, lean = .88) {
  const flat = Math.min(slotW / cols, slotH / (rows * lean)), turned = Math.min(slotW / rows, slotH / (cols * lean))
  return turned > flat * 1.04
}
