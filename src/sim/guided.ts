import { Match } from './match'
import { Ball,Player } from './SimulationWorld'
import { clamp,DT,type Options,type Shot } from './types'

/** Calls straight, catchable feeds in a one-human game. HUD prediction never changes a live ball. */
export class GuidedMatch extends Match{
 readonly receiver:number
 constructor(o:Options){super(o);this.receiver=Math.max(0,this.players.findIndex(p=>!p.seat.bot))}

 private arrival(b:Ball){
  const p=this.players[this.receiver],x=p.x-b.pos.x,z=p.z-b.pos.z,sq=b.vel.x*b.vel.x+b.vel.z*b.vel.z
  if(!b.active||!p.alive||sq<9)return Infinity
  const t=(x*b.vel.x+z*b.vel.z)/sq
  if(t<-.035||t>1.45||Math.hypot(x-b.vel.x*t,z-b.vel.z*t)>2.85)return Infinity
  const y=b.pos.y+b.vel.y*t-6.5*t*t
  return y<=p.y+3.25?t:Infinity
 }
 get incoming(){return this.balls.some(b=>this.arrival(b)<1.45)}
 get inReach(){return this.balls.some(b=>this.arrival(b)<.16)}
 serve(){
  if(this.turns===0)this.serveTo=this.receiver
  super.serve()
  const b=this.balls.find(v=>v.active),p=this.players[this.serveTo]
  if(b&&p?.alive){const x=p.x-b.pos.x,z=p.z-b.pos.z,t=Math.max(.05,Math.hypot(x,z)/17.5);b.aimedAt=p.id;b.vel.set(x/t,(p.y+1.25-b.pos.y+6.5*t*t)/t,z/t)}
 }
 protected cpuDrivePace(p:Player,b:Ball){return p.seat.tier>2?Infinity:(23+3.2*b.hits+3*p.seat.tier)*(p.bigSwing>0?1.24:1)}
 hit(p:Player,b:Ball,shot:Shot,crit:boolean){super.hit(p,b,shot,crit);b.spin=0}

}
export class ShotLab extends Match{
 ready=true;rest=0;lastShot:Shot|null=null;lastDistance=0;maxHeight=0;shotCount=0;startX=0;startZ=0
 constructor(o:Options){super({...o,fieldPickups:false});const p=this.players[0];p.x=p.px=0;p.z=p.pz=4;p.yaw=Math.PI;p.aimX=0;p.aimZ=-1;const partner=this.players[1];if(partner){partner.x=partner.px=0;partner.z=partner.pz=-2.7;partner.yaw=0}}
 protected beforeStep(){const p=this.players[0],b=this.balls[0]
  if(!this.ready){this.rest-=DT;if(b.active){this.lastDistance=Math.max(this.lastDistance,Math.hypot(b.pos.x-this.startX,b.pos.z-this.startZ));this.maxHeight=Math.max(this.maxHeight,b.pos.y)}if(this.rest<=0){if(b.active)this.retire(b);this.ready=true}return}
  if(!b.active)this.spawn('russet',p.x,1.2,p.z-1,0,0,0,8)
  b.pos.set(p.x,1.25,p.z-1);b.vel.set(0,0,0);b.fuse=8;b.lock=0
 }
 protected afterStep(){}
 protected target(){return {x:0,z:-9}}
 protected onContact(p:Player,b:Ball,shot:Shot,crit:boolean){super.onContact(p,b,shot,crit);this.ready=false;this.rest=1.15;this.lastShot=shot;this.shotCount++;this.startX=b.pos.x;this.startZ=b.pos.z;this.lastDistance=0;this.maxHeight=b.pos.y;b.lock=2}
}
