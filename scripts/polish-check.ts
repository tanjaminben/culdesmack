// Desktop checks for the polish pass: keyboard-only flow, pause and resume, a missed swing, a smaller window,
// and the lineup's live swinger preview.
//   npx tsx scripts/polish-check.ts
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { browser, url } from './browser'

const out='.local/polish/desktop';mkdirSync(out,{recursive:true})
const chrome=await browser(),receipt:Record<string,unknown>={}
try{
  const page=await chrome.newPage({viewport:{width:1280,height:720}}),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript('globalThis.__name=fn=>fn')
  const beta=()=>page.evaluate(()=>{const g=(globalThis as any).ncsaaBeta,w=g.world,p=w.players[0];return {screen:g.screen() as string,elapsed:w.elapsed as number,swing:p.swing as number,hits:p.stat.hits as number,gear:p.seat.gear as number,focus:(document.activeElement as HTMLElement)?.textContent?.trim()??''}})
  // Keyboard only: the first button has focus, Tab reaches the tools, Enter starts, Escape pauses, Enter resumes.
  await page.goto(url+'/?beta&proof&beat');await page.waitForSelector('[data-beta="play"]');await page.waitForTimeout(300)
  const first=await beta();assert.match(first.focus,/first return|Play the match/)
  await page.keyboard.press('Shift+Tab');const tool=await beta();assert.equal(tool.focus,'Spatula');await page.keyboard.press('Enter');assert.equal((await beta()).gear,7)
  await page.keyboard.press('Tab');await page.keyboard.press('Tab');assert.match((await beta()).focus,/match/);await page.keyboard.press('Enter');await page.waitForTimeout(400)
  const beat=await beta();assert.equal(beat.screen,'play');assert.equal(beat.elapsed,0,'the serve beat should hold the simulation');await page.screenshot({path:out+'/serve-beat.png'})
  // A missed swing during open play: nothing in reach, the swing animates and the match carries on.
  await page.waitForTimeout(1700);await page.keyboard.press('Escape');await page.waitForTimeout(150);const paused=await beta();assert.equal(paused.screen,'pause');assert.match(paused.focus,/Back to play/)
  await page.screenshot({path:out+'/pause.png'});const frozen=(await beta()).elapsed;await page.waitForTimeout(400);assert.equal((await beta()).elapsed,frozen,'pause should stop the simulation')
  await page.keyboard.press('Enter');await page.waitForTimeout(300);const resumed=await beta();assert.equal(resumed.screen,'play');assert.ok(resumed.elapsed>frozen,'resume should restart the simulation')
  await page.evaluate(()=>{const w=(globalThis as any).ncsaaBeta.world;for(const b of w.balls)if(b.active)w.retire(b);w.serveIn=3})
  await page.keyboard.press('z');await page.waitForTimeout(60);const miss=await beta();assert.ok(miss.swing>0,'a missed swing should still animate');assert.equal(miss.hits,resumed.hits)
  receipt.keyboard={first:first.focus,tool:tool.focus,beatHeld:true,pauseFocus:paused.focus,missedSwing:true}
  // Smaller desktop window.
  await page.setViewportSize({width:960,height:540});await page.waitForTimeout(2600);await page.screenshot({path:out+'/small-play.png'})
  receipt.small=await page.evaluate(()=>{const W=innerWidth,H=innerHeight;return [...document.querySelectorAll<HTMLElement>('#beta-desk > *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>W+1||r.bottom>H+1||r.left<-1||r.top<-1)}).map(e=>e.id||e.className)})
  assert.deepEqual(receipt.small,[])
  // Lineup: the swinger preview follows the select and the thumbnails.
  await page.setViewportSize({width:1280,height:720});await page.goto(url+'/?proof');await page.locator('[data-go="modes"]').click();await page.locator('[data-go="mode-hot"]').click();await page.waitForTimeout(500)
  await page.locator('[data-go="gear-6"]').click();await page.waitForTimeout(700);await page.screenshot({path:out+'/lineup.png'})
  receipt.lineup=await page.evaluate(()=>({select:(document.querySelector('#gear') as HTMLSelectElement).value,gear:(globalThis as any).ncsaa.seats[0].gear,pressed:document.querySelector('.gearstrip [aria-pressed="true"]')?.getAttribute('title'),card:Math.round(document.querySelector('.card')!.getBoundingClientRect().bottom),window:innerHeight}))
  receipt.errors=errors;assert.deepEqual(errors,[])
  writeFileSync(out+'/desktop.json',JSON.stringify(receipt,null,1));console.log(JSON.stringify(receipt))
}finally{await chrome.close()}
