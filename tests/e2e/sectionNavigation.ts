import { expect, type Page } from '@playwright/test'

// Approved 02/12: five destinations on desktop and mobile. Personal sections live under TÚ.
const tabs:Record<string,string>={INICIO:'INICIO',DANZERS:'NOCHES',NOCHES:'NOCHES','DANZ IN':'MÚSICA',MÚSICA:'MÚSICA',ARCADANZ:'ARCADE',ARCADE:'ARCADE',TÚ:'TÚ'}
const underTu:Record<string,string>={PASAPORTE:'MI PASAPORTE',DANZPOINTS:'DANZPOINTS',FOTOS:'MIS FOTOS',DANZFLOR:'DANZFLOR',CUENTA:'MI CUENTA'}
const nav=async(page:Page)=>{const mobile=page.getByRole('navigation',{name:'Navegación principal móvil'});return await mobile.isVisible()?mobile:page.getByRole('navigation',{name:'Navegación principal'})}
export async function navigateSection(page:Page,section:string){
  const bar=await nav(page)
  if(tabs[section]){await bar.getByRole('button',{name:tabs[section],exact:true}).click();return}
  const title=underTu[section];if(!title)throw new Error('Unknown DANZ section: '+section)
  await bar.getByRole('button',{name:'TÚ',exact:true}).click()
  await page.getByRole('region',{name:'Tú',exact:true}).getByRole('button',{name:new RegExp('^'+title)}).click()
}
export async function expectSectionActive(page:Page,section:string){
  const bar=await nav(page)
  await expect(bar.getByRole('button',{name:tabs[section]??'TÚ',exact:true})).toHaveAttribute('aria-current','page')
}
