import { clamp, type GameEvent } from './sim/types'
export class Sound {
  ctx?:AudioContext; master?:GainNode; music?:GainNode; fx?:GainNode; noise?:AudioBuffer
  volume=.7; musicLevel=.46; effectsLevel=.85; track='menu'; beat=0; next=0; lastVoice=-10; speech=false
  open(){
    if(!this.ctx){
      const a=this.ctx=new AudioContext();this.master=a.createGain();this.fx=a.createGain();this.music=a.createGain()
      const comp=a.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5
      this.fx.connect(this.master);this.music.connect(this.master);this.master.connect(comp);comp.connect(a.destination)
      this.noise=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=this.noise.getChannelData(0);let s=17
      for(let i=0;i<d.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;d[i]=s/2147483648-1}
      this.mix()
    }
    if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{})
  }
  mix(){if(this.master&&this.fx&&this.music){this.master.gain.value=this.volume;this.fx.gain.value=this.effectsLevel;this.music.gain.value=this.musicLevel}}
  tone(f:number,end:number,len:number,gain:number,type:OscillatorType='sine',delay=0,bus=this.fx){
    const a=this.ctx;if(!a||!bus)return
    const t=a.currentTime+delay,o=a.createOscillator(),g=a.createGain()
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(12,end),t+len)
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len)
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+len+.012)
  }
  hiss(len:number,gain:number,hz:number,delay=0,bus=this.fx){
    const a=this.ctx;if(!a||!this.noise||!bus)return
    const t=a.currentTime+delay,s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain()
    s.buffer=this.noise;f.type='lowpass';f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(80,t+len)
    g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
    s.connect(f);f.connect(g);g.connect(bus);s.start(t);s.stop(t+len)
  }
  ping(speed:number,gear:number){
    const f=400+clamp(speed,0,400)*2.4
    if(gear===6){this.tone(625,1175,.09,.34,'triangle');this.tone(1040,310,.19,.28,'sawtooth',.055);return}
    if(gear===7){this.tone(1840,1210,.16,.32,'triangle');this.hiss(.046,.26,5900);this.tone(870,650,.11,.18,'square',.038);return}
    if(gear===5){this.tone(360,1130,.12,.32,'sine');this.tone(1130,630,.1,.22,'sine',.1);return}
    const metal=gear===2?.57:gear===3?1.4:1,short=gear===1||gear===4
    this.tone(102,46,.115,.7,'sine');this.hiss(short?.12:.04,.4,short?1750:5800)
    const a=this.ctx;if(!a||!this.fx)return
    const t=a.currentTime,o=a.createOscillator(),mod=a.createOscillator(),index=a.createGain(),g=a.createGain()
    o.frequency.value=f*metal;mod.frequency.value=f*metal*1.414;index.gain.setValueAtTime(f*.72,t);index.gain.exponentialRampToValueAtTime(.1,t+.1)
    mod.connect(index);index.connect(o.frequency);o.connect(g);g.connect(this.fx);g.gain.setValueAtTime(short?.15:.38,t);g.gain.exponentialRampToValueAtTime(.0001,t+(short?.11:.48))
    o.start();mod.start();o.stop(t+.5);mod.stop(t+.5);this.tone(f*2.67*metal,f*2.61*metal,short?.08:.28,.18)
  }
  event(e:GameEvent,gear=0){
    if(e.type==='bunt'){this.tone(280,105,.095,.32,'triangle');this.hiss(.027,.17,1200)}
    if(e.type==='swat'){this.tone(gear===6?580:335,gear===6?810:165,.069,.13,'sine');if(e.detail==='Big Swing')this.tone(690,920,.10,.12,'triangle',.035)}
    if(['hit','crit','launch','target'].includes(e.type)){this.ping(e.value,gear);if(e.type==='crit')this.tone(1200,2400,.1,.14,'triangle',.035)}
    if(e.type==='tick'){this.tone(e.value<1?1650:1120,800,.022,.24,'square');if(e.value<1)this.hiss(.08,.08,4500)}
    if(e.type==='blast'||e.type==='chain'){this.hiss(.48,.95,5100);this.tone(145,27,.62,.95);this.tone(76,28,.6,.55,'triangle',.1);this.hiss(.25,.32,1800,.13)}
    if(e.type==='bounce')this.tone(160,510,.22,.3,'triangle')
    if(e.type==='glass'){this.hiss(.36,.56,8700);this.tone(2700,1500,.15,.14)}
    if(e.type==='whiff'||e.type==='dash')this.hiss(.085,.12,3500)
    if(e.type==='dizzy'){this.tone(790,650,.18,.25,'triangle');this.tone(1120,960,.19,.19,'sine',.09)}
    if(e.type==='boost'){const base=[384,580,306][e.value]??420;this.tone(base,base*1.25,.10,.19,'triangle');this.tone(base*1.5,base*2,.14,.17,'sine',.065)}
    if(e.type==='shield'){this.tone(750,355,.21,.24,'sine');this.hiss(.08,.14,2800)}
    if(e.type==='bank')this.tone(150,88,.07,.17,'triangle')
    if(e.type==='serve')this.tone(340,680,.12,.19,'triangle')
  }
  say(s:string,barb=false){
    const a=this.ctx;if(!a||a.currentTime-this.lastVoice<2.5)return;this.lastVoice=a.currentTime
    for(let i=0;i<3;i++)this.tone((barb?239:178)*[1,1.19,.91][i],barb?165:242,.065,.065,'triangle',i*.07)
    if(this.speech&&'speechSynthesis' in window&&!speechSynthesis.speaking){const u=new SpeechSynthesisUtterance(s);u.rate=1.18;u.pitch=barb?1.04:.85;speechSynthesis.speak(u)}
  }
}
