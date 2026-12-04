import { browser, url, shotDir } from './browser'
const b=await browser()
try {
 const p=await b.newPage({viewport:{width:1100,height:650}});const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript('globalThis.__name = (fn) => fn');await p.goto(url+'/?practice');await p.locator('#fast').click()
 const hit=await p.evaluate(async()=>{
   const w=(window as any).ncsaaPractice.world
   return await new Promise(resolve=>{const poll=()=>{const b=w.balls[0],p=w.players[0];if(b.active&&b.vel.z>0&&(p.z-b.pos.z)/b.vel.z<.075){dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));dispatchEvent(new KeyboardEvent('keyup',{code:'Space'}));resolve(true)}else requestAnimationFrame(poll)};poll()})
 });await p.waitForFunction(()=>(window as any).ncsaaPractice.world.players[0].stat.hits>0)
 const evidence=await p.evaluate(()=>{const h=(window as any).ncsaaPractice;return {hit:h.world.players[0].stat,stop:h.world.stopLength,audio:h.sound.ctx?.state}})
 await p.screenshot({path:shotDir+'/prototype.png'});await p.waitForFunction(()=>(window as any).ncsaaPractice.world.rallies.length>0,{},{timeout:18000})
 console.log(JSON.stringify({keyboard:hit,evidence,errors}));if(errors.length)process.exitCode=1
}finally{await b.close()}
