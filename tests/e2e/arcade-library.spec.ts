import { MAZE_STAGES } from '../../src/snake'
import { selectReel } from './consoleMenus'
import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('danz-groove-scratch-tutorial-v2', 'done')
    localStorage.setItem('danz-yeppo-welcome-v1', 'done')
    sessionStorage.setItem('danz-yeppo-visit-peek-v1', 'done')
    Element.prototype.requestFullscreen = () => Promise.reject(new DOMException('Unavailable', 'NotSupportedError'))
  })
})

test('library displays both complete approved covers without horizontal overflow', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  const covers = page.locator('.arcade-library .arcade-choice img[src$="approved-mobile.webp"]')
  await expect(covers).toHaveCount(2)
  await expect(covers.nth(0)).toHaveAttribute('src', '/arcade/jack-approved-mobile.webp')
  await expect(covers.nth(1)).toHaveAttribute('src', '/arcade/groove-ninja-approved-mobile.webp')
  for (const cover of await covers.all()) {
    // Phones load a smaller copy of the same cover: whole, with the 3:4 shape of the approved art.
    await expect.poll(() => cover.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0 && Math.abs(img.naturalWidth / img.naturalHeight - 0.75) < 0.01)).toBe(true)
    expect(await cover.evaluate((img: HTMLImageElement) => /\/arcade\/(thumbs\/|\w+[-\w]*approved-mobile)/.test(img.currentSrc))).toBe(true)
    await expect(cover).toHaveCSS('object-fit', 'contain')
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await expect(page.locator('.game-panel,.gn-panel')).toHaveCount(0)
})

test('Jack opens immersive, allows maze selection, plays and returns to the library', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'LA QUE HAS LIAO, JACK' }).click()
  await expect(page.locator('.game-panel')).toHaveClass(/is-immersive/)
  const launch = page.locator('.arcade-console-menu')
  await selectReel(page,'Modo de Snake','LABERINTO')
  await selectReel(page,'Recorrido del laberinto',MAZE_STAGES[11])
  await launch.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(launch).toHaveCount(0)
  await expect(page.locator('.game-heading')).toContainText('NIVEL 12')
  await expect(page.locator('.yeppo')).toHaveCount(0)
  await page.getByRole('button', { name: /^PAUSAR/ }).click(); await page.getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await page.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ', exact: true }).click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  await expect(page.locator('.game-panel')).toHaveCount(0)
  expect(await page.locator('body').evaluate(el => el.style.overflow)).not.toBe('hidden')
})

test('Groove opens immersive, starts Scratch and comes back to the library', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'GROOVE NINJA' }).click()
  await expect(page.locator('.gn-panel')).toHaveClass(/gn-immersive/)
  const launch = page.locator('.arcade-console-menu')
  await selectReel(page,'Modo de Groove Ninja','SCRATCH')
  await launch.getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  await expect(page.getByRole('application', { name: /^Scratch/ })).toBeVisible({ timeout: 20_000 })
  await page.keyboard.press('Escape')
  await page.getByRole('dialog', { name: 'Pausa', exact: true }).getByRole('button', { name: 'SALIR AL MENÚ', exact: true }).click()
  await launch.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ', exact: true }).click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  expect(await page.locator('body').evaluate(el => el.style.overflow)).not.toBe('hidden')
})

test('browser history restores the library and selected game', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'GROOVE NINJA' }).click()
  await expect(page).toHaveURL(/juego=groove-ninja/)
  await page.goBack()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
  await page.goForward()
  await expect(page.locator('.gn-panel')).toHaveClass(/gn-immersive/)
  await page.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ', exact: true }).click()
  await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
})

test('Yeppo hand reaches a real card, reacts in sync and cancels when the page scrolls', async ({ page }) => {
  await page.goto('/')
  // On phones Yeppo waits at the end of the page, so open the chat before choosing the card.
  await page.getByRole('button', { name: 'Hablar con Yeppo', exact: true }).click()
  // The approved editorial hero occupies the initial viewport. Move an actual
  // feature into view before asking Yeppo to touch it: offscreen cards must not
  // be targeted, and the test must not depend on the height of the hero.
  await page.locator('.danz-home-priority .feature').first().evaluate(el => el.scrollIntoView({ block: 'center' }))
  await expect.poll(() => page.locator('.danz-home-priority .feature').first().evaluate(el => {
    const r = el.getBoundingClientRect()
    return r.width > 70 && r.right > 200 && Math.min(r.bottom, innerHeight - 76) - Math.max(r.top, 125) > 48
  })).toBe(true)
  await page.getByRole('button', { name: /VER A YEPPO PASEARSE/ }).click()
  const stage = page.locator('.yeppo-visiting-card')
  await expect(stage).toBeAttached()
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('.yeppo-roam-stage,.yeppo-playful-tap,.yeppo-roam-stage *')) {
      for (const animation of el.getAnimations()) {
        animation.pause()
        animation.currentTime = 4100
      }
    }
  })
  const contact = await page.evaluate(() => {
    const hand = document.querySelector('.yeppo-contact-point')!.getBoundingClientRect()
    const card = document.querySelector('.yeppo-playful-tap')!.getBoundingClientRect()
    const arm = document.querySelector('.yeppo-contact-arm')!
    return { x: hand.x + hand.width / 2, y: hand.y + hand.height / 2, left: card.left, right: card.right, top: card.top, bottom: card.bottom, opacity: getComputedStyle(arm).opacity }
  })
  expect(contact.x).toBeGreaterThan(contact.left)
  expect(contact.x).toBeLessThan(contact.right)
  expect(contact.y).toBeGreaterThan(contact.top)
  expect(contact.y).toBeLessThan(contact.bottom)
  expect(Math.abs(contact.x - (contact.right - 18))).toBeLessThan(2)
  expect(contact.opacity).toBe('1')
  await expect(page).toHaveURL(/\/$/)
  await page.evaluate(() => window.scrollBy(0, 80))
  await expect(page.getByTestId('yeppo-walkabout')).toHaveCount(0)
  await expect(page.locator('.yeppo-playful-tap')).toHaveCount(0)
})

test('reduced motion keeps Yeppo stationary without highlighting cards', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Hablar con Yeppo', exact: true }).click()
  await page.getByRole('button', { name: /VER A YEPPO PASEARSE/ }).click()
  await expect(page.locator('.yeppo-roam-stage')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.yeppo-playful-tap')).toHaveCount(0)
})

test('Snake keeps a live swipe when a different pointer is cancelled', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  await page.locator('.arcade-choice').filter({ hasText: 'LA QUE HAS LIAO, JACK' }).click()
  await selectReel(page,'Modo de Snake','CLÁSICO')
  await page.locator('.arcade-console-menu').getByRole('button', { name: 'JUGAR AHORA', exact: true }).click()
  const board=page.locator('.game-board')
  await expect(board.locator('.head')).toHaveAttribute('data-direction','right')
  const rect=(await board.boundingBox())!
  const x=rect.x+rect.width/2, y=rect.y+rect.height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  try {
    // A second thumb is cancelled by the browser; the first still steers.
    await board.evaluate(el => el.dispatchEvent(new PointerEvent('pointercancel', {
      bubbles:true, pointerId:999, pointerType:'touch', isPrimary:false
    })))
    await page.mouse.move(x,y+Math.min(rect.height/4,90),{steps:2})
    await expect(board.locator('.head')).toHaveAttribute('data-direction','down')
  } finally {
    await page.mouse.up()
  }
})

test('«Retos de hoy» shows what is done and opens each game on its daily challenge', async ({ page }) => {
  await page.goto('/?seccion=arcade')
  const block = page.locator('.arcade-daily')
  await expect(block.getByRole('heading', { name: 'Retos de hoy' })).toBeVisible()
  await expect(block.locator('.arcade-daily-game')).toHaveCount(10)
  await expect(block).toContainText('0 de 10 hechos')
  await page.evaluate(() => { const d = new Date(); localStorage.setItem('danz-jack-daily-v1', JSON.stringify({ day: d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), best: 120 })) })
  await page.reload()
  await expect(block).toContainText('1 de 10 hechos')
  await expect(block.locator('.arcade-daily-game').first()).toContainText('120 puntos')
  const lobby = page.locator('.lobby-now b')
  for (const [name, mode] of [['Jack', 'EL DE HOY'], ['SEIS', 'EL DE HOY'], ['Y las llaves', 'EL DE HOY'], ['TEKNO K\\.O\\.', 'EL DE HOY'], ['DANZPORTER', 'CONTRARRELOJ'], ['Operación Bafle', 'ORDEN DEL DÍA']] as const) {
    await block.getByRole('button', { name: new RegExp(`^${name}`) }).click()
    await expect(lobby).toContainText(mode)
    await page.goto('/?seccion=arcade')
  }
  await block.getByRole('button', { name: /^Collecta/ }).click()
  await expect(page.getByRole('button', { name: /RETO DE HOY/ })).toBeVisible()
  await page.goto('/?seccion=arcade')
  await block.getByRole('button', { name: /^Merendola/ }).click()
  await expect(page.frameLocator('.merendola-game iframe').getByText('EL DE HOY').first()).toBeVisible({ timeout: 30_000 })
  // Leaving forgets the challenge: next time the game opens as usual.
  await page.goto('/?seccion=arcade&juego=seis&reto=hoy')
  await expect(lobby).toContainText('EL DE HOY')
  await page.getByRole('button', { name: 'Volver a la biblioteca ARCADANZ', exact: true }).click()
  await expect(page).not.toHaveURL(/reto=/)
})
