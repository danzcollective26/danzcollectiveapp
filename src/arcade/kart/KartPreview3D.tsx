import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { buildKart } from './models3d'
import { createStage } from './stage'
import type { KartBuild } from './garage'

/** Garage turntable: the real race model with the chosen parts, vinyl and neon, turning slowly on the club floor. */
export default function KartPreview3D({build,onReady}:{build:KartBuild;onReady:(ok:boolean)=>void}){
  const host=useRef<HTMLDivElement>(null),key=JSON.stringify(build)
  useEffect(()=>{
    const parent=host.current;if(!parent)return
    const kart:KartBuild=JSON.parse(key),glow=kart.glow&&kart.glow!=='off'?kart.glow:null
    let stage:ReturnType<typeof createStage>
    try{stage=createStage(parent,glow??'#ff2fb0','#2fd0ff',40)}catch{onReady(false);return}
    if(glow){const pool=new THREE.Mesh(new THREE.CircleGeometry(30,32),new THREE.MeshBasicMaterial({color:glow,transparent:true,opacity:.45,depthWrite:false,blending:THREE.AdditiveBlending}));pool.rotation.x=-Math.PI/2;pool.position.y=.3;stage.scene.add(pool)}
    const model=buildKart(kart,0);stage.scene.add(model.root)
    stage.camera.position.set(0,62,150);stage.camera.lookAt(0,20,0)
    stage.start(()=>undefined,now=>{model.root.rotation.y=stage.reduced?-.7:now*.0006-.7})
    onReady(true)
    return()=>stage.destroy()
  },[key,onReady])
  return <div ref={host} className="kart-preview-3d" aria-hidden="true"/>
}
