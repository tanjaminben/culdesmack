import { clamp, command, DT, fuseRate, type Command } from './types'
import type { Ball, Player } from './SimulationWorld'
import type { Match } from './match'
export const TIERS=['New Neighbor','Weekend Dad','Little League All-Star','Block Captain','HOA Overlord']
export const REACTION=[.36,.24,.14,.08,.04], PRECISION=[.14,.09,.05,.025,.010]
export type State='INTERCEPT_PAYLOAD'|'CHARGE_AND_AIM'|'EVADE_BLAST'|'TRIGGER_SPECIAL'|'COVER_LANE'
export class Brain {
  state:State='INTERCEPT_PAYLOAD'; intent:Command=command(); seen=''; ready=0; error=0; decision=0; fired=false; focus=-1; nextDecision=0; releaseAt=Infinity; timedBunt=false
  predictedX=0;predictedZ=0
  predict(w:Match,b:Ball,t:number){
    let x=b.pos.x,z=b.pos.z,vx=b.vel.x,vz=b.vel.z
    const radius=w.arena.bounds.radius
    if(radius){const r=radius-.46
      for(let bank=0;bank<3&&t>0;bank++){const sq=vx*vx+vz*vz;if(sq<.001)break
        const dot=x*vx+z*vz,until=(-dot+Math.sqrt(Math.max(0,dot*dot+sq*(r*r-x*x-z*z))))/sq
        if(until<0||until>=t)break
        x+=vx*until;z+=vz*until;const nx=x/r,nz=z/r,normal=vx*nx+vz*nz
        vx-=1.84*normal*nx;vz-=1.84*normal*nz;x-=nx*.003;z-=nz*.003;t-=until
      }
      this.predictedX=x+vx*t;this.predictedZ=z+vz*t
    }else{const fold=(v:number,h:number)=>v>h?2*h-v:v< -h?-2*h-v:v
      this.predictedX=fold(x+vx*t,w.arena.bounds.width/2-.46);this.predictedZ=fold(z+vz*t,w.arena.bounds.length/2-.46)}
  }
  face(c:Command,x:number,z:number){const m=Math.hypot(x,z);c.x=m>.48?x/m:0;c.z=m>.48?z/m:0}
  seekPickup(w:Match,p:Player){
    let closest:typeof w.pickups[number]|undefined,best=8**2
    for(const item of w.pickups){if(item.cooldown>0||item.kind===0&&p.bigSwing>0||item.kind===1&&p.rush>0||item.kind===2&&p.mitt>0)continue
      const d=(p.x-item.x)**2+(p.z-item.z)**2;if(d<best){best=d;closest=item}}
    if(!closest)return false
    this.face(this.intent,closest.x-p.x,closest.z-p.z);return true
  }
  escape(w:Match,p:Player,b:Ball,seconds:number,px:number,pz:number){
    const c=this.intent,wid=w.arena.bounds.width/2-.8,len=w.arena.bounds.length/2-.8,dist=Math.min(13,seconds*11+1.4)
    let best=-Infinity,bx=p.x,bz=p.z
    for(let i=0;i<12;i++){const a=i*Math.PI/6;let x=clamp(p.x+Math.cos(a)*dist,-wid,wid),z=clamp(p.z+Math.sin(a)*dist,-len,len);const r=w.arena.bounds.radius,d=Math.hypot(x,z);if(r&&d>r-.75){x*=((r-.75)/d);z*=((r-.75)/d)}
     const future=Math.hypot(x-px,z-pz),now=Math.hypot(x-b.pos.x,z-b.pos.z)
     let clear=0;for(const prop of w.props)if(prop.alive&&Math.hypot(x-prop.x,z-prop.z)<1.8)clear-=3
     const score=Math.min(future,now+2)*1.7+.22*future+clear;if(score>best){best=score;bx=x;bz=z}}
    this.state='EVADE_BLAST';this.face(c,bx-p.x,bz-p.z);c.dash=p.dashCD===0&&(p.seat.tier<4?seconds<.45:seconds<=.077);c.hold=false
  }
  tick(w:Match,p:Player){
    const tier=p.seat.tier,c=this.intent
    c.swing=c.bunt=c.dash=c.special=c.jump=false
    let ball:Ball|undefined,near=Infinity,idx=0
    for(let i=0;i<w.balls.length;i++){const b=w.balls[i];if(!b.active)continue;const dist=Math.hypot(b.pos.x-p.x,b.pos.z-p.z)+(b.owner===p.id?9:0)-(b.chaser===p.id?1000:0);if(dist<near){near=dist;ball=b;idx=i}}
    if(!ball){this.seen='';this.releaseAt=Infinity;c.x=c.z=c.aimX=c.aimZ=0;c.hold=false;if(tier>=2)this.seekPickup(w,p);return}
    const b=ball,key=idx+'/'+b.hits+'/'+b.owner+'/'+Math.floor((w.elapsed-b.age)*5+.5)
    const assigned=b.chaser===p.id
    if(!assigned){this.releaseAt=Infinity;c.hold=false}
    if(key!==this.seen){this.seen=key;this.ready=w.elapsed+REACTION[tier];this.error=(w.random()*2-1)*PRECISION[tier];this.decision=w.random();this.fired=false;this.releaseAt=Infinity}
    if(w.elapsed<this.ready&&assigned){return}
    const dx=b.pos.x-p.x,dz=b.pos.z-p.z,d=Math.hypot(dx,dz),v=b.vel,planar=v.x*v.x+v.z*v.z
    const t=clamp(-(dx*v.x+dz*v.z)/Math.max(1,planar),0,.9),expect=b.pos.y+v.y*t-6.5*t*t
    const halfX=w.arena.bounds.width/2-.6,halfZ=w.arena.bounds.length/2-.6
    const mirror=(a:number,h:number)=>a>h?2*h-a:a< -h?-2*h-a:a
    let tx=mirror(b.pos.x+v.x*t,halfX),tz=mirror(b.pos.z+v.z*t,halfZ)
    if(tier>=3&&w.arena.bounds.radius&&(t<.01||Math.hypot(tx-p.x,tz-p.z)>2.6)){
      for(let s=.12;s<(tier===4?.92:.52);s+=.10){this.predict(w,b,s);const miss=Math.hypot(this.predictedX-p.x,this.predictedZ-p.z)
        if(miss<2.3+s*(p.rush>0?15.4:11)){tx=this.predictedX;tz=this.predictedZ;break}}
    }
    const victim=w.rival(p)
    if(victim){c.aimX=victim.x-b.pos.x;c.aimZ=victim.z-b.pos.z;const len=Math.hypot(c.aimX,c.aimZ)||1;c.aimX/=len;c.aimZ/=len}
    const ally=b.owner>=0&&b.owner!==p.id&&w.team(w.players[b.owner])===w.team(p)
    if(!assigned&&tier>=3&&ally&&b.fuse>1.4&&b.hits>0){this.face(c,w.arena.spawns[p.id].pos[0]-p.x,w.arena.spawns[p.id].pos[2]-p.z);c.hold=false;return}
    // Overlords read the audible fuse and save their dive for its last beat.
    // Their brief invulnerability uses the same dash as a local player's.
    const remaining=b.fuse/fuseRate(b.hits)
    if(tier===4&&b.owner!==p.id&&remaining<=.077&&p.dashCD<=0&&d<(b.kind==='pot'||b.kind==='tank'?11:6.5)*(b.heat>1.1?1.4:1)+2){
      this.escape(w,p,b,remaining,b.pos.x+v.x*remaining,b.pos.z+v.z*remaining);return
    }
    const horizon=tier===4?1.85:tier===3?1.32:0
    if(horizon&&b.owner!==p.id&&b.fuse<horizon){const left=b.fuse/fuseRate(b.hits),dur=Math.min(left,tier===4?1.25:.78);this.predict(w,b,dur);const px=this.predictedX,pz=this.predictedZ
     const blast=b.kind==='pot'||b.kind==='tank'?11:6.5,canReturn=d<2.4+b.speed*.09&&p.recovery<.05&&expect<p.y+3.1&&t<.11
     if(!canReturn&&(Math.hypot(p.x-px,p.z-pz)<blast+4||d<blast+2)){this.escape(w,p,b,left,px,pz);return}
    }
    const short=b.fuse<(tier>=3?.62:1.15),reachable=expect<3.25&&d<Math.max(3.3,b.speed*.18)
    if(b.owner!==p.id&&b.fuse<.9&&(!reachable||p.recovery>.15)&&tier>0){
      this.state='EVADE_BLAST';this.face(c,-dx*2,-dz*2);c.dash=p.dashCD===0&&d<6&&tier>=2&&(tier<4||remaining<=.077);c.hold=false;return
    }
    if(!assigned||b.owner===p.id){
      this.state='COVER_LANE';c.hold=false;this.fired=false
      const home=w.arena.spawns[p.id%w.arena.spawns.length].pos
      this.face(c,home[0]*.9+b.pos.x*.21-p.x,home[2]*.9+b.pos.z*.21-p.z)
      return
    }
    this.state='INTERCEPT_PAYLOAD';this.face(c,tx-p.x,tz-p.z)
    c.hold=tier>0&&this.decision<.14&&t>.11&&d<12
    c.dash=tier>=2&&p.dashCD===0&&(tier!==4||remaining>1.4)&&t>.15&&t<.55&&Math.hypot(tx-p.x,tz-p.z)>3.3
    if(p.clout>=1&&p.power<=0&&tier>0&&(b.speed>33||short||p.seat.char>=3)){this.state='TRIGGER_SPECIAL';c.special=true}
    if(expect>2.75&&expect<4.4&&t<.24&&tier>=2)c.jump=p.grounded
    if(tier>=3&&b.owner!==p.id&&p.recovery<=0&&!this.fired&&t>0&&t<=.23&&Math.hypot(tx-p.x,tz-p.z)<2.3&&expect<p.y+3){
      this.state='CHARGE_AND_AIM';this.releaseAt=w.elapsed+Math.max(0,t+this.error-DT);this.timedBunt=short&&!!victim&&Math.hypot(victim.x-p.x,victim.z-p.z)<5;this.fired=true;this.nextDecision=w.elapsed+.32;return
    }
    const window=p.seat.gear===5&&tier>=2?.025:tier>=3?.075:.10
    if(!this.fired&&p.recovery<=0&&d<2.6+b.speed*(window+.035)&&t<=window+this.error&&b.pos.y<p.y+3.8){
      this.state='CHARGE_AND_AIM';const td=victim?Math.hypot(victim.x-p.x,victim.z-p.z):Infinity
      c.bunt=short&&td<5&&tier>0;c.swing=!c.bunt;c.hold=false
      this.fired=true;this.nextDecision=w.elapsed+REACTION[tier]+.2
    }else if(this.fired&&w.elapsed>this.nextDecision){this.fired=false}
  }
  apply(p:Player,think:boolean,w:Match){if(think)this.tick(w,p);const c=p.input,a=this.intent
    c.x=a.x;c.z=a.z;c.aimX=a.aimX;c.aimZ=a.aimZ;c.hold=a.hold
    c.swing=think&&a.swing;c.bunt=think&&a.bunt;c.dash=think&&a.dash;c.special=think&&a.special;c.jump=think&&a.jump
    if(w.elapsed+DT*.3>=this.releaseAt){c.bunt=this.timedBunt;c.swing=!c.bunt;c.hold=false;this.releaseAt=Infinity}
  }
}
