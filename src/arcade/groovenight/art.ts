import type { BossId } from './engine'
import * as THREE from 'three'
/** Everything here is painted in code with the inks of the approved cover: cream paper, black ink, red, yellow and petrol. */
export const INK = '#140d0b', CREAM = '#f7e9c8', RED = '#e2281c', YELLOW = '#ffc21c', TEAL = '#1b8587', GOLD = '#f2b322'
export const LABELS = [YELLOW, RED, CREAM, '#2fa39c'] as const
export const INKS: Record<string, string> = { mini0: RED, mini1: '#2fa39c', mini2: YELLOW, mini3: '#f08a24' }
/** [dark ray, light ray, burst, burst edge, crowd tint] for each track. */
export const THEMES: readonly (readonly [string, string, string, string, string])[] = [
  ['#0f5f63', '#1f8d8e', YELLOW, RED, '#0d4a50'],
  ['#a51d17', '#d63a22', YELLOW, CREAM, '#5a1210'],
  ['#d9731a', '#f3a126', RED, CREAM, '#7a340f'],
  ['#0b1524', '#13243a', '#24506b', '#0f3247', '#0a1420'],
  ['#16466b', '#22709a', CREAM, YELLOW, '#0f2f4a'],
  ['#b3210f', '#f0a01c', CREAM, YELLOW, '#6b1a0c'],
]
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
const circle = (g: CanvasRenderingContext2D, r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill() }
type Face = { vinyl: string; groove: string; label: string; text: string; ink?: string; cracks?: number }
/** A record: paper edge, ink line, grooves and a printed label. */
export function recordFace(size: number, f: Face, flower: HTMLImageElement | null) {
  return paint(size, size, g => {
    const R = size / 2; g.translate(R, R)
    circle(g, R * .99, CREAM); circle(g, R * .925, INK); circle(g, R * .885, f.vinyl)
    g.strokeStyle = f.groove
    for (let r = R * .84, i = 0; r > R * .42; r -= R * .032, i++) { g.lineWidth = i % 4 === 3 ? R * .014 : R * .006; g.globalAlpha = i % 4 === 3 ? .9 : .5; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
    g.globalAlpha = 1
    circle(g, R * .4, INK); circle(g, R * .365, f.label)
    g.fillStyle = f.ink ?? INK; g.textAlign = 'center'; g.textBaseline = 'middle'
    g.font = `${R * .19}px 'Groove Anton',Impact,sans-serif`; g.fillText(f.text, 0, -R * .19)
    if (flower) g.drawImage(flower, -R * .1, R * .1, R * .2, R * .2)
    circle(g, R * .035, INK)
    for (let i = 0; i < (f.cracks ?? 0); i++) {
      g.save(); g.rotate(i * 2.1 + .5); g.strokeStyle = CREAM; g.lineWidth = R * .035; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-R * .86, R * .05)
      for (let k = 1; k < 9; k++) g.lineTo(-R * .86 + k * R * .19, (hash(i * 9 + k) - .5) * R * .22); g.stroke(); g.restore()
    }
  })
}
/** The two hard highlights of a comic-book record. They never turn with the disc. */
export const shineTexture = () => paint(256, 256, g => {
  g.translate(128, 128); const wedge = (a: number, spread: number, alpha: number) => { g.fillStyle = `rgba(255,250,235,${alpha})`; g.beginPath(); g.arc(0, 0, 110, a - spread, a + spread); g.arc(0, 0, 54, a + spread, a - spread, true); g.closePath(); g.fill() }
  wedge(-.75, .2, .62); wedge(-.38, .06, .5); wedge(2.4, .2, .4); wedge(2.75, .05, .32)
})
export const softTexture = () => paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ffffff70'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) })
/** Spiky comic burst, as behind the DJ on the cover. */
export function burstTexture(outer: string, inner: string, seed: number, edge = INK) {
  return paint(256, 256, g => {
    g.translate(128, 128)
    const star = (r: number, fill: string, line: number) => { g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, q = i % 2 ? r * (.5 + hash(seed + i) * .12) : r * (.8 + hash(seed * 3 + i) * .2); g.lineTo(Math.cos(a) * q, Math.sin(a) * q) } g.closePath(); g.fillStyle = fill; g.fill(); if (line) { g.lineWidth = line; g.strokeStyle = edge; g.lineJoin = 'round'; g.stroke() } }
    star(122, outer, 7); star(84, inner, 0)
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = outer; for (let y = -120; y < 120; y += 13) for (let x = -120; x < 120; x += 13) { const d = Math.hypot(x, y); if (d > 34 && d < 78) { g.beginPath(); g.arc(x + (y / 13 % 2) * 6, y, 1 + d / 26, 0, 7); g.fill() } }
  })
}
/** The boss: a record in a very bad mood. Scars stay where you cut it. */
export function bossFace(who: BossId, scars: readonly number[], hurt: boolean) {
  return paint(768, 768, g => {
    const R = 384; g.translate(R, R)
    circle(g, R * .99, CREAM); circle(g, R * .955, INK)
    if (who === 'bola') {
      // A mirror ball: rows of tiles that narrow towards the edge, some of them catching the light.
      circle(g, R * .93, '#26555c'); g.save(); g.beginPath(); g.arc(0, 0, R * .93, 0, 7); g.clip()
      const rows = 11, cols = 12, tones = ['#7fdcd6', '#3f9a9c', '#c8f5ef', '#5bbdbb', '#2f7378', '#f2fffb', '#ff8fb4']
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const la = (r / rows - .5) * Math.PI, lb = ((r + 1) / rows - .5) * Math.PI, m = Math.cos((la + lb) / 2), xa = Math.sin((c / cols - .5) * Math.PI) * m, xb = Math.sin(((c + 1) / cols - .5) * Math.PI) * m
        g.fillStyle = tones[Math.floor(hash(r * 31 + c * 7 + 5) * tones.length)]; g.fillRect(xa * R * .93 + 3, Math.sin(la) * R * .93 + 3, (xb - xa) * R * .93 - 6, (Math.sin(lb) - Math.sin(la)) * R * .93 - 6)
      }
      g.restore(); circle(g, R * .56, INK); circle(g, R * .525, '#ff8fb4')
    } else if (who === 'altavoz') {
      // A club woofer: bolted rim, rubber surround, paper cone and the face on the dust cap.
      circle(g, R * .93, '#3a3f45')
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.save(); g.translate(Math.cos(a) * R * .855, Math.sin(a) * R * .855); circle(g, R * .05, INK); circle(g, R * .034, CREAM); g.restore() }
      circle(g, R * .78, INK); circle(g, R * .755, '#17191c'); g.strokeStyle = '#5a626b'; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, R * .715, 0, 7); g.stroke()
      circle(g, R * .665, '#a43d22'); g.strokeStyle = '#d9653c'; g.lineWidth = 7; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * R * .54, Math.sin(a) * R * .54); g.lineTo(Math.cos(a) * R * .65, Math.sin(a) * R * .65); g.stroke() }
      circle(g, R * .545, INK); circle(g, R * .52, '#ff7a2f')
    } else {
      const gold = who === 'master'
      circle(g, R * .93, gold ? '#c98312' : '#1c1513'); g.strokeStyle = gold ? '#ffd65c' : '#4a3c37'
      for (let r = R * .9, i = 0; r > R * .56; r -= R * .022, i++) { g.lineWidth = i % 5 === 4 ? 6 : 2.4; g.globalAlpha = .75; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke() }
      g.globalAlpha = 1; circle(g, R * .545, INK); circle(g, R * .52, gold ? RED : YELLOW)
    }
    // Face: furious brows, white eyes and clenched teeth.
    const eye = (s: number) => {
      g.save(); g.scale(s, 1); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 11; g.lineJoin = 'round'
      g.beginPath(); g.moveTo(R * .05, -R * .06); g.lineTo(R * .37, -R * .2); g.quadraticCurveTo(R * .4, R * .06, R * .2, R * .06); g.quadraticCurveTo(R * .07, R * .06, R * .05, -R * .06); g.closePath(); g.fill(); g.stroke()
      g.fillStyle = INK; if (hurt) { g.lineWidth = 13; g.beginPath(); g.moveTo(R * .14, -R * .1); g.lineTo(R * .28, R * .02); g.moveTo(R * .28, -R * .1); g.lineTo(R * .14, R * .02); g.stroke() } else { g.beginPath(); g.arc(R * .19, -R * .035, R * .052, 0, 7); g.fill() }
      g.lineWidth = 30; g.lineCap = 'round'; g.beginPath(); g.moveTo(R * .03, -R * .13); g.lineTo(R * .4, -R * .3); g.stroke(); g.restore()
    }
    eye(1); eye(-1)
    g.fillStyle = INK; g.beginPath(); g.roundRect(-R * .27, R * .15, R * .54, R * .2, 26); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.roundRect(-R * .235, R * .18, R * .47, R * .14, 14); g.fill()
    g.strokeStyle = INK; g.lineWidth = 9; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(-R * .235 + i * R * .078, R * .17); g.lineTo(-R * .235 + i * R * .078, R * .33); g.stroke() } g.beginPath(); g.moveTo(-R * .235, R * .25); g.lineTo(R * .235, R * .25); g.stroke()
    scars.forEach((angle, i) => {
      g.save(); g.rotate(-angle); const off = (hash(i + 3) - .5) * R * .5; for (const [color, width] of [[INK, 30], [CREAM, 14]] as const) { g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.beginPath(); for (let k = 0; k <= 10; k++) { const x = -R * .9 + k * R * .18; g.lineTo(x, off + (hash(i * 13 + k) - .5) * R * .12) } g.stroke() } g.restore()
    })
  })
}
export const backdropShader = {
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 vUv; uniform vec3 a, b, c, d; uniform float time, beat, light, size;
  float star(float ang, float n, float seed){ float f = fract(ang * n / 6.28318 + seed); float cell = floor(ang * n / 6.28318 + seed); return abs(f - .5) * 2. * (.75 + .25 * sin(mod(cell, n) * 7.3)); }
  void main(){
    vec2 p = (vUv - .5) * size; float r = length(p), ang = atan(p.y, p.x) + 3.14159;
    vec3 col = mix(a, b, step(.5, fract(ang * 14. / 6.28318 + time * .05)));
    mat2 rot = mat2(.866, .5, -.5, .866); vec2 q = fract(rot * p * .62) - .5; float dots = smoothstep(.03, -.03, length(q) - clamp(r / 46. - .12, 0., .42));
    col = mix(col, a * .55, dots);
    float grow = 1. + beat * .07;
    float s1 = 15. * grow * (.55 + .5 * star(ang, 15., .3)), s2 = 11.5 * grow * (.5 + .5 * star(ang, 15., .3));
    vec3 ink = vec3(.012, .006, .005);
    col = mix(col, ink, step(r, s1 + .55)); col = mix(col, d, step(r, s1)); col = mix(col, c, step(r, s2));
    vec2 q2 = fract(rot * p * .8) - .5; col = mix(col, d, step(r, s2) * smoothstep(.03, -.03, length(q2) - clamp((r - 3.) / 22., 0., .34)));
    gl_FragColor = vec4(col * light, 1.);
    #include <colorspace_fragment>
  }`,
}
