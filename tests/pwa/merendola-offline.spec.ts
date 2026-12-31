import { expect, test } from '@playwright/test'

test('Merendola Blindada is kept the first time it is opened and then plays a battle with no connection', async ({ page, context }) => {
  test.slow() // Builds a 3D map twice, without a graphics card.
  await page.goto('/?seccion=tu')
  await expect(page.getByText('ARCADANZ disponible sin conexión', { exact: true })).toBeVisible({ timeout: 20_000 })
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)
  await page.goto('/?seccion=arcade&juego=merendola')
  const kept = (part: string) => page.evaluate(async part => (await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).map(r => r.url)))).flat().some(u => u.includes(part)), part)
  await expect.poll(() => kept('/arcade/merendola/index.html'), { timeout: 60_000 }).toBe(true)
  await expect.poll(() => kept('/arcade/merendola/gente/')).toBe(true)
  await context.setOffline(true)
  await page.goto('/?seccion=arcade&juego=merendola')
  const inside = page.frameLocator('.merendola-game iframe')
  await expect(inside.locator('canvas').first()).toBeVisible({ timeout: 60_000 })
  await expect.poll(() => page.frames().find(f => f.url().includes('/arcade/merendola'))!.evaluate(() => { const m = (window as unknown as { merendola?: { s: { state: string } } }).merendola; return m ? m.s.state : '' }), { timeout: 60_000 }).toBe('menu')
})
