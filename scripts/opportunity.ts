import { browser,url } from './browser'
const b=await browser();try{const p=await b.newPage();await p.addInitScript('globalThis.__name=fn=>fn');await p.goto(url+'/?beta');await p.getByRole('button',{name:'Straight to match'}).click();const r=await p.evaluate(()=>{
 const w=(window as any).ncsaaBeta.world,p=w.players[0];let serial=w.serial,returns=0,cpu=0,visits=0,near=false,out=0,maxAway=0,gap=0,maxGap=0
 for(let n=0;n<5400&&!w.finished;n++){
  const b=w.balls.find((v:any)=>v.active),d=b?Math.hypot(b.pos.x-p.x,b.pos.z-p.z):99,playable=b&&b.owner!==0&&d<2.4&&b.pos.y<p.y+2.75&&b.lock<=0;p.input.swing=!!playable&&p.recovery<=0
  if(playable&&!near)visits++;near=!!playable;gap+=1/60;if(playable){maxGap=Math.max(maxGap,gap);gap=0}
  w.step();if(b){const excess=Math.max(0,Math.abs(b.pos.x)-w.arena.bounds.width/2,Math.abs(b.pos.z)-w.arena.bounds.length/2);if(excess>.1)out++;maxAway=Math.max(maxAway,excess)}
  while(serial<w.serial){const e=w.event(++serial);if(['hit','crit','bunt'].includes(e.type)){if(e.who===0)returns++;else cpu++}}
 }return{returns,cpu,visits,outOfBoundsFrames:out,furthestOutside:maxAway,maxSecondsBetweenChances:maxGap}
 });console.log(JSON.stringify(r))}finally{await b.close()}
