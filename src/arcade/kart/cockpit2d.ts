import { ghostAt } from './ghost'
import { ROAD_WIDTH, boxPoint, courseOf, hazardState, clearOfTrack, PIT_ENTRY, PIT_EXIT, pitPoint, trackPoint, type Race } from './engine'
import { driverLook, resolveVenue } from './garage'
import type { KartPreferences } from './preferences'
import { cameraPoint, clipNear, cockpitFov, cockpitPose, type CameraPoint } from './camera'

type Face={points:CameraPoint[];color:string}
const vertex=(x:number,z:number,y=5):CameraPoint=>({x,y,z})
const quad=(a:{x:number;y:number;angle:number},b:typeof a,inner:number,outer:number,height=5):CameraPoint[]=>[vertex(a.x-Math.sin(a.angle)*inner,a.y+Math.cos(a.angle)*inner,height),vertex(b.x-Math.sin(b.angle)*inner,b.y+Math.cos(b.angle)*inner,height),vertex(b.x-Math.sin(b.angle)*outer,b.y+Math.cos(b.angle)*outer,height),vertex(a.x-Math.sin(a.angle)*outer,a.y+Math.cos(a.angle)*outer,height)]

function cuboid(x:number,z:number,width:number,depth:number,height:number,color:string,angle=0,base=5):Face[]{
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>vertex(x+a*width/2*Math.cos(angle)-b*depth/2*Math.sin(angle),z+a*width/2*Math.sin(angle)+b*depth/2*Math.cos(angle),base))
  const top=corners.map(p=>({...p,y:base+height})),faces:Face[]=[{points:top,color}]
  for(let i=0;i<4;i++)faces.push({points:[corners[i],corners[(i+1)%4],top[(i+1)%4],top[i]],color:i%2?color:'#273a3d'})
  return faces
}

/** Software perspective uses the exact track, pit lane and cars. No parallel simulation. */
export function createCockpitRenderer(parent:HTMLElement,read:()=>Race,advance:(dt:number)=>void,ready:()=>void,options:()=>KartPreferences){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})
  if(!ctx)throw new Error('Canvas unavailable')
  const c=ctx;canvas.style.cssText='display:block;width:100%;height:100%;touch-action:none';parent.append(canvas)
  parent.dataset.projection='cockpit';const track=courseOf(read()),venue=resolveVenue(read().track,options().venue),staticFaces:Face[]=[]
  const segmentCount=Math.ceil(track.length/11)
  // v6 ATAJO surface (flat in this fallback view).
  const sc=track.shortcut
  if(sc)for(let i=0;i<sc.points.length-1;i++){const p=sc.points[i],q=sc.points[i+1],angle=Math.atan2(q.y-p.y,q.x-p.x);staticFaces.push({points:quad({...p,angle},{...q,angle},-sc.width/2,sc.width/2),color:sc.surface==='plank'?'#8a5d33':'#a88c60'})}
  for(let n=0;n<segmentCount;n++){
    const a=trackPoint(track,n/segmentCount),b=trackPoint(track,(n+1)/segmentCount)
    staticFaces.push({points:quad(a,b,-ROAD_WIDTH/2,ROAD_WIDTH/2),color:n%3?'#3b4140':'#404644'})
    for(const side of [-1,1]){
      staticFaces.push({points:quad(a,b,side*ROAD_WIDTH/2,side*(ROAD_WIDTH/2+7)),color:Math.floor(n/2)%2?'#d9d8bd':venue.curb})
      if(n%3===0&&!(side===-1&&n/segmentCount>PIT_ENTRY-.01&&n/segmentCount<PIT_EXIT+.01)){
        const offset=side*(ROAD_WIDTH/2+13),bx=a.x-Math.sin(a.angle)*offset,by=a.y+Math.cos(a.angle)*offset
        // Leave the ATAJO's mouth open.
        if(!track.shortcut?.points.some(q=>Math.hypot(q.x-bx,q.y-by)<track.shortcut!.width/2+16))staticFaces.push(...cuboid(bx,by,24,6,8,venue.curb,a.angle))
      }
    }
    if(n%3===0)staticFaces.push({points:quad(a,b,-.55,.55,5.2),color:'#b6baa1'})
    // Fixed wear marks: no random allocations or texture downloads per frame.
    if(n%4===0)staticFaces.push({points:quad(a,b,-26,-18,5.1),color:'#343b39'})
  }
  for(let n=0;n<40;n++)staticFaces.push({points:quad(pitPoint(track,n/40),pitPoint(track,(n+1)/40),-20,20,5.4),color:n%2?'#626951':'#59614f'})
  staticFaces.push(...cuboid(450,200,255,35,42,'#647568'),...cuboid(450,200,267,44,5,'#a1aa93',0,47))
  for(const [x,z,color]of [[945,250,'#768e83'],[920,600,'#bc906d'],[80,60,'#718b7b']]as const)if(clearOfTrack(track,x,z,50))staticFaces.push(...cuboid(x,z,76,38,37,color))
  for(const [x,z,h]of [[85,125,89],[910,637,85],[310,665,74],[620,58,80],[72,590,94]]){
    if(!clearOfTrack(track,x,z,30))continue
    staticFaces.push(...cuboid(x,z,4,4,h,'#8a7859'))
    for(let n=0;n<6;n++){const a=n*Math.PI/3;staticFaces.push({points:[vertex(x,z,h+4),vertex(x+Math.cos(a)*30,z+Math.sin(a)*30,h-8),vertex(x+Math.cos(a+.8)*25,z+Math.sin(a+.8)*25,h-14)],color:n%2?'#66724e':'#465e47'})}
  }
  const pit=pitPoint(track,.5);staticFaces.push(...cuboid(pit.x,pit.y,104,56,4,venue.curb,0,58))
  const start=trackPoint(track,0)
  for(let row=0;row<2;row++)for(let n=0;n<10;n++){
    const a={x:start.x+Math.cos(start.angle)*(row*7-7),y:start.y+Math.sin(start.angle)*(row*7-7),angle:start.angle},b={...a,x:a.x+Math.cos(start.angle)*7,y:a.y+Math.sin(start.angle)*7}
    staticFaces.push({points:quad(a,b,n*8-40,n*8-32,5.3),color:(row+n)%2?'#e7e4c6':'#182423'})
  }
  let disposed=false,frame=0,last=performance.now(),lastRaf=last,budget=0,width=1,height=1,dpr=1
  const resize=()=>{if(disposed)return;const r=parent.getBoundingClientRect();width=Math.max(1,r.width);height=Math.max(1,r.height);dpr=Math.min(devicePixelRatio,1.5);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);wake()}
  function draw(now:number){
    frame=0;if(disposed)return
    budget+=now-lastRaf;lastRaf=now
    const moving=['playing','countdown'].includes(read().phase)
    if(moving&&budget<1000/30-1){frame=requestAnimationFrame(draw);return}budget%=1000/30
    const dt=Math.min(250,Math.max(0,now-last));last=now;advance(dt)
    const state=read(),p=state.cars[0],pose=cockpitPose(p),focal=height/(2*Math.tan(cockpitFov(width/height)*Math.PI/360)),horizon=height*.5-Math.tan(pose.pitch)*focal
    c.setTransform(dpr,0,0,dpr,0,0)
    const sky=c.createLinearGradient(0,0,0,height*.6);sky.addColorStop(0,venue.sky);sky.addColorStop(1,venue.id==='night'?'#35474b':'#d8d4b7');c.fillStyle=sky;c.fillRect(0,0,width,height)
    c.fillStyle=venue.water;c.fillRect(0,horizon,width,height-horizon)
    // The port's distant warehouses stay on the horizon while the kart turns.
    c.fillStyle=venue.id==='night'?'#263536':'#7b8272';for(let n=0;n<18;n++){const x=((n*119-p.angle*280)% (width+150)+width+150)%(width+150)-80;c.fillRect(x,horizon-8-(n%4)*7,75,12+(n%4)*7)}
    const ground=clipNear([vertex(0,0,1),vertex(1000,0,1),vertex(1000,720,1),vertex(0,720,1)].map(v=>cameraPoint(v,pose)))
    const paint=(points:CameraPoint[],color:string)=>{if(points.length<3)return;c.beginPath();points.forEach((v,i)=>{const x=width*.5+v.x*focal/v.z,y=height*.5-v.y*focal/v.z;i?c.lineTo(x,y):c.moveTo(x,y)});c.closePath();c.fillStyle=color;c.fill()}
    paint(ground,venue.ground)
    const dynamic:Face[]=[]
    for(const h of track.hazards){
      const st=hazardState(track,h,state.elapsed)
      if(h.kind==='forklift')dynamic.push(...cuboid(st.x,st.y,20,26,18,'#f2b632',st.angle))
      else if(h.kind==='drone')dynamic.push(...cuboid(st.x,st.y,18,18,5,'#1b2226',st.angle,18))
      else if(h.kind==='arm'){for(let n=0;n<=6;n++){const t=n/6;dynamic.push(...cuboid(st.ax+(st.bx-st.ax)*t,st.ay+(st.by-st.ay)*t,6,6,4,'#d3dbd6',Math.atan2(st.by-st.ay,st.bx-st.ax),14))}}
      else if(st.active)dynamic.push(...cuboid(st.x,st.y,st.span,ROAD_WIDTH,h.kind==='co2'?40:2,h.kind==='co2'?'#e9f2f4':'#3b6f8c',st.angle))
    }
    if(state.discs)track.discs.forEach((d,i)=>{if((state.discs?.[i]??0)>state.elapsed)return;const q=boxPoint(track,d);dynamic.push(...cuboid(q.x,q.y,4,13,13,'#ff2fb0',state.elapsed*.004+i,6))})
    if(state.items){track.boxes.forEach((b,i)=>{if((state.boxes?.[i]??0)>state.elapsed)return;const q=boxPoint(track,b);dynamic.push(...cuboid(q.x,q.y,18,18,18,'#ffd23f',state.elapsed*.003+i,10))});for(const d of state.drops??[])dynamic.push(...cuboid(d.x,d.y,30,30,.6,'#11161a',0))}
    const ghost=state.ghost&&state.mode==='time'?ghostAt(state.ghost,state.elapsed):null
    if(ghost&&!ghost.done&&Math.hypot(ghost.x-p.x,ghost.y-p.y)>24)dynamic.push(...cuboid(ghost.x,ghost.y,42,23,12,'#bfefff',ghost.angle))
    for(const car of state.cars.slice(1)){
      const look=driverLook(car.build.driver)
      dynamic.push(...cuboid(car.x,car.y,42,23,12,car.build.color,car.angle),...cuboid(car.x-Math.cos(car.angle)*4,car.y-Math.sin(car.angle)*4,26,26,18,look.helmet,car.angle,22))
      for(const x of [-12,14])for(const z of [-15,15])dynamic.push(...cuboid(car.x+x*Math.cos(car.angle)-z*Math.sin(car.angle),car.y+x*Math.sin(car.angle)+z*Math.cos(car.angle),10,8,10,'#141d1e',car.angle,3))
    }
    const faces=[...staticFaces,...dynamic].map(face=>{const points=clipNear(face.points.map(v=>cameraPoint(v,pose)));return{points,color:face.color,depth:points.reduce((sum,p)=>sum+p.z,0)/Math.max(1,points.length)}}).filter(f=>f.points.length>2&&f.depth<2000).sort((a,b)=>b.depth-a.depth)
    for(const face of faces)paint(face.points,face.color)
    const shade=c.createLinearGradient(0,height*.48,0,height);shade.addColorStop(0,'#111b1d00');shade.addColorStop(1,'#0c171e55');c.fillStyle=shade;c.fillRect(0,0,width,height)
    parent.dataset.visibleFaces=String(faces.length)
    if(['playing','countdown'].includes(state.phase))frame=requestAnimationFrame(draw)
  }
  function wake(reset=false){if(disposed)return;if(reset||!frame){last=performance.now();lastRaf=last;budget=0}if(!frame)frame=requestAnimationFrame(draw)}
  const observer=new ResizeObserver(resize);observer.observe(parent);resize();ready();wake(true)
  return {wake,destroy(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();canvas.remove();delete parent.dataset.projection;delete parent.dataset.visibleFaces}}
}
