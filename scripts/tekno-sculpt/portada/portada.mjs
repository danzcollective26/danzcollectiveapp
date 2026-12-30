/**
 * The cover of TEKNO K.O.: a fight bill with the drawn art of the twelve, cut out, enlarged and lit. Needs Python with numpy and Pillow.
 *   node scripts/tekno-sculpt/portada/portada.mjs
 */
import { createRequire } from 'node:module'
import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'
import http from 'node:http'
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const here = fileURLToPath(new URL('.', import.meta.url)), root = `${here}../../../`, dir = mkdtempSync('/tmp/portada-')
const SIZE = { monolito: 6, chicharro: 4.6, roncero: 3.6, juanfranela: 3.6, cosanostra: 3.4, leonidas: 3, tomyhawk: 3, jokannon: 3, luismisil: 3, mesm: 3, bauldozer: 3, alpixel: 3 }
await Promise.all(Object.entries(SIZE).map(([id, k]) => promisify(execFile)('python3', [`${here}cut.py`, id, String(k), dir])))
execFileSync('python3', [`${here}stick.py`, dir])
for (const f of ['comp.html', 'plan.js', 'head.json']) cpSync(here + f, `${dir}/${f}`)
cpSync(`${root}public/fonts/anton/anton-latin-400.woff2`, `${dir}/anton.woff2`)
const server = http.createServer((q, r) => { try { r.setHeader('content-type', q.url.endsWith('js') ? 'text/javascript' : q.url.endsWith('html') ? 'text/html' : 'application/octet-stream'); r.end(readFileSync(dir + q.url)) } catch { r.statusCode = 404; r.end() } }).listen(0)
const browser = await createRequire(import.meta.url)('playwright').chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }), page = await browser.newPage()
await page.goto(`http://127.0.0.1:${server.address().port}/comp.html`); await page.waitForFunction(() => document.title === 'ok')
const url = await page.evaluate(() => { const o = document.createElement('canvas'); o.width = 1080; o.height = 1440; const c = o.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(document.getElementById('c'), 0, 0, 1080, 1440); return o.toDataURL('image/webp', 0.8) })
const data = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(`${root}public/arcade/tekno-ko/portada-v2.webp`, data); console.log(Math.round(data.length / 1024), 'KB')
await browser.close(); server.close()
