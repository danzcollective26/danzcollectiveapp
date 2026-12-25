import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { box, buildKart } from './models3d'
import { addFans, hash, inkScenery, paint, toon, CREAM, INK } from './look3d'
import { createStage } from './stage'
import type { KartBuild } from './garage'

const HEIGHT=[40,27,16],COLUMN=[0,-52,52]
/** End of the race: the first three karts, as they raced, on a club podium with the crew behind. Visual only; the names and times stay in the page. */
export default function KartPodium3D({builds,onReady}:{builds:KartBuild[];onReady:(ok:boolean)=>void}){
  const host=useRef<HTMLDivElement>(null),key=JSON.stringify(builds)
  useEffect(()=>{
    const parent=host.current;if(!parent)return
    const karts:KartBuild[]=JSON.parse(key)
    let stage:ReturnType<typeof createStage>
    try{stage=createStage(parent,'#ff2fb0','#d9ff3d',120)}catch{onReady(false);return}
    const {scene,camera,reduced}=stage,racers=new Set<THREE.Object3D>(),models=karts.map((build,i)=>{
      const step=box(48,HEIGHT[i],50,toon(build.color),COLUMN[i],HEIGHT[i]/2,0,2);scene.add(step)
      const place=paint(128,128,c=>{c.font="400 112px 'Kart Anton',Impact,sans-serif";c.textAlign='center';c.lineJoin='round';c.lineWidth=18;c.strokeStyle=INK;c.strokeText(String(i+1),64,110);c.fillStyle=CREAM;c.fillText(String(i+1),64,110)})
      const size=[30,21,13][i],sign=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:place,transparent:true}));sign.position.set(COLUMN[i],HEIGHT[i]/2,25.6);scene.add(sign);racers.add(sign)
      const model=buildKart(build,i);model.root.position.set(COLUMN[i],HEIGHT[i],0);model.root.rotation.y=-Math.PI/2+[.35,.6,-.6][i];scene.add(model.root);racers.add(model.root)
      return model
    })
    inkScenery(scene,racers)
    const fans=addFans(scene,[-31,-104,31,104].map((x,i)=>({x,y:i%2?6:32,z:i%2?-58:-74,face:0})),reduced)
    // Paper confetti: one instanced quad, falling in a loop.
    const bits=reduced?40:110,confetti=new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4,2),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),bits),o=new THREE.Object3D(),colors=['#ff2fb0','#ffd23f','#39e6a0','#2fd0ff','#d9ff3d',CREAM]
    for(let n=0;n<bits;n++)confetti.setColorAt(n,new THREE.Color(colors[n%colors.length]));confetti.frustumCulled=false;scene.add(confetti)
    stage.start(aspect=>{const far=Math.max(232,400/Math.max(.6,aspect));camera.position.set(0,74,far);camera.lookAt(0,46,0)},now=>{
      const t=now/1000,beat=Math.abs(Math.sin(t*6.65/2))
      if(!reduced)models.forEach((m,i)=>{const hop=i?beat*1.5:beat*6;m.root.position.y=HEIGHT[i]+hop;m.head.position.y=m.headRestY+beat*(i?.8:2);m.root.rotation.z=i?0:Math.sin(t*3.3)*.05})
      fans.tick(now,[{x:0,z:0}],false)
      for(let n=0;n<bits;n++){const fall=(hash(n)*150+(reduced?0:t*(16+hash(n+9)*16)))%150;o.position.set((hash(n+3)-.5)*230+Math.sin(t+n)*4,140-fall,(hash(n+5)-.6)*90);o.rotation.set(t*2+n,t*1.4+n*2,n);o.updateMatrix();confetti.setMatrixAt(n,o.matrix)}
      confetti.instanceMatrix.needsUpdate=true
    })
    // Still frames (reduced motion) are redrawn once the crew's faces have arrived.
    const late=reduced?window.setTimeout(()=>stage.redraw(),900):0
    onReady(true)
    return()=>{window.clearTimeout(late);stage.destroy()}
  },[key,onReady])
  return <div ref={host} className="kart-podium-3d" aria-hidden="true"/>
}
