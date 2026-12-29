/**
 * The cover and the four mode posters of TEKNO K.O., taken from the real 3D stage. Run it again when bodies or stages change:
 *   npm run dev -- --port 4173, and then   node scripts/tekno-sculpt/posters.mjs http://127.0.0.1:4173 [name]
 */
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const [, , site = 'http://127.0.0.1:4173', only] = process.argv
/** `cut`: centre and height of the frame, in parts of the screen. `at` is where each one stands, `ticks` how old the sparks are. */
const SHOTS = [
  { file: 'arcade/tekno-ko/portada-v1', size: [900, 1200], stage: 'pista', who: ['juanfranela', 'chicharro'], a: { state: 'idle' }, b: { state: 'idle' }, at: [574, 792], cut: [0.5, 0.5, 1], title: true },
  { file: 'arcade/modos/tekno-aprende', size: [570, 645], stage: 'pista', who: ['juanfranela', 'mesm'], a: { state: 'attack', move: 'heavy', frame: 12 }, b: { state: 'hitstun', frame: 2, stun: 12, combo: 1 }, at: [590, 768], cut: [0.525, 0.56, 0.86], hit: 'hit', note: ['1/6', 'ADELANTE + GOLPE'] },
  { file: 'arcade/modos/tekno-arcade', size: [690, 660], stage: 'pista', who: ['leonidas', 'jokannon'], a: { state: 'win', frame: 30 }, b: { state: 'ko', frame: 60 }, at: [560, 800], cut: [0.545, 0.55, 0.86] },
  { file: 'arcade/modos/tekno-hoy', size: [630, 660], stage: 'puerta', who: ['tomyhawk', 'monolito'], a: { state: 'hitstun', frame: 2, stun: 12, combo: 1 }, b: { state: 'attack', move: 'heavy', frame: 12 }, at: [590, 772], cut: [0.47, 0.57, 0.82], hit: 'hit' },
  { file: 'arcade/modos/tekno-ia', size: [630, 660], stage: 'estudio', who: ['luismisil', 'cosanostra'], a: { state: 'hitstun', frame: 2, stun: 12, combo: 2 }, b: { state: 'attack', move: 'jab', frame: 5 }, at: [588, 772], cut: [0.5, 0.57, 0.8], hit: 'hit' },
].filter(s => !only || s.file.includes(only))
const browser = await createRequire(import.meta.url)('playwright').chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH })
await Promise.all(SHOTS.map(async shot => {
  const { size: [w, h], cut } = shot, high = 460, wide = Math.max(844, Math.ceil(high * cut[2] * w / h)), dpr = 2.7
  const page = await browser.newPage({ viewport: { width: wide, height: high }, deviceScaleFactor: dpr }); page.on('pageerror', e => { console.log(String(e.stack ?? e).slice(0, 500)); process.exit(1) })
  await page.route('**/cartel.html', r => r.fulfill({ contentType: 'text/html', body: `<style>@font-face{font-family:"Clash Anton";src:url(/fonts/anton/anton-latin-400.woff2)}</style><body style="margin:0;background:#000"><div id=s style="position:relative;width:${wide}px;height:${high}px"></div>` }))
  await page.goto(`${site}/cartel.html`)
  await page.evaluate(async ({ stage, who, a, b, at, hit }) => {
    window.tekno3dFull = 1; await document.fonts.load('40px "Clash Anton"')
    const { createStage3d } = await import('/src/arcade/clash/stage3d.ts'), { createClash } = await import('/src/arcade/clash/engine.ts'), { loadSculpts } = await import('/src/arcade/clash/sculpt3d.ts'); await loadSculpts(who)
    const s = createClash({ p1: who[0], p2: who[1], training: false }); s.phase = 'fight'; s.frame = 34; Object.assign(s.fighters[0], a, { x: at[0] }); Object.assign(s.fighters[1], b, { x: at[1] })
    let ticks = 0, fire = false, still = false; window.shoot = () => { ticks = 0; fire = true }; window.done = () => still
    createStage3d(document.getElementById('s'), { read: () => s, paused: () => still, reducedMotion: false, boxes: false, stage, tick: () => { if (!fire) return []; ticks++; if (ticks === 1 && hit) { const from = s.fighters[0].state === 'attack' ? 0 : 1, to = s.fighters[1 - from]; return [{ type: hit, player: from, x: to.x + (from ? 30 : -30), y: 168, value: 40, slot: 'jab', by: who[from] }] } if (ticks >= 5) still = true; return [] } })
  }, shot)
  await page.waitForTimeout(3000); await page.evaluate(() => window.shoot()); await page.waitForFunction(() => window.done()); await page.waitForTimeout(700)
  const photo = (await page.screenshot()).toString('base64')
  const url = await page.evaluate(async ({ photo, size: [w, h], cut: [cx, cy, tall], title, note }) => {
    const i = new Image(); i.src = `data:image/png;base64,${photo}`; await i.decode(); const o = document.createElement('canvas'); o.width = w; o.height = h; const c = o.getContext('2d'); c.imageSmoothingQuality = 'high'
    const H = i.height * tall, W = H * w / h, x = Math.max(0, Math.min(i.width - W, i.width * cx - W / 2)), y = Math.max(0, Math.min(i.height - H, i.height * cy - H / 2)); c.drawImage(i, x, y, W, H, 0, 0, w, h)
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
    if (title) {
      for (const [from, to, a] of [[0, 420, 0.75], [h, 760, 0.7]]) { const g = c.createLinearGradient(0, from, 0, to); g.addColorStop(0, `rgba(12,6,24,${a})`); g.addColorStop(1, 'rgba(12,6,24,0)'); c.fillStyle = g; c.fillRect(0, Math.min(from, to), w, Math.abs(to - from)) }
      const word = (text, x, y, px, fill, back) => { c.save(); c.translate(x, y); c.rotate(-0.07); c.font = `${px}px "Clash Anton"`; c.lineWidth = 26; c.strokeStyle = '#120a1e'; c.strokeText(text, 6, 8); c.fillStyle = back; c.fillText(text, 12, 14); c.lineWidth = 8; c.strokeText(text, 0, 0); c.fillStyle = fill; c.fillText(text, 0, 0); c.restore() }
      word('TEKNO', 450, 180, 258, '#fff', '#ff2f78'); word('K.O.', 450, 1020, 330, '#3fd0ff', '#5a2ad0')
    }
    if (note) { c.fillStyle = '#0d0818e6'; c.beginPath(); c.roundRect(45, 34, w - 90, 74, 16); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.roundRect(45, 34, 92, 74, 16); c.fill(); c.font = '40px "Clash Anton"'; c.fillStyle = '#120a1e'; c.fillText(note[0], 91, 73); c.fillStyle = '#fff'; c.fillText(note[1], (137 + w - 45) / 2, 73, w - 210) }
    return o.toDataURL('image/webp', 0.86)
  }, { photo, ...shot })
  const data = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(new URL(`../../public/${shot.file}.webp`, import.meta.url), data); console.log(shot.file, Math.round(data.length / 1024), 'KB'); await page.close()
}))
await browser.close()
