import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DEFAULT_KART_PREFERENCES,KART_PREFERENCES_KEY,readKartPreferences,saveKartPreferences} from '../src/arcade/kart/preferences.ts'
import {DEFAULT_BUILD} from '../src/arcade/kart/garage.ts'

test('DANZPORTER handles corrupt preferences, invalid parts and unavailable storage',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}})
  try{
    data.set(KART_PREFERENCES_KEY,'invalid');assert.deepEqual(readKartPreferences(),DEFAULT_KART_PREFERENCES)
    data.set(KART_PREFERENCES_KEY,JSON.stringify({quality:'ultra',camera:'orbit',sound:'yes',livery:300,venue:'bad',builds:[{chassis:'unknown',wheels:null,color:'javascript:bad'}]}))
    assert.deepEqual(readKartPreferences(),DEFAULT_KART_PREFERENCES)
    const valid={...DEFAULT_KART_PREFERENCES,quality:'flat' as const,camera:'cockpit' as const,sound:false,livery:3,autoThrottle:true,venue:'night' as const,builds:[{...DEFAULT_BUILD,chassis:'sprint' as const,wheels:'slick' as const,driver:'courier' as const,color:'#123456'},{...DEFAULT_BUILD}] as typeof DEFAULT_KART_PREFERENCES.builds}
    saveKartPreferences(valid);assert.deepEqual(readKartPreferences(),valid)
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('Storage unavailable')}})
    assert.deepEqual(readKartPreferences(),DEFAULT_KART_PREFERENCES);assert.doesNotThrow(()=>saveKartPreferences(DEFAULT_KART_PREFERENCES))
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage')}
})
test('Legacy graphics, sound and paired paint choices survive migration without deleting the old key',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>([['danz-kart-preferences-v2',JSON.stringify({quality:'lite',camera:'track',sound:false,livery:2})]])
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}})
  try{
    const value=readKartPreferences();assert.equal(value.quality,'lite');assert.equal(value.sound,false);assert.equal(value.builds[0].color,'#82dadd');assert.equal(value.builds[1].color,'#edb56f')
    saveKartPreferences(value);assert.ok(data.has(KART_PREFERENCES_KEY));assert.ok(data.has('danz-kart-preferences-v2'))
    assert.deepEqual(readKartPreferences(),value)
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage')}
})

test('PERSECUCIÓN is the default: older RALLY saves move over once, later choices stay',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}})
  try{
    assert.equal(readKartPreferences().camera,'chase')
    data.set(KART_PREFERENCES_KEY,JSON.stringify({camera:'follow',sound:false}));assert.equal(readKartPreferences().camera,'chase');assert.equal(readKartPreferences().sound,false)
    data.set(KART_PREFERENCES_KEY,JSON.stringify({camera:'cockpit'}));assert.equal(readKartPreferences().camera,'cockpit')
    saveKartPreferences({...DEFAULT_KART_PREFERENCES,camera:'follow'});assert.equal(readKartPreferences().camera,'follow')
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage')}
})

test('NOCHE DE CLUB is the default look: an old DÍA save moves over once, a later choice stays',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}})
  try{
    assert.equal(readKartPreferences().venue,'night')
    data.set(KART_PREFERENCES_KEY,JSON.stringify({venue:'harbor',sound:false}));assert.equal(readKartPreferences().venue,'night');assert.equal(readKartPreferences().sound,false)
    data.set(KART_PREFERENCES_KEY,JSON.stringify({venue:'paddock'}));assert.equal(readKartPreferences().venue,'paddock')
    saveKartPreferences({...DEFAULT_KART_PREFERENCES,venue:'harbor'});assert.equal(readKartPreferences().venue,'harbor')
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage')}
})

test('ACCESIBILIDAD: calm motion, big text and rival difficulty are kept, and bad values fall back',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}})
  try{
    assert.equal(DEFAULT_KART_PREFERENCES.calm,false);assert.equal(DEFAULT_KART_PREFERENCES.bigText,false);assert.equal(DEFAULT_KART_PREFERENCES.difficulty,'normal')
    saveKartPreferences({...DEFAULT_KART_PREFERENCES,calm:true,bigText:true,difficulty:'picante'})
    const back=readKartPreferences();assert.equal(back.calm,true);assert.equal(back.bigText,true);assert.equal(back.difficulty,'picante')
    data.set(KART_PREFERENCES_KEY,JSON.stringify({calm:'yes',bigText:1,difficulty:'imposible'}))
    const bad=readKartPreferences();assert.equal(bad.calm,false);assert.equal(bad.bigText,false);assert.equal(bad.difficulty,'normal')
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage')}
})
