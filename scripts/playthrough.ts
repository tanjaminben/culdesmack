// Plays one Maple Court exhibition match at real speed with real key presses.
// A simple pilot stands in for a casual human: it walks to the incoming line, taps swing in reach
// and backs away from a short fuse it does not own. Saves a video, event frames and a timeline.
//   npx tsx scripts/playthrough.ts [label] [maxSeconds] [cue]
import { mkdirSync, writeFileSync } from 'node:fs'
import { browser, url } from './browser'

const label=process.argv[2]??'run',limit=Number(process.argv[3]??150),cue=process.argv[4]??'rally'
const out='.local/polish/'+label
mkdirSync(out,{recursive:true})
const chrome=await browser()
try{
  const context=await chrome.newContext({viewport:{width:1280,height:720},recordVideo:{dir:out,size:{width:1280,height:720}}})
  const page=await context.newPage(),errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript('globalThis.__name=fn=>fn')
  await page.goto(url+'/?beta&proof&beat&cue='+cue)
  await page.waitForSelector('[data-beta="play"]');await page.waitForTimeout(400)
  await page.screenshot({path:out+'/00-intro.png'})
  await page.locator('[data-beta="play"]').click()
  const pilot=()=>page.evaluate(()=>{
    const g=globalThis as any,{world:w,screen}=g.ncsaaBeta,p=w.players[0],b=w.balls.find((v:any)=>v.active)
    g.__seen??=0;const events:any[]=[]
    while(g.__seen<w.serial){const e=w.event(++g.__seen);if(!['tick','whiff','dash','route'].includes(e.type))events.push({t:+w.elapsed.toFixed(2),type:e.type,who:e.who,value:e.value,detail:e.detail})}
    const state={x:0,z:0,swing:false,elapsed:w.elapsed as number,finished:w.finished as boolean,winner:w.winner as number,lives:w.players.map((v:any)=>v.lives) as number[],screen:screen() as string,events,prompt:document.getElementById('beta-prompt')?.textContent??'',fps:0}
    if(!p.alive||!b)return state
    const sq=b.vel.x**2+b.vel.z**2,dx=p.x-b.pos.x,dz=p.z-b.pos.z,t=sq>1?Math.max(0,(dx*b.vel.x+dz*b.vel.z)/sq):0
    const cx=b.pos.x+b.vel.x*t,cz=b.pos.z+b.vel.z*t,miss=Math.hypot(p.x-cx,p.z-cz)
    if(b.owner!==0&&(w.incoming||t<1.2&&miss<7)){
      if(miss>1.1){state.x=Math.abs(cx-p.x)>.5?Math.sign(cx-p.x):0;state.z=Math.abs(cz-p.z)>.5?Math.sign(cz-p.z):0}
      state.swing=!!w.inReach
    }else if(b.owner!==0&&b.fuse<1.7&&Math.hypot(dx,dz)<8){state.x=Math.sign(dx);state.z=Math.sign(dz)}
    return state
  })
  const held=new Set<string>(),timeline:any[]=[],shots=new Map<string,number>()
  const set=async(key:string,on:boolean)=>{if(on&&!held.has(key)){held.add(key);await page.keyboard.down(key)}else if(!on&&held.has(key)){held.delete(key);await page.keyboard.up(key)}}
  const snap=async(name:string,max=2)=>{const n=shots.get(name)??0;if(n>=max)return;shots.set(name,n+1);await page.screenshot({path:`${out}/${name}-${n+1}.png`})}
  const started=Date.now();let lastSwing=0,serveAt=-1,serves=0,final:any
  while(Date.now()-started<limit*1000){
    const s=await pilot();final=s
    if(s.screen==='end'||s.finished){await page.waitForTimeout(500);await snap('end',1);break}
    for(const e of s.events){timeline.push(e)
      if(e.type==='serve'){serves++;serveAt=s.elapsed}
      if(['hit','crit','bunt'].includes(e.type)&&e.who===0)await snap('return',3)
      if(e.type==='blast')await snap('blast',3)
      if(e.type==='violation'){await page.waitForTimeout(120);await snap('heart',3)}
      if(e.type==='swat')await snap('swat-'+(e.detail==='Big Swing'?'big':'tap'),2)
      if(e.type==='dizzy')await snap('seated',2)
      if(e.type==='boost'&&e.who===0)await snap('pickup',2)
    }
    if(serveAt>=0&&s.elapsed-serveAt>.5){await snap('serve',3);serveAt=-1}
    await set('ArrowRight',s.x>0);await set('ArrowLeft',s.x<0);await set('ArrowDown',s.z>0);await set('ArrowUp',s.z<0)
    if(s.swing&&Date.now()-lastSwing>340){lastSwing=Date.now();await page.keyboard.press('z')}
    await page.waitForTimeout(28)
  }
  const fps=await page.evaluate(()=>new Promise<number>(done=>{let n=0;const t=performance.now(),f=()=>{n++;performance.now()-t>1000?done(n):requestAnimationFrame(f)};requestAnimationFrame(f)}))
  const receipt={label,wallSeconds:(Date.now()-started)/1000,simSeconds:final?.elapsed,finished:final?.finished,winner:final?.winner,lives:final?.lives,serves,fps,errors,timeline}
  writeFileSync(out+'/timeline.json',JSON.stringify(receipt,null,1))
  console.log(JSON.stringify({...receipt,timeline:timeline.length+' events'}))
  await context.close()
}finally{await chrome.close()}
