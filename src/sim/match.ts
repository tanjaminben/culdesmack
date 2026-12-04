import { RaycastResult } from 'cannon-es'
import { ArenaCompiler } from './ArenaCompiler'
import { Ball, Player, Property, SimulationWorld, FEEL } from './SimulationWorld'
import { boosts, makePickups, type CourtPickup } from './pickups'
import { ReturnChoices } from './returns'
import { Brain } from './bots'
import { roster, specials } from '../content'
import { clamp, DT, type Options, type Payload, type Shot } from './types'
export class Match extends SimulationWorld {
  private readonly propRay=new RaycastResult()
  private readonly propRayOptions={collisionFilterMask:1,skipBackfaces:true}
  private readonly returnChoices:ReturnChoices
  private strikingTarget?:Player
  pickups:CourtPickup[];brains:Brain[]; stocks=3; timer=120; curfewTime=0; destroyed=0; turns=0; topRally=0
  constructor(options:Options){super(options);this.returnChoices=new ReturnChoices(options.seed,this.players.length);ArenaCompiler.build(this.arena,this);this.brains=this.players.map(()=>new Brain());this.pickups=options.fieldPickups!==false?makePickups(this.arena):[]}
  private seatWithStars(p:Player,seconds:number){
    p.dizzy=p.dizzyLength=seconds
    p.dizzyCD=seconds+FEEL.stunGrace
    p.charge=p.buffer=p.swing=p.whackWindow=0
    p.y=p.vy=0
  }
  protected playerContacts(){
    for(const p of this.players){
      if(!p.alive||p.whackWindow<=0||p.stun>0||p.dizzy>0)continue
      const big=p.bigSwing>0,reach=FEEL.reach*(big?1.55:1)*(p.zoned>0?.65:1)
      const facingX=Math.sin(p.yaw),facingZ=Math.cos(p.yaw),edge=Math.cos(big?1.65:1.36)
      for(const other of this.players){
        const bit=1<<other.id
        if(other===p||!other.alive||(p.swingContacts&bit)||Math.abs(other.y-p.y)>1.45)continue
        const dx=other.x-p.x,dz=other.z-p.z,distance=Math.hypot(dx,dz)
        if(distance>reach||dx*facingX+dz*facingZ<edge*distance)continue
        p.swingContacts|=bit
        const canStun=big&&this.team(p)!==this.team(other)&&other.dizzyCD<=0&&other.stun<=0&&other.dash<=.105
        if(canStun)this.seatWithStars(other,FEEL.whackStun)
        const x=other.x-.30*dx/Math.max(.01,distance),z=other.z-.30*dz/Math.max(.01,distance)
        this.emit('swat',x,other.y+1.30,z,p.id,other.id,canStun?'Big Swing':'Tap')
      }
    }
  }
  protected afterMovement(){
    // Give overlapping runners room while keeping a stationary human's position stable.
    for(let pass=0;pass<2;pass++){
      for(let i=0;i<this.players.length;i++)for(let j=i+1;j<this.players.length;j++){
        const a=this.players[i],b=this.players[j]
        if(!a.alive||!b.alive||Math.abs(a.y-b.y)>1.2)continue
        const ax=a.x-b.x,az=a.z-b.z,d=Math.hypot(ax,az)
        if(d>=1.12)continue
        const mobileA=a.stun<=0&&a.dizzy<=0,mobileB=b.stun<=0&&b.dizzy<=0
        if(!mobileA&&!mobileB)continue
        const kindA=a.seat.bot?1:0,kindB=b.seat.bot?1:0
        const share=!mobileA?0:!mobileB?1:kindA===kindB?.5:kindA
        const nx=d>.001?ax/d:Math.cos((i+j)*2.4),nz=d>.001?az/d:Math.sin((i+j)*2.4)
        if(share)this.nudge(a,nx*(1.12-d)*share,nz*(1.12-d)*share)
        if(share<1)this.nudge(b,-nx*(1.12-d)*(1-share),-nz*(1.12-d)*(1-share))
      }
    }
  }
  private nudge(p:Player,dx:number,dz:number){
    const w=this.arena.bounds.width/2-.7,l=this.arena.bounds.length/2-.7
    p.x=clamp(p.x+dx,-w,w);p.z=clamp(p.z+dz,-l,l)
    const r=this.arena.bounds.radius,d=Math.hypot(p.x,p.z)
    if(r&&d>r-.66){p.x*=(r-.66)/d;p.z*=(r-.66)/d}
  }
  protected collectPickups(){
    for(const item of this.pickups){
      if(item.cooldown>0){item.cooldown=Math.max(0,item.cooldown-DT);continue}
      let winner:Player|undefined,near=1.12**2
      for(const p of this.players){if(!p.alive||p.y>1.75||p.stun>0||p.dizzy>0)continue
        const d=(p.x-item.x)**2+(p.z-item.z)**2;if(d<near){near=d;winner=p}}
      if(!winner)continue
      const boost=boosts[item.kind];item.cooldown=boost.respawn
      if(item.kind===0)winner.bigSwing=boost.seconds
      else if(item.kind===1)winner.rush=boost.seconds
      else winner.mitt=boost.seconds
      this.emit('boost',item.x,1.1,item.z,winner.id,item.kind,boost.name)
    }
  }
  protected absorbBlast(p:Player){
    if(p.mitt<=0)return false
    p.mitt=0;this.emit('shield',p.x,1.25,p.z,p.id,0,'Oven Mitt saved you');return true
  }
  team(p:Player){return this.options.teams?p.id%2:p.id}
  rival(p:Player):{x:number;z:number}|undefined{
    let target:Player|undefined,near=Infinity
    for(const v of this.players){if(!v.alive||this.team(v)===this.team(p))continue
      const d=Math.hypot(v.x-p.x,v.z-p.z)+(p.seat.tier>=2?v.lives*.45:0);if(d<near){near=d;target=v}}
    return target
  }
  protected target(p:Player){return this.strikingTarget??this.rival(p)}
  protected cpuDrivePace(_p:Player,_b:Ball){return Infinity}
  hit(p:Player,b:Ball,shot:Shot,crit:boolean){
    const c=p.input,ax=c.aimX,az=c.aimZ
    const choose=p.seat.bot&&this.arena.mode==='hot'&&!(shot==='swing'&&p.flickReady)
    const to=choose?this.returnChoices.choose(this,p,b,shot):undefined
    b.aimedAt=-1;b.chaser=-1
    if(to){this.strikingTarget=to;c.aimX=this.returnChoices.x-b.pos.x;c.aimZ=this.returnChoices.z-b.pos.z}
    else if(!p.seat.bot&&Math.hypot(ax,az)<.15&&Math.hypot(c.x,c.z)<.15){
      const arriving=Math.hypot(b.vel.x,b.vel.z)>3
      c.aimX=arriving?-b.vel.x:p.aimX;c.aimZ=arriving?-b.vel.z:p.aimZ
    }
    super.hit(p,b,shot,crit);c.aimX=ax;c.aimZ=az;this.strikingTarget=undefined
    this.returnChoices.touched(p.id,this.elapsed)
    if(to&&shot==='swing'){
      const cap=this.cpuDrivePace(p,b),x=this.returnChoices.x-b.pos.x,z=this.returnChoices.z-b.pos.z,d=Math.hypot(x,z)
      if(Number.isFinite(cap)&&d>.01){const time=d/Math.min(b.speed,cap);b.vel.set(x/time,clamp((1.25-b.pos.y+6.5*time*time)/time,-12,12),z/time)}
    }
    const destination=b.flickTo>=0?b.flickTo:to?.id??-1
    if(destination>=0){b.aimedAt=destination;this.returnChoices.sent(p.id,destination,this.elapsed)
      if(p.seat.bot)this.emit('route',b.pos.x,b.pos.y,b.pos.z,p.id,destination,b.flickTo>=0?'charged':this.returnChoices.placed?'placement':shot)}

  }
  closestOpponent(p:Player,b:Ball){
    let picked:Player|undefined,min=Infinity;for(const other of this.players){if(!other.alive||this.team(other)===this.team(p))continue;const d=(other.x-b.pos.x)**2+(other.z-b.pos.z)**2;if(d<min){min=d;picked=other}}
    return picked
  }
  protected onBank(b:Ball,nx:number,nz:number){
    b.bankCooldown=.105;b.flickTo=-1;b.aimedAt=-1;b.spin=0
    // A second wall bank with no touch in between means the potato is lapping the court. The wall sends it back through the middle of the street.
    if(++b.looseBanks>=2&&this.streetReturn(b,nx,nz)){this.emit('bank',b.pos.x,b.pos.y,b.pos.z,-1,0,this.arena.bounds.radius?'Street return':'Fence return');return}
    let receiver:Player|undefined,nearest=Infinity
    for(const p of this.players){if(!p.alive||p.seat.bot)continue;const distance=(p.x-b.pos.x)**2+(p.z-b.pos.z)**2
      if(distance<nearest){nearest=distance;receiver=p}}
    if(receiver&&nearest>1){
      const vx=b.vel.x,vz=b.vel.z,dx=receiver.x-b.pos.x,dz=receiver.z-b.pos.z
      const error=Math.atan2(vx*dz-vz*dx,vx*dx+vz*dz)
      if(Math.abs(error)<Math.PI/5){
        // A shallow bank adjustment happens at impact. Nobody influences its flight afterwards.
        const turn=clamp(error*.16,-Math.PI/45,Math.PI/45),cos=Math.cos(turn),sin=Math.sin(turn)
        const x=vx*cos-vz*sin,z=vx*sin+vz*cos
        if(x*nx+z*nz>0){b.vel.x=x;b.vel.z=z}
      }
    }
    this.emit('bank',b.pos.x,b.pos.y,b.pos.z,-1,0,this.arena.bounds.radius?'Street return':'Fence return')
  }
  /** Turn an untouched rebound toward the centre of the court at its present pace. The change happens at the wall and nothing steers the flight afterwards. */
  private streetReturn(b:Ball,nx:number,nz:number){
    const d=Math.hypot(b.pos.x,b.pos.z),flat=Math.hypot(b.vel.x,b.vel.z)
    if(d<1||-(b.pos.x*nx+b.pos.z*nz)/d<.2)return false
    b.vel.x=-b.pos.x/d*flat;b.vel.z=-b.pos.z/d*flat
    return true
  }
  protected afterStrikes(b:Ball){
    if(b.flickTo<0)return;const to=this.players[b.flickTo];b.flickTTL-=DT
    if(!to?.alive||b.flickTTL<=0){b.flickTo=-1;return}
    const dx=b.pos.x-b.prev.x,dy=b.pos.y-b.prev.y,dz=b.pos.z-b.prev.z,length=dx*dx+dy*dy+dz*dz
    const tx=to.x-b.prev.x,ty=to.y+1.2-b.prev.y,tz=to.z-b.prev.z,t=clamp((dx*tx+dy*ty+dz*tz)/Math.max(.0001,length),0,1)
    if((tx-dx*t)**2+(ty-dy*t)**2+(tz-dz*t)**2>1.25**2)return
    b.flickTo=-1
    if(to.dash>.105||to.dizzyCD>0||to.stun>0)return
    this.seatWithStars(to,1.45);b.vel.x*=.52;b.vel.z*=.52;b.vel.y=3.5
    this.emit('dizzy',to.x,1.45,to.z,to.id,1450,'Seated')
  }
  protected runStat(p:Player){return (1+(roster[p.seat.char].stats[0]-7)*.012)*(p.power>0&&Math.floor(p.seat.char/3)===2?1.62:1)}
  protected powerStat(p:Player){return 1+(roster[p.seat.char].stats[1]-7)*.006}
  protected curveStat(p:Player){return (1+(roster[p.seat.char].stats[2]-7)*.035)*(p.power>0&&Math.floor(p.seat.char/3)===2?2:1)}
  move(p:Player){
    super.move(p)
    const radius=this.arena.bounds.radius
    if(radius){const d=Math.hypot(p.x,p.z),r=radius-.66;if(d>r){p.x*=r/d;p.z*=r/d
      if(p.stun>0){p.rag.position.x=p.x;p.rag.position.z=p.z;const dot=(p.rag.velocity.x*p.x+p.rag.velocity.z*p.z)/r
        if(dot>0){p.rag.velocity.x-=1.6*dot*p.x/r;p.rag.velocity.z-=1.6*dot*p.z/r}}}}
    if(!p.alive||p.stun>0)return
    for(const q of this.props){if(!q.alive||p.y>1.6)continue;const k=q.def.prefab,dx=p.x-q.x,dz=p.z-q.z
      if(k==='deck'||k==='ramp'){if(Math.abs(dx)<1.65&&Math.abs(dz)<1.28)p.y=Math.max(p.y,.55);continue}
      if(k==='pool'||k==='slide'||k==='trampoline'||k==='bunker'||k==='pond')continue
      const radius=k==='gazebo'?1.38:k==='wagon'?1.24:.71,n=Math.hypot(dx,dz);if(n>0&&n<radius){p.x=q.x+dx/n*radius;p.z=q.z+dz/n*radius}
    }
  }
  protected performSpecial(p:Player){
    const clique=Math.floor(p.seat.char/3);p.clout=0;p.stat.specials++;p.power=clique===0?2.5:3
    if(clique===1){let lead:Player|undefined;for(const v of this.players)if(v.alive&&this.team(v)!==this.team(p)&&(!lead||this.rank(v)>this.rank(lead)))lead=v;if(lead)lead.zoned=3}
    if(clique===3){const b=this.balls.find(v=>v.active);if(b){const n=Math.hypot(b.vel.x,b.vel.z)||1,pastX=p.x,pastZ=p.z
      const x=b.pos.x-b.vel.x/n*1.25,z=b.pos.z-b.vel.z/n*1.25,d=Math.hypot(x-p.x,z-p.z)||1,range=Math.min(d,6)
      p.x=clamp(p.x+(x-p.x)/d*range,-this.arena.bounds.width/2+1,this.arena.bounds.width/2-1);p.z=clamp(p.z+(z-p.z)/d*range,-this.arena.bounds.length/2+1,this.arena.bounds.length/2-1);this.emit('decoy',pastX,1,pastZ,p.id)}}
    this.emit('special',p.x,p.y+1,p.z,p.id,clique,specials[clique])
  }
  private sweepProp(b:Ball){
    // A fast shot can cross a thin fence between Cannon steps. Resolve its first physical impact.
    if(b.prev.distanceSquared(b.pos)<1.05**2)return false
    const hit=this.propRay;hit.reset()
    if(!this.physics.raycastClosest(b.prev,b.pos,this.propRayOptions,hit)||!this.props.some(q=>q.alive&&q.body===hit.body))return false
    const n=hit.hitNormalWorld,normalSpeed=b.vel.dot(n)
    if(normalSpeed>=-.2)return false
    b.vel.addScaledVector(-1.84*normalSpeed,n,b.vel)
    hit.hitPointWorld.addScaledVector(.465,n,b.pos)
    b.body.aabbNeedsUpdate=true;b.spin=0;b.rimBanks=0;b.flickTo=b.aimedAt=-1
    this.emit('bounce',b.pos.x,b.pos.y,b.pos.z,b.owner,0,'Prop')
    return true
  }
  private roundBank(b:Ball,radius:number){
    const r=radius-.46,dist=Math.hypot(b.pos.x,b.pos.z)
    if(dist<=r){if(dist<r*.72)b.rimBanks=0;return}
    const dx=b.pos.x-b.prev.x,dz=b.pos.z-b.prev.z,a=dx*dx+dz*dz
    const along=b.prev.x*dx+b.prev.z*dz,c=b.prev.x*b.prev.x+b.prev.z*b.prev.z-r*r
    const time=a>1e-8&&c<=.0001?clamp((-along+Math.sqrt(Math.max(0,along*along-a*c)))/a,0,1):1
    const x=b.prev.x+time*dx,z=b.prev.z+time*dz,d=Math.hypot(x,z)||1,nx=x/d,nz=z/d
    b.pos.x=nx*(r-.002);b.pos.z=nz*(r-.002)
    const outward=b.vel.x*nx+b.vel.z*nz
    if(outward<=0)return
    b.impact=outward;b.rimBanks++
    const tangent=-b.vel.x*nz+b.vel.z*nx,normal=outward*.84
    const shallow=normal<Math.abs(tangent)*.85
    if(shallow||b.rimBanks>=3){
      const speed=Math.hypot(normal,tangent)*.94
      const angle=Math.max(Math.atan2(normal,Math.abs(tangent)),(b.rimBanks===1?23:b.rimBanks===2?55:68)*Math.PI/180)
      const inward=speed*Math.sin(angle),along=speed*Math.cos(angle)*Math.sign(tangent)
      b.vel.x=-nx*inward-nz*along;b.vel.z=-nz*inward+nx*along
    }else{b.vel.x-=1.84*outward*nx;b.vel.z-=1.84*outward*nz}
    if(b.bankCooldown<=0)this.onBank(b,-nx,-nz)
    b.pos.x+=b.vel.x*(1-time)*DT;b.pos.z+=b.vel.z*(1-time)*DT
    const end=Math.hypot(b.pos.x,b.pos.z);if(end>r){b.pos.x*=r/end;b.pos.z*=r/end}
    b.body.aabbNeedsUpdate=true
  }
  protected ballRules(b:Ball){
    const struckProp=this.sweepProp(b),radius=this.arena.bounds.radius
    if(radius)this.roundBank(b,radius)
    else{
    const halfW=this.arena.bounds.width/2-.48,halfL=this.arena.bounds.length/2-.48
    const sx=Math.sign(b.prev.x+b.before.x*DT),sz=Math.sign(b.prev.z+b.before.z*DT)
    const crossX=!struckProp&&sx*b.before.x>0&&(sx*(b.prev.x+b.before.x*DT)>=halfW||sx*b.pos.x>halfW-.45&&sx*b.vel.x<0)
    const crossZ=!struckProp&&sz*b.before.z>0&&(sz*(b.prev.z+b.before.z*DT)>=halfL||sz*b.pos.z>halfL-.45&&sz*b.vel.z<0)
    if(crossX||Math.abs(b.pos.x)>halfW){b.pos.x=clamp(b.pos.x,-halfW,halfW);b.vel.x=-sx*Math.min(174,Math.max(Math.abs(b.vel.x),Math.abs(b.before.x)*.84))}
    if(crossZ||Math.abs(b.pos.z)>halfL){b.pos.z=clamp(b.pos.z,-halfL,halfL);b.vel.z=-sz*Math.min(174,Math.max(Math.abs(b.vel.z),Math.abs(b.before.z)*.84))}
    b.impact=Math.max(crossX?Math.abs(b.before.x):0,crossZ?Math.abs(b.before.z):0)
    if((crossX||crossZ)&&b.bankCooldown<=0)this.onBank(b,crossX?-sx:0,crossZ?-sz:0)
    }
    if(b.pos.y>4.8)b.vel.y-=(b.pos.y-4.8)*18*DT
    if(b.pos.y>10){b.pos.y=10;b.vel.y=-Math.abs(b.vel.y)*.6}
    if(b.kind==='soda'){const k=1+DT*.025;b.vel.x*=k;b.vel.z*=k;b.spin+=Math.sin(b.age*7)*.026}
    if(b.kind==='pot')b.vel.y-=DT*3.5
    if(b.owner>=0&&this.players[b.owner]?.seat.gear===4)b.vel.x+=Math.sin(b.age*22)*DT*9
    if(b.kind==='tank'&&b.hits>=3&&b.age>=2.8&&b.impact>=26){b.fuse=0;b.impactBurst=true;return}
    if(b.bounceCD>0)return
    for(const q of this.props){if(!q.alive)continue;const d=Math.hypot(q.x-b.pos.x,q.z-b.pos.z),k=q.def.prefab
      if(k==='torch'&&d<1.6&&b.pos.y<3.1){b.heat=1.5;continue}
      if(d>2.1||b.pos.y>2.45)continue
      if(k==='trampoline'||k==='wagon'||k==='pool'||k==='birdbath'){b.vel.y=k==='pool'?3:k==='birdbath'?7:q.def.bounceForce??14;b.bounceCD=.45;this.emit('bounce',q.x,1,q.z,b.owner,b.vel.y,k)}
    }
  }
  protected runBots(){
    const think=this.frame%3===0
    if(think){
      let occupied=0
      for(const b of this.balls){
        if(!b.active)continue
        let best=Infinity,next=-1
        for(const p of this.players){
          if(!p.alive||p.dizzy>0||p.stun>0||p.id===b.owner||(occupied&(1<<p.id)))continue
          const dx=p.x-b.pos.x,dz=p.z-b.pos.z,sq=b.vel.x*b.vel.x+b.vel.z*b.vel.z
          const ahead=clamp((dx*b.vel.x+dz*b.vel.z)/Math.max(1,sq),0,.85)
          const miss=Math.hypot(dx-b.vel.x*ahead,dz-b.vel.z*ahead),here=Math.hypot(dx,dz)
          const crossHeight=b.pos.y+b.vel.y*ahead-6.5*ahead*ahead
          if(!p.seat.bot&&(miss>2.85||crossHeight>p.y+3.25||ahead===0&&here>2.85))continue
          const intended=b.aimedAt===p.id&&miss<4
          let cost=miss+ahead*3+Math.max(0,crossHeight-3)*1.3
          if(intended)cost-=3.6
          if(p.id===b.chaser)cost-=1.65
          if(b.owner>=0&&this.team(this.players[b.owner])===this.team(p))cost+=6
          if(cost<best){best=cost;next=p.id}
        }
        b.chaser=next
        if(next>=0)occupied|=1<<next
      }
    }
    for(const p of this.players)if(p.seat.bot&&p.alive)this.brains[p.id].apply(p,think,this)
  }
  tryHit(p:Player,b:Ball){
    if(p.seat.bot&&b.chaser>=0&&b.chaser!==p.id)return
    super.tryHit(p,b)
  }
  protected beforeStep(){
    this.collectPickups();this.timer-=DT
    this.runBots()
    super.beforeStep()
  }
  serve(){
    const p=this.players[this.serveTo];if(!p?.alive){this.serveTo=this.players.findIndex(v=>v.alive)}
    super.serve();const b=this.balls.find(v=>v.active);if(b){
      b.aimedAt=this.serveTo;this.turns++;const pool=this.arena.modeConfig.payloadPool??['russet'];b.kind=pool[(this.turns-1)%pool.length] as Payload
      if(this.curfew)b.fuse=Math.min(b.fuse,2.8)
    }
  }
  protected terrain(p:Player){for(const h of this.arena.hazards)if(h.slowFactor&&Math.hypot(h.pos[0]-p.x,h.pos[2]-p.z)<h.radius)return h.slowFactor;return 1}
  protected afterStep(){
    if(this.finished)return
    if(!this.curfew&&this.timer<=0){this.curfew=true;this.emit('curfew',0,0,0)}
    if(this.curfew){this.curfewTime+=DT;if(this.curfewTime>=22){let best=this.players.find(p=>p.alive)!;const teamScore=[0,0];for(const p of this.players)teamScore[p.id%2]+=this.rank(p);for(const p of this.players)if(p.alive&&(this.options.teams?teamScore[p.id%2]>teamScore[best.id%2]:this.rank(p)>this.rank(best)))best=p;this.end(best.id)}}
  }
  rank(p:Player){return p.lives*10000+p.stat.hits*12+p.stat.crits*9+p.stat.damage*.007}
  end(id:number){if(this.finished)return;this.winner=id;this.finished=true;this.emit('end',0,0,0,id)}
  protected onContact(p:Player,b:Ball,shot:Shot,crit:boolean){
    if(this.arena.mode==='hot'&&!this.curfew&&!b.mini&&b.hits<=2)b.fuse=Math.max(b.fuse,b.hits===1?3.2:2.0)
    if(shot==='swing'&&p.swingPower>=1.2){const to=this.closestOpponent(p,b);if(to){const x=to.x-b.pos.x,z=to.z-b.pos.z,d=Math.hypot(x,z)||1,speed=clamp(b.speed,26,165),time=d/speed;b.vel.set(x/time,clamp((to.y+1.2-b.pos.y+6.5*time*time)/time,-11,12),z/time);b.spin=0;b.flickTo=to.id;b.flickTTL=clamp(time+.22,.24,1.4);p.yaw=Math.atan2(x,z);this.emit('flick',b.pos.x,b.pos.y,b.pos.z,p.id,to.id,'Charged flick')}}
    this.topRally=Math.max(this.topRally,b.hits);if(p.power<=0)p.clout=clamp(p.clout+(roster[p.seat.char].stats[3]-6)*.009,0,1)
    if(p.power>0&&p.seat.char<3)b.heat=1.5
    if(p.seat.gear===5&&crit&&shot==='swing'){b.heat=1.7;this.emit('meteor',b.pos.x,b.pos.y,b.pos.z,p.id,174)}
    if(b.kind==='casserole'&&!b.mini&&shot==='swing'&&(crit||p.swingPower>.32)){
      b.mini=true;for(const sign of [-1,1]){const child=this.spawn('casserole',b.pos.x,b.pos.y,b.pos.z,b.vel.x+sign*6,b.vel.y+2,b.vel.z-sign*3,Math.max(.5,b.fuse*.8));if(child){child.rallyId=b.rallyId;child.fuseCredit=b.fuseCredit;child.owner=p.id;child.mini=true;child.hits=b.hits;child.lock=.24}}
    }
  }
  protected demolish(prop:Property,owner:number){
    if(!prop.alive||!prop.def.destructible)return
    prop.alive=false;this.destroyed++;if(prop.body){this.physics.removeBody(prop.body);prop.body=null}
    const fine=prop.def.fineValue??200,p=this.players[owner];if(p){p.stat.damage+=fine;if(p.power<=0)p.clout=clamp(p.clout+.07,0,1)}
    this.emit('property',prop.x,prop.y+1,prop.z,owner,fine,prop.def.prefab)
    if(prop.def.chainExplosion){this.emit('chain',prop.x,.7,prop.z,owner,6);for(const other of this.props)if(other.alive&&Math.hypot(prop.x-other.x,prop.z-other.z)<6)this.demolish(other,owner)}
  }
  protected onBlast(b:Ball,r:number){
    for(const prop of this.props)if(prop.alive&&Math.hypot(prop.x-b.pos.x,prop.z-b.pos.z)<r)this.demolish(prop,b.owner)
    const owner=this.players[b.owner];if(owner)owner.stat.biggest=Math.max(owner.stat.biggest,r)
    for(const p of this.players){if(!p.alive||p.id===b.owner||p.dash>.11||p.hitUntil>this.elapsed||p.lastBlastRally===b.rallyId)continue
      if(Math.hypot(p.x-b.pos.x,p.z-b.pos.z)>r||this.absorbBlast(p))continue
      p.lives--;p.lastBlastRally=b.rallyId;p.hitUntil=this.elapsed+1.15;p.stat.violations++;this.fling(p,b.pos.x,b.pos.z);this.emit('violation',p.x,p.y+1,p.z,p.id,450)
      if(p.lives<=0){p.alive=false;this.emit('eliminated',p.x,p.y,p.z,p.id)}
    }
    this.emit('ruling',b.pos.x,1,b.pos.z,b.owner,b.hits,b.impactBurst?'Hard tank impact':this.curfew?'Curfew fuse':'Fuse expired')
    let last=-1,side=-1,opposition=false
    for(const p of this.players)if(p.alive){last=p.id;if(side<0)side=this.team(p);else if(side!==this.team(p))opposition=true}
    if(!opposition){this.end(last<0?Math.max(0,b.owner):last);return}
    let dest=this.serveTo;for(let i=0;i<this.players.length;i++){dest=(dest+1)%this.players.length;if(this.players[dest].alive)break}this.serveTo=dest
  }
}
