// Retro floors of the two newer rooms, painted on a canvas from the same lanes the rules use.
// Usage: npm run dev, then: node scripts/drop-art/floors_flat.mjs [http://127.0.0.1:5173]
import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
const base = process.argv[2] ?? 'http://127.0.0.1:5173', out = new URL('../../public/arcade/drop/', import.meta.url)
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined }), page = await browser.newPage()
await page.goto(base)
const files = await page.evaluate(async () => {
  const { MAPS } = await import('/src/arcade/drop/engine.ts'), out = {}, rnd = n => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1
  const LOOK = {
    azotea: { floor: ['#5a2f2a', '#4c2724', '#663630'], path: '#1f5a55', edge: '#b9a06a', glow: ['#ffb34766', '#ff5fb255'] },
    parking: { floor: ['#2a2d38', '#262934', '#30333f'], path: '#14161f', edge: '#d9c23a', glow: ['#ff3b5c4a', '#ffe03a3a'] },
  }
  for (const [id, look] of Object.entries(LOOK)) {
    const c = document.createElement('canvas'); c.width = 960; c.height = 1350; const g = c.getContext('2d'); g.scale(1.5, 1.5)
    const step = id === 'azotea' ? 40 : 80
    for (let y = 0; y < 900; y += step) for (let x = 0; x < 640; x += step) { g.fillStyle = look.floor[Math.floor(rnd(x + y * 7 + 3) * 3)]; g.fillRect(x, y, step, step); g.strokeStyle = '#0006'; g.lineWidth = 1.5; g.strokeRect(x, y, step, step) }
    if (id === 'parking') { g.strokeStyle = '#ffffff2e'; g.lineWidth = 4; for (let y = 60; y < 900; y += 90) { g.beginPath(); g.moveTo(0, y); g.lineTo(52, y); g.moveTo(588, y); g.lineTo(640, y); g.stroke() } }
    for (const [i, [x, y, r]] of [[80, 120, 340], [600, 520, 380], [120, 860, 320]].entries()) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, look.glow[i % 2]); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 640, 900) }
    g.lineJoin = 'round'
    for (const [w, tone] of [[66, '#0009'], [58, look.edge], [50, look.path]]) { g.lineWidth = w; g.strokeStyle = tone; for (const lane of MAPS[id].lanes) { g.beginPath(); lane.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke() } }
    g.setLineDash([14, 20]); g.lineWidth = 3; g.strokeStyle = id === 'parking' ? '#ffe03a88' : '#fff2d244'; for (const lane of MAPS[id].lanes) { g.beginPath(); lane.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke() } g.setLineDash([])
    const v = g.createRadialGradient(320, 450, 260, 320, 450, 640); v.addColorStop(0, '#0000'); v.addColorStop(1, '#000b'); g.fillStyle = v; g.fillRect(0, 0, 640, 900)
    out[id] = c.toDataURL('image/webp', .82)
  }
  return out
})
for (const [id, data] of Object.entries(files)) await writeFile(new URL(`floor-${id}.webp`, out), Buffer.from(data.split(',')[1], 'base64'))
await browser.close()
