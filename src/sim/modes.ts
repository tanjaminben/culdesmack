import { ArenaCompiler } from './ArenaCompiler'
import { Ball, Player, Property, SimulationWorld } from './SimulationWorld'
import { Match } from './match'
import { GuidedMatch } from './guided'
import { clamp, DT, mph, type Options, type Payload, type Shot } from './types'
export class LaunchDay extends SimulationWorld{
 beat=0; meter=.5; marks=[0,0,0]; airborne=false; yards=0; damage=0; score=0; bounty=0; boosts=0; chain=0; peak=0; wind=0; landed=0; wraps=0; airAge=0
 readonly upgrades:number[]
 constructor(o:Options){super(o);this.upgrades=o.upgrades??[0,0,0,0];ArenaCompiler.build(this.arena,this);this.wind=this.arena.modeConfig.windBands[Math.floor(this.random()*4)]}
 protected beforeStep(){
  const p=this.players[0],c=p.input
  if(!this.airborne){this.meter=.5+.5*Math.sin(this.elapsed*(3.8+this.beat*.76)+this.beat*.83)
   if(c.swing||c.bunt){this.marks[this.beat++]=this.meter;this.emit('meter',0,1,6,0,this.beat)
    if(this.beat===3){const loft=(19+this.marks[0]*29)*Math.PI/180,speed=(47+this.marks[1]*37+this.marks[2]*17)*(1+.045*this.upgrades[2]);this.airborne=true
     const b=this.spawn('russet',0,1.8,6,0,speed*Math.sin(loft),-speed*Math.cos(loft),this.arena.modeConfig.defaultFuseSec+this.upgrades[1]*3)!
     b.owner=0;b.lock=1000;p.swing=.32;this.emit('launch',0,1.8,6,0,mph(speed));this.freeze=this.stopLength=.13
    }}return}
  const b=this.balls[0];if(!b.active)return
  this.airAge+=DT;this.wind=this.arena.modeConfig.windBands[Math.floor(this.yards/290)%4];b.vel.x+=((c.x*17+this.wind*1.5)-b.vel.x*1.65)*DT
  if(Math.abs(b.pos.x)>13)b.vel.x-=Math.sign(b.pos.x)*13*DT
  b.vel.y+=(c.hold?5.7+this.upgrades[3]*.36:-8.8)*DT
  if(c.hold&&b.pos.y<17&&Math.abs(Math.sin(b.pos.z*.035))>.87)b.vel.y+=6*DT
  b.vel.z*=1-(c.hold?.00006:.0003);this.peak=Math.max(this.peak,b.pos.y)
 }
 move(p:Player){p.px=p.x;p.py=p.y;p.pz=p.z;p.swing=Math.max(0,p.swing-DT)}
 protected ballRules(b:Ball){
  this.yards=Math.max(this.yards,Math.floor((6-b.pos.z)*1.09361))
  const spacing=this.arena.modeConfig.hazardSpacing,period=spacing*this.props.length
  for(const prop of this.props){
   if(prop.z>b.pos.z+70){prop.z-=period;prop.alive=true;this.wraps++;prop.x=prop.def.pos[0]+Math.sin(this.wraps*.85)*2}
   if(prop.def.prefab==='cart')prop.x=prop.def.pos[0]+Math.sin(this.elapsed*2)*2.5
   if(!prop.alive||Math.abs(prop.z-b.pos.z)>5||Math.abs(prop.x-b.pos.x)>5.3||b.pos.y>12)continue
   prop.alive=false;const k=prop.def.prefab;const grill=k==='grill',spring=['trampoline','tube_man','cart','truck'].includes(k)
   const speed=Math.max(19,-b.vel.z);b.vel.y=grill?Math.max(49,-b.vel.y*.72):spring?Math.max(24,-b.vel.y*.65):Math.max(8,-b.vel.y*.48)
   b.vel.z=-Math.min(142,speed+(grill?17:k==='slide'?14:4));b.vel.x*=.6;b.pos.y=Math.max(b.pos.y,2);b.fuse=Math.min(Math.max(.001,46+this.upgrades[1]*3-this.airAge),b.fuse+(grill?2:0));b.bounceCD=.2;this.landed=0;this.chain++;this.boosts+=grill?1:0
   this.damage+=(prop.def.fineValue??250)*(grill?3:1);this.emit(grill?'chain':k==='clubhouse'?'glass':'bounce',prop.x,1,prop.z,0,grill?8:this.chain,k)
  }
  if(b.pos.y<=.70&&b.bounceCD<=0&&this.airAge>1){b.bounceCD=.45;this.landed++;this.damage+=35;b.vel.y=Math.max(4,Math.abs(b.vel.y)*(.59+.025*this.upgrades[0]));b.vel.z*=.81;this.emit('bounce',b.pos.x,.4,b.pos.z,0,this.landed,'turf')
   if(this.landed>3+this.upgrades[0]||Math.abs(b.vel.z)<12)b.fuse=0}
 }
 protected onBlast(){this.finished=true;this.winner=0;this.score=this.yards*this.damage;this.bounty=Math.max(15,Math.floor(this.yards/5+this.damage/25));this.emit('end',0,0,0,0,this.score)}
}
export class YardSale extends Match{
 lots=[5,5,5,5];drop=.55;drops=0;crate=-1;crateX=0;crateZ=0;crateLife=0;storm=0;giant=0;extraFuse=0;deluge=0
 rival(p:Player){let best:Property|undefined,near=Infinity;for(const q of this.props){if(!q.alive||q.def.yard===undefined||q.def.yard===p.id)continue
  const d=Math.hypot(q.x-p.x,q.z-p.z)+(p.seat.tier>=2?this.lots[q.def.yard]*1.4:0);if(d<near){best=q;near=d}}
  return best??super.rival(p)}
 constructor(o:Options){super(o);for(const p of this.players)p.lives=5}
 protected beforeStep(){
  this.collectPickups();this.timer-=DT;this.drop-=DT;this.storm=Math.max(0,this.storm-DT);this.deluge=Math.max(0,this.deluge-DT)
  this.runBots()
  if(this.drop<=0){this.drop=this.curfew?1.1:this.arena.modeConfig.droneInterval;this.drops++
   const live=this.props.filter(p=>p.alive&&p.def.yard!==undefined);if(live.length){const q=live[Math.floor(this.random()*live.length)],a=this.random()*6.28
    const b=this.spawn((this.arena.modeConfig.payloadPool[this.drops%5]) as Payload,q.x+Math.cos(a)*3,4+this.random()*3,q.z+Math.sin(a)*3,Math.cos(a)*3,-1,Math.sin(a)*3,this.curfew?1.7:4+this.random()*2+this.extraFuse)
    if(b){b.heat=this.giant?1.5:0;this.extraFuse=this.giant=0;this.emit('drop',b.pos.x,b.pos.y,b.pos.z,-1,this.drops)}}
   if(this.drops%3===0){this.crate=(Math.floor(this.drops/3)-1)%4;this.crateX=(this.random()-.5)*15;this.crateZ=(this.random()-.5)*11;this.crateLife=9;this.emit('crate',this.crateX,.6,this.crateZ,-1,this.crate)}
  }
  if(this.crate>=0){this.crateLife-=DT;for(const p of this.players)if(p.alive&&Math.hypot(p.x-this.crateX,p.z-this.crateZ)<2){this.emit('pickup',p.x,1,p.z,p.id,this.crate,this.arena.modeConfig.powerups[this.crate]);if(this.crate===0)this.deluge=4;if(this.crate===1)this.giant=1;if(this.crate===2)this.extraFuse=4;if(this.crate===3)this.storm=3;this.crate=-1;break}if(this.crateLife<=0)this.crate=-1}
 }
 protected terrain(p:Player){return this.deluge?.68:super.terrain(p)}
 protected ballRules(b:Ball){super.ballRules(b);if(!b.active)return
  if(this.storm>0||this.arena.theme==='trailer'&&this.elapsed%15>11){const x=Math.sin(this.elapsed)*3,z=Math.cos(this.elapsed)*3,dx=x-b.pos.x,dz=z-b.pos.z,n=Math.max(1,Math.hypot(dx,dz));if(n<11){b.vel.x+=(dx/n*14+dz/n*22)*DT;b.vel.z+=(dz/n*14-dx/n*22)*DT}}}
 protected onBlast(b:Ball,r:number){
  let eligible=0;for(const p of this.players)if(p.alive)eligible|=1<<p.id
  for(const q of this.props)if(q.alive&&Math.hypot(q.x-b.pos.x,q.z-b.pos.z)<r)this.demolish(q,b.owner)
  for(const p of this.players){if(!p.alive)continue;if(p.id!==b.owner&&Math.hypot(p.x-b.pos.x,p.z-b.pos.z)<r&&p.dash<.11&&!this.absorbBlast(p)){this.fling(p,b.pos.x,b.pos.z);p.stat.violations++;this.emit('violation',p.x,1,p.z,p.id,450)}
   this.lots[p.id]=this.props.filter(q=>q.alive&&q.def.yard===p.id).length;p.lives=this.lots[p.id];if(!p.lives){p.alive=false;this.emit('eliminated',p.x,1,p.z,p.id)}}
  const remaining=this.players.filter(p=>p.alive);if(remaining.length===1){this.end(remaining[0].id);return}
  if(remaining.length===0){this.curfew=true;this.drop=1.1;this.emit('curfew',0,0,0,-1,0,'Simultaneous foreclosure')
    for(const p of this.players){if(!(eligible&(1<<p.id)))continue;const q=this.props.find(v=>v.def.yard===p.id&&v.def.prefab==='flamingo');if(q){q.alive=true;q.body=this.box(q.x,.75,q.z,.65,.75,.65);p.alive=true;p.lives=this.lots[p.id]=1}}
  }
 }
 protected afterStep(){if(!this.curfew&&this.timer<=0){this.curfew=true;this.emit('curfew',0,0,0)}}
}
export class BattingCage extends SimulationWorld{
 timer=120;pitchIn=1.15;pitches=0;score=0;combo=0;best=0;bonus=0;misses=0;garage=3;landed=0
 constructor(o:Options){super(o);ArenaCompiler.build(this.arena,this)}
 protected beforeStep(){this.timer-=DT;if(this.timer<=0){this.finish();return}
  for(let i=0;i<this.props.length;i++){const q=this.props[i],t=this.elapsed*(.45+i*.08)+i;q.x=q.def.pos[0]+Math.sin(t)*1.55;q.z=q.def.pos[2]+(q.def.prefab==='projection'?0:Math.sin(2*t)*.68)}
  if((this.pitchIn-=DT)>0)return;this.pitchIn=Math.max(1.3,this.arena.modeConfig.pitchInterval-this.combo*.055)
  const e=this.arena.modeConfig.emitters[this.pitches%3],p=this.players[0],s=14+Math.min(18,this.pitches*.17),dx=p.x-e[0],dz=p.z-e[2],d=Math.hypot(dx,dz),t=d/s
  this.spawn((['russet','soda','tank'] as Payload[])[this.pitches++%3],e[0],e[1],e[2],dx/t,(1.3-e[1]+6.5*t*t)/t,dz/t,t+1.65)
 }
 move(p:Player){super.move(p);p.x=clamp(p.x,-2.1,2.1);p.z=clamp(p.z,6.1,8.6)}
 protected target(p:Player){const k=Math.abs(p.input.x)>.2?Math.round((p.input.x+1)*2):this.pitches%5;return this.props[clamp(k,0,4)]}
 protected onContact(p:Player,b:Ball,_shot:Shot,_crit:boolean){const t=this.target(p);const dx=t.x-b.pos.x,dz=t.z-b.pos.z,d=Math.hypot(dx,dz),speed=Math.max(26,b.speed),time=d/speed
  if(_shot!=='bunt'&&Math.hypot(p.input.aimX,p.input.aimZ)<.2)b.vel.set(dx/time,((t.def.prefab==='projection'?t.y:1.6)-b.pos.y+6.5*time*time)/time,dz/time);b.fuse=2.7;b.lock=3}
 protected ballRules(b:Ball){if(b.owner>=0){for(let i=0;i<this.props.length;i++){const q=this.props[i]
   if(Math.hypot(q.x-b.pos.x,q.z-b.pos.z)>2.05||(q.def.prefab==='projection'?Math.abs(q.y-b.pos.y)>1.16:b.pos.y>4.6))continue
   this.combo++;this.landed++;this.best=Math.max(this.best,this.combo);const bonus=this.arena.modeConfig.timeBonus[i],points=(q.def.fineValue??100)*Math.min(12,this.combo)
   this.timer+=bonus;this.bonus+=bonus;this.score+=points;this.emit('target',q.x,q.def.prefab==='projection'?q.y:1.8,q.z,0,points,q.def.prefab);this.emit('glass',q.x,1.8,q.z,0,bonus);this.retire(b);return
  }}else if(b.pos.z>10.1)b.fuse=0}
 protected onBlast(b:Ball){this.combo=0;this.misses++;if(b.owner<0){this.garage--;this.players[0].stat.violations++;this.emit('violation',0,1,8,0,450);if(this.garage<=0)this.finish()}}
 finish(){if(!this.finished){this.finished=true;this.winner=0;this.emit('end',0,0,0,0,this.score)}}
}
export function createWorld(o:Options){switch(o.arena.mode){case 'launch':return new LaunchDay(o);case 'yard':return new YardSale(o);case 'cage':return new BattingCage(o);default:return o.guided?new GuidedMatch(o):new Match(o)}}
