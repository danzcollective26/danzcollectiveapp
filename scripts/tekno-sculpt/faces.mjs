/** node scripts/tekno-sculpt/faces.mjs chicharro → the twelve painted faces of a fighter, one 4×3 sheet. Needs Playwright's Chromium. */
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const require = createRequire(import.meta.url), id = process.argv[2] ?? 'chicharro'
const { cells } = await import(`./${id}.face.mjs`), SIZE = 384
const browser = await require('playwright').chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }), page = await browser.newPage()
// Units of the sculpt: x to the fighter's left, y up, 48 wide and 48 tall from y = 2.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE * 4}" height="${SIZE * 3}">${cells.map((c, i) => `<svg x="${i % 4 * SIZE}" y="${Math.floor(i / 4) * SIZE}" width="${SIZE}" height="${SIZE}" viewBox="-24 -50 48 48"><g transform="scale(1,-1)" stroke-linecap="round" stroke-linejoin="round">${c}</g></svg>`).join('')}</svg>`
const url = await page.evaluate(async ([svg, w, h]) => { const i = new Image(); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', 0.92) }, [svg, SIZE * 4, SIZE * 3])
await browser.close()
const file = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(new URL(`../../public/arcade/tekno-ko/cuerpos/${id}-caras-12.webp`, import.meta.url), file); console.log(`${id}: caras, ${Math.round(file.length / 1024)} KB`)
