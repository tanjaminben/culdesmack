import * as T from 'three'
import { Body,Box,Plane,Vec3,World,Material,ContactMaterial } from 'cannon-es'
import { DT,type GameEvent } from '../sim/types'
const transform=new T.Object3D(),color=new T.Color()
export class Impacts {
 group=new T.Group();physics=new World({gravity:new Vec3(0,-17,0),allowSleep:true});clock=0;head=0;ringHead=0;boardHead=0
 rings:T.InstancedMesh;fire:T.InstancedMesh;wood:T.InstancedMesh
 ringSlots=Array.from({length:25},()=>({x:0,z:0,y:0,age:2,duration:.6,r:5,heat:false}))
 flames=Array.from({length:40},()=>({x:0,y:0,z:0,age:2,duration:.52,s:1}))
 boards:{body:Body;life:number}[]=[]
 constructor(){
  const light=(c:string)=>new T.MeshBasicMaterial({color:c});this.rings=new T.InstancedMesh(new T.TorusGeometry(1,.047,6,44),light('#fff2bb'),25);this.fire=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),light('#ffffff'),40)
  this.wood=new T.InstancedMesh(new T.BoxGeometry(.19,.13,.95),new T.MeshStandardMaterial({color:'#b78150'}),25);this.wood.castShadow=true;this.group.add(this.rings,this.fire,this.wood)
  for(const m of [this.rings,this.fire,this.wood]){m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)}
  const mat=new Material(),groundMat=new Material();this.physics.addContactMaterial(new ContactMaterial(mat,groundMat,{friction:.36,restitution:.38}))
  const floor=new Body({shape:new Plane(),material:groundMat});floor.quaternion.setFromEuler(-Math.PI/2,0,0);this.physics.addBody(floor)
  const shape=new Box(new Vec3(.095,.065,.48));for(let i=0;i<25;i++){const body=new Body({mass:.25,shape,material:mat,collisionFilterGroup:2,collisionFilterMask:1,sleepSpeedLimit:.2});body.position.y=-30;body.sleep();this.physics.addBody(body);this.boards.push({body,life:0})}
 }
 /** One quick expanding ring, for contact that is not a blast. */
 ring(x:number,y:number,z:number,radius:number){const r=this.ringSlots[this.ringHead++%25];r.x=x;r.z=z;r.y=y;r.r=radius;r.age=0;r.duration=.3;r.heat=false}
 reset(){for(const r of this.ringSlots)r.age=2;for(const p of this.flames)p.age=2;for(const s of this.boards){s.life=0;s.body.sleep()}this.rings.count=this.fire.count=this.wood.count=0}
 event(e:GameEvent){const boom=e.type==='blast'||e.type==='chain',critical=e.type==='crit'||e.type==='meteor'
  if(boom||critical){const count=boom?3:1;for(let i=0;i<count;i++){const r=this.ringSlots[this.ringHead++%25];r.x=e.x;r.z=e.z;r.y=boom?.12+i*.1:e.y;r.r=boom?Math.max(3,e.value)*(.68+i*.17):2.7;r.age=-i*.062;r.duration=boom?.65:.35;r.heat=boom}
   if(boom)for(let i=0;i<11;i++){const p=this.flames[this.head++%40],rad=(i%3)*.48;p.x=e.x+Math.cos(i*2.39)*rad;p.z=e.z+Math.sin(i*2.39)*rad;p.y=e.y+Math.floor(i/3)*.37;p.age=-(i%3)*.032;p.duration=.32+i%4*.085;p.s=1.25+i%3*.38}}
  if(e.type==='property'||boom)for(let i=0;i<(boom?6:5);i++){const s=this.boards[this.boardHead++%25],b=s.body,a=i*2.399+e.serial;s.life=2;b.position.set(e.x,e.y+.24,e.z);b.velocity.set(Math.cos(a)*(3+i),3.6+i*.65,Math.sin(a)*(3+i));b.angularVelocity.set(i+2,3-i,4);b.quaternion.setFromEuler(a,0,.2);b.aabbNeedsUpdate=true;b.wakeUp()}
 }
 update(dt:number){let n=0
  for(const r of this.ringSlots){r.age+=dt;if(r.age<0||r.age>=r.duration)continue;const t=r.age/r.duration,s=(1-(1-t)**2)*r.r+.1;transform.position.set(r.x,r.y,r.z);transform.rotation.set(-Math.PI/2,0,0);transform.scale.set(s,s,Math.max(.01,(1-t)*1.5));transform.updateMatrix();this.rings.setMatrixAt(n,transform.matrix);this.rings.setColorAt(n++,color.set(r.heat?t>.52?'#e98644':'#fff48e':'#ffdc4c'))}this.rings.count=n
  n=0;for(const p of this.flames){p.age+=dt;if(p.age<0||p.age>=p.duration)continue;const t=p.age/p.duration;transform.position.set(p.x,p.y+t*1.65,p.z);transform.rotation.set(t,p.x,2*t);transform.scale.setScalar(Math.sin(Math.PI*t)*p.s);transform.updateMatrix();this.fire.setMatrixAt(n,transform.matrix);this.fire.setColorAt(n++,color.set(t<.32?'#fff8c9':t<.62?'#ff9f37':'#e45435'))}this.fire.count=n
  if(this.boards.some(b=>b.life>0)){this.clock+=dt;while(this.clock>=DT){this.physics.step(DT);this.clock-=DT}}
  n=0;for(const s of this.boards){if(s.life<=0)continue;s.life-=dt;if(s.life<=0){s.body.sleep();continue}transform.position.copy(s.body.position);transform.quaternion.copy(s.body.quaternion);transform.scale.setScalar(Math.min(1,s.life*3));transform.updateMatrix();this.wood.setMatrixAt(n++,transform.matrix)}this.wood.count=n
  for(const m of [this.rings,this.fire,this.wood]){if(m.count)m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}
 }
}
