import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/sim/match'
import { FEEL } from '../src/sim/SimulationWorld'
import { maple, seats } from '../src/maple'
import type { Player } from '../src/sim/SimulationWorld'

function court(teams=false) {
  const players=seats().map(s=>({...s,bot:false}))
  const w=new Match({arena:{...maple,props:[],hazards:[]},seats:players,fieldPickups:false,seed:113,teams})
  w.serveIn=1000
  for(const [i,p] of w.players.entries()){p.x=p.px=0;p.z=p.pz=2*i;p.yaw=0;p.aimX=0;p.aimZ=1}
  return w
}
function step(w:Match,n:number){for(let i=0;i<n;i++)w.step()}
function swing(w:Match,p:Player){p.input.swing=true;w.step();p.input.swing=false}
function swats(w:Match){return w.events.filter(e=>e.type==='swat')}

test('a swing charges in exactly fifteen 60 Hz steps and extra hold adds no power',()=>{
  for(const [frames,full] of [[14,false],[15,true],[60,true]] as const){
    const w=court(),p=w.players[0];w.players.forEach((v,i)=>{v.z=v.pz=i*4});p.input.hold=true;step(w,frames)
    assert.equal(p.flickReady,full);p.input.hold=false
    const b=w.spawn('russet',p.x,1.2,p.z+1,0,0,0,6)!
    swing(w,p);assert.equal(b.flickTo,full?1:-1)
    if(full)assert.equal(p.swingPower,1.2)
  }
})
test('an ordinary direct swing pops once per target, including when returning a potato with the pan',()=>{
  const w=court(),[p,v]=w.players;p.seat.gear=2
  const b=w.spawn('russet',0,1.25,1,0,0,0,7)!
  swing(w,p);step(w,18)
  assert.equal(b.hits,1);assert.equal(b.owner,0);assert.equal(p.stat.crits,1)
  assert.deepEqual(swats(w).map(e=>[e.value,e.detail]),[[1,'Tap']])
  assert.equal(v.x,0);assert.equal(v.z,2);assert.equal(v.dizzy+v.stun+v.dizzyCD,0)
  assert.equal(v.lives,3);assert.equal(v.stat.violations,0)
})
test('Big Swing stuns a rival for 0.45 seconds and all attackers share their recovery protection',()=>{
  const w=court(),[first,target,second]=w.players
  first.bigSwing=8;second.bigSwing=8;second.z=4.8;second.yaw=Math.PI;second.aimZ=-1
  swing(w,first);assert.equal(target.dizzy,FEEL.whackStun);assert.equal(target.dizzyCD,FEEL.whackStun+FEEL.stunGrace)
  target.input.x=1;step(w,15);assert.equal(target.x,0)
  swing(w,second);assert.ok(target.dizzy<.21);assert.equal(swats(w).filter(e=>e.value===target.id&&e.detail==='Big Swing').length,1)
  step(w,13);assert.equal(target.dizzy,0);assert.ok(target.dizzyCD>2.4)
  step(w,1);assert.ok(target.x>0);target.input.x=0
  step(w,20);swing(w,first);assert.equal(target.dizzy,0);assert.equal(target.lives,3)
  step(w,130);assert.equal(target.dizzyCD,0);swing(w,second);assert.equal(target.dizzy,FEEL.whackStun)
  assert.equal(first.stat.hits+second.stat.hits,0);assert.equal(target.lives,3)
})
test('bunting, missing the arc, and a friendly powered tap do not stun',()=>{
  const w=court(true),[p,behind,ally,far]=w.players
  behind.z=-2;ally.z=2;far.z=4.7;p.bigSwing=8;p.input.bunt=true;w.step();p.input.bunt=false
  step(w,23);assert.equal(swats(w).length,0)
  swing(w,p);assert.deepEqual(swats(w).map(e=>[e.value,e.detail]),[[ally.id,'Tap']])
  for(const v of [behind,ally,far])assert.equal(v.stun+v.dizzy,0)
})
test('a player protected after a Big Swing whack can also shake off a charged potato',()=>{
  const w=court(),[p,t]=w.players;p.bigSwing=8;swing(w,p);step(w,40);assert.equal(t.dizzy,0)
  const b=w.spawn('russet',t.x,t.y+1.2,t.z-.35,0,0,20,3)!;b.flickTo=t.id;b.flickTTL=.4;b.owner=p.id
  w.step();assert.equal(t.dizzy,0);assert.equal(b.flickTo,-1)
})
test('opening returns give time to react and one casserole can only cost a player one heart',()=>{
  const w=court(),[p,v]=w.players
  const ball=w.spawn('russet',0,1.2,0,0,0,1,.01)!
  w.hit(p,ball,'swing',false);assert.ok(ball.fuse>=3.2)
  ball.fuse=.01;w.hit(v,ball,'bunt',false);assert.ok(ball.fuse>=2)
  w.retire(ball);const casserole=w.spawn('casserole',v.x,1.2,v.z,0,0,1,4)!
  w.hit(p,casserole,'swing',true)
  const parts=w.balls.filter(b=>b.active);assert.equal(parts.length,3)
  for(const b of parts){b.pos.set(v.x,1,v.z);w.blast(b)}
  assert.equal(v.lives,2);assert.equal(v.stat.violations,1)
})
test('a fresh tank survives a hard wall impact and a mature one reports the collision',()=>{
  for(const hits of [0,1,2,3]){
    const w=court(),b=w.spawn('tank',15.85,1.5,0,50,0,0,7)!;b.age=3;b.hits=hits;w.step()
    assert.equal(b.active,hits<3)
    if(hits===3)assert.ok(w.events.some(e=>e.type==='ruling'&&e.detail==='Hard tank impact'&&e.value===3))
  }
})
