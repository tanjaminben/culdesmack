import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { texture } from './textures'
type Shape='box'|'slab'|'ball'|'facet'|'tube'|'cone'|'ring'|'roof'|'gable'|'hip'
const ridge=new T.Shape()
ridge.moveTo(-.5,-.5);ridge.lineTo(.5,-.5);ridge.lineTo(0,.5);ridge.closePath()
// Hip roof on a unit footprint with a short ridge along x. Closed underneath so it casts a shadow.
function hipRoof(){
 const v=[[-.5,-.5,.5],[.5,-.5,.5],[.5,-.5,-.5],[-.5,-.5,-.5],[-.2,.5,0],[.2,.5,0]],faces=[[0,1,5],[0,5,4],[1,2,5],[2,3,4],[2,4,5],[3,0,4],[0,3,2],[0,2,1]]
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(faces.flatMap(f=>f.flatMap(i=>v[i])),3))
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(faces.length*6),2));g.computeVertexNormals();return g
}
const base:Record<Shape,T.BufferGeometry>={
 gable:new T.ExtrudeGeometry(ridge,{depth:1,bevelEnabled:false}).translate(0,0,-.5),hip:hipRoof(),
 box:new RoundedBoxGeometry(1,1,1,1,.12),slab:new T.BoxGeometry(1,1,1),ball:new T.SphereGeometry(.5,12,8),facet:new T.IcosahedronGeometry(.54,1),
 tube:new T.CylinderGeometry(.5,.5,1,12),cone:new T.ConeGeometry(.55,1,8),ring:new T.TorusGeometry(.44,.065,6,28),roof:new T.CylinderGeometry(.72,.72,1,3)
}
const smooth=new Map<string,T.MeshStandardMaterial>()
export function material(id:string){
 let m=smooth.get(id);if(m)return m
 m=new T.MeshStandardMaterial({vertexColors:true,roughness:id==='metal'||id==='foil'?.34:.8,metalness:id==='foil'?.5:id==='metal'?.25:0})
 if(['cedar','foil','pool','vinyl','streetname'].includes(id)||id.startsWith('sign'))m.map=texture(id)
 if(id==='foil'){m.bumpMap=m.map;m.bumpScale=.055}
 if(id==='lamp'){m.emissive.set('#ffb721');m.emissiveIntensity=.45}
 smooth.set(id,m);return m
}
const tr=new T.Object3D()
export class Builder{
 private parts=new Map<string,T.BufferGeometry[]>()
 add(shape:Shape,x:number,y:number,z:number,sx:number,sy:number,sz:number,col:string,rx=0,ry=0,rz=0,mat='paint'){
  let geo=base[shape].clone();if(geo.index)geo=geo.toNonIndexed()
  for(const k of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(k))geo.deleteAttribute(k)
  tr.position.set(x,y,z);tr.rotation.set(rx,ry,rz);tr.scale.set(sx,sy,sz);tr.updateMatrix();geo.applyMatrix4(tr.matrix)
  const count=geo.attributes.position.count,arr=new Float32Array(count*3),c=new T.Color(col)
  for(let i=0;i<arr.length;i+=3){arr[i]=c.r;arr[i+1]=c.g;arr[i+2]=c.b}
  geo.setAttribute('color',new T.BufferAttribute(arr,3));const list=this.parts.get(mat)??[];list.push(geo);this.parts.set(mat,list);return this
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:string,rz=0,mat='paint'){return this.add('box',x,y,z,w,h,d,c,0,0,rz,mat)}
 ball(x:number,y:number,z:number,w:number,h:number,d:number,c:string,mat='paint'){return this.add('ball',x,y,z,w,h,d,c,0,0,0,mat)}
 tube(x:number,y:number,z:number,w:number,h:number,c:string,rz=0){return this.add('tube',x,y,z,w,h,w,c,0,0,rz)}
 beam(x:number,y:number,z:number,xx:number,yy:number,zz:number,w:number,c:string){
  const a=new T.Vector3(xx-x,yy-y,zz-z),len=a.length();const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),a.normalize()),rot=new T.Euler().setFromQuaternion(q)
  return this.add('tube',(x+xx)/2,(y+yy)/2,(z+zz)/2,w,len,w,c,rot.x,rot.y,rot.z)
 }
 finish(){const result:T.Group=new T.Group();for(const [key,parts] of this.parts){const geometry=mergeGeometries(parts);for(const g of parts)g.dispose();const m=new T.Mesh(geometry,material(key));m.castShadow=true;m.receiveShadow=true;result.add(m)}return result}
}
const models=new Map<string,T.Group>()
export const model=(id:string,build:(b:Builder)=>void)=>{let g=models.get(id);if(!g){const b=new Builder();build(b);g=b.finish();models.set(id,g)}return g}
export const palette=['#ee593b','#2186a8','#e8b03b','#a263bc','#48a87d','#d86d8e']
export function propModel(id:string,variant=0){return model(id+'_'+variant,b=>{
 const c=palette[variant%6],wood='#c28550',cream='#f8eed4',ink='#293c3c',iron='#62777b'
 if(id==='trailerhome'){
  b.box(0,.88,0,6.6,.72,3.05,'#8a9a91');b.box(0,2.08,0,6.7,2.05,3.15,'#ebe9cb',0,'vinyl');b.box(0,3.16,0,6.8,.25,3.22,'#acbab4')
  b.box(0,1.74,1.60,6.39,.23,.08,c);for(const x of [-2.15,.15,2.19]){b.box(x,2.31,1.60,1.13,.73,.12,cream).box(x,2.31,1.68,.98,.58,.08,'#678b90')}
  b.box(1.21,1.76,1.65,.72,1.65,.10,'#9eae9a');b.box(1.21,.44,1.88,1.08,.28,.66,'#9f9a89');for(const x of [-1.7,1.65])b.add('tube',x,.46,1.40,.83,.25,.83,ink,Math.PI/2);return
 }
 if(id==='movieframe'){
  for(const x of [-8.2,0,8.2]){b.box(x,2.76,0,.24,5.52,.35,iron);b.beam(x,.1,-2,x,5.7,0,.20,iron)}
  b.box(0,4.48,0,19.0,5.94,.37,'#424d54');b.box(0,4.48,.21,18.56,5.52,.12,'#b0c6c8');b.box(0,4.48,.30,17.9,4.95,.06,'#d8d6c8')
  for(const x of [-9.13,9.13])for(let y=2.35;y<6.8;y+=.55)b.ball(x,y,.34,.11,.11,.10,'#ffe6a4','lamp');return
 }
 if(id==='projection'){b.add('ring',0,0,0,1.58,1.58,1.58,'#d85640');b.add('ring',0,0,.025,1.10,1.10,1.10,'#fff3cf');b.ball(0,0,.05,.5,.5,.08,'#cd553b');return}
 if(id==='bunker'){b.ball(0,.021,0,3.7,.18,2.7,'#a7a579');b.ball(.18,.07,0,3.16,.15,2.17,'#ead7a7');return}
 if(id==='birdbath'){b.tube(0,.09,0,.86,.16,'#a5a998');b.add('cone',0,.47,0,.61,.8,.61,'#c4c8b6',Math.PI);b.tube(0,.88,0,.32,.49,'#d8dacd');b.add('cone',0,1.27,0,1.45,.44,1.45,'#d3d4c0',Math.PI);b.tube(0,1.505,0,1.28,.075,'#87c1bc');return}
 if(id==='snack'){b.box(0,1.02,0,3.4,2.04,2.9,'#b88062');b.box(0,2.15,0,3.65,.34,3.08,'#efce94');b.box(0,1.34,1.49,2.39,.92,.12,ink);b.box(0,.90,1.74,2.65,.18,.65,cream)
  for(let i=0;i<9;i++){const x=-1.5+i*.375;b.add('box',x,2.04,1.75,.38,.16,.9,i%2?cream:'#b64e40',-.19)}return}
 if(id==='clubhouse'){b.box(0,1.04,0,4.7,2.08,3.4,'#dae4d4',0,'vinyl');b.box(0,2.18,0,4.96,.22,3.59,'#536f68');b.box(0,2.37,0,2.65,.28,2.28,'#6e9fa1');for(const x of [-1.42,0,1.42])b.box(x,1.26,1.75,1.08,.96,.11,'#668c91');return}
 if(id==='scoreboard'){for(const x of [-1.85,1.85])b.tube(x,1.05,0,.15,2.1,iron);b.box(0,2.37,0,4.55,1.66,.29,'#214e40');b.box(0,2.96,.18,3.91,.095,.05,cream);for(let k=0;k<8;k++){b.box(-1.63+k*.46,2.63,.17,.19,.1,.05,cream);b.box(-1.63+k*.46,2.12,.18,.11,.28,.06,'#edc955')}return}
 if(id==='house'){
   const siding=['#c4e0cd','#e7c7a3','#cad9ed','#e4b6a6','#e7dca3','#b6dcd5'][variant%6],roof=['#485b58','#715a4e','#536275'][variant%3]
   b.box(0,.23,0,6.8,.46,5.5,'#b2afa1').box(0,2.23,0,6.45,4.05,5.15,siding,0,'vinyl')
   b.add('roof',0,4.37,0,7.5,5.9,3.7,roof,Math.PI/2,0,Math.PI/2)
   for(const x of [-2.1,1.95]){b.box(x,2.3,2.62,1.56,1.7,.14,cream).box(x,2.3,2.73,1.32,1.46,.12,'#71959b')
     b.box(x,2.3,2.83,.09,1.44,.08,cream).box(x,2.28,2.83,1.31,.09,.08,cream)
     for(const j of [-1,1])b.box(x+j*.94,2.3,2.67,.25,1.67,.1,roof)}
   b.box(0,1.42,2.68,1.12,2.5,.12,cream).box(0,1.4,2.78,.91,2.28,.1,roof).ball(.29,1.3,2.88,.1,.1,.1,'#edc772')
   b.box(0,.28,3.1,2,.32,1.12,'#c1bdb0').box(0,3.03,3.05,2.15,.19,1.15,cream)
   for(const x of [-.88,.88])b.box(x,1.64,3.47,.13,2.75,.14,cream)
   b.box(2.1,5.1,-1,.76,1.8,.68,'#bb7259').box(2.1,6.02,-1,.9,.22,.83,'#825c4e');return
 }
 if(id==='tree'){b.tube(0,1.7,0,.55,3.4,'#805d42');b.beam(0,1.3,0,-.8,3,0,.25,wood)
   for(const [x,y,z,s] of [[0,4.2,0,3.7],[-1.05,3.45,.27,2.6],[.9,3.8,.28,2.65],[.3,5.05,-.2,2.4]])b.add('facet',x,y,z,s,s*.92,s,['#47844c','#5c9955','#6ba75b'][variant%3]);return}
 if(id==='fence'||id==='hedge'){
   if(id==='hedge'){b.box(0,.67,0,2.8,1.3,.69,'#36854c');for(const x of [-1,-.4,.3,1])b.ball(x,1.18,.04,.88,.43,.7,'#4f9c50');return}
   b.box(0,.48,0,2.55,.13,.14,wood).box(0,1.22,0,2.55,.14,.14,wood)
   for(let i=0;i<6;i++){const x=(i-2.5)*.412;b.box(x,.83,.08,.38,1.49,.13,'#f7ddbc',0,'cedar');b.add('cone',x,1.62,.08,.44,.22,.22,'#c99161')}return
 }
 if(id==='chainlink'){
   for(const x of [-1.21,1.21])b.tube(x,.92,0,.105,1.84,'#819b93');b.box(0,1.8,0,2.52,.085,.09,'#a3bbb0');b.box(0,.12,0,2.52,.075,.09,'#758e83')
   for(let j=-5;j<9;j++){const x=-1.2+j*.32;for(const sign of [-1,1]){const from=Math.max(0,sign>0?(-1.2-x):x-1.2),to=Math.min(1.62,sign>0?1.2-x:x+1.2);if(to>from)b.beam(x+sign*from,.14+from,0,x+sign*to,.14+to,0,.024,'#97aca6')}}return
 }
 if(id==='frame'){
   b.box(0,.15,0,3.1,.24,2.8,'#b3aaa0');for(const z of [-1.15,1.15]){b.box(0,.34,z,2.8,.13,.15,wood);b.box(0,2.41,z,2.8,.15,.15,wood)
    for(const x of [-1.3,-.66,0,.66,1.3])b.box(x,1.4,z,.105,2.0,.14,'#d4ae78');b.beam(-1.2,.43,z,1.2,2.31,z,.08,'#bb9264')}
   for(const x of [-1.28,0,1.28]){b.beam(x,2.43,-1.2,x,3.11,0,.11,wood);b.beam(x,3.11,0,x,2.43,1.2,.11,wood)}return
 }
 if(id==='mixer'){b.box(0,.45,0,1.3,.20,1.4,'#46544f');for(const x of [-.63,.63])b.add('tube',x,.36,0,.62,.19,.62,ink,0,0,Math.PI/2)
  b.beam(-.36,.4,.47,-.36,1.4,0,.13,iron);b.beam(.36,.4,.47,.36,1.4,0,.13,iron);b.add('tube',0,1.33,0,1.12,1.17,1.12,'#e1a33f',.71);b.add('tube',0,1.74,.38,.86,.14,.86,'#48554c',.71);b.add('ring',.65,1.18,0,.62,.62,.62,'#bd8541',0,Math.PI/2);return}
 if(id==='ramp'){for(let k=0;k<3;k++)b.box(0,.11+k*.16,-1+k*.82,2.7,.20+k*.28,.43,'#b69367');b.add('box',0,.59,0,3.0,.16,3.2,'#dbb879',-.30);b.add('box',0,.64,0,.12,.09,3.3,cream,-.30);return}
 if(id==='mower'){b.box(0,.51,0,1.46,.40,2.18,'#30945c').box(0,.82,.54,1.04,.6,1.1,'#72a251');b.box(0,1.01,-.53,.77,.22,.69,ink).add('box',0,1.32,-.81,.77,.59,.16,ink,-.1)
  b.beam(0,.78,.03,0,1.24,.23,.09,iron).add('ring',0,1.29,.24,.47,.47,.47,ink,-.6)
  for(const x of [-.69,.69])for(const z of [-.74,.74]){b.add('tube',x,.39,z,.67,.24,.67,ink,0,0,Math.PI/2);b.add('tube',x*1.12,.39,z,.30,.11,.30,'#d5bd71',0,0,Math.PI/2)}return}
 if(id==='hopper'){for(const x of [-.37,.37])b.tube(x,.4,0,.09,.8,iron);b.box(0,.96,0,1.08,.85,.80,'#56827a');b.add('tube',0,1.08,.56,.36,.51,.36,'#35473e',Math.PI/2)
  for(let k=0;k<7;k++)b.ball(Math.sin(k*2)*.35,1.39+.13*(k%2),Math.cos(k*2)*.27,.27,.27,.27,'#d6ed6c');return}
 if(id==='stripshop'){b.box(0,1.75,0,6.6,3.45,4.7,'#d6c5a6');b.box(0,3.6,0,6.95,.28,4.94,'#8c6855');b.box(0,2.75,2.52,6.55,.50,.35,c)
  for(const x of [-1.8,1.8]){b.box(x,1.45,2.4,2.4,1.84,.15,cream);b.box(x,1.45,2.52,2.22,1.64,.10,'#739ea5');b.box(x,1.45,2.59,.09,1.71,.06,cream)}
  b.box(0,1.31,2.46,.91,2.24,.17,ink);b.box(0,.13,2.88,6.8,.2,.90,'#b7b6a8');return}
 if(['wagon','cart','truck'].includes(id)){
   const truck=id==='truck',golf=id==='cart',small=id==='mower',l=small?2:truck?4.2:3.9,w=small?1.42:2.05
   b.box(0,.69,0,w,.61,l,small?'#48a854':c).box(0,.98,0,w*.98,.28,l*.99,cream)
   b.box(0,truck?1.75:1.45,.12,w*.88,truck?1.55:.86,l*(golf?.42:.61),golf?ink:'#68939a')
   b.box(0,truck?2.58:1.94,.13,w*.98,.18,l*.68,cream);for(const z of [-l*.22,l*.24])b.box(0,1.47,z,w*.91,.86,.1,cream)
   for(const x of [-1,1])for(const z of [-1,1]){b.add('tube',x*w*.48,.48,z*l*.32,.84,.21,.84,ink,0,0,Math.PI/2);b.add('tube',x*w*.54,.48,z*l*.32,.43,.12,.43,cream,0,0,Math.PI/2);b.box(x*w*.31,.87,z*l*.502,.35,.2,.09,z>0?'#fff1aa':'#c24330')}
   b.box(0,.47,l*.51,w*.9,.19,.16,iron).box(0,.47,-l*.51,w*.9,.19,.16,iron);return
 }
 if(['gazebo','deck'].includes(id)){b.box(0,.25,0,3.4,.48,3.25,'#dbb37d',0,'cedar')

   for(const x of [-1.45,1.45])for(const z of [-1.35,1.35])b.box(x,1.61,z,.19,2.8,.19,cream)
   if(id!=='deck'){b.add('cone',0,3.38,0,4.3,1.25,4.3,'#5b8573',0,Math.PI/4);b.ball(0,4.04,0,.22,.32,.22,cream)}
   b.box(0,1.07,-1.4,3.1,.13,.12,cream);for(let i=-3;i<4;i++)b.box(i*.38,.8,-1.4,.09,.56,.09,cream);return}
 if(['trampoline','pool','pond','fountain','birdbath','slide','bunker'].includes(id)){
   if(id==='slide'){b.box(0,.09,0,2.1,.16,4.2,'#2ec0d8');b.box(-1,.18,0,.15,.19,4.2,'#ffd85e');b.box(1,.18,0,.15,.19,4.2,'#ffd85e');return}
   const water=id==='pool'||id==='pond'||id==='fountain',rr=id==='birdbath'?1.25:3.55;const rim=water?'#dbf2e9':id==='trampoline'?'#168da0':'#d9c094'
   b.tube(0,.43,0,rr,.7,rim);b.add('tube',0,.8,0,rr*.92,.09,rr*.92,water?'#bdfaff':id==='trampoline'?'#313e48':'#e4cc92',0,0,0,water?'pool':'paint')
   for(let i=0;i<12;i++){const a=i*Math.PI/6;b.tube(Math.sin(a)*rr*.485,.43,Math.cos(a)*rr*.485,.095,.78,cream)}return}
 if(id==='grill'){for(const x of [-.46,.46]){b.beam(x,.1,-.34,x*.7,1.05,0,.11,iron);b.beam(x,.1,.34,x*.7,1.05,0,.11,iron)}
   b.ball(0,1.12,0,1.43,1.12,1.43,ink);b.tube(0,1.26,0,1.45,.08,'#d5d6be');b.ball(0,1.48,0,1.4,.59,1.4,'#d34f38');b.box(0,1.86,0,.46,.12,.16,ink);return}
 if(id==='mailbox'||id==='sign'||id.startsWith('sign')){b.box(0,.82,0,.16,1.64,.16,wood)
   if(id==='mailbox'){b.box(0,1.58,0,.65,.49,.85,c).box(.34,1.82,.1,.08,.37,.3,'#f04232')}
   else b.box(0,1.83,0,1.3,1.05,.1,'#ffffff',0,'sign'+variant%8);return}
 if(id==='chair'||id==='umbrella'){for(const x of [-.47,.47]){b.beam(x,.05,-.51,x,.84,.38,.085,iron);b.beam(x,.05,.5,x,.65,-.35,.085,iron)}
   b.box(0,.69,0,1.05,.14,1.04,cream).add('box',0,1.15,-.47,1.06,1,.16,c,-.18)
   if(id==='umbrella'){b.tube(0,1.24,0,.11,2.48,iron);b.add('cone',0,2.7,0,2.4,.7,2.4,c)}return}
 if(id==='flamingo'){for(const x of [-.16,.16])b.tube(x,.55,0,.07,1.1,ink)
   b.ball(0,1.05,0,1.17,.7,.65,'#ff779a').beam(.35,1.1,0,.5,1.8,0,.17,'#ed678d').ball(.59,1.82,0,.47,.37,.35,'#ff91aa').box(.82,1.75,0,.25,.15,.19,ink);return}
 if(id==='hydrangea'){b.tube(0,.36,0,1.06,.68,'#b77754');for(let i=0;i<9;i++){const a=i*2.4;b.ball(Math.sin(a)*.47,.95+(i%3)*.13,Math.cos(a)*.39,.67,.65,.66,['#a695cc','#8bb8d8','#9dc7aa'][i%3])}return}
 if(id==='screen'||id==='target'){const w=id==='target'?1.55:4.5;for(const x of [-w*.36,w*.36])b.tube(x,1.18,0,.15,2.35,iron)
   b.box(0,2.45,0,w,1.75,.26,ink).box(0,2.45,.17,w*.92,1.53,.06,cream);b.add('ring',0,2.45,.24,1.2,1.2,1.2,'#da5236');b.ball(0,2.45,.24,.43,.43,.1,'#da5236');return}
 if(id==='tube_man'||id==='tiki'){b.tube(0,.23,0,.99,.45,ink);b.beam(0,.42,0,-.25,1.65,0,.52,c);b.beam(-.25,1.65,0,.21,2.83,0,.56,c);b.ball(.22,2.9,0,.68,.64,.59,cream);b.beam(-.18,1.8,0,-.82,2.32,0,.21,c);b.beam(-.05,1.9,0,.8,2.17,0,.21,c);return}
 if(id==='drone'){b.box(0,.94,0,.98,.55,.72,cream);for(const x of [-.62,.62])for(const z of [-.45,.45])b.add('ring',x,1.12,z,.66,.66,.66,ink,Math.PI/2);b.ball(0,.7,.22,.32,.3,.28,ink);return}
 if(id==='torch'){b.tube(0,.8,0,.16,1.6,wood);b.add('cone',0,1.84,0,.4,.7,.4,'#ffaf2b',0,0,0,'lamp');return}
 if(id==='crate'){b.box(0,.57,0,1.12,1.1,1.12,'#ffd34c');b.box(0,.57,.58,.21,.8,.03,ink);b.box(0,.57,.6,.82,.2,.03,ink);return}
 b.tube(0,.61,0,.59,1.07,'#df5846');b.ball(0,1.18,0,.72,.51,.72,'#df5846');b.add('tube',0,.77,0,.42,.98,.42,cream,0,0,Math.PI/2)
})}
