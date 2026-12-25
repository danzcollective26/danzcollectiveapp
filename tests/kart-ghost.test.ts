import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGhostRecorder, crewGhost, ghostAt, readGhost, saveGhost, GHOST_STEP } from '../src/arcade/kart/ghost.ts'
import { createRace, startRace, stepRace, NO_INPUT, type Race } from '../src/arcade/kart/engine.ts'

test('The ghost records on race time, not frames, and replays between samples',()=>{
  let s:Race={...startRace(createRace('time','dock')),phase:'playing',countdown:0}
  const a=createGhostRecorder(),b=createGhostRecorder()
  let t=s;for(let n=0;n<60;n++){a.sample(t);t=stepRace(t,[{...NO_INPUT,throttle:1}],50)}
  let u=s;for(let n=0;n<180;n++){b.sample(u);u=stepRace(u,[{...NO_INPUT,throttle:1}],1000/60)}
  const ra=a.finish(3000,'#ff6fa8'),rb=b.finish(3000,'#ff6fa8')
  assert.equal(ra.samples.length,rb.samples.length);assert.equal(ra.samples.length/3,Math.floor(2950/GHOST_STEP)+1)
  const mid=ghostAt(ra,1250)!,before=ghostAt(ra,1200)!,after=ghostAt(ra,1300)!
  assert.ok(mid.x>Math.min(before.x,after.x)-.001&&mid.x<Math.max(before.x,after.x)+.001)
  assert.equal(ghostAt(ra,3500)!.done,true)
  s=startRace({...s,ghost:ra});assert.equal(s.ghost,ra,'a restart keeps the ghost to chase')
})
test('Only the fastest run per course is kept, and corrupt ghosts are ignored',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}})
  try{
    const run=(ms:number)=>({ms,color:'#2fd3e0',label:'x',samples:[1,2,0,3,4,0]})
    assert.equal(saveGhost('dock',run(50000)),true);assert.equal(saveGhost('dock',run(52000)),false);assert.equal(saveGhost('dock',run(48000)),true)
    assert.equal(readGhost('dock')!.ms,48000);assert.equal(readGhost('dock-r'),null)
    data.set('danzporter-ghosts-v2',JSON.stringify({dock:{ms:-1,color:'red',samples:[1]}}));assert.equal(readGhost('dock'),null)
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else Reflect.deleteProperty(globalThis,'localStorage')}
})
test('LA CREW sets a finishing ghost on every course direction',async()=>{
  const ghost=await crewGhost('speedway',true,50)
  assert.equal(ghost.label,'LA CREW');assert.ok(ghost.ms>20000&&ghost.ms<90000);assert.ok(ghost.samples.length/3>=Math.floor(ghost.ms/GHOST_STEP))
  assert.equal(await crewGhost('speedway',true),ghost,'simulated once per course')
})
test('MEDALLAS: bronze beats LA CREW, silver 7% faster, gold 14% faster',async()=>{
  const { medalFor, medalTimes } = await import('../src/arcade/kart/ghost.ts')
  assert.deepEqual(medalTimes(40000).map(m=>m.ms),[34400,37200,40000])
  assert.equal(medalFor(34400,40000),'oro');assert.equal(medalFor(34410,40000),'plata');assert.equal(medalFor(37000,40000),'plata');assert.equal(medalFor(40000,40000),'bronce');assert.equal(medalFor(40010,40000),null);assert.equal(medalFor(null,40000),null)
})
