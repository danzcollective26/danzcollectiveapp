import { lapsOf, driftTier, raceOrder, type Race } from './engine.ts'
import { KartMusic, LOUNGE } from './music.ts'
import { micHornId, type HornRef } from './garage.ts'

/** Recorded horns: raw bytes from this device's vault, decoded once per audio context. */
const micBytes=new Map<string,ArrayBuffer>(),decoded=new WeakMap<BaseAudioContext,Map<string,Promise<{buffer:AudioBuffer;gain:number}>>>()
export function rememberHornAudio(id:string,bytes:ArrayBuffer){micBytes.set(id,bytes)}
export function forgetHornAudio(id:string){micBytes.delete(id)}
function clip(ctx:BaseAudioContext,id:string){
  let cache=decoded.get(ctx);if(!cache){cache=new Map();decoded.set(ctx,cache)}
  let found=cache.get(id);const bytes=micBytes.get(id)
  if(!found&&bytes){found=ctx.decodeAudioData(bytes.slice(0)).then(buffer=>{
    // Loudness match: every recording peaks at the same level as the synth horns.
    let peak=.01;for(let c=0;c<buffer.numberOfChannels;c++){const data=buffer.getChannelData(c);for(let i=0;i<data.length;i+=4)peak=Math.max(peak,Math.abs(data[i]))}
    return {buffer,gain:Math.min(8,.9/peak)}});cache.set(id,found);found.catch(()=>cache.delete(id))}
  return found
}
/** Decodes recorded horns ahead of the race so the first PIII is instant. */
export function warmHorn(ctx:BaseAudioContext,ref:string|undefined){const id=ref&&micHornId(ref);if(id)void clip(ctx,id)?.catch(()=>{})}
/** Garage horns: synthesised presets (no samples) or a clip you recorded. */
export function playHorn(ctx:BaseAudioContext,destination:AudioNode,id:HornRef='clasica',volume=.22){
  const mic=micHornId(id)
  if(mic){void clip(ctx,mic)?.then(({buffer,gain})=>{const source=ctx.createBufferSource(),level=ctx.createGain();source.buffer=buffer;level.gain.value=gain*volume*1.4;source.connect(level);level.connect(destination);source.start();source.onended=()=>{source.disconnect();level.disconnect()}}).catch(()=>{});return}
  const now=ctx.currentTime
  const note=(type:OscillatorType,from:number,to:number,start:number,length:number,level=volume)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),at=now+start;o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.linearRampToValueAtTime(to,at+length)
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+.015);g.gain.setValueAtTime(level,at+length*.8);g.gain.exponentialRampToValueAtTime(.001,at+length)
    o.connect(g);g.connect(destination);o.start(at);o.stop(at+length+.02);o.onended=()=>{g.disconnect();o.disconnect()}
  }
  if(id==='clasica'){note('square',440,440,0,.18,volume*.6);note('square',554,554,0,.18,volume*.6);note('square',440,440,.22,.24,volume*.6);note('square',554,554,.22,.24,volume*.6)}
  else if(id==='aire'){for(const [start,length] of [[0,.12],[.15,.12],[.3,.12],[.45,.5]])for(const f of [466,587,698])note('sawtooth',f,f*.985,start,length,volume*.32)}
  else if(id==='sirena'){note('triangle',520,980,0,.35);note('triangle',980,520,.35,.35)}
  else if(id==='pato')for(const start of [0,.2]){note('sawtooth',430,280,start,.13,volume*.55);note('square',860,520,start,.13,volume*.18)}
  else if(id==='payaso')for(const [start,f] of [[0,349],[.26,330]] as const){note('square',f,f*.96,start,.2,volume*.5);note('triangle',f*2,f*1.9,start,.2,volume*.3)}
  else if(id==='cucaracha')for(const [f,start,length] of [[392,0,.09],[392,.11,.09],[392,.22,.09],[523,.33,.22],[659,.6,.38]] as const){note('square',f,f,start,length,volume*.45);note('square',f*1.26,f*1.26,start,length,volume*.22)}
  else if(id==='laser'){note('sine',1900,180,0,.17,volume*.9);note('sine',1900,180,.21,.17,volume*.9)}
  else if(id==='tren')for(const f of [311,370,466,622])note('sawtooth',f,f*.99,0,.95,volume*.22)
  else if(id==='wub')for(let n=0;n<6;n++){note('sawtooth',110-n*10,96-n*10,n*.12,.1,volume*.9);note('sine',55-n*4,48-n*4,n*.12,.11,volume*1.2)}
  else if(id==='bombo')for(let n=0;n<4;n++)note('sine',150,42,n*60/127,.22,volume*1.6)
}
let preview:AudioContext|null=null
/** Garage preview: a short-lived context of its own, created on the tap that asks for it. */
export function previewHorn(id:HornRef){
  try{preview??=new (window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext)();if(preview.state==='suspended')void preview.resume();playHorn(preview,preview.destination,id)}catch{/* No audio on this device. */}
}

/** Original synthesis: engine, tire noise, start lights, boost and lap cues. */
export class KartAudio {
  private context:AudioContext|null=null
  private engine:OscillatorNode|null=null
  private harmonic:OscillatorNode|null=null
  private motor:GainNode|null=null
  private tires:GainNode|null=null
  private master:GainNode|null=null
  private source:AudioBufferSourceNode|null=null
  private lap=0
  private count=0
  private boosted=false
  private impacts=0
  private inService=false
  private item=false
  private discs=0
  private shield=false
  private spun:number|undefined
  private waved:number|undefined
  private tier=0
  private phase='ready'
  private timer:ReturnType<typeof setTimeout>|null=null
  private music:KartMusic|null=null
  /** v14: effects (motor, tyres, beeps, hits) have their own bus, so AJUSTES can set them apart from the music. */
  private sfx:GainNode|null=null
  private engineFilter:BiquadFilterNode|null=null
  private rival:OscillatorNode|null=null
  private rivalGain:GainNode|null=null
  private noise:AudioBuffer|null=null
  private launch:string|undefined
  private levels={music:1,sfx:1,horn:1}
  /** Levels 0..1 from AJUSTES: MÚSICA, EFECTOS and CLAXON. */
  setLevels(levels:{music:number;sfx:number;horn:number}){this.levels=levels;const ctx=this.context;if(ctx&&this.sfx)this.sfx.gain.setTargetAtTime(levels.sfx,ctx.currentTime,.05);this.music?.setVolume(.3*levels.music)}
  /** MÚSICA in the settings: each circuit's own loop, under the engine. */
  musicOn=true
  start(){
    if(this.timer){clearTimeout(this.timer);this.timer=null}
    if(!this.context){
      const Audio=window.AudioContext??(window as Window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext
      if(!Audio)return
      // Master → limiter: the game used to sit ~15 dB under other apps. The limiter lets it be loud without clipping.
      const ctx=this.context=new Audio(),master=this.master=ctx.createGain(),limiter=ctx.createDynamicsCompressor();master.gain.value=.72
      limiter.threshold.value=-14;limiter.knee.value=6;limiter.ratio.value=12;limiter.attack.value=.003;limiter.release.value=.25;master.connect(limiter);limiter.connect(ctx.destination)
      const sfx=this.sfx=ctx.createGain();sfx.gain.value=this.levels.sfx;sfx.connect(master)
      const motor=this.motor=ctx.createGain(),filter=ctx.createBiquadFilter();motor.gain.value=0;filter.type='lowpass';filter.frequency.value=800;filter.Q.value=.8;motor.connect(filter);filter.connect(sfx);this.engineFilter=filter
      this.engine=ctx.createOscillator();this.engine.type='sawtooth';this.engine.frequency.value=50;this.engine.connect(motor);this.engine.start()
      const h=this.harmonic=ctx.createOscillator();h.type='triangle';h.frequency.value=76;h.detune.value=7;h.connect(motor);h.start()
      const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=buffer.getChannelData(0)
      let seed=42;for(let i=0;i<data.length;i++){seed=(seed*1664525+1013904223)>>>0;data[i]=(seed/4294967296*2-1)*.65};this.noise=buffer
      const source=this.source=ctx.createBufferSource();source.buffer=buffer;source.loop=true
      const band=ctx.createBiquadFilter();band.type='bandpass';band.frequency.value=1700;band.Q.value=.8
      this.tires=ctx.createGain();this.tires.gain.value=0;source.connect(band);band.connect(this.tires);this.tires.connect(sfx);source.start()
      // Traffic: the nearest rival's motor, louder as it closes in and bending in pitch as it passes (a cheap Doppler).
      const rg=this.rivalGain=ctx.createGain(),rf=ctx.createBiquadFilter();rg.gain.value=0;rf.type='lowpass';rf.frequency.value=1100;const ro=this.rival=ctx.createOscillator();ro.type='sawtooth';ro.frequency.value=60;ro.connect(rf);rf.connect(rg);rg.connect(sfx);ro.start()
      this.music=new KartMusic(ctx,master,.3*this.levels.music)
    }
    if(this.context.state==='suspended')void this.context.resume().catch(()=>{})
  }
  private tone(frequency:number,duration=.12,delay=0){
    // Scheduled even while Android is still resuming the context, so the first countdown beep is not lost.
    const ctx=this.context;if(!ctx||ctx.state==='closed'||!this.master)return
    const oscillator=ctx.createOscillator(),gain=ctx.createGain(),at=ctx.currentTime+delay
    oscillator.type='triangle';oscillator.frequency.setValueAtTime(frequency,at);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.2,at+.012);gain.gain.exponentialRampToValueAtTime(.001,at+duration)
    oscillator.connect(gain);gain.connect(this.sfx??this.master);oscillator.start(at);oscillator.stop(at+duration+.02);oscillator.onended=()=>{gain.disconnect();oscillator.disconnect()}
  }
  /** A hit you hear on a phone speaker: filtered noise with a 1-3 kHz click on top, and a low body under it. */
  private thud(body=110,duration=.18,level=.5,delay=0){
    const ctx=this.context,out=this.sfx;if(!ctx||ctx.state==='closed'||!out||!this.noise)return
    const at=ctx.currentTime+delay,src=ctx.createBufferSource(),band=ctx.createBiquadFilter(),g=ctx.createGain()
    src.buffer=this.noise;band.type='bandpass';band.frequency.setValueAtTime(2600,at);band.frequency.exponentialRampToValueAtTime(700,at+duration);band.Q.value=1.1
    g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(.001,at+duration);src.connect(band);band.connect(g);g.connect(out);src.start(at,Math.random()*.5);src.stop(at+duration+.02)
    src.onended=()=>{src.disconnect();band.disconnect();g.disconnect()}
    const o=ctx.createOscillator(),og=ctx.createGain();o.type='square';o.frequency.setValueAtTime(body*2,at);o.frequency.exponentialRampToValueAtTime(body,at+duration*.6)
    og.gain.setValueAtTime(level*.35,at);og.gain.exponentialRampToValueAtTime(.001,at+duration*.7);o.connect(og);og.connect(out);o.start(at);o.stop(at+duration);o.onended=()=>{o.disconnect();og.disconnect()}
  }
  tick(s:Race,enabled:boolean){
    const ctx=this.context;if(!ctx||ctx.state!=='running')return
    const car=s.cars[0],now=ctx.currentTime,playing=s.phase==='playing'&&enabled&&car.health>0&&car.service===0&&car.tow===0
    this.engine?.frequency.setTargetAtTime(48+car.speed*.62,now,.08);this.harmonic?.frequency.setTargetAtTime(72+car.speed*.93,now,.1)
    this.motor?.gain.setTargetAtTime(playing ? .06+car.speed*.00018 : 0,now,.06);this.engineFilter?.frequency.setTargetAtTime(playing?800+Math.min(1700,car.speed*6)+(car.boosting>0?600:0):800,now,.08)
    {const near=s.cars.slice(1).filter(o=>o.finishedAt===null).map(o=>({o,d:Math.hypot(o.x-car.x,o.y-car.y)})).sort((a,b)=>a.d-b.d)[0],closing=near?Math.cos(Math.atan2(near.o.y-car.y,near.o.x-car.x)-car.angle):0
      this.rivalGain?.gain.setTargetAtTime(playing&&near&&near.d<240?.045*(1-near.d/240):0,now,.08);if(near)this.rival?.frequency.setTargetAtTime((46+near.o.speed*.6)*(1+(closing<0?.06:-.04)*Math.min(1,(near.o.speed-car.speed+40)/80)),now,.1)}
this.tires?.gain.setTargetAtTime(playing&&car.drifting ? .08 : 0,now,.035)
    const music=this.music,wantMusic=enabled&&this.musicOn&&s.phase==='playing'
    if(music){if(wantMusic){music.play(s.track);music.setFinal(car.laps>=lapsOf(s)-1)}else if(music.playing&&s.phase!=='finished')music.stop()}
    const count=Math.ceil(s.countdown/1000)
    if(enabled&&s.phase==='countdown'&&count!==this.count)this.tone(270,.09)
    if(enabled&&this.phase==='countdown'&&s.phase==='playing')this.tone(810,.32)
    if(enabled&&car.boosting>0&&!this.boosted){this.tone(440,.12);this.tone(880,.2,.08)}
    if(enabled&&car.impacts>this.impacts){this.thud(110,.2,.55);this.tone(72,.14,.025)}
    // Start: a cheer of notes for a perfect launch, a sputter for an early one.
    if(enabled&&car.launch!==this.launch&&car.launch==='perfect'){this.tone(784,.08);this.tone(1175,.08,.06);this.tone(1568,.16,.12)}
    if(enabled&&car.launch!==this.launch&&car.launch==='early')for(let i=0;i<3;i++)this.thud(70,.09,.3,i*.11)
    this.launch=car.launch
    if(enabled&&car.service>0&&!this.inService){this.tone(330,.1);this.tone(220,.14,.09)}
    if(enabled&&car.service===0&&this.inService){this.tone(660,.12);this.tone(880,.16,.12)}
    if(enabled&&car.laps>this.lap&&s.phase!=='finished'){this.tone(660,.15);this.tone(990,.18,.13)}
    if(enabled&&s.phase==='finished'&&this.phase!=='finished'){
      // The fanfare is for a win; anything else gets a short, kind sign-off.
      if(car.finishedAt!==null&&raceOrder(s)[0]?.id===0)for(const [i,note] of [523,659,784,1047].entries())this.tone(note,.24,i*.12)
      else{this.tone(523,.16);this.tone(392,.24,.14)}
      // v15: after the sign-off the engine falls quiet and PODIO plays over the results (or silence, without MÚSICA).
      this.timer=setTimeout(()=>{this.timer=null;if(this.musicOn&&enabled)this.lounge('podium');else this.pause()},900)
    }
    // DERRAPE: a rising ping each time the charge reaches a new turbo level (blue, orange, purple).
    const tier=car.drifting?driftTier(car.charge):0;if(enabled&&tier>this.tier&&s.phase==='playing')this.tone(600+tier*200,.08);this.tier=tier
    // VINILOS: each record is a note higher than the last; a spill falls back down.
    const discs=car.discs??0;if(enabled&&discs>this.discs)this.tone(523*2**([0,2,4,7,9,12,14,16,19,21,24][discs]/12),.09);else if(enabled&&discs<this.discs&&s.phase==='playing'&&s.elapsed>100){this.tone(392,.08);this.tone(294,.12,.06)}
    this.discs=discs
    // OBJETOS: a bright arpeggio for a box, a shimmer for the shield, a falling whoop for a CHARCO.
    if(enabled&&car.item&&!this.item){this.tone(523,.07);this.tone(784,.07,.06);this.tone(1047,.12,.12)}
    if(enabled&&(car.shield??0)>0&&!this.shield){this.tone(1320,.18);this.tone(1760,.22,.05)}
    if(enabled&&car.spun!==undefined&&car.spun!==this.spun){this.tone(620,.1);this.tone(420,.12,.08);this.tone(260,.2,.16)}
    // ONDA: a deep bass drop when one hits you.
    if(enabled&&car.waved!==undefined&&car.waved!==this.waved){this.thud(90,.32,.6);this.tone(220,.18);this.tone(110,.3,.06)}
    this.item=Boolean(car.item);this.shield=(car.shield??0)>0;this.spun=car.spun;this.waved=car.waved
    this.phase=s.phase;this.count=count;this.lap=car.laps;this.boosted=car.boosting>0;this.impacts=car.impacts;this.inService=car.service>0
  }
  /** v15: music off the track (menus and results). Engine, tyres and traffic go silent; the context wakes up if needed. */
  lounge(kind:'menu'|'podium'){
    this.start();const ctx=this.context;if(!ctx||!this.music)return
    for(const g of [this.motor,this.tires,this.rivalGain]){g?.gain.cancelScheduledValues(ctx.currentTime);g?.gain.setValueAtTime(0,ctx.currentTime)}
    this.music.setFinal(false);this.music.playSong(LOUNGE[kind])
  }
  get loungePlaying(){return this.music?.title===LOUNGE.menu.name||this.music?.title===LOUNGE.podium.name}
  /** Prepares the recorded horns of this race's karts. */
  warm(refs:(string|undefined)[]){const ctx=this.context;if(ctx)for(const ref of refs)warmHorn(ctx,ref)}
  horn(id:HornRef='clasica'){const ctx=this.context;if(ctx?.state==='running'&&this.master)playHorn(ctx,this.master,id,.22*this.levels.horn)}
  pause(){
    const ctx=this.context;if(!ctx)return
    this.music?.stop(true)
    this.motor?.gain.cancelScheduledValues(ctx.currentTime);this.motor?.gain.setValueAtTime(0,ctx.currentTime);this.tires?.gain.cancelScheduledValues(ctx.currentTime);this.tires?.gain.setValueAtTime(0,ctx.currentTime);this.rivalGain?.gain.cancelScheduledValues(ctx.currentTime);this.rivalGain?.gain.setValueAtTime(0,ctx.currentTime)
    if(ctx.state==='running')void ctx.suspend().catch(()=>{})
  }
  destroy(){if(this.timer)clearTimeout(this.timer);this.music?.stop(true);this.music=null;this.engine?.stop();this.harmonic?.stop();this.rival?.stop();this.source?.stop();if(this.context)void this.context.close().catch(()=>{});this.context=null}
}
