import type { Car, KartMode, Point } from './engine.ts'
import type { KartCamera } from './preferences.ts'

export type CameraPoint = { x:number; y:number; z:number }
export type CockpitPose = CameraPoint & { heading:number; pitch:number }
export const CAMERA_NEAR = 2
/** RALLY ISOMÉTRICA: the 3D camera sits this far from the kart (scene x, height, z). */
export const FOLLOW_OFFSET = { x:160, y:390, z:260 } as const
/** The isometric camera looks along (-x,-z), so "up" on the stick must mean that direction on the road, not north. */
export function isometricVector(v:Point):Point{
  const a=-Math.atan2(FOLLOW_OFFSET.x,FOLLOW_OFFSET.z),c=Math.cos(a),s=Math.sin(a)
  return {x:v.x*c-v.y*s,y:v.x*s+v.y*c}
}
export const effectiveCamera = (camera:KartCamera,mode:KartMode):KartCamera => mode==='duel'?'track':camera
export const cockpitFov = (aspect:number) => Math.min(94,Math.max(56,2*Math.atan(Math.tan(43*Math.PI/180)/Math.max(.2,aspect))*180/Math.PI))
/** v10 PERSECUCIÓN: about 84° across on wide screens; tall phones open the vertical angle instead, so the bends still fit. */
export const chaseFov = (aspect:number) => Math.min(84,Math.max(48,2*Math.atan(Math.tan(42*Math.PI/180)/Math.max(.2,aspect))*180/Math.PI))
/** Share of the height the picture moves up on a tall screen, so the kart clears the controls over the road. */
export const chaseLift = (aspect:number) => aspect<.9?.1:0
export const cockpitPose = (car:Pick<Car,'x'|'y'|'angle'>):CockpitPose => ({x:car.x+Math.cos(car.angle)*7,y:39,z:car.y+Math.sin(car.angle)*7,heading:car.angle,pitch:.085})

/** Camera coordinates shared by the compatible perspective and its clipping tests. */
export function cameraPoint(p:CameraPoint,camera:CockpitPose):CameraPoint {
  const dx=p.x-camera.x,dz=p.z-camera.z,dy=p.y-camera.y
  const forward=dx*Math.cos(camera.heading)+dz*Math.sin(camera.heading)
  return {x:-dx*Math.sin(camera.heading)+dz*Math.cos(camera.heading),y:dy*Math.cos(camera.pitch)+forward*Math.sin(camera.pitch),z:forward*Math.cos(camera.pitch)-dy*Math.sin(camera.pitch)}
}
export function clipNear(points:readonly CameraPoint[],near=CAMERA_NEAR):CameraPoint[]{
  const out:CameraPoint[]=[]
  for(let n=0;n<points.length;n++){
    const a=points[n],b=points[(n+1)%points.length],inside=a.z>=near,next=b.z>=near
    if(inside)out.push(a)
    if(inside!==next){const t=(near-a.z)/(b.z-a.z);out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:near})}
  }
  return out
}
export function cockpitSteering(vector:Point|undefined,turn:number):number {
  return Math.max(-1,Math.min(1,turn+(vector?.x??0)))
}
