import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page) => {
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  await page.getByRole('button', { name: 'VAMOS' }).click({ timeout: 20_000 })
  await expect(page.locator('.maleta-canvas')).toBeVisible({ timeout: 20_000 })
}

test('LA MALETA is offered in the test lab', async ({ page }) => {
  await page.goto('/test')
  await page.getByRole('button', { name: /PROBAR LA MALETA/ }).click()
  await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible({ timeout: 20_000 })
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
  await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible()
})

for (const [name, width, height] of [['portrait', 390, 844], ['small phone', 320, 568], ['landscape', 844, 390], ['desktop', 1280, 900]] as const) test(`the panels fit without covering each other: ${name}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await open(page)
  const rects = await page.evaluate(() => ['.maleta-icon', '.maleta-score', '.maleta-goals', '.maleta-next', '.maleta-foot ol', '.maleta-shake'].map(q => { const r = document.querySelector(q)!.getBoundingClientRect(); return { q, l: r.left, t: r.top, r: r.right, b: r.bottom } }))
  if (width > height * 1.15) for (const r of rects) expect(r.r < width * .32 || r.l > width * .68, `${r.q} leaves the case free`).toBe(true)
  for (const a of rects) {
    expect(a.l, a.q).toBeGreaterThanOrEqual(0); expect(a.t, a.q).toBeGreaterThanOrEqual(0); expect(a.r, a.q).toBeLessThanOrEqual(width); expect(a.b, a.q).toBeLessThanOrEqual(height)
    for (const b of rects) if (a !== b) expect(a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1, `${a.q} / ${b.q}`).toBe(false)
  }
})

test('LA GIRA opens its gigs in order, explains the news and MALETA LIBRE stays as it was', async ({ page }) => {
  // Two 3D loads, each allowed 20 s below, do not fit in the default 30 s on a slow machine.
  test.setTimeout(60_000)
  await page.addInitScript(() => localStorage.setItem('danz-maleta-gira-v1', '[3,2,3,1,3,2]'))
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  const map = page.getByRole('dialog', { name: 'LA GIRA' })
  await expect(map.getByLabel('14 de 45 estrellas')).toBeVisible()
  await expect(map.getByRole('button', { name: 'Bolo 8, cerrado' })).toBeDisabled()
  await map.getByRole('button', { name: /Bolo 7: EL CHIRINGUITO/ }).click()
  const card = page.getByRole('dialog', { name: 'Bolo 7: EL CHIRINGUITO' })
  await expect(card.getByText('ECHA 2 TRASTOS')).toBeVisible({ timeout: 20_000 }); await expect(card.getByText(/sale volando/)).toBeVisible()
  await card.getByRole('button', { name: 'VAMOS' }).click(); await expect(card).toHaveCount(0)
  await expect(page.locator('.maleta-goals li')).toHaveCount(2)
  await page.keyboard.press('p'); await page.getByRole('dialog', { name: 'Pausa' }).getByRole('button', { name: 'VER LA GIRA' }).click()
  await expect(map).toBeVisible(); await map.getByRole('button', { name: 'Volver' }).click()
  await page.locator('.lobby-modes [data-mode="libre"]').click(); await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  await expect(page.locator('.maleta-canvas')).toBeVisible({ timeout: 20_000 }); await expect(page.locator('.maleta-goals')).toHaveCount(0)
})

test('the library shows LA MALETA with its cover and leaving goes back there', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  const card = page.locator('.arcade-choice-maleta')
  await expect.poll(() => card.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  await card.click()
  await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible(); await expect(page).toHaveURL(/juego=la-maleta/)
  await page.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ' }).click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
})

test('the phone Back button goes one step at a time: pause, menu, library', async ({ page }) => {
  await page.goto('/?seccion=arcade'); await page.locator('.arcade-choice-maleta').click()
  await page.locator('.lobby-modes [data-mode="libre"]').click(); await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  await expect(page.locator('.maleta-canvas')).toBeVisible({ timeout: 20_000 })
  await page.goBack(); await expect(page.getByRole('dialog', { name: 'Pausa' })).toBeVisible()
  // The game re-arms Back in the next task; a busy renderer can delay it past the dialog.
  await expect.poll(() => page.evaluate(() => Boolean(window.history.state?.danzStep))).toBe(true)
  await page.goBack(); await expect(page.getByRole('button', { name: /JUGAR AHORA/ })).toBeVisible()
  await page.goBack(); await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
})

test('the big gigs give a case that can be worn in every mode', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('danz-maleta-gira-v1')) localStorage.setItem('danz-maleta-gira-v1', '[3,2,3,1,3,2,1,1,1]') })
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  const map = page.getByRole('dialog', { name: 'LA GIRA' }), cases = map.getByRole('group', { name: 'Tu maleta' })
  await expect(cases.getByRole('button', { name: 'LA DE ORO: se gana en el bolo 15' })).toBeDisabled()
  await cases.getByRole('button', { name: 'LA ÁCIDA' }).click()
  await expect(cases.getByRole('button', { name: 'LA ÁCIDA' })).toHaveAttribute('aria-pressed', 'true')
  await map.getByRole('button', { name: /Bolo 10: EL AFTER/ }).click()
  await expect(page.getByRole('dialog', { name: 'Bolo 10: EL AFTER' }).getByText('LA DEL AFTER')).toBeVisible({ timeout: 20_000 })
  await page.reload(); await page.getByRole('button', { name: 'Ajustes' }).click()
  await expect(page.getByRole('group', { name: 'Tu maleta' }).getByRole('button', { name: 'LA ÁCIDA' })).toHaveAttribute('aria-pressed', 'true')
})

test('DESAFÍOS offers its six cases from the start and keeps its stars apart from LA GIRA', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('danz-maleta-desafios-v1', '[2,0,0,0,0,0]'))
  await page.goto('/?seccion=arcade&juego=la-maleta')
  await page.locator('.lobby-modes [data-mode="retos"]').click(); await page.getByRole('button', { name: /JUGAR AHORA/ }).click()
  const map = page.getByRole('dialog', { name: 'DESAFÍOS' }); await expect(map).toContainText('2/18')
  await expect(map.locator('li button:enabled')).toHaveCount(6)
  await map.getByRole('button', { name: /Desafío 5: EL TOCADISCOS/ }).click()
  const intro = page.getByRole('dialog', { name: 'Desafío 5: EL TOCADISCOS' }); await expect(intro).toContainText('BRAZO'); await intro.getByRole('button', { name: 'VAMOS' }).click()
  await expect(page.getByRole('list', { name: 'Encargo' }).getByRole('listitem')).toHaveCount(2)
  await page.keyboard.press('Space'); await expect(page.locator('.maleta-score')).toContainText('24')
  await page.keyboard.press('p'); await page.getByRole('dialog', { name: 'Pausa' }).getByRole('button', { name: 'VER LOS DESAFÍOS' }).click(); await expect(map).toBeVisible()
  await map.getByRole('button', { name: 'Volver' }).click(); await page.locator('.lobby-modes [data-mode="gira"]').click(); await expect(page.getByText(/Bolo 1 de 15/)).toBeVisible()
})
