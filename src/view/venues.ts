import * as T from 'three'
import { Builder,model,propModel } from './kit'
import { payloadModel } from './cast'
import { texture } from './textures'
import type { SimulationWorld } from '../sim/SimulationWorld'
import { LaunchDay,YardSale,BattingCage } from '../sim/modes'
import { Lesson } from '../sim/lesson'
type Part={x:number;y:number;z:number;rz?:number;ry?:number;s?:number}
function scatter(group:T.Group,template:T.Group,list:Part[]){
 const obj=new T.Object3D()
 for(const sub of template.children as T.Mesh[]){const m=new T.InstancedMesh(sub.geometry,sub.material,list.length);m.castShadow=true;m.receiveShadow=true
  list.forEach((p,i)=>{obj.position.set(p.x,p.y,p.z);obj.rotation.set(0,p.ry??0,p.rz??0);obj.scale.setScalar(p.s??1);obj.updateMatrix();m.setMatrixAt(i,obj.matrix)});m.instanceMatrix.needsUpdate=true;group.add(m)}
}
function fieldMarkings(theme:string){
 return model('fieldmark-'+theme,b=>{
 const paint=(x:number,z:number,w:number,d:number,c='#eee7c4')=>b.add('slab',x,.037,z,w,.025,d,c)
 if(theme==='tennis'){for(const x of [-12,-9,0,9,12])paint(x,0,.10,x===0?11:21);for(const z of [-10.4,-5.5,5.5,10.4])paint(0,z,24,.1)}
 if(theme==='mall'||theme==='outlet'||theme==='drivein'){for(let i=-3;i<=3;i++)for(const z of [-7,6.8])paint(i*3.7,z,.075,4.3);paint(0,-9.2,24,.10)}
 if(theme==='diamond'){for(const sign of [-1,1])b.add('slab',sign*4,.04,1.1,12.4,.025,.12,'#f2eacb',0,sign*.80);for(const [x,z] of [[-7.4,-2],[7.4,-2],[0,-8],[0,7.4]])paint(x,z,.66,.66)}
 if(theme==='cageBox'){paint(-1.6,7.45,.1,2.65);paint(1.6,7.45,.1,2.65);paint(0,6.15,3.2,.10);paint(0,8.75,3.2,.10)}
 if(theme==='yardLots'){for(const sign of [-1,1]){paint(0,sign*8,.13,14,'#e2cf99');paint(sign*9,0,16,.13,'#e2cf99')}}
 })
}
const machine=()=>model('pitch-machine',b=>{for(const x of [-.61,.61]){b.beam(x,.12,.5,x*.65,1.05,0,.15,'#617975');b.beam(x,.12,-.55,x*.65,1.05,0,.15,'#617975')}
 b.box(0,1.24,0,1.2,.61,.93,'#e6a640');b.add('tube',0,1.46,.57,.62,.72,.62,'#34463e',Math.PI/2);b.add('tube',0,1.46,.95,.41,.13,.41,'#142921',Math.PI/2);b.ball(0,1.7,-.16,.67,.41,.65,'#b8c9c5');b.box(.52,1.5,.18,.2,.19,.25,'#dc5538')})
export class VenueSet{
 root=new T.Group();chunks:T.Group[]=[];crate?:T.Group;drone?:T.Group;tee?:T.Group;spud?:T.Group;guide?:T.Mesh;heroSpud?:T.Group;water?:T.Group;hopper?:T.Group;decoys:T.Group[]=[];flags:T.Group[]=[];wind?:T.Group;flagsUntil=0
 floorGeo?:T.PlaneGeometry;floorMat?:T.Material;markers:T.Object3D[]=[];temp:T.Material[]=[];geos:T.BufferGeometry[]=[];ownTextures:T.Texture[]=[]
 constructor(w:SimulationWorld,attract:boolean){
 const root=this.root,theme=w.arena.theme
 const marks=fieldMarkings(theme);if(marks.children.length)root.add(marks.clone())
 if(attract){this.heroSpud=payloadModel('russet').clone();this.heroSpud.position.set(5.6,4.15,2.9);this.heroSpud.scale.setScalar(1.45);root.add(this.heroSpud);return}
 if(w instanceof LaunchDay){
   // The camera passes repeated, movable street blocks. The same fixed groups are recycled indefinitely.
   this.tee=model('rubber-tee',b=>{b.box(0,.07,0,1.4,.14,1,'#e8dcc2');b.tube(0,.62,0,.18,1.12,'#3c5148');b.add('cone',0,1.18,0,.41,.33,.41,'#c07c44',Math.PI)}).clone();this.tee.position.set(.86,0,5.25);root.add(this.tee)
   this.spud=payloadModel('russet').clone();this.spud.scale.setScalar(.85);this.spud.position.set(.86,1.52,5.25);root.add(this.spud)
   const blade=model('wind-vane',b=>{b.tube(0,1.3,0,.09,2.6,'#677870');b.beam(0,2.65,0,1.3,2.65,0,.1,'#e0d8ba');b.add('cone',1.4,2.65,0,.52,.65,.52,'#e88946',0,0,-Math.PI/2)});this.wind=blade.clone();this.wind.position.set(4,0,3);root.add(this.wind)
   this.floorGeo=new T.PlaneGeometry(190,120);const grass=texture('lawn').clone();grass.repeat.set(12,8);grass.needsUpdate=true;this.ownTextures.push(grass)
   this.floorMat=new T.MeshStandardMaterial({map:grass,color:'#e8eed2'});const roadMat=new T.MeshStandardMaterial({color:theme==='golf'?'#7fbb65':'#525a60'}),roadGeo=new T.PlaneGeometry(theme==='golf'?14:7,120);this.temp.push(roadMat);this.geos.push(roadGeo)
   for(let i=0;i<5;i++){const chunk=new T.Group(),plane=new T.Mesh(this.floorGeo,this.floorMat);plane.rotation.x=-Math.PI/2;plane.receiveShadow=true;chunk.add(plane)
     for(const side of [-1,1]){const road=new T.Mesh(roadGeo,roadMat);road.rotation.x=-Math.PI/2;road.position.set(side*12,.025,0);chunk.add(road)
      const houses:Part[]=[],trees:Part[]=[],fences:Part[]=[];for(let n=0;n<7;n++){houses.push({x:side*(21+n%2*2),y:0,z:-49+n*16,ry:-side*1.57,s:theme==='parade'?1.4:1.12});trees.push({x:side*(theme==='golf'?16:28),y:0,z:-54+n*17,ry:n,s:1.4+n%2*.3});if(theme==='oak')fences.push({x:side*7,y:0,z:-49+n*16,ry:Math.PI/2,s:1.4})}
      scatter(chunk,propModel(theme==='golf'?'gazebo':theme==='parade'?'stripshop':'house',(i+(side+1))%6),houses);scatter(chunk,propModel('tree',i%3),trees);if(fences.length)scatter(chunk,propModel('fence'),fences)}
     chunk.position.z=-60-i*120;root.add(chunk);this.chunks.push(chunk)}
 }
 if(w instanceof BattingCage){root.add(fieldMarkings('cageBox').clone());for(const [x,y,z] of w.arena.modeConfig.emitters){const m=machine().clone();m.position.set(x,0,z);m.rotation.y=Math.atan2(-x,7.5-z);root.add(m)}}
 if(w instanceof YardSale){root.add(fieldMarkings('yardLots').clone());this.crate=propModel('crate').clone();root.add(this.crate);this.drone=propModel('drone').clone();this.drone.scale.setScalar(1.5);root.add(this.drone)
   for(const [i,[x,z]] of [[-4,5],[4,-5],[4,5],[-4,-5]].entries()){const marker=model('lot'+i,b=>{b.tube(0,.41,0,.085,.82,'#506352');b.box(.20,.72,0,.46,.32,.08,['#ec774f','#76bedc','#f8cc5b','#c18dd4'][i])});const m=marker.clone();m.position.set(x,0,z);root.add(m)}
 }
 if(theme==='maple'){this.water=model('sprayer',b=>{b.tube(0,.12,0,.47,.24,'#688c70');for(let i=0;i<13;i++){const a=i*.35,d=1.25+i%4*.35;b.beam(0,.22,0,Math.sin(a)*d,.35+i%3*.22,Math.cos(a)*d,.026,'#a7e3dd')}}).clone();const spray=w.arena.hazards.find(h=>h.type==='SPRINKLER')!;this.water.position.set(spray.pos[0],.03,spray.pos[2]);root.add(this.water)}
 if(theme==='tennis'){for(let i=0;i<4;i++){const d=model('decoy-tennis',b=>b.ball(0,0,0,.32,.32,.32,'#d6ef5c')).clone();root.add(d);this.decoys.push(d)}}
 if(theme==='night'||theme==='drivein'){const lights=model('lightspan'+theme,b=>{const h=theme==='night'?5.4:6.8
   for(const x of [-14,14])b.tube(x,h*.5,0,.14,h,'#79634d')
   for(let j=0;j<14;j++){const x=-14+j*2,yy=h-.82*Math.sin(j/14*Math.PI);b.beam(x,yy,0,x+2,h-.82*Math.sin((j+1)/14*Math.PI),0,.04,'#394a40');b.ball(x,yy-.18,0,.25,.32,.25,j%2?'#ffce78':'#fbf4b9','lamp')}});for(const z of [-9,4]){const m=lights.clone();m.position.z=z;root.add(m)}}
 if(w instanceof Lesson){const g=new T.RingGeometry(.82,1.06,48),m=new T.MeshBasicMaterial({color:'#ffef53',side:T.DoubleSide});this.guide=new T.Mesh(g,m);this.guide.rotation.x=-Math.PI/2;this.guide.position.set(w.spot.x,.09,w.spot.z);root.add(this.guide);this.temp.push(m);this.geos.push(g)}
 }
 update(w:SimulationWorld,time:number){
 if(this.heroSpud){this.heroSpud.rotation.set(time*.55,time*.9,.48);this.heroSpud.position.y=4.08+Math.sin(time*1.4)*.13}
 if(this.water)this.water.rotation.y=time*2.45
 if(this.guide&&w instanceof Lesson){this.guide.visible=w.phase==='walk';this.guide.scale.setScalar(1+Math.sin(time*5)*.09)}
 if(this.decoys.length){const t=w.elapsed%20;this.decoys.forEach((d,i)=>{d.visible=t<2.6&&w.elapsed>19;d.position.set(Math.sin(i*2)*t*5,1+Math.abs(Math.sin(t*4+i))*2,Math.cos(i*2)*t*5)})}
 if(w instanceof LaunchDay){const ball=w.balls[0],z=w.airborne?ball.pos.z:0;for(let i=0;i<this.chunks.length;i++){const p=this.chunks[i];while(p.position.z>z+150)p.position.z-=600}if(this.spud)this.spud.visible=!w.airborne;if(this.wind)this.wind.rotation.y=Math.sin(time)*.12+(w.wind<0?Math.PI:0)}
 if(w instanceof YardSale){if(this.crate){this.crate.visible=w.crate>=0;this.crate.position.set(w.crateX,.17+Math.sin(time*4)*.14,w.crateZ);this.crate.rotation.y=time*.7}if(this.drone){this.drone.position.set(Math.sin(time*.7)*10,6.5+Math.sin(time)*.25,Math.cos(time*.52)*6);this.drone.rotation.y=time*.4}}
 }
 dispose(){this.root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});this.floorGeo?.dispose();this.floorMat?.dispose();this.geos.forEach(g=>g.dispose());this.temp.forEach(m=>m.dispose());this.ownTextures.forEach(t=>t.dispose())}
}
