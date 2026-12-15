import {useCallback,useEffect,useRef,useState,type PointerEvent as ReactPointerEvent,type MouseEvent as ReactMouseEvent} from 'react'

const KEY='danz-yeppo-spot-v1'
const THRESHOLD=8
const MARGIN=6
export type YeppoSpot={x:number;y:number}
export function readYeppoSpot():YeppoSpot{try{const v=JSON.parse(localStorage.getItem(KEY)??'null') as YeppoSpot|null;return v&&Number.isFinite(v.x)&&Number.isFinite(v.y)?v:{x:0,y:0}}catch{return {x:0,y:0}}}
function saveSpot(spot:YeppoSpot){try{if(spot.x||spot.y)localStorage.setItem(KEY,JSON.stringify(spot));else localStorage.removeItem(KEY)}catch{/* Storage optional. */}}

/** Keeps the box fully on screen. `home` is where the box sits with no offset. */
export function clampSpot(spot:YeppoSpot,home:{left:number;top:number;width:number;height:number},view:{width:number;height:number}):YeppoSpot{
 const minX=MARGIN-home.left,maxX=view.width-MARGIN-home.left-home.width
 const minY=MARGIN-home.top,maxY=view.height-MARGIN-home.top-home.height
 return {x:Math.round(Math.min(Math.max(spot.x,minX),Math.max(minX,maxX))),y:Math.round(Math.min(Math.max(spot.y,minY),Math.max(minY,maxY)))}
}

/** Drag Yeppo's launcher anywhere on screen. A short tap still opens his menu. */
export function useYeppoDrag({onPick,onDrop}:{onPick?:()=>void;onDrop?:()=>void}={}){
 const [spot,setSpot]=useState(readYeppoSpot)
 const [dragging,setDragging]=useState(false)
 const start=useRef<{px:number;py:number;spot:YeppoSpot;home:DOMRect;id:number;moved:boolean}|null>(null)
 const swallowClick=useRef(false)
 const stopListening=useRef<()=>void>(()=>{})
 useEffect(()=>()=>stopListening.current(),[])
 const shell=useRef<HTMLElement|null>(null)
 const homeRect=(el:HTMLElement,current:YeppoSpot)=>{const r=el.getBoundingClientRect();return new DOMRect(r.left-current.x,r.top-current.y,r.width,r.height)}
 // Re-clamp after rotation or resize so he never ends up off screen.
 useEffect(()=>{
  const fit=()=>{const el=shell.current;if(!el)return;setSpot(s=>{if(!s.x&&!s.y)return s;const next=clampSpot(s,homeRect(el,s),{width:innerWidth,height:innerHeight});return next.x===s.x&&next.y===s.y?s:next})}
  fit();window.addEventListener('resize',fit)
  return()=>window.removeEventListener('resize',fit)
 },[])
 const ref=useCallback((el:HTMLElement|null)=>{shell.current=el},[])
 // Window listeners keep tracking a fast finger even after it leaves the button.
 const onPointerDown=(event:ReactPointerEvent<HTMLElement>)=>{
  if(event.button!==0||!shell.current)return
  const s={px:event.clientX,py:event.clientY,spot,home:homeRect(shell.current,spot),id:event.pointerId,moved:false}
  start.current=s
  const move=(e:PointerEvent)=>{
   if(e.pointerId!==s.id)return
   const dx=e.clientX-s.px,dy=e.clientY-s.py
   if(!s.moved){
    if(Math.hypot(dx,dy)<THRESHOLD)return
    s.moved=true;setDragging(true);onPick?.()
   }
   e.preventDefault()
   setSpot(clampSpot({x:s.spot.x+dx,y:s.spot.y+dy},s.home,{width:innerWidth,height:innerHeight}))
  }
  const end=(e:PointerEvent)=>{
   if(e.pointerId!==s.id)return
   stopListening.current()
   start.current=null
   if(!s.moved)return
   swallowClick.current=true;setDragging(false)
   window.setTimeout(()=>{swallowClick.current=false},400)
   setSpot(current=>{saveSpot(current);return current})
   onDrop?.()
  }
  stopListening.current()
  window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end)
  stopListening.current=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end)}
 }
 const onClickCapture=(event:ReactMouseEvent<HTMLElement>)=>{if(swallowClick.current){swallowClick.current=false;event.preventDefault();event.stopPropagation()}}
 const reset=()=>{setSpot({x:0,y:0});saveSpot({x:0,y:0})}
 const moved=spot.x!==0||spot.y!==0
 return {ref,spot,moved,dragging,reset,style:moved?{translate:`${spot.x}px ${spot.y}px`}:undefined,bind:{onPointerDown,onClickCapture}}
}
