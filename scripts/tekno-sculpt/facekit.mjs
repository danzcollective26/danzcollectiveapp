/**
 * The twelve painted faces of a fighter, drawn from what makes them theirs: eyes, brows, beard and how they smile.
 * Units of the sculpt: x to the fighter's left, y up, eyes at 31, nose ending at 22 and mouth at 15.
 */
const INK = '#1c1418', WHITE = '#fffdf8'
export const both = draw => `<g>${draw(1)}</g><g transform="scale(-1,1)">${draw(-1)}</g>`
export const path = (d, stroke, w, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" ${more}/>`
export const blot = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
/** Short strokes of a beard, `where` they grow: thin ones for stubble, longer for a real beard. */
export function bristle(where, { count = 150, color = '#5b4238', long = 0, wide = 0.34, seed = 7, opacity = 0.7 } = {}) {
  let a = seed, s = '', i = 0, tries = 0; const r = () => (a = a * 16807 % 2147483647) / 2147483647
  while (i < count && tries++ < count * 12) { const x = (r() * 2 - 1) * 19, y = 2.5 + r() * 24; if (!where(x, y)) continue; i++; s += `M${x.toFixed(1)} ${y.toFixed(1)} l${(x * 0.02 * long).toFixed(2)} ${(-long - 0.02).toFixed(2)}` }
  return path(s, color, wide, `opacity="${opacity}"`)
}
/** Cheeks, jaw, chin and moustache, leaving the lips free. */
export const jawline = (x, y) => { const a = Math.abs(x); return y < 7.5 + a * 0.72 && y > 2 + a * a * 0.028 && !(a < 6.8 && y > 11.2 && y < 17) }
export const moustache = (x, y) => Math.abs(x) < 7.6 && y > 16.8 - Math.max(0, Math.abs(x) - 4.5) * 0.9 && y < 20 - Math.abs(x) * 0.22
export const chin = (x, y) => Math.abs(x) < 4.6 && y > 3 && y < 9.6

export function facesOf({ iris = '#3a2a22', rim = '#1c1214', line: LINE = '#8a5138', lip: LIP = '#b8714f', brow: { thick = 1, color: BROW = INK, up = 0, tilt = 0 } = {}, eyes: seen = true, lids = 0, lash = 0.95, grow = '', over = '', calm = 'stern', win = 'smile', nose: noseWide = 1, frown: stern = true, gaunt = true } = {}) {
  let n = 0
  const eyes = (open, low = 0, gaze = 0, size = 1) => !seen ? '' : both(s => {
    const id = `e${n++}`, top = 31 + open - lids, lid = `M4.1 30.5 Q6 ${top + 0.2} 9.4 ${top + 0.5} Q12.2 ${top + 0.4} 13.7 32.4`, under = `Q12.6 ${29.4 + low} 9.2 ${28.9 + low} Q6 ${28.8 + low} 4.1 30.5`, x = 8.7 + gaze * s
    return `<clipPath id="${id}"><path d="${lid} ${under}Z"/></clipPath><path d="${lid} ${under}Z" fill="${WHITE}"/><g clip-path="url(#${id})"><circle cx="${x}" cy="31.2" r="${2.75 * size}" fill="${rim}"/><circle cx="${x}" cy="31" r="${2.15 * size}" fill="${iris}"/><circle cx="${x}" cy="31.2" r="${1.05 * size}" fill="${INK}"/><circle cx="${x + 0.9 * s}" cy="32.3" r=".62" fill="#fff"/><path d="M3 ${top + 1} L15 ${top + 1} L15 ${top - 0.5} Q9 ${top - 0.7} 3 ${top - 1.6}Z" fill="#7f8fb0" opacity=".55"/></g>${path(lid, INK, lash)}${path(`M6.4 ${28.9 + low} Q9.4 ${28.5 + low} 12.4 ${29.6 + low}`, INK, 0.38)}${path(`M6 ${top + 1.7} Q9.6 ${top + 2.3} 12.6 ${top + 1.5}`, LINE, 0.4)}`
  })
  const shut = tight => !seen ? '' : both(() => tight ? path('M4.6 32.8 L12.8 31 L5 29.2', INK, 1.15) + path('M13.6 33 L15.4 34 M13.8 31 L16 31 M13.6 29.2 L15.2 28.4', LINE, 0.5) : path('M4.3 30.4 Q8.8 28.8 13.6 31.4', INK, 1.05) + path('M6 32.8 Q9.6 33.6 12.6 32.8', LINE, 0.4))
  const brow = (s, a, b) => { a += up - tilt; b += up + tilt; return `<g transform="scale(${s},1)">${blot(`M2.9 ${a} L3.3 ${a + 2.3 * thick} Q9 ${b + 1.7 * thick} 11.4 ${b + 1.4 * thick} L16.4 ${b - 1.7} Q11 ${b - 0.5} 9.6 ${b - 0.7} Z`, BROW)}</g>` }
  const brows = (a, b, c = a, d = b) => brow(1, a, b) + brow(-1, c, d)
  const frown = stern ? path('M1.2 34.6 L.9 38 M-1.4 35 L-1.1 37.4', LINE, 0.5) : ''
  const w = noseWide, nose = path('M1.9 30.5 Q2.3 27.4 3.4 24.9', LINE, 0.5) + path(`M${-3.8 * w} 23 Q${-3 * w} 21.6 ${-1.6 * w} 22.2 Q0 21.2 ${1.6 * w} 22.2 Q${3 * w} 21.6 ${3.8 * w} 23`, LINE, 0.6)
  const cheeks = !gaunt ? `<ellipse cx="-12" cy="21.5" rx="3.4" ry="2" fill="#ff6f7d" opacity=".28"/><ellipse cx="12" cy="21.5" rx="3.4" ry="2" fill="#ff6f7d" opacity=".28"/>` : path('M-14.4 24.5 L-11.6 19.5 M14.4 24.5 L11.6 19.5', LINE, 0.4, 'opacity=".7"')
  const lowLip = y => path(`M-2.6 ${y} Q0 ${y - 0.6} 2.6 ${y}`, LIP, 0.6)
  const teeth = (w, top, low) => blot(`M${-w} ${top - 0.6} Q0 ${top + 1.4} ${w} ${top - 0.6} Q${w + 0.6} ${(top + low) / 2} ${w - 0.8} ${low + 0.4} Q0 ${low - 1} ${-w + 0.8} ${low + 0.4} Q${-w - 0.6} ${(top + low) / 2} ${-w} ${top - 0.6}Z`, WHITE, `stroke="${INK}" stroke-width=".85"`) + path(`M${-w} ${(top + low) / 2} L${w} ${(top + low) / 2} M-3.6 ${top} V${low} M0 ${top + 0.3} V${low - 0.3} M3.6 ${top} V${low}`, '#8c8792', 0.35)
  const shout = (w, top, low) => blot(`M${-w} ${top - 1} Q0 ${top + 1.6} ${w} ${top - 1} Q${w + 0.8} ${low + 3} ${w * 0.6} ${low} Q0 ${low - 1.4} ${-w * 0.6} ${low} Q${-w - 0.8} ${low + 3} ${-w} ${top - 1}Z`, '#4a1119', `stroke="${INK}" stroke-width=".9"`) + blot(`M${-w + 1} ${top - 0.9} Q0 ${top + 0.9} ${w - 1} ${top - 0.9} L${w - 1.4} ${top - 2.6} Q0 ${top - 1.4} ${-w + 1.4} ${top - 2.6}Z`, WHITE) + blot(`M${-w * 0.45} ${low + 0.6} Q0 ${low + 3} ${w * 0.45} ${low + 0.6} Q0 ${low - 0.6} ${-w * 0.45} ${low + 0.6}Z`, '#c9525a')
  /** Closed smile up to the cheeks, and the one that shows every tooth. */
  const smile = (w, lift, side = 0) => path(`M${-w} ${15.4 + lift - side} Q${-w * 0.4} ${13.4 - side * 0.4} 0 13.5 Q${w * 0.5} ${13.5 + side * 0.5} ${w} ${15.4 + lift + side}`, INK, 0.85) + path(`M${-w - 0.9} ${16.6 + lift - side} L${-w + 0.3} ${14.8 + lift - side} M${w + 0.9} ${16.6 + lift + side} L${w - 0.3} ${14.8 + lift + side}`, LINE, 0.5) + lowLip(11.2)
  const grin = (w, low) => blot(`M${-w} 17.6 Q0 15.2 ${w} 17.6 Q${w * 0.86} ${low + 1} 0 ${low} Q${-w * 0.86} ${low + 1} ${-w} 17.6Z`, WHITE, `stroke="${INK}" stroke-width=".9"`) + path([-0.62, -0.32, 0, 0.32, 0.62].map(k => `M${w * k} ${16.4 + k * k * 1.2} L${w * k * 0.88} ${low + 0.5 + k * k * 3.4}`).join(' '), '#a9a3ad', 0.3) + path(`M${-w - 1} 18.8 L${-w + 0.4} 17 M${w + 1} 18.8 L${w - 0.4} 17`, LINE, 0.55) + lowLip(low - 1.6)
  const mouths = {
    stern: () => path('M-5.8 14.6 Q-3 15.3 0 14.9 Q3 15.3 6.2 14.9', INK, 0.85) + lowLip(11.8),
    level: () => path('M-6 14.4 Q-1 15.3 6 14.6', INK, 0.85) + lowLip(11.8),
    smile: () => smile(6.8, 0.9), smirk: () => smile(6.6, 0.5, 0.9), grin: () => grin(8, 10.4), beam: () => grin(9, 9.2),
  }
  const skin = grow + cheeks + nose, laugh = win === 'beam' || win === 'grin' || win === 'smile'
  // On a phone a face is thirty dots tall: whatever is not calm is drawn bigger than life.
  const big = (wide, tall, y, what) => `<g transform="translate(0 ${y}) scale(${wide} ${tall}) translate(0 ${-y})">${what}</g>`
  const look = (tall, what) => seen ? big(1.1, tall, 32, what) : what, mouth = (wide, tall, what) => big(wide, tall, 13.6, what)
  const drop = (x, y, k = 1) => blot(`M${x} ${y + 4 * k} Q${x + 2.6 * k} ${y} ${x} ${y - 1.6 * k} Q${x - 2.6 * k} ${y} ${x} ${y + 4 * k}Z`, '#9fe0ff', `stroke="${INK}" stroke-width=".45"`)
  /** calm, blink, effort, shout, hurt, win, dazed, braced, tired, sure, startled, out */
  return [
    skin + frown + eyes(1.7, 0.2) + brows(33.1, 36.4) + mouths[calm](),
    skin + frown + shut(false) + brows(32.7, 36) + mouths[calm](),
    skin + frown + look(1.24, eyes(1.4, 0.6) + brows(31.6, 37)) + mouth(1.24, 1.42, teeth(6, 16.4, 12)),
    skin + frown + look(1.3, eyes(2.1, 0.1, 0, 0.84) + brows(32.2, 38.2)) + mouth(1.3, 1.34, shout(6, 17.6, 8.4)),
    skin + look(1.32, shut(true) + brows(36, 34.6)) + mouth(1.34, 1.5, shout(5.4, 16.8, 10.6)),
    skin + look(1.16, eyes(laugh ? 1.6 : 1.2, laugh ? 0.7 : 0.3) + (laugh ? brows(35, 37) : brows(33.2, 36.2, 34.6, 38.2))) + mouth(1.18, 1.26, mouths[win]()),
    skin + look(1.26, eyes(0.4, 0, 0.9, 0.8) + brows(35.6, 34.8)) + mouth(1.3, 1.4, shout(3.4, 15.8, 11.6)),
    skin + frown + look(1.12, eyes(1.1, 0.9) + brows(32, 35.8)) + mouth(1.14, 1.2, path('M-5.6 14.2 Q-3 15.8 0 15 Q3 15.8 5.8 14.4', INK, 1.05)) + lowLip(11.4),
    skin + look(1.16, eyes(0.7, 0.3) + brows(36, 34.2)) + mouth(1.1, 1.24, shout(4.4, 16, 11)) + drop(-15.4, 35, 1.1) + drop(15, 29) + drop(-13.4, 14, 0.8),
    skin + look(1.16, eyes(1, 0.7) + brows(32.6, 35.6, 35, 38.8)) + mouth(1.2, 1.2, smile(6.8, 0.6, 1.2)),
    skin + look(1.36, eyes(2.6, -0.5, 0, 0.66) + brows(37.4, 38)) + mouth(1.05, 1.5, shout(3.4, 16.4, 11)),
    skin + look(1.2, !seen ? '' : both(() => path('M5 33.4 L12.4 28.4 M12.4 33.4 L5 28.4', INK, 1.5)) + brows(36, 34.6)) + mouth(1.2, 1.2, path('M-5 13.4 Q-3.4 15.2 -1.8 13.6 Q0 12 1.8 13.6 Q3.4 15.2 5 13.4', INK, 1.1)),
  ].map(c => c + over)
}
