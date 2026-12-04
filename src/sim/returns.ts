import type { Ball,Player } from './SimulationWorld'
import type { Match } from './match'
import { generator,type Shot } from './types'

/** Decisions are made on contact, using the same weights for every seat. */
export class ReturnChoices {
 private random:()=>number
 private lastInvolved:number[]
 private lastByHitter:number[]
 private lastTarget=-1
 x=0;z=0;placed=false
 constructor(seed:number,seats:number){
  this.random=generator(seed^0x54ad27)
  this.lastInvolved=Array(seats).fill(0);this.lastByHitter=Array(seats).fill(-1)
 }
 touched(id:number,now:number){this.lastInvolved[id]=now}
 sent(hitter:number,id:number,now:number){this.lastTarget=id;this.lastByHitter[hitter]=id;this.touched(id,now)}
 private clear(w:Match,b:Ball,v:Player){
  const x=v.x-b.pos.x,z=v.z-b.pos.z,length=x*x+z*z
  for(const q of w.props){if(!q.alive||!q.body)continue
   const t=((q.x-b.pos.x)*x+(q.z-b.pos.z)*z)/Math.max(.01,length)
   if(t<.08||t>.93)continue
   const wide=q.def.prefab==='wagon'||q.def.prefab==='gazebo'?1.60:.82
   if((q.x-b.pos.x-x*t)**2+(q.z-b.pos.z-z*t)**2<wide*wide)return false
  }
  return true
 }
 choose(w:Match,p:Player,b:Ball,shot:Shot){
  let sum=0,to:Player|undefined
  for(const v of w.players){
   if(!v.alive||v===p||w.team(v)===w.team(p))continue
   const distance=Math.hypot(v.x-b.pos.x,v.z-b.pos.z),short=b.fuse<1.15
   const quiet=Math.min(2.8,(w.elapsed-this.lastInvolved[v.id])*.30)
   const reach=short?1/(1+distance*.15):1.1-.28*Math.min(1,Math.abs(distance-11)/11)
   let weight=(1+quiet)*reach*(v.dizzy>0?.45:1)
   if(!this.clear(w,b,v))weight*=.38
   if(v.id===this.lastTarget)weight*=.28
   if(v.id===this.lastByHitter[p.id])weight*=.48
   if(v.id===b.owner)weight*=.63
   sum+=weight
   if(this.random()*sum<weight)to=v
  }
  this.placed=false
  if(!to)return
  this.x=to.x;this.z=to.z
  if(shot==='swing'&&b.fuse>1.5&&this.random()<.20){
   const dx=to.x-b.pos.x,dz=to.z-b.pos.z,n=Math.hypot(dx,dz)||1,offset=(this.random()<.5?-1:1)*(1.15+this.random()*.9)
   const x=to.x-dz/n*offset,z=to.z+dx/n*offset,r=w.arena.bounds.radius
   if(r?Math.hypot(x,z)<r-1.2:Math.abs(x)<w.arena.bounds.width/2-1.2&&Math.abs(z)<w.arena.bounds.length/2-1.2){
    this.x=x;this.z=z;this.placed=true}
  }
  return to
 }
}
