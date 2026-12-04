import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {browser,shotDir,url} from './browser'

const chrome=await browser()
try {
  const page=await chrome.newPage({viewport:{width:1280,height:720}})
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript('globalThis.__name=fn=>fn')
  await page.clock.install({time:new Date('2025-01-01T12:00:00Z')})
  await page.clock.pauseAt(new Date('2025-01-01T12:00:05Z'))
  await page.goto(url+'/?beta&proof')
  await page.locator('[data-tool="6"]').click()
  await page.getByRole('button',{name:'Straight to match'}).click()
  // Place a stationary local opponent in reach. Pickup collection and both strokes use actual keyboard input.
  await page.evaluate(()=>{
    const w=(window as any).ncsaaBeta.world,[p,target]=w.players
    w.serveIn=1000
    for(const b of w.balls)if(b.active)w.retire(b)
    for(const v of w.players)v.seat.bot=false
    target.x=target.px=p.x;target.z=target.pz=p.z-1.95
  })
  await page.keyboard.down('ArrowUp');await page.clock.runFor(50);await page.keyboard.up('ArrowUp')
  await page.keyboard.press('z');await page.clock.runFor(67)
  const status=()=>page.evaluate(()=>{
    const {world:w,field:f}=(window as any).ncsaaBeta,[p,v]=w.players
    return {position:[p.x,p.z],target:[v.x,v.z],facing:p.yaw,elapsed:w.elapsed,stock:v.lives,stun:v.dizzy,protectedFor:v.dizzyCD,sparks:f.particles.filter((a:any)=>a.life>0).length,stars:f.players[1].stars.visible,
      powered:p.bigSwing>0,returns:p.stat.hits,contacts:w.events.filter((e:any)=>e.type==='swat'&&e.value===1).map((e:any)=>e.detail)}
  })
  const ordinary=await status();assert.deepEqual(ordinary.contacts,['Tap']);assert.equal(ordinary.stun,0);assert.ok(ordinary.sparks>0&&!ordinary.stars)
  await page.screenshot({path:shotDir+'/tap-neighbor.png'})
  await page.evaluate(()=>{const w=(window as any).ncsaaBeta.world,item=w.pickups[0],v=w.players[1];v.x=v.px=item.x+2.6;v.z=v.pz=item.z})
  await page.keyboard.down('ArrowRight');await page.clock.runFor(260);await page.keyboard.up('ArrowRight');await page.clock.runFor(180)
  await page.keyboard.press('j');await page.clock.runFor(117)
  const boosted=await status()
  assert.ok(boosted.powered&&boosted.stun>0&&boosted.stars&&boosted.sparks>0,JSON.stringify(boosted));assert.deepEqual(boosted.contacts,['Tap','Big Swing'])
  await page.screenshot({path:shotDir+'/big-swing-tag.png'})
  await page.clock.runFor(435);await page.keyboard.press('z');await page.clock.runFor(67)
  const repeat=await status();assert.equal(repeat.stun,0);assert.ok(repeat.protectedFor>2);assert.deepEqual(repeat.contacts,['Tap','Big Swing','Tap'])
  await page.clock.runFor(2500);await page.keyboard.press('z');await page.clock.runFor(67)
  const reset=await status();assert.ok(reset.stun>0&&reset.stock===3&&reset.returns===0);assert.deepEqual(reset.contacts,['Tap','Big Swing','Tap','Big Swing']);assert.deepEqual(errors,[])
  const receipt={ordinary,boosted,repeat,reset,errors};writeFileSync(shotDir+'/contacts.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt))
} finally {await chrome.close()}
