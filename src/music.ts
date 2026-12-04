import { Sound } from './sound'
const arrangements:Record<string,{bpm:number;root:number;type:OscillatorType;notes:number[];bass:number[];snare:number[];gain:number}>={
 menu:{bpm:100,root:54,type:'sine',notes:[4,-1,7,9,-1,7,4,-1,2,4,-1,0,2,-1,4,-1],bass:[0,5,2,7],snare:[4,12],gain:.16},
 hot:{bpm:158,root:50,type:'sawtooth',notes:[-1,7,-1,12,-1,10,7,-1,-1,5,-1,9,10,7,5,-1],bass:[0,0,5,7],snare:[4,12],gain:.085},
 launch:{bpm:132,root:52,type:'triangle',notes:[12,10,7,4,7,-1,9,12,14,-1,12,9,7,4,2,-1],bass:[0,5,7,0],snare:[4,12],gain:.22},
 yard:{bpm:166,root:55,type:'square',notes:[0,4,7,-1,10,7,-1,4,5,9,12,-1,11,9,7,2],bass:[0,5,2,7],snare:[4,10,12],gain:.075},
 cage:{bpm:174,root:45,type:'sawtooth',notes:[0,0,-1,3,0,5,0,-1,7,7,5,3,0,-1,3,5],bass:[0,3,5,7],snare:[4,12,15],gain:.105},
 curfew:{bpm:184,root:47,type:'square',notes:[12,-1,13,-1,12,7,5,-1,13,-1,12,7,6,5,3,0],bass:[0,1,0,7],snare:[4,8,12],gain:.085}
}
export class Music{
 next=0;step=0;track=''
 constructor(private s:Sound){}
 play(track:string){const s=this.s,a=s.ctx;if(!a||a.state!=='running')return
  const arr=arrangements[track]??arrangements.menu,unit=60/arr.bpm/4
  if(this.track!==track||this.next<a.currentTime-.15){this.track=track;this.step=0;this.next=a.currentTime+.035}
  while(this.next<a.currentTime+.11){const n=this.step++,i=n%16,bar=Math.floor(n/16)%4,delay=Math.max(0,this.next-a.currentTime),base=arr.root+arr.bass[bar],hz=(m:number)=>440*2**((m-69)/12)
   if(i%4===0){s.tone(108,42,.12,.38,'sine',delay,s.music);s.tone(hz(base-12),hz(base-12),unit*2.5,.26,'triangle',delay,s.music)}
   if(arr.snare.includes(i))s.hiss(.106,.24,5900,delay,s.music)
   if(i%2===0)s.hiss(i===14?.085:.033,.082,8900,delay,s.music)
   const note=arr.notes[i];if(note>=0){const f=hz(base+note+12);s.tone(f,f*.997,unit*(track==='launch'?2.7:1.42),arr.gain,arr.type,delay,s.music)
    if((track==='hot'||track==='yard')&&i%4===1)s.tone(f*1.26,f*1.26,unit,.055,'sawtooth',delay,s.music)}
   if(track==='curfew'&&i===0)s.tone(375,bar%2?680:460,unit*7,.055,'sine',delay,s.music)
   this.next+=unit
  }
 }
}
