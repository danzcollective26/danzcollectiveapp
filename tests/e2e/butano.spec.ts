import { expect, test } from '@playwright/test'
import { pickMode, startMode } from './consoleMenus'
import type { Page } from '@playwright/test'

/** Hands the running game to the test, and the controls to the autopilot when it is asked for. */
async function wire(page: Page) {
  await page.route('**/butano/engine.ts*', async route => { const answer = await route.fetch(), code = await answer.text(); await route.fulfill({ response: answer, body: code.replace(/export function step\(g, input, dt = STEP\) \{/, m => `${m} globalThis.__g = g; if (globalThis.__bot) input = globalThis.__bot(g);`) }) })
}
const autopilot = (page: Page) => page.evaluate(async () => { const from = '/tests/butanoBot.ts', bot = await import(from); Object.assign(globalThis, { __bot: bot.createBot() }) })

test.beforeEach(async ({ page }) => { await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unsupported', 'NotSupportedError')) }) })

test('WiTzMi opens from /test, plays with the thumbs and pauses when hidden', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(String(e)))
  await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR A WiTzMi/ }).click()
  await expect(page).toHaveURL(/juego=witzmi/)
  await page.locator('.lobby-play').first().click()
  const game = page.locator('.butano-game'), pad = page.locator('.butano-pad')
  await expect(game).toHaveAttribute('data-phase', 'play', { timeout: 10_000 })
  const view = page.viewportSize()!
  for (const s of ['.butano-pad', '.butano-jump', '.butano-horns', '.butano-canvas']) { const b = (await page.locator(s).boundingBox())!; expect(b.width).toBeGreaterThanOrEqual(48); expect(b.x).toBeGreaterThanOrEqual(0); expect(b.x + b.width).toBeLessThanOrEqual(view.width); expect(b.y + b.height).toBeLessThanOrEqual(view.height) }
  const box = (await pad.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.85, box.y + box.height / 2); await page.mouse.down(); await expect(pad).toHaveAttribute('data-dir', 'right')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.12); await expect(pad).toHaveAttribute('data-dir', 'up'); await page.mouse.up(); await expect(pad).toHaveAttribute('data-dir', '')
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')) })
  await page.getByRole('button', { name: 'SEGUIR SUBIENDO' }).click()
  await expect(page.getByRole('dialog', { name: 'Pausa' })).toHaveCount(0)
  // The arrow asks first: it pauses, and from there it leaves.
  await page.getByRole('button', { name: 'Pausar para salir' }).click(); await expect(page.getByRole('dialog', { name: 'Pausa' })).toBeVisible()
  await page.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await expect(page.locator('.lobby-play').first()).toBeVisible()
  expect(errors).toEqual([])
})

test('the old address still opens it and it can start on the roof', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=butano')
  await pickMode(page, 'VOLVER A CASA')
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click(); await page.getByRole('button', { name: /LA AZOTEA/ }).click()
  await page.locator('.lobby-done').click(); await page.locator('.lobby-play').click()
  await expect(page.locator('.butano-game')).toHaveAttribute('data-stage', '2')
  await expect(page.locator('.butano-items')).toContainText('LLAVES 0/4')
})

test('it is in the library with the name and cover the owner chose', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  const card = page.locator('.arcade-choice').filter({ hasText: 'WiTzMi' })
  await expect(card).toContainText('¿Y LAS LLAVES?')
  await expect(card).not.toContainText('BUTANO')
  await expect(card.locator('img')).toHaveAttribute('src', /portada-y-las-llaves-v1\.webp$/)
  await card.click()
  await expect(page).toHaveURL(/juego=witzmi/)
  await expect(page.getByRole('heading', { name: '¿Y LAS LLAVES?' })).toBeVisible()
})

test('the career opens level by level, remembers it and offers the next one', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=witzmi')
  await expect(page.locator('.lobby-now')).toContainText('NIVELES')
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click()
  await expect(page.locator('[data-level="1"]')).toBeEnabled(); await expect(page.locator('[data-level="2"]')).toBeDisabled()
  await page.evaluate(() => localStorage.setItem('danz-butano-career-v1', JSON.stringify({ stars: [3, 2, 1, 1, 1, 1, 1], best: [900] })))
  await page.reload()
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click()
  await expect(page.locator('[data-level="8"]')).toHaveAttribute('aria-pressed', 'true'); await expect(page.locator('[data-level="9"]')).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Sudadera YEPPO' })).toBeEnabled()
  await page.locator('.lobby-done').click(); await page.locator('.lobby-play').click()
  await expect(page.locator('.butano-game')).toHaveAttribute('data-stage', '7')
  await expect(page.locator('.butano-items')).toContainText('CABLES 0/4')
})

test('damaged records never keep the menu from opening, and a run can start over from the pause', async ({ page }) => {
  await page.addInitScript(() => { if (!sessionStorage.getItem('once')) { sessionStorage.setItem('once', '1'); localStorage.setItem('danz-butano-mode-v1', '"casa"'); localStorage.setItem('danz-butano-records-v1', '{"best":null,"stars":null}') } })
  await page.goto('/?seccion=arcade&juego=witzmi')
  await expect(page.locator('.lobby-play').first()).toBeVisible()
  await page.locator('.lobby-play').first().click()
  await expect(page.locator('.butano-game')).toHaveAttribute('data-phase', 'play', { timeout: 10_000 })
  await page.getByRole('button', { name: 'Pausa', exact: true }).click(); await page.getByRole('button', { name: 'EMPEZAR DE NUEVO' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0); await expect(page.locator('.butano-game')).toHaveAttribute('data-phase', 'play', { timeout: 10_000 })
})

test('a challenge link goes straight into the level, waits for a tap and does not come back', async ({ page }) => {
  await page.goto('/?seccion=arcade&juego=witzmi&pique=1-5-0-7-1s0-abc-')
  const game = page.locator('.butano-game')
  await expect(game).toHaveAttribute('aria-label', /CAPA A CAPA/, { timeout: 15_000 })
  await expect(page.locator('.butano-card')).toContainText('TE PICAN'); await expect(page.locator('.butano-card')).toContainText('TOCA PARA EMPEZAR')
  await expect(page).not.toHaveURL(/pique/)
  await page.waitForTimeout(1500); await page.locator('.butano-canvas').click()
  await expect(game).toHaveAttribute('data-stage', '4'); await expect(game).toHaveAttribute('data-phase', 'play', { timeout: 10_000 })
  await page.getByRole('button', { name: 'Pausar para salir' }).click(); await page.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click(); await expect(page.locator('[data-level="2"]')).toBeDisabled()
})

test('the challenge of the day says its rule, and the second round opens after the twelfth level', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('danz-butano-career-v1', JSON.stringify({ stars: Array(12).fill(2) })))
  await page.goto('/?seccion=arcade&juego=witzmi')
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Sudadera BARRIO' })).toBeEnabled(); await expect(page.getByRole('button', { name: /Sudadera JAPÓN: consigue 27/ })).toBeDisabled()
  await page.getByRole('button', { name: 'OTRA RONDA' }).click(); await expect(page.locator('[data-level="1"]')).toBeEnabled(); await expect(page.locator('[data-level="2"]')).toBeDisabled()
  await page.locator('.lobby-done').click(); await startMode(page, 'EL DE HOY')
  await expect(page.locator('.butano-card')).toContainText('HOY:'); await page.waitForTimeout(400); await page.locator('.butano-canvas').click(); await expect(page.locator('.butano-game')).toHaveAttribute('data-phase', 'play', { timeout: 10_000 })
})

test('the first card goes away with a tap, and the last one is not skipped by hammering', async ({ page }) => {
  await wire(page)
  await page.goto('/?seccion=arcade&juego=witzmi'); await page.locator('.lobby-play').click()
  await expect(page.locator('.butano-card')).toContainText('TOCA PARA EMPEZAR'); await page.waitForTimeout(400)
  const at = Date.now(); await page.locator('.butano-canvas').click(); await expect(page.locator('.butano-game')).toHaveAttribute('data-phase', 'play', { timeout: 4000 }); expect(Date.now() - at).toBeLessThan(4000)
  await page.evaluate(() => { Object.assign((globalThis as unknown as { __g: object }).__g, { hearts: 1, sleep: 0.001 }) })
  const over = page.getByRole('dialog', { name: 'Nivel perdido' }); await over.waitFor()
  for (let i = 0; i < 8; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(80) }
  await expect(over).toBeVisible(); await expect(page.getByRole('button', { name: 'OTRA VEZ' })).toBeFocused()
  await page.getByRole('button', { name: 'NIVELES', exact: true }).click(); await expect(page.locator('[data-level="1"]')).toBeVisible()
})

test('leaving halfway shows the score, and the challenge of the day explains itself and waits the first time', async ({ page }) => {
  await wire(page)
  await page.goto('/?seccion=arcade&juego=witzmi'); await pickMode(page, 'EL DE HOY')
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click(); await expect(page.locator('.butano-today li')).toHaveCount(3); await page.locator('.lobby-done').click()
  await page.locator('.lobby-play').click(); await expect(page.locator('.butano-rule')).toContainText('HOY:'); await page.waitForTimeout(3000)
  await expect(page.locator('.butano-card')).toContainText('TOCA PARA EMPEZAR'); await page.locator('.butano-canvas').click()
  await expect(page.locator('.butano-game')).toHaveAttribute('data-phase', 'play', { timeout: 10_000 })
  await page.evaluate(() => { (globalThis as unknown as { __g: { score: number } }).__g.score = 4200 })
  await page.getByRole('button', { name: 'Pausar para salir' }).click(); await page.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await expect(page.locator('.butano-result')).toContainText('4200 PUNTOS')
})

test('a browser that refuses to store still lets you go on, and says so', async ({ page }) => {
  test.setTimeout(90_000); await wire(page)
  await page.addInitScript(() => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k: string, v: string) { if (k.startsWith('danz-butano')) throw new DOMException('full', 'QuotaExceededError'); set.call(this, k, v) } })
  await page.goto('/?seccion=arcade&juego=witzmi'); await page.locator('.lobby-play').click(); await page.locator('.butano-card').waitFor(); await autopilot(page)
  await expect(page.getByRole('dialog', { name: 'Nivel superado' })).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'A POR JUANFRAN' }).click(); await expect(page.locator('.butano-game')).toHaveAttribute('data-stage', '1')
  await page.getByRole('button', { name: 'Pausar para salir' }).click(); await page.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await expect(page.locator('.butano-result')).toContainText('NO DEJA GUARDAR')
  await page.getByRole('button', { name: 'Ajustes', exact: true }).click(); await expect(page.locator('[data-level="2"]')).toBeEnabled()
})
