import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { buildKart } from './models3d'
import type { KartBuild } from './garage'

/** Garage turntable: the real race model with the chosen parts, vinyl and neon, turning slowly. */
export default function KartPreview3D({build,onReady}:{build:KartBuild;onReady:(ok:boolean)=>void}){
  const host=useRef<HTMLDivElement>(null),key=JSON.stringify(build)
  useEffect(()=>{
    const parent=host.current;if(!parent)return
    let renderer:THREE.WebGLRenderer
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch{onReady(false);return}
    const kart:KartBuild=JSON.parse(key)
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping
    renderer.domElement.style.cssText='display:block;width:100%;height:100%';parent.appendChild(renderer.domElement)
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(26,2,1,1000)
    scene.add(new THREE.HemisphereLight('#f4f1e6','#233138',2.1))
    const key1=new THREE.DirectionalLight('#ffffff',2.2);key1.position.set(60,120,90);scene.add(key1)
    const rim=new THREE.DirectionalLight(kart.color,1.4);rim.position.set(-90,40,-80);scene.add(rim)
    const floor=new THREE.Mesh(new THREE.CircleGeometry(40,48),new THREE.MeshStandardMaterial({color:'#0b1d24',roughness:.6}));floor.rotation.x=-Math.PI/2;scene.add(floor)
    const ring=new THREE.Mesh(new THREE.TorusGeometry(40,.8,6,64),new THREE.MeshBasicMaterial({color:kart.glow&&kart.glow!=='off'?kart.glow:'#edc45e'}));ring.rotation.x=-Math.PI/2;scene.add(ring)
    if(kart.glow&&kart.glow!=='off'){const pool=new THREE.Mesh(new THREE.CircleGeometry(30,32),new THREE.MeshBasicMaterial({color:kart.glow,transparent:true,opacity:.45,depthWrite:false,blending:THREE.AdditiveBlending}));pool.rotation.x=-Math.PI/2;pool.position.y=.3;scene.add(pool)}
    const model=buildKart(kart,0);scene.add(model.root)
    camera.position.set(0,66,150);camera.lookAt(0,20,0)
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame=0,alive=true
    const resize=()=>{const r=parent.getBoundingClientRect();if(r.width<1||r.height<1)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
    const draw=(now:number)=>{if(!alive)return;model.root.rotation.y=reduced?-.7:now*.0006;renderer.render(scene,camera);if(!reduced)frame=requestAnimationFrame(draw)}
    const observer=new ResizeObserver(()=>{resize();if(reduced)draw(0)});observer.observe(parent)
    resize();frame=requestAnimationFrame(draw);onReady(true)
    return()=>{
      alive=false;cancelAnimationFrame(frame);observer.disconnect()
      scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();for(const m of [o.material].flat())if(m!==model.paint)m.dispose()}})
      model.paint.dispose();renderer.dispose();renderer.domElement.remove()
    }
  },[key,onReady])
  return <div ref={host} className="kart-preview-3d" aria-hidden="true"/>
}
