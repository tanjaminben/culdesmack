import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/sim/match'
import { GuidedMatch, ShotLab } from '../src/sim/guided'
import { maple,seats } from '../src/maple'
import { arenas,roster,gearNames } from '../src/content'
import {lineCount} from '../src/broadcast'
const bare={...maple,bounds:{width:32,length:26,fenceHeight:2},props:[],modeConfig:{defaultFuseSec:7.5,payloadPool:['russet']}}
test('a wall changes the angle only at contact, then moving the receiver cannot bend the potato',()=>{
 const bank=(human:boolean)=>{const group=seats(!human).slice(0,1),w=new Match({arena:bare,seats:group,seed:9});w.serveIn=500
  const p=w.players[0];p.x=3;p.z=11;const b=w.spawn('russet',14.85,2.8,0,37,0,16,7)!
  for(let i=0;i<8&&b.vel.x>0;i++)w.step();assert.ok(b.vel.x<0&&b.vel.z>0);return {w,p,b}}
 const actual=bank(true),reference=bank(false),a=actual.b.vel,r=reference.b.vel
 const angle=Math.atan2(a.z,a.x),speed=Math.hypot(a.x,a.z),bias=Math.abs(angle-Math.atan2(r.z,r.x))
 assert.ok(bias>0&&bias<=4*Math.PI/180+1e-8);assert.ok(Math.abs(speed-Math.hypot(r.x,r.z))<.001)
 const startX=actual.b.pos.x,startZ=actual.b.pos.z
 for(let i=0;i<15;i++){actual.p.x=-8;actual.p.z=i%2?10:-10;actual.w.step()
  assert.ok(Math.abs(Math.atan2(a.z,a.x)-angle)<1e-8)
  const dx=actual.b.pos.x-startX,dz=actual.b.pos.z-startZ;assert.ok(Math.abs(dx*Math.sin(angle)-dz*Math.cos(angle))<.001)}
})
test('a fast potato strikes a thin fence in its path and reflects off it',()=>{
 const arena={...bare,props:[{prefab:'fence',pos:[0,0,0] as [number,number,number]}]}
 const w=new GuidedMatch({arena,seats:seats().slice(0,1),seed:5});w.serveIn=500
 const b=w.spawn('russet',0,.89,1.65,0,0,-174,7)!
 w.step();assert.ok(b.vel.z>0);assert.ok(b.pos.z>.3);assert.ok(Math.abs(b.vel.x)<.001)
})
test('a live serve passes a stationary batter at speed and continues straight when they step aside',()=>{
 const w=new GuidedMatch({arena:bare,seats:seats().slice(0,2),seed:8});w.serve();w.serveIn=500
 const b=w.balls[0],p=w.players[0],x=b.pos.x,vz=b.vel.z
 for(let i=0;i<51;i++){if(i>28)p.input.x=1;w.step();assert.ok(Math.abs(b.pos.x-x)<.00001);assert.ok(Math.abs(b.vel.z-vz)<.00001)}
 assert.ok(b.pos.z>p.z+.5);assert.equal(b.owner,-1)
})
test('all five payloads remain inside both axes on high-speed diagonal and corner returns',()=>{
 for(const kind of ['russet','soda','tank','pot','casserole'] as const){const w=new Match({arena:bare,seats:seats(),seed:14})
  const b=w.spawn(kind,14,1.3,11,154,3,146,7)!;for(let n=0;n<300;n++){w.step();if(!b.active)break;assert.ok(Math.abs(b.pos.x)<=16&&Math.abs(b.pos.z)<=13,kind+' escaped at '+n)}}})
test('a held swing locks the nearest actual opponent and seats them on contact for 1.45 seconds',()=>{
 const w=new ShotLab({arena:bare,seats:seats().slice(0,2),seed:1});const p=w.players[0],r=w.players[1];p.input.hold=true
 for(let i=0;i<34;i++)w.step();p.input.hold=false;p.input.swing=true;w.step();p.input.swing=false
 assert.equal(w.balls[0].flickTo,1);for(let i=0;i<90&&r.dizzy<=0;i++)w.step();assert.ok(r.dizzy>1.4&&r.dizzy<1.5)
 const x=r.x;r.input.x=1;for(let i=0;i<30;i++)w.step();assert.equal(r.x,x);assert.ok(r.dizzy>0);for(let i=0;i<80;i++)w.step();assert.equal(r.dizzy,0)
})
test('a charged flick travels toward the original position, so a moving rival can dodge it',()=>{
 const group=seats().slice(0,2);group[1].bot=false
 const w=new Match({arena:bare,seats:group,seed:7});w.serveIn=500
 const [p,rival]=w.players;p.x=-6;p.z=0;rival.x=7;rival.z=0
 const b=w.spawn('russet',p.x,1.2,p.z,0,0,0,8)!;p.charge=.25;w.hit(p,b,'swing',false)
 assert.equal(b.flickTo,1);rival.input.z=1
 for(let i=0;i<44&&b.pos.x<9;i++){w.step();assert.ok(Math.abs(b.vel.z)<.001)}
 assert.ok(rival.z>2&&b.pos.x>7);assert.equal(rival.dizzy,0)
})
test('a bunt kills most of the speed of a drive',()=>{
 const check=(shot:'bunt'|'swing')=>{const w=new ShotLab({arena:bare,seats:seats().slice(0,1),seed:1});w.step();w.players[0].input[shot]=true;w.step();w.players[0].input[shot]=false
 const v=w.balls[0].vel;return [Math.hypot(v.x,v.z),v.y]}
 const tap=check('bunt'),drive=check('swing');assert.ok(tap[0]<drive[0]*.2)
})
test('all venues, neighbors, tools and commentary decks are reachable data',()=>{assert.equal(arenas.length,16);assert.equal(new Set(arenas.map(a=>a.id)).size,16);assert.equal(roster.length,12);assert.equal(gearNames.length,8);assert.ok(lineCount>=300)})
