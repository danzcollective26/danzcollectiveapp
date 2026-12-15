import {useEffect,useState} from 'react'
import {isVowel,yeppoBlip} from './voice'

const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false

/** Yeppo "speaks": the line appears letter by letter while his mouth moves.
 * Screen readers get the whole sentence at once; reduced motion shows it instantly. */
export default function YeppoSays({text,onTalking,speed=26}:{text:string;onTalking?:(talking:boolean)=>void;speed?:number}){
 const [shown,setShown]=useState(()=>reduced()?text.length:0)
 useEffect(()=>{
  if(reduced()){setShown(text.length);return}
  setShown(0);onTalking?.(true)
  let i=0
  const id=window.setInterval(()=>{
   i=Math.min(text.length,i+1)
   setShown(i)
   const char=text[i-1]??''
   if(isVowel(char))yeppoBlip(char)
   if(i>=text.length){window.clearInterval(id);onTalking?.(false)}
  },speed)
  return()=>{window.clearInterval(id);onTalking?.(false)}
 },[text,speed,onTalking])
 return <span className="yeppo-says"><span className="yeppo-sr-only">{text}</span><span aria-hidden="true">{text.slice(0,shown)}<span className="yeppo-says-rest">{text.slice(shown)}</span></span></span>
}
