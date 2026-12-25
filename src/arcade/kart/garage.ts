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
  { id:'ondas', name:'ONDAS', note:'La forma de onda del bajo, de morro a cola.' },
  { id:'rayo', name:'RAYO', note:'Un relámpago dorado por cada costado.' },
  { id:'tigre', name:'TIGRE', note:'Rayas de tigre. Premio de la COPA ORO.' },
  { id:'estrellas', name:'ESTRELLAS', note:'Cielo de campeón. Premio de la COPA DANZ.' },
] as const
export const SPOILERS = [
  { id:'sin', name:'SIN ALERÓN', note:'Línea limpia, como sale de fábrica.' },
  { id:'pato', name:'COLA DE PATO', note:'Un labio trasero discreto.' },
  { id:'gt', name:'ALERÓN GT', note:'Ala alta sobre dos mástiles. Premio de la COPA BRONCE.' },
  { id:'doble', name:'DOBLE PISO', note:'Dos alas apiladas. Puro escenario.' },
] as const
export const RIMS = [
  { id:'serie', name:'DE SERIE', note:'Las que trae cada juego de ruedas.' },
  { id:'negro', name:'NEGRO MATE', note:'Llanta oscura, look de noche.' },
  { id:'color', name:'A JUEGO', note:'Llanta pintada del color del kart.' },
  { id:'oro', name:'LLANTAS ORO', note:'Oro pulido. Premio de la COPA PLATA.' },
] as const
export const UNDERGLOWS = [
  { id:'off', name:'SIN NEÓN', note:'Discreto. Se ve igual de noche.' },
  { id:'#d9ff6b', name:'NEÓN LIMA', note:'Luz bajo el kart. Brilla de noche.' },
  { id:'#ff6fa8', name:'NEÓN ROSA', note:'Luz bajo el kart. Brilla de noche.' },
  { id:'#2fd3e0', name:'NEÓN CIAN', note:'Luz bajo el kart. Brilla de noche.' },
  { id:'#ba9efa', name:'NEÓN LILA', note:'Luz bajo el kart. Brilla de noche.' },
  { id:'#ffe08a', name:'NEÓN LUNA', note:'Luz dorada de campeón nocturno. Premio de la COPA DE LA NOCHE.' },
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
  { id:'pato', name:'PATO', note:'Cuac, cuac. Con todo el respeto.' },
  { id:'payaso', name:'PAYASO', note:'La pera de goma del circo: mec-mec.' },
  { id:'cucaracha', name:'CUCARACHA', note:'Las siete notas de toda la vida.' },
  { id:'laser', name:'LÁSER', note:'Pium-pium de recreativa.' },
  { id:'tren', name:'TREN', note:'Acorde de locomotora. Ojo, que asusta.' },
  { id:'wub', name:'WUB', note:'Un bajo que cae. Para los del drop.' },
] as const
export const KART_COLORS=['#ffb627','#c6ff3d','#2fd3e0','#ff6fa8','#f4efe0','#ff5a3c'] as const
export type ChassisId=typeof CHASSIS[number]['id']
export type WheelId=typeof WHEELS[number]['id']
export type DriverId=typeof DRIVERS[number]['id']
export type LiveryId=typeof LIVERIES[number]['id']
export type TrailId=typeof TRAILS[number]['id']
export type HornId=typeof HORNS[number]['id']
export type SpoilerId=typeof SPOILERS[number]['id']
export type RimId=typeof RIMS[number]['id']
/** A synth horn, or one you recorded with the mic (`mic:<uuid>`, kept on this device). */
export type HornRef=HornId|`mic:${string}`
export const micHornId=(ref:string)=>/^mic:([0-9a-f-]{36})$/.exec(ref)?.[1]??null
export type DriverRef=DriverId | `custom:${string}`
export type KartBuild={chassis:ChassisId;wheels:WheelId;driver:DriverRef;color:string;livery?:LiveryId;glow?:string;trail?:TrailId;horn?:HornRef;spoiler?:SpoilerId;rims?:RimId}
export function driverLook(driver:string){
  return DRIVERS.find(d=>d.id===driver)??{id:'crew' as const,name:'TU CABEZÓN',color:'#e4d1b0',helmet:'#eee8d5'}
}
export const DEFAULT_BUILD:KartBuild={chassis:'club',wheels:'street',driver:'crew',color:KART_COLORS[0],livery:'liso',glow:'off',trail:'fuego',horn:'clasica',spoiler:'sin',rims:'serie'}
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
    horn:HORNS.some(h=>h.id===v.horn)||typeof v.horn==='string'&&micHornId(v.horn)?v.horn as HornRef:fallback.horn??'clasica',
    spoiler:SPOILERS.some(x=>x.id===v.spoiler)?v.spoiler as SpoilerId:fallback.spoiler??'sin',
    rims:RIMS.some(x=>x.id===v.rims)?v.rims as RimId:fallback.rims??'serie',
  }
}
/** Workshop levels (0–4) bought in MODO CARRERA. Only career races apply them. */
export type Tune={engine:number;turbo:number;grip:number;armor:number}
export const NO_TUNE:Tune={engine:0,turbo:0,grip:0,armor:0}
export function kartStats(build:KartBuild,tune:Tune=NO_TUNE){
  const chassis=CHASSIS.find(c=>c.id===build.chassis)??CHASSIS[0],wheels=WHEELS.find(w=>w.id===build.wheels)??WHEELS[0]
  const level=(n:number)=>Math.max(0,Math.min(4,Math.floor(n)||0)),e=level(tune.engine),t=level(tune.turbo),g=level(tune.grip),a=level(tune.armor)
  return {speed:198*chassis.speed*wheels.speed*(1+e*.025),acceleration:1.6*chassis.acceleration*wheels.acceleration*(1+e*.03),
    steering:2.65*chassis.steering*(1+g*.012),grip:wheels.grip*(1+g*.03),drift:wheels.drift*(1+g*.02),durability:chassis.durability*(1+a*.15),tireDurability:wheels.durability*(1+a*.1),
    boost:1.39+t*.03,boostTime:1+t*.1}
}
/** Only mechanical parts affect a time record; paint and driver are cosmetic. */
export const buildKey=(build:KartBuild)=>`${build.chassis}:${build.wheels}`
export const buildName=(build:KartBuild)=>`${CHASSIS.find(c=>c.id===build.chassis)?.name??'CLUB 01'} / ${WHEELS.find(w=>w.id===build.wheels)?.name??'STREET'}`

/** AMBIENTE is the time of day; the ground, kerbs, road and water come from each circuit's own theme. */
export const VENUES=[
  {id:'harbor',name:'DÍA',note:'Sol alto, colores a tope.',ground:'#5d7a63',water:'#1c6f86',curb:'#d2ef7a',sky:'#14485a',sun:'#ffead2',road:'#b9c3c3'},
  {id:'night',name:'NOCHE DE CLUB',note:'La pista encendida: neón, láseres y la crew en la valla.',ground:'#2b3b4a',water:'#0f3a57',curb:'#ffb347',sky:'#0b1a2e',sun:'#ffd28c',road:'#87959f'},
  {id:'paddock',name:'ATARDECER',note:'Luz cálida y sombras largas.',ground:'#a2996a',water:'#2f8f90',curb:'#e6f27a',sky:'#3d6e6e',sun:'#ffc98a',road:'#c7c5b3'},
] as const
export type GroundStyle='concrete'|'stage'|'grass'|'vinyl'|'sand'|'tile'
export type TrackTheme={ground:string;water:string;curb:string;road:string;style:GroundStyle;plant:string;props:string}
/** Each circuit has its own surface, kerbs and water, so no two feel alike whatever the time of day. */
export const TRACK_THEMES:Record<string,TrackTheme>={
  dock:{ground:'#5d7a63',water:'#1c6f86',curb:'#d2ef7a',road:'#b9c3c3',style:'concrete',plant:'#687852',props:'Muelle: charcos, contenedores y el último ferry.'},
  backstage:{ground:'#1d2025',water:'#2b2547',curb:'#82dadd',road:'#e3e9ee',style:'stage',plant:'#4b5560',props:'Backstage: suelo de escenario, mangueras de cable y focos.'},
  speedway:{ground:'#5f9440',water:'#2a7f9a',curb:'#ff5a3c',road:'#c4c6c2',style:'grass',plant:'#4e7f35',props:'Speedway: césped segado, pianos rojos y placas de turbo.'},
  vinilo:{ground:'#17131c',water:'#4a1d3a',curb:'#ff6fa8',road:'#e6dcec',style:'vinyl',plant:'#5a2f4a',props:'Vinilo: platos que giran y te arrastran en las eses.'},
  terraza:{ground:'#d6dcdc',water:'#2fb3c4',curb:'#ba9efa',road:'#c9c0ae',style:'tile',plant:'#7a9a5a',props:'Terraza: azotea de baldosa con piscina y la ciudad alrededor.'},
  ocho:{ground:'#2f343a',water:'#1c3f5e',curb:'#ff8a3d',road:'#e2e8ec',style:'concrete',plant:'#596a4a',props:'El Ocho: puente de hormigón sobre la pista de abajo.'},
  cuesta:{ground:'#6f9a4c',water:'#2a7f9a',curb:'#ffd23f',road:'#c4c2b8',style:'grass',plant:'#4f7d33',props:'La Cuesta: colinas, un barranco y una pasarela de madera.'},
}
const mix=(a:string,b:string,t:number)=>{const p=(h:string)=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
/** v11 NOCHE DE CLUB: at night every circuit is a dance floor with its own two neons (the first one is also its kerb). */
export const CLUB:Record<string,{ground:string;road:string;water:string;neon:string;second:string;sky:[string,string,string];line:'port'|'city'|'hills'|'stage'}>={
  dock:{ground:'#1c3a5c',road:'#2f2a63',water:'#0b1c40',neon:'#d9ff3d',second:'#2fd0ff',sky:['#070417','#1a1147','#48307e'],line:'port'},
  backstage:{ground:'#2a1c52',road:'#25345f',water:'#140d33',neon:'#2fd0ff',second:'#ff2fb0',sky:['#05030f','#130e3a','#2b2a72'],line:'stage'},
  speedway:{ground:'#3a1846',road:'#4a2358',water:'#1b0b2c',neon:'#ff9b2f',second:'#ff2fb0',sky:['#0a0416','#30103f','#7a2a5c'],line:'city'},
  vinilo:{ground:'#33104a',road:'#5a1757',water:'#1d0730',neon:'#ff2fb0',second:'#ffd23f',sky:['#0a0317','#2b0c42','#6d1f66'],line:'stage'},
  terraza:{ground:'#2c2766',road:'#43307f',water:'#0f2454',neon:'#a779ff',second:'#39e6a0',sky:['#060418','#1d1450','#4b3a96'],line:'city'},
  ocho:{ground:'#232a55',road:'#3d2b5c',water:'#101635',neon:'#ff7a3d',second:'#2fd0ff',sky:['#070414','#231240','#5e2f5c'],line:'city'},
  cuesta:{ground:'#143f4a',road:'#33306a',water:'#0a2038',neon:'#39e6a0',second:'#ffd23f',sky:['#040512','#101a45','#28527a'],line:'hills'},
}
/** The look a circuit is drawn with: its theme, lit by the chosen time of day. */
export function resolveVenue(track:string,venueId:string){
  const time=VENUES.find(v=>v.id===venueId)??VENUES[0],theme=TRACK_THEMES[track]??TRACK_THEMES.dock
  const club=CLUB[track]??CLUB.dock,night=time.id==='night',shade=time.id==='paddock'?.12:0,tint='#c98a4a'
  const base={second:club.second,line:club.line}
  if(night)return {...base,id:time.id,name:time.name,note:time.note,sky:club.sky[1],sun:time.sun,style:theme.style,plant:mix(theme.plant,club.ground,.6),ground:club.ground,water:club.water,curb:club.neon,road:club.road,dome:club.sky}
  const dome:[string,string,string]=time.id==='paddock'?['#3b2f8f','#e8618c','#ffc27a']:['#1b6fd0','#58b9ec','#d3f1f4']
  return {...base,dome,id:time.id,name:time.name,note:time.note,sky:time.sky,sun:time.sun,style:theme.style,plant:theme.plant,
    ground:mix(theme.ground,tint,shade),water:mix(theme.water,tint,shade*.8),curb:theme.curb,road:mix(theme.road,tint,shade*.6)}
}
export type ResolvedVenue=ReturnType<typeof resolveVenue>
export type VenueId=typeof VENUES[number]['id']
