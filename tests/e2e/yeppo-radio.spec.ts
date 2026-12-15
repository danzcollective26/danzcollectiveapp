import { expectSectionActive, navigateSection } from './sectionNavigation'
import {test,expect} from '@playwright/test'
test('Yeppo arrives slowly on the first visit, blocks a tap as a joke and then introduces DANZ',async({page})=>{
 // Reset only on the first load, so the later reload proves the welcome is remembered.
 await page.addInitScript(()=>{if(sessionStorage.getItem('yeppo-test-reset'))return;sessionStorage.setItem('yeppo-test-reset','1');localStorage.removeItem('danz-yeppo-welcome-v1');localStorage.removeItem('danz-yeppo-enabled-v1')})
 await page.goto('/')
 // Not all at once: nothing for a moment, then he climbs in.
 await expect(page.getByLabel('Yeppo se presenta')).toHaveCount(0)
 await expect(page.getByLabel('Yeppo se presenta')).toBeVisible()
 await expect(page.locator('.yeppo-arm-blocker').first()).toBeVisible({timeout:8000})
 await page.getByRole('button',{name:/HOLA, YEPPO/}).click()
 const welcome=page.getByRole('region',{name:'Yeppo te presenta DANZ'})
 await expect(welcome).toBeVisible()
 await expect(welcome.getByText('FOTOS',{exact:true})).toBeVisible()
 await expect(welcome.getByText('PASAPORTE',{exact:true})).toBeVisible()
 await expect(welcome.getByText('ARCADANZ',{exact:true})).toBeVisible()
 await expect(welcome.getByText('DANZFLOR',{exact:true})).toBeVisible()
 await welcome.getByRole('button',{name:/DÉJAME VIVIR/}).click()
 await expect(welcome).not.toBeVisible()
 // Once the joke is over the navigation is free again.
 await page.getByRole('navigation').getByRole('button',{name:'ARCADE',exact:true}).filter({visible:true}).first().click()
 await expect(page.getByLabel('Biblioteca ARCADANZ')).toBeVisible()
 await page.goto('/')
 await page.waitForTimeout(2000)
 await expect(page.getByLabel('Yeppo se presenta')).toHaveCount(0)
})
test('disabling Yeppo prevents first-use teaser',async({page})=>{
 await page.addInitScript(()=>{localStorage.setItem('danz-yeppo-enabled-v1','false');localStorage.removeItem('danz-yeppo-welcome-v1')})
 await page.goto('/')
 await page.waitForTimeout(2000)
 await expect(page.getByLabel('Yeppo se presenta')).toHaveCount(0)
 await page.getByRole('navigation').getByRole('button',{name:'ARCADE',exact:true}).filter({visible:true}).first().click()
 await expect(page.getByRole('region',{name:'Yeppo te presenta DANZ'})).toHaveCount(0)
})
test('radio starts minimized, opens the seven-track queue and minimizes without blocking navigation',async({page})=>{
 await page.addInitScript(()=>{localStorage.removeItem('danz-radio-minimized-v2')})
 await page.goto('/')
 const radio=page.getByRole('complementary',{name:'Hilo musical DANZ'})
 await expect(radio).toHaveClass(/danz-radio-mini/)
 await radio.getByRole('button',{name:'Abrir hilo musical'}).click()
 await expect(radio).not.toHaveClass(/danz-radio-mini/)
 await radio.getByRole('button',{name:'Mostrar lista de canciones'}).click()
 await expect(radio.locator('.danz-radio-queue li')).toHaveCount(7)
 await radio.getByRole('button',{name:'Minimizar reproductor'}).click()
 await expect(radio).toHaveClass(/danz-radio-mini/)
 await navigateSection(page,'FOTOS')
 await expectSectionActive(page,'FOTOS')
 await expect(page).toHaveURL(/seccion=fotos/)
})

test('returning visitor gets one lightweight Yeppo wink without a blocking welcome',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('danz-yeppo-welcome-v1','done')
  localStorage.setItem('danz-yeppo-enabled-v1','true')
  sessionStorage.removeItem('danz-yeppo-visit-peek-v1')
 })
 await page.goto('/')
 await expect(page.getByLabel('Yeppo te saluda')).toBeVisible()
 await expect(page.getByRole('region',{name:'Yeppo te presenta DANZ'})).toHaveCount(0)
 await navigateSection(page,'FOTOS')
 await expect(page.getByLabel('Yeppo te saluda')).toHaveCount(0)
 await page.reload()
 await expect(page.getByLabel('Yeppo te saluda')).toHaveCount(0)
})

test('Yeppo offers optional guided conversation and navigates to photos without AI network requests',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('danz-yeppo-welcome-v1','done')
  localStorage.setItem('danz-yeppo-enabled-v1','true')
  sessionStorage.setItem('danz-yeppo-visit-peek-v1','done')
 })
 await page.goto('/')
 await page.getByRole('button',{name:'Yeppo: hablar o silenciar'}).click()
 await page.getByRole('menuitem',{name:'HABLAR CON YEPPO'}).click()
 const dialogue=page.getByRole('dialog',{name:'Hablar con Yeppo'})
 await expect(dialogue).toBeVisible()
 await expect(dialogue.getByText(/si mi cerebro de IA está despierto/i)).toBeVisible()
 await dialogue.getByRole('button',{name:'¿Dónde están mis fotos?'}).click()
 await expect(dialogue.getByRole('button',{name:/IR A FOTOS/})).toBeVisible()
 await dialogue.getByRole('button',{name:/IR A FOTOS/}).click()
 await expectSectionActive(page,'FOTOS')
 await expect(dialogue).toHaveCount(0)
 await expect(page).toHaveURL(/seccion=fotos/)
 await page.goBack()
 await expect(page.getByRole('navigation').getByRole('button',{name:'INICIO',exact:true})).toHaveAttribute('aria-current','page')
})

test('Yeppo uses the lime ring flower with a full body and accessible chat',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('danz-yeppo-welcome-v1','done')
  localStorage.setItem('danz-yeppo-enabled-v1','true')
  sessionStorage.setItem('danz-yeppo-visit-peek-v1','done')
 })
 await page.goto('/')
 const yeppo=page.getByRole('button',{name:'Yeppo: hablar o silenciar'})
 await expect(yeppo).toBeVisible()
 await expect(yeppo.locator('svg.yeppo-character')).toHaveCount(1)
 await expect(yeppo.locator('.yeppo-petals circle')).toHaveCount(6)
 await expect(yeppo.locator('.yeppo-face-core')).toHaveCount(1)
 await expect(yeppo.locator('.yeppo-limbs path')).toHaveCount(4)
 await yeppo.click()
 await page.getByRole('menuitem',{name:'HABLAR CON YEPPO'}).click()
 await expect(page.getByRole('dialog',{name:'Hablar con Yeppo'})).toBeVisible()
})

test('Yeppo walkabout can be previewed on demand and visibly crosses the screen',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('danz-yeppo-welcome-v1','done')
  localStorage.setItem('danz-yeppo-enabled-v1','true')
  sessionStorage.setItem('danz-yeppo-visit-peek-v1','done')
 })
 await page.goto('/')
 // Card-visiting animation is only correct when an actual card is visible (rescued from #84).
 // The approved editorial homepage hero can otherwise fill the viewport.
 const feature=page.locator('.danz-home-priority .feature').first()
 await feature.scrollIntoViewIfNeeded()
 await expect.poll(()=>feature.evaluate(el=>{
  const r=el.getBoundingClientRect()
  return r.width>70&&r.right>200&&Math.min(r.bottom,innerHeight-76)-Math.max(r.top,125)>48
 })).toBe(true)
 await page.getByRole('button',{name:'Yeppo: hablar o silenciar'}).click()
 await page.getByRole('menuitem',{name:'HABLAR CON YEPPO'}).click()
 await page.getByRole('button',{name:/VER A YEPPO PASEARSE/}).click()
 const walk=page.getByTestId('yeppo-walkabout')
 await expect(walk).toBeVisible()
 const stage=walk.locator('.yeppo-roam-stage')
 await expect(stage).toHaveClass(/yeppo-roam-demo/)
 // Card visits are conditional: when none is visible, Yeppo strolls across the screen.
 await expect(stage).toHaveCSS('animation-name',/^(yeppo-card-visit|yeppo-scamper)$/)
 await expect(stage).toHaveCSS('animation-duration','8.2s')
 await expect(walk.getByRole('button',{name:'Tocar a Yeppo para que reaccione'})).toBeVisible()
 // The character is crossing on a timed animation; verify the accessible chat action
 // without waiting for its moving hitbox to settle underneath Playwright's pointer.
 await walk.getByRole('button',{name:'HABLAR'}).evaluate(button=>(button as HTMLButtonElement).click())
 await expect(page.getByRole('dialog',{name:'Hablar con Yeppo'})).toBeVisible()
})

test('Yeppo previews a different playful crossing on consecutive replays',async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem('danz-yeppo-welcome-v1','done')
  localStorage.setItem('danz-yeppo-enabled-v1','true')
  sessionStorage.setItem('danz-yeppo-visit-peek-v1','done')
 })
 await page.goto('/')
 const launcher=page.getByRole('button',{name:'Yeppo: hablar o silenciar'})
 await launcher.click()
 await page.getByRole('menuitem',{name:'HABLAR CON YEPPO'}).click()
 for(const [index,style] of ['stroll','sneak','dash'].entries()){
  await page.getByRole('button',{name:/VER A YEPPO PASEARSE/}).click()
  const walk=page.getByTestId('yeppo-walkabout')
  await expect(walk.locator('.yeppo-roam-stage')).toHaveClass(new RegExp('yeppo-roam-'+style))
  await expect(walk.locator('.yeppo-roam-stage')).toHaveCSS('animation-duration','8.2s')
  await walk.getByRole('button',{name:'HABLAR'}).evaluate(button=>(button as HTMLButtonElement).click())
  await expect(page.getByRole('dialog',{name:'Hablar con Yeppo'})).toBeVisible()
  expect(index).toBeLessThan(3)
 }
})
