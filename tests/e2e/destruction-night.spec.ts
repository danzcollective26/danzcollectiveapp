import { expect, test, type Page } from '@playwright/test'
import { selectReel } from './consoleMenus'

type Probe = { game: { phase: string; lives: number; room: number; wave: number; queue: unknown[]; drop: number; targets: { kind: string; d: number; x: number; y: number }[]; owned: string[] }; view: { project: (x: number, y: number) => { x: number; y: number } } }
const probe = <T,>(page: Page, run: (n: Probe) => T) => page.evaluate(`(${run.toString()})(window.__noche)`) as Promise<T>

// Full-screen 3D drawn by the CPU on CI: same allowance as the other heavy games.
test.describe.configure({ timeout: 60_000 })

async function open(page: Page, room = 0) {
  if (room) await page.addInitScript(r => localStorage.setItem('danz-destruccion-noche-v1', JSON.stringify({ room: r, learned: true })), room)
  await page.goto('/?seccion=arcade&juego=groove-ninja')
  await selectReel(page, 'Modo de Groove Ninja', 'DESTRUCCIÓN')
  await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Menú de DESTRUCCIÓN', exact: true })).toBeVisible()
  if (room) { await page.getByRole('button', { name: 'Ajustes', exact: true }).click(); await page.getByRole('group', { name: 'Sala de inicio' }).getByRole('button').nth(room).click(); await page.locator('.lobby-done').click(); await page.getByRole('button', { name: `JUGAR DESDE LA SALA ${room + 1}` }).click() }
  else await page.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.locator('.noche[data-phase=play]')).toBeVisible({ timeout: 20_000 })
}

test('LA NOCHE fills the screen, breaks what you touch and pauses without losing the game', async ({ page }) => {
  await open(page)
  const box = await page.locator('.noche-canvas').boundingBox(), size = page.viewportSize()!
  expect([Math.round(box!.width), Math.round(box!.height)]).toEqual([size.width, size.height])
  await expect.poll(async () => {
    const at = await probe(page, n => { const t = n.game.targets.filter(t => t.kind !== 'acople' && t.d < 22)[0]; return t ? n.view.project(t.x, t.y) : null })
    if (at) { await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.waitForTimeout(120); await page.mouse.up() }
    return Number(await page.locator('.noche').getAttribute('data-score'))
  }, { timeout: 25_000 }).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Pausa' })).toBeVisible()
  const score = await page.locator('.noche').getAttribute('data-score'); await page.waitForTimeout(400)
  await expect(page.locator('.noche')).toHaveAttribute('data-score', score!)
  await page.getByRole('button', { name: 'SEGUIR', exact: true }).click(); await expect(page.getByRole('dialog', { name: 'Pausa' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Pausar', exact: true }).click(); await page.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Menú de DESTRUCCIÓN', exact: true })).toBeVisible()
  await expect(page.locator('.noche-canvas')).toHaveCount(0)
})
test('leaving halfway keeps the record', async ({ page }) => {
  await open(page)
  await page.evaluate(() => { (window as unknown as { __noche: { game: { score: number } } }).__noche.game.score = 4321 })
  await page.getByRole('button', { name: 'Pausar', exact: true }).click(); await page.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Menú de DESTRUCCIÓN', exact: true })).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('danz-destruccion-noche-v1')!).best)).toBeGreaterThanOrEqual(4321)
})
test('starting at a later room brings its weapons, and the dock and the DROP answer to touch', async ({ page }) => {
  await open(page, 4)
  const dock = page.getByRole('group', { name: 'Armas' })
  await expect(dock.getByRole('button', { name: 'Cañón de graves', exact: true })).toBeEnabled(); await expect(dock.getByRole('button', { name: 'Guante de Yeppo' })).toHaveCount(0)
  await dock.getByRole('button', { name: 'Rayo continuo', exact: true }).click(); await expect(page.locator('.noche')).toHaveAttribute('data-weapon', 'laser')
  await page.evaluate(() => { (window as unknown as { __noche: Probe }).__noche.game.drop = 100 })
  await page.getByRole('button', { name: 'Soltar el DROP' }).dispatchEvent('pointerdown'); await expect(page.locator('.noche')).toHaveAttribute('data-hot', 'true')
  // Read in one go: each question to the page waits for a 3D frame, and CI draws them without a GPU.
  const sizes = await dock.getByRole('button').evaluateAll(all => all.map(b => { const r = b.getBoundingClientRect(); return [r.width, r.height] }))
  expect(sizes).toHaveLength(5); for (const [width, height] of sizes) { expect(width).toBeGreaterThanOrEqual(44); expect(height).toBeGreaterThanOrEqual(44) }
})
test('losing every life shows the result and offers the same room again', async ({ page }) => {
  await open(page, 1)
  await page.evaluate(() => { const g = (window as unknown as { __noche: Probe }).__noche.game; g.lives = 1; g.drop = 0 })
  const end = page.getByRole('dialog', { name: 'Fin de la noche' }); await expect(end).toBeVisible({ timeout: 30_000 })
  await end.getByRole('button', { name: 'REINTENTAR LA SALA 2' }).click(); await expect(page.locator('.noche')).toHaveAttribute('data-lives', '4'); await expect(end).toHaveCount(0)
})
