import * as T from 'three'
import { boosts } from '../sim/pickups'
import type { CourtPickup } from '../sim/pickups'
import { model } from './kit'

const labels=new Map<number,T.SpriteMaterial>()
function labelMaterial(kind:number){
 const existing=labels.get(kind);if(existing)return existing
 const canvas=document.createElement('canvas');canvas.width=360;canvas.height=64
 const g=canvas.getContext('2d')!,boost=boosts[kind],face='800 36px "Barlow Condensed","Arial Narrow",sans-serif'
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 // The same pill as a player tag: ink fill, a border in the pickup's colour, a hard shadow under it.
 const draw=()=>{g.clearRect(0,0,360,64);g.font=face;g.textAlign='center';g.textBaseline='middle';(g as unknown as {letterSpacing:string}).letterSpacing='2px'
  const text=boost.name.toUpperCase(),w=Math.min(352,g.measureText(text).width+52),x=180-w/2
  g.fillStyle='#08130f';g.beginPath();g.roundRect(x,8,w,52,26);g.fill()
  g.fillStyle='#10231c';g.strokeStyle=boost.color;g.lineWidth=5;g.beginPath();g.roundRect(x+2.5,4.5,w-5,47,23.5);g.fill();g.stroke()
  g.fillStyle='#fff6dc';g.fillText(text,180,29);tex.needsUpdate=true}
 draw();document.fonts?.load(face).then(draw,()=>{})
 const mat=new T.SpriteMaterial({map:tex,depthWrite:false});labels.set(kind,mat);return mat
}
function icon(kind:number){return model('court-pickup-'+kind,b=>{
 if(kind===0){
  b.beam(-.38,-.67,0,-.04,-.1,0,.15,'#6e4636');b.ball(-.40,-.69,0,.25,.17,.25,'#f8d08d')
  b.beam(-.055,-.14,0,.43,.68,0,.34,'#ffcc49');b.ball(.43,.69,0,.35,.34,.35,'#ffdb79');b.beam(-.10,-.23,0,-.025,-.10,0,.22,'#f4efe0')
 }else if(kind===1){
  b.tube(0,0,0,.66,1.07,'#16979a');for(const y of [-.53,.52])b.tube(0,y,0,.69,.09,'#dce9dc')
  b.tube(0,.574,0,.36,.025,'#7a9395');b.add('ring',0,.60,0,.19,.19,.19,'#e7eece',Math.PI/2)
  b.beam(.13,.38,.32,-.085,.035,.338,.12,'#fff19a');b.box(.005,.035,.337,.27,.095,.07,'#fff19a');b.beam(.1,.04,.338,-.12,-.34,.32,.12,'#fff19a')
 }else{
  b.box(0,-.36,0,.64,.37,.38,'#a95643').ball(0,.11,0,.78,1.03,.49,'#ef8554')
  b.ball(-.36,.11,.025,.38,.51,.36,'#e27849');b.box(0,-.29,.21,.66,.13,.08,'#ffe0ab')
  for(let i=-1;i<=1;i++){b.beam(-.22,.29+i*.1,.23,.22,.02+i*.1,.23,.026,'#ffd095')}
 }
})}

export class PickupDisplay{
 root=new T.Group();objects:{item:CourtPickup;group:T.Group;token:T.Group;ring:T.Group;pad:T.Group;label:T.Sprite}[]=[]
 constructor(items:CourtPickup[]){
  for(const item of items){
   const group=new T.Group(),token=icon(item.kind).clone(),color=boosts[item.kind].color
   const ring=model('pickup-marker-'+item.kind,b=>{b.add('ring',0,.09,0,1.55,1.55,.70,color,Math.PI/2);for(let i=0;i<4;i++){const a=i*Math.PI/2;b.add('slab',Math.sin(a)*.87,.10,Math.cos(a)*.87,.14,.07,.15,color,0,a)}}).clone()
   // Quiet marker for the cued presentation: square corner brackets, so a pickup never reads as the potato's ring.
   const pad=model('pickup-pad-'+item.kind,b=>{for(const sx of [-1,1])for(const sz of [-1,1]){b.add('slab',sx*.62,.07,sz*.80,.42,.05,.10,color);b.add('slab',sx*.80,.07,sz*.62,.10,.05,.42,color)}}).clone();pad.visible=false
   group.position.set(item.x,0,item.z);group.add(ring,pad,token)
   const label=new T.Sprite(labelMaterial(item.kind));label.scale.set(3.35,.65,1);label.position.y=2.27;group.add(label)
   this.root.add(group);this.objects.push({item,group,token,ring,pad,label})
  }
 }
 update(time:number,quiet=false){
  for(const {item,group,token,ring,pad} of this.objects){
   ring.visible=!quiet;pad.visible=quiet
   group.visible=item.cooldown<=0;if(!group.visible)continue
   token.position.y=1.14+.095*Math.sin(time*2.7+item.kind)
   token.rotation.y=time*1.7+item.kind*.8;token.rotation.z=Math.sin(time*2+item.kind)*.10
  }
 }
}
