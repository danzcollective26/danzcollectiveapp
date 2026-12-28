/** Faces of CHICHA-BASS: hard blue eyes, low brows, a day of beard. He does not smile, not even when he wins. */
const INK = '#1c1418', LINE = '#8a5138', IRIS = '#3b9be6', RIM = '#17548f', LIP = '#b8714f', WHITE = '#fffdf8'
const both = draw => `<g>${draw(1)}</g><g transform="scale(-1,1)">${draw(-1)}</g>`
let n = 0
/** `open` is the height of the upper lid, `low` that of the lower one, `gaze` where the iris looks. */
const eyes = (open, low = 0, gaze = 0, size = 1) => both(s => {
  const id = `e${n++}`, top = 31 + open, lid = `M4.1 30.5 Q6 ${top + 0.2} 9.4 ${top + 0.5} Q12.2 ${top + 0.4} 13.7 32.4`, under = `Q12.6 ${29.4 + low} 9.2 ${28.9 + low} Q6 ${28.8 + low} 4.1 30.5`, x = 8.7 + gaze * s
  return `<clipPath id="${id}"><path d="${lid} ${under}Z"/></clipPath><path d="${lid} ${under}Z" fill="${WHITE}"/><g clip-path="url(#${id})"><circle cx="${x}" cy="31.2" r="${2.75 * size}" fill="${RIM}"/><circle cx="${x}" cy="31" r="${2.15 * size}" fill="${IRIS}"/><circle cx="${x}" cy="31.2" r="${1.05 * size}" fill="${INK}"/><circle cx="${x + 0.9 * s}" cy="32.3" r=".62" fill="#fff"/><path d="M3 ${top + 1} L15 ${top + 1} L15 ${top - 0.5} Q9 ${top - 0.7} 3 ${top - 1.6}Z" fill="#7f8fb0" opacity=".55"/></g>
  <path d="${lid}" fill="none" stroke="${INK}" stroke-width=".95"/><path d="M6.4 ${28.9 + low} Q9.4 ${28.5 + low} 12.4 ${29.6 + low}" fill="none" stroke="${INK}" stroke-width=".38"/><path d="M6 ${top + 1.7} Q9.6 ${top + 2.3} 12.6 ${top + 1.5}" fill="none" stroke="${LINE}" stroke-width=".4"/>`
})
const shut = tight => both(() => tight
  ? `<path d="M4.6 32.8 L12.8 31 L5 29.2" fill="none" stroke="${INK}" stroke-width="1.15"/><path d="M13.6 33 L15.4 34 M13.8 31 L16 31 M13.6 29.2 L15.2 28.4" stroke="${LINE}" stroke-width=".5"/>`
  : `<path d="M4.3 30.4 Q8.8 28.8 13.6 31.4" fill="none" stroke="${INK}" stroke-width="1.05"/><path d="M6 32.8 Q9.6 33.6 12.6 32.8" fill="none" stroke="${LINE}" stroke-width=".4"/>`)
/** Brows: height at the nose and at the temple. */
const brow = (s, a, b) => `<g transform="scale(${s},1)"><path d="M2.9 ${a} L3.3 ${a + 2.3} Q9 ${b + 1.7} 11.4 ${b + 1.4} L16.4 ${b - 1.7} Q11 ${b - 0.5} 9.6 ${b - 0.7} Z" fill="${INK}"/></g>`
const brows = (a, b, c = a, d = b) => brow(1, a, b) + brow(-1, c, d)
const frown = `<path d="M1.2 34.6 L.9 38 M-1.4 35 L-1.1 37.4" stroke="${LINE}" stroke-width=".5" fill="none"/>`
const nose = `<path d="M1.9 30.5 Q2.3 27.4 3.4 24.9" fill="none" stroke="${LINE}" stroke-width=".5"/><path d="M-3.8 23 Q-3 21.6 -1.6 22.2 Q0 21.2 1.6 22.2 Q3 21.6 3.8 23" fill="none" stroke="${LINE}" stroke-width=".6"/>`
const beard = (() => { let s = '', a = 7; const r = () => (a = a * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 150; i++) { const x = (r() * 2 - 1) * 17.5, low = 5 + Math.abs(x) * 0.42, y = low + r() * (6.5 + Math.abs(x) * 0.55); if (Math.abs(x) < 7 && y > 11.5 && y < 17.4) continue; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r=".17"/>` }
  return `<path d="M-18.5 24 Q-16 10 -7 5.4 Q0 3 7 5.4 Q16 10 18.5 24 Q14 15.5 7.5 13 Q4 19.6 0 18.8 Q-4 19.6 -7.5 13 Q-14 15.5 -18.5 24Z" fill="#6d5146" opacity=".15"/><g fill="#5b4238" opacity=".7">${s}</g>` })()
const cheeks = `<path d="M-14.4 24.5 L-11.6 19.5 M14.4 24.5 L11.6 19.5" stroke="${LINE}" stroke-width=".4" opacity=".7"/>`
const line = (path, w = 0.85) => `<path d="${path}" fill="none" stroke="${INK}" stroke-width="${w}"/>`
const lowLip = y => `<path d="M-2.6 ${y} Q0 ${y - 0.6} 2.6 ${y}" fill="none" stroke="${LIP}" stroke-width=".6"/>`
const stern = line('M-5.8 14.6 Q-3 15.3 0 14.9 Q3 15.3 6.2 14.9') + lowLip(11.8)
const teeth = (w, top, low) => `<path d="M${-w} ${top - 0.6} Q0 ${top + 1.4} ${w} ${top - 0.6} Q${w + 0.6} ${(top + low) / 2} ${w - 0.8} ${low + 0.4} Q0 ${low - 1} ${-w + 0.8} ${low + 0.4} Q${-w - 0.6} ${(top + low) / 2} ${-w} ${top - 0.6}Z" fill="${WHITE}" stroke="${INK}" stroke-width=".85"/><path d="M${-w} ${(top + low) / 2} L${w} ${(top + low) / 2} M-3.6 ${top} V${low} M0 ${top + 0.3} V${low - 0.3} M3.6 ${top} V${low}" stroke="#8c8792" stroke-width=".35"/>`
const shout = (w, top, low) => `<path d="M${-w} ${top - 1} Q0 ${top + 1.6} ${w} ${top - 1} Q${w + 0.8} ${low + 3} ${w * 0.6} ${low} Q0 ${low - 1.4} ${-w * 0.6} ${low} Q${-w - 0.8} ${low + 3} ${-w} ${top - 1}Z" fill="#4a1119" stroke="${INK}" stroke-width=".9"/><path d="M${-w + 1} ${top - 0.9} Q0 ${top + 0.9} ${w - 1} ${top - 0.9} L${w - 1.4} ${top - 2.6} Q0 ${top - 1.4} ${-w + 1.4} ${top - 2.6}Z" fill="${WHITE}"/><path d="M${-w * 0.45} ${low + 0.6} Q0 ${low + 3} ${w * 0.45} ${low + 0.6} Q0 ${low - 0.6} ${-w * 0.45} ${low + 0.6}Z" fill="#c9525a"/>`
const skin = beard + cheeks + nose
/** calm, blink, effort, shout, hurt, win, dazed, braced */
export const cells = [
  skin + frown + eyes(1.7, 0.2) + brows(33.1, 36.4) + stern,
  skin + frown + shut(false) + brows(32.7, 36) + stern,
  skin + frown + eyes(1.3, 0.7) + brows(32.2, 36.8) + teeth(6, 16.4, 12),
  skin + frown + eyes(2, 0.2, 0, 0.88) + brows(32.6, 38) + shout(6, 17.6, 8.4),
  skin + shut(true) + brows(35.6, 35) + shout(5.4, 16.8, 10.6),
  skin + eyes(1.2, 0.3) + brows(33.2, 36.2, 34.6, 38.2) + line('M-6 14.4 Q-1 15.3 6 14.6') + lowLip(11.8),
  skin + eyes(0.4, 0, 0.9, 0.8) + brows(35.4, 35.2) + shout(3.4, 15.8, 11.6),
  skin + frown + eyes(1.1, 0.9) + brows(32.4, 35.8) + line('M-5.6 14.2 Q-3 15.8 0 15 Q3 15.8 5.8 14.4', 1.05) + lowLip(11.8),
]
