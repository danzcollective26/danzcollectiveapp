import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page) => {
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await page.getByRole('button', { name: /HACER LA MALETA/ }).click()
  await expect(page.locator('.maleta-canvas')).toBeVisible({ timeout: 20_000 })
}

test('LA MALETA is offered in the test lab and stays out of the library', async ({ page }) => {
  await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR LA MALETA/ }).click()
  await expect(page.getByRole('button', { name: /HACER LA MALETA/ })).toBeVisible({ timeout: 20_000 })
  await page.goto('/?seccion=arcade')
  await expect(page.locator('.arcade-library, .arcade-chooser').first()).toBeVisible()
  await expect(page.getByText('LA MALETA', { exact: true })).toHaveCount(0)
})

test('one finger drops pieces, two alike join, and the case pauses and leaves', async ({ page }) => {
  test.slow()
  await open(page)
  const game = page.locator('.maleta'), box = (await page.locator('.maleta-stage').boundingBox())!
  await expect.poll(async () => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * .45); await page.mouse.down(); await page.mouse.up()
    return Number(await game.getAttribute('data-score'))
  }, { timeout: 60_000, intervals: [900] }).toBeGreaterThan(0)
  await page.keyboard.press('p')
  const pause = page.getByRole('dialog', { name: 'Pausa' })
  await expect(pause).toBeVisible()
  await pause.getByRole('button', { name: 'SEGUIR' }).click()
  await expect(pause).toHaveCount(0)
  await page.getByRole('button', { name: 'Pausa' }).click()
  await pause.getByRole('button', { name: 'SALIR' }).click()
  await expect(page.getByRole('button', { name: /HACER LA MALETA/ })).toBeVisible()
})

for (const [name, width, height] of [['portrait', 390, 844], ['small phone', 320, 568], ['landscape', 844, 390], ['desktop', 1280, 900]] as const) test(`the panels fit without covering each other: ${name}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page)
  const rects = await page.evaluate(() => ['.maleta-icon', '.maleta-score', '.maleta-next', '.maleta-foot ol', '.maleta-shake'].map(q => { const r = document.querySelector(q)!.getBoundingClientRect(); return { q, l: r.left, t: r.top, r: r.right, b: r.bottom } }))
  if (width > height * 1.15) for (const r of rects) expect(r.r < width * .32 || r.l > width * .68, `${r.q} leaves the case free`).toBe(true)
  for (const a of rects) {
    expect(a.l, a.q).toBeGreaterThanOrEqual(0); expect(a.t, a.q).toBeGreaterThanOrEqual(0); expect(a.r, a.q).toBeLessThanOrEqual(width); expect(a.b, a.q).toBeLessThanOrEqual(height)
    for (const b of rects) if (a !== b) expect(a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1, `${a.q} / ${b.q}`).toBe(false)
  }
})
