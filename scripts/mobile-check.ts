// Phone check: emulated touch devices in landscape and portrait, real touch gestures on the on-screen pad.
// Plays the exhibition with thumbs, walks the full-game menus by tap, and fails on page errors or layout overflow.
//   npx tsx scripts/mobile-check.ts
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import type { Page } from 'playwright'
import { browser, url } from './browser'

const out='.local/polish/mobile';mkdirSync(out,{recursive:true})
const phones=[{name:'landscape',width:844,height:390},{name:'portrait',width:390,height:844},{name:'small-landscape',width:667,height:375}]
const ua='Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36'
const chrome=await browser(),receipt:Record<string,unknown>={}
/** Elements that stick out of the viewport or are too small to tap. */
const layout=(page:Page)=>page.evaluate(()=>{const bad:string[]=[],W=innerWidth,H=innerHeight
  for(const el of document.querySelectorAll<HTMLElement>('#ui button,#ui select,.tbtn')){const r=el.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')continue
    const scroller=el.closest<HTMLElement>('.betacard,.card,.menuwrap'),clipped=r.right>W+1||r.left<-1||(!scroller&&(r.bottom>H+1||r.top<-1))
    if(clipped)bad.push('offscreen '+(el.textContent||el.className).trim().slice(0,24));if(Math.min(r.width,r.height)<30&&!el.closest('.gearstrip'))bad.push('small '+(el.textContent||el.className).trim().slice(0,24)+' '+Math.round(r.width)+'x'+Math.round(r.height))}
  return {bad,scrollX:document.documentElement.scrollWidth>W+1}})
try{
  for(const phone of phones){
    const context=await chrome.newContext({viewport:{width:phone.width,height:phone.height},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:ua})
    const page=await context.newPage(),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript('globalThis.__name=fn=>fn')
    const shot=(name:string)=>page.screenshot({path:`${out}/${phone.name}-${name}.png`})
    const notes:Record<string,unknown>={}
    // Exhibition: intro, pick a tool by tap, start, play with thumbs.
    await page.goto(url+'/?beta&proof&beat');await page.waitForSelector('[data-beta="play"]');await page.waitForTimeout(500)
    assert.equal(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches),true,'emulated device should report a coarse pointer')
    await shot('beta-intro');notes.intro=await layout(page)
    await page.locator('[data-tool="6"]').tap();await page.locator('[data-beta="play"]').tap()
    await page.waitForTimeout(700);await shot('beta-serve-beat')
    assert.equal(await page.locator('.touchpad').isVisible(),true,'touch pad should show during play')
    const swing=await page.locator('.tswing').boundingBox(),zone=await page.locator('.stickzone').boundingBox();assert.ok(swing&&zone)
    const state=()=>page.evaluate(()=>{const w=(globalThis as any).ncsaaBeta.world,p=w.players[0];return {x:p.x,z:p.z,hits:p.stat.hits,elapsed:w.elapsed,swing:p.swing,screen:(globalThis as any).ncsaaBeta.screen(),incoming:!!w.incoming,reach:!!w.inReach}})
    // Wait for the first serve and return it with the SWING button.
    let s=await state();const until=Date.now()+9000;while(!s.reach&&Date.now()<until){await page.waitForTimeout(16);s=await state()}
    await page.touchscreen.tap(swing.x+swing.width/2,swing.y+swing.height/2);await page.waitForTimeout(250);await shot('beta-return');const afterSwing=await state()
    // Drag the stick right with a real touch sequence through CDP and confirm P1 moves.
    const cdp=await context.newCDPSession(page),sx=zone.x+zone.width*.4,sy=zone.y+zone.height*.6,before=await state()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+46,y:sy,id:1}]})
    await page.waitForTimeout(450);await shot('beta-stick');const moved=await state()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await page.waitForTimeout(150);const rest=await state();await page.waitForTimeout(200);const still=await state()
    notes.play={returnedFirstServe:afterSwing.hits>=1,movedRight:+(moved.x-before.x).toFixed(2),stoppedAfterRelease:Math.abs(still.x-rest.x)<.05,hud:await layout(page)}
    assert.ok(afterSwing.hits>=1,phone.name+': SWING tap should return the first serve');assert.ok(moved.x-before.x>1.5,phone.name+': stick drag should move P1 right')
    await page.waitForTimeout(2500);await shot('beta-rally')
    await page.locator('.betapause').tap();await page.waitForTimeout(250);await shot('beta-pause');notes.pause=await layout(page)
    assert.equal(await page.locator('.touchpad').isVisible(),false,'touch pad should hide while paused')
    await page.locator('[data-beta="resume"]').tap();await page.waitForTimeout(200);assert.equal((await state()).screen,'play')
    // Full game: title, event list, lineup, start, pause.
    await page.goto(url+'/?proof');await page.waitForSelector('[data-go="modes"]');await page.waitForTimeout(500);await shot('desk-title');notes.title=await layout(page)
    await page.locator('[data-go="modes"]').tap();await page.waitForTimeout(200);await shot('desk-events');notes.events=await layout(page)
    await page.locator('[data-go="mode-hot"]').tap();await page.waitForTimeout(300);await shot('desk-lineup');notes.lineup=await layout(page)
    await page.evaluate(()=>{const d=(globalThis as any).ncsaa;d.save.learned=true});await page.locator('[data-go="start"]').scrollIntoViewIfNeeded();await page.locator('[data-go="start"]').tap()
    await page.waitForTimeout(1500);await shot('desk-play');notes.deskPlay=await layout(page)
    assert.equal(await page.locator('.touchpad').isVisible(),true,'touch pad should show in the full game')
    const p0=await page.evaluate(()=>(globalThis as any).ncsaa.world.players[0].x)
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:sx+46,y:sy,id:2}]});await page.waitForTimeout(450)
    const p1=await page.evaluate(()=>(globalThis as any).ncsaa.world.players[0].x);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    assert.ok(p1-p0>1.5,phone.name+': stick should move P1 in the full game')
    await page.locator('.pauser').tap();await page.waitForTimeout(250);await shot('desk-pause');notes.deskPause=await layout(page)
    notes.errors=errors;receipt[phone.name]=notes;assert.deepEqual(errors,[]);await context.close()
  }
  writeFileSync(out+'/mobile.json',JSON.stringify(receipt,null,1));console.log(JSON.stringify(receipt))
}finally{await chrome.close()}
