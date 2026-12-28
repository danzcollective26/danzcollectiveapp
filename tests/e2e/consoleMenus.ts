import { expect, type Page } from '@playwright/test'

// Every game opens on its cover (current mode, one play button), keeps the modes behind CAMBIAR
// and the settings in one "Ajustes" panel. These helpers translate the old tab/reel steps.
const lobby=(page:Page)=>page.locator('.arcade-lobby')
async function isLobby(page:Page,label?:string){
 const ready=page.locator('.arcade-console-menu');await (label?lobby(page).or(page.getByRole('group',{name:label,exact:true})):ready).first().waitFor();return lobby(page).isVisible()
}
async function openLobbyPanel(page:Page){
 if(await lobby(page).locator('.lobby-sheet[data-sheet=setup]').count())return false
 if(await lobby(page).locator('.lobby-sheet').count())await lobby(page).getByRole('button',{name:'Cerrar',exact:true}).click()
 await lobby(page).getByRole('button',{name:'Ajustes',exact:true}).click();await expect(lobby(page).locator('.lobby-sheet[data-sheet=setup]')).toBeVisible();return true
}
async function closeLobbyPanel(page:Page){
 if(await lobby(page).locator('.lobby-sheet').count()){await lobby(page).getByRole('button',{name:'Cerrar',exact:true}).click();await expect(lobby(page).locator('.lobby-sheet')).toHaveCount(0)}
}
// "CAMBIAR" opens the posters. Touching one starts it, so tests that only choose use the arrow keys and go back to the cover.
export async function openPosters(page:Page){
 await closeLobbyPanel(page)
 if(await lobby(page).getAttribute('data-page')==='cover')await lobby(page).locator('.lobby-change').click()
 await expect(lobby(page).locator('.lobby-posters')).toBeVisible()
}
const poster=(page:Page,name:string)=>lobby(page).locator('.lobby-poster').filter({has:page.locator('b',{hasText:new RegExp(`^${name}$`)})})
export async function startMode(page:Page,name:string){await lobby(page).waitFor();await openPosters(page);await poster(page,name).click()}
export async function pickMode(page:Page,name:string){
 await lobby(page).waitFor();await openPosters(page)
 const all=lobby(page).locator('.lobby-poster'),target=poster(page,name);await expect(target).toHaveCount(1)
 await all.first().focus()
 for(let i=0;i<await all.count()&&!await target.evaluate(el=>el===document.activeElement);i++)await page.keyboard.press('ArrowDown')
 // The first poster is focused without choosing it: go round once.
 if(await target.getAttribute('aria-pressed')!=='true'){await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowUp')}
 await expect(target).toHaveAttribute('aria-pressed','true')
 await page.keyboard.press('Escape');await expect(lobby(page).locator('.lobby-now b')).toHaveText(name)
}
// DANZ Collecta: the shared cover, and a screen per mode for what it still has to ask (track, rival, rules).
const collecta=(page:Page)=>page.locator('.collecta-menu')
async function isCollecta(page:Page){await page.locator('.arcade-console-menu').first().waitFor();return collecta(page).isVisible()}
async function closeCollectaSheet(page:Page){
 const sheet=collecta(page).locator('.lobby-sheet')
 if(await sheet.count()){await sheet.getByRole('button',{name:'Cerrar',exact:true}).click();await expect(sheet).toHaveCount(0)}
}
export async function collectaMode(page:Page,who:'YO'|'DOS',name:string){
 if(await isCollecta(page)){await closeCollectaSheet(page);await collecta(page).locator('.arcade-menu-back').click();await expect(collecta(page)).toHaveCount(0)}
 await startMode(page,name);await expect(collecta(page)).toHaveAttribute('data-screen','setup')
 if(name==='PERSECUCIÓN')await collecta(page).getByRole('group',{name:'Quién juega',exact:true}).getByRole('button',{name:who==='YO'?'YO SOLO':'DOS PERSONAS',exact:true}).click()
}
export async function menuTab(page:Page,name:string){
 if(await isCollecta(page)){
  await closeCollectaSheet(page)
  const button={MANDOS:'Ajustes','CÓMO JUGAR':'Cómo jugar',LOOK:'LOOK',REGLAS:'A MI GUSTO'}[name]
  if(button)await collecta(page).getByRole('button',{name:button,exact:true}).click()
  return
 }
 if(await isLobby(page)){
  if(name==='JUGAR'||name==='CORRER')return closeLobbyPanel(page)
  if(name==='CÓMO JUGAR'){await openLobbyPanel(page);return lobby(page).locator('.lobby-more').getByRole('button',{name:'Cómo jugar',exact:true}).click()}
  await openLobbyPanel(page)
  // Games with sections inside the panel (DANZPORTER: CIRCUITO, GARAJE, AJUSTES) show them as tabs.
  const inner=lobby(page).locator('.lobby-sheet .arcade-menu-tabs').getByRole('button',{name,exact:true})
  if(await inner.count())await inner.click()
  return
 }
 await page.locator('.arcade-menu-body > .arcade-menu-tabs').getByRole('button',{name,exact:true}).click()
}
export async function selectReel(page:Page,label:string,name:string){
 if(label==='Modo de DANZ Collecta')return collectaMode(page,name==='ARENA'||name==='PERSECUCIÓN'?'DOS':'YO',name)
 if(await isLobby(page,label)){
  if(!await isCollecta(page)&&/^(Modo de|Arma de)/.test(label))return pickMode(page,name)
  const opened=await isCollecta(page)?false:await openLobbyPanel(page),group=lobby(page).getByRole('group',{name:label,exact:true})
  if(await group.locator('.reel-card').count()){await selectClassicReel(page,label,name);if(opened)await closeLobbyPanel(page);return}
  const option=group.locator('[data-choice]').filter({has:page.locator('strong',{hasText:new RegExp(`^${name}$`)})})
  await option.click();await expect(option).toHaveAttribute('aria-pressed','true')
  if(opened)await closeLobbyPanel(page)
  return
 }
 await selectClassicReel(page,label,name)
}
async function selectClassicReel(page:Page,label:string,name:string){
 const group=page.getByRole('group',{name:label,exact:true}),card=group.locator('.reel-card')
 const names=await group.locator('.reel-dots button').evaluateAll(elements=>elements.map(el=>el.getAttribute('aria-label')?.replace(/^Seleccionar /,'')))
 const target=names.indexOf(name),fromEnd=target>=0&&target>names.length/2
 await card.focus();await card.press(fromEnd?'End':'Home')
 for(let i=0;i<24;i++){
  if((await card.getAttribute('aria-label'))?.endsWith(`: ${name}`))return
  await card.press(fromEnd?'ArrowLeft':'ArrowRight')
 }
 await expect(card).toHaveAttribute('aria-label',`${label}: ${name}`)
}
export async function launchCollecta(page:Page,mode:'arena'|'chase'|'solo'){
 await menuTab(page,'JUGAR')
 await selectReel(page,'Modo de DANZ Collecta',mode==='arena'?'ARENA':mode==='chase'?'PERSECUCIÓN':'CONTRA LA IA')
 await page.getByRole('button',{name:mode==='arena'?'JUGAR ARENA 1 VS 1':mode==='chase'?'JUGAR PERSECUCIÓN':'JUGAR EN SOLITARIO',exact:true}).click()
}
export async function collectaControl(page:Page,id:1|2,kind:'FLECHAS'|'JOYSTICK'){
 await menuTab(page,'MANDOS');await selectReel(page,`Mando P${id}`,kind);await menuTab(page,'JUGAR')
}
