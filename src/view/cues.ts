// Rally cues: where the potato is going, who it is going to, when a swing connects and what the fuse will cost.
// Presentation only. It reads the simulation and never writes to it.
// 'rally' is the shipped look. 'classic' is the pre-polish baseline, kept for matched before-and-after frames (?cue=classic).
import * as T from 'three'
import { COLORS } from './cast'
import { FEEL, type Ball, type Player, type SimulationWorld } from '../sim/SimulationWorld'

export type CueStyle='classic'|'rally'
/** What a player's tag should say: the potato is theirs, a press connects now, they hit last, or the next serve is theirs. */
export type Call=''|'yours'|'now'|'safe'|'serve'

const FLAT=-Math.PI/2,LANES=96,STEPS=24,FULL_FUSE=7.5
const obj=new T.Object3D(),tint=new T.Color(),white=new T.Color('#ffffff')
const flat=(color:string,opacity:number)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})

function chevron(){
 const s=new T.Shape();s.moveTo(0,-.40);s.lineTo(.44,.04);s.lineTo(.44,.30);s.lineTo(0,-.14);s.lineTo(-.44,.30);s.lineTo(-.44,.04);s.closePath()
 return new T.ShapeGeometry(s).rotateX(FLAT)
}
const hullMaterial=new T.MeshBasicMaterial({color:'#0e1f1a',side:T.BackSide})
/** A dark toy outline so foil reads on asphalt and on grass, plus a shell that `flash` can light up over the whole payload. */
export function outline(model:T.Group,flash:T.Material){
 const hulls:T.Mesh[]=[]
 for(const piece of [...model.children] as T.Mesh[]){const hull=new T.Mesh(piece.geometry,hullMaterial);hull.scale.setScalar(1.17);hull.visible=false;model.add(hull);hulls.push(hull);const shell=new T.Mesh(piece.geometry,flash);shell.scale.setScalar(1.05);shell.renderOrder=2;model.add(shell)}
 return hulls
}

/** Time until the ball passes this player on its present line, or Infinity. Mirrors the guided-match receive test. */
export function arrival(p:Player,b:Ball){
 const x=p.x-b.pos.x,z=p.z-b.pos.z,sq=b.vel.x*b.vel.x+b.vel.z*b.vel.z
 if(!b.active||!p.alive||sq<9)return Infinity
 const t=(x*b.vel.x+z*b.vel.z)/sq
 if(t<-.035||t>1.45||Math.hypot(x-b.vel.x*t,z-b.vel.z*t)>2.85)return Infinity
 return b.pos.y+b.vel.y*t-6.5*t*t<=p.y+3.25?t:Infinity
}
const reachOf=(p:Player)=>FEEL.reach*(p.bigSwing>0?1.55:1)*(p.zoned>0?.65:1)
/** The simulation's blast radius for this payload. */
export const blastRadius=(b:Ball)=>(b.kind==='pot'||b.kind==='tank'?11:FEEL.radius)*(b.mini?.55:1)*(b.heat>1.1?1.4:1)

export class Cues{
 root=new T.Group();calls:Call[]=[]
 /** Player whose reach ring is shown before the first serve, or -1. */
 preview=-1
 private geometry:T.BufferGeometry[]=[];private materials:T.Material[]=[]
 private lane:T.InstancedMesh;private reach:T.Mesh[]=[];private guard:T.Mesh[]=[]
 private fuseBack:T.Mesh[]=[];private fuseFace:T.Mesh[]=[];private danger:T.Mesh[]=[];private wedges:T.RingGeometry[]=[]
 private solo:boolean
 constructor(w:SimulationWorld){
  const keep=<G extends T.BufferGeometry>(g:G)=>{this.geometry.push(g);return g},own=<M extends T.Material>(m:M)=>{this.materials.push(m);return m}
  const ground=(g:T.BufferGeometry,m:T.Material,y:number)=>{const mesh=new T.Mesh(g,m);mesh.rotation.x=FLAT;mesh.position.y=y;mesh.visible=false;this.root.add(mesh);return mesh}
  this.solo=w.players.filter(p=>!p.seat.bot).length===1
  this.lane=new T.InstancedMesh(keep(chevron()),own(flat('#ffffff',.92)),LANES);this.lane.count=0;this.lane.frustumCulled=false;this.lane.position.y=.072;this.lane.instanceMatrix.setUsage(T.DynamicDrawUsage);this.root.add(this.lane)
  const ring=keep(new T.RingGeometry(.945,1,64)),thin=keep(new T.RingGeometry(.978,1,72)),arc=keep(new T.RingGeometry(.93,1,40,1,0,Math.PI*1.45)),back=keep(new T.RingGeometry(.70,1.20,48))
  for(let i=0;i<=STEPS;i++)this.wedges.push(keep(new T.RingGeometry(.80,1.10,48,1,Math.PI/2,-Math.PI*2*i/STEPS)))
  for(const p of w.players){this.reach.push(ground(ring,own(flat(COLORS[p.id],.6)),.066));this.guard.push(ground(arc,own(flat('#bff3df',.7)),.06));this.calls.push('')}
  for(let i=0;i<w.balls.length;i++){
   this.fuseBack.push(ground(back,own(flat('#0e1f1a',.72)),.068));this.fuseFace.push(ground(this.wedges[STEPS],own(flat('#fff6d8',.97)),.076))
   this.danger.push(ground(thin,own(flat('#ff3b1f',.8)),.058))
  }
 }
 dispose(){for(const g of this.geometry)g.dispose();for(const m of this.materials)m.dispose();this.lane.dispose()}
 update(w:SimulationWorld,alpha:number,time:number,style:CueStyle){
  const on=style!=='classic',players=w.players,rim=w.arena.bounds.radius
  let lanes=0,live=false
  for(let k=0;k<players.length;k++){
   const p=players[k],g=this.guard[k];this.calls[k]='';this.reach[k].visible=false
   // Protection after a seat: a mint arc circles the feet and fades as the grace period runs out.
   g.visible=on&&p.alive&&p.dizzy<=0&&p.stun<=0&&p.dizzyCD>0
   if(g.visible){g.position.set(p.x,.06,p.z);g.scale.setScalar(1.12);g.rotation.z=time*5;(g.material as T.MeshBasicMaterial).opacity=Math.min(.75,p.dizzyCD*.9)}
  }
  for(let i=0;i<w.balls.length;i++){
   const b=w.balls[i],show=on&&b.active
   this.fuseBack[i].visible=this.fuseFace[i].visible=show;this.danger[i].visible=false
   if(!show)continue
   live=true
   const x=T.MathUtils.lerp(b.prev.x,b.pos.x,alpha),y=T.MathUtils.lerp(b.prev.y,b.pos.y,alpha),z=T.MathUtils.lerp(b.prev.z,b.pos.z,alpha)
   const urgent=b.fuse<1.2,pulse=1+Math.sin(time*(urgent?26:7))*(urgent?.16:.05)
   // Whoever the ball reaches first on this line is the receiver. A called serve or CPU route counts before it is close.
   let to=-1,eta=Infinity
   for(const p of players){if(p.id===b.owner||p.stun>0||p.dizzy>0)continue;const t=arrival(p,b);if(t<eta){eta=t;to=p.id}}
   if(to<0&&b.aimedAt>=0&&b.aimedAt!==b.owner&&players[b.aimedAt]?.alive)to=b.aimedAt
   if(b.owner>=0&&players[b.owner]?.alive)this.calls[b.owner]='safe'
   const flatSpeed=Math.hypot(b.vel.x,b.vel.z),hx=flatSpeed>0?b.vel.x/flatSpeed:0,hz=flatSpeed>0?b.vel.z/flatSpeed:1
   const target=to>=0?players[to]:undefined,human=!!target&&!target.seat.bot,strong=human&&this.solo
   let now=false
   if(target){
    const reach=reachOf(target),gap=Math.hypot(target.x-x,target.z-z)
    // "Now" means a press this frame connects: the potato enters reach inside the swing buffer.
    now=(gap-reach)/Math.max(1,flatSpeed)<=FEEL.buffer+.03&&y<target.y+3.4
    if(human){
     this.calls[to]=now?'now':'yours'
     const r=this.reach[to],m=r.material as T.MeshBasicMaterial;r.visible=true;r.position.set(target.x,.066,target.z);r.scale.setScalar(reach*(now?1+Math.sin(time*30)*.03:1));m.color.set(now?'#ffd60a':COLORS[to]);m.opacity=now?1:.55
    }
   }
   // The fuse drains around the potato's ground marker and turns red for the last beats.
   const face=this.fuseFace[i],back=this.fuseBack[i],step=Math.max(0,Math.min(STEPS,Math.ceil(b.fuse/FULL_FUSE*STEPS)))
   back.position.set(x,.068,z);face.position.set(x,.076,z);face.geometry=this.wedges[step];face.scale.setScalar(pulse);back.scale.setScalar(pulse)
   ;(face.material as T.MeshBasicMaterial).color.set(urgent?'#ff3b1f':b.fuse<3?'#ffd60a':'#fff6d8')
   // In the final beats the blast radius is drawn, so a lost heart has a visible cause.
   if(b.fuse<1.3){const d=this.danger[i];d.visible=true;d.position.set(x,.058,z);d.scale.setScalar(blastRadius(b));(d.material as T.MeshBasicMaterial).opacity=.25+.6*(1-b.fuse/1.3)}
   if(flatSpeed>3){
    let far=target?(target.x-x)*hx+(target.z-z)*hz-reachOf(target)+.45:0
    if(!target&&rim){const along=x*hx+z*hz,c=x*x+z*z-(rim-.46)**2;far=-along+Math.sqrt(Math.max(0,along*along-c))}
    far=Math.min(far,24);const gap=strong?1.3:2.1,size=strong?1.3:human?.9:.52
    tint.set(strong?'#ffd60a':target?COLORS[to]:'#cfd8d2');if(strong&&now)tint.lerp(white,.5)
    for(let s=.8+(time*(human?8:5))%gap;s<far&&lanes<LANES;s+=gap){obj.position.set(x+hx*s,0,z+hz*s);obj.rotation.set(0,Math.atan2(hx,hz),0);obj.scale.setScalar(size);obj.updateMatrix();this.lane.setMatrixAt(lanes,obj.matrix);this.lane.setColorAt(lanes++,tint)}
   }
  }
  this.lane.count=lanes;this.lane.visible=on;if(lanes){this.lane.instanceMatrix.needsUpdate=true;if(this.lane.instanceColor)this.lane.instanceColor.needsUpdate=true}
  if(on&&!live&&!w.finished&&players[w.serveTo]?.alive)this.calls[w.serveTo]='serve'
  const p=on&&!live?players[this.preview]:undefined
  if(p){const r=this.reach[p.id],m=r.material as T.MeshBasicMaterial;r.visible=true;r.position.set(p.x,.066,p.z);r.scale.setScalar(reachOf(p)*(1+Math.sin(time*5)*.035));m.color.set('#ffd60a');m.opacity=.85}
 }
}
