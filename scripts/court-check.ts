import assert from 'node:assert/strict'
import { browser, url, shotDir } from './browser'

const chrome = await browser()
try {
 const page = await chrome.newPage({viewport:{width:1280,height:720}})
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript('globalThis.__name=fn=>fn')
 await page.clock.install({time:new Date('2025-01-01T12:00:00Z')})
 await page.clock.pauseAt(new Date('2025-01-01T12:00:05Z'))
 await page.goto(url+'/?beta&proof')
 await page.locator('[data-tool="2"]').click()
 await page.getByRole('button',{name:'Straight to match'}).click()
 await page.clock.runFor(520)
 const layout=await page.evaluate(()=>{
  const {world,field}=(window as any).ncsaaBeta
  const street=field.scene.getObjectByName('Maple Court street')
  return {radius:world.arena.bounds.radius,frontages:street.children.filter((s:any)=>s.name.startsWith('Frontage ')).length,fences:field.perimeter.length}
 })
 assert.equal(layout.frontages,7);assert.equal(layout.fences,0);assert.ok(layout.radius>10)
 await page.screenshot({path:shotDir+'/maple-street.png'})
 const hold=async(key:string,ms:number)=>{await page.keyboard.down(key);await page.clock.runFor(ms);await page.keyboard.up(key)}
 await hold('ArrowRight',260);await page.keyboard.down('j');await page.clock.runFor(120)
 const big=await page.evaluate(()=>{const h=(window as any).ncsaaBeta;const p=h.world.players[0],arc=h.field.arcs[0],forward=arc.position.clone().set(1,0,0).applyQuaternion(arc.quaternion);return {facesSwing:forward.x*Math.sin(p.yaw)+forward.z*Math.cos(p.yaw),seconds:h.world.players[0].bigSwing,tool:h.world.players[0].seat.gear,scale:h.field.players[0].weapon.scale.x,arc:h.field.arcs[0].scale.x,hud:document.getElementById('beta-boost')?.textContent}})
 assert.ok(big.seconds>7&&big.tool===2&&big.scale>1.5&&big.arc>1.5&&big.facesSwing>.999&&big.hud?.includes('Big Swing'))
 await page.screenshot({path:shotDir+'/maple-big-pan.png'});await page.keyboard.up('j')
 let energy=0
 for(let tick=0;tick<45&&!energy;tick++){
  const state=await page.evaluate(()=>{const w=(window as any).ncsaaBeta.world,p=w.players[0],i=w.pickups[1];return {dx:i.x-p.x,dz:i.z-p.z,rush:p.rush}})
  energy=state.rush;if(energy)break
  const key=Math.abs(state.dx)>Math.abs(state.dz)?(state.dx>0?'ArrowRight':'ArrowLeft'):(state.dz>0?'ArrowDown':'ArrowUp')
  await hold(key,70)
 }
 assert.ok(energy>6,JSON.stringify(await page.evaluate(()=>{const w=(window as any).ncsaaBeta.world;return {p:w.players[0].x,z:w.players[0].z,alive:w.players[0].alive,cooldown:w.pickups[1].cooldown,elapsed:w.elapsed}})));assert.deepEqual(errors,[]);console.log(JSON.stringify({layout,big,energy,errors}))
}finally{await chrome.close()}
