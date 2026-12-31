import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CUPS, NEW_CAREER, SHOP_PRICE, buyCosmetic, buyUpgrade, nextEvent, normalizeCareer, recordCareerRace, startCup, upgradeCost } from '../src/arcade/kart/career.ts'
import { createRace, cpuInput, RIVALS, startRace, stepRace } from '../src/arcade/kart/engine.ts'
import { kartStats, DEFAULT_BUILD } from '../src/arcade/kart/garage.ts'

test('Career cups get faster and only a podium opens the next one',()=>{
  for(let i=1;i<CUPS.length;i++){assert.ok(CUPS[i].pace>CUPS[i-1].pace);assert.ok(CUPS[i].pay>CUPS[i-1].pay)}
  let c=startCup(NEW_CAREER,0);assert.equal(startCup(NEW_CAREER,1),NEW_CAREER,'locked cups cannot start')
  assert.deepEqual(nextEvent(c).track,'dock')
  // Last in every race: no podium, the next cup stays shut.
  for(let i=0;i<CUPS[0].events.length;i++)c=recordCareerRace(c,[1,2,3,0]).career
  assert.equal(c.active,null);assert.equal(c.unlocked,0);assert.equal(c.fichas,180)
  // Win them all: champion, bonus, reward, next cup open.
  c=startCup(c,0);let last
  for(let i=0;i<CUPS[0].events.length;i++){last=recordCareerRace(c,[0,1,2,3]);c=last.career}
  assert.equal(last!.outcome.champion,true);assert.equal(last!.outcome.reward,CUPS[0].reward);assert.equal(last!.outcome.unlockedCup,CUPS[1].name)
  assert.equal(c.unlocked,1);assert.deepEqual(c.won,['bronce']);assert.equal(c.fichas,180+900+250)
  c=startCup(c,0);for(let i=0;i<3;i++){last=recordCareerRace(c,[0,1,2,3]);c=last.career}
  assert.equal(last!.outcome.reward,undefined,'a cup reward is only announced once')
})

test('Workshop levels cost FICHAS, cap at four and make the kart better',()=>{
  let c={...NEW_CAREER,fichas:300}
  assert.equal(buyUpgrade({...c,fichas:100},'engine').tune.engine,0,'not enough FICHAS')
  c=buyUpgrade(c,'engine');assert.equal(c.tune.engine,1);assert.equal(c.fichas,100)
  c={...c,fichas:99999};for(let i=0;i<6;i++)c=buyUpgrade(c,'engine');assert.equal(c.tune.engine,4);assert.equal(upgradeCost(c,'engine'),null)
  const base=kartStats(DEFAULT_BUILD),tuned=kartStats(DEFAULT_BUILD,{engine:4,turbo:4,grip:4,armor:4})
  for(const k of ['speed','acceleration','grip','durability','boost','boostTime'] as const)assert.ok(tuned[k]>base[k],k)
  assert.deepEqual(normalizeCareer({fichas:-5,tune:{engine:9},active:{cup:3,event:0,points:[0,0,0,0]}}),NEW_CAREER,'corrupt or locked saves reset')
})

test('The last cup is out of reach without the workshop',()=>{
  const run=(lv:number)=>{const tune={engine:lv,turbo:lv,grip:lv,armor:lv};let s=startRace(createRace('career','dock',[],false,{tune,cpuPace:CUPS[3].pace}))
    for(let f=0;f<14000&&s.cars.some(c=>c.finishedAt===null)&&s.elapsed<170000;f++){s={...s,phase:'playing'};s=stepRace(s,s.cars.map(c=>c.id===0?cpuInput(s,c,RIVALS[0].style):cpuInput(s,c)),1000/60)}
    const crew=s.cars.slice(1).map(c=>c.finishedAt??1e9).sort((a,b)=>a-b);return {time:s.cars[0].finishedAt!,place:1+crew.filter(t=>t<s.cars[0].finishedAt!).length}}
  const stock=run(0),full=run(4);assert.ok(full.time<stock.time-1500,`full workshop ${full.time} vs stock ${stock.time}`);assert.ok(full.place<=2&&full.place<stock.place,`a maxed kart climbs from the back to the top two: ${full.place} vs stock ${stock.place}`)
})

test('COPA DE LA NOCHE runs every race at night, after the DANZ podium',()=>{
  const night=CUPS.findIndex(c=>c.id==='noche');assert.equal(night,CUPS.length-1)
  assert.ok(CUPS[night].events.length===5&&CUPS[night].venue==='night')
  assert.ok(CUPS.slice(0,night).every(c=>c.venue===undefined),'other cups keep the chosen time of day')
  let c={...NEW_CAREER,unlocked:night-1};c=startCup(c,night-1);let last
  for(let i=0;i<CUPS[night-1].events.length;i++){last=recordCareerRace(c,[0,1,2,3]);c=last.career}
  assert.equal(last!.outcome.unlockedCup,'COPA DE LA NOCHE');c=startCup(c,night)
  for(let i=0;i<5;i++){assert.equal(nextEvent(c).venue,'night');c=recordCareerRace(c,[0,1,2,3]).career}
  assert.deepEqual(c.won,['danz','noche'])
  const tune={engine:4,turbo:4,grip:4,armor:4};let s=startRace(createRace('career','ocho',[],false,{tune,cpuPace:CUPS[night].pace}))
  for(let f=0;f<14000&&s.cars.some(x=>x.finishedAt===null)&&s.elapsed<170000;f++){s={...s,phase:'playing'};s=stepRace(s,[cpuInput(s,s.cars[0],RIVALS[0].style)],1000/60)}
  // v10: the top cup asks for drifting as well as the full workshop.
  assert.ok(s.cars.slice(1).filter(x=>x.finishedAt!==null&&x.finishedAt<s.cars[0].finishedAt!).length<=1,'a maxed kart, from the back, finishes in the top two at night')
})
test('v13: stars keep the best cup result, the shop sells a cosmetic once and corrupt entries are dropped',()=>{
  let c={...NEW_CAREER,unlocked:0};c=startCup(c,0)
  for(let i=0;i<CUPS[0].events.length;i++)c=recordCareerRace(c,[1,0,2,3]).career
  assert.equal(c.stars.bronce,2,'2nd in the cup is two stars');assert.equal(c.unlocked,1,'2nd opens the next cup')
  c=startCup(c,0);for(let i=0;i<CUPS[0].events.length;i++)c=recordCareerRace(c,[2,3,1,0]).career
  assert.equal(c.stars.bronce,2,'a worse run keeps the best');assert.equal(c.unlocked,1)
  const rich={...c,fichas:SHOP_PRICE+10},once=buyCosmetic(rich,'livery:llamas')
  assert.equal(once.fichas,10);assert.deepEqual(once.bought,['livery:llamas']);assert.equal(buyCosmetic(once,'livery:llamas'),once);assert.equal(buyCosmetic({...c,fichas:5},'glow:#2fd3e0').bought.length,0)
  const back=normalizeCareer({...once,stars:{bronce:2,oro:9,nada:3},bought:['livery:llamas',7,'<script>']})
  assert.deepEqual(back.stars,{bronce:2});assert.deepEqual(back.bought,['livery:llamas'])
})
