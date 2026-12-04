import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {browser,url,shotDir} from './browser'
import {arenas} from '../src/content'
const b=await browser(),report:Record<string,unknown>={},errors:string[]=[]
try{
 const page=await b.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript('globalThis.__name=(fn)=>fn;globalThis.__pads=[];Object.defineProperty(navigator,"getGamepads",{value:()=>globalThis.__pads});')
 await page.goto(url+'/?proof');await page.waitForFunction(()=>!!(window as any).ncsaa)
 const go=async(id:string)=>{await page.locator('[data-go="'+id+'"]').first().click()}
 const desk=async()=>await page.evaluate(()=>(window as any).ncsaa.screen)
 const title=async()=>{const s=await desk();if(s==='play'){await page.keyboard.press('Escape');await go('title')}else if(s==='results')await go('title');else if(s!=='title'){await page.keyboard.press('Escape');if(await desk()!=='title')await page.keyboard.press('Escape')}}
 const open=async(mode:string)=>{await title();await go('modes');await go('mode-'+mode)}
 const screen=async(n:string)=>{await page.screenshot({path:shotDir+'/'+n+'.png'})}
 // Use the visible first-return lesson, then enter the real match with a human keyboard.
 await go('modes');await go('mode-hot');await go('start');await page.keyboard.down('ArrowRight');await page.waitForFunction(()=>(window as any).ncsaa.world.phase==='receive');await page.keyboard.up('ArrowRight')
 await page.waitForFunction(()=>(window as any).ncsaa.world.held);await page.keyboard.press('z');await page.waitForFunction(()=>(window as any).ncsaa.world.phase==='done')
 await go('from-lesson');await page.waitForFunction(()=>(window as any).ncsaa.world.players.length===4);report.lesson=true
 await page.keyboard.press('Escape');await go('settings');await page.locator('[data-volume="music"]').fill('27');await go('bind-bunt');await page.keyboard.press('p');await go('toggle-split');await page.keyboard.press('Escape');await go('resume')
 await page.keyboard.press('p');await page.waitForFunction(()=>(window as any).ncsaa.world.players[0].shot==='bunt');await title()
 report.persistedBindings=await page.evaluate(()=>JSON.parse(localStorage.getItem('ncsaa.cul-de-smack.v1')||'{}').keys[0].bunt)
 await page.reload();await page.waitForFunction(()=>!!(window as any).ncsaa);assert.equal(await page.evaluate(()=>(window as any).ncsaa.save.music),.27)
 const audioSignals:Record<string,number>={}
 async function sampleTrack(track:string){
  if(track in audioSignals)return
  await page.waitForFunction(t=>(window as any).ncsaa.music.track===t,track)
  const peak=await page.evaluate(async()=>{const sound=(window as any).ncsaa.sound,an=sound.ctx.createAnalyser()
   an.fftSize=1024;sound.music.connect(an);const data=new Float32Array(an.fftSize);let peak=0
   for(let i=0;i<18;i++){await new Promise(requestAnimationFrame);an.getFloatTimeDomainData(data);for(const v of data)peak=Math.max(peak,Math.abs(v))}
   sound.music.disconnect(an);an.disconnect();return peak})
  assert.ok(peak>.003,'silent track '+track);audioSignals[track]=peak
 }
 await go('settings');await sampleTrack('menu');await title()
 async function advance(mode:string,limit=24000,early=false){
  return page.evaluate(({mode,limit,early})=>{const d=(window as any).ncsaa,w=d.world,p=w.players[0],c=p.input
   for(let i=0;i<limit&&!w.finished;i++){
    if(mode==='launch'){c.swing=!w.airborne&&w.meter>(w.beat===0?.67:.97);c.hold=false;c.x=0
     if(w.airborne){const b=w.balls[0];c.hold=b.vel.y>0||b.pos.y<13;const goal=w.props.filter((q:any)=>q.alive&&q.def.prefab==='grill'&&q.z<b.pos.z).sort((a:any,b:any)=>b.z-a.z)[0]
      if(goal){const eta=(b.pos.z-goal.z)/Math.max(1,-b.vel.z);c.x=Math.max(-1,Math.min(1,(goal.x-b.pos.x)*.7));if(eta<2.2&&b.pos.y>12)c.hold=false}}
    }else if(mode==='cage'){c.swing=c.bunt=false;c.x=c.z=c.aimX=0;c.aimZ=w.best>=14?1:0
     for(const ball of w.balls)if(ball.active&&ball.owner<0&&ball.vel.z>0){const t=(p.z-ball.pos.z)/ball.vel.z;if(t<=.046&&t>=-.06&&p.recovery<=0){if(w.best>=14)c.bunt=true;else c.swing=true;break}}}
    else w.brains[0].apply(p,w.frame%3===0,w)
    d.advance([c]);if(early&&(mode==='launch'?w.yards>1500:mode==='cage'?w.best>=10:w.elapsed>2))break
   }
   return {finished:w.finished,winner:w.winner,yards:w.yards,boosts:w.boosts,damage:w.damage,score:w.score,bounty:w.bounty,combo:w.best,time:w.timer,garage:w.garage,remaining:w.lots,seed:w.options.seed}
  },{mode,limit,early})
 }
 // Every arena starts through the same public setup. Capture every actual venue.
 const materialCounts:Record<string,number>={}
 for(const [i,a] of arenas.entries()){await open(a.mode);const index=arenas.filter(v=>v.mode===a.mode).findIndex(v=>v.id===a.id)
  await page.locator('#venue').selectOption(String(index));await go('start');await page.waitForFunction(id=>(window as any).ncsaa.world.arena.id===id,a.id)
  await page.waitForTimeout(140);await screen('venue-'+String(i+1).padStart(2,'0'));await sampleTrack(a.mode)
  materialCounts[a.id]=await page.evaluate(()=>{const mats=new Set();(window as any).ncsaa.field.scene.traverseVisible((o:any)=>{if(o.material)mats.add(o.material.uuid)});return mats.size})
  if(i===0){await page.evaluate(()=>{(window as any).ncsaa.world.timer=.01});await sampleTrack('curfew')}
  await title()}
 report.arenas=16;report.musicSignalPeaks=audioSignals;report.materialsAtOpening=materialCounts;assert.ok(Object.values(materialCounts).every(n=>n<35))
 await open('launch');await go('start');await advance('launch',14000,true);await page.waitForTimeout(180);await screen('flight');const launch=await advance('launch');await page.waitForSelector('.screen-results');await screen('launch-result')
 assert.ok(launch.finished&&launch.yards>=1500&&launch.boosts>=2&&launch.score===launch.yards*launch.damage);report.launch=launch
 await go('garage');const before=await page.evaluate(()=>(window as any).ncsaa.save.wallet);await go('buy-0');const after=await page.evaluate(()=>(window as any).ncsaa.save);assert.equal(after.wallet,before-120);assert.equal(after.upgrades[0],1);report.purchase=120;await title()
 await open('cage');await go('start');await advance('cage',6000,true);await page.waitForTimeout(120);await screen('combo');const cage=await advance('cage',40000);assert.ok(cage.finished&&cage.combo>=10&&cage.time<=0&&cage.garage>0);await page.waitForSelector('.screen-results');report.cage=cage
 const yard=[];for(const tier of [3,4]){await open('yard');await page.locator('#tier').selectOption(String(tier));await go('start');let win:any
  for(let attempt=0;attempt<25;attempt++){win=await advance('yard');await page.waitForSelector('.screen-results');if(win.winner===0)break;await go('rematch')}assert.equal(win.winner,0);assert.ok(win.remaining[0]>0);yard.push({tier,...win})}report.yard=yard
 await title();await go('season');const season=[]
 for(let n=0;n<10;n++){await go('fixture');await page.locator('#tier').selectOption('2');await go('start');let game:any
  for(let attempt=0;attempt<35;attempt++){game=await advance('hot');await page.waitForSelector('.screen-results');await go('season');const pos=await page.evaluate(()=>(window as any).ncsaa.save.season);if(pos===n+1)break;await go('fixture');await go('start')}
  assert.equal(await page.evaluate(()=>(window as any).ncsaa.save.season),n+1);season.push(game.winner)}report.season={blocks:season.length,winners:season,trophies:await page.evaluate(()=>(window as any).ncsaa.save.flags)};await screen('season')
 await title();await open('hot')
 for(let i=1;i<4;i++){await go('seat-'+i);await page.locator('#device').selectOption(i===1?'keys2':'pad'+(i-1))}
 await page.evaluate(()=>{const make=(index:number)=>({id:'QA standard pad',index,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false,touched:false})),timestamp:0});(window as any).__pads=[make(0),make(1),make(2)]})
 await go('start');await page.waitForTimeout(350);await screen('split-four')
 const start=await page.evaluate(()=>(window as any).ncsaa.world.players.map((p:any)=>p.x));await page.keyboard.down('d');await page.keyboard.down('ArrowLeft')
 await page.evaluate(()=>{(window as any).__pads[1].axes[0]=1;(window as any).__pads[2].axes[0]=-1});await page.waitForTimeout(450);await page.keyboard.up('d');await page.keyboard.up('ArrowLeft');await page.evaluate(()=>{for(const pad of (window as any).__pads)pad.axes.fill(0)})
 const end=await page.evaluate(()=>(window as any).ncsaa.world.players.map((p:any)=>p.x));const differences=end.map((x:number,i:number)=>x-start[i]);assert.ok(differences[0]>1&&differences[1]<-1&&differences[2]>1&&differences[3]<-1);report.fourControllers=differences
 const perf=await page.evaluate(async()=>{const times:number[]=[];let prev=performance.now();for(let i=0;i<90;i++){await new Promise(requestAnimationFrame);const n=performance.now();times.push(n-prev);prev=n}times.sort((a,b)=>a-b);const f=(window as any).ncsaa.field;const materials=new Set();f.scene.traverseVisible((o:any)=>{if(o.material)materials.add(o.material.uuid)});return {medianMs:times[45],p95Ms:times[85],materials:materials.size,drawCallsLastView:f.renderer.info.render.calls,trianglesLastView:f.renderer.info.render.triangles}});report.splitPerformance=perf
 await page.keyboard.press('Escape');await go('settings');await page.locator('#bindset').selectOption('3');await go('bind-bunt');await page.waitForTimeout(80);await page.evaluate(()=>{(window as any).__pads[1].buttons[5]={value:1,pressed:true,touched:true}});await page.waitForTimeout(160);assert.equal(await page.evaluate(()=>(window as any).ncsaa.save.pads[1].bunt),'b5');report.padRebind=true;await screen('settings')
 report.errors=errors;assert.deepEqual(errors,[]);console.log(JSON.stringify(report,null,2))
}finally{writeFileSync(shotDir+'/qa.json',JSON.stringify({...report,errors},null,2));await b.close()}
