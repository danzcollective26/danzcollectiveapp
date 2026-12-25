import { expect, test, type Page } from '@playwright/test'
import { mockSupabase, supabaseHost } from './helpers/supabase'
import { expectSectionActive, navigateSection } from './sectionNavigation'

const future = new Date(Date.now() + 9 * 86_400_000)
const night = { slug: 'noche-de-prueba', title: 'Noche de prueba', starts_at: future.toISOString(), ends_at: new Date(future.getTime() + 6 * 3600_000).toISOString(), venue: 'Sala Ejemplo', city: 'Madrid', address: 'Calle Falsa 1', poster_url: null, ticket_url: 'https://tickets.example.com/danz', lineup: [{ name: 'Chicharro (ES)', time: '01:30' }, 'TonyDawgs', 'Wizme'], status: 'published' }

async function withNights(page: Page, rows: unknown[] | 'missing') {
  await mockSupabase(page)
  await page.route(`${supabaseHost}/rest/v1/danz_nights**`, route => rows === 'missing'
    ? route.fulfill({ status: 404, json: { code: 'PGRST205', message: 'Could not find the table' } })
    : route.fulfill({ json: rows }))
}

test('Inicio shows the next night and opens its page in Noches', async ({ page }) => {
  await withNights(page, [night])
  await page.goto('/')
  const card = page.getByRole('button', { name: /LA PRÓXIMA NOCHE/i })
  await expect(card).toContainText('Noche de prueba')
  await card.click()
  await expect(page).toHaveURL(/seccion=danzers.*noche=noche-de-prueba|noche=noche-de-prueba.*seccion=danzers/)
  const detail = page.getByRole('article', { name: 'Noche Noche de prueba' })
  await expect(detail).toBeVisible()
  await expect(detail.getByRole('link', { name: 'Comprar entradas' })).toHaveAttribute('href', 'https://tickets.example.com/danz')
  await detail.getByRole('button', { name: 'Me apunto' }).click()
  await expect(detail.getByRole('button', { name: 'Voy ✓' })).toHaveAttribute('aria-pressed', 'true')
  await detail.getByRole('button', { name: 'Volver a Noches' }).click()
  await expect(page.getByRole('region', { name: 'Agenda de noches' }).getByRole('button', { name: /Noche de prueba/ })).toBeVisible()
})

test('a gig from DANZ Studio without a time reads as pending, never as midday', async ({ page }) => {
  const day = new Date(future); day.setHours(12, 0, 0, 0)
  await withNights(page, [{ ...night, slug: 'bolo-de-prueba', title: 'Bolo de prueba', starts_at: day.toISOString(), ends_at: null, city: null, address: null, ticket_url: null, lineup: [], time_tbc: true }])
  await page.goto('/')
  const card = page.getByRole('button', { name: /LA PRÓXIMA NOCHE/i })
  await expect(card).toContainText('Hora por confirmar')
  await navigateSection(page, 'NOCHES')
  const item = page.getByRole('region', { name: 'Agenda de noches' }).getByRole('button', { name: /Bolo de prueba/ })
  await expect(item).toContainText('Sala Ejemplo · Hora por confirmar')
  await item.click()
  const detail = page.getByRole('article', { name: 'Noche Bolo de prueba' })
  await expect(detail).toContainText('Hora por confirmar')
  await expect(detail).not.toContainText('12:00')
  await expect(detail.getByRole('link', { name: 'Comprar entradas' })).toHaveCount(0)
})

test('Noches without the table yet shows a calm empty state and keeps the passport', async ({ page }) => {
  await withNights(page, 'missing')
  await page.goto('/')
  await expect(page.getByRole('button', { name: /LA PRÓXIMA NOCHE/i })).toHaveCount(0)
  await navigateSection(page, 'NOCHES')
  await expectSectionActive(page, 'NOCHES')
  await expect(page.getByText('Pronto anunciamos la próxima noche.')).toBeVisible()
  await page.getByRole('tab', { name: 'Pasadas' }).click()
  await expect(page.getByText('Aquí quedarán las noches pasadas.')).toBeVisible()
})

test('five destinations: personal sections open from Tú and keep Tú active', async ({ page }) => {
  await withNights(page, [])
  await page.goto('/')
  for (const label of ['INICIO', 'NOCHES', 'MÚSICA', 'ARCADE', 'TÚ']) {
    const mobile = page.getByRole('navigation', { name: 'Navegación principal móvil' })
    const bar = await mobile.isVisible() ? mobile : page.getByRole('navigation', { name: 'Navegación principal' })
    await expect(bar.getByRole('button', { name: label, exact: true })).toBeVisible()
  }
  await navigateSection(page, 'DANZPOINTS')
  await expectSectionActive(page, 'DANZPOINTS')
  await expect(page).toHaveURL(/seccion=danzpoints/)
  // Old links keep working.
  await page.goto('/?seccion=noches')
  await expectSectionActive(page, 'NOCHES')
})
