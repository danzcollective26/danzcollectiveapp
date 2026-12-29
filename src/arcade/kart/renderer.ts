import Phaser from 'phaser'
import { ghostAt } from './ghost'
import { KART_WIDTH as W, KART_HEIGHT as H, ROAD_WIDTH, racerName, boxPoint, courseOf, hazardState, clearOfTrack, PIT_ENTRY, PIT_EXIT, pitPoint, trackPoint, type Race, type Track } from './engine'
import { cabezonPose } from './bigHead'
import { driverLook,resolveVenue,type KartBuild,type ResolvedVenue } from './garage'
import { drawHeadArt, watchPortrait } from './head/drawHead'
import type { KartPreferences } from './preferences'

function rounded(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) {
  c.fillStyle=fill; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill()
}
function flower(c: CanvasRenderingContext2D,x:number,y:number,r:number,color:string) {
  c.fillStyle=color
  for(let i=0;i<6;i++){const a=i*Math.PI/3;c.beginPath();c.arc(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6,r*.43,0,Math.PI*2);c.fill()}
  c.beginPath();c.arc(x,y,r*.5,0,Math.PI*2);c.fill()
}
function mapArt(c: CanvasRenderingContext2D, track: Track,venue:ResolvedVenue) {
  const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,venue.water);bg.addColorStop(.5,venue.sky);bg.addColorStop(1,'#0a151f');c.fillStyle=bg;c.fillRect(0,0,W,H)
  // Water, loading bays and concrete joints are baked once per circuit.
  c.strokeStyle='#54777622';c.lineWidth=2
  for(let y=20;y<H;y+=24){c.beginPath();for(let x=0;x<W;x+=12){const yy=y+Math.sin(x*.016+y)*3;x?c.lineTo(x,yy):c.moveTo(x,yy)}c.stroke()}
  rounded(c,44,28,920,690,44,'#0007');rounded(c,38,20,924,696,44,venue.ground);rounded(c,43,24,914,688,40,venue.ground)
  c.strokeStyle='#7b8a7520';c.lineWidth=1
  for(let x=55;x<950;x+=62){c.beginPath();c.moveTo(x,25);c.lineTo(x,708);c.stroke()}
  for(let y=25;y<708;y+=62){c.beginPath();c.moveTo(43,y);c.lineTo(955,y);c.stroke()}
  const path = () => {c.beginPath();track.points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath()}
  c.lineJoin='round';c.lineCap='round'
  // v6 ATAJO: drawn under the main road so the lap reads first.
  const sc=track.shortcut
  if(sc){c.beginPath();sc.points.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.strokeStyle='#050c12';c.lineWidth=sc.width+14;c.stroke();c.strokeStyle=sc.surface==='plank'?'#9b6a3c':'#b79a6c';c.lineWidth=sc.width;c.stroke();c.strokeStyle=sc.surface==='plank'?'#5a3c22':'#8a7350';c.lineWidth=2;c.setLineDash([3,9]);c.stroke();c.setLineDash([])}
  c.save();c.translate(0,10);path();c.strokeStyle='#050c12';c.lineWidth=ROAD_WIDTH+22;c.stroke();c.restore()
  path();c.strokeStyle='#738680';c.lineWidth=ROAD_WIDTH+15;c.stroke()
  // Alternating painted curbs along both sides of the asphalt.
  for(let n=0;n<track.length;n+=18){const p=trackPoint(track,n/track.length),q=trackPoint(track,(n+14)/track.length);c.strokeStyle=Math.floor(n/18)%2?'#d5d6bc':venue.curb;c.lineWidth=ROAD_WIDTH+8;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(q.x,q.y);c.stroke()}
  const road=c.createLinearGradient(0,100,0,620);road.addColorStop(0,'#3e484a');road.addColorStop(.55,'#283338');road.addColorStop(1,'#1d282d');path();c.strokeStyle=road;c.lineWidth=ROAD_WIDTH;c.stroke()
  // Fine road speckle only in the asphalt path.
  c.save();path();c.lineWidth=ROAD_WIDTH;c.strokeStyle='#58625d18';c.setLineDash([1,7]);c.stroke();c.setLineDash([]);c.restore()
  path();c.lineWidth=1;c.strokeStyle='#bfc9b529';c.setLineDash([7,18]);c.stroke();c.setLineDash([])
  for(const side of [-1,1])for(let n=0;n<track.length;n+=83){if(side===-1&&n/track.length>PIT_ENTRY-.01&&n/track.length<PIT_EXIT+.01)continue;const p=trackPoint(track,n/track.length),x=p.x-Math.sin(p.angle)*side*(ROAD_WIDTH/2+12),y=p.y+Math.cos(p.angle)*side*(ROAD_WIDTH/2+12);c.save();c.translate(x,y);c.rotate(p.angle);rounded(c,-11,-4,24,10,4,'#0b151a');rounded(c,-10,-6,20,7,3,side<0?venue.curb:'#a3b6ac');c.restore()}
  c.beginPath();for(let n=0;n<=40;n++){const p=pitPoint(track,n/40);n?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y)}c.strokeStyle='#87917a';c.lineWidth=44;c.stroke();c.strokeStyle='#424d49';c.lineWidth=40;c.stroke();c.strokeStyle=venue.curb;c.lineWidth=2;c.setLineDash([9,7]);c.stroke();c.setLineDash([])
  // v6 bridge: the raised stretch is drawn again on top, with its shadow, so the crossing reads.
  if(track.z.some(z=>z>3)){
    const deck=(from:number,to:number,width:number,style:string|CanvasGradient)=>{c.beginPath();for(let i=from;i<=to;i++){const p=track.points[i%track.points.length];i===from?c.moveTo(p.x,p.y):c.lineTo(p.x,p.y)}c.strokeStyle=style;c.lineWidth=width;c.stroke()}
    let start=-1
    for(let i=0;i<=track.points.length;i++){const up=i<track.points.length&&track.z[i]>12;if(up&&start<0)start=i;if(!up&&start>=0){c.save();c.translate(10,14);deck(start,i-1,ROAD_WIDTH+18,'#050c1288');c.restore();deck(start,i-1,ROAD_WIDTH+14,'#9aa3a5');deck(start,i-1,ROAD_WIDTH,road);start=-1}}
  }
  // v5 pads: turbo chevrons, puddles, sand or cable mats and the vinyl platters.
  for(const pad of track.pads){
    const at=(u:number,off:number)=>{const p=trackPoint(track,pad.at+pad.span*u);return [p.x-Math.sin(p.angle)*off,p.y+Math.cos(p.angle)*off] as const}
    if(pad.kind==='spin'){const [x,y]=at(0,pad.offset),r=pad.width/2;c.fillStyle='#0b0d10';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.strokeStyle='#2c343a';for(let k=r-4;k>12;k-=5){c.beginPath();c.arc(x,y,k,0,Math.PI*2);c.stroke()}c.fillStyle=track.accent;c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.fill();continue}
    c.beginPath();for(let n=0;n<=8;n++){const [x,y]=at(n/8-.5,pad.offset-pad.width/2);n?c.lineTo(x,y):c.moveTo(x,y)}for(let n=8;n>=0;n--){const [x,y]=at(n/8-.5,pad.offset+pad.width/2);c.lineTo(x,y)}c.closePath()
    c.fillStyle=pad.kind==='boost'?'#ffb627':pad.kind==='slick'?'#0b1822d0':venue.style==='stage'?'#15181b':'#e2c58c';c.fill()
    if(pad.kind==='boost'){c.strokeStyle='#3a2606';c.lineWidth=3;for(let n=0;n<3;n++){const u=n/3-.33;const [ax,ay]=at(u,pad.offset-pad.width/2+5),[bx,by]=at(u+.12,pad.offset),[cx,cy]=at(u,pad.offset+pad.width/2-5);c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.lineTo(cx,cy);c.stroke()}}
  }
  // Marked grid and checkerboard finish line, perpendicular to the route.
  const start=trackPoint(track,0);c.save();c.translate(start.x,start.y);c.rotate(start.angle)
  for(let row=0;row<2;row++)for(let n=0;n<10;n++){c.fillStyle=(row+n)%2?'#eef1dd':'#111d23';c.fillRect(row*7-7,n*8-40,7,8)}
  c.fillStyle='#e9e8cf';c.font='bold 12px Arial';c.textAlign='center';c.fillText('START / FINISH',-5,-54);c.restore()
  for(let n=0;n<4;n++){const p=trackPoint(track,.02-n*.014);c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.strokeStyle='#d6dfd57a';c.lineWidth=2;c.strokeRect(-17,n%2?-33:7,33,26);c.restore()}
  // Center paddock, speakers, shipping containers and leaf clusters.
  rounded(c,328,185,260,40,8,'#0006');rounded(c,322,179,260,40,8,'#18262a');rounded(c,326,183,252,31,6,venue.curb);
  c.fillStyle='#1c2c2d';c.font='900 26px Arial';c.textAlign='left';c.fillText('DANZPORTER',339,207);flower(c,551,198,13,'#273a35')
  c.fillStyle='#b9c7b8';c.font='bold 8px Arial';c.fillText(track.name,340,219)
  for(const [x,y] of [[660,250],[690,254],[720,258]]){if(!clearOfTrack(track,x+12,y+22,36))continue;rounded(c,x+5,y+6,24,45,3,'#060e15');rounded(c,x,y,24,45,3,'#53646a');for(let k=0;k<5;k++){c.fillStyle='#aebcb551';c.fillRect(x+3,y+4+k*8,18,2)}}
  for(const [x,y] of [[75,90],[910,595],[300,650],[500,65]]){if(!clearOfTrack(track,x,y,8))continue;for(let j=0;j<6;j++){c.save();c.translate(x,y);c.rotate(j*Math.PI/3);c.fillStyle=j%2?'#526c48':'#3a563e';c.beginPath();c.ellipse(0,12,5,23,.2,0,Math.PI*2);c.fill();c.restore()}c.fillStyle='#8b9871';c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill()}
  // Warm floodlights with translucent pools, no realtime blur or shaders.
  for(const [x,y] of [[190,68],[760,76],[80,585],[915,480]]){const glow=c.createRadialGradient(x,y,0,x,y,86);glow.addColorStop(0,'#fae8ae18');glow.addColorStop(1,'#fae8ae00');c.fillStyle=glow;c.fillRect(x-86,y-86,172,172);rounded(c,x-14,y-3,28,6,2,'#09171b');rounded(c,x-11,y-4,22,3,1,'#ffe1a5')}
  const pit=pitPoint(track,.5);rounded(c,pit.x-62,pit.y-35,124,15,3,'#16292d');c.fillStyle='#efc76c';c.font='900 13px Arial';c.textAlign='center';c.fillText('BOXES / CREW',pit.x,pit.y-23)
  for(const side of [-1,1]){c.fillStyle='#ddb865';c.fillRect(pit.x+side*32-4,pit.y-17,8,10);c.fillStyle='#e9dfc3';c.beginPath();c.arc(pit.x+side*32,pit.y-19,4,0,Math.PI*2);c.fill()}
  c.save();c.translate(942,390);c.rotate(-Math.PI/2);c.fillStyle='#d8e0cd';c.font='900 12px Arial';c.fillText(track.name,0,0);c.restore()
}
function kartArt(c: CanvasRenderingContext2D, build:KartBuild) {
  const color=build.color,driver=driverLook(build.driver)
  c.translate(48,48)
  c.fillStyle='#0006';c.beginPath();c.ellipse(4,6,24,17,0,0,Math.PI*2);c.fill()
  for(const x of [-12,14])for(const y of [-15,15]){rounded(c,x-5,y-5,11,build.wheels==='endurance'?11:9,3,'#070e13');rounded(c,x-4,y-5,9,3,1,build.wheels==='slick'?'#e3d8b0':build.wheels==='slide'?color:'#47575b');if(build.wheels==='grip'||build.wheels==='endurance'){c.fillStyle='#84978b';for(let n=0;n<3;n++)c.fillRect(x-4+n*3,y-3,1,6)}}
  const body=c.createLinearGradient(-23,-12,23,12);body.addColorStop(0,'#1b292b');body.addColorStop(.35,color);body.addColorStop(.68,color);body.addColorStop(1,'#37474a')
  rounded(c,-24,-10,48,20,7,'#0b161a');rounded(c,-21,-12,build.chassis==='sprint'?46:41,build.chassis==='hauler'?25:22,7,body);rounded(c,12,-14,build.chassis==='sprint'?14:10,28,4,color)
  c.strokeStyle='#fff8';c.lineWidth=1;c.beginPath();c.moveTo(-15,-10);c.lineTo(13,-10);c.stroke()
  rounded(c,-20,-17,6,34,2,'#ced8c4');rounded(c,-19,-15,3,30,1,color);rounded(c,-12,-9,17,18,5,driver.color)
  c.fillStyle=driver.helmet;c.beginPath();c.arc(-2,-2,5,0,Math.PI*2);c.fill()
  c.strokeStyle='#d5ae8b';c.lineWidth=3;c.beginPath();c.moveTo(-3,-10);c.lineTo(7,-10);c.moveTo(-3,8);c.lineTo(7,8);c.stroke()
  rounded(c,15,-7,7,14,3,'#e7eace');c.fillStyle='#19292c';c.font='bold 8px Arial';c.textAlign='center';c.fillText('D',18,3)
}

/** Artwork textures are created once. RAF sleeps on all menus and pauses. */
export function createKartRenderer(parent:HTMLElement,read:()=>Race,advance:(delta:number)=>void,ready:()=>void,options:()=>KartPreferences) {
  let disposed=false,lastTick=performance.now();parent.dataset.projection='track'
  const media=window.matchMedia('(prefers-reduced-motion: reduce)'),reduced={get matches(){return media.matches||options().calm}}
  class KartScene extends Phaser.Scene {
    private cars: Phaser.GameObjects.Image[]=[]
    private heads: Phaser.GameObjects.Image[]=[]
    private labels: Phaser.GameObjects.Text[]=[]
    private effects!: Phaser.GameObjects.Graphics
    private previous: Race|null=null
    private impacts:number[]=[]
    private bursts:number[]=[]
    create(){
      const state=read(),map=this.textures.createCanvas('kart-track',W,H)!
      mapArt(map.getContext(),courseOf(state),resolveVenue(state.track,options().venue));map.refresh();this.add.image(0,0,'kart-track').setOrigin(0)
      this.effects=this.add.graphics()
      state.cars.forEach((car,id)=>{
        const texture=this.textures.createCanvas(`kart-${id}`,96,96)!;kartArt(texture.getContext(),car.build);texture.refresh()
        const headTexture=this.textures.createCanvas(`kart-head-${id}`,160,160)!
        const paintHead=()=>{drawHeadArt(headTexture.getContext(),car.build.driver,car.build.color);headTexture.refresh()}
        paintHead();watchPortrait(car.build.driver,paintHead)
        this.cars.push(this.add.image(car.x,car.y,`kart-${id}`))
        this.heads.push(this.add.image(car.x,car.y,`kart-head-${id}`).setDepth(3))
        this.labels.push(this.add.text(car.x,car.y-52,racerName(state.mode,id),{fontFamily:'Arial',fontStyle:'bold',fontSize:14,color:car.build.color,backgroundColor:'#09151cbb',padding:{x:4,y:2}}).setOrigin(.5,1).setDepth(4));this.impacts[id]=0;this.bursts[id]=-10000
      })
      if(!disposed)ready()
    }
    update(){
      if(disposed||!this.effects)return
      const now=performance.now();advance(Math.min(250,Math.max(0,now-lastTick)));lastTick=now
      const s=read();if(s===this.previous)return;this.previous=s;const g=this.effects;g.clear()
      // Live hazards, drawn under the karts from the same state the physics reads.
      const course=courseOf(s),quad=(x:number,y:number,angle:number,length:number,width:number)=>{const c=Math.cos(angle),n=Math.sin(angle);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new Phaser.Math.Vector2(x+c*a*length/2-n*b*width/2,y+n*a*length/2+c*b*width/2))}
      for(const h of course.hazards){
        const st=hazardState(course,h,s.elapsed)
        if(h.kind==='forklift'){{const road=trackPoint(course,h.at);g.fillStyle(0x111111,.6).fillPoints(quad(road.x,road.y,st.angle,30,ROAD_WIDTH),true)}g.fillStyle(0xf2b632,1).fillPoints(quad(st.x,st.y,st.angle+Math.PI/2,26,20),true);g.fillStyle(0x1b2226,1).fillPoints(quad(st.x,st.y,st.angle+Math.PI/2,10,14),true)}
        else if(h.kind==='drone'){g.fillStyle(0x000000,.3).fillCircle(st.x+4,st.y+6,11);g.fillStyle(0x1b2226,1).fillCircle(st.x,st.y,7);for(const [dx,dy] of [[-8,-8],[8,-8],[8,8],[-8,8]])g.fillStyle(0xcfe7ea,.7).fillCircle(st.x+dx,st.y+dy,5)}
        else if(h.kind==='arm'){g.lineStyle(5,0xd3dbd6,1).lineBetween(st.ax,st.ay,st.bx,st.by);g.fillStyle(0x1b2226,1).fillCircle(st.ax,st.ay,13).fillPoints(quad(st.bx,st.by,Math.atan2(st.by-st.ay,st.bx-st.ax),16,10),true)}
        else if(st.active)g.fillStyle(h.kind==='co2'?0xf4fbff:0x7fd6ff,h.kind==='co2'?.55:.4).fillPoints(quad(st.x,st.y,st.angle,st.span,ROAD_WIDTH+12),true)
        else for(const side of [-1,1])g.fillStyle(h.kind==='co2'?0x1b2226:0xd3dbd6,1).fillCircle(st.x-Math.sin(st.angle)*side*(ROAD_WIDTH/2+8),st.y+Math.cos(st.angle)*side*(ROAD_WIDTH/2+8),5)
      }
      // OBJETOS: boxes, CHARCOS and shields.
      if(s.discs)course.discs.forEach((d,i)=>{if((s.discs?.[i]??0)>s.elapsed)return;const q=boxPoint(course,d);g.fillStyle(0x0b0716,1).fillCircle(q.x,q.y,8);g.lineStyle(2,0xfff8e6,1).strokeCircle(q.x,q.y,8);g.fillStyle(0xff2fb0,1).fillCircle(q.x,q.y,3)})
      if(s.items){course.boxes.forEach((b,i)=>{if((s.boxes?.[i]??0)>s.elapsed)return;const p=boxPoint(course,b);g.fillStyle(0xffd23f,1).fillPoints(quad(p.x,p.y,s.elapsed*.003+i,16,16),true);g.lineStyle(2,0x16282b,1).strokePoints(quad(p.x,p.y,s.elapsed*.003+i,16,16),true)});for(const d of s.drops??[])g.fillStyle(0x11161a,.85).fillCircle(d.x,d.y,17);for(const car of s.cars)if((car.shield??0)>0)g.lineStyle(3,0x82dadd,.8).strokeCircle(car.x,car.y,26);for(const car of s.cars){const age=car.waved===undefined?1:(s.elapsed-car.waved)/650;if(age>=0&&age<1)g.lineStyle(4,0xba9efa,1-age).strokeCircle(car.x,car.y,22+age*30)}}
      const ghost=s.ghost&&s.mode==='time'?ghostAt(s.ghost,s.elapsed):null
      if(ghost&&!ghost.done){const color=Phaser.Display.Color.HexStringToColor(s.ghost!.color).color;g.fillStyle(color,.3).fillPoints(quad(ghost.x,ghost.y,ghost.angle,44,26),true);g.lineStyle(2,color,.6).strokePoints(quad(ghost.x,ghost.y,ghost.angle,44,26),true)}
      s.cars.forEach((car,id)=>{
        const sprite=this.cars[id];sprite.setPosition(car.x,car.y).setRotation(car.angle).setAlpha(car.finishedAt===null?1:.6).setTint(Phaser.Display.Color.GetColor(255,Math.round(155+100*car.health),Math.round(140+115*car.health)))
        const pose=cabezonPose({time:now/1000,steer:car.steering,speed:car.speed,boosting:car.boosting,impactAge:(now-this.bursts[id])/1000,bump:car.drifting?.4:0,reduced:reduced.matches||s.phase!=='playing'})
        const head=this.heads[id]
        head.setPosition(car.x-Math.cos(car.angle)*4+Math.sin(car.angle)*pose.lean*18,car.y-Math.sin(car.angle)*4-Math.cos(car.angle)*pose.lean*18+pose.offsetY*8).setRotation(car.angle+pose.lean).setScale(.8*pose.squashX,.8*pose.squashY).setAlpha(sprite.alpha)
        this.labels[id].setPosition(car.x,car.y-58)
        const label=car.service>0?'REPARANDO':car.tow>0?'GRÚA':racerName(s.mode,id);if(this.labels[id].text!==label)this.labels[id].setText(label)
        if(car.impacts!==this.impacts[id]){this.impacts[id]=car.impacts;this.bursts[id]=now}
        if(reduced.matches||s.phase!=='playing')return
        if(car.health<.65){const x=car.x+Math.cos(car.angle)*13,y=car.y+Math.sin(car.angle)*13;g.lineStyle(2,0x38231c,.9).lineBetween(x-6,y-8,x+5,y+8).lineBetween(x-5,y+8,x+7,y-5)}
        if(car.health<.35||car.tow>0)for(let n=0;n<4;n++){const rise=(n*7+now*.015)%30;g.fillStyle(0x7c8787,.4-n*.06).fillCircle(car.x-Math.cos(car.angle)*16+Math.sin(n)*5,car.y-Math.sin(car.angle)*16-rise,4+n*1.1)}
        const burst=(now-this.bursts[id])/1000;if(burst<.65)for(let n=0;n<3;n++)g.fillStyle(0xe3c799,.7-burst).fillRect(car.x+Math.cos(n*2)*burst*50,car.y+Math.sin(n*2)*burst*45,4,3)
        if(car.drifting){const color=car.charge>.65?0xffbd64:0x95e6ec;for(const side of [-1,1]){const x=car.x-Math.cos(car.angle)*20+Math.sin(car.angle)*side*14,y=car.y-Math.sin(car.angle)*20-Math.cos(car.angle)*side*14;g.fillStyle(color,.7).fillCircle(x,y,3+car.charge*3);g.lineStyle(2,color,.6).lineBetween(x,y,x-Math.cos(car.angle)*13,y-Math.sin(car.angle)*13)}}
        if(car.boosting>0){
          // Lightweight speed trails in the compatible 2D renderer. No gameplay changes.
          const forwardX=Math.cos(car.angle),forwardY=Math.sin(car.angle)
          const sideX=-forwardY,sideY=forwardX
          const trail=car.build.trail??'fuego',tint=trail==='neon'?Phaser.Display.Color.HexStringToColor(car.build.color).color:trail==='humo'?0xe8eef0:trail==='chispas'?0xffc04d:0xc9ff7b
          g.fillStyle(tint,.3).fillEllipse(car.x-forwardX*30,car.y-forwardY*30,45,25)
          g.lineStyle(5,0xf8f4b9,.8).lineBetween(car.x-forwardX*21,car.y-forwardY*21,car.x-forwardX*44,car.y-forwardY*44)
          for(const side of [-1,1]){
            const x=car.x-forwardX*25+sideX*side*14,y=car.y-forwardY*25+sideY*side*14
            g.lineStyle(2,tint,.48).lineBetween(x,y,x-forwardX*24,y-forwardY*24)
          }
        }
      })
    }
  }
  const game=new Phaser.Game({type:Phaser.AUTO,parent,width:W,height:H,backgroundColor:'#142a2e',banner:false,audio:{noAudio:true},input:{keyboard:false,mouse:false,touch:false},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},fps:{target:60},render:{antialias:true,roundPixels:false},scene:KartScene})
  const wake=(reset=false)=>{if(disposed||!game.isBooted)return;if(reset||!game.loop.running)lastTick=performance.now();if(!game.loop.running)game.loop.wake()}
  const idle=()=>{if(!['playing','countdown'].includes(read().phase))game.loop.sleep()}
  game.events.on(Phaser.Core.Events.POST_RENDER,idle)
  const observer=new ResizeObserver(()=>{if(!disposed&&game.isBooted){game.scale.refresh();wake()}});observer.observe(parent)
  return {wake,destroy(){disposed=true;observer.disconnect();game.events.off(Phaser.Core.Events.POST_RENDER,idle);game.destroy(true);if(game.isBooted&&!game.loop.running)game.loop.wake()}}
}
