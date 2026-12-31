import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRace, type Race } from '../src/arcade/kart/engine.ts'
import { raceCallout } from '../src/arcade/kart/callouts.ts'

const playing=(mode:'race'|'duel'='race'):Race=>({...createRace(mode,'dock'),phase:'playing',countdown:0,elapsed:8000})
const withCar=(s:Race,id:number,extra:object):Race=>({...s,cars:s.cars.map(c=>c.id===id?{...c,...extra}:c)})
test('Callouts: items, CHARCOS and overtakes with the rival line',()=>{
  const s=playing()
  assert.equal(raceCallout(s,s),null)
  assert.equal(raceCallout(s,withCar(s,0,{item:'turbo'})),'TIENES TURBO')
  assert.equal(raceCallout(s,withCar(s,0,{spun:8000,spunBy:2})),'CHARCO DE TITO PIT')
  assert.equal(raceCallout(s,withCar(s,3,{spun:8000,spunBy:0})),'¡LA ZURDA PISA TU CHARCO!')
  const ahead=withCar(withCar(s,0,{distance:.5}),1,{distance:.49}),behind=withCar(withCar(s,0,{distance:.5}),1,{distance:.51})
  assert.match(raceCallout(ahead,behind)!,/^MOMO TE PASA · «/)
  assert.match(raceCallout(behind,ahead)!,/^ADELANTAS A MOMO · «/)
  assert.equal(raceCallout({...ahead,elapsed:2000},{...behind,elapsed:2000}),null,'no overtake chatter in the first seconds')
  const duel=playing('duel');assert.equal(raceCallout(duel,withCar(duel,0,{spun:1,spunBy:1})),'CHARCO DE P2')
})
test('TUTORIAL: four short lines in the first 16 s, adapted to steering, gas and items, then silence',async()=>{
  const { tutorialHint, TUTORIAL_MS } = await import('../src/arcade/kart/callouts.ts')
  const o={items:true,relative:false,auto:false}
  assert.match(tutorialHint(0,o)!,/APUNTA/);assert.match(tutorialHint(0,{...o,relative:true})!,/IZQUIERDA O DERECHA/)
  assert.match(tutorialHint(4500,{...o,auto:true})!,/GAS VA SOLO/);assert.match(tutorialHint(9000,o)!,/DERRAPE/)
  assert.match(tutorialHint(13000,o)!,/CAJAS/);assert.doesNotMatch(tutorialHint(13000,{...o,items:false})!,/CAJAS/)
  assert.equal(tutorialHint(TUTORIAL_MS,o),null)
  for(let t=0;t<TUTORIAL_MS;t+=500)assert.ok(tutorialHint(t,o)!.length<=48,'one short line')
})
