import { expect, test } from '@playwright/test'

test('Balonia opens its own site in another tab and the library stays put', async ({ page, context }) => {
  await context.route('https://balonia.danzcollective.workers.dev/**', route => route.fulfill({ contentType: 'text/html', body: '<title>Balonia</title>' }))
  await page.goto('/?seccion=arcade')
  const card = page.locator('.arcade-choice-balonia')
  await expect(card).toContainText('BALONIA')
  await expect.poll(() => card.locator('img').evaluate((img: HTMLImageElement) => { img.loading = 'eager'; return img.naturalWidth })).toBeGreaterThan(0)
  const [site] = await Promise.all([context.waitForEvent('page'), card.click()])
  await expect(site).toHaveURL('https://balonia.danzcollective.workers.dev/')
  expect(await site.evaluate(() => window.opener)).toBeNull()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
})
