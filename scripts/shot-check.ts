import { browser,url,shotDir } from './browser'
import assert from 'node:assert/strict'
const b=await browser()
try{
 const p=await b.newPage({viewport:{width:1100,height:680}});await p.addInitScript('globalThis.__name=fn=>fn');const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message))
 await p.clock.install({time:new Date('2025-01-01T12:00:00Z')});await p.clock.pauseAt(new Date('2025-01-01T12:00:05Z'));await p.goto(url+'/?beta&proof');await p.waitForSelector('[data-tool]');await p.locator('[data-tool="6"]').click();await p.getByRole('button',{name:'Practice swing & bunt'}).click()
 const snapshot=async(name:string)=>{await p.screenshot({path:shotDir+'/'+name+'.png'});return await p.evaluate(()=>{const h=(window as any).ncsaaBeta,w=h.world,a=h.field.players[0],v=w.balls[0].vel;return {shot:w.lastShot,gear:w.players[0].seat.gear,arm:[a.arm.rotation.x,a.arm.rotation.z],blade:a.weapon.rotation.z,horizontal:Math.hypot(v.x,v.z),rise:v.y}})}
 const shots=[];for(const [key,name] of [['j','drive'],['k','bunt']]){await p.clock.runFor(1900);await p.keyboard.press(key);await p.clock.runFor(83);shots.push(await snapshot('shot-'+name))}
 await p.clock.runFor(1900);await p.keyboard.down('j');await p.clock.runFor(270);assert.equal(await p.evaluate(()=>(window as any).ncsaaBeta.world.players[0].flickReady),true);await p.keyboard.up('j');await p.clock.runFor(425)
 const dizzy=await p.evaluate(()=>{const h=(window as any).ncsaaBeta;return {seconds:h.world.players[1].dizzy,stars:h.field.players[1].stars.visible}});await snapshot('shot-stun');assert.ok(dizzy.seconds>0&&dizzy.stars)
 await p.keyboard.press('h');await p.locator('[data-tool="7"]').click();await p.getByRole('button',{name:'Back to play'}).click();await p.clock.runFor(600);await snapshot('tool-spatula')
 for(const [value,name] of [['2','pan'],['0','bat']]){await p.keyboard.press('h');await p.locator('[data-tool="'+value+'"]').click();await p.getByRole('button',{name:'Back to play'}).click();await p.clock.runFor(180);await snapshot('tool-'+name)}
 assert.equal(shots[0].gear,6);assert.equal(shots[1].shot,'bunt');assert.ok(shots[1].horizontal<shots[0].horizontal*.25);assert.deepEqual(errors,[]);console.log(JSON.stringify({shots,dizzy,errors}))
}finally{await b.close()}
