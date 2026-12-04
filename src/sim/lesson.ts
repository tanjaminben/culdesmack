import { Match } from './match'
import { Ball,Player } from './SimulationWorld'
import { maple } from '../maple'
import { DT, type Shot } from './types'
export class Lesson extends Match{
 phase:'walk'|'receive'|'safe'|'done'='walk';spot={x:-2.2,z:5};feed=0;held=false
 constructor(){super({arena:maple,fieldPickups:false,seats:[{char:0,gear:0,bot:false,tier:0},{char:3,gear:0,bot:true,tier:0}],seed:1996});const other=this.players[1];other.x=2;other.z=0;other.yaw=-.75}
 protected beforeStep(){
  const p=this.players[0],b=this.balls[0]
  if(this.phase==='walk'&&Math.hypot(p.x-this.spot.x,p.z-this.spot.z)<1.15){this.phase='receive';this.feed=.48}
  if(this.phase==='receive'){
   if(!b.active){this.feed-=DT;if(this.feed<=0){this.spawn('russet',this.spot.x,1.3,this.spot.z-6.5,0,5.5,7.5,7.5);this.held=false}}
   else{b.fuse=7.5;if(b.pos.z>this.spot.z-.95)this.held=true;if(this.held){b.pos.set(this.spot.x,1.3,this.spot.z-.85);b.vel.set(0,0,0)}}
  }

 }
 move(p:Player){if(p.id===0||p.stun>0)super.move(p)}
 protected afterStep(){}
 protected onContact(p:Player,b:Ball,shot:Shot,crit:boolean){
  super.onContact(p,b,shot,crit);if(this.phase!=='receive')return;this.phase='safe';b.lock=3;b.spin=0
  const v=this.players[1],dx=v.x-b.pos.x,dz=v.z-b.pos.z,t=Math.max(.35,Math.hypot(dx,dz)/8);b.vel.set(dx/t,(1.2-b.pos.y+6.5*t*t)/t,dz/t);b.fuse=t*1.042
 }
 protected onBlast(b:Ball,r:number){super.onBlast(b,r);if(this.phase==='safe')this.phase='done'}
}
