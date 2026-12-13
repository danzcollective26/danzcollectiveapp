import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRace, startRace, pauseRace, stepRace, cpuInput, TRACKS, padAt, trackPoint, NO_INPUT, projectTrack, updateCheckpoint, ROAD_WIDTH, KART_RADIUS, RACE_LAPS, raceOrder, type Race, type TrackId, type KartInput } from '../src/arcade/kart/engine.ts'

const GAS:KartInput={...NO_INPUT,throttle:1}
function advance(s:Race,time:number,frame:number,input:KartInput=GAS){let remaining=time;while(remaining>0){const dt=Math.min(remaining,frame);s=stepRace(s,[input,input],dt);remaining-=dt}return s}
test('Full-width roads leave clearance through bends and between separate sections',()=>{
  for(const track of Object.values(TRACKS))for(let i=0;i<track.points.length;i++){
    const a=track.points[(i-1+track.points.length)%track.points.length],b=track.points[i],c=track.points[(i+1)%track.points.length]
    const cross=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))
    if(cross>1e-8){
      const radius=Math.hypot(a.x-b.x,a.y-b.y)*Math.hypot(b.x-c.x,b.y-c.y)*Math.hypot(a.x-c.x,a.y-c.y)/(2*cross)
      assert.ok(radius>ROAD_WIDTH/2+13,`${track.id}: inner curb must not fold over`)
    }
    for(let j=i+1;j<track.points.length;j++){
      const arc=Math.min(track.lengths[j]-track.lengths[i],track.length-(track.lengths[j]-track.lengths[i]))
      if(arc>ROAD_WIDTH*2)assert.ok(Math.hypot(b.x-track.points[j].x,b.y-track.points[j].y)>ROAD_WIDTH+26,`${track.id}: separate barriers must not intersect`)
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
for(const id of Object.keys(TRACKS) as TrackId[])test(`A complete three-lap race is possible on ${id}`,()=>{
  let s=startRace(createRace('race',id)),frames=0
  while(s.phase!=='finished'&&frames++<11000)s=stepRace(s,s.cars.map(c=>cpuInput(s,c)),1000/60)
  assert.equal(s.phase,'finished');assert.equal(s.cars[0].laps,RACE_LAPS);assert.ok(s.elapsed<90000)
  assert.ok(s.cars.slice(1).every(c=>c.laps>=1));assert.equal(raceOrder(s)[0].id,0)
  for(const car of s.cars)assert.ok(projectTrack(TRACKS[id],car).distance<=ROAD_WIDTH/2-KART_RADIUS+.001)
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
