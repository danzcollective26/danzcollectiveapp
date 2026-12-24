export const YEPPO_PREFERENCE_EVENT='danz-yeppo-preference'
const KEY='danz-yeppo-enabled-v1'
const SILENCE='danz-yeppo-silent-until-v1'
export function readYeppoEnabled():boolean{try{return localStorage.getItem(KEY)!=='false'}catch{return true}}
export function setYeppoEnabled(enabled:boolean){try{localStorage.setItem(KEY,String(enabled))}catch{/* Storage optional. */}window.dispatchEvent(new Event(YEPPO_PREFERENCE_EVENT))}
export function readYeppoSilencedUntil():number{try{return Number(localStorage.getItem(SILENCE))||0}catch{return 0}}
export function silenceYeppoUntil(until:number){try{if(until>0)localStorage.setItem(SILENCE,String(until));else localStorage.removeItem(SILENCE)}catch{}window.dispatchEvent(new Event(YEPPO_PREFERENCE_EVENT))}
export function silenceYeppoForOneHour(){silenceYeppoUntil(Date.now()+60*60*1000)}
export function wakeYeppo(){silenceYeppoUntil(0)}
/** Next 9:00 local time, so "hasta mañana" survives a late night out. */
export function tomorrowMorning(now=Date.now()):number{const d=new Date(now);d.setHours(9,0,0,0);if(d.getTime()<=now+60*60*1000)d.setDate(d.getDate()+1);return d.getTime()}
export type YeppoSilenceOption={id:string;label:string;until:(now:number)=>number}
export const YEPPO_SILENCE_OPTIONS:readonly YeppoSilenceOption[]=[
 {id:'15m',label:'15 min',until:now=>now+15*60*1000},
 {id:'1h',label:'1 hora',until:now=>now+60*60*1000},
 {id:'8h',label:'8 horas',until:now=>now+8*60*60*1000},
 {id:'manana',label:'Hasta mañana',until:now=>tomorrowMorning(now)},
]
export const formatYeppoTime=(at:number)=>new Date(at).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})
