import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batchMeshes } from './batch3d'
import { FACE_RENDER_ORDER, HEAD_CENTER, HEAD_RADIUS, HEAD_RENDER_ORDER } from './bigHead'
import { driverLook, type KartBuild } from './garage'
import { portraitFor } from './head/store'
import { stickerKart, toon } from './look3d'

const rubber=toon('#2a2440')
const graphite=toon('#3a3357')
const chrome=toon('#d5dbe6')
const ivory=toon('#fff8e6')
const gold=toon('#ffc21f')
const matte=toon('#1a1430')
const tail=new THREE.MeshBasicMaterial({color:'#ff3b5c'})
const visor=toon('#1d2f52',{emissive:'#2fd0ff',emissiveIntensity:.18})

export function mesh(geometry:THREE.BufferGeometry,material:THREE.Material,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m}
/** Scenery seen from afar uses plain boxes (12 triangles instead of 300); karts keep their rounded edges. */
let plainBoxes=false
export function setPlainBoxes(on:boolean){plainBoxes=on}
export function box(w:number,h:number,d:number,material:THREE.Material,x=0,y=0,z=0,r=.7){return mesh(plainBoxes?new THREE.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)),material,x,y,z)}
function rod(a:THREE.Vector3,b:THREE.Vector3,r:number,material:THREE.Material){const m=mesh(new THREE.CylinderGeometry(r,r,a.distanceTo(b),8),material);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());return m}
export function canvasTexture(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d')!);const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
export function flowerTexture(color='#182c2d') {return canvasTexture(128,128,c=>{c.fillStyle=color;for(let n=0;n<6;n++){const a=n*Math.PI/3;c.beginPath();c.arc(64+Math.cos(a)*28,64+Math.sin(a)*28,22,0,Math.PI*2);c.fill()}c.beginPath();c.arc(64,64,28,0,Math.PI*2);c.fill()})}
export function signTexture(text:string,sub:string,color='#d9fa69'){
  return canvasTexture(1024,256,c=>{c.fillStyle='#0b0716';c.fillRect(0,0,1024,256);c.fillStyle=color;c.fillRect(0,0,12,256);c.fillRect(1012,0,12,256);c.textAlign='center';c.font='900 100px Arial';c.fillText(text,512,140);c.fillStyle='#fff8e6';c.font='bold 26px Arial';c.fillText(sub,512,207)})
}
export type KartModel={root:THREE.Group;wheels:THREE.Group[];front:THREE.Group[];flame:THREE.Group;bumper:THREE.Group;smoke:THREE.Group;fragment:THREE.Mesh;paint:THREE.MeshToonMaterial;contours:THREE.Mesh[];head:THREE.Group;headRestY:number}
function portraitTexture(url:string){
  const image=new Image(),texture=new THREE.Texture(image)
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2
  image.onload=()=>{texture.needsUpdate=true};image.src=url
  return texture
}
const liveryCache=new Map<string,THREE.Texture>()
function liveryTexture(kind:string){
  let t=liveryCache.get(kind);if(t)return t
  t=canvasTexture(256,64,c=>{
    if(kind==='llamas'){for(let n=0;n<5;n++){const x=40+n*42,g=c.createLinearGradient(0,64,0,0);g.addColorStop(0,'#ff3b1f');g.addColorStop(.6,'#ffb627');g.addColorStop(1,'#fff3a0');c.fillStyle=g;c.beginPath();c.moveTo(x-30,64);c.quadraticCurveTo(x-10,30,x+34,6-n%2*4);c.quadraticCurveTo(x+4,34,x+18,64);c.fill()}c.fillStyle='#ff3b1f';c.fillRect(0,40,60,24)}
    else if(kind==='flores'){c.fillStyle='#eee8d5';for(const [x,y,r] of [[34,32,30],[112,30,20],[180,34,30],[238,22,14]]){for(let n=0;n<6;n++){const a=n*Math.PI/3;c.beginPath();c.arc(x+Math.cos(a)*r*.62,y+Math.sin(a)*r*.62,r*.5,0,Math.PI*2);c.fill()}c.fillStyle='#ffb627';c.beginPath();c.arc(x,y,r*.38,0,Math.PI*2);c.fill();c.fillStyle='#eee8d5'}}
    else if(kind==='rayas'){c.fillStyle='#eee8d5';c.fillRect(0,10,256,14);c.fillRect(0,34,256,8)}
    else if(kind==='ondas'){c.strokeStyle='#eee8d5';c.lineWidth=5;c.beginPath();for(let x=0;x<=256;x+=2){const y=32+Math.sin(x*.09)*Math.sin(x*.021)*24;if(x)c.lineTo(x,y);else c.moveTo(x,y)}c.stroke();c.lineWidth=2;c.globalAlpha=.6;c.beginPath();for(let x=0;x<=256;x+=2){const y=32+Math.sin(x*.13+1)*12;if(x)c.lineTo(x,y);else c.moveTo(x,y)}c.stroke()}
    else if(kind==='rayo'){c.fillStyle='#ffd23f';c.strokeStyle='#111a1f';c.lineWidth=3;c.beginPath();c.moveTo(0,22);c.lineTo(120,14);c.lineTo(108,32);c.lineTo(256,20);c.lineTo(250,30);c.lineTo(96,48);c.lineTo(110,32);c.lineTo(0,40);c.closePath();c.fill();c.stroke()}
    else if(kind==='tigre'){c.fillStyle='#111a1f';for(let n=0;n<9;n++){const x=10+n*29;c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x+14,20,x+4,40);c.quadraticCurveTo(x+16,30,x+22,0);c.fill();c.beginPath();c.moveTo(x+8,64);c.quadraticCurveTo(x+20,48,x+12,36);c.quadraticCurveTo(x+26,50,x+26,64);c.fill()}}
    else if(kind==='estrellas'){c.fillStyle='#152048';c.globalAlpha=.85;c.fillRect(0,0,256,64);c.globalAlpha=1;const star=(x:number,y:number,r:number,fill:string)=>{c.fillStyle=fill;c.beginPath();for(let n=0;n<10;n++){const a=n*Math.PI/5-Math.PI/2,d=n%2?r*.45:r;c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d)}c.closePath();c.fill()};for(const [x,y,rr] of [[30,30,16],[92,18,9],[140,40,13],[200,22,17],[240,48,7],[66,50,6],[170,12,5]])star(x,y,rr,rr>10?'#ffd23f':'#f4efe0')}
    else if(kind==='cuadros'){for(let x=0;x<16;x++)for(let y=0;y<4;y++){c.fillStyle=(x+y)%2?'#111a1f':'#f4efe0';c.fillRect(x*16,y*16,16,16)}}
  })
  liveryCache.set(kind,t);return t
}
/** VINILO: decals over the body so every livery reads at race distance without touching the paint colour. */
function addLivery(root:THREE.Group,build:KartBuild,length:number){
  const kind=build.livery??'liso';if(kind==='liso')return
  if(kind==='rayas')for(const z of [-4.2,4.2])root.add(box(length-2,.6,3.4,ivory,2,10.3,z,.2),box(9,.6,3.4,ivory,18,11.3,z,.2))
  const material=toon('#ffffff',{map:liveryTexture(kind),transparent:kind!=='cuadros'&&kind!=='estrellas',depthWrite:kind==='cuadros'||kind==='estrellas',polygonOffset:true,polygonOffsetFactor:-2})
  for(const side of [-1,1]){const decal=new THREE.Mesh(new THREE.PlaneGeometry(21,5.4),material);decal.position.set(-1,10,side*16.06);if(side<0)decal.rotation.y=Math.PI;root.add(decal)}
  for(const side of [-1,1]){const top=new THREE.Mesh(new THREE.PlaneGeometry(18,4.2),material);top.rotation.x=-Math.PI/2;top.position.set(-2,13.12,side*12.4);root.add(top)}
}
/** ALERÓN: purely cosmetic, sits over the engine bay behind the driver. */
function addSpoiler(root:THREE.Group,build:KartBuild,paint:THREE.Material){
  const kind=build.spoiler??'sin';if(kind==='sin')return
  if(kind==='pato'){const lip=box(5,2.4,24,paint,-24,10.5,0,.6);lip.rotation.z=-.35;root.add(lip);return}
  for(const side of [-1,1])root.add(box(2,kind==='doble'?15:12,1.6,graphite,-22,15+(kind==='doble'?1.5:0),side*8,.4))
  const wing=(y:number,w:number)=>{const blade=box(7,1.4,w,paint,-23,y,0,.5);blade.rotation.z=.18;root.add(blade);for(const side of [-1,1])root.add(box(8,5,1.2,graphite,-23,y+.4,side*(w/2+.4),.3))}
  wing(kind==='doble'?24:22,30);if(kind==='doble')wing(19,26)
}
export function buildKart(build:KartBuild,id:number):KartModel{
  const plain=plainBoxes;plainBoxes=false
  try{return buildKartModel(build,id)}finally{plainBoxes=plain}
}
function buildKartModel(build:KartBuild,id:number):KartModel{
  const color=build.color,driver=driverLook(build.driver)
  const suit=toon(driver.color),helmet=ivory.clone();helmet.color.set(driver.helmet)
  const root=new THREE.Group(),wheels:THREE.Group[]=[],front:THREE.Group[]=[]
  const paint=toon(color)
  const length=build.chassis==='sprint'?32:build.chassis==='hauler'?35:28
  root.add(box(34,3,22,graphite,0,6,0,1),box(length,build.chassis==='hauler'?6:4,24,paint,2,8,0,1.5))
  for(const side of [-1,1]){
    root.add(box(22,6,6,paint,-1,10,side*13,1.4),box(20,1,1.2,ivory,0,13.1,side*14.5,.3))
    root.add(rod(new THREE.Vector3(-18,5,side*15),new THREE.Vector3(22,5,side*15),1.1,chrome))
  }
  root.add(box(build.chassis==='sprint'?13:9,6,build.chassis==='hauler'?28:26,paint,18,8,0,1.6),box(3.4,5,30,paint,-23.4,7.4,0,.9),box(1,2,4,tail,-25.2,8,11.5,.3),box(1,2,4,tail,-25.2,8,-11.5,.3))
  addLivery(root,build,length);addSpoiler(root,build,paint)
  const bumper=new THREE.Group();bumper.position.set(24,5,0);bumper.add(box(3,3,32,chrome));root.add(bumper)
  if(build.chassis==='hauler')for(const side of [-1,1])root.add(rod(new THREE.Vector3(-20,8,side*12),new THREE.Vector3(-15,22,side*12),1.4,chrome))
  root.add(box(10,12,17,graphite,-9,15,0,2),box(18,3,17,rubber,-3,9,0,1.5))
  const engine=box(10,10,12,chrome,-17,12,0,1);root.add(engine)
  for(let n=0;n<5;n++)root.add(box(10.6,.6,12.6,graphite,-17,9.4+n*1.8,0,.2))
  root.add(rod(new THREE.Vector3(-18,10,8),new THREE.Vector3(-26,8,11),1.6,chrome))
  const wide=build.wheels==='endurance'?6.4:build.wheels==='light'?4.5:5.5
  const tireGeometry=new THREE.CylinderGeometry(6.7,6.7,wide,build.wheels==='slick'?28:20);tireGeometry.rotateX(Math.PI/2)
  const rimGeometry=new THREE.CylinderGeometry(4.2,4.2,5.6,12);rimGeometry.rotateX(Math.PI/2)
  const hubGeometry=new THREE.CylinderGeometry(1.8,1.8,5.9,8);hubGeometry.rotateX(Math.PI/2)
  for(const x of [-15,16])for(const side of [-1,1]){
    const steering=new THREE.Group(),wheel=new THREE.Group();steering.position.set(x,6.7,side*16)
    const rim=build.rims==='oro'?gold:build.rims==='negro'?matte:build.rims==='color'?paint:build.wheels==='slide'?graphite:chrome
    wheel.add(mesh(tireGeometry,rubber),mesh(rimGeometry,rim),mesh(hubGeometry,build.rims==='color'?chrome:build.rims==='oro'?gold:paint))
    if(build.wheels==='endurance'||build.wheels==='grip')for(let n=0;n<12;n++){const a=n*Math.PI/6,block=mesh(new THREE.BoxGeometry(2,1.1,wide+.1),rubber,Math.cos(a)*6.5,Math.sin(a)*6.5);block.rotation.z=a+Math.PI/2;wheel.add(block)}
    if(build.wheels==='slick'||build.wheels==='light'||build.wheels==='slide'){
      const ring=mesh(new THREE.TorusGeometry(build.wheels==='light'?3.8:5.6,.45,4,20),build.wheels==='slick'?ivory:paint,0,0,side*(wide/2+.1));wheel.add(ring)
    }
    if(build.wheels==='street')wheel.add(mesh(new THREE.TorusGeometry(5.8,.25,4,20),graphite,0,0,side*2.9))
    batchMeshes(wheel);steering.add(wheel);root.add(steering);wheels.push(wheel);if(x>0)front.push(steering)
  }
  // Helmeted driver, stitched suit, gloves and steering column.
  const torso=mesh(new THREE.CapsuleGeometry(5.5,8,4,10),suit,-3,17,0);torso.rotation.z=-.22;root.add(torso)
  const head=new THREE.Group();head.name='cabezon';head.renderOrder=HEAD_RENDER_ORDER
  head.position.set(HEAD_CENTER.x,HEAD_CENTER.y,HEAD_CENTER.z)
  const portrait=portraitFor(build.driver)
  if(portrait){
    const balloon=mesh(new THREE.SphereGeometry(HEAD_RADIUS,24,16),helmet);balloon.renderOrder=HEAD_RENDER_ORDER;head.add(balloon)
    const face=mesh(new THREE.CircleGeometry(HEAD_RADIUS*.82,28),new THREE.MeshBasicMaterial({map:portraitTexture(portrait),transparent:true,depthWrite:false}),HEAD_RADIUS*.58)
    face.rotation.y=Math.PI/2;face.renderOrder=FACE_RENDER_ORDER;head.add(face)
  }else{
    head.add(mesh(new THREE.SphereGeometry(HEAD_RADIUS,24,16),helmet))
    const visorMesh=mesh(new THREE.SphereGeometry(HEAD_RADIUS*1.02,20,12,Math.PI-.85,1.7,.72,.95),visor);visorMesh.renderOrder=FACE_RENDER_ORDER;head.add(visorMesh)
    // K1: racing stripe in the kart colour over the crown, so series drivers read as characters from the isometric camera.
    for(const offset of [-.16,.16]){const stripe=mesh(new THREE.TorusGeometry(HEAD_RADIUS*1.005,HEAD_RADIUS*.075,6,28,Math.PI*1.15),paint,0,0,HEAD_RADIUS*offset);stripe.rotation.z=-Math.PI*.075;head.add(stripe)}
  }
  for(const side of [-1,1]){
    root.add(rod(new THREE.Vector3(-2,21,side*5),new THREE.Vector3(5,16,side*9),2.3,suit),rod(new THREE.Vector3(5,16,side*9),new THREE.Vector3(10,16,side*6),2.1,suit))
    root.add(mesh(new THREE.SphereGeometry(2.6,8,6),ivory,10,16,side*6))
  }
  const steering=mesh(new THREE.TorusGeometry(6,.9,6,18),rubber,10,15,0);steering.rotation.y=Math.PI/2;root.add(steering)
  root.add(rod(new THREE.Vector3(10,13,0),new THREE.Vector3(10,8,0),.8,chrome))
  const decalMat=toon('#ffffff',{map:flowerTexture(),transparent:true,alphaTest:.1})
  const crown=mesh(new THREE.PlaneGeometry(HEAD_RADIUS*.62,HEAD_RADIUS*.62),decalMat,0,HEAD_RADIUS*.9,0);crown.rotation.x=-Math.PI/2;crown.renderOrder=FACE_RENDER_ORDER;head.add(crown)
  root.add(head)
  const seat=mesh(new THREE.PlaneGeometry(9,9),toon('#ffffff',{map:flowerTexture('#fff8e6'),transparent:true,alphaTest:.1}),-14.3,20,0);seat.rotation.y=-Math.PI/2;root.add(seat)
  const hood=mesh(new THREE.PlaneGeometry(7,7),decalMat,18,11.15,0);hood.rotation.x=-Math.PI/2;root.add(hood)
  const badge=new THREE.MeshBasicMaterial({map:canvasTexture(128,128,c=>{c.fillStyle='#edf2d6';c.fillRect(0,0,128,128);c.fillStyle='#1b3030';c.font='900 84px Arial';c.textAlign='center';c.fillText(String(id+1).padStart(2,'0'),64,94)})})
  const number=mesh(new THREE.PlaneGeometry(6,7),badge,22.6,9,0);number.rotation.y=Math.PI/2;root.add(number)
  // v13: from behind (where the camera is) every kart looked the same. A big race number on the back of the helmet
  // and a plate in the kart's colour tell the four apart at a glance.
  const backNumber=new THREE.MeshBasicMaterial({map:canvasTexture(128,128,c=>{c.fillStyle=build.color;c.beginPath();c.arc(64,64,60,0,Math.PI*2);c.fill();c.lineWidth=8;c.strokeStyle='#16282b';c.stroke();c.fillStyle='#16282b';c.font='900 78px Arial';c.textAlign='center';c.fillText(String(id+1),64,92)}),transparent:true,depthWrite:false})
  const nape=mesh(new THREE.CircleGeometry(HEAD_RADIUS*.5,24),backNumber,-HEAD_RADIUS*1.01,0,0);nape.rotation.y=-Math.PI/2;nape.castShadow=false;nape.renderOrder=FACE_RENDER_ORDER;head.add(nape)
  const plate=mesh(new THREE.PlaneGeometry(14,8),new THREE.MeshBasicMaterial({map:canvasTexture(160,96,c=>{c.fillStyle=build.color;c.fillRect(0,0,160,96);c.fillStyle='#16282b';c.fillRect(6,6,148,84);c.fillStyle=build.color;c.font='900 70px Arial';c.textAlign='center';c.fillText(String(id+1).padStart(2,'0'),80,76)})}),-27.5,10,0);plate.rotation.y=-Math.PI/2;plate.castShadow=false;root.add(plate)
  const flame=new THREE.Group();flame.position.set(-28,8,11)
  for(const [radius,length,hex] of [[3,13,'#caff7b'],[1.7,17,'#fff7c8']] as const){const m=mesh(new THREE.ConeGeometry(radius,length,10),new THREE.MeshBasicMaterial({color:hex,transparent:true,opacity:.75,depthWrite:false}),-length/2);m.rotation.z=Math.PI/2;flame.add(m)}
  flame.visible=false;root.add(flame)
  batchMeshes(root,false)
  const contours=stickerKart(root)
  const smoke=new THREE.Group(),smokeMaterial=new THREE.MeshBasicMaterial({color:'#6c7778',transparent:true,opacity:.3,depthWrite:false})
  for(let n=0;n<5;n++){const puff=mesh(new THREE.SphereGeometry(1,7,5),smokeMaterial,-18,18+n*5,Math.sin(n*2)*3);puff.castShadow=false;puff.scale.setScalar(3+n*.8);smoke.add(puff)}smoke.visible=false;root.add(smoke)
  const fragment=box(3,2,12,paint,24,5,0,.3);fragment.visible=false;root.add(fragment)
  return {root,wheels,front,flame,bumper,smoke,fragment,paint,contours,head,headRestY:HEAD_CENTER.y}
}

export function palm(x:number,z:number,height:number){
  const g=new THREE.Group();g.position.set(x,0,z)
  const trunk=new THREE.MeshStandardMaterial({color:'#736348',roughness:1}),leaf=new THREE.MeshStandardMaterial({color:'#5d7d4d',side:THREE.DoubleSide,roughness:1})
  g.add(mesh(new THREE.CylinderGeometry(2.3,4,height,8),trunk,0,height/2,0))
  for(let n=0;n<9;n++){
    const a=n*Math.PI*2/9,positions=new Float32Array([0,height,0,Math.cos(a)*18,height+4,Math.sin(a)*18,Math.cos(a+.18)*31,height-9,Math.sin(a+.18)*31,Math.cos(a-.18)*31,height-9,Math.sin(a-.18)*31])
    const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.BufferAttribute(positions,3));geom.setIndex([0,1,2,0,3,1]);geom.computeVertexNormals();g.add(mesh(geom,leaf))
  }
  return g
}
