import { expect, type Page } from '@playwright/test'

// Lobby menus (Groove Ninja) keep every mode and setting in one "Modo y ajustes"
// panel instead of tabs. These helpers translate the old tab/reel steps.
const lobby=(page:Page)=>page.locator('.arcade-lobby')
async function isLobby(page:Page,label?:string){
 const ready=page.locator('.arcade-console-menu');await (label?lobby(page).or(page.getByRole('group',{name:label,exact:true})):ready).first().waitFor();return lobby(page).isVisible()
}
async function openLobbyPanel(page:Page){
 if(await lobby(page).locator('.lobby-sheet[data-sheet=setup]').count())return false
 if(await lobby(page).locator('.lobby-sheet').count())await lobby(page).getByRole('button',{name:'Cerrar',exact:true}).click()
 await lobby(page).locator('.lobby-mode').click();await expect(lobby(page).locator('.lobby-sheet[data-sheet=setup]')).toBeVisible();return true
}
async function closeLobbyPanel(page:Page){
 if(await lobby(page).locator('.lobby-sheet').count()){await lobby(page).getByRole('button',{name:'Cerrar',exact:true}).click();await expect(lobby(page).locator('.lobby-sheet')).toHaveCount(0)}
}
export async function menuTab(page:Page,name:string){
 if(await isLobby(page)){
  if(name==='JUGAR')return closeLobbyPanel(page)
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
 if(await isLobby(page,label)){
  const opened=await openLobbyPanel(page),group=lobby(page).getByRole('group',{name:label,exact:true})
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
