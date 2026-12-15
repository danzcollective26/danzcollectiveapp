import {test,expect} from '@playwright/test'
import {installMockSession,supabaseHost} from './helpers/supabase'

const skipWelcome=()=>{localStorage.setItem('danz-yeppo-welcome-v1','done');sessionStorage.setItem('danz-yeppo-visit-peek-v1','done')}

test('Yeppo can be dragged out of the way, a tap still opens his menu and he goes home on request',async({page})=>{
 await page.addInitScript(skipWelcome)
 await page.goto('/')
 const yeppo=page.getByRole('button',{name:'Yeppo: hablar o silenciar',exact:true})
 await expect(yeppo).toBeVisible()
 await page.waitForTimeout(1200)
 const before=(await yeppo.boundingBox())!
 await page.mouse.move(before.x+before.width/2,before.y+before.height/2)
 await page.mouse.down()
 for(let i=1;i<=4;i++)await page.mouse.move(before.x+before.width/2-i*30,before.y+before.height/2-i*44)
 await page.mouse.up()
 const after=(await yeppo.boundingBox())!
 expect(before.x-after.x).toBeGreaterThan(80)
 expect(before.y-after.y).toBeGreaterThan(120)
 expect(await page.evaluate(()=>localStorage.getItem('danz-yeppo-spot-v1'))).toContain('"x":-')
 // The drag did not open the menu; a plain tap does.
 await expect(page.getByRole('menu',{name:'Opciones de Yeppo'})).toHaveCount(0)
 await yeppo.click()
 const menu=page.getByRole('menu',{name:'Opciones de Yeppo'})
 await menu.getByRole('menuitem',{name:/A MI SITIO/}).click()
 await expect.poll(async()=>Math.round((await yeppo.boundingBox())!.x)).toBe(Math.round(before.x))
 expect(await page.evaluate(()=>localStorage.getItem('danz-yeppo-spot-v1'))).toBeNull()
})

test('Yeppo voice can be switched off from his menu',async({page})=>{
 await page.addInitScript(skipWelcome)
 await page.goto('/')
 await page.getByRole('button',{name:'Yeppo: hablar o silenciar',exact:true}).click()
 const voice=page.getByRole('menuitemcheckbox',{name:/VOZ/})
 await expect(voice).toHaveAttribute('aria-checked','true')
 await voice.click()
 await expect(voice).toHaveText(/VOZ: NO/)
 expect(await page.evaluate(()=>localStorage.getItem('danz-yeppo-sound-v1'))).toBe('false')
})

test('free chat uses the AI brain, sections stay local, and tickles make him laugh',async({page})=>{
 await installMockSession(page)
 const asked:unknown[]=[]
 await page.route(`${supabaseHost}/functions/v1/yeppo-chat`,async route=>{asked.push(route.request().postDataJSON());await route.fulfill({json:{available:true,text:'¿Sabes por qué las flores no pierden en el karaoke? Porque tienen buen tallo. 🌸'}})})
 await page.addInitScript(skipWelcome)
 await page.goto('/')
 await page.getByRole('button',{name:'Yeppo: hablar o silenciar',exact:true}).click()
 await page.getByRole('menuitem',{name:'HABLAR CON YEPPO'}).click()
 const chat=page.getByRole('dialog',{name:'Hablar con Yeppo',exact:true})
 await chat.getByLabel('Pregúntale algo a Yeppo').fill('Cuéntame un chiste')
 await chat.getByRole('button',{name:'ENVIAR'}).click()
 await expect(chat.locator('.yeppo-chat-reply').last()).toContainText('buen tallo')
 await expect(chat.locator('.yeppo-ai-tag')).toHaveCount(1)
 expect(asked).toHaveLength(1)
 expect(JSON.stringify(asked[0])).toContain('Cuéntame un chiste')
 expect(JSON.stringify(asked[0])).not.toContain('example.invalid')
 await chat.getByRole('button',{name:'¿Dónde están mis fotos?'}).click()
 await expect(chat.getByRole('button',{name:/IR A FOTOS/})).toBeVisible()
 expect(asked).toHaveLength(1)
 await chat.getByRole('button',{name:'Hacer cosquillas a Yeppo'}).click()
 await expect(chat.locator('.yeppo-chat-reply').last()).toContainText('¡Ahí no!')
})

test('without the AI brain Yeppo falls back to his local guide',async({page})=>{
 await installMockSession(page)
 await page.route(`${supabaseHost}/functions/v1/yeppo-chat`,route=>route.fulfill({json:{available:false,reason:'unconfigured'}}))
 await page.addInitScript(skipWelcome)
 await page.goto('/')
 await page.getByRole('button',{name:'Yeppo: hablar o silenciar',exact:true}).click()
 await page.getByRole('menuitem',{name:'HABLAR CON YEPPO'}).click()
 const chat=page.getByRole('dialog',{name:'Hablar con Yeppo',exact:true})
 await chat.getByLabel('Pregúntale algo a Yeppo').fill('¿Cuál es tu color favorito?')
 await chat.getByRole('button',{name:'ENVIAR'}).click()
 await expect(chat.locator('.yeppo-chat-reply').last()).toContainText('sin pétalos de respuesta')
 await expect(chat.locator('.yeppo-ai-tag')).toHaveCount(0)
})
