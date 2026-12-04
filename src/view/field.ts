import * as T from 'three'
import { actor, COLORS, gearModel, payloadModel } from './cast'
import { Builder, model, propModel } from './kit'
import { texture } from './textures'
import { culdesac } from './culdesac'
import { VenueSet } from './venues'
import { PickupDisplay } from './powerups'
import { Match } from '../sim/match'
import { Impacts } from './impacts'
import { Cues, outline, type CueStyle } from './cues'
import { clamp, generator, type GameEvent, type Payload } from '../sim/types'
import type { Player, SimulationWorld } from '../sim/SimulationWorld'
const obj=new T.Object3D(),vec=new T.Vector3(),aim=new T.Vector3(),look=new T.Vector3()
const lerp=T.MathUtils.lerp
const projected=new T.Vector3(),dolly=new T.Vector3()
type Place={x:number;y:number;z:number;yaw?:number;s?:number;i?:number}
class Batch{
 meshes:T.InstancedMesh[]=[]
 constructor(parent:T.Object3D,template:T.Group,public places:Place[]){
   for(const piece of template.children as T.Mesh[]){const m=new T.InstancedMesh(piece.geometry,piece.material,places.length);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;this.meshes.push(m);parent.add(m)}
   places.forEach((p,i)=>this.set(i,p.x,p.y,p.z,p.yaw??0,p.s??1))
 }
 set(i:number,x:number,y:number,z:number,yaw:number,s:number){obj.position.set(x,y,z);obj.rotation.set(0,yaw,0);obj.scale.setScalar(s);obj.updateMatrix();for(const m of this.meshes){m.setMatrixAt(i,obj.matrix);m.instanceMatrix.needsUpdate=true}}
}
const payloadTypes:Payload[]=['russet','soda','pot','tank','casserole']
const effectsColor=['#ffe75d','#fff5cb','#ed6135','#a86e45','#78c7b1']
export class Field {
 renderer:T.WebGLRenderer;scene=new T.Scene();stage=new T.Group();camera=new T.PerspectiveCamera(38,1,.1,520)
 private humanViews:Player[]=[]
 private groundShadow=new T.MeshBasicMaterial({map:texture('shadow'),transparent:true,depthWrite:false,opacity:.75})
 private shadowPlane=new T.PlaneGeometry(1,1)
 private landingGeometry=new T.RingGeometry(.865,1.015,48)
 private landingColors=['#fff347','#ff4429'].map(color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.89,depthWrite:false}))
 private floorTextures:T.Texture[]=[]
 players:ReturnType<typeof actor>[]=[]; balls:T.Group[][]=[]; rings:T.Mesh[]=[]; shades:T.Mesh[]=[]; uniforms:T.Mesh[]=[]; arcs:T.Mesh[]=[]; labels:HTMLDivElement[]=[]
 batches:Batch[]=[]; propertySlots:{batch:Batch;index:number;visible:boolean}[]=[];perimeter:{batch:Batch;index:number;broken:boolean}[]=[];crowd?:Batch;trail:T.InstancedMesh;chunks:T.InstancedMesh;scars:T.InstancedMesh
 particles=Array.from({length:150},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,max:1,size:1,color:0}));poolHead=0;scarHead=0;trailHead=0;trails=Array.from({length:80},()=>({x:0,y:0,z:0,life:0,hot:false}))
 target=new T.Vector3();center=new T.Vector3();shake=0;shakeLevel=.6;flash=0;duck=0;last=0;time=0;sample=0;split=false;attract=false;lookHero?:ReturnType<typeof actor>
 width=0;height=0;ratio=1;fps=60;lastRender=0;mode='hot';slowFrames=0;ready=false;sun:T.DirectionalLight
 private powerItems?:PickupDisplay
 private regularArc=new T.RingGeometry(2.36,2.60,32,1,-1.36,2.72)
 private poweredArc=new T.RingGeometry(2.36,2.60,38,1,-1.65,3.30)
 private street?:ReturnType<typeof culdesac>
 /** Closest the single-view camera sits on Maple Court. It still backs off to keep every player and the potato in frame. */
 streetView=29
 /** Where the single-view camera sits before it backs off, and how far it has backed off. */
 private rig=new T.Vector3();private back=0
 cue:CueStyle='rally';cues?:Cues;private hulls:T.Mesh[]=[];flashes:T.MeshBasicMaterial[]=[];private tagNames:string[]=[]
 /** Per player id: the labels a tag prints for that player's swing and bunt, and an optional shot hint ('flick' or 'bunt'). */
 keys:{swing:string;bunt:string}[]=[];hints:string[]=[]
 private tagSets:HTMLDivElement[][]=[];private popSets:HTMLDivElement[][]=[];private popHead=0
 private pops=Array.from({length:10},()=>({x:0,y:0,z:0,who:-1,life:0,max:1,text:'',kind:''}))
 impacts=new Impacts();venue?:VenueSet; shadowTick=0; private tempMaterials:T.Material[]=[];private tempGeometry:T.BufferGeometry[]=[]
 constructor(public canvas:HTMLCanvasElement,public layer:HTMLElement){
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});const r=this.renderer
  r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
  this.scene.background=new T.Color('#bce5ee');this.scene.fog=new T.FogExp2('#dceff7',.0035);this.scene.add(new T.HemisphereLight('#bce8ff','#587a42',.85))
  const sun=this.sun=new T.DirectionalLight('#fff3d6',1.55);sun.position.set(24,38,18);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-33,right:33,top:30,bottom:-30,far:120});sun.shadow.normalBias=.045;sun.shadow.bias=-.0003;this.scene.add(sun,sun.target)
  const rim=new T.DirectionalLight('#9edbff',.4);rim.position.set(-16,20,-17);this.scene.add(rim,this.stage)
  this.chunks=this.instances(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),this.particles.length)
  this.trail=this.instances(new T.SphereGeometry(.45,6,4),new T.MeshBasicMaterial({transparent:true,opacity:.77,depthWrite:false}),this.trails.length)
  this.scars=this.instances(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:texture('crater'),transparent:true,depthWrite:false}),24)
  this.scene.add(this.chunks,this.trail,this.scars,this.impacts.group)
 }
 instances(g:T.BufferGeometry,m:T.Material,n:number){const mesh=new T.InstancedMesh(g,m,n);mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);return mesh}
 floor(geo:T.BufferGeometry,color:string,map:string|null,x:number,y:number,z:number,rx=-Math.PI/2,repeats=1){
  let tex=map?texture(map):null;if(tex&&repeats!==1){tex=tex.clone();tex.repeat.set(repeats,repeats);tex.needsUpdate=true;this.floorTextures.push(tex)}
  const m=new T.MeshStandardMaterial({color,map:tex,roughness:.96});const mesh=new T.Mesh(geo,m);mesh.receiveShadow=true;mesh.position.set(x,y,z);mesh.rotation.x=rx;this.stage.add(mesh);this.tempGeometry.push(geo);this.tempMaterials.push(m);return mesh
 }
 circle(rad:number,color:string,thick=.055){const g=new T.RingGeometry(rad-thick,rad+thick,48),m=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.89,depthWrite:false});const a=new T.Mesh(g,m);a.rotation.x=-Math.PI/2;this.stage.add(a);this.tempGeometry.push(g);this.tempMaterials.push(m);return a}
 shadow(size:number){const mesh=new T.Mesh(this.shadowPlane,this.groundShadow);mesh.rotation.x=-Math.PI/2;mesh.scale.setScalar(size);this.stage.add(mesh);return mesh}
 load(w:SimulationWorld,attract=false){
  for(const texture of this.floorTextures)texture.dispose();this.floorTextures.length=0;this.humanViews=w.players.filter(p=>!p.seat.bot)
  for(const batch of this.batches)for(const m of batch.meshes)m.dispose()
  for(const m of this.tempMaterials)m.dispose();for(const g of this.tempGeometry)g.dispose();this.tempGeometry.length=this.tempMaterials.length=0
  this.impacts.reset();this.cues?.dispose();this.cues=undefined;this.hulls=[];this.flashes=[];this.tagNames=[];this.tagSets=[];this.popSets=[];this.hints=[];for(const q of this.pops)q.life=0;this.street?.dispose();this.street=undefined;this.venue?.dispose();this.stage.clear();this.powerItems=undefined;this.layer.replaceChildren();this.labels=[];this.players=[];this.arcs=[];this.balls=[];this.rings=[];this.shades=[];this.uniforms=[];this.batches=[];this.perimeter=[];this.propertySlots=[];this.attract=attract;this.lookHero=undefined
  this.mode=w.arena.mode;this.last=w.serial;this.ready=false;this.chunks.count=this.scars.count=this.trail.count=this.scarHead=0;for(const p of this.particles)p.life=0;for(const t of this.trails)t.life=0
  const night=w.arena.theme==='night'||w.arena.theme==='drivein';this.scene.background=new T.Color(night?'#3c576e':'#b6dfe8');this.sun.color.set(night?'#ffd0a6':'#fff3d6');this.sun.intensity=night?.63:1.55;this.renderer.toneMappingExposure=night?.96:1.15
  const {width:ww,length:ll}=w.arena.bounds,hw=ww/2,hl=ll/2,rng=generator(128+w.arena.id.length)
  this.floor(new T.PlaneGeometry(460,460),'#e2ddba','lawn',0,-.08,0,-Math.PI/2,20)
  const isStreet=w.arena.theme==='maple'
  if(isStreet){this.street=culdesac();this.stage.add(this.street.root)}
  else this.floor(new T.PlaneGeometry(ww,ll),night?'#a0c0ad':'#eff5cd','lawn',0,0,0,-Math.PI/2,3)
  if(['parade','mall','drivein','outlet','lot','tennis','diamond','pool'].includes(w.arena.theme)){
    const disk=w.arena.theme==='diamond';const paving=w.arena.theme==='diamond'?'#b87c54':w.arena.theme==='tennis'?'#498f83':w.arena.theme==='pool'?'#ddcfb4':w.arena.theme==='lot'?'#b5a384':'#eeeeef'
    this.floor(disk?new T.CircleGeometry(hw*.66,72):new T.PlaneGeometry(ww*.91,ll*.81),paving,w.arena.theme==='pool'?null:['tennis','diamond','lot'].includes(w.arena.theme)?null:'asphalt',0,.018,0,-Math.PI/2,disk?1:2)

  }
  const sets=new Map<string,{kind:string;variant:number;places:Place[]}>()
  const put=(kind:string,x:number,y:number,z:number,yaw=0,s=1,variant=0,i=-1)=>{const key=kind+':'+variant;let group=sets.get(key);if(!group){group={kind,variant,places:[]};sets.set(key,group)}group.places.push({x,y,z,yaw,s,i})}
  if(!isStreet){
  for(let x=-hw+1.1;x<hw;x+=2.48){put(w.arena.theme==='tennis'?'chainlink':'fence',x,0,-hl-.35);if(Math.abs(x)>3)put('fence',x,-.44,hl+.45)}
  for(let z=-hl+1;z<hl;z+=2.48){put(w.arena.theme==='tennis'?'chainlink':'fence',-hw-.35,0,z,Math.PI/2);put(w.arena.theme==='tennis'?'chainlink':'fence',hw+.35,0,z,Math.PI/2)}
  const backdrop=['mall','parade','outlet'].includes(w.arena.theme)?'stripshop':w.arena.theme==='trailer'?'trailerhome':w.arena.theme==='golf'?'clubhouse':'house'
  if(w.arena.theme==='drivein')put('movieframe',0,0,-11.5)
  for(let i=-3;i<=3;i++){put(backdrop,i*8.2-.45,0,-hl-7.3-(i%2),.04*Math.sin(i),1,i+3);put('tree',i*8.2+3.1,0,-hl-6-(i%2)*2,i,1+rng()*.22,(i+3)%3)}
  for(const side of [-1,1])for(let j=-1;j<=1;j++){put(backdrop,side*(hw+8),0,j*9,-side*Math.PI/2,.91,(j+2+(side+1))%6);put('tree',side*(hw+5.5),0,j*9+4,j,1.15,j+1)}
  for(let i=-4;i<=4;i++)put('tree',i*8,0,-hl-19-rng()*6,i,1.58+rng()*.4,(i+4)%3)
  for(let i=0;i<4;i++)put('sign',(-.78+i*.51)*hw,0,-hl+1.0,0,1,(i+w.arena.id.length)%8)
  }
  for(let i=0;i<w.props.length;i++){const q=w.props[i];put(q.def.prefab==='fence'&&w.arena.theme==='tennis'?'chainlink':q.def.prefab,q.x,q.y,q.z,q.def.yaw??0,w.arena.theme==='pool'&&q.def.prefab==='pool'?2:1,i%3,i)}
  const flora=model('tufts',b=>{for(let i=0;i<5;i++)b.add('cone',(i%3)*.09,.1,Math.sin(i)*.13,.10,.23+i*.025,.1,'#6dad53',0,0,Math.sin(i)*.28)})
  const small:Place[]=[];for(let i=0;i<(isStreet?0:235);i++){const x=(rng()-.5)*ww,z=(rng()-.5)*ll;if(Math.hypot(x,z)>hw*.67&&!(w.arena.mode==='launch'&&Math.abs(Math.abs(x)-12)<7)&&(!['pool','lot','tennis','mall','outlet','drivein','parade'].includes(w.arena.theme)||Math.abs(x)>hw*.93||Math.abs(z)>hl*.85))small.push({x,y:0,z,yaw:rng()*6.2,s:.7+rng()})}this.batches.push(new Batch(this.stage,flora,small))
  for(const item of sets.values()){const batch=new Batch(this.stage,propModel(item.kind,item.variant),item.places);this.batches.push(batch);item.places.forEach((p,i)=>{if((p.i??-1)>=0)this.propertySlots[p.i!]={batch,index:i,visible:true};else if(item.kind==='fence'&&p.z<hl+.5&&(w.arena.mode==='hot'||w.arena.mode==='yard'))this.perimeter.push({batch,index:i,broken:false})})}
  const people=model('fans',b=>{b.box(0,.65,0,.59,.7,.42,'#e6a948');b.ball(0,1.28,0,.51,.55,.49,'#c99772');b.box(0,1.55,0,.55,.13,.49,'#625247');b.box(0,1.36,.24,.34,.08,.035,'#483d39');b.beam(.24,.9,0,.36,.96,.26,.13,'#ca9673');b.tube(.35,1.01,.28,.17,.24,'#e6e1bb')})
  const crowd:Place[]=[];if(isStreet){for(let i=0;i<8;i++){const a=(61+i*34)*Math.PI/180;crowd.push({x:Math.sin(a)*16.85,y:0,z:Math.cos(a)*16.85,yaw:a+Math.PI,s:1})}}else for(let i=0;i<17;i++)crowd.push({x:-hw+1.8+i*(ww-3.6)/16,y:.6+rng()*.22,z:-hl-.94,yaw:rng()*.35-.16,s:1+rng()*.23})
  this.crowd=new Batch(this.stage,people,crowd);this.batches.push(this.crowd)
  for(const p of w.players){const a=actor(p.seat.char,p.seat.gear);this.stage.add(a.root);this.players.push(a);this.shades.push(this.shadow(1.95));this.uniforms.push(this.circle(.83,COLORS[p.id],.095))
    const ar=new T.Mesh(this.regularArc,new T.MeshBasicMaterial({color:'#ffe556',side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));ar.rotation.x=-Math.PI/2;this.stage.add(ar);this.arcs.push(ar);this.tempMaterials.push(ar.material)
    const l=document.createElement('div');l.className='world-tag';l.textContent=p.seat.bot?'CPU '+(p.id+1):'P'+(p.id+1);this.tagNames.push(l.textContent);this.layer.append(l);this.labels.push(l)
  }
  for(let i=0;i<w.balls.length;i++){const models=payloadTypes.map(k=>payloadModel(k).clone());const flash=new T.MeshBasicMaterial({color:'#ff2a12',transparent:true,opacity:0,depthWrite:false});this.flashes.push(flash);this.tempMaterials.push(flash);for(const m of models){m.visible=false;this.stage.add(m);this.hulls.push(...outline(m,flash))}this.balls.push(models);const landing=new T.Mesh(this.landingGeometry,this.landingColors[0]);landing.rotation.x=-Math.PI/2;this.stage.add(landing);this.rings.push(landing);this.shades.push(this.shadow(1.65))}
  if(attract){this.lookHero=actor(0,0);this.stage.add(this.lookHero.root);this.lookHero.root.scale.setScalar(2.3);this.lookHero.root.position.set(2.8,.02,2.6);this.lookHero.root.rotation.y=.82}
  if(!attract&&w instanceof Match&&w.pickups.length){this.powerItems=new PickupDisplay(w.pickups);this.stage.add(this.powerItems.root)}
  this.venue=new VenueSet(w,attract);this.stage.add(this.venue.root);this.tagSets=[this.labels];if(!attract){this.cues=new Cues(w);this.stage.add(this.cues.root)}this.resize()
 }
 equip(id:number,gear:number){const a=this.players[id];if(!a)return;const weapon=gearModel(gear).clone();weapon.position.copy(a.weapon.position);weapon.rotation.copy(a.weapon.rotation);a.arm.remove(a.weapon);a.arm.add(weapon);a.weapon=weapon}
 resize(){this.width=innerWidth;this.height=innerHeight;this.ratio=Math.min(devicePixelRatio,1.45);this.renderer.setPixelRatio(this.ratio);this.renderer.setSize(this.width,this.height,false);this.camera.aspect=this.width/this.height;this.camera.updateProjectionMatrix()}
 events(e:GameEvent){
  this.impacts.event(e)
  if(this.cue!=='classic'&&!this.attract)this.callout(e)
  if(e.type==='swat'){
    const big=e.detail==='Big Swing',count=big?8:5
    // A powered whack lands harder than a tap: a ring and a short shake on top of the larger burst.
    if(big&&this.cue!=='classic'){this.impacts.ring(e.x,e.y,e.z,2.1);this.shake=Math.max(this.shake,.3)}
    for(let i=0;i<count;i++){
      const part=this.particles[this.poolHead++%this.particles.length],a=2*Math.PI*i/count+.37
      Object.assign(part,{x:e.x+Math.cos(a)*.12,y:e.y,z:e.z+Math.sin(a)*.12,vx:Math.cos(a)*2.5,vy:2.7+(i%3)*.8,vz:Math.sin(a)*2.5,life:.23,max:.23,size:big?.17:.13,color:big?0:i%2?1:4})
    }
    return
  }
  const boom=e.type==='blast'||e.type==='chain',hit=['crit','hit','bunt','launch','target','bounce'].includes(e.type)
  if(!boom&&!hit&&e.type!=='property'&&e.type!=='special'&&e.type!=='decoy')return
  this.shake=Math.max(this.shake,boom?.77:e.type==='crit'?.52:.19);this.flash=Math.max(this.flash,boom?.8:hit?.35:0)
  if(boom){for(const panel of this.perimeter){if(panel.broken)continue;const p=panel.batch.places[panel.index];if(Math.hypot(p.x-e.x,p.z-e.z)<e.value){panel.broken=true;panel.batch.set(panel.index,p.x,p.y-1.05,p.z,p.yaw??0,.88)}}this.duck=.65;obj.position.set(e.x,.035,e.z);obj.rotation.set(-Math.PI/2,0,0);obj.scale.set(e.value*1.48,e.value*1.48,1);obj.updateMatrix();this.scars.setMatrixAt(this.scarHead++%24,obj.matrix);this.scars.count=Math.min(24,this.scarHead);this.scars.instanceMatrix.needsUpdate=true}
  const count=boom?44:hit?14:18
  for(let i=0;i<count;i++){const item=this.particles[this.poolHead++%this.particles.length],a=i*2.399+e.serial,s=(boom?4.8:2.1)*(1+(i%7)*.16)
    Object.assign(item,{x:e.x,y:e.y,z:e.z,vx:Math.cos(a)*s,vy:1.7+i%9,vz:Math.sin(a)*s,life:boom?.74:.36,max:boom?.74:.36,size:boom?.16+(i%4)*.09:.095,color:e.type==='property'?3:boom?i%4:i%2})}
 }
 render(w:SimulationWorld,alpha:number,dt:number){
  if(this.width!==innerWidth||this.height!==innerHeight)this.resize()
  this.time+=dt;const cued=this.cue!=='classic';this.powerItems?.update(this.time,cued);this.venue?.update(w,this.time);this.impacts.update(dt);this.shadowTick-=dt;if(this.shadowTick<=0){this.renderer.shadowMap.needsUpdate=true;this.shadowTick=.085}this.renderer.shadowMap.autoUpdate=false;if(this.mode==='launch'&&w.balls[0].active){const z=w.balls[0].pos.z;this.sun.target.position.z=z;this.sun.position.z=z+18}else{this.sun.target.position.z=0;this.sun.position.z=18}this.shake*=Math.exp(-dt*9);this.flash*=Math.exp(-dt*10);this.duck=Math.max(0,this.duck-dt)
  while(this.last<w.serial){if(w.serial-this.last>95)this.last=w.serial-95;this.events(w.event(++this.last))}
  for(let i=0;i<w.props.length;i++){const q=w.props[i],slot=this.propertySlots[i];if(slot&&(slot.visible!==q.alive||q.def.motion||q.x!==q.px||q.z!==q.pz)){slot.visible=q.alive;slot.batch.set(slot.index,q.x,q.y,q.z,q.def.yaw??0,q.alive?(slot.batch.places[slot.index].s??1):0);q.px=q.x;q.pz=q.z}}
  for(let i=0;i<w.players.length;i++){
   const p=w.players[i],a=this.players[i],x=lerp(p.px,p.x,alpha),z=lerp(p.pz,p.z,alpha),y=lerp(p.py,p.y,alpha);a.root.position.set(x,y,z);a.root.rotation.y=p.yaw;a.root.visible=!this.attract&&(p.alive||p.stun>0)
   const walking=Math.min(1,Math.hypot(p.x-p.px,p.z-p.pz)*6),swing=1-p.swing/.32,turn=p.swing>0?Math.sin(swing*Math.PI*1.32)*1.95:0
   a.torso.position.y=0;a.swivel.rotation.x=0;a.weapon.rotation.set(.38,0,.75);a.weapon.scale.setScalar(p.bigSwing>0?1.60:1);a.off.rotation.z=0;a.arm.position.z=0;a.off.position.z=0
   a.torso.rotation.z=p.stun>0?Math.sin(p.stun*9)*1.45:0;a.swivel.rotation.y=turn-p.windup*1.08;a.arm.rotation.x=-.36-turn*.64-p.windup*.72;a.arm.rotation.z=.3+turn*.59;a.off.rotation.x=-turn*.55
   a.legs[0].rotation.x=Math.sin(this.time*17)*walking*.69;a.legs[1].rotation.x=-a.legs[0].rotation.x
   if(p.swing>0&&p.stun<=0){const u=clamp(1-p.swing/.32,0,1),crest=Math.sin(u*Math.PI)
    if(p.shot==='bunt'){a.swivel.rotation.y=-.22+crest*.13;a.swivel.rotation.x=.16;a.torso.position.y=-.12;a.arm.rotation.set(-.75,0,.48);a.off.rotation.set(-.85,0,-.62);a.weapon.rotation.set(-.12,0,-1.58);a.arm.position.z=.12+crest*.24;a.off.position.z=.07+crest*.20;a.legs[0].rotation.x=.28;a.legs[1].rotation.x=-.16}
   }
   a.stars.visible=p.dizzy>0&&p.stun<=0
   if(a.stars.visible){const sit=Math.min(1,(p.dizzyLength-p.dizzy)*14,p.dizzy*9);a.root.position.y=y-.63*sit;a.torso.rotation.x=-.17*sit;a.swivel.rotation.y=.1*Math.sin(this.time*9);a.legs[0].rotation.set(-1.29*sit,.13,.14);a.legs[1].rotation.set(-1.42*sit,-.15,-.15);a.arm.rotation.set(.42,0,.26);a.off.rotation.set(.45,0,-.26);a.stars.rotation.y=this.time*4;for(const s of a.stars.children)s.rotation.y=-a.stars.rotation.y-a.root.rotation.y}
   else{a.torso.rotation.x=0;a.legs[0].rotation.y=a.legs[0].rotation.z=a.legs[1].rotation.y=a.legs[1].rotation.z=0}
   this.shades[i].position.set(x,.036,z);this.uniforms[i].position.set(x,.049,z);this.shades[i].visible=this.uniforms[i].visible=a.root.visible
   this.arcs[i].visible=a.root.visible&&(p.charge>.04||p.swing>.035||(!cued&&!p.seat.bot&&w.elapsed<4));this.arcs[i].position.set(x,.078,z);this.arcs[i].rotation.set(-Math.PI/2,0,p.yaw-Math.PI/2);const arc=this.arcs[i];arc.geometry=p.bigSwing>0?this.poweredArc:this.regularArc;arc.scale.setScalar((p.shot==='bunt'&&p.swing>0?.52:1)*(p.bigSwing>0?1.55:1));(arc.material as T.MeshBasicMaterial).color.set(p.swing>0?(p.shot==='bunt'?'#9ce9cc':'#fff183'):p.flickReady?'#adffdf':'#ffea6d')
  }
  if(this.lookHero){const h=this.lookHero;h.swivel.rotation.y=-.45+Math.sin(this.time*.7)*.05;h.arm.rotation.set(-.72,-.32,.34);h.off.rotation.set(-.35,0,-.35);h.torso.position.y=Math.sin(this.time*1.1)*.027}
  for(let i=0;i<w.balls.length;i++){const b=w.balls[i],kind=payloadTypes.indexOf(b.kind),ms=this.balls[i];for(let k=0;k<ms.length;k++)ms[k].visible=b.active&&k===kind&&!this.attract
   const m=ms[kind],ring=this.rings[i],shadow=this.shades[w.players.length+i];shadow.visible=b.active&&!this.attract;ring.visible=shadow.visible&&!cued;if(!b.active)continue
   m.position.set(lerp(b.prev.x,b.pos.x,alpha),lerp(b.prev.y,b.pos.y,alpha),lerp(b.prev.z,b.pos.z,alpha));m.rotation.set(this.time*3.5,this.time*5.2,.42);// Close to the pop the payload itself blinks red and swells, faster as the fuse runs down.
   const hot=cued&&b.fuse<1.8,blink=hot&&Math.sin(this.time*(16+(1.8-Math.max(0,b.fuse))*16))>0;if(this.flashes[i])this.flashes[i].opacity=blink?.8:0
   m.scale.setScalar((b.mini?.67:'shotCount' in w?.72:1.07)*(blink?1.16:1))
   ring.position.set(m.position.x,.055,m.position.z);ring.scale.setScalar(1+Math.sin(this.time*(b.fuse<1?24:7))*.16);ring.material=this.landingColors[Number(b.fuse<1.2)]
   shadow.position.set(m.position.x,.052,m.position.z);if(!this.attract&&b.speed>19&&this.time-this.sample>.023){const t=this.trails[this.trailHead++%this.trails.length];t.x=m.position.x;t.y=m.position.y;t.z=m.position.z;t.life=.23;t.hot=b.speed>46}
  }
  for(const hull of this.hulls)hull.visible=cued;for(const q of this.pops)q.life-=dt;this.cues?.update(w,alpha,this.time,this.cue)
  if(this.time-this.sample>.023)this.sample=this.time
  let used=0;for(const p of this.particles){p.life-=dt;if(p.life<=0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=18*dt;obj.position.set(p.x,Math.max(.04,p.y),p.z);obj.scale.setScalar(p.size*Math.min(1,p.life*5));obj.rotation.set(p.life*5,p.x,1);obj.updateMatrix();this.chunks.setMatrixAt(used,obj.matrix);this.chunks.setColorAt(used++,color.set(effectsColor[p.color]))}this.chunks.count=used;this.chunks.instanceMatrix.needsUpdate=true;if(this.chunks.instanceColor)this.chunks.instanceColor.needsUpdate=true
  used=0;for(const t of this.trails){t.life-=dt;if(t.life<=0)continue;obj.position.set(t.x,t.y,t.z);obj.scale.setScalar(t.life*3.8);obj.updateMatrix();this.trail.setMatrixAt(used,obj.matrix);this.trail.setColorAt(used++,color.set(t.hot?'#fff18c':'#d4f6f4'))}this.trail.count=used;this.trail.instanceMatrix.needsUpdate=true;if(this.trail.instanceColor)this.trail.instanceColor.needsUpdate=true
  if(this.crowd&&this.duck>=0)for(let i=0;i<this.crowd.places.length;i++){const p=this.crowd.places[i];this.crowd.set(i,p.x,p.y-Math.min(1,this.duck*8)*.65,p.z,p.yaw!,p.s!)}
  this.draw(w,dt)
 }
 draw(w:SimulationWorld,dt:number){
  const r=this.renderer,W=this.width,H=this.height,humans=this.humanViews,cued=this.cue!=='classic',count=this.split&&!this.attract&&humans.length>1?humans.length:1
  let minX=0,maxX=0,minZ=0,maxZ=0;for(const p of w.players)if(p.alive){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z)}
  const b=w.balls.find(v=>v.active);if(b&&this.mode!=='launch'){minX=Math.min(minX,b.pos.x);maxX=Math.max(maxX,b.pos.x);minZ=Math.min(minZ,b.pos.z);maxZ=Math.max(maxZ,b.pos.z)}
  r.setScissorTest(count>1)
  for(let i=0;i<count;i++){
   const cols=count>1?2:1,rows=count>2?2:1,cw=count===3&&i===2?W:W/cols,ch=H/rows,col=i%cols,row=Math.floor(i/cols)
   r.setViewport(col*cw,H-(row+1)*ch,cw,ch);if(count>1)r.setScissor(col*cw,H-(row+1)*ch,cw,ch)
   this.camera.aspect=cw/ch;this.camera.updateProjectionMatrix()
   if(this.attract){vec.set(7.3+Math.sin(this.time*.14)*.25,4.4,13.1);look.set(.72,2.85,1.3)}
   else if('shotCount' in w){const p=w.players[0];vec.set(p.x+10.2,5.2,p.z+2.4);look.set(p.x,1.24,p.z-3.0)}
   else if(this.mode==='launch'&&b){const x=b.pos.x,y=Math.max(1,b.pos.y),z=b.pos.z;vec.set(x+12+Math.min(y*.17,12),y+8,z+18);look.set(x,y-1,z-6)}
   else if(this.mode==='launch'){vec.set(7,7.2,15);look.set(-.3,1.9,1)}
   else if(this.mode==='cage'){vec.set(0,12.5,23);look.set(0,1,-2)}
   else if(count>1){const p=humans[i],x=p.x*.68+(b?.pos.x??0)*.32,z=p.z*.68+(b?.pos.z??0)*.32;vec.set(x,19.3,z+17.6);look.set(x,0,z)}
   else{const x=(minX+maxX)*.39,z=(minZ+maxZ)*.41+.55,dis=Math.max(this.street?this.streetView:29.2,(maxX-minX+11)/Math.max(.8,this.camera.aspect)*1.58,(maxZ-minZ+12)*1.22);vec.set(x,dis*.91,z+dis*.84);look.set(x,.35,z)}
   if(!this.ready||count>1){this.rig.copy(vec);this.center.copy(look)}else{const t=1-Math.exp(-dt*(this.mode==='launch'?12:4));this.rig.lerp(vec,t);this.center.lerp(look,t)}
   this.camera.position.copy(this.rig)
   aim.copy(this.center);if(this.shake>.02&&!this.attract){aim.x+=Math.sin(this.time*96)*this.shake*this.shakeLevel;aim.y+=Math.cos(this.time*73)*this.shake*this.shakeLevel*.55}
   this.camera.lookAt(aim);this.camera.updateMatrixWorld()
   if(!this.attract&&!('shotCount' in w)&&(this.mode==='hot'||this.mode==='yard')){const tangent=Math.tan(this.camera.fov*Math.PI/360);let pull=0
    const include=(x:number,y:number,z:number)=>{projected.set(x,y,z).applyMatrix4(this.camera.matrixWorldInverse);const required=Math.max(Math.abs(projected.x)/(tangent*this.camera.aspect*.87),Math.abs(projected.y)/(tangent*(projected.y>0?.72:.77)));pull=Math.max(pull,required+projected.z)}
    for(const p of w.players)if(p.alive&&(count===1||p===humans[i])){include(p.x,p.y+3.15,p.z);include(p.x,.05,p.z)}
    for(const ball of w.balls)if(ball.active){include(ball.pos.x,ball.pos.y+1,ball.pos.z);include(ball.pos.x,.05,ball.pos.z)}
    // One shared view backs off quickly and drifts back in slowly, so a potato at the rim does not pump the zoom.
    if(count===1){this.back=this.ready?this.back+(pull-this.back)*(1-Math.exp(-dt*(pull>this.back?10:1.3))):pull;pull=this.back}
    if(pull>.005){dolly.copy(this.camera.position).sub(aim).normalize();this.camera.position.addScaledVector(dolly,pull);this.camera.updateMatrixWorld()}
   }
   r.render(this.scene,this.camera)
   this.overlay(w,i,count,col*cw,row*ch,cw,ch)
  }
  for(let v=count;v<this.tagSets.length;v++){for(const el of this.tagSets[v]??[])el.hidden=true;for(const el of this.popSets[v]??[])el.hidden=true}
  this.ready=true;r.setScissorTest(false);r.setViewport(0,0,W,H)
 }
 /** Queues a short call-out that floats over a world position, or over a player when `who` is set. */
 pop(text:string,kind:string,x:number,y:number,z:number,who=-1,seconds=1.1){const q=this.pops[this.popHead++%this.pops.length];Object.assign(q,{text,kind,x,y,z,who,life:seconds,max:seconds})}
 private callout(e:GameEvent){
  if(e.type==='violation')this.pop('−♥','loss',e.x,e.y,e.z,e.who,1.3)
  else if(e.type==='eliminated'){const q=this.pops.find(v=>v.life>0&&v.who===e.who&&v.kind==='loss');if(q)q.text='−♥ OUT';else this.pop('OUT','loss',e.x,e.y,e.z,e.who,1.3)}
  else if(e.type==='ruling')this.pop((e.detail==='Hard tank impact'?'TANK BURST':e.detail==='Curfew fuse'?'CURFEW':'FUSE OUT')+' · '+e.value+(e.value===1?' HIT':' HITS'),'ruling',e.x,1.4,e.z,-1,1.5)
  else if(e.type==='shield')this.pop('MITT SAVE','good',e.x,e.y,e.z,e.who)
  else if(e.type==='swat'&&e.detail==='Big Swing')this.pop('WHACK','whack',e.x,e.y+1.6,e.z,-1,.8)
  else if(e.type==='dizzy')this.pop('SEATED','whack',e.x,e.y,e.z,e.who,.9)
  else if(e.type==='boost')this.pop(e.detail.toUpperCase(),'good',e.x,e.y,e.z,e.who)
  else if(e.type==='crit'&&this.humanViews.some(p=>p.id===e.who))this.pop('PERFECT','good',e.x,e.y,e.z,e.who,.7)
  else if(e.type==='end'&&e.who>=0)this.pop('WINNER','win',e.x,e.y,e.z,e.who,2.4)
 }
 /** Screen-space tags and call-outs for one viewport. Each split quadrant gets its own set, clipped to its own rectangle. */
 private overlay(w:SimulationWorld,view:number,count:number,ox:number,oy:number,cw:number,ch:number){
  const cued=this.cue!=='classic',me=count>1?this.humanViews[view]?.id??-1:-1
  const tags=this.tagSets[view]??=w.players.map(()=>{const l=document.createElement('div');l.className='world-tag';this.layer.append(l);return l})
  const pops=this.popSets[view]??=this.pops.map(()=>{const l=document.createElement('div');l.className='world-pop';l.hidden=true;this.layer.append(l);return l})
  const place=(el:HTMLElement,x:number,y:number,z:number)=>{vec.set(x,y,z).project(this.camera);el.hidden=vec.z>1||Math.abs(vec.x)>1.02||Math.abs(vec.y)>1.02;if(!el.hidden)el.style.transform='translate('+Math.round(ox+(vec.x*.5+.5)*cw)+'px,'+Math.round(oy+(.5-vec.y*.5)*ch)+'px) translate(-50%,-100%)'}
  for(let k=0;k<w.players.length;k++){const p=w.players[k],tag=tags[k]
   if(this.attract||!p.alive||(count>1&&!cued)){tag.hidden=true;continue}
   place(tag,p.x,p.y+2.8,p.z);if(tag.hidden)continue
   const mine=!p.seat.bot&&(me<0||me===k),raw=cued?this.cues?.calls[k]??'':'',call=!mine&&(raw==='now'||raw==='yours')?'':raw,name=this.tagNames[k],key=this.keys[k],hint=mine?this.hints[k]:''
   const text=call==='now'?(p.flickReady?'RELEASE':hint==='bunt'?('BUNT '+(key?.bunt??'')).trim():('SWING '+(key?.swing??'')).trim()):call==='yours'?(p.flickReady?'CHARGED':hint==='flick'?'HOLD '+(key?.swing||'SWING')+' · FLICK':hint==='bunt'?('BUNT '+(key?.bunt??'')).trim():name+' · YOURS'):call==='safe'?name+' · SAFE':call==='serve'?name+' · SERVE':name
   tag.style.borderColor=COLORS[k];if(tag.dataset.call!==call)tag.dataset.call=call;if(tag.textContent!==text)tag.textContent=text
   const own=String(count>1&&me===k);if(tag.dataset.me!==own)tag.dataset.me=own
  }
  for(let j=0;j<this.pops.length;j++){const q=this.pops[j],el=pops[j];if(q.life<=0||!cued||this.attract){el.hidden=true;continue}
   const rise=(1-q.life/q.max)*.9,at=q.who>=0?w.players[q.who]:undefined;place(el,at?at.x:q.x,(at?at.y+3.6:q.y)+rise,at?at.z:q.z);if(el.hidden)continue
   if(el.textContent!==q.text)el.textContent=q.text;if(el.dataset.kind!==q.kind)el.dataset.kind=q.kind;el.style.opacity=String(Math.min(1,q.life*4))
  }
 }
}
const color=new T.Color()
