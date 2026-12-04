import { Body, Box, ContactMaterial, Material, Plane, Sphere, Vec3, World, SAPBroadphase } from 'cannon-es'
import { clamp, command, DT, fuseRate, generator, mph, stats, type Arena, type Command, type GameEvent, type Options, type Payload, type PropDef, type Seat, type Shot } from './types'
export const FEEL={ run:11, dash:21, coyote:.12, buffer:.15, chargeTime:.25, whackStun:.45, stunGrace:2.5, reach:2.6, vertical:.4, low:22, high:174, minStop:.045, maxStop:.28, critical:.05, magnus:1.8, radius:6.5 }
export class Player {
  x:number; z:number; y=0; px:number; pz:number; py=0; vy=0; yaw:number; aimX=0; aimZ=-1
  charge=0; swingPower=0; swing=0; buffer=0; shot:Shot='swing'; swingAge=0; recovery=0; dash=0; dashCD=0; coyote=.12
  bigSwing=0;rush=0;mitt=0;hitUntil=0;lastBlastRally=-1;dizzy=0;dizzyCD=0;safe=false; alive=true; lives=3; clout=0; power=0; zoned=0; stun=0; grounded=true; rag:Body
  swingContacts=0; whackWindow=0; dizzyLength=0
  get windup(){return clamp(this.charge/FEEL.chargeTime,0,1)}
  get flickReady(){return this.charge>=FEEL.chargeTime}
  stat=stats(); input=command()
  constructor(public id:number, public seat:Seat, x:number,z:number,yaw:number) {
    this.px=this.x=x;this.pz=this.z=z;this.yaw=yaw;this.aimX=Math.sin(yaw);this.aimZ=Math.cos(yaw)
    this.rag=new Body({mass:1,shape:new Sphere(.53),collisionFilterGroup:4,collisionFilterMask:0,linearDamping:.12})
    this.rag.sleep()
  }
}
export class Ball {
  active=false;aimedAt=-1;chaser=-1;fuseCredit=1.6;rallyId=0;rimBanks=0;looseBanks=0;impact=0;impactBurst=false; kind:Payload='russet'; fuse=0; owner=-1; hits=0; spin=0; lock=0; heat=0; tick=0; age=0; bounceCD=0; mini=false
  soft=0;bankCooldown=0;flickTo=-1;flickTTL=0;before=new Vec3();prev=new Vec3(); from=new Vec3(); body:Body
  constructor(material:Material){this.body=new Body({mass:1,shape:new Sphere(.46),material,linearDamping:0,angularDamping:.1,collisionFilterGroup:2,collisionFilterMask:1});this.body.position.set(0,-60,0);this.body.sleep()}
  get pos(){return this.body.position} get vel(){return this.body.velocity}
  get speed(){return this.vel.length()}
}
export class Property {
  alive=true; x:number; y:number; z:number; px:number; pz:number; body:Body|null=null
  constructor(public def:PropDef){[this.x,this.y,this.z]=def.pos;this.px=this.x;this.pz=this.z}
}
export class SimulationWorld {
  arena:Arena; physics=new World({gravity:new Vec3(0,-13,0),allowSleep:true})
  material=new Material(); ground=new Material(); players:Player[]=[]; balls:Ball[]=[]; props:Property[]=[]
  random:()=>number; elapsed=0; frame=0; clock=120; freeze=0; stopLength=0; serveIn=.65; serveTo=0
  finished=false; winner=-1; curfew=false; nextBall=0; events:GameEvent[]=[]; serial=0; rallies:number[]=[]
  protected eventCursor=0; protected tmp=new Vec3()
  constructor(public options:Options){
    this.arena=options.arena;this.random=generator(options.seed)
    this.physics.broadphase=new SAPBroadphase(this.physics)
    this.physics.addContactMaterial(new ContactMaterial(this.material,this.ground,{friction:0,restitution:.84}))
    this.physics.defaultContactMaterial.friction=.15
    const floor=new Body({type:Body.STATIC,shape:new Plane(),material:this.ground,collisionFilterGroup:1})
    floor.quaternion.setFromEuler(-Math.PI/2,0,0);this.physics.addBody(floor)
    const {width:w,length:l}=this.arena.bounds
    if(this.arena.mode!=='launch'&&!this.arena.bounds.radius){
      this.box(-w/2-.5,15,0,.5,15,l/2+1);this.box(w/2+.5,15,0,.5,15,l/2+1)
      this.box(0,15,-l/2-.5,w/2,15,.5);this.box(0,15,l/2+.5,w/2,15,.5)
    }
    options.seats.forEach((s,i)=>{const a=this.arena.spawns[i%this.arena.spawns.length];const p=new Player(i,s,a.pos[0],a.pos[2],a.yaw);this.players.push(p);this.physics.addBody(p.rag)})
    for(let i=0;i<10;i++){const b=new Ball(this.material);this.balls.push(b);this.physics.addBody(b.body)}
    for(let i=0;i<96;i++)this.events.push({serial:0,type:'',x:0,y:0,z:0,who:-1,value:0,detail:''})
  }
  box(x:number,y:number,z:number,rx:number,ry:number,rz:number){
    const b=new Body({type:Body.STATIC,shape:new Box(new Vec3(rx,ry,rz)),material:this.ground,collisionFilterGroup:1});b.position.set(x,y,z);this.physics.addBody(b);return b
  }
  emit(type:string,x:number,y:number,z:number,who=-1,value=0,detail=''){
    const e=this.events[this.eventCursor++%this.events.length];e.serial=++this.serial;e.type=type;e.x=x;e.y=y;e.z=z;e.who=who;e.value=value;e.detail=detail
  }
  event(n:number){return this.events[(n-1)%this.events.length]}
  spawn(kind:Payload,x:number,y:number,z:number,vx:number,vy:number,vz:number,fuse:number){
    const b=this.balls.find(v=>!v.active);if(!b)return
    b.active=true;b.aimedAt=-1;b.chaser=-1;b.fuseCredit=1.6;b.rallyId=++this.nextBall;b.rimBanks=0;b.looseBanks=0;b.impact=0;b.impactBurst=false;b.soft=0;b.bankCooldown=0;b.flickTo=-1;b.flickTTL=0;b.kind=kind;b.owner=-1;b.hits=0;b.spin=0;b.lock=0;b.heat=0;b.age=0;b.bounceCD=0;b.mini=false;b.tick=0;b.fuse=fuse
    b.pos.set(x,y,z);b.prev.copy(b.pos);b.from.copy(b.pos);b.vel.set(vx,vy,vz);b.body.angularVelocity.set(0,0,0);b.body.force.setZero();b.body.wakeUp();b.body.aabbNeedsUpdate=true
    this.emit('serve',x,y,z,-1,0,kind);return b
  }
  retire(b:Ball){b.active=false;b.pos.set(0,-60,0);b.vel.setZero();b.body.sleep();b.body.aabbNeedsUpdate=true}
  serve(){
    const p=this.players[this.serveTo]??this.players[0];const speed=this.options.practiceSpeed??FEEL.low
    const d=Math.min(13,this.arena.bounds.length*.42),sz=p.z>0?-1:1
    const n=Math.hypot(p.x,p.z),round=!!this.arena.bounds.radius&&n>.5
    const x=round?p.x/n:0,z=round?p.z/n:-sz
    this.spawn('russet',p.x-x*d,1.65,p.z-z*d,x*speed,d/speed*6.5,z*speed,this.arena.modeConfig.defaultFuseSec??7.5)
  }
  protected beforeStep(){if((this.serveIn-=DT)<=0&&!this.balls.some(b=>b.active)){this.serve();this.serveIn=.8}}
  protected afterStep(){}
  protected afterMovement(){}
  protected playerContacts(){}
  protected runStat(_p:Player){return 1}
  protected powerStat(_p:Player){return 1}
  protected curveStat(_p:Player){return 1}
  protected target(_p:Player):{x:number;z:number}|undefined{return undefined}
  protected performSpecial(_p:Player){}
  protected onContact(_p:Player,_b:Ball,_shot:Shot,_crit:boolean){}
  protected onBlast(_b:Ball,_radius:number){}
  protected ballRules(_b:Ball){}
  protected afterStrikes(_b:Ball){}
  protected terrain(_p:Player){return 1}
  step(){
    if(this.finished)return
    this.frame++
    if(this.freeze>0){this.freeze=Math.max(0,this.freeze-DT);return}
    this.elapsed+=DT;this.beforeStep()
    for(const p of this.players)this.move(p)
    this.afterMovement()
    for(const b of this.balls)if(b.active){
      b.impact=0;b.prev.copy(b.pos);b.from.copy(b.pos);b.before.copy(b.vel);b.bankCooldown=Math.max(0,b.bankCooldown-DT);b.age+=DT;if(b.soft>0){b.soft-=DT;const drag=b.pos.y<.80?.86:.97;b.vel.x*=drag;b.vel.z*=drag}b.lock=Math.max(0,b.lock-DT);b.bounceCD-=DT
      const k=b.spin*FEEL.magnus*DT, vx=b.vel.x;b.vel.x+=b.vel.z*k;b.vel.z-=vx*k;b.spin*=.989
    }
    this.physics.step(DT)
    for(const b of this.balls)if(b.active){
      this.ballRules(b)
      for(const p of this.players){if(!b.active||!p.alive||p.buffer<=0||b.lock>0)continue;this.tryHit(p,b)}
      if(!b.active)continue
      this.afterStrikes(b)
      if(this.arena.mode!=='hot'||b.age>=.9||b.hits>0)b.fuse-=DT*fuseRate(b.hits)
      if(b.fuse<b.tick||b.tick===0){b.tick=b.fuse-clamp(b.fuse*.12,.075,.63);this.emit('tick',b.pos.x,b.pos.y,b.pos.z,b.owner,b.fuse)}
      if(b.fuse<=0)this.blast(b)
    }
    this.playerContacts()
    this.afterStep()
  }
  move(p:Player){
    p.bigSwing=Math.max(0,p.bigSwing-DT);p.rush=Math.max(0,p.rush-DT);p.mitt=Math.max(0,p.mitt-DT)
    p.whackWindow=Math.max(0,p.whackWindow-DT);p.dizzyCD=Math.max(0,p.dizzyCD-DT)
    p.px=p.x;p.py=p.y;p.pz=p.z;p.swing=Math.max(0,p.swing-DT);p.buffer=Math.max(0,p.buffer-DT);p.swingAge+=DT
    p.recovery=Math.max(0,p.recovery-DT);p.dashCD=Math.max(0,p.dashCD-DT);p.dash=Math.max(0,p.dash-DT);p.power=Math.max(0,p.power-DT);p.zoned=Math.max(0,p.zoned-DT)
    if(p.stun>0){p.stun-=DT;p.x=p.rag.position.x;p.z=p.rag.position.z;p.y=Math.max(0,p.rag.position.y-.55);if(p.stun<=0){p.rag.sleep();p.rag.collisionFilterMask=0;p.y=0}return}
    if(p.dizzy>0){p.dizzy=Math.max(0,p.dizzy-DT);p.charge=p.buffer=p.swing=0;return}
    if(!p.alive)return
    const c=p.input;const mag=Math.hypot(c.x,c.z)
    if(mag>.14){p.aimX=c.x/Math.max(mag,1e-6);p.aimZ=c.z/Math.max(mag,1e-6);p.yaw=Math.atan2(p.aimX,p.aimZ)}
    if(c.dash&&p.dashCD<=0){p.dash=.19;p.dashCD=1.2;p.stat.dodges++;this.emit('dash',p.x,p.y,p.z,p.id)}
    const terrain=this.terrain(p);const run=FEEL.run*(p.rush>0?1.4:1)*this.runStat(p)*terrain*(p.zoned>0?.65:1)*(p.flickReady?.78:1)
    const speed=p.dash>0?FEEL.dash:run*Math.min(1,mag)
    const w=this.arena.bounds.width/2-.7,l=this.arena.bounds.length/2-.7
    p.x=clamp(p.x+p.aimX*speed*DT,-w,w);p.z=clamp(p.z+p.aimZ*speed*DT,-l,l)
    p.grounded=p.y<=.01;p.coyote=p.grounded?FEEL.coyote:Math.max(0,p.coyote-DT)
    if(c.jump&&p.coyote>0){p.vy=7;p.coyote=0;p.y=.02}
    p.y=Math.max(0,p.y+p.vy*DT);p.vy=p.y===0?0:p.vy-19*DT
    if(c.special&&p.clout>=1&&p.power<=0)this.performSpecial(p)
    if(c.hold){const next=p.charge+DT;p.charge=next>=FEEL.chargeTime-1e-9?FEEL.chargeTime:next}
    if((c.swing||c.bunt)&&p.recovery<=0){p.shot=c.bunt?'bunt':'swing';p.swingContacts=0;p.whackWindow=c.bunt?0:FEEL.buffer;p.buffer=FEEL.buffer;p.swingAge=0;p.swing=.32;p.recovery=p.seat.gear===1?.26:p.seat.gear===2?.38:.3;this.emit('whiff',p.x,p.y+1,p.z,p.id)}
    else if(!c.hold&&p.buffer===0)p.charge=0
  }
  tryHit(p:Player,b:Ball){
    const v=b.vel;const speed2=v.lengthSquared();const dx=p.x-b.pos.x,dz=p.z-b.pos.z
    const time=speed2>.1?(dx*v.x+dz*v.z)/speed2:0
    const reach=FEEL.reach*(p.bigSwing>0?1.55:1)*(p.zoned>0?.65:1)
    const t=clamp(time,-DT,0);const ax=dx-v.x*t,az=dz-v.z*t
    if(ax*ax+az*az>reach*reach||b.pos.y>p.y+2.65+FEEL.vertical+(p.bigSwing>0?.38:0)||b.pos.y<p.y-.4)return
    if(p.dash<=0&&Math.hypot(p.input.aimX,p.input.aimZ)>.2&&ax*p.aimX+az*p.aimZ>reach*.96)return
    const sweet=p.seat.gear===5?1/60:FEEL.critical
    const onTime=Math.abs(time+p.swingAge)<=sweet
    const crit=p.seat.gear===5?onTime&&b.speed>=8&&ax*ax+az*az<1.4**2:onTime||(p.power>0&&p.seat.char<3)
    this.hit(p,b,p.shot,crit)
  }
  hit(p:Player,b:Ball,shot:Shot,crit:boolean){
    const old=b.speed, power=p.windup*1.2, gear=p.seat.gear, c=p.input
    b.flickTo=-1;b.rimBanks=0;b.looseBanks=0;p.shot=shot;p.swing=shot==='bunt'?.22:.192
    const rival=this.target(p);let ax=c.aimX,az=c.aimZ
    if(Math.hypot(ax,az)<.12){if(Math.hypot(c.x,c.z)>.2){ax=p.aimX;az=p.aimZ}else if(rival){ax=rival.x-b.pos.x;az=rival.z-b.pos.z}else{ax=p.aimX;az=p.aimZ}}
    const norm=Math.hypot(ax,az)||1;ax/=norm;az/=norm;p.yaw=Math.atan2(ax,az)
    let speed=clamp((Math.max(FEEL.low,old)*1.105+2+power*8)*this.powerStat(p)*(crit?1.35:1),22,FEEL.high)
    const distance=rival?Math.max(2,Math.hypot(rival.x-b.pos.x,rival.z-b.pos.z)):9
    const level=clamp((1.25-b.pos.y+6.5*(distance/speed)**2)/distance,-.18,.29)
    let lift=gear===3&&power>.6?.33:level
    if(gear===5){speed=crit?FEEL.high:Math.max(7,old);if(!crit&&shot==='swing')lift=-.09}
    if(gear===1)speed*=.96
    if(p.bigSwing>0&&shot!=='bunt')speed=Math.min(FEEL.high,speed*1.24)
    if(shot==='bunt'){speed=Math.max(2.7,old*.15);lift=.12;p.stat.bunts++}
    const flat=speed*Math.sqrt(1-lift*lift);b.vel.set(ax*flat,speed*lift,az*flat);b.soft=shot==='bunt'?1.9:0
    const curveRequested=p.seat.bot||Math.hypot(c.aimX,c.aimZ)>.2
    b.spin=curveRequested?(c.x*az-c.z*ax)*(.42+power)*this.curveStat(p)*(gear===1?1.4:1):0
    b.pos.y=clamp(b.pos.y,p.y+.7,p.y+2.5);b.body.wakeUp();b.owner=p.id;b.hits++;b.lock=.12;b.heat=crit?1:.45
    if(crit){const extra=this.arena.mode==='hot'?Math.min(.8,b.fuseCredit):.8;b.fuse+=extra;b.fuseCredit=Math.max(0,b.fuseCredit-extra)}
    if(gear===2&&crit)b.fuse=Math.max(.22,b.fuse-.5)
    if(gear===5&&crit)p.recovery=Math.max(p.recovery,.49)
    p.swingPower=power;p.buffer=0;p.charge=0;p.stat.hits++;p.stat.crits+=crit?1:0;p.stat.peak=Math.max(p.stat.peak,mph(speed));if(p.power<=0)p.clout=clamp(p.clout+(crit?.28:.16),0,1)
    this.freeze=this.stopLength=FEEL.minStop+(FEEL.maxStop-FEEL.minStop)*clamp((speed-22)/138,0,1)
    this.emit(shot==='bunt'?'bunt':crit?'crit':'hit',b.pos.x,b.pos.y,b.pos.z,p.id,mph(speed),b.kind)
    this.onContact(p,b,shot,crit)
  }
  blast(b:Ball){
    const r=(b.kind==='pot'||b.kind==='tank'?11:FEEL.radius)*(b.mini?.55:1)*(b.heat>1.1?1.4:1)
    this.emit('blast',b.pos.x,Math.max(.4,b.pos.y),b.pos.z,b.owner,r,b.kind);this.rallies.push(b.hits)
    this.onBlast(b,r);this.retire(b);this.serveIn=.85
  }
  fling(p:Player,x:number,z:number){
    const dx=p.x-x,dz=p.z-z,n=Math.hypot(dx,dz)||1;p.dizzy=0;p.whackWindow=p.charge=p.buffer=0;p.stun=1;p.rag.position.set(p.x,1+p.y,p.z);p.rag.velocity.set(dx/n*8,7.3,dz/n*8);p.rag.angularVelocity.set(4,1,-3);p.rag.collisionFilterMask=1;p.rag.wakeUp()
  }
}
