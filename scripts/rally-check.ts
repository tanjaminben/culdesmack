import { browser,url,shotDir } from './browser'
import { writeFileSync } from 'node:fs'
const chrome=await browser()
try{
 const page=await chrome.newPage();await page.addInitScript('globalThis.__name=fn=>fn');await page.goto(url+'/?beta&proof')
 await page.getByRole('button',{name:'Straight to match'}).click()
 const result=await page.evaluate(()=>{
  const sample=(window as any).ncsaaBeta.world
  const out={games:16,primaryRallies:0,early:0,earlyUnder3s:0,earlyByKind:{} as Record<string,number>,fastStockLosses:0,
   fromFullToOutUnder2s:0,shortestMatchSeconds:1000,shortestMatchHits:1000,activeFrames:0,overlapFrames:0,
   overlappingSwingFrames:0,attemptPairs:0,routed:[0,0,0,0],placements:0,contacts:[0,0,0,0],cpuNextCPU:0,cpuNextHuman:0,
   visits:0,bankFramesOutside:0,peakGap:0}
  for(let i=0;i<out.games;i++){
   const game=new sample.constructor({...sample.options,seed:1997+i}),p=game.players[0]
   const blast=game.blast.bind(game),lost=Array(4).fill(-100),full=Array(4).fill(-100)
   let prior=-1,ser=0,lastVisit=0,near=false
   game.blast=(b:any)=>{const hits=b.hits,age=b.age,kind=b.kind,part=b.mini,hearts=game.players.map((q:any)=>q.lives)
    if(!part){out.primaryRallies++;if(hits<=2){out.early++;out.earlyByKind[kind]=(out.earlyByKind[kind]??0)+1;if(age<3)out.earlyUnder3s++}}
    blast(b)
    game.players.forEach((q:any,n:number)=>{if(q.lives>=hearts[n])return;if(game.elapsed-lost[n]<1.2)out.fastStockLosses++
     if(hearts[n]===3)full[n]=game.elapsed;if(q.lives===0&&game.elapsed-full[n]<2)out.fromFullToOutUnder2s++;lost[n]=game.elapsed})
   }
   for(let frame=0;frame<20000&&!game.finished;frame++){
    const ball=game.balls.find((v:any)=>v.active),d=ball?Math.hypot(ball.pos.x-p.x,ball.pos.z-p.z):100
    const playable=p.alive&&ball&&ball.owner!==0&&ball.lock<=0&&ball.pos.y<p.y+2.75&&d<2.55
    p.input.swing=!!playable&&p.recovery<=0
    if(!near&&playable){out.visits++;out.peakGap=Math.max(out.peakGap,game.elapsed-lastVisit);lastVisit=game.elapsed}near=!!playable
    game.step()
    if(game.freeze<=0&&ball&&game.players.every((q:any)=>q.alive)){
     out.activeFrames++;let close=false,swings=false
     for(let a=1;a<4;a++)for(let b=a+1;b<4;b++){const x=game.players[a],y=game.players[b],d=Math.hypot(x.x-y.x,x.z-y.z)
      if(d<.9)close=true;if(d<2.4&&x.swing>.08&&y.swing>.08)swings=true}
     out.overlapFrames+=Number(close);out.overlappingSwingFrames+=Number(swings)
     if(Math.hypot(ball.pos.x,ball.pos.z)>game.arena.bounds.radius+.001)out.bankFramesOutside++
    }
    while(ser<game.serial){const e=game.event(++ser)
     if(e.type==='serve')prior=-1
     if(e.type==='route'&&game.players.every((q:any)=>q.alive)&&e.who>0){out.routed[e.value]++;if(e.detail==='placement')out.placements++}
     if(['hit','crit','bunt'].includes(e.type)){out.contacts[e.who]++;if(prior>0&&game.players.every((q:any)=>q.alive)){if(e.who===0)out.cpuNextHuman++;else if(e.who!==prior)out.cpuNextCPU++}prior=e.who}
    }
   }
   out.shortestMatchSeconds=Math.min(out.shortestMatchSeconds,game.elapsed);out.shortestMatchHits=Math.min(out.shortestMatchHits,game.players.reduce((n:number,v:any)=>n+v.stat.hits,0))
  }
  return out
 })
 const path=shotDir+'/rallies'+(process.argv.includes('--baseline')?'-before':'')+'.json'
 writeFileSync(path,JSON.stringify(result,null,2));console.log(JSON.stringify(result))
}finally{await chrome.close()}
