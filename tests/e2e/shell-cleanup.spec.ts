import { expect, test } from '@playwright/test'
import { mockSupabase } from './helpers/supabase'

test.beforeEach(async ({ page }) => {
  await mockSupabase(page)
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done') })
})

test('a screen that fails shows a way back and the rest of the app keeps working', async ({ page }) => {
  await page.route('**/src/shop/DanzShop.tsx*', route => route.abort())
  await page.goto('/?seccion=danzflor')
  const notice = page.getByRole('alert').filter({ hasText: 'Se ha ido la luz.' })
  await expect(notice).toBeVisible()
  await expect(notice.getByRole('button', { name: 'VOLVER A CARGAR' })).toBeVisible()
  await notice.getByRole('button', { name: 'VOLVER AL INICIO' }).click()
  await expect(notice).toHaveCount(0)
  await expect(page.getByRole('heading', { name: /VIVE/i })).toBeVisible()
})

test('the library features one game, lists the rest and shows no internal text', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  const library = page.getByLabel('Biblioteca ARCADANZ')
  const entries = library.locator('.arcade-choice')
  await expect(entries).toHaveCount(10)
  await expect(library.locator('.arcade-featured')).toHaveCount(1)
  await expect(library.locator('.arcade-library-heading')).toContainText('10 juegos')
  await expect(library).not.toContainText('src/')
  await expect(library).not.toContainText('repositorio')
  for (const entry of await entries.all()) {
    const cover = entry.locator('img').first()
    await cover.scrollIntoViewIfNeeded()
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  }
})

test('installation lives in Tú and phones keep a single floating button', async ({ page, isMobile }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'INSTALAR DANZ' })).toHaveCount(0)
  const radio = page.getByRole('complementary', { name: 'Hilo musical DANZ' })
  await expect(radio).toBeVisible()
  if (isMobile) {
    const tab = await radio.getByRole('button', { name: 'Abrir hilo musical' }).boundingBox()
    expect(tab!.y + tab!.height).toBeLessThan(90)
    expect(tab!.width).toBeGreaterThanOrEqual(44)
  }
  await page.goto('/?seccion=tu')
  await expect(page.getByRole('button', { name: 'INSTALAR DANZ' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('home leads with the portrait and the next night, and Yeppo does not cover it on phones', async ({ page, isMobile }) => {
  await page.goto('/')
  const hero = page.locator('.home-hero-photo')
  await expect.poll(() => hero.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: 'Ver noches', exact: true })).toBeInViewport()
  await expect(page.locator('.home-artists button')).toHaveCount(4)
  if (isMobile) {
    expect((await hero.boundingBox())!.y).toBe(0)
    await expect(page.getByRole('button', { name: 'Hablar con Yeppo', exact: true })).not.toBeInViewport()
  }
  for (const [name, section] of [['Fotos', 'fotos'], ['Pasaporte', 'pasaporte'], ['DANZFLOR', 'danzflor'], ['Arcade Juega', 'arcade'], ['Ver artistas', 'musica']]) {
    await page.goto('/')
    await page.getByRole('main').getByRole('button', { name: new RegExp(name) }).first().click()
    await expect(page).toHaveURL(new RegExp(`seccion=${section}`))
  }
})
