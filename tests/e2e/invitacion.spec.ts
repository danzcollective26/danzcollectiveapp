import { expect, test } from '@playwright/test'
import { mockSupabase, supabaseHost } from './helpers/supabase'

test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('danz-yeppo-enabled-v1', 'false')) })

test('la general da la bienvenida y entra sin cuenta', async ({ page }) => {
  await mockSupabase(page); await page.goto('/invita')
  await expect(page.getByRole('heading', { name: 'Esta invitación es para ti.' })).toBeVisible()
  await page.getByRole('button', { name: 'Entrar en DANZ' }).click()
  await expect(page.getByRole('heading', { name: /^Vive/ })).toBeVisible(); await expect(page).toHaveURL(/:4173\/$/)
})

test('se escribe una invitación con nombre y quien la abre entra donde toca', async ({ page }) => {
  await mockSupabase(page)
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: async (d: ShareData) => { (window as unknown as { sent: ShareData }).sent = d } }) })
  await page.goto('/?seccion=tu'); await page.getByRole('button', { name: /^Invitar a DANZ/ }).click()
  const send = page.getByRole('button', { name: 'Enviar invitación' }); await expect(send).toBeDisabled()
  await page.getByLabel('Para quién').fill('Marta'); await page.getByLabel('De parte de').fill('Dani')
  await page.getByRole('button', { name: 'Los juegos' }).click(); await send.click()
  const url = await page.evaluate(() => (window as unknown as { sent: ShareData }).sent.url!)
  expect(url).toMatch(/\/invitacion#para=Marta&de=Dani&a=arcade$/)
  await page.goto('about:blank'); await page.goto(url)
  await expect(page.getByRole('heading', { name: 'Marta' })).toBeVisible(); await expect(page.getByText('Dani te invita a DANZ.')).toBeVisible()
  await page.getByRole('button', { name: 'Entrar y jugar' }).click()
  await expect(page.getByRole('heading', { name: 'Arcade', exact: true })).toBeVisible(); await expect(page).toHaveURL(/\/\?seccion=arcade$/)
})

test.describe('dentro de Instagram', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36 Instagram 400.0.0.0 Android' })
  test('no se ofrece Google, se ofrece salir al navegador y el correo sigue', async ({ page }) => {
    await mockSupabase(page); await page.route(`${supabaseHost}/auth/v1/settings`, route => route.fulfill({ json: { external: { google: true } } }))
    await page.goto('/?seccion=cuenta')
    await expect(page.getByRole('heading', { name: 'Estás dentro de Instagram' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Continuar con Google/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'COPIAR EL ENLACE' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'ENVIAR ENLACE', exact: true })).toBeEnabled()
  })
})
