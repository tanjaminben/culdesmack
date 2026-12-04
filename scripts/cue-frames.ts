// Matched frames of the opening serve for each rally-cue take, on a paused clock so every take shows the same instant.
//   npx tsx scripts/cue-frames.ts [style ...]
import { mkdirSync, writeFileSync } from 'node:fs'
import { browser, url } from './browser'

const styles=process.argv.slice(2).length?process.argv.slice(2):['classic','rally']
const out='.local/polish/cues';mkdirSync(out,{recursive:true})
const chrome=await browser(),receipt:Record<string,unknown>={}
try{
  for(const style of styles){
    const page=await chrome.newPage({viewport:{width:1280,height:720}}),errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript('globalThis.__name=fn=>fn')
    await page.clock.install({time:new Date('2025-01-01T12:00:00Z')})
    await page.clock.pauseAt(new Date('2025-01-01T12:00:05Z'))
    await page.goto(url+'/?beta&proof&cue='+style)
    await page.clock.runFor(900);await page.screenshot({path:`${out}/${style}-intro.png`});await page.locator('[data-beta="play"]').click()
    const state=()=>page.evaluate(()=>{const w=(globalThis as any).ncsaaBeta.world,b=w.balls.find((v:any)=>v.active);return {elapsed:+w.elapsed.toFixed(3),call:(document.querySelector('.world-tag') as HTMLElement)?.dataset.call??'',reach:!!w.inReach,ball:b?[+b.pos.x.toFixed(2),+b.pos.y.toFixed(2),+b.pos.z.toFixed(2)]:null}})
    await page.clock.runFor(850);const serve=await state();await page.screenshot({path:`${out}/${style}-serve.png`})
    let now=await state();for(let i=0;i<40&&!now.reach;i++){await page.clock.runFor(17);now=await state()}
    await page.screenshot({path:`${out}/${style}-swing.png`})
    await page.keyboard.press('z');await page.clock.runFor(450);const after=await state();await page.screenshot({path:`${out}/${style}-returned.png`})
    // Let the CPUs rally, then stop on a lit frame of the red blink close to the pop.
    let fuse=9;for(let i=0;i<900;i++){await page.clock.runFor(17);const f=await page.evaluate(()=>{const g=(globalThis as any).ncsaaBeta,i=g.world.balls.findIndex((v:any)=>v.active);return i<0?null:{fuse:g.world.balls[i].fuse as number,lit:(g.field.flashes[i]?.opacity??0)>0}});if(f&&f.fuse<.7&&(f.lit||style==='classic')){fuse=f.fuse;break}}
    await page.screenshot({path:`${out}/${style}-fuse.png`})
    receipt[style]={serve,now,after,fuse,errors};await page.close()
  }
  writeFileSync(out+'/frames.json',JSON.stringify(receipt,null,1));console.log(JSON.stringify(receipt))
}finally{await chrome.close()}
