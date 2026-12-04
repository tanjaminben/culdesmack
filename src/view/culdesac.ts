import * as T from 'three'
import { Builder,model } from './kit'
import { texture } from './textures'

const roadRadius=11.6, sidewalkRadius=13.62
// The simulation holds play inside this circle. The street marks it, so a rebound off the rim has a visible cause.
const edgeRadius=16.5
// Ground layers, low to high. All of them stay under the field's contact shadows, rings and cues, which start at y=.036.
const roadTop=.008, driveTop=.016, walkTop=.024, paintTop=.03
const glass='#698d9b',foundation='#aba595',mulch='#926951',chalk='#e8e4cf',concrete='#c9c0ab',ink='#293c3c',iron='#62777b',cream='#f8eed4'
type Roofline='front'|'side'|'hip'
// One row per lot, clockwise from the street mouth seen from above. `side` is the garage side, `setback` the distance
// from the court centre. Each lot carries one landmark a player can name from the game camera:
// 0 dish on a hip roof · 1 wine minivan · 2 kiddie pool · 3 open garage · 4 long porch and hoop · 5 pickup and pickets · 6 back dormers by the red maple
const plans:{deg:number;setback:number;side:1|-1;wall:string;roof:string;trim:string;accent:string;height:number;roofline:Roofline}[]=[
 {deg:46, setback:22,side:1, wall:'#c4d9c4',roof:'#474d55',trim:'#eee9d8',accent:'#3a7164',height:2.54,roofline:'hip'},
 {deg:91, setback:22.5,side:-1,wall:'#e3c6ad',roof:'#6b5548',trim:'#f6edce',accent:'#804e43',height:3.85,roofline:'front'},
 {deg:138,setback:22,side:1, wall:'#bdcfe0',roof:'#93594a',trim:'#e2e6db',accent:'#4b6985',height:3.08,roofline:'front'},
 {deg:180,setback:20.4,side:1, wall:'#efddb8',roof:'#4f6261',trim:'#eee9d8',accent:'#6d7458',height:2.54,roofline:'hip'},
 {deg:223,setback:20.6,side:-1,wall:'#cd8d78',roof:'#4d4f5e',trim:'#f6edce',accent:'#3a7164',height:3.85,roofline:'front'},
 {deg:269,setback:22.5,side:1, wall:'#ece6d6',roof:'#4c6079',trim:'#e2e6db',accent:'#804e43',height:3.08,roofline:'side'},
 {deg:314,setback:22,side:1, wall:'#e0c5aa',roof:'#3f5f50',trim:'#eee9d8',accent:'#4b6985',height:2.54,roofline:'side'}
]
export const lots=plans.map(p=>({angle:p.deg*Math.PI/180,garage:p.side*2.63,radius:p.setback}))
const frontDoor=(garage:number)=>-.72*Math.sign(garage)

/** Flat concrete or paint whose top sits at `top`. */
const pave=(b:Builder,x:number,z:number,w:number,d:number,color:string,top:number,ry=0)=>b.add('slab',x,top-.03,z,w,.06,d,color,0,ry)

function windowUnit(b:Builder,x:number,y:number,z:number,width:number,height:number,trim:string,accent:string){
 b.box(x,y,z,width+.15,height+.16,.11,trim).box(x,y,z+.07,width,height,.075,glass)
 b.box(x,y,z+.12,.061,height,.034,trim).box(x,y-.055,z+.12,width,.05,.035,trim)
 for(const end of [-1,1])b.box(x+end*(width*.5+.16),y,z+.018,.19,height+.04,.087,accent)
 b.box(x,y-height*.5-.09,z+.06,width+.27,.105,.22,trim)
}

function roof(b:Builder,x:number,y:number,z:number,w:number,h:number,d:number,face:string,roofColor:string,trim:string){
 b.add('gable',x,y,z,w,h,d,roofColor)
 b.add('gable',x,y-.055,z+d*.5+.008,w*.91,h*.83,.065,face)
 b.beam(x-w*.5,y-h*.5,z+d*.5+.055,x,y+h*.5,z+d*.5+.055,.103,trim)
 b.beam(x,y+h*.5,z+d*.5+.055,x+w*.5,y-h*.5,z+d*.5+.055,.103,trim)
 b.box(x,y-h*.5,z+d*.5,w+.06,.105,.16,trim)
}

const chimney=(b:Builder,x:number,z:number,top:number,w=.62)=>b.box(x,top-.8,z,w,1.6,.55,'#a96850').box(x,top+.06,z,w+.12,.15,.69,'#b28b76')

/** A parked car, nose toward the garage. The wagons' toy proportions, a size down so it clears the boundary. */
function car(b:Builder,x:number,z:number,paint:string,kind:'van'|'pickup'){
 const w=1.8,l=3.45
 for(const sx of [-1,1])for(const sz of [-1,1]){
  b.add('tube',x+sx*w*.48,.46,z+sz*l*.31,.84,.21,.84,ink,0,0,Math.PI/2);b.add('tube',x+sx*w*.54,.46,z+sz*l*.31,.42,.12,.42,cream,0,0,Math.PI/2)
  b.box(x+sx*w*.31,.88,z+sz*l*.502,.35,.2,.09,sz<0?'#fff1aa':'#c24330')}
 b.box(x,.47,z+l*.51,w*.9,.19,.16,iron).box(x,.47,z-l*.51,w*.9,.19,.16,iron).box(x,.74,z,w,.62,l,paint)
 if(kind==='van'){
  b.box(x,1.44,z+.14,w*.9,.84,l*.74,glass).box(x,1.92,z+.14,w*.96,.16,l*.78,paint)
  for(const dz of [-.36,-.06,.36])b.box(x,1.44,z+.14+dz*l,w*.94,.84,.15,paint)
 }else{
  b.box(x,1.40,z-l*.15,w*.88,.76,l*.30,glass).box(x,1.84,z-l*.15,w*.94,.14,l*.34,paint).box(x,1.40,z+.02*l,w*.92,.76,.13,paint)
  for(const sx of [-1,1])b.box(x+sx*w*.45,1.14,z+l*.27,.14,.3,l*.44,paint)
  b.box(x,1.14,z+l*.485,w*.92,.3,.12,paint);b.add('slab',x,1.065,z+l*.27,w*.76,.03,l*.4,'#343b3e')
 }
}

function home(index:number){
 return model('maple-frontage-'+index,b=>{
  const p=plans[index],{wall,trim,accent}=p,roofColor=p.roof,h=p.height,radius=p.setback,sign=p.side,garage=sign*2.63,cx=-1.44*sign,doorX=frontDoor(garage),eave=h+.23
  // Every front walk meets the public sidewalk. Every driveway starts at its own garage door.
  const apron=radius-Math.sqrt(roadRadius*roadRadius-garage*garage)+.15
  pave(b,garage,(apron+1.52)*.5,3.1,apron-1.52,'#c3b9a4',driveTop)
  for(let z=2.25;z<apron;z+=1.66)pave(b,garage,z,3.06,.038,'#a79f8d',driveTop+.006)
  const walk=radius-Math.sqrt(sidewalkRadius*sidewalkRadius-doorX*doorX)
  pave(b,doorX,(2.15+walk)*.5,.87,walk-2.15+.32,'#cdc3ac',driveTop)
  for(let z=3.9;z<walk;z+=.9)pave(b,doorX,z,.85,.033,'#b1a791',driveTop+.006)
  // Main block and its roofline.
  b.box(cx,.16,0,4.52,.33,4.18,foundation).box(cx,h*.5+.23,0,4.47,h,4.09,wall,0,'vinyl')
  if(p.roofline==='front')roof(b,cx,eave+.74,0,4.95,1.54,4.62,wall,roofColor,trim)
  else if(p.roofline==='side'){
   b.add('gable',cx,eave+.65,0,4.63,1.38,5.0,roofColor,0,Math.PI/2)
   for(const end of [-1,1])b.add('gable',cx+end*2.5,eave+.6,0,4.2,1.2,.07,wall,0,Math.PI/2)
   for(const z of [-2.22,2.22])b.box(cx,eave-.01,z,4.99,.14,.24,trim)
  }else{b.add('hip',cx,eave+.5,0,5.1,1.15,4.75,roofColor);b.box(cx,eave-.03,0,4.85,.13,4.45,trim)}
  // Garage.
  b.box(garage,.16,-.28,3.33,.34,4.46,foundation).box(garage,1.25,-.28,3.26,2.17,4.42,wall,0,'vinyl')
  roof(b,garage,2.77,-.28,3.65,.91,4.85,trim,roofColor,trim)
  b.box(garage,1.13,1.98,2.82,1.98,.12,trim)
  if(index===3){
   // Door rolled up, sedan backed halfway out.
   b.add('slab',garage,1.10,2.04,2.61,1.73,.06,'#30373b');b.box(garage,1.87,2.08,2.61,.2,.09,'#ded9c8')
   b.box(garage,.74,2.44,1.8,.62,1.1,'#34496b').box(garage,1.2,2.24,1.6,.5,.62,glass).box(garage,1.48,2.16,1.64,.1,.5,'#34496b').box(garage,.5,3.0,1.72,.18,.14,iron)
   for(const sx of [-1,1]){b.box(garage+sx*.62,.88,2.99,.32,.18,.07,'#c24330');b.add('tube',garage+sx*.88,.44,2.5,.8,.2,.8,ink,0,0,Math.PI/2)}
  }else{
   b.box(garage,1.10,2.065,2.61,1.73,.073,'#ded9c8')
   for(let k=0;k<5;k++)b.add('slab',garage,.38+k*.30,2.112,2.54,.03,.02,'#b4b3a6')
   for(const n of [-1,0,1])b.box(garage+n*.72,1.78,2.123,.55,.20,.026,glass)
   b.box(garage,1.08,2.13,.21,.065,.05,'#65695e')
  }
  // Front door and porch. Three porch silhouettes: gabled portico, long covered porch, flat ranch canopy.
  b.box(doorX,1.20,2.09,.98,2.08,.12,trim).box(doorX,1.18,2.17,.80,1.92,.10,accent)
  b.box(doorX,1.55,2.236,.49,.61,.035,glass).ball(doorX-.25,1.03,2.26,.09,.09,.10,'#ddc47b')
  if(index===4){
   b.box(cx,.16,2.76,4.5,.31,1.5,'#d7c8ae').box(doorX,.085,3.66,1.48,.16,.36,'#c2b8a8')
   for(const x of [cx+sign*2.1,cx+sign*.02,cx-sign*2.1])b.box(x,1.37,3.4,.15,2.2,.15,trim)
   b.box(cx,2.5,3.4,4.62,.17,.15,trim).box(cx-sign*1.04,.82,3.4,2.0,.09,.08,trim);b.add('box',cx,2.78,2.86,4.9,.14,1.85,roofColor,.22)
  }else{
   b.box(doorX,.16,2.72,1.68,.31,1.43,'#d7c8ae').box(doorX,.085,3.48,1.48,.16,.36,'#c2b8a8')
   for(const side of [-.70,.70])b.box(doorX+side,1.3,3.19,.115,2.31,.115,trim)
   if(index===3)b.box(doorX,2.5,2.78,2.5,.16,1.7,trim).box(doorX,2.61,2.78,2.3,.08,1.5,roofColor)
   else roof(b,doorX,2.64,2.51,1.95,.62,1.75,wall,roofColor,trim)
  }
  // Windows on the street face, both sides and the back, since two lots are seen from behind.
  windowUnit(b,cx-.99*sign,1.43,2.10,1.19,1.02,trim,accent)
  if(h>3){for(const n of [-.99,.92])windowUnit(b,cx+n,eave-.58,2.10,.75,.72,trim,accent)}
  for(const side of [-1,1])for(const z of [-.99,.8]){
   const x=cx+side*2.26;b.box(x,h*.57,z,.10,.97,.94,trim).box(x+side*.055,h*.57,z,.075,.77,.74,glass)
   b.box(x+side*.097,h*.57,z,.035,.75,.045,trim)}
  for(const n of [-1.05,1.05])b.box(cx+n,h*.57,-2.07,1.06,.97,.10,trim).box(cx+n,h*.57,-2.125,.86,.77,.075,glass)
  // Planting bed, bin and a mailbox in the lot's door colour.
  b.add('slab',cx-1.01*sign,.069,2.64,1.98,.085,.85,mulch)
  for(let i=0;i<3;i++)b.add('facet',cx-(.39+i*.62)*sign,.40,2.70,.65,.62+i%2*.15,.61,i%2?'#5c8f57':'#447c59')
  if(index%2===0){b.box(garage+sign*1.96,.46,1.05,.56,.89,.62,'#44765b');b.box(garage+sign*1.96,.94,1.05,.62,.13,.68,'#546f54')}
  const mailX=garage-sign*2.05,mailZ=radius-12.4
  b.box(mailX,.64,mailZ,.125,1.28,.125,'#c28550').box(mailX,1.23,mailZ,.5,.38,.66,accent).box(mailX+.27,1.42,mailZ+.08,.06,.29,.23,'#c9523f')
  // The landmark.
  if(index===0){
   const x=cx-sign*.5,y=eave+1.0;b.tube(x,y+.35,-.2,.11,.9,iron)
   b.add('ball',x,y+1.0,-.2,1.7,1.7,.36,'#dfe1d8',.785);b.beam(x,y+1.0,-.2,x,y+1.5,-.7,.06,iron);b.ball(x,y+1.52,-.72,.2,.2,.2,'#8a9492')
  }
  if(index===1){chimney(b,cx-1.24,-.9,eave+1.6);car(b,garage-.3,4.1,'#7d3f4a','van')}
  if(index===2){
   chimney(b,cx-1.24,-.9,eave+1.6)
   const x=cx-sign*1.9,z=4.45;b.tube(x,.17,z,1.75,.34,'#e9a3b0');b.add('tube',x,.345,z,1.5,.03,1.5,'#00d4ff');b.ball(x+.3,.42,z-.2,.34,.3,.34,'#ffd60a')
   for(let i=0;i<5;i++)b.ball(cx-(.1+i*.42)*sign,.3,3.06,.24,.22,.24,i%2?'#f1e9d2':'#e58aa0')
  }
  if(index===3)chimney(b,cx,-.4,eave+1.45,1.1)
  if(index===4){
   chimney(b,cx-sign*1.5,-1.1,eave+1.75)
   b.box(garage,2.72,2.3,1.25,.8,.07,'#f1ede0').box(garage,2.6,2.345,.42,.3,.03,'#c9523f');b.add('ring',garage,2.42,2.62,.62,.62,.62,'#e2622f',Math.PI/2);b.add('cone',garage,2.24,2.62,.4,.34,.4,'#f3efe2',Math.PI)
  }
  if(index===5){
   chimney(b,cx+sign*1.2,.3,eave+1.6);car(b,garage+.3,4.1,'#3d6b4f','pickup')
   // White pickets down the side yard that faces the camera.
   const x=cx-sign*3.95;for(const y of [.36,.82])b.add('slab',x,y,.95,.07,.09,4.9,'#f4efe0')
   for(let z=-1.4;z<3.4;z+=.34)b.add('slab',x-sign*.05,.56,z,.06,1.0,.22,'#f4efe0')
   for(let i=0;i<5;i++)b.ball(cx-(.1+i*.42)*sign,.3,3.06,.24,.22,.24,i%2?'#f1e9d2':'#e9c25a')
  }
  if(index===6){
   chimney(b,cx+sign*1.9,-.2,eave+2.0)
   for(const n of [-1.15,1.15]){const x=cx+n;b.box(x,eave+.52,-1.3,.95,.75,1.1,wall).box(x,eave+.55,-1.86,.74,.56,.06,trim).box(x,eave+.55,-1.89,.56,.4,.05,glass);b.add('gable',x,eave+1.07,-1.36,1.25,.42,1.3,roofColor)}
  }
 })
}

function roadSurface(){
 const shape=new T.Shape(),half=3.18,angle=Math.asin(half/roadRadius),join=Math.sqrt(roadRadius**2-half**2)
 shape.moveTo(half,-38);shape.lineTo(half,-join)
 for(let i=0;i<=120;i++){const a=angle+(Math.PI*2-2*angle)*i/120;shape.lineTo(roadRadius*Math.sin(a),-roadRadius*Math.cos(a))}
 shape.lineTo(-half,-38);shape.closePath()
 const geo=new T.ShapeGeometry(shape),uv=geo.attributes.uv,pos=geo.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/7,pos.getY(i)/7)
 const material=new T.MeshStandardMaterial({map:texture('street'),roughness:.96})
 const mesh=new T.Mesh(geo,material);mesh.rotation.x=-Math.PI/2;mesh.position.y=roadTop;mesh.receiveShadow=true
 return mesh
}

/** Calmer mowing inside the boundary. Tint and tiling match the field's big lawn (460 units, 20 repeats) so the stripes run straight through. */
function playLawn(){
 const geo=new T.RingGeometry(roadRadius-.4,edgeRadius,120,1),uv=geo.attributes.uv,pos=geo.attributes.position
 for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/23,pos.getY(i)/23)
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#e2ddba',map:texture('turf'),roughness:.96}))
 mesh.rotation.x=-Math.PI/2;mesh.position.y=-.035;mesh.receiveShadow=true
 return mesh
}

/** The play boundary: HOA chalk across the lawns, a muted band where it crosses concrete, a stop bar and cones over the open street. */
function boundary(b:Builder){
 const at=(x:number)=>Math.asin(x/edgeRadius),cuts:[number,number,boolean][]=[[-at(3.18),at(3.18),true],[at(-4.93),at(-3.99),false],[at(3.99),at(4.93),false]]
 for(const l of lots)for(const [mid,half] of [[l.garage,1.55],[frontDoor(l.garage),.435]])cuts.push([l.angle-at(mid+half),l.angle-at(mid-half),false])
 cuts.sort((p,q)=>p[0]-q[0])
 const arc=(from:number,to:number,width:number,top:number,color:string)=>{
  const n=Math.max(1,Math.ceil((to-from)/.035)),step=(to-from)/n
  for(let i=0;i<n;i++){const a=from+(i+.5)*step;b.add('slab',Math.sin(a)*edgeRadius,top-.01,Math.cos(a)*edgeRadius,step*edgeRadius+.012,.02,width,color,0,a)}
 }
 cuts.forEach(([from,to,road],i)=>{
  if(road)arc(from,to,.2,roadTop+.012,chalk);else arc(from+.006,to-.006,.13,paintTop,'#8f9c8d')
  const next=i+1<cuts.length?cuts[i+1][0]:cuts[0][0]+Math.PI*2
  if(next-to>.03)arc(to+.012,next-.012,.16,.004,chalk)
 })
 for(const x of [-2.4,-1.2,0,1.2,2.4]){const z=Math.sqrt(edgeRadius*edgeRadius-x*x)
  b.box(x,.05,z,.46,.06,.46,'#c9642b');b.add('cone',x,.34,z,.36,.56,.36,'#e8742f');b.tube(x,.34,z,.2,.1,cream)}
 for(const side of [-1,1]){const x=side*4.46,z=Math.sqrt(edgeRadius*edgeRadius-x*x)+.2
  for(const end of [-.5,.5])for(const lean of [-.17,.17])b.beam(x+end,.03,z+lean,x+end,.44,z,.07,'#c28550')
  for(let k=0;k<5;k++)b.box(x+(k-2)*.26,.4,z,.27,.2,.07,k%2?'#e8742f':cream)}
}

function tree(b:Builder,x:number,z:number,s:number,leaf:string,slim=false){
 b.add('tube',x,1.7*s,z,.55*s,3.4*s,.55*s,'#805d42')
 const crown=slim?[[0,3.0,0,2.0,2.9],[.1,4.6,.05,1.8,2.9],[0,6.1,0,1.3,2.3]]:[[0,4.2,0,3.7,3.4],[-1.05,3.45,.27,2.6,2.4],[.9,3.8,.28,2.65,2.44],[.3,5.05,-.2,2.4,2.2]]
 for(const [dx,y,dz,w,tall] of crown)b.add('facet',x+dx*s,y*s,z+dz*s,w*s,tall*s,w*s,leaf)
}

export function culdesac(){
 const root=new T.Group(),road=roadSurface(),lawn=playLawn();root.name='Maple Court street';root.add(road,lawn)
 const masonry=model('maple-sidewalk',b=>{
  for(let j=0;j<144;j++){
   const a=(j+.5)*2*Math.PI/144,s=Math.sin(a),c=Math.cos(a),inMouth=c>0&&Math.abs(s)*roadRadius<3.48
   if(inMouth)continue
   const x=roadRadius*s,z=roadRadius*c
   const driveway=lots.some(l=>{const localX=-Math.cos(l.angle)*x+Math.sin(l.angle)*z;return Math.cos(a-l.angle)>.80&&Math.abs(localX-l.garage)<1.72})
   if(!driveway)pave(b,x,z,roadRadius*Math.PI/72+.018,.24,'#d0c8b4',walkTop,a)
   pave(b,s*sidewalkRadius,c*sidewalkRadius,sidewalkRadius*Math.PI/72+.012,1.02,j%4===1?'#c4baa5':concrete,walkTop,a)
  }
  // The stem's sidewalks start where they meet the ring, so the two never overlap.
  for(const sign of [-1,1])for(let z=11.8;z<37;z+=1.35){pave(b,sign*3.25,z,.18,1.36,'#d0c8b4',walkTop);if(z>12)pave(b,sign*4.46,z+.05,.94,1.32,concrete,walkTop)}
  b.tube(-4.35,1.27,11.03,.11,2.54,'#719086');b.box(-4.35,2.42,11.03,1.54,.37,.11,'#f7f0d6',0,'streetname')
  // Storm drains, a manhole and hopscotch chalk, all kept close to the asphalt's own value.
  for(const [x,z,a] of [[-11.45,-1.1,-1.67],[5.15,10.28,.46]]){pave(b,x,z,.81,.44,'#59615f',paintTop-.002,a);for(let i=-2;i<=2;i++)pave(b,x+i*.1*Math.cos(a),z-i*.1*Math.sin(a),.034,.32,'#3f4747',paintTop+.002,a)}
  b.tube(1.9,0,1.4,.94,.04,'#565b5f');for(let n=-2;n<=2;n++)pave(b,1.9+n*.13,1.4,.05,.56,'#6a6f70',roadTop+.016)
  for(let n=0;n<5;n++){const x=-5+(n%2)*.42,z=2+n*.56;for(const dx of [-.35,.35])pave(b,x+dx,z,.034,.56,'#a39680',roadTop+.01)
   for(const dz of [-.28,.28])pave(b,x,z+dz,.70,.035,'#959d90',roadTop+.01)}
  boundary(b)
 })
 root.add(masonry.clone())
 for(const [i,lot] of lots.entries()){
  const s=Math.sin(lot.angle),c=Math.cos(lot.angle),block=home(i).clone();block.name='Frontage '+(i+1);block.position.set(s*lot.radius,0,c*lot.radius);block.rotation.y=lot.angle+Math.PI
  root.add(block)
 }
 // Every tree in one model. Side-yard trees stand between the lots, well outside the boundary, so no canopy covers play.
 const trees=model('maple-trees',b=>{
  const leaves=['#47844c','#5c9955','#6ba75b'],polar=(deg:number,r:number)=>[Math.sin(deg*Math.PI/180)*r,Math.cos(deg*Math.PI/180)*r]
  for(let i=0;i<14;i++){const [x,z]=polar((i+.5)*360/14,29.5+i%3*1.4);tree(b,x,z,1.1+i%3*.14,leaves[i%3])}
  for(const [i,deg] of [114.5,159,201.5,246].entries()){const [x,z]=polar(deg,25.2);tree(b,x,z,.95,leaves[(i+1)%3])}
  const [px,pz]=polar(64,22.5),[mx,mz]=polar(297,22.5);tree(b,px,pz,1.05,'#86b062',true);tree(b,mx,mz,1.0,'#a9503f')
 })
 root.add(trees.clone())
 return {root,dispose(){for(const m of [road,lawn]){m.geometry.dispose();m.material.dispose()}}}
}
