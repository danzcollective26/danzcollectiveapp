import { test } from 'node:test'
import assert from 'node:assert/strict'
import { MISSIONS_KEY, readMissions, recordMissions, weekKey, weekMissions } from '../src/arcade/kart/missions.ts'
import { NO_STATS } from '../src/arcade/kart/stats.ts'

test('v14 MISIONES: three a week, from Monday, paid once and reset the next week',()=>{
  assert.equal(weekKey(new Date(2026,11,31)),'2026-12-28');assert.equal(weekKey(new Date(2027,0,4)),'2027-01-04');assert.equal(weekKey(new Date(2027,0,3)),'2026-12-28')
  const ms=weekMissions('2026-12-28');assert.equal(ms.length,3);assert.equal(new Set(ms.map(m=>m.id)).size,3);assert.deepEqual(weekMissions('2026-12-28'),ms)
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),data=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)}})
  try{
    const big={stats:{...NO_STATS,turbos:40,purple:9,overtakes:20,items:20,draftMs:90000},place:1,crew:true,clean:true,finished:true}
    let paid=0;for(let i=0;i<4;i++)paid+=recordMissions(big,'2026-12-28').fichas
    assert.equal(paid,ms.reduce((n,m)=>n+m.pay,0),'each mission pays once');assert.equal(readMissions('2026-12-28').paid.length,3)
    assert.equal(readMissions('2027-01-04').paid.length,0,'a new week starts empty')
    data.set(MISSIONS_KEY,'{"week":"2026-12-28","progress":{"x":5},"paid":[7]}');assert.deepEqual(readMissions('2026-12-28'),{week:'2026-12-28',progress:{},paid:[]})
  }finally{if(original)Object.defineProperty(globalThis,'localStorage',original);else delete (globalThis as {localStorage?:unknown}).localStorage}
})
