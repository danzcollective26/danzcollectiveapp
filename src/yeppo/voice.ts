/** Yeppo's tiny synthesized voice: short blips while he types, a giggle when tickled
 * and a "boing" when dropped. Everything is generated with Web Audio, so there are
 * no audio files. Sound only starts after a tap (browsers require it), is off while
 * Yeppo is silenced, and can be switched off from his menu. */
import {readYeppoSilencedUntil,YEPPO_PREFERENCE_EVENT} from './settings'

const KEY='danz-yeppo-sound-v1'
export function readYeppoSound():boolean{try{return localStorage.getItem(KEY)!=='false'}catch{return true}}
export function setYeppoSound(on:boolean){try{localStorage.setItem(KEY,String(on))}catch{/* Storage optional. */}window.dispatchEvent(new Event(YEPPO_PREFERENCE_EVENT))}

let ctx:AudioContext|null=null
let unlocked=false
function audio():AudioContext|null{
 if(!unlocked||!readYeppoSound()||readYeppoSilencedUntil()>Date.now())return null
 if(document.hidden)return null
 try{
  const Ctor=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext
  if(!Ctor)return null
  ctx??=new Ctor()
  if(ctx.state==='suspended')void ctx.resume()
  return ctx
 }catch{return null}
}
/** Call from a user gesture (tap) so later blips are allowed to play. */
export function unlockYeppoVoice(){unlocked=true;audio()}

function tone(freq:number,at:number,length:number,volume:number,type:OscillatorType='triangle',slideTo?:number){
 const c=audio();if(!c)return
 const start=c.currentTime+at
 const osc=c.createOscillator(),gain=c.createGain()
 osc.type=type
 osc.frequency.setValueAtTime(freq,start)
 if(slideTo)osc.frequency.exponentialRampToValueAtTime(slideTo,start+length)
 gain.gain.setValueAtTime(0.0001,start)
 gain.gain.exponentialRampToValueAtTime(volume,start+0.012)
 gain.gain.exponentialRampToValueAtTime(0.0001,start+length)
 osc.connect(gain).connect(c.destination)
 osc.start(start);osc.stop(start+length+0.02)
}

/** Pitch for a character, so the same word always "sounds" the same. */
export function blipPitch(char:string):number{
 const code=char.toLowerCase().normalize('NFD').charCodeAt(0)||97
 return 520+((code*37)%9)*38
}
let lastBlip=0
/** One babble syllable. Called for vowels while text types out; throttled. */
export function yeppoBlip(char:string){
 const now=performance.now()
 if(now-lastBlip<55)return
 lastBlip=now
 tone(blipPitch(char),0,0.06,0.05,'square')
}
export function yeppoGiggle(){[880,1040,930,1180,1010].forEach((f,i)=>tone(f,i*0.075,0.07,0.06,'triangle',f*1.15))}
export function yeppoBoing(){tone(260,0,0.32,0.08,'sine',720);tone(520,0.05,0.18,0.03,'triangle',300)}
export function yeppoPop(){tone(660,0,0.09,0.06,'sine',990)}
export const isVowel=(char:string)=>/[aeiouáéíóúü]/i.test(char)
