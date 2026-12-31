import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { racerName, boxPoint, driftTier, courseOf, hazardState, DISC_RESPAWN, ROAD_WIDTH, type Pad, PIT_ENTRY, PIT_EXIT, lapsOf, pitPoint, raceOrder, trackPoint, projectTrack, heightAt, slopeAt, crowded, crossingOf, type Race, type Track, withCrew } from './engine'
import type { KartPreferences } from './preferences'
import { resolveVenue, type ResolvedVenue } from './garage'
import { cabezonPose } from './bigHead'
import { ghostAt } from './ghost'
import { mesh, box, buildKart, setPlainBoxes, palm, canvasTexture, signTexture } from './models3d'
import { batchMeshes } from './batch3d'
import { addFans, CREAM, danceFloor, inkScenery, skyDome, toon, toonify, type Fans } from './look3d'
import { FOLLOW_OFFSET, chaseFov, chaseLift, cockpitFov, cockpitPose, effectiveCamera } from './camera'

const point=(x:number,z:number,y=0)=>new THREE.Vector3(x-500,y,z-360)
/** Signs are read from both sides: two front faces back to back, so the text is never mirrored. */
function signPlane(width:number,height:number){
  const front=new THREE.PlaneGeometry(width,height),back=front.clone().rotateY(Math.PI)
  return mergeGeometries([front,back])??front
}
function ribbon(track:Track,inner:number,outer:number,height:number,colored=false,accent='#b6d374'){
  const positions:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[]
  for(let n=0;n<=track.points.length;n++){
    const i=n%track.points.length,p=track.points[i],next=track.points[(i+1)%track.points.length],previous=track.points[(i-1+track.points.length)%track.points.length]
    const a=Math.atan2(next.y-previous.y,next.x-previous.x),distance=n===track.points.length?track.length:track.lengths[i]
    const color=new THREE.Color(Math.floor(distance/19)%2?'#dce4c9':accent)
    for(const side of [inner,outer]){positions.push(p.x-500-Math.sin(a)*side,height+track.z[i],p.y-360+Math.cos(a)*side);uv.push(distance/110,side/40);colors.push(color.r,color.g,color.b)}
    if(n<track.points.length){const base=n*2;indices.push(base,base+2,base+1,base+2,base+3,base+1)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(colored)g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g
}
/**
 * K1 paddock: floating terraces with a coloured crowd and DANZ banners just outside the concrete
 * platform (|x|>527, |z|>370), plus club-light reflections on the water. Never touches the track.
 * Skipped entirely in lite quality.
 */
const CROWD_COLORS=['#d9ff6b','#ff789f','#8dd8c8','#f3c86b','#ba9efa','#f2efe4']
type Paddock={led:{draw:(text:string,sub:string)=>void;last:string}}
function addPaddock(scene:THREE.Scene,trackId:string):Paddock{
  const deck=new THREE.MeshStandardMaterial({color:'#2b3a40',roughness:.85}),step=new THREE.MeshStandardMaterial({color:'#3c4f55',roughness:.8})
  // v8: one main stand by the start straight; the rest of the frame belongs to each circuit (addFrame).
  const stands:[number,number,number][]=[[0,410,0]];void trackId
  for(const [x,z,rot] of stands){
    const width=Math.abs(x)>0?520:820,stand=new THREE.Group();stand.position.set(x,-14,z);stand.rotation.y=rot
    for(let row=0;row<3;row++)stand.add(box(width,6,14,row%2?step:deck,0,row*6,row*14,1))
    const banner=mesh(signPlane(Math.min(260,width*.4),22),new THREE.MeshBasicMaterial({map:signTexture('DANZ COLLECTIVE','RACING DEPARTMENT')}),0,8,-8);banner.rotation.y=Math.PI;stand.add(banner)
    stand.updateMatrixWorld(true);scene.add(stand)
  }
  // K5: LED screen above the main stand with the player's live position.
  const ledCanvas=document.createElement('canvas');ledCanvas.width=512;ledCanvas.height=128
  const ledCtx=ledCanvas.getContext('2d')!,ledTexture=new THREE.CanvasTexture(ledCanvas);ledTexture.colorSpace=THREE.SRGBColorSpace
  const draw=(text:string,sub:string)=>{ledCtx.fillStyle='#07100f';ledCtx.fillRect(0,0,512,128);ledCtx.strokeStyle='#d9ff6b';ledCtx.lineWidth=6;ledCtx.strokeRect(3,3,506,122);ledCtx.fillStyle='#d9ff6b';ledCtx.font='900 64px Arial';ledCtx.textAlign='center';ledCtx.fillText(text,256,74);ledCtx.fillStyle='#ff789f';ledCtx.font='800 24px Arial';ledCtx.fillText(sub,256,110);ledTexture.needsUpdate=true}
  draw('DANZPORTER','EN DIRECTO')
  const screen=mesh(signPlane(120,30),new THREE.MeshBasicMaterial({map:ledTexture}),0,38,392);screen.rotation.y=Math.PI;screen.castShadow=false;scene.add(screen)
  scene.add(box(124,3,3,deck,0,22,394,1))
  return {led:{draw,last:''}}
}
/** v11: the crew and its people stand right behind the fence, all the way round, and fill the main stand. */
function placeFans(track:Track){
  const spots:{x:number;y:number;z:number;face:number}[]=[]
  for(let t=.03;t<1&&spots.length<18;t+=.052){
    const spot=outside(track,t,ROAD_WIDTH/2+36);if(!spot||[-1,1].some(k=>!clearOfRoad(track,spot.x+Math.cos(spot.road.angle)*k*34,spot.y+Math.sin(spot.road.angle)*k*34,20)))continue
    spots.push({x:spot.x-500,y:1.6,z:spot.y-360,face:Math.atan2(spot.road.x-spot.x,spot.road.y-spot.y)})
  }
  for(let n=0;n<8;n++)spots.push({x:-350+n*100,y:-5+n%3*6,z:413+n%3*14,face:Math.PI})
  return spots
}
/** v13 CURVAS (expert review, circuits): red and white kerbs on the inside of every sharp bend and
 * 100/50 braking boards on the outside before it, so a new player reads a corner before reaching it. Decorative only. */
export function cornerApexes(track:Track){
  const step=.004,bendAt=(t:number)=>{const a=trackPoint(track,t-.012),b=trackPoint(track,t+.012);return Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle))}
  const apexes:{at:number;side:number}[]=[]
  for(let t=0;t<1;t+=step){
    const here=bendAt(t);if(Math.abs(here)<.42)continue
    if(Math.abs(here)<Math.abs(bendAt(t-step))||Math.abs(here)<Math.abs(bendAt(t+step)))continue
    if(apexes.some(a=>Math.abs(((a.at-t+1.5)%1)-.5)*track.length<160))continue
    apexes.push({at:t,side:Math.sign(here)})
  }
  return apexes
}
function addCornerMarks(scene:THREE.Scene,track:Track,open:(side:number,at:number,x:number,y:number)=>boolean){
  const apexes=cornerApexes(track);if(!apexes.length)return
  const kerb=new THREE.PlaneGeometry(9,6),slots=apexes.length*14
  const red=new THREE.InstancedMesh(kerb,new THREE.MeshStandardMaterial({color:'#e8323c',roughness:.7}),slots),white=new THREE.InstancedMesh(kerb,new THREE.MeshStandardMaterial({color:'#f2f2f2',roughness:.7}),slots)
  const o=new THREE.Object3D();let nRed=0,nWhite=0
  const pole=new THREE.MeshStandardMaterial({color:'#2b3a40',roughness:.6,metalness:.4})
  const boards=[100,50].map(n=>new THREE.MeshBasicMaterial({map:canvasTexture(64,64,c=>{c.fillStyle='#f2f2f2';c.fillRect(0,0,64,64);c.fillStyle='#14181b';c.fillRect(3,3,58,58);c.fillStyle='#f2f2f2';c.font='900 30px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),32,34)})}))
  for(const {at,side} of apexes){
    // Kerb along the inside edge (a left turn has its inside on the left of the racing line).
    for(let i=-6;i<=7;i++){
      const t=at+i*9/track.length,p=trackPoint(track,t),edge=ROAD_WIDTH/2-3,nx=-Math.sin(p.angle)*side,ny=Math.cos(p.angle)*side,x=p.x+nx*edge,y=p.y+ny*edge
      if(open(side,((t%1)+1)%1,x,y))continue
      o.position.set(x-500,5.32+heightAt(track,((t%1)+1)%1),y-360);o.rotation.set(-Math.PI/2,0,-p.angle);o.updateMatrix()
      if(i%2===0)red.setMatrixAt(nRed++,o.matrix);else white.setMatrixAt(nWhite++,o.matrix)
    }
    // Braking boards on the outside, 100 and 50 units of road before the bend starts.
    boards.forEach((material,i)=>{
      const t=((at-(i?110:170)/track.length)%1+1)%1,p=trackPoint(track,t),off=ROAD_WIDTH/2+20,x=p.x-Math.sin(p.angle)*-side*off,y=p.y+Math.cos(p.angle)*-side*off
      if(!clearOfRoad(track,x,y,8))return
      const g=new THREE.Group();g.position.set(x-500,heightAt(track,t),y-360);g.rotation.y=-p.angle-Math.PI/2
      const face=mesh(new THREE.PlaneGeometry(12,12),material,0,17,1.1);face.castShadow=false
      g.add(box(1.6,12,1.6,pole,0,6,0,.4),box(13,13,1.8,pole,0,17,0,.4),face);scene.add(g)
    })
  }
  red.count=nRed;white.count=nWhite
  for(const m of [red,white]){m.castShadow=false;m.receiveShadow=true;m.instanceMatrix.needsUpdate=true;scene.add(m)}
}
/** v11 RAÍL DE NEÓN: a lit strip at the foot of both barriers with its glow on the floor, like the frame of LA FUGA's board. */
function addNeonRail(scene:THREE.Scene,track:Track,color:string,night:boolean,open:(side:number,at:number,x:number,y:number)=>boolean){
  const strip:number[]=[],stripIndex:number[]=[],pool:number[]=[],poolColor:number[]=[],poolIndex:number[]=[],steps=Math.ceil(track.length/9)
  for(const side of [-1,1]){
    let on=false
    for(let n=0;n<=steps;n++){
      const at=(n%steps)/steps,p=trackPoint(track,at),nx=-Math.sin(p.angle)*side,ny=Math.cos(p.angle)*side,edge=ROAD_WIDTH/2+8.6,lift=heightAt(track,at)
      const x=p.x+nx*edge,y=p.y+ny*edge
      if(open(side,at,x,y)){on=false;continue}
      strip.push(x-500,3.8+lift,y-360,x-500,7.2+lift,y-360,x-500+nx*2.2,7.2+lift,y-360+ny*2.2)
      pool.push(x-500,5.3+lift,y-360,x-500-nx*30,5.3+lift,y-360-ny*30);poolColor.push(1,1,1,0,0,0)
      if(on){const a=strip.length/3-6;stripIndex.push(a,a+3,a+1,a+3,a+4,a+1,a+1,a+4,a+2,a+4,a+5,a+2);const b=pool.length/3-4;poolIndex.push(b,b+2,b+1,b+2,b+3,b+1)}
      on=true
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(strip,3));g.setIndex(stripIndex)
  const rail=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(night?1.25:1),side:THREE.DoubleSide}));scene.add(rail)
  if(!night)return
  const f=new THREE.BufferGeometry();f.setAttribute('position',new THREE.Float32BufferAttribute(pool,3));f.setAttribute('color',new THREE.Float32BufferAttribute(poolColor,3));f.setIndex(poolIndex)
  const glow=new THREE.Mesh(f,new THREE.MeshBasicMaterial({color,vertexColors:true,transparent:true,opacity:.26,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));glow.renderOrder=1;scene.add(glow)
}
// K6: trackside life. Billboards and a DJ stage are placed outside the road (checked against every track point),
// light chevrons mark the straights. Purely decorative: no collision, no gameplay effect.
const BILLBOARDS:[string,string,string][]=[['DANZ','COLLECTIVE','#d9fa69'],['DANZPORTER','RACING DEPT','#ffb627'],['FUNKY FIESTA','127 BPM','#ff6fa8'],['DANZFLOR','COLECCIÓN','#2fd3e0'],['WTHIMH','EN CABINA','#ba9efa']]
function clearOfRoad(track:Track,x:number,y:number,margin:number){return track.points.every(p=>Math.hypot(p.x-x,p.y-y)>ROAD_WIDTH/2+margin)&&(!track.shortcut||track.shortcut.points.every(p=>Math.hypot(p.x-x,p.y-y)>track.shortcut!.width/2+margin))}
function outside(track:Track,progress:number,offset:number){
  const p=trackPoint(track,progress)
  for(const side of [1,-1]){const x=p.x-Math.sin(p.angle)*offset*side,y=p.y+Math.cos(p.angle)*offset*side;if(clearOfRoad(track,x,y,offset-ROAD_WIDTH/2-6))return {x,y,road:p}}
  return null
}
const overheads=(scene:THREE.Scene):THREE.Group[]=>scene.userData.overheads??=[]
function hangOverRoad(scene:THREE.Scene,g:THREE.Group){overheads(scene).push(g);scene.add(g)}
function addTrackside(scene:THREE.Scene,track:Track):THREE.Vector3|null{
  const pole=new THREE.MeshStandardMaterial({color:'#2b3a40',roughness:.6,metalness:.4})
  BILLBOARDS.forEach(([title,sub,color],i)=>{
    const spot=outside(track,.1+i*.18,ROAD_WIDTH/2+38);if(!spot)return
    const g=new THREE.Group();g.position.set(spot.x-500,0,spot.y-360)
    g.add(box(3,40,3,pole,-30,20,0,.5),box(3,40,3,pole,30,20,0,.5))
    const board=mesh(signPlane(72,22),new THREE.MeshBasicMaterial({map:signTexture(title,sub,color)}),0,36,1.6);board.castShadow=false;g.add(board,box(76,26,2,pole,0,36,0,.6))
    g.lookAt(spot.road.x-500,0,spot.road.y-360);scene.add(g)
  })
  // Light chevrons on the straights, pointing in the racing direction.
  const chevron=new THREE.MeshBasicMaterial({color:'#d9ff6b',transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false})
  let placed=0
  for(let t=0;t<1&&placed<14;t+=.015){
    const a=trackPoint(track,t),b=trackPoint(track,(t+.012)%1),bend=Math.abs(Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle)))
    if(bend>.02)continue
    const g=new THREE.Group();g.position.set(a.x-500,5.25,a.y-360);g.rotation.y=-a.angle
    for(const s of [-1,1]){const arm=mesh(new THREE.PlaneGeometry(14,2.4),chevron,-3,0,s*4);arm.rotation.x=-Math.PI/2;arm.rotation.z=s*.6;arm.castShadow=arm.receiveShadow=false;g.add(arm)}
    scene.add(g);placed++;t+=.03
  }
  // DJ stage next to the start straight.
  const stage=outside(track,.02,ROAD_WIDTH/2+64)
  if(stage){
    const g=new THREE.Group();g.position.set(stage.x-500,0,stage.y-360)
    const deck=new THREE.MeshStandardMaterial({color:'#1b2226',roughness:.5,metalness:.3}),glowPink=new THREE.MeshBasicMaterial({color:'#ff6fa8'}),glowLime=new THREE.MeshBasicMaterial({color:'#d9ff6b'})
    g.add(box(64,6,36,deck,0,3,0,1),box(30,12,8,deck,0,12,-4,1),box(30,1.2,1,glowLime,0,18.4,0,.2),box(64,1.2,1,glowPink,0,6.4,18,.2))
    for(const s of [-1,1])g.add(box(12,24,10,deck,s*28,18,-6,1))
    const led=mesh(signPlane(56,20),new THREE.MeshBasicMaterial({map:signTexture('DANZ','DJ BOOTH · EN VIVO','#ff6fa8')}),0,34,-12);led.castShadow=false;g.add(led)
    g.lookAt(stage.road.x-500,0,stage.road.y-360);scene.add(g)
    return new THREE.Vector3(stage.x-500,34,stage.y-360)
  }
  return null
}
// K7: night venue. Lamp posts with fake light pools, kart headlights and stage lasers.
// Everything is additive decals or unlit meshes: no extra real-time lights, so the GPU cost stays flat.
function glowTexture(stops:[number,string][]){return canvasTexture(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);for(const [at,color] of stops)g.addColorStop(at,color);c.fillStyle=g;c.fillRect(0,0,128,128)})}
function addNightLights(scene:THREE.Scene,track:Track){
  const post=new THREE.MeshStandardMaterial({color:'#1d262b',roughness:.6,metalness:.5}),head=new THREE.MeshBasicMaterial({color:'#ffd9a0'})
  const pool=new THREE.MeshBasicMaterial({map:glowTexture([[0,'rgba(190,150,255,0.2)'],[.55,'rgba(150,110,255,0.08)'],[1,'rgba(0,0,0,0)']]),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
  const halo=new THREE.SpriteMaterial({map:glowTexture([[0,'rgba(255,230,180,0.95)'],[.4,'rgba(255,190,110,0.35)'],[1,'rgba(0,0,0,0)']]),depthWrite:false,blending:THREE.AdditiveBlending})
  let placed=0
  for(let t=.01;t<1&&placed<22;t+=.045){
    const spot=outside(track,t,ROAD_WIDTH/2+16);if(!spot)continue
    const x=spot.x-500,z=spot.y-360
    scene.add(box(2.4,46,2.4,post,x,23,z,.4),box(7,2.4,7,head,x,46,z,.3))
    const glow=new THREE.Sprite(halo);glow.position.set(x,46,z);glow.scale.set(26,26,1);scene.add(glow)
    const p=mesh(new THREE.PlaneGeometry(150,150),pool,(spot.x+spot.road.x)/2-500,5.6,(spot.y+spot.road.y)/2-360);p.rotation.x=-Math.PI/2;p.castShadow=p.receiveShadow=false;p.renderOrder=2;scene.add(p)
    placed++
  }
}
function addStageLasers(scene:THREE.Scene,at:THREE.Vector3){
  const lasers=new THREE.Group();lasers.position.copy(at)
  ;['#ff6fa8','#d9ff6b','#2fd3e0','#ba9efa'].forEach((color,i)=>{
    const arm=new THREE.Group(),beam=mesh(new THREE.BoxGeometry(420,1.4,1.4),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}),210,0,0)
    beam.castShadow=beam.receiveShadow=false;arm.rotation.z=.18+i*.05;arm.add(beam);lasers.add(arm)
  })
  scene.add(lasers);return lasers
}
// v4 landmarks: every circuit gets a neon arch with its name over its calmest straight, and the
// new circuits get their own set piece in the infield. All are placed clear of the road and
// barriers; animated parts are returned so the frame loop can spin them. Skipped in lite.
type Landmarks={spin:THREE.Object3D[];neon:THREE.MeshBasicMaterial[]}
function neonMaterial(hex:string,glow:number){return new THREE.MeshBasicMaterial({color:new THREE.Color(hex).multiplyScalar(glow),toneMapped:true})}
function addLandmarks(scene:THREE.Scene,track:Track,glow:number):Landmarks{
  const spin:THREE.Object3D[]=[],neon:THREE.MeshBasicMaterial[]=[]
  const steel=new THREE.MeshStandardMaterial({color:'#1d282d',roughness:.45,metalness:.6}),tube=neonMaterial(track.accent,glow),white=neonMaterial('#fff4dc',glow*.8)
  neon.push(tube,white)
  // Arch: the straightest stretch of the second half of the lap.
  let best=.5,bestBend=Infinity
  for(let t=.38;t<.7;t+=.005){const a=trackPoint(track,t-.01),b=trackPoint(track,t+.01),bend=Math.abs(angleBetween(a.angle,b.angle));if(bend<bestBend&&!crowded(track,t)){bestBend=bend;best=t}}
  // v10: everything that spans the road hangs above the PERSECUCIÓN camera (78 high), which drives under it too.
  const at=trackPoint(track,best),arch=new THREE.Group();arch.position.set(at.x-500,heightAt(track,best),at.y-360);arch.rotation.y=-at.angle
  for(const side of [-1,1]){arch.add(box(7,106,7,steel,0,53,side*66,1.5),box(2,102,2,tube,4.2,53,side*66,.4))}
  arch.add(box(9,12,140,steel,0,110,0,1.5),box(1.6,1.6,134,tube,5,104,0,.4),box(1.6,1.6,134,tube,5,116,0,.4))
  for(const face of [1,-1]){const sign=mesh(new THREE.PlaneGeometry(116,16),new THREE.MeshBasicMaterial({map:signTexture(track.name,'DANZPORTER · CIRCUITO OFICIAL',track.accent),side:THREE.FrontSide}),face*5.2,110,0);sign.rotation.y=face*Math.PI/2;sign.castShadow=false;arch.add(sign)}
  hangOverRoad(scene,arch)
  if(track.id==='vinilo'){
    // A giant turntable in the infield: spinning record, glowing label and a tone arm.
    const plinth=new THREE.MeshStandardMaterial({color:'#20292d',roughness:.35,metalness:.4}),vinyl=new THREE.MeshPhysicalMaterial({color:'#0c0f12',roughness:.28,metalness:.1,clearcoat:1,clearcoatRoughness:.15})
    const deck=new THREE.Group();deck.position.copy(point(830,190))
    deck.add(box(178,14,150,plinth,0,7,0,4));for(const side of [-1,1])deck.add(box(180,1.6,1.6,tube,0,13,side*75.6,.4),box(1.6,1.6,152,tube,side*89.6,13,0,.4))
    const platter=new THREE.Group();platter.position.set(-14,15,0)
    const grooves=canvasTexture(512,512,c=>{c.fillStyle='#0b0e10';c.fillRect(0,0,512,512);for(let r=250;r>90;r-=5){c.strokeStyle=r%15?'#1d2328':'#2c343a';c.lineWidth=2;c.beginPath();c.arc(256,256,r,0,Math.PI*2);c.stroke()}const g=c.createRadialGradient(256,256,0,256,256,92);g.addColorStop(0,'#fff4dc');g.addColorStop(.25,track.accent);g.addColorStop(1,'#7a2c52');c.fillStyle=g;c.beginPath();c.arc(256,256,90,0,Math.PI*2);c.fill();c.fillStyle='#14181b';c.font='900 40px Arial';c.textAlign='center';c.fillText('DANZ',256,250);c.font='800 18px Arial';c.fillText('33 RPM · SCRATCH',256,280);c.beginPath();c.arc(256,256,7,0,Math.PI*2);c.fill()})
    const record=mesh(new THREE.CylinderGeometry(62,62,3,64),[vinyl,new THREE.MeshPhysicalMaterial({map:grooves,roughness:.3,clearcoat:1}),vinyl] as unknown as THREE.Material,0,1.5,0)
    platter.add(record);deck.add(platter);spin.push(platter)
    const arm=new THREE.Group();arm.position.set(66,16,-52);arm.add(box(10,10,10,steel,0,4,0,2),mesh(new THREE.CylinderGeometry(1.6,1.6,70,8),new THREE.MeshStandardMaterial({color:'#c9d2cc',metalness:.85,roughness:.22}),-14,12,30));(arm.children[1] as THREE.Mesh).rotation.x=Math.PI/2.4;arm.rotation.y=.35;deck.add(arm)
    scene.add(deck)
  }
  if(track.id==='speedway'){
    // Mirror ball on a lattice tower, catching the environment map as it turns.
    const tower=new THREE.Group();tower.position.copy(point(500,420))
    for(const [x,z] of [[-10,-10],[10,-10],[10,10],[-10,10]])tower.add(box(2.4,92,2.4,steel,x,46,z,.4))
    for(let y=12;y<92;y+=16)tower.add(box(24,1.6,24,steel,0,y,0,.4))
    tower.add(box(46,4,46,steel,0,2,0,1),box(48,1.2,48,tube,0,4.6,0,.3))
    const ball=mesh(new THREE.IcosahedronGeometry(17,2),new THREE.MeshStandardMaterial({color:'#e9eef2',metalness:1,roughness:.08,flatShading:true}),0,112,0);tower.add(ball);spin.push(ball)
    const led=mesh(signPlane(64,18),new THREE.MeshBasicMaterial({map:signTexture('127 BPM','DROP SPEEDWAY',track.accent)}),0,80,13);led.castShadow=false;tower.add(led)
    scene.add(tower)
  }
  if(track.id==='terraza'){
    // Sunrise terrace: parasols, loungers, a small pool and festoon lights between the posts.
    const pole=new THREE.MeshStandardMaterial({color:'#d8cdb2',roughness:.6}),cloth=['#ff6fa8','#ffb627','#ba9efa','#2fd3e0'].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.75,side:THREE.DoubleSide})),lounger=new THREE.MeshStandardMaterial({color:'#f2efe4',roughness:.7})
    const spots:[number,number][]=[[700,262],[782,240],[792,340],[704,362],[622,452]]
    spots.forEach(([x,z],i)=>{const g=new THREE.Group();g.position.copy(point(x,z));g.add(mesh(new THREE.CylinderGeometry(1.1,1.1,34,6),pole,0,17,0),mesh(new THREE.ConeGeometry(24,9,8,1,true),cloth[i%cloth.length],0,36,0),box(9,2.4,20,lounger,14,3,4,.8));scene.add(g)})
    const water=canvasTexture(128,128,c=>{c.fillStyle='#38c7d6';c.fillRect(0,0,128,128);for(let n=0;n<60;n++){c.strokeStyle='#e6fbff55';c.beginPath();c.moveTo(n*37%128,n*53%128);c.quadraticCurveTo(n*37%128+6,n*53%128-4,n*37%128+14,n*53%128);c.stroke()}})
    water.wrapS=water.wrapT=THREE.RepeatWrapping;water.repeat.set(2,1)
    const pool=new THREE.Group();pool.position.copy(point(750,470));pool.add(box(84,4,34,lounger,0,4,0,1.2));const surface=mesh(new THREE.PlaneGeometry(76,26),new THREE.MeshStandardMaterial({map:water,roughness:.1,metalness:.2,emissive:'#1a8fa0',emissiveIntensity:.35}),0,6.3,0);surface.rotation.x=-Math.PI/2;surface.castShadow=false;pool.add(surface,box(86,.8,36,tube,0,6.2,0,.2));pool.rotation.y=.05;scene.add(pool);spin.push(surface)
    const bulbs:THREE.Vector3[]=[];const posts=spots.map(([x,z])=>point(x,z,30))
    for(let i=0;i<posts.length-1;i++)for(let n=0;n<=8;n++){const t=n/8,p=posts[i].clone().lerp(posts[i+1],t);p.y-=Math.sin(t*Math.PI)*5;bulbs.push(p)}
    const string=new THREE.InstancedMesh(new THREE.SphereGeometry(1.3,6,4),white,bulbs.length),m=new THREE.Matrix4()
    bulbs.forEach((b,i)=>{m.makeTranslation(b.x,b.y,b.z);string.setMatrixAt(i,m)});string.castShadow=false;scene.add(string)
  }
  if(track.id==='dock'){
    // The last ferry, moored past the north stand, and a container crane on its own pier.
    const hull=new THREE.MeshStandardMaterial({color:'#e9e4d6',roughness:.5}),stripe=new THREE.MeshStandardMaterial({color:'#1d3c4a',roughness:.6}),glass=neonMaterial('#ffd9a0',glow*.5)
    const ferry=new THREE.Group();ferry.position.set(-120,-26,-585)
    ferry.add(box(380,22,70,stripe,0,8,0,8),box(372,10,66,hull,0,22,0,4),box(250,18,56,hull,-20,36,0,4),box(160,14,46,hull,-30,52,0,4),box(60,26,14,stripe,40,70,0,3))
    for(const y of [36,52])for(const side of [-1,1])ferry.add(box(y===36?230:140,3,1,glass,-25,y+2,side*(y===36?28.4:23.4),.3))
    const funnel=mesh(signPlane(56,18),new THREE.MeshBasicMaterial({map:signTexture('ÚLTIMO FERRY','DANZ · 06:00',track.accent)}),40,72,7.2);funnel.castShadow=false;ferry.add(funnel)
    ferry.userData.bob=ferry.position.y;scene.add(ferry);spin.push(ferry)
    const crane=new THREE.Group();crane.position.set(660,-26,-330);crane.rotation.y=Math.PI/4
    const yellow=new THREE.MeshStandardMaterial({color:'#f2b632',roughness:.55,metalness:.3})
    crane.add(box(90,8,140,stripe,0,4,0,2))
    for(const [x,z] of [[-30,-50],[30,-50],[-30,50],[30,50]])crane.add(box(6,150,6,yellow,x,82,z,1))
    crane.add(box(70,8,110,yellow,0,150,0,1),box(260,8,10,yellow,-60,162,0,1),box(10,30,10,yellow,0,180,0,1))
    const beacon=mesh(new THREE.SphereGeometry(3,8,6),neonMaterial('#ff4b4b',glow),-188,166,0);crane.add(beacon);scene.add(crane)
  }
  if(track.id==='ocho'&&clearOfRoad(track,500,495,40)){
    // A giant neon 8 in the lower lobe, turning slowly over the crossing.
    const eight=new THREE.Group();eight.position.copy(point(500,495))
    eight.add(box(30,6,30,steel,0,3,0,1.5),mesh(new THREE.CylinderGeometry(2,2,40,8),steel,0,20,0))
    const sign=new THREE.Group();sign.position.y=78
    for(const [y,r] of [[-19,20],[19,16]] as const){const ring=mesh(new THREE.TorusGeometry(r,3.2,10,40),tube,0,y,0);ring.castShadow=false;sign.add(ring)}
    eight.add(sign);spin.push(sign);scene.add(eight)
  }
  if(track.id==='cuesta'&&clearOfRoad(track,905,560,30)){
    // A wind turbine on the hill corner; its rotor turns (still with reduced motion off).
    const white=new THREE.MeshStandardMaterial({color:'#eef1ec',roughness:.5}),turbine=new THREE.Group();turbine.position.copy(point(905,560))
    turbine.add(mesh(new THREE.CylinderGeometry(2.4,4.2,130,10),white,0,65,0),box(14,9,9,white,0,132,0,2))
    const rotor=new THREE.Group();rotor.position.set(8,132,0);rotor.rotation.y=Math.PI/2;rotor.userData.rotor=true
    for(let n=0;n<3;n++){const blade=box(3,48,1.4,white,0,24,0,.6),arm=new THREE.Group();arm.rotation.z=n*Math.PI*2/3;arm.add(blade);rotor.add(arm)}
    rotor.add(mesh(new THREE.SphereGeometry(3.6,10,8),tube,0,0,0));turbine.add(rotor);spin.push(rotor);scene.add(turbine)
  }
  if(track.id==='backstage'){
    // A lighting truss with four moving heads sweeping the infield, and stacks of flightcases.
    const spot=[[90,180],[85,250]].find(([x,z])=>clearOfRoad(track,x,z,60))
    if(spot){
      const rig=new THREE.Group();rig.position.copy(point(spot[0],spot[1]))
      for(const [x,z] of [[-22,-22],[22,-22],[22,22],[-22,22]])rig.add(box(3,70,3,steel,x,35,z,.4))
      for(const side of [-1,1])rig.add(box(50,3,3,steel,0,70,side*22,.4),box(3,3,50,steel,side*22,70,0,.4))
      const beam=new THREE.MeshBasicMaterial({map:glowTexture([[0,'rgba(255,255,255,0.5)'],[.5,'rgba(255,255,255,0.12)'],[1,'rgba(0,0,0,0)']]),color:track.accent,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})
      for(const [x,z] of [[-22,-22],[22,-22],[22,22],[-22,22]]){
        const head=new THREE.Group();head.position.set(x,66,z);head.add(box(7,7,7,steel,0,0,0,1.5))
        const cone=mesh(new THREE.ConeGeometry(26,110,16,1,true),beam,0,-55,0);cone.castShadow=cone.receiveShadow=false;head.add(cone);head.rotation.z=.5;head.userData.sweep=true;rig.add(head);spin.push(head)
      }
      scene.add(rig)
    }
    const caseMat=new THREE.MeshStandardMaterial({color:'#15191c',roughness:.55}),edge=new THREE.MeshStandardMaterial({color:'#b7c0bb',metalness:.85,roughness:.25})
    for(const [x,z] of [[110,320],[975,260],[975,470],[600,25]]){
      if(!clearOfRoad(track,x,z,40))continue
      const stack=new THREE.Group();stack.position.copy(point(x,z))
      for(let n=0;n<3;n++){stack.add(box(26,12,18,caseMat,(n%2)*5,6+n*12,0,1.2),box(27,1.2,19,edge,(n%2)*5,12+n*12,0,.3))}
      const label=mesh(new THREE.PlaneGeometry(22,7),new THREE.MeshBasicMaterial({map:signTexture('DANZ','FRÁGIL',track.accent)}),0,18,9.2);label.castShadow=false;stack.add(label);scene.add(stack)
    }
  }
  return {spin,neon}
}
// v8 OBJETOS: spinning DANZ boxes (hidden while they respawn), CHARCOS on the road and a shield bubble.
function addItems(scene:THREE.Scene,track:Track,karts:THREE.Object3D[],reduced:boolean){
  // Gold, not pink: a box must never be mistaken for a kart (LA ZURDA is pink).
  const face=canvasTexture(128,128,c=>{const g=c.createLinearGradient(0,0,128,128);g.addColorStop(0,'#fff1a8');g.addColorStop(1,'#ffc93c');c.fillStyle=g;c.fillRect(0,0,128,128);c.strokeStyle='#16282b';c.lineWidth=10;c.strokeRect(5,5,118,118);c.fillStyle='#16282b';c.font='900 76px Arial';c.textAlign='center';c.fillText('?',64,92)})
  const boxMaterial=new THREE.MeshStandardMaterial({map:face,emissive:'#ffd23f',emissiveIntensity:.3,roughness:.4,transparent:true,opacity:.92})
  const geometry=new THREE.BoxGeometry(18,18,18),glow=new THREE.SpriteMaterial({map:glowTexture([[0,'rgba(255,226,122,0.7)'],[.5,'rgba(255,200,80,0.2)'],[1,'rgba(0,0,0,0)']]),depthWrite:false,blending:THREE.AdditiveBlending})
  const boxes=track.boxes.map(b=>{const p=boxPoint(track,b),m=mesh(geometry,boxMaterial,p.x-500,p.z+16,p.y-360),halo=new THREE.Sprite(glow);halo.scale.set(34,34,1);m.add(halo);m.castShadow=false;scene.add(m);return m})
  const oil=new THREE.MeshStandardMaterial({color:'#11161a',roughness:.08,metalness:.6,transparent:true,opacity:.86,depthWrite:false})
  const drops=Array.from({length:10},()=>{const m=mesh(new THREE.CircleGeometry(17,20),oil,0,0,0);m.rotation.x=-Math.PI/2;m.visible=false;m.castShadow=false;m.renderOrder=3;scene.add(m);return m})
  const bubbleMaterial=new THREE.MeshBasicMaterial({color:'#82dadd',transparent:true,opacity:.22,depthWrite:false})
  const bubbles=karts.map(k=>{const m=mesh(new THREE.SphereGeometry(26,16,12),bubbleMaterial,0,10,0);m.castShadow=false;m.visible=false;m.name='escudo';k.add(m);return m})
  // ONDA: a violet ring of bass that swells off the kart it hits.
  const ringMaterial=new THREE.MeshBasicMaterial({color:'#ba9efa',transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending})
  const rings=karts.map(k=>{const m=mesh(new THREE.RingGeometry(20,26,32),ringMaterial.clone(),0,6,0);m.rotation.x=-Math.PI/2;m.castShadow=false;m.visible=false;k.add(m);return m})
  return (s:Race,now:number)=>{
    boxes.forEach((m,i)=>{m.visible=Boolean(s.items)&&(s.boxes?.[i]??Infinity)<=s.elapsed;if(!reduced){m.rotation.y=now*.002+i;m.rotation.x=.4;m.position.y=boxPoint(track,track.boxes[i]).z+16+Math.sin(now*.004+i)*2}})
    drops.forEach((m,i)=>{const d=s.drops?.[i];m.visible=Boolean(d);if(d)m.position.set(d.x-500,d.z+5.5,d.y-360)})
    bubbles.forEach((m,i)=>{const on=(s.cars[i]?.shield??0)>0;m.visible=on;if(on&&!reduced)m.scale.setScalar(1+Math.sin(now*.01)*.05)})
    rings.forEach((m,i)=>{const at=s.cars[i]?.waved,age=at===undefined?1:(s.elapsed-at)/650;m.visible=age>=0&&age<1;if(m.visible){m.scale.setScalar(reduced?1.3:1+age*1.8);(m.material as THREE.MeshBasicMaterial).opacity=.85*(1-age)}})
  }
}
/** v11 VINILOS: records standing on the road, spinning, with a cream edge. They pop and fade when somebody takes them. */
function addDiscs(scene:THREE.Scene,track:Track,reduced:boolean){
  const label=canvasTexture(128,128,c=>{c.fillStyle=CREAM;c.beginPath();c.arc(64,64,64,0,7);c.fill();c.fillStyle='#171029';c.beginPath();c.arc(64,64,57,0,7);c.fill();c.strokeStyle='#4b4370';c.lineWidth=2;for(const r of [50,43,36]){c.beginPath();c.arc(64,64,r,0,7);c.stroke()}c.fillStyle='#ff2fb0';c.beginPath();c.arc(64,64,27,0,7);c.fill();c.fillStyle=CREAM;for(let n=0;n<8;n++){const a=n*Math.PI/4;c.beginPath();c.ellipse(64+Math.cos(a)*11,64+Math.sin(a)*11,7,4.6,a,0,7);c.fill()}c.fillStyle='#ffd23f';c.beginPath();c.arc(64,64,5,0,7);c.fill()})
  const at=track.discs.map(d=>boxPoint(track,d)),discs=new THREE.InstancedMesh(new THREE.CircleGeometry(9.5,28),new THREE.MeshBasicMaterial({map:label,transparent:true,alphaTest:.4,side:THREE.DoubleSide}),Math.max(1,at.length))
  const pool=new THREE.InstancedMesh(new THREE.CircleGeometry(13,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glowTexture([[0,'rgba(255,47,176,0.6)'],[1,'rgba(0,0,0,0)']]),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),Math.max(1,at.length)),o=new THREE.Object3D()
  discs.frustumCulled=pool.frustumCulled=false;pool.renderOrder=2;scene.add(discs,pool)
  return (s:Race,now:number)=>{
    discs.visible=pool.visible=Boolean(s.discs)
    if(!s.discs)return
    at.forEach((p,i)=>{
      const wait=(s.discs![i]??0)-s.elapsed,taken=DISC_RESPAWN-wait,scale=wait<=0?1:taken<160&&!reduced?1+taken/110:wait<220?1-wait/220:0
      o.position.set(p.x-500,p.z+17+(reduced?0:Math.sin(now*.004+i*.8)*1.6)+(wait>0&&taken<160?taken*.09:0),p.y-360);o.rotation.set(0,reduced?trackPoint(track,track.discs[i].at).angle+Math.PI/2:now*.0032+i*.5,0);o.scale.setScalar(scale);o.updateMatrix();discs.setMatrixAt(i,o.matrix)
      o.position.y=p.z+5.6;o.rotation.y=0;o.scale.setScalar(wait<=0?1:0);o.updateMatrix();pool.setMatrixAt(i,o.matrix)
    })
    discs.instanceMatrix.needsUpdate=pool.instanceMatrix.needsUpdate=true
  }
}
// v5: the pads the physics uses are painted on the road, each with its own look per kind.
function padPatch(track:Track,pad:Pad,height:number){
  const positions:number[]=[],uv:number[]=[],indices:number[]=[],steps=12
  for(let n=0;n<=steps;n++){
    const at=pad.at-pad.span/2+pad.span*n/steps,p=trackPoint(track,at),lift=heightAt(track,at)
    for(const [k,side] of [[0,pad.offset-pad.width/2],[1,pad.offset+pad.width/2]]){positions.push(p.x-500-Math.sin(p.angle)*side,height+lift,p.y-360+Math.cos(p.angle)*side);uv.push(n/steps,k)}
    if(n<steps){const b=n*2;indices.push(b,b+2,b+1,b+2,b+3,b+1)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g
}
function addPads(scene:THREE.Scene,track:Track,venue:ResolvedVenue,glow:number){
  const spinners:THREE.Object3D[]=[],flashes:THREE.MeshBasicMaterial[]=[]
  const chevrons=canvasTexture(256,64,c=>{c.fillStyle='#000';c.fillRect(0,0,256,64);for(let i=0;i<4;i++){c.fillStyle='#fff';c.beginPath();const x=i*64+14;c.moveTo(x,6);c.lineTo(x+30,32);c.lineTo(x,58);c.lineTo(x+14,58);c.lineTo(x+44,32);c.lineTo(x+14,6);c.closePath();c.fill()}})
  const puddle=canvasTexture(128,128,c=>{const g=c.createRadialGradient(64,64,8,64,64,62);g.addColorStop(0,'#fff');g.addColorStop(.7,'#fff');g.addColorStop(1,'#000');c.fillStyle=g;c.fillRect(0,0,128,128)})
  const sand=canvasTexture(128,64,c=>{c.fillStyle=venue.style==='stage'?'#15181b':'#e8cf98';c.fillRect(0,0,128,64);if(venue.style==='stage'){for(let x=-64;x<128;x+=20){c.fillStyle='#f2c230';c.beginPath();c.moveTo(x,0);c.lineTo(x+10,0);c.lineTo(x+42,64);c.lineTo(x+32,64);c.fill()}c.fillStyle='#0008';for(let y=10;y<64;y+=14)c.fillRect(0,y,128,4)}else for(let n=0;n<900;n++){c.fillStyle=n%2?'#b48a4a55':'#fff4';c.fillRect(n*37%128,n*53%64,2,1)}})
  sand.wrapS=THREE.RepeatWrapping
  for(const pad of track.pads){
    if(pad.kind==='spin'){
      const p=trackPoint(track,pad.at),disc=new THREE.Group();disc.position.set(p.x-500-Math.sin(p.angle)*pad.offset,5.35+heightAt(track,pad.at),p.y-360+Math.cos(p.angle)*pad.offset)
      const grooves=canvasTexture(256,256,c=>{c.fillStyle='#0b0d10';c.beginPath();c.arc(128,128,126,0,Math.PI*2);c.fill();for(let r=124;r>40;r-=4){c.strokeStyle=r%12?'#22282e':'#3a434b';c.lineWidth=1.5;c.beginPath();c.arc(128,128,r,0,Math.PI*2);c.stroke()}c.fillStyle=track.accent;c.beginPath();c.arc(128,128,38,0,Math.PI*2);c.fill();c.fillStyle='#14181b';c.font='900 22px Arial';c.textAlign='center';c.fillText('DANZ',128,136);c.fillStyle='#fff8';for(let a=0;a<6;a++){c.save();c.translate(128,128);c.rotate(a*Math.PI/3);c.fillRect(56,-3,52,6);c.restore()}})
      const record=mesh(new THREE.CircleGeometry(Math.min(pad.width,ROAD_WIDTH)/2+2,48),new THREE.MeshPhysicalMaterial({map:grooves,roughness:.25,clearcoat:1,transparent:true}),0,0,0);record.rotation.x=-Math.PI/2;record.castShadow=false;disc.add(record)
      const rim=mesh(new THREE.TorusGeometry(Math.min(pad.width,ROAD_WIDTH)/2+2,.9,6,48),neonMaterial(track.accent,glow),0,.4,0);rim.rotation.x=-Math.PI/2;rim.castShadow=false;disc.add(rim)
      disc.userData.platter=Math.sign(pad.force)||1;scene.add(disc);spinners.push(disc);continue
    }
    const material=pad.kind==='boost'?new THREE.MeshBasicMaterial({map:chevrons,color:new THREE.Color('#ffb627').multiplyScalar(glow*.7),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})
      :pad.kind==='slick'?new THREE.MeshStandardMaterial({color:'#0d1b26',roughness:.04,metalness:.4,transparent:true,opacity:.85,alphaMap:puddle,depthWrite:false,side:THREE.DoubleSide})
      :new THREE.MeshStandardMaterial({map:sand,roughness:1,transparent:true,alphaMap:puddle,depthWrite:false,side:THREE.DoubleSide})
    if(pad.kind==='rough'){const m=material as THREE.MeshStandardMaterial;m.map=sand.clone();m.map.repeat.set(Math.max(1,pad.span*track.length/40),1);m.map.needsUpdate=true}
    if(pad.kind==='boost'){chevrons.wrapS=THREE.RepeatWrapping;const t=chevrons.clone();t.wrapS=THREE.RepeatWrapping;t.repeat.set(Math.max(1,pad.span*track.length/pad.width),1);t.needsUpdate=true;(material as THREE.MeshBasicMaterial).map=t;flashes.push(material as THREE.MeshBasicMaterial)}
    const patch=mesh(padPatch(track,pad,5.3+(pad.kind==='rough'?.15:0)),material);patch.castShadow=false;patch.renderOrder=2;scene.add(patch)
    if(pad.kind==='boost'){const frame=mesh(padPatch(track,{...pad,width:pad.width+3},5.28),new THREE.MeshBasicMaterial({color:'#1a1408',side:THREE.DoubleSide}));frame.castShadow=false;frame.renderOrder=1;scene.add(frame)}
  }
  return {spinners,flashes}
}
// v6 live hazards: the meshes follow hazardState(), the same pure function the physics uses.
function stripePatch(track:Track,at:number,length:number,height:number){return padPatch(track,{kind:'rough',at,span:length/track.length,offset:0,width:ROAD_WIDTH,force:0},height)}
function addHazards(scene:THREE.Scene,track:Track,glow:number){
  const yellow=new THREE.MeshStandardMaterial({color:'#f2b632',roughness:.5,metalness:.25}),dark=new THREE.MeshStandardMaterial({color:'#1b2226',roughness:.5,metalness:.4})
  const chrome=new THREE.MeshStandardMaterial({color:'#d3dbd6',metalness:.9,roughness:.2}),warn=neonMaterial('#ff5a3c',glow),cyan=neonMaterial('#7ff3ff',glow)
  const zebra=canvasTexture(128,32,c=>{c.fillStyle='#111';c.fillRect(0,0,128,32);c.fillStyle='#f2c230';for(let x=-32;x<128;x+=16){c.beginPath();c.moveTo(x,0);c.lineTo(x+8,0);c.lineTo(x+24,32);c.lineTo(x+16,32);c.fill()}})
  const updates:((elapsed:number,now:number)=>void)[]=[]
  for(const h of track.hazards){
    // Hills: each hazard sits at the road height where it lives.
    const layer=new THREE.Group();layer.position.y=heightAt(track,h.at);scene.add(layer)
    const road=trackPoint(track,h.at),nx=-Math.sin(road.angle),ny=Math.cos(road.angle)
    if(h.kind==='forklift'){
      const t=zebra.clone();t.wrapS=THREE.RepeatWrapping;t.repeat.set(4,1);t.needsUpdate=true
      const cross=mesh(stripePatch(track,h.at,34,5.32),new THREE.MeshStandardMaterial({map:t,roughness:.8,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide}));cross.castShadow=false;cross.renderOrder=2;scene.add(cross)
      const lift=new THREE.Group()
      lift.add(box(20,10,16,yellow,-2,10,0,2),box(10,12,14,dark,-6,21,0,1.5),box(2,30,2,dark,8,20,-5,.4),box(2,30,2,dark,8,20,5,.4),box(10,1.4,2,chrome,14,6,-4,.3),box(10,1.4,2,chrome,14,6,4,.3))
      lift.add(box(12,8,12,new THREE.MeshStandardMaterial({color:'#8b6a43',roughness:.9}),15,11,0,1))
      for(const [x,z] of [[-8,-8],[-8,8],[5,-8],[5,8]]){const w=mesh(new THREE.CylinderGeometry(3.4,3.4,3,12),dark,x,3.4,z);w.rotation.x=Math.PI/2;lift.add(w)}
      const beacon=mesh(new THREE.SphereGeometry(2.4,10,8),warn,-6,29,0);lift.add(beacon);layer.add(lift)
      updates.push((elapsed,now)=>{const st=hazardState(track,h,elapsed),dir=Math.sin((elapsed/1000/h.period+h.phase)*Math.PI*2)*h.side;lift.position.set(st.x-500,5,st.y-360);lift.rotation.y=-Math.atan2(ny,nx)+(dir>0?Math.PI:0);beacon.visible=Math.floor(now/260)%2===0})
    }else if(h.kind==='drone'){
      const drone=new THREE.Group(),rotors:THREE.Object3D[]=[]
      drone.add(box(12,4,12,dark,0,0,0,1.5),box(4,3,4,cyan,6,0,0,.6),mesh(new THREE.SphereGeometry(1.6,8,6),warn,-6,2,0));drone.scale.setScalar(1.5)
      for(const [x,z] of [[-9,-9],[9,-9],[9,9],[-9,9]]){drone.add(box(10,1,1.4,dark,x/2,0,z/2,.2));const r=mesh(new THREE.CylinderGeometry(5,5,.4,12),new THREE.MeshBasicMaterial({color:'#cfe7ea',transparent:true,opacity:.45,depthWrite:false}),x,2.4,z);r.castShadow=false;drone.add(r);rotors.push(r)}
      const blob=mesh(new THREE.CircleGeometry(12,20),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.35,depthWrite:false}),0,0,0);blob.rotation.x=-Math.PI/2;blob.castShadow=false;layer.add(drone,blob)
      updates.push((elapsed,now)=>{const st=hazardState(track,h,elapsed);drone.position.set(st.x-500,24+Math.sin(now*.006)*2,st.y-360);drone.rotation.y=-road.angle;drone.rotation.z=Math.cos((elapsed/1000/h.period+h.phase)*Math.PI*2)*.25;rotors.forEach(r=>{r.scale.setScalar(.9+Math.random()*.2)});blob.position.set(st.x-500,5.4,st.y-360)})
    }else if(h.kind==='arm'){
      const base=new THREE.Group(),first=hazardState(track,h,0)
      base.position.set(first.ax-500,5,first.ay-360);base.add(mesh(new THREE.CylinderGeometry(12,14,10,20),dark,0,5,0),mesh(new THREE.CylinderGeometry(4,4,14,10),chrome,0,14,0))
      const arm=new THREE.Group();arm.position.y=18;base.add(arm)
      const length=Math.hypot(first.bx-first.ax,first.by-first.ay),bar=mesh(new THREE.CylinderGeometry(2.2,2.2,length,10),chrome,length/2,0,0);bar.rotation.z=Math.PI/2;arm.add(bar)
      arm.add(box(16,5,10,dark,length,-3,0,1),box(3,8,3,cyan,length+4,-8,0,.4),box(10,7,7,chrome,-8,0,0,1));layer.add(base)
      updates.push(elapsed=>{const st=hazardState(track,h,elapsed);arm.rotation.y=-Math.atan2(st.by-st.ay,st.bx-st.ax)})
    }else{
      const co2=h.kind==='co2',material=new THREE.MeshBasicMaterial({color:co2?'#f4fbff':'#7fd6ff',transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,blending:co2?THREE.NormalBlending:THREE.AdditiveBlending})
      const plumes:THREE.Mesh[]=[]
      for(const side of [-1,1]){
        const x=road.x+nx*side*(ROAD_WIDTH/2+8),y=road.y+ny*side*(ROAD_WIDTH/2+8)
        layer.add(box(8,co2?16:6,8,co2?dark:chrome,x-500,5+(co2?8:3),y-360,1.5),mesh(new THREE.SphereGeometry(1.8,8,6),co2?cyan:warn,x-500,co2?23:12,y-360))
        for(let n=0;n<(co2?1:3);n++){
          const plume=mesh(co2?new THREE.ConeGeometry(16,80,14,1,true):new THREE.CylinderGeometry(.6,.6,ROAD_WIDTH*.62,4),material,0,0,0);plume.castShadow=false;plume.renderOrder=3
          if(co2){plume.position.set(x-500,48,y-360);plume.rotation.set(Math.PI,0,0)}
          else{const lateral=side*(ROAD_WIDTH/2-ROAD_WIDTH*.31);plume.position.set(road.x+nx*lateral-500+Math.cos(road.angle)*(n-1)*14,18,road.y+ny*lateral-360+Math.sin(road.angle)*(n-1)*14);plume.rotation.set(0,-Math.atan2(ny,nx),Math.PI/2+side*.25)}
          layer.add(plume);plumes.push(plume)
        }
      }
      const wet=mesh(stripePatch(track,h.at,co2?46:80,5.33),new THREE.MeshStandardMaterial({color:co2?'#dfe9ec':'#0d1b26',roughness:co2?1:.04,metalness:co2?0:.4,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));wet.castShadow=false;wet.renderOrder=2;scene.add(wet)
      updates.push((elapsed,now)=>{const st=hazardState(track,h,elapsed),fade=st.active?Math.min(1,(1-st.amount)*4,st.amount*8+.2):0;material.opacity=(co2?.62:.5)*fade;(wet.material as THREE.MeshStandardMaterial).opacity=co2?.25*fade:.7*(st.active?1:Math.max(0,1-(st.amount-1)*1.5));plumes.forEach((p,i)=>{p.visible=fade>0;if(co2)p.scale.set(1+Math.sin(now*.02+i)*.08,.4+fade*.6,1+Math.cos(now*.017+i)*.08)})})
    }
  }
  return (elapsed:number,now:number)=>updates.forEach(u=>u(elapsed,now))
}
const angleBetween=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
function addHeadlights(root:THREE.Group){
  const beam=new THREE.MeshBasicMaterial({map:glowTexture([[0,'rgba(255,244,215,0.26)'],[.6,'rgba(255,236,196,0.07)'],[1,'rgba(0,0,0,0)']]),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
  const pool=mesh(new THREE.PlaneGeometry(104,54),beam,74,.8,0);pool.rotation.x=-Math.PI/2;pool.castShadow=pool.receiveShadow=false;pool.renderOrder=3
  const lamp=new THREE.MeshBasicMaterial({color:'#fff6d8'})
  root.add(pool,box(2,2.4,4,lamp,26,8,9,.3),box(2,2.4,4,lamp,26,8,-9,.3))
}
// v4: a soft contact shadow keeps every kart grounded, also in lite where real shadows are off.
let blobMaterial:THREE.MeshBasicMaterial|null=null
function contactShadow(){
  blobMaterial??=new THREE.MeshBasicMaterial({map:glowTexture([[0,'rgba(0,0,0,0.55)'],[.6,'rgba(0,0,0,0.25)'],[1,'rgba(0,0,0,0)']]),transparent:true,depthWrite:false})
  const blob=mesh(new THREE.PlaneGeometry(62,44),blobMaterial,0,.35,0);blob.rotation.x=-Math.PI/2;blob.castShadow=blob.receiveShadow=false;blob.renderOrder=1;return blob
}
// NEÓN: underglow pool in the chosen colour, stronger at night so it reads under bloom.
function underglow(color:string,night:boolean){
  const material=new THREE.MeshBasicMaterial({map:glowTexture([[0,'rgba(255,255,255,0.95)'],[.45,'rgba(255,255,255,0.45)'],[1,'rgba(255,255,255,0)']]),color:new THREE.Color(color).multiplyScalar(night?1.6:.9),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})
  const pool=mesh(new THREE.PlaneGeometry(74,52),material,0,.5,0);pool.rotation.x=-Math.PI/2;pool.castShadow=pool.receiveShadow=false;pool.renderOrder=2
  const tube=new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(night?2.4:1.4)})
  const group=new THREE.Group();group.add(pool);for(const side of [-1,1])group.add(mesh(new THREE.BoxGeometry(30,.6,.6),tube,0,3.2,side*11.5));return group
}
// K6: drift smoke in each kart's colour, from a small pooled particle system.
const SPARK_TIERS=['#ffffff','#5ac8ff','#ff9a3c','#c77dff']
function createDriftSmoke(scene:THREE.Scene){
  const count=480,positions=new Float32Array(count*3),colors=new Float32Array(count*3),born=new Float32Array(count).fill(-1e9),tint=new Float32Array(count*3)
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3))
  const dot=canvasTexture(32,32,c=>{const g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(.35,'#ffffffb0');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,32,32)})
  const points=new THREE.Points(geometry,new THREE.PointsMaterial({size:9,map:dot,vertexColors:true,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}))
  points.frustumCulled=false;scene.add(points)
  let next=0;const c=new THREE.Color()
  return {
    emit(x:number,z:number,hex:string,now:number,lift=0){const i=next;next=(next+1)%count;positions.set([x+(Math.random()-.5)*6,7+lift,z+(Math.random()-.5)*6],i*3);c.set(hex);tint.set([c.r,c.g,c.b],i*3);born[i]=now},
    step(now:number){
      for(let i=0;i<count;i++){const age=(now-born[i])/620;const k=age<1?1-age:0;positions[i*3+1]+=k>0?.22:0;colors[i*3]=tint[i*3]*k;colors[i*3+1]=tint[i*3+1]*k;colors[i*3+2]=tint[i*3+2]*k}
      geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true
    },
  }
}
// K5: confetti and fireworks when the player crosses the line. 360 additive points, ~3 s.
function createCelebration(scene:THREE.Scene){
  const count=360,positions=new Float32Array(count*3),velocity=new Float32Array(count*3),colors=new Float32Array(count*3)
  const palette=CROWD_COLORS.map(c=>new THREE.Color(c))
  for(let i=0;i<count;i++){const c=palette[i%palette.length];colors.set([c.r,c.g,c.b],i*3)}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.BufferAttribute(colors,3))
  const points=new THREE.Points(geometry,new THREE.PointsMaterial({size:5,vertexColors:true,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}))
  points.visible=false;points.frustumCulled=false;scene.add(points)
  let startedAt=-1
  return {
    fire(at:THREE.Vector3,now:number){
      startedAt=now;points.visible=true
      for(let i=0;i<count;i++){
        // Two thirds confetti from the finish line, one third fireworks over the stands.
        const firework=i%3===0,centre=firework?new THREE.Vector3((i%2?1:-1)*240,140+i%40,(i%4<2?1:-1)*300):at
        const a=Math.random()*Math.PI*2,e=Math.random()*Math.PI-(firework?Math.PI/2:0),speed=firework?60+Math.random()*50:40+Math.random()*90
        positions.set([centre.x,centre.y+(firework?0:10),centre.z],i*3)
        velocity.set([Math.cos(a)*Math.cos(e)*speed,firework?Math.sin(e)*speed:70+Math.random()*90,Math.sin(a)*Math.cos(e)*speed],i*3)
      }
      geometry.attributes.position.needsUpdate=true
    },
    step(now:number,dt:number){
      if(startedAt<0)return
      const t=(now-startedAt)/1000;if(t>3.2){points.visible=false;startedAt=-1;return}
      const s=dt/1000
      for(let i=0;i<count;i++){velocity[i*3+1]-=90*s;positions[i*3]+=velocity[i*3]*s;positions[i*3+1]+=velocity[i*3+1]*s;positions[i*3+2]+=velocity[i*3+2]*s}
      geometry.attributes.position.needsUpdate=true;(points.material as THREE.PointsMaterial).opacity=Math.max(0,1-t/3.2)
    },
  }
}
function addVenue(scene:THREE.Scene,track:Track,roadMaterial:THREE.Material,shadows:boolean,venue:ResolvedVenue):{sea:THREE.Texture}{
  // v5: every circuit paints its own ground (port concrete, stage floor, mown grass, vinyl grooves or sand).
  const club=venue.id==='night'
  const groundTexture=canvasTexture(256,256,c=>{
    const style=venue.style
    // At night the whole venue is a club floor: big soft tiles in the circuit's own colour.
    if(club){c.fillStyle='#ffffff';c.fillRect(0,0,256,256);for(let y=0;y<4;y++)for(let x=0;x<4;x++){c.fillStyle=`rgba(11,7,22,${.12+((x*7+y*13)%5)*.07})`;c.fillRect(x*64+2,y*64+2,60,60)}c.strokeStyle='#0b0716aa';c.lineWidth=3;for(let n=0;n<=256;n+=64){c.beginPath();c.moveTo(n,0);c.lineTo(n,256);c.moveTo(0,n);c.lineTo(256,n);c.stroke()}return}
    c.fillStyle=style==='stage'?'#8a8f98':style==='grass'?'#b9cf9a':style==='vinyl'?'#6b6474':style==='sand'?'#f4e6c8':style==='tile'?'#eef1ef':'#aab29a';c.fillRect(0,0,256,256)
    if(style==='grass'){for(let x=0;x<256;x+=32){c.fillStyle=(x/32)%2?'#ffffff14':'#00000012';c.fillRect(x,0,32,256)}for(let n=0;n<2600;n++){c.fillStyle=n%2?'#2b4a1c22':'#e6f4c522';c.fillRect(n*127.31%256,n*73.79%256,1,2+n%3)}}
    else if(style==='stage'){for(let n=0;n<9;n++){c.strokeStyle=n%3?'#00000022':'#ffffff10';c.lineWidth=1;c.beginPath();c.moveTo(0,n*32);c.lineTo(256,n*32);c.stroke()}for(let n=0;n<10;n++){const x=n*71%230+10,y=n*113%230+10;c.fillStyle=n%2?'#f2d24a88':'#f5f5f088';c.fillRect(x,y,18,3);c.fillRect(x+7.5,y-7.5,3,18)}}
    else if(style==='vinyl'){for(let r=4;r<190;r+=3){c.strokeStyle=r%9?'#00000020':'#ffffff12';c.beginPath();c.arc(128,128,r,0,Math.PI*2);c.stroke()}}
    else if(style==='tile'){for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=32){c.fillStyle=(x+y)%64?'#00000008':'#ffffff10';c.fillRect(x,y,32,32)}c.strokeStyle='#9aa5a755';c.lineWidth=2;for(let n=0;n<=256;n+=32){c.beginPath();c.moveTo(n,0);c.lineTo(n,256);c.stroke();c.beginPath();c.moveTo(0,n);c.lineTo(256,n);c.stroke()}}
    else if(style==='sand'){for(let n=0;n<4200;n++){c.fillStyle=n%3?'#a8874f1c':'#ffffff26';c.fillRect(n*127.31%256,n*73.79%256,1+n%2,1)}for(let y=0;y<256;y+=22){c.strokeStyle='#b0905a18';c.lineWidth=3;c.beginPath();for(let x=0;x<=256;x+=16)c.lineTo(x,y+Math.sin(x*.05+y)*5);c.stroke()}}
    else{for(let n=0;n<5200;n++){const x=n*127.31%256,y=n*73.79%256;c.fillStyle=n%3?'#28362915':'#f7e9cb28';c.fillRect(x,y,n%5?1:3,n%7?1:2)}
      for(let n=0;n<28;n++){const x=n*41.71%256,y=n*79.31%256,g=c.createRadialGradient(x,y,1,x,y,28);g.addColorStop(0,n%2?'#66784430':'#cebb8c30');g.addColorStop(1,'#0000');c.fillStyle=g;c.fillRect(x-28,y-28,56,56)}}
  });groundTexture.wrapS=groundTexture.wrapT=THREE.RepeatWrapping;groundTexture.repeat.set(venue.style==='vinyl'?3:7,venue.style==='vinyl'?2:5)
  const concrete=new THREE.MeshStandardMaterial({color:venue.ground,map:groundTexture,roughness:venue.style==='vinyl'?.35:venue.style==='stage'?.7:1,metalness:venue.style==='vinyl'?.25:0}),dark=new THREE.MeshStandardMaterial({color:club?'#3a2f66':'#33406a',roughness:.82,metalness:.16}),silver=new THREE.MeshStandardMaterial({color:'#b3bdb1',roughness:.58,metalness:.45}),lime=new THREE.MeshStandardMaterial({color:venue.curb,roughness:.85})
  const seaTex=canvasTexture(256,256,c=>{c.fillStyle=venue.water;c.fillRect(0,0,256,256);for(let n=0;n<100;n++){c.strokeStyle=n%2?'#0b071640':club?`${venue.second}66`:'#ffffff55';c.beginPath();c.moveTo(n*61%256,n*73%256);c.lineTo(n*61%256+40,n*73%256-5);c.stroke()}});seaTex.wrapS=seaTex.wrapT=THREE.RepeatWrapping;seaTex.repeat.set(18,18)
  const sea=mesh(new THREE.PlaneGeometry(7000,7000),new THREE.MeshStandardMaterial({color:club?'#ffffff':'#e8f4f4',map:seaTex,roughness:.28,metalness:.28}),0,-27,0);sea.rotation.x=-Math.PI/2;sea.castShadow=false;scene.add(sea)
  scene.add(box(1055,25,741,concrete,0,-11,0,15))
  const joints=new THREE.Group(),lineMat=new THREE.LineBasicMaterial({color:'#8d9a85',transparent:true,opacity:.12})
  for(let x=-500;x<=500;x+=65){const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,2,-350),new THREE.Vector3(x,2,350)]);joints.add(new THREE.Line(g,lineMat))}
  for(let z=-325;z<=325;z+=65){const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-510,2,z),new THREE.Vector3(510,2,z)]);joints.add(new THREE.Line(g,lineMat))}if(venue.style==='concrete'&&!club)scene.add(joints)
  const curbMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,side:THREE.DoubleSide})
  scene.add(mesh(ribbon(track,-ROAD_WIDTH/2-7,-ROAD_WIDTH/2,4.5,true,venue.curb),curbMat),mesh(ribbon(track,ROAD_WIDTH/2,ROAD_WIDTH/2+7,4.5,true,venue.curb),curbMat))
  const road=mesh(ribbon(track,-ROAD_WIDTH/2,ROAD_WIDTH/2,5),roadMaterial);road.castShadow=false;scene.add(road)
  // Thin continuous lane-edge markings improve readability at cockpit height.
  // Lift slightly above the asphalt to avoid depth flicker; no extra physics.
  const edgePaint=new THREE.MeshBasicMaterial({color:venue.id==='night'?'#e7e9ce':'#f3eee0',transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false})
  const edgeOffset=ROAD_WIDTH/2-3
  scene.add(mesh(ribbon(track,-edgeOffset,-edgeOffset+2.2,5.22),edgePaint),mesh(ribbon(track,edgeOffset-2.2,edgeOffset,5.22),edgePaint))
  const lightCase=new THREE.Color(club?venue.second:venue.curb).lerp(new THREE.Color('#5b3fd0'),club?.45:.2),shadeOf=(k:number,white=0)=>`#${lightCase.clone().multiplyScalar(k).lerp(new THREE.Color('#ffffff'),white).getHexString()}`
  // Flight cases with a pixel bevel, the same blocks as LA FUGA.
  const caseTexture=canvasTexture(96,32,c=>{c.fillStyle=shadeOf(.72);c.fillRect(0,0,96,32);c.fillStyle=shadeOf(1,.45);c.fillRect(0,0,96,4);c.fillRect(0,0,4,32);c.fillStyle=shadeOf(.34);c.fillRect(0,27,96,5);c.fillRect(92,0,4,32);c.fillStyle=shadeOf(.5);c.fillRect(20,10,56,11);c.fillStyle=shadeOf(1,.2);c.fillRect(20,10,56,3)})
  const caseMaterial=new THREE.MeshStandardMaterial({map:caseTexture})
  const barrierGeometry=new THREE.BoxGeometry(27,9,7),total=Math.floor(track.length/32)*2,barriers=new THREE.InstancedMesh(barrierGeometry,caseMaterial,total),caps=new THREE.InstancedMesh(new THREE.BoxGeometry(23,1.6,6),new THREE.MeshStandardMaterial({roughness:.7}),total),capWhite=new THREE.Color('#f2efe4'),capAccent=new THREE.Color(venue.curb)
  const transform=new THREE.Object3D();let count=0
  const gapInFence=(side:number,at:number)=>side===-1&&at>PIT_ENTRY-.01&&at<PIT_EXIT+.01,mouth=(x:number,y:number)=>Boolean(track.shortcut?.points.some(q=>Math.hypot(q.x-x,q.y-y)<track.shortcut!.width/2+16))
  addNeonRail(scene,track,venue.curb,club,(side,at,x,y)=>gapInFence(side,at)||mouth(x,y))
  addCornerMarks(scene,track,(side,at,x,y)=>gapInFence(side,at)||mouth(x,y))
  for(const side of [-1,1])for(let distance=0;distance<track.length-32;distance+=32){
    if(gapInFence(side,distance/track.length))continue
    const p=trackPoint(track,distance/track.length),offset=side*(ROAD_WIDTH/2+13),bx=p.x-Math.sin(p.angle)*offset,by=p.y+Math.cos(p.angle)*offset,lift=heightAt(track,distance/track.length)
    if(mouth(bx,by))continue
    transform.position.copy(point(bx,by,7.4+lift));transform.rotation.y=-p.angle;transform.updateMatrix();barriers.setMatrixAt(count,transform.matrix);transform.position.y=12.4+lift;transform.updateMatrix();caps.setMatrixAt(count,transform.matrix);caps.setColorAt(count,Math.floor(distance/32)%2?capWhite:capAccent);count++
  }
  barriers.count=caps.count=count;barriers.castShadow=shadows;barriers.receiveShadow=true;scene.add(barriers,caps)
  // Crew garage between the upper straight and the interior hairpin.
  const garage=new THREE.Group();garage.position.copy(point(450,200))
  garage.add(box(255,42,35,dark,0,22,0,2),box(267,5,44,silver,0,46,0,1))
  const roof=new THREE.InstancedMesh(new THREE.BoxGeometry(1.3,1.4,41),dark,28)
  for(let i=0;i<28;i++){transform.position.set(-128+i*9.5,49,0);transform.rotation.set(0,0,0);transform.updateMatrix();roof.setMatrixAt(i,transform.matrix)}garage.add(roof)
  for(let i=0;i<3;i++){garage.add(box(62,28,1,concrete,-82+i*81,19,18,.3));for(let j=0;j<7;j++)garage.add(box(60,.5,1,dark,-82+i*81,7+j*3.5,19,.1))}
  const sign=mesh(new THREE.PlaneGeometry(188,38),new THREE.MeshBasicMaterial({map:signTexture('DANZPORTER',track.name,venue.curb)}),0,45,23);garage.add(sign)
  // Only where it leaves the road and any ATAJO clear (not on EL OCHO or LA CUESTA).
  if([[322,200],[450,200],[578,200]].every(([x,z])=>clearOfRoad(track,x,z,24)))scene.add(garage)
  const containerMat=new THREE.MeshStandardMaterial({color:'#8c9d83',metalness:.2,roughness:.72})
  for(const [x,z,color] of [[945,250,'#768e83'],[920,600,'#bc906d'],[80,60,'#718b7b']] as const){
    if(!clearOfRoad(track,x,z,50))continue
    const container=new THREE.Group();container.position.copy(point(x,z));const body=box(76,37,38,containerMat,0,20,0,1);body.material=(body.material as THREE.MeshStandardMaterial).clone();(body.material as THREE.MeshStandardMaterial).color.set(color);container.add(body)
    for(let i=0;i<11;i++)container.add(box(1.4,34,39,silver,-34+i*6.7,20,0,.2));scene.add(container)
  }
  for(const [x,z,h] of [[85,125,89],[910,637,85],[310,665,74],[620,58,80],[72,590,94]])if(clearOfRoad(track,x,z,30))scene.add(palm(x-500,z-360,h))
  // Port-side scrub and gravel stay clear of the race and service lane.
  // Instancing keeps the extra natural detail to two draw calls.
  const plants=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:1,flatShading:true}),90)
  const stones=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#9d9b82',roughness:1,flatShading:true}),60)
  const servicePoints=Array.from({length:21},(_,n)=>pitPoint(track,n/20));let plantCount=0,stoneCount=0
  for(let n=0;n<180;n++){
    const x=55+(n*137.23%890),z=45+(n*91.37%630)
    if(projectTrack(track,{x,y:z}).distance<ROAD_WIDTH/2+26||servicePoints.some(p=>Math.hypot(p.x-x,p.y-z)<35)||(x>300&&x<600&&z>165&&z<235))continue
    transform.position.copy(point(x,z,5));transform.rotation.set(0,n*1.79,0)
    if(plantCount<(venue.style==='grass'?90:venue.style==='stage'||venue.style==='vinyl'?0:45)){transform.scale.set(8+n%9,4+n%7,6+n%9);transform.updateMatrix();plants.setMatrixAt(plantCount,transform.matrix);plants.setColorAt(plantCount,new THREE.Color(venue.plant).offsetHSL(0,0,n%3?0:.08));plantCount++}
    if(stoneCount<60){transform.position.x+=15;transform.position.y=3;transform.scale.set(3+n%4,2+n%2,4+n%3);transform.updateMatrix();stones.setMatrixAt(stoneCount++,transform.matrix)}
  }
  plants.count=plantCount;stones.count=stoneCount;plants.castShadow=shadows;plants.receiveShadow=stones.receiveShadow=true;scene.add(plants,stones)
  transform.scale.set(1,1,1)
  // Floodlights and speaker stacks give the circuit its club/paddock identity.
  const lampMat=new THREE.MeshBasicMaterial({color:'#fff1cc'})
  for(const [x,z] of [[170,65],[865,65],[80,640],[935,510]]){if(!clearOfRoad(track,x,z,20))continue;const p=point(x,z);scene.add(mesh(new THREE.CylinderGeometry(1.5,2.3,85,8),silver,p.x,42,p.z),box(23,8,9,dark,p.x,85,p.z,1),box(20,5,.7,lampMat,p.x,85,p.z+5,.3))}
  const start=trackPoint(track,0),gantry=new THREE.Group();gantry.position.copy(point(start.x,start.y));gantry.rotation.y=-start.angle
  for(const side of [-1,1])gantry.add(box(5,102,5,silver,0,51,side*62,1))
  gantry.add(box(8,7,130,dark,0,106,0,1))
  const banner=mesh(new THREE.PlaneGeometry(105,20),new THREE.MeshBasicMaterial({map:signTexture('DANZ','START / FINISH')}),5,106,0);banner.rotation.y=Math.PI/2;gantry.add(banner);hangOverRoad(scene,gantry)
  const gridTexture=canvasTexture(128,128,c=>{for(let y=0;y<8;y++)for(let x=0;x<8;x++){c.fillStyle=(x+y)%2?'#12252c':'#e8edd4';c.fillRect(x*16,y*16,16,16)}})
  const grid=mesh(new THREE.PlaneGeometry(15,ROAD_WIDTH-4),new THREE.MeshStandardMaterial({map:gridTexture,roughness:.9}),0,5.15,0);grid.rotation.x=-Math.PI/2;gantry.add(grid)
  const routePoints=[];for(let d=0;d<track.length;d+=16){const p=trackPoint(track,d/track.length);routePoints.push(point(p.x,p.y,5.12+heightAt(track,d/track.length)))}routePoints.push(routePoints[0].clone())
  const route=new THREE.Line(new THREE.BufferGeometry().setFromPoints(routePoints),new THREE.LineDashedMaterial({color:'#cedca5',transparent:true,opacity:.19,dashSize:7,gapSize:13}));route.computeLineDistances();scene.add(route)
  addPitLane(scene,track,lime,silver,dark)
  addElevation(scene,track,concrete,dark,silver,venue)
  addShortcut(scene,track,venue,dark)
  addFrame(scene,track,venue,shadows)
  // Kept out of the batch: each one hides on its own while it stands between the chase camera and the kart.
  const over=overheads(scene);over.forEach(g=>g.removeFromParent());batchMeshes(scene);if(over.length)scene.add(...over)
  return {sea:seaTex}
}

/**
 * v8 MARCO: each circuit is framed by its own world instead of the same four grandstands.
 * Everything stands off the slab (|x|>540 or |z|>385 in scene units), is static and gets batched.
 */
function addFrame(scene:THREE.Scene,track:Track,venue:ResolvedVenue,shadows:boolean){
  const g=new THREE.Group(),night=venue.id==='night'
  const flat=(color:string,extra:THREE.MeshStandardMaterialParameters={})=>new THREE.MeshStandardMaterial({color,roughness:.8,...extra})
  const block=(w:number,h:number,d:number,m:THREE.Material,x:number,y:number,z:number,ry=0)=>{const b=mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);b.rotation.y=ry;b.castShadow=shadows;g.add(b);return b}
  const glow=(hex:string)=>new THREE.MeshBasicMaterial({color:new THREE.Color(hex).multiplyScalar(night?1.6:1)})
  const windows=(base:string,lit:string)=>canvasTexture(64,128,c=>{c.fillStyle=base;c.fillRect(0,0,64,128);for(let y=6;y<128;y+=12)for(let x=5;x<64;x+=12){c.fillStyle=((x*7+y*3)%5)<(night?3:1)?lit:'#0000002a';c.fillRect(x,y,7,7)}})
  const ring=(n:number,place:(x:number,z:number,ry:number,i:number)=>void)=>{for(let i=0;i<n;i++){const t=i/n,side=Math.floor(t*4),u=(t*4)%1;const [x,z,ry]=side===0?[-560+u*1120,-430,0]:side===1?[600,-330+u*660,Math.PI/2]:side===2?[560-u*1120,430,Math.PI]:[-600,330-u*660,-Math.PI/2];if(side===2&&Math.abs(x)<470)continue;place(x,z,ry,i)}}
  if(track.id==='dock'){
    // Port: ship-to-shore cranes, stacked containers and the last ferry moored off the quay.
    const crane=flat('#d9a03a',{metalness:.3}),steel=flat('#2d3d44',{metalness:.4})
    for(const [x,z,ry] of [[-300,-450,0],[60,-450,0],[650,-120,Math.PI/2]] as const){const c=new THREE.Group();c.position.set(x,-27,z);c.rotation.y=ry
      for(const sx of [-26,26])for(const sz of [-18,18])c.add(mesh(new THREE.BoxGeometry(5,150,5),crane,sx,75,sz))
      c.add(mesh(new THREE.BoxGeometry(62,8,44),crane,0,150,0),mesh(new THREE.BoxGeometry(10,8,190),crane,0,165,-40),mesh(new THREE.BoxGeometry(18,14,18),steel,0,152,40),mesh(new THREE.BoxGeometry(2,70,2),steel,0,125,-100));g.add(c)}
    const colours=['#b8533e','#2f6f8f','#d9a03a','#5f7f5a','#c9c2b0','#7a4a8a']
    let k=0;for(const [x,z] of [[-640,240],[-640,40],[-640,-160],[-560,-440],[460,-440],[650,330]] as const)for(let h=0;h<3-(k%2);h++){block(76,36,36,flat(colours[(k*5+h)%colours.length],{metalness:.2}),x,-27+18+h*36,z,(k%3)*.02);k++}
    const ferry=new THREE.Group();ferry.position.set(780,-27,120);ferry.rotation.y=Math.PI/2;ferry.add(mesh(new THREE.BoxGeometry(420,40,90),flat('#eae6da'),0,20,0),mesh(new THREE.BoxGeometry(300,30,70),flat('#f4f1e8'),-20,55,0),mesh(new THREE.BoxGeometry(260,6,74),glow('#ffd23f'),-20,46,0),mesh(new THREE.CylinderGeometry(12,14,40,10),flat('#c93b3b'),80,90,0));g.add(ferry)
  }else if(track.id==='backstage'){
    // Backstage: truss towers, speaker walls and the back of the main stage's LED wall.
    const truss=flat('#9aa3ab',{metalness:.6,roughness:.4}),black=flat('#121519'),led=canvasTexture(256,64,c=>{const gr=c.createLinearGradient(0,0,256,0);gr.addColorStop(0,'#2fd3e0');gr.addColorStop(.5,'#ba9efa');gr.addColorStop(1,'#ff6fa8');c.fillStyle=gr;c.fillRect(0,0,256,64);c.fillStyle='#0008';for(let x=0;x<256;x+=4)c.fillRect(x,0,1,64);for(let y=0;y<64;y+=4)c.fillRect(0,y,256,1)})
    ring(14,(x,z,ry,i)=>{if(i%2){block(10,170,10,truss,x,58,z,ry);block(10,10,10,glow('#82dadd'),x,146,z,ry)}else{block(60,90,30,black,x,18,z,ry);for(let n=0;n<3;n++)block(42,4,2,glow(n%2?'#2fd3e0':'#ba9efa'),x,0+n*28,z+(z>0?-16:16)*(Math.abs(z)>300?1:0),ry)}})
    const wall=mesh(new THREE.PlaneGeometry(700,120),new THREE.MeshBasicMaterial({map:led,side:THREE.DoubleSide}),0,60,-470);g.add(wall,mesh(new THREE.BoxGeometry(720,8,12),black,0,124,-470))
  }else if(track.id==='speedway'){
    // Speedway keeps the classic grandstands and adds a race-control tower and tall floodlight masts.
    const white=flat('#eceae4'),red=flat('#d8402b'),glass=flat('#24424f',{metalness:.5,roughness:.15})
    for(const [x,z,ry] of [[0,-450,0],[-610,0,-Math.PI/2],[610,0,Math.PI/2]] as const){const s=new THREE.Group();s.position.set(x,-27,z);s.rotation.y=ry;for(let r=0;r<5;r++)s.add(mesh(new THREE.BoxGeometry(620,8,16),r%2?white:red,0,10+r*10,-r*16));s.add(mesh(new THREE.BoxGeometry(640,6,90),white,0,64,-34));g.add(s)}
    block(50,120,50,white,-620,33,-420);block(70,26,70,glass,-620,106,-420);block(74,6,74,red,-620,122,-420)
    for(const [x,z] of [[-640,-440],[640,-440],[640,440],[-640,440]] as const){block(6,220,6,white,x,83,z);block(40,16,6,glow('#fff4d6'),x,196,z)}
  }else if(track.id==='vinilo'){
    // Vinyl: speaker stacks the size of houses and giant record sleeves leaning against the walls.
    const cabinet=flat('#16131a'),cone=flat('#2b2731',{roughness:.4}),sleeves=['#ff6fa8','#ffb627','#2fd3e0','#ba9efa','#d9ff6b']
    ring(12,(x,z,ry,i)=>{if(i%3===0){const s=new THREE.Group();s.position.set(x,-27,z);s.rotation.y=ry;for(let h=0;h<3;h++){s.add(mesh(new THREE.BoxGeometry(70,46,40),cabinet,0,23+h*46,0));const c1=mesh(new THREE.CylinderGeometry(16,16,3,20),cone,0,23+h*46,z>0?-21:21);c1.rotation.x=Math.PI/2;s.add(c1)}g.add(s)}else{const art=canvasTexture(128,128,c=>{c.fillStyle=sleeves[i%sleeves.length];c.fillRect(0,0,128,128);c.fillStyle='#0b0b0e';c.beginPath();c.arc(64+((i*13)%30)-15,64,44,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.font='900 22px Arial';c.textAlign='center';c.fillText(['DANZ','127','FUNK','B-SIDE','LP'][i%5],64,118)});const sl=mesh(new THREE.BoxGeometry(110,110,4),new THREE.MeshStandardMaterial({map:art,roughness:.6}),x,28,z);sl.rotation.y=ry;sl.rotation.x=-.12;g.add(sl)}})
  }else if(track.id==='terraza'){
    // Rooftop: the city skyline all around, with lit windows at night.
    const tex=[windows('#9fb3c2','#ffe6a8'),windows('#c7c0b2','#ffd38a'),windows('#6d7f92','#fff0c8')]
    ring(22,(x,z,ry,i)=>{const h=60+((i*53)%9)*22,w=70+((i*31)%4)*20,m=new THREE.MeshStandardMaterial({color:night?'#8f7be0':'#ffffff',map:tex[i%3],roughness:.6});m.map!.wrapS=m.map!.wrapT=THREE.RepeatWrapping;m.map!.repeat.set(w/64,h/64);const out=1.2+((i*17)%3)*.15;block(w,h,w,m,x*out,-27+h/2,z*out,ry)})
    // The pool: the widest calm spot in the infield, clear of the road, the ATAJO and the pit lane.
    let best={x:0,y:0,room:0}
    for(let x=120;x<=880;x+=20)for(let y=90;y<=560;y+=20){const room=projectTrack(track,{x,y}).distance-ROAD_WIDTH/2-26;if(room>best.room&&clearOfRoad(track,x,y,40)&&!(y>520&&x>230&&x<770)&&Math.hypot(x-750,y-470)>150)best={x,y,room}}
    if(best.room>30){const w=Math.min(190,best.room*2.2),d=Math.min(90,best.room*1.4),water=canvasTexture(128,128,c=>{c.fillStyle='#2ec4d6';c.fillRect(0,0,128,128);c.strokeStyle='#ffffff55';for(let n=0;n<40;n++){c.beginPath();c.moveTo(n*37%128,n*53%128);c.quadraticCurveTo(n*37%128+8,n*53%128-5,n*37%128+18,n*53%128);c.stroke()}c.fillStyle='#ffffff2a';for(let x=8;x<128;x+=32)c.fillRect(x,0,3,128)})
      const pool=new THREE.Group();pool.position.copy(point(best.x,best.y));pool.add(mesh(new THREE.BoxGeometry(w+10,3,d+10),flat('#f4f6f2'),0,5.5,0));const surface=mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({map:water,roughness:.05,metalness:.1,emissive:'#178ea0',emissiveIntensity:night?.8:.25}),0,7.2,0);surface.rotation.x=-Math.PI/2;surface.castShadow=false;pool.add(surface)
      for(const sx of [-1,1])pool.add(mesh(new THREE.TorusGeometry(3,.6,4,10,Math.PI),flat('#c9d2d4',{metalness:.7}),sx*(w/2-8),9,-d/2));g.add(pool)}
    block(1080,10,3,flat('#dfe7ea',{transparent:true,opacity:.35,roughness:.1}),0,10,-374);block(1080,10,3,flat('#dfe7ea',{transparent:true,opacity:.35,roughness:.1}),0,10,374)
  }else if(track.id==='ocho'){
    // EL OCHO: an old factory district, saw-tooth roofs and two chimneys.
    const brick=flat('#8a4b3c'),roof=flat('#3a4146'),chimney=flat('#b05a45')
    ring(10,(x,z,ry,i)=>{const sh=new THREE.Group();sh.position.set(x,-27,z);sh.rotation.y=ry;sh.add(mesh(new THREE.BoxGeometry(110,50,70),brick,0,25,0));for(let n=0;n<4;n++){const r=mesh(new THREE.BoxGeometry(26,20,72),roof,-40+n*27,58,0);r.rotation.z=.6;sh.add(r)}g.add(sh);if(i%5===2){block(14,200,14,chimney,x,73,z+(z>0?40:-40));block(18,8,18,flat('#2a2a2a'),x,176,z+(z>0?40:-40))}})
  }else if(track.id==='cuesta'){
    // LA CUESTA: green hills roll away on every side, with pines on the slopes.
    const hill=new THREE.MeshStandardMaterial({color:new THREE.Color(venue.ground).offsetHSL(0,0,-.05),roughness:1,flatShading:true}),pine=flat('#2f5a2a',{flatShading:true}),trunk=flat('#5a4030')
    ring(16,(x,z,_ry,i)=>{const r=100+((i*37)%5)*25,h=70+((i*29)%6)*25,hm=mesh(new THREE.ConeGeometry(r,h,7,1),hill,x*1.3,-27+h/2,z*1.3);hm.rotation.y=i;hm.castShadow=false;g.add(hm)
      for(let n=0;n<3;n++){const px=x*1.1+((n*41+i*13)%60)-30,pz=z*1.1+((n*67+i*7)%60)-30;g.add(mesh(new THREE.CylinderGeometry(2,2,10,5),trunk,px,-20,pz),mesh(new THREE.ConeGeometry(12,34,6),pine,px,2,pz))}})
  }
  scene.add(g)
}

/**
 * v6 heights: EL OCHO's deck stands on pillars with guard rails; LA CUESTA's road sits on grassy banks.
 * Flat circuits add nothing.
 */
function addElevation(scene:THREE.Scene,track:Track,ground:THREE.Material,dark:THREE.Material,metal:THREE.Material,venue:ResolvedVenue){
  if(!track.z.some(z=>z>1))return
  const bridge=track.id==='ocho',transform=new THREE.Object3D()
  if(!bridge){
    // Embankment: a sloped skirt from each kerb down to the ground.
    const positions:number[]=[],indices:number[]=[],n=track.points.length,cross=crossingOf(track)
    // Where the climb passes over the lap the bank opens, so the road below runs under a bridge and not through a hill.
    const open=(x:number,y:number,z:number)=>Boolean(cross)&&z>20&&Math.hypot(x-cross!.x,y-cross!.y)<ROAD_WIDTH*1.3&&Math.abs(-(x-cross!.x)*Math.sin(cross!.angle)+(y-cross!.y)*Math.cos(cross!.angle))<ROAD_WIDTH/2+34
    for(const side of [-1,1])for(let i=0;i<=n;i++){
      const k=i%n,p=track.points[k],next=track.points[(k+1)%n],prev=track.points[(k-1+n)%n],a=Math.atan2(next.y-prev.y,next.x-prev.x),z=track.z[k]
      const edge=side*(ROAD_WIDTH/2+7),foot=side*(ROAD_WIDTH/2+7+z*1.6)
      positions.push(p.x-500-Math.sin(a)*edge,4.4+z,p.y-360+Math.cos(a)*edge,p.x-500-Math.sin(a)*foot,1,p.y-360+Math.cos(a)*foot)
      if(i<n&&!open(p.x,p.y,z)){const b=(side<0?0:(n+1))*2+i*2;indices.push(b,b+2,b+1,b+2,b+3,b+1)}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals()
    // v8: darker banks than the ground so the climb reads from above, and yellow arrows painted on every ramp.
    const bank=mesh(g,new THREE.MeshStandardMaterial({color:new THREE.Color(venue.plant).lerp(new THREE.Color('#1d2a16'),.3),roughness:1,flatShading:true,side:THREE.DoubleSide}));bank.castShadow=false;scene.add(bank)
    const arrow=new THREE.MeshBasicMaterial({color:'#ffd23f',transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}),shape=new THREE.Shape([new THREE.Vector2(-6,-8),new THREE.Vector2(6,0),new THREE.Vector2(-6,8),new THREE.Vector2(-2,0)])
    const arrowGeometry=new THREE.ShapeGeometry(shape);let last=-1
    for(let d=0;d<track.length;d+=12){const at=d/track.length,slope=slopeAt(track,at);if(Math.abs(slope)<.06||d-last<120)continue;last=d
      const p=trackPoint(track,at);for(const off of [-30,0,30]){const a=mesh(arrowGeometry,arrow,p.x-500-Math.sin(p.angle)*off,5.4+heightAt(track,at),p.y-360+Math.cos(p.angle)*off);a.rotation.x=-Math.PI/2;a.rotation.z=-p.angle;a.castShadow=a.receiveShadow=false;a.renderOrder=2;scene.add(a)}}
    return
  }
  // Bridge: pillars under both edges and a guard rail on the deck, never standing on the road below.
  const below=(x:number,y:number,at:number)=>track.points.some((q,i)=>{const arc=Math.abs(track.lengths[i]-at*track.length);return Math.min(arc,track.length-arc)>200&&Math.hypot(q.x-x,q.y-y)<ROAD_WIDTH/2+10})
  const pillars=new THREE.InstancedMesh(new THREE.BoxGeometry(7,1,7),ground,120),rails=new THREE.InstancedMesh(new THREE.BoxGeometry(16,6,3),metal,160)
  let pc=0,rc=0
  for(let d=0;d<track.length;d+=14){
    const at=d/track.length,z=heightAt(track,at);if(z<5)continue
    const p=trackPoint(track,at)
    for(const side of [-1,1]){
      const off=side*(ROAD_WIDTH/2+2),x=p.x-Math.sin(p.angle)*off,y=p.y+Math.cos(p.angle)*off
      transform.position.copy(point(x,y,z+7.5));transform.rotation.set(0,-p.angle,0);transform.scale.set(1,1,1);transform.updateMatrix();if(rc<160)rails.setMatrixAt(rc++,transform.matrix)
      if(Math.round(d/14)%4===0&&z>9&&!below(x,y,at)&&pc<120){transform.position.copy(point(x,y,(z+4)/2));transform.scale.set(1,z+4,1);transform.updateMatrix();pillars.setMatrixAt(pc++,transform.matrix)}
    }
  }
  pillars.count=pc;rails.count=rc;scene.add(pillars,rails)
  // The deck's underside, so the road below reads as a tunnel.
  const positions:number[]=[],indices:number[]=[];let rows=0
  for(let d=0;d<=track.length;d+=8){const at=d/track.length,z=heightAt(track,at);if(z<3){if(rows){scene.add(slab());}continue}const p=trackPoint(track,at);for(const side of [-1,1])positions.push(p.x-500-Math.sin(p.angle)*side*(ROAD_WIDTH/2+7),z+1.5,p.y-360+Math.cos(p.angle)*side*(ROAD_WIDTH/2+7));if(rows){const b=(rows-1)*2;indices.push(b,b+1,b+2,b+1,b+3,b+2)}rows++}
  function slab(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions.splice(0),3));g.setIndex(indices.splice(0));g.computeVertexNormals();rows=0;const m=mesh(g,new THREE.MeshStandardMaterial({color:'#3a4448',roughness:.9,side:THREE.DoubleSide}));m.castShadow=true;return m}
  if(rows)scene.add(slab())
  void dark
}
/** v6 ATAJO: gravel (or a narrow plank) with tyre walls, a sign at the entry and the road it cuts. */
function addShortcut(scene:THREE.Scene,track:Track,venue:ResolvedVenue,dark:THREE.Material){
  const sc=track.shortcut;if(!sc)return
  const plank=sc.surface==='plank',n=sc.points.length,positions:number[]=[],uv:number[]=[],indices:number[]=[]
  const lift=(i:number)=>sc.z[0]+(sc.z[1]-sc.z[0])*sc.lengths[i]/sc.length
  for(let i=0;i<n;i++){
    const p=sc.points[i],q=sc.points[Math.min(n-1,i+1)],o=sc.points[Math.max(0,i-1)],a=Math.atan2(q.y-o.y,q.x-o.x)
    for(const side of [-1,1]){positions.push(p.x-500-Math.sin(a)*side*sc.width/2,(plank?6.4:4.85)+lift(i),p.y-360+Math.cos(a)*side*sc.width/2);uv.push(sc.lengths[i]/(plank?14:60),side<0?0:1)}
    if(i<n-1){const b=i*2;indices.push(b,b+2,b+1,b+2,b+3,b+1)}
  }
  const texture=canvasTexture(128,128,c=>{
    if(plank){for(let y=0;y<128;y+=16){c.fillStyle=y%32?'#9b6a3c':'#8a5d33';c.fillRect(0,y,128,15);c.fillStyle='#00000040';c.fillRect(0,y+15,128,1);for(const x of [10,118]){c.fillStyle='#3b2a1a';c.fillRect(x,y+6,3,3)}}}
    else{c.fillStyle=venue.style==='stage'?'#4a4d52':'#b79a6c';c.fillRect(0,0,128,128);for(let k=0;k<900;k++){c.fillStyle=k%3?'#5a462a55':'#f3e2bf66';c.fillRect(k*37.7%128,k*91.3%128,2+k%2,2)}}
  });texture.wrapS=texture.wrapT=THREE.RepeatWrapping;if(plank)texture.rotation=Math.PI/2
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals()
  const surface=mesh(g,new THREE.MeshStandardMaterial({color:venue.id==='night'?new THREE.Color(venue.second).lerp(new THREE.Color('#c9a8e8'),.6):'#ffffff',map:texture,roughness:1,side:THREE.DoubleSide}));surface.castShadow=plank;surface.receiveShadow=true;scene.add(surface)
  // Edges: tyre stacks on gravel, rope posts on the plank. Ends stay open where it meets the road.
  const tyre=new THREE.InstancedMesh(plank?new THREE.CylinderGeometry(1.2,1.2,12,6):new THREE.TorusGeometry(4.2,1.9,6,12),plank?new THREE.MeshStandardMaterial({color:'#5a3c22',roughness:.9}):dark,200),t=new THREE.Object3D();let count=0
  for(let d=24;d<sc.length-24;d+=plank?14:11)for(const side of [-1,1]){
    let i=0;while(i<n-2&&sc.lengths[i+1]<d)i++
    const p=sc.points[i],q=sc.points[i+1],a=Math.atan2(q.y-p.y,q.x-p.x),off=side*(sc.width/2+4),x=p.x-Math.sin(a)*off,y=p.y+Math.cos(a)*off
    if(projectTrack(track,{x,y}).distance<ROAD_WIDTH/2+6)continue
    t.position.copy(point(x,y,(plank?12:7)+lift(i)));t.rotation.set(plank?0:Math.PI/2,0,0);t.updateMatrix();if(count<200)tyre.setMatrixAt(count++,t.matrix)
  }
  tyre.count=count;scene.add(tyre)
  if(plank){
    // The plank hangs over the gully on two trestles.
    for(const u of [.3,.7]){const i=Math.round(u*(n-1)),p=sc.points[i],h=lift(i)+4;scene.add(box(sc.width+6,h,6,new THREE.MeshStandardMaterial({color:'#6b4a2b',roughness:.9}),p.x-500,h/2,p.y-360,1))}
  }
  // Sign at the entry.
  const entry=sc.points[Math.min(n-1,4)],sign=new THREE.Group();sign.position.copy(point(entry.x,entry.y,lift(0)));const along=Math.atan2(sc.points[Math.min(n-1,6)].y-sc.points[0].y,sc.points[Math.min(n-1,6)].x-sc.points[0].x)
  sign.rotation.y=-along;const plate=mesh(signPlane(56,14),new THREE.MeshBasicMaterial({map:signTexture('ATAJO',sc.name,track.accent)}),0,104,0);plate.rotation.y=-Math.PI/2;sign.add(plate)
  for(const side of [-1,1])sign.add(box(2,104,2,dark,0,52,side*(sc.width/2+4),.4))
  sign.add(box(2,2,sc.width+10,dark,0,96,0,.4))
  hangOverRoad(scene,sign)
}
function addPitLane(scene:THREE.Scene,track:Track,accent:THREE.Material,metal:THREE.Material,dark:THREE.Material){
  const positions:number[]=[],indices:number[]=[],line:THREE.Vector3[]=[]
  for(let n=0;n<=40;n++){
    const p=pitPoint(track,n/40);line.push(point(p.x,p.y,5.8))
    for(const side of [-20,20])positions.push(p.x-500-Math.sin(p.angle)*side,5.4,p.y-360+Math.cos(p.angle)*side)
    if(n<40){const b=n*2;indices.push(b,b+2,b+1,b+2,b+3,b+1)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals()
  scene.add(mesh(g,new THREE.MeshStandardMaterial({color:'#5e685d',roughness:.9,side:THREE.DoubleSide})))
  const route=new THREE.Line(new THREE.BufferGeometry().setFromPoints(line),new THREE.LineDashedMaterial({color:'#edbd60',dashSize:9,gapSize:8}));route.computeLineDistances();scene.add(route)
  const p=pitPoint(track,.5),station=new THREE.Group();station.position.copy(point(p.x,p.y))
  for(const x of [-44,44])for(const z of [-24,24])station.add(box(2,55,2,metal,x,30,z,.5))
  station.add(box(104,4,56,accent,0,59,0,1),box(106,6,2,dark,0,55,28,.5))
  station.add(mesh(new THREE.PlaneGeometry(90,20),new THREE.MeshBasicMaterial({map:signTexture('BOXES','DANZPORTER / CREW SERVICE','#edb644')}),0,47,29))
  const workwear=new THREE.MeshStandardMaterial({color:'#d9ae56',roughness:.85}),helmet=new THREE.MeshStandardMaterial({color:'#ece4c8',roughness:.6})
  for(const x of [-25,25]){
    station.add(mesh(new THREE.CapsuleGeometry(3,8,3,6),workwear,x,14,-25),mesh(new THREE.SphereGeometry(4,8,6),helmet,x,24,-25))
    station.add(box(2,10,2,dark,x-2,5,-25,.4),box(2,10,2,dark,x+2,5,-25,.4),box(10,2,2,metal,x,15,-19,.5))
  }
  scene.add(station)
}

/** PERSECUCIÓN: how far behind and above the kart the camera rides (world units; a kart is about 44 long). */
const CHASE_BACK=146,CHASE_HEIGHT=94
/** Actual 3D presentation over the same deterministic, tested race simulation. */
export function createPremiumKartRenderer(parent:HTMLElement,read:()=>Race,advance:(dt:number)=>void,ready:()=>void,options:()=>KartPreferences,onFailure:()=>void){
  let followImpacts=0,followShakeAt=-1e9,disposed=false,frame=0,last=performance.now(),lastReport=last,lastRaf=last,budget=0,slowFrames=0
  const media=window.matchMedia('(prefers-reduced-motion: reduce)'),reduced={get matches(){return media.matches||options().calm}},prefs=options(),lite=prefs.quality==='lite',shadows=!lite,venue=resolveVenue(read().track,prefs.venue)
  setPlainBoxes(true)
  // With bloom the scene is drawn into its own multisampled target, so the canvas needs no antialias of its own.
  const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false})
  // v15: count every pass of a frame (scene, bloom), not only the last one: data-draw-calls used to read 1 with bloom on.
  renderer.info.autoReset=false
  // Cap the total pixel workload on large/high-DPR phones without forcing
  // the cockpit down to a blurry 1x canvas on ordinary devices.
  const maxDpr=lite?1:Math.min(window.devicePixelRatio||1,prefs.quality==='high'?2.25:1.75)
  let activeDpr=maxDpr,dprCap=maxDpr
  const updateResolution=(width:number,height:number)=>{
    const pixelBudget=lite?750_000:prefs.quality==='high'?3_200_000:2_100_000
    const budgetDpr=Math.sqrt(pixelBudget/Math.max(1,width*height))
    const next=Math.max(.75,Math.min(dprCap,budgetDpr))
    if(Math.abs(next-activeDpr)>.02){activeDpr=next;renderer.setPixelRatio(activeDpr)}
    parent.dataset.pixelRatio=activeDpr.toFixed(2)
  }
  renderer.setPixelRatio(activeDpr);renderer.setClearColor(venue.sky)
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping // v11: flat colours reach the screen exactly as picked
  renderer.shadowMap.enabled=shadows;renderer.shadowMap.type=THREE.PCFShadowMap
  // The set never moves: its shadows are drawn once, not every frame (karts carry their own contact shadow).
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
  renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none';parent.appendChild(renderer.domElement);parent.dataset.renderMode='3d'
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(venue.dome[2],1400,3500)
  const camera=new THREE.OrthographicCamera(-600,600,432,-432,.5,4000)
  const cockpitCamera=new THREE.PerspectiveCamera(78,1,2,7000)
  const night=venue.id==='night'
  // K7: the night venue gets a real night (moonlight + lamps). Lite keeps more ambient so a slow phone still reads the road.
  const ambient=new THREE.HemisphereLight(night?'#cfc4ff':'#f4f8ff',night?'#4a2a7a':'#8f86c4',night?1.75:2);scene.add(ambient)
  const sun=new THREE.DirectionalLight(night?'#ffe9d6':venue.sun,night?1.7:2.1);sun.position.set(-350,800,-300);sun.castShadow=shadows;sun.shadow.mapSize.set(lite?512:innerWidth<650?512:1024,lite?512:innerWidth<650?512:1024);sun.shadow.camera.left=-650;sun.shadow.camera.right=650;sun.shadow.camera.top=650;sun.shadow.camera.bottom=-650;sun.shadow.camera.far=1800;sun.shadow.normalBias=.6;sun.shadow.bias=-.0002;scene.add(sun)
  // v4 bloom: neon tubes, signs, lamps and boost flames glow. Off in lite; dropped automatically
  // (before any fallback to 2D) if the phone cannot hold the frame rate with it.
  let composer:EffectComposer|null=null,renderPass:RenderPass|null=null,bloomSlow=0
  if(!lite){
    composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(256,256,{type:THREE.HalfFloatType,samples:prefs.quality==='high'?4:2}));renderPass=new RenderPass(scene,camera);composer.addPass(renderPass)
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256,256),night?.3:.16,.4,1));composer.addPass(new OutputPass())
    parent.dataset.bloom='on'
  }
  const loader=new THREE.TextureLoader(),textures:THREE.Texture[]=[]
  const texture=(url:string,color=false)=>{const t=loader.load(url,loaded=>{if(disposed)loaded.dispose();else wake()},undefined,()=>{if(!disposed)parent.dataset.textureFallback='true'});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=lite?1:Math.min(renderer.capabilities.getMaxAnisotropy(),prefs.quality==='high'?8:4);if(color)t.colorSpace=THREE.SRGBColorSpace;textures.push(t);return t}
  // By night the road is a dance floor whose lit tiles pulse with the music; by day, painted asphalt.
  const floor=night?danceFloor(venue.road,venue.curb,venue.second):null;if(floor)textures.push(floor.map,floor.glow)
  const asphalt=floor?toon('#ffffff',{map:floor.map,emissive:'#ffffff',emissiveMap:floor.glow,emissiveIntensity:.35,side:THREE.DoubleSide}):toon(venue.road,{map:texture('/arcade/kart/asphalt.webp',true),side:THREE.DoubleSide})
  // The asphalt photo is almost black: by day it needs lifting to read as road under a bright sky.
  if(!night)asphalt.color.set('#8f8ade').lerp(new THREE.Color(venue.road),.25).multiplyScalar(7.5)
  const course=courseOf(read()),venueArt=addVenue(scene,course,asphalt,shadows,venue)
  // v11: a dome with the skyline of each circuit. The isometric views look down and only need the haze behind.
  scene.background=new THREE.Color(venue.dome[2]).multiplyScalar(night?.55:1)
  const sky=skyDome({top:venue.dome[0],middle:venue.dome[1],low:venue.dome[2],neon:venue.curb,second:venue.second,night,line:venue.line});scene.add(sky)
  const landmarks=lite?null:addLandmarks(scene,course,night?1.35:1)
  const pads=addPads(scene,course,venue,night?1.3:1)
  const stageTop=lite?null:addTrackside(scene,course),hazards=addHazards(scene,course,night?1.3:1)
  if(night&&!lite)addNightLights(scene,course)
  const lasers=night&&!lite&&stageTop?addStageLasers(scene,stageTop):null
  const smoke=lite?null:createDriftSmoke(scene)
  const paddock=lite?null:addPaddock(scene,read().track),celebration=lite?null:createCelebration(scene)
  let ghostProgress=0,celebrated=false,ghost:{run:NonNullable<Race['ghost']>;root:THREE.Group;label:THREE.Sprite;material:THREE.MeshBasicMaterial}|null=null
  const discs=addDiscs(scene,course,reduced.matches)
  const fans:Fans|null=lite?null:addFans(scene,placeFans(course),reduced.matches)
  // Everything so far is scenery: comic light, then ink around it.
  toonify(scene);if(!lite)inkScenery(scene,new Set([sky]))
  const cars=read().cars.map((car,id)=>{
    const color=car.build.color,model=buildKart(car.build,id);let ownRing:THREE.Mesh|null=null;if(night&&!lite)addHeadlights(model.root);model.root.add(contactShadow());if(car.build.glow&&car.build.glow!=='off')model.root.add(underglow(car.build.glow,night));scene.add(model.root)
    const label=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTexture(256,64,c=>{c.fillStyle='#0b2029d9';c.fillRect(0,0,256,64);c.fillStyle=color;c.font='900 37px Arial';c.textAlign='center';c.fillText(racerName(read().mode,id),128,45)}),depthTest:false}));label.scale.set(39,10,1);scene.add(label)
    // Your kart wears a ring in its colour on the road, so you find yourself at a glance in the pack.
    if(id===0||read().mode==='duel'){const ring=mesh(new THREE.RingGeometry(23,27,40),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.55,depthWrite:false}),0,.6,0);ring.rotation.x=-Math.PI/2;ring.castShadow=false;ring.renderOrder=3;model.root.add(ring);ownRing=ring}
    // Crew karts get their own materials so one that tailgates you can turn see-through instead of blocking the road.
    const veil:{material:THREE.Material;opacity:number}[]=[]
    if(id>0&&withCrew(read().mode)){
      const own=new Map<THREE.Material,THREE.Material>(),copy=(m:THREE.Material)=>{let c=own.get(m);if(!c){c=m.clone();c.transparent=true;veil.push({material:c,opacity:c.opacity});own.set(m,c)}return c}
      model.root.traverse(o=>{if(o instanceof THREE.Mesh&&!o.userData.contour)o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material)})
      model.paint=(own.get(model.paint)??model.paint) as typeof model.paint
    }
    return {...model,ring:ownRing,veil,opacity:1,yaw:0,hopAt:-1e4,wasDrifting:false,label,previousAngle:car.angle,lastHealth:1,lastImpacts:0,burstAt:-10000}
  })
  // Always built: the race state (s.items) decides visibility, so toggling OBJETOS needs no rebuild.
  const itemsFrom=scene.children.length,items=addItems(scene,course,cars.map(c=>c.root),reduced.matches);scene.children.slice(itemsFrom).forEach(toonify)
  const marks=new Float32Array(256*6),markGeometry=new THREE.BufferGeometry();markGeometry.setAttribute('position',new THREE.BufferAttribute(marks,3));markGeometry.setDrawRange(0,0)
  const skid=new THREE.LineSegments(markGeometry,new THREE.LineBasicMaterial({color:'#111b23',transparent:true,opacity:.55,depthWrite:false}));skid.frustumCulled=false;scene.add(skid)
  let markIndex=0,markCount=0;const lastMarks:(THREE.Vector3|null)[]=read().cars.map(()=>null)
  // CUTAWAY: while your kart is under the crossing, the deck above it opens up so you never lose sight of the road.
  // One box of clipping planes shared by everything but the karts; lifting its floor out of reach switches it off.
  const crossing=crossingOf(course),cutFloor=new THREE.Plane(new THREE.Vector3(0,-1,0),1e6),cutMaterials=new Set<THREE.Material>()
  if(crossing){
    const planes=[cutFloor],reach:[number,number,number][]=[[Math.cos(crossing.angle),Math.sin(crossing.angle),ROAD_WIDTH*1.4],[-Math.sin(crossing.angle),Math.cos(crossing.angle),ROAD_WIDTH*.62]]
    for(const [nx,nz,half] of reach)for(const way of [1,-1])planes.push(new THREE.Plane(new THREE.Vector3(nx*way,0,nz*way),-((crossing.x-500)*nx+(crossing.y-360)*nz)*way-half))
    const kartMaterials=new Set<THREE.Material>(),each=(root:THREE.Object3D,to:Set<THREE.Material>)=>root.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line)for(const m of Array.isArray(o.material)?o.material:[o.material])to.add(m)})
    cars.forEach(c=>each(c.root,kartMaterials));each(scene,cutMaterials)
    for(const m of kartMaterials)cutMaterials.delete(m)
    for(const m of cutMaterials){m.clippingPlanes=planes;m.clipIntersection=true}
    renderer.localClippingEnabled=true
  }
  const focus=new THREE.Vector3(),target=new THREE.Vector3(),look=new THREE.Vector3(),skidPosition=new THREE.Vector3();let initialized=false,viewWidth=1180
  // Camera motion is presentation-only; it never alters deterministic kart physics.
  let cockpitHeading=0,cockpitInitialized=false,cockpitImpact=0,lastCockpitImpacts=0,chaseBoost=0,liftedView=false
  let lastCanvasWidth=0,lastCanvasHeight=0,lastViewWidth=0
  const resize=(repaint=true)=>{
    if(disposed)return
    const r=parent.getBoundingClientRect()
    if(r.width<1||r.height<1)return
    updateResolution(r.width,r.height)
    // Camera zoom animates every frame, but resizing the WebGL drawing buffer
    // and rebuilding the perspective projection should not.
    const canvasChanged=r.width!==lastCanvasWidth||r.height!==lastCanvasHeight
    if(canvasChanged){
      lastCanvasWidth=r.width;lastCanvasHeight=r.height
      renderer.setSize(r.width,r.height,false)
      if(composer){composer.setPixelRatio(activeDpr);composer.setSize(r.width,r.height)}
      cockpitCamera.aspect=r.width/r.height
      cockpitCamera.fov=cockpitFov(cockpitCamera.aspect)
      cockpitCamera.updateProjectionMatrix()
    }
    if(canvasChanged||Math.abs(viewWidth-lastViewWidth)>.001){
      lastViewWidth=viewWidth
      camera.left=-viewWidth/2;camera.right=viewWidth/2
      camera.top=viewWidth/r.width*r.height/2;camera.bottom=-camera.top
      camera.updateProjectionMatrix()
    }
    if(repaint)wake()
  }
  const observer=new ResizeObserver(()=>resize())
  function render(now:number){
    frame=0;if(disposed)return
    budget+=now-lastRaf;lastRaf=now
    const drawingStep=lite?1000/30:1000/60
    if(['playing','countdown'].includes(read().phase)&&budget<drawingStep-.25){frame=requestAnimationFrame(render);return}
    budget%=drawingStep;renderer.info.reset()
    const dt=Math.min(250,Math.max(0,now-last));last=now;advance(dt);const s=read(),p=s.cars[0]
    const view=effectiveCamera(options().camera,s.mode),firstPerson=view==='cockpit',chase=view==='chase',perspective=firstPerson||chase
    const follow=view==='follow'&&['playing','countdown'].includes(s.phase)
    const ratio=Math.max(.3,parent.clientWidth/Math.max(1,parent.clientHeight))
    // v13: the isometric view widens a little with speed and a turbo, so pace reads on screen.
    const pace=follow&&!reduced.matches&&s.phase==='playing'?1+.08*Math.min(1,Math.abs(p.speed)/230)+(p.boosting>0?.06:0):1
    const desired=follow?Math.max(310,Math.min(480,ratio*450))*pace:Math.max(1180,ratio*850)
    if(Math.abs(viewWidth-desired)>.1){viewWidth=reduced.matches?desired:viewWidth+(desired-viewWidth)*Math.min(1,dt/180);resize(false)}
    // Look further ahead the faster you go (presentation only); reduced motion keeps a fixed lead.
    const lead=reduced.matches?70:40+Math.min(230,Math.abs(p.speed))*.45
    target.set(follow?p.x-500+Math.cos(p.angle)*lead:0,follow?(p.z??0):0,follow?p.y-360+Math.sin(p.angle)*lead:0)
    if(!initialized||reduced.matches){focus.copy(target);initialized=true}else focus.lerp(target,1-Math.exp(-dt/100))
    const fog=scene.fog as THREE.Fog,fogNear=follow?700:perspective?650:1400,fogFar=follow?1700:perspective?1900:3500;if(fog.near!==fogNear){fog.near=fogNear;fog.far=fogFar}
    if(p.impacts!==followImpacts){followImpacts=p.impacts;followShakeAt=now}
    const shakeAge=(now-followShakeAt)/250,shake=follow&&!reduced.matches&&shakeAge<1?6*(1-shakeAge):0,sx=shake*Math.sin(now*.09),sz=shake*Math.cos(now*.11)
    camera.position.set(focus.x+(follow?FOLLOW_OFFSET.x:0)+sx,(follow?FOLLOW_OFFSET.y:1050)+focus.y,focus.z+(follow?FOLLOW_OFFSET.z:780)+sz);look.set(focus.x+sx,focus.y,focus.z+sz);camera.lookAt(look)
    if(firstPerson){
      const pose=cockpitPose(p),motion=!reduced.matches&&s.phase==='playing'
      const blend=1-Math.exp(-dt/85)
      if(!cockpitInitialized){cockpitHeading=pose.heading;lastCockpitImpacts=p.impacts;cockpitInitialized=true}
      const headingDelta=Math.atan2(Math.sin(pose.heading-cockpitHeading),Math.cos(pose.heading-cockpitHeading))
      cockpitHeading+=headingDelta*(reduced.matches?1:blend)
      if(p.impacts!==lastCockpitImpacts){lastCockpitImpacts=p.impacts;cockpitImpact=motion?1:0}
      cockpitImpact=Math.max(0,cockpitImpact-dt/350)
      const speed=Math.min(1,Math.abs(p.speed)/230)
      // A restrained FOV increase conveys acceleration without warping the
      // road or making reduced-motion users uncomfortable.
      const baseFov=cockpitFov(cockpitCamera.aspect)
      const desiredFov=baseFov+(motion?speed*4:0)
      const fovBlend=1-Math.exp(-dt/180)
      const nextFov=cockpitCamera.fov+(desiredFov-cockpitCamera.fov)*fovBlend
      if(Math.abs(nextFov-cockpitCamera.fov)>.005){cockpitCamera.fov=nextFov;cockpitCamera.updateProjectionMatrix()}
      const bob=motion?Math.sin(now*.022)*speed*.5:0
      const shake=motion?cockpitImpact*Math.sin(now*.11)*1.6:0
      cockpitCamera.position.copy(point(pose.x,pose.z,pose.y+bob+shake+(p.z??0)))
      look.copy(cockpitCamera.position).add(new THREE.Vector3(Math.cos(cockpitHeading)*200,-Math.tan(pose.pitch)*200+shake*.7,Math.sin(cockpitHeading)*200))
      cockpitCamera.lookAt(look)
      cockpitCamera.rotateZ(motion?(p.drifting?Math.sin(now*.007)*.012:0)+cockpitImpact*Math.sin(now*.085)*.008:0)
    }else if(chase){
      // v8 PERSECUCIÓN: a perspective camera behind the kart that turns with it. Reduced motion: no lag, no FOV swell.
      const motion=!reduced.matches&&s.phase==='playing',blend=1-Math.exp(-dt/130)
      if(!cockpitInitialized){cockpitHeading=p.angle;chaseBoost=0;lastCockpitImpacts=p.impacts;cockpitInitialized=true}
      // Mid-drift the camera hangs a little to the outside, so you see the kart's flank and where the bend goes.
      const aim=p.angle-(motion&&p.drifting?(p.driftDir??0)*.12:0)
      cockpitHeading+=Math.atan2(Math.sin(aim-cockpitHeading),Math.cos(aim-cockpitHeading))*(reduced.matches?1:blend)
      if(p.impacts!==lastCockpitImpacts){lastCockpitImpacts=p.impacts;cockpitImpact=motion?1:0}
      cockpitImpact=Math.max(0,cockpitImpact-dt/300)
      chaseBoost+=((motion&&p.boosting>0?1:0)-chaseBoost)*(1-Math.exp(-dt/(p.boosting>0?120:320)))
      const aspect=cockpitCamera.aspect,speed=Math.min(1,Math.abs(p.speed)/230),desiredFov=chaseFov(aspect)+(motion?speed*4+chaseBoost*8:0)
      if(Math.abs(desiredFov-cockpitCamera.fov)>.005){cockpitCamera.fov+=(desiredFov-cockpitCamera.fov)*(reduced.matches?1:1-Math.exp(-dt/160));cockpitCamera.updateProjectionMatrix()}
      // On LA CUESTA the road behind can sit higher than the kart: stay above whichever is taller.
      const back=CHASE_BACK+chaseBoost*8,cx=Math.cos(cockpitHeading),cz=Math.sin(cockpitHeading),lift=p.z??0,behind=heightAt(courseOf(s),p.progress-back/courseOf(s).length)
      const shake=cockpitImpact*Math.sin(now*.11)*2.4
      // v11 PRESENTACIÓN: while the lights count down the camera swings from the driver's face round to its place behind.
      const left=s.phase==='countdown'&&!reduced.matches?Math.max(0,Math.min(1,(s.countdown-500)/2500)):0,swing=left*left*(3-2*left)
      const turned=cockpitHeading+swing*2.5,ride=back-swing*30,ahead=120*(1-swing)**4
      cockpitCamera.position.set(p.x-500-Math.cos(turned)*ride,CHASE_HEIGHT-swing*46+Math.max(lift,behind)+shake,p.y-360-Math.sin(turned)*ride)
      look.set(p.x-500+cx*ahead,14+swing*8+lift+shake*.5,p.y-360+cz*ahead);cockpitCamera.lookAt(look)
    }else cockpitInitialized=false
    if(crossing){
      const past=(((p.progress-crossing.at+1.5)%1)-.5)*course.length
      cutFloor.constant=(chase||follow)&&past>-190&&past<250&&(p.z??0)<crossing.deck-12?14:1e6
    }
    for(const g of overheads(scene)){
      const dx=g.position.x-cockpitCamera.position.x,dz=g.position.z-cockpitCamera.position.z,along=dx*Math.cos(cockpitHeading)+dz*Math.sin(cockpitHeading)
      g.visible=!(chase&&along>-40&&along<CHASE_BACK-8&&Math.hypot(dx,dz)<170)
    }
    // Tall phones: the picture moves up so the thumbs never cover the kart.
    const raise=chase&&chaseLift(cockpitCamera.aspect)>0
    if(raise!==liftedView||raise&&cockpitCamera.view?.fullHeight!==lastCanvasHeight){liftedView=raise;if(raise)cockpitCamera.setViewOffset(lastCanvasWidth,lastCanvasHeight,0,lastCanvasHeight*chaseLift(cockpitCamera.aspect),lastCanvasWidth,lastCanvasHeight);else cockpitCamera.clearViewOffset()}
    sky.visible=perspective;if(perspective)sky.position.set(cockpitCamera.position.x,cockpitCamera.position.y,cockpitCamera.position.z)
    const projection=firstPerson?'cockpit':chase?'chase':follow?'isometric':'track'
    if(parent.dataset.projection!==projection)parent.dataset.projection=projection
    s.cars.forEach((car,id)=>{
      const model=cars[id],x=car.x-500,z=car.y-360,turn=Math.atan2(Math.sin(car.angle-model.previousAngle),Math.cos(car.angle-model.previousAngle));model.previousAngle=car.angle
      const lift=car.z??0
      // A drift starts with a little hop and the kart hangs its tail out: presentation only.
      if(car.drifting&&!model.wasDrifting)model.hopAt=now
      model.wasDrifting=car.drifting
      const hop=reduced.matches?0:Math.sin(Math.PI*Math.min(1,(now-model.hopAt)/240))*5
      model.yaw+=((car.drifting?(car.driftDir??0)*.34:0)-model.yaw)*(1-Math.exp(-dt/90))
      if(model.ring)model.ring.visible=!chase
      if(model.veil.length){
        // Between the camera and your kart (or right against it): fade to a ghost.
        const dx=car.x-p.x,dy=car.y-p.y,along=dx*Math.cos(cockpitHeading)+dy*Math.sin(cockpitHeading),side=Math.abs(-dx*Math.sin(cockpitHeading)+dy*Math.cos(cockpitHeading))
        const wanted=chase&&along<-14&&along>-CHASE_BACK-60&&side<62?.1:1
        if(model.opacity!==wanted){model.opacity=Math.abs(wanted-model.opacity)<.02?wanted:model.opacity+(wanted-model.opacity)*(1-Math.exp(-dt/110));for(const v of model.veil)v.material.opacity=v.opacity*model.opacity;for(const line of model.contours)line.visible=model.opacity>.9}
      }
      model.root.position.set(x,5+lift+hop,z);model.root.rotation.y=-car.angle-model.yaw;model.root.rotation.x=car.drifting&&!reduced.matches?Math.sin(now*.02)*.025:0;model.root.rotation.z=car.pit===null?Math.atan(slopeAt(courseOf(s),car.progress)):0
      model.root.visible=!(firstPerson&&id===0)&&(car.finishedAt===null||s.phase==='finished');model.label.position.set(x,53+lift,z)
      // At the wheel, names shrink with distance and vanish up close so they never cover the road.
      if(perspective){const d=cockpitCamera.position.distanceTo(model.label.position),k=Math.min(1,Math.max(.35,d/400));model.label.visible=model.root.visible&&d>90&&d<900&&!(chase&&id===0);model.label.scale.set(39*k,10*k,1);model.head.visible=d>70}else{model.label.visible=model.root.visible;model.label.scale.set(39,10,1);model.head.visible=true}
      model.wheels.forEach(w=>{w.rotation.z-=car.speed*dt/1000/6.7});model.front.forEach(w=>{w.rotation.y=-Math.max(-.38,Math.min(.38,turn*12))})
      if(model.lastHealth!==car.health){model.lastHealth=car.health;model.paint.color.set(car.build.color).lerp(new THREE.Color('#5b4b3b'),(1-car.health)*.6)}
      model.bumper.rotation.z=(1-car.health)*.25;model.bumper.position.y=5-(1-car.health)*2;model.bumper.visible=car.health>.22
      model.smoke.visible=(car.health<.35||car.tow>0)&&!reduced.matches
      if(model.smoke.visible)model.smoke.children.forEach((puff,n)=>{puff.position.y=18+(n*5+now*.012)%27;puff.position.z=Math.sin(n*2+now*.001)*4})
      if(car.impacts!==model.lastImpacts){model.lastImpacts=car.impacts;model.burstAt=now}
      const burst=(now-model.burstAt)/1000
      model.fragment.visible=burst<.65&&!reduced.matches
      if(model.fragment.visible){model.fragment.position.set(24+burst*28,5+burst*30-burst*burst*42,burst*20);model.fragment.rotation.set(burst*8,burst*5,burst*7)}
      // ESTELA: the garage trail rides the drift-smoke particles while the turbo is on.
      const trail=car.build.trail??'fuego'
      if(trail!=='fuego'&&car.boosting>0&&!reduced.matches&&s.phase==='playing'){const color=trail==='humo'?'#e8eef0':trail==='chispas'?(Math.random()<.5?'#ffd36b':'#ff9a3c'):car.build.color;for(let n=0;n<(trail==='humo'?1:2);n++)smoke?.emit(x-Math.cos(car.angle)*(22+n*6)+(Math.random()-.5)*8,z-Math.sin(car.angle)*(22+n*6)+(Math.random()-.5)*8,color,now,lift)}
      model.flame.visible=car.boosting>0&&!reduced.matches;model.flame.scale.set(1+Math.sin(now*.035)*.12,1,1)
      const pose=cabezonPose({time:now/1000,steer:car.steering,speed:car.speed,boosting:car.boosting,impactAge:(now-model.burstAt)/1000,bump:Math.min(1,Math.abs(turn)*6+(car.drifting?.35:0)),reduced:reduced.matches||!['playing','countdown'].includes(s.phase)})
      model.head.position.y=model.headRestY+pose.offsetY;model.head.rotation.z=pose.lean;model.head.rotation.x=pose.pitch;model.head.scale.set(pose.squashX,pose.squashY,pose.squashZ)
      if(car.drifting&&!reduced.matches&&s.phase==='playing'){
        if(Math.random()<.5)smoke?.emit(x-Math.cos(car.angle)*18,z-Math.sin(car.angle)*18,car.build.color,now,lift)
        // Turbo tiers show at the rear wheels: blue, orange, then purple sparks.
        // v14: more sparks each tier (1, 2, 4 a wheel), so the tier reads without its colour.
        const tier=driftTier(car.charge);if(tier>0)for(let n=0;n<(tier===3?4:tier);n++)for(const side of [-1,1])smoke?.emit(x-Math.cos(car.angle)*16-Math.sin(car.angle)*side*11,z-Math.sin(car.angle)*16+Math.cos(car.angle)*side*11,SPARK_TIERS[tier],now,lift)
        skidPosition.set(x-Math.cos(car.angle)*16,5.2+lift,z-Math.sin(car.angle)*16)
        const previous=lastMarks[id]
        if(previous&&previous.distanceToSquared(skidPosition)>1){const i=markIndex*6;marks.set([previous.x,previous.y,previous.z,skidPosition.x,skidPosition.y,skidPosition.z],i);markIndex=(markIndex+1)%256;markCount=Math.min(256,markCount+1);markGeometry.attributes.position.needsUpdate=true;markGeometry.setDrawRange(0,markCount*2)}
        if(previous)previous.copy(skidPosition)
        else lastMarks[id]=skidPosition.clone()
      }else lastMarks[id]=null
    })
    // K5: the crowd bounces, harder when a kart passes its stand; still with reduced motion.
    if(lasers&&!reduced.matches)lasers.children.forEach((arm,i)=>{arm.rotation.y=Math.sin(now*.00055+i*1.6)*1.1})
    fans?.tick(now,cars.filter((_,i)=>i===0||s.cars.length>1).map(c=>c.root.position),now-cars[0].burstAt<1400||(p.spun!==undefined&&s.elapsed-p.spun<1400))
    discs(s,now)
    if(floor&&!reduced.matches){const beat=1-now*127/60000%1;asphalt.emissiveIntensity=.12+beat*beat*.6}
    if(paddock){
      const position=raceOrder(s).findIndex(c=>c.id===0)+1,text=`P1 · ${position}º`,sub=`DE ${s.cars.length} · VUELTA ${Math.min(lapsOf(s),s.cars[0].laps+1)}/${lapsOf(s)}`
      if(paddock.led.last!==text+sub){paddock.led.last=text+sub;paddock.led.draw(text,sub)}
    }
    smoke?.step(now)
    hazards(s.elapsed,now)
    items?.(s,now)
    for(const c of cars)if(c.opacity<.9){const shield=c.root.getObjectByName('escudo');if(shield)shield.visible=false}
    // Time trial: a see-through kart replays the run to beat.
    if(s.ghost&&s.mode==='time'){
      if(!ghost||ghost.run!==s.ghost){
        if(ghost){scene.remove(ghost.root,ghost.label);ghost.material.dispose()}
        const material=new THREE.MeshBasicMaterial({color:s.ghost.color,transparent:true,opacity:.34,depthWrite:false}),model=buildKart({...s.cars[0].build,color:s.ghost.color,glow:'off'},7)
        for(const line of model.contours)line.removeFromParent();model.root.traverse(o=>{if(o instanceof THREE.Mesh){o.material=material;o.castShadow=false}})
        const label=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTexture(256,64,c=>{c.fillStyle='#0b2029aa';c.fillRect(0,0,256,64);c.fillStyle=s.ghost!.color;c.font='900 30px Arial';c.textAlign='center';c.fillText(s.ghost!.label,128,43)}),depthTest:false,transparent:true,opacity:.8}));label.scale.set(44,11,1)
        scene.add(model.root,label);ghost={run:s.ghost,root:model.root,label,material}
      }
      const at=ghostAt(s.ghost,s.elapsed),show=Boolean(at)&&!at!.done&&['playing','countdown'].includes(s.phase)
      // A ghost on your bumper would fill the chase view: it comes back as soon as it is level with you.
      const behind=chase&&Boolean(at)&&(at!.x-p.x)*Math.cos(cockpitHeading)+(at!.y-p.y)*Math.sin(cockpitHeading)<-24&&Math.hypot(at!.x-p.x,at!.y-p.y)<CHASE_BACK+70
      ghost.root.visible=ghost.label.visible=show&&!behind
      if(at&&show){const g=projectTrack(courseOf(s),at,ghostProgress);ghostProgress=g.progress;const lift=heightAt(courseOf(s),g.progress);ghost.root.position.set(at.x-500,5.2+lift,at.y-360);ghost.root.rotation.y=-at.angle;ghost.label.position.set(at.x-500,50+lift,at.y-360)}
    }else if(ghost){ghost.root.visible=ghost.label.visible=false}
    if(!reduced.matches){pads.spinners.forEach(d=>{d.rotation.y=now*.0024*(d.userData.platter as number)});pads.flashes.forEach(m=>{m.map!.offset.x=-now*.0016})}
    if(!reduced.matches){venueArt.sea.offset.set(now*.000006,now*.000004);landmarks?.spin.forEach((o,i)=>{if(o instanceof THREE.Mesh&&o.geometry.type==='PlaneGeometry'){const map=(o.material as THREE.MeshStandardMaterial).map;map?.offset.set(now*.00004,0)}else if(o.userData.bob!==undefined){o.position.y=o.userData.bob+Math.sin(now*.0012)*1.6;o.rotation.x=Math.sin(now*.0009)*.012}else if(o.userData.rotor){o.rotation.z=now*.0016}else if(o.userData.sweep){o.rotation.y=now*.0011+i*Math.PI/2;o.rotation.z=.45+Math.sin(now*.0017+i)*.25}else o.rotation.y=now*(i%2?.0009:.0021)})}
    if(celebration){
      if(s.cars[0].finishedAt===null)celebrated=false
      else if(!celebrated){celebrated=true;if(!reduced.matches)celebration.fire(new THREE.Vector3(s.cars[0].x-500,5,s.cars[0].y-360),now)}
      celebration.step(now,dt)
    }
    // The console covers the board. Avoid compiling shaders and environment
    // maps behind it, especially when cycling quality settings on a slow GPU.
    if(!['playing','countdown'].includes(s.phase))return
    const paintAt=performance.now()
    try{
      if(composer&&renderPass){renderPass.camera=perspective?cockpitCamera:camera;composer.render(dt/1000)}
      else renderer.render(scene,perspective?cockpitCamera:camera)
    }catch{onFailure();return}
    const paint=performance.now()-paintAt
    if(composer){bloomSlow=dt>34||paint>30?bloomSlow+1:Math.max(0,bloomSlow-1);if(bloomSlow>45){composer.dispose();composer=null;renderPass=null;parent.dataset.bloom='dropped'}}
    slowFrames=paint>95?slowFrames+1:0
    // AUTO steps down in place (shadows, then resolution) and never swaps the whole view mid-race:
    // the 2D fallback waits for the next countdown so controls and HUD do not jump under the thumbs.
    if(prefs.quality==='auto'&&slowFrames>=3){
      slowFrames=0
      if(renderer.shadowMap.enabled){renderer.shadowMap.enabled=false;sun.castShadow=false;scene.traverse(o=>{const m=(o as THREE.Mesh).material as THREE.Material|undefined;if(m)m.needsUpdate=true});parent.dataset.shadows='dropped'}
      else if(activeDpr>1){activeDpr=1;dprCap=1;renderer.setPixelRatio(1);composer?.setPixelRatio(1);parent.dataset.pixelRatio='1.00'}
      else if(s.phase==='countdown'&&s.elapsed===0){parent.dataset.compatibleReason='slow-render';onFailure();return}
      else parent.dataset.compatiblePending='true'
    }
    if(parent.dataset.compatiblePending&&s.phase==='countdown'){parent.dataset.compatibleReason='slow-render';onFailure();return}
    if(now-lastReport>1000){lastReport=now;parent.dataset.drawCalls=String(renderer.info.render.calls);parent.dataset.triangles=String(renderer.info.render.triangles)}
    if(['playing','countdown'].includes(s.phase))frame=requestAnimationFrame(render)
  }
  function wake(reset=false){if(disposed)return;if(reset||!frame){last=performance.now();lastRaf=last;budget=0}if(!frame)frame=requestAnimationFrame(render)}
  const lost=(event:Event)=>{event.preventDefault();if(!disposed)onFailure()};renderer.domElement.addEventListener('webglcontextlost',lost)
  setPlainBoxes(false)
  for(const c of cars)c.root.traverse(o=>{o.castShadow=false})
  renderer.shadowMap.needsUpdate=true
  // v14: shaders compile while the grid loads (in parallel where the GPU allows it), not on the first frame of the
  // countdown, which used to stutter. Never waits more than 2.5 s: a slow compile still starts the race.
  let started=false;const go=()=>{if(started||disposed)return;started=true;observer.observe(parent);resize();ready();wake(true)}
  try{void Promise.race([renderer.compileAsync(scene,camera),new Promise(done=>setTimeout(done,2500))]).then(go,go)}catch{go()}
  return {wake,destroy(){
    if(disposed)return;disposed=true;for(const m of cutMaterials){m.clippingPlanes=null;m.clipIntersection=false}cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener('webglcontextlost',lost)
    const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),allTextures=new Set<THREE.Texture>(textures)
    scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line||o instanceof THREE.Sprite){if('geometry' in o)geometries.add(o.geometry);const list=Array.isArray(o.material)?o.material:[o.material];for(const m of list){materials.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)allTextures.add(value)}}})
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());allTextures.forEach(t=>t.dispose());composer?.dispose();renderer.dispose();renderer.domElement.remove();delete parent.dataset.drawCalls;delete parent.dataset.triangles
  }}
}
