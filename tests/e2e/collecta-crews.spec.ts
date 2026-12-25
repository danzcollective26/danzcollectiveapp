import { menuTab, selectReel } from './consoleMenus'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('danz-yeppo-welcome-v1', 'done'); sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done') })
})

test('Reto diario shows the crews board with consent before anything is shared', async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message))
  await page.goto('/test?seccion=arcade&juego=collecta')
  await menuTab(page, 'JUGAR'); await selectReel(page, 'Modo de DANZ Collecta', 'RETO DIARIO')
  await menuTab(page, 'HOY')
  const crews = page.getByRole('region', { name: 'Clasificación entre amigos' })
  await expect(crews).toBeVisible()
  const create = crews.getByRole('button', { name: 'CREAR CREW', exact: true })
  await crews.getByLabel('Tu alias en la crew').fill('Dani')
  await expect(create).toBeDisabled()
  await crews.getByRole('checkbox').check()
  await expect(create).toBeEnabled()
  await crews.screenshot({ path: info.outputPath('crews.png') })
  expect(errors).toEqual([])
})
