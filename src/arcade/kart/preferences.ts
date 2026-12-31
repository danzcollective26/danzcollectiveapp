import { DEFAULT_BUILD, VENUES, normalizeBuild, type KartBuild, type VenueId } from './garage.ts'
export type KartQuality = 'auto' | 'lite' | 'high' | 'flat'
/** v13 accessibility (expert review): calm motion, larger HUD text and a CPU difficulty outside the career. */
export type KartDifficulty = 'relajada' | 'normal' | 'picante' | 'leyenda'
export const DIFFICULTY_PACE: Record<KartDifficulty, number> = { relajada: .9, normal: 1, picante: 1.08, leyenda: 1.16 }
export type KartCamera = 'follow' | 'track' | 'cockpit' | 'chase'
export type KartPreferences = { quality:KartQuality; camera:KartCamera; sound:boolean; music:boolean; livery:number;autoThrottle:boolean;builds:[KartBuild,KartBuild];venue:VenueId;reverse:boolean;items:boolean;vibration:boolean;calm:boolean;bigText:boolean;difficulty:KartDifficulty;assist:boolean;levels:KartLevels;tally:boolean }
/** v14: volume of music, effects and horn, each 1, .6 or .3. */
export type KartLevels = { music:number; sfx:number; horn:number }
export const LEVEL_STEPS=[1,.6,.3] as const
const level=(n:unknown)=>LEVEL_STEPS.includes(n as 1)?n as number:1
export const KART_PREFERENCES_KEY='danzporter-preferences-v3'
export const KART_LIVERIES=[{name:'LIMA CLUB',color:'#d9fa69'},{name:'CREW ROSÉ',color:'#f595b7'},{name:'PETROL RUN',color:'#82dadd'},{name:'COPPER RS',color:'#edb56f'}] as const
/** v10: PERSECUCIÓN is the default view. Preferences saved before that move over once; RALLY ISOMÉTRICA chosen afterwards stays. */
const CAMERA_DEFAULTS=2
/** v11: NOCHE DE CLUB is the default look. A saved DÍA from before (it was the default) moves over once; DÍA chosen afterwards stays. */
const LOOK_DEFAULTS=1
export const DEFAULT_KART_PREFERENCES:KartPreferences={quality:'auto',camera:'chase',sound:true,music:true,livery:0,autoThrottle:false,venue:'night',reverse:false,items:true,vibration:true,calm:false,bigText:false,difficulty:'normal',assist:false,levels:{music:1,sfx:1,horn:1},tally:true,builds:[{...DEFAULT_BUILD},{...DEFAULT_BUILD,color:'#82dadd'}]}
/** A brand-new player on a touch screen starts with automatic gas (one thumb less); anyone can switch it off. */
const touchFirst=()=>{try{return typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches&&!matchMedia('(pointer: fine)').matches}catch{return false}}
export function readKartPreferences():KartPreferences{
  try{
    const current=localStorage.getItem(KART_PREFERENCES_KEY),legacy=current===null?localStorage.getItem('danz-kart-preferences-v2'):null,v=JSON.parse(current??legacy??'null')
    const livery=Number.isInteger(v?.livery)&&v.livery>=0&&v.livery<4?v.livery:0
    const first={...DEFAULT_BUILD,color:legacy?KART_LIVERIES[livery].color:DEFAULT_BUILD.color}
    return {
      quality:['auto','lite','high','flat'].includes(v?.quality)?v.quality:'auto',camera:['follow','track','cockpit','chase'].includes(v?.camera)&&!(v.camera==='follow'&&v.cameraDefaults!==CAMERA_DEFAULTS)?v.camera:'chase',
      sound:typeof v?.sound==='boolean'?v.sound:true,music:v?.music!==false,livery,autoThrottle:typeof v?.autoThrottle==='boolean'?v.autoThrottle:v===null&&touchFirst(),
      venue:VENUES.some(x=>x.id===v?.venue)&&!(v.venue==='harbor'&&v.lookDefaults!==LOOK_DEFAULTS)?v.venue:'night',reverse:v?.reverse===true,items:v?.items!==false,vibration:v?.vibration!==false,calm:v?.calm===true,bigText:v?.bigText===true,difficulty:['relajada','normal','picante','leyenda'].includes(v?.difficulty)?v.difficulty:'normal',assist:typeof v?.assist==='boolean'?v.assist:touchFirst(),tally:v?.tally!==false,levels:{music:level(v?.levels?.music),sfx:level(v?.levels?.sfx),horn:level(v?.levels?.horn)},
      builds:[normalizeBuild(v?.builds?.[0],first),normalizeBuild(v?.builds?.[1],legacy?{...DEFAULT_BUILD,color:KART_LIVERIES[(livery+1)%4].color}:DEFAULT_KART_PREFERENCES.builds[1])],
    }
  }catch{return {...DEFAULT_KART_PREFERENCES,builds:[{...DEFAULT_BUILD},{...DEFAULT_KART_PREFERENCES.builds[1]}]}}
}
export function saveKartPreferences(v:KartPreferences){try{localStorage.setItem(KART_PREFERENCES_KEY,JSON.stringify({...v,cameraDefaults:CAMERA_DEFAULTS,lookDefaults:LOOK_DEFAULTS}))}catch{/* Preferences remain usable for this session. */}}
