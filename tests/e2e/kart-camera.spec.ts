import{test,expect}from'@playwright/test'
import{menuTab,selectReel}from'./consoleMenus'

test.beforeEach(async({page})=>{
 await page.addInitScript(()=>{Element.prototype.requestFullscreen=()=>Promise.reject(new DOMException('Unavailable','NotSupportedError'));if(!localStorage.getItem('danzporter-preferences-v3'))localStorage.setItem('danzporter-preferences-v3',JSON.stringify({quality:'flat'}))})
})
test('first person shares the live race and returns to track view without resetting time or parts',async({page})=>{
 await page.goto('/test?seccion=arcade&juego=kart')
 await menuTab(page,'AJUSTES');await selectReel(page,'Cámara','PRIMERA PERSONA')
 await expect(page.locator('.kart-board')).toHaveAttribute('data-projection','cockpit')
 await menuTab(page,'JUGAR');await page.getByRole('button',{name:'JUGAR AHORA',exact:true}).click()
 await expect(page.locator('.kart-game')).toHaveAttribute('data-phase','playing',{timeout:8000})
 await expect(page.locator('.kart-cockpit')).toBeVisible()
 await page.keyboard.down('w');await expect.poll(async()=>Number(await page.locator('.kart-game').getAttribute('data-speed'))).toBeGreaterThan(25);await page.keyboard.up('w')
 await page.getByRole('button',{name:'Ajustes del kart',exact:true}).click()
 const before=await page.locator('.kart-game').getAttribute('data-elapsed'),build=await page.locator('.kart-game').getAttribute('data-build')
 await selectReel(page,'Cámara','PISTA COMPLETA')
 await expect(page.locator('.kart-board')).toHaveAttribute('data-projection','track')
 await expect(page.locator('.kart-game')).toHaveAttribute('data-elapsed',before!)
 await expect(page.locator('.kart-game')).toHaveAttribute('data-build',build!)
 await expect(page.locator('.kart-board canvas')).toHaveCount(1)
 await menuTab(page,'JUGAR');await page.getByRole('button',{name:'SEGUIR',exact:true}).click()
 await expect.poll(async()=>Number(await page.locator('.kart-game').getAttribute('data-elapsed'))).toBeGreaterThan(Number(before))
})
test('cockpit preference persists but a local duel always keeps the shared circuit',async({page})=>{
 await page.goto('/test?seccion=arcade&juego=kart')
 await menuTab(page,'AJUSTES');await selectReel(page,'Cámara','PRIMERA PERSONA');await page.reload()
 await expect(page.locator('.kart-game')).toHaveAttribute('data-camera','cockpit')
 await selectReel(page,'Modo de DANZPORTER','DUELO')
 await expect(page.locator('.kart-game')).toHaveAttribute('data-camera','track')
 await menuTab(page,'AJUSTES');await expect(page.getByRole('group',{name:'Cámara',exact:true})).toContainText('PISTA COMPARTIDA')
 await menuTab(page,'CORRER');await selectReel(page,'Modo de DANZPORTER','CONTRARRELOJ')
 await expect(page.locator('.kart-game')).toHaveAttribute('data-camera','cockpit')
})

for(const [name,width,height] of [['portrait',390,844],['landscape',844,390],['small',320,568]] as const)test(`the race fills the screen with every control on top and inside it (${name})`,async({page})=>{
 await page.setViewportSize({width,height})
 await page.addInitScript(()=>localStorage.setItem('danzporter-preferences-v3',JSON.stringify({quality:'flat',camera:'cockpit',cameraDefaults:2,autoThrottle:true,sound:false})))
 await page.goto('/test?seccion=arcade&juego=kart')
 await expect(page.locator('.kart-board')).toHaveAttribute('data-ready','true',{timeout:15000})
 await page.getByRole('button',{name:'JUGAR AHORA',exact:true}).click()
 await expect(page.locator('.kart-game')).toHaveClass(/kart-immersive/)
 await expect(page.locator('.kart-game')).toHaveAttribute('data-phase',/countdown|playing/)
 const slot=(await page.locator('.kart-board-slot').boundingBox())!
 expect(slot.width).toBeGreaterThanOrEqual(width-1)
 if(name==='landscape')expect(slot.height).toBeGreaterThanOrEqual(height-1)
 const boxes=[]
 // v14: with automatic gas the GAS button is gone from the race.
 await expect(page.getByRole('button',{name:'P1 Acelerar',exact:true})).toBeHidden()
 for(const label of ['P1 Joystick','P1 Derrapar','P1 Frenar','P1 Solicitar boxes','P1 Bocina','PAUSAR','Ajustes del kart','Salir de DANZPORTER']){
  const b=(await page.getByRole('button',{name:label,exact:true}).boundingBox())!
  expect(Math.min(b.width,b.height),label).toBeGreaterThanOrEqual(43.5)
  expect(b.x,label).toBeGreaterThanOrEqual(0);expect(b.y,label).toBeGreaterThanOrEqual(0);expect(b.x+b.width,label).toBeLessThanOrEqual(width);expect(b.y+b.height,label).toBeLessThanOrEqual(height)
  for(const o of boxes)expect(b.x<o.x+o.width-.5&&o.x<b.x+b.width-.5&&b.y<o.y+o.height-.5&&o.y<b.y+b.height-.5,`${label} overlaps`).toBe(false)
  boxes.push(b)
 }
})
