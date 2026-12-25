import { expect, test } from '@playwright/test'

test('Kart artwork and engine remain reachable after the PWA is ready offline',async({page,context})=>{
  await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new DOMException('Unsupported','NotSupportedError'));localStorage.setItem('danzporter-preferences-v3',JSON.stringify({quality:'flat'}))})
  await page.goto('/?seccion=tu')
  await expect(page.getByText('ARCADANZ disponible sin conexión',{exact:true})).toBeVisible({timeout:20000})
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true)
  await context.setOffline(true)
  await page.goto('/test?seccion=arcade&juego=kart')
  await expect(page.locator('.kart-board')).toHaveAttribute('data-ready','true',{timeout:15000})
  await page.getByRole('button',{name:'SALIR A PISTA',exact:true}).click()
  await expect(page.locator('.kart-game')).toHaveAttribute('data-phase','playing',{timeout:8000})
})
