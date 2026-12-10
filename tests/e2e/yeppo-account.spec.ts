import { expect, test } from '@playwright/test'
import { mockSupabase } from './helpers/supabase'
import { navigateSection } from './sectionNavigation'

// Rescued from #78 and adapted to the five-destination navigation (TÚ → MI CUENTA).
test('opening Cuenta from Inicio leaves the login form free of any Yeppo welcome', async ({ page }) => {
  await mockSupabase(page)
  await page.addInitScript(() => {
    localStorage.setItem('danz-yeppo-enabled-v1', 'true')
    localStorage.removeItem('danz-yeppo-welcome-v1')
  })
  await page.goto('/')
  await navigateSection(page, 'CUENTA')
  await expect(page.getByRole('heading', { name: 'TU CUENTA.' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Yeppo te presenta DANZ' })).toHaveCount(0)
  await expect(page.locator('.yeppo')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'ENVIAR ENLACE', exact: true })).toBeEnabled()
})
