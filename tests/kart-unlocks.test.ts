import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lockedReason, readProgress, recordResult, UNLOCKS_KEY } from '../src/arcade/kart/unlocks.ts'

test('Racing unlocks garage cosmetics, once, and corrupt progress resets safely',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}})
  try{
    assert.ok(lockedReason('livery','llamas'));assert.equal(lockedReason('livery','rayas'),null);assert.equal(lockedReason('glow','#d9ff6b'),null)
    assert.deepEqual(recordResult({course:'dock'}),[])
    assert.deepEqual(recordResult({course:'vinilo-r',won:true}),['LLAMAS','NEÓN ROSA','NEÓN LILA'])
    assert.deepEqual(recordResult({course:'vinilo',won:true}),[],'nothing unlocks twice')
    for(const course of ['backstage','speedway'])recordResult({course})
    assert.deepEqual(recordResult({course:'terraza-r'}),['FLOR DANZ'],'all five circuits, either direction')
    assert.deepEqual(recordResult({course:'dock',beatCrew:true}),['BANDERA'])
    assert.ok(lockedReason('glow','#2fd3e0'))
    data.set(UNLOCKS_KEY,'{bad');assert.deepEqual(readProgress(),{wins:[],finishes:[],crewBeaten:[]})
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage')}
})

test('Career cup wins unlock their garage reward',async()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}})
  try{
    const { CAREER_KEY, NEW_CAREER } = await import('../src/arcade/kart/career.ts')
    assert.ok(lockedReason('spoiler','gt'));assert.ok(lockedReason('rims','oro'));assert.equal(lockedReason('spoiler','doble'),null)
    data.set(CAREER_KEY,JSON.stringify({...NEW_CAREER,won:['bronce','oro']}))
    assert.equal(lockedReason('spoiler','gt'),null);assert.equal(lockedReason('livery','tigre'),null);assert.ok(lockedReason('livery','estrellas'))
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage')}
})
