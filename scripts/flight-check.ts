import assert from 'node:assert/strict'
import { browser, url } from './browser'

const chrome = await browser()
try {
  const page = await chrome.newPage({viewport:{width:1280,height:720}})
  const errors:string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript('globalThis.__name=fn=>fn')
  await page.goto(url+'/?beta&proof')
  await page.getByRole('button',{name:'Straight to match'}).click()
  const receipt = await page.evaluate(() => {
    const live = (window as any).ncsaaBeta.world
    // Measure free flight in isolation. The next fixture uses the furnished street to verify physical obstruction.
    const w = new live.constructor({...live.options,arena:{...live.arena,props:[]},seats:[{...live.players[0].seat,bot:false}]}), human=w.players[0]
    w.serveIn = 500
    for(const b of w.balls)if(b.active)w.retire(b)
    human.x = 3; human.z = 10
    const bank = w.spawn('russet',14.85,2.8,0,37,0,16,7)
    for(let i=0;i<8 && bank.vel.x>0;i++)w.step()
    const speed=Math.hypot(bank.vel.x,bank.vel.z), ux=bank.vel.x/speed, uz=bank.vel.z/speed
    const x=bank.pos.x,z=bank.pos.z
    let drift=0,turn=0
    for(let i=0;i<14;i++){
      human.input.x=i<7?-1:1; human.input.z=-1; w.step()
      drift=Math.max(drift,Math.abs((bank.pos.x-x)*uz-(bank.pos.z-z)*ux))
      turn=Math.max(turn,Math.abs(Math.atan2(ux*bank.vel.z-uz*bank.vel.x,ux*bank.vel.x+uz*bank.vel.z)))
    }
    w.retire(bank)
    const obstacle=live.props.find((q:any)=>q.def.prefab==='grill')
    const shot=live.spawn('russet',obstacle.x,.85,obstacle.z-1.6,0,0,174,7)
    live.step()
    return {wallReversed:ux<0&&uz>0,framesAfterBank:14,sidewaysDriftMeters:drift,turnDegrees:turn*180/Math.PI,
      prop:obstacle.def.prefab,grillReflected:shot.vel.z<0&&shot.pos.z<obstacle.z}
  })
  assert.ok(receipt.wallReversed)
  assert.ok(receipt.sidewaysDriftMeters<.001 && receipt.turnDegrees<.001,JSON.stringify(receipt))
  assert.ok(receipt.grillReflected)
  assert.deepEqual(errors,[])
  console.log(JSON.stringify(receipt))
}finally{await chrome.close()}
