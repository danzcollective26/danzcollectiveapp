// Usage: npm run dev, then: node scripts/drop-art/icons3d.mjs [http://127.0.0.1:5173]
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
const base = process.argv[2] ?? 'http://127.0.0.1:5173', out = new URL('../../public/arcade/drop/3d/', import.meta.url)
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined }), page = await browser.newPage()
await page.goto(base)
const files = await page.evaluate(async () => { const m = await import('/scripts/drop-art/icons3d.ts'); return { ...m.icons(), cover: m.cover() } })
await mkdir(out, { recursive: true })
for (const [name, data] of Object.entries(files)) await writeFile(new URL(`${name}.webp`, out), Buffer.from(data.split(',')[1], 'base64'))
console.log(`${Object.keys(files).length} pictures`); await browser.close()
