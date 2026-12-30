/**
 * The cover of TEKNO K.O.: two boxing gloves meeting in front of a broken record, ray marched (frag.glsl, gl.html) and
 * the flower stamped in gold on both, then lit and titled (comp.html). Needs Python with numpy and Pillow. About a minute and a half.
 *   node scripts/tekno-sculpt/portada/portada.mjs
 */
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import http from 'node:http'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const here = fileURLToPath(new URL('.', import.meta.url)), root = `${here}../../../`, dir = mkdtempSync('/tmp/portada-'), W = 1200
for (const f of ['frag.glsl', 'gl.html', 'comp.html']) cpSync(here + f, `${dir}/${f}`)
cpSync(`${root}public/fonts/anton/anton-latin-400.woff2`, `${dir}/anton.woff2`)
const server = http.createServer((q, r) => { const f = q.url.split('?')[0]; try { r.setHeader('content-type', f.endsWith('html') ? 'text/html' : 'application/octet-stream'); r.end(readFileSync(dir + f)) } catch { r.statusCode = 404; r.end() } }).listen(0)
const browser = await createRequire(import.meta.url)('playwright').chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const open = async path => { const page = await browser.newPage(); page.on('pageerror', e => { console.error(e.message); process.exit(1) }); await page.goto(`http://127.0.0.1:${server.address().port}/${path}`); await page.waitForFunction(() => document.title === 'ok', null, { timeout: 600_000, polling: 300 }); return page }
await Promise.all([0, 10].map(async from => {
  const page = await open(`gl.html?w=${W}&s=10&o=${from}`)
  const data = await page.evaluate(() => { const u = new Uint8Array(window.acc.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) })
  writeFileSync(`${dir}/${from}.f32`, Buffer.from(data, 'base64'))
}))
execFileSync('python3', [`${here}tone.py`, `${dir}/0.f32,${dir}/10.f32`, String(W), `${dir}/r.png`])
const page = await open('comp.html')
const url = await page.evaluate(() => { const o = document.createElement('canvas'); o.width = 1080; o.height = 1440; const c = o.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(document.getElementById('c'), 0, 0, 1080, 1440); return o.toDataURL('image/webp', 0.8) })
const out = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(`${root}public/arcade/tekno-ko/portada-v3.webp`, out); console.log(Math.round(out.length / 1024), 'KB')
await browser.close(); server.close()
