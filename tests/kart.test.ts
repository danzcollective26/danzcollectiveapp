import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lapsOf, createRace, locate, slopeAt, startRace, pauseRace, stepRace, cpuInput, TRACKS, REVERSE_TRACKS, courseOf, hazardState, pitPoint, padAt, trackPoint, NO_INPUT, projectTrack, updateCheckpoint, ROAD_WIDTH, KART_RADIUS, RACE_LAPS, raceOrder, RIVALS, trafficLane, PLAIN, type RivalStyle, type Car, type Race, type TrackId, type KartInput } from '../src/arcade/kart/engine.ts'

const GAS:KartInput={...NO_INPUT,throttle:1}
function advance(s:Race,time:number,frame:number,input:KartInput=GAS){let remaining=time;while(remaining>0){const dt=Math.min(remaining,frame);s=stepRace(s,[input,input],dt);remaining-=dt}return s}
test('Full-width roads leave clearance through bends and between separate sections',()=>{
  for(const track of [...Object.values(TRACKS),...Object.values(REVERSE_TRACKS)])for(let i=0;i<track.points.length;i++){
    const a=track.points[(i-1+track.points.length)%track.points.length],b=track.points[i],c=track.points[(i+1)%track.points.length]
    const cross=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))
    if(cross>1e-8){
      const radius=Math.hypot(a.x-b.x,a.y-b.y)*Math.hypot(b.x-c.x,b.y-c.y)*Math.hypot(a.x-c.x,a.y-c.y)/(2*cross)
      assert.ok(radius>ROAD_WIDTH/2+13,`${track.id}: inner curb must not fold over`)
    }
    for(let j=i+1;j<track.points.length;j++){
      const arc=Math.min(track.lengths[j]-track.lengths[i],track.length-(track.lengths[j]-track.lengths[i]))
      // EL OCHO's bridge: one road passes over the other, so only same-level sections must stay apart.
      if(arc>ROAD_WIDTH*2&&Math.abs(track.z[i]-track.z[j])<20)assert.ok(Math.hypot(b.x-track.points[j].x,b.y-track.points[j].y)>ROAD_WIDTH+26,`${track.id}: separate barriers must not intersect`)
    }
  }
})
test('Kart countdown and pause never move the grid or consume race time',()=>{
  const s=startRace(createRace('duel')),counting=stepRace(s,[NO_INPUT],1500)
  // Catch-up is capped to 250 ms so a suspended tab cannot skip the start.
  assert.equal(counting.countdown,2750);assert.equal(counting.elapsed,0);assert.deepEqual(counting.cars,s.cars)
  const paused=pauseRace(counting);assert.equal(stepRace(paused,[NO_INPUT],250),paused)
  assert.equal(startRace(paused).phase,'countdown')
})
test('Kart physics is independent of 16, 33 and 50 ms render cadence',()=>{
  const states=[16,33,50].map(dt=>advance(startRace(createRace('time')),9000,dt))
  for(const state of states){assert.ok(Math.abs(state.elapsed-6000)<.001);assert.ok(Math.abs(state.cars[0].x-states[0].cars[0].x)<.001);assert.ok(Math.abs(state.cars[0].y-states[0].cars[0].y)<.001)}
})
for(const reverse of [false,true])for(const id of Object.keys(TRACKS) as TrackId[])test(`A complete race is possible on ${id}${reverse?' in reverse':''}`,()=>{
  let s=startRace(createRace('race',id,[],reverse)),frames=0
  while(s.phase!=='finished'&&frames++<18000)s=stepRace(s,s.phase==='countdown'?[NO_INPUT]:s.cars.map(c=>cpuInput(s,c)),1000/60)
  assert.equal(s.phase,'finished');assert.equal(s.cars[0].laps,lapsOf(s));assert.ok(s.elapsed<150000)
  assert.ok(s.cars.slice(1).every(c=>c.laps>=1))
  // On the road or on its ATAJO (LA ZURDA takes it with a turbo).
  for(const car of s.cars.filter(c=>c.pit===null)){const at=locate(courseOf(s),car,car.progress);assert.ok(at.distance<=at.edge+.001)}
})
test('A stationary steering input cannot farm laps or leave the road',()=>{
  const initial=createRace('time'),s=advance(startRace(initial),30000,33,NO_INPUT)
  assert.equal(s.cars[0].laps,0)
  assert.equal(s.cars[0].x,initial.cars[0].x);assert.equal(s.cars[0].y,initial.cars[0].y)
  assert.ok(projectTrack(TRACKS.dock,s.cars[0]).distance<=ROAD_WIDTH/2-KART_RADIUS+.001)
})
test('Ordered checkpoints reject reversing over start and teleporting',()=>{
  let car=createRace('time').cars[0]
  for(let i=0;i<20;i++){car=updateCheckpoint(car,.99,100);car=updateCheckpoint(car,.01,200)}
  assert.equal(car.laps,0);assert.equal(car.checkpoint,1)
  car=updateCheckpoint(car,.4,300);car=updateCheckpoint(car,.8,400);car=updateCheckpoint(car,.01,500)
  assert.equal(car.laps,0)
})
test('Drifting charges through a corner and releasing creates a finite boost',()=>{
  let s=advance(startRace(createRace('time')),3000,20),frames=0
  while(s.cars[0].charge<.4&&frames++<1800){const input={...cpuInput(s,s.cars[0]),drift:true};s=stepRace(s,[input],1000/60)}
  assert.ok(s.cars[0].charge>=.4,'driver reaches a charged corner')
  s=stepRace(s,[{...cpuInput(s,s.cars[0]),drift:false}],1000/60)
  assert.ok(s.cars[0].boosting>.5);assert.equal(s.cars[0].charge,0)
  s=advance(s,2500,20);assert.equal(s.cars[0].boosting,0)
})
test('Two local players receive independent commands and braking reduces speed',()=>{
  let s=advance(startRace(createRace('duel')),4000,20)
  const before=s.cars[0].speed
  s=stepRace(s,[{turn:-1,brake:true,drift:false},{turn:1,brake:false,drift:false}],200)
  assert.ok(s.cars[0].speed<before);assert.notEqual(s.cars[0].angle,s.cars[1].angle)
  assert.equal(stepRace(s,[NO_INPUT],Number.NaN),s)
})

test('Drift tiers: a longer charge gives a longer boost (blue < orange < purple)', async () => {
  const { driftTier, DRIFT_TIERS } = await import('../src/arcade/kart/engine.ts')
  assert.equal(driftTier(0), 0); assert.equal(driftTier(DRIFT_TIERS[0] - .01), 0)
  assert.equal(driftTier(DRIFT_TIERS[0]), 1); assert.equal(driftTier(.8), 2); assert.equal(driftTier(1), 3)
  const boostAfter = (charge: number) => {
    let s = startRace(createRace('race', 'dock'))
    s = { ...s, phase: 'playing', cars: s.cars.map((car, i) => i === 0 ? { ...car, drifting: true, charge, speed: 150 } : car) }
    return stepRace(s, [{ turn: 0, drift: false, brake: false, throttle: 1 }], 1000 / 60).cars[0].boosting
  }
  const [blue, orange, purple] = [boostAfter(.4), boostAfter(.8), boostAfter(1)]
  assert.ok(blue > .5 && orange > blue && purple > orange, `boosts ${blue} ${orange} ${purple}`)
  assert.equal(boostAfter(.2), 0)
})
const onPad=(id:TrackId,kind:string)=>{const track=TRACKS[id],pad=track.pads.find(p=>p.kind===kind)!,p=trackPoint(track,pad.at);return {pad,x:p.x-Math.sin(p.angle)*pad.offset,y:p.y+Math.cos(p.angle)*pad.offset,angle:p.angle}}
const placed=(id:TrackId,kind:string,speed=150)=>{const s:Race={...createRace('time',id),phase:'playing',countdown:0},{pad,...at}=onPad(id,kind);s.cars[0]={...s.cars[0],...at,progress:pad.at,distance:pad.at,speed};return s}
test('Every circuit has its own signature pads, away from the start grid and pit lane',()=>{
  const signatures=new Set<string>()
  for(const track of Object.values(TRACKS)){
    assert.ok(track.pads.length>=3,`${track.id} needs pads`);signatures.add(track.pads.map(p=>p.kind).sort().join())
    for(const pad of track.pads){assert.ok(pad.at>.17&&pad.at<.98);assert.ok(Math.abs(pad.offset)+pad.width/2<=ROAD_WIDTH/2+.001)}
  }
  assert.ok(signatures.size>=4,'circuits must not share the same mix of pads')
})
test('Turbo pads boost, sand slows, puddles cut grip and platters push the kart sideways',()=>{
  assert.equal(padAt(TRACKS.speedway,onPad('speedway','boost'))?.kind,'boost')
  assert.ok(stepRace(placed('speedway','boost'),[GAS],100).cars[0].boosting>0)
  const offPad=(s:Race)=>{const c=s.cars[0],p=trackPoint(TRACKS[s.track],c.progress+.03);return {...s,cars:[{...c,x:p.x,y:p.y,angle:p.angle,progress:c.progress+.03}]}}
  const sand=placed('terraza','rough',190)
  assert.ok(stepRace(sand,[GAS],300).cars[0].speed<stepRace(offPad(sand),[GAS],300).cars[0].speed-10,'sand drags the kart')
  const turn={...GAS,turn:1},wet=placed('dock','slick'),dry=offPad(wet)
  const turned=(s:Race)=>Math.abs(stepRace(s,[turn],150).cars[0].angle-s.cars[0].angle)
  assert.ok(turned(wet)<turned(dry)*.75,'a puddle turns less than dry asphalt')
  const spin=placed('vinilo','spin'),moved=stepRace(spin,[GAS],300).cars[0],still=stepRace(offPad(spin),[GAS],300).cars[0]
  const drift=(start:Race,end:{x:number;y:number})=>{const c=start.cars[0];return -(end.x-c.x)*Math.sin(c.angle)+(end.y-c.y)*Math.cos(c.angle)}
  assert.ok(drift(spin,moved)-drift(offPad(spin),still)>5,'the platter drags the kart across the road')
})

test('Reverse runs the same road the other way, with the service lane still outside the circuit',()=>{
  for(const id of Object.keys(TRACKS) as TrackId[]){
    const normal=TRACKS[id],reverse=REVERSE_TRACKS[id],start=trackPoint(reverse,0)
    assert.ok(Math.abs(normal.length-reverse.length)<1,'same road length')
    assert.ok(Math.cos(start.angle)>.9,`${id} reverse starts heading right along the main straight`)
    for(const track of [normal,reverse])assert.ok(pitPoint(track,.5).y>650,`${id}${track.reverse?' reverse':''} pit lane runs below the straight`)
    assert.equal(startRace(createRace('race',id,[],true)).reverse,true)
  }
})
test('Every circuit has one live hazard of its own, in both directions',()=>{
  const kinds=new Set<string>()
  for(const track of [...Object.values(TRACKS),...Object.values(REVERSE_TRACKS)]){
    assert.ok(track.hazards.length>=1,`${track.id}${track.reverse?' reverse':''} needs a hazard`)
    for(const h of track.hazards){assert.ok(h.at>.19&&h.at<.96);for(const pad of track.pads)assert.ok(Math.abs(((h.at-pad.at+1.5)%1)-.5)>.03,'hazards never sit on a pad')}
    kinds.add(track.hazards[0].kind)
  }
  assert.equal(kinds.size,5,'five circuits, five different hazards')
  const arm=TRACKS.vinilo.hazards[0],states=Array.from({length:40},(_,n)=>hazardState(TRACKS.vinilo,arm,n*arm.period*25))
  assert.ok(states.some(s=>s.active)&&states.some(s=>!s.active),'the tonearm sweeps in and parks again')
})
const atHazard=(id:TrackId,elapsed:number,lateral=0,speed=160)=>{const track=TRACKS[id],h=track.hazards[0],p=trackPoint(track,h.at-30/track.length);const s:Race={...createRace('time',id),phase:'playing',countdown:0,elapsed};s.cars[0]={...s.cars[0],x:p.x-Math.sin(p.angle)*lateral,y:p.y+Math.cos(p.angle)*lateral,angle:p.angle,progress:h.at-30/track.length,distance:h.at,speed};return s}
test('Hazards bite: the forklift blocks, CO2 jets slow, sprinklers cut grip',()=>{
  const fork=TRACKS.dock.hazards[0],across=fork.period*250
  const state=hazardState(TRACKS.dock,fork,across);assert.ok(state.active&&Math.abs(state.lateral)<10,'a quarter-cycle in, the forklift is mid-road')
  const blocked=stepRace(atHazard('dock',across,state.lateral),[GAS],400).cars[0],clear=stepRace(atHazard('dock',0,0),[GAS],400).cars[0]
  assert.ok(blocked.speed<clear.speed-40,'hitting the forklift costs speed');assert.ok(blocked.impacts>0)
  const jet=TRACKS.backstage.hazards[0],on=stepRace(atHazard('backstage',jet.phase<.01?0:(1-jet.phase)*jet.period*1000),[GAS],500).cars[0]
  const off=stepRace(atHazard('backstage',(1-jet.phase+.5)%1*jet.period*1000),[GAS],500).cars[0]
  assert.ok(on.speed<off.speed-15,'a firing CO2 jet slows the kart')
  const water=TRACKS.terraza.hazards[0],turn={...GAS,turn:1},wet=atHazard('terraza',(1-water.phase)%1*water.period*1000+50,0,150),dry=atHazard('terraza',(1-water.phase+.6)%1*water.period*1000,0,150)
  const turned=(s:Race)=>{const n=placedOn(s);return Math.abs(stepRace(n,[turn],150).cars[0].angle-n.cars[0].angle)}
  assert.ok(turned(wet)<turned(dry)*.75,'a running sprinkler turns less than dry asphalt')
})
const placedOn=(s:Race)=>{const track=courseOf(s),h=track.hazards[0],p=trackPoint(track,h.at);return {...s,cars:[{...s.cars[0],x:p.x,y:p.y,angle:p.angle,progress:h.at}]}}
test('EL OCHO: a kart on the bridge stays on the bridge and never touches karts underneath',()=>{
  const track=TRACKS.ocho,up=track.z.indexOf(Math.max(...track.z)),at=track.lengths[up]/track.length
  const top=trackPoint(track,at),crossing=locate(track,top,at)
  assert.ok(crossing.z>30,'the deck is raised');assert.ok(Math.abs(crossing.progress-at)<.01,'the hint keeps the kart on its own level')
  const under=projectTrack(track,top,at+.5);assert.ok(Math.abs(((under.progress-at+1.5)%1)-.5)>.3,'the road below is a different part of the lap')
  // Two karts on the same x/y but at different heights do not collide.
  let s:Race={...createRace('duel','ocho'),phase:'playing',countdown:0}
  const below=(at+.5)%1,low=trackPoint(track,below)
  s.cars[0]={...s.cars[0],x:top.x,y:top.y,angle:top.angle,progress:at,z:40,speed:120};s.cars[1]={...s.cars[1],x:low.x+4,y:low.y,angle:low.angle,progress:below,z:0,speed:120}
  s=stepRace(s,[GAS,GAS],1000/60)
  assert.equal(s.cars[0].impacts+s.cars[1].impacts,0);assert.ok((s.cars[0].z??0)>30&&(s.cars[1].z??0)<5)
})
test('ATAJOS: every circuit but EL OCHO has one, gravel slows without a turbo and progress keeps counting',()=>{
  for(const track of [...Object.values(TRACKS),...Object.values(REVERSE_TRACKS)]){
    if(track.id==='ocho'){assert.equal(track.shortcut,null);continue}
    const sc=track.shortcut!;assert.ok(sc,`${track.id} needs an ATAJO`);assert.ok(sc.length<sc.span*track.length*(sc.surface==='gravel'?.8:.95),`${track.id}: the ATAJO is shorter than the road it skips`)
    const mid=sc.points[Math.floor(sc.points.length/2)],where=locate(track,mid,sc.from+sc.span/2)
    assert.ok(where.shortcut&&where.distance<1);assert.ok(Math.abs(((where.progress-(sc.from+sc.span/2)+1.5)%1)-.5)<sc.span*.3)
    assert.equal(where.gravel,sc.surface==='gravel')
  }
  const track=TRACKS.dock,sc=track.shortcut!,i=Math.floor(sc.points.length/2),a=sc.points[i],b=sc.points[i+1],angle=Math.atan2(b.y-a.y,b.x-a.x),progress=locate(track,a,sc.from+sc.span/2).progress
  const run=(boosting:number)=>{let s:Race={...createRace('time','dock'),phase:'playing',countdown:0};s.cars[0]={...s.cars[0],x:a.x,y:a.y,angle,progress,distance:progress,speed:150,boosting};return advance(s,400,1000/120).cars[0].speed}
  assert.ok(run(0)<run(1),'a turbo carries you over the gravel')
})
test('LA CUESTA: climbing costs speed and the descent gives it back',()=>{
  const track=TRACKS.cuesta,climb=[...Array(100).keys()].map(n=>n/100).find(t=>slopeAt(track,t)>.12)!,drop=[...Array(100).keys()].map(n=>n/100).find(t=>slopeAt(track,t)<-.12)!
  assert.ok(climb!==undefined&&drop!==undefined)
  const top=(t:number)=>{const p=trackPoint(track,t);let s:Race={...createRace('time','cuesta'),phase:'playing',countdown:0};s.cars[0]={...s.cars[0],x:p.x,y:p.y,angle:p.angle,progress:t,distance:t,speed:150};return advance(s,250,1000/120).cars[0].speed}
  assert.ok(top(climb)<top(drop))
})

test('SALIDA PERFECTA: gas just before green boosts, too early does not',async()=>{
  const { createRace, startRace, stepRace, NO_INPUT, LAUNCH_WINDOW } = await import('../src/arcade/kart/engine.ts')
  const run=(pressAt:number)=>{let s=startRace(createRace('time','dock',[],false));const t=1000/60
    while(s.phase==='countdown'){const gas=s.countdown<=pressAt;s=stepRace(s,[{...NO_INPUT,throttle:gas?1:0}],t)}
    return s.cars[0]}
  const perfect=run(LAUNCH_WINDOW-100),early=run(2800),none=run(-1)
  assert.equal(perfect.launch,'perfect');assert.ok(perfect.boosting>0)
  assert.equal(early.launch,'early');assert.equal(early.boosting,0)
  assert.equal(none.launch,undefined)
})

test('RIVALES: each crew driver has a name and a style of their own',async()=>{
  const { RIVALS, racerName } = await import('../src/arcade/kart/engine.ts')
  assert.deepEqual(RIVALS.map(r=>r.name),['MOMO','TITO PIT','LA ZURDA']);assert.equal(racerName('race',2),'TITO PIT');assert.equal(racerName('duel',1),'P2');assert.equal(racerName('race',0),'TÚ');assert.equal(racerName('duel',0),'P1')
  // MOMO drifts a big bend; TITO PIT keeps the inside line; LA ZURDA dives into the ATAJO with a turbo.
  const track=TRACKS.dock;let t=0;for(let u=.2;u<.95;u+=.002){const a=trackPoint(track,u-.012),b=trackPoint(track,u+.012);if(Math.abs(Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle)))>.4){t=u-.03;break}}
  const at=(id:number,extra:object={})=>{const s=createRace('race','dock'),p=trackPoint(track,t);s.cars[id]={...s.cars[id],x:p.x,y:p.y,angle:p.angle,progress:t,speed:150,...extra};return cpuInput({...s,phase:'playing'},s.cars[id])}
  assert.equal(at(1).drift,true);assert.equal(at(2).drift,false)
  const sc=track.shortcut!,start=trackPoint(track,sc.from)
  const zurda=(boosting:number)=>{const s=createRace('race','dock');s.cars[3]={...s.cars[3],x:sc.points[2].x,y:sc.points[2].y,angle:Math.atan2(sc.points[8].y-sc.points[2].y,sc.points[8].x-sc.points[2].x),progress:sc.from+.002,speed:150,boosting};return cpuInput({...s,phase:'playing'},s.cars[3])}
  assert.ok(Math.abs(zurda(1).turn)<.6,'with a turbo she follows the ATAJO');assert.ok(start)
})
test('OBJETOS: boxes give an item, TURBO boosts, ESCUDO soaks a hit and a CHARCO spins the next kart',async()=>{
  const { boxPoint, rollItem } = await import('../src/arcade/kart/engine.ts')
  for(const track of [...Object.values(TRACKS),...Object.values(REVERSE_TRACKS)]){assert.ok(track.boxes.length>=3,`${track.id} has boxes`);for(const b of track.boxes){const p=boxPoint(track,b);assert.ok(projectTrack(track,p).distance<ROAD_WIDTH/2)}}
  assert.equal(createRace('time','dock').items,undefined);assert.equal(createRace('career','dock').items,true);assert.equal(createRace('race','dock').items,true)
  assert.equal(startRace({...createRace('race','dock'),items:false}).items,false,'switched off stays off')
  // The leader rarely gets a turbo, last place mostly does.
  const share=(rank:number)=>[...Array(400).keys()].filter(n=>rollItem(rank,4,n)==='turbo').length
  assert.ok(share(3)>share(0)+100)
  assert.ok([...Array(400).keys()].filter(n=>rollItem(0,4,n)==='escudo').length<120,'the leader seldom gets a shield')
  const track=TRACKS.dock,box=track.boxes[1],p=boxPoint(track,box),t=box.at
  let s:Race={...createRace('race','dock'),phase:'playing',countdown:0}
  const pose=(extra:object)=>({...s.cars[0],x:p.x,y:p.y,angle:trackPoint(track,t).angle,progress:t,distance:t,speed:100,...extra})
  s.cars=[pose({}),...s.cars.slice(1).map(c=>({...c,finishedAt:1}))]
  s=stepRace(s,[NO_INPUT],10);assert.ok(s.cars[0].item,'driving through a box gives an item');assert.ok(s.boxes![1]>s.elapsed,'the box respawns later')
  const use=(item:'turbo'|'escudo'|'charco')=>{let r:Race={...s,cars:[{...s.cars[0],item,itemHeld:false,boosting:0},...s.cars.slice(1)]};r=stepRace(r,[{...NO_INPUT,item:true}],10);return r}
  assert.ok(use('turbo').cars[0].boosting>.5);assert.ok((use('escudo').cars[0].shield??0)>5)
  const oiled=use('charco');assert.equal(oiled.drops!.length,1)
  const victim=(shield:number)=>{const d=oiled.drops![0];const r:Race={...oiled,cars:[oiled.cars[0],{...oiled.cars[1],finishedAt:null,x:d.x,y:d.y,speed:150,shield,progress:t,distance:t},...oiled.cars.slice(2)]};return stepRace(r,[NO_INPUT],10)}
  const hit=victim(0);assert.ok(hit.cars[1].speed<90,'the CHARCO spins you');assert.equal(hit.drops!.length,0)
  const safe=victim(3);assert.ok(safe.cars[1].speed>120,'a shield soaks it');assert.equal(safe.cars[1].shield,0)
})

test('ONDA: hits the nearest kart ahead, a shield soaks it, and only the back of the pack gets it',async()=>{
  const { rollItem, ondaTarget } = await import('../src/arcade/kart/engine.ts')
  const onda=(rank:number)=>[...Array(400).keys()].filter(n=>rollItem(rank,4,n)==='onda').length
  assert.equal(onda(0),0,'the leader never gets an ONDA');assert.ok(onda(3)>80)
  const track=TRACKS.dock,at=(u:number)=>{const p=trackPoint(track,u);return {x:p.x,y:p.y,angle:p.angle,progress:u,distance:u,speed:150}}
  let s:Race={...createRace('race','dock'),phase:'playing',countdown:0}
  s.cars=[{...s.cars[0],...at(.3),item:'onda',itemHeld:false},{...s.cars[1],...at(.4)},{...s.cars[2],...at(.36)},{...s.cars[3],...at(.7)}]
  assert.equal(ondaTarget(s,s.cars[0]),2,'nearest ahead');assert.equal(ondaTarget(s,s.cars[3]),null,'nobody within a fifth of a lap')
  const hit=stepRace(s,[{...NO_INPUT,item:true}],10)
  assert.ok(hit.cars[2].speed<100);assert.equal(hit.cars[2].wavedBy,0);assert.equal(hit.cars[0].item,null)
  const shielded=stepRace({...s,cars:s.cars.map(c=>c.id===2?{...c,shield:3}:c)},[{...NO_INPUT,item:true}],10)
  assert.ok(shielded.cars[2].speed>120);assert.equal(shielded.cars[2].shield,0)
})
test('REBUFO: tucked in behind another kart you gain speed; alone you do not',()=>{
  const track=TRACKS.speedway;let u=0
  for(let v=.05;v<.95;v+=.005){const a=trackPoint(track,v),b=trackPoint(track,v+.04);if(Math.abs(Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle)))<.02){u=v;break}}
  const p=trackPoint(track,u),q=trackPoint(track,u+70/track.length)
  const run=(lead:boolean)=>{let s:Race={...createRace('duel','speedway'),phase:'playing',countdown:0}
    s.cars=[{...s.cars[0],x:p.x,y:p.y,angle:p.angle,progress:u,distance:u,speed:150},{...s.cars[1],...(lead?{x:q.x,y:q.y,angle:q.angle,progress:u+70/track.length,distance:u+70/track.length}:{x:p.x,y:p.y,progress:u,distance:u,finishedAt:1}),speed:150}]
    for(let i=0;i<60;i++)s=stepRace(s,[GAS,lead?GAS:NO_INPUT],1000/60)
    return s.cars[0]}
  const tucked=run(true),alone=run(false)
  assert.ok((tucked.draft??0)>.5,'the draft builds');assert.equal(alone.draft??0,0);assert.ok(tucked.speed>alone.speed+3)
})
test('A jumped start stalls the engine for a moment, then you can go',async()=>{
  const { LAUNCH_WINDOW } = await import('../src/arcade/kart/engine.ts')
  let s=startRace(createRace('time','dock',[],false));while(s.phase==='countdown')s=stepRace(s,[GAS],1000/60)
  assert.ok((s.cars[0].stall??0)>.5);const stalled=s.cars[0].speed
  for(let i=0;i<20;i++)s=stepRace(s,[GAS],1000/60);assert.ok(s.cars[0].speed<=stalled+1,'no drive while stalled')
  for(let i=0;i<60;i++)s=stepRace(s,[GAS],1000/60);assert.equal(s.cars[0].stall,0);assert.ok(s.cars[0].speed>40)
  assert.ok(LAUNCH_WINDOW<1500)
})
test('RETO DEL DÍA: one setup per local day, stable, and today keeps only its own best',async()=>{
  const { dailyChallenge, isDaily, saveDailyBest, readDailyBest } = await import('../src/arcade/kart/daily.ts')
  const a=dailyChallenge(new Date(2026,11,20,9)),b=dailyChallenge(new Date(2026,11,20,23)),days=[...Array(30).keys()].map(n=>dailyChallenge(new Date(2026,0,1+n)))
  assert.deepEqual(a,b);assert.equal(a.key,'2026-12-20');assert.ok(TRACKS[a.track])
  assert.ok(new Set(days.map(d=>d.track)).size>=4,'the circuits rotate');assert.ok(days.some(d=>d.reverse)&&days.some(d=>!d.reverse))
  assert.ok(isDaily(a,{mode:'time',track:a.track,reverse:a.reverse},a.venue));assert.ok(!isDaily(a,{mode:'race',track:a.track,reverse:a.reverse},a.venue))
  const store=new Map<string,string>();(globalThis as {localStorage?:unknown}).localStorage={getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v)}
  assert.equal(readDailyBest(a.key),null);assert.ok(saveDailyBest(a.key,50000));assert.ok(!saveDailyBest(a.key,51000));assert.ok(saveDailyBest(a.key,48000))
  assert.equal(readDailyBest(a.key),48000);assert.equal(readDailyBest('2026-12-21'),null,'a new day starts clean')
  delete (globalThis as {localStorage?:unknown}).localStorage
})
test('RESUMEN: a race counts drift turbos, overtakes and items for P1',async()=>{
  const { trackStats, statLines, NO_STATS } = await import('../src/arcade/kart/stats.ts')
  const base:Race={...createRace('race','dock'),phase:'playing',countdown:0}
  const car=(extra:object)=>({...base,cars:[{...base.cars[0],...extra},...base.cars.slice(1).map(c=>({...c,distance:.5}))]})
  let st=trackStats(NO_STATS,car({drifting:true,charge:1,boosting:0}),car({drifting:false,charge:0,boosting:1}))
  assert.equal(st.turbos,1);assert.equal(st.bestTier,3)
  st=trackStats(st,car({item:'turbo'}),car({item:null}));assert.equal(st.items,1)
  const behind=car({distance:.1}),ahead=car({distance:.9});st=trackStats(st,behind,ahead);assert.ok(st.overtakes>=1)
  assert.deepEqual(trackStats(st,{...behind,phase:'paused'},ahead),st,'nothing counts while paused')
  const lines=statLines(st,12345,ms=>`${ms}`,true);assert.ok(lines[0].includes('12345'));assert.ok(lines.includes('CHISPA MORADA'))
})
test('VIBRACIÓN: P1 feels hits, drift turbos and a win; never in DUELO',async()=>{
  const { hapticFor } = await import('../src/arcade/kart/haptics.ts')
  const base:Race={...createRace('race','dock'),phase:'playing',countdown:0}
  const car=(extra:object,s:Race=base)=>({...s,cars:[{...s.cars[0],...extra},...s.cars.slice(1)]})
  assert.equal(hapticFor(car({impacts:0}),car({impacts:1})),45)
  assert.deepEqual(hapticFor(car({}),car({waved:500})),[60,40,60])
  assert.ok(Number(hapticFor(car({drifting:true,charge:1}),car({drifting:false,boosting:1})))>30)
  assert.equal(hapticFor(car({}),car({})),null)
  const duel:Race={...createRace('duel','dock'),phase:'playing',countdown:0}
  assert.equal(hapticFor(car({impacts:0},duel),car({impacts:1},duel)),null)
})

// v10 DERRAPE: two simulated drivers on the same centre line. One only steers; the other also drifts the bends.
const steerTo=(s:Race)=>{const c=s.cars[0],t=courseOf(s),p=trackPoint(t,c.progress+(46+c.speed*.15)/t.length);return Math.max(-1,Math.min(1,1.85*Math.atan2(Math.sin(Math.atan2(p.y-c.y,p.x-c.x)-c.angle),Math.cos(Math.atan2(p.y-c.y,p.x-c.x)-c.angle))))}
const bendNear=(s:Race)=>{const c=s.cars[0],t=courseOf(s),u=c.progress+50/t.length,a=trackPoint(t,u-55/t.length).angle,b=trackPoint(t,u+55/t.length).angle;return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
const lap3=(mode:'race'|'time',id:TrackId,reverse:boolean,drifts:boolean)=>{
  let s=startRace(createRace(mode,id,[],reverse)),on=false,frames=0
  while(s.phase!=='finished'&&frames++<6000){
    const turn=steerTo(s),bend=bendNear(s)
    if(drifts&&!on&&Math.abs(bend)>.45&&Math.abs(turn)>.2&&Math.sign(bend)===Math.sign(turn))on=true
    if(on&&Math.abs(bend)<.25)on=false
    s=stepRace(s,[s.phase==='countdown'?NO_INPUT:{...GAS,turn,drift:on}],1000/30)
  }
  return {time:s.cars[0].finishedAt??Infinity,place:raceOrder(s).findIndex(c=>c.id===0)+1}
}
test('DERRAPE pays: drifting the bends beats following the road on every circuit, by at least 5%',()=>{
  for(const id of Object.keys(TRACKS) as TrackId[]){const plain=lap3('time',id,false,false).time,drift=lap3('time',id,false,true).time;assert.ok(drift<plain*.95,`${id}: ${drift} vs ${plain}`)}
})
test('v14 Crew Race: you start at the back and a clean, drifting driver comes through the field',()=>{
  const grid=createRace('race','dock');assert.ok(grid.cars.slice(1).every(c=>c.distance>grid.cars[0].distance),'the crew lines up ahead of you')
  const place=(id:TrackId)=>{let s=startRace(createRace('race',id)),f=0
    while(s.phase!=='finished'&&f++<12000){const c=s.cars[0];let i=s.phase==='countdown'?NO_INPUT:cpuInput(s,c,RIVALS[0].style);if((c.health<.48||c.tires<.4)&&!c.pitRequested&&!c.pitHeld&&!c.pit)i={...i,pit:true};s=stepRace(s,[i],1000/60)}
    return raceOrder(s).findIndex(c=>c.id===0)+1}
  const places=(Object.keys(TRACKS) as TrackId[]).map(place),podiums=places.filter(p=>p<=3).length
  assert.ok(podiums>=4,`podiums from the back: ${places}`);assert.ok(places.some(p=>p<=2),`gains places somewhere: ${places}`)
})
test('v14 TRÁFICO: a slower kart on your line is passed on its open side; rubbing is free, ramming is not',()=>{
  const road=trackPoint(TRACKS.speedway,.3);let s:Race={...createRace('race','speedway'),phase:'playing',countdown:0}
  const me={...s.cars[1],x:road.x,y:road.y,angle:road.angle,speed:200},slow={...s.cars[2],x:road.x+Math.cos(road.angle)*60-Math.sin(road.angle)*8,y:road.y+Math.sin(road.angle)*60+Math.cos(road.angle)*8,angle:road.angle,speed:150}
  s={...s,cars:[{...s.cars[0],x:road.x-900,y:road.y-900},me,slow,{...s.cars[3],x:road.x-800,y:road.y-800}]}
  assert.ok(trafficLane(s,me)<-20,'goes round the right of a kart sitting slightly left');assert.equal(trafficLane({...s,cars:[s.cars[0],me]},me),0)
  const touch=stepRace({...s,cars:[{...s.cars[0],x:road.x,y:road.y,angle:road.angle,speed:180,progress:.3,distance:.3},{...s.cars[1],x:road.x+Math.cos(road.angle)*34,y:road.y+Math.sin(road.angle)*34,angle:road.angle,speed:150,progress:.3,distance:.3}]},[GAS,GAS],1000/120)
  assert.equal(touch.cars[0].impacts,0,'a 30 km/h nudge from behind costs nothing')
})
test('A drift locks to its side: easing the wheel keeps it and its charge, braking ends it',()=>{
  const road=trackPoint(TRACKS.speedway,.02);let s:Race={...createRace('time','speedway'),phase:'playing',countdown:0};s.cars[0]={...s.cars[0],x:road.x,y:road.y,angle:road.angle-.3,progress:.02,speed:170,steering:.8}
  s=stepRace(s,[{...GAS,turn:1,drift:true}],50);assert.equal(s.cars[0].drifting,true);assert.equal(s.cars[0].driftDir,1)
  const charge=s.cars[0].charge
  s=stepRace(s,[{...GAS,turn:-.4,drift:true}],150);assert.equal(s.cars[0].drifting,true);assert.equal(s.cars[0].driftDir,1);assert.ok(s.cars[0].charge>charge)
  s=stepRace(s,[{...GAS,brake:true,drift:true}],50);assert.equal(s.cars[0].drifting,false);assert.equal(s.cars[0].driftDir,undefined);assert.equal(s.cars[0].charge,0)
})

test('Only EL OCHO and LA CUESTA pass over themselves, and the crossing sits on the lower road',async()=>{
  const { crossingOf, heightAt } = await import('../src/arcade/kart/engine.ts')
  for(const track of [...Object.values(TRACKS),...Object.values(REVERSE_TRACKS)]){
    const c=crossingOf(track);assert.equal(Boolean(c),track.id==='ocho'||track.id==='cuesta',track.id)
    if(c){assert.ok(c.deck-heightAt(track,c.at)>25);const p=trackPoint(track,c.at);assert.ok(Math.hypot(p.x-c.x,p.y-c.y)<40)}
  }
})

test('VINILOS: every record is on the road, adds top speed, comes back later and spills on a hard hit; time trials have none', async () => {
  const { boxPoint, DISC_MAX, DISC_RESPAWN, DISC_SPILL } = await import('../src/arcade/kart/engine.ts')
  for(const track of [...Object.values(TRACKS),...Object.values(REVERSE_TRACKS)]){assert.ok(track.discs.length>=12,`${track.id} has records`);for(const d of track.discs)assert.ok(projectTrack(track,boxPoint(track,d)).distance<ROAD_WIDTH/2-KART_RADIUS+1,`${track.id}: reachable`)}
  assert.equal(createRace('time').discs,undefined);assert.ok(createRace('career').discs)
  const off=createRace('race');assert.equal(startRace({...off,items:false}).discs,undefined)
  const track=TRACKS.dock,disc=track.discs[0],p=boxPoint(track,disc),at=trackPoint(track,disc.at)
  let s=startRace(createRace('duel','dock'));s={...s,phase:'playing',countdown:0,cars:s.cars.map((c,i)=>i?c:{...c,x:p.x,y:p.y,angle:at.angle,progress:disc.at,speed:0})}
  s=stepRace(s,[NO_INPUT,NO_INPUT],20)
  assert.equal(s.cars[0].discs,1);assert.ok(s.discs![0]>DISC_RESPAWN-50)
  s=stepRace(s,[NO_INPUT,NO_INPUT],200);assert.equal(s.cars[0].discs,1,'a taken record cannot be taken twice')
  const top=(discs:number)=>{let r=startRace(createRace('duel','speedway'));r={...r,phase:'playing',countdown:0,discs:r.discs!.map(()=>1e9),cars:r.cars.map((c,i)=>i?{...c,x:-900,y:-900}:{...c,discs})};let best=0;for(let n=0;n<60;n++){r=stepRace(r,[GAS,NO_INPUT],1000/60);best=Math.max(best,r.cars[0].speed)}return best}
  assert.ok(top(DISC_MAX)>top(0)*1.03,'a full bag is faster')
  const spilled=stepRace({...s,drops:[{x:s.cars[0].x,y:s.cars[0].y,z:0,until:1e9,owner:1}],cars:s.cars.map((c,i)=>i?c:{...c,discs:DISC_MAX})},[NO_INPUT,NO_INPUT],20)
  assert.equal(spilled.cars[0].discs,DISC_MAX-DISC_SPILL)
})
test('RALLY ISOMÉTRICA: stick up drives away from the camera, not north',async()=>{
  const { isometricVector, FOLLOW_OFFSET } = await import('../src/arcade/kart/camera.ts')
  const up=isometricVector({x:0,y:-1}),len=Math.hypot(FOLLOW_OFFSET.x,FOLLOW_OFFSET.z)
  assert.ok(Math.abs(up.x+FOLLOW_OFFSET.x/len)<1e-9&&Math.abs(up.y+FOLLOW_OFFSET.z/len)<1e-9)
  const right=isometricVector({x:1,y:0});assert.ok(Math.abs(right.x*up.x+right.y*up.y)<1e-9,'right stays at a right angle')
})
test('v14 RELAJADA: gas held through the lights never stalls the engine',()=>{
  const run=(easy:boolean)=>{let s:Race={...startRace(createRace('race','dock')),...(easy?{easy:true}:{})};for(let i=0;i<61;i++)s=stepRace(s,[GAS],1000/20);return s.cars[0]}
  assert.equal(run(false).launch,'early');assert.ok((run(false).stall??0)>0,'normal still stalls');assert.equal(run(true).stall??0,0)
})

test('v15 DERRAPE: drifting through the bends pays off on every circuit', () => {
  const lap = (track: TrackId, style: RivalStyle) => {
    let r = startRace(createRace('time', track, [], false, {})), t = 0
    while (r.phase !== 'finished' && t < 300000) {
      let input = cpuInput(r, { ...r.cars[0], id: 100 } as Car, style)
      if (r.phase === 'countdown') input = { ...NO_INPUT, throttle: r.countdown < 300 ? 1 : 0 }
      r = stepRace(r, [input], 1000/120); t += 1000/120
    }
    return r.cars[0].finishedAt ?? Infinity
  }
  for (const track of Object.keys(TRACKS) as TrackId[]) {
    const plain = lap(track, PLAIN), drift = lap(track, { ...RIVALS[0].style, inside: 0 })
    assert.ok(drift < plain*.98, `${track}: drifting ${drift} ms vs ${plain} ms`)
  }
})
