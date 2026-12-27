import { expect, type Page } from '@playwright/test'

// Lobby menus show every mode on the first screen and keep the settings in one "Ajustes"
// panel instead of tabs. These helpers translate the old tab/reel steps.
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
// DANZ Collecta asks one question per screen (who plays, mode, track) and keeps the rest in sheets.
const collecta=(page:Page)=>page.locator('.collecta-menu')
async function isCollecta(page:Page){await page.locator('.arcade-console-menu').first().waitFor();return collecta(page).isVisible()}
async function closeCollectaSheet(page:Page){
 const sheet=collecta(page).locator('.lobby-sheet')
 if(await sheet.count()){await sheet.getByRole('button',{name:'Cerrar',exact:true}).click();await expect(sheet).toHaveCount(0)}
}
export async function collectaMode(page:Page,who:'YO'|'DOS',name:string){
 const menu=collecta(page);await menu.waitFor();await closeCollectaSheet(page)
 while(await menu.getAttribute('data-screen')!=='home'){const from=await menu.getAttribute('data-screen');await menu.locator('.arcade-menu-back').click();await expect(menu).not.toHaveAttribute('data-screen',from!)}
 await menu.locator('.collecta-who button').filter({has:page.locator('b',{hasText:new RegExp(`^${who}$`)})}).click()
 await menu.locator('[data-mode]').filter({has:page.locator('b',{hasText:new RegExp(`^${name}$`)})}).click()
 await expect(menu).toHaveAttribute('data-screen','setup')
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
  if(name==='CÓMO JUGAR'){await closeLobbyPanel(page);return lobby(page).getByRole('button',{name:'Cómo jugar',exact:true}).click()}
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
  const modes=lobby(page).locator('.lobby-dock').getByRole('group',{name:label,exact:true})
  if(!await isCollecta(page)&&await modes.count()){await closeLobbyPanel(page);await modes.locator('[data-mode]').filter({has:page.locator('b',{hasText:new RegExp(`^${name}$`)})}).click();return}
  const opened=await isCollecta(page)?false:await openLobbyPanel(page),group=lobby(page).getByRole('group',{name:label,exact:true})
  if(await group.locator('.reel-card').count()){await selectClassicReel(page,label,name);if(opened)await closeLobbyPanel(page);return}
  if(await group.locator('[data-mode]').count()){
   await group.locator('[data-mode]').filter({has:page.locator('b',{hasText:new RegExp(`^${name}$`)})}).click()
  }else{
   const option=group.locator('[data-choice]').filter({has:page.locator('strong',{hasText:new RegExp(`^${name}$`)})})
   await option.click();await expect(option).toHaveAttribute('aria-pressed','true')
  }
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
 await selectReel(page,'Modo de DANZ Collecta',mode==='arena'?'ARENA':mode==='chase'?'PERSECUCIÓN':'CONTRA LA MÁQUINA')
 await page.getByRole('button',{name:mode==='arena'?'JUGAR ARENA 1 VS 1':mode==='chase'?'JUGAR PERSECUCIÓN':'JUGAR EN SOLITARIO',exact:true}).click()
}
export async function collectaControl(page:Page,id:1|2,kind:'FLECHAS'|'JOYSTICK'){
 await menuTab(page,'MANDOS');await selectReel(page,`Mando P${id}`,kind);await menuTab(page,'JUGAR')
}
