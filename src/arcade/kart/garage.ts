import { customDriverId } from './head/identity.ts'

export const CHASSIS = [
  { id:'club', name:'CLUB 01', note:'Equilibrado. La base de la crew.', speed:1, acceleration:1, steering:1, durability:1 },
  { id:'sprint', name:'SPRINT', note:'Más rápido y ligero; aguanta menos golpes.', speed:1.06, acceleration:1.07, steering:1.03, durability:.8 },
  { id:'hauler', name:'TRANSPORT', note:'Chasis reforzado; más resistente y pesado.', speed:.94, acceleration:.92, steering:.97, durability:1.4 },
] as const
export const WHEELS = [
  { id:'street', name:'STREET', note:'Agarre y desgaste equilibrados.', speed:1, acceleration:1, grip:1, drift:1, durability:1 },
  { id:'grip', name:'GRIP', note:'Gira con más agarre; cuesta iniciar el derrape.', speed:.97, acceleration:1.03, grip:1.14, drift:.88, durability:.95 },
  { id:'slide', name:'SLIDE', note:'Derrapes más largos; menos agarre y resistencia.', speed:1.01, acceleration:.98, grip:.87, drift:1.18, durability:.82 },
  { id:'endurance', name:'ENDURANCE', note:'Rueda reforzada; dura más a costa de velocidad.', speed:.95, acceleration:.97, grip:1.03, drift:.94, durability:1.3 },
  { id:'light', name:'LIGHT', note:'Sale rápido de curva; más delicada al chocar.', speed:1.04, acceleration:1.1, grip:.96, drift:1.03, durability:.7 },
  { id:'slick', name:'SLICK', note:'Más punta en asfalto; exige cuidar las ruedas.', speed:1.06, acceleration:.95, grip:1.07, drift:.91, durability:.76 },
] as const
export const DRIVERS = [
  { id:'crew',name:'LA CREW',color:'#223b3e',helmet:'#eee8d5' },
  { id:'courier',name:'NIGHT COURIER',color:'#c99945',helmet:'#233138' },
  { id:'mechanic',name:'PIT CREW',color:'#826c57',helmet:'#e4d1b0' },
] as const
export const LIVERIES = [
  { id:'liso', name:'LISO', note:'Pintura limpia, brillo de concesionario.' },
  { id:'rayas', name:'RAYAS RACING', note:'Dos franjas de morro a cola.' },
  { id:'llamas', name:'LLAMAS', note:'Fuego de taller, versión DANZ.' },
  { id:'flores', name:'FLOR DANZ', note:'La flor del colectivo por todo el chasis.' },
  { id:'cuadros', name:'BANDERA', note:'Cuadros de meta en los pontones.' },
] as const
export const UNDERGLOWS = [
  { id:'off', name:'SIN NEÓN', note:'Discreto. Se ve igual de noche.' },
  { id:'#d9ff6b', name:'NEÓN LIMA', note:'Luz bajo el kart. Brilla de noche.' },
  { id:'#ff6fa8', name:'NEÓN ROSA', note:'Luz bajo el kart. Brilla de noche.' },
  { id:'#2fd3e0', name:'NEÓN CIAN', note:'Luz bajo el kart. Brilla de noche.' },
  { id:'#ba9efa', name:'NEÓN LILA', note:'Luz bajo el kart. Brilla de noche.' },
] as const
export const TRAILS = [
  { id:'fuego', name:'LLAMA', note:'La llamarada de serie del turbo.' },
  { id:'humo', name:'HUMO BLANCO', note:'Nube de pista al soltar el turbo.' },
  { id:'neon', name:'RASTRO NEÓN', note:'Tu color pintando el asfalto en cada turbo.' },
  { id:'chispas', name:'CHISPAS', note:'Lluvia dorada detrás del kart.' },
] as const
export const HORNS = [
  { id:'clasica', name:'CLÁSICA', note:'Dos tonos de toda la vida. Tecla H (P2: K).' },
  { id:'aire', name:'AIR HORN', note:'La de cabina. Tecla H (P2: K).' },
  { id:'sirena', name:'SIRENA', note:'Sube y baja. Tecla H (P2: K).' },
  { id:'bombo', name:'BOMBO', note:'Cuatro golpes a 127 BPM. Tecla H (P2: K).' },
] as const
export const KART_COLORS=['#ffb627','#c6ff3d','#2fd3e0','#ff6fa8','#f4efe0','#ff5a3c'] as const
export type ChassisId=typeof CHASSIS[number]['id']
export type WheelId=typeof WHEELS[number]['id']
export type DriverId=typeof DRIVERS[number]['id']
export type LiveryId=typeof LIVERIES[number]['id']
export type TrailId=typeof TRAILS[number]['id']
export type HornId=typeof HORNS[number]['id']
export type DriverRef=DriverId | `custom:${string}`
export type KartBuild={chassis:ChassisId;wheels:WheelId;driver:DriverRef;color:string;livery?:LiveryId;glow?:string;trail?:TrailId;horn?:HornId}
export function driverLook(driver:string){
  return DRIVERS.find(d=>d.id===driver)??{id:'crew' as const,name:'TU CABEZÓN',color:'#e4d1b0',helmet:'#eee8d5'}
}
export const DEFAULT_BUILD:KartBuild={chassis:'club',wheels:'street',driver:'crew',color:KART_COLORS[0],livery:'liso',glow:'off',trail:'fuego',horn:'clasica'}
export function normalizeBuild(value:unknown,fallback:KartBuild=DEFAULT_BUILD):KartBuild{
  const v=value&&typeof value==='object'?value as Record<string,unknown>:{}
  return {
    chassis:CHASSIS.some(c=>c.id===v.chassis)?v.chassis as ChassisId:fallback.chassis,
    wheels:WHEELS.some(w=>w.id===v.wheels)?v.wheels as WheelId:fallback.wheels,
    driver:DRIVERS.some(d=>d.id===v.driver)?v.driver as DriverId:typeof v.driver==='string'&&customDriverId(v.driver)?v.driver as DriverRef:fallback.driver,
    color:typeof v.color==='string'&&/^#[0-9a-f]{6}$/i.test(v.color)?v.color:fallback.color,
    livery:LIVERIES.some(l=>l.id===v.livery)?v.livery as LiveryId:fallback.livery??'liso',
    glow:UNDERGLOWS.some(g=>g.id===v.glow)?v.glow as string:fallback.glow??'off',
    trail:TRAILS.some(t=>t.id===v.trail)?v.trail as TrailId:fallback.trail??'fuego',
    horn:HORNS.some(h=>h.id===v.horn)?v.horn as HornId:fallback.horn??'clasica',
  }
}
export function kartStats(build:KartBuild){
  const chassis=CHASSIS.find(c=>c.id===build.chassis)??CHASSIS[0],wheels=WHEELS.find(w=>w.id===build.wheels)??WHEELS[0]
  return {speed:198*chassis.speed*wheels.speed,acceleration:1.6*chassis.acceleration*wheels.acceleration,
    steering:2.65*chassis.steering,grip:wheels.grip,drift:wheels.drift,durability:chassis.durability,tireDurability:wheels.durability}
}
/** Only mechanical parts affect a time record; paint and driver are cosmetic. */
export const buildKey=(build:KartBuild)=>`${build.chassis}:${build.wheels}`
export const buildName=(build:KartBuild)=>`${CHASSIS.find(c=>c.id===build.chassis)?.name??'CLUB 01'} / ${WHEELS.find(w=>w.id===build.wheels)?.name??'STREET'}`

/** AMBIENTE is the time of day; the ground, kerbs, road and water come from each circuit's own theme. */
export const VENUES=[
  {id:'harbor',name:'DÍA',note:'Sol alto, colores a tope.',ground:'#5d7a63',water:'#1c6f86',curb:'#d2ef7a',sky:'#14485a',sun:'#ffead2',road:'#b9c3c3'},
  {id:'night',name:'NOCHE',note:'Farolas, faros y láseres.',ground:'#2b3b4a',water:'#0f3a57',curb:'#ffb347',sky:'#0b1a2e',sun:'#ffd28c',road:'#87959f'},
  {id:'paddock',name:'ATARDECER',note:'Luz cálida y sombras largas.',ground:'#a2996a',water:'#2f8f90',curb:'#e6f27a',sky:'#3d6e6e',sun:'#ffc98a',road:'#c7c5b3'},
] as const
export type GroundStyle='concrete'|'stage'|'grass'|'vinyl'|'sand'
export type TrackTheme={ground:string;water:string;curb:string;road:string;style:GroundStyle;plant:string;props:string}
/** Each circuit has its own surface, kerbs and water, so no two feel alike whatever the time of day. */
export const TRACK_THEMES:Record<string,TrackTheme>={
  dock:{ground:'#5d7a63',water:'#1c6f86',curb:'#d2ef7a',road:'#b9c3c3',style:'concrete',plant:'#687852',props:'Muelle: charcos, contenedores y el último ferry.'},
  backstage:{ground:'#3b3f47',water:'#2b2547',curb:'#82dadd',road:'#a3acb5',style:'stage',plant:'#4b5560',props:'Backstage: suelo de escenario, mangueras de cable y focos.'},
  speedway:{ground:'#5f9440',water:'#2a7f9a',curb:'#ff5a3c',road:'#c4c6c2',style:'grass',plant:'#4e7f35',props:'Speedway: césped segado, pianos rojos y placas de turbo.'},
  vinilo:{ground:'#26212c',water:'#4a1d3a',curb:'#ff6fa8',road:'#aea3b6',style:'vinyl',plant:'#5a2f4a',props:'Vinilo: platos que giran y te arrastran en las eses.'},
  terraza:{ground:'#d9c398',water:'#2fb3c4',curb:'#ba9efa',road:'#d3cab8',style:'sand',plant:'#7a9a5a',props:'Terraza: arena en el interior de las horquillas.'},
}
const mix=(a:string,b:string,t:number)=>{const p=(h:string)=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
/** The look a circuit is drawn with: its theme, lit by the chosen time of day. */
export function resolveVenue(track:string,venueId:string){
  const time=VENUES.find(v=>v.id===venueId)??VENUES[0],theme=TRACK_THEMES[track]??TRACK_THEMES.dock
  const shade=time.id==='night'?.55:time.id==='paddock'?.12:0,tint=time.id==='night'?'#141c2a':'#c98a4a'
  return {id:time.id,name:time.name,note:time.note,sky:time.sky,sun:time.sun,style:theme.style,plant:theme.plant,
    ground:mix(theme.ground,tint,shade),water:mix(theme.water,tint,shade*.8),curb:theme.curb,road:mix(theme.road,tint,shade*.6)}
}
export type ResolvedVenue=ReturnType<typeof resolveVenue>
export type VenueId=typeof VENUES[number]['id']
