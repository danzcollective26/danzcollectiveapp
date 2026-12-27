import { expect, test, type Page } from '@playwright/test'

const URL_NEW = '/?seccion=arcade&juego=idle-local', KEY = 'danz-idle-local-v1'
const where = async (page: Page) => (await page.locator('.lo-view').getAttribute('data-at'))!.split(',').map(Number)
/** Drags the thumb towards a place and slows down near it, so it arrives the same on a slow machine. */
async function walk(page: Page, x: number, z: number, enough = 0.3) {
  const box = (await page.locator('.lo-view').boundingBox())!, cx = box.x + box.width / 2, cy = box.y + box.height * 0.72
  await page.mouse.move(cx, cy); await page.mouse.down()
  for (const end = Date.now() + 40_000; Date.now() < end;) {
    const [mx, mz] = await where(page), dx = x - mx, dz = z - mz, far = Math.hypot(dx, dz); if (far <= enough) break
    const pull = 6 + 24 * Math.min(1, far / 2.5); await page.mouse.move(cx + dx / far * pull, cy + dz / far * pull); await page.waitForTimeout(60)
  }
  await page.mouse.up()
}
const goal = (page: Page) => page.locator('.ed-goal span')
/** Stands on a place until the goal moves on. A slow machine can slide past the circle, so it steps back in, as a person would. */
async function standUntil(page: Page, x: number, z: number, next: RegExp) {
  await expect(async () => {
    if (!next.test(await goal(page).innerText())) await walk(page, x, z)
    await expect(goal(page)).toHaveText(next, { timeout: 12_000 })
  }).toPass({ timeout: 90_000 })
}

test('the first client is received, served and paid by hand, and the money buys the first upgrade', async ({ page }) => {
  test.setTimeout(240_000); await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto(URL_NEW); await expect(page.locator('.lo-tags')).toBeAttached({ timeout: 60_000 })
  await expect(goal(page)).toHaveText('Ponte en el círculo de Recepción')
  // Sliding past the desk can already pick up boxes: that is a later goal, and also fine.
  await standUntil(page, -1.95, -0.5, /Coge cajas|Lleva las cajas/)
  await standUntil(page, 2.3, 0.2, /Lleva las cajas a Música/)
  await walk(page, 0, 0.2); await walk(page, 0, -5.6)
  await standUntil(page, -1.9, -5.6, /Pisa el dinero|Toca Música/)
  await standUntil(page, -2.95, -5.05, /Toca Música y sube el puesto al 2/)
  expect(errors).toEqual([])
})
test('stations and people are bought from the sign of the room, and the save is its own', async ({ page }) => {
  test.slow(); await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(([key, raw]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, raw) }, [KEY, JSON.stringify({ v: 1, loops: 5000, goal: 7, rooms: [{ level: 1 }, { level: 1 }, { level: 1 }, { level: 1 }] })])
  await page.goto(URL_NEW); await page.getByRole('button', { name: /^Recepción, nivel 1/ }).click({ timeout: 60_000 })
  const sheet = page.getByRole('region', { name: 'Recepción' }); await sheet.getByRole('button', { name: /^Contratar a Mono/ }).click(); await expect(sheet.getByRole('button', { name: /^Mejorar a Mono/ })).toBeVisible(); await sheet.getByRole('button', { name: /^Mejorar puesto/ }).click(); await expect(sheet.getByText('nivel 2')).toBeVisible(); await sheet.getByRole('button', { name: 'Cerrar' }).click()
  await page.getByRole('button', { name: /Mejorarte/ }).click(); await page.getByRole('button', { name: /^Mejorar piernas/ }).click(); await expect(page.getByText('1/5')).toBeVisible(); await page.getByRole('button', { name: 'Cerrar' }).click()
  // The thumb: pressing and dragging moves the player.
  const [x] = await where(page), box = (await page.locator('.lo-view').boundingBox())!, cx = box.x + box.width / 2, cy = box.y + box.height * 0.72; await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 60, cy, { steps: 3 }); await expect.poll(async () => (await where(page))[0], { timeout: 20_000 }).toBeGreaterThan(x + 0.8); await page.mouse.up()
  for (const name of ['Salir del juego', 'Poner música']) { const b = (await page.getByRole('button', { name }).boundingBox())!; expect(b.width).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44) }
  await page.getByRole('button', { name: 'Salir del juego' }).click(); await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  const saved = await page.evaluate(key => ({ mine: JSON.parse(localStorage.getItem(key)!) as { rooms: { level: number; staff: number }[]; me: { legs: number } }, others: Object.keys(localStorage).filter(k => /^danz-idle/.test(k) && k !== key) }), KEY)
  expect(saved.mine.rooms[0]).toMatchObject({ level: 2, staff: 1 }); expect(saved.mine.me.legs).toBe(1); expect(saved.others).toEqual([])
})
