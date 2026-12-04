import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../src/sim/match'
import { maple,seats } from '../src/maple'
import { DT } from '../src/sim/types'

function emptyStreet(){
 const world=new Match({arena:{...maple,props:[]},seats:seats().slice(0,1),seed:44})
 world.serveIn=1000
 return world
}

test('the invisible circular lot line contains the ball and the runner in every direction',()=>{
 for(let i=0;i<24;i++){
  const w=emptyStreet(),p=w.players[0],angle=i*Math.PI/12,x=Math.cos(angle),z=Math.sin(angle),radius=maple.bounds.radius!
  p.x=x*(radius-.8);p.z=z*(radius-.8);p.input.x=x;p.input.z=z
  const b=w.spawn('russet',x*(radius-1.1),2,z*(radius-1.1),x*174,0,z*174,7)!
  w.step();assert.ok(b.vel.x*x+b.vel.z*z<0)
  for(let k=0;k<20;k++){w.step();assert.ok(Math.hypot(b.pos.x,b.pos.z)<=radius-.46+.0001);assert.ok(Math.hypot(p.x,p.z)<=radius-.66+.001)}
 }
})
test('collecting Big Swing extends a bat from 2.6 to 4.03 meters and increases exit speed',()=>{
 const launch=(boosted:boolean,offset:number)=>{
  const w=emptyStreet(),p=w.players[0]
  const pad=w.pickups[0];if(boosted){p.x=pad.x;p.z=pad.z;w.step();assert.ok(p.bigSwing>7.9&&pad.cooldown>0)}else{p.x=-8;p.z=0}
  p.aimX=1;p.aimZ=0;p.input.aimX=1;p.input.swing=true
  const b=w.spawn('russet',p.x+offset,1.28,p.z,0,0,0,6)!;w.step()
  return {hits:b.hits,speed:b.speed}
 }
 assert.equal(launch(false,3.55).hits,0);assert.equal(launch(true,3.55).hits,1)
 assert.ok(launch(true,2).speed>launch(false,2).speed*1.20)
})
test('an energy drink speeds up running by 40 percent, then expires and respawns',()=>{
 const w=emptyStreet(),p=w.players[0],drink=w.pickups[1];p.x=drink.x;p.z=drink.z;w.step()
 p.input.x=1;const from=p.x;w.step();const fast=p.x-from
 assert.ok(p.rush>6.9);p.input.x=0;p.x=0;p.z=10
 for(let i=0;i<8/DT;i++)w.step();assert.equal(p.rush,0);assert.ok(drink.cooldown>0)
 p.input.x=1;const ordinary=p.x;w.step();assert.ok(Math.abs(fast/(p.x-ordinary)-1.4)<.0001)
 p.input.x=0;for(let i=0;i<6/DT;i++)w.step();assert.equal(drink.cooldown,0)
})
test('an oven mitt absorbs exactly one eligible blast',()=>{
 const w=new Match({arena:maple,seats:seats().slice(0,2),seed:3});w.serveIn=500
 const p=w.players[0],item=w.pickups[2];p.x=item.x;p.z=item.z;w.step();assert.ok(p.mitt>0)
 for(let n=0;n<2;n++){const b=w.spawn('russet',p.x,1,p.z,0,0,0,3)!;w.blast(b);assert.equal(p.lives,n===0?3:2)}
 assert.equal(p.mitt,0)
})

test('every tool shares one move set and differs only by its power, reach and speed ratings',async()=>{
 const {tools,toolOf}=await import('../src/sim/tools')
 assert.equal(tools.length,8)
 for(const [i,t] of tools.entries()){
  assert.equal(t.power+t.reach+t.speed,9,t.name+' spends nine rating points')
  const s=toolOf(i);assert.ok(s.power>.9&&s.power<1.1&&s.reach>.9&&s.reach<1.11&&s.recovery>.2&&s.recovery<.4,t.name)
 }
 // Same swing, same ball: only the tool changes. The pan hits harder than the chicken, the noodle reaches further than the pan.
 const launch=(gear:number,offset:number)=>{
  const w=emptyStreet(),p=w.players[0];p.seat.gear=gear;p.x=-8;p.z=0
  p.aimX=1;p.aimZ=0;p.input.aimX=1;p.input.swing=true
  const b=w.spawn('russet',p.x+offset,1.28,p.z,0,0,0,6)!;w.step()
  return {hits:b.hits,speed:b.speed,recovery:p.recovery}
 }
 const pan=launch(2,2),chicken=launch(6,2)
 assert.equal(pan.hits,1);assert.equal(chicken.hits,1);assert.ok(pan.speed>chicken.speed*1.08);assert.ok(chicken.recovery<pan.recovery)
 assert.equal(launch(2,2.7).hits,0);assert.equal(launch(5,2.7).hits,1)
})
